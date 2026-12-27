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
