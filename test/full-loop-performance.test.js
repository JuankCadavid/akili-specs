// @akili-spec bugfix/full-loop-performance-regression
"use strict";

// One test per clause. Each reads only the line or section that owns the rule.
// The protection literals are copies of the base commit (9bb181c); CI checkouts
// are shallow, so git history is not read.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec bugfix/full-loop-performance-regression";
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

// ---------------------------------------------- T1: /akili-execute

const execute = () => read(".claude", "commands", "akili-execute.md");
const step22 = () => section(execute(), "2.2 — Spawn Implementer");
const step23 = () => section(execute(), "2.3 — Spawn Reviewer");
const in23 = (opener) => () => line(step23(), opener);

clause("2c: named falsifiers and suites run once on the finished code", () => line(step22(), "- **one run each:**"), [
  "each named `Falsifier` once, on the finished code, its red quoted, with no other variants",
  "for each suite once after the last change",
  "A later change makes both stale: run them again",
  "Otherwise repeat only when the task asks for it",
]);

test(`${SPEC} 2d: the re-run runs each command once and repeats no falsifier`, () => {
  // The skip run leaves a mutated tree unless it is restored, and no Reviewer follows.
  hasAll(in23("- **Falsifier.**")(), ["run it once yourself, restore the tree (same diff as before), and record the red"]);
  hasAll(in23("- **Covers.**")(), ["Run each command once, or as often as the task asks"]);
  hasAll(in23("- **Falsifier.**")(), [
    "not part of the re-run: do not repeat it",
    "Except the **skip run**: before a `REVIEW_SKIPPED` close, run it once yourself, restore the tree (same diff as before), and record the red",
    "Not red is a `MISMATCH`",
    "if it cannot run, a Reviewer is owed",
  ]);
  hasAll(line(execute(), "    verdict = SKIPPED"), ["after the skip run", "not a Reviewer PASS"]);
});

test(`${SPEC} 2e: a named falsifier with no red on the final code is an owed item`, () => {
  hasAll(in23("- **Falsifier.**")(), ["the report quotes a red seen on the final code", "a missing or older red is owed"]);
  hasAll(line(step23(), "When the Implementer reports a verification it could not fix"), ["the report lacks what the re-run needs or a named falsifier's red", "spawn no Reviewer"]);
  const gate = section(read(".claude", "skills", "software-architect", "references", "execute-exceptions.md"), "Gate");
  hasAll(line(gate, "| 3 |"), ["does not say the check could not run", "or lacks the red of a falsifier the task names", "no attempt used, no Reviewer yet"]);
});

const wholeBrief = () => line(step23(), "   - **the whole brief, in the spawn message**");
clause("4a: the whole brief is in the spawn message, never a path", wholeBrief, [
  "for each lens Reviewer too",
  "requirement IDs, changed files, verification summary with each falsifier's quoted red as a named check",
  "Never a path to a brief file",
]);
test(`${SPEC} 4a: each pointer carries path, heading and current line range`, () => {
  hasAll(line(step23(), "   - **pointers** to the relevant sections"), ["each with its path, heading and current line range"]);
});
clause("4b: only the diff may go to a file", wholeBrief, ["Never a path to a brief file; only the diff may go to a file"]);
clause("4c: a line range does not limit the audit", () => line(step23(), "   - **pointers** to the relevant sections"), [
  "A range says where to start and never limits the audit",
]);

clause("5c: a task-written command settles a Disqualifier", in23("- **Command-settled fields.**"), [
  "is not a judgment when the task itself writes the command that settles all of it and the result that means it holds",
  "the re-run runs that command and records the result",
  "The Leader never supplies one",
  "A `Disqualifier` without it still fails condition 2",
  "such a Done criterion still fails condition 4",
]);

// Byte copies from `git show 9bb181c:.claude/commands/akili-execute.md`.
const PROTECTED_ROWS = [
  "| 1 | The task's `Falsifier` was **executed against the post-change code and the gate observed red**, and the report records the command and its red output |",
  "| 2 | Every check in the task's Verification is **fully deterministic** — a command with a pass/fail result; the task's `Disqualifier` names no read or judgment |",
  "| 3 | The task's `Consumers` field reads `none`, or names only test files that the evidence re-run ran green and that this task did not modify |",
  "| 4 | Whoever performs the evidence re-run also confirmed every Done criterion by command, and the result is recorded per criterion. A task with no Done criteria, or with one that needs a reading, fails this condition |",
  "| 5 | No override below applies |",
  "| a | The task defines or edits an obligation other readers execute |",
  "| b | Fires when the task **changes** an enumeration, contract, exported symbol, selector, DOM hook or event that something outside the task already reads; or when it adds, changes or removes an API request or response, an emitted event, or a stored format or field, whoever reads it, even if nothing does yet; or a package export, CLI flag, exit code or configuration key that users or systems outside the project read. A test file that condition 3 covers is not an outside reader. A new internal symbol whose only readers are later tasks of this spec does not fire it |",
  "| c | Fires when the task produces derived evidence that a later gate relies on **without re-running it** |",
  "| d | The task reverts behavior already delivered |",
  "| e | The task is a **rework attempt** following any FAIL |",
  "| f | The task touches a security, authentication, or data-loss surface |",
  "| g | The Leader judges a review warranted — always permitted, and never requiring justification |",
];
test(`${SPEC} 6a: conditions, overrides and the never-waived re-run keep the base wording`, () => {
  const lines = step23().split("\n");
  PROTECTED_ROWS.forEach((row) => assert.ok(lines.includes(row), `changed: ${row}`));
  hasAll(step23(), ["**The re-run is never waived — by any category, predicate, mode, or approval setting.**"]);
});

test(`${SPEC} 6c: 3 attempts, and the Reviewer is never on the Implementer's model`, () => {
  hasAll(line(execute(), "- **Maximum Retries:**"), ["A hard ceiling of **3 rework attempts** per task"]);
  hasAll(line(execute(), "- **Effort Ceiling:**"), ["Never use a Reviewer weaker than the Implementer or on the same model"]);
});

// ---------------------------------------------- T1: docs pages

const page = () => read("docs", "commands", "akili-execute.md");
const flow = () => section(read("docs", "flow.md"), "6. Multi-Agent Harness (`/akili-execute` Triad and `/akili-test` Testers)");

clause("docs execute page: the loop's re-run step", () => line(section(page(), "Per-task loop"), "5. "), ["each command runs once", "falsifiers are not repeated"]);
clause("docs execute page: the loop's Reviewer step", () => line(section(page(), "Per-task loop"), "7. "), ["after one run of the falsifier (the skip run)", "the whole brief in the spawn message"]);
clause("docs execute page: the re-run guardrail", () => line(section(page(), "Guardrails"), "- **Evidence re-run, always.**"), [
  "The falsifier is not repeated",
  "before a `REVIEW_SKIPPED` close, after which the tree is restored",
  "a missing red is owed",
  "not red is a `MISMATCH`, and if it cannot run, a Reviewer is owed",
]);
clause("docs execute page: the brief guardrail", () => line(section(page(), "Guardrails"), "- **Complete Reviewer brief.**"), ["never a path to a brief file", "never what the audit is limited to"]);
clause("docs flow: the re-run line", () => line(flow(), "Leader re-runs"), ["each command once, falsifiers not repeated"]);
clause("docs flow: the spawn line", () => line(flow(), "If the gate allows it:"), ["the whole brief in the spawn message"]);
clause("docs flow: the skip line", () => line(flow(), "if PASS,"), ["after one run of the falsifier"]);

// ---------------------------------------------- T2: /akili-specify

const specify = () => read(".claude", "commands", "akili-specify.md");
const step32 = () => section(specify(), "Step 3.2 — Write");
const verification = () => read(".claude", "skills", "software-architect", "references", "specify-verification.md");
const bundling = (opener) => () => line(section(verification(), "Bundling"), opener);
const oneRun = () => line(section(verification(), "Falsifiability"), "  9. **One run each**");
const skipFields = () => line(step32(), "  - A `skip-eligible` task writes");

test(`${SPEC} 1a: coupled work goes in the first slice, and Bundling is read first`, () => {
  hasAll(line(step32(), "- **bundle coupled work.**"), [
    "goes in the task of the first slice that needs it",
    "Before joining it or splitting it out, read `software-architect/references/specify-verification.md`, section *Bundling*",
  ]);
  hasAll(bundling("- **Join.**")(), ["Put that work in the task of the first slice that needs it"]);
});

clause("1b: a joined task keeps every check and takes the strictest Review value", bundling("- **Nothing is lost.**"), [
  "keeps every requirement, clause, verification field and check of its parts",
  "takes the strictest `Review` value among them",
  "(`skip-eligible`, `checklist`, `full`, `lenses`, from least to most strict; an absent value counts as `full`)",
  "Never join work to avoid a review",
]);
clause("1c: when the work stays apart", bundling("- **Keep apart**"), [
  "when one of these holds",
  "two slices that can run in parallel both need it",
  "the joined task no longer fits one focused session",
  "another split rule of Step 3.2 applies (one rules document per task, one screen or component family per UI task)",
]);
clause("1d: work left apart says why in its Scope", bundling("- **Say why.**"), ["left as its own task gives the reason in its Scope"]);
clause("2a: one falsifier per invariant, no variants", oneRun, ["name one falsifier per non-trivial invariant, and no list of variants"]);
clause("2b: no repeated passes without a stated reason", oneRun, [
  "Never ask for a suite to pass several times in a row, except for a concurrency or flakiness defect, or a measured value whose spread decides the result",
  "the task then states the count and the reason",
]);
clause("2f: a closed-set falsifier still runs on every member", oneRun, ["An enumeration-wide falsifier (item 7) still runs on every member"]);
clause("5a: a skip claim is written as commands and results", skipFields, [
  "A `skip-eligible` task writes its Disqualifier and every Done criterion as a command and its result",
  "a `checklist` task does so where a command can settle them",
]);
clause("5b: a doubt no command settles stays and keeps the review claim honest", skipFields, [
  "A doubt no command settles stays, never reworded, and the task is `checklist` or `full`",
]);

// ---------------------------------------------- T2: docs page

const rules = () => section(read("docs", "commands", "akili-specify.md"), "Key Rules");
const rule = (opener) => () => line(rules(), opener);

clause("docs specify page: the skip claim", rule("- **Review intensity.**"), [
  "every Done criterion as a command and its result",
  "a doubt that no command settles is not reworded, and keeps the task `checklist` or `full`",
]);
clause("docs specify page: bundling", rule("- **Bundling.**"), [
  "goes in the task of the first slice that needs it",
  "its Scope then says why",
  "the strictest `Review` value; work is never joined to avoid a review",
]);
clause("docs specify page: the rule count", rule("- **Falsifiability:**"), ["Seven rules apply"]);
clause("docs specify page: one run each", rule("  - *One run each*"), [
  "no list of variants",
  "No suite has to pass several times in a row, except for a concurrency or flakiness defect",
  "still runs on every member",
]);

// ---------------------------------------------- T3: impeccable-bridge

const bridge = (...p) => read(".claude", "skills", "impeccable-bridge", ...p);
const routing = () => bridge("references", "design-routing.md");
const buildRoute = () => section(routing(), "Build route");
const established = () => section(routing(), "Established system");
const inEstablished = (opener) => () => line(established(), opener);
const ENTRY = "when every condition holds";

clause("3a: a later UI task loads one or two reference files under four conditions", inEstablished("The first UI task of a spec"), [
  "A later UI task loads only the one or two reference files its new surface needs",
  ENTRY,
]);
test(`${SPEC} 3a: the four conditions`, () => {
  const rows = established().split("\n").filter((l) => /^\| \d \|/.test(l));
  assert.equal(rows.length, 4, "expected four conditions");
  hasAll(rows[0], ["defines the tokens and component rules the surface uses", "`DESIGN.md` exists and agrees with it"]);
  hasAll(rows[1], ["An earlier UI task of this spec is closed", "names the craft floor and `polish` as read and applied"]);
  hasAll(rows[2], ["The page mode, the platform and the recorded direction are the same"]);
  hasAll(rows[3], ["The route names one or two playbooks"]);
});

test(`${SPEC} 3b: the first UI task, and any failed condition, loads the full set`, () => {
  hasAll(inEstablished("The first UI task of a spec")(), ["The first UI task of a spec loads the full set", ENTRY]);
  hasAll(inEstablished("- **Any condition fails:**")(), ["load the full set"]);
});

test(`${SPEC} 3c: a core file is skipped only for a named section, and the work stays owed`, () => {
  hasAll(inEstablished("- **`craft-floor.md` and `polish.md`:**")(), [
    "each is skipped only when the *Craft and polish record* (below) is current and the brief names its section; the Implementer reads that section instead",
    "With no section named, read the file",
  ]);
  hasAll(inEstablished("- **Still owed:**")(), ["**Still owed:** the platform reference at ENV-3;", "the tokens and craft rules", "the `polish` pass at its limit", "every check in the task's Verification"]);
});

test(`${SPEC} 3d: an AKILI limit that the build steps, the Playbook row and SKILL.md point to`, () => {
  hasAll(inEstablished("- **Not read again:**")(), ["This is an AKILI limit on what is loaded, not an upstream mode"]);
  hasAll(line(buildRoute(), "2. **Load only what the task names.**"), ["loads less when *Established system* (below) applies"]);
  hasAll(line(buildRoute(), "5. **Craft floor.**"), ["unless *Established system* lets this file be skipped"]);
  hasAll(line(buildRoute(), "8. **Completion report.**"), ["(or the *Established system* line)"]);
  hasAll(line(routing(), "| Playbook(s) |"), ["one or two on a later UI task that uses *Established system*"]);
  hasAll(line(bridge("SKILL.md"), "| `/akili-execute` UI tasks"), ["a later UI task loads less under its *Established system*"]);
  const except = "is read first, except where `references/design-routing.md` → *Established system* says it is not read again";
  hasAll(line(bridge("SKILL.md"), "Use this skill whenever"), [except]);
  hasAll(line(read("docs", "skills", "impeccable-bridge.md"), "The **AKILI layer**"), [except]);
});

// The vendored Impeccable folder is locked by test/impeccable-vendor.test.js.
test(`${SPEC} 6b: size routing, the pre-deploy gate and the personas carry none of the new rules`, () => {
  const references = ["size-routing.md", "pre-deploy-gate.md"].map((f) => [".claude", "skills", "software-architect", "references", f]);
  const personas = ["leader.md", "implementer.md", "reviewer.md", "tester.md"].map((f) => [".claude", "templates", f]);
  const terms = [/established system/i, /one run each/i, /skip run/i, /command-settled/i, /bundle coupled work/i, /whole brief, in the spawn message/i];
  [...references, ...personas].forEach((file) => {
    const text = read(...file);
    terms.forEach((term) => assert.doesNotMatch(text, term, `${file.at(-1)} mentions ${term}`));
  });
});

// The newest section that holds the entry, in document order, so a release cut does not move the test.
test(`${SPEC} NFR-3: the CHANGELOG entry claims no separate gain`, () => {
  const title = "- **The full loop repeats less work, with the same protections.**";
  const release = read("CHANGELOG.md").split(/^## /m).find((s) => s.includes(title));
  assert.ok(release, "no CHANGELOG section holds the entry");
  const entry = release.slice(release.indexOf(title)).split(/\n(?=- |#)/)[0];
  hasAll(entry, ["**This change was first measured in run r3, together with `changes/context-loading-policy`, and is part of r5; no separate gain is known.**"]);
});
