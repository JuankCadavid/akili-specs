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

// Clauses of the *Reference files* paragraph shared by every trimmed command;
// each entry adds its own re-entry and scope wording.
const REFERENCE_PARAGRAPH = [
  "**Reference files.**",
  "Read the named section when its trigger fires, or earlier when another step cites its rules.",
  "cannot be read, stop that path, name the file and `akili update`, and do not continue from memory.",
];

// One entry per trimmed command. A site is one place text moved out of: `name`
// is the line prefix that must remain, `end` closes the site's region, `rule`
// is the hard rule (or rules) that must stay inside it, and `pointer` is the
// trigger, Reference, section and moment that must stay there.
const COMMANDS = [
  {
    command: "akili-specify",
    maxBytes: 62289,
    paragraph: [
      "A session that enters at a later phase, or resumes a task, first reads every section whose trigger has already passed and that applies",
      "Any other file in that folder keeps the missing-file rule stated where it is cited.",
    ],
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
  {
    command: "akili-execute",
    // T2 limit. T3 raises this to 58,816 (NFR-1) once it edits the Review intensity block.
    maxBytes: 57900,
    refs: ["execute-exceptions.md", "execute-hosts.md"],
    // Named in the paragraph, but not a Reference.
    otherFiles: ["execution.md"],
    paragraph: [
      "live in `software-architect/references/`",
      "A session that resumes a `[~]` task first reads each section whose trigger already fired for that task, as `execution.md` shows.",
      "One exception: when the dispatch section cannot be read, use the persona prompt.",
      "Any other file in that folder keeps the missing-file rule stated where it is cited.",
    ],
    sites: [
      {
        name: "- **Other hosts** (Antigravity, Codex, Cursor, Grok CLI)",
        end: /^$/,
        rule: "Spawn the named wrapper when the project has one for that role; otherwise use the persona prompt.",
        pointer: ["(Antigravity, Codex, Cursor, Grok CLI): before dispatching, read ", "execute-hosts.md", "Dispatch"],
      },
      { name: "**Runtime-failure fallback (per role):**", end: /^$/ },
      {
        name: "**Accounting rule:**",
        end: /^\*\*Delegation Thresholds/,
        rule: ["The event consumes no attempt.", "The Leader never does the Reviewer's work, and a waiver needs the user."],
        pointer: ["On a runtime event, read ", "execute-exceptions.md", "Events"],
      },
      {
        name: "**Checkpoint report.**",
        end: /^When the Implementer/,
        rule: [
          "Do not re-run evidence or spawn a Reviewer on it; spawn a fresh Implementer.",
          "A task gets at most 2 checkpoints, and a third is a HALT.",
        ],
        pointer: ["When a report starts with `STATUS: CHECKPOINT`, read ", "execute-exceptions.md", "Checkpoint"],
      },
      {
        name: "- **Effort Ceiling:**",
        end: /^- /,
        rule: "Never use a Reviewer weaker than the Implementer or on the same model.",
        pointer: ["when a rework retry finds the Implementer already at `xhigh` on T2, read ", "execute-exceptions.md", "Ceiling"],
      },
      {
        name: "**Write the evidence before the checkbox",
        end: /^3\. /,
        rule: ["always write `execution.md` first", "Answer a hook block by writing the evidence, never by a workaround."],
        pointer: ["When a `[x]` write is blocked, read ", "execute-exceptions.md", "Order"],
      },
      {
        name: "### Step 4: HALT",
        end: /^#{1,4} /,
        rule: [
          "Mark the task `[~]`, record the HALT, ask the user, and do not advance.",
          "Never restore a path that no task entry accounts for.",
        ],
        pointer: ["On a HALT, read ", "execute-exceptions.md", "HALT", "before restoring anything"],
      },
      {
        name: "**Unattended Mode",
        end: /^\*\*Context checkpoint/,
        rule: ["Never use `/goal` under `gated`.", "Sessions on other hosts run attended."],
        pointer: ["When the user asks for an unattended run, on any host, Claude Code included, read ", "execute-hosts.md", "Unattended"],
      },
      {
        name: "**`## REVIEW_WAIVED",
        end: /^\*\*`## REVIEW_SKIPPED/,
        rule: ["written by the Leader, before `[x]`", "Write the record before `[x]`, and only with the user's approval."],
        pointer: ["When a waiver is needed, read ", "execute-exceptions.md", "Waiver"],
      },
      {
        name: "- **Pivot Protocol:**",
        end: /^---/,
        rule: ["On a pivot, stop and mark the task `[~]`; it consumes no attempt.", "Resume only after the user approves."],
        pointer: ["On a pivot or any user-approved spec amendment, read ", "execute-exceptions.md", "Pivot"],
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
    const paths = [...text.matchAll(new RegExp(`${REF_DIR}([\\w.-]+\\.md)`, "g"))].map((m) => m[1]);
    for (const ref of paths) {
      assert.ok(fs.existsSync(path.join(ROOT, ...refPath(ref))), `${command} names a missing Reference: ${ref}`);
    }
    // Outside the Reference files paragraph, a named file always has a section.
    const body = text.split("\n").filter((line) => !line.startsWith("**Reference files.**")).join("\n");
    for (const ref of entry.refs) {
      const pointers = [...body.matchAll(new RegExp(`\`${REF_DIR}${ref}\`, section \\*([^*]+)\\*`, "g"))];
      assert.ok(pointers.length > 0, `${command} does not point at ${ref} with a section`);
      assert.equal(pointers.length, body.split(ref).length - 1, `${command} names ${ref} without a section`);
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
    for (const clause of [...REFERENCE_PARAGRAPH, ...entry.paragraph]) {
      assert.ok(paragraph.includes(clause), `Reference files paragraph lacks: ${clause}`);
    }
    // The stop rule covers the files this command moved text into, and no other.
    const other = new Set(entry.otherFiles || []);
    const scoped = new Set([...paragraph.matchAll(/`([\w.-]+\.md)`/g)].map((m) => m[1]).filter((n) => !other.has(n)));
    assert.deepEqual([...scoped].sort(), [...entry.refs].sort(), "Reference files paragraph names the wrong files");
  });

  test(`${command}: each pointer states its trigger (FR-1 1b)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      if (!site.pointer) continue;
      const [before, ref, section, moment] = site.pointer;
      const pointer = `${before}\`${REF_DIR}${ref}\`, section *${section}*${moment ? `, ${moment}` : ""}`;
      assert.ok(siteRegion(text, site).includes(pointer), `"${site.name}" lost its trigger: ${pointer}`);
    }
  });

  test(`${command}: each site keeps its name and its hard rule (FR-1 1b, 1d)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      const region = siteRegion(text, site);
      for (const rule of [].concat(site.rule || [])) {
        assert.ok(region.includes(rule), `"${site.name}" lost its hard rule: ${rule}`);
      }
    }
  });

  test(`${command}: at most ${entry.maxBytes} bytes (NFR-1)`, () => {
    const bytes = Buffer.byteLength(commandText(entry), "utf8");
    assert.ok(bytes <= entry.maxBytes, `${command}.md is ${bytes} bytes, over ${entry.maxBytes}`);
  });
}

// T3 edits the Review intensity block: it replaces this equality test with the
// new predicate's test and sets the execute limit to 58,816.
test("akili-execute: the Review intensity block is the base block, byte for byte", () => {
  const entry = COMMANDS.find((c) => c.command === "akili-execute");
  const block = baseText(entry).split("\n").slice(213, 240).join("\n");
  assert.ok(block.startsWith("**Review intensity"), "base lines 214-240 are no longer the block");
  assert.ok(commandText(entry).includes(`\n${block}\n`), "the Review intensity block changed");
});

test("akili-execute: the no-checkpoint-status report lines stay (base 250, 251, 257)", () => {
  const entry = COMMANDS.find((c) => c.command === "akili-execute");
  const base = baseText(entry).split("\n");
  const lines = commandText(entry).split("\n");
  for (const n of [250, 251, 257]) assert.ok(lines.includes(base[n - 1]), `base line ${n} is not in the command`);
});

module.exports = { COMMANDS, INTENDED_REWRITES, lineCounts, siteRegion };
