# Test Report — Design Template and Pre-Review Checks

**Overall: PASS with accepted gaps.** 3933 tests pass, 0 fail. No product bug. Every clause that a text test can judge now has one. The effect on time and tokens is not measured yet: that is the FR-6 rerun.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Date | 2026-12-27 |
| Runtime | Node 22.23.4, `node:test`, macOS |
| Tester | One delegated Tester on `opus`; the Implementers ran on `sonnet` |

## 2. Summary

| Check | Result |
|---|---|
| Full suite, two shards | 2216 + 1717 pass, 0 fail, 0 skipped |
| `test/pre-review-gate.test.js` | 85 pass: 67 from the Implementers (one added by T6, after this phase), 18 added by the Tester |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` | exit 0 |
| Clause mutations | 186 run, 175 killed, 11 survived (before T6; T6's three falsifiers are in `execution.md`) |

- The Implementers' tests alone killed 125 of the 186 mutants. The 18 added tests (25 lines) closed the difference. 17 were quoted red on a mutant; `a reported failure is a FAIL` killed 3 mutants, its message not captured.
- The Leader ran the full suite, `verify:cli` and `pack:dry-run` again after the Tester, with the same result. The mutation figures are the Tester's.
- The Tester returned `STATUS: FAIL` for the coverage gaps in section 9 only. Each is accepted there with a reason.

## 3. Contract Tests (unit)

One file, `test/pre-review-gate.test.js`. It reads the shipped commands, docs pages and CHANGELOG, one line or section per assertion.

## 4. Frontend Unit Tests · 5. Integration Tests · 6. E2E Tests

Not applicable: the product is rules text. The walk over five cases in `execution.md` (T5) is the closest thing to an end-to-end check.

## 7. Coverage & Traceability

| Requirement | Scenario or clause | Evidence | Result |
|---|---|---|---|
| FR-1 | Shared area; No shared area; Existing project | `FR-1 …` tests; walk cases 1 to 4 | PASS |
| FR-2 | Both arrival orders, duplicate, contained text, clearing, held back, never deferred | `FR-2 …` tests; walk cases 1 to 4 | PASS |
| FR-3 | What the gate runs; six outcomes and their order; limits; order of steps; record | `FR-3 …` tests; walk case 5 | PASS |
| FR-4 | Ceiling, what uses an attempt, conditions, overrides, never waived | `FR-4 …` tests | PASS |
| FR-5 | Docs pages and CHANGELOG match; update step | `FR-5 …` tests | PASS |
| FR-5 | No claim that checks ran late, no promised number of attempts | Read and search of the changed text | PASS (manual) |
| FR-6 | Before the rerun: baseline, placeholders, no estimate | `FR-6 changelog …` tests; read | PASS |
| FR-6 | No placeholder in a released section | Release guard test, red on a renamed *Unreleased* | PASS |
| FR-6 | After the rerun, and the criteria table | None possible yet | **PENDING** |
| NFR-1 | No framework, tool or project dependency | Read of the diff | PASS (manual) |
| NFR-2 | Each new rule has a test that fails without it | Mutation pass | PASS, except the survivors in section 9 |
| NFR-3 | Existing tests green and unedited | Full suite; only the new file differs under `test/` | PASS |

## 8. Remediation

None needed for this spec. One older contradiction is for the owner to decide: `.claude/commands/akili-execute.md` lines 69 and 329 say an attempt is used by a Reviewer `FAIL` or an Implementer-reported failure "and by nothing else", while line 331 says a `MISMATCH` uses one too. The first two sentences predate this spec, and FR-4 keeps the attempt rules out of its scope.

## 9. Accepted Gaps

| Gap | Why accepted |
|---|---|
| FR-6 after the rerun | The benchmark runs after this spec; owner Juan Carlos, before the release |
| An estimate typed into a placeholder's slot would pass (1 surviving mutant) | A text test cannot tell an estimate from a measurement; the owner fills the slots |
| A false claim added to the docs would pass (2 surviving mutants) | A list of forbidden phrases proves little; a reader checks it |
| Five surviving mutants delete a sentence whose clause is stated and tested elsewhere | The rule itself stays protected |
| Three surviving mutants touch the definition of a message area, one mention in the *Outputs* line, and one trigger phrase on the constitution page | Minor wording |

One process note: the Tester's second check of survivors ran more parallel processes than its brief allowed, for about 90 seconds. It ended before the final suite runs.
