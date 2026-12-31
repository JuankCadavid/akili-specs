"use strict";

// @akili-spec changes/streamline-gates-reviews — static contract tests for the
// command text this spec changed (requirements.md FR-4, FR-5, FR-9; design.md
// §9.1, DD-4, DD-5).
//
// The shipped artifacts ARE prose an agent follows, so each contract locates
// its section or bullet first, then asserts inside it — never "anywhere in
// the file". Later tasks append to this file; the helpers are reusable.
//
// Falsifier hook: STREAMLINE_GATES_TEST_ROOT points the tests at a scratch
// copy of the repo files so a mutation can run without touching the tree.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.STREAMLINE_GATES_TEST_ROOT || path.join(__dirname, "..");
const CMD = (name) => path.join(ROOT, ".claude", "commands", `akili-${name}.md`);

// Sections of /akili-execute that moved to a Reference the command reads at a trigger.
const REF = (name) => path.join(ROOT, ".claude", "skills", "software-architect", "references", `${name}.md`);
const read = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

// Lines under the first heading that starts with `prefix`, up to the next
// heading of the same or higher level. `#` lines inside code fences are not
// headings.
function section(text, prefix) {
  const lines = text.split("\n");
  let fenced = false;
  let start = -1;
  let level = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) fenced = !fenced;
    if (fenced) continue;
    const h = lines[i].match(/^(#+)\s/);
    if (start < 0) {
      if (h && lines[i].startsWith(prefix)) {
        start = i;
        level = h[1].length;
      }
    } else if (h && h[1].length <= level) {
      return lines.slice(start + 1, i).join("\n");
    }
  }
  assert.ok(start >= 0, `expected heading starting "${prefix}"`);
  return lines.slice(start + 1).join("\n");
}

// The first line of `text` that starts with `prefix` (a bullet or paragraph).
function line(text, prefix) {
  const found = text.split("\n").find((l) => l.startsWith(prefix));
  assert.ok(found, `expected a line starting ${JSON.stringify(prefix)}`);
  return found;
}

// --- FR-4 / FR-5: /akili-propose Step 1, Approval Mode -----------------------

const approvalMode = () => section(read(CMD("propose")), "### Step 1: Classify");
const preApprovedBullet = () => line(approvalMode(), "- `Approval Mode: pre-approved");
const hardStopBullet = () => line(approvalMode(), "- **Pre-approval covers routine progress");
const mandateBullet = () => line(approvalMode(), "- No mandate widens");
const factualBullet = () => line(approvalMode(), "- **Single-answer factual corrections");

test("FR-4 Mandate given mid-run THEN: the mandate may come up front or mid-run and the row records who, date, wording and the gate", () => {
  const b = preApprovedBullet();
  assert.match(b, /given up front or mid-run/);
  assert.match(b, /updates this row with who, date, the quoted wording and the gate it applies from/);
});

test("FR-4 Mandate given mid-run BUT: gates already passed are not relabelled", () => {
  assert.match(preApprovedBullet(), /gates already passed keep their record and are not relabelled/);
});

test("FR-4 Mandate given mid-run AND IT MUST: a single \"continue\" is not a mandate", () => {
  assert.match(preApprovedBullet(), /A single "continue" is not a mandate/);
});

test("FR-4 Mandate given mid-run: the old up-front-only condition is gone", () => {
  assert.doesNotMatch(approvalMode(), /up-front/);
});

const HARD_STOPS =
  "HALT, Pivot Protocol, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive or irreversible actions, `/akili-quick` escalations, and a push, PR, merge into a shared branch, tag, release or publish";

test("FR-4 Hard stop THEN: the closed list names every hard stop, publishing included", () => {
  const b = hardStopBullet();
  assert.ok(b.includes(HARD_STOPS), "hard-stop list must read exactly as the closed list");
  assert.match(b, /always stop for the user regardless of mode/);
});

test("FR-4 Hard stop: the list is closed", () => {
  assert.match(hardStopBullet(), /closed list/);
});

test("FR-4 Hard stop AND: stops a command defines for itself still apply", () => {
  assert.match(hardStopBullet(), /A stop that a command defines for itself also holds\./);
});

test("FR-4 Publishing on request THEN: a named request approves each action it names and no other", () => {
  const b = hardStopBullet();
  assert.match(b, /explicit request that names a publishing action, in the mandate or in a separate message/);
  assert.match(b, /\("push this branch and open the PR"\), approves each action it names and no other/);
  assert.doesNotMatch(b, /naming one publishing action/);
  assert.doesNotMatch(b, /approves that action only/);
});

test("FR-4 Publishing on request BUT: a general mandate never approves a publishing action", () => {
  assert.match(hardStopBullet(), /a general mandate never does/);
});

test("FR-4 Hard stop: the mandate sentence lists the same stops as the closed list", () => {
  const b = mandateBullet();
  assert.match(
    b,
    /\(HALT, Pivot, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive actions, `\/akili-quick` escalations, push, PR, merge into a shared branch, tag, release, publish\)/
  );
});

test("FR-5 Wrong count, path or quote THEN: a single-answer correction is applied with Correction Closure and logged with the source", () => {
  const b = factualBullet();
  assert.match(b, /Under `pre-approved`/);
  assert.match(b, /exactly one right value/);
  assert.match(b, /changes no requirement obligation, design decision, task scope or risk/);
  assert.match(b, /apply it with the `\/akili-specify` \*Correction Closure\* sweep and log it with the source/);
});

test("FR-5 Wrong count, path or quote BUT: a correction that changes any of those is not applied without the user", () => {
  assert.match(factualBullet(), /A correction that changes any of those is not applied without the user\./);
});

test("FR-5 Wrong count, path or quote AND IT MUST: a refuted Premise Ledger row goes to the Pivot Protocol", () => {
  assert.match(factualBullet(), /refutes a Premise Ledger row goes to the Pivot Protocol/);
});

test("FR-5 Wrong count, path or quote AND: a severe judgment-day finding still stops for the user", () => {
  assert.match(factualBullet(), /severe `judgment-day` finding keeps its own stop, even when its fix is a single-answer correction/);
});

test("FR-4 Review Checklist: the Approval Mode item records the gate of a mid-run mandate", () => {
  const item = line(read(CMD("propose")), "- [ ] Approval Mode is recorded");
  assert.match(item, /a mid-run mandate also records the gate it applies from/);
});

// --- FR-9: the two copies of the mandate sentence stay identical -------------
// command-contracts.test.js pins them against its own MANDATE constant; this
// test makes sure the propose copy and the execute copy agree with each other,
// with no constant that could drift in step.

test("FR-9 THEN: the mandate sentence is byte-identical in /akili-propose and /akili-execute", () => {
  const re = /No mandate widens pre-approval:[^\n]*?quotes this sentence\./g;
  const propose = read(CMD("propose")).match(re) || [];
  const execute = read(CMD("execute")).match(re) || [];
  assert.equal(propose.length, 1, "one copy in /akili-propose");
  assert.equal(execute.length, 1, "one copy in /akili-execute");
  assert.equal(execute[0], propose[0]);
});

// --- T2: /akili-execute §2.4 Budget Tripwire, Step 5, Pivot Protocol ----------
// (requirements.md FR-1 Unclear file, FR-2, FR-3, FR-6; design.md §9.2, DD-1,
// DD-3, DD-6, DD-9.) The thresholds and the review-round definition live only
// in the Budget Tripwire bullet; its nested lines are one topic each.

const guardrails = () => section(read(CMD("execute")), "#### 2.4");
const tripwireBullet = () => line(guardrails(), "- **Budget Tripwire:**");

// The bullet's indented continuation lines, so an assertion stays inside it.
function nestedLines(text, prefix) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.startsWith(prefix));
  assert.ok(at >= 0, `expected a line starting ${JSON.stringify(prefix)}`);
  const out = [];
  for (let i = at + 1; i < lines.length && /^ {2,}\S/.test(lines[i]); i++) out.push(lines[i]);
  return out;
}

// The threshold topics live in the Reference section the bullet points at.
const topics = () => [
  ...nestedLines(guardrails(), "- **Budget Tripwire:**"),
  ...section(read(REF("execute-exceptions")), "## Budget").split("\n").filter((l) => /^ {2,}\S/.test(l)),
];
function topic(name) {
  const all = topics().filter((l) => l.startsWith(`  - **${name}.**`));
  assert.ok(all.length < 2, `"${name}" is stated twice`);
  const found = all[0];
  assert.ok(found, `expected a nested line "  - **${name}.**" under the Budget Tripwire bullet`);
  return found;
}

test("FR-2 first line: the stop rule, the owner-mandate rule and the never-auto-approved sentence stay on the bullet's first line", () => {
  const b = tripwireBullet();
  assert.match(b, /\*\*stop and escalate to the user\*\*/);
  assert.match(b, /This stop holds under `pre-approved` and under any owner mandate, and its message quotes the mandate sentence of Step 5 \*Approval Mode\*\./);
  assert.match(b, /The tripwire is never logged `auto-approved`\./);
});

test("FR-2 first line: no surviving sentence says that any excess stops the run, or that rounds count verdicts", () => {
  const text = read(CMD("execute"));
  assert.doesNotMatch(text, /When actual execution exceeds it/);
  assert.doesNotMatch(text, /Review rounds count Reviewer verdicts/);
  assert.doesNotMatch(tripwireBullet(), /an overrun stops the run/);
  assert.match(tripwireBullet(), /not on every excess/);
});

test("FR-2 first line: the finalize-time comparison, the running-totals obligation and the stop at that gate stay", () => {
  const b = tripwireBullet();
  assert.match(b, /at every task's Step 3 finalize/);
  assert.match(b, /writes the running totals \(tasks, authored lines, review rounds\) into that task's `execution\.md` entry/);
  assert.match(b, /at that gate and never at the closing summary/);
});

// The factor and both floors are parsed from the shipped text. Every worked
// example is then computed twice from them: once by the stop predicate, once
// by the formula, and both must equal the figure the text prints.
function parseThresholds() {
  const f = topic("Formula");
  const words = f.match(/more than ([\d.]+)× the estimate and at least (\d+) lines \((\d+) rounds\) above it/);
  const lines = f.match(/authored lines reach `max\(⌊([\d.]+) × E⌋ \+ 1, E \+ (\d+)\)`/);
  const rounds = f.match(/review rounds reach `max\(⌊([\d.]+) × E⌋ \+ 1, E \+ (\d+)\)`/);
  assert.ok(words, "expected the words: more than <factor>× the estimate and at least <n> lines (<n> rounds) above it");
  assert.ok(lines, "expected the authored-lines formula");
  assert.ok(rounds, "expected the review-rounds formula");
  const factor = Number(words[1]);
  assert.equal(Number(lines[1]), factor, "formula factor (lines) must equal the words");
  assert.equal(Number(rounds[1]), factor, "formula factor (rounds) must equal the words");
  assert.equal(Number(lines[2]), Number(words[2]), "line floor in the formula must equal the words");
  assert.equal(Number(rounds[2]), Number(words[3]), "round floor in the formula must equal the words");
  const examples = [...f.matchAll(/(\d+) (lines|rounds) stops at (\d+) and continues at (\d+)/g)].map((m) => ({
    estimate: Number(m[1]),
    kind: m[2],
    stop: Number(m[3]),
    cont: Number(m[4]),
  }));
  return { factor, floors: { lines: Number(words[2]), rounds: Number(words[3]) }, formulaFloors: { lines: Number(lines[2]), rounds: Number(rounds[2]) }, examples };
}

// Independent of the formula: the smallest total that is more than factor×E
// and at least `floor` above E.
const firstStop = (E, factor, floor) => {
  for (let x = E; x < E * 10 + 1000; x++) if (x > factor * E && x - E >= floor) return x;
  throw new Error("no stop found");
};

test("FR-2 Small overrun / Scope explosion / Small estimate: every worked example is computed from the parsed factor and floors", () => {
  const { factor, floors, examples } = parseThresholds();
  assert.deepEqual(
    examples.map((e) => `${e.estimate} ${e.kind}`).sort(),
    ["10 rounds", "200 lines", "4 rounds", "600 lines"],
    "the four estimates FR-2 names must each have a worked example"
  );
  for (const e of examples) {
    const floor = floors[e.kind];
    const byPredicate = firstStop(e.estimate, factor, floor);
    const byFormula = Math.max(Math.floor(factor * e.estimate) + 1, e.estimate + floor);
    assert.equal(byPredicate, byFormula, `predicate and formula disagree at ${e.estimate} ${e.kind}`);
    assert.equal(e.stop, byPredicate, `${e.estimate} ${e.kind}: the text stops at ${e.stop}, the thresholds stop at ${byPredicate}`);
    assert.equal(e.cont, byPredicate - 1, `${e.estimate} ${e.kind}: the last total that continues`);
  }
});

test("FR-2 thresholds, held-out estimates: the formula agrees with the stop predicate beyond the printed examples (P-12)", () => {
  const { factor, floors, formulaFloors } = parseThresholds();
  assert.deepEqual(formulaFloors, floors);
  for (const kind of ["lines", "rounds"]) {
    for (const E of [1, 3, 5, 7, 50, 99, 100, 1000, 1001]) {
      const byFormula = Math.max(Math.floor(factor * E) + 1, E + floors[kind]);
      assert.equal(byFormula, firstStop(E, factor, floors[kind]), `${kind}, estimate ${E}`);
    }
  }
});

test("FR-2 Tasks signal: a task outside the approved tasks.md stops the run, and the approved list is the signal (DD-9)", () => {
  assert.match(topic("Formula"), /or a task outside the approved `tasks\.md` would run/);
});

test("FR-2 Small overrun THEN/AND/BUT: a budget note in the entry, totals beside the estimate in the Step 5 summary, never worded as a block, the run continues", () => {
  const t = topic("Below the tripwire");
  assert.match(t, /`budget note: <totals> vs <estimate> — <cause>`/);
  assert.match(t, /in the task's `execution\.md` entry/);
  assert.match(t, /the run continues/);
  assert.match(t, /not worded as a budget-tripwire block/);
  assert.match(t, /`\/goal` condition in Step 5 ends an unattended run on a block/);
  const para = line(section(read(CMD("execute")), "### Step 5"), "**Approval Mode (inherited");
  assert.match(para, /this gate's summary shows the totals beside the estimate/);
});

test("FR-2 Scope explosion THEN/AND: the stop reports the delta, the cause and one new estimate for the whole spec, under pre-approved as well as gated, never auto-approved", () => {
  const t = topic("At a stop");
  assert.match(t, /the delta, the cause and one new estimate for the whole spec/);
  assert.match(t, /actuals so far plus all remaining tasks/);
  assert.match(t, /under `pre-approved` as well as `gated`/);
  assert.match(t, /never logged `auto-approved`/);
});

test("FR-2 Budget changes THEN: an approved amendment, pivot or new estimate updates the estimate and recomputes the thresholds", () => {
  const t = topic("Changes");
  assert.match(t, /approves an amendment, a pivot or a new estimate/);
  assert.match(t, /the estimate is updated and the thresholds are recomputed from it/);
});

test("FR-2 Budget changes AND/BUT: a user-set number with who and when wins; an agent-written auto-approved number is not the user's", () => {
  const t = topic("Precedence");
  assert.match(t, /tripwire number the user set explicitly, recorded with who and when, wins over the computed one/);
  assert.match(t, /written only by the agent and auto-approved is not the user's/);
});

test("FR-2 Budget changes AND: an undivided line number is compared with code and test lines together; no recorded budget skips the check", () => {
  const t = topic("Older budgets");
  assert.match(t, /single undivided line number is compared with authored and test lines together, under the same thresholds/);
  assert.match(t, /no recorded budget skips the check/);
});

test("FR-2 Measure: added lines from git diff --numstat against a recorded base plus the task's new untracked files, docs/specs excluded, unclear is authored, other rows never stop", () => {
  const t = topic("Measure");
  assert.match(t, /`git diff --numstat <base>`/);
  assert.match(t, /commit before the first task, recorded in the first task's entry/);
  // The diff omits untracked files and the comparison runs before the commit, so
  // a new file would count as 0 at its own task's gate unless it is added by wc -l.
  assert.match(t, /plus every line of the task's new untracked files \(`wc -l`\)/);
  assert.match(t, /the diff omits them/);
  assert.match(t, /still uncommitted at finalize/);
  assert.match(t, /Files under `docs\/specs\/` are not counted/);
  assert.match(t, /authored, test, prose or copied row of `\/akili-specify` Step 2\.4/);
  assert.match(t, /an unclear file counts as authored/);
  assert.match(t, /test, prose and copied rows are reported in every entry and never stop the run/);
});

test("FR-1 Unclear file AND: a planned file follows Step 2.4, a file that appears during the run needs its source path or generator command in the task's entry — one home for each half", () => {
  const t = topic("Copied or generated during the run");
  // The old wording folded both halves into the task's entry and disagreed with Step 2.4.
  assert.doesNotMatch(t, /whether it was planned at specify time/);
  const sentences = t.split(/(?<=\.)\s+/);
  const planned = sentences.find((s) => /planned file/.test(s));
  const during = sentences.find((s) => /appears during the run/.test(s));
  assert.ok(planned, `expected a sentence about a planned file in ${JSON.stringify(t)}`);
  assert.ok(during, `expected a sentence about a file that appears during the run in ${JSON.stringify(t)}`);
  // A planned file is defined in /akili-specify Step 2.4: its source sits beside the budget row.
  assert.match(planned, /follows `\/akili-specify` Step 2\.4/);
  assert.match(planned, /source recorded beside the budget row/);
  assert.doesNotMatch(planned, /task's entry/, "a planned file's source is recorded beside the budget row, not in the task's entry");
  // The during-the-run half is defined here.
  assert.match(during, /counts as copied or generated only when its source path or generator command is recorded in the task's entry/);
  assert.match(during, /otherwise it counts as authored/);
});

test("FR-3 THEN: a review round is one attempt of one task that received a Reviewer verdict (PASS, FAIL or FATAL_FAIL)", () => {
  const t = topic("Review round");
  assert.match(t, /One review round is one attempt of one task that received a Reviewer verdict \(`PASS`, `FAIL` or `FATAL_FAIL`\)/);
});

test("FR-3 Several reviewers: parallel lens reviewers or a second Reviewer on one attempt are one round", () => {
  assert.match(topic("Review round"), /Parallel lens reviewers, or a second Reviewer, on the same attempt count as one round/);
});

test("FR-3 Events that are not rounds: each of the seven events adds no round", () => {
  const t = topic("Review round");
  assert.match(t, /These add no round:/);
  for (const ev of [
    "a runtime event and the rung that recovered it",
    "a checkpoint",
    "a continuation",
    "the non-author evidence re-run",
    "a `judgment-day` run",
    "a `/akili-test` run",
    "a `/akili-validate` run",
  ]) {
    assert.ok(t.includes(ev), `expected the non-round event: ${ev}`);
  }
});

test("FR-3 consumers: the three adds-no-round sentences and the /goal condition stay true", () => {
  const text = [read(CMD("execute")), read(REF("execute-exceptions")), read(REF("execute-hosts"))].join("\n");
  assert.match(text, /A checkpoint consumes no rework attempt, is not a runtime event, and adds no round to the Budget Tripwire/);
  assert.match(text, /a continuation consumes no rework attempt, is not a runtime event, and adds no round to the Budget Tripwire/);
  assert.match(text, /The line is information only: it gates nothing, fails nothing, and adds no round to the Budget Tripwire/);
  assert.match(text, /OR `execution\.md` contains a `## HALT:`\/`## Pivot Record:`\/budget-tripwire block/);
});

// --- Step 5 Approval Mode ---------------------------------------------------

const step5Approval = () => line(section(read(CMD("execute")), "### Step 5"), "**Approval Mode (inherited");

test("FR-4 Step 5: the partial stop list is replaced by a citation of the hard-stop list", () => {
  const p = step5Approval();
  assert.doesNotMatch(p, /a \*\*HALT\*\*, a Pivot, a budget tripwire, or a `FATAL_FAIL` always stops/);
  assert.match(p, /hard stops of `\/akili-propose` Step 1 \*Approval Mode\* \(its closed list\) always stop for the user/);
});

test("FR-4 Step 5: REVIEW_WAIVED, the Leader-inline ask and the not-earned skip keep their stops", () => {
  const p = step5Approval();
  assert.match(p, /A `REVIEW_WAIVED` decision and the Leader-inline ask \(Implementer ladder rung 5\) are stops for the user too, never auto-passed/);
  assert.match(p, /A `skip-eligible` claim that turns out \*\*not earned\*\*/);
  assert.match(p, /that mismatch is reported at this continue gate even under `pre-approved`/);
});

test("FR-5 Step 5: a single-answer factual correction follows the /akili-propose rule", () => {
  assert.match(step5Approval(), /A single-answer factual correction follows `\/akili-propose` Step 1 \*Approval Mode\*/);
});

test("FR-2 Step 5: an overrun below the tripwire is routine in every mode", () => {
  assert.match(step5Approval(), /An overrun below the tripwire is routine in every mode: the run continues/);
});

// --- Pivot Protocol and Pivot Detection (FR-6) -------------------------------

const pivotStep3 = () => {
  const protocol = section(read(REF("execute-exceptions")), "## Pivot");
  return [line(protocol, "  3. Modify"), ...nestedLines(protocol, "  3. Modify")].join("\n");
};

test("FR-6 THEN: the rule covers a pivot and every user-approved amendment, the one-line spec-tension amendment included", () => {
  assert.match(pivotStep3(), /applies to a pivot and to every user-approved amendment, including the one-line amendment approved for a spec tension/);
});

test("FR-6 Stale summary THEN: the record lists each stale closed task or says none with the search", () => {
  const s = pivotStep3();
  assert.match(s, /output that describes the behavior being changed: a CHANGELOG entry, README text, user docs or help text/);
  assert.match(s, /lists each such task, or says `none` with the search that shows it/);
});

test("FR-6 Stale summary AND: each listed task is reopened, or its named lines join the scope and Done criteria of the implementing task", () => {
  assert.match(pivotStep3(), /reopened, or its named lines are added to the scope and Done criteria of the task that implements the change/);
});

test("FR-6 Stale summary BUT: an amendment that updates only spec documents does not close while a listed line is stale", () => {
  assert.match(pivotStep3(), /An amendment that updates only spec documents does not close while a listed line is still stale/);
});

test("FR-6 Pivot step 3: the existing two-direction sweep and diff read stay", () => {
  const s = pivotStep3();
  assert.match(s, /close the correction with a two-direction sweep/);
  assert.match(s, /only the diff shows a heading or clause the edit destroyed/);
});

test("FR-6 Pivot Detection: the spec-tension amendment names the stale-task rule", () => {
  const b = line(guardrails(), "- **Pivot Detection:**");
  assert.match(b, /one-line amendment proposal/);
  assert.match(b, /stale-task rule of the Pivot Protocol \(step 3\)/);
});

// --- T3: /akili-specify budget rows, clause walk, Disqualifier ---------------
// (requirements.md FR-1, FR-7 Writing the task, FR-8, FR-9 Step 3.3; design.md
// §9.3, DD-2, DD-6, DD-10.) Every assertion is read inside the section or
// bullet that owns the rule, never "anywhere in the file": a copy of the text
// in the Verification Checklist must not satisfy a Step 2.2 or Step 2.4 test.

const specify = () => read(CMD("specify"));
const specifyModes = (name) => section(read(path.join(ROOT, ".claude", "skills", "software-architect", "references", "specify-modes.md")), `## ${name}`);
const specifyStep22 = () => section(specify(), "#### Step 2.2");
const specifyStep24 = () => section(specify(), "#### Step 2.4");
const specifyStep25 = () => section(specify(), "#### Step 2.5");
const specifyStep32 = () => section(specify(), "#### Step 3.2");
const specifyStep33 = () => section(specify(), "#### Step 3.3");
const specifyChecklist = () => section(specify(), "## Verification Checklist");

// The one line of `text` that contains `needle`; the failure names what is
// missing, so a red is on the rule and not on a lookup.
function lineWith(text, needle, where) {
  const found = text.split("\n").find((l) => l.includes(needle));
  assert.ok(found, `expected ${where} to carry a line containing ${JSON.stringify(needle)}`);
  return found;
}

// A table row whose first cell is `cell`.
const tableRow = (text, cell, where) => lineWith(text, `| ${cell} |`, where);

// Approval Mode (inherited): cites the hard stops and the factual-correction rule.
const specifyApproval = () =>
  line(section(specify(), "### Approval Mode (inherited)"), "Read `Approval Mode` from the proposal's Document Control");

test("FR-4/FR-5 specify Approval Mode: cites the closed hard-stop list and the factual-correction rule of /akili-propose by name", () => {
  const p = specifyApproval();
  assert.match(p, /hard stops are the closed list in `\/akili-propose` Step 1 \*Approval Mode\*/);
  assert.match(p, /A single-answer factual correction follows the same section/);
  assert.match(p, /\*Correction Closure\*/);
});

test("FR-9 specify Approval Mode: the old partial escalation list is gone, and the paragraph's own stops stay", () => {
  const p = specifyApproval();
  assert.doesNotMatch(p, /Everything classified as an escalation/);
  assert.doesNotMatch(p, /destructive actions/);
  assert.match(p, /severe judgment-day findings/);
  assert.match(p, /a budget that will not fit the depth/);
  assert.match(p, /a discovery that invalidates the proposal/);
});

// --- FR-8: the clause walk ----------------------------------------------------

const clauseWalk = () => lineWith(specifyStep22(), "**Clause walk.**", "Step 2.2");

test("FR-8 Clause walk: a named guideline sits in Step 2.2, beside the restated-tables guideline", () => {
  const lines = specifyStep22().split("\n");
  const walk = lines.findIndex((l) => l.includes("**Clause walk.**"));
  const restated = lines.findIndex((l) => l.startsWith("- **A design table that restates a requirement's table"));
  assert.ok(walk >= 0, "expected Step 2.2 to carry a **Clause walk.** guideline");
  assert.ok(restated >= 0, "the restated-tables guideline must still be in Step 2.2");
  assert.ok(Math.abs(walk - restated) <= 3, `the clause walk must sit beside the restated-tables guideline (lines ${walk} and ${restated})`);
});

test("FR-8 Clause walk THEN: it runs before Step 2.5 and covers error rows, flow steps and decisions that relax another rule", () => {
  const w = clauseWalk();
  assert.match(w, /Before Step 2\.5/);
  assert.match(w, /every error row, flow step, and decision that relaxes another rule/);
});

test("FR-8 Clause walk THEN: each row is compared with the exact THEN, BUT or AND IT MUST clause it implements and quotes it", () => {
  const w = clauseWalk();
  assert.match(w, /exact `THEN`, `BUT` or `AND IT MUST` clause/);
  assert.match(w, /quote that clause/);
});

test("FR-8 Clause walk AND: a row that contradicts its clause is fixed before the gate", () => {
  assert.match(clauseWalk(), /A row that contradicts its clause is fixed before the gate/);
});

test("FR-8 Clause walk AND: the Step 2.5 summary states how many rows were walked and how many were fixed", () => {
  const p = lineWith(specifyStep25(), "Present a clear summary", "Step 2.5");
  assert.match(p, /\*\*Clause walk\*\* count line/);
  assert.match(p, /rows walked and rows fixed/);
});

test("FR-8 Clause walk BUT: the walk is not only a checklist item — the checklist item is a backstop that says so", () => {
  const item = lineWith(specifyChecklist(), "Clause walk", "the Verification Checklist");
  assert.ok(item.startsWith("- [ ] "), "the clause-walk checklist entry is a checklist item");
  assert.match(item, /backstop/);
  assert.match(item, /runs after approval/);
  assert.match(item, /the walk is not this item|is not the walk/);
  // The Step 2.2 walk is the owner: the checklist copy alone never satisfies it.
  assert.ok(!specifyChecklist().includes("**Clause walk.**"), "the checklist must not carry the walk's own guideline");
});

// --- FR-1: Step 2.4 budget rows -----------------------------------------------

test("FR-1 Step 2.4: the budget is tasks, authored lines and review rounds, with test, prose and copied lines on rows of their own", () => {
  const s = specifyStep24();
  assert.match(s, /\*\*expected tasks, expected authored lines, expected review rounds\.\*\*/);
  assert.doesNotMatch(s, /expected LOC/);
  assert.match(s, /\*\*test lines, prose lines and copied lines\*\* on a row of their own each/);
});

test("FR-1 Step 2.4: each class is defined as the requirements Glossary does", () => {
  const s = specifyStep24();
  assert.match(tableRow(s, "Authored lines", "Step 2.4"), /Added lines of code, and of rules text that agents execute \(commands, personas, skills, templates\)/);
  assert.match(tableRow(s, "Test lines", "Step 2.4"), /Added lines in test files and test fixtures/);
  assert.match(tableRow(s, "Prose lines", "Step 2.4"), /Added lines in documents that people read and agents do not execute \(`docs\/` pages, README, CHANGELOG\)/);
  assert.match(tableRow(s, "Copied lines", "Step 2.4"), /Lines of vendored or copied files, and of files written by a named generator command/);
});

test("FR-1 Tests and prose THEN/AND IT MUST: the test, prose and copied rows never trigger a stop", () => {
  const s = specifyStep24();
  assert.match(s, /The test, prose and copied rows never trigger a stop\./);
  // Only the authored row is compared against the thresholds.
  assert.match(tableRow(s, "Authored lines", "Step 2.4"), /past the thresholds/);
  for (const cell of ["Test lines", "Prose lines", "Copied lines"]) {
    assert.match(tableRow(s, cell, "Step 2.4"), /\| Never \|$/, `${cell} must read "Never" in the stops column`);
  }
});

test("FR-1 Tests and prose AND: lines under docs/specs/ are not counted at all", () => {
  assert.match(specifyStep24(), /Lines under `docs\/specs\/` are not counted at all/);
});

test("FR-1 Copied files THEN/BUT: a copied file already on disk is measured with wc -l, never estimated, never added to the authored row", () => {
  const p = lineWith(specifyStep24(), "**Copied files.**", "Step 2.4");
  assert.match(p, /already exists on disk is measured with `wc -l`/);
  assert.match(p, /never estimated/);
  assert.match(p, /never added to the authored row/);
});

test("FR-1 Unclear file THEN: a file that does not clearly fit the test, prose or copied row counts as authored", () => {
  assert.match(specifyStep24(), /does not clearly fit the test, prose or copied row counts as authored/);
});

test("FR-1 Unclear file AND: copied or generated only with a recorded source path or generator command; the during-the-run half is cited, not restated (DD-10)", () => {
  const p = lineWith(specifyStep24(), "**Copied files.**", "Step 2.4");
  assert.match(p, /counts as copied or generated only when its source path or generator command is recorded/);
  // The planned-file half lives here: the source goes beside the budget row, not in a task's entry.
  assert.match(p, /record it beside the row for a planned file/);
  assert.match(p, /`\/akili-execute` \*Budget Tripwire\* defines the same rule for a file that appears during the run/);
});

test("FR-1 Step 2.4: design.md carries one row each for tasks, authored lines, review rounds and the three reported rows", () => {
  const p = lineWith(specifyStep24(), "as a **budget**", "Step 2.4");
  assert.match(p, /one row each for tasks, authored lines, review rounds, test lines, prose lines and copied lines/);
});

test("FR-1 Step 2.4: the size-check table counts authored lines, and no bare LOC figure is left in the budget step", () => {
  const s = specifyStep24();
  assert.match(s, /one task under ~50 authored lines/);
  assert.doesNotMatch(s, /~50 LOC/);
});

test("FR-2/FR-9 Step 2.4 rules-document paragraph: an overrun no longer stops the run, and the round is defined where it is counted", () => {
  assert.match(specifyStep22(), /When the spec changes text that other agents execute .*, read `software-architect\/references\/specify-modes\.md`, section \*Rules Text\*/);
  const p = lineWith(specifyModes("Rules Text"), "**Review rounds for rules documents.**", "Rules Text");
  assert.doesNotMatch(p, /each overrun stops the run/);
  assert.match(p, /estimate two review rounds per task/);
  assert.match(p, /review round is defined in the `\/akili-execute` \*Budget Tripwire\*/);
});

test("FR-9 Step 2.4 closing paragraph: cites the /akili-execute thresholds by name, restates no number, and says no excess stops the run", () => {
  const p = lineWith(specifyStep24(), "as a **budget**", "Step 2.4");
  assert.doesNotMatch(p, /when execution exceeds the budget, the Leader \*\*stops/);
  assert.match(p, /stops and escalates to the user only past the thresholds defined in its \*Budget Tripwire\*/);
  assert.match(p, /smaller overrun is logged as a `budget note:` and the run continues/);
  assert.doesNotMatch(specifyStep24(), /1\.5|\b150\b/, "the thresholds live in /akili-execute only (DD-6)");
});

test("FR-9 the Video gate multiplier sentence the video test pins is unchanged", () => {
  const p = lineWith(specifyModes("Video Mode"), "**Video gate multiplier.**", "Video Mode");
  assert.match(p, /at 2–3× its first estimate and record the factor beside the number in the budget\./);
  assert.match(p, /A `software` spec takes no factor\./);
});

test("FR-1 Verification Checklist: the budget item names authored lines and the three reported rows, not a bare LOC", () => {
  const item = lineWith(specifyChecklist(), "records a **budget**", "the Verification Checklist");
  assert.match(item, /expected tasks, authored lines and review rounds, with test, prose and copied lines on rows of their own/);
  assert.doesNotMatch(item, /expected tasks, LOC, review rounds/);
});

// --- FR-7 Writing the task: the Disqualifier ----------------------------------

const disqualifierBullet = () => lineWith(specifyStep32(), "every task must state what *disqualifies* the evidence", "Step 3.2");

test("FR-7 Writing the task THEN: a Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition", () => {
  const b = disqualifierBullet();
  assert.match(b, /A Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one/);
});

test("FR-7 Writing the task: the existing no-pass clause and the inconclusive outcome stay in the same bullet", () => {
  const b = disqualifierBullet();
  assert.match(b, /Write the no-pass clause next to the pass clause/);
  assert.match(b, /never collapsed into a pass because the command exited `0`/);
});

// --- FR-9 Step 3.3: which lines the PR-size estimate counts --------------------

test("FR-9 Step 3.3: the LOC estimate counts authored, test and prose lines together, because that is what a PR reviewer reads", () => {
  const b = lineWith(specifyStep33(), "**Estimated Lines of Code (LOC)**", "Step 3.3");
  assert.match(b, /authored, test and prose lines together, because that is what a PR reviewer reads/);
});

test("FR-9 closing report list: the estimated-LOC item agrees with Step 3.3", () => {
  const handoff = section(specify(), "## Review Handoff");
  const item = lineWith(handoff, "Task count,", "the Review Handoff list");
  assert.match(item, /estimated LOC \(authored, test and prose lines together, as in Step 3\.3\)/);
});

// --- FR-7 Reviewing the task, FR-9 coordinator clause, FR-7 template (T4) -----

const TEMPLATE = (name) => path.join(ROOT, ".claude", "templates", `${name}.md`);
const reviewerBullet = () => lineWith(read(TEMPLATE("reviewer")), "**Requirement Conformance:**", "reviewer.md");

test("FR-7 Reviewing the task: a finding that meets a covered requirement's own failing condition is a FAIL issue, even when the Disqualifier is narrower", () => {
  assert.match(reviewerBullet(), /meets the failing condition of a requirement the task covers is a `FAIL` issue on that requirement's own failing condition, even when the Disqualifier is narrower and does not hold/);
});

test("FR-7 Reviewing the task: such a finding is never filed as ADVISORY", () => {
  assert.match(reviewerBullet(), /never filed as `?ADVISORY`?/);
});

test("FR-7 Reviewing the task: the limit for an item only the Leader's brief added as [advisory-grade] is named in the same bullet", () => {
  assert.match(reviewerBullet(), /an item that only the Leader's brief added as `\[advisory-grade\]` still cannot fail the task/);
});

test("FR-7 Reviewing the task: the [advisory-grade] bullet lower in reviewer.md still says such an item can never FAIL the task", () => {
  const b = lineWith(read(TEMPLATE("reviewer")), "**A brief item tagged `[advisory-grade]`", "reviewer.md");
  assert.match(b, /can never FAIL the task/);
});

const widthBullet = () => {
  // The section moved to a Reference; the Leader reads it before launching a fleet.
  assert.match(section(read(TEMPLATE("leader")), "### 🚢 Coordinating a fleet"), /read `software-architect\/references\/leader-dispatch\.md`, section \*Coordinating a fleet of sessions\*, before you launch, resume or merge one/);
  const text = section(read(REF("leader-dispatch")), "## Coordinating a fleet of sessions");
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.startsWith("- **Width:"));
  assert.ok(i >= 0, "expected a Width bullet");
  let j = i + 1;
  while (j < lines.length && lines[j].startsWith("  ")) j++;
  return lines.slice(i, j).join("\n");
};

test("FR-9 coordinator clause: the Width bullet says merging child branches needs the user's approval of the merge phase, at launch or before the first merge", () => {
  assert.match(widthBullet(), /[Mm]erge the child branches only after the user approved the merge phase, at launch or before the first merge/);
});

test("FR-9 coordinator clause: the Width bullet keeps merging between waves and says a general mandate is not that approval", () => {
  const b = widthBullet();
  assert.match(b, /merging between waves/);
  assert.match(b, /a general mandate does not approve a merge into a shared branch/);
});

test("FR-7 Writing the task AND: the task.md item in akili-constitution states the whole-failing-condition rule", () => {
  const item = lineWith(read(CMD("constitution")), "3. `task.md` —", "akili-constitution.md");
  assert.match(item, /a Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one/);
  assert.match(item, /the four Verification fields/);
});

// --- T5: docs, CHANGELOG and the no-surviving-rule sweep ---------------------
// (requirements.md FR-9; design.md §9.5, DD-8, P-2, P-11.) The docs describe
// and point; the definitions stay in `.claude/`. Each test reads the page
// first, then asserts inside the section or bullet that owns the sentence.

const DOC = (...p) => path.join(ROOT, ...p);
const docProposeApproval = () => section(read(DOC("docs", "commands", "akili-propose.md")), "## Approval Mode");
const docSpecifyRules = () => section(read(DOC("docs", "commands", "akili-specify.md")), "## Key Rules");
const docExecuteGuardrails = () => section(read(DOC("docs", "commands", "akili-execute.md")), "## Guardrails");
const docBullet = (text, prefix) => line(text, prefix);

test("FR-4 docs/commands/akili-propose.md: an Approval Mode section points at the command's Step 1 as the definition", () => {
  assert.match(docProposeApproval(), /Step 1 \*Approval Mode\*/);
});

test("FR-4 docs Mandate given mid-run: up front or mid-run, a single \"continue\" is not a mandate, gates already passed are not relabelled", () => {
  const s = docProposeApproval();
  assert.match(s, /up front or mid-run/);
  assert.match(s, /single "continue" is not a mandate/);
  assert.match(s, /gates already passed are not relabelled/);
  assert.match(s, /the gate it applies from/);
});

test("FR-4 docs Hard stop: the closed list names all nine stops, and stops a command defines for itself also hold", () => {
  const s = docProposeApproval();
  for (const stop of ["HALT", "Pivot Protocol", "budget tripwire", "`FATAL_FAIL`", "`PRODUCT_BUG`", "destructive or irreversible actions", "`/akili-quick` escalations"]) {
    assert.ok(s.includes(stop), `Approval Mode page section lacks the hard stop ${stop}`);
  }
  assert.match(s, /push, PR, merge into a shared branch, tag, release or publish/);
  assert.match(s, /closed list/);
  assert.match(s, /stops? a command defines for itself/);
});

test("FR-4 docs Publishing on request: a named request approves each action it names and no other; a general mandate never does", () => {
  const s = docProposeApproval();
  assert.match(s, /approves each action it names and no other/);
  assert.match(s, /a general mandate never does/);
});

test("FR-5 docs Wrong count, path or quote: a single-answer correction is applied and logged, and only when it changes nothing of substance", () => {
  const s = docProposeApproval();
  assert.match(s, /single-answer factual correction/);
  assert.match(s, /requirement obligation, design decision, task scope or risk/);
  assert.match(s, /Correction Closure/);
});

test("FR-5 docs Wrong count, path or quote: the exclusions stay with the rule (a refuted Premise Ledger row, a severe judgment-day finding)", () => {
  const s = docProposeApproval();
  assert.match(s, /refutes a Premise Ledger row goes to the Pivot Protocol/);
  assert.match(s, /severe `judgment-day` finding keeps its own stop/);
  assert.match(s, /later commands inherit it/);
});

test("FR-1 docs/commands/akili-specify.md: the budget bullet names the rows, that three never stop a run, docs/specs uncounted, unclear is authored, and points at the Budget Tripwire", () => {
  const b = docBullet(docSpecifyRules(), "- **Budget.**");
  assert.match(b, /expected tasks, authored lines and review rounds/);
  assert.match(b, /test lines, prose lines and copied lines/);
  assert.match(b, /never stop a run/);
  assert.match(b, /`docs\/specs\/` are not counted/);
  assert.match(b, /does not clearly fit the test, prose or copied row counts as authored/);
  assert.match(b, /`\/akili-execute` \*Budget Tripwire\*/);
});

test("FR-8 docs/commands/akili-specify.md: the clause-walk bullet says the walk runs before the design gate, quotes the clause, and the summary states the counts", () => {
  const b = docBullet(docSpecifyRules(), "- **Clause walk.**");
  assert.match(b, /[Bb]efore the design gate/);
  assert.match(b, /exact `THEN`, `BUT` or `AND IT MUST` clause of the requirement it implements/);
  assert.match(b, /quoted beside the row/);
  assert.match(b, /contradicts its clause is fixed before the gate/);
  assert.match(b, /how many rows were walked and how many were fixed/);
});

test("FR-7 docs/commands/akili-specify.md: the four-fields bullet carries the whole-failing-condition rule", () => {
  const b = docBullet(docSpecifyRules(), "- Every task's verification carries four named fields");
  assert.match(b, /keeps that requirement's whole failing condition/);
});

test("FR-2 docs/commands/akili-execute.md: the Budget tripwire guardrail restates the thresholds exactly as the shipped Formula, and names the definition", () => {
  const f = topic("Formula");
  const m = f.match(/more than (\d+(?:\.\d+)?)× the estimate and at least (\d+) lines \((\d+) rounds\) above it/);
  assert.ok(m, "could not parse the thresholds from the shipped Formula line");
  const b = docBullet(docExecuteGuardrails(), "- **Budget tripwire.**");
  assert.ok(b.includes(`more than ${m[1]}× the estimate and at least ${m[2]} lines / ${m[3]} rounds above it`), `the guardrail does not state the shipped thresholds ${m[0]}`);
  assert.match(b, /`\/akili-execute` \*Budget Tripwire\*/);
  assert.match(b, /defines the thresholds and the review round/);
  assert.doesNotMatch(b, /defines all of this/);
  assert.match(b, /no recorded budget skips the check/);
});

test("FR-2 docs Budget tripwire: a task outside the approved tasks.md stops the run; a smaller overrun is a budget note and the run continues; the stop holds in both modes", () => {
  const b = docBullet(docExecuteGuardrails(), "- **Budget tripwire.**");
  assert.match(b, /task outside the approved `tasks\.md`/);
  assert.match(b, /`budget note:`/);
  assert.match(b, /the run continues/);
  assert.match(b, /`pre-approved` and `gated`/);
});

test("FR-3 docs Budget tripwire: a review round is one attempt of one task that received a Reviewer verdict; test, prose and copied lines never stop a run", () => {
  const b = docBullet(docExecuteGuardrails(), "- **Budget tripwire.**");
  assert.match(b, /one attempt of one task that received a Reviewer verdict/);
  assert.match(b, /[Tt]est, prose and copied lines are reported and never stop a run/);
});

test("FR-6 docs Pivot Protocol bullet: closed tasks made stale are listed or marked none, then reopened or folded into the implementing task; an approved amendment is covered", () => {
  const b = docBullet(docExecuteGuardrails(), "- **Pivot Protocol takes precedence.**");
  assert.match(b, /CHANGELOG entry, README text, user docs or help text/);
  assert.match(b, /`none` with the search/);
  assert.match(b, /reopened/);
  assert.match(b, /user-approved amendment/);
  assert.match(b, /for an amendment, the `execution\.md` entry that records it/);
});

const flowFleet = () => section(read(DOC("docs", "flow.md")), "## Multi-Spec Parallel Execution");

test("FR-9 docs/flow.md precondition 2: cites the hard-stop list by name, with no partial list of exceptions beside it", () => {
  const p = lineWith(flowFleet(), "2. **`Approval Mode: pre-approved`**", "docs/flow.md");
  assert.match(p, /`\/akili-propose` Step 1 \*Approval Mode\*/);
  assert.match(p, /closed list/);
  assert.doesNotMatch(p, /Exceptions \(HALT, Pivot, budget tripwire, `FATAL_FAIL`\)/);
});

test("FR-4/DD-8 docs/flow.md coordinator table: the merge row says the user approves the merge phase first, at launch or before the first merge", () => {
  const row = lineWith(flowFleet(), "**serial merge phase**", "docs/flow.md");
  assert.match(row, /approved the merge phase/);
  assert.match(row, /at launch or before the first merge/);
});

test("FR-4/DD-8 docs/flow.md Width paragraph: merging between waves is still there, and a general mandate is not the merge approval", () => {
  const w = lineWith(flowFleet(), "**Width and waves at spec scale:**", "docs/flow.md");
  assert.match(w, /Merges happen between waves/);
  assert.match(w, /general mandate does not approve a merge into a shared branch/);
  assert.match(w, /at launch or before the first merge/);
});

// CHANGELOG: read the newest section, in document order ([Unreleased] first), that states
// the value, so each test survives the release cut (AGENTS.md).
function changelogSections() {
  const parts = read(DOC("CHANGELOG.md")).split(/^(?=## \[)/m).filter((s) => s.startsWith("## ["));
  assert.ok(parts.length > 1, "expected CHANGELOG.md sections");
  return parts;
}
function newestStating(re, what) {
  const found = changelogSections().find((s) => re.test(s));
  assert.ok(found, `expected a CHANGELOG section stating ${what}`);
  return found;
}

test("FR-9 CHANGELOG: the newest section stating the tripwire thresholds states them as the shipped rule, and is no placeholder", () => {
  const s = newestStating(/more than 1\.5× the estimate/, "the tripwire thresholds");
  assert.match(s, /at least 150 lines \/ 3 rounds above it/);
  assert.doesNotMatch(s, /No unreleased changes yet\./);
  assert.match(s, /### Changed/);
});

test("FR-9 CHANGELOG: the newest section stating the mid-run mandate names the closed hard-stop list and the merge approval", () => {
  const s = newestStating(/mid-run/, "the mid-run mandate");
  assert.match(s, /closed list/);
  assert.match(s, /merge phase/);
  // A mid-run mandate records the gate; the merge approval is "at launch or before the first merge".
  assert.match(s, /mid-run mandate also records the gate it applies from/);
  assert.match(s, /at launch or before the first merge/);
  // The factual-correction rule is not stated without its conditions.
  assert.match(s, /Under `pre-approved`, a single-answer factual correction that changes no requirement obligation, design decision, task scope or risk is applied and logged without a pause/);
  // A publishing action is approved by an explicit request that names it, for that action only.
  assert.match(s, /explicit user request that names that action/);
});

test("FR-9 CHANGELOG: the newest section stating the clause walk and the whole-failing-condition rule says both, and that these are changes to existing commands", () => {
  const s = newestStating(/[Cc]lause walk/, "the clause walk");
  assert.match(s, /whole failing condition/);
  assert.match(s, /existing commands/);
  // The three kinds of row the shipped Clause walk covers (akili-specify.md Step 2.2), all named.
  assert.match(s, /every error row, flow step and decision that relaxes another rule/);
  assert.match(s, /exact `THEN`, `BUT` or `AND IT MUST` clause of the requirement it implements/);
  assert.match(s, /how many rows were walked and how many were fixed/);
});

test("FR-7 CHANGELOG: the FAIL-not-ADVISORY rule is credited to the Reviewer only, with its [advisory-grade] limit; the writing rule to Step 3.2 and the task.md item", () => {
  const s = newestStating(/Requirement Conformance/, "the Reviewer rule");
  assert.match(s, /Reviewer's \*Requirement Conformance\* check reports a finding that meets the failing condition of a requirement the task covers as a `FAIL` issue, never an `ADVISORY`, even when the Disqualifier is narrower/);
  assert.match(s, /`\[advisory-grade\]` still cannot fail the task/);
  assert.match(s, /Step 3\.2 and the `task\.md` item in `\/akili-constitution` say a Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition/);
});

test("FR-6 CHANGELOG: the stale-task rule covers a pivot and a user-approved amendment, with the shipped fate of each listed task", () => {
  const s = newestStating(/names the closed work it makes stale/, "the stale-task rule");
  assert.match(s, /pivot or user-approved amendment/);
  assert.match(s, /its named lines join the scope and Done criteria of the task that implements the change/);
});

// FR-9: no shipped text keeps the old rule. The phrasings are the ones the pre-change
// commands, personas and docs used; each is held over every file that could repeat it.
const OLD_RULE_FILES = () => {
  const dirs = [path.join(ROOT, ".claude", "commands"), path.join(ROOT, ".claude", "templates"), path.join(ROOT, "docs", "commands")];
  const files = dirs.flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith(".md")).map((f) => path.join(d, f)));
  for (const f of ["docs/flow.md", "docs/overview.md", "docs/cli.md", "README.md", "AGENTS.md"]) files.push(path.join(ROOT, f));
  return files;
};
const OLD_RULES = [
  [/exceeds (?:it|the budget),? (?:the Leader )?\*\*stops? and escalates?/, "any excess over the budget stops the run"],
  [/When actual execution exceeds it/, "any excess over the budget stops the run"],
  [/an overrun stops the run/, "an overrun stops the run"],
  [/each overrun stops the run for the user/, "each overrun stops the run"],
  [/Review rounds count Reviewer verdicts only/, "the old round wording"],
  [/expected LOC/i, "the single undivided LOC estimate"],
  [/only on an explicit up-front user mandate/, "a mandate must be given up front"],
  [/mandate[^.\n]{0,60}must be (?:given )?up[- ]front/i, "a mandate must be given up front"],
  [/Exceptions \(HALT, Pivot, budget tripwire, `FATAL_FAIL`\) still stop/, "a partial exception list in docs/flow.md"],
];

test("FR-9 no surviving old rule: no shipped command, persona or doc says any excess stops the run, or that a mandate must be given up front", () => {
  const hits = [];
  for (const file of OLD_RULE_FILES()) {
    const text = read(file);
    for (const [re, what] of OLD_RULES) {
      if (re.test(text)) hits.push(`${path.relative(ROOT, file)}: ${what} (${re})`);
    }
  }
  assert.deepEqual(hits, [], `old-rule phrasings survive:\n${hits.join("\n")}`);
});

// --- /akili-test: gaps found by mutation -------------------------------------
// (requirements.md FR-1, FR-2, FR-4, FR-5, FR-6, FR-9 at commit dc045ea.) Each
// test below was red on a copy whose rule was inverted while every test above
// stayed green: those match a fragment that starts after the verb or the "not".

const sentencesOf = (text) => text.split(/(?<=\.)\s+/);

test("FR-4 Mandate given mid-run AND IT MUST: only an explicit user mandate sets pre-approved, in the bullet, the checklist and the docs page", () => {
  assert.match(preApprovedBullet(), /\*\*only on an explicit user mandate\*\*, given up front or mid-run/);
  assert.match(line(read(CMD("propose")), "- [ ] Approval Mode is recorded"), /`pre-approved` only on an explicit user mandate, with who and when/);
  assert.match(docProposeApproval(), /`pre-approved` needs an explicit mandate from you/);
});

test("FR-4 Hard stop THEN: the hard stops do stop the run, in /akili-propose, /akili-specify, the docs page and docs/flow.md", () => {
  assert.match(hardStopBullet(), /They \*\*always stop for the user regardless of mode\*\*/);
  assert.match(specifyApproval(), /and they still stop for the user, as do severe judgment-day findings/);
  assert.match(docProposeApproval(), /Hard stops are a closed list and always stop the run, however the mandate is worded/);
  assert.match(lineWith(flowFleet(), "2. **`Approval Mode: pre-approved`**", "docs/flow.md"), /The closed list of hard stops in `\/akili-propose` Step 1 \*Approval Mode\* still stops each child/);
});

test("FR-4 Publishing on request BUT: only the closed list and the named-request sentence speak of a push or PR, so no further exemption sits beside them", () => {
  const naming = sentencesOf(hardStopBullet()).filter((s) => /\b(push|PR)\b/.test(s));
  assert.equal(naming.length, 2, `sentences that name a push or PR:\n${naming.join("\n")}`);
  assert.match(naming[0], /The hard stops are a closed list:/);
  assert.match(naming[1], /^An explicit request that names a publishing action/);
});

test("FR-4 merge into a shared branch: the docs/flow.md merge row runs only once the user has approved the merge phase", () => {
  assert.match(lineWith(flowFleet(), "**serial merge phase**", "docs/flow.md"), /^\| Once the user has approved the merge phase \(at launch or before the first merge\)/);
});

test("FR-5 THEN: the correction needs a source that contradicts the document, and it does not pause, in /akili-propose, /akili-specify and the docs page", () => {
  const b = factualBullet();
  assert.match(b, /^- \*\*Single-answer factual corrections do not pause\.\*\*/);
  assert.match(b, /when a spec document states a fact its source contradicts/);
  assert.match(specifyApproval(), /applied with the \*Correction Closure\* sweep and logged, not paused/);
  assert.match(docProposeApproval(), /and logged, with no pause, when it changes no requirement obligation, design decision, task scope or risk/);
});

test("FR-2 Scope explosion THEN: reaching the threshold stops the run, and only that does, in the Formula, the bullet, the Step 2.4 row and the docs guardrail", () => {
  assert.match(topic("Formula"), /Each signal stops the run only when the total is more than/);
  assert.match(topic("Formula"), /the run stops when authored lines reach/);
  assert.match(tripwireBullet(), /with the delta and the cause — do not continue on the assumption/);
  assert.match(tableRow(specifyStep24(), "Authored lines", "Step 2.4"), /\| Yes, past the thresholds/);
  const doc = docBullet(docExecuteGuardrails(), "- **Budget tripwire.**");
  assert.match(doc, /The run stops when authored lines or review rounds are more than/);
  assert.match(doc, /The stop holds under `pre-approved` and `gated`/);
});

test("FR-2 Tasks signal: the approved list is the signal, not the design's task estimate", () => {
  assert.match(topic("Formula"), /the approved list is the task signal, not the design's task estimate/);
});

test("FR-1 / FR-2 Measure: added lines are what is counted", () => {
  assert.match(topic("Measure"), /Count the added lines from `git diff --numstat <base>`/);
});

test("FR-2 Budget changes BUT/AND: only the user's number wins, and the bullet's first line also skips a spec with no budget", () => {
  const wins = sentencesOf(topic("Precedence")).filter((s) => /\bwins?\b/.test(s));
  assert.equal(wins.length, 1, `sentences that let a number win:\n${wins.join("\n")}`);
  assert.match(wins[0], /the user set explicitly/);
  assert.match(tripwireBullet(), /A spec with no recorded budget \([^)]*\) simply skips this check/);
});

test("FR-6 Stale summary AND: reopening or folding in each listed task is an obligation, in the protocol and on the docs page, amendments included", () => {
  assert.match(pivotStep3(), /Each listed task is reopened, or its named lines are added/);
  const doc = docBullet(docExecuteGuardrails(), "- **Pivot Protocol takes precedence.**");
  assert.match(doc, /each is reopened or has its named lines added to the scope and Done criteria of the task that implements the change/);
  assert.match(doc, /This also applies to a user-approved amendment/);
});

test("FR-9 CHANGELOG: a smaller overrun continues, and publishing stops the run even under pre-approved", () => {
  assert.match(newestStating(/more than 1\.5× the estimate/, "the tripwire thresholds"), /A smaller overrun is logged as a `budget note:` and the run continues\./);
  assert.match(newestStating(/mid-run/, "the mid-run mandate"), /tag, release or publish stops the run even under `pre-approved`, unless an explicit user request/);
});
