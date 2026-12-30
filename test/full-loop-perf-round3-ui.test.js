// @akili-spec bugfix/full-loop-perf-round3
"use strict";

// One test per clause. Each reads only the line, row or section that owns the rule,
// and compares it whole, so a cut, moved or inverted sentence turns it red.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec bugfix/full-loop-perf-round3";
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");

// Text under one heading, up to the next heading of the same or a higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => /^#+ /.test(l) && l.replace(/^#+ /, "") === heading);
  assert.notEqual(start, -1, `missing heading: ${heading}`);
  const level = lines[start].match(/^#+/)[0].length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => new RegExp(`^#{1,${level}} `).test(l));
  return rest.slice(0, end === -1 ? rest.length : end).join("\n");
}
// The one line of a text that starts with `opener`.
function line(text, opener) {
  const found = text.split("\n").filter((l) => l.startsWith(opener));
  assert.equal(found.length, 1, `expected one line starting: ${opener}`);
  return found[0];
}

const ref = (name) => read(".claude", "skills", "software-architect", "references", name);
const bounded = () => section(ref("specify-verification.md"), "Bounded interaction");
const exceptions = () => ref("execute-exceptions.md");
// The self-check block: inside *Proportion*, after the UI checks and before rework.
function selfCheck() {
  const text = section(exceptions(), "Proportion");
  const from = text.indexOf("- A defect found gets one named regression case.\n\n**Self-check of a UI task.**");
  const to = text.indexOf("\n\n**Rework and continuation**");
  assert.ok(from !== -1 && to > from, "the self-check is not between the UI checks and the rework rules");
  return text.slice(from, to);
}
const own = (opener) => line(selfCheck(), opener);

test(`${SPEC} 5a: each case is one row with an ID, written once, cited by ID`, () => {
  assert.equal(
    line(bounded(), "- **List the cases.**"),
    "- **List the cases.** `design.md` holds one table: the case, its result, and where focus goes. A case is one user action, or one pair of overlapping events in a stated order. Cover every user action in scope, and each pair that the spec's own actors can cause. Leave out longer chains of events. A LITE spec writes no table: its scenarios are the list. Keep it short: one row per case with an ID, written once. Other documents cite the ID.",
  );
});

test(`${SPEC} 5b: a second click is stated for every control that can start a move`, () => {
  assert.equal(
    line(bounded(), "- **Second click.**"),
    "- **Second click.** When an action adds, removes or moves controls, the list says what a second click at the same spot does, for every control that can start the move (Cancel, Dismiss and Retry included). A destructive control never receives it.",
  );
  assert.ok(bounded().includes("Other documents cite the ID.\n- **Second click.**"), "the rule follows the list rule");
});

test(`${SPEC} 6a: the author checks each row of the list`, () => {
  assert.ok(selfCheck().includes("| Row | Look at |\n| --- | --- |\n| Focus after a click |"));
  assert.equal(
    own("| Focus after a click |"),
    "| Focus after a click | Where focus is after each action, read after the last request the action starts. Also with a click that does not focus the control, as Safari does for buttons and checkboxes |",
  );
  assert.equal(
    own("| Second click |"),
    "| Second click | A double click on every control that adds, removes or moves rows or controls. The result is the one the spec gives. No action is sent twice by accident, and no other destructive control receives the click |",
  );
  assert.equal(
    own("| 320 px |"),
    "| 320 px | The longest title, error and button label: no horizontal scroll, clipping or overlap |",
  );
  assert.equal(
    own("| Themes |"),
    "| Themes | Every theme the product has: text, borders, focus ring and states are readable |",
  );
  assert.equal(
    own("| States |"),
    "| States | Disabled, pending, hover and active look different, and match what the control does |",
  );
  assert.equal(
    own("| Targets |"),
    "| Targets | Every control has the design's minimum size, those the browser draws included |",
  );
  assert.equal(
    own("| Messages |"),
    "| Messages | Each text is still true after the list changes, empties or fails to load |",
  );
  assert.equal(
    own("| Clauses |"),
    "| Clauses | Each other requirement, NFR and token rule the task names, walked once |",
  );
  assert.equal(selfCheck().split("\n").filter((l) => l.startsWith("| ")).length, 10);
});

test(`${SPEC} 6b: a defect is fixed with its cause, and a row not run is never a pass`, () => {
  assert.equal(
    own("- **Fix first.**"),
    "- **Fix first.** Fix what it finds before reporting, then check every other control with the same cause, and repeat each row the fix can affect.",
  );
  assert.equal(
    own("- **Report.**"),
    "- **Report.** One line per row: `self-check: <row> pass`, `fixed: <what>`, `n/a — <reason>` or `not run — <reason>`. On a rework, repeat only the rows the fix can affect and write `unchanged` for the rest. With no browser automation, read the code for the row and write `not run`, never `pass`. `not run` is only for a row the host cannot run. It stops nothing, but the task then always gets a Reviewer, who receives the row as unverified. A missing row is an owed item (*Gate* row 3).",
  );
});

test(`${SPEC} 6c: one result per row, and a missing row is owed without an attempt`, () => {
  assert.equal(
    own("- **Report.**"),
    "- **Report.** One line per row: `self-check: <row> pass`, `fixed: <what>`, `n/a — <reason>` or `not run — <reason>`. On a rework, repeat only the rows the fix can affect and write `unchanged` for the rest. With no browser automation, read the code for the row and write `not run`, never `pass`. `not run` is only for a row the host cannot run. It stops nothing, but the task then always gets a Reviewer, who receives the row as unverified. A missing row is an owed item (*Gate* row 3).",
  );
  const owed = line(section(exceptions(), "Gate"), "| 3 |");
  assert.ok(owed.includes("The gate raises it as an owed item") && owed.includes("no attempt used, no Reviewer yet"));
});

test(`${SPEC} 6d: the self-check replaces no re-run or Reviewer and lowers no FAIL`, () => {
  assert.equal(
    own("- **No substitute.**"),
    "- **No substitute.** The evidence re-run and the Reviewer are owed as before. The Reviewer gets the lines as claims to test, never as a reason to look less or to lower a FAIL.",
  );
});

test(`${SPEC} 6e: every UI task, its reworks and a validation fix`, () => {
  const checks = line(section(exceptions(), "Proportion"), "- Never enumerate:");
  assert.ok(checks.endsWith("the test of an assumption (*Gate* row 4). The self-check below is not extra either."));
  assert.equal(
    own("**Self-check of a UI task.**"),
    "**Self-check of a UI task.** Copied into the Implementer's brief, reworks and a UI fix from `/akili-validate` included. The author runs it once, on the finished code, before reporting. Use the task's short browser script where there is one; a row that a listed check already covers is not run twice, and the rows need no reason under the browser-check number. They are the author's own check: the gate repeats only what the task's Verification runs.",
  );
});

test(`${SPEC} NFR-3: the specify page states short cases and the second click`, () => {
  assert.equal(
    line(section(read("docs", "commands", "akili-specify.md"), "Key Rules"), "  - **Short cases.**"),
    "  - **Short cases.** Each case is one table row with an ID, written once, and other documents cite the ID.",
  );
  assert.equal(
    line(section(read("docs", "commands", "akili-specify.md"), "Key Rules"), "  - **Second click.**"),
    "  - **Second click.** When an action adds, removes or moves controls, the list says what a second click at the same spot does, for every control that can start the move. A destructive control never receives it.",
  );
});

test(`${SPEC} NFR-3: the execute page states the self-check and that it replaces nothing`, () => {
  assert.equal(
    line(section(read("docs", "commands", "akili-execute.md"), "Guardrails"), "- **The author checks a UI change first.**"),
    "- **The author checks a UI change first.** On every UI task, its reworks and a UI fix from `/akili-validate`, the author runs a self-check once on the finished code, before reporting: focus after a click, second click, 320 px, both themes, control states, target size, messages that stay true, and the task's other clauses. It fixes what it finds, checks every other control with the same cause, and reports one line per row; a missing row is owed at the gate, and a row that could not be run is `not run`, never a pass, so the task always gets a Reviewer. It replaces nothing: the evidence re-run and the Reviewer are owed as before, and nothing lowers what counts as a `FAIL`.",
  );
});

test(`${SPEC} NFR-3: the execute page names the handoff after the last task`, () => {
  assert.equal(
    line(section(read("docs", "commands", "akili-execute.md"), "Next Step"), "After the last task"),
    "After the last task, the command names the host's context reset (in Claude Code, `/clear`) and then the route's next command: `/akili-test`, or what *LITE Profile* names. It is a line, never a pause.",
  );
});

test(`${SPEC} NFR-3: the CHANGELOG entry states the change and claims no separate gain`, () => {
  // The newest section that states the spec, so a release cut moves it freely.
  const release = read("CHANGELOG.md").split(/^## /m).find((s) => s.includes("bugfix/full-loop-perf-round3"));
  assert.ok(release, "no CHANGELOG section holds the entry");
  const lines = section(`## ${release}`, "Performance").split("\n");
  const start = lines.findIndex((l) => l.includes("bugfix/full-loop-perf-round3"));
  assert.notEqual(start, -1, "the entry is not under Performance");
  const length = lines.slice(start + 1).findIndex((l) => !l.startsWith("  "));
  assert.equal(
    lines.slice(start, length === -1 ? lines.length : start + 1 + length).join("\n"),
    [
      "- **The full loop asks fewer closing questions, hands each phase to a cleared session and checks UI work before review (`bugfix/full-loop-perf-round3`).** Benchmark run r5 measured this change together with `changes/trim-loop-context`, so it shows no separate gain for either.",
      "  - `/akili-validate` under `pre-approved`: ends with statements and the next command, asks no optional question, records a suggested requirement or design change as the WARN's follow-up, and commits locally, never a push. A project rule or the user can forbid the commit. Row 1 stops and checks that need a person still ask.",
      "  - `/akili-archive` under `pre-approved`: decides the optional questions and logs them, accepts a missing `test-report.md` only when the validation report covers every requirement with no open FAIL or BLOCKED result, and commits locally. `kaizen` 2.1 applies this spec's own lesson edits without a menu, on the apply-capable branch only; an edit that cannot be settled, conflicts or would weaken a rule, check, review or approval stays pending. Its hard stops stay.",
      "  - `/akili-constitution`, `/akili-propose`, `/akili-execute` (after the last task) and `/akili-validate` close with a line that names the host's context reset before the next command. It is never a pause. The saving from a cleared session needs you to run that reset.",
      "  - `judgment-day` 1.10: each judge reads each document once, runs the citations together where the host allows it, repeats a failed or varying one only once, and on a re-judgment re-runs only what the fix changed or a finding concerns. What a judge may question is not narrowed.",
      "  - `/akili-specify`: each interaction case is one row with an ID, written once, and the list says what a second click does when controls are added, removed or moved. A destructive control never receives it.",
      "  - `/akili-execute`: the author of a UI change runs a self-check before reporting, rework and `/akili-validate` fixes included. A row that could not be run is never a pass and its task gets a Reviewer. It replaces neither the evidence re-run nor the Reviewer.",
      "  - Unchanged: the hard stops, the review-skip conditions and existing overrides, the evidence re-run, the 3-attempt ceiling, the LITE gate, the pre-deploy gate, the personas, vendored Impeccable, and the branch rule for lesson edits. LITE specs with UI do get the self-check and the second-click rule.",
      "  - To get it: run `akili install --force` or `akili update`. Both overwrite local edits to installed files.",
    ].join("\n"),
  );
});
