// @akili-spec changes/trim-commands-and-review-intensity
//
// FR-1 / FR-2 / NFR-1: text moved out of a command into a Reference is read at a
// stated moment, none of it is lost or duplicated, and the command stays small.
//
// The base commands are frozen byte copies in test/fixtures/trim-base/ (CI
// checkouts are shallow, so git history is not read).
//
// Falsifier hook: TRIM_COMMANDS_TEST_ROOT points the tests at a scratch copy of
// the repo files so a mutation can run without touching the tree.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.TRIM_COMMANDS_TEST_ROOT || path.join(__dirname, "..");
const REF_DIR = "software-architect/references/";
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");

// Base lines that were rewritten on purpose instead of moved. Closed list: each
// entry is { command, line, reason }, with `line` byte-exact from the base.
const INTENDED_REWRITES = [];

// Clauses of the *Reference files* paragraph shared by every trimmed command.
const REFERENCE_PARAGRAPH = [
  "**Reference files.**",
  "Read the named section when its trigger fires, or earlier when another step cites its rules.",
  "A session that enters at a later phase, or resumes a task, first reads every section whose trigger has already passed and that applies",
  "cannot be read, stop that path, name the file and `akili update`, and do not continue from memory.",
  "Any other file in that folder keeps the missing-file rule stated where it is cited.",
];

// One entry per trimmed command. A site is one place text moved out of: `name`
// is the line prefix that must remain, `end` closes the site's region, `rule`
// is the hard rule that must stay inside it (absent: the base has none), and
// `pointer` is the trigger, Reference, section and moment that must stay there.
const COMMANDS = [
  {
    command: "akili-specify",
    maxBytes: 62289,
    refs: ["specify-modes.md", "specify-premise-ledger.md", "specify-verification.md"],
    sites: [
      {
        name: "### Video Mode",
        end: /^#{1,4} /,
        pointer: ["When `Deliverable: video`, read ", "specify-modes.md", "Video Mode", "before writing `requirements.md`"],
      },
      {
        name: "### AI Agent Mode",
        end: /^#{1,4} /,
        rule: "Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces",
        pointer: ["When `AI Agent: yes`, read ", "specify-modes.md", "AI Agent Mode", "before writing `requirements.md`"],
      },
      {
        name: "### Deployed Surface Mode",
        end: /^#{1,4} /,
        rule: "Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces",
        pointer: ["When `Deployed Surface: yes`, read ", "specify-modes.md", "Deployed Surface Mode", "before writing `requirements.md`"],
      },
      {
        name: "- **Premise Ledger.**",
        end: /^- /,
        rule: "the section is mandatory, and an absent one is never an empty state",
        pointer: ["Read ", "specify-premise-ledger.md", "Premise Ledger", "at the start of Phase 2, before Step 2.1"],
      },
      {
        name: "  **Falsifiability**",
        end: /^- /,
        rule: "every check names an input that makes it fail, run before it is claimed",
        pointer: ["Read ", "specify-verification.md", "Falsifiability", "at the start of Step 3.2"],
      },
    ],
  },
];

const commandText = (entry) => read(".claude", "commands", `${entry.command}.md`);
const baseText = (entry) => read("test", "fixtures", "trim-base", `${entry.command}.md`);
const refPath = (name) => [".claude", "skills", "software-architect", "references", name];

// Non-blank lines of a text, each with the number of times it occurs.
function lineCounts(...texts) {
  const counts = new Map();
  for (const line of texts.join("\n").split("\n")) {
    if (line.trim()) counts.set(line, (counts.get(line) || 0) + 1);
  }
  return counts;
}

function siteRegion(text, site) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.startsWith(site.name));
  assert.notEqual(start, -1, `the command no longer holds the name "${site.name}"`);
  const stop = lines.findIndex((line, i) => i > start && site.end.test(line));
  return lines.slice(start, stop === -1 ? lines.length : stop).join("\n");
}

for (const entry of COMMANDS) {
  const { command } = entry;

  test(`${command}: every base line is in the command or a Reference (FR-2 2a)`, () => {
    const now = lineCounts(commandText(entry), ...entry.refs.map((ref) => read(...refPath(ref))));
    const rewritten = INTENDED_REWRITES.filter((r) => r.command === command);
    for (const r of rewritten) assert.ok(r.reason, `rewrite without a reason: ${r.line}`);
    const excused = new Set(rewritten.map((r) => r.line));
    const lost = [...lineCounts(baseText(entry))]
      .filter(([line, count]) => !excused.has(line) && (now.get(line) || 0) < count)
      .map(([line]) => line);
    assert.deepEqual(lost, [], "base lines lost in the move");
  });

  test(`${command}: no moved line is also left in the command (FR-2 2b)`, () => {
    const base = lineCounts(baseText(entry));
    const kept = lineCounts(commandText(entry));
    const moved = lineCounts(...entry.refs.map((ref) => read(...refPath(ref))));
    const twice = [...moved]
      .filter(([line, count]) => base.has(line) && count + (kept.get(line) || 0) > base.get(line))
      .map(([line]) => line);
    assert.deepEqual(twice, [], "lines present both in the command and in a Reference");
  });

  test(`${command}: every Reference path and section it names exists (FR-1 1b)`, () => {
    const text = commandText(entry);
    const named = [...text.matchAll(new RegExp(`${REF_DIR}([\\w.-]+\\.md)`, "g"))].map((m) => m[1]);
    for (const ref of named) {
      assert.ok(fs.existsSync(path.join(ROOT, ...refPath(ref))), `${command} names a missing Reference: ${ref}`);
    }
    for (const ref of entry.refs) {
      const pointers = [...text.matchAll(new RegExp(`\`${REF_DIR}${ref}\`, section \\*([^*]+)\\*`, "g"))];
      assert.ok(pointers.length > 0, `${command} does not point at ${ref} with a section`);
      assert.equal(pointers.length, named.filter((n) => n === ref).length, `${command} names ${ref} without a section`);
      const headings = read(...refPath(ref)).split("\n");
      for (const [, section] of pointers) {
        assert.ok(headings.includes(`## ${section}`), `${ref} has no section "## ${section}"`);
      }
    }
  });

  test(`${command}: the Reference files paragraph precedes Step 0 (FR-1 1c)`, () => {
    const lines = commandText(entry).split("\n");
    const step0 = lines.findIndex((line) => line.startsWith("### Step 0"));
    const paragraph = lines.slice(0, step0).filter((line) => line.trim()).pop();
    for (const clause of REFERENCE_PARAGRAPH) {
      assert.ok(paragraph.includes(clause), `Reference files paragraph lacks: ${clause}`);
    }
    // The stop rule covers the files this command moved text into, and no other.
    const scoped = [...paragraph.matchAll(/`([\w.-]+\.md)`/g)].map((m) => m[1]);
    assert.deepEqual(scoped.sort(), [...entry.refs].sort(), "Reference files paragraph names the wrong files");
  });

  test(`${command}: each pointer states its trigger (FR-1 1b)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      const [before, ref, section, moment] = site.pointer;
      const pointer = `${before}\`${REF_DIR}${ref}\`, section *${section}*, ${moment}`;
      assert.ok(siteRegion(text, site).includes(pointer), `"${site.name}" lost its trigger: ${pointer}`);
    }
  });

  test(`${command}: each site keeps its name and its hard rule (FR-1 1b, 1d)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      const region = siteRegion(text, site);
      if (site.rule) assert.ok(region.includes(site.rule), `"${site.name}" lost its hard rule: ${site.rule}`);
    }
  });

  test(`${command}: at most ${entry.maxBytes} bytes (NFR-1)`, () => {
    const bytes = Buffer.byteLength(commandText(entry), "utf8");
    assert.ok(bytes <= entry.maxBytes, `${command}.md is ${bytes} bytes, over ${entry.maxBytes}`);
  });
}

module.exports = { COMMANDS, INTENDED_REWRITES, lineCounts, siteRegion };
