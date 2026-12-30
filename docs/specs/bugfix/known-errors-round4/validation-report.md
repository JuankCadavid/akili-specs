# Validation Report — Known errors, round 4

**PASS. All eight points of the brief have an answer. One FAIL was found and fixed (F-1). Windows itself is checked only by CI, which has not run.**

## Document Control

| Field | Value |
|---|---|
| Date | 2026-12-30 |
| Validator | `opus`, independent; Implementers `sonnet` |
| Code | `2d9672f` plus the F-1 fix; base `0f2051d` |
| Approval Mode | pre-approved |

## Summary

| Point of the brief | Result |
|---|---|
| 1 `--local` hint | Fixed, four places; tests |
| 2 Path rule of the tasks gate | Fixed; tests |
| 3 Bridge: version, exit `127`, roots | Fixed (2.7); tests |
| 4 Broken link in `doctor --fix` | Fixed, `install` and `update` too; tests |
| 5 `MISMATCH` | The contradiction was already gone (`f73c50d`). One list still left it out: fixed; test |
| 6 `update --force` text | Fixed in the page and the help; test |
| 7 Pending kaizen lessons | 76 open items closed: rules here, guides and digest on `kaizen/apply-2026-12-30` |
| 8 4,332 against 4,331 tests | No test lost or flaky. A private helper counted one empty job as a test. Nothing to fix |

## Task Completion

T1 to T5 done, each with a Reviewer `PASS`: attempt 2, 3, 2, 2, 2. No HALT.

## File Existence

The files of the design exist. Not foreseen there: `test/impeccable-bridge.test.js`, `test/tasks-gate.test.js` and `test/trim-commands-gaps.test.js`, each for text or rows that the fix replaces.

## Build Integrity

`verify:cli`, `pack:dry-run`, `git diff --check` and `install --tool all --dry-run` pass. `doctor --tool all` exits 1 here and on the base, because the installed copy on this machine is older.

## Requirement Coverage

| Clause | Result | Evidence |
|---|---|---|
| 1a to 1e | PASS | `known-errors-round4-cli`, real CLI runs |
| 2a to 2e | PASS | `known-errors-round4-gate`; no old denial became an allow in the replays |
| 3a to 3e | PASS | `known-errors-round4-docs`; compared with both launchers |
| 4a to 4e | PASS | `known-errors-round4-cli`; 252 real cells against the base |
| 5a | PASS | One test over five files |
| 6a, 6b | PASS | Page, help and `runUpdate` agree |
| 7a, 7b | PASS | One test per rule; old default sentences updated |
| 7c | PASS after F-1 | Order, stop and record tested in scratch repositories |
| 7d | PASS | T5 record in `execution.md` |
| NFR-1 | PASS | Specify phase 157,442 bytes, ceiling 157,650; no ceiling raised |
| NFR-2, NFR-3 | PASS | Protected files unchanged; three gate rows became stricter; none weaker |
| NFR-4 | PASS here | CRLF checkout simulated. Windows legs: CI |

`Deployed Surface: no`, valid. No pre-deploy gate.

## Linting & Code Quality

Advisories are listed in `execution.md`. None gates.

## Design Conformance

Design 4 (carriage returns), 6.3 (*Pilot first*) and 6.5 (restore) were corrected during the run, each logged.

## Test Evidence Summary

103 new tests at `2d9672f` and 5 more with F-1. The final suite count is in `archive-summary.md`.

## Agent Guide / Constitution Impact

None on this branch. The guide edits are on the kaizen branch.

## Remediation

| ID | Level | Finding | State |
|---|---|---|---|
| F-1 | FAIL | The *Clean* restore erased the HALT record | Fixed, reviewed `PASS` |
| W-1 | WARN | T5 had no record | Closed |
| W-2 | WARN | No calls or tokens per spawn in `execution.md` | Accepted by default (pre-approved mode); totals and budget note added |

## Archive Readiness Recommendation

Ready.
