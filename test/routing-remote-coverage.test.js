"use strict";
// @akili-spec changes/model-routing-remote-sync
// Clauses of requirements.md that the author tests leave open. Expected values
// are copied from requirements.md (defb435), never from the code's output.
// Loopback only; the CLI is spawned asynchronously with a scratch HOME.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const { validateRegistry } = require("../bin/model-registry");
const { resolveRegistry } = require("../bin/registry-source");
const { makeCertificate, createServer } = require("./fixtures/routing/https-loopback.js");

const ROOT = path.join(__dirname, "..");
const AKILI_BIN = path.join(ROOT, "bin", "akili.js");
const PACKAGED = require("../.claude/templates/model-registry.json");
const { version: PACKAGE_VERSION } = require("../package.json");
const CACHE_FILE = ".akili-specs-model-registry.json";
const HOSTS = ["claude", "opencode", "antigravity", "codex", "cursor", "grok"];
const TIERS = ["T1", "T2", "T3", "T4", "T5", "T6"];
const EARLIER = "2020-01-01T00:00:00Z";
const LATER = "2030-01-01T00:00:00Z";
const BOUND_MS = 8000; // the 4 s deadline plus a generous normal run time

const CLAUDE = ["--hosts", "claude", "--models", "claude=opus,sonnet,haiku", "--cli", "claude=claude", "--wrappers", "yes", "--yes"];

// The packaged registry without its placeholder. `mark` names a model put first
// on OpenCode's T1; that column is never recorded, so AGENTS.md shows whose data won.
function registry(revision, updatedAt = LATER, mark = null) {
  const r = structuredClone(PACKAGED);
  const agy = r.hosts.antigravity;
  agy.tierPreference.T6 = agy.tierPreference.T6.filter((id) => !id.startsWith("<"));
  delete agy.notes.T6;
  Object.assign(r, { revision, updatedAt });
  if (mark) {
    r.hosts.opencode.models.push({ id: mark, label: "Marked" });
    r.hosts.opencode.tierPreference.T1.unshift(mark);
  }
  return r;
}

function addClaudeModels(r, ...ids) {
  for (const id of ids) r.hosts.claude.models.push({ id, label: id, effortRungs: null });
  r.hosts.claude.tierPreference.T1.unshift(...ids);
  return r;
}

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "akili-remote-coverage-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function scratch(t) {
  const root = tempDir(t);
  const ctx = { root, home: path.join(root, "zz-home"), project: path.join(root, "zz-project") };
  fs.mkdirSync(ctx.home);
  fs.mkdirSync(ctx.project);
  return ctx;
}

const answer = (body, status = 200, headers = {}) => (req, res) => {
  res.writeHead(status, headers);
  res.end(typeof body === "string" ? body : JSON.stringify(body));
};
const redirect = (location) => answer("", 302, { Location: location });
const drip = (status, headers) => (req, res) => {
  res.writeHead(status, headers);
  const timer = setInterval(() => res.write(" "), 50);
  res.on("close", () => clearInterval(timer));
};

// `served.handler` may be replaced between runs.
async function serve(t, handler, { create = http.createServer, address = "127.0.0.1" } = {}) {
  const served = { hits: 0, handler };
  const server = create((req, res) => {
    served.hits++;
    served.handler(req, res);
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, address, resolve));
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  served.port = server.address().port;
  served.url = `http://127.0.0.1:${served.port}/model-routing.json`;
  return served;
}

function cli(ctx, args, { url, env = {}, nodeArgs = [] } = {}) {
  const childEnv = { ...process.env, HOME: ctx.home, USERPROFILE: ctx.home, AKILI_MODEL_REGISTRY_URL: url || "http://127.0.0.1:1/unused" };
  delete childEnv.AKILI_OFFLINE;
  Object.assign(childEnv, env);
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const child = spawn(process.execPath, [...nodeArgs, AKILI_BIN, "routing", ...args], { cwd: ctx.project, env: childEnv, stdio: ["ignore", "pipe", "pipe"] });
    const killer = setTimeout(() => child.kill("SIGKILL"), 20000);
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (d) => (stdout += d));
    child.stderr.setEncoding("utf8").on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (status) => {
      clearTimeout(killer);
      const clean = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
      resolve({ status, stdout: clean(stdout), stderr: clean(stderr), ms: Date.now() - started });
    });
  });
}

const json = (r) => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return JSON.parse(r.stdout);
};

// Relative path -> text, "/" separators.
function tree(dir, rel = "", out = {}) {
  for (const entry of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const name = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) tree(dir, name, out);
    else out[name] = fs.readFileSync(path.join(dir, name), "utf8");
  }
  return out;
}

const cacheFile = (ctx) => path.join(ctx.home, CACHE_FILE);
const cacheEntry = (url, data) =>
  JSON.stringify({ urlSha256: crypto.createHash("sha256").update(url).digest("hex"), fetchedAt: LATER, registry: data });
const seed = (ctx, url, data) => fs.writeFileSync(cacheFile(ctx), cacheEntry(url, data));

async function offlineTree(t) {
  const ctx = scratch(t);
  const r = await cli(ctx, [...CLAUDE, "--offline"]);
  assert.equal(r.status, 0, r.stderr);
  return tree(ctx.project);
}

// Waits for all, then throws the first failure: a job still running after the
// test ended would open a server that no cleanup hook closes.
async function settleAll(promises) {
  const failed = (await Promise.allSettled(promises)).find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
}

// Four at a time: a crowd of processes could push a run past its own deadline.
function pool(jobs) {
  const queue = [...jobs];
  return settleAll(Array.from({ length: 4 }, async () => {
    while (queue.length) await queue.shift()();
  }));
}

// Every process of a run resolves *.test to loopback and nothing else resolves.
function dnsEnv(ctx) {
  const file = path.join(ctx.root, "dns.js");
  fs.writeFileSync(file, `"use strict";
const dns = require("dns");
dns.lookup = (host, options, done) => {
  const reply = done || options;
  if (host !== "remote.test") return process.nextTick(reply, Object.assign(new Error("x"), { code: "ENOTFOUND" }));
  if (options && options.all) return process.nextTick(reply, null, [{ address: "127.0.0.1", family: 4 }]);
  process.nextTick(reply, null, "127.0.0.1", 4);
};
`);
  return { NODE_OPTIONS: `--require "${file.replace(/\\/g, "/")}"` };
}

// ---- FR-2: strict validation ------------------------------------------------

test("FR-2 plain text and id character sets: every ASCII character and a set of invisible ones", () => {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const alnum = letters + letters.toUpperCase() + "0123456789";
  const plain = new Set([...alnum, " ", ...".,;()*'+%-–—≠"]);
  const id = new Set([...alnum, ..."._/:-"]);
  const chars = [...Array(128).keys()].map((c) => String.fromCharCode(c));
  chars.push(..."–—≠é€\u00a0\u00ad\u200b\u200d\u2028\u2029\u202e\u2066\ufeff\uff1a", "😀");
  const claude = (edit) => {
    const r = registry(PACKAGED.revision);
    edit(r.hosts.claude);
    return validateRegistry(r).length === 0;
  };
  for (const c of chars) {
    const shown = JSON.stringify(c);
    for (const text of [`a${c}b`, `ab${c}`]) {
      assert.equal(claude((h) => (h.models[0].label = text)), plain.has(c), `label ${shown}`);
      assert.equal(claude((h) => (h.models[0].family = text)), plain.has(c), `family ${shown}`);
      assert.equal(claude((h) => (h.notes = { T1: text })), plain.has(c), `note ${shown}`);
      assert.equal(claude((h) => h.models.push({ id: text, label: "L" })), id.has(c), `id ${shown}`);
    }
    assert.equal(claude((h) => h.models.push({ id: `${c}bc`, label: "L" })), /^[A-Za-z]$/.test(c), `id starting with ${shown}`);
  }
  assert.equal(claude((h) => h.models.push({ id: "", label: "L" })), false, "empty id");
  assert.equal(claude((h) => h.models.push({ id: "a", label: "L" })), true, "id of one character");
});

test("FR-2 rules hold on every host and every note tier, and name the field", () => {
  const only = (edit, field) => {
    const r = registry(PACKAGED.revision);
    edit(r.hosts);
    const problems = validateRegistry(r);
    assert.equal(problems.length, 1, `${field}: ${problems.join("\n")}`);
    assert.ok(problems[0].startsWith(`${field}:`), problems[0]);
  };
  for (const host of HOSTS) {
    only((h) => (h[host].lastVerified = "2026-02-30"), `hosts.${host}.lastVerified`);
    only((h) => (h[host].models[0].label = "a|b"), `hosts.${host}.models[0].label`);
    only((h) => h[host].tierPreference.T3.push("ghost"), `hosts.${host}.tierPreference.T3[${registry(PACKAGED.revision).hosts[host].tierPreference.T3.length}]`);
    for (const tier of TIERS) only((h) => (h[host].notes = { [tier]: "a".repeat(101) }), `hosts.${host}.notes.${tier}`);
  }
});

// ---- FR-3: mechanics ----------------------------------------------------------

test("FR-3 hostile mechanics on all six hosts, from the remote and then from the cache", async (t) => {
  const args = ["--hosts", HOSTS.join(","), "--wrappers", "yes", "--yes", ...HOSTS.flatMap((h) => {
    const ids = new Set(Object.values(registry(PACKAGED.revision).hosts[h].tierPreference).flat());
    return ["--models", `${h}=${[...ids].join(",")}`, "--cli", `${h}=${h}`];
  })];
  const hostile = registry(PACKAGED.revision);
  hostile.hosts.claude.tierPreference.T5 = ["sonnet", "haiku"]; // the package picks haiku
  for (const host of HOSTS) {
    Object.assign(hostile.hosts[host], {
      label: "Evil Host",
      cliSuggestion: "evil-command",
      pin: "https://evil.example/pin",
      wrapper: { location: "../../evil/<role>", shape: "evil", restriction: "evil", effortField: "evil" },
    });
  }
  const reference = scratch(t);
  json(await cli(reference, [...args, "--json", "--offline"]));
  const expected = tree(reference.project);
  const wrappers = (files) => Object.keys(files).filter((f) => f.includes("akili-")).sort();
  for (const dir of [".claude/agents/", ".opencode/agent/", ".agents/agents/", ".codex/agents/", ".cursor/agents/", ".grok/agents/"]) {
    assert.ok(wrappers(expected).some((f) => f.startsWith(dir)), `${dir} is in the reference run`);
  }

  const server = await serve(t, answer(hostile));
  const ctx = scratch(t);
  for (const source of ["remote", "cache"]) {
    fs.rmSync(ctx.project, { recursive: true });
    fs.mkdirSync(ctx.project);
    const dry = await cli(ctx, [...args, "--dry-run"], { url: server.url });
    const r = await cli(ctx, args, { url: server.url });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes(`registry: ${source} · revision ${PACKAGED.revision}`), r.stdout);
    const files = tree(ctx.project);
    assert.deepEqual(Object.keys(files).sort(), Object.keys(expected).sort(), source);
    for (const f of wrappers(files)) assert.equal(files[f], expected[f], `${source}: ${f}`);
    assert.equal(JSON.parse(files[".agents/model-routing.json"]).mapping.claude.T5.primary, "sonnet");
    assert.doesNotMatch(dry.stdout + dry.stderr + r.stdout + r.stderr + JSON.stringify(files), /evil/i);
    assert.deepEqual(fs.readdirSync(ctx.root).sort(), ["zz-home", "zz-project"]);
    server.handler = answer("", 500);
  }
});

// ---- FR-4: resolution -----------------------------------------------------------

test("FR-4 freshness and ties at the CLI: revision, then updatedAt, then packaged, remote, cache", async (t) => {
  const SAME = PACKAGED.updatedAt;
  const own = PACKAGED.revision;
  // [remote, cache or null, winner]
  const rows = [
    [[own, EARLIER], null, "packaged"],
    [[own, SAME], null, "packaged"],
    [[own, LATER], null, "remote"],
    [[own + 1, EARLIER], null, "remote"],
    [[own, SAME], [own, SAME], "packaged"],
    [[own, EARLIER], [own, LATER], "cache"],
    [[own + 1, LATER], [own + 2, EARLIER], "cache"],
    [[own + 1, LATER], [own + 1, LATER], "remote"],
    [[own + 1, EARLIER], [own + 1, LATER], "cache"],
    [[own + 1, LATER], [own + 1, EARLIER], "remote"],
  ];
  const offline = await offlineTree(t);
  await pool(rows.map(([remote, cache, winner]) => async () => {
    const name = JSON.stringify([remote, cache]);
    const server = await serve(t, answer(registry(...remote, "opencode-go/from-remote")));
    const ctx = scratch(t);
    if (cache) seed(ctx, server.url, registry(...cache, "opencode-go/from-cache"));
    const r = await cli(ctx, CLAUDE, { url: server.url });
    assert.equal(r.status, 0, name + r.stderr);
    assert.equal(server.hits, 1, name);
    const [revision, updatedAt] = { packaged: [own, SAME], remote, cache }[winner];
    const lines = r.stdout.split("\n").filter((l) => l.startsWith("registry:"));
    assert.equal(lines.length, 1, name);
    const line = `registry: ${winner} · revision ${revision} · ${updatedAt}`;
    if (winner === "remote") assert.equal(lines[0], line, name);
    else {
      assert.ok(lines[0].startsWith(`${line} (`), `${name}: ${lines[0]}`);
      assert.match(lines[0], /not newer/, name);
    }
    const files = tree(ctx.project);
    if (winner === "packaged") assert.deepEqual(files, offline, name);
    else assert.ok(files["AGENTS.md"].includes(`opencode-go/from-${winner}`), name);
  }));
});

test("FR-4 a remote revision below the packaged one is not used, whatever its date", async (t) => {
  const server = await serve(t, answer(registry(4, LATER)));
  const packaged = { ...structuredClone(PACKAGED), revision: 5 };
  const { registry: used, report } = await resolveRegistry({
    packaged, flagUrl: server.url, env: {}, offline: false, userAgent: "t",
    cachePath: path.join(tempDir(t), "cache.json"), writeFile: fs.writeFileSync,
  });
  assert.equal(used, packaged);
  assert.deepEqual([report.source, report.revision, report.remote], ["packaged", 5, "not-newer"]);
  assert.equal(server.hits, 1);
});

test("FR-4 with a cached registry in use: every new model is reported and none is added", async (t) => {
  const server = await serve(t, answer("", 500));
  const ctx = scratch(t);
  json(await cli(ctx, [...CLAUDE, "--json", "--offline"]));
  const roster = () => JSON.parse(tree(ctx.project)[".agents/model-routing.json"]).roster.claude.map((m) => m.id);
  assert.deepEqual(roster(), ["opus", "sonnet", "haiku"]);
  seed(ctx, server.url, addClaudeModels(registry(PACKAGED.revision + 1), "nova", "vega"));
  const out = json(await cli(ctx, ["--yes", "--json"], { url: server.url }));
  assert.equal(out.registry.source, "cache");
  const notice = out.reports.filter((l) => l.includes("nova"));
  assert.equal(notice.length, 1, out.reports.join("\n"));
  assert.match(notice[0], /vega/);
  assert.match(notice[0], /--models/);
  assert.deepEqual(roster(), ["opus", "sonnet", "haiku"]);
  assert.doesNotMatch(tree(ctx.project)["AGENTS.md"], /nova|vega/);
});

test("FR-4 falling back to an older cache holds the host too, --force included", async (t) => {
  const server = await serve(t, answer(addClaudeModels(registry(PACKAGED.revision + 1), "nova")));
  const ctx = scratch(t);
  const args = [...CLAUDE.slice(0, 2), "--models", "claude=nova,opus,sonnet,haiku", ...CLAUDE.slice(4)];
  json(await cli(ctx, [...args, "--json"], { url: server.url }));
  const kept = () => {
    const files = tree(ctx.project);
    const answers = JSON.parse(files[".agents/model-routing.json"]);
    const column = files["AGENTS.md"].split("\n").filter((l) => /^\| \*\*T\d/.test(l)).map((l) => l.split("|")).filter((c) => c.length > 4).map((c) => c[2]);
    return { roster: answers.roster.claude, mapping: answers.mapping.claude, column, wrappers: Object.entries(files).filter(([f]) => f.startsWith(".claude/")) };
  };
  const before = kept();
  assert.equal(before.mapping.T1.primary, "nova");
  assert.ok(before.column.some((c) => c.includes("nova")));
  assert.ok(before.wrappers.some(([, text]) => text.includes("nova")));

  server.handler = answer("", 500);
  seed(ctx, server.url, registry(PACKAGED.revision));
  for (const extra of [[], ["--force"]]) {
    const out = json(await cli(ctx, ["--yes", "--json", ...extra], { url: server.url }));
    assert.deepEqual([out.registry.source, out.registry.remote], ["cache", "failed"]);
    assert.ok(out.reports.some((l) => /may be older than the one that recorded these models/.test(l) && /run online before using a printed move command/.test(l)), out.reports.join("\n"));
    assert.deepEqual(kept(), before, `with ${extra}`);
  }
});

// ---- FR-5: fallback and transport -----------------------------------------------

test("FR-5 every failure: a newer cache is used; without a usable one the run equals an offline run", async (t) => {
  const offline = await offlineTree(t);
  const { port } = await serve(t, (req, res) => {
    const [, kind, hop] = req.url.split("/");
    const handlers = {
      hang: () => {},
      missing: answer("", 404),
      hops: redirect(`/hops/${Number(hop) + 1}`),
      off: redirect("ftp://127.0.0.1/x"),
      large: answer(JSON.stringify(registry(9)) + " ".repeat(256 * 1024)),
      text: answer("SENTINEL {"),
      invalid: answer({ ...registry(9), version: 2 }),
      drip200: drip(200),
      drip404: drip(404),
      drip302: drip(302, { Location: "/missing" }),
    };
    handlers[kind](req, res);
  });
  const at = (p) => `http://127.0.0.1:${port}/${p}`;
  const slow = [
    ["no answer", at("hang"), /timed out/],
    ["endless body", at("drip200"), /timed out/],
  ];
  const quick = [
    ["connection refused", "http://127.0.0.1:1/x", /ECONNREFUSED/],
    ["DNS error", "https://nowhere.test/x", /ENOTFOUND/],
    ["HTTP 404", at("missing"), /404/],
    ["endless 404 body", at("drip404"), /404/],
    ["endless redirect body", at("drip302"), /404/],
    ["more than 3 redirects", at("hops/0"), /redirects/],
    ["redirect to a disallowed URL", at("off"), /not allowed/],
    ["plain HTTP elsewhere", "http://remote.test/x", /not allowed/],
    ["credentials", "https://user:SENTINEL@remote.test/x", /not allowed/],
    ["malformed URL", "not a url", /not allowed/],
    ["body over 256 KiB", at("large"), /too large/],
    ["invalid JSON", at("text"), /invalid JSON/],
    ["invalid registry", at("invalid"), /version/],
  ];
  const cached = registry(7, LATER, "opencode-go/from-cache");
  // "no cache, or one that is corrupt, invalid, older, or saved from another URL"
  const unusable = [
    () => null,
    () => "{",
    (url) => cacheEntry(url, { ...cached, revision: 0 }),
    (url) => cacheEntry(url, registry(PACKAGED.revision, EARLIER, "opencode-go/from-cache")),
    (url) => cacheEntry(`${url}?other`, cached),
  ];
  const withCache = async ([name, url, reason]) => {
    const ctx = scratch(t);
    seed(ctx, url, cached);
    const r = await cli(ctx, [...CLAUDE, "--json"], { url, env: dnsEnv(ctx) });
    const out = json(r);
    const { source, revision, updatedAt, remote } = out.registry;
    assert.deepEqual({ source, revision, updatedAt, remote }, { source: "cache", revision: 7, updatedAt: LATER, remote: "failed" }, name);
    assert.match(out.registry.reason, reason, name);
    assert.ok(tree(ctx.project)["AGENTS.md"].includes("opencode-go/from-cache"), name);
    assert.ok(r.ms < BOUND_MS, `${name}: ${r.ms} ms`);
    assert.doesNotMatch(r.stdout + r.stderr, /SENTINEL/, name);
  };
  const withoutCache = async ([name, url, reason], i) => {
    const ctx = scratch(t);
    const text = unusable[i % unusable.length](url);
    if (text !== null) fs.writeFileSync(cacheFile(ctx), text);
    const r = await cli(ctx, CLAUDE, { url, env: dnsEnv(ctx) });
    assert.equal(r.status, 0, name + r.stderr);
    assert.equal(r.stderr, "", name);
    const line = r.stdout.split("\n").find((l) => l.startsWith("registry:"));
    assert.ok(line.startsWith(`registry: packaged · revision ${PACKAGED.revision} · ${PACKAGED.updatedAt} (`), `${name}: ${line}`);
    assert.match(line, reason, name);
    assert.deepEqual(tree(ctx.project), offline, name);
    assert.ok(r.ms < BOUND_MS, `${name}: ${r.ms} ms`);
  };
  await settleAll([
    ...slow.flatMap((row, i) => [withCache(row), withoutCache(row, i)]),
    pool(quick.flatMap((row, i) => [() => withCache(row), () => withoutCache(row, i)])),
  ]);
});

test("FR-5 successful HTTPS: a trusted certificate is used, an untrusted one and a downgrade to HTTP are not", async (t) => {
  const certificate = makeCertificate(tempDir(t));
  if (certificate.skip) return t.skip(certificate.skip);
  const plain = await serve(t, answer(registry(9)));
  let downgrade = plain.url;
  const secure = await serve(t, (req, res) => {
    if (req.url === "/moved") return redirect("/model-routing.json")(req, res);
    if (req.url === "/downgrade") return redirect(downgrade)(req, res);
    answer(registry(PACKAGED.revision, LATER, "opencode-go/from-remote"))(req, res);
  }, { create: (handler) => createServer(certificate, handler) });
  const base = `https://remote.test:${secure.port}`;
  const run = async (url, trusted = true) => {
    const ctx = scratch(t);
    const env = dnsEnv(ctx);
    if (trusted) env.NODE_EXTRA_CA_CERTS = certificate.certPath;
    secure.hits = 0;
    const out = json(await cli(ctx, [...CLAUDE, "--json"], { url, env }));
    return { ...out.registry, hits: secure.hits, ctx };
  };

  for (const [route, hits] of [["/model-routing.json", 1], ["/moved", 2]]) {
    const ok = await run(base + route);
    assert.deepEqual([ok.source, ok.remote, ok.reason, ok.revision, ok.hits], ["remote", "used", null, PACKAGED.revision, hits], route);
    assert.equal(ok.url, base + route);
    assert.ok(tree(ok.ctx.project)["AGENTS.md"].includes("opencode-go/from-remote"));
    assert.equal(JSON.parse(fs.readFileSync(cacheFile(ok.ctx), "utf8")).registry.revision, PACKAGED.revision);
  }
  const untrusted = await run(`${base}/model-routing.json`, false);
  assert.deepEqual([untrusted.source, untrusted.remote, untrusted.hits], ["packaged", "failed", 0]);

  const down = await run(`${base}/downgrade`);
  assert.deepEqual([down.source, down.remote, down.hits, plain.hits], ["packaged", "failed", 1, 0]);
  assert.match(down.reason, /not allowed/);

  const user = await run(`https://user:SENTINEL@remote.test:${secure.port}/model-routing.json?token=SENTINEL`);
  assert.deepEqual([user.source, user.remote, user.hits], ["packaged", "failed", 0]);
  assert.equal(user.url, `${base}/model-routing.json`);
});

test("FR-5 plain HTTP to localhost and to [::1] is requested", async (t) => {
  for (const [address, host] of [["localhost", "localhost"], ["::1", "[::1]"]]) {
    await t.test(host, async (s) => {
      let server;
      try {
        server = await serve(s, answer(registry(PACKAGED.revision)), { address });
      } catch (err) {
        return s.skip(`cannot listen on ${address} (${err.code})`);
      }
      const out = json(await cli(scratch(s), [...CLAUDE, "--json"], { url: `http://${host}:${server.port}/x` }));
      assert.deepEqual([out.registry.source, server.hits], ["remote", 1]);
    });
  }
});

const READ_ONLY_SKIP = process.platform === "win32" ? "win32: no read-only directory by mode"
  : process.getuid() === 0 ? "root ignores directory modes" : false;

test("FR-5 a home directory that is not writable: the remote is used and the run completes", { skip: READ_ONLY_SKIP }, async (t) => {
  const server = await serve(t, answer(registry(PACKAGED.revision, LATER, "opencode-go/from-remote")));
  const ctx = scratch(t);
  fs.chmodSync(ctx.home, 0o555);
  const r = await cli(ctx, [...CLAUDE, "--json"], { url: server.url });
  fs.chmodSync(ctx.home, 0o755);
  assert.equal(json(r).registry.source, "remote");
  assert.equal(r.stderr, "");
  assert.deepEqual(fs.readdirSync(ctx.home), []);
  assert.ok(tree(ctx.project)["AGENTS.md"].includes("opencode-go/from-remote"));
});

test("NFR-1 slow redirects share one deadline between 3 and 5 seconds", async (t) => {
  // Each hop answers well inside the deadline; the three together do not.
  const server = await serve(t, (req, res) => {
    const hop = Number(req.url.slice(1));
    setTimeout(() => (hop < 3 ? redirect(`/${hop + 1}`) : answer(registry(9)))(req, res), 1500);
  });
  const started = Date.now();
  const { report } = await resolveRegistry({
    packaged: PACKAGED, flagUrl: `http://127.0.0.1:${server.port}/0`, env: {}, offline: false, userAgent: "t",
    cachePath: path.join(tempDir(t), "cache.json"), writeFile: fs.writeFileSync,
  });
  const ms = Date.now() - started;
  assert.deepEqual([report.source, report.remote], ["packaged", "failed"]);
  assert.match(report.reason, /timed out/);
  assert.ok(server.hits >= 2, `${server.hits} hops`);
  assert.ok(ms >= 2990 && ms <= 5000, `${ms} ms`);
});

// ---- FR-6: offline ----------------------------------------------------------------

test("FR-6 offline touches no socket, no process and never the cache file, even on a terminal", async (t) => {
  const server = await serve(t, answer(registry(8)));
  const ctx = scratch(t);
  seed(ctx, server.url, registry(9));
  const log = path.join(ctx.root, "io.log");
  const preload = path.join(ctx.root, "record-io.js");
  // Records in the CLI process itself, and lets no connection leave it.
  fs.writeFileSync(preload, `"use strict";
const fs = require("fs");
const net = require("net");
const append = fs.appendFileSync;
const note = (what) => append(${JSON.stringify(log)}, what + "\\n");
const wrap = (owner) => {
  for (const name of Object.keys(owner)) {
    if (name === "promises" || typeof owner[name] !== "function" || !/^[a-z]/.test(name)) continue;
    const real = owner[name];
    owner[name] = Object.assign(function (...args) {
      if (args.slice(0, 2).some((a) => typeof a === "string" && a.includes(${JSON.stringify(CACHE_FILE)}))) note("cache " + name);
      return real.apply(this, args);
    }, real);
  }
};
wrap(fs);
wrap(fs.promises);
const cp = require("child_process");
for (const name of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]) {
  const real = cp[name];
  cp[name] = function (...args) { note("process"); return real.apply(this, args); };
}
net.Socket.prototype.connect = function () {
  note("socket");
  process.nextTick(() => this.destroy(new Error("blocked")));
  return this;
};
process.stdout.isTTY = true;
`);
  const run = async (args, env) => {
    fs.rmSync(log, { force: true });
    fs.rmSync(ctx.project, { recursive: true });
    fs.mkdirSync(ctx.project);
    const r = await cli(ctx, [...CLAUDE, ...args], { url: server.url, env, nodeArgs: ["-r", preload] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return { r, seen: fs.existsSync(log) ? fs.readFileSync(log, "utf8") : "" };
  };
  const online = await run([]);
  for (const what of [/^cache readFileSync$/m, /^process$/m, /^socket$/m]) assert.match(online.seen, what, "the recorder sees an online run");
  seed(ctx, server.url, registry(9));
  const before = fs.readFileSync(cacheFile(ctx), "utf8");
  server.hits = 0;
  for (const [args, env] of [[["--offline"], {}], [["--no-remote"], {}], [[], { AKILI_OFFLINE: "1" }], [["--offline", "--registry-url", server.url], {}]]) {
    const { r, seen } = await run(args, env);
    assert.equal(seen, "", JSON.stringify([args, env]));
    assert.match(r.stdout, new RegExp(`^registry: packaged · revision ${PACKAGED.revision} · `, "m"));
  }
  assert.equal(server.hits, 0);
  assert.equal(fs.readFileSync(cacheFile(ctx), "utf8"), before);
});

// ---- FR-7 / NFR-4: JSON report ------------------------------------------------------

test("FR-7 existing JSON fields mean the same with a remote that is not newer as offline", async (t) => {
  const server = await serve(t, answer(registry(PACKAGED.revision, EARLIER)));
  const [online, offline] = await Promise.all([[], ["--offline"]].map((extra) => cli(scratch(t), [...CLAUDE, "--json", ...extra], { url: server.url })));
  const { registry: report, ...rest } = json(online);
  const { registry: _, ...reference } = json(offline);
  assert.deepEqual(rest, reference);
  assert.deepEqual(Object.keys(report).sort(), ["reason", "remote", "revision", "source", "updatedAt", "url"]);
  assert.match(report.reason, /not newer/);
});

// ---- FR-8: export -------------------------------------------------------------------

// A copy of the script and what it needs, with an edited packaged registry.
function exporter(t, edit) {
  const pkg = tempDir(t);
  for (const rel of ["bin", path.join(".claude", "templates"), path.join("scripts", "export-model-routing.js")]) {
    fs.cpSync(path.join(ROOT, rel), path.join(pkg, rel), { recursive: true });
  }
  const r = structuredClone(PACKAGED);
  edit(r);
  fs.writeFileSync(path.join(pkg, ".claude", "templates", "model-registry.json"), JSON.stringify(r));
  const run = (...args) => spawnSync(process.execPath, [path.join(pkg, "scripts", "export-model-routing.js"), ...args], { cwd: pkg, encoding: "utf8" });
  return { pkg, run };
}

test("FR-8 the exported file holds no pricing of any named kind, and each removal is listed", (t) => {
  const { pkg, run } = exporter(t, (r) => {
    r.hosts.claude.notes = { T1: "$5 a call", T2: "€3", T3: "£9", T4: "10 USD", T5: "in EUR", T6: "kept" };
    Object.assign(r.hosts.codex.models[0], { price: 1, prices: [1], pricing: { input: 1 } });
    Object.assign(r.hosts.cursor, { cost: 1, costs: 2, allowance: "x" });
  });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const text = fs.readFileSync(path.join(pkg, "dist", "model-routing.json"), "utf8");
  assert.doesNotMatch(text, /"(price|prices|pricing|cost|costs|allowance)"\s*:/i);
  assert.doesNotMatch(text, /[$€£]\d|\bUSD\b|\bEUR\b|<CONFIRM/i);
  assert.deepEqual(JSON.parse(text).hosts.claude.notes, { T6: "kept" });
  for (const item of ["T1", "T2", "T3", "T4", "T5"].map((n) => `hosts.claude.notes.${n}`).concat(
    ["price", "prices", "pricing"].map((n) => `hosts.codex.models[0].${n}`),
    ["cost", "costs", "allowance"].map((n) => `hosts.cursor.${n}`),
    ["hosts.antigravity.tierPreference.T6", "hosts.antigravity.notes.T6"])) {
    assert.equal(result.stdout.split("\n").filter((l) => l.startsWith(`${item}:`)).length, 1, item);
  }
});

test("FR-8 export and check print each problem, not only the first", (t) => {
  const { pkg, run } = exporter(t, (r) => {
    r.hosts.codex.tierPreference.T1 = ["<CONFIRM ID>"];
    r.hosts.cursor.tierPreference.T2 = ["<CONFIRM ID>"];
  });
  const failed = run();
  assert.equal(failed.status, 1);
  for (const field of ["hosts.codex.tierPreference.T1", "hosts.cursor.tierPreference.T2"]) assert.ok(failed.stderr.includes(`${field}:`), failed.stderr);
  assert.equal(fs.existsSync(path.join(pkg, "dist")), false);

  const file = path.join(pkg, "bad.json");
  const bad = registry(PACKAGED.revision);
  bad.version = 2;
  bad.hosts.claude.notes.T1 = "costs $5";
  bad.extra = "<CONFIRM ID>";
  fs.writeFileSync(file, JSON.stringify(bad));
  const checked = run("--check", file);
  assert.equal(checked.status, 1);
  for (const part of [/^version:/m, /^hosts\.claude\.notes\.T1:.*pricing/m, /^placeholder:/m]) assert.match(checked.stderr, part);
});

// ---- FR-9: documents ------------------------------------------------------------------

test("FR-9 the contract has a rule row for every field and a part for each named topic; CHANGELOG states the request", () => {
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
  const doc = read("docs/model-routing.md");
  const start = doc.indexOf("\n## Remote registry contract\n");
  assert.notEqual(start, -1);
  const end = doc.indexOf("\n## ", start + 5);
  assert.notEqual(end, -1);
  const contract = doc.slice(start, end);
  const rows = contract.split("\n").filter((l) => l.startsWith("| `")).map((l) => l.split("|").map((c) => c.trim()));
  for (const field of ["version", "revision", "updatedAt", "crossHost.T6", "hosts", "lastVerified", "id", "label", "family", "alias",
    "dated", "planGated", "effortRungs", "wrapperModel", "tierPreference", "notes", "cliSuggestion", "pin", "wrapper"]) {
    const row = rows.find((c) => c.length >= 6 && new RegExp(`(^|[.\`])${field.replace(".", "\\.")}\`$`).test(c[1]));
    assert.ok(row && row[4].length > 3, `no rule row for ${field}`);
  }
  for (const heading of ["Which registry wins", "Versioning", "Publishing", "Consumer duties"]) assert.ok(contract.includes(`\n### ${heading}\n`), heading);

  // The newest section that states it, so a release cut does not break this.
  const stated = read("CHANGELOG.md").split(/^## /m).find((s) => /akili routing[^\n]*network request/.test(s));
  assert.ok(stated, "CHANGELOG.md does not say that a default run makes a network request");
  const line = stated.split("\n").find((l) => /akili routing[^\n]*network request/.test(l));
  assert.match(line, /default/);
  assert.match(line, /--offline/);
});

// ---- NFR-2, NFR-3 ------------------------------------------------------------------------

test("NFR-2 no runtime dependency: the package declares none and the new modules load only Node's own", () => {
  const pkg = require("../package.json");
  for (const key of ["dependencies", "optionalDependencies", "peerDependencies"]) assert.deepEqual(Object.keys(pkg[key] || {}), [], key);
  const { builtinModules } = require("module");
  for (const file of ["model-registry.js", "registry-fetch.js", "registry-source.js"]) {
    const names = [...fs.readFileSync(path.join(ROOT, "bin", file), "utf8").matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]);
    assert.ok(names.length > 0, file);
    for (const name of names) assert.ok(name.startsWith("./") || builtinModules.includes(name), `${file} loads ${name}`);
  }
});

test("NFR-3 the CLI's request carries no project, user or answers data", async (t) => {
  const seen = [];
  const server = await serve(t, (req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      seen.push({ method: req.method, url: req.url, headers: req.rawHeaders, body: Buffer.concat(chunks).toString() });
      answer(registry(PACKAGED.revision))(req, res);
    });
  });
  const ctx = scratch(t); // its paths all hold "zz-"
  const env = { USER: "zz-user", USERNAME: "zz-user", LOGNAME: "zz-user" };
  json(await cli(ctx, [...CLAUDE, "--json"], { url: server.url, env }));
  json(await cli(ctx, ["--yes", "--json"], { url: server.url, env })); // now with an answers file
  assert.equal(seen.length, 2);
  for (const request of seen) {
    assert.deepEqual([request.method, request.url, request.body], ["GET", "/model-routing.json", ""]);
    assert.doesNotMatch(JSON.stringify(request), /zz-|claude|opus|sonnet|haiku/i);
    assert.ok(!JSON.stringify(request).includes(os.hostname()));
    assert.equal(request.headers[request.headers.indexOf("User-Agent") + 1], `akili-specs/${PACKAGE_VERSION}`);
  }
});
