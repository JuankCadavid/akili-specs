// @akili-spec changes/trim-loop-context
//
// FR-1 and FR-2 2d: what the normal route loads per phase is measured, kept
// under a ceiling, and every reference path and section that a rule tells an
// agent to read exists.
//
// Falsifier hook: PHASE_LOAD_TEST_ROOT points the tests at a scratch copy of
// .claude/ so a mutation can run without touching the tree.

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { ROUTE, NOT_COUNTED, sections, measure } = require("../scripts/phase-load.js");

const REPO = path.join(__dirname, "..");
const ROOT = process.env.PHASE_LOAD_TEST_ROOT || REPO;
const read = (name) => fs.readFileSync(path.join(ROOT, name), "utf8").replace(/\r\n/g, "\n");

// Bytes that each phase loads after changes/trim-loop-context. The ceiling is
// 2 % above. When a phase must grow, raise its number here and say why in the
// change: growth inside a reference is as real as growth inside a command.
const ACHIEVED = {
  constitution: 188574,
  specify: 154559,
  execute: 422905,
  validate: 113437,
  archive: 47803,
};

test("FR-1 1c: no phase loads more than its achieved size plus 2 %", () => {
  const now = measure(null, { root: ROOT });
  assert.deepEqual(Object.keys(now), Object.keys(ACHIEVED));
  for (const [phase, { bytes }] of Object.entries(now)) {
    const ceiling = Math.floor(ACHIEVED[phase] * 1.02);
    assert.ok(bytes <= ceiling, `${phase} loads ${bytes} bytes, over its ceiling of ${ceiling}: node scripts/phase-load.js`);
  }
});

test("FR-1 1b: every Route entry exists, and the sentence that loads it is still there", () => {
  for (const [phase, entries] of Object.entries(ROUTE)) {
    for (const entry of entries) {
      const text = read(entry.file);
      for (const name of [...(entry.sections || []), ...(entry.except || [])]) assert.ok(sections(text, [name]), `${phase}: no section "${name}" in ${entry.file}`);
      if (!entry.by) {
        assert.equal(entry.file, `.claude/commands/akili-${phase}.md`, `${entry.file} has no loading sentence`);
        continue;
      }
      const [loader, sentence] = entry.by;
      assert.ok(read(loader).includes(sentence), `${phase}: ${loader} no longer loads ${entry.file} with "${sentence}"`);
    }
  }
});

// A small tree with one route, for the stop rules.
function tree(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "phase-load-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(root, name), text);
  return root;
}

test("FR-1 1a: bytes are counted per section and multiplied by the loads", (t) => {
  const root = tree(t, { "a.md": "top\n## One\nx\n### Sub\ny\n## Two\nz\n" });
  const route = { p: [{ file: "a.md", sections: ["One", "Sub"], loads: 3 }, { file: "a.md", sections: null, loads: 1 }] };
  // "## One\nx\n### Sub\ny\n" is 19 bytes: a subsection named twice counts once.
  assert.deepEqual(measure(null, { root, route }).p.rows.map((r) => r.bytes), [19, 32]);
  assert.equal(measure(null, { root, route }).p.bytes, 19 * 3 + 32);
  // "## One\nx\n" is 9 bytes: an excepted subsection is left out.
  const without = { p: [{ file: "a.md", sections: ["One"], except: ["Sub"], loads: 1 }] };
  assert.equal(measure(null, { root, route: without }).p.bytes, 9);
});

test("FR-1 1b: a missing file or section stops the script", (t) => {
  const root = tree(t, { "a.md": "## One\nx\n" });
  const run = (entry) => () => measure(null, { root, route: { p: [{ loads: 1, sections: null, ...entry }] } });
  assert.throws(run({ file: "gone.md" }), /cannot read gone\.md/);
  assert.throws(run({ file: "a.md", sections: ["One", "Two"] }), /no section "Two" in a\.md/);
  // A new entry counts as 0 only at an older revision, never in the working tree.
  assert.throws(run({ file: "gone.md", since: ["gone.md", "One"], before: 0 }), /cannot read gone\.md/);
  assert.throws(run({ file: "a.md", since: ["a.md", "Two"], before: 0 }), /no section "Two" in a\.md/);
});

test("FR-1 1a, 1b: the command prints phases, tokens and what it does not count", () => {
  const script = path.join(REPO, "scripts", "phase-load.js");
  const out = execFileSync(process.execPath, [script], { encoding: "utf8" });
  for (const phase of Object.keys(ACHIEVED)) assert.match(out, new RegExp(`^${phase}: \\d+ bytes, ~\\d+ tokens$`, "m"));
  assert.match(out, /^ {2}\d+ x14 templates\/reviewer\.md$/m);
  assert.ok(out.includes(NOT_COUNTED));
  const bad = spawnSync(process.execPath, [script, "no-such-revision"], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /not a git revision: no-such-revision/);
});

test("FR-1: the base revision still measures 1,141,771 bytes", (t) => {
  if (spawnSync("git", ["cat-file", "-e", "6cad331^{commit}"], { cwd: REPO }).status !== 0) {
    t.skip("6cad331 is not in this clone (shallow checkout)");
    return;
  }
  const total = Object.values(measure("6cad331")).reduce((sum, p) => sum + p.bytes, 0);
  assert.equal(total, 1141771);
});

// FR-2 2d: pointers. Every rules file that this change touched, and every other
// command, is scanned.
const SKILLS = ".claude/skills";
const markdown = (dir) =>
  fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return markdown(`${dir}/${e.name}`);
    return e.name.endsWith(".md") ? [`${dir}/${e.name}`] : [];
  });
const RULES = [
  ...markdown(".claude/commands"),
  ...["leader", "implementer", "reviewer", "tester"].map((n) => `.claude/templates/${n}.md`),
  ...["impeccable-bridge", "kaizen", "software-architect"].flatMap((n) => markdown(`${SKILLS}/${n}`)),
];

// References that rules also cite by their bare name, with the folder they are in.
const BARE = new Map(
  ["impeccable-bridge", "kaizen", "software-architect"].flatMap((skill) =>
    fs.readdirSync(path.join(ROOT, SKILLS, skill, "references")).map((name) => [name, `${SKILLS}/${skill}/references/${name}`])
  )
);

const ITEM = "\\*[^*\\n]+\\*(?: \\([^)\\n]*\\))?";
const LIST = `${ITEM}(?:(?:,? and(?:, for UI work,)?|,) ${ITEM})*`;
const names = (list) => [...list.replace(/ \([^)]*\)/g, "").matchAll(/\*([^*]+)\*/g)].map((m) => m[1]);

// [target file, named sections] for each reference a text names.
function pointers(source, text) {
  const own = source.startsWith(`${SKILLS}/`) ? source.split("/")[2] : null;
  const found = [];
  for (const m of text.matchAll(/`(?:(?:([\w-]+)\/)?(references)\/)?([\w-]+\.(?:md|sh))`/g)) {
    const [whole, folder, inReferences, name] = m;
    const before = text.slice(Math.max(0, m.index - 400), m.index);
    const after = text.slice(m.index + whole.length, m.index + whole.length + 500);
    let target;
    if (inReferences) {
      // `skill/references/x.md`, `skill` → `references/x.md`, or a file of the same skill.
      const skill = folder || (/`([\w-]+)`(?: skill)? (?:→ )?$/.exec(before) || [])[1];
      // With no skill beside it, the path belongs to this skill or to one that the text names.
      const candidates = skill ? [skill] : [own, ...[...text.matchAll(/`([\w-]+)`/g)].map((n) => n[1])].filter(Boolean);
      const at = (s) => `${SKILLS}/${s}/references/${name}`;
      target = at(candidates.find((s) => fs.existsSync(path.join(ROOT, at(s)))) || candidates[0]);
    } else if (BARE.has(name)) {
      target = BARE.get(name);
    } else {
      continue;
    }
    const wanted = [];
    const next = new RegExp(`^(?: \\([^)\\n]*\\))?(?:,? (?:in )?(?:section|sections) | → |, )(${LIST})`).exec(after);
    if (next) wanted.push(...names(next[1]));
    const previous = new RegExp(`(${LIST})(?: sections?| rules?)? (?:of|in) $`).exec(before);
    if (previous) wanted.push(...names(previous[1]));
    found.push([target, wanted]);
  }
  return found;
}

// A name is a heading, or the bold label of a paragraph, bullet or table row.
function holds(text, name) {
  const plain = (s) => s.replace(/[*`]/g, "");
  return text.split("\n").some((line) => {
    const label = /^#{2,4} (.*)$/.exec(line) || /^[\s>|-]*(?:\d+\. )?\*\*(.*)$/.exec(line);
    return label && plain(label[1]).toLowerCase().startsWith(plain(name).toLowerCase());
  });
}

test("FR-2 2d: every reference file and section that a rule names exists", () => {
  const missing = [];
  for (const source of RULES) {
    const text = read(source);
    const found = pointers(source, text);
    // The scan must not go blind: each "`references/x.md` ... section *Name*" has to yield a name.
    const written = text.match(/references\/[\w-]+\.md`[^`*\n]{0,30}sections? \*/g) || [];
    const understood = found.filter(([, wanted]) => wanted.length > 0);
    assert.ok(understood.length >= written.length, `${source}: ${written.length} pointers with a section, ${understood.length} understood`);
    for (const [target, wanted] of found) {
      if (!fs.existsSync(path.join(ROOT, target))) {
        missing.push(`${source} names ${target}`);
        continue;
      }
      for (const name of wanted) {
        if (!holds(read(target), name)) missing.push(`${source} names section *${name}* of ${target}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test("FR-2 2d: every section of the bridge's routing table is a heading of design-routing.md", () => {
  const table = sections(read(`${SKILLS}/impeccable-bridge/SKILL.md`), ["Routing sections per phase"]);
  const rows = table.split("\n").filter((line) => line.startsWith("| `/akili-"));
  assert.ok(rows.length > 0, "the routing table has no rows");
  const headings = read(BARE.get("design-routing.md")).split("\n").filter((l) => /^#{2,3} /.test(l)).map((l) => l.replace(/^#+ /, ""));
  for (const row of rows) {
    // "the *evaluate* row of *Matrix*" names a row, not a section.
    const cited = names(row.replace(/\*[a-z]+\* row/g, ""));
    assert.ok(cited.length > 0, row);
    for (const name of cited) assert.ok(headings.includes(name), `no section "${name}": ${row}`);
  }
});
