# Kaizen Entry — bugfix/full-loop-perf-round3

## Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round3` |
| Date | 2026-12-29 |
| Branch | perf/full-loop-regression |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-29) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 3 of 3 | tasks.md, execution.md |
| Reviewer FAIL rework attempts on tasks | 0 | execution.md |
| HALTs / FATAL_FAILs / Pivots | 0 / 0 / 0 | execution.md |
| PRODUCT_BUGs | n/a, `/akili-test` not run | — |
| Judgment-day severe findings | 1 in round 1 (both judges); 0 in the re-judgment | judgment.md |
| Validation findings | 0 FAIL and 7 WARN from the validator; the Leader treated 2 of the 7 as FAIL | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` / `REVIEW_SKIPPED` | 0 / 0 | execution.md |

## Lessons

- **KZ-bugfix--full-loop-perf-round3-1 — A new exception does not reach the old sentences that state the default.** (Methodology, Medium)
  - Root cause: the design put the `pre-approved` exceptions in new sections and swept only the places it edited. Older sentences of the same files still told the agent to fire a menu, offer Apply Mode, or add no extra probe. Tests read the new sections only, so they passed.
  - Evidence: validation-report.md — F-2 (archive 4.3 and 4.4) and F-3 (*Checks of a UI task*). Two judges and three Reviewers did not raise F-2; the T3 Reviewer raised F-3 as an advisory.
  - Standardization: → P1 (upstream)

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, for a design that adds an exception to a rule: search the owning file for every sentence that states the default (ask, offer, menu, never, only), list each hit in the design, and give each one the exception or the reason it needs none. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |
