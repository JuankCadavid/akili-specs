# Execution: Overlapping-Message Rule And Pre-Review Check Gate

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)` |
| Base commit | `64bce1d` (before the first task) |
| Personas | `.agents/` copied from the main checkout and fixed with `akili doctor --agents --fix --allow-branch` before the first spawn |
| Models | Implementer `sonnet`, Reviewer `opus`, no Step 8E wrappers (persona prompts) |

## Task Execution History

### T1: `/akili-specify` — the overlap rule and its checks

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 1 |
| Requirements | FR-1 (all but the template half, T3), FR-2, NFR-1 to NFR-3 |

- **Files:** `.claude/commands/akili-specify.md` (+3), `test/pre-review-gate.test.js` (new, 76 lines)
- **Red run**, tests before the edit: 20 of 20 fail, `error: expected one line starting: - **Overlapping results in one message area.**`
- **Implementer verification:** focused 20 pass; full suite 3868 pass (2216 + 1652), 0 fail; `git diff --check` clean
- **Evidence re-run (Leader, inline):** VERIFIED, same counts
- **Falsifiers**, run by the Implementer and again by the Leader: Step 2.2 bullet deleted, 9 fail; Step 3.2 bullet deleted, 10 fail; file restored
- **Reviewer:** PASS. "Every FR-1 and FR-2 clause that T1 owns is in the shipped text and has a test scoped to its line."
- **ADVISORY:** (Reliability) the text does not say who owns the checks when a later task adds a second source to an area; T5 may note how a reader resolves it. (Readability) the definition of a message area has no test.
- spawns: implementer 10 calls, 102882 tokens, ended complete; reviewer 8 calls, 104838 tokens, ended complete
- **Budget:** tasks 1 of 5; authored 3 of 50; test 76 of 230; prose 0 of 35; review rounds 1 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

### T2: `/akili-execute` — the pre-review gate

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 1 |
| Requirements | FR-3, FR-4, NFR-1 to NFR-3 |

- **Files:** `.claude/commands/akili-execute.md` (seven sites), `test/pre-review-gate.test.js` (extended, now 145 lines)
- **Red run**, tests before the edit: 24 of 45 fail, for example `FR-3 runs on: every completion report, never a checkpoint` with `error: 'missing: **Pre-review gate.** .. **Checkpoint report.**'`
- **Implementer verification:** three focused files 156 pass; full suite 3894 pass (2216 + 1678), 0 fail; `git diff --check` clean
- pre-review gate: VERIFIED
- **Evidence re-run (Leader, inline):** same counts. The *Review intensity*, *Overrides* and evidence re-run blocks are identical to `c068e41`
- **Falsifiers**, run by the Implementer and again by the Leader: gate block deleted, 17 fail; rows 2 and 4 swapped, 1 fails (`rows are in order and the first match decides`); "manual step" removed from rows 2 and 6, 2 fail; file restored each time
- **continuations:** 1 (branch order of the loop). The Leader found before the review that the loop tested the owed item before `MISMATCH`, against the outcome table. The new order test was red on the old order: `error: 'order: 477,150,313,516,671'`
- **Reviewer:** PASS. "Every FR-3 clause and all six outcome rows are in the shipped text, term by term and in order."
- **Issue encountered:** the Leader launched the Reviewer in the same step as the second re-run, so it did not wait for the result, and a falsifier changed the audited file for a few seconds. The Reviewer was told, read the settled file again, and based its verdict only on that reading. Later tasks launch the Reviewer after the re-run has returned.
- **ADVISORY:** (Readability) the sentence that opens Step 2 does not list the `NOT GREEN` exit, nor the older blocker exit; the loop comment "re-run always" sits beside row 1's "no re-run is needed"; step 2 says "until the gate is green", while row 5 has nothing to be green. (Reliability) the FR-4 test pins the structure of the unchanged blocks, not their wording.
- spawns: implementer 14 calls, 119294 tokens, ended complete; reviewer 16 calls, 139081 tokens, ended complete
- **Budget:** tasks 2 of 5; authored 42 of 50; test 145 of 230; prose 0 of 35; review rounds 2 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

### T3: design template and documentation pages

| Field | Value |
|---|---|
| Final status | PASS, after a HALT and a user-authorized 4th attempt |
| Date | 2026-12-27 |
| Attempts | 4 (3, then 1 authorized by the user) |
| Requirements | FR-1, FR-2, FR-3, FR-5, NFR-2, NFR-3 |

- **Files:** `.claude/commands/akili-constitution.md`, `docs/commands/akili-constitution.md`, `docs/commands/akili-specify.md`, `docs/commands/akili-execute.md`, `docs/flow.md`, `test/pre-review-gate.test.js`
- **Attempt 1:** pre-review gate: VERIFIED (3900 pass, 0 fail). Reviewer FAIL, 2 issues: the rework line in `docs/flow.md` ignored a FAIL with no Reviewer; both `MISMATCH` sentences omitted the valid-run condition.
- **Attempt 2:** pre-review gate: VERIFIED (3907 pass, 0 fail). Reviewer FAIL, 1 issue: with "the first case that matches decides", a red check whose `Disqualifier` holds still reached `MISMATCH` on both pages.
  - Spoiled run, recorded and run again: the Leader's first re-run had 1 failure of 3907 in `test/install-grokbot-edge.test.js`, where `doctor` reported `playwright-cli` as found in one call and not found in the other. Probable cause, not proven: the probe's 5-second limit (`bin/akili.js:2324`) under a load average of 25 to 35; the tool answers in 0.2 s when run alone. T3 touches neither file. The second run used `--test-concurrency=4`.
- **Attempt 3:** pre-review gate: VERIFIED (3908 pass, 0 fail; four falsifiers red). Reviewer FAIL, 2 issues:
  1. `docs/flow.md:587` sends an incomplete report to a continuation unless there is a valid red. It does not exclude a valid result that differs from the report, nor a failure the Implementer reported; the command sends both to FAIL. Line 588 omits the second exclusion too.
  2. The execute-page test at `test/pre-review-gate.test.js:155` searches the whole page, against the scoping rule in `tasks.md`.
- **Closed, per the third Reviewer:** the issues of attempts 1 and 2. The execute page gives the command's outcome for every case walked; Step 7, the constitution page and the specify page conform.
- **Pattern:** the three rounds share one cause. The docs pages restate an ordered table in prose, and each rewrite lost one condition of the order. The Leader's brief for attempt 3 asked for self-contained lines in `docs/flow.md`, which produced the last gap.
- **ADVISORY:** (Reliability) six execute-page texts can be deleted with the new tests still green. (Readability) the execute page's gate guardrail does not name Step 2.3 *Pre-review gate* as its definition.
- **Budget:** review rounds 5 of 10
- **User decision on the HALT (2026-12-27):** "One more attempt (Recommended)": `docs/flow.md` stops restating the outcomes and points to the command's table; the test is scoped to its section.
- **Attempt 4:** red run on the attempt-3 wording, 4 of 62 fail, for example `error: 'missing: \`/akili-execute\` Step 2.3, *Pre-review gate*'`.
- pre-review gate: VERIFIED
- **Evidence re-run (Leader, inline):** full suite 3910 pass (2216 + 1694), 0 fail, 0 skipped; `git diff --check` clean.
- **Falsifiers (scratch copy):** pointer removed from flow, continuation cost changed in flow, "no attempt used" removed from the execute page, rule sentence removed from Step 7: one test red each.
- **Reviewer:** PASS. "Both issues from the third review are closed, and I found no docs sentence that contradicts its command."
- **ADVISORY (attempt 4):** (Readability) the flow cost line omits that the Leader first tests the assumption, and its outcome list omits the case with no automated check. (Reliability) five execute-page texts have no test of their own.
- **Budget:** tasks 3 of 5; authored 43 of 50; test 177 of 230; prose 22 of 35; review rounds 6 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

### T4: CHANGELOG draft with the performance paragraph

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 1 |
| Requirements | FR-5 (CHANGELOG clauses), FR-6, NFR-2 |

- **Files:** `CHANGELOG.md` (+7), `test/pre-review-gate.test.js` (now 205 lines)
- **Red run:** before the entry, 2 of 66 fail with `'missing the CHANGELOG entry'`; before the stops placeholder, `FR-6 changelog: baseline, conditions and caveat` fails on the missing slot
- pre-review gate: VERIFIED
- **Evidence re-run (Leader, inline):** full suite 3914 pass (2216 + 1698), 0 fail, 0 skipped; `verify:cli` and `pack:dry-run` exit 0; `git diff --check` clean
- **Falsifiers (scratch copy):** *Unreleased* renamed to a version, only the release guard is red; placeholders replaced by values, green, also in a released section; paragraph removed, green; one wrong figure, red; update step removed, red
- **Figures:** recomputed from `progress.jsonl` by the Implementer and the Reviewer; all match FR-6. The rerun must measure the full loop the same way, from first start to last end: the phases' `wall_sec` values add up to 110.5 min
- **continuations:** 1. The Leader's brief called the stops a plain count, while design §5.5 gives them a placeholder; corrected before the review
- **Reviewer (checklist):** PASS. "The entry matches FR-5, FR-6, §5.5, DD-7 and the shipped commands, and its figures recompute from source."
- **Outside this spec, not changed:** `docs/cli.md:536` says `update` does not overwrite without `--force`; the code always forces
- **Budget:** tasks 4 of 5; authored 43 of 50; test 205 of 230; prose 29 of 35; review rounds 7 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

### T5: walk the shipped text over T5 of the bench

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 2 |
| Requirements | Defect class "a rule an agent reads differently than meant"; `proposal.md` §13 |

- **Files:** none outside this spec folder
- **Method:** two fresh readers (`sonnet`), neither of which wrote the text, got the same prompt and one file each: `/akili-specify` Steps 2.2 and 3.2 and `/akili-execute` Step 2.3, with every parenthetical removed. Reader 1 had the text at `ad29e05`, reader 2 the text at `d092508`. Neither was told that another version existed or which result was expected, and both were told that "the text requires nothing here" is a normal answer.

The table shows the planned checks (cases 1 to 4) and the outcome (case 5).

| Case | Shipped text (reader 1) | Text at `d092508` (reader 2) |
|---|---|---|
| 1. Refresh over a result | Save and refresh, each held back in turn, both arrival orders; same result twice; containment, with synthetic messages (guessed); clearing | "The text requires nothing here" |
| 2. A slow result ends before a later refresh | The order of the case is check 1, the reverse is check 2; duplicate, containment (guessed messages) and clearing | "The text requires nothing here" |
| 3. One message's text inside another's | A pair that really contains the other, in both orders | "The text requires nothing here" |
| 4. Held out: upload and autosave in one toast | Each held back in turn, both orders; each result twice; containment (guessed messages); clearing | "The text requires nothing here" |
| 5. Held out: suite red from another Implementer's edit | Not a valid run: record the cause and run again with no other agent editing. No attempt used (inferred), no Reviewer yet | `MISMATCH`, one attempt used; no sentence says to wait and run again. Chosen over a competing sentence, below |

- **Design half, shipped text:** in all four cases the design states how the results combine, what clears them, and what is never dropped.
- **Design half, `d092508`:** nothing on order, overwriting or combining. For cases 1, 2 and 4 reader 2 said a conditional Premise Ledger row (`shared-state`) may apply when the design changes an existing shared status line or toast; for case 3, nothing.
- **Case 5 at `d092508`:** reader 2 found a competing sentence, "An inconclusive verification is a legitimate outcome and must be reportable as one", and followed the re-run rule, because that sentence belongs to the task-writing rules.
- **Inferred or guessed by reader 1:** that the checks are planned before attempt 1 ("not stated in so many words", taken from the rule being part of task writing); that no attempt is used in case 5; waiting for the other Implementer rather than stopping it, since the text says only "no other agent editing"; synthetic messages for the containment check in cases 1, 2 and 4.
- **Sentences the shipped results rest on:**
  - Cases 1 to 4: "each pair of sources that can overlap, in both arrival orders; the same result twice; a message whose text contains another message's text; and what clears the area" and "One result is held back so that the overlap is real." For the design: "how overlapping results combine, what clears them, and what is never dropped".
  - Planned before attempt 1: "the Verification of the task that builds or changes the area lists automated checks for", in Step 3.2, which runs before execution; and "None of these checks is left for a later task or for the Reviewer to find."
  - Case 5: "A run spoiled by something other than the change is not a valid run. Record its cause and run it again with the leftover data gone and no other agent editing". No attempt is used because row 2 applies only "In a valid run"; the reader marked this step as inferred.
- **Falsifier:** met. Over the text at `d092508` no planned check is named for cases 1 to 4. It concerns the checks only, not the conditional ledger row.
- **Wording of case 3:** the prompt used "Task 1 deleted" and "Task 11 deleted", which do not contain one another. Reader 1 noticed and asked for a pair that does. The check itself was named either way.
- **Limit of this evidence:** one reader per version, on text extracts. It shows that the rule is read as meant, not that a run gets faster; FR-6's rerun measures that.
- **ADVISORY (from reader 1):** no check in the list names "what is never dropped", so the reader folded it into the arrival-order assertions; the text does not say how to show that a red came from another agent's edit, nor what to do if the tree never becomes quiet; and it does not say whether stacked toasts are one message area.
- **ADVISORY (from T1's review):** the text does not name the owner of the checks when a later task adds a second source to an existing area.
- **Attempt 1, Reviewer (checklist): FAIL,** 2 issues in this entry, none in the walk or the shipped text: reader 2's answers on the design and the case 5 tension were left out, and three inferences of reader 1 were not marked. The Reviewer walked the five cases itself with the same results. Attempt 2 corrects the entry; the walk was not repeated.
- **Attempt 2, same Reviewer:** PASS. "Both attempt 1 issues are fixed in the entry on disk, and I found no new misstatement."
- pre-review gate: no automated check in this task; the manual walk passed, so a Reviewer was owed (row 5)
- **Budget:** tasks 5 of 5; authored 43 of 50; test 205 of 230; prose 29 of 35; copied 0; review rounds 9 of 10

## Execution summary

| Task | Result | Attempts | Commit |
|---|---|---|---|
| T1 `/akili-specify` rules | PASS | 1 | `c068e41` |
| T2 pre-review gate in `/akili-execute` | PASS | 1 | `d3e59cb` |
| T3 design template and docs pages | PASS | 4, the last one authorized by the user after a HALT | `539df7d` |
| T4 CHANGELOG draft | PASS | 1 | `ad29e05` |
| T5 walkthrough | PASS | 2 | this commit |

- **Pending, owned by Juan Carlos before the release:** the benchmark rerun of FR-6 and the final edit of the CHANGELOG paragraph.
- **For the retrospective:** T3 needed four attempts because docs pages restated an ordered table in prose; a pointer to the one definition ended it.
