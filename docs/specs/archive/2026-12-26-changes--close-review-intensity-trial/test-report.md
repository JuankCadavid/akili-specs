# Test Report: Close the Review-Intensity Trial

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/close-review-intensity-trial` |
| Date | 2026-12-26 |
| Mode | Lite, one suite, run inline by the Leader (Opus 5.6; the Implementer ran on `sonnet`) |

## 2. Summary

**PASS.** 3847 of 3847 tests, 0 skipped (baseline 3845, plus 2 new), with a scratch `HOME`. No product bug. No test was added in this phase: T1's suite was checked against every clause.

## 3. Commands

| Command | Result |
|---|---|
| `node --test test/review-intensity-trial-closed.test.js` | 2 pass |
| `npm test` | 3847 pass, 0 fail, 0 skipped |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` | exit 0 |

Backend, frontend, integration and E2E suites: not applicable; the change is text and one contract test.

## 7. Coverage & Traceability

| Requirement | Clause | Evidence | Result |
|---|---|---|---|
| FR-1 | THEN: closed, standing option | test 1; red when the item is deleted, moved or reworded | Covered |
| FR-1 | BUT: no condition or override changed; byte-identical | `git diff --numstat 501dae9` → `1 0`: one line added, none removed | Covered |
| FR-1 | AND: not presented as proof of safety; scope named | test 1 (`AKILI-SPECS repository`, `says nothing about how safe a skip is`) and Reviewer reading | Covered |
| FR-2 | THEN: verdict, date, 55 specs, 3 claims, 0 skips, §4 data | test 2, including `52 of them` and `410 values` | Covered |
| FR-2 | AND: no product data | test 2; red when removed | Covered |
| FR-2 | BUT: not evidence of safety | test 2 and Reviewer reading | Covered |
| FR-2 | AND: 2.27.0 section unchanged | numstat `1 0`; the added line is under `[Unreleased]` → `### Changed` | Covered |
| FR-3 | THEN: survives a release cut | mutation: `[Unreleased]` renamed to `[9.9.9]` → green | Covered |
| NFR-1 | Every number is a §4 value | parser re-run; two judges and the Reviewer each re-derived the figures | Covered |

## 8. Remediation

None.

## 9. Accepted Gaps

The test does not freeze the predicate text, by design (DD-3). Byte identity is proved once, by the diff.
