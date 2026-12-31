"use strict";

// @akili-spec bugfix/update-dry-run
//
// `update --dry-run` previews an update without running it. Every run drives the
// real CLI with HOME and cwd in a scratch folder, stub npm and pnpm first on
// PATH (each logs its calls), and https.get replaced by a preload that logs and
// fails, so neither a real package manager nor the registry is reached.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const AKILI_BIN = path.join(__dirname, "..", "bin", "akili.js");
const PRELOAD = path.join(__dirname, "fixtures", "update-dry-run", "tty-no-network.js");
const posix = { skip: process.platform === "win32" ? "update needs a POSIX npm stub" : false };

const STUB = `#!/bin/sh
name=\${0##*/}
echo "$name $*" >> "$STUB_LOG"
if [ "$1" = list ]; then
  scope=local
  [ "$2" = -g ] && scope=global
  [ "$name:$scope" = "$STUB_INSTALL" ] && echo "akili-specs@9.9.9"
elif [ "$1" = root ]; then
  echo "/nonexistent-akili-root"
fi
exit 0
`;

const INSTALLS = [
  { install: "npm:global", command: "npm install -g akili-specs@latest" },
  { install: "npm:local", command: "npm install akili-specs@latest" },
  { install: "pnpm:global", command: "pnpm add -g akili-specs@latest" },
  { install: "pnpm:local", command: "pnpm add akili-specs@latest" },
];

// home (with proj inside) is what a preview must not touch; the stubs and their
// logs live in a second folder so that logging does not change that tree.
function scratch(t) {
  const make = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-update-dry-")));
  const home = make();
  const tools = make();
  t.after(() => [home, tools].forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));
  const proj = path.join(home, "proj");
  fs.mkdirSync(proj);
  for (const pm of ["npm", "pnpm"]) fs.writeFileSync(path.join(tools, pm), STUB, { mode: 0o755 });
  return { home, proj, tools, log: path.join(tools, "calls.log"), net: path.join(tools, "net.log") };
}

const lines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean) : []);

function run(s, args, { install = "", tty = false } = {}) {
  const env = Object.assign({}, process.env);
  for (const key of Object.keys(env)) {
    if (/^(AKILI_|STUB_|CODEX_HOME$|CURSOR_CONFIG_DIR$|GROK_HOME$)/.test(key)) delete env[key];
  }
  Object.assign(env, {
    HOME: s.home,
    USERPROFILE: s.home,
    PATH: s.tools + path.delimiter + (process.env.PATH || ""),
    npm_config_user_agent: "npm/10.0.0", // npm test sets its own; it orders the probes
    STUB_LOG: s.log,
    STUB_NET_LOG: s.net,
    STUB_INSTALL: install,
    STUB_TTY: tty ? "1" : "",
  });
  for (const file of [s.log, s.net]) fs.rmSync(file, { force: true });
  const r = spawnSync(process.execPath, ["--require", PRELOAD, AKILI_BIN, ...args], {
    cwd: s.proj,
    encoding: "utf8",
    env,
  });
  // eslint-disable-next-line no-control-regex
  const out = ((r.stdout || "") + (r.stderr || "")).replace(/\x1b\[[0-9;]*m/g, "");
  return { status: r.status, out, calls: lines(s.log), requests: lines(s.net) };
}

// Every entry under root: path, type, contents and modification time.
function snapshot(root, rel = "", into = {}) {
  const full = path.join(root, rel);
  const stat = fs.lstatSync(full);
  const type = stat.isDirectory() ? "dir" : stat.isSymbolicLink() ? "link" : "file";
  const content =
    type === "file"
      ? crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex")
      : type === "link"
        ? fs.readlinkSync(full)
        : "";
  into[rel || "."] = `${type} ${stat.mtimeMs} ${content}`;
  if (type === "dir") for (const name of fs.readdirSync(full)) snapshot(root, path.join(rel, name), into);
  return into;
}

// A Claude install holding an outdated, a locally edited and a retired entry.
function staleInstall(s) {
  const r = run(s, ["install", "--tool", "claude"]);
  assert.equal(r.status, 0, r.out);
  const claude = path.join(s.home, ".claude");
  const outdated = path.join(claude, "commands", "akili-execute.md");
  const edited = path.join(claude, "skills", "tdd", "SKILL.md");
  const retired = path.join(claude, "skills", "gsap-core");
  fs.writeFileSync(outdated, "an older release\n");
  fs.appendFileSync(edited, "a local edit\n");
  fs.mkdirSync(retired);
  fs.writeFileSync(path.join(retired, "SKILL.md"), "retired\n");
  return { outdated, edited, retired };
}

for (const { install, command } of INSTALLS) {
  test(`1a/2a: dry run of a ${install} install lists only, writes nothing and names the command`, posix, (t) => {
    const s = scratch(t);
    const { outdated, edited } = staleInstall(s);
    const before = snapshot(s.home);

    const r = run(s, ["update", "--dry-run"], { install });

    assert.ok(r.calls.length > 0, "the stub did not run");
    assert.deepEqual(r.calls.filter((call) => !/^p?npm list /.test(call)), [], r.out);
    assert.deepEqual(snapshot(s.home), before);
    assert.equal(r.status, 0, r.out);
    assert.ok(r.out.includes(`A real run would run: ${command}\n`), r.out);
    assert.match(r.out, /the package was not updated/);
    assert.match(r.out, /file preview below comes from the running version .* the new version may differ/);
    for (const entry of [outdated, path.dirname(edited)]) assert.ok(r.out.includes(`would overwrite ${entry}\n`), r.out);
    assert.match(r.out, /Update Summary \(dry run\)/);
    assert.doesNotMatch(r.out, /updated successfully|reinstall|Package: updated|already up to date|Verify:/i);
  });
}

test("1a: dry run on an empty target creates nothing", posix, (t) => {
  const s = scratch(t);
  const before = snapshot(s.home);
  const r = run(s, ["update", "--dry-run"], { install: "npm:global" });
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(r.calls.filter((call) => !/^p?npm list /.test(call)), [], r.out);
  assert.deepEqual(snapshot(s.home), before);
});

test("1b: on a terminal a dry run makes no registry request; a real update still does", posix, (t) => {
  const s = scratch(t);
  const cache = path.join(s.home, ".akili-specs-update.json");

  const dry = run(s, ["update", "--dry-run"], { install: "npm:global", tty: true });
  assert.equal(dry.status, 0, dry.out);
  assert.deepEqual(dry.requests, [], dry.out);
  assert.ok(!fs.existsSync(cache));

  const real = run(s, ["update"], { install: "npm:global", tty: true });
  assert.equal(real.status, 0, real.out);
  assert.equal(real.requests.length, 1, real.out);
});

for (const { install, command } of INSTALLS) {
  test(`3a: a real update of a ${install} install runs the command and reinstalls`, posix, (t) => {
    const s = scratch(t);
    const { outdated, retired } = staleInstall(s);

    const r = run(s, ["update"], { install });

    assert.equal(r.status, 0, r.out);
    assert.deepEqual(r.calls.filter((call) => /^p?npm (install|add) /.test(call)), [command], r.out);
    assert.notEqual(fs.readFileSync(outdated, "utf8"), "an older release\n");
    assert.ok(!fs.existsSync(retired), r.out);
    assert.match(r.out, /Update Summary\n/);
    assert.match(r.out, /Files: reinstalled with --force for claude/);
  });
}

test("3b: with no persistent install nothing is installed, with or without --dry-run", posix, (t) => {
  const s = scratch(t);
  const before = snapshot(s.home);
  for (const args of [["update"], ["update", "--dry-run"]]) {
    const r = run(s, args);
    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /No persistent installation to update/);
    assert.ok(r.calls.length > 0, "the stub did not run");
    assert.deepEqual(r.calls.filter((call) => !/^p?npm list /.test(call)), [], r.out);
  }
  assert.deepEqual(snapshot(s.home), before);
});
