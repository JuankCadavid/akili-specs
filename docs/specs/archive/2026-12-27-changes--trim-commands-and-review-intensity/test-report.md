# Test Report — Trim two command prompts and make the review skip usable

**PASS. The full suite is green, 3,910 of 3,910. One product bug was found and fixed. The time and token result is not measured: it needs the benchmark rerun.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-commands-and-review-intensity` |
| Date | 2026-12-27 |
| Code under test | `58545e9` |
| Testers | 1 (opus); the Implementers ran on sonnet |

## 2. Summary

- One suite: `node:test` contract tests over shipped prose, plus a held-out walkthrough (T5). The repository has no UI, server or E2E surface.
- Author's tests: `test/trim-commands.test.js`, 46 tests (**A** below), cited and not rewritten. Tester's tests: `test/trim-commands-gaps.test.js`, 16 tests (**G**).
- 42 mutations by the Tester: all caught, 13 of them only by the new file.

| Command | Result |
|---|---|
| Full suite (139 files before the Tester's file, 140 after) | 3,910 pass, 0 fail, 0 skipped |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` | exit 0 |

## 3. Unit (contract) tests

| Requirement | Scenario | Test | Result | Notes |
|---|---|---|---|---|
| FR-1 | 1a | G: conditional Reference read only on its condition | PASS | |
| FR-1 | 1b | A: triggers, paths, hard rules. G: each section holds only its own block | PASS | |
| FR-1 | 1c | A: *Reference files* paragraph and its exception | PASS | |
| FR-1 | 1d | A: names kept. G: a name that a shipped file cites | PASS | Was `PRODUCT_BUG`; see 8 |
| FR-1 | deferred, not saved | A: CHANGELOG statement | PASS | |
| FR-2 | 2a, 2b | A: every base line once. G: placement, order, no replaced sentence left | PASS | Exact text only |
| FR-3 | predicate, overrides, field | A: one test per clause; a, d, e, f, g equal the base. G: exact set of conditions and overrides | PASS | |
| FR-3 | 3a–3g | A: the clause each scenario rests on. T5: the decision itself | PASS | |
| FR-4 | 4a–4c | A: brief, record, gate list. G: the record satisfies the Step 8F hook's pattern | PASS | The hook script is not run |
| NFR-1 | size | A: 58,792 ≤ 58,816; 58,671 ≤ 62,289 | PASS | |
| NFR-2 | contained | `git diff 8d74473 --name-only -- bin .claude/templates .claude/commands` lists the two commands | PASS | Command, not a test |
| NFR-3 | no unmeasured claim | G: result cells and prose | PASS | CHANGELOG only |
| NFR-4 | targets stated | G: each target beside its baseline | PASS | |
| NFR-4 | result measured | none | **GAP** | Section 9 |
| NFR-5 | draft | A: baseline, no released section holds `[TBD` | PASS | |

## 4. Frontend unit tests · 5. Integration tests · 6. E2E tests

None: the change is prompt text, docs and tests.

## 7. Held-out walkthrough (T5)

15 of 15 decisions matched answers written beforehand. With the base commands, cases 1 and 9 came out as "Reviewer owed". One run, one model; three answers could have been hinted by commit titles. Limits in `execution.md`, *T5 result*.

## 8. Remediation

| Finding | Status |
|---|---|
| `PRODUCT_BUG`, minor, FR-1 1d: four citations lost their target in the move | Fixed with JC's approval in five wording edits; reviewed; the test is green |

## 9. Accepted gaps

| Gap | Reason |
|---|---|
| NFR-4 result | Needs the full-loop rerun, after the sibling specs. The CHANGELOG holds a placeholder, and a test fails if a release keeps it |
| A real Leader following the rule on a real report | Tests prove the text; T5 grants the facts. The rerun is the first real use |
| Reworded duplicates or contradictions | Only exact text is checked; Reviewers read the rest |
| The four new `/akili-execute` wordings are allowed, not required, by a test | T2 Reviewer advisory |
