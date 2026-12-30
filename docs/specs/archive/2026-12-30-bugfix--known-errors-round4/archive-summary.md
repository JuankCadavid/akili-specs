# Archive Summary: Known errors, round 4

**Delivered: six known errors fixed with regression tests, one lost-test suspicion explained, and 76 pending kaizen items closed. Local only: not pushed, no PR.**

## Document Control

| Field | Value |
|---|---|
| Original Spec Path | `docs/specs/bugfix/known-errors-round4/` |
| Archive Date | 2026-12-30 |
| Branches | `perf/full-loop-round4` (base `0f2051d`) and `kaizen/apply-2026-12-30` |
| Approval Mode | `pre-approved` (JC, 2026-12-30) |
| Final Status | 5 of 5 tasks; validation **PASS** |

## Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | Every suggested command names the install that was checked |
| FR-2 | The tasks gate judges one normalized path per file, and each file of a patch by its own evidence |
| FR-3 | The design bridge follows the launcher's version rule and explains exit `127` |
| FR-4 | Broken links are repaired; a user's file is kept; a broken root folder stops with a message |
| FR-5 | `MISMATCH` is in every list of what uses up an attempt |
| FR-6 | The page and the help say what `update` does |
| FR-7 | The pending lessons are rules; the HALT asks before it restores and keeps its record |

## Test Evidence

Suite after the archive move: 4,439 of 4,439. No `test-report.md`: accepted, `auto-approved (pre-approved mode)`, because the validation report has evidence for every clause.

## Warnings And Follow-Ups

- **Merge order:** this branch first, or both together. The kaizen branch says that rules which live here are delivered.
- **Existing projects keep their old gate script** until they delete it and run `/akili-constitution` Step 8F again. Personas need `akili doctor --agents --fix`.
- CI on Windows has not run.
- Not fixed, reported: `akili update --dry-run` still runs the real package update.
- Advisories in `execution.md`, among them a HALT restore in a project that sits in a subfolder of its repository.
- 2 kaizen items of this spec await Apply Mode on `dev` (highest severity High).

## Decisions under `pre-approved`

WARN W-2 accepted; missing test report accepted; archive committed locally. No diagram, no guide edit on this branch. A CodeGraph re-index is recommended (`codegraph index`).
