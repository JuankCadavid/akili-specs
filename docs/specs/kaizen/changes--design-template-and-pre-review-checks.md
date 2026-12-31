# Kaizen Entry — changes/design-template-and-pre-review-checks

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Date | 2026-12-27 |
| Branch | feat/design-template-pre-review-checks |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 6 of 6 (T6 added after validation, user-approved) | tasks.md |
| Reviewer FAIL rework attempts | 4 (T3 x3, T5 x1) | execution.md |
| HALTs / FATAL_FAILs | 1 (T3) / 0 | execution.md — ## HALT: T3 |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 3 confirmed by both judges (JD-1, JD-2, R1-1), all fixed; others were severe for one judge only | judgment.md |
| Validation FAIL / WARN | 0 / 5, all closed | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--design-template-and-pre-review-checks-1 — A docs page that restates an ordered outcome table in prose loses a condition on each rewrite.** (Methodology, High)
  - Root cause: T3 asked two docs pages to describe the gate's outcomes. The command decides by row order plus limits; each prose version dropped one of them (the valid run, the `Disqualifier`, the differing result). A pointer to the one definition closed it at once.
  - Evidence: execution.md — T3, attempts 1 to 3, and `## HALT: T3`.
  - Standardization: → P1
- **KZ-changes--design-template-and-pre-review-checks-2 — The HALT step rolls the work back before the user has chosen what to do with it.** (Methodology, Medium)
  - Root cause: `/akili-execute` Step 4 restores the tree first and asks afterwards. "One more attempt" and "accept with a waiver" both need the edits that the restore deletes, so the Leader skipped the restore, and with it the HALT block of the same step.
  - Evidence: execution.md — `## HALT: T3`, *Tree state*; validation-report.md — W-2.
  - Standardization: → P2

## Noted, not a lesson

- `spawns:` lines were missing for three tasks and the HALT block was written late: the Leader wrote entries from memory instead of from the log format (validation-report.md — W-2, W-3).
- In T2 the Leader started the Reviewer in the same step as the re-run, against the rule that task was adding; the later tasks waited (execution.md — T2).
- An unrelated `doctor` test failed once under heavy machine load; its tool probe has a 5-second limit (execution.md — T3, attempt 2).
- The brief blamed late checks; the bench log showed they ran on time. Checking the claim at its source changed the scope (requirements.md FR-2).

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 3.2: when a docs page must mention an outcome table whose rows are ordered, the task has the page point to the table and state only what each outcome costs; it never restates the conditions in prose. |
| Severity | High |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-execute` Step 4: write the `## HALT` block and ask the user first, with the task's edits left uncommitted; run the restore only when the answer is to stop or start over, never before "one more attempt" or a waiver. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-004 |
| Edit | Add source changes/design-template-and-pre-review-checks. Recurrence in an ordered table: the loop tested its branches in another order than the table (T2), and "lacks a result" caught reports that said a check could not run, found only at validation (W-1, T6). Walk each input, combinations included, over every place that states the order. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--gate-falsifiability-2 |
| Edit | Add source changes/design-template-and-pre-review-checks. Recurrence: requirement clauses missing from the design in both judgment rounds (JD-2, R2-1), before any code. |
| Severity | Medium |
| Status | applied (2026-12-30) |
