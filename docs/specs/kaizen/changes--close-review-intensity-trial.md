# Kaizen Entry — changes/close-review-intensity-trial

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/close-review-intensity-trial` |
| Date | 2026-12-26 |
| Branch | chore/backlog-trial-archive-kaizen |
| Archive Run | 1 |
| Approval Mode | pre-approved |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 1 of 1 | tasks.md |
| Reviewer FAIL rework attempts | 1 (T1) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 0 | judgment.md |
| Validation FAIL / WARN | 0 / 0 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

No new lesson. Both signals repeat a root cause that already has an ID, so each is recorded below as a `digest-update`.

## Noted, not a lesson

- A mutation made with a greedy pattern left the file unchanged, and the test stayed green. A byte comparison before the run exposed it. Compare the mutated file with the original before reading the result.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add source changes/close-review-intensity-trial. Recurrence: an approved proposal counted one `skip-eligible` claim where there were three, because its search matched one written form of the `Review` field and specs use three. Before counting a field, list the forms it takes, and account for every file with no match. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--gate-falsifiability-2 |
| Edit | Add source changes/close-review-intensity-trial. Recurrence: T1 failed once because FR-2's statement asked for all the data of §4 while its scenario listed only part of it, and the Implementer followed the scenario. When a scenario lists items, make the list equal to the statement or call it a minimum. |
| Severity | Medium |
| Status | applied (2026-12-30) |
