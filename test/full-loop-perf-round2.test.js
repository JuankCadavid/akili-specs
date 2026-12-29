// @akili-spec bugfix/full-loop-perf-round2
"use strict";

// One test per clause. Each reads only the line or section that owns the rule.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec bugfix/full-loop-perf-round2";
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
const hasAll = (text, needles) => needles.forEach((n) => assert.ok(text.includes(n), `missing: ${n}`));
// A named clause test: every needle must sit in the one line `get` returns.
const clause = (name, get, needles) => test(`${SPEC} ${name}`, () => hasAll(get(), needles));

// ---------------------------------------------- T1: /akili-specify

const specify = () => read(".claude", "commands", "akili-specify.md");
const inStep = (step, opener) => () => line(section(specify(), step), opener);
const bounded = () => section(read(".claude", "skills", "software-architect", "references", "specify-verification.md"), "Bounded interaction");
const rule = (opener) => () => line(bounded(), opener);

clause("1a: design.md holds one closed list with results and focus", rule("- **List the cases.**"), [
  "`design.md` holds one table: the case, its result, and where focus goes",
  "one user action, or one pair of overlapping events in a stated order",
  "Cover every user action in scope, and each pair that the spec's own actors can cause",
]);
clause("1a: Step 2.2 asks for the closed list", inStep("Step 2.2 — Write", "- **Interaction cases**"), [
  "- **Interaction cases** (*Bounded interaction*), for UI work that is not LITE: a closed list with concrete results and a floor, or `none — <reason>`",
]);

clause("1b: open words appear only beside their closed list", rule("- **Concrete results.**"), [
  'Use "any", "never", "always", "nearest" or "every order" only beside the closed list it covers',
]);

clause("1c: the floor covers everything outside the list", rule("- **Floor.**"), [
  "For everything else the design states",
  "no data or typed text is lost, nothing false is shown, every control stays reachable and usable by keyboard, and no security or access rule is broken",
]);

clause("1d: clauses are limited when written, never narrowed after the gate", rule("- **Requirements first.**"), [
  "Write each interaction or focus clause with the cases it covers, so the requirements gate shows the limit",
  "After that gate, never narrow a clause to fit the design: extend the list to cover it, or ask the user, in every approval mode",
  "A clause on security, access, privacy, data integrity or accessibility is never limited this way",
]);
test(`${SPEC} 1d: Step 1.2 reads the rule first and keeps those clauses whole`, () => {
  hasAll(inStep("Step 1.2 — Write", "- **Bounded interaction.**")(), [
    "When the work has UI, read `software-architect/references/specify-verification.md`, section *Bounded interaction*, before writing its interaction or focus clauses: each names the cases it covers",
    "Security, access, privacy, data and accessibility clauses stay whole",
  ]);
  const policy = read(".claude", "skills", "software-architect", "references", "context-loading.md");
  hasAll(line(policy, "| `specify-verification.md` |"), ["work with UI", "*Bounded interaction* at Step 1.2"]);
});

test(`${SPEC} 1e: no interaction says so, no UI writes nothing, LITE has no table, message areas stay`, () => {
  hasAll(rule("- **None.**")(), ["UI with no interaction says `Interaction cases: none — <reason>`", "A design with no UI writes nothing"]);
  hasAll(rule("- **List the cases.**")(), ["A LITE spec writes no table: its scenarios are the list"]);
  hasAll(rule("- **Shared message areas**")(), ["- **Shared message areas** keep their own rule", "its pairs belong to the list"]);
});

test(`${SPEC} 2a: a UI task checks each flow and listed case once, about 10 browser checks`, () => {
  hasAll(rule("- **Tasks.**")(), [
    "The Verification names the core flows and the listed cases that the task builds, each checked once: in a unit test when the case is state logic, otherwise in one short browser script",
    "About 10 browser checks is normal; more needs a reason in the task",
    "With no browser automation, or on a native screen it cannot drive, the check is a manual step with the reason",
  ]);
  hasAll(inStep("Step 3.2 — Write", "- **UI checks follow the list**")(), ["- **UI checks follow the list** (*Bounded interaction*): each core flow and listed case once"]);
});

test(`${SPEC} 2b: the spec asks for no generated combinations, closed sets still run whole`, () => {
  hasAll(rule("- **Tasks.**")(), [
    "Never ask for generated combinations of states, orders or focus positions",
    "A check or falsifier over a closed set the spec names (*Falsifiability* item 7) still runs on every member",
  ]);
  hasAll(inStep("Step 3.2 — Write", "- **UI checks follow the list**")(), [
    "(*Bounded interaction*): each core flow and listed case once; no generated combinations beyond a closed set the spec names",
  ]);
});

// ---- T2: /akili-execute

const execute = () => read(".claude", "commands", "akili-execute.md");
const exceptions = () => read(".claude", "skills", "software-architect", "references", "execute-exceptions.md");
const inSpawn = (opener) => () => line(section(execute(), "2.2 — Spawn Implementer"), opener);
const proportion = (opener) => () => line(section(exceptions(), "Proportion"), opener);

clause("2b, 2c, 2e: Step 2.2 triggers Proportion, with the UI and rework limits apart", inSpawn("- **Proportion:**"), [
  "When the task builds UI, or the spawn is a rework or a continuation, read `software-architect/references/execute-exceptions.md`, section *Proportion*, and add the limits that apply",
  "UI task: no generated combinations, by any role, beyond a closed set the spec names.",
  "Rework or continuation: no applied skill loaded again, and an earlier task's browser suite left to the gate",
]);

test(`${SPEC} 2c, 2e: the skills, Consumers and report lines point to Proportion`, () => {
  const step = section(execute(), "2.2 — Spawn Implementer");
  hasAll(line(step, "- the skill set"), ['BEFORE you begin writing code"* (a rework or continuation: *Proportion*)']);
  hasAll(line(step, "- the task's `Falsifier`"), ["run every suite `Consumers` names (one may be left to the gate: *Proportion*) and to report"]);
  hasAll(line(step, "The Implementer must keep changes minimal"), ["run the verification before reporting completion (rework or continuation: *Proportion*)."]);
});

test(`${SPEC} 2b: every role checks each case once and never enumerates, bar three things`, () => {
  hasAll(proportion("**Checks of a UI task.**")(), ["They bind the Implementer, the Leader, a Verifier and the Reviewer."]);
  hasAll(proportion("- Check each core flow")(), ["Check each core flow and each case the spec lists once", "more needs a reason in the task"]);
  hasAll(proportion("- Never enumerate:")(), [
    "Never enumerate: no generated combinations of states, orders or focus positions, no random runs, and no extra probe beside the task's checks.",
    "Three things are not extra: each member of a closed set the spec names, the reproduction of one reported finding, and the test of an assumption (*Gate* row 4).",
  ]);
});

clause("2c: a rework leaves an earlier browser suite to the gate, unless attempt 3 or a finding", proportion("- **Checks.**"), [
  "The Implementer runs the task's Verification as usual, with one exception: it leaves an earlier task's browser suite to the gate",
  "it leaves an earlier task's browser suite to the gate and reports `left to the gate: <suite>`",
  "It runs that suite itself on attempt 3, or when a finding is about what it covers.",
]);
clause("2c: a suite left to the gate is not a missing result", () => line(section(exceptions(), "Gate"), "| 3 |"), [
  "A suite that *Proportion* lets the author mark `left to the gate` is not a missing result: the gate's own run decides it",
]);

clause("2d: the gate runs that suite once on every attempt, and a failure is a MISMATCH", proportion("- **At the gate.**"), [
  "The gate runs that suite once, on every attempt. A pass counts as the reported result, and a failure is a `MISMATCH`.",
]);

test(`${SPEC} 2e: no applied skill is loaded again; a checkpoint respawn is not covered`, () => {
  hasAll(proportion("- **Skills.**")(), [
    "Do not load again a skill that any earlier report of this task names as applied: write `skills: none, applied in attempt <n>`",
    "One that no earlier report names is loaded as usual.",
    "When a finding or an owed item needs a rule, name its file and section.",
    "When UI changes, name the craft-floor and `polish` sections or files too: both are still owed",
  ]);
  hasAll(proportion("**Rework and continuation**")(), ["of any task. A checkpoint respawn is neither."]);
});

clause("2e: each report is asked for the skills applied", inSpawn("- the verification command to run before reporting completion"), [
  "ask the report, for each check, for its command, script path, setup and result; and for the skills applied",
]);

clause("2b to 2e: Proportion limits repeats and keeps every other duty", proportion("These limits cover what is repeated"), [
  "Everything else in Steps 2.2 and 2.3 still applies: the full brief, the falsifier rules, the evidence re-run, the Reviewer and the 3-attempt ceiling.",
]);
clause("3a to 3d: the Review rules go into each UI Reviewer's brief", proportion("**Review.**"), ["Copied into the brief of each Reviewer of a UI task."]);

test(`${SPEC} 3a: every Reviewer brief asks for every issue in this round`, () => {
  hasAll(line(section(execute(), "2.3 — Spawn Reviewer"), "   - **one round:**"), [
    "ask for every issue it can find now, never the first few; for a UI task, copy the *Review* rules of *Proportion*",
  ]);
  hasAll(proportion("- **One round.**")(), ["Judge the whole diff against the whole list and report every issue together."]);
});

clause("3b: a breach on a UI task is a FAIL, however rare", proportion("- **FAIL:**"), [
  "a breach of a requirement or design clause, a listed case, the floor, a design token, or an accessibility, security or data rule. It is never filed as `ADVISORY`, however rare the case.",
]);
clause("3c: ADVISORY is what breaks no clause and keeps the floor", proportion("- **`ADVISORY`:**"), [
  "polish that breaks no clause or token, and a chain of events outside the list that breaks no clause and keeps the floor.",
]);
clause("3d: no list means the clauses, LITE gets the default floor, no FAIL turns ADVISORY", proportion("- With no written floor"), [
  "With no written floor (a LITE spec), use the floor text of `specify-verification.md`, *Bounded interaction*.",
  "A design with no list is judged by its clauses as written.",
  "The Leader never turns a FAIL into an `ADVISORY`.",
]);

// 5a adds no test: test/full-loop-performance.test.js 6a pins the five conditions, overrides a-g and the
// never-waived re-run, and 6c the 3-attempt ceiling and the Reviewer-model rule.
// NFR-1's execute cap is test/trim-commands.test.js (akili-execute maxBytes 58816).
