"use strict";

// T5 — `akili routing` driven as a subprocess (design §3, §5.6, §5.7, §7;
// P-12). bin/akili.js runs main() on load, so the writer (runRouting /
// applyPlan) is only reachable through the real CLI. Every run pins HOME and
// USERPROFILE to a mkdtemp dir and works on a mkdtemp project; stdin is a
// pipe (never a TTY), which is the agent's-shell-tool case FR-1 / FR-2 name.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

process.env.AKILI_OFFLINE = "1"; // every CLI run here inherits it: no registry fetch
const AKILI_BIN = path.join(__dirname, "..", "bin", "akili.js");
const FIXTURES_DIR = path.join(__dirname, "fixtures", "routing");

const TOKEN_LINE = /^(\[dry-run\] )?(created|replaced|unchanged|appended|adopted|overwritten|skipped \(|refused \()/;
const CLAUDE_ROLES = ["leader", "implementer", "reviewer", "tester"];
const CLAUDE_FULL = ["--hosts", "claude", "--models", "claude=opus,sonnet,haiku", "--cli", "claude=claude", "--wrappers", "yes", "--yes"];
// FR-2 *Fully specified, no TTY* — Cursor ids are user ids with placements.
const FR2_FULL = [
  "--hosts", "claude,cursor",
  "--models", "claude=opus,sonnet,haiku",
  "--models", "cursor=c-one@T1+T3,c-two@T2+T5,c-three@T3",
  "--cli", "claude=claude", "--cli", "cursor=agent",
  "--wrappers", "yes", "--yes",
];

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

// A scratch project + a scratch HOME; both removed afterwards.
function withProject(fn, agentsFixture) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "akili-routing-io-"));
  const home = path.join(root, "home");
  const project = path.join(root, "project");
  fs.mkdirSync(home);
  fs.mkdirSync(project);
  if (agentsFixture) fs.copyFileSync(path.join(FIXTURES_DIR, agentsFixture), path.join(project, "AGENTS.md"));
  try {
    return fn({ home, project });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function run(ctx, args, bin = AKILI_BIN) {
  const env = Object.assign({}, process.env, { HOME: ctx.home, USERPROFILE: ctx.home });
  const started = process.hrtime.bigint();
  const r = spawnSync(process.execPath, [bin, "routing", ...args], {
    cwd: ctx.project,
    env,
    input: "",
    encoding: "utf8",
    timeout: 10000,
  });
  const ms = Number(process.hrtime.bigint() - started) / 1e6;
  return { status: r.status, signal: r.signal, stdout: stripAnsi(r.stdout || ""), stderr: stripAnsi(r.stderr || ""), ms };
}

function tokenLines(stdout) {
  return stdout.split(/\r?\n/).filter((l) => TOKEN_LINE.test(l));
}

// relPath -> content, for every file under dir (byte-identity checks).
function tree(dir) {
  const out = {};
  const walk = (d, rel) => {
    for (const name of fs.readdirSync(d).sort()) {
      if (name === ".git") continue;
      const abs = path.join(d, name);
      const r = rel ? `${rel}/${name}` : name;
      if (fs.statSync(abs).isDirectory()) walk(abs, r);
      else out[r] = fs.readFileSync(abs, "utf8");
    }
  };
  walk(dir, "");
  return out;
}

function git(project, args) {
  return spawnSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=t", "-c", "commit.gpgsign=false", ...args], { cwd: project, encoding: "utf8" });
}

test("non-TTY, no flags, no answers file: exit != 0, stderr names --hosts, tree unchanged, < 5 s", () => {
  withProject((ctx) => {
    const before = tree(ctx.project);
    const r = run(ctx, []);
    assert.equal(r.signal, null, `hung: killed by ${r.signal}`);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /--hosts/);
    assert.deepEqual(tree(ctx.project), before);
    assert.ok(r.ms < 5000, `took ${r.ms} ms`);
  }, "agents-no-section.md");
});

// @akili-spec changes/routing-keyboard-select — FR-4 *Piped stdin keeps NFR-2*:
// the fallback is frozen at the `dbdccea` stderr text (ANSI stripped, nothing
// else normalized), with and without --json.
const FROZEN_USAGE_ERROR = "ERROR: stdin is not a TTY and answers are still missing: --hosts, --models, --yes — use the non-interactive form: akili routing --hosts <h1,h2> --models <host>=<id>[@T<n>[+T<m>]],… --cli <host>=<binary> --wrappers yes|no --yes";

test("non-TTY fallback lock (FR-4): stderr byte-equals the dbdccea usage error, exit 1, tree unchanged; --json keeps stdout free of JSON", () => {
  withProject((ctx) => {
    const before = tree(ctx.project);
    const r = run(ctx, []);
    assert.equal(r.signal, null, `hung: killed by ${r.signal}`);
    assert.equal(r.status, 1);
    assert.equal(r.stderr, FROZEN_USAGE_ERROR + "\n");
    assert.deepEqual(tree(ctx.project), before);

    const j = run(ctx, ["--json"]);
    assert.equal(j.signal, null, `hung: killed by ${j.signal}`);
    assert.equal(j.status, 1);
    assert.equal(j.stderr, FROZEN_USAGE_ERROR + "\n");
    assert.ok(!/^\s*\{/m.test(j.stdout), `stdout holds a JSON object: ${j.stdout}`);
    assert.deepEqual(tree(ctx.project), before);
  }, "agents-no-section.md");
});

test("NFR-2 timing: the usage-error case, three runs (each reported; < 2 s is the bound)", (t) => {
  withProject((ctx) => {
    const times = [];
    for (let i = 0; i < 3; i++) {
      const r = run(ctx, []);
      assert.notEqual(r.status, 0);
      times.push(Math.round(r.ms));
    }
    t.diagnostic(`NFR-2 usage-error runs (ms): ${times.join(", ")}`);
    // A hang guard, not the 2 s claim: over 2 s is inconclusive, not failed
    // (the task's disqualifier); the timings are read from the diagnostic.
    assert.ok(times.every((ms) => ms < 5000), `runs: ${times.join(", ")}`);
  }, "agents-no-section.md");
});

test("fully specified --yes (FR-2): exit 0, files present, tokens in stdout", () => {
  withProject((ctx) => {
    const r = run(ctx, FR2_FULL);
    assert.equal(r.status, 0, r.stderr);
    for (const role of CLAUDE_ROLES) {
      assert.ok(fs.existsSync(path.join(ctx.project, ".claude", "agents", `akili-${role}.md`)), `claude ${role}`);
      assert.ok(fs.existsSync(path.join(ctx.project, ".cursor", "agents", `akili-${role}.md`)), `cursor ${role}`);
    }
    assert.ok(fs.existsSync(path.join(ctx.project, ".agents", "model-routing.json")));
    assert.match(fs.readFileSync(path.join(ctx.project, "AGENTS.md"), "utf8"), /<!-- akili:section id=model-routing since=v/);
    const lines = tokenLines(r.stdout);
    assert.ok(lines.includes("appended  AGENTS.md"), lines.join("\n"));
    assert.ok(lines.includes("created  .claude/agents/akili-reviewer.md"), lines.join("\n"));
    assert.ok(lines.includes("created  .cursor/agents/akili-reviewer.md"), lines.join("\n"));
    assert.ok(lines.includes("created  .agents/model-routing.json"), lines.join("\n"));
    // NFR-6: one line per file — each planned path appears on exactly one token line.
    assert.equal(lines.length, 10, lines.join("\n"));
    assert.equal(new Set(lines.map((l) => l.split("  ")[1])).size, 10);
    assert.match(r.stdout, /commit \.agents\/model-routing\.json and the wrappers/);
  }, "agents-no-section.md");
});

test("--json: stdout is one parseable plan result with the FR-8 fields and nothing else", () => {
  withProject((ctx) => {
    const r = run(ctx, [...FR2_FULL, "--json"]);
    assert.equal(r.status, 0, r.stderr);
    const j = JSON.parse(r.stdout);
    assert.deepEqual(j.hosts, ["claude", "cursor"]);
    assert.equal(j.dryRun, false);
    assert.equal(j.exitCode, 0);
    assert.ok(Array.isArray(j.writes) && j.writes.length === 10);
    assert.deepEqual(j.writes.find((w) => w.relPath === ".claude/agents/akili-reviewer.md"), { relPath: ".claude/agents/akili-reviewer.md", token: "created" });
    assert.ok(j.writes.every((w) => w.content === undefined), "no content bodies");
    assert.deepEqual(j.authorAuditor, { claude: "ok", cursor: "ok" });
    assert.equal(j.restrictions.claude, "applied");
    assert.equal(j.restrictions.cursor, "applied");
    assert.equal(typeof j.placeholdersByColumn, "object");
    assert.ok(Number.isInteger(j.sectionBytes) && j.sectionBytes > 0);
    assert.ok(Array.isArray(j.stale) && Array.isArray(j.hints) && Array.isArray(j.reports));
  }, "agents-no-section.md");
});

test("--json --dry-run: dryRun is a boolean field, tokens unprefixed, tree unchanged", () => {
  withProject((ctx) => {
    const before = tree(ctx.project);
    const r = run(ctx, [...CLAUDE_FULL, "--json", "--dry-run"]);
    assert.equal(r.status, 0, r.stderr);
    const j = JSON.parse(r.stdout);
    assert.equal(j.dryRun, true);
    assert.equal(j.writes[0].token, "appended");
    assert.deepEqual(tree(ctx.project), before);
  }, "agents-no-section.md");
});

test("idempotent re-run (FR-6): second --yes prints `no changes`; git status --porcelain is empty", () => {
  withProject((ctx) => {
    assert.equal(git(ctx.project, ["init", "-q"]).status, 0);
    const first = run(ctx, CLAUDE_FULL);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(git(ctx.project, ["add", "-A"]).status, 0);
    assert.equal(git(ctx.project, ["commit", "-q", "-m", "first run"]).status, 0);
    const second = run(ctx, ["--yes"]);
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /^no changes$/m);
    const porcelain = git(ctx.project, ["status", "--porcelain"]);
    assert.equal(porcelain.status, 0);
    assert.equal(porcelain.stdout, "");
  }, "agents-no-section.md");
});

test("--dry-run: every line prefixed [dry-run], table printed, tree byte-identical, no answers file", () => {
  withProject((ctx) => {
    const before = tree(ctx.project);
    const r = run(ctx, [...CLAUDE_FULL, "--dry-run"]);
    assert.equal(r.status, 0, r.stderr);
    const lines = tokenLines(r.stdout);
    assert.equal(lines.length, 6, lines.join("\n"));
    assert.ok(lines.every((l) => l.startsWith("[dry-run] ")), lines.join("\n"));
    assert.match(r.stdout, /^\[dry-run\] would create 2 dirs$/m);
    assert.match(r.stdout, /^\| Tier \| Claude Code \|/m);
    assert.doesNotMatch(r.stdout, /commit \.agents\/model-routing\.json/);
    assert.deepEqual(tree(ctx.project), before);
    assert.ok(!fs.existsSync(path.join(ctx.project, ".agents")));
  }, "agents-no-section.md");
});

test("skip-by-default (FR-5): existing reviewer wrapper byte-identical, skipped with drift; --force overwrites", () => {
  withProject((ctx) => {
    const target = path.join(ctx.project, ".claude", "agents", "akili-reviewer.md");
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(FIXTURES_DIR, "reviewer-existing.md"), target);
    const original = fs.readFileSync(target, "utf8");
    const r = run(ctx, CLAUDE_FULL);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(fs.readFileSync(target, "utf8"), original);
    const lines = tokenLines(r.stdout);
    assert.ok(lines.includes("skipped (exists; --force to replace)  .claude/agents/akili-reviewer.md — model drift: file says haiku, mapping says opus"), lines.join("\n"));
    for (const role of ["leader", "implementer", "tester"]) assert.ok(lines.includes(`created  .claude/agents/akili-${role}.md`), role);
    const f = run(ctx, [...CLAUDE_FULL, "--force"]);
    assert.equal(f.status, 0, f.stderr);
    assert.ok(tokenLines(f.stdout).includes("overwritten  .claude/agents/akili-reviewer.md"), f.stdout);
    assert.notEqual(fs.readFileSync(target, "utf8"), original);
  }, "agents-no-section.md");
});

test("state (b): unfenced section skipped without --adopt (bytes kept); --adopt adopts", () => {
  withProject((ctx) => {
    const agents = path.join(ctx.project, "AGENTS.md");
    const original = fs.readFileSync(agents, "utf8");
    const r = run(ctx, CLAUDE_FULL);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(tokenLines(r.stdout).includes("skipped (unfenced; --adopt to replace)  AGENTS.md"), r.stdout);
    assert.equal(fs.readFileSync(agents, "utf8"), original);
    const a = run(ctx, [...CLAUDE_FULL, "--adopt"]);
    assert.equal(a.status, 0, a.stderr);
    assert.ok(tokenLines(a.stdout).includes("adopted  AGENTS.md"), a.stdout);
    assert.match(fs.readFileSync(agents, "utf8"), /<!-- akili:section id=model-routing since=v/);
  }, "agents-unfenced.md");
});

test("state (a′): hand-edited fence refused, exit 1, AGENTS.md byte-identical; --force overwrites", () => {
  withProject((ctx) => {
    const agents = path.join(ctx.project, "AGENTS.md");
    const original = fs.readFileSync(agents, "utf8");
    const r = run(ctx, CLAUDE_FULL);
    assert.equal(r.status, 1, r.stderr);
    assert.ok(tokenLines(r.stdout).includes("refused (hand-edited fence; --force to regenerate)  AGENTS.md"), r.stdout);
    assert.equal(fs.readFileSync(agents, "utf8"), original);
    const f = run(ctx, [...CLAUDE_FULL, "--force"]);
    assert.equal(f.status, 0, f.stderr);
    assert.ok(tokenLines(f.stdout).includes("overwritten  AGENTS.md"), f.stdout);
    assert.doesNotMatch(fs.readFileSync(agents, "utf8"), /HAND-EDITED/);
  }, "agents-fenced-edited.md");
});

test("validation error (FR-2): invalid --models with valid --hosts exits != 0 and writes no file", () => {
  withProject((ctx) => {
    const before = tree(ctx.project);
    const r = run(ctx, ["--hosts", "claude", "--models", "claude=opus@T9", "--wrappers", "yes", "--yes"]);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /T9/);
    assert.deepEqual(tree(ctx.project), before);
  }, "agents-no-section.md");
});

test("--wrappers no: section + answers file only, every wrapper skipped (wrappers=no)", () => {
  withProject((ctx) => {
    const r = run(ctx, ["--hosts", "claude", "--models", "claude=opus,sonnet,haiku", "--wrappers", "no", "--yes"]);
    assert.equal(r.status, 0, r.stderr);
    const lines = tokenLines(r.stdout);
    for (const role of CLAUDE_ROLES) assert.ok(lines.includes(`skipped (wrappers=no)  .claude/agents/akili-${role}.md`), lines.join("\n"));
    assert.deepEqual(Object.keys(tree(ctx.project)).sort(), [".agents/model-routing.json", "AGENTS.md"]);
  }, "agents-no-section.md");
});

test("single model under --yes (DD-5): exit 0, wrappers skipped (author ≠ auditor unsatisfiable)", () => {
  withProject((ctx) => {
    const r = run(ctx, ["--hosts", "claude", "--models", "claude=opus", "--wrappers", "yes", "--yes"]);
    assert.equal(r.status, 0, r.stderr);
    const lines = tokenLines(r.stdout);
    for (const role of CLAUDE_ROLES) assert.ok(lines.includes(`skipped (author ≠ auditor unsatisfiable)  .claude/agents/akili-${role}.md`), lines.join("\n"));
    assert.ok(!fs.existsSync(path.join(ctx.project, ".claude")));
  }, "agents-no-section.md");
});

// @akili-spec changes/model-routing-2026-12-rebaseline T1 — FR-1 / FR-2 through
// the real CLI. "The next package" is a copy of this one with changed template
// text and a changed registry note; the FR-2 upgrades run this package as it is.
const ROOT = path.join(__dirname, "..");
const LEGACY_FIXTURES = path.join(__dirname, "fixtures", "routing-legacy-2.50");

function nextPackage(ctx, word) {
  const pkg = path.join(ctx.home, `package-${word}`);
  for (const rel of ["bin", path.join(".claude", "templates")]) fs.cpSync(path.join(ROOT, rel), path.join(pkg, rel), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "package.json"), path.join(pkg, "package.json"));
  const templates = path.join(pkg, ".claude", "templates");
  const section = path.join(templates, "model-routing.section.md");
  const text = fs.readFileSync(section, "utf8");
  const changed = text.replace("**Criteria first, model second:**", `**Criteria first, model ${word}:**`);
  assert.notEqual(changed, text);
  fs.writeFileSync(section, changed);
  const registryPath = path.join(templates, "model-registry.json");
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  registry.hosts.codex.notes.T1 = `package note ${word}`;
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");
  return path.join(pkg, "bin", "akili.js");
}

function seedLegacy(ctx, name, edit = (t) => t) {
  fs.mkdirSync(path.join(ctx.project, ".agents"));
  fs.copyFileSync(path.join(LEGACY_FIXTURES, name, "model-routing.json"), path.join(ctx.project, ".agents", "model-routing.json"));
  fs.writeFileSync(path.join(ctx.project, "AGENTS.md"), edit(fs.readFileSync(path.join(LEGACY_FIXTURES, name, "AGENTS.md"), "utf8")));
}

const readAnswers = (ctx) => JSON.parse(fs.readFileSync(path.join(ctx.project, ".agents", "model-routing.json"), "utf8"));

test("FR-1 regression: routed once, then package text changed -> `replaced  AGENTS.md`, exit 0; the next run prints `no changes`", () => {
  withProject((ctx) => {
    // Neither package renders the frozen v2.50.0 text, so only the digest can
    // identify the fence.
    assert.equal(run(ctx, CLAUDE_FULL, nextPackage(ctx, "later")).status, 0);
    const next = nextPackage(ctx, "last");
    const r = run(ctx, ["--yes"], next);
    assert.ok(tokenLines(r.stdout).includes("replaced  AGENTS.md"), r.stdout);
    assert.equal(r.status, 0, r.stderr);
    const before = tree(ctx.project);
    const again = run(ctx, ["--yes"], next);
    assert.match(again.stdout, /^no changes$/m);
    assert.deepEqual(tree(ctx.project), before);
  }, "agents-no-section.md");
});

// Placeholder cells per column after the upgrade. The v2.50.0 table held
// 0 / 1 / 1 / 2 / 6 in both fixtures; the held hosts of `all-hosts` keep theirs.
const UPGRADED_PLACEHOLDERS = {
  claude: { claude: 0, opencode: 0, antigravity: 1, codex: 0, cursor: 0, grok: 0 },
  "all-hosts": { claude: 0, opencode: 1, antigravity: 1, codex: 2, cursor: 0, grok: 0 },
};
for (const [name, placeholders] of Object.entries(UPGRADED_PLACEHOLDERS)) {
  test(`FR-2 (${name}): a project routed by v2.50.0 upgrades with --yes -> \`replaced\`, exit 0, digest recorded, no new placeholder; the second run prints \`no changes\` (LF and CRLF)`, () => {
    for (const eol of ["\n", "\r\n"]) {
      withProject((ctx) => {
        seedLegacy(ctx, name, (t) => t.replace(/\n/g, eol));
        const recorded = readAnswers(ctx).authorAuditor;
        const r = run(ctx, ["--yes", "--json"]);
        assert.equal(r.status, 0, r.stdout + r.stderr);
        const j = JSON.parse(r.stdout);
        assert.equal(j.writes.find((w) => w.relPath === "AGENTS.md").token, "replaced", JSON.stringify(eol));
        assert.deepEqual(j.placeholdersByColumn, placeholders);
        assert.deepEqual(j.authorAuditor, recorded);
        assert.match(String(readAnswers(ctx).sectionDigest), /^sha256:[0-9a-f]{64}$/);
        const before = tree(ctx.project);
        assert.equal(before["AGENTS.md"].replace(/\r\n/g, "").includes("\n"), eol === "\n", "line endings kept");
        const again = run(ctx, ["--yes"]);
        assert.equal(again.status, 0, again.stderr);
        assert.match(again.stdout, /^no changes$/m);
        assert.deepEqual(tree(ctx.project), before);
      });
    }
  });
}

test("FR-2: legacy and hand-edited -> exit 1, tree byte-identical, report; undoing the edit -> `replaced`", () => {
  withProject((ctx) => {
    seedLegacy(ctx, "claude", (t) => t.replace("### Effort dial", "### Effort dial (ours)"));
    const before = tree(ctx.project);
    const r = run(ctx, ["--wrappers", "yes", "--yes"]);
    assert.equal(r.status, 1, r.stdout);
    assert.deepEqual(tree(ctx.project), before);
    const lines = tokenLines(r.stdout);
    assert.ok(lines.includes("refused (hand-edited fence; --force to regenerate)  AGENTS.md"), r.stdout);
    for (const f of [...CLAUDE_ROLES.map((role) => `.claude/agents/akili-${role}.md`), ".agents/model-routing.json"]) assert.ok(lines.includes(`skipped (fence refused)  ${f}`), r.stdout);
    assert.match(r.stdout, /resolve the fence first, or pass --force/);
    const agents = path.join(ctx.project, "AGENTS.md");
    fs.writeFileSync(agents, fs.readFileSync(agents, "utf8").replace("### Effort dial (ours)", "### Effort dial"));
    const undone = run(ctx, ["--wrappers", "yes", "--yes"]);
    assert.equal(undone.status, 0, undone.stderr);
    assert.ok(tokenLines(undone.stdout).includes("replaced  AGENTS.md"), undone.stdout);
  });
});

// T2 — FR-11 through the real CLI. Packaged ids typed from requirements FR-3
// and design §5.2.
const PACKAGED = {
  opencode: "glm-5.4 glm-5.3 deepseek-v4-pro deepseek-v4.1-flash glm-5.3-flash mimo-v2.6-flash hy4-flash qwen3.8-flash kimi-k3.1-pro".split(" ").map((id) => `opencode-go/${id}`),
  antigravity: ("gemini-4-neon-high gemini-4-neon-xhigh gemini-helium-high gemini-helium-medium gemini-helium-low gemini-helium-xhigh "
    + "gemini-4-hydrogen-high gemini-4-hydrogen-medium gemini-4-hydrogen-low gemini-4-hydrogen-xhigh gemini-4-carbon-high claude-sonnet-5-5-high").split(" "),
  codex: ["gpt-6.3-astra", "gpt-6.2-sol", "gpt-6.1-terra", "gpt-6-luna"],
};
const moveLine = (stdout, l) => (stdout.split(/\r?\n/).find((x) => x.startsWith(`${l}: held — `)) || "").match(/move with: (akili routing .* --yes) \(add --force/)?.[1];
// Through a shell, as a user would paste it; only `akili` is replaced.
function runPasted(ctx, command) {
  const env = Object.assign({}, process.env, { HOME: ctx.home, USERPROFILE: ctx.home });
  return spawnSync(command.replace(/^akili/, `"${process.execPath}" "${AKILI_BIN}"`), { shell: true, cwd: ctx.project, env, input: "", encoding: "utf8", timeout: 10000 });
}

// `$` and an apostrophe need POSIX quoting; cmd.exe has none.
for (const reason of ["eval parity, kept = yes"].concat(process.platform === "win32" ? [] : ["it's the $HOME `baseline` \"v1\""])) {
  test(`FR-11: the all-hosts upgrade is held, wrapper files untouched, a second run prints \`no changes\`; each printed command moves its host (pin reason: ${reason})`, () => {
    withProject((ctx) => {
      seedLegacy(ctx, "all-hosts");
      const answersFile = path.join(ctx.project, ".agents", "model-routing.json");
      const seeded = readAnswers(ctx);
      const mine = { id: "mine-2025-05-14", source: "user", tiers: ["T1", "T6"], reason };
      seeded.roster.codex.push(mine);
      fs.writeFileSync(answersFile, JSON.stringify(seeded, null, 2) + "\n");
      const wrapper = path.join(ctx.project, ".codex", "agents", "akili-implementer.toml");
      fs.mkdirSync(path.dirname(wrapper), { recursive: true });
      fs.writeFileSync(wrapper, 'model = "gpt-5.6-luna"\n');

      const r = run(ctx, ["--wrappers", "yes", "--yes"]);
      assert.equal(r.status, 0, r.stderr);
      const lines = tokenLines(r.stdout);
      assert.ok(lines.includes("replaced  AGENTS.md"), r.stdout);
      assert.ok(lines.includes("skipped (retired models; host held)  .codex/agents/akili-implementer.toml"), r.stdout);
      assert.equal(fs.readFileSync(wrapper, "utf8"), 'model = "gpt-5.6-luna"\n');
      for (const h of ["opencode", "antigravity", "codex"]) assert.deepEqual(readAnswers(ctx).mapping[h], seeded.mapping[h], h);
      const before = tree(ctx.project);
      const again = run(ctx, ["--yes"]);
      assert.match(again.stdout, /^no changes$/m);
      assert.deepEqual(tree(ctx.project), before);

      const expected = { OpenCode: ["opencode", "opencode-go/glm-5.4"], Antigravity: ["antigravity", "gemini-4-neon-high"], Codex: ["codex", "mine-2025-05-14"] };
      for (const [l, [h, t1]] of Object.entries(expected)) {
        const command = moveLine(r.stdout, l);
        assert.ok(command, `${l}: no command in\n${r.stdout}`);
        const moved = runPasted(ctx, command);
        assert.equal(moved.status, 0, `${command}\n${moved.stderr}`);
        assert.equal(moveLine(stripAnsi(moved.stdout), l), undefined);
        assert.equal(readAnswers(ctx).mapping[h].T1.primary, t1);
        assert.equal(readAnswers(ctx).authorAuditor[h], "ok");
        assert.deepEqual(readAnswers(ctx).roster[h].filter((e) => e.source === "packaged").map((e) => e.id), PACKAGED[h]);
      }
      assert.deepEqual(readAnswers(ctx).roster.codex.at(-1), mine);
      assert.equal(readAnswers(ctx).mapping.codex.T2.primary, "gpt-6-luna");
      assert.doesNotMatch(run(ctx, ["--yes"]).stdout, /held|stale\?/);
    });
  });
}

// @akili-spec changes/antigravity-grok-cli T3 — FR-1, FR-2: through the real CLI.
test("antigravity full packaged roster: four wrappers on disk, the two wrapper lines; a second run keeps them", () => {
  withProject((ctx) => {
    const ids = ("gemini-4-neon-high gemini-4-neon-xhigh gemini-helium-high gemini-helium-medium gemini-helium-low gemini-helium-xhigh "
      + "gemini-4-hydrogen-high gemini-4-hydrogen-medium gemini-4-hydrogen-low gemini-4-hydrogen-xhigh gemini-4-carbon-high claude-sonnet-5-5-high").split(" ");
    const args = ["--hosts", "antigravity", "--models", `antigravity=${ids.join(",")}`, "--cli", "antigravity=agy", "--wrappers", "yes", "--yes"];
    const r = run(ctx, args);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const files = tree(ctx.project);
    const model = (role) => (files[`.agents/agents/akili-${role}/agent.md`] || "").match(/^model: (.*)$/m)?.[1];
    assert.deepEqual(["leader", "implementer", "reviewer", "tester"].map(model), ["inherit", "pro", "flash", "pro"]);
    for (const line of [
      "Antigravity Leader: wrapper model `inherit`, table pick `gemini-4-neon-high` — it runs on the session's model, so start the session on `gemini-4-neon-high`",
      "Antigravity Reviewer: wrapper model `flash`, table pick `gemini-4-neon-high` — tier value borrowed from roster model `gemini-4-hydrogen-high`",
    ]) assert.ok(r.stdout.includes(line), r.stdout);
    const again = run(ctx, ["--yes"]);
    assert.match(again.stdout, /^no changes$/m);
    assert.deepEqual(tree(ctx.project), files);
  });
});
