# Test Report: Pre-Deploy Security and Observability Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/pre-deploy-security-gate` |
| Date | 2026-12-26 |
| Status | **PASS**, no product bug |
| Tester | The Leader inline (one suite), on Opus; the Implementer ran on Sonnet (author ≠ tester) |

## 2. Summary

| Run | Result |
|---|---|
| Full suite, macOS, three shards at the same time | 3487 of 3487 pass, 0 skipped (baseline 3421) |
| `test/pre-deploy-gate.test.js` | 66 of 66 |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check origin/dev` | exit 0 |
| `npm run export:model-routing -- --check` as written in the brief | exit 1: the option needs a file argument. Not caused by this change |
| `npm run export:model-routing`, then `-- --check dist/model-routing.json` | exit 0, `publishable, revision 1` |
| Install into an empty temporary home, `--tool all` and `--tool grokbot` | exit 0; the reference is present in 7 skill folders, each byte-identical to the source |

## 3. Unit tests

Text contract tests: the shipped artifact is the prose an agent follows. The 15 control rows are compared as exact rows. Mutations ran only in scratch copies: 25 of 26 turned red in the second review, and the last one is pinned since T2. No frontend, integration or E2E suite applies.

## 4. Coverage & Traceability

| Requirement | Evidence | Result |
|---|---|---|
| FR-1 applicability, states, `PENDING`, reuse, missing file | "FR-1" tests; Reviewer walk | PASS |
| FR-2 five areas, 15 controls, five `never` rows | Exact-row test | PASS |
| FR-3 `/akili-specify`; a `no` spec gains only its row; release step | "FR-3" tests | PASS |
| FR-4 target check, unknown target, traffic | "FR-4" tests | PASS |
| FR-5 gate suite; no deploy, probe or load | "FR-5" tests | PASS |
| FR-6 verdict order; absent or wrong row; no gate for a correct `no` | "FR-6" tests, order compared in both files | PASS |
| FR-7 archive carries open checks; later clearance | "FR-7" tests | PASS |
| FR-8 baseline; no secret in the file | "FR-8" tests | PASS |
| FR-9 documentation; released sections unchanged | "FR-9" tests; diff against `origin/dev` | PASS |
| NFR-1 neutral text | Name, ARN and account-number test; `grep` over the diff | PASS |
| NFR-2 size | 12 KB test | PASS |

## 5. Remediation

None.

## 6. Accepted Gaps

- No test runs an agent through the gate. The Reviewer traced seven cases through the text; the first real deployed spec is the live check.
- Windows and Node 18 run in CI only, after a push.
