# Archive Summary: Full-loop performance regression

**Delivered, not measured. The rules that made the second benchmark run repeat work are changed, and every review protection stays. The gain needs a benchmark rerun.**

## 1. Document Control

| Field | Value |
|---|---|
| Branch | `perf/full-loop-regression` (local only: not pushed, no PR) |
| Base | `9bb181c` |
| Approval Mode | `pre-approved` (JC, 2026-12-29) |

## 2. Original Spec Path

`docs/specs/bugfix/full-loop-performance-regression/`

## 3. Archive Date

2026-12-29

## 4. Final Status

3 of 3 tasks. Validation **WARN**: 0 FAIL, 5 WARN, 3 fixed.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | Setup and shell work goes with the first slice that needs it |
| FR-2 | Each falsifier, suite and re-run command runs once, with stated exceptions |
| FR-3 | *Established system* in `impeccable-bridge` 2.3; see W-2 for its limit |
| FR-4 | The whole Reviewer brief in the spawn message |
| FR-5 | Skip claims written as commands |
| FR-6 | Predicate, overrides, LITE, pre-deploy gate and personas unchanged |

## 6. Files Changed

Two commands, two References, two `impeccable-bridge` files, four docs pages, `CHANGELOG.md`, two new test files and four updated ones.

## 7. Test Evidence

4,178 of 4,178; 19 mutations caught; blind walkthrough 13 of 14, the last case underspecified.

## 8. Validation Summary

See `validation-report.md`.

## 9. Follow-Ups

| Item | Owner | When |
|---|---|---|
| Rerun the full-loop benchmark | JC | Before claiming any gain |
| W-2: have the first UI task or `/akili-constitution` record a craft-floor section, or accept the limit | JC | Next proposal |
| `akili-execute.md` has 1 byte left under its cap, `akili-specify.md` 17 | whoever edits next | Next edit |
| Advisories A-1 to A-17 | JC | With the next edit of those files |
| Kaizen items wait for the apply phase on `dev` | JC | Next apply pass |

## 10. Historical Notes

`9bb181c`, the base, is a cherry-pick of `dd2ab9f` from `JuankCadavid/bench-post-fix`. It carries the wording JC approved for the review overrides ("an API request or response"; "that this task did not modify"), which this branch lacked.
