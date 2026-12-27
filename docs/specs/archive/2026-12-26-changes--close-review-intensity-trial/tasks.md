# Tasks: Close the Review-Intensity Trial

| Field | Value |
|---|---|
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |
| `skip-eligible` tasks | none: T1 edits rules text that agents execute (override a) and states counts (override c) |
| PR strategy | one PR, about 65 lines |

## T1 — Record the closed trial

| Field | Value |
|---|---|
| Status | [x] |
| Size | S |
| Depends on | none |
| Requirements | FR-1, FR-2, FR-3 (every scenario, `BUT` and `AND` clause); NFR-1 |
| Design | DD-1, DD-2, DD-3 |
| Scope | `.claude/commands/akili-execute.md` (one list item), `CHANGELOG.md` (one bullet), `test/review-intensity-trial-closed.test.js` (new) |
| Verification | **1.** `node --test test/review-intensity-trial-closed.test.js` passes. **2.** `git diff --numstat 501dae9 -- .claude/commands/akili-execute.md` → `1 0`. **3.** `git diff --numstat 501dae9 -- CHANGELOG.md` → `1 0`, and the added line sits under `[Unreleased]` → `### Changed`. **4.** `npm test` with a scratch `HOME`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` |
| Falsifier | On a scratch copy: delete the list item → test 1 red; delete the changelog bullet → test 1 red; replace `not exercised` or `no escaped defect` in either → red; remove `remains a standing option` → red; move the list item out of the *Review intensity* block → red; remove the product-data statement from the bullet → red. Rename `[Unreleased]` to a version heading → stays green |
| Red run | Observed at `501dae9`: `grep -c "Standing option" .claude/commands/akili-execute.md` → 0; `grep -c "Review intensity trial is closed" CHANGELOG.md` → 0. Test red: `predicted — greenfield artifact (observed in T1)` |
| Disqualifier | A green test says nothing about whether the numbers are right. If a number in the bullet is not in `requirements.md` §4, stop |
| Consumers | `test/command-contracts.test.js`, `test/streamline-gates-reviews.test.js`, `test/pre-deploy-gate.test.js` and the other tests that read the command or the changelog; all run in `npm test` |
| Review | `full` — rules text plus counted claims |
| Done | Verification 1 to 4 run; the falsifier executed with its red output quoted in `execution.md`; Reviewer `PASS` |
| Skills | `cognitive-doc-design` |
