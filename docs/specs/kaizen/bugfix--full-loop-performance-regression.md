# Kaizen Entry — bugfix/full-loop-performance-regression

## Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Date | 2026-12-29 |
| Branch | perf/full-loop-regression |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-29) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 3 of 3, one reopened | tasks.md, execution.md |
| Reviewer FAIL rework attempts | 1 (T3) | execution.md |
| HALTs / FATAL_FAILs / Pivots | 0 / 0 / 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 4 confirmed by both judges, 3 by one; 1 more in round 2 | judgment.md |
| Validation FAIL / WARN | 0 / 5 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` / `REVIEW_SKIPPED` | 0 / 0 | execution.md |
| Escaped defects | 0 | validation-report.md |

## Lessons

- **KZ-bugfix--full-loop-performance-regression-1 — An exception to "always" has to be written where "always" is written.** (Methodology, Medium)
  - Root cause: the draft added *Established system* beside the build route, and the consumer search looked for the files being skipped, not for sentences that order the read. The bridge's own intro said "always read first". Two judges and the draft check missed it.
  - Evidence: execution.md — T3 attempt 1 (Reviewer FAIL); judgment.md, round 1, first row (the same class in *Covers*).
  - Standardization: → P1 (upstream)
- **KZ-bugfix--full-loop-performance-regression-2 — A check that edits the tree needs its clean-up step written down.** (Methodology, High)
  - Root cause: no text says to undo a falsifier's change; Implementers did it unasked, and a Reviewer saw the diff afterwards. The design gave a run to the Leader on the one path with no Reviewer after it, and stated its outcomes but not the restore.
  - Evidence: validation-report.md — W-1.
  - Standardization: → P2 (upstream)

## Noted, not a lesson

- **A runner's total has to match before it is trusted.** The faster suite script first found 4,121 of 4,129 tests: it missed six JavaScript and two TypeScript fixtures that `node --test` also counts.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, for a design that adds an exception to a rule: search the skill, the commands and the docs for every sentence that states the rule with "always", "never", "every" or "first", and put the exception, or a pointer to it, in each one. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, when a design adds a check or gives one to another role: state its set-up, run, outcomes, record and restore steps, and name who sees the diff after it. |
| Severity | High |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source bugfix/full-loop-performance-regression. Recurrence: test lines estimated at 200, 460 shipped. |
| Severity | Low |
| Status | applied (2026-12-30) |
