# Archive Summary: Full-loop performance, round 2

**Delivered, not measured. A UI spec now says which interaction cases it covers, its checks and its review follow that list, and a pre-approved validation asks nothing optional. The gain needs a benchmark rerun.**

## 1. Document Control

| Field | Value |
|---|---|
| Branch | `perf/full-loop-regression` (local only: not pushed, no PR) |
| Base | `94cc950` |
| Approval Mode | `pre-approved` (JC, 2026-12-29) |

## 2. Original Spec Path

`docs/specs/bugfix/full-loop-perf-round2/`

## 3. Archive Date

2026-12-29

## 4. Final Status

3 of 3 tasks. Validation **PASS** with 5 WARN; 1 FAIL found and fixed.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | A closed list of interaction cases and a floor; clauses are limited while written, never after their gate |
| FR-2 | Each flow and case checked once, no generated combinations by any role; a rework loads no applied skill again and leaves an earlier browser suite to the gate |
| FR-3 | One round of review; the list and the floor decide FAIL or `ADVISORY` |
| FR-4 | Pre-approved validation fixes FAIL, records WARN, skips the engine question and downloads nothing |
| FR-5 | Skip conditions, overrides, evidence re-run, ceiling, LITE rules, pre-deploy gate and personas unchanged |

## 6. Files Changed

Three commands, three References, `impeccable-bridge` 2.5, four docs pages, `CHANGELOG.md`, one new test file and four updated ones.

## 7. Test Evidence

4,250 of 4,250. `/akili-test` was outside the mandate, so there is no `test-report.md`; its absence is accepted under that mandate, and validation checked coverage directly.

## 8. Validation Summary

See `validation-report.md`.

## 9. Accepted Warnings And Follow-Ups

The warnings are `accepted by default (pre-approved mode)`.

| Item | Owner | When |
|---|---|---|
| Rerun the full-loop benchmark | JC | Before claiming any gain |
| W-1: one read of the rule text by a model other than Opus | JC | Before release |
| W-2: cost fields missing in `execution.md` | — | Recorded; next spec |
| W-4: 13 supporting sentences no test pins | whoever edits next | Next edit |
| W-5: the Step 2 pseudocode omits the `left to the gate` exception | whoever edits next | When bytes allow |
| `akili-specify.md` has no byte left under its cap, `akili-execute.md` 26 | whoever edits next | Next edit |
| Advisories in `execution.md` | JC | With the next edit of those files |
| 3 kaizen items wait for the apply phase on `dev` | JC | Next apply pass |

## 10. Historical Notes

Two facts in the brief differ from the r3 records: the 163,840 cases were the Leader's probe (the project's own test ran 7,680), and the T4 findings broke clauses as written, so the fix limits the clauses, not the Reviewer.

## 11. Diagrams

None.
