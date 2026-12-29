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
