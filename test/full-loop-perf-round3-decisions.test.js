// @akili-spec bugfix/full-loop-perf-round3
"use strict";

// One test per clause. Each reads only the line, row or section that owns the
// rule, and compares it whole, so a cut, moved or inverted sentence fails.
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
// The needles sit in the text in this order.
function inOrder(text, needles) {
  let from = 0;
  for (const n of needles) {
    const at = text.indexOf(n, from);
    assert.notEqual(at, -1, `missing or out of order: ${n}`);
    from = at + n.length;
  }
}

const phase8 = () => section(read(".claude", "commands", "akili-validate.md"), "Phase 8: Report to User");
const step11 = () => section(read(".claude", "commands", "akili-archive.md"), "Step 1.1: Decisions under `pre-approved`");
const standardize = () => section(read(".claude", "skills", "kaizen", "SKILL.md"), "3. Standardize (branch-gated HITL)");
const phaseLine = (opener, expected) => assert.equal(line(phase8(), opener), expected);
const stepLine = (opener, expected) => assert.equal(line(step11(), opener), expected);
const noQuestions = () => phaseLine("- **No closing questions.**", NOQ);
const commitRule = () => phaseLine("- **Commit.**", COMMIT);
const kaizenRule = () => assert.equal(line(standardize(), "**Under `pre-approved`**"), KAIZEN);

const NOQ =
  '- **No closing questions.** End with statements and the next command. Never ask whether to commit, fix a WARN, change a requirement or the design, or download a tool. A change that a WARN suggests is written as its follow-up, except the factual correction above. Only row 1 and a check that needs a person ask.';
const COMMIT =
  '- **Commit.** Commit the report, the fixes and their spec edits locally, on the current branch, with the `[SPEC:<spec-path>]` prefix. Stage only what this run changed, and never push. When a file mixes that with earlier uncommitted work, stage only this run\'s part, or leave the file out and name it. When a project rule or the user forbids commits on this branch, leave the changes uncommitted and say so in one line.';
const PERSON =
  '- **A check that needs a person** (the final look, the manual fold check) still asks.';
const ROW1 =
  '| 1 | A hard stop of `/akili-propose` Step 1 *Approval Mode* (a `PRODUCT_BUG` recorded in `test-report.md` included), a BLOCKED result, or a FAIL whose fix changes a requirement, a design decision or the scope, or needs something only the user can give | Stop and ask |';
const HANDOFF =
  '**Context checkpoint:** once this phase is approved (under `pre-approved`, at once) and every decision given in chat is written to its file, the next command needs nothing from this session, and a session that keeps this phase\'s context pays for it again on every call. Name the host\'s context reset before the next command: in Claude Code, `/clear`, then the command. On another host, name its equivalent only if confirmed. It is one line, never a pause: when the same session was asked to run the next phase too, go on.';
const INTRO =
  'The mode comes from the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal. Under `gated`, or with no row, skip this step. Otherwise decide these without asking, and log each in `archive-summary.md` as `auto-approved (pre-approved mode)`:';
const TESTREPORT =
  '| `test-report.md` is missing | Accepted when `validation-report.md` gives evidence for every requirement and has no open FAIL or BLOCKED result. Otherwise stop and ask |';
const WARNROW =
  '| WARN findings | Accepted as the validation report records them |';
const OWN =
  '| This spec\'s own lesson edits (Step 4.3) | On the apply-capable branch, applied by the `kaizen` skill\'s *Under `pre-approved`* rule. The mandate is the approval that this command asks for. Off that branch they stay pending, as always |';
const OTHERS =
  '| Pending items of other specs (Step 4.4) | Not applied and not asked about: give their count and highest severity in one line |';
const ARCOMMIT =
  '| Commit | After Step 5, commit the archive locally with the `[SPEC:<spec-path>]` prefix: the moved spec folder whole and the other files this run changed, never a push. When one of those other files also holds earlier uncommitted work, stage only this run\'s part, or leave it out and name it. Name any file of the folder that held uncommitted changes before this run. When a project rule or the user forbids commits on this branch, leave the changes uncommitted and say so in one line |';
const TOOLS =
  '| Optional tools, such as a CodeGraph index | Named in the report, not asked |';
const STOPS =
  'Everything else in Step 1 still stops: a missing required document or `validation-report.md`, an open FAIL, a required task that is not `[x]`, the pre-deploy gate, a wrong or unproved `no`, and a parent spec with open children.';
const KAIZEN =
  '**Under `pre-approved`** (the spec\'s `Approval Mode` row), on the apply-capable branch, no menu fires. The mandate is the approval for this spec\'s own items, and for no other. Apply all of them, whatever their severity: run Apply Mode over these items only, with no menu, and note `auto-approved (pre-approved mode)` in the entry file. Two different edits of one file are both applied when they do not contradict each other. The closing report names an upstream report as a file still to be sent. Leave an item `pending`, with its reason and without a question, when the probe cannot settle it, when it contradicts another edit of the same target, another spec\'s pending item included, or when it would remove or weaken a rule, a check, a review or an approval. The Branch Context gate is unchanged.';

// ---- /akili-validate

test(`${SPEC} 1a: a pre-approved validation ends with statements and asks no optional question`, () => {
  noQuestions();
  assert.ok(
    line(phase8(), "Generate a short").includes(
      "If issues exist, ask whether to fix all, fix critical only, or keep only the report. Under `pre-approved`, follow *Findings under `pre-approved`* instead of asking. Its *No closing questions* and *Commit* rules also apply when there are no findings.",
    ),
  );
  inOrder(phase8(), ["**Findings under `pre-approved`.**", "- **A default acceptance**", NOQ, COMMIT, PERSON]);
});

test(`${SPEC} 1b: a change a WARN suggests is written as its follow-up`, () => {
  noQuestions();
  assert.ok(NOQ.includes("change a requirement or the design, or download a tool. A change that a WARN suggests is written as its follow-up, except the factual correction above."));
});

test(`${SPEC} 1c: validate commits locally, only what the run changed, and never pushes`, () => {
  commitRule();
});

test(`${SPEC} 1d: a forbidden commit leaves the changes uncommitted and says so`, () => {
  commitRule();
  assert.ok(COMMIT.endsWith("When a project rule or the user forbids commits on this branch, leave the changes uncommitted and say so in one line."));
});

test(`${SPEC} 1e: row 1 and a check that needs a person still ask`, () => {
  noQuestions();
  assert.ok(NOQ.endsWith("Only row 1 and a check that needs a person ask."));
  phaseLine("| 1 |", ROW1);
  phaseLine("- **A check that needs a person**", PERSON);
});

test(`${SPEC} 3a: validate's closing report names the context reset after the archive command`, () => {
  phaseLine("**Context checkpoint:**", HANDOFF);
  inOrder(phase8(), ["/akili-archive $SPEC_PATH\n```\n\n**Context checkpoint:**", "**Findings under `pre-approved`.**"]);
});

test(`${SPEC} 3b: validate's handoff is one line, never a pause`, () => {
  phaseLine("**Context checkpoint:**", HANDOFF);
  assert.ok(HANDOFF.endsWith("It is one line, never a pause: when the same session was asked to run the next phase too, go on."));
});

// ---- /akili-archive and kaizen

test(`${SPEC} 2a: a missing test report is accepted only on a complete validation report, and logged`, () => {
  stepLine("The mode comes from", INTRO);
  stepLine("| `test-report.md` is missing", TESTREPORT);
  stepLine("| WARN findings", WARNROW);
  const archive = read(".claude", "commands", "akili-archive.md");
  inOrder(archive, ["### Step 1: Check Archive Readiness", "### Step 1.1: Decisions under", "### Step 2: Create Archive Summary"]);
});

test(`${SPEC} 2b: this spec's own lesson edits are applied without a menu after the probe`, () => {
  stepLine("| This spec's own lesson edits", OWN);
  kaizenRule();
  inOrder(standardize(), ["Recommend option 1 when", KAIZEN, "Standardize decides; Record writes."]);
  assert.match(read(".claude", "skills", "kaizen", "SKILL.md"), /^  version: "2\.2"$/m);
});

test(`${SPEC} 2b, 2e: Steps 4.3 and 4.4 hand the menu and the offer to Step 1.1`, () => {
  const archive = () => read(".claude", "commands", "akili-archive.md");
  const menu = line(section(archive(), "4.3 — Standardize (branch-gated HITL)"), "What happens to those proposals");
  inOrder(menu, ["applied in this pass (solo fast path). Under `pre-approved`, Step 1.1 applies this spec's own items without that menu. **Every edit outside"]);
  const offer = line(section(archive(), "4.4 — Record"), "**Apply-capable-branch runs offer the backlog.**");
  assert.ok(offer.endsWith('by name rather than the phrase "the default branch". Under `pre-approved`, Step 1.1 replaces the offer with a count.'));
});

const HOLD = "Leave an item `pending`, with its reason and without a question, when ";
const holds = (condition) => () => {
  kaizenRule();
  const sentence = KAIZEN.slice(KAIZEN.indexOf(HOLD));
  assert.ok(sentence.startsWith(HOLD) && sentence.includes(condition), `missing hold: ${condition}`);
};
test(`${SPEC} 2c: an edit the probe cannot settle stays pending`, holds("when the probe cannot settle it,"));
test(`${SPEC} 2c: an edit that contradicts another of the same target stays pending`, holds("when it contradicts another edit of the same target, another spec's pending item included,"));
test(`${SPEC} 2c: an edit that weakens a guard stays pending`, holds("or when it would remove or weaken a rule, a check, a review or an approval."));

test(`${SPEC} 2d: off the apply-capable branch nothing is applied`, () => {
  stepLine("| This spec's own lesson edits", OWN);
  kaizenRule();
  assert.ok(KAIZEN.startsWith("**Under `pre-approved`** (the spec's `Approval Mode` row), on the apply-capable branch, no menu fires."));
  assert.ok(KAIZEN.endsWith("The Branch Context gate is unchanged."));
});

test(`${SPEC} 2e: other specs' items are counted, never applied or asked about`, () => {
  stepLine("| Pending items of other specs", OTHERS);
  kaizenRule();
  assert.ok(KAIZEN.includes("The mandate is the approval for this spec's own items, and for no other."));
});

test(`${SPEC} 2f: archive commits the moved folder whole, names earlier uncommitted files, never pushes`, () => {
  stepLine("| Commit |", ARCOMMIT);
  stepLine("| Optional tools", TOOLS);
});

const stops = (item) => () => {
  stepLine("Everything else in Step 1", STOPS);
  assert.ok(STOPS.startsWith("Everything else in Step 1 still stops: "));
  assert.ok(STOPS.includes(item), `missing stop: ${item}`);
};
[
  "a missing required document or `validation-report.md`",
  "an open FAIL",
  "a required task that is not `[x]`",
  "the pre-deploy gate",
  "a wrong or unproved `no`",
  "a parent spec with open children",
].forEach((item) => test(`${SPEC} 2g: archive still stops for ${item}`, stops(item)));

test("@akili-spec changes/trim-loop-context FR-2d: archive's branch gate compares the checked-out branch, and doubt is a spec branch", () => {
  const archive = read(".claude", "commands", "akili-archive.md");
  const gate = line(archive, "**Branch gate — items 2, 3, and 4 only.**");
  assert.ok(gate.includes("by comparing the checked-out branch against the `kaizen` skill's **apply-capable predicate**"));
  assert.ok(gate.includes("the apply-capable branch is the `Integration Branch:` pin of the root guide loaded in Step 0 when it exists, else the default branch."));
  assert.ok(gate.endsWith("Any other outcome, an unresolved comparison included, counts as a **spec branch**."));
  const kaizen = read(".claude", "skills", "kaizen", "SKILL.md");
  assert.ok(kaizen.includes("`integration` when the current branch equals the integration pin from step 5; else `default` when it equals the default branch resolved in steps 2–4; else `spec`."));
});
