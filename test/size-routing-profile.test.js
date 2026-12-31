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

// Detail the commands read by path at a stated moment (their bytes are capped).
const reference = (name, heading) =>
  section(fs.readFileSync(path.join(ROOT, ".claude", "skills", "software-architect", "references", `${name}.md`), "utf8").replace(/\r\n/g, "\n"), heading);
const steps = () => reference("size-routing", "### Execute steps");

const specify = (heading) => section(command("specify"), heading);
const execute = (heading) => section(command("execute"), heading);

test("FR-1/FR-3 specify: LITE Profile reads the reference and follows the first matching route", () => {
  const lite = specify("### LITE Profile");
  has(lite, REF, "Before drafting", "with or without a `proposal.md`", "without activating the skill", "the first matching row of *Specify cases*");
  has(lite, "If the file cannot be read, say so and use the Standard flow");
  // The hard rules stay in the command.
  has(lite, "LITE is the default when the gate passes; otherwise write no `Profile: LITE` row", "Never lower a spec that started in the Standard flow to LITE, unless the user asks and the gate passes", "names LITE or quick and that gate fails, stop, name the failed criterion and let the user decide");
  const cases = reference("size-routing", "### Specify cases");
  has(cases, "takes the first row that matches");
  has(line(cases, "| `requirements.md` already exists"), "without `Profile: LITE`", "Never add the row or lower it to LITE, unless the user asks and the gate passes");
  has(line(cases, "names LITE or quick"), "`Route` row", "that route's gate fails", "Stop, name the failed criterion", "waiver");
  has(line(cases, "names Standard, the full loop or LITE"), "`Route` row", "Use the named route", "Standard or full loop: Standard flow", "LITE: take the Route 3 row, even for a quick-size request");
  has(line(cases, "| `requirements.md` already exists"), "If they ask and the gate fails, take the LITE-or-quick stop row");
  has(line(cases, "| Route 2:"), "`/akili-quick <name>`", "stop, unless the user wants a spec");
  has(line(cases, "| Route 3:"), "`Profile: LITE`", "*Documents and approval*");
  has(line(cases, "| Route 4:"), "Standard flow");
  const order = ["| `requirements.md` already", "names LITE or quick,", "names Standard, the full loop", "| Route 2:", "| Route 3:", "| Route 4:"].map((m) => cases.indexOf(m));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "row order");
  has(lite, "*Documents and approval* wins wherever the rest of this command says otherwise");
  has(lite, "Before approval, apply the file's *Escalation*; its *Compatibility* says what an existing `Profile` row means.");
  has(line(specify("### Step 0"), "**Delegation Thresholds (scout research):**"), "A LITE spec spawns no scout");
});

test("FR-3 specify: Lite depth row is unchanged and depth is not the profile", () => {
  const output = command("specify").split("\n## Output\n")[1].split("\n### Bug Mode\n")[0];
  has(line(output, "| Lite |"), "1 strictly focused task. Output tokens");
  has(output, "Depth is not the profile", "set by *LITE Profile*");
  has(reference("size-routing", "### Documents and approval"), "A Lite-depth spec that fails the LITE gate keeps short documents and the Standard flow");
});

test("FR-1 specify: a LITE bug with no proposal takes the Bug Track", () => {
  has(specify("### Bug Mode"), "`software-architect/references/specify-modes.md`, section *Bug Mode*, before writing `requirements.md`");
  has(line(reference("specify-modes", "## Bug Mode"), "**Bug Diagnosis**"), "takes the LITE route is the exception", "`/akili-propose` *Bug Track*", "diagnosis approval");
});

test("FR-3 specify: both judgment-day sentences carry the LITE exception", () => {
  has(
    line(specify("### Approval Mode (inherited)"), "Judgment-day itself always runs"),
    "exception is a LITE spec",
    "judgment-day does not run, and `design.md` records the skip"
  );
  has(
    line(specify("#### Step 2.5"), "judgment-day always runs in that mode"),
    "On a LITE spec it does not run."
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
  has(lite, REF, "*Execution*", "*Execute steps*", "*Close*", "*Escalation*", "No `Profile` row: skip this section");
  has(line(lite, "- **`LITE`:**"), "those sections win over any step below that says otherwise", "*Baseline* before the first Implementer spawn");
  has(lite, "If it cannot be read, say so and use the Standard flow.");
  has(line(lite, "- **Any other value:**"), "persona fallback", "*Budget Tripwire*");
  has(line(lite, "- **Missing `.agents/`, any value:**"), "do not stop", "installed `akili/templates/` personas (*Execution*)");
  has(line(reference("size-routing", "### Execution"), "**Missing `.agents/`:**"), "do not stop", "file of the same name", "even where a wrapper exists", "do not create `.agents/`", "When neither exists, stop and name `/akili-constitution`");
  has(line(steps(), "| Step 3 |"), "After the last task is `[x]`, write the reports and the verdict (*Close*)");
  has(line(steps(), "parallel execution |"), "do not run in parallel", "The last task is the last in `tasks.md` order");
});

test("FR-4 execute: both .agents stops accept the installed templates", () => {
  has(line(execute("## Multi-Agent Triad"), "If `.agents/` is missing"), "A spec with a `Profile` row does not stop here (*LITE Profile*)");
  has(line(execute("## Error Handling & Pivot Protocol"), "If `.agents/` is missing"), "With a `Profile` row, use the installed templates (*LITE Profile*)");
});

test("FR-4 execute: the tripwire always checks a spec with a Profile row, in both places", () => {
  const guard = execute("#### 2.4");
  has(line(guard, "  - **Thresholds:**"), "A spec with a `Profile` row is always checked.");
  has(line(reference("execute-exceptions", "## Budget"), "- **Profile row.**"), "A spec with a `Profile` row is always checked, at every finalize and at any depth.");
});

test("FR-4/FR-5 execute: no skip, no parallel lenses, no continue gate, row source", () => {
  const review = execute("#### 2.3");
  has(line(review, "A `Profile: LITE` spec never uses this predicate"), "`REVIEW_SKIPPED`");
  has(line(steps(), "lens modes |"), "The lens checklist at every effort and on every surface");
  has(line(reference("size-routing", "### Execution"), "One Reviewer runs per attempt"), "Parallel lens reviewers are not used at any effort");
  const step5 = execute("### Step 5");
  has(line(step5, "**LITE spec:**"), "does not apply between its tasks or before the *Close*", "`FAIL` verdict still stop");
  has(line(steps(), "| Step 5 |"), "does not apply between the tasks", "in any mode", "`FAIL` verdict still stop", "`/akili-archive`", "With a waived criterion there is no verdict: name `/akili-test`, then `/akili-validate`, as next");
  has(step5, "With no proposal, read the `Approval Mode` row in `requirements.md`");
  has(line(steps(), "| Step 5, Approval Mode |"), "still applies after an escalation");
  has(line(execute("### Step 1"), "3. If no tasks are eligible"), "LITE spec: the *Close* may still be owed (*Execute steps*)");
  has(line(steps(), "| Step 1, no eligible task |"), "With no waived criterion", "run the *Close* first", "With a waived criterion and every task `[x]`, name `/akili-test`");
  has(line(review, "**The evidence re-run"), "last task's re-run also runs the *Last re-run*", "before it can reach `[x]`");
  has(line(reference("execute-hosts", "## Unattended"), "**LITE spec with no waived criterion:**"), "test-report.md and validation-report.md exist");
});

test("FR-4 execute: the LITE checks join the pre-review gate, and no Review value lets a LITE task skip", () => {
  has(line(steps(), "*Pre-review gate* |"), "*Last re-run*", "gate checks of *Live software*", "the only checks added to those the task names", "A failure the *Baseline* did not record is a `MISMATCH`, so the task does not reach `[x]`; one it did record is not", "that the Implementer's report lacks them is not an owed item", "A `PENDING` that `pre-deploy-gate.md` allows is not `NOT GREEN`; it goes to the Reviewer", "A control mechanism found missing is a Pivot, not a `MISMATCH`", "No Reviewer is spawned before the gate allows it");
  has(line(steps(), "*Review intensity* |"), "never used, whatever the `Review` value", "every attempt gets a Reviewer", "no task closes with `REVIEW_SKIPPED`");
  has(line(reference("size-routing", "### Documents and approval"), "| Review field |"), "Never `skip-eligible`", "A `checklist` task gets a Reviewer too");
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
