# Test Report — Full-loop performance regression

**PASS. 4,178 of 4,178 tests. No product bug. Whether the loop is faster is not measured: that needs a benchmark rerun.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Date | 2026-12-29 |
| Testers | 1 (Opus); the Implementers ran on Sonnet |

## 2. Summary

- One suite: `node:test` contract tests over shipped text. The change has no UI, server or E2E surface.
- **A** is the author's file, `test/full-loop-performance.test.js`, 37 tests. **G** is the Tester's, `test/full-loop-performance-gaps.test.js`, 12 tests.
- 19 mutations, 11 of them inversions: all caught, 9 only by G. The first mutation run was void because one new test was red on correct text; it was fixed and every mutation was run again.

| Command | Result |
|---|---|
| Full suite | 4,178 pass, 0 fail, 0 skipped (baseline 4,129) |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` | exit 0 |

The suite ran through a script that starts the same 148 files as `node --test`, eight or nine at a time. Its count was matched to the baseline first.

## 3. Unit (contract) tests

| Requirement | Test | Result |
|---|---|---|
| FR-1 1a to 1d | A; G: 1a cannot be negated, docs agree | PASS |
| FR-2 2a to 2f | A; G: when a falsifier runs again, the whole re-run scope, two docs lines | PASS |
| FR-3 3a to 3d | A; G: the Step 0 record, condition 4, the full-set line, the docs page | PASS |
| FR-4 4a to 4c | A; G: the Reviewer keeps its read tools | PASS |
| FR-5 5a to 5c | A | PASS |
| FR-6 6a, 6c | A; `trim-commands` for the hard stops | PASS |
| FR-6 6b | A for the new terms; `git diff --exit-code 9bb181c` on the files | PASS |
| NFR-1, NFR-2 | `trim-commands` | PASS |
| NFR-3 | A; G: the CHANGELOG keeps the exceptions | PASS |

## 4. Frontend unit · 5. Integration · 6. E2E

None: prompt text, docs and tests only.

## 7. Blind walkthrough

One Sonnet agent decided 14 cases from the shipped rules alone. The expected answers were written first. 13 matched. In case 9 (a new configuration key) it answered "not decided", correctly: override (b) depends on who reads the key, and the case did not say.

## 8. Remediation

None from testing.

## 9. Accepted gaps

| Gap | Why |
|---|---|
| Speed, and whether agents follow the text | No text test can show it. Benchmark rerun, JC |
| Three of G's tests were never seen red | They cover docs wording and the 3c details |
| 6b has no lasting lock | A hash would block later legitimate edits |
