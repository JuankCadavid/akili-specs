"use strict";

// @akili-spec changes/akili-finops (/akili-test Suite A: scripts, unit + CLI integration gaps)
//
// Closes the clauses the author's TDD files (test/finops-{money,redact,write,aws,prices,estimate,inventory,cli,golden})
// prove only at the module level or only for `preflight`: the `estimate` subcommand end to end under a missing CLI, a
// Price List denial, an unconfirmed identity and a non-us-east-1 resource region; enumerated paid and tagging verbs;
// a planted aws.exe under a simulated Windows resolver; CDK app code planted in the target; re-run file rules; the
// redaction gate on a user-supplied leak; NFR-1 built-ins only; NFR-5 synthetic fixtures; a final allowlist sweep.
//
// Seams: finops.main in-process with an injected runner (DD-1) and AKILI_AWS_BIN = process.execPath, so the resolver
// is satisfied and no process is ever spawned; lib/aws.cjs resolveAws/createClient with an explicit platform; one
// child-process run through the shipped stub (test/fixtures/finops/aws-stub.cjs.txt). PATH is always empty and no
// AWS_PROFILE reaches a child: no real AWS CLI can run (NFR-3, NFR-4).
//
// Expected strings are literals copied from requirements.md at spec commit 34b5774 (FR-2, FR-3, FR-4, FR-9, FR-11,
// FR-12). Account-like and ARN-like strings are assembled at runtime (NFR-5).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { builtinModules } = require("module");

const ROOT = path.join(__dirname, "..");
const SCRIPTS = path.join(ROOT, ".claude", "skills", "finops", "scripts");
const FINOPS = path.join(SCRIPTS, "finops.cjs");
const finops = require(FINOPS);
const aws = require(path.join(SCRIPTS, "lib", "aws.cjs"));
const prices = require(path.join(SCRIPTS, "lib", "prices.cjs"));
const discover = require(path.join(SCRIPTS, "lib", "discover.cjs"));
const redact = require(path.join(SCRIPTS, "lib", "redact.cjs"));
const FIXTURES = path.join(__dirname, "fixtures", "finops");
const GOLDEN = path.join(FIXTURES, "golden");
const STUB_SOURCE = path.join(FIXTURES, "aws-stub.cjs.txt");

const DATE = "2026-12-02";
const ACCT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2].join("");
const USER_ARN = ["arn", "aws", "iam", "", ACCT, "user/synthetic-user"].join(":");

// Every argv any runner or stub in this file received; the last test sweeps them against the allowlist.
const SEEN_ARGV = [];

function tmp(t, prefix = "finops-gaps-") {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function listFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? listFiles(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join("/")]))
    .sort();
}

// Byte snapshot of a tree: { rel: base64 }.
function snapshot(dir) {
  const out = {};
  for (const rel of listFiles(dir)) out[rel] = fs.readFileSync(path.join(dir, rel)).toString("base64");
  return out;
}

// A copy of the golden target plus an out dir seeded with the golden assumptions (and optionally prices).
function stageGolden(t, { withPrices = false } = {}) {
  const dir = tmp(t);
  const target = path.join(dir, "target");
  fs.cpSync(path.join(GOLDEN, "target"), target, { recursive: true });
  const out = path.join(dir, "out");
  fs.mkdirSync(out);
  fs.copyFileSync(path.join(GOLDEN, "input", "assumptions.json"), path.join(out, "assumptions.json"));
  if (withPrices) fs.copyFileSync(path.join(GOLDEN, "input", "prices.json"), path.join(out, "prices.json"));
  return { dir, target, out };
}

const deniedStderr = (action) => `An error occurred (AccessDeniedException) when calling the operation: User: ${USER_ARN} is not authorized to perform: ${action}\n`;

// The default responder: answers the allowlisted calls as an always-permitting account would.
function permissive(args) {
  const key = args[0] === "configure" ? args.slice(0, 3).join(" ") : args.slice(0, 2).join(" ");
  if (key === "--version") return { status: 0, stdout: "aws-cli/2.15.0 Python/3.11.6 Linux/6.1\n", stderr: "" };
  if (key === "configure list-profiles") return { status: 0, stdout: "alpha\n", stderr: "" };
  if (key === "configure get region") return { status: 0, stdout: "eu-west-1\n", stderr: "" };
  if (key === "sts get-caller-identity") return { status: 0, stdout: JSON.stringify({ UserId: "AIDASYNTHETIC", Account: ACCT, Arn: USER_ARN }), stderr: "" };
  if (key === "pricing get-products") return { status: 0, stdout: JSON.stringify({ FormatVersion: "aws_v1", PriceList: [] }), stderr: "" };
  if (key === "pricing describe-services") return { status: 0, stdout: JSON.stringify({ Services: [] }), stderr: "" };
  if (key === "cloudformation describe-stacks") return { status: 0, stdout: JSON.stringify({ Stacks: [{ StackName: "Demo", StackStatus: "CREATE_COMPLETE" }] }), stderr: "" };
  if (key === "cloudformation list-stack-resources") return { status: 0, stdout: JSON.stringify({ StackResourceSummaries: [] }), stderr: "" };
  return { status: 0, stdout: "{}", stderr: "" }; // a permissive account: anything the client let through would "work"
}

// finops.main in-process. `cli: false` removes the AWS CLI entirely (empty PATH, no AKILI_AWS_BIN).
function runMain(args, { cli = true, env = {}, respond = permissive } = {}) {
  const chunks = [];
  const calls = [];
  const ioEnv = { PATH: "", ...(cli ? { AKILI_AWS_BIN: process.execPath } : {}), ...env };
  const code = finops.main(args, {
    write: (x) => chunks.push(x),
    env: ioEnv,
    now: () => new Date(`${DATE}T10:00:00Z`),
    platform: "linux",
    runner: (call) => {
      calls.push(call.args);
      SEEN_ARGV.push(call.args);
      return respond(call.args);
    },
  });
  const text = chunks.join("");
  const nl = text.indexOf("\n");
  return { code, text, dateLine: text.slice(0, nl), json: JSON.parse(text.slice(nl + 1)), calls };
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const estimateOf = (out) => readJson(path.join(out, "estimates", `${DATE}.json`));
const allNotEstimated = (doc) => doc.scenarios.flatMap((sc) => sc.notEstimated);
const PRICED_BY_LIST = (n) => !/^no price source in Phase 1/.test(n.missing); // CloudFront has no Price List source by design

// ---------- FR-2 Missing AWS CLI: the `estimate` subcommand, not only preflight ----------

test("FR-2 missing AWS CLI: estimate completes inventory-only, every Price List line reads price list unavailable (no-cli), nothing spawned or installed", (t) => {
  const { target, out } = stageGolden(t);
  const before = snapshot(target);
  const r = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "us-east-1", "--ownership", "akili"], { cli: false });
  assert.equal(r.code, 0, r.text);
  assert.equal(r.dateLine, `Date (UTC): ${DATE}`);
  assert.equal(r.calls.length, 0, "no AWS CLI exists, so nothing may be spawned");
  assert.ok(fs.existsSync(path.join(out, "inventory.json")), "the IaC inventory is still written");
  assert.equal(fs.existsSync(path.join(out, "prices.json")), false, "no price file is invented");
  const missing = allNotEstimated(estimateOf(out)).filter(PRICED_BY_LIST);
  assert.ok(missing.length >= 4, `the priced resources are listed, not dropped: ${missing.length}`);
  for (const n of missing) assert.equal(n.missing, "price list unavailable (no-cli)", JSON.stringify(n));
  // BUT it must NOT install, download or configure anything: the target is byte-identical and nothing outside out/ appeared.
  assert.deepEqual(snapshot(target), before);
});

// ---------- FR-2 Price List denied: the `estimate` subcommand, with and without a cache ----------

test("FR-2 Price List denied, no prices.json: one get-products attempt, then every Price List line reads price list unavailable (denied (pricing:GetProducts))", (t) => {
  const { target, out } = stageGolden(t);
  const respond = (args) => (args[0] === "pricing" ? { status: 254, stdout: "", stderr: deniedStderr("pricing:GetProducts") } : permissive(args));
  const r = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "us-east-1", "--ownership", "akili"], { respond });
  assert.equal(r.code, 0, "denied is data: the estimate continues");
  const pricing = r.calls.filter((a) => a[0] === "pricing");
  assert.equal(pricing.length, 1, "after a denial no further pricing call is made");
  const missing = allNotEstimated(estimateOf(out)).filter(PRICED_BY_LIST);
  assert.ok(missing.length >= 4);
  for (const n of missing) assert.equal(n.missing, "price list unavailable (denied (pricing:GetProducts))", JSON.stringify(n));
  assert.ok(!r.text.includes(ACCT) && !r.text.includes("arn:") && !r.text.includes("is not authorized"), "the raw AWS error never reaches stdout");
});

test("FR-2 Price List denied with prices.json and --prices refresh: cached prices are used, a note says so, prices.json is not rewritten", (t) => {
  const { target, out } = stageGolden(t, { withPrices: true });
  const cacheBytes = fs.readFileSync(path.join(out, "prices.json"));
  const respond = (args) => (args[0] === "pricing" ? { status: 254, stdout: "", stderr: deniedStderr("pricing:GetProducts") } : permissive(args));
  const r = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "us-east-1", "--ownership", "akili", "--prices", "refresh"], { respond });
  assert.equal(r.code, 0, r.text);
  assert.ok(r.json.priceNotes && r.json.priceNotes.includes("pricing unavailable (denied (pricing:GetProducts)): cached prices used"), JSON.stringify(r.json.priceNotes));
  assert.equal(r.json.scenarios[0].fixedMonthly, "48.2900000000", "the cached golden prices priced the fixed lines (hand-computed 48.29 in finops-golden)");
  assert.ok(Buffer.from(fs.readFileSync(path.join(out, "prices.json"))).equals(cacheBytes), "prices.json is replaced only when prices are refreshed");
  assert.ok(!r.json.written.includes("prices.json"));
});

// ---------- FR-3 Shell default differs: `estimate` on an unconfirmed identity ----------

test("FR-3 no --profile with AWS_PROFILE set: estimate (with --live) refuses before any pricing or cloudformation call", (t) => {
  const { target, out } = stageGolden(t);
  const r = runMain(["estimate", "--target", target, "--out", out, "--live", "Demo", "--region", "eu-west-1"], {
    env: { AWS_PROFILE: "unrelated-account", AWS_DEFAULT_PROFILE: "unrelated-account" },
  });
  assert.equal(r.code, 2, r.text);
  assert.deepEqual(r.json, { refused: "refused: no profile" });
  const forbidden = r.calls.filter((a) => a[0] === "pricing" || a[0] === "cloudformation");
  assert.deepEqual(forbidden, [], "BUT it must NOT call pricing or cloudformation on the unconfirmed identity");
  assert.equal(fs.existsSync(path.join(out, "estimates")), false, "no estimate was produced from an unconfirmed identity");
});

test("FR-3 no --profile, prices.json present, --prices cached: estimate completes with zero AWS calls (the documented no-profile path)", (t) => {
  const { target, out } = stageGolden(t, { withPrices: true });
  const r = runMain(["estimate", "--target", target, "--out", out, "--prices", "cached"], { env: { AWS_PROFILE: "unrelated-account" } });
  assert.equal(r.code, 0, r.text);
  assert.deepEqual(r.calls, []);
  assert.equal(fs.existsSync(path.join(out, "accounts.json")), false, "no profile: no Accounts row is recorded for the shell default");
});

// ---------- FR-3 body: Price List always us-east-1, independent of the resource region ----------

test("FR-3 Price List always us-east-1: with --region eu-west-1 every pricing argv ends --region us-east-1 while its filters carry eu-west-1", (t) => {
  const { target, out } = stageGolden(t);
  const r = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "eu-west-1", "--ownership", "akili", "--prices", "refresh"]);
  assert.equal(r.code, 0, r.text);
  const pricing = r.calls.filter((a) => a[0] === "pricing");
  assert.ok(pricing.length >= 3, `pricing calls were made: ${pricing.length}`);
  for (const argv of pricing) {
    assert.deepEqual(argv.slice(-4), ["--profile", "alpha", "--region", "us-east-1"], argv.join(" "));
    assert.equal(argv.filter((a) => a === "--region").length, 1, "exactly one --region on a pricing call");
    const filters = JSON.parse(argv[argv.indexOf("--filters") + 1]);
    assert.ok(filters.some((f) => f.Field === "regionCode" && f.Value === "eu-west-1"), `the resource region is a filter, not the endpoint: ${JSON.stringify(filters)}`);
  }
  // The stubbed endpoint returns no SKU: each Price List line is `no price match`, never a price borrowed from us-east-1.
  const missing = allNotEstimated(estimateOf(out)).filter(PRICED_BY_LIST);
  assert.ok(missing.length >= 4, `${missing.length}`);
  for (const n of missing) assert.equal(n.missing, "no price match", JSON.stringify(n));
});

// ---------- FR-4 / FR-13: paid and tagging verbs are refused even on a permissive account ----------

const PAID_AND_TAGGING = [
  ["ce", "get-cost-and-usage"],
  ["ce", "get-cost-forecast"],
  ["ce", "update-cost-allocation-tags-status"],
  ["cloudwatch", "get-metric-data"],
  ["logs", "start-query"],
  ["athena", "start-query-execution"],
  ["resourcegroupstaggingapi", "tag-resources"],
  ["resourcegroupstaggingapi", "get-resources"],
  ["lambda", "tag-resource"],
  ["rds", "add-tags-to-resource"],
  ["cloudformation", "update-stack"],
  ["cloudformation", "get-template"],
  ["pricing", "list-price-lists"],
  ["sts", "assume-role"],
];

test("FR-4 / FR-13 paid and tagging verbs: each refused by name, none reaches a runner that would have answered success", () => {
  const seen = [];
  const client = aws.createClient({
    runner: (call) => {
      seen.push(call.args);
      return permissive(call.args);
    },
    bin: process.execPath,
    env: { PATH: "" },
    tmpdir: os.tmpdir(),
    platform: "linux",
  });
  for (const [service, op] of PAID_AND_TAGGING) {
    assert.throws(() => client.network(service, op, { profile: "alpha", region: "us-east-1" }), { message: `refused: ${service} ${op}` }, `${service} ${op}`);
    assert.throws(() => aws.classify([service, op, "--output", "json", "--profile", "alpha", "--region", "us-east-1"]), { message: `refused: ${service} ${op}` });
  }
  assert.deepEqual(seen, [], "BUT it must NOT run it, even if the user's IAM permits it");
  // AND IT MUST hold in Phase 1 with zero paid calls: no paid or tagging service is in the network allowlist at all.
  const services = new Set([...aws.ALLOWED.network].map((s) => s.split(" ")[0]));
  assert.deepEqual([...services].sort(), ["cloudformation", "pricing", "sts"]);
  for (const verb of aws.ALLOWED.network) assert.ok(!/(^| )(create|put|update|delete|tag|untag|add-tags|start)-?/.test(verb.split(" ")[1]), verb);
});

// ---------- FR-6 body: a planted aws.exe inside the target never resolves (simulated Windows resolver) ----------

test("FR-6 planted aws.exe in the target: the win32 resolver never returns it from '.', relative, empty or in-target PATH entries; control outside is found", (t) => {
  const root = tmp(t);
  const target = path.join(root, "target");
  const outside = path.join(root, "outside");
  for (const dir of [target, path.join(target, "bin"), outside]) fs.mkdirSync(dir, { recursive: true });
  for (const dir of [target, path.join(target, "bin")]) fs.writeFileSync(path.join(dir, "aws.exe"), "MZ synthetic");
  const previous = process.cwd();
  process.chdir(target);
  try {
    const variants = {
      "PATH '.'": ".",
      "relative 'bin'": "bin",
      "relative '.\\bin'": ".\\bin",
      "empty entry": `${outside};;${outside}`,
      "leading empty entry": `;${outside}`,
      "target root": target,
      "target bin": path.join(target, "bin"),
      "quoted target bin": `"${path.join(target, "bin")}"`,
      "target root with different case": target.toUpperCase(),
    };
    for (const [label, value] of Object.entries(variants)) {
      assert.equal(aws.resolveAws({ env: { Path: value }, platform: "win32", target }), null, label);
    }
    const client = aws.createClient({ env: { Path: path.join(target, "bin") }, platform: "win32", target, runner: () => assert.fail("nothing may run") });
    assert.equal(client.available, false);
    assert.equal(client.probe("version").code, "no-cli");
    // control: the same file outside the target IS resolved, so the null answers above are the target rule, not a dead walk
    const control = path.join(outside, "aws.exe");
    fs.writeFileSync(control, "MZ synthetic");
    assert.equal(aws.resolveAws({ env: { Path: outside }, platform: "win32", target }), control);
  } finally {
    process.chdir(previous);
  }
});

// ---------- FR-6: CDK app code planted in the target is never executed by inventory or estimate ----------

test("FR-6 CDK app without synth, with runnable app code planted: inventory and estimate report not read with npx cdk synth, run nothing", (t) => {
  const { dir, target, out } = stageGolden(t);
  const marker = path.join(dir, "TARGET-CODE-RAN");
  const app = path.join(target, "cdkapp");
  fs.mkdirSync(path.join(app, "node_modules", ".bin"), { recursive: true });
  const payload = `require("fs").writeFileSync(${JSON.stringify(marker)}, "ran")`;
  fs.writeFileSync(path.join(app, "app.js"), payload);
  fs.writeFileSync(path.join(app, "cdk.json"), JSON.stringify({ app: "node app.js" }));
  fs.writeFileSync(path.join(app, "package.json"), JSON.stringify({ name: "synthetic-app", scripts: { preinstall: "node app.js", synth: "node app.js", postinstall: "node app.js" } }));
  fs.writeFileSync(path.join(app, "node_modules", ".bin", "cdk"), `#!/bin/sh\nnode -e '${payload.replace(/'/g, "")}'\n`, { mode: 0o755 });

  const inv = runMain(["inventory", "--target", target, "--out", out, "--profile", "alpha", "--ownership", "akili"]);
  assert.equal(inv.code, 0, inv.text);
  const cdk = inv.json.sources.find((s) => s.path === "cdkapp/cdk.json" || s.path.startsWith("cdkapp"));
  assert.ok(cdk, JSON.stringify(inv.json.sources));
  assert.equal(cdk.status, "not-read");
  assert.match(cdk.reason, /CDK app \(no synthesized template\)/);
  const invDoc = readJson(path.join(out, "inventory.json"));
  const cdkDoc = invDoc.sources.find((s) => s.path === cdk.path);
  assert.ok(JSON.stringify(cdkDoc).includes("npx cdk synth"), JSON.stringify(cdkDoc));

  const est = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "us-east-1", "--source", "template.json", "--prices", "refresh"]);
  assert.equal(est.code, 0, est.text);
  assert.equal(fs.existsSync(marker), false, "BUT it must NOT run synth or any target code");
  for (const argv of [...inv.calls, ...est.calls]) aws.classify(argv); // throws on anything outside the nine shapes
});

// ---------- FR-12: output location and re-run rules for `estimate` ----------

test("FR-12 out-of-repo output for estimate: the target tree is byte-identical and no docs/finops appears", (t) => {
  const { target, out } = stageGolden(t, { withPrices: true });
  const before = snapshot(target);
  const r = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "us-east-1", "--ownership", "akili", "--prices", "cached"]);
  assert.equal(r.code, 0, r.text);
  assert.deepEqual(snapshot(target), before);
  assert.equal(fs.existsSync(path.join(target, "docs")), false);
  assert.ok(listFiles(out).includes(`estimates/${DATE}.json`));
});

test("FR-12 existing assumptions and cached re-run: assumptions.json and prices.json keep their bytes and are never in `written`", (t) => {
  const { target, out } = stageGolden(t, { withPrices: true });
  // A user value the skeleton would never produce, so an overwrite cannot go unnoticed.
  const asm = readJson(path.join(out, "assumptions.json"));
  asm.note = "user edited: keep me";
  fs.writeFileSync(path.join(out, "assumptions.json"), JSON.stringify(asm, null, 1));
  const asmBytes = fs.readFileSync(path.join(out, "assumptions.json"));
  const priceBytes = fs.readFileSync(path.join(out, "prices.json"));
  const args = ["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "us-east-1", "--ownership", "akili", "--prices", "cached"];
  for (let i = 0; i < 2; i++) {
    const r = runMain(args);
    assert.equal(r.code, 0, r.text);
    assert.equal(r.json.skeletonCreated, false);
    assert.ok(!r.json.written.includes("assumptions.json") && !r.json.written.includes("prices.json"), r.json.written.join(","));
    assert.deepEqual(r.calls, [], "cached mode makes no AWS call");
  }
  assert.ok(fs.readFileSync(path.join(out, "assumptions.json")).equals(asmBytes), "never overwritten");
  assert.ok(fs.readFileSync(path.join(out, "prices.json")).equals(priceBytes), "replaced only when prices are refreshed");
});

// ---------- FR-11: a leak the user put in assumptions.json never reaches stdout or a generated file ----------

test("FR-11 an ARN in a user operation name: no generated file and no stdout carries the account or the ARN", (t) => {
  const { target, out } = stageGolden(t, { withPrices: true });
  const asm = readJson(path.join(out, "assumptions.json"));
  const leaky = `checkout ${USER_ARN}`;
  asm.operations[0].name = leaky;
  for (const sc of asm.scenarios) sc.operations = { [leaky]: sc.operations.checkout };
  fs.writeFileSync(path.join(out, "assumptions.json"), JSON.stringify(asm, null, 2));
  const r = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "us-east-1", "--ownership", "akili", "--prices", "cached"]);
  assert.ok(r.code === 0 || r.code === 2, `exit ${r.code}`);
  assert.ok(!r.text.includes(ACCT) && !r.text.includes("arn:aws"), r.text);
  if (r.code === 2) {
    assert.equal(r.json.refused, "redaction");
    assert.ok(r.json.file && !fs.existsSync(path.join(out, r.json.file)), `the refused file ${r.json.file} is not written`);
  }
  for (const rel of listFiles(out).filter((f) => f !== "assumptions.json")) {
    const text = fs.readFileSync(path.join(out, rel), "utf8");
    assert.deepEqual(redact.scan(text), [], `${rel} passes the gate`);
  }
});

test("FR-11 / FR-10 a combined token figure with an ARN-bearing name: exit 3 names the rule, never the value", (t) => {
  const { target, out } = stageGolden(t, { withPrices: true });
  const asm = readJson(path.join(out, "assumptions.json"));
  asm.operations[0].perOperation.bedrock = [{ logicalId: USER_ARN, modelId: "synthetic.model", tokens: { value: 1000, source: "declared" } }];
  fs.writeFileSync(path.join(out, "assumptions.json"), JSON.stringify(asm));
  const r = runMain(["estimate", "--target", target, "--out", out, "--profile", "alpha", "--prices", "cached"]);
  assert.equal(r.code, 3);
  assert.deepEqual(r.json, { error: "bad-assumptions", reason: "tokens must be split into input and output" });
  assert.ok(!r.text.includes(ACCT));
});

// ---------- FR-9 Ambiguous match: neither first nor average, whatever the order ----------

test("FR-9 ambiguous: two distinct SKUs give no record in either list order, never the first one and never a mean", () => {
  const fx = readJson(path.join(FIXTURES, "prices", "two-distinct-sqs.json"));
  const list = fx.PriceList.map((e) => JSON.stringify(e));
  const prepared = prices.prepare({ ruleKey: "sqs.queue", driver: "requests", region: "us-east-1" });
  for (const order of [list, list.slice().reverse()]) {
    const picked = prices.select(prepared, order, "2026-12-01");
    assert.equal(picked.record, undefined, JSON.stringify(picked));
    assert.equal(picked.reason, "ambiguous price: 2 matches");
  }
});

// ---------- FR-7 / §8 mutation gate: dropping one resource turns the count ----------

test("FR-7 mutation: dropping one resource from a source lowers exactly that type's count by one", (t) => {
  const dir = tmp(t);
  const tpl = readJson(path.join(GOLDEN, "target", "template.json"));
  const full = path.join(dir, "full");
  const cut = path.join(dir, "cut");
  fs.mkdirSync(full);
  fs.mkdirSync(cut);
  fs.writeFileSync(path.join(full, "template.json"), JSON.stringify(tpl));
  delete tpl.Resources.JobsQueue;
  fs.writeFileSync(path.join(cut, "template.json"), JSON.stringify(tpl));
  const a = discover.inventory(full).sources[0];
  const b = discover.inventory(cut).sources[0];
  assert.equal(a.resources.length, 6);
  assert.equal(b.resources.length, 5);
  assert.equal(a.counts.byType["AWS::SQS::Queue"], 1);
  assert.equal(b.counts.byType["AWS::SQS::Queue"], undefined);
  const others = (c) => Object.entries(c.counts.byType).filter(([k]) => k !== "AWS::SQS::Queue");
  assert.deepEqual(others(b), others(a));
});

// ---------- one real child process through the shipped stub: estimate --prices refresh ----------

test("child process: estimate --prices refresh through the stub; AWS_PROFILE never reaches the CLI; only allowlisted argv", (t) => {
  const { dir, target, out } = stageGolden(t);
  const emptyBin = path.join(dir, "empty-bin");
  fs.mkdirSync(emptyBin);
  const stub = path.join(dir, "aws-stub.cjs");
  fs.copyFileSync(STUB_SOURCE, stub);
  const log = path.join(dir, "stub.log");
  const scenario = path.join(dir, "scenario.json");
  const sqs = readJson(path.join(FIXTURES, "prices", "sqs.json"));
  const encoded = { FormatVersion: "aws_v1", PriceList: sqs.PriceList.map((e) => JSON.stringify(e)) };
  fs.writeFileSync(scenario, JSON.stringify({ "pricing get-products": { stdout: JSON.stringify(encoded) }, "configure get region": { stdout: "us-east-1\n" } }));
  const env = { PATH: emptyBin, TMPDIR: dir, TEMP: dir, TMP: dir, AKILI_AWS_BIN: process.execPath, AKILI_AWS_STUB: stub, STUB_LOG: log, STUB_SCENARIO: scenario, AWS_PROFILE: "unrelated-account", AWS_REGION: "ap-south-1" };
  if (process.platform === "win32" && process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
  const r = spawnSync(process.execPath, [FINOPS, "estimate", "--target", target, "--out", out, "--profile", "alpha", "--ownership", "akili", "--prices", "refresh"], { env, cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.startsWith(`Date (UTC): `));
  const rows = fs.readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  assert.ok(rows.some((row) => row.argv[0] === "pricing" && row.argv[1] === "get-products"), "the refresh path really ran");
  for (const row of rows) {
    SEEN_ARGV.push(row.argv);
    assert.ok(!("AWS_PROFILE" in row.env) && !("AWS_REGION" in row.env), JSON.stringify(row.env));
    aws.classify(row.argv);
  }
  const written = readJson(path.join(out, "prices.json"));
  const sqsRecord = written.prices.find((p) => p.usageType === "Requests-RBP");
  assert.ok(sqsRecord, "the standard-queue SKU was selected from the three SQS SKUs");
  assert.ok(!written.prices.some((p) => /FIFO|Fair/.test(p.usageType)), "the FIFO and Fair SKUs are never selected for a standard queue");
});

// ---------- NFR-1: built-ins only ----------

test("NFR-1 built-ins only: every require in finops.cjs and the 13 lib modules is a Node built-in or a sibling script that exists", () => {
  const libDir = path.join(SCRIPTS, "lib");
  const libs = fs.readdirSync(libDir).filter((f) => f.endsWith(".cjs"));
  assert.equal(libs.length, 13);
  const files = [FINOPS, ...libs.map((f) => path.join(libDir, f))];
  const builtins = new Set(builtinModules);
  let seen = 0;
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    assert.ok(!/\bimport\s*\(/.test(text) && !/^\s*import\s/m.test(text), `${path.basename(file)} uses no ESM import`);
    for (const m of text.matchAll(/require\(\s*([^)]*)\)/g)) {
      seen++;
      const arg = m[1].trim();
      assert.match(arg, /^"[^"]+"$/, `${path.basename(file)}: require takes a string literal, got ${arg}`);
      const name = arg.slice(1, -1);
      if (name.startsWith("./")) assert.ok(fs.existsSync(path.join(path.dirname(file), name)), `${name} exists`);
      else assert.ok(builtins.has(name.replace(/^node:/, "")), `${path.basename(file)} requires non-built-in ${name}`);
    }
  }
  assert.ok(seen >= 30, `the scan saw the requires: ${seen}`);
});

// ---------- NFR-5: shipped fixtures are synthetic ----------

test("NFR-5 synthetic fixtures: no account number, ARN account, access key or e-mail in test/fixtures/finops", () => {
  const files = listFiles(FIXTURES);
  assert.ok(files.length >= 40, `fixtures found: ${files.length}`);
  const twelve = new Set();
  for (const rel of files) {
    const text = fs.readFileSync(path.join(FIXTURES, rel), "utf8");
    for (const m of text.matchAll(/(?<![0-9])[0-9]{12}(?![0-9])/g)) twelve.add(m[0]);
    for (const m of text.matchAll(/arn:aws[a-z-]*:[^:"\s]*:[^:"\s]*:([^:"\s]*):/g)) assert.ok(!/^[0-9]{12}$/.test(m[1]), `${rel}: ARN with a numeric account`);
    assert.ok(!/\b(AKIA|ASIA)[A-Z0-9]{16}\b/.test(text), `${rel}: access key id`);
    assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text), `${rel}: e-mail address`);
  }
  // The only 12-digit runs are Price List tier bounds (endRange-style numbers), never an account.
  assert.deepEqual([...twelve].sort(), ["100000000000", "200000000000"]);
});

// ---------- NFR-3 / NFR-4: sweep ----------

test("sweep NFR-3 / NFR-4: every argv any runner or stub in this file received is allowlisted; no paid service appears", () => {
  assert.ok(SEEN_ARGV.length >= 10, `non-vacuous: ${SEEN_ARGV.length}`);
  const shapes = new Set();
  for (const argv of SEEN_ARGV) {
    const shape = aws.classify(argv);
    shapes.add(shape.kind === "probe" ? `probe:${shape.name}` : shape.shown);
  }
  assert.ok(shapes.has("pricing get-products"), [...shapes].join(","));
  for (const s of shapes) assert.ok(!/^(ce|cloudwatch|logs|athena|resourcegroupstaggingapi)\b/.test(s), s);
});
