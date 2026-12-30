"use strict";

// @akili-spec changes/antigravity-grok-cli
//
// Tester suite: clauses the author tests leave open, and the spec's tasks driven
// together through the real CLI. Expected values: requirements.md §6 at 6e3cb7a.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const AKILI_BIN = path.join(ROOT, "bin", "akili.js");
const ROLES = ["leader", "implementer", "reviewer", "tester"];
const read = (...p) => fs.readFileSync(path.join(...p), "utf8");
const stripAnsi = (s) => String(s || "").replace(/\x1b\[[0-9;]*m/g, "");
const bashOnly = process.platform === "win32" ? { skip: "the gate is a bash script; see test/tasks-gate.test.js" } : {};

function scratch(t) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-agc-")));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const project = path.join(home, "project");
  fs.mkdirSync(project);
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    GROK_HOME: path.join(home, ".grok"),
    CODEX_HOME: path.join(home, ".codex"),
    CURSOR_CONFIG_DIR: path.join(home, ".cursor"),
    AKILI_GROKBOT_TARGET: path.join(home, ".grokbot-unused", "workflows"),
    AKILI_OFFLINE: "1",
  };
  // Every child process gets the scratch homes above and AKILI_OFFLINE=1.
  const akili = (...args) => {
    const r = spawnSync(process.execPath, [AKILI_BIN, ...args], { cwd: project, env, encoding: "utf8" });
    return { status: r.status, stdout: stripAnsi(r.stdout), stderr: stripAnsi(r.stderr) };
  };
  const ok = (...args) => {
    const r = akili(...args);
    assert.equal(r.status, 0, `akili ${args.join(" ")}\n${r.stdout.slice(-2000)}\n${r.stderr}`);
    return r;
  };
  return { home, project, env, akili, ok };
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function tree(dir, rel = "", out = {}) {
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) tree(dir, r, out);
    else out[r] = read(dir, r);
  }
  return out;
}

// The text from `start` up to `end`; both anchors must exist.
function between(text, start, end) {
  const from = text.indexOf(start);
  assert.ok(from >= 0, `anchor not found: ${start}`);
  const to = text.indexOf(end, from + start.length);
  assert.ok(to >= 0, `anchor not found: ${end}`);
  return text.slice(from, to);
}

const constitution = () => read(ROOT, ".claude", "commands", "akili-constitution.md").replace(/\r\n/g, "\n");
const architect = (name) => read(ROOT, ".claude", "skills", "software-architect", "references", name).replace(/\r\n/g, "\n");
// Step 8F sends the reader to constitution-hooks.md, which holds steps 1 to 5; the script is a file.
const step8F = () => {
  assert.ok(between(constitution(), "### Step 8F: ", "\n### Step 9: ").includes("`software-architect/references/constitution-hooks.md`"), "Step 8F names its reference");
  return architect("constitution-hooks.md");
};
// A fenced block inside a numbered step: three spaces of indentation.
function fence(text, anchor, lang) {
  assert.ok(text.includes(anchor), `anchor not found: ${anchor}`);
  const block = between(text.slice(text.indexOf(anchor)), `   \`\`\`${lang}\n`, "\n   ```\n");
  return block.split("\n").slice(1).map((l) => l.replace(/^ {3}/, "")).join("\n") + "\n";
}

test("FR-3 + FR-5 + FR-7 + NFR-1: local Antigravity and Grok CLI installs, then routing, live together and edit no host configuration", (t) => {
  const { home, project, akili, ok } = scratch(t);
  const theirs = {
    ".grok/config.toml": "[compat.cursor]\nhooks = true\n",
    "project/.grok/config.toml": "[subagents]\n",
    "project/.claude/settings.json": '{"hooks":{}}\r\n',
    "project/.cursor/hooks.json": '{"version":1}\n',
    "project/.gemini/settings.json": "{}\n",
  };
  for (const [rel, content] of Object.entries(theirs)) write(path.join(home, rel), content);

  ok("install", "--tool", "antigravity", "--local");
  ok("install", "--tool", "grok", "--local");
  ok("routing", "--hosts", "antigravity,grok", "--wrappers", "yes", "--yes",
    "--models", "antigravity=gemini-4-neon-high,gemini-helium-medium,gemini-4-hydrogen-medium",
    "--models", "grok=grok-4.7,composer-2.5,claude-opus-5-6", "--cli", "antigravity=agy", "--cli", "grok=grok");

  const model = (file) => read(project, file).match(/^model: (.*)$/m)[1];
  assert.deepEqual(ROLES.map((r) => model(`.agents/agents/akili-${r}/agent.md`)), ["inherit", "pro", "flash", "pro"]);
  const grok = ROLES.map((r) => model(`.grok/agents/akili-${r}.md`));
  assert.notEqual(grok[2], grok[1], "Grok Reviewer = Implementer");

  const files = tree(home);
  for (const [rel, content] of Object.entries(theirs)) assert.equal(files[rel], content, rel);
  const outside = Object.keys(files).filter((f) => !f.startsWith("project/") && !(f in theirs) && !/^\.akili/.test(f));
  assert.deepEqual(outside, [], "a local run wrote to the home folder");
  const added = Object.keys(files).filter((f) => /^project\/\.(grok|claude|cursor|codex)\//.test(f) && !(f in theirs));
  assert.deepEqual(added.filter((f) => !/^project\/\.grok\/(akili|agents)\//.test(f)), []);

  // Sharing ./.agents/skills, each tool is healthy and only these two are detected.
  const both = akili("doctor", "--local");
  assert.equal(both.status, 0, both.stdout.slice(-2000));
  assert.match(both.stdout, /Auto-detected installed target\(s\): antigravity, grok\s*$/m);
});

test("FR-3 Global install: over an earlier install, no file is removed, moved or changed", (t) => {
  const { home, ok } = scratch(t);
  ok("install", "--tool", "antigravity");
  const gemini = path.join(home, ".gemini");
  write(path.join(gemini, "antigravity", "global_workflows", "akili-quick.md"), "EDITED\n");
  write(path.join(gemini, "antigravity-cli", "workflows", "mine.md"), "MINE\n");
  const before = tree(gemini);
  ok("install", "--tool", "antigravity");
  assert.deepEqual(tree(gemini), before);
  ok("install", "--tool", "antigravity", "--force"); // what `update` runs
  assert.deepEqual(Object.keys(before).filter((f) => !fs.existsSync(path.join(gemini, f))), []);
});

test("FR-4 Only legacy workflows: a command left only as workflow files is MISSING, exit 1; --fix restores it", (t) => {
  const { home, akili, ok } = scratch(t);
  ok("install", "--tool", "antigravity");
  const gemini = path.join(home, ".gemini");
  const skillRoots = ["config/skills", "skills", "antigravity-cli/skills"];
  for (const d of skillRoots) fs.rmSync(path.join(gemini, d, "akili-quick"), { recursive: true });
  const r = akili("doctor", "--tool", "antigravity");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^\s*MISSING akili-quick\.md/m);
  ok("doctor", "--tool", "antigravity", "--fix");
  for (const d of skillRoots) assert.ok(fs.existsSync(path.join(gemini, d, "akili-quick", "SKILL.md")), d);
});

test("FR-5 Unknown tool name: doctor lists both grok and grokbot too", (t) => {
  const r = scratch(t).akili("doctor", "--tool", "nope");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\bgrok, grokbot\b/);
});

test("FR-10 No Cursor hook file for Grok: Step 8F and the docs say so", () => {
  const grokStep = between(step8F(), "5. **On the Grok CLI:**", "\n\n").replace(/\s+/g, " ");
  assert.match(grokStep, /write the Claude Code entry \(step 2\)[^.]* and no other entry/);
  assert.match(grokStep, /write \*\*no `\.cursor\/hooks\.json` for the Grok CLI\*\*/);
  assert.match(between(step8F(), "4. **On Cursor**", "\n\n"), /the Cursor app; for the Grok CLI see step 5/);
  const docs = between(read(ROOT, "docs", "cli.md").replace(/\r\n/g, "\n"), "### Hooks in Grok\n", "\n## ");
  assert.match(docs, /load errors[^\n]*`~\/\.cursor\/hooks\.json`/);
  assert.match(docs, /`\[compat\.cursor\] hooks = false` in `~\/\.grok\/config\.toml`/);
});

// Follows step 5 by hand: the step 2 entry and the script it names, nothing else.
test("FR-10: the Step 8F entry alone gates a Grok Implementer's edit in a routed project", bashOnly, (t) => {
  const { project, env, ok } = scratch(t);
  ok("routing", "--hosts", "grok", "--models", "grok=grok-4.7,composer-2.5,claude-opus-5-6", "--cli", "grok=grok", "--wrappers", "yes", "--yes");
  const entry = JSON.parse(fence(step8F(), "2. Merge into the project's `.claude/settings.json`", "json")).hooks.PreToolUse[0];
  const command = entry.hooks[0].command;
  write(path.join(project, command.replace(/^bash /, "")), architect("akili-tasks-gate.sh"));
  const spec = path.join(project, "docs", "specs", "changes", "x");
  write(path.join(spec, "tasks.md"), "- [ ] T1\n");
  write(path.join(spec, "execution.md"), "started\n");
  // Links are not followed: an alias of the spec folder is judged by its own name.
  fs.symlinkSync(spec, path.join(project, "alias"), "dir");

  const call = (file, newText) => {
    const input = { hookEventName: "pre_tool_use", tool_name: "search_replace", cwd: project, tool_input: { file_path: file, old_string: "- [ ] T1", new_string: newText } };
    const r = spawnSync("bash", ["-c", command], { cwd: project, env, input: JSON.stringify(input), encoding: "utf8" });
    return r.status;
  };
  const tasks = "docs/specs/changes/x/tasks.md";
  assert.equal(call(tasks, "- [ ] T1 renamed"), 0);
  assert.equal(call(tasks, "- [x] T1"), 2);
  assert.equal(call("alias/tasks.md", "- [x] T1"), 0);
  write(path.join(spec, "execution.md"), "Reviewer: PASS\n");
  assert.equal(call(tasks, "- [x] T1"), 0);
  assert.equal(fs.existsSync(path.join(project, ".cursor")), false);
});

test("FR-11 Agent instructions: the constitution names Grok CLI's template folders and asks about all six hosts", () => {
  const text = constitution();
  for (const p of ["`./.grok/akili/templates/", "`$GROK_HOME/akili/templates/", "`~/.grok/akili/templates/"]) assert.ok(text.includes(p), p);
  assert.match(text, /^\| 1 \| Which hosts the project uses — Claude Code, OpenCode, Antigravity, Codex, Cursor [^|]*Grok CLI [^|]*Ask about \*\*all six\*\*/m);
});

test("FR-11 Docs: no current text counts five desktop tools or hosts, or six install targets; the tables are there", () => {
  const md = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(".md")).map((f) => `${dir}/${f}`);
  const files = ["README.md", "AGENTS.md", "CONTRIBUTING.md", ".claude/README.md", "bin/akili.js", "bin/routing.js",
    ...["docs", "docs/commands", "docs/skills", "docs/integrations", "docs/plugins", ".claude/commands"].flatMap(md)];
  const stale = /\b(all five|five (desktop|supported|routing|install)[ -]|five (hosts|tools|targets)\b|(six|sixth|6) install targets?\b)/i;
  assert.match("the five desktop tools; all six install targets", stale);
  const hits = files.flatMap((f) => read(ROOT, f).split("\n").filter((l) => stale.test(l)).map((l) => `${f}: ${l.slice(0, 160)}`));
  assert.deepEqual(hits.filter((h) => !/all five standardization states/.test(h)), []);

  const cli = read(ROOT, "docs", "cli.md").replace(/\r\n/g, "\n");
  const names = between(cli, "| Name | Product |", "\n\n").split("\n").slice(2).map((l) => l.split("|")[1].trim());
  assert.deepEqual(names, ["`grok`", "`grokbot`", "`cursor`"]);
  const surfaces = between(cli, "### Paths per surface\n", "\n\n| Folder").split("\n").filter((l) => l.startsWith("| "));
  const row = (name) => surfaces.find((l) => l.startsWith(`| ${name}`)) || "";
  assert.match(row("CLI (`agy`)"), /`~\/\.gemini\/config\/skills` \| `\.\/\.agents\/skills`/);
  for (const s of ["App", "IDE"]) assert.match(row(s), /`UNVERIFIED`/, `${s}: project path not observed`);
});
