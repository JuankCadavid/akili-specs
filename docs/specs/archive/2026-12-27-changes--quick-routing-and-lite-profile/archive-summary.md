# Archive Summary: Quick Routing And LITE Profile

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/quick-routing-and-lite-profile` |
| Branch | `feat/loop-performance-routing` (local only: not pushed, no PR) |
| Base | `8d74473`; reopened work from `a68b0c7` |
| Approval Mode | `pre-approved (JC, 2026-12-27)` |

## 2. Original Spec Path

`docs/specs/changes/quick-routing-and-lite-profile/`

## 3. Archive Date

2026-12-27

## 4. Final Status

**Delivered.** Six of six tasks. Validation: WARN, no FAIL. The performance gain is a target, not a measured result.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | One route rule: quick, LITE or the Standard flow, by size |
| FR-2 | The LITE gate, L1 to L8. Unclear deployment counts as deployed under `pre-approved` |
| FR-3 to FR-5 | LITE profile: one approval, one or two tasks, an independent Reviewer, reports written by `/akili-execute` |
| FR-6 | Escalation out of quick and LITE |
| FR-7 | Specs with no `Profile` row are unchanged, with two stated exceptions |
| FR-8 | LITE for small changes to live software; the 15 pre-deploy controls stay mandatory |
| NFR-4 | Not measured yet; see section 9 |

## 6. Files Changed

30 files outside `docs/specs/`. New: `software-architect/references/size-routing.md` and five `test/size-routing*.test.js` suites. Edited: five commands, `pre-deploy-gate.md`, `software-architect/SKILL.md`, `AGENTS.md`, `README.md`, `CHANGELOG.md`, 12 docs pages, `assets/flow/akili-flow.json` and `test/install-cursor.test.js`.

## 7. Test Evidence

3963 of 3963 tests. 30 of 30 held-out routing cases as expected. No live LITE run has been made.

## 8. Validation Summary

WARN. After the reopening, the first audit failed on stale spec text only; the text was corrected and re-checked.

## 9. Accepted Warnings Or Follow-Ups

| # | Follow-up | Owner |
|---|---|---|
| 1 | NFR-4: rerun the benchmark with LITE and fill the seven `[TBD % after post-fix benchmark rerun]` cells. **A test blocks the release until then** | Closed 2026-12-27: measured. 35.7 min and 13.83M tokens, 0 stops, 14/14; the four 75% targets were missed. Figures in `CHANGELOG.md` |
| 2 | Scenario 2c: when it is unclear whether the software is an AI agent, a `pre-approved` run still asks one question | Closed: JC confirmed the stop, 2026-12-27 |
| 3 | Risk with the last independent review waived: a wrong `Deployed Surface: no` could close as `WARN` | Closed: not accepted by JC, 2026-12-27. It is now a hard `FAIL` (`quick/lite-waived-review-wrong-label`) |
| 4 | Push, pull request into `dev` and release (minor) | JC |

Advisories are in `validation-report.md` section 7 and `test-report.md` section 9.

## 10. Historical Notes

- The Leader amended approved requirements in T1 without the Pivot stop; JC accepted the change later.
- JC reopened the spec after the first validation to add live software (T5, T6).

## 11. Diagrams

None.
