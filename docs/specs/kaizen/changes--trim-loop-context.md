# Kaizen Entry — changes/trim-loop-context

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-loop-context` |
| Date | 2026-12-29 |
| Branch | perf/full-loop-regression |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-29) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 7 of 7, plus DD-8 | tasks.md, execution.md |
| Reviewer FAIL rework attempts | 6 (T1, T2, T4, T5, DD-8, T6 with T7) | execution.md |
| HALTs / FATAL_FAILs / Pivots | 0 / 0 / 0 | execution.md |
| PRODUCT_BUGs | n/a, `/akili-test` not run | — |
| Judgment-day severe findings | 4 in round 1; 1 in the re-judgment; 0 in round 2 | judgment.md |
| Validation findings | 2 FAIL, fixed; 1 WARN accepted | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` / `REVIEW_SKIPPED` | 0 / 0 | execution.md |

## Lessons

- **KZ-changes--trim-loop-context-1 — A rule moved behind a trigger is lost when the normal path never fires that trigger.** (Methodology, High)
  - Root cause: a move was judged by whether the text and a pointer still existed. Nobody asked, line by line, whether the normal run needs it. The ledger tool cannot see this.
  - Evidence: execution.md — T1 attempt 1 (plan-gated models and stale-entry duty behind the Fallback), DD-8 attempt 1 (*Privacy and consent*); validation-report.md — FR-3a (launcher privacy rules).
  - Standardization: → P1 (upstream)
- **KZ-changes--trim-loop-context-2 — A before and after measure flatters itself when the "before" is not tied to a loading rule.** (Methodology, Medium)
  - Root cause: the base was charged for a 20 KB file that no rule told two phases to read. The error hid that validate had grown by 5 %.
  - Evidence: execution.md — T6 attempt 1; design.md — *Base corrected in execution*.
  - Standardization: → P2 (upstream)

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | In the `/akili-specify` rules for tasks that edit rules text: for every line moved to a file read on a trigger, record whether the normal path needs it; if yes, it stays or its trigger is the normal path. The Reviewer checks that answer per moved line. |
| Severity | High |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | In the Premise Ledger rules: a baseline figure used to claim an improvement cites, for each part it counts, the rule or the record that puts it there, on both sides of the comparison. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |
