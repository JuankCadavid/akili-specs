"use strict";

// @akili-spec changes/antigravity-grok-cli
//
// Antigravity discovery (FR-3, FR-4): what `install` writes, what `doctor`
// accepts and repairs, and what a local Antigravity install may not make the
// CLI believe. Every test drives the real CLI as a subprocess with HOME and the
// host homes pinned to scratch paths and AKILI_OFFLINE=1.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const AKILI_BIN = path.join(__dirname, "..", "bin", "akili.js");
const NO_NETWORK = path.join(__dirname, "fixtures", "init", "no-network.js");
const SOURCE_COMMANDS = path.join(__dirname, "..", ".claude", "commands");
const SOURCE_SKILLS = path.join(__dirname, "..", ".claude", "skills");

const COMMANDS = fs.readdirSync(SOURCE_COMMANDS).filter((f) => f.startsWith("akili-") && f.endsWith(".md"));
const SKILLS = fs
  .readdirSync(SOURCE_SKILLS)
  .filter((n) => fs.existsSync(path.join(SOURCE_SKILLS, n, "SKILL.md")));

// The folders an `--tool antigravity` install of v2.53.0 wrote, relative to the
// Antigravity home (the same for global and --local). Made by listing the files
// written by the v2.53.0 CLI, taken with `git archive v2.53.0`, into a scratch
// HOME (global) and a scratch project (--local), then grouping by folder.
const V253_WORKFLOW_DIRS = [
  "antigravity/global_workflows",
  "antigravity-cli/global_workflows",
  "antigravity-cli/workflows",
];
const V253_SKILL_DIRS = ["config/skills", "skills", "antigravity-cli/skills"]; // command skills and skills
const V253_RESOURCES = "config/akili";

const stripAnsi = (s) => String(s || "").replace(/\x1b\[[0-9;]*m/g, "");
const read = (f) => fs.readFileSync(f, "utf8");
const cmdName = (f) => f.replace(/\.md$/, "");

function mkHome(t) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-agy-")));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  fs.mkdirSync(path.join(home, "project"));
  return home;
}

function scratchEnv(home) {
  return Object.assign({}, process.env, {
    HOME: home,
    USERPROFILE: home,
    GROK_HOME: "",
    CODEX_HOME: path.join(home, ".codex"),
    CURSOR_CONFIG_DIR: path.join(home, ".cursor"),
    AKILI_GROKBOT_TARGET: path.join(home, ".grokbot-env-unused", "workflows"),
    AKILI_OFFLINE: "1",
  });
}

const proj = (home) => path.join(home, "project");
const gemini = (home) => path.join(proj(home), ".gemini");
const shared = (home) => path.join(proj(home), ".agents", "skills");

// Always run from <home>/project, so --local resolves there.
function akili(home, args) {
  const r = spawnSync(process.execPath, [AKILI_BIN, ...args], { encoding: "utf8", cwd: proj(home), env: scratchEnv(home) });
  return { status: r.status, stdout: stripAnsi(r.stdout), stderr: stripAnsi(r.stderr) };
}

function ok(home, args) {
  const r = akili(home, args);
  assert.equal(r.status, 0, `akili ${args.join(" ")} exited ${r.status}\n${r.stdout.slice(-3000)}\n${r.stderr}`);
  return r;
}

const install = (home, ...extra) => ok(home, ["install", "--tool", "antigravity", ...extra]);
const doctor = (home, ...extra) => akili(home, ["doctor", "--tool", "antigravity", ...extra]);
const lines = (out, word) => out.split("\n").filter((l) => l.trim().startsWith(`${word} `)).map((l) => l.trim());
const detected = (out) => {
  const m = /Auto-detected installed target\(s\):\s*(.+)/.exec(out);
  return m ? m[1].split(",").map((s) => s.trim()) : ["claude"];
};

function assertDiscovery(dir) {
  for (const c of COMMANDS) assert.ok(fs.existsSync(path.join(dir, cmdName(c), "SKILL.md")), `no ${cmdName(c)} skill in ${dir}`);
  for (const s of SKILLS) assert.ok(fs.existsSync(path.join(dir, s, "SKILL.md")), `no ${s} skill in ${dir}`);
}

function assertV253Folders(root) {
  for (const d of V253_WORKFLOW_DIRS) {
    for (const c of COMMANDS) assert.ok(fs.existsSync(path.join(root, d, c)), `${d}/${c} not written`);
  }
  for (const d of V253_SKILL_DIRS) assertDiscovery(path.join(root, d));
  assert.ok(fs.existsSync(path.join(root, V253_RESOURCES, "templates", "digests.json")));
}

// A v2.53 --local install is today's local install without the shared root.
function v253Local(home) {
  install(home, "--local");
  fs.rmSync(path.join(proj(home), ".agents"), { recursive: true, force: true });
}

// Relative path -> content for every file under dir.
function tree(dir) {
  const out = {};
  (function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else out[path.relative(dir, full).split(path.sep).join("/")] = read(full);
    }
  })(dir);
  return out;
}

const NEXT_STEPS = /commands are skills[^\n]*\/akili-<name>[^\n]*\/skills reload/;

test("FR-3 global install: every v2.53 folder, the discovery root, and the next steps", (t) => {
  const home = mkHome(t);
  const r = install(home);
  assertV253Folders(path.join(home, ".gemini"));
  assert.equal(fs.existsSync(path.join(home, ".agents")), false, "a global install adds no shared root");
  assert.match(r.stdout, NEXT_STEPS);
  assert.doesNotMatch(install(home, "--dry-run").stdout, NEXT_STEPS);
});

test("FR-3 local install: also writes ./.agents/skills, and says how to use the commands", (t) => {
  const home = mkHome(t);
  const r = install(home, "--local");
  assertV253Folders(gemini(home));
  assertDiscovery(shared(home));
  assert.match(r.stdout, NEXT_STEPS);
});

function init(home, toolAnswer, scopeAnswer) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--require", NO_NETWORK, AKILI_BIN, "init"], {
      cwd: proj(home),
      env: scratchEnv(home),
      stdio: ["pipe", "pipe", "pipe"],
    });
    let out = "";
    let asked = 0;
    const timer = setTimeout(() => child.kill(), 60000);
    child.stdout.on("data", (d) => {
      out += d;
      if (asked === 0 && /Which tool[\s\S]*> /.test(stripAnsi(out))) {
        asked = 1;
        child.stdin.write(`${toolAnswer}\n`);
      } else if (asked === 1 && /globally or locally[\s\S]*> /.test(stripAnsi(out))) {
        asked = 2;
        child.stdin.write(`${scopeAnswer}\n`);
      }
    });
    child.on("error", reject);
    child.on("close", (status) => {
      clearTimeout(timer);
      resolve({ status, stdout: stripAnsi(out) });
    });
  });
}

test("FR-3 init: the local choice writes ./.agents/skills too", async (t) => {
  const home = mkHome(t);
  const r = await init(home, "3", "2");
  assert.equal(r.status, 0, r.stdout.slice(-2000));
  assertDiscovery(shared(home));
});

for (const flags of [[], ["--commands-only"], ["--skills-only"]]) {
  test(`FR-3 detection: a local Antigravity install ${flags.join(" ") || "(full)"} detects Antigravity only`, (t) => {
    const home = mkHome(t);
    install(home, "--local", ...flags);
    const r = akili(home, ["doctor", "--local", ...flags]);
    assert.deepEqual(detected(r.stdout), ["antigravity"]);
  });
}

test("FR-3 detection: ./.agents/skills alone does not detect Antigravity", (t) => {
  const home = mkHome(t);
  install(home, "--local");
  fs.rmSync(gemini(home), { recursive: true, force: true });
  const r = akili(home, ["doctor", "--local"]);
  assert.ok(!detected(r.stdout).includes("antigravity"), r.stdout.slice(0, 500));
});

test("FR-3 detection: a real local Codex install beside Antigravity is detected as both", (t) => {
  const home = mkHome(t);
  install(home, "--local");
  ok(home, ["install", "--tool", "codex", "--local"]);
  assert.deepEqual(detected(akili(home, ["doctor", "--local"]).stdout), ["antigravity", "codex"]);
});

for (const [label, flag] of [["--target", "--target"], ["--antigravity-target", "--antigravity-target"]]) {
  for (const scope of [[], ["--local"]]) {
    test(`FR-3 custom target: ${label} ${scope.join("")} writes only inside it, judged by config/skills`, (t) => {
      const home = mkHome(t);
      const target = path.join(home, "custom");
      install(home, flag, target, ...scope);
      assert.deepEqual(fs.readdirSync(home).sort(), ["custom", "project"]);
      assert.deepEqual(fs.readdirSync(proj(home)), []);
      assertDiscovery(path.join(target, "config", "skills"));

      fs.rmSync(path.join(target, "config", "skills", "akili-quick"), { recursive: true });
      const r = doctor(home, flag, target, ...scope);
      assert.equal(r.status, 1);
      assert.deepEqual(lines(r.stdout, "MISSING"), ["MISSING akili-quick.md"]);
      ok(home, ["doctor", "--tool", "antigravity", "--fix", flag, target, ...scope]);
      assert.deepEqual(fs.readdirSync(proj(home)), []);
      assert.ok(fs.existsSync(path.join(target, "config", "skills", "akili-quick", "SKILL.md")));
    });
  }
}

test("FR-4 only elsewhere: a command or skill absent from config/skills is MISSING; --fix adds, never overwrites", (t) => {
  const home = mkHome(t);
  install(home);
  const root = path.join(home, ".gemini");
  const discovery = path.join(root, "config", "skills");
  fs.rmSync(path.join(discovery, "akili-quick"), { recursive: true });
  // a skill folder without SKILL.md, holding one edited file and lacking another
  fs.rmSync(path.join(discovery, "tdd", "SKILL.md"));
  const extra = fs.readdirSync(path.join(discovery, "tdd")).find((f) => f.endsWith(".md"));
  assert.ok(extra, "fixture: tdd ships a second file");
  fs.writeFileSync(path.join(discovery, "tdd", extra), "KEPT\n");
  const workflow = path.join(root, "antigravity", "global_workflows", "akili-quick.md");
  const skillCopy = path.join(root, "skills", "akili-quick", "SKILL.md");
  fs.writeFileSync(workflow, "EDITED WORKFLOW\n");
  fs.writeFileSync(skillCopy, "EDITED COPY\n");
  fs.rmSync(path.join(root, "antigravity-cli", "skills", "akili-quick"), { recursive: true });

  const r = doctor(home);
  assert.equal(r.status, 1, r.stdout.slice(-2000));
  assert.deepEqual(lines(r.stdout, "MISSING"), ["MISSING akili-quick.md", "MISSING tdd"]);

  ok(home, ["doctor", "--tool", "antigravity", "--fix"]);
  const source = read(path.join(SOURCE_COMMANDS, "akili-quick.md"));
  assert.equal(read(path.join(discovery, "akili-quick", "SKILL.md")), source);
  assert.equal(read(path.join(root, "antigravity-cli", "skills", "akili-quick", "SKILL.md")), source);
  assert.equal(read(workflow), "EDITED WORKFLOW\n");
  assert.equal(read(skillCopy), "EDITED COPY\n");
  assert.equal(read(path.join(discovery, "tdd", extra)), "KEPT\n");
  assert.equal(read(path.join(discovery, "tdd", "SKILL.md")), read(path.join(SOURCE_SKILLS, "tdd", "SKILL.md")));
});

test("FR-4 missing legacy workflow folders: HEALTHY", (t) => {
  const home = mkHome(t);
  install(home);
  for (const d of V253_WORKFLOW_DIRS) fs.rmSync(path.join(home, ".gemini", d), { recursive: true });
  const r = doctor(home);
  assert.equal(r.status, 0, r.stdout.slice(-2000));
  assert.match(r.stdout, /HEALTHY/);
  assert.deepEqual(lines(r.stdout, "MISSING"), []);
});

test("FR-4 v2.53 global install: nothing is MISSING", (t) => {
  // v2.53 wrote exactly the folders in V253_*; today's global install writes no other.
  const home = mkHome(t);
  install(home);
  const r = doctor(home);
  assert.equal(r.status, 0);
  assert.deepEqual(lines(r.stdout, "MISSING"), []);
});

test("FR-4 v2.53 local install: MISSING, exit 1; --fix adds the shared root and keeps the rest", (t) => {
  const home = mkHome(t);
  v253Local(home);
  const before = tree(gemini(home));
  const r = doctor(home, "--local");
  assert.equal(r.status, 1, r.stdout.slice(-2000));
  assert.equal(lines(r.stdout, "MISSING").length, COMMANDS.length + SKILLS.length);
  ok(home, ["doctor", "--tool", "antigravity", "--local", "--fix"]);
  assertDiscovery(shared(home));
  assert.deepEqual(tree(gemini(home)), before);
  assert.deepEqual(lines(doctor(home, "--local").stdout, "MISSING"), []);
});

test("FR-3 the shared root is fourth in doctor's location numbers", (t) => {
  const home = mkHome(t);
  install(home, "--local");
  fs.appendFileSync(path.join(shared(home), "tdd", "SKILL.md"), "edit\n");
  assert.deepEqual(lines(doctor(home, "--local").stdout, "DIFFERS"), ["DIFFERS tdd (4:SKILL.md)"]);
});

test("FR-3 retired-skill cleanup and the stale scan never touch ./.agents/skills", (t) => {
  const home = mkHome(t);
  const theirs = path.join(shared(home), "gsap-core", "SKILL.md");
  const ours = path.join(gemini(home), "skills", "gsap-core", "SKILL.md");
  const plant = () => {
    for (const f of [theirs, ours]) {
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, "retired\n");
    }
  };
  plant();
  install(home, "--local");
  assert.ok(fs.existsSync(theirs), "install deleted a skill from the shared root");
  assert.equal(fs.existsSync(ours), false, "control: the private root is still cleaned");
  plant();
  const r = doctor(home, "--local");
  assert.equal(lines(r.stdout, "STALE").length, 1, "only the private copy is stale");
  doctor(home, "--local", "--fix");
  assert.ok(fs.existsSync(theirs), "doctor --fix deleted a skill from the shared root");
  assert.equal(fs.existsSync(ours), false);
});

test("FR-3 help calls the Antigravity workflow folders legacy", (t) => {
  const home = mkHome(t);
  assert.match(ok(home, ["help"]).stdout, /--antigravity-target[^\n]*(\n {20,}[^\n]*)*legacy workflow folders/);
});

// Returns false, with a printed reason, where the platform refuses to link.
function link(t, target, at, type) {
  try {
    fs.symlinkSync(target, at, type);
    return true;
  } catch (e) {
    if (process.platform !== "win32" || e.code !== "EPERM") throw e;
    t.skip("symlink creation is not permitted on this Windows runner");
    return false;
  }
}

const fixRun = (home) => akili(home, ["doctor", "--tool", "antigravity", "--fix"]);
const discoveryOf = (home) => path.join(home, ".gemini", "config", "skills");

test("FR-4 --fix follows a skill folder link and adds only the absent files", (t) => {
  const home = mkHome(t);
  install(home);
  const at = path.join(discoveryOf(home), "tdd");
  const real = path.join(home, "my-tdd");
  fs.mkdirSync(real);
  fs.writeFileSync(path.join(real, "mine.md"), "KEPT\n");
  fs.rmSync(at, { recursive: true });
  if (!link(t, real, at, "dir")) return;

  const r = fixRun(home);
  assert.equal(r.status, 0, r.stdout.slice(-2000));
  assert.deepEqual(lines(r.stdout, "FIXED"), ["FIXED tdd"]);
  assert.ok(fs.existsSync(path.join(at, "SKILL.md")), "reported FIXED, but SKILL.md is still absent");
  assert.equal(read(path.join(at, "SKILL.md")), read(path.join(SOURCE_SKILLS, "tdd", "SKILL.md")));
  assert.equal(read(path.join(real, "mine.md")), "KEPT\n");
  assert.ok(fs.lstatSync(at).isSymbolicLink(), "the link itself stays");
});

test("FR-4 --fix replaces a dangling SKILL.md link, command and skill", (t) => {
  const home = mkHome(t);
  install(home);
  const gone = path.join(home, "gone.md");
  const files = ["akili-quick", "tdd"].map((n) => path.join(discoveryOf(home), n, "SKILL.md"));
  for (const f of files) {
    fs.rmSync(f);
    if (!link(t, gone, f, "file")) return;
  }

  const r = fixRun(home);
  assert.equal(r.status, 0, r.stdout.slice(-2000));
  for (const f of files) assert.ok(fs.existsSync(f), `reported FIXED, but still absent: ${f}`);
  assert.equal(read(files[0]), read(path.join(SOURCE_COMMANDS, "akili-quick.md")));
  assert.equal(read(files[1]), read(path.join(SOURCE_SKILLS, "tdd", "SKILL.md")));
  assert.equal(fs.existsSync(gone), false, "nothing is written through the link");
});

test("FR-4 --fix reports an entry it cannot repair: MISSING, exit 1, nothing overwritten", (t) => {
  const home = mkHome(t);
  install(home);
  const files = ["akili-quick", "tdd"].map((n) => path.join(discoveryOf(home), n));
  for (const f of files) {
    fs.rmSync(f, { recursive: true });
    fs.writeFileSync(f, "A FILE\n");
  }

  const r = fixRun(home);
  assert.equal(r.status, 1, r.stdout.slice(-2000) + r.stderr);
  assert.deepEqual(lines(r.stdout, "FIXED"), []);
  assert.deepEqual(
    lines(r.stdout, "MISSING").map((l) => l.split(" (")[0]),
    ["MISSING akili-quick.md", "MISSING tdd"]
  );
  assert.doesNotMatch(r.stdout, /All issues repaired/);
  for (const f of files) assert.equal(read(f), "A FILE\n");
});
