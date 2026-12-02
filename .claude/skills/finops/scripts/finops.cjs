#!/usr/bin/env node
"use strict";

// CLI entry of the finops skill (design.md section 6; FR-2, FR-3, FR-4, FR-5, FR-8, FR-11; DD-1, DD-14, DD-22, DD-24).
//
//   node finops.cjs preflight --target <dir> [--profile p] [--region r] [--live s1,s2] [--mode inventory|estimate] [--prices cached|refresh]
//   node finops.cjs inventory --target <dir> [--out dir] [--profile p] [--region r] [--live s1,s2] [--ownership akili|client]
//
// stdout is one date line (`Date (UTC): YYYY-MM-DD`, written before any AWS call), then one JSON document. The
// document passes redact.scan; a hit replaces it with {"refused":"redaction","classes":[...]} and exit 2 (DD-24).
// Exit: 0 ok (a checklist state is data) | 2 refusal (redaction, write refusal) | 3 bad arguments (names the flag,
// never the value, DD-22) | 1 internal error. The CLI never prompts; questions belong to the command.
//   node finops.cjs estimate  --target <dir> [--out dir] [--profile p] [--region r] [--live s1,s2] [--ownership akili|client] [--source path] [--prices cached|refresh]
// `inventory` and `estimate` record an Accounts row (accounts.json) when a profile is given (FR-3, DD-17).

const fs = require("fs");
const path = require("path");
const aws = require("./lib/aws.cjs");
const live = require("./lib/live.cjs");
const discover = require("./lib/discover.cjs");
const redact = require("./lib/redact.cjs");
const write = require("./lib/write.cjs");
const estimateLib = require("./lib/estimate.cjs");
const prices = require("./lib/prices.cjs");
const render = require("./lib/render.cjs");

const { ArgError, AwsRefused, validate } = aws;

// ---------- arguments ----------

const FLAGS = {
  preflight: ["target", "profile", "region", "live", "mode", "prices"],
  inventory: ["target", "out", "profile", "region", "live", "ownership"],
  estimate: ["target", "out", "profile", "region", "live", "ownership", "source", "prices"],
};
const ENUMS = { mode: ["inventory", "estimate"], prices: ["cached", "refresh"], ownership: ["akili", "client"] };

// Token walk: `--flag value` pairs. The value is whatever token follows (validated after, so `--profile --debug`
// is a bad value, never a new option).
function parseArgs(argv) {
  const [sub, ...rest] = argv;
  if (typeof sub !== "string" || !Object.prototype.hasOwnProperty.call(FLAGS, sub)) throw new ArgError(null, "unknown subcommand");
  const raw = new Map();
  for (let i = 0; i < rest.length; i += 2) {
    const token = rest[i];
    if (typeof token !== "string" || !token.startsWith("--")) throw new ArgError(null, "unexpected argument");
    const name = token.slice(2);
    if (!FLAGS[sub].includes(name)) throw new ArgError(null, "unknown option");
    if (raw.has(name)) throw new ArgError(`--${name}`, "repeated");
    if (i + 1 >= rest.length) throw new ArgError(`--${name}`, "missing value");
    raw.set(name, rest[i + 1]);
  }
  return { sub, raw };
}

function validateOptions(sub, raw) {
  const opts = {};
  const need = (name) => {
    if (!raw.has(name)) throw new ArgError(`--${name}`, "required");
  };
  need("target");
  const target = validate.pathArg("--target", raw.get("target"));
  let stat;
  try {
    stat = fs.statSync(target);
  } catch (_) {
    stat = null;
  }
  if (!stat || !stat.isDirectory()) throw new ArgError("--target", "not a directory");
  opts.target = path.resolve(target);
  if (raw.has("out")) opts.out = validate.pathArg("--out", raw.get("out"));
  if (raw.has("source")) opts.source = validate.pathArg("--source", raw.get("source"));
  if (raw.has("profile")) opts.profile = validate.profile(raw.get("profile"));
  if (raw.has("region")) opts.region = validate.region(raw.get("region"));
  if (raw.has("live")) {
    const names = raw.get("live").split(",");
    opts.live = names.map((n) => validate.stack(n, "--live"));
    if (new Set(opts.live).size !== opts.live.length) throw new ArgError("--live", "repeated stack");
  }
  for (const name of Object.keys(ENUMS)) {
    if (!raw.has(name)) continue;
    const value = raw.get(name);
    if (!ENUMS[name].includes(value)) throw new ArgError(`--${name}`, "not one of the allowed values");
    opts[name] = value;
  }
  if (sub === "preflight") {
    opts.mode = opts.mode || "inventory";
    opts.prices = opts.prices || null;
  }
  return opts;
}

// ---------- preflight (FR-2, FR-3, DD-14, DD-20) ----------

const ACTIONS_PRICING = ["pricing:DescribeServices", "pricing:GetAttributeValues", "pricing:GetProducts"];
const POLICY_REF = live.IAM_REF;

function installFix(platform) {
  const verify = "verify with: aws --version";
  if (platform === "win32") return ["install the AWS CLI v2 (the user runs this): msiexec.exe /i https://awscli.amazonaws.com/AWSCLIV2.msi", verify];
  if (platform === "darwin") {
    return [
      "install the AWS CLI v2 (the user runs this): curl \"https://awscli.amazonaws.com/AWSCLIV2.pkg\" -o \"AWSCLIV2.pkg\" && sudo installer -pkg AWSCLIV2.pkg -target /",
      verify,
    ];
  }
  return [
    "install the AWS CLI v2 (the user runs this): curl \"https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip\" -o \"awscliv2.zip\" && unzip awscliv2.zip && sudo ./aws/install",
    verify,
  ];
}

const IAC_FIX = ["point --target at the directory that holds the IaC (CloudFormation, SAM, Terraform or cdk.out)", "or for CDK, synthesize first (the user runs this): cdk synth"];

const s = (v) => redact.scrub(String(v));

function mkRow(n, item, state, what, why, fix) {
  return { n, item, state, what: s(what), why: s(why), fix: (fix || []).map(s) };
}

const skipped = (n, item, reason, why) => mkRow(n, item, "skipped", reason, why, []);

function preflight(opts, { client, today, platform = process.platform }) {
  const rows = [];
  const notes = [];
  const caps = { aws: false, identityConfirmed: false, canPrice: false, canReadLive: false };
  const needsPricing = opts.mode === "estimate" && opts.prices !== "cached";
  const needsAws = needsPricing || Boolean(opts.live);

  // 1. Node.js
  const major = Number(process.versions.node.split(".")[0]);
  rows.push(
    major >= 18
      ? mkRow(1, "Node.js present", "ok", `Node.js v${process.versions.node}`, "runs every finops script", [])
      : mkRow(1, "Node.js present", "missing", `Node.js v${process.versions.node} is older than 18`, "every finops script needs Node.js 18 or newer", ["install Node.js 18 or newer from https://nodejs.org"])
  );

  // 2. AWS CLI v2
  const item2 = "AWS CLI v2 present";
  const why2 = "estimate reads prices and --live reads stacks through the AWS CLI; an inventory of the IaC files needs neither";
  let cliOk = false;
  if (!client.available) {
    rows.push(mkRow(2, item2, "missing", "no AWS CLI found on PATH", why2, installFix(platform)));
    notes.push("AWS CLI missing: pricing and --live are skipped; inventory from IaC files continues. Nothing was installed or configured.");
  } else {
    const v = client.probe("version");
    if (v.ok && v.data.major >= 2) {
      cliOk = true;
      rows.push(mkRow(2, item2, "ok", v.data.version, why2, []));
    } else {
      const what = v.ok ? `${v.data.version} (version 2 is required)` : "the AWS CLI found did not report a version";
      rows.push(mkRow(2, item2, "missing", what, why2, installFix(platform)));
      notes.push("AWS CLI v2 missing: pricing and --live are skipped; inventory from IaC files continues. Nothing was installed or configured.");
    }
  }
  caps.aws = cliOk;

  // 3. Named profile
  const item3 = "Named profile exists";
  const why3 = "every AWS call passes an explicit profile";
  let profileOk = false;
  if (!cliOk) rows.push(skipped(3, item3, "AWS CLI missing", why3));
  else if (!opts.profile) rows.push(skipped(3, item3, "no --profile given", why3));
  else {
    const p = client.probe("profiles");
    if (p.ok && p.data.profiles.includes(opts.profile)) {
      profileOk = true;
      rows.push(mkRow(3, item3, "ok", `profile ${opts.profile} is configured`, why3, []));
    } else {
      rows.push(mkRow(3, item3, "missing", `profile ${opts.profile} is not configured`, why3, [`aws configure --profile ${opts.profile}`, `or aws configure sso --profile ${opts.profile}`]));
    }
  }

  // 4. Credentials valid + identity (masked)
  const item4 = "Credentials valid";
  const why4 = "any AWS call needs valid credentials; the principal and masked account tell you which identity runs";
  let identity = null;
  let credsOk = false;
  if (!cliOk) rows.push(skipped(4, item4, "AWS CLI missing", why4));
  else if (opts.profile && !profileOk) rows.push(skipped(4, item4, "profile not found", why4));
  else if (!opts.profile && !needsAws) rows.push(skipped(4, item4, "no AWS call needed for this run", why4));
  else {
    const r = client.network("sts", "get-caller-identity", { profile: opts.profile, region: opts.region });
    if (r.ok) {
      credsOk = true;
      identity = r.data;
      const shown = `principal ${r.data.principalType}, account ${r.data.accountMasked || "unknown"}`;
      if (opts.profile) {
        caps.identityConfirmed = true;
        rows.push(mkRow(4, item4, "ok", shown, why4, []));
      } else {
        rows.push(
          mkRow(4, item4, "ok", `${shown} (default credential chain)`, why4, ["confirm this identity or name a profile with --profile before any further AWS call"])
        );
        notes.push("No --profile: no pricing or cloudformation call was made on the unconfirmed identity.");
      }
    } else if (r.code === "denied") {
      rows.push(mkRow(4, item4, "denied", `${r.action} is not allowed`, why4, [`grant ${r.action}; see ${POLICY_REF}`]));
    } else {
      const fix = opts.profile ? [`aws sso login --profile ${opts.profile}`, "or aws configure (static keys)"] : ["aws sso login --profile <name>", "or aws configure (static keys)"];
      rows.push(mkRow(4, item4, "missing", `credentials are expired or invalid (${r.reason})`, why4, fix));
      notes.push("Credentials are not valid: AWS work stops here; inventory from IaC files still completes.");
    }
  }
  const awsUsable = credsOk && Boolean(opts.profile);

  // 5. Price List access
  const item5 = "Price List access";
  const why5 = "estimate retrieves list prices from the Price List API";
  if (!needsPricing) rows.push(skipped(5, item5, opts.mode !== "estimate" ? `not needed for ${opts.mode}` : "--prices cached: no pricing call", why5));
  else if (!cliOk) rows.push(skipped(5, item5, "AWS CLI missing", why5));
  else if (!opts.profile) rows.push(skipped(5, item5, "no confirmed profile", why5));
  else if (!awsUsable) rows.push(skipped(5, item5, "credentials not valid", why5));
  else {
    const r = client.network("pricing", "describe-services", { profile: opts.profile, flags: { "max-results": "1" } });
    if (r.ok) {
      caps.canPrice = true;
      rows.push(mkRow(5, item5, "ok", "pricing:DescribeServices answered", why5, []));
    } else if (r.code === "denied") {
      rows.push(mkRow(5, item5, "denied", "the profile cannot read the Price List", why5, [`grant ${ACTIONS_PRICING.join(", ")}; see ${POLICY_REF}`]));
      notes.push("Price List denied: estimate continues. Without prices.json every priced resource reads 'not estimated (price list unavailable (<reason>))'; with prices.json the cached prices are used and a note says so.");
    } else {
      rows.push(mkRow(5, item5, "missing", `Price List call failed (${r.reason})`, why5, ["retry the run", `verify as the user: aws pricing describe-services --region us-east-1 --profile ${opts.profile}`]));
      notes.push("Price List unavailable: estimate continues. Without prices.json every priced resource reads 'not estimated (price list unavailable (<reason>))'; with prices.json the cached prices are used and a note says so.");
    }
  }

  // 6. CloudFormation read on each --live stack
  const item6 = "CloudFormation read on --live stacks";
  const why6 = "--live lists the resources of each named stack and compares them with the IaC sources";
  if (!opts.live) rows.push(skipped(6, item6, "no --live", why6));
  else if (!cliOk) rows.push(skipped(6, item6, "AWS CLI missing", why6));
  else if (!opts.profile) rows.push(skipped(6, item6, "no confirmed profile", why6));
  else if (!awsUsable) rows.push(skipped(6, item6, "credentials not valid", why6));
  else {
    let region = opts.region;
    if (!region) {
      const r = client.probe("region", { profile: opts.profile });
      region = r.ok ? r.data.region : null;
    }
    if (!region) {
      rows.push(mkRow(6, item6, "missing", "no region: the profile has none configured", why6, ["pass --region <region>", `or aws configure set region <region> --profile ${opts.profile}`]));
    } else {
      const read = live.readStacks(client, { profile: opts.profile, region, names: opts.live });
      const bad = read.stacks.filter((x) => x.status !== "ok");
      if (bad.length === 0) {
        caps.canReadLive = true;
        rows.push(mkRow(6, item6, "ok", `read access to ${read.stacks.length} stack(s) in ${opts.profile}/${region}`, why6, []));
      } else {
        const denied = bad.filter((x) => x.status === "denied");
        const state = denied.length > 0 ? "denied" : "missing";
        const fix = [];
        for (const x of bad) for (const f of x.fix || []) if (!fix.includes(f)) fix.push(f);
        rows.push(mkRow(6, item6, state, read.lines.join("; "), why6, fix));
      }
    }
  }

  // 7. IaC sources
  const item7 = "IaC sources found";
  const why7 = "inventory reads every IaC source under the target";
  const sources = [];
  try {
    const inv = discover.inventory(opts.target);
    const fix = [];
    for (const src of inv.sources) {
      const entry = { path: src.path, kind: src.kind, status: src.status };
      if (src.reason) entry.reason = src.reason;
      if (src.stale) entry.stale = src.stale;
      sources.push(entry);
      if (src.fix && !fix.includes(src.fix)) fix.push(src.fix);
    }
    const read = sources.filter((x) => x.status === "read").length;
    const stale = sources.filter((x) => x.stale).length;
    if (read > 0) {
      const extra = `${sources.length - read > 0 ? `, ${sources.length - read} not read` : ""}${stale > 0 ? `, ${stale} stale` : ""}`;
      rows.push(mkRow(7, item7, "ok", `${read} source(s) read${extra}`, why7, fix));
    } else {
      const what = sources.length > 0 ? `${sources.length} source(s), none readable` : "no IaC source found under the target";
      rows.push(mkRow(7, item7, "missing", what, why7, fix.length > 0 ? fix : IAC_FIX));
    }
  } catch (_) {
    rows.push(mkRow(7, item7, "missing", "the target could not be scanned", why7, IAC_FIX));
  }

  return { today, rows, identity, sources, capabilities: caps, notes: notes.map(s) };
}

// ---------- inventory (FR-5, FR-7, FR-8, FR-11) ----------

function liveBlock(opts, client, inv) {
  const names = opts.live;
  const notRun = (line, fix) => ({ status: "not run", stacks: [], drift: [], closestByStack: [], closestSource: null, lines: [s(line)], fix: (fix || []).map(s) });
  if (!client.available) return notRun("not run — AWS CLI missing", ["install the AWS CLI v2; see the preflight fix"]);
  if (!opts.profile) {
    return notRun("not run — no profile confirmed; no CloudFormation call was made", ["name the profile with --profile after confirming the identity"]);
  }
  let region = opts.region;
  if (!region) {
    const r = client.probe("region", { profile: opts.profile });
    region = r.ok ? r.data.region : null;
  }
  if (!region) return notRun("not run — no region (pass --region)", ["pass --region <region>"]);

  const read = live.readStacks(client, { profile: opts.profile, region, names });
  const analysis = live.analyze(inv.sources, read.stacks);
  const fix = [];
  for (const x of read.stacks) for (const f of x.fix || []) if (!fix.includes(f)) fix.push(f);
  const ok = read.stacks.some((x) => x.status === "ok");
  return {
    status: ok ? "run" : "not run",
    stacks: read.stacks.map((x) => {
      const out = { name: x.name, region: x.region, status: x.status };
      if (x.status === "ok") out.resources = x.resources;
      return out;
    }),
    drift: analysis.drift,
    closestByStack: analysis.closestByStack,
    closestSource: analysis.closestSource,
    lines: read.lines.map(s),
    fix: fix.map(s),
  };
}

// Reads a JSON file under the output root: null when absent; a symlink or invalid JSON is refused, never replaced.
function readJsonIn(root, name) {
  const file = path.join(root, name);
  let st;
  try {
    st = fs.lstatSync(file);
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
  if (st.isSymbolicLink()) throw new write.WriteRefused("SYMLINK", "refused: symlink in output path");
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (_) {
    throw new write.WriteRefused("BADJSON", `refused: ${name} is not valid JSON`, { file: name });
  }
}

// The profile's region (FR-3): --region, else the profile's configured region (a local probe), else null.
function regionFor(opts, client, probe = true) {
  if (opts.region) return opts.region;
  if (probe && opts.profile && client.available) {
    const r = client.probe("region", { profile: opts.profile });
    if (r.ok && r.data.region) return r.data.region;
  }
  return null;
}

// FR-3 Accounts record: one row per profile, merged (DD-17). The CLI never prompts: a new profile without --ownership
// is reported, not guessed. No account number, ARN or user name ever enters the row.
function recordAccount(root, opts, client, mode, today, probe = true) {
  if (!opts.profile) return { recorded: false, note: "no profile: no Accounts row" };
  const row = { label: opts.profile, profile: opts.profile, region: regionFor(opts, client, probe) || "unspecified", modes: [mode] };
  try {
    write.writeAccounts(root, row, { ownershipFlag: opts.ownership, generatedAt: today });
    return { recorded: true, file: "accounts.json" };
  } catch (err) {
    if (err instanceof TypeError && /ownership is required/.test(err.message)) {
      return { recorded: false, note: "ownership not recorded: pass --ownership akili|client for a new profile" };
    }
    throw err;
  }
}

function inventoryDoc(inv, today, opts, client) {
  const doc = { schemaVersion: 1, generatedAt: today, sources: inv.sources, notes: inv.notes };
  if (opts.live) doc.live = liveBlock(opts, client, inv);
  return doc;
}

function inventory(opts, { client, today }) {
  const inv = discover.inventory(opts.target);
  const doc = inventoryDoc(inv, today, opts, client);

  const root = write.resolveRoot({ out: opts.out, target: opts.target });
  const file = write.writeFile(root, "inventory.json", render.json(doc));
  const written = [file.rel];
  const account = recordAccount(root, opts, client, "inventory", today, Boolean(opts.live));
  if (account.recorded) written.push(account.file);

  const summary = {
    today,
    sources: inv.sources.map((src) => {
      const e = { path: src.path, kind: src.kind, status: src.status };
      if (src.reason) e.reason = src.reason;
      if (src.stale) e.stale = src.stale;
      if (src.counts) e.counts = src.counts;
      return e;
    }),
    notes: inv.notes,
    written,
  };
  if (account.note) summary.accounts = account.note;
  if (doc.live) {
    summary.live = liveSummary(doc.live);
  }
  return summary;
}

function liveSummary(live) {
  // One ok stack: the shape of the single-stack runs, unchanged. Several: each entry names its stack, plus closestByStack (DD-28).
  const several = live.closestByStack.length > 1;
  const out = {
    status: live.status,
    lines: live.lines,
    fix: live.fix,
    closestSource: live.closestSource,
  };
  if (several) out.closestByStack = live.closestByStack;
  out.drift = live.drift.map((d) => {
    const e = { source: d.source };
    if (several) e.stack = d.stack;
    return {
      ...e,
      inIacNotLive: d.inIacNotLive.length,
      liveNotInIac: d.liveNotInIac.length,
      typeMismatch: d.typeMismatch.length,
      liveOnlyCostRelevant: d.liveNotInIac.filter((x) => x.costRelevant).length,
    };
  });
  return out;
}

// ---------- estimate (FR-9, FR-10, FR-12, FR-13; DD-9, DD-10, DD-17, DD-21) ----------

function packageName(target) {
  try {
    const file = path.join(target, "package.json");
    if (fs.lstatSync(file).isSymbolicLink()) return null;
    const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
    return pkg && typeof pkg.name === "string" ? pkg.name : null;
  } catch (_) {
    return null;
  }
}

function estimateCmd(opts, { client, today }) {
  const inv = discover.inventory(opts.target);
  const liveDoc = opts.live ? liveBlock(opts, client, inv) : null;
  const picked = estimateLib.chooseSource(inv.sources, { source: opts.source, closestSource: liveDoc ? liveDoc.closestSource : null });
  if (!picked.ok) throw new ArgError("--source", `${picked.reason}${picked.choices.length ? `: ${picked.choices.join(", ")}` : ""}`);

  const root = write.resolveRoot({ out: opts.out, target: opts.target });
  const written = [];
  const put = (rel, content) => written.push(write.writeFile(root, rel, content).rel);

  // assumptions.json: read when present (never overwritten), else the skeleton is created (FR-12).
  let asm = readJsonIn(root, "assumptions.json");
  const skeletonCreated = asm === null;
  if (skeletonCreated) {
    asm = estimateLib.skeleton({ source: picked.source });
    put("assumptions.json", render.json(asm));
  }
  const cache = readJsonIn(root, "prices.json");
  const region = regionFor(opts, client) || "us-east-1";

  let priceResult = null;
  const doc = estimateLib.build({
    source: picked.source,
    assumptions: asm,
    region,
    today,
    resolvePrices: (needs) => {
      priceResult = prices.resolve({ client, profile: opts.profile, needs, cache, mode: opts.prices, today, declaredPrices: asm.declaredPrices });
      return priceResult;
    },
  });
  if (priceResult.file) put("prices.json", render.json(priceResult.file));

  put("inventory.json", render.json(inventoryDoc(inv, today, opts, client)));
  put("inventory.md", render.inventoryMd({ today, sources: inv.sources, live: liveDoc }));
  put("cost-model.md", render.costModelMd());
  put(`estimates/${today}.json`, render.json(doc));
  put(`estimates/${today}.md`, render.estimateMd(doc));
  put(
    "tagging-plan.md",
    render.taggingPlanMd({
      packageName: packageName(opts.target),
      targetName: path.basename(opts.target),
      sources: inv.sources,
      liveStacks: liveDoc ? liveDoc.stacks.filter((x) => x.status === "ok").map((x) => x.name) : [],
      environment: asm.environment,
    }),
  );
  const account = recordAccount(root, opts, client, "estimate", today);
  if (account.recorded) written.push(account.file);
  put("README.md", render.readmeMd({ today, sources: inv.sources, accounts: readJsonIn(root, "accounts.json"), doc, skeletonCreated, live: liveDoc }));

  const summary = {
    today,
    source: picked.source.path,
    pricesMode: priceResult.mode,
    pricesFetchedAt: doc.pricesFetchedAt,
    scenarios: doc.scenarios.map((sc) => ({
      name: sc.name,
      fixedMonthly: sc.fixedMonthly,
      variableMonthly: sc.variableMonthly,
      totalMonthly: sc.totalMonthly,
      notEstimatedCount: sc.notEstimated.length,
      operations: sc.operations.map((o) => ({ name: o.name, variablePerOp: o.variablePerOp, fullyLoadedPerOp: o.fullyLoadedPerOp })),
    })),
    notEstimatedCount: render.missingInputs(doc.scenarios).length,
    skeletonCreated,
    written: written.sort(),
  };
  if (doc.pricesWarning) summary.pricesWarning = doc.pricesWarning;
  if (doc.priceNotes.length > 0) summary.priceNotes = doc.priceNotes;
  if (account.note) summary.accounts = account.note;
  if (liveDoc) summary.live = liveSummary(liveDoc);
  return summary;
}

// ---------- main ----------

function utcDate(now) {
  return now().toISOString().slice(0, 10);
}

// The stdout gate (DD-24): a hit replaces the whole document with the refusal and forces exit 2.
function gate(text, code) {
  const classes = redact.scan(text);
  if (classes.length === 0) return { text, code };
  return { text: JSON.stringify({ refused: "redaction", classes }, null, 2), code: 2 };
}

// io: { write(text), env, now(), runner?, platform? }. Returns the exit code.
function main(argv, io) {
  let sub;
  let opts;
  try {
    const parsed = parseArgs(argv);
    sub = parsed.sub;
    opts = validateOptions(sub, parsed.raw);
  } catch (err) {
    if (err instanceof ArgError) {
      io.write(JSON.stringify({ error: "bad-argument", flag: err.flag, reason: err.reason }, null, 2) + "\n");
      return 3;
    }
    throw err;
  }

  const today = utcDate(io.now || (() => new Date()));
  io.write(`Date (UTC): ${today}\n`);

  let result;
  let code = 0;
  try {
    const client = aws.createClient({ runner: io.runner, env: io.env || process.env, target: opts.target, platform: io.platform });
    const run = { preflight: () => preflight(opts, { client, today, platform: io.platform }), inventory: () => inventory(opts, { client, today }), estimate: () => estimateCmd(opts, { client, today }) };
    result = run[sub]();
  } catch (err) {
    if (err instanceof ArgError) {
      result = { error: "bad-argument", flag: err.flag, reason: err.reason };
      code = 3;
    } else if (err instanceof estimateLib.AssumptionsError) {
      result = { error: "bad-assumptions", reason: s(err.message) };
      code = 3;
    } else if (err instanceof write.WriteRefused) {
      result = err.code === "REDACTION" ? { refused: "redaction", classes: err.classes, file: err.file } : { refused: s(err.message) };
      code = 2;
    } else if (err instanceof AwsRefused) {
      result = { refused: s(err.message) };
      code = 2;
    } else {
      result = { error: "internal", message: s(err && err.message) };
      code = 1;
    }
  }

  const gated = gate(JSON.stringify(result, null, 2), code);
  io.write(gated.text + "\n");
  return gated.code;
}

module.exports = { parseArgs, validateOptions, preflight, inventory, gate, main };

if (require.main === module) {
  const code = main(process.argv.slice(2), { write: (t) => process.stdout.write(t), env: process.env });
  process.exitCode = code;
}
