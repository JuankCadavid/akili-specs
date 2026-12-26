# Archive Summary: OpenDesign as a Third Design Alternative

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/open-design-alternative` |
| Branch | `feat/open-design-alternative` (local only: not pushed, no PR) |
| Base | `5ba88e3` |
| Approval Mode | `pre-approved (the user, 2026-12-26)` |

## 2. Original Spec Path

`docs/specs/changes/open-design-alternative/`

## 3. Archive Date

2026-12-26

## 4. Final Status

**Delivered.** Three tasks. Validation: PASS, nothing open.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | One reference compares the three design tools and holds the selection rule |
| FR-2 to FR-4 | Propose offers OpenDesign; specify and validate read `mockup/opendesign/`; the constitution names it on request |
| FR-5, FR-6 | The `open-design` skill, registered on every install target (46 skills) |
| FR-7 | Docs pages and `CHANGELOG.md` `[Unreleased]` |

## 6. Files Changed

New: `.claude/skills/open-design/` (3 files), `impeccable-bridge/references/design-tools.md`, `docs/skills/open-design.md`, `test/open-design.test.js`, `test/open-design-coverage.test.js`. Edited: four commands and three of their pages, the bridge skill and its routing reference, the panel skill catalog, inventories, counts and existing tests. Added lines: 284 authored, 950 test, 61 prose.

## 7. Test Evidence

3518 of 3518 tests, 0 skipped. 97 tests belong to this spec, and they also pass on Node 18.

## 8. Validation Summary

PASS. The first pass found seven points; six were fixed, one was withdrawn in part.

## 9. Accepted Warnings Or Follow-Ups

- No live OpenDesign generation was run. A live walk of `/akili-propose` closes this gap.
- Three wording advisories in `validation-report.md` §7.
- The Windows CI jobs run when a pull request is opened.
- Push, pull request into `dev` and release (minor) are the user's actions.

## 10. Historical Notes

Three severe design-review findings were fixed without a pause; `judgment.md` records this as a deviation.

## 11. Diagrams

None.
