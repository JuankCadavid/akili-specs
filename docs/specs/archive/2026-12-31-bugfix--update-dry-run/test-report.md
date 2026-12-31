# Test Report: `akili update --dry-run`

**PASS. Every scenario has an automated test, and the full suite passes: 4451 of 4451, 0 failed, 0 skipped.**

## Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/update-dry-run` |
| Date | 2026-12-31 |
| Environment | macOS, Node v22.23.4 |
| Approval Mode | `pre-approved` |

## Summary

One suite, checked inline by the Leader (Opus; the Implementer was Sonnet). The author's red-to-green tests cover every clause, so they are cited and no test was added.

| Command | Result |
|---|---|
| `npm test` | 4451 tests, 4451 pass, 0 fail, 0 skipped. Baseline: 4439 |
| `node --test` on the four task files | 70 of 70 |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` | exit 0 |

No test reaches a real package manager or the network: `npm` and `pnpm` are stubs that log, and `https.get` is replaced.

## Coverage & Traceability

All in `test/update-dry-run.test.js`.

| Requirement | Scenario | Test | Result |
|---|---|---|---|
| FR-1 | 1a, npm and pnpm, global and local | `1a/2a: dry run of a <install> install ...` (4), `1a: dry run on an empty target creates nothing` | PASS |
| FR-1 | 1b, terminal | `1b: on a terminal a dry run makes no registry request; a real update still does` | PASS |
| FR-2 | 2a, with its MUST and must NOT clauses | `1a/2a` (4) | PASS |
| FR-3 | 3a, real update | `3a: a real update of a <install> install ...` (4), and the control in `1b` | PASS |
| FR-3 | 3b, package runner | `3b: with no persistent install nothing is installed ...` | PASS |

The regression was red before the fix: the call log held `npm install -g akili-specs@latest`. Frontend and E2E suites: none needed.

## Pre-Deploy Gate

| Controls | State | Evidence |
|---|---|---|
| G1.1, G1.2, G1.3 | N/A | No route, HTTP method or edge |
| G2.1, G2.2, G2.3, G2.4 | N/A | No route, webhook, admin or public access |
| G3.1, G3.2 | N/A | Serves no HTTP response |
| G4.1, G4.2 | N/A | Writes no application, access or edge log |
| G4.3 | PASS | Pattern scan of the diff: 0 hits. Package file list: no credential file |
| G4.4 | N/A | No target environment or account; the maintainer publishes the package |
| G5.1, G5.2 | N/A | No health route, server error response or running service |

## Accepted Gaps

- The new tests are skipped on Windows, where the POSIX stub cannot run. The changed branch has no platform-specific code.
- `npm list` may write npm's own files; AKILI does not control that.
