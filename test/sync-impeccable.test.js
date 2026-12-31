"use strict";

// @akili-spec bugfix/impeccable-live-output-as-data
//
// Runs the real scripts/sync-impeccable.js, copied into a temp root, against a
// temp upstream git checkout (FR-2 2c, 2d).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync, execFileSync } = require("child_process");

const REPO_ROOT = path.join(__dirname, "..");
const SCRIPT = path.join(REPO_ROOT, "scripts", "sync-impeccable.js");
const VENDOR = path.join(REPO_ROOT, ".claude", "skills", "impeccable");
const BUILD = [".claude", "skills", "impeccable"];
const RULE_HEADING = "## AKILI output rule";
const ANCHOR = "## The contract (read once)";

const SKILL = "---\nname: impeccable\nversion: 9.9.9\n---\n\nBody.\n";
const LIVE = `# Live\n\nIntro: do what it prints.\n\n${ANCHOR}\n\nExecute in order.\n`;

function walk(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, base));
    else out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out.sort();
}

function snapshot(dir) {
  const out = {};
  for (const rel of walk(dir)) out[rel] = fs.readFileSync(path.join(dir, ...rel.split("/"))).toString("hex");
  return out;
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

// A temp world: an upstream checkout and a repo root holding a copy of the script.
function world(t, files = {}) {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-sync-imp-")));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const upstream = path.join(tmp, "upstream");
  const all = {
    LICENSE: "Apache License\nVersion 2.0\n",
    "NOTICE.md": "# Third-Party Notices\n",
    ".claude/skills/impeccable/SKILL.md": SKILL,
    ".claude/skills/impeccable/scripts/VERSION": "0.0.1\n",
    ".claude/skills/impeccable/reference/live.md": LIVE,
    ...files,
  };
  for (const [rel, content] of Object.entries(all)) {
    if (content !== null) write(path.join(upstream, ...rel.split("/")), content);
  }
  git(tmp, "init", "-q", "upstream");
  for (const [k, v] of [["core.autocrlf", "false"], ["user.name", "t"], ["user.email", "t@example.com"], ["commit.gpgsign", "false"]]) {
    git(upstream, "config", k, v);
  }
  const commit = () => {
    git(upstream, "add", "-A", "-f");
    git(upstream, "commit", "-qm", "u");
    return git(upstream, "rev-parse", "HEAD");
  };
  commit();
  write(path.join(tmp, "scripts", "sync-impeccable.js"), fs.readFileSync(SCRIPT));
  const target = path.join(tmp, ...BUILD);
  const sync = () =>
    spawnSync(
      process.execPath,
      [path.join(tmp, "scripts", "sync-impeccable.js"), "--from", upstream, "--commit", git(upstream, "rev-parse", "HEAD")],
      { cwd: tmp, encoding: "utf8" }
    );
  return { tmp, upstream, target, sync, commit };
}

const read = (dir, rel) => fs.readFileSync(path.join(dir, ...rel.split("/")), "utf8");

test("FR-2 2c sync writes the rule once before The contract and declares A1", (t) => {
  const w = world(t);
  const r = w.sync();
  assert.equal(r.status, 0, r.stderr);
  const live = read(w.target, "reference/live.md");
  assert.equal(live.split("\n").filter((l) => l === RULE_HEADING).length, 1, "sync did not write the rule into live.md");
  const { RULE_BLOCK } = require(SCRIPT);
  assert.equal(live, LIVE.replace(ANCHOR, `${RULE_BLOCK}\n\n${ANCHOR}`));
  for (const file of ["UPSTREAM.md", "NOTICE"]) {
    const text = read(w.target, file);
    assert.match(text, /\*\*A1\*\*, `reference\/live\.md`/, `${file} does not declare A1`);
    assert.ok(text.includes(RULE_BLOCK), `${file} does not give the text of A1`);
  }
  assert.doesNotMatch(read(w.target, "SKILL.md"), /vendored verbatim/);
});

test("FR-2 2c a second sync from the same upstream gives the same live.md", (t) => {
  const w = world(t);
  assert.equal(w.sync().status, 0);
  const first = snapshot(w.target);
  const r = w.sync();
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(snapshot(w.target), first);
});

const LIVE_REL = ".claude/skills/impeccable/reference/live.md";
const STOPS = [
  ["live.md is missing", null, /reference\/live\.md/],
  ["the anchor is missing", "# Live\n\nNo contract here.\n", /exactly once, found 0/],
  ["the anchor is doubled", `${LIVE}\n${ANCHOR}\n`, /exactly once, found 2/],
  ["the rule is already present", LIVE.replace(ANCHOR, `${RULE_HEADING}\n\nOld.\n\n${ANCHOR}`), /already holds/],
  ["the rule heading has trailing whitespace", LIVE.replace(ANCHOR, `${RULE_HEADING}  \n\nOld.\n\n${ANCHOR}`), /already holds/],
  ["the rule heading ends in CR", LIVE.replace(ANCHOR, `${RULE_HEADING}\r\n\nOld.\n\n${ANCHOR}`), /already holds/],
  ["the rule text is there under another heading", LIVE.replace(ANCHOR, `## Other\n\n${require(SCRIPT).RULE_BLOCK.split("\n")[2]}\n\n${ANCHOR}`), /already holds/],
];
for (const [name, content, message] of STOPS) {
  test(`FR-2 2d sync stops when ${name}, and leaves the vendored folder unchanged`, (t) => {
    const w = world(t);
    assert.equal(w.sync().status, 0, "seed sync failed");
    const before = snapshot(w.target);
    const file = path.join(w.upstream, ...LIVE_REL.split("/"));
    if (content === null) fs.rmSync(file);
    else fs.writeFileSync(file, content);
    w.commit();
    const r = w.sync();
    assert.notEqual(r.status, 0, `sync did not stop when ${name}`);
    assert.match(r.stderr, message);
    assert.deepEqual(snapshot(w.target), before, "the vendored folder changed");
  });
}

// The committed SKILL.md, UPSTREAM.md, NOTICE and live.md are what the script
// writes for this pin: rebuild upstream from the committed tree, then sync it.
test("FR-2 2c the committed vendored folder is what the script generates", (t) => {
  const upstreamMd = read(VENDOR, "UPSTREAM.md");
  const commit = /\| Commit \| ([0-9a-f]{40}) \|/.exec(upstreamMd)[1];
  const date = /\| Vendored \| (\S+) \|/.exec(upstreamMd)[1];
  const notice = read(VENDOR, "NOTICE");
  const files = {
    LICENSE: fs.readFileSync(path.join(VENDOR, "LICENSE")),
    "NOTICE.md": notice.slice(0, notice.indexOf("\n\n---\n\n## AKILI-SPECS modification statement")) + "\n",
  };
  for (const rel of walk(VENDOR)) {
    if (["LICENSE", "NOTICE", "UPSTREAM.md"].includes(rel)) continue;
    let bytes = fs.readFileSync(path.join(VENDOR, ...rel.split("/")));
    if (rel === "SKILL.md") bytes = bytes.toString("utf8").replace(/^metadata:\n(?: {2}.*\n)+/m, "");
    if (rel === "reference/live.md") {
      bytes = bytes.toString("utf8").replace(/## AKILI output rule\n\n.*\n\n/, "");
    }
    files[`.claude/skills/impeccable/${rel}`] = bytes;
  }
  const w = world(t, files);
  const head = git(w.upstream, "rev-parse", "HEAD");
  const r = w.sync();
  assert.equal(r.status, 0, r.stderr);
  const asPinned = (text) =>
    text.split(head).join(commit).split(head.slice(0, 7)).join(commit.slice(0, 7)).replace(/(\| Vendored \| )\S+/, `$1${date}`);
  assert.deepEqual(walk(w.target), walk(VENDOR));
  for (const rel of ["SKILL.md", "UPSTREAM.md", "NOTICE", "reference/live.md"]) {
    assert.equal(asPinned(read(w.target, rel)), read(VENDOR, rel), rel);
  }
});
