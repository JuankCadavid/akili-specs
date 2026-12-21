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

// --- FR-9: the three copies of the mandate sentence stay identical -----------
// command-contracts.test.js pins them against its own MANDATE constant; this
// test makes sure the propose copy and both execute copies agree with each
// other, with no constant that could drift in step.

test("FR-9 THEN: the mandate sentence is byte-identical in /akili-propose and both /akili-execute copies", () => {
  const re = /No mandate widens pre-approval:[^\n]*?quotes this sentence\./g;
  const propose = read(CMD("propose")).match(re) || [];
  const execute = read(CMD("execute")).match(re) || [];
  assert.equal(propose.length, 1, "one copy in /akili-propose");
  assert.equal(execute.length, 2, "two copies in /akili-execute");
  assert.equal(execute[0], propose[0]);
  assert.equal(execute[1], propose[0]);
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

const topics = () => nestedLines(guardrails(), "- **Budget Tripwire:**");
function topic(name) {
  const found = topics().find((l) => l.startsWith(`  - **${name}.**`));
  assert.ok(found, `expected a nested line "  - **${name}.**" under the Budget Tripwire bullet`);
  return found;
}

test("FR-2 first line: the stop rule, the mandate sentence and the never-auto-approved sentence stay on the bullet's first line", () => {
  const b = tripwireBullet();
  assert.match(b, /\*\*stop and escalate to the user\*\*/);
  assert.match(b, /No mandate widens pre-approval:/);
  assert.match(b, /The tripwire is never logged `auto-approved`\./);
});

test("FR-2 first line: no surviving sentence says that any excess stops the run, or that rounds count verdicts", () => {
  const text = read(CMD("execute"));
  assert.doesNotMatch(text, /When actual execution exceeds it/);
  assert.doesNotMatch(text, /Review rounds count Reviewer verdicts/);
  assert.doesNotMatch(tripwireBullet(), /an overrun stops the run/);
  assert.match(tripwireBullet(), /not on every excess/);
});

test("FR-2 first line: the finalize-time comparison, the running-totals obligation and the reason both exist stay", () => {
  const b = tripwireBullet();
  assert.match(b, /at every task's Step 3 finalize/);
  assert.match(b, /writes the running totals \(tasks, authored lines, review rounds\) into that task's `execution\.md` entry/);
  assert.match(b, /never at the closing summary \(`changes\/routing-keyboard-select`/);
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

test("FR-1 Unclear file AND: a file that appears during the run is copied or generated only with its source path or generator command recorded", () => {
  const t = topic("Copied or generated during the run");
  assert.match(t, /counts as copied or generated only when its source path or generator command is recorded in the task's entry/);
  assert.match(t, /planned at specify time or appeared during the run/);
  assert.match(t, /otherwise it counts as authored/);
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
  const text = read(CMD("execute"));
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
  const protocol = section(read(CMD("execute")), "## Error Handling & Pivot Protocol");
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
