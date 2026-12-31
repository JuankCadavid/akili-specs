# Test Report: Context Loading Policy

**PASS. 4,219 of 4,219 tests. No product bug. Whether runs use fewer tokens is not measured: that needs a benchmark rerun.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/context-loading-policy` |
| Date | 2026-12-29 |
| Testers | 1 (Opus); the Implementers ran on Sonnet |

## 2. Summary

- One suite: `node:test` contract tests over shipped text. The change has no UI, server or E2E surface.
- **A** is the author's file, `test/context-loading-policy.test.js`, 32 tests. **G** is the Tester's, `test/context-loading-policy-gaps.test.js`, 9 tests.
- 29 harmful edits, each in its own copy: all caught. 13 of them got past the older tests and are caught only by G.

| Command | Result |
|---|---|
| Full suite | 4,219 pass, 0 fail, 0 skipped (baseline 4,178) |
| `npm run verify:cli`, `git diff --check` | exit 0 |

## 3. Unit (contract) tests

| Requirement | Test | Result |
|---|---|---|
| 1a | A; G: a worker never relies on the Leader's context, the pre-deploy gate is read for every spec | PASS |
| 1b | A | PASS |
| 1c, 1d, 1e | A; G: a summary is not the rule, in doubt read it, a missing policy adds no condition | PASS |
| 2a, 2b | A | PASS |
| 3a, 3b, 3c, 3e | A | PASS |
| 3d | A; G: the full set, loading less | PASS |
| 4a, 4b | A | PASS |
| 5a | A; G: rule 6 does not excuse a gate; the seven overrides, each removed in turn | PASS |
| NFR-1 | A | PASS |
| NFR-2 | `trim-commands` closed list, specify and execute only (A-2) | PASS |
| NFR-3 | A; G: no gain claimed in the CHANGELOG entry | PASS |

## 4. Frontend unit · 5. Integration · 6. E2E

None: prompt text, docs and tests only.

## 7. Blind walkthrough

A Sonnet agent decided 14 cases from the shipped rules alone, against answers written first: 14 of 14. It ran on T2 attempt 1's text, before the pre-deploy rows were corrected; none of its cases covered those rows.

## 8. Known limits

- The tests check the text, not whether an agent follows it.
- The gain check matches a word list, in the CHANGELOG entry only.
- The *Impeccable* rows for `/akili-constitution`, `/akili-specify` and `/akili-validate`, and the summary table in `docs/flow.md`, had no mutation.
