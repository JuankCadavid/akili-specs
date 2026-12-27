# Archive Summary: Design Template and Pre-Review Checks

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/design-template-and-pre-review-checks` |
| Branch | `feat/design-template-pre-review-checks` (local only, not pushed) |
| Range | `311dd48..d93a3c7`, plus the archive commit |
| Approval Mode | `pre-approved` (routine gates, 2026-12-27) |

## 2. Original Spec Path

`docs/specs/changes/design-template-and-pre-review-checks/`

## 3. Archive Date

2026-12-27

## 4. Final Status

**Delivered on the branch; not merged, not released.** Six tasks done. Validation: PASS, 0 FAIL, no open warning. **The effect on time and tokens is not measured:** FR-6's rerun is pending.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | A design states how overlapping results in one message area combine, what clears them, and what is never dropped |
| FR-2 | The task that builds the area lists automated checks for those overlaps before its first attempt |
| FR-3 | `/akili-execute` starts no Reviewer before the pre-review gate allows it; six ordered outcomes, `NOT GREEN` included |
| FR-4 | The attempt rules, *Review intensity* and the never-waived re-run are unchanged |
| FR-5 | Docs pages and CHANGELOG match the commands |
| FR-6 | Baseline, placeholders and a release guard. **The rerun and its criteria are pending** |

## 6. Files Changed

Nine files outside `docs/specs/`: `akili-specify.md`, `akili-execute.md` and `akili-constitution.md` under `.claude/commands/`; their three pages under `docs/commands/`; `docs/flow.md`; `CHANGELOG.md`; and the new `test/pre-review-gate.test.js`. Added lines: 43 authored, 231 test, 29 prose.

## 7. Test Evidence

3933 of 3933 tests, 0 skipped (baseline 3848). No product bug. Accepted gaps: `test-report.md` section 9.

## 8. Validation Summary

PASS. Five warnings were raised: W-1 was fixed by T6 with Juan Carlos's approval, W-2 to W-5 were gaps in the records and are corrected. The rollback that T3's HALT should have run stays recorded as a deviation.

## 9. Accepted Warnings Or Follow-Ups

| Follow-up | Owner | State |
|---|---|---|
| Benchmark rerun (same brief, models and approval mode), then replace the five `[TBD % after post-fix benchmark rerun]` slots in `CHANGELOG.md` | Juan Carlos, before the release | **Pending.** The target of at least 10% less execute time and tokens stays until the rerun confirms it. A release cut earlier removes the Benchmark paragraph; a test guards this |
| `akili-execute.md`: two sentences say nothing but a Reviewer `FAIL` or an Implementer-reported failure uses an attempt, while *Evidence Re-Run Never Waived* says a `MISMATCH` does too | Juan Carlos | Open, older than this spec |
| `docs/cli.md`, *Safety Rules*: says `update` does not overwrite without `--force`; it does | Juan Carlos | Open, older than this spec; fits `/akili-quick` |
| Another spec, `trim-commands-and-review-intensity`, also edits `akili-specify.md` | Whoever merges second | Expect a merge conflict |
| Advisories of the reviews: no check tied to "what is never dropped"; no owner when a later task adds a second source to an area; the sentence that opens Step 2 omits `NOT GREEN` | None assigned | Recorded in `execution.md` |

## 10. Historical Notes

- Origin: lesson KZ-changes--todo-app-1 of the bench run `arm-full-r1`. Its brief said the checks ran late; the log shows they ran before every review and covered no overlapping order. That is why FR-2 exists.
- T3 (docs pages) reached the three-attempt limit and passed on a fourth attempt that Juan Carlos authorized.

## 11. Diagrams

None.
