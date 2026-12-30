// @akili-spec changes/trim-commands-and-review-intensity
//
// Clauses of FR-1..FR-4, NFR-3 and NFR-5 that test/trim-commands.test.js cannot
// fail for: where a moved line lands, what the new text replaced, names that
// other files cite, and what the CHANGELOG table may hold.
//
// Expected values are literals copied from the approved requirements. The base
// commands are the frozen copies in test/fixtures/trim-base/.
//
// Falsifier hook: TRIM_COMMANDS_TEST_ROOT points the tests at a scratch copy.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.TRIM_COMMANDS_TEST_ROOT || path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");
const command = (name) => read(".claude", "commands", `${name}.md`);
const base = (name) => read("test", "fixtures", "trim-base", `${name}.md`);
const reference = (name) => read(".claude", "skills", "software-architect", "references", `${name}.md`);

// Each Reference section and the base region its text came from: the first line
// that starts with `from`, up to the next line that starts with `to`. A section
// that gathers one subject from several places lists its regions in base order.
const SECTIONS = {
  "akili-specify": {
    "specify-modes": {
      "Video Mode": ["### Video Mode", "### AI Agent Mode"],
      "AI Agent Mode": ["### AI Agent Mode", "### Deployed Surface Mode"],
      "Deployed Surface Mode": ["### Deployed Surface Mode", "### Approval Mode"],
      "Bug Mode": ["### Bug Mode", "### Video Mode"],
      "Visual Reference": ["   - A generated mockup under", "   - Any mockup"],
      "Spec Family": ["- When recommending the build order", "#### Step 1.2"],
      "Stack Skills": ["Use additional stack skills as needed", "#### Step 2.2"],
      "Reversion Challenge": ["The challenge is deliberately small", "#### Step 2.4"],
      // One subject from five places of the base.
      "Rules Text": [
        ["- **A named mechanism is checked", "#### Step 2.3"],
        ["**Review rounds for rules documents.**", "#### Step 2.5"],
        ["- **a task that edits rules text", "- **A list a requirement ports"],
        ["- **A list a requirement ports", "- **Phase-scoped gates:**"],
        ["- **Phase-scoped gates:**", "#### Step 3.3"],
      ],
    },
    "specify-premise-ledger": { "Premise Ledger": ["- **Premise Ledger.**", "#### Step 2.3"] },
    "specify-verification": {
      Falsifiability: ["  **Falsifiability**", "#### Step 3.3"],
      Bundling: null, // newer than the base: test/full-loop-performance.test.js pins its text
      "Bounded interaction": null, // newer than the base: test/full-loop-perf-round2.test.js pins its text
    },
  },
  "akili-execute": {
    "execute-exceptions": {
      Events: ["**Accounting rule:**", "**Delegation Thresholds"],
      Environment: ["- **Environment-dependent verification:**", "- **Deploy target check:**"],
      Parallel: ["4. **Parallel Execution:**", "### Step 2: Execute"],
      Gate: null, // newer than the base: test/pre-review-gate.test.js pins its text
      Proportion: null, // newer than the base: test/full-loop-perf-round2.test.js pins its text
      Edits: ["   - **execute-time spec edits", "**Review lens modes"],
      "Forward spec edits": ["- decisions made", "- issues encountered"],
      Checkpoint: ["**Checkpoint report.**", "When the Implementer"],
      Continuation: ["0. **Checks the report", "1. Extracts"],
      Ceiling: ["- **Effort Ceiling:**", "- **Evidence Re-Run"],
      Budget: ["- **Budget Tripwire:**", "- **Fail-Fast"],
      Order: ["**Write the evidence before the checkbox", "### Step 4"],
      Impact: ["5. **Constitution Impact Check:**", "### Step 4: HALT"],
      // bugfix/known-errors-round4 (FR-7c): the record now comes before the
      // tree-state table, which is read only after the answer.
      HALT: [
        ["   - all three Reviewer", "3. Present the blocker"],
        ["   | Tree state |", "   After any restore"],
      ],
      Waiver: ["**`## REVIEW_WAIVED", "**`## REVIEW_SKIPPED"],
      "Skip record": ["**`## REVIEW_SKIPPED", "A `REVIEW_SKIPPED` record"],
      Pivot: ["- **Pivot Protocol:**", "---"],
    },
    "execute-hosts": {
      Dispatch: ["- **Google Antigravity:**", "**Runtime-failure fallback"],
      Unattended: ["**Unattended Mode", "**Context checkpoint"],
    },
  },
};

// [start, stop) line indexes. A missing anchor fails; it never means "to the end".
function bounds(lines, from, to) {
  const start = lines.findIndex((line) => line.startsWith(from));
  assert.notEqual(start, -1, `anchor not found: "${from}"`);
  const stop = lines.findIndex((line, i) => i > start && line.startsWith(to));
  assert.notEqual(stop, -1, `anchor not found after "${from}": "${to}"`);
  return [start, stop];
}

// Lines that also exist in the base must keep the base order. Returns the first
// line that does not fit between `start` and `stop`, or null.
function firstMisplaced(lines, baseLines, start, stop, knownLines = baseLines) {
  const known = new Set(knownLines);
  let at = start;
  for (const line of lines) {
    if (!line.trim() || !known.has(line)) continue;
    const next = baseLines.findIndex((b, i) => i >= at && i < stop && b === line);
    if (next === -1) return line;
    at = next + 1;
  }
  return null;
}

for (const [name, refs] of Object.entries(SECTIONS)) {
  test(`${name}: each Reference section holds only its own block, in the base order (FR-1 1b, FR-2 2a)`, () => {
    const baseLines = base(name).split("\n");
    for (const [ref, sections] of Object.entries(refs)) {
      const [, ...parts] = reference(ref).split(/^## /m);
      const titles = parts.map((part) => part.split("\n")[0]);
      assert.deepEqual(titles, Object.keys(sections), `${ref} has other sections than its triggers name`);
      for (const part of parts) {
        const [title, ...lines] = part.split("\n");
        if (!sections[title]) {
          const old = lines.filter((line) => line.trim() && baseLines.includes(line));
          assert.deepEqual(old, [], `${ref} section "${title}" holds base lines`);
          continue;
        }
        const regions = Array.isArray(sections[title][0]) ? sections[title] : [sections[title]];
        const own = regions.flatMap((region) => baseLines.slice(...bounds(baseLines, ...region)));
        const wrong = firstMisplaced(lines, own, 0, own.length, baseLines);
        assert.equal(wrong, null, `${ref} section "${title}" holds a line of another block, or out of order: ${wrong}`);
      }
    }
  });

  test(`${name}: the lines that stayed keep the base order (FR-2 2a)`, () => {
    const baseLines = base(name).split("\n");
    const lines = command(name).split("\n");
    // The loop branches of the pre-review gate are newer than the base and repeat
    // some of its lines ("exit loop"); test/pre-review-gate.test.js pins them.
    if (name === "akili-execute") {
      const [from, to] = bounds(lines, "  elif report lacks a result", "  elif Review intensity met");
      lines.splice(from, to - from);
    }
    const wrong = firstMisplaced(lines, baseLines, 0, baseLines.length);
    assert.equal(wrong, null, `line moved to another place in ${name}: ${wrong}`);
  });

  test(`${name}: a conditional Reference is read only on its condition (FR-1 1a)`, () => {
    const conditional = name === "akili-execute" ? "execute-exceptions.md" : "specify-modes.md";
    const lines = command(name).split("\n").filter((l) => l.includes(conditional) && !l.startsWith("**Reference files.**"));
    assert.ok(lines.length > 0, `${name} never points at ${conditional}`);
    for (const line of lines) {
      for (const before of line.split(conditional).slice(0, -1)) {
        // The sentence or label that leads to the path.
        const sentence = before.split(/\. |:\*\* /).pop().trim().replace(/^- /, "");
        assert.match(sentence, /^(On|When|when) .+, read `/, `unconditional read of ${conditional}: ${line}`);
      }
    }
  });
}

// Old statements that FR-3 and FR-4 replaced. The author's suite excuses their
// loss; this one requires it, so old and new text never stand side by side.
const SUPERSEDED = {
  "akili-execute": [
    "only when all four conditions hold",
    "| 3 | The task's `Consumers` field reads `none` |",
    "| 4 | No override below applies |",
    "a `tasks.md` with no `Review` field predates this change and is out of scope for it entirely",
    "with its conditions and overrides unchanged",
    "| b | The task touches a closed enumeration",
    "| c | The task produces **derived evidence** a later gate consumes",
    "the deterministic-verification basis; the `Consumers` value |",
    "| evidence re-run | mode (inline or Verifier), result, and who performed it |",
  ],
  "akili-specify": [
    "defaults to the `checklist` depth band",
    "The **`skip-eligible` task list**",
    "State plainly when no task is `skip-eligible`.",
    "- [ ] Every `skip-eligible` task was named",
  ],
};

for (const [name, phrases] of Object.entries(SUPERSEDED)) {
  test(`${name}: no replaced statement survives beside the new one (FR-3, FR-4)`, () => {
    const now = [command(name), ...Object.keys(SECTIONS[name]).map(reference)].join("\n");
    for (const phrase of phrases) {
      assert.ok(base(name).includes(phrase), `not a base statement: ${phrase}`);
      assert.ok(!now.includes(phrase), `replaced statement still shipped: ${phrase}`);
    }
  });
}

test("FR-3: the predicate has exactly conditions 1-5, four Review rows and overrides a-g", () => {
  const lines = command("akili-execute").split("\n");
  const [start, stop] = bounds(lines, "**Review intensity.**", "**The evidence re-run");
  const keys = lines
    .slice(start, stop)
    .filter((line) => /^\| /.test(line))
    .map((line) => line.split(" | ")[0].slice(2))
    .filter((key) => !["#", "---", "`Review` value"].includes(key));
  assert.deepEqual(keys, [
    "1", "2", "3", "4", "5",
    "`skip-eligible`", "`checklist`", "`full`, `lenses`", "absent on one task, or in the whole file",
    "a", "b", "c", "d", "e", "f", "g",
  ]);
});

test("FR-3 /akili-specify: a Review value is a claim, never an instruction to skip", () => {
  const field = command("akili-specify").split("\n").find((line) => line.startsWith("- `Review` — one of"));
  assert.ok(field, "no Review field bullet");
  assert.ok(field.includes("neither value is an instruction to skip"), field);
});

test("FR-4 4c /akili-specify: the tasks gate names each such task, or says there is none", () => {
  const item = command("akili-specify").split("\n").find((line) => line.startsWith("- The **`skip-eligible` and `checklist` task list**"));
  assert.ok(item, "no task list item at the tasks gate");
  assert.ok(item.includes("Name every task carrying either `Review` value together with its one-line reason"), item);
  assert.ok(item.includes("State plainly when no task carries either value."), item);
});

test("FR-4 4b: the skip record satisfies the PASS check of the Step 8F hook", () => {
  const hook = read(".claude", "skills", "software-architect", "references", "akili-tasks-gate.sh").match(/if ! grep -q "([^"]+)" "\$exec_md"/);
  assert.ok(hook, "the Step 8F hook script no longer greps execution.md");
  const lines = command("akili-execute").split("\n");
  const [start, stop] = bounds(lines, "**`## REVIEW_SKIPPED", "A `REVIEW_SKIPPED` record");
  assert.ok(
    lines.slice(start, stop).join("\n").includes("references/execute-exceptions.md`, section *Skip record*, for the fields it must hold"),
    "the command no longer points at the skip record's fields"
  );
  const fields = reference("execute-exceptions").split("\n");
  const [from, to] = bounds(fields, "## Skip record", "## ");
  const row = fields.slice(from, to).find((line) => line.startsWith("| evidence re-run |"));
  assert.ok(row, "the skip record has no evidence re-run row");
  assert.ok(row.includes(hook[1]), `a skip recorded this way is blocked, no "${hook[1]}": ${row}`);
});

function markdownFiles(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return e.name === "legacy" ? [] : markdownFiles(rel);
    return e.name.endsWith(".md") ? [rel] : [];
  });
}

test("FR-1 1d: a block name that a shipped file cites is still in the cited command", () => {
  const own = /commands\/akili-(execute|specify)\.md$|references\/(execute|specify)-[\w-]+\.md$/;
  const files = [".claude/templates", ".claude/skills", ".claude/commands", "docs/commands", "docs/skills"]
    .flatMap(markdownFiles)
    .filter((file) => !own.test(file));
  const plain = (text) => text.replace(/[*`]/g, "");
  const cited = new Set();
  const lost = [];
  for (const file of files) {
    // A citation: `/akili-x` and, later in the same sentence or two, *Name*.
    for (const [, name, rest] of read(file).matchAll(/`\/(akili-execute|akili-specify)`([^\n]{0,160})/g)) {
      for (const [, block] of rest.matchAll(/(?<!\*)\*([A-Z][^*\n]+)\*(?!\*)/g)) {
        if (!plain(base(name)).includes(plain(block))) continue; // not a block of that command
        cited.add(block);
        if (!plain(command(name)).includes(plain(block))) lost.push(`${file} cites *${block}* of /${name}`);
      }
    }
  }
  for (const block of ["Review intensity", "Premise Ledger"]) assert.ok(cited.has(block), `citation scan misses *${block}*`);
  assert.deepEqual(lost, [], "cited names no longer in the command");
});

// CHANGELOG. The section is the newest one that states the value, so a later
// spec or the release cut does not break these tests, and neither do real
// results typed over the placeholders.
const PLACEHOLDER = "[TBD % after post-fix benchmark rerun]";
const TARGETS = [
  "| Execute, tokens | 35.03M | 34.3M or less (at least 2% lower) |",
  "| Execute, time | 68.1 min | below baseline |",
  "| Low-risk tasks that got a Reviewer | 2 of 2 | 1 of 2 |",
  "| Full loop, tokens | 53.34M | below baseline |",
  "| Full loop, time | 107.3 min | below baseline |",
  "| Human stops | 5 | 5 or fewer |",
  "| Acceptance | 14/14 | 14/14 |",
  "| Defects found later in a skipped task | 0 | 0 |",
];

function entry() {
  const sections = read("CHANGELOG.md").split(/^(?=## \[)/m).filter((s) => s.startsWith("## ["));
  const section = sections.find((s) => s.includes(TARGETS[0]));
  assert.ok(section, `no CHANGELOG section states the approved target: ${TARGETS[0]}`);
  const found = section.split(/^(?=- |### )/m).find((bullet) => bullet.includes(TARGETS[0]));
  return found;
}

// The result cell of each row, in the order of TARGETS.
const results = (text) =>
  TARGETS.map((row) => {
    const line = text.split("\n").map((l) => l.trim()).find((l) => l.startsWith(row));
    assert.ok(line, `the entry lost a baseline or target: ${row}`);
    return line.slice(row.length).replace(/\|$/, "").trim();
  });

test("NFR-4, NFR-5 CHANGELOG: every approved target stands beside its baseline", () => {
  assert.equal(results(entry()).length, 8);
});

test("NFR-3 CHANGELOG: a result cell is the exact placeholder or a filled value", () => {
  for (const [i, cell] of results(entry()).entries()) {
    assert.ok(cell === PLACEHOLDER || (cell !== "" && !/TBD/i.test(cell)), `bad result cell "${cell}" in: ${TARGETS[i]}`);
  }
});

test("NFR-3 CHANGELOG: until the rerun, targets are called targets and no change is claimed", () => {
  const text = entry();
  const cells = results(text);
  const pending = cells.includes(PLACEHOLDER);
  const notRun = text.includes("have not been rerun yet");
  if (pending) {
    assert.ok(text.includes("targets, not results"), "placeholders without calling the numbers targets");
    assert.ok(text.includes("cannot credit this one alone"), "the shared-baseline caveat is gone");
  }
  if (!notRun) return; // the rerun happened: real numbers are allowed
  assert.deepEqual(cells.filter((cell) => cell !== PLACEHOLDER), [], "a result is given, but the loop was not rerun");
  // Prompt size is measured; the 2% is the target.
  const claims = text.match(/\d+(\.\d+)?% (lower|less|fewer|faster|smaller|shorter|cheaper)/g) || [];
  assert.deepEqual(claims.filter((c) => !["20% smaller", "23% smaller", "2% lower"].includes(c)), [], "unmeasured claim");
});
