"use strict";

// @akili-spec changes/quick-routing-and-lite-profile — static contract tests
// for the LITE profile in the specify, execute and test commands. Expected
// values come from requirements.md FR-3 to FR-7 and NFR-1.
//
// Falsifier hook: SIZE_ROUTING_TEST_ROOT points the tests at a scratch copy of
// the repo files. Unset, the tests read this checkout.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.SIZE_ROUTING_TEST_ROOT || path.join(__dirname, "..");
const REF = "`software-architect/references/size-routing.md`";

function command(name) {
  const file = path.join(ROOT, ".claude", "commands", `akili-${name}.md`);
  return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

// Lines from a heading up to the next heading of the same or higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const level = heading.match(/^#+/)[0].length;
  const start = lines.findIndex((l) => l.trim() === heading || l.startsWith(`${heading} `) || l.startsWith(`${heading}:`));
  assert.ok(start >= 0, `expected heading "${heading}"`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const h = lines[i].match(/^(#+)\s/);
    if (h && h[1].length <= level) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end).join("\n");
}

function has(text, ...needles) {
  for (const needle of needles) {
    assert.ok(text.includes(needle), `expected text ${JSON.stringify(needle)}`);
  }
}

// The single line of `sec` that contains `marker`.
function line(sec, marker) {
  const hits = sec.split("\n").filter((l) => l.includes(marker));
  assert.equal(hits.length, 1, `expected exactly one line with ${JSON.stringify(marker)}, found ${hits.length}`);
  return hits[0];
}

const specify = (heading) => section(command("specify"), heading);
const execute = (heading) => section(command("execute"), heading);

test("FR-1/FR-3 specify: LITE Profile reads the reference and follows the first matching route", () => {
  const lite = specify("### LITE Profile");
  has(lite, REF, "Before drafting", "with or without a `proposal.md`", "without activating the skill", "Take the first row below that matches");
  has(line(lite, "| The file cannot be read |"), "Say so", "Standard flow");
  has(line(lite, "| `requirements.md` already exists"), "without `Profile: LITE`", "Never add the row or lower it to LITE, unless the user asks and the gate passes");
  has(line(lite, "names LITE or quick"), "`Route` row", "that route's gate fails", "Stop, name the failed criterion", "waiver");
  has(line(lite, "names Standard, the full loop or LITE"), "`Route` row", "Use the named route", "Standard or full loop: Standard flow", "LITE: take the Route 3 row, even for a quick-size request");
  has(line(lite, "| `requirements.md` already exists"), "If they ask and the gate fails, take the LITE-or-quick stop row");
  has(line(lite, "| Route 2:"), "`/akili-quick <name>`", "stop, unless the user wants a spec");
  has(line(lite, "| Route 3:"), "`Profile: LITE`", "*Documents and approval*");
  has(line(lite, "| Route 4:"), "Standard flow");
  const order = ["| The file cannot", "| `requirements.md` already", "names LITE or quick,", "names Standard, the full loop", "| Route 2:", "| Route 3:", "| Route 4:"].map((m) => lite.indexOf(m));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "row order");
  has(lite, "*Documents and approval* wins wherever the rest of this command says otherwise");
  has(lite, "Before approval, apply the file's *Escalation*; its *Compatibility* says what an existing `Profile` row means.");
  has(line(specify("### Step 0"), "**Delegation Thresholds (scout research):**"), "A LITE spec spawns no scout");
});

test("FR-3 specify: Lite depth row is unchanged and depth is not the profile", () => {
  const output = command("specify").split("\n## Output\n")[1].split("\n### Bug Mode\n")[0];
  has(line(output, "| Lite |"), "1 strictly focused task. Output tokens");
  has(output, "set by *LITE Profile*", "A Lite-depth spec that fails the LITE gate keeps short documents and the Standard flow");
});

test("FR-1 specify: a LITE bug with no proposal takes the Bug Track", () => {
  has(line(specify("### Bug Mode"), "Bug Diagnosis"), "takes the LITE route is the exception", "`/akili-propose` *Bug Track*", "diagnosis approval");
});

test("FR-3 specify: both judgment-day sentences carry the LITE exception", () => {
  has(
    line(specify("### Approval Mode (inherited)"), "Judgment-day itself always runs"),
    "exception is a LITE spec",
    "judgment-day does not run, and `design.md` records the skip"
  );
  has(
    line(specify("#### Step 2.5"), "judgment-day always runs in that mode"),
    "A LITE spec is the exception: judgment-day does not run, and `design.md` records the skip"
  );
  has(specify("### Approval Mode (inherited)"), "With no proposal, read the `Approval Mode` row from the `requirements.md` Document Control", "after an escalation");
});

test("FR-3 specify: one gate over the three files", () => {
  for (const step of ["#### Step 1.3", "#### Step 2.5"]) {
    has(line(specify(step), "**LITE spec:**"), "skip this menu", "single gate is at Step 3.3");
  }
  has(line(specify("#### Step 3.3"), "**LITE spec:**"), "single gate over `requirements.md`, `design.md` and `tasks.md`");
  has(line(specify("## Verification Checklist"), "If `Profile: LITE`"), REF);
});

test("FR-4/FR-5 execute: LITE Profile names the sections, the baseline and the close", () => {
  const lite = execute("### LITE Profile");
  has(lite, REF, "*Execution*", "*Close*", "*Escalation*", "no `Profile` row skips this section");
  has(line(lite, "| `LITE` |"), "All of *Execution*, *Close* and *Escalation*, over any step below that says otherwise", "*Baseline* before the first Implementer spawn", "inside the last task's evidence re-run, before that task can reach `[x]`", "After it is `[x]`, write the reports", "do not run in parallel");
  has(lite, "If the file cannot be read, say so and use the Standard flow.", "even where a wrapper exists");
  has(line(lite, "| Any other value |"), "persona fallback", "*Budget Tripwire*");
  has(lite, "installed `akili/templates/` folder", "Do not create `.agents/`", "`/akili-constitution`");
});

test("FR-4 execute: both .agents stops accept the installed templates", () => {
  has(line(execute("## Multi-Agent Triad"), "If `.agents/` is missing"), "`Profile` row is the exception");
  has(line(execute("## Error Handling & Pivot Protocol"), "If `.agents/` is missing"), "`Profile` row uses the installed templates");
});

test("FR-4 execute: the tripwire always checks a spec with a Profile row, in both places", () => {
  const guard = execute("#### 2.4");
  has(line(guard, "- **Budget Tripwire:**"), "A spec with a `Profile` row is the exception: it is always checked, at every finalize.");
  has(line(guard, "- **Older budgets.**"), "A spec with a `Profile` row is always checked.");
});

test("FR-4/FR-5 execute: no skip, no parallel lenses, no continue gate, row source", () => {
  const review = execute("#### 2.3");
  has(line(review, "A `Profile: LITE` spec never uses this predicate"), "`REVIEW_SKIPPED`");
  has(line(review, "A `Profile: LITE` spec uses the lens checklist"), "parallel lens reviewers are not used");
  const step5 = execute("### Step 5");
  has(line(step5, "**LITE spec:**"), "does not apply between its tasks", "`FAIL` verdict still stop", "`/akili-archive`");
  has(step5, "With no proposal, read the `Approval Mode` row from the `requirements.md` Document Control", "after an escalation");
  has(execute("### Step 1"), "with no waived criterion", "run the *Close* first", "With a waived criterion and every task `[x]`, name `/akili-test`");
  has(line(review, "**The evidence re-run"), "last task's re-run also runs the *Last re-run*", "does not reach `[x]`");
  has(line(step5, "**LITE spec with no waived criterion:**"), "test-report.md and validation-report.md exist");
  has(line(step5, "**LITE spec:**"), "With a waived criterion there is no verdict: name `/akili-test`, then `/akili-validate`, as next");
});

test("FR-4 test command: both missing-tester stops accept the installed template", () => {
  const harness = section(command("test"), "## Multi-Agent Harness");
  has(line(harness, "If `.agents/tester.md` is missing"), "`Profile` row is the exception", "Wherever this command reads an `.agents/` persona", "installed `akili/templates/`", "even where a wrapper exists", "Stop only when neither exists");
  has(line(section(command("test"), "### Phase 0"), "Read the Tester persona"), "A spec with a `Profile` row uses the installed `akili/templates/tester.md`");
});

test("NFR-1: the commands restate no size limit or criterion table", () => {
  for (const name of ["specify", "execute", "test"]) {
    assert.doesNotMatch(command(name), /\b(300|800)( or fewer)? authored|\babout (300|800)\b|\btwo at most\b|\bat most two tasks\b|^\| L[1-8] \|/im, name);
  }
});
