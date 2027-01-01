"use strict";

// @akili-spec changes/model-routing-2026-12-rebaseline — Tester suite: only the
// clauses of requirements FR-1 to FR-12 / NFR-1 to NFR-4 that no author test
// (routing.test.js, routing-io.test.js, registry-drift.test.js) would fail on.
// Expected values are typed from requirements.md and design.md §5.2 / §7 as
// committed at 6fa086b..941e31a, never read from the code or JSON under test.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const routing = require("../bin/routing.js");

const ROOT = path.join(__dirname, "..");
const AKILI_BIN = path.join(ROOT, "bin", "akili.js");
const TEMPLATES = path.join(ROOT, ".claude", "templates");
const LEGACY_FIX = path.join(__dirname, "fixtures", "routing-legacy-2.50");

const read = (...p) => fs.readFileSync(path.join(...p), "utf8");
const REGISTRY = JSON.parse(read(TEMPLATES, "model-registry.json"));
const TEMPLATE = read(TEMPLATES, "model-routing.section.md");
const LEGACY = {
  sectionTemplate: read(TEMPLATES, "legacy", "model-routing.section.v2.34-2.50.md"),
  registry: JSON.parse(read(TEMPLATES, "legacy", "model-registry.v2.34-2.50.json")),
};

const NOW = new Date("2026-10-02T08:00:00Z");
const DIGEST_RE = /^sha256:[0-9a-f]{64}$/;
const P = (id) => ({ id, source: "packaged" });
const U = (id, tiers) => ({ id, source: "user", tiers });
const W = (plan, rel) => plan.writes.find((w) => w.relPath === rel) || {};
const ANSWERS = ".agents/model-routing.json";

const snapshot = (over = {}) => ({ agentsMd: "# Guide\n", claudeMd: "", existingFiles: new Map(), previousAnswers: null, sectionTemplate: TEMPLATE, legacy: LEGACY, ...over });
const answers = (hosts, roster, over = {}) => ({ version: 1, hosts, roster, cli: {}, wrappers: "yes", decisions: {}, ...over });
const plan = (a, snap) => routing.buildPlan(a, REGISTRY, "2.51.0", snap, NOW);
const claude = (over = {}) => answers(["claude"], { claude: [P("opus"), P("sonnet"), P("haiku")] }, over);

function tmpDir(t, prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function scratchEnv(home) {
  return Object.assign({}, process.env, {
    AKILI_OFFLINE: "1", // no registry fetch
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: path.join(home, ".codex"),
    CURSOR_CONFIG_DIR: path.join(home, ".cursor"),
    GROK_HOME: path.join(home, ".grok"),
    AKILI_GROKBOT_TARGET: path.join(home, "grokbot", "workflows"),
  });
}

function legacyProject(t, name) {
  const root = tmpDir(t, "akili-rebase-");
  const home = path.join(root, "home");
  const project = path.join(root, "project");
  fs.mkdirSync(home);
  fs.mkdirSync(path.join(project, ".agents"), { recursive: true });
  fs.copyFileSync(path.join(LEGACY_FIX, name, "model-routing.json"), path.join(project, ".agents", "model-routing.json"));
  fs.copyFileSync(path.join(LEGACY_FIX, name, "AGENTS.md"), path.join(project, "AGENTS.md"));
  return { root, home, project };
}

function cli(ctx, args, nodeArgs = []) {
  const r = spawnSync(process.execPath, [...nodeArgs, AKILI_BIN, ...args], { cwd: ctx.project, env: scratchEnv(ctx.home), input: "", encoding: "utf8", timeout: 20000 });
  return { status: r.status, stdout: (r.stdout || "").replace(/\x1b\[[0-9;]*m/g, ""), stderr: r.stderr || "" };
}

// ---- FR-1 / FR-2: digests ----

test("FR-1 / FR-2: a malformed or wrong-type digest on a v2.50.0 project falls back to the previous rendering, and still protects a hand edit", () => {
  const agentsMd = read(LEGACY_FIX, "claude", "AGENTS.md");
  const previous = JSON.parse(read(LEGACY_FIX, "claude", "model-routing.json"));
  const edited = agentsMd.replace("### Effort dial", "### Effort dial (ours)");
  for (const bad of [`sha256:${"A".repeat(64)}`, "sha256:", 7, null, { sha256: "a" }]) {
    const prev = { ...previous, sectionDigest: bad };
    const p = plan(prev, snapshot({ agentsMd, previousAnswers: prev }));
    assert.equal(W(p, "AGENTS.md").token, "replaced", JSON.stringify(bad));
    assert.match(String(JSON.parse(W(p, ANSWERS).content).sectionDigest), DIGEST_RE);
    const refused = plan(prev, snapshot({ agentsMd: edited, previousAnswers: prev }));
    assert.match(W(refused, "AGENTS.md").token, /^refused /, JSON.stringify(bad));
    assert.ok(refused.writes.every((w) => w.content === null), `legacy refusal wrote something: ${JSON.stringify(bad)}`);
  }
});

test("FR-1: a malformed previous digest is not carried into the answers file when the fence is not written", () => {
  const first = plan(claude(), snapshot());
  const previous = { ...JSON.parse(W(first, ANSWERS).content), sectionDigest: "sha256:NOT-HEX" };
  const unfenced = "# Guide\n\n## Model Routing\n\nours\n";
  const p = plan(claude({ cli: { claude: "c2" } }), snapshot({ agentsMd: unfenced, previousAnswers: previous }));
  assert.equal(W(p, "AGENTS.md").token, "skipped (unfenced; --adopt to replace)");
  const written = JSON.parse(W(p, ANSWERS).content);
  assert.ok(!("sectionDigest" in written), `carried: ${written.sectionDigest}`);
});

test("FR-1 / NFR-2: a fence routed with LF and checked out with CRLF is still recognized by its digest; a blank-line edit is still refused", () => {
  const first = plan(claude(), snapshot());
  const previous = JSON.parse(W(first, ANSWERS).content);
  const crlf = W(first, "AGENTS.md").content.replace(/\n/g, "\r\n");
  const next = TEMPLATE.replace("**Criteria first, model second:**", "**Criteria first, model later:**");
  assert.notEqual(next, TEMPLATE);
  const run = (agentsMd) => W(plan(claude(), snapshot({ agentsMd, previousAnswers: previous, sectionTemplate: next })), "AGENTS.md").token;
  assert.equal(run(crlf), "replaced");
  const blank = crlf.replace("### Effort dial\r\n", "### Effort dial\r\n\r\n");
  assert.notEqual(blank, crlf);
  assert.equal(run(blank), "refused (hand-edited fence; --force to regenerate)");
});

// ---- FR-10 ----

test("FR-10: a retired `source: \"user\"` id that a tier is mapped to is not reported stale", () => {
  const roster = { codex: [U("gpt-5.6-terra", ["T1", "T3"]), U("gpt-5.6-luna", ["T2", "T5"])] };
  const p = plan(answers(["codex"], roster), snapshot());
  assert.equal(p.answers.mapping.codex.T2.primary, "gpt-5.6-luna");
  assert.deepEqual(p.stale, []);
});

test("FR-10 / FR-11: the CLI prints each `stale?` line once; the printed move command, run as printed, is followed by `no changes`", (t) => {
  const ctx = legacyProject(t, "all-hosts");
  const r = cli(ctx, ["routing", "--yes"]);
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.split(/\r?\n/);
  for (const [id, date] of [["gpt-5.6-sol", "2026-12-23"], ["gemini-4-argon-high", "2026-12-23"], ["opencode-go/mimo-v2.5", "2027-01-01"]]) {
    assert.equal(lines.filter((l) => l === `stale? ${id} not in packaged roster (${date})`).length, 1, `${id}\n${r.stdout}`);
  }
  if (process.platform === "win32") return t.diagnostic("shell paste skipped on Windows: the printed quoting is POSIX");
  const command = (r.stdout.match(/^Codex: held — .* move with: (akili routing .* --yes) \(add --force/m) || [])[1];
  assert.ok(command, r.stdout);
  const paste = () => spawnSync("/bin/sh", ["-c", command.replace(/^akili/, '"$NODE" "$BIN"')], { cwd: ctx.project, env: { ...scratchEnv(ctx.home), NODE: process.execPath, BIN: AKILI_BIN }, input: "", encoding: "utf8", timeout: 20000 });
  const moved = paste();
  assert.equal(moved.status, 0, moved.stderr);
  const again = paste();
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /^no changes$/m, again.stdout);
});

// ---- FR-7 and the packaged notes (design §5.2) ----

test("FR-7: the template names every current Codex and Cursor family", () => {
  const paragraph = (start) => TEMPLATE.split(/\r?\n/).find((l) => l.startsWith(start)) || "";
  for (const word of ["Astra", "Sol", "Terra", "Luna"]) assert.match(paragraph("**Codex**"), new RegExp(`\\b${word}\\b`), word);
  for (const word of ["Grok", "Composer", "Claude", "GPT", "Gemini"]) assert.match(paragraph("**Cursor**"), new RegExp(`\\b${word}\\b`), word);
});

test("design §5.2 notes: exactly the notes that stay true whichever packaged id is primary, none on OpenCode", () => {
  const notes = Object.fromEntries(["opencode", "antigravity", "codex", "cursor"].map((h) => [h, REGISTRY.hosts[h].notes]));
  assert.deepEqual(notes, {
    opencode: {},
    antigravity: { T6: "`<CONFIRM ID>` vision" },
    codex: { T1: "Astra where the plan allows", T3: "Astra where the plan allows", T6: "prefer cross-host dispatch" },
    cursor: { T3: "*(≠ T2; third-party models need Premium or above)*" },
  });
});

// ---- FR-8: docs ----

test("FR-8: every `akili routing` command printed with flags in the docs parses, and each --models roster gives author ≠ auditor `ok`", () => {
  const commands = [];
  for (const file of ["model-routing.md", "cli.md"]) {
    for (const m of read(ROOT, "docs", file).matchAll(/akili routing (--[^`#\r\n(]+)/g)) {
      const args = m[1].trim().split(/\s+/);
      if (args[0] !== "--…") commands.push({ file, args });
    }
  }
  const known = new Set(["--dry-run", "--hosts", "--models", "--cli", "--wrappers", "--yes", "--json"]);
  const seen = new Set();
  for (const { file, args } of commands) {
    const where = `docs/${file}: ${args.join(" ")}`;
    for (const a of args) if (a.startsWith("--")) assert.ok(known.has(a), `${where}: unknown flag ${a}`);
    const values = args.flatMap((a, i) => (a === "--models" ? [args[i + 1]] : []));
    const hostsAt = args.indexOf("--hosts");
    const hosts = hostsAt >= 0 ? args[hostsAt + 1].split(",") : values.map((v) => v.split("=")[0]);
    if (values.length === 0) continue;
    const parsed = routing.parseModels(values, hosts, REGISTRY);
    assert.equal(parsed.error, undefined, where);
    for (const [host, roster] of Object.entries(parsed.models || parsed.roster)) {
      const d = routing.deriveTiers(roster, REGISTRY.hosts[host], { selectedHosts: hosts, hostKey: host, crossHostT6Owner: REGISTRY.crossHost.T6 });
      assert.equal(d.authorAuditor, "ok", where);
      seen.add(`${host}:${roster.length}`);
    }
  }
  // The Terra/Luna fallback, the frontier pin, the full Claude run, the held-host line.
  for (const want of ["codex:2", "claude:4", "claude:3", "codex:4"]) assert.ok(seen.has(want), `${want} not found in ${JSON.stringify([...seen])}`);
});

test("FR-5 / FR-8: the dial row in docs/model-routing.md is the row `akili routing` writes", () => {
  const cells = (text, label) => (text.split(/\r?\n/).find((l) => l.startsWith(`| ${label} |`)) || "").split("|").slice(2, -1).map((c) => c.trim());
  const written = cells(W(plan(claude(), snapshot()), "AGENTS.md").content, "Antigravity effort ID");
  assert.equal(written.length, 4);
  assert.deepEqual(cells(read(ROOT, "docs", "model-routing.md"), "Antigravity suffix"), written);
});

test("FR-8 upgrade: a host with no retired model keeps its roster, derives its tiers again, and a kept wrapper reports model drift", () => {
  const roster = { cursor: [P("grok-4.7"), P("composer-2.5")] };
  const first = plan(answers(["cursor"], roster), snapshot());
  const previous = JSON.parse(W(first, ANSWERS).content);
  // What an older package's preferences would have recorded.
  previous.mapping.cursor.T2 = { primary: "grok-4.7", fallback: "composer-2.5", note: "" };
  delete previous.sectionDigest;
  const rel = ".cursor/agents/akili-implementer.md";
  const kept = W(first, rel).content.replace("model: composer-2.5", "model: grok-4.7");
  const p = plan(answers(["cursor"], roster), snapshot({ previousAnswers: previous, existingFiles: new Map([[rel, kept]]) }));
  assert.deepEqual(p.answers.roster.cursor, roster.cursor);
  assert.equal(p.answers.mapping.cursor.T2.primary, "composer-2.5");
  assert.equal(W(p, rel).token, "skipped (exists; --force to replace)");
  assert.equal(W(p, rel).note, "— model drift: file says grok-4.7, mapping says composer-2.5");
  assert.ok(!p.reports.some((l) => /held/.test(l)), JSON.stringify(p.reports));
});

// ---- NFR-1 ----

test("NFR-1: no runtime dependency, and an upgrade run opens no network connection", (t) => {
  const pkg = JSON.parse(read(ROOT, "package.json"));
  assert.deepEqual(Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies }), []);
  const ctx = legacyProject(t, "all-hosts");
  const marker = path.join(ctx.root, "network.log");
  const guard = path.join(ctx.root, "guard.js");
  fs.writeFileSync(guard, `"use strict";
const fs = require("fs"), net = require("net"), dns = require("dns"), cp = require("child_process");
const deny = (what) => () => { fs.appendFileSync(${JSON.stringify(marker)}, what + "\\n"); throw new Error("network blocked: " + what); };
net.Socket.prototype.connect = deny("socket");
dns.lookup = deny("dns");
if (globalThis.fetch) globalThis.fetch = deny("fetch");
for (const k of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync"]) cp[k] = deny("child_process." + k);
`);
  const r = cli(ctx, ["routing", "--yes", "--json"], ["--require", guard]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.existsSync(marker) ? fs.readFileSync(marker, "utf8") : "", "");
});

// ---- NFR-4 ----

const LEGACY_FILES = ["model-routing.section.v2.34-2.50.md", "model-registry.v2.34-2.50.json"];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

test("NFR-4: the legacy snapshot files are packed", (t) => {
  const cache = tmpDir(t, "akili-rebase-npm-");
  const r = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: ROOT,
    env: { ...process.env, npm_config_cache: cache, npm_config_update_notifier: "false" },
    encoding: "utf8",
    shell: process.platform === "win32",
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.equal(r.status, 0, r.stderr);
  const files = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  for (const f of LEGACY_FILES) assert.ok(files.includes(`.claude/templates/legacy/${f}`), `${f} not packed`);
});

test("NFR-4: none of the six install targets receives a legacy snapshot file, by name or by content", (t) => {
  const home = tmpDir(t, "akili-rebase-install-");
  const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
  const legacy = new Set(LEGACY_FILES.map((f) => sha(path.join(TEMPLATES, "legacy", f))));
  for (const tool of ["all", "grokbot"]) {
    const r = spawnSync(process.execPath, [AKILI_BIN, "install", "--tool", tool], { cwd: home, env: scratchEnv(home), input: "", encoding: "utf8", timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
    assert.equal(r.status, 0, r.stderr);
  }
  const installed = walk(home);
  // Control: every target did receive its templates.
  const targets = [".claude", path.join(".config", "opencode"), path.join(".gemini", "config"), ".codex", ".cursor", "grokbot"];
  for (const dir of targets) assert.ok(fs.existsSync(path.join(home, dir, "akili", "templates", "leader.md")), `${dir}: nothing installed`);
  const found = installed.filter((f) => /v2\.34-2\.50/.test(f) || /[\\/]templates[\\/]legacy[\\/]/.test(f) || legacy.has(sha(f)));
  assert.deepEqual(found, []);
});
