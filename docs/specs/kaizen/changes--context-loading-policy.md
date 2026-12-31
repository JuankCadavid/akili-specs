# Kaizen Entry — changes/context-loading-policy

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/context-loading-policy` |
| Date | 2026-12-29 |
| Branch | perf/full-loop-regression |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-29) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 2 of 2 | tasks.md, execution.md |
| Reviewer FAIL rework attempts | 2 (T1, T2) | execution.md |
| HALTs / FATAL_FAILs / Pivots | 0 / 0 / 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day findings | 11 rows in round 1, 1 severe in round 2 | judgment.md |
| Validation FAIL / WARN | 0 / 6 findings | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` / `REVIEW_SKIPPED` | 0 / 0 | execution.md |
| Escaped defects | 0 | validation-report.md |

## Lessons

- **KZ-changes--context-loading-policy-1 — A saving has to be counted with what it costs everywhere else.** (Methodology, High)
  - Root cause: the design counted the bytes one later UI task avoids. It did not count the new text's cost in every session that loads it, and the record sits in a file that three commands read whole. Two judges and two Reviewers did not ask.
  - Evidence: validation-report.md — F-1 and section 3.
  - Standardization: → P1 (upstream)
- **KZ-changes--context-loading-policy-2 — "The target exists" does not prove "the target holds the rule".** (Methodology, Medium)
  - Root cause: the test for the policy's owner column checked that each named heading exists, so rows that named a real but wrong section passed.
  - Evidence: execution.md — T2 attempt 1 (Reviewer FAIL).
  - Standardization: → P2 (upstream)

## Noted, not a lesson

- **A list of "every item" missed items three times** (judgment F2/J4, T1 attempt 1, T1 attempt 2). It ended when the text defined an item and said the list does not limit it.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, for a design that claims to save context, time or cost: give the saving and the added cost per session and per role, name every reader that loads the new text, and state the break-even point. |
| Severity | High |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `.claude/templates/tester.md`: a test for a pointer (link, owner, section name) also asserts that the target contains the rule it is cited for. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source changes/context-loading-policy. Recurrence: test lines estimated at 300, 554 shipped. |
| Severity | Low |
| Status | applied (2026-12-30) |
