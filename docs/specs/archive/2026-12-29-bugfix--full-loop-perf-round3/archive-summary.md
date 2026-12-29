# Archive Summary: Full-loop performance, round 3

**Delivered, not measured. A pre-approved validate and archive ask no optional question, each phase names the reset that saves the most tokens, and UI work is self-checked before review. The gain needs a benchmark rerun.**

## 1. Document Control

| Field | Value |
|---|---|
| Branch | `perf/full-loop-regression` (local only: not pushed, no PR) |
| Base | `485be7f` |
| Approval Mode | `pre-approved` (JC, 2026-12-29) |

## 2. Original Spec Path

`docs/specs/bugfix/full-loop-perf-round3/`

## 3. Archive Date

2026-12-29

## 4. Final Status

3 of 3 tasks and fix batch V-1, each on attempt 1. Validation **PASS** with 5 open WARN.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1, FR-2 | Validate and archive decide the optional questions, apply this spec's own lesson edits on the apply-capable branch, and commit locally. Hard stops stay |
| FR-3 | Constitution, propose, execute and validate name the context reset before the next command; never a pause |
| FR-4 | Judges use few calls; what they may question is not narrowed |
| FR-5 | Interaction cases are short rows with an ID; the second click is listed |
| FR-6 | Eight-row self-check by the author before review; it replaces neither the re-run nor the Reviewer |

## 6. Files Changed

Five commands, `kaizen` 2.1, `judgment-day` 1.10, two References, nine docs pages, `AGENTS.md`, `CHANGELOG.md`, three new test files and one updated.

## 7. Test Evidence

See `execution.md`, *Final evidence*. `/akili-test` was not run, so there is no `test-report.md`: accepted, because validation gives evidence for every requirement with no open FAIL — auto-approved (pre-approved mode).

## 8. Validation Summary

See `validation-report.md`.

## 9. Accepted Warnings And Follow-Ups

The warnings are `accepted by default (pre-approved mode)`.

| Item | Owner | When |
|---|---|---|
| Rerun the full-loop benchmark, with `/clear` before each phase | JC | Before claiming any gain |
| W-2: phases in fresh subagents, if one session must run the whole loop | JC | A separate proposal |
| W-4: `/akili-test`, `/akili-resume` and `/akili-audit` have no `pre-approved` or handoff rule | JC | A separate proposal |
| W-5: 1 byte left in `akili-specify.md`, 2 in `akili-execute.md` | whoever edits next | Next edit |
| Advisories in `execution.md` | whoever edits next | Next edit of those files |
| 1 kaizen item waits for the apply phase on `dev` | JC | Next apply pass |

## 10. Historical Notes

Two facts differ from the brief. r1's logged specify cost (3.96M) is too low because its phase boundary was logged late; recounted, it is 5.99M. The extra r4 cost came from the inherited session and the judges' turns, not from the reference sections that specify read (about 15k tokens).

## 11. Diagrams

None.
