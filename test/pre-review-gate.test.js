"use strict";

// @akili-spec changes/design-template-and-pre-review-checks
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/design-template-and-pre-review-checks";
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");
const specify = () => read(".claude", "commands", "akili-specify.md");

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
// The one line of a section that starts with `opener`.
function line(text, opener) {
  const found = text.split("\n").filter((l) => l.startsWith(opener));
  assert.equal(found.length, 1, `expected one line starting: ${opener}`);
  return found[0];
}
const hasAll = (text, needles) => needles.forEach((n) => assert.ok(text.includes(n), `missing: ${n}`));

// A named clause test: every needle must sit in the one line `get` returns.
const clause = (name, get, needles) => test(`${SPEC} ${name}`, () => hasAll(get(), needles));

// ---------------------------------------------- FR-1: the rule, Step 2.2

const DESIGN_RULE = "- **Overlapping results in one message area.**";
const designRule = () => line(section(specify(), "Step 2.2 — Write"), DESIGN_RULE);

clause("FR-1 trigger: more than one source writes to one message area", designRule, ["When more than one source can write to one message area"]);
clause("FR-1 sources: a background refresh or a late response counts", designRule, ["A background refresh or a late response counts as a source"]);
clause("FR-1 content: combine, clear, never dropped", designRule, ["the UI section states how overlapping results combine, what clears them, and what is never dropped"]);
clause("FR-1 list: a list of messages does not count", designRule, ["A list of the messages one by one does not count as that statement"]);
clause("FR-1 none: one line with the reason", designRule, ["UI with no such area says so in one line: `Shared message areas: none — <reason>`"]);
clause("FR-1 no UI: nothing is asked", designRule, ["A design with no UI writes nothing"]);
clause("FR-1 older template: the rule still applies", designRule, ["even when the project's design template predates this rule"]);
clause("FR-1 evidence: the source spec is cited", designRule, ["(`changes/todo-app` in the 2026-12-27 benchmark: one task, three Reviewer FAILs and a HALT, each attempt fixing one order of events)"]);

test(`${SPEC} FR-1 placement: the rule comes before the Premise Ledger bullet`, () => {
  const s = section(specify(), "Step 2.2 — Write");
  const at = s.indexOf(DESIGN_RULE);
  assert.ok(at !== -1 && at < s.indexOf("- **Premise Ledger.**"), "rule missing or after the Premise Ledger");
});

// ---------------------------------------------- FR-2: the checks, Step 3.2

const taskRule = () => line(section(specify(), "Step 3.2 — Write"), "- **Checks for a shared message area.**");

clause("FR-2 link: names the Step 2.2 rule", taskRule, ["Step 2.2 *Overlapping results in one message area*"]);
clause("FR-2 owner: the Verification of the task that builds or changes the area", taskRule, ["the Verification of the task that builds or changes the area lists automated checks for:"]);
clause("FR-2 orders: each pair of sources, both arrival orders", taskRule, ["each pair of sources that can overlap, in both arrival orders"]);
clause("FR-2 twice: the same result twice", taskRule, ["the same result twice"]);
clause("FR-2 contained text", taskRule, ["a message whose text contains another message's text"]);
clause("FR-2 clearing: what clears the area", taskRule, ["and what clears the area"]);
clause("FR-2 held back: the overlap is real", taskRule, ["One result is held back so that the overlap is real"]);
clause("FR-2 shared code path: one check, and the task says which", taskRule, ["Sources on one code path may share a check, and the task says which"]);
clause("FR-2 manual: a manual step with the reason", taskRule, ["A check the project cannot automate is listed as a manual step with the reason"]);
clause("FR-2 never deferred: not a later task, not the Reviewer", taskRule, ["None of these checks is left for a later task or for the Reviewer to find"]);

// ---------------------------------------------- Verification Checklist

clause(
  "FR-1, FR-2 checklist: one item covers the design rule and the task checks",
  () => line(section(specify(), "Verification Checklist"), "- [ ] Each shared message area"),
  ["states how overlapping results behave", "`Shared message areas: none — <reason>`", "lists the Step 3.2 checks in its Verification"],
);

// ---------------------------------------------- FR-3: /akili-execute pre-review gate

const execute = () => read(".claude", "commands", "akili-execute.md");
const step23 = () => section(execute(), "2.3 — Spawn Reviewer");
function between(text, from, to) {
  const a = text.indexOf(from);
  const b = text.indexOf(to, a + 1);
  assert.ok(a !== -1 && b !== -1, `missing: ${from} .. ${to}`);
  return text.slice(a, b);
}
const gate = () => between(step23(), "**Pre-review gate.**", "**Checkpoint report.**");
const bullet = (name) => () => line(gate(), `- **${name}.**`);
// The outcome rows and limits live in the Reference section the gate points at.
const outcomes = () => section(read(".claude", "skills", "software-architect", "references", "execute-exceptions.md"), "Gate");
const limit = (name) => () => line(outcomes(), `- **${name}.**`);
const row = (n) => () => line(outcomes(), `| ${n} |`);
const loop = () => between(execute(), "  extract git diff", "  on runtime event:");
const steps = () => between(step23(), "When the Implementer reports completion", "**Review lens modes");

clause("FR-3 runs on: every completion report, never a checkpoint", bullet("Runs on"), ["every completion report, rework included", "Never on a checkpoint"]);
clause("FR-3 covers: whole Verification with Consumers suites, every attempt", bullet("Covers"), ["whole Verification", "the test suites its `Consumers` field names", "on every attempt"]);
clause("FR-3 covers: manual steps fail the gate, nothing unnamed is added", bullet("Covers"), ["Manual steps stay part of the re-run", "a failed one fails the gate like any check", "Add no check that the task does not name"]);
clause("FR-3 checks: deterministic and reproducible", bullet("Each automated check"), ["a command with a pass/fail result", "a scripted browser session with assertions counts", "a non-author can run it from the report", "Manual steps alone never count as an automated check"]);
clause("FR-3 row 1: could not fix", row(1), ["a verification it could not fix", "Implicit FAIL, as today; no re-run is needed"]);
clause("FR-3 row 2: red", row(2), ["In a valid run", "automated check or manual step fails", "differs from the report", "`MISMATCH`: implicit FAIL, one attempt used, no Reviewer"]);
clause("FR-3 row 3: owed item", row(3), ["lacks a check's result and does not say the check could not run, or lacks what a non-author needs to run it", "owed item", "accounting, cap and modes", "no attempt used, no Reviewer yet"]);
clause("FR-3 row 4: cannot run", row(4), ["check or manual step cannot run, or its `Disqualifier` holds", "`NOT GREEN`: no Reviewer and no attempt used", "first tests the assumption", "*Deferring a check*", "its result decides", "`[~]` and goes to the user"]);
clause("FR-3 row 5: no automated check", row(5), ["no automated check", "manual steps passed", "Record the reason", "condition 2 of *Review intensity* is not met, so a Reviewer is owed"]);
clause("FR-3 row 6: green", row(6), ["Every automated check and manual step passes with the reported results", "`VERIFIED`", "*Review intensity* then decides whether a Reviewer is owed"]);
clause("FR-3 spoiled run", limit("Spoiled run"), ["the Leader's own command error, leftover data, another agent's edits in progress", "not a valid run", "Record its cause", "leftover data gone and no other agent editing", "the change itself untouched"]);
clause("FR-3 disqualifier per check", limit("Disqualifier"), ["no valid result, red or green", "row 4 applies to that check", "a valid red of another check still matches row 2 first"]);
clause("FR-3 valid red is not repeated", limit("Valid red"), ["Never repeat it until it passes"]);
clause("FR-3 timing differences", limit("Timing"), ["only in duration or timestamps is not a different result"]);
clause("FR-3 Verifier death", limit("Verifier death"), ["the Leader runs the re-run inline"]);

test(`${SPEC} FR-3 rows are in order and the first match decides`, () => {
  assert.deepEqual(outcomes().match(/^\| \d \|/gm), [1, 2, 3, 4, 5, 6].map((n) => `| ${n} |`));
  hasAll(outcomes(), ["The first row that matches decides"]);
  hasAll(gate(), ["*The evidence re-run* (above)"]);
});
// The command alone must hold back the Reviewer and send every state but green to the rows.
clause("FR-3 command: green needs an automated check", bullet("Green"), ["When the task has an automated check, and every check and manual step passes with the reported results, the result is `VERIFIED`", "*Review intensity* then decides whether a Reviewer is owed"]);
clause("FR-3 command: every other state reads the Gate section first", () => line(gate(), "When the Implementer reports a verification it could not fix"), ["a check or manual step fails, differs from the report, is missing from it or cannot run", "the report lacks what the re-run needs", "a `Disqualifier` holds", "the task has no automated check", "a run was spoiled or a Verifier died", "read `software-architect/references/execute-exceptions.md`, section *Gate*", "Until its row allows it, spawn no Reviewer", "Never repeat a valid red until it passes"]);
clause("FR-3 command: the gate opens with its hard rule", () => line(gate(), "**Pre-review gate.**"), ["No Reviewer is spawned before the checks are green"]);
clause("FR-3 row 3: the continuation rules it cites", () => section(read(".claude", "skills", "software-architect", "references", "execute-exceptions.md"), "Continuation"), ["at most 2 continuations per task", "a continuation consumes no rework attempt", "**Names no blocker, under `gated`**"]);
test(`${SPEC} FR-3 the gate sits between the re-run paragraph and the checkpoint block`, () => {
  const s = step23();
  const at = ["**The evidence re-run", "**Pre-review gate.**", "**Checkpoint report.**"].map((h) => s.indexOf(h));
  assert.ok(at[0] !== -1 && at[0] < at[1] && at[1] < at[2], `order: ${at}`);
});
test(`${SPEC} FR-3 numbered steps: the gate is step 2, the spawn step 3`, () => {
  assert.deepEqual(steps().match(/^\d\. /gm), ["0. ", "1. ", "2. ", "3. "]);
  hasAll(line(steps(), "2. "), ["**Pre-review gate**", "No Reviewer until"]);
  hasAll(line(steps(), "3. "), ["Spawns a conformance Reviewer"]);
});
clause("FR-3 Reviewer brief carries the re-run result", () => line(steps(), "   - the Implementer's verification evidence"), ["the re-run's result beside it"]);
clause("FR-3 Implementer brief asks for what a re-run needs", () => line(section(execute(), "2.2 — Spawn Implementer"), "- the verification command to run"), ["for each check, for its command, script path, setup and result"]);
clause("FR-3 loop: the gate's results", () => line(loop(), "  evidence re-run (non-author)"), ["VERIFIED | MISMATCH | NOT GREEN", "Pre-review gate"]);
test(`${SPEC} FR-3 loop: exits for an owed item and NOT GREEN keep the attempt`, () => {
  hasAll(between(loop(), "  elif report lacks", "  elif NOT GREEN"), ["continuation", "attempt unchanged", "continue loop"]);
  hasAll(between(loop(), "  elif NOT GREEN", "  elif Review intensity"), ["mark task [~], escalate to user", "attempt unchanged", "exit loop"]);
});
clause("FR-3 loop: a check reported as unable to run is not an owed item", () => line(loop(), "  elif report lacks a result"), ["lacks a result and does not say the check could not run, or lacks what the re-run needs:"]);
test(`${SPEC} FR-3 loop: branches follow the table order`, () => {
  const s = loop();
  const at = ["if MISMATCH:", "report lacks a result", "NOT GREEN:", "Review intensity met", "spawn Reviewer"].map((h) => s.indexOf(h));
  assert.ok(at.every((v, i) => v !== -1 && (i === 0 || at[i - 1] < v)), `order: ${at}`);
});
clause("FR-3 guardrail: no Reviewer before the gate", () => line(section(execute(), "2.4 — Loop Guardrails"), "- **Evidence Re-Run Never Waived:**"), ["No Reviewer is spawned before the *Pre-review gate* (Step 2.3) allows it"]);
clause("FR-3 record: the log line", () => line(section(execute(), "Execution Log Format (`execution.md`)"), "- `pre-review gate:"), ["`pre-review gate: <VERIFIED | MISMATCH | NOT GREEN (<check>: <cause>; probe: <result>) | no automated check (<reason>)>`", "`; spoiled run: <cause>`", "one line per attempt for *Gate* rows 2, 4, 5 and 6"]);
clause("FR-3 record: how the other rows are logged", limit("Record"), ["Rows 2, 4, 5 and 6", "Row 1 is logged as a FAIL and row 3 on the `continuations:` line, both as today", "final statuses do not change: a task the gate stops is `[~]`"]);

// ---------------------------------------------- FR-4: what stays the same

test(`${SPEC} FR-4 every condition, overrides a to g and the never-waived rule stay`, () => {
  assert.deepEqual(between(step23(), "| # | Condition |", "- **Applicability.**").match(/^\| \d \|/gm), ["| 1 |", "| 2 |", "| 3 |", "| 4 |", "| 5 |"]);
  assert.deepEqual(between(step23(), "| # | Override |", "**The evidence re-run").match(/^\| [a-z] \|/gm), [..."abcdefg"].map((c) => `| ${c} |`));
  hasAll(step23(), ["**The re-run is never waived — by any category, predicate, mode, or approval setting.**"]);
});

// ---------------------------------------------- FR-1, FR-2, FR-3, FR-5: design template and docs pages

const page = (name) => read("docs", "commands", `${name}.md`);
const flow = () => section(read("docs", "flow.md"), "6. Multi-Agent Harness (`/akili-execute` Triad and `/akili-test` Testers)");

clause("FR-1 template: Step 7 carries the rule and names its definition", () => line(section(read(".claude", "commands", "akili-constitution.md"), "Step 7: Create or Enhance General Setup Templates"), "2. `design.md`"), ["how overlapping results combine, what clears them, and what is never dropped", "`/akili-specify` Step 2.2 *Overlapping results in one message area*", "never redefined here"]);
clause("FR-5 constitution page: the template line follows", () => line(page("akili-constitution"), "- `docs/specs/general-setup/design.md`"), ["how overlapping results combine, what clears them, and what is never dropped", "*Overlapping results in one message area*"]);
clause("FR-5 specify page: the rule and the task's checks", () => line(section(page("akili-specify"), "Key Rules"), "- **Shared message areas.**"), ["how overlapping results combine, what clears them, and what is never dropped", "both arrival orders", "task that builds or changes the area"]);
const loopSection = () => between(flow(), "**Loop:**", "**Why this exists:**");
clause("FR-5 flow: the gate line holds the re-run and no Reviewer before it", () => line(loopSection(), "Leader re-runs"), ["whole verification (pre-review gate)", "no Reviewer before the gate allows it"]);
clause("FR-5 flow example session: the gate line", () => line(section(read("docs", "flow.md"), "Primary Lifecycle"), "     ✓ Leader re-runs"), ["pre-review gate", "no Reviewer until the gate allows it"]);
clause("FR-5 execute page: loop step 6 is the gate", () => line(section(page("akili-execute"), "Per-task loop"), "6. "), ["Pre-review gate", "no Reviewer is spawned before it allows it"]);

const guardrail = (opener) => () => line(section(page("akili-execute"), "Guardrails"), opener);
clause("FR-3 execute page: a MISMATCH needs a valid run", guardrail("  - In a valid run,"), ["fails, or differs from the report, is a `MISMATCH`"]);
test(`${SPEC} FR-3 execute page: the exclusions sit before the first case`, () => {
  const text = section(page("akili-execute"), "Guardrails");
  const gate = text.slice(text.indexOf("- **No Reviewer before the pre-review gate.**"));
  const intro = gate.slice(0, gate.indexOf("\n  - "));
  hasAll(intro, ["spoiled by something other than the change is recorded and run again", "A check or manual step whose `Disqualifier` holds has no valid result, red or green", "never make a `MISMATCH`", "`NOT GREEN` case", "A valid red of another check still matches the `MISMATCH` case first", "the first case below that matches decides"]);
});
clause("FR-3 execute page: the gate guardrail points to its definition", guardrail("- **No Reviewer before the pre-review gate.**"), ["`/akili-execute` Step 2.3, *Pre-review gate*"]);
clause("FR-3 execute page: a continuation uses no attempt", guardrail("  - A report that lacks"), ["lacks a check's result and does not say the check could not run, or lacks what a non-author needs to run it", "is a continuation", "no attempt used, no Reviewer yet"]);
clause("FR-3 execute page: NOT GREEN uses no attempt", guardrail("  - A check or manual step that cannot run"), ["`NOT GREEN`: no Reviewer, no attempt used", "`[~]` and goes to the user"]);
clause("FR-3 flow: the outcomes, conditions and order stay in the command", () => line(loopSection(), "  outcomes "), ["outcomes FAIL, continuation, NOT GREEN and VERIFIED", "conditions and their order are defined in /akili-execute Step 2.3, Pre-review gate"]);
clause("FR-3 flow: what each outcome costs", () => line(loopSection(), "  cost: "), ["FAIL uses an attempt", "a continuation and NOT GREEN use none", "NOT GREEN sets the task [~] and goes to the user"]);
test(`${SPEC} FR-3 flow: the Loop section restates no outcome conditions`, () => {
  ["valid red", "Disqualifier"].forEach((n) => assert.ok(!loopSection().includes(n), `restated: ${n}`));
});
clause("FR-5 flow: rework feedback when no Reviewer ran", () => line(flow(), "if FAIL and attempts < 3"), ["(or the re-run's MISMATCH evidence when no Reviewer ran)"]);
clause("FR-5 flow: no close by Review intensity before the gate allows it", () => line(flow(), "if PASS,"), ["the gate allows it"]);

// ---------------------------------------------- FR-5, FR-6: CHANGELOG entry

const releases = () => read("CHANGELOG.md").split(/^(?=## )/m).slice(1);
// The entry in the newest section that states it (document order, Unreleased first).
function entry() {
  const found = releases().join("").match(/^- \*\*No Reviewer before the checks are green.*\n(?: .*\n)*/m);
  assert.ok(found, "missing the CHANGELOG entry");
  return found[0];
}
clause("FR-5 changelog: the behavior change", entry, ["how overlapping results in one message area combine, what clears them, and what is never dropped", "carries automated checks", "spawns no Reviewer before the pre-review gate allows it", "`NOT GREEN`: no Reviewer, no attempt used", "`Disqualifier` holds", "`[~]` and goes to you"]);
clause("FR-5 changelog: the update step", entry, ["`akili install --force` or `akili update` (both overwrite local edits)", "design template is not rewritten", "`/akili-specify` applies the rule anyway"]);

// Applies only while the paragraph exists: an early release removes it (FR-6).
const PENDING = "[TBD % after post-fix benchmark rerun]";
test(`${SPEC} FR-6 changelog: baseline, conditions and caveat`, () => {
  const found = releases().join("").split("\n").find((l) => l.includes("`arm-full-r1`"));
  if (!found) return;
  const slot = `(?:${PENDING.replace(/[[\]]/g, "\\$&")}|[+\\-−]?\\d+(?:\\.\\d+)?%)`;
  const slots = ["68\\.1 min", "35\\.03M tokens", "107\\.3 min", "53\\.34M tokens", "5 human stops"].map((figure) => new RegExp(`${figure} \\(${slot}\\)`));
  slots.forEach((re) => assert.match(found, re));
  const rest = slots.reduce((text, re) => text.replace(re, ""), found);
  assert.ok(!rest.includes("%"), "a percentage outside the measured slots");
  hasAll(found, ["akili-specs 2.53.0", "Execute:", "Full loop:", "5 human stops", "14 of 14 acceptance checks", "same brief, models and approval mode", "version that holds this change", "one run with one run", "other changes"]);
});
test(`${SPEC} FR-6 changelog: no released section holds a placeholder`, () => {
  releases().filter((s) => /^## \[\d+\.\d+\.\d+/.test(s)).forEach((s) => assert.ok(!s.includes("[TBD"), `placeholder released in ${s.split("\n")[0]}`));
});

// ---------------------------------------------- Clauses that survived the Tester's mutation pass

const G = ["An Implementer-reported verification failure", "In a valid run,", "A report that lacks", "A check or manual step that cannot run", "A task with no automated check", "When everything passes"];
test(`${SPEC} FR-3 execute page: the six cases keep the table order`, () => {
  const found = section(page("akili-execute"), "Guardrails").split("\n").map((l) => G.findIndex((g) => l.startsWith(`  - ${g}`)));
  assert.deepEqual(found.filter((i) => i !== -1), [0, 1, 2, 3, 4, 5]);
});
clause("FR-3 execute page: a reported failure is a FAIL", guardrail(`  - ${G[0]}`), ["is a FAIL, as before; no re-run is needed"]);
clause("FR-3 execute page: what a MISMATCH and a continuation cost", () => guardrail(`  - ${G[1]}`)() + guardrail(`  - ${G[2]}`)(), ["a FAIL, one attempt used, no Reviewer", "under the existing continuation cap and modes"]);
clause("FR-3 execute page: NOT GREEN is tested first", guardrail(`  - ${G[3]}`), ["first tests the assumption", "its result decides"]);
clause("FR-3 execute page: no automated check still owes a Reviewer", guardrail(`  - ${G[4]}`), ["needs its manual steps to pass, and a Reviewer is then owed"]);
clause("FR-3 execute page: VERIFIED", guardrail(`  - ${G[5]}`), ["everything passes as reported, the result is `VERIFIED`, and Review intensity decides whether a Reviewer is owed"]);
clause("FR-3 execute page: when the gate runs", guardrail("- **No Reviewer before the pre-review gate.**"), ["every completion report, rework included, never on a checkpoint", "adds no check that the task does not name"]);
clause("FR-4 execute page: what uses an attempt", guardrail("- **Maximum retries.**"), ["Hard ceiling of 3", "a Reviewer `FAIL`, an Implementer-reported verification failure, or a re-run `MISMATCH`", "never touches the ceiling"]);
clause("FR-4 command: ceiling of 3", () => line(section(execute(), "2.4 — Loop Guardrails"), "- **Maximum Retries:**"), ["**3 rework attempts** per task"]);
clause("FR-4 command: a MISMATCH uses an attempt, on every task", () => line(section(execute(), "2.4 — Loop Guardrails"), "- **Evidence Re-Run Never Waived:**"), ["runs on every task", "an **implicit FAIL**, consuming a rework attempt"]);
clause("FR-4 condition 2 and override e keep their words", () => step23().replace(/\n/g, " "), ["| 2 | Every check in the task's Verification is **fully deterministic**", "**rework attempt** following any FAIL"]);
clause("FR-3 checks: both properties are named", bullet("Each automated check"), ["It is deterministic:", "It is reproducible:"]);
clause("FR-3 row 2: one red is enough; a spoiled run is repeated", () => row(2)() + limit("Spoiled run")(), ["any automated check or manual step fails", "run it again with"]);
clause("FR-1 template: the frontend section carries the trigger", () => line(read(".claude", "commands", "akili-constitution.md"), "2. `design.md`"), ["its frontend section carries the rule that, when more than one source can write to one message area", "defines it, never redefined here"]);
clause("FR-5 specify page: trigger and every check", () => line(page("akili-specify"), "- **Shared message areas.**"), ["When more than one source can write to one message area", "lists automated checks for:", "the same result twice", "text contains another message's text", "and what clears the area", "is a manual step with the reason"]);
clause("FR-5 changelog: outcomes", entry, ["In a valid run, a check that fails or differs from the report is a `MISMATCH` and uses an attempt", "gets a continuation", "first tests that assumption", "still gets a Reviewer once its manual steps pass"]);
clause("FR-3 record and loop: one line per attempt; the continuation keeps its cap", () => section(execute(), "Execution Log Format (`execution.md`)").split("\n").find((l) => l.startsWith("- `pre-review gate:")) + loop(), ["one line per attempt", "continuation under item 0's cap and modes"]);
clause("FR-5 execute page: loop steps 5 and 7, and the rework evidence", () => section(page("akili-execute"), "Per-task loop"), ["always, on every task, never waived", "7. If the gate allows it: spawn a Reviewer", "(or the re-run's MISMATCH evidence when no Reviewer ran)"]);
