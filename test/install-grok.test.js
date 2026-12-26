"use strict";

// @akili-spec changes/antigravity-grok-cli
//
// Grok CLI (`--tool grok`) as the sixth desktop install target: FR-5, FR-6,
// NFR-1 (no host config is ever edited). Every test drives the real CLI as a
// subprocess with HOME, USERPROFILE, GROK_HOME, CODEX_HOME and
// CURSOR_CONFIG_DIR pinned to scratch paths and AKILI_OFFLINE=1. PATH is set
// per test wherever the `grok` binary row matters.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const AKILI_BIN = path.join(__dirname, "..", "bin", "akili.js");
const NO_NETWORK = path.join(__dirname, "fixtures", "init", "no-network.js");
const VERSION = require("../package.json").version;
const SIX = ["claude", "opencode", "antigravity", "codex", "cursor", "grok"];

const stripAnsi = (s) => String(s || "").replace(/\x1b\[[0-9;]*m/g, "");

function mkHome(t) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-grok-")));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}

// GROK_HOME is blank by default, which FR-5 counts as unset (-> <home>/.grok),
// so an inherited value can never leak in. PATH holds no `grok` by default.
function scratchEnv(home, extra) {
  return Object.assign(
    {},
    process.env,
    {
      HOME: home,
      USERPROFILE: home,
      GROK_HOME: "",
      CODEX_HOME: path.join(home, ".codex"),
      CURSOR_CONFIG_DIR: path.join(home, ".cursor"),
      AKILI_GROKBOT_TARGET: path.join(home, ".grokbot-env-unused", "workflows"),
      AKILI_OFFLINE: "1",
      PATH: path.join(home, "no-bin"),
      Path: path.join(home, "no-bin"),
    },
    extra || {}
  );
}

function akili(home, args, opts = {}) {
  const r = spawnSync(process.execPath, [AKILI_BIN, ...args], {
    encoding: "utf8",
    cwd: opts.cwd || home,
    env: scratchEnv(home, opts.env),
  });
  return { status: r.status, stdout: stripAnsi(r.stdout), stderr: stripAnsi(r.stderr) };
}

function ok(home, args, opts) {
  const r = akili(home, args, opts);
  assert.equal(r.status, 0, `akili ${args.join(" ")} exited ${r.status}\n${r.stdout}\n${r.stderr}`);
  return r;
}

// Relative path -> content, for every file under dir.
function tree(dir) {
  const out = {};
  (function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else out[path.relative(dir, full).split(path.sep).join("/")] = fs.readFileSync(full, "utf8");
    }
  })(dir);
  return out;
}

const list = (dir) => fs.readdirSync(dir).sort();
const detected = (output) => {
  const m = /Auto-detected installed target\(s\):\s*(.+)/.exec(output);
  return m ? m[1].split(",").map((s) => s.trim()) : [];
};
const headers = (output) => [...output.matchAll(/^([A-Z]+) target: /gm)].map((m) => m[1].toLowerCase());

function assertInstalled(skillsDir, resourcesDir) {
  assert.ok(fs.existsSync(path.join(skillsDir, "akili-execute", "SKILL.md")), `no command-skill under ${skillsDir}`);
  assert.ok(fs.existsSync(path.join(skillsDir, "tdd", "SKILL.md")), `no packaged skill under ${skillsDir}`);
  assert.ok(fs.existsSync(path.join(resourcesDir, "templates", "leader.md")), `no resources under ${resourcesDir}`);
}

test("FR-5 install: writes only ~/.agents/skills and ~/.grok/akili", (t) => {
  const home = mkHome(t);
  const r = ok(home, ["install", "--tool", "grok"]);
  assert.match(r.stdout, /^GROK target: /m);
  assert.deepEqual(list(home), [".agents", ".grok"]);
  assert.deepEqual(list(path.join(home, ".grok")), ["akili"]);
  assert.deepEqual(list(path.join(home, ".agents")), ["skills"]);
  assertInstalled(path.join(home, ".agents", "skills"), path.join(home, ".grok", "akili"));
  assert.match(r.stdout, /akili doctor --tool grok\b/);
});

test("NFR-1: install, forced reinstall and doctor --fix leave the Grok home's own files byte-identical", (t) => {
  const home = mkHome(t);
  const grok = path.join(home, ".grok");
  const seeded = {
    "config.toml": "[compat.claude]\nhooks = true\n",
    "settings.json": '{"a":1}\r\n',
    "hooks/own.json": "{}\n",
    "skills/mine/SKILL.md": "# mine\n",
  };
  for (const [rel, content] of Object.entries(seeded)) {
    fs.mkdirSync(path.dirname(path.join(grok, rel)), { recursive: true });
    fs.writeFileSync(path.join(grok, rel), content);
  }
  const outsideResources = () => Object.fromEntries(Object.entries(tree(grok)).filter(([rel]) => !rel.startsWith("akili/")));

  ok(home, ["install", "--tool", "grok"]);
  assert.deepEqual(outsideResources(), seeded, "after install");
  ok(home, ["install", "--tool", "grok", "--force"]); // what `update` runs
  assert.deepEqual(outsideResources(), seeded, "after install --force");
  fs.rmSync(path.join(grok, "akili", "templates", "leader.md"));
  ok(home, ["doctor", "--tool", "grok", "--fix"]);
  assert.deepEqual(outsideResources(), seeded, "after doctor --fix");
});

test("FR-5: $GROK_HOME, set and not blank, replaces ~/.grok", (t) => {
  const home = mkHome(t);
  const grokHome = path.join(home, "elsewhere");
  ok(home, ["install", "--tool", "grok"], { env: { GROK_HOME: grokHome } });
  assert.deepEqual(list(home), [".agents", "elsewhere"]);
  assertInstalled(path.join(home, ".agents", "skills"), path.join(grokHome, "akili"));
});

test("FR-5: a blank $GROK_HOME counts as unset", (t) => {
  const home = mkHome(t);
  ok(home, ["install", "--tool", "grok"], { env: { GROK_HOME: "   " } });
  assert.deepEqual(list(home), [".agents", ".grok"]);
});

test("FR-5: --local writes ./.grok/akili and ./.agents/skills and ignores $GROK_HOME", (t) => {
  const home = mkHome(t);
  const project = path.join(home, "project");
  fs.mkdirSync(project);
  ok(home, ["install", "--tool", "grok", "--local"], { cwd: project, env: { GROK_HOME: path.join(home, "elsewhere") } });
  assert.deepEqual(list(home), ["project"]);
  assert.deepEqual(list(project), [".agents", ".grok"]);
  assertInstalled(path.join(project, ".agents", "skills"), path.join(project, ".grok", "akili"));
});

test("FR-5: --grok-target and --grok-skills-target relocate the two roots independently", (t) => {
  const home = mkHome(t);
  ok(home, ["install", "--tool", "grok", "--grok-target", path.join(home, "g"), "--grok-skills-target", path.join(home, "s")]);
  assert.deepEqual(list(home), ["g", "s"]);
  assertInstalled(path.join(home, "s"), path.join(home, "g", "akili"));
});

test("FR-5: --target with --tool grok selects <path>/akili and <path>/skills", (t) => {
  const home = mkHome(t);
  ok(home, ["install", "--tool", "grok", "--target", path.join(home, "box")]);
  assert.deepEqual(list(home), ["box"]);
  assertInstalled(path.join(home, "box", "skills"), path.join(home, "box", "akili"));
});

test("FR-5 doctor: healthy after install; a removed file is MISSING, then --fix restores it", (t) => {
  const home = mkHome(t);
  ok(home, ["install", "--tool", "grok"]);
  const healthy = ok(home, ["doctor", "--tool", "grok"]);
  assert.match(healthy.stdout, /GROK\s+HEALTHY/);
  const command = path.join(home, ".agents", "skills", "akili-execute", "SKILL.md");
  const resource = path.join(home, ".grok", "akili", "templates", "leader.md");
  const skill = path.join(home, ".agents", "skills", "tdd");
  fs.rmSync(command);
  fs.rmSync(resource);
  fs.rmSync(skill, { recursive: true });
  const broken = akili(home, ["doctor", "--tool", "grok"]);
  assert.equal(broken.status, 1, broken.stdout);
  assert.match(broken.stdout, /missing 3\b/);
  ok(home, ["doctor", "--tool", "grok", "--fix"]);
  assert.ok(fs.existsSync(command) && fs.existsSync(resource) && fs.existsSync(path.join(skill, "SKILL.md")));
});

test("FR-5 doctor: a missing grok binary prints NOT FOUND with both install commands and never changes the exit code", (t) => {
  const home = mkHome(t);
  ok(home, ["install", "--tool", "grok"]);
  const r = akili(home, ["doctor", "--tool", "grok"]);
  assert.match(r.stdout, /NOT FOUND grok /, r.stdout);
  assert.ok(r.stdout.includes("curl -fsSL https://x.ai/cli/install.sh | bash"), r.stdout);
  assert.ok(r.stdout.includes("irm https://x.ai/cli/install.ps1 | iex"), r.stdout);
  assert.match(r.stdout, /missing 0\b/);
  assert.equal(r.status, 0, r.stdout);
});

test("FR-5 doctor: a grok binary on PATH reads OK", (t) => {
  const home = mkHome(t);
  const bin = path.join(home, "bin");
  fs.mkdirSync(bin);
  // Windows probes the .cmd shim (execCliSync); elsewhere a sh script.
  if (process.platform === "win32") fs.writeFileSync(path.join(bin, "grok.cmd"), "@echo grok 9.9.9\r\n");
  else fs.writeFileSync(path.join(bin, "grok"), "#!/bin/sh\necho 'grok 9.9.9'\n", { mode: 0o755 });
  ok(home, ["install", "--tool", "grok"]);
  const r = ok(home, ["doctor", "--tool", "grok"], { env: { PATH: bin, Path: bin } });
  assert.match(r.stdout, /OK grok \(grok 9\.9\.9\)/, r.stdout);
});

// NFR-2: grok's Windows installer ships grok.exe and no .cmd shim. A preload
// reports win32 and stands in for cmd.exe with that layout: only a shell probe
// of the bare name (PATHEXT) or grok.exe itself finds it. Runs on every OS.
test("FR-5 doctor on win32: an installed grok.exe (no .cmd shim) reads OK", (t) => {
  const home = mkHome(t);
  ok(home, ["install", "--tool", "grok"]);
  const probes = path.join(home, "probes.log");
  const preload = path.join(home, "win32-grok.js");
  fs.writeFileSync(
    preload,
    `"use strict";
const fs = require("fs");
const cp = require("child_process");
Object.defineProperty(process, "platform", { value: "win32" });
cp.execFileSync = (file, args, options) => {
  fs.appendFileSync(${JSON.stringify(probes)}, JSON.stringify([file, args, Boolean(options && options.shell)]) + "\\n");
  const shell = Boolean(options && options.shell);
  if ((file === "grok" && shell) || file === "grok.exe") return Buffer.from("grok 9.9.9\\r\\n");
  throw Object.assign(new Error("not found"), { code: "ENOENT" });
};
`
  );
  const r = spawnSync(process.execPath, ["--require", preload, AKILI_BIN, "doctor", "--tool", "grok"], {
    encoding: "utf8",
    cwd: home,
    env: scratchEnv(home),
  });
  const out = stripAnsi(r.stdout);
  const seen = fs.readFileSync(probes, "utf8");
  assert.match(out, /OK grok \(grok 9\.9\.9\)/, `probes:\n${seen}\n${out}\n${r.stderr}`);
  assert.ok(seen.includes(JSON.stringify(["grok", ["--version"], true])), seen);
});

test("FR-5 doctor: the grok row shows only when grok is checked", (t) => {
  const home = mkHome(t);
  ok(home, ["install", "--tool", "cursor"]);
  const r = ok(home, ["doctor", "--tool", "cursor"]);
  assert.doesNotMatch(r.stdout, /(OK|NOT FOUND) grok\b/);
});

test("FR-5: the unknown --tool error lists both grok and grokbot; help names the grok flags", (t) => {
  const home = mkHome(t);
  const r = akili(home, ["install", "--tool", "nope"]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--tool must be one of: claude, opencode, antigravity, codex, cursor, grok, grokbot, both, all/);
  const help = ok(home, ["help"]).stdout;
  assert.match(help, /--grok-target/);
  assert.match(help, /--grok-skills-target/);
});

test("FR-6 all: six tools, never Grok Bot, and the verify hint is --tool all", (t) => {
  const home = mkHome(t);
  const dry = ok(home, ["install", "--tool", "all", "--dry-run"]);
  assert.deepEqual(headers(dry.stdout), SIX);
  assert.deepEqual(list(home), [], "dry run wrote files");
  const real = ok(home, ["install", "--tool", "all"]);
  assert.match(real.stdout, /akili doctor --tool all\b/);
  assert.doesNotMatch(real.stdout, /GROKBOT/);
  const doc = ok(home, ["doctor", "--tool", "all"]);
  assert.match(doc.stdout, /GROK\s+HEALTHY/);
  assert.doesNotMatch(doc.stdout, /GROKBOT/);
});

for (const tool of ["codex", "cursor", "grok"]) {
  test(`FR-6 detection: a machine where AKILI installed only ${tool} detects only ${tool}`, (t) => {
    const home = mkHome(t);
    ok(home, ["install", "--tool", tool]);
    const r = akili(home, ["doctor"]);
    assert.deepEqual(detected(r.stdout), [tool], r.stdout);
  });
}

test("FR-6 detection: a v2.53 home with five tools does not gain grok", (t) => {
  const home = mkHome(t);
  for (const tool of SIX.slice(0, 5)) ok(home, ["install", "--tool", tool]);
  const r = akili(home, ["doctor"]);
  assert.deepEqual(detected(r.stdout), SIX.slice(0, 5), r.stdout);
  assert.ok(!fs.existsSync(path.join(home, ".grok")));
});

// ---- init ------------------------------------------------------------------
// Answers are written one at a time, after their question has printed, over a
// plain pipe (no pty), so this runs on every OS.
function runInit(home, cwd, toolAnswer, scopeAnswer) {
  fs.writeFileSync(path.join(home, ".akili-specs-update.json"), JSON.stringify({ checkedAt: Date.now(), latest: VERSION }));
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--require", NO_NETWORK, AKILI_BIN, "init"], {
      cwd,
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

test("FR-6 init: the menu keeps 1-6, then 7) All six and 8) Grok CLI", async (t) => {
  const home = mkHome(t);
  const cwd = path.join(home, "project");
  fs.mkdirSync(cwd);
  const r = await runInit(home, cwd, "8", "2");
  const menu = r.stdout.split("\n").filter((l) => /^ {2}\d\) /.test(l)).slice(0, 8);
  assert.deepEqual(menu, [
    "  1) Claude Code",
    "  2) OpenCode",
    "  3) Google Antigravity",
    "  4) OpenAI Codex",
    "  5) Cursor",
    "  6) Both (Claude Code + OpenCode)",
    "  7) All six",
    "  8) Grok CLI",
  ]);
});

const INIT_ANSWERS = {
  1: ["claude"],
  2: ["opencode"],
  3: ["antigravity"],
  4: ["codex"],
  5: ["cursor"],
  6: ["claude", "opencode"],
  7: SIX,
  8: ["grok"],
  99: ["claude"],
};

for (const [answer, tools] of Object.entries(INIT_ANSWERS)) {
  test(`FR-6 init: answer ${answer} installs ${tools.join(", ")}`, async (t) => {
    const home = mkHome(t);
    const cwd = path.join(home, "project");
    fs.mkdirSync(cwd);
    const r = await runInit(home, cwd, answer, "2");
    assert.equal(r.status, 0, r.stdout);
    assert.deepEqual(headers(r.stdout), tools, r.stdout);
    if (answer === "8") {
      assert.deepEqual(list(cwd), [".agents", ".grok"]);
      assertInstalled(path.join(cwd, ".agents", "skills"), path.join(cwd, ".grok", "akili"));
    }
  });
}

test("FR-6 init: a global Grok CLI install uses ~/.grok and ~/.agents/skills", async (t) => {
  const home = mkHome(t);
  const cwd = path.join(home, "project");
  fs.mkdirSync(cwd);
  const r = await runInit(home, cwd, "8", "1");
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual(list(cwd), []);
  assertInstalled(path.join(home, ".agents", "skills"), path.join(home, ".grok", "akili"));
});
