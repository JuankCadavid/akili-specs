# Kaizen Entry — bugfix/full-loop-perf-round2

## Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round2` |
| Date | 2026-12-29 |
| Branch | perf/full-loop-regression |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-29) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 3 of 3 | tasks.md, execution.md |
| Reviewer FAIL rework attempts | 3 (one per task) | execution.md |
| HALTs / FATAL_FAILs / Pivots | 0 / 0 / 0 | execution.md |
| PRODUCT_BUGs | n/a, `/akili-test` not run | — |
| Judgment-day severe findings | 7 in round 1 (4 raised by both judges, severe for at least one; 3 by one judge); 0 in round 2 | judgment.md |
| Validation FAIL / WARN | 1 fixed / 5 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` / `REVIEW_SKIPPED` | 0 / 0 | execution.md |
| Escaped defects | 0 | validation-report.md |

## Lessons

- **KZ-bugfix--full-loop-perf-round2-1 — A red against the old text proves the text was missing, not that the test guards the rule.** (Methodology, High)
  - Root cause: the only falsifiers named in `tasks.md` were "restore the base files" and one inversion per task. Tests whose needle began after the verb, or that searched the whole file, passed both.
  - Evidence: execution.md — *Review, attempt 1* of T1, T2 and T3 (all FAIL for this); validation-report.md — section 4, 13 of 38 mutations green.
  - Standardization: → P1 (upstream)
- **KZ-bugfix--full-loop-perf-round2-2 — A rule that depends on an earlier attempt must be walked to the last attempt.** (Methodology, Medium)
  - Root cause: the skills limit read "the previous report". It was checked for attempt 2 only; at attempt 3 the previous report names no skill, so the limit expired. Two judges and the Leader missed it.
  - Evidence: execution.md — T2, *Review, attempt 1*, issue 1.
  - Standardization: → P2 (upstream)
- **KZ-bugfix--full-loop-perf-round2-3 — A closed list of excused lines cannot see a second edit to a line it already excuses.** (Product, Medium)
  - Root cause: `INTENDED_REWRITES` compares with an old frozen base, so once a line is listed any later trim of it stays green, and files outside the two commands have no list.
  - Evidence: validation-report.md — F-1 (21 of 33 rewritten lines had no recorded reason).
  - Standardization: → P3

## Noted, not a lesson

- **The Leader's own drafted text was the source of the T2 rule defect.** Drafting before the gate made the byte caps measurable, and it also meant that the same model wrote and reviewed the text (validation-report.md W-1).

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 3.2, for a task whose tests pin rules text: the `Falsifier` is one inversion or deletion per obligation, run in one script. "Restore the old text" alone is not a falsifier. A needle holds the condition, the verb and the negation, and is read from the section that owns the rule. |
| Severity | High |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, for a rule that reads something an earlier attempt produced: walk it at attempts 1, 2 and 3, and name who writes the value it reads. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P3

| Field | Value |
|---|---|
| Kind | standardization |
| Target | AGENTS.md |
| Edit | In *Verification*: "A spec that edits a line already in `INTENDED_REWRITES` adds its own reason to that entry, and lists every rewritten line of files outside the two trimmed commands in `execution.md`; the test cannot see either." |
| Severity | Medium |
| Status | applied (2026-12-30) |
