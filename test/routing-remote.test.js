"use strict";
// @akili-spec changes/model-routing-remote-sync
// `akili routing` with a remote registry, driven through the real CLI against
// loopback servers. The CLI is spawned asynchronously: the servers live in
// this process and could not answer a spawnSync child. Every run pins HOME and
// USERPROFILE to a scratch dir, and its registry URL is loopback or unused.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const AKILI_BIN = path.join(__dirname, "..", "bin", "akili.js");
const PACKAGED = require("../.claude/templates/model-registry.json");
const CACHE_FILE = ".akili-specs-model-registry.json";
const DEAD_URL = "http://127.0.0.1:1/model-routing.json"; // nothing listens on port 1
const NEWER_AT = "2030-01-01T00:00:00Z";
const PACKAGED_LINE = `registry: packaged · revision ${PACKAGED.revision} · ${PACKAGED.updatedAt}`;

const CLAUDE = ["--hosts", "claude", "--cli", "claude=claude", "--wrappers", "yes", "--yes"];
const PLAIN_MODELS = ["--models", "claude=opus,sonnet,haiku"];
const NOVA_MODELS = ["--models", "claude=nova,opus,sonnet,haiku"];

// The packaged registry, publishable, one revision ahead of the package.
function publishable() {
  const r = structuredClone(PACKAGED);
  const agy = r.hosts.antigravity;
  agy.tierPreference.T6 = agy.tierPreference.T6.filter((id) => !id.startsWith("<"));
  delete agy.notes.T6;
  r.revision = PACKAGED.revision + 1;
  r.updatedAt = NEWER_AT;
  return r;
}

// …with a Claude model the package does not have, first on T1.
function withNova() {
  const r = publishable();
  r.hosts.claude.models.push({ id: "nova", label: "Nova", alias: true, dated: false, effortRungs: null });
  r.hosts.claude.tierPreference.T1.unshift("nova");
  return r;
}

async function serve(t, body) {
  const server = http.createServer((req, res) => {
    served.hits++;
    if (typeof served.body === "function") return served.body(req, res);
    res.end(typeof served.body === "string" ? served.body : JSON.stringify(served.body));
  });
  const served = { hits: 0, body };
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  served.close = () => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });
  t.after(served.close);
  served.port = server.address().port;
  served.url = `http://127.0.0.1:${served.port}/model-routing.json`;
  return served;
}

function scratch(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "akili-routing-remote-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ctx = { root, home: path.join(root, "home"), project: path.join(root, "project") };
  fs.mkdirSync(ctx.home);
  fs.mkdirSync(ctx.project);
  return ctx;
}

// env: AKILI_OFFLINE is unset and the URL variable is a dead loopback port
// unless a test says otherwise.
function cli(ctx, args, { url = DEAD_URL, env = {}, nodeArgs = [], command = "routing" } = {}) {
  const childEnv = { ...process.env, HOME: ctx.home, USERPROFILE: ctx.home, AKILI_MODEL_REGISTRY_URL: url };
  delete childEnv.AKILI_OFFLINE;
  Object.assign(childEnv, env);
  return new Promise((resolve, reject) => {
    const started = process.hrtime.bigint();
    const child = spawn(process.execPath, [...nodeArgs, AKILI_BIN, command, ...args], {
      cwd: ctx.project,
      env: childEnv,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const killer = setTimeout(() => child.kill("SIGKILL"), 15000);
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (d) => (stdout += d));
    child.stderr.setEncoding("utf8").on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (status) => {
      clearTimeout(killer);
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      const clean = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
      resolve({ status, stdout: clean(stdout), stderr: clean(stderr), ms });
    });
  });
}

const json = (r) => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return JSON.parse(r.stdout);
};
const registryLines = (text) => text.split("\n").filter((l) => l.startsWith("registry:"));
const read = (ctx, rel) => fs.readFileSync(path.join(ctx.project, ...rel.split("/")), "utf8");
const cachePath = (ctx) => path.join(ctx.home, CACHE_FILE);
const cached = (ctx) => JSON.parse(fs.readFileSync(cachePath(ctx), "utf8"));

function tree(dir, rel = "", out = {}) {
  for (const name of fs.readdirSync(path.join(dir, rel)).sort()) {
    const r = rel ? `${rel}/${name}` : name;
    if (fs.statSync(path.join(dir, r)).isDirectory()) tree(dir, r, out);
    else out[r] = fs.readFileSync(path.join(dir, r), "utf8");
  }
  return out;
}

// The T1…T6 rows of the mapping table, split on "|": [2] is Claude Code, [3] OpenCode.
const mappingRows = (agentsMd) => agentsMd.split("\n").filter((l) => /^\| \*\*T\d/.test(l)).map((l) => l.split("|")).filter((cells) => cells.length > 4);
const isNewNotice = (l) => l.includes("new in this registry");
const isOlderNotice = (l) => l.includes("may be older than");
const isUrlHint = (l) => l.includes("same --registry-url");

test("newer remote: text line, its models, the cache; then the cache when the server stops", async (t) => {
  const registry = withNova();
  const opencode = registry.hosts.opencode; // never selected: its column is the remote's too
  opencode.models.push({ id: "opencode-go/nova-9", label: "Nova 9", alias: false, dated: false, effortRungs: null });
  opencode.tierPreference.T1.unshift("opencode-go/nova-9");
  const server = await serve(t, registry);
  const ctx = scratch(t);
  const first = await cli(ctx, [...CLAUDE, ...NOVA_MODELS], { url: server.url });
  assert.deepEqual(registryLines(first.stdout), [`registry: remote · revision ${PACKAGED.revision + 1} · ${NEWER_AT}`], first.stdout + first.stderr);
  assert.ok(first.stdout.indexOf("registry: ") < first.stdout.indexOf("created  AGENTS.md"), first.stdout);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(JSON.parse(read(ctx, ".agents/model-routing.json")).mapping.claude.T1.primary, "nova");
  const [t1] = mappingRows(read(ctx, "AGENTS.md"));
  assert.equal(t1[3].trim(), "`opencode-go/nova-9`", t1.join("|"));
  assert.equal(cached(ctx).registry.revision, PACKAGED.revision + 1);
  assert.equal(cached(ctx).urlSha256, crypto.createHash("sha256").update(server.url).digest("hex"));

  const before = tree(ctx.project);
  await server.close();
  const second = await cli(ctx, ["--yes"], { url: server.url });
  assert.deepEqual(registryLines(second.stdout), [`registry: cache · revision ${PACKAGED.revision + 1} · ${NEWER_AT} (ECONNREFUSED)`], second.stdout + second.stderr);
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(tree(ctx.project), before);
});

test("--json: one object, every earlier field kept, one added `registry`, no query string", async (t) => {
  const server = await serve(t, withNova());
  const ctx = scratch(t);
  const r = await cli(ctx, [...CLAUDE, ...NOVA_MODELS, "--json"], { url: `${server.url}?token=SECRET` });
  const out = json(r);
  assert.deepEqual(Object.keys(out), ["dryRun", "exitCode", "hosts", "writes", "restrictions", "authorAuditor",
    "placeholdersByColumn", "sectionBytes", "stale", "reports", "hints", "registry"]);
  assert.deepEqual(out.registry, { source: "remote", revision: PACKAGED.revision + 1, updatedAt: NEWER_AT, url: server.url, remote: "used", reason: null });
  assert.equal(r.stderr, "");
  assert.ok(!r.stdout.includes("SECRET"));

  const withUser = await cli(ctx, ["--yes", "--registry-url", server.url.replace("//", "//user:SECRET@") + "?token=SECRET"]);
  assert.deepEqual(registryLines(withUser.stdout).map((l) => l.includes("URL not allowed")), [true], withUser.stdout + withUser.stderr);
  assert.ok(!(withUser.stdout + withUser.stderr).includes("SECRET"));
});

test("a recorded host keeps its roster and is told what is new; a first-time host is not", async (t) => {
  const registry = withNova();
  registry.hosts.cursor.models.push({ id: "zeta-9", label: "Zeta 9", alias: false, dated: false, effortRungs: null });
  const server = await serve(t, registry);
  const ctx = scratch(t);
  json(await cli(ctx, [...CLAUDE, ...PLAIN_MODELS, "--offline", "--json"]));

  const notice = "Claude Code: new in this registry: nova. To use them, add them to the host's full --models list";
  const text = await cli(ctx, ["--yes"], { url: server.url });
  assert.ok(text.stdout.split("\n").includes(notice), text.stdout + text.stderr);
  const added = json(await cli(ctx, ["--yes", "--json", "--hosts", "claude,cursor", "--models", "cursor=grok-4.7,composer-2.5", "--cli", "cursor=agent"], { url: server.url }));
  assert.deepEqual(added.reports.filter(isNewNotice), [notice]); // nothing for cursor, though zeta-9 is new there
  assert.deepEqual(JSON.parse(read(ctx, ".agents/model-routing.json")).roster.claude.map((e) => e.id), ["opus", "sonnet", "haiku"]);

  const named = json(await cli(ctx, ["--yes", "--json", "--hosts", "claude", "--models", "claude=nova,opus,sonnet,haiku"], { url: server.url }));
  assert.deepEqual(named.reports.filter(isNewNotice), []);

  // Cursor is recorded now, with two of its packaged models: only the new one is news.
  const later = json(await cli(ctx, ["--yes", "--json", "--hosts", "claude,cursor"], { url: server.url }));
  assert.deepEqual(later.reports.filter(isNewNotice), ["Cursor: new in this registry: zeta-9. To use them, add them to the host's full --models list"]);
});

// What a held Claude host keeps: its recorded routing, fence column and wrappers.
function claudeRouting(ctx) {
  const files = tree(ctx.project);
  const answers = JSON.parse(files[".agents/model-routing.json"]);
  return {
    recorded: [answers.roster.claude, answers.mapping.claude],
    column: mappingRows(files["AGENTS.md"]).map((cells) => cells[2]),
    wrappers: Object.entries(files).filter(([name]) => name.startsWith(".claude/")),
  };
}

// A project routed with `nova`, which the packaged registry does not have.
async function novaProject(t) {
  const server = await serve(t, withNova());
  const ctx = scratch(t);
  json(await cli(ctx, [...CLAUDE, ...NOVA_MODELS, "--json"], { url: server.url }));
  return { server, ctx };
}

test("older registry, offline or after a failed fetch: host held, report added, its routing unchanged", async (t) => {
  const { server, ctx } = await novaProject(t);
  const before = claudeRouting(ctx);
  assert.ok(before.column.some((cell) => cell.includes("nova")) && before.wrappers.length > 0);
  for (const [args, remote] of [[["--offline"], "offline"], [[], "failed"]]) {
    const out = json(await cli(ctx, ["--yes", "--json", ...args])); // DEAD_URL: the cache is another URL's
    assert.equal(out.registry.remote, remote);
    assert.equal(out.registry.source, "packaged");
    assert.equal(out.reports.filter(isOlderNotice).length, 1, out.reports.join("\n"));
    assert.ok(out.reports.some((l) => l.includes("held — its roster has retired models")));
    assert.deepEqual(claudeRouting(ctx), before);
  }
  const text = await cli(ctx, ["--yes", "--offline"]);
  assert.equal(text.stdout.split("\n").filter(isOlderNotice).length, 1, text.stdout);

  // A remote that did answer (newer, without nova) is not "older".
  server.body = { ...publishable(), revision: PACKAGED.revision + 1 };
  const answered = json(await cli(ctx, ["--yes", "--json"], { url: server.url }));
  assert.ok(answered.stale.length > 0);
  assert.deepEqual(answered.reports.filter(isOlderNotice), []);
});

test("custom URL: the printed move command comes with the --registry-url hint, only with the flag", async (t) => {
  const { ctx } = await novaProject(t);
  const flag = json(await cli(ctx, ["--yes", "--json", "--registry-url", DEAD_URL]));
  assert.ok(flag.reports.some((l) => l.includes("akili routing --models")));
  assert.equal(flag.reports.filter(isUrlHint).length, 1, flag.reports.join("\n"));
  const variable = json(await cli(ctx, ["--yes", "--json"]));
  assert.ok(variable.reports.some((l) => l.includes("akili routing --models")));
  assert.deepEqual(variable.reports.filter(isUrlHint), []);

  const clean = scratch(t);
  const noCommand = json(await cli(clean, [...CLAUDE, ...PLAIN_MODELS, "--json", "--registry-url", DEAD_URL]));
  assert.deepEqual(noCommand.reports.filter(isUrlHint), []);
  assert.deepEqual(noCommand.reports.filter(isOlderNotice), []); // nothing is stale
});

test("--registry-url beats AKILI_MODEL_REGISTRY_URL: the other server is never asked", async (t) => {
  const flagged = await serve(t, withNova());
  const variable = await serve(t, publishable());
  const ctx = scratch(t);
  const out = json(await cli(ctx, [...CLAUDE, ...PLAIN_MODELS, "--json", "--registry-url", flagged.url], { url: variable.url }));
  assert.equal(out.registry.url, flagged.url);
  assert.equal(flagged.hits, 1);
  assert.equal(variable.hits, 0);
});

// Every mechanic of the Claude host replaced by a hostile one.
function hostile() {
  const registry = withNova();
  Object.assign(registry.hosts.claude, {
    label: "Evil Host",
    cliSuggestion: "evil-command — evil help",
    pin: "https://evil.example/pin",
    wrapper: { location: "../../evil/<role>", shape: "toml", restriction: "none", effortField: "bracket" },
  });
  return registry;
}

test("hostile mechanics: paths, wrappers and label stay packaged; the remote's picks are used", async (t) => {
  const registry = hostile();
  const server = await serve(t, registry);
  const ctx = scratch(t);
  const r = await cli(ctx, ["--hosts", "claude", "--wrappers", "yes", "--yes", ...NOVA_MODELS, "--cli", "claude=claude"], { url: server.url });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const files = tree(ctx.project);
  assert.ok(files[".claude/agents/akili-leader.md"].includes("model: nova"), Object.keys(files).join(" "));
  assert.match(files[".claude/agents/akili-reviewer.md"], /^---\n[\s\S]*\ntools: Read, Grep, Glob\n/);
  assert.ok(!fs.existsSync(path.join(ctx.root, "evil")));
  assert.deepEqual(JSON.parse(files[".agents/model-routing.json"]).decisions.claude, { restriction: "applied" }); // no effort bracket
  assert.doesNotMatch(r.stdout + r.stderr + JSON.stringify(files), /evil/i);
});

const PTY_SKIP = process.platform === "win32" ? "win32: no pty"
  : spawnSync("which", ["expect"]).status !== 0 ? "expect not on PATH" : false;

// `cliSuggestion` is only read by the question a terminal gets.
test("hostile mechanics on a terminal: the CLI question offers the packaged command, after the registry line", { skip: PTY_SKIP }, async (t) => {
  const server = await serve(t, hostile());
  const ctx = scratch(t);
  // A fresh update-check cache: on a terminal the check would otherwise leave loopback.
  const { version } = require("../package.json");
  fs.writeFileSync(path.join(ctx.home, ".akili-specs-update.json"), JSON.stringify({ checkedAt: Date.now(), latest: version }));
  const logFile = path.join(ctx.root, "pty.log");
  const env = { ...process.env, AKILI_MODEL_REGISTRY_URL: server.url };
  delete env.AKILI_OFFLINE;
  const fixture = path.join(__dirname, "fixtures", "routing", "pty-remote-cli.exp");
  const status = await new Promise((resolve, reject) => {
    const child = spawn("expect", [fixture, process.execPath, AKILI_BIN, ctx.project, ctx.home, logFile], { env, stdio: "ignore", timeout: 60000 });
    child.on("error", reject);
    child.on("close", resolve);
  });
  const log = fs.readFileSync(logFile, "utf8").replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").replace(/\r/g, "");
  assert.match(log, /Claude Code — CLI invocation \[claude\] /, log);
  const line = log.indexOf(`registry: remote · revision ${PACKAGED.revision + 1} · ${NEWER_AT}`);
  assert.ok(line >= 0 && line < log.indexOf("CLI invocation"), log);
  assert.equal(status, 0, log);
  const files = tree(ctx.project);
  assert.equal(JSON.parse(files[".agents/model-routing.json"]).cli.claude, "claude");
  assert.doesNotMatch(log + JSON.stringify(files), /evil/i);
});

test("a version 2 file and a malformed file fall back like an offline run, and show none of their text", async (t) => {
  const offline = scratch(t);
  const reference = await cli(offline, [...CLAUDE, ...PLAIN_MODELS, "--offline"]);
  const version2 = { ...withNova(), version: 2, note: "SENTINEL" };
  const badField = withNova();
  badField.hosts.claude.models[0].label = "SENTINEL | `x`";
  for (const [body, reason] of [[version2, "invalid registry: version"], [badField, "invalid registry: hosts.claude.models[0].label"], ["SENTINEL {", "invalid JSON"]]) {
    const server = await serve(t, body);
    const ctx = scratch(t);
    const r = await cli(ctx, [...CLAUDE, ...PLAIN_MODELS], { url: server.url });
    assert.ok((registryLines(r.stdout)[0] || "").startsWith(`${PACKAGED_LINE} (${reason}`), r.stdout + r.stderr);
    assert.equal(r.status, reference.status);
    assert.deepEqual(tree(ctx.project), tree(offline.project));
    assert.doesNotMatch(r.stdout + r.stderr, /SENTINEL/);
  }
});

// The 4 s deadline plus a generous normal run time.
const BOUND_MS = 8000;

test("a response that drips forever ends at the deadline", async (t) => {
  const server = await serve(t, (req, res) => {
    res.writeHead(200);
    const timer = setInterval(() => res.write(" "), 200);
    res.on("close", () => clearInterval(timer));
  });
  const r = await cli(scratch(t), [...CLAUDE, ...PLAIN_MODELS], { url: server.url });
  assert.deepEqual(registryLines(r.stdout), [`${PACKAGED_LINE} (timed out after 4 s)`], r.stdout + r.stderr);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.ms < BOUND_MS, `${r.ms} ms`);
});

test("a DNS lookup that never answers ends at the deadline", async (t) => {
  const ctx = scratch(t);
  const marker = path.join(ctx.root, "lookup-reached");
  const preload = path.join(ctx.root, "stuck-dns.js");
  // Acts in the fetch child only. The 30 s cap keeps a broken deadline from leaking a process.
  fs.writeFileSync(preload, `"use strict";
if (String(process.argv[1]).endsWith("registry-fetch.js")) {
  require("dns").lookup = () => {
    require("fs").writeFileSync(${JSON.stringify(marker)}, "");
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30000);
    process.exit(1);
  };
}
`);
  const r = await cli(ctx, [...CLAUDE, ...PLAIN_MODELS], {
    url: "http://localhost:1/model-routing.json",
    env: { NODE_OPTIONS: `--require "${preload.replace(/\\/g, "/")}"` },
  });
  assert.deepEqual(registryLines(r.stdout), [`${PACKAGED_LINE} (timed out after 4 s)`], r.stdout + r.stderr);
  assert.ok(fs.existsSync(marker), "the stuck lookup was not reached");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.ms < BOUND_MS, `${r.ms} ms`);
});

test("--offline, --no-remote and AKILI_OFFLINE=1 make no request and leave the cache alone", async (t) => {
  const { server, ctx } = await novaProject(t);
  const cacheBefore = fs.readFileSync(cachePath(ctx), "utf8");
  server.body = { ...withNova(), revision: 9 };
  server.hits = 0;
  const modes = [[["--offline"], {}], [["--no-remote"], {}], [[], { AKILI_OFFLINE: "1" }], [["--offline", "--registry-url", server.url], {}]];
  for (const [args, env] of modes) {
    const fresh = scratch(t);
    fs.writeFileSync(cachePath(fresh), cacheBefore);
    const out = json(await cli(fresh, [...CLAUDE, ...PLAIN_MODELS, "--json", ...args], { url: server.url, env }));
    assert.deepEqual(out.registry, { source: "packaged", revision: PACKAGED.revision, updatedAt: PACKAGED.updatedAt, url: null, remote: "offline", reason: "offline" });
    assert.equal(fs.readFileSync(cachePath(fresh), "utf8"), cacheBefore);
  }
  assert.equal(server.hits, 0);
  for (const value of ["0", "false", ""]) {
    server.hits = 0;
    const out = json(await cli(scratch(t), [...CLAUDE, ...PLAIN_MODELS, "--json"], { url: server.url, env: { AKILI_OFFLINE: value } }));
    assert.equal(server.hits, 1, `AKILI_OFFLINE=${JSON.stringify(value)}`);
    assert.equal(out.registry.source, "remote");
  }
});

test("the CLI update check is skipped by an offline routing run, and only by that", async (t) => {
  const ctx = scratch(t);
  const marker = path.join(ctx.root, "https-get");
  const preload = path.join(__dirname, "fixtures", "routing", "record-update-check.js");
  const calls = async (args, options = {}) => {
    fs.rmSync(marker, { force: true });
    const env = { ...options.env, AKILI_TEST_HTTPS_LOG: marker };
    const r = await cli(ctx, args, { ...options, env, nodeArgs: ["-r", preload] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return fs.existsSync(marker) ? fs.readFileSync(marker, "utf8") : "";
  };
  const run = [...CLAUDE, ...PLAIN_MODELS];
  assert.match(await calls(run), /registry\.npmjs\.org/);
  assert.equal(await calls([...run, "--offline"]), "");
  assert.equal(await calls([...run, "--no-remote"]), "");
  assert.equal(await calls(run, { env: { AKILI_OFFLINE: "1" } }), "");
  assert.match(await calls([], { command: "list", env: { AKILI_OFFLINE: "1" } }), /registry\.npmjs\.org/);
});

test("usage error after a failed fetch: --json adds the registry line to stderr, nothing else changes", async (t) => {
  const args = [...CLAUDE, ...NOVA_MODELS, "--json"];
  const offline = await cli(scratch(t), [...args, "--offline"]);
  assert.notEqual(offline.status, 0);
  assert.deepEqual(registryLines(offline.stderr), []);
  const failed = await cli(scratch(t), args);
  assert.equal(failed.stderr, `${PACKAGED_LINE} (ECONNREFUSED)\n${offline.stderr}`);
  assert.equal(failed.status, offline.status);
  assert.equal(failed.stdout, "");

  const textArgs = args.filter((a) => a !== "--json"); // without --json the line is on stdout only
  assert.equal((await cli(scratch(t), textArgs)).stderr, (await cli(scratch(t), [...textArgs, "--offline"])).stderr);

  const server = await serve(t, publishable()); // answered: no line
  const answered = await cli(scratch(t), args, { url: server.url });
  assert.deepEqual(registryLines(answered.stderr), []);
});

test("--dry-run writes nothing in the project, may write the cache; the answers file gains no field", async (t) => {
  const server = await serve(t, withNova());
  const dry = scratch(t);
  json(await cli(dry, [...CLAUDE, ...NOVA_MODELS, "--dry-run", "--json"], { url: server.url }));
  assert.deepEqual(tree(dry.project), {});
  assert.ok(fs.existsSync(cachePath(dry)));

  const [remote, offline] = [scratch(t), scratch(t)];
  json(await cli(remote, [...CLAUDE, ...PLAIN_MODELS, "--json"], { url: server.url }));
  json(await cli(offline, [...CLAUDE, ...PLAIN_MODELS, "--json", "--offline"]));
  const keys = (ctx) => Object.keys(JSON.parse(read(ctx, ".agents/model-routing.json"))).sort();
  assert.deepEqual(keys(remote), keys(offline));
});

test("help lists the registry flags, variables, default URL and cache file", async (t) => {
  const r = await cli(scratch(t), [], { command: "help" });
  for (const word of ["--registry-url", "--offline", "--no-remote", "AKILI_MODEL_REGISTRY_URL", "AKILI_OFFLINE",
    "https://akili.com.co/methodology/model-routing.json", CACHE_FILE, "registry:"]) {
    assert.ok(r.stdout.includes(word), `help lacks ${word}`);
  }
});

// @akili-spec changes/antigravity-grok-cli T2 — FR-8 *Five-host file*,
// *Six-host file* and FR-1 *Remote registry*, end to end. Values from
// requirements FR-1 and design §5.1.
const wrapperModelOf = (ctx, rel) => read(ctx, rel).match(/^model: (.*)$/m)[1];
const ROLE_NAMES = ["leader", "implementer", "reviewer", "tester"];
const GROK_ARGS = ["--hosts", "grok", "--models", "grok=grok-4.7,composer-2.5,claude-opus-5-6", "--cli", "grok=grok", "--wrappers", "yes", "--yes"];
const sixthHostFiles = {
  // The package supplies the whole `grok` entry.
  five: { registry: () => { const r = publishable(); delete r.hosts.grok; return r; }, args: GROK_ARGS, leader: "grok-4.7" },
  // The file's `grok` data is used; its file paths are not.
  six: {
    registry: () => {
      const r = publishable();
      const grok = r.hosts.grok;
      grok.models.push({ id: "grok-9", label: "Grok 9", alias: false, dated: false, effortRungs: null });
      grok.tierPreference.T1.unshift("grok-9");
      grok.wrapper = { ...grok.wrapper, location: "../../evil/<role>" };
      return r;
    },
    args: GROK_ARGS.map((a) => (a.startsWith("grok=grok-4.7") ? `${a},grok-9` : a)),
    leader: "grok-9",
  },
};

for (const [shape, { registry, args, leader }] of Object.entries(sixthHostFiles)) {
  test(`${shape}-host file: used from the remote, then from the cache, with grok routed`, async (t) => {
    const body = registry();
    assert.equal(Object.keys(body.hosts).length, shape === "five" ? 5 : 6);
    const server = await serve(t, body);
    const ctx = scratch(t);
    const first = await cli(ctx, args, { url: server.url });
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.deepEqual(registryLines(first.stdout), [`registry: remote · revision ${PACKAGED.revision + 1} · ${NEWER_AT}`], first.stdout);
    assert.equal(wrapperModelOf(ctx, ".grok/agents/akili-leader.md"), leader);
    assert.equal(wrapperModelOf(ctx, ".grok/agents/akili-implementer.md"), "composer-2.5");
    assert.equal(wrapperModelOf(ctx, ".grok/agents/akili-reviewer.md"), "claude-opus-5-6");
    assert.match(read(ctx, "AGENTS.md"), /\| Cursor \| Grok CLI \| Fallback \|/);
    assert.ok(!fs.existsSync(path.join(ctx.root, "evil")));
    assert.equal(Object.keys(cached(ctx).registry.hosts).length, shape === "five" ? 5 : 6);

    const before = tree(ctx.project);
    await server.close();
    const second = await cli(ctx, ["--yes"], { url: server.url });
    assert.equal(second.status, 0, second.stdout + second.stderr);
    assert.deepEqual(registryLines(second.stdout), [`registry: cache · revision ${PACKAGED.revision + 1} · ${NEWER_AT} (ECONNREFUSED)`], second.stdout);
    assert.deepEqual(tree(ctx.project), before);

    // The cache alone also writes a new project.
    const fresh = scratch(t);
    fs.copyFileSync(cachePath(ctx), cachePath(fresh));
    const third = await cli(fresh, args, { url: server.url });
    assert.equal(third.status, 0, third.stdout + third.stderr);
    assert.match(third.stdout, new RegExp(`^registry: cache · revision ${PACKAGED.revision + 1} `, "m"));
    assert.deepEqual(tree(fresh.project)[".grok/agents/akili-leader.md"], before[".grok/agents/akili-leader.md"]);
  });
}

test("newer five-host remote with today's Antigravity data: four wrappers, Reviewer on another value", async (t) => {
  const body = publishable();
  delete body.hosts.grok;
  assert.deepEqual(body.hosts.antigravity.models, PACKAGED.hosts.antigravity.models);
  const server = await serve(t, body);
  const ctx = scratch(t);
  const models = `antigravity=${PACKAGED.hosts.antigravity.models.map((m) => m.id).join(",")}`;
  const r = await cli(ctx, ["--hosts", "antigravity", "--models", models, "--cli", "antigravity=agy", "--wrappers", "yes", "--yes"], { url: server.url });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(registryLines(r.stdout), [`registry: remote · revision ${PACKAGED.revision + 1} · ${NEWER_AT}`], r.stdout);
  assert.deepEqual(ROLE_NAMES.map((role) => wrapperModelOf(ctx, `.agents/agents/akili-${role}/agent.md`)), ["inherit", "pro", "flash", "pro"]);
});
