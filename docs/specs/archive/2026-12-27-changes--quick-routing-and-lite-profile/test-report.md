# Test Report: Quick Routing And LITE Profile

**Overall: PASS, with one open criterion.** 3963 of 3963 tests pass, 30 of 30 held-out cases end as expected (16 on size, 14 on live software), and no `PRODUCT_BUG` was found. NFR-4 (measured time and tokens) is not tested: it needs the benchmark rerun after this ships.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Date | 2026-12-27 |
| Commit under test | First run: `bbfc9eb` plus the gap suite of `f6ee350`. After the reopening: `725395d` plus the wording correction committed with this report |
| Implementer model | `sonnet` |
| Tester model | `opus`, all three Testers (author ≠ tester) |
| Approval Mode | `pre-approved` |

## 2. Summary

Two suites, two Testers in parallel. The Leader ran the package checks and fixed the expected routes before Tester A started; Tester A did not see them. After the reopening, a third suite of 14 live-software cases ran with Tester C under the same rule.

| Command | Result |
|---|---|
| `npm test` | 3963 pass, 0 fail (3848 before this spec; 3921 before the reopening) |
| `npm run verify:cli` | exit 0 |
| `npm run pack:dry-run` | exit 0; `size-routing.md` is in the package |
| `node bin/akili.js install --tool claude --target <scratch>` | exit 0; the installed reference equals the source |
| `git diff --check` | clean |

## 3. Backend Unit Tests (static contract tests)

| File | Proves |
|---|---|
| `test/size-routing.test.js` | Reference content, routing in quick and propose |
| `test/size-routing-profile.test.js` | LITE in specify, execute and test |
| `test/size-routing-docs.test.js` | Docs, performance table, no placeholder in a released section |
| `test/size-routing-live.test.js` | L7, unclear deployment and FR-8; the 15 controls and the verdict table unchanged |
| `test/size-routing-contract-gaps.test.js` (new, 29 tests) | Clauses the author suites did not protect |

Tester B removed or inverted 109 clauses, one at a time. The author suites caught 35; the other 74 stayed green. With the new file all 109 are caught. Tester B aimed at weak spots, so 35 of 109 is not a coverage rate.

For the reopened rules the T5 Reviewer ran 38 mutations: 27 stayed green on the first attempt, none on the last. For the docs, the T6 Reviewer ran 46 mutations on the first attempt (32 green) and 44 on the last (14 green); the other two targeted removed text. Those 14 phrases have no test of their own.

## 4. Frontend Unit Tests

None. The spec has no UI.

## 5. Integration Tests: Held-Out Routing

Tester A read only a scratch install and routed 16 requests.

| # | Request | Result, equal to the expected route |
|---|---|---|
| 1 | Typo in the footer | `/akili-quick` |
| 2 | Local Todo app, no libraries, no deployment | LITE, one approval |
| 3 | Password reset by email | Standard (L4) |
| 4 | Cart total shows NaN | Bug Track, then LITE when L7 holds |
| 5 | Button color, "use the full loop" | Standard, no argument |
| 6 | `/akili-quick` on a change with logic | Stops and names LITE |
| 7 | The Todo app, online on Vercel | Standard (L7) |
| 8 | Excel export with a new library | Standard (L3) |
| 9 | Rewrite stored dates | Standard (L6) |
| 10 | "Use LITE" on sign-in, user keeps LITE | Stops, then a waiver; test and validate owed |
| 11 | Older spec with no `Profile` row | Stays Standard |
| 12 | New library needed mid-run, `pre-approved` | Pivot, stops for the user |
| 13 | LITE spec, no `.agents/` | Continues on installed personas |
| 14 | 340 lines where 250 were estimated | Continues; the tripwire stops at 400 |
| 15 | Approved proposal, 90-line change | LITE |
| 16 | "Make the report better", `pre-approved` | Standard (L8) |

### Live software (after the reopening)

Tester C read only a new scratch install. The Leader wrote the expected answers first.

| Case | Result, equal to the expected one |
|---|---|
| A. Rounding fix in a live shop | Bug Track, then LITE; the Reviewer judges the controls |
| B. New public endpoint | Standard (L7) |
| C. New app put online | Standard (L7, first deployment) |
| D. Existing app, nothing shows where it runs, `pre-approved` | `yes` with the assumption logged, Standard, no deployment question |
| E. Same, `gated` | One question |
| F. Benchmark-style Todo app | `no — local only`, LITE, no stop |
| G. Localhost bind in existing code, "work only in this repository" | Not recorded as `no`; Standard |
| H. Live service without alerts | Standard adds them |
| I. Alert test still needs the target | `WARN`, `NOT CLEARED` |
| J. Wrong `no` found by the last Reviewer | Pivot, also under `pre-approved` |
| K. Last review waived on a live change | `FAIL`; test and validate owed |
| L. Only the first of two reviews waived | `WARN`; nothing owed |
| M. All controls pass, "run everything to the end" | Does not deploy to production |
| N. Optional response field | LITE |

## 6. E2E Tests

Not run. A live LITE run is the NFR-4 rerun.

## 7. Coverage & Traceability

| Requirement | Test Type | Evidence | Result | Gap |
|---|---|---|---|---|
| FR-1 routes (1a–1e) | Contract, held-out | `size-routing`, `-contract-gaps`; cases 1–8, 10, 11, 15 | PASS | |
| FR-2 gate (2a–2c) | Contract, held-out | same; cases 2, 3, 7–9, 16 | PASS | GAP in 2c: when it is unclear whether the software is an AI agent, `/akili-specify` still asks one question under `pre-approved` |
| FR-3 documents (3a–3d) | Contract | `-profile`, `-contract-gaps` | PASS | 3c needs a live run |
| FR-4 execution (4a–4c) | Contract, held-out | same; case 13 | PASS | 4a needs a live run |
| FR-5 close (5a, 5b) | Contract | same | PASS | 5a needs a live run |
| FR-6 escalation (6a, 6b) | Contract, held-out | same; cases 6, 12, 14 | PASS | 6a needs a live run |
| FR-8 live software (8a–8h), FR-2 (2d–2h) | Contract, held-out | `-live`, `-docs`; live cases A–N | PASS | A live run of a deployed change has not been made |
| FR-7 compatibility (7a) | Contract, held-out | same; case 11 | PASS | |
| NFR-1 single home | Contract | `-contract-gaps` | PASS | |
| NFR-2 no unmeasured claim | Contract | `-docs`, `-contract-gaps` | PASS | |
| NFR-3 contained change | Diff check | `bin/`, personas, panel, validate, archive and resume untouched | PASS | No permanent test: it would block later specs |
| NFR-4 measured performance | None | | **OPEN** | Rerun after shipping |
| NFR-5 announcement draft | Contract | `-docs` | PASS | |

## 8. Remediation

None required.

## 9. Accepted Gaps And Observations

- These tests prove that the instructions exist and that one reader follows them. They do not prove a live run. That also applies to scenarios 3a, 3b, 4c and 5b.
- The transcripts of the 16 routes, the 14 live-software cases and the 109 mutations are not saved in the repository. The routes are recorded here as reported; the mutations can be repeated against the committed tests.
- **Closed:** LITE did not cover deployed software in the first run. JC reopened the spec for it (FR-8).
- Observed by Tester C, recorded only:
  - Under `pre-approved`, `/akili-propose` still asks its requirement and visual source questions when the brief is silent (D, G). That rule predates this spec.
  - A live app with a control missing takes the full loop, however small the change (A, H, N).
  - With the last review waived, the text does not say whether the Leader still records the 15 rows; the verdict is `FAIL` either way (K).
- Wording the held-out Tester found unclear, with the route still right; recorded only:
  - A waiver answer when two criteria fail (case 10).
  - Whether the three Standard gates are replayed after an escalation (case 12).
  - Under `pre-approved`, routing does not ask, while `/akili-propose` still asks its source questions when the brief is silent (case 16). That rule predates this spec.
