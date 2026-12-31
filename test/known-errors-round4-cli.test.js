"use strict";

// @akili-spec bugfix/known-errors-round4
//
// T1: FR-1 (suggested commands reach the checked install), FR-4 (a broken link
// does not stop a repair) and FR-6b (help). Every run drives the real CLI with
// HOME and cwd pinned to scratch folders; `update` runs with stub npm and pnpm
// first on PATH.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const AKILI_BIN = path.join(__dirname, "..", "bin", "akili.js");

const needsLinks = { skip: process.platform === "win32" ? "needs symbolic links, which Windows restricts" : false };
const needsStub = { skip: process.platform === "win32" ? "update needs a POSIX npm stub" : false };

function scratch(t) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-round4-")));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const proj = path.join(home, "proj");
  fs.mkdirSync(proj);
  return { home, proj };
}

function stubDir(home) {
  const dir = path.join(home, ".npm-stub");
  fs.mkdirSync(dir, { recursive: true });
  const script = '#!/bin/sh\ncase "$1" in\n  list) echo "akili-specs@9.9.9" ;;\n  root) echo "/nonexistent-akili-root" ;;\n  *) exit 0 ;;\nesac\n';
  for (const pm of ["npm", "pnpm"]) fs.writeFileSync(path.join(dir, pm), script, { mode: 0o755 });
  return dir;
}

function run(home, args, { cwd = home, env: extra = {} } = {}) {
  const env = Object.assign({}, process.env);
  for (const key of Object.keys(env)) {
    if (/^(AKILI_|CODEX_HOME$|CURSOR_CONFIG_DIR$|GROK_HOME$)/.test(key)) delete env[key];
  }
  Object.assign(env, { HOME: home, USERPROFILE: home }, extra);
  if (args[0] === "update") env.PATH = stubDir(home) + path.delimiter + (process.env.PATH || "");
  const r = spawnSync(process.execPath, [AKILI_BIN, ...args], { cwd, encoding: "utf8", env });
  // eslint-disable-next-line no-control-regex
  return { status: r.status, out: ((r.stdout || "") + (r.stderr || "")).replace(/\x1b\[[0-9;]*m/g, "") };
}

function ok(home, args, opts) {
  const r = run(home, args, opts);
  assert.equal(r.status, 0, r.out);
  return r;
}

const doctorCommands = (out) => out.match(/akili doctor --tool[^\n;(]*?(?= to |\.(?:\s|$)| *[;(\n]|$)/gm) || [];
const NOTE = "(add the same target flags as this run)";
const NOTICE = "A project-local install was found in this folder";
const remove = (p) => fs.rmSync(p, { recursive: true, force: true });
const isLink = (p) => fs.lstatSync(p).isSymbolicLink();
const isFolder = (p) => fs.lstatSync(p).isDirectory();

function dangle(p) {
  remove(p);
  fs.symlinkSync(path.join(path.dirname(p), "gone-target-" + path.basename(p)), p, "dir");
}

// --- FR-1 ------------------------------------------------------------------

test("1a: install and doctor with --local suggest only --local doctor commands", (t) => {
  const { home, proj } = scratch(t);
  const installed = ok(home, ["install", "--tool", "claude", "--local"], { cwd: proj });
  assert.deepEqual(doctorCommands(installed.out), ["akili doctor --tool claude --local"], installed.out);

  remove(path.join(proj, ".claude", "skills", "tdd"));
  const checked = run(home, ["doctor", "--tool", "claude", "--local"], { cwd: proj });
  assert.equal(checked.status, 1, checked.out);
  assert.deepEqual(doctorCommands(checked.out), ["akili doctor --tool claude --local --fix"], checked.out);
  assert.match(checked.out, /akili update \(with the same --tool, --local and --target flags as this run\)/);
});

test("1a: update --local suggests only --local doctor commands", needsStub, (t) => {
  const { home, proj } = scratch(t);
  ok(home, ["install", "--tool", "claude", "--local"], { cwd: proj });
  const r = ok(home, ["update", "--local"], { cwd: proj });
  const found = doctorCommands(r.out);
  assert.equal(found.length, 2, r.out); // next steps and Verify
  for (const command of found) assert.equal(command, "akili doctor --tool claude --local", r.out);
});

test("1a: the Grok Bot record recovery commands carry this run's root flags", (t) => {
  const { home, proj } = scratch(t);
  fs.mkdirSync(path.join(proj, ".grokbot", "akili"), { recursive: true });
  fs.writeFileSync(path.join(proj, ".grokbot", "akili", "grokbot-owned.json"), "{corrupt");
  const r = run(home, ["install", "--tool", "grokbot", "--local"], { cwd: proj });
  const line = r.out.split("\n").find((l) => l.includes("To recover:"));
  assert.ok(line, r.out);
  const roots = `--grokbot-target ${path.join(proj, ".grokbot", "workflows")}`;
  assert.ok(line.includes(`akili doctor --tool grokbot ${roots} first`), line);
  assert.ok(line.includes(`akili install --tool grokbot ${roots} --force`), line);
});

test("1b: the repair command names the tools with missing entries, auto-detected or partial", (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "claude"]);
  ok(home, ["install", "--tool", "codex"]);
  remove(path.join(home, ".claude", "skills", "tdd"));

  const partial = run(home, ["doctor", "--tool", "all"]);
  const incomplete = ["claude", "opencode", "antigravity", "cursor", "grok"].map((tool) => `akili doctor --tool ${tool} --fix`);
  assert.deepEqual(doctorCommands(partial.out), incomplete, partial.out); // codex is complete: not named

  const onlyClaude = run(home, ["doctor"]);
  assert.match(onlyClaude.out, /Auto-detected/);
  assert.deepEqual(doctorCommands(onlyClaude.out), ["akili doctor --tool claude --fix"], onlyClaude.out);

  remove(path.join(home, ".agents", "skills", "tdd"));
  const both = run(home, ["doctor"]);
  assert.match(both.out, /- Run these to auto-repair the \d+ missing file\(s\):/);
  assert.deepEqual(doctorCommands(both.out), ["akili doctor --tool claude --fix", "akili doctor --tool codex --fix"], both.out);
});

test("1c: a target flag is named in words and its value is never rebuilt", (t) => {
  const { home } = scratch(t);
  const target = path.join(home, "custom-claude");
  const installed = ok(home, ["install", "--tool", "claude", "--claude-target", target]);
  assert.ok(installed.out.includes(NOTE), installed.out);

  remove(path.join(target, "skills", "tdd"));
  const checked = run(home, ["doctor", "--tool", "claude", "--target", target]);
  assert.deepEqual(doctorCommands(checked.out), ["akili doctor --tool claude --fix"], checked.out);
  assert.ok(checked.out.includes(NOTE), checked.out);
  assert.match(checked.out, /akili update \(with the same --tool, --local and --target flags as this run\)/);
  assert.ok(!checked.out.includes(NOTICE), checked.out);
});

test("1c: the equals form of a target flag is named too", (t) => {
  const { home } = scratch(t);
  const installed = ok(home, ["install", "--tool", "claude", `--claude-target=${path.join(home, "custom-claude")}`]);
  assert.ok(installed.out.includes(NOTE), installed.out);
});

test("1c: update with a target flag says to add the same flags to Verify", needsStub, (t) => {
  const { home } = scratch(t);
  const r = ok(home, ["update", "--tool", "claude", "--claude-target", path.join(home, "custom-claude")]);
  assert.match(r.out, /Verify: akili doctor --tool claude\n\s*\(add the same target flags as this run\)/);
});

test("1d: doctor names the local install it did not check, and only then", (t) => {
  const { home, proj } = scratch(t);
  ok(home, ["install", "--tool", "claude"]);
  remove(path.join(home, ".claude", "skills", "tdd"));

  const nothingLocal = run(home, ["doctor", "--tool", "claude"], { cwd: proj });
  assert.ok(!nothingLocal.out.includes(NOTICE), nothingLocal.out);
  const fromHome = run(home, ["doctor", "--tool", "claude"]);
  assert.ok(!fromHome.out.includes(NOTICE), fromHome.out);

  ok(home, ["install", "--tool", "claude", "--local"], { cwd: proj });
  const found = run(home, ["doctor", "--tool", "claude"], { cwd: proj });
  assert.ok(
    found.out.includes(`  - ${NOTICE} and was not checked: claude. Check it with akili doctor --tool claude --local.`),
    found.out
  );
  const targeted = run(home, ["doctor", "--tool", "claude", "--claude-target", path.join(home, ".claude-x")], { cwd: proj });
  assert.ok(!targeted.out.includes(NOTICE), targeted.out);
});

test("1d: a shared skills folder that was checked is not a second local install", (t) => {
  const { home } = scratch(t);
  const env = { CODEX_HOME: path.join(home, "codex-home") };
  ok(home, ["install", "--tool", "codex"], { env });
  remove(path.join(home, ".agents", "skills", "tdd"));
  // From HOME the local codex root (./.codex) differs, but its only evidence is the folder just checked.
  const r = run(home, ["doctor", "--tool", "codex"], { env });
  assert.equal(r.status, 1, r.out);
  assert.ok(!r.out.includes(NOTICE), r.out);
});

test("1d: Grok Bot has one install, so no local notice", (t) => {
  const { home, proj } = scratch(t);
  const env = { AKILI_GROKBOT_TARGET: path.join(home, "box", "workflows") };
  ok(home, ["install", "--tool", "grokbot"], { env });
  ok(home, ["install", "--tool", "grokbot", "--local"], { env, cwd: proj });
  remove(path.join(home, "box", "workflows", "tdd"));
  const r = run(home, ["doctor", "--tool", "grokbot"], { env, cwd: proj });
  assert.equal(r.status, 1, r.out);
  assert.ok(!r.out.includes(NOTICE), r.out);
});

test("1e: pins behavior, the single-tool hint text without --local or target flags is unchanged", (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "claude"]);
  remove(path.join(home, ".claude", "skills", "tdd"));
  const r = run(home, ["doctor", "--tool", "claude"]);
  assert.match(r.out, /\n  - Run akili doctor --tool claude --fix to auto-repair the \d+ missing file\(s\)\.\n  - Or run akili update to refresh the package and reinstall everything\.\n/);
  assert.ok(!r.out.includes(NOTE), r.out);
});

// --- FR-4 ------------------------------------------------------------------

// Where each tool reads a skill entry and a command folder from, under HOME.
const ROOTS = {
  claude: { skills: [".claude", "skills"], command: false, plugin: true },
  opencode: { skills: [".config", "opencode", "skills"], command: false },
  antigravity: { skills: [".gemini", "config", "skills"], command: true },
  codex: { skills: [".agents", "skills"], command: true },
  cursor: { skills: [".agents", "skills"], command: true },
  grok: { skills: [".agents", "skills"], command: true },
};

for (const [tool, spec] of Object.entries(ROOTS)) {
  test(`4a (${tool}): doctor --fix replaces dangling entry links with the packaged folder`, needsLinks, (t) => {
    const { home } = scratch(t);
    ok(home, ["install", "--tool", tool]);
    const root = path.join(home, ...spec.skills);
    const names = ["tdd", ...(spec.command ? ["akili-specify"] : []), ...(spec.plugin ? ["akili-panel"] : [])];
    if (tool === "antigravity") names.push("impeccable");
    for (const name of names) dangle(path.join(root, name));

    const r = ok(home, ["doctor", "--tool", tool, "--fix"]);

    for (const name of names) {
      assert.ok(isFolder(path.join(root, name)), `${name}: ${r.out}`);
      assert.match(r.out, new RegExp(`FIXED ${name}(\\.md)?\\n`), r.out);
    }
  });
}

test("4b: install skips a dangling command folder; --force replaces it; --dry-run removes nothing", needsLinks, (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "codex"]);
  const entry = path.join(home, ".agents", "skills", "akili-specify");
  dangle(entry);

  const plain = ok(home, ["install", "--tool", "codex"]);
  assert.ok(plain.out.includes(`skip existing ${entry} (differs: SKILL.md)`), plain.out);
  assert.ok(isLink(entry));

  ok(home, ["install", "--tool", "codex", "--force", "--dry-run"]);
  assert.ok(isLink(entry), "dry-run removes nothing");

  ok(home, ["install", "--tool", "codex", "--force"]);
  assert.ok(isFolder(entry));
  assert.ok(fs.existsSync(path.join(entry, "SKILL.md")));
});

test("4b: update replaces a dangling command folder", { skip: needsLinks.skip || needsStub.skip }, (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "codex"]);
  const entry = path.join(home, ".agents", "skills", "akili-specify");
  dangle(entry);
  ok(home, ["update", "--tool", "codex"]);
  assert.ok(fs.existsSync(path.join(entry, "SKILL.md")) && isFolder(entry));
});

test("4c: doctor --fix keeps a file or link to a file, reports it and goes on", needsLinks, (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "codex"]);
  const root = path.join(home, ".agents", "skills");
  const commandEntry = path.join(root, "akili-specify");
  const skillEntry = path.join(root, "tdd");
  const real = path.join(home, "some-file");
  fs.writeFileSync(real, "linked bytes\n");
  remove(commandEntry);
  fs.writeFileSync(commandEntry, "my bytes\n");
  remove(skillEntry);
  fs.symlinkSync(real, skillEntry, "file");
  remove(path.join(root, "kaizen"));

  const r = run(home, ["doctor", "--tool", "codex", "--fix"]);

  assert.equal(r.status, 1, r.out);
  const reason = `(not repaired: something else is at its path in ${root})`;
  assert.ok(r.out.includes(`MISSING akili-specify.md ${reason}`), r.out);
  assert.ok(r.out.includes(`MISSING tdd ${reason}`), r.out);
  assert.match(r.out, /FIXED kaizen\n/);
  assert.equal(fs.readFileSync(commandEntry, "utf8"), "my bytes\n");
  assert.ok(isLink(skillEntry));
  assert.equal(fs.readFileSync(real, "utf8"), "linked bytes\n");

  const plain = ok(home, ["install", "--tool", "codex"]);
  assert.ok(plain.out.includes(`skip existing ${commandEntry} (differs: SKILL.md)`), plain.out);
  ok(home, ["install", "--tool", "codex", "--force"]);
  assert.ok(isFolder(commandEntry) && isFolder(skillEntry));
  assert.equal(fs.readFileSync(real, "utf8"), "linked bytes\n");
});

test("4c: a file at the plugin folder is kept and reported, not claimed as FIXED", (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "claude"]);
  const entry = path.join(home, ".claude", "skills", "akili-panel");
  remove(entry);
  fs.writeFileSync(entry, "mine\n");
  const r = run(home, ["doctor", "--tool", "claude", "--fix"]);
  assert.equal(r.status, 1, r.out);
  assert.ok(r.out.includes(`MISSING akili-panel (not repaired: something else is at its path in ${path.dirname(entry)})`), r.out);
  assert.equal(fs.readFileSync(entry, "utf8"), "mine\n");
});

function assertPluginNotRepaired(r, root) {
  assert.equal(r.status, 1, r.out);
  assert.doesNotMatch(r.out, /FIXED akili-panel/);
  assert.ok(r.out.includes(`MISSING akili-panel (not repaired: something else is at its path in ${root})`), r.out);
}

test("4c: a file inside the plugin folder is kept and FIXED is not claimed", (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "claude"]);
  const root = path.join(home, ".claude", "skills");
  const inner = path.join(root, "akili-panel", ".claude-plugin");
  remove(inner);
  fs.writeFileSync(inner, "mine\n");
  assertPluginNotRepaired(run(home, ["doctor", "--tool", "claude", "--fix"]), root);
  assert.equal(fs.readFileSync(inner, "utf8"), "mine\n");
});

test("4c: a dangling link inside the plugin folder is kept and FIXED is not claimed", needsLinks, (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "claude"]);
  const root = path.join(home, ".claude", "skills");
  for (const inner of [[".claude-plugin"], [".claude-plugin", "plugin.json"]]) {
    const entry = path.join(root, "akili-panel", ...inner);
    dangle(entry);
    assertPluginNotRepaired(run(home, ["doctor", "--tool", "claude", "--fix"]), root);
    assert.ok(isLink(entry), entry);
    remove(entry);
    ok(home, ["doctor", "--tool", "claude", "--fix"]);
  }
});

// A link whose target exists but cannot be read is not dangling.
const needsDenied = {
  skip: needsLinks.skip || (process.getuid && process.getuid() === 0 ? "root can read a mode-000 folder" : false),
};

function withUnreadable(t, home, entries, body) {
  const locked = path.join(home, "locked");
  fs.mkdirSync(locked);
  for (const [index, entry] of entries.entries()) {
    const moved = path.join(locked, `target-${index}`);
    fs.renameSync(entry, moved);
    fs.symlinkSync(moved, entry, "dir");
  }
  fs.chmodSync(locked, 0o000);
  try {
    body();
  } finally {
    fs.chmodSync(locked, 0o755); // before the scratch HOME is removed
  }
}

for (const [tool, spec] of [["codex", ROOTS.codex], ["antigravity", ROOTS.antigravity], ["claude", ROOTS.claude]]) {
  test(`4d (${tool}): doctor --fix keeps a link whose target cannot be read`, needsDenied, (t) => {
    const { home } = scratch(t);
    ok(home, ["install", "--tool", tool]);
    const root = path.join(home, ...spec.skills);
    const names = ["tdd", ...(spec.command ? ["akili-specify"] : []), ...(spec.plugin ? ["akili-panel"] : [])];
    const entries = names.map((name) => path.join(root, name));
    withUnreadable(t, home, entries, () => {
      const r = run(home, ["doctor", "--tool", tool, "--fix"]);
      assert.equal(r.status, 1, r.out);
      assert.doesNotMatch(r.out, /\n\s+at /, r.out);
      for (const entry of entries) assert.ok(isLink(entry), `${entry}: ${r.out}`);
      for (const name of names) {
        assert.ok(new RegExp(`MISSING ${name}(\\.md)? \\(not repaired`).test(r.out), `${name}: ${r.out}`);
      }
    });
  });
}

test("4e: a skills folder link whose target cannot be read stops the run", needsDenied, (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "claude"]);
  const link = path.join(home, ".claude", "skills");
  withUnreadable(t, home, [link], () => {
    const r = run(home, ["doctor", "--tool", "claude", "--fix"]);
    assert.equal(r.status, 1, r.out);
    assert.ok(r.out.includes(`ERROR: ${link} is a link that cannot be read (EACCES).`), r.out);
    assert.doesNotMatch(r.out, /\n\s+at /, r.out);
    assert.ok(isLink(link));
  });
});

test("4d: pins behavior, a link to an existing folder is left as it is", needsLinks, (t) => {
  const { home } = scratch(t);
  ok(home, ["install", "--tool", "codex"]);
  const root = path.join(home, ".agents", "skills");
  const entries = ["tdd", "akili-specify"].map((name) => {
    const moved = path.join(home, `moved-${name}`);
    fs.renameSync(path.join(root, name), moved);
    fs.symlinkSync(moved, path.join(root, name), "dir");
    return path.join(root, name);
  });
  const r = ok(home, ["doctor", "--tool", "codex", "--fix"]);
  assert.match(r.out, /(OK tdd|DIFFERS tdd \(tdd\))\n/); // a skill link reads as today
  assert.match(r.out, /OK akili-specify\.md\n/);
  for (const entry of entries) assert.ok(isLink(entry), entry);
});

function assertStops(r, link) {
  assert.equal(r.status, 1, r.out);
  const target = fs.readlinkSync(link);
  assert.ok(
    r.out.includes(`ERROR: ${link} is a link to a folder that does not exist (${target}). Restore the target or remove the link, then run again.`),
    r.out
  );
  assert.doesNotMatch(r.out, /\n\s+at /, "no stack trace");
  assert.ok(isLink(link), "the link is still there");
}

test("4e: a dangling skills folder stops install, --dry-run and doctor --fix", needsLinks, (t) => {
  const { home } = scratch(t);
  const link = path.join(home, ".claude", "skills");
  fs.mkdirSync(path.dirname(link));
  dangle(link);
  assertStops(run(home, ["install", "--tool", "claude"]), link);
  assertStops(run(home, ["install", "--tool", "claude", "--dry-run"]), link);
  assertStops(run(home, ["doctor", "--tool", "claude", "--fix"]), link);

  const report = run(home, ["doctor", "--tool", "claude"]);
  assert.equal(report.status, 1, report.out);
  assert.match(report.out, /MISSING tdd\n/);
});

test("4e: a dangling commands folder or a dangling ancestor stops the run", needsLinks, (t) => {
  const { home } = scratch(t);
  const commands = path.join(home, ".claude", "commands");
  fs.mkdirSync(path.dirname(commands));
  dangle(commands);
  assertStops(run(home, ["install", "--tool", "claude"]), commands);

  const ancestor = path.join(home, ".agents");
  dangle(ancestor);
  assertStops(run(home, ["install", "--tool", "codex"]), ancestor);
});

test("4e: update stops on a dangling skills folder", { skip: needsLinks.skip || needsStub.skip }, (t) => {
  const { home } = scratch(t);
  const link = path.join(home, ".claude", "skills");
  fs.mkdirSync(path.dirname(link));
  dangle(link);
  assertStops(run(home, ["update", "--tool", "claude"]), link);
});

test("4e: a dangling resources folder stops the run", needsLinks, (t) => {
  const { home } = scratch(t);
  const link = path.join(home, ".claude", "akili");
  fs.mkdirSync(path.dirname(link));
  dangle(link);
  assertStops(run(home, ["install", "--tool", "claude"]), link);
});

test("4e: a partial Grok Bot run stops on a dangling resources folder", needsLinks, (t) => {
  const { home } = scratch(t);
  const env = { AKILI_GROKBOT_TARGET: path.join(home, "box", "workflows") };
  const link = path.join(home, "box", "akili");
  fs.mkdirSync(path.dirname(link));
  dangle(link);
  for (const args of [["install", "--commands-only"], ["install", "--skills-only"], ["doctor", "--fix", "--skills-only"]]) {
    assertStops(run(home, [...args, "--tool", "grokbot"], { env }), link);
  }
});

// --- FR-6b -----------------------------------------------------------------

test("6b: the help says update always overwrites and shows no update --force", (t) => {
  const { home } = scratch(t);
  const r = ok(home, ["help"]);
  assert.match(r.out, /\n  --force +With install: overwrite existing files \(update always does\)\n/);
  assert.match(r.out, /\n  akili update --tool both\n/);
  assert.doesNotMatch(r.out, /akili update[^\n]*--force/);
});
