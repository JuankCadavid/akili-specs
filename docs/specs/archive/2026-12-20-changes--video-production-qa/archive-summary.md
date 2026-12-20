# Archive Summary — changes/video-production-qa

**Outcome: delivered and validated (PASS after one remediation pass).**

The `video-production` skill grew from 3 files to 8, staying under the 40,000-byte cap: 37,176 B. The new parts are a delivery QA gate, a 25-item review checklist, delivery profiles, session memory and a reference teardown. HyperFrames is still the only engine. Every HyperFrames and `ffmpeg-skill` figure is marked `UNVERIFIED`. Nothing was installed or run on this Mac.

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/video-production-qa` |
| Type / Deliverable / AI Agent | Change / software / no |
| Depth | Standard |
| Approval Mode | pre-approved (Juan Carlos, 2026-12-20) |
| Branch | `JuankCadavid/video-production-qa` (local, unpushed) |
| Base → final commit | `a1cddc3` → `4b86b02` |

## 2. Original Spec Path

`docs/specs/changes/video-production-qa/`

## 3. Archive Date

2026-12-20

## 4. Final Status

| Phase | Result |
|---|---|
| Propose | approved (Option A: adopt the Designer proposal in our own words) |
| Specify | approved. Judgment-day ended **ESCALATED**, and Juan Carlos chose "fix residue, continue" |
| Execute | 11/11 tasks PASS. 8 tasks needed one rework, none needed a second. 0 HALT, 0 Pivot. One budget tripwire fired and was re-baselined by the owner |
| Test | PASS: 92/92 in the suite, 2892/2892 in the full run, 0 PRODUCT_BUG |
| Validate | PASS. The first pass failed on NFR-1 plus 3 WARN; all were remediated and re-checked against the source |

## 5. Requirements Delivered

FR-1 – FR-14 and NFR-1 – NFR-10 are all delivered. Clause-level coverage is 53 Coverage rows, each owned by a task (`tasks.md`). The traceability lives in `test-report.md` §4 and `validation-report.md` §6.

## 6. Files Changed Summary

The diff covers 18 files: +951/−41 lines, spec docs excluded.

| Area | Files |
|---|---|
| Skill (added) | `references/qa-gate.md`, `delivery-profiles.md`, `review-checklist.md`, `session-memory.md`, `reference-teardown.md` |
| Skill (modified) | `SKILL.md`, `references/acceptance-criteria.md`, `references/render-evidence.md` |
| Commands | `.claude/commands/akili-propose.md`, `.claude/commands/akili-resume.md`: one pointer each, plus their `docs/commands/` mirrors |
| Docs | `docs/skills/video-production.md`, `docs/skills/README.md`, `docs/overview.md`, `CHANGELOG.md` `[Unreleased]` (a minor note) |
| Tests | `test/video-production.test.js` (+52 clause tests and +7 hardened tests), `test/install-cursor.test.js` (`SKILL_FILE_EXPECTED` +5) |

## 7. Test Evidence Summary

- `node --test test/video-production.test.js` passes 92/92. That is 33 tests from before this spec, 52 added during execute, and 7 added by the Tester. Each of the 7 fails on a mutated copy.
- `npm test` passes 2892/2892.
- `npm run verify:cli`, `npm run pack:dry-run` (527 files) and `git diff --check` are all green.

## 8. Validation Summary

| Pass | Result |
|---|---|
| First | FAIL on NFR-1, own words. Five lines kept the Spanish source's list order or wording: the teardown's *Craft notes* and *To make ours*, and checklist items TL3, TL4 and WV1. There were also 3 WARN: the `qa-gate` Measurements row order, an FR-11 contrast wording that contradicted the requirement, and three wrong report counts |
| After remediation | PASS. The independent auditor re-checked against the source: NFR-1 is closed, with no new adjacency |

## 9. Accepted Warnings Or Follow-Ups

These advisories are recorded only; none became a task.

- **`inspired-by` wording:** it says "practices published by", which echoes the source.
- **`qa-gate.md` wording:** "the T6 reviewer" should read "tier-T6". The row 11 cell restates a gotcha without the marker.
- **Docs "Report" row:** it states the warnings rule for the whole gate, but `qa-gate.md` applies it to rows 1–3 only.
- **Catalog rows:** the "Loaded by" columns leave out `/akili-propose` and `/akili-resume`.
- **CHANGELOG bullet:** it does not mention the consent list, the local CLI route or the traceability changes.
- **Optional:** order `qa-gate.md` with liveness first.
- **Release:** pushing the branch, opening a PR into `dev`, and a minor release are all left to Juan Carlos.

## 10. Historical Notes

- **Calibration draft:** the skill was first drafted in the session scratchpad (36,694 B) to size the cap. Execute then rewrote each site per task, with an own-words check first.
- **Budget:** the tripwire fired after T4, at ~938 LOC against ~830. The test LOC ran about 13 lines per clause test, not 8. Juan Carlos re-baselined the budget to ≈ 1,000, and the final count is 992.
- **Review rounds:** 19 of the 22 budgeted. The `execution.md` correction is appended; earlier entries were left as written.
- **Source access:** the remediation Implementer could not read the source files (permission denied). The source check was done by the Opus auditor.

## 11. Diagrams

None. The design has no diagram slot, and the spec has no `diagrams/` folder.
