# Tasks: Overlapping-Message Rule And Pre-Review Check Gate

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)` |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-27 |
| Order | T1 → T2 → T3 → T4 → T5, one at a time (they share one test file) |
| Estimate | 50 authored, 230 test and 35 prose lines; one PR |
| `skip-eligible` | none: T1 to T3 edit rules or their docs, T4 states release figures, T5 is a walkthrough |

**Test file:** `test/pre-review-gate.test.js`, `node:test`, first line of the header `// @akili-spec changes/design-template-and-pre-review-checks`, reading the shipped files. Assertions are scoped to the section or line that holds the rule, never to the whole file.

**What these tests cannot prove:** that an agent follows the text. T5 is the substitute.

**Full suite:** `npm test` takes about two minutes. Run it once per task at the end, as `node --test --test-shard=1/2` and `--test-shard=2/2` at the same time.

## T1: `/akili-specify` — the overlap rule and its checks

- [x] **Status:** done · **Size:** S · **Depends on:** none
- **Requirements:** FR-1 (all scenarios), FR-2 (all clauses), NFR-1 to NFR-3
- **Design:** §4 (rows 1 to 3), §5.1, §5.2, DD-1, DD-2
- **Scope:** in `.claude/commands/akili-specify.md`: (1) one bullet in Step 2.2 *Guidelines* that opens "**Overlapping results in one message area.**"; (2) one bullet in Step 3.2 *Task quality rules*, naming the Step 2.2 rule and listing the four checks with "in both arrival orders"; (3) one *Verification Checklist* item. Create the test file with one test per clause. Nothing else in the command changes.
- **Verification:** `node --test test/pre-review-gate.test.js`; full suite; `git diff --check`
- **Falsifier:** delete the Step 2.2 bullet, then the Step 3.2 bullet: each deletion turns at least one test red
- **Red run:** baseline at `d092508`: `grep -c "Overlapping results in one message area"` = 0 and `grep -c "arrival orders"` = 0; the new tests fail on their assertions before the edit. The quoted red is `predicted — greenfield artifact (observed in T1)`, because the test file is new
- **Disqualifier:** a test that passes with its clause removed
- **Consumers:** none pins the edited text (`design.md` P-7); every test that reads the command runs in the full suite
- **Review:** full — it defines an obligation other agents execute
- **Done:** every FR-1 and FR-2 clause is in the text and in a test; both falsifiers observed red and quoted in `execution.md`
- **Skills:** `cognitive-doc-design`

## T2: `/akili-execute` — the pre-review gate

- [x] **Status:** done · **Size:** M · **Depends on:** T1
- **Requirements:** FR-3 (all scenarios), FR-4, NFR-1 to NFR-3
- **Design:** §4 (execute rows), §5.3, §5.4, DD-3 to DD-6
- **Scope:** seven sites in `.claude/commands/akili-execute.md`: the Step 2 loop line with its `NOT GREEN` exit; the Step 2.2 *verification command* bullet; the **Pre-review gate** block after *The evidence re-run* in Step 2.3, with the six ordered rows; the new numbered step 2, the spawn becoming step 3; the Reviewer brief line for the re-run's result; the Step 2.4 *Evidence Re-Run Never Waived* sentence; the `pre-review gate:` line of the log format. The *evidence re-run* paragraph, the *Review intensity* table and its overrides stay byte for byte. Tests for each clause, the row order, and those unchanged blocks.
- **Verification:** `node --test test/pre-review-gate.test.js test/streamline-gates-reviews.test.js test/review-intensity-trial-closed.test.js`; full suite; `git diff --check`
- **Falsifier:** (a) delete the gate block; (b) swap outcome rows 2 and 4; (c) remove "manual step" from rows 2 and 6: each turns a test red
- **Red run:** baseline at `d092508`: `grep -c "Pre-review gate"` = 0, `grep -c "NOT GREEN"` = 0; quoted red `predicted — greenfield artifact (observed in T2)`
- **Disqualifier:** a test that passes with its clause removed, or any changed line inside the three unchanged blocks
- **Consumers:** `test/streamline-gates-reviews.test.js`, `test/review-intensity-trial-closed.test.js`, `test/antigravity-grok-coverage.test.js`
- **Review:** full — it defines an obligation other agents execute
- **Done:** every FR-3 clause and all six rows are in the text; the unchanged blocks show no diff; falsifiers quoted
- **Skills:** `cognitive-doc-design`

## T3: Design template and documentation pages

- [x] **Status:** done · **Size:** S · **Depends on:** T1, T2
- **Requirements:** FR-1 (the template that Step 7 drafts), FR-5 (docs pages), NFR-2, NFR-3
- **Design:** §4 (constitution and docs rows), DD-2
- **Scope:** `.claude/commands/akili-constitution.md` Step 7 item 2 carries the rule's sentence ("how overlapping results combine, what clears them, and what is never dropped") in the frontend section and names `/akili-specify` Step 2.2 as its definition; `docs/commands/akili-constitution.md` and `docs/commands/akili-specify.md` follow; `docs/commands/akili-execute.md` *Per-task loop* and *Guardrails*, and `docs/flow.md` §6 *Loop* and the example session, show the gate, its `NOT GREEN` exit and no Reviewer before it. Tests for each file.
- **Verification:** `node --test test/pre-review-gate.test.js`; full suite; `git diff --check`
- **Falsifier:** remove the sentence from Step 7 item 2, then `NOT GREEN` from each docs page: each turns a test red
- **Red run:** baseline at `d092508`: `grep -c "never dropped" .claude/commands/akili-constitution.md` = 0; `grep -c "NOT GREEN"` = 0 in both docs files; quoted red `predicted — greenfield artifact (observed in T3)`
- **Disqualifier:** a docs sentence that says something the command does not
- **Consumers:** `test/flow-data.test.js`, `test/docs-overview-contract.test.js`, `test/ai-agent-references.test.js`, `test/diagram-design.test.js`
- **Review:** full — it edits an obligation and its public description
- **Done:** the five files agree with T1 and T2; falsifiers quoted
- **Skills:** `cognitive-doc-design`

## T4: CHANGELOG draft with the performance paragraph

- [x] **Status:** done · **Size:** S · **Depends on:** T3
- **Requirements:** FR-5 (CHANGELOG clauses), FR-6 (*Before the rerun* and the release guard), NFR-2
- **Design:** §4 (CHANGELOG row), §5.5, DD-7
- **Scope:** `CHANGELOG.md` *Unreleased* → *Changed*: the behavior change, the update step for an existing install, and the performance paragraph of §5.5 with one `[TBD % after post-fix benchmark rerun]` per metric. Tests: the baseline figures, the rerun conditions, the one-run caveat, and that no released section holds `[TBD`. The tests stay true after the rerun replaces the placeholders and after the release cut: they find the entry in the newest section that states it, and the paragraph's own tests apply only while the paragraph exists (FR-6 lets an early release remove it).
- **Verification:** `node --test test/pre-review-gate.test.js`; full suite; `npm run verify:cli`; `npm run pack:dry-run`; `git diff --check`
- **Falsifier:** (a) in a scratch copy, rename *Unreleased* to a version heading: the release guard goes red; (b) replace the placeholders with values in that copy: all tests stay green
- **Red run:** baseline at `d092508`: `grep -c "\[TBD" CHANGELOG.md` = 0; quoted red `predicted — greenfield artifact (observed in T4)`
- **Disqualifier:** a figure that differs from `progress.jsonl`, or any percentage stated as a result
- **Consumers:** the tests that read `CHANGELOG.md`, all in the full suite
- **Review:** checklist — release text and figures
- **Done:** figures match FR-6; no claim that the bench checks ran late and no promised number of attempts; both falsifiers quoted
- **Skills:** `cognitive-doc-design`

## T5: Walk the shipped text over T5 of the bench

- [x] **Status:** done · **Size:** S · **Depends on:** T4
- **Requirements:** defect class "a rule an agent reads differently than meant"; `proposal.md` §13
- **Design:** §5.1 to §5.3
- **Scope:** no file outside this spec folder changes. A reader who did not write the text applies the shipped rules, with their parenthetical examples stripped, to five cases and records each result in `execution.md`: (1) refresh over a result; (2) a slow result that ends before a later refresh; (3) a message whose text contains another's; (4) held out: a file upload and an autosave that both report to one toast; (5) held out: a suite that turns red because another Implementer is mid-edit.
- **Verification:** the walk itself. For cases 1 to 4 the text must name the planned check before attempt 1; for case 5 it must name the outcome row and say whether an attempt is used
- **Falsifier:** the same walk over the text at `d092508` finds no planned check for cases 1 to 4
- **Red run:** `n/a (no test gate)`
- **Disqualifier:** a result that rests on the example in parentheses, or on this file instead of the shipped text
- **Consumers:** none (no shared symbol changed)
- **Review:** checklist — a walkthrough is derived evidence
- **Done:** five results recorded with the sentence each one rests on
- **Skills:** none

## T6: A check reported as unable to run goes to the Leader first

- [x] **Status:** done · **Size:** S · **Depends on:** T5
- **Origin:** W-1 of `validation-report.md`; added with Juan Carlos's approval, 2026-12-27
- **Requirements:** FR-3 *Outcomes*, rows 3 and 4 (row 3 amended); FR-5 (docs pages); NFR-2
- **Design:** §5.3, *Outcomes*
- **Scope:** row 3 of the *Pre-review gate* table and the row 3 branch of the Step 2 loop in `.claude/commands/akili-execute.md`; the continuation case in `docs/commands/akili-execute.md`; `test/pre-review-gate.test.js`
- **Verification:** `node --test test/pre-review-gate.test.js`; full suite; `git diff --check`
- **Falsifier:** remove the clause from the table, the loop or the docs page: a test goes red each time
- **Red run:** the new assertions fail on the text at `57c891a`
- **Disqualifier:** a report with a missing result and no reason that no longer reaches row 3
- **Consumers:** none beyond the full suite
- **Review:** full — an ordered outcome table
- **Done:** table, loop, docs page and requirement agree; falsifiers quoted
- **Skills:** none

## Coverage

| Requirement | Owner |
|---|---|
| FR-1 Shared message area; No shared message area; Existing project | T1; the template half of the opening sentence: T3 |
| FR-2 every clause | T1 |
| FR-3 every scenario; FR-4 | T2 |
| FR-3 *Outcomes* row 3, as amended | T6 |
| FR-5 docs pages · CHANGELOG clauses | T3 · T4 |
| FR-6 Before the rerun; the release guard | T4 |
| FR-6 After the rerun; the criteria table | Juan Carlos, before the release; pending at `/akili-validate` |
| NFR-1 · NFR-2, NFR-3 | T1, T2 · T1 to T4 |
