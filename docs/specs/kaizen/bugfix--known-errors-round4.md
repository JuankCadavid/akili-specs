# Kaizen Entry — bugfix/known-errors-round4

## Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/known-errors-round4` |
| Date | 2026-12-30 |
| Branch | perf/full-loop-round4 |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-30) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 5 of 5 | tasks.md |
| Reviewer FAIL rework attempts | 6 (T1, T2 twice, T3, T4, T5) | execution.md |
| HALTs / FATAL_FAILs / Pivots | 0 / 0 / 0 | execution.md |
| PRODUCT_BUGs | n/a, `/akili-test` not run | — |
| Judgment-day severe findings | 6, fixed without re-judgment | judgment.md |
| Validation findings | 1 FAIL, fixed; 2 WARN | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` / `REVIEW_SKIPPED` | 0 / 0 | execution.md |

## Lessons

- **KZ-bugfix--known-errors-round4-1 — When steps change order, check what each later step does to what an earlier one now leaves behind.** (Methodology, High)
  - Root cause: the design moved the HALT record before the restore and checked who waits for whom. Nobody ran the restore commands on a tree that already holds the record. Two judges and two reviews read the order as text.
  - Evidence: validation-report.md F-1; execution.md, *Validation fix F-1*.
  - Standardization: → P1 (upstream)
- **KZ-bugfix--known-errors-round4-2 — A rule about input forms is tested over the product of its sources, not one source at a time.** (Methodology, Medium)
  - Root cause: carriage returns can come from the patch and from `jq`. Each had its own test and no test had both, so attempt 2 closed one case and opened another.
  - Evidence: execution.md, T2 attempts 1 to 3.
  - Standardization: → P2 (upstream)

## Noted, not a lesson

- A status text gave a reason that was not checked ("no row could be retired"). The Reviewer caught it (T5 attempt 1).

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | In the `/akili-specify` rules for tasks that edit rules text: when steps change order, list for each later step what it deletes, reverts or overwrites, and run its commands on the state that the earlier steps now leave. A record written earlier must survive. |
| Severity | High |
| Status | pending |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | In *Falsifiability*: when a value can be altered by more than one source (file encoding, tool output, host), the cases are the product of the sources, with a count of wrong allows and wrong denials. |
| Severity | Medium |
| Status | pending |
