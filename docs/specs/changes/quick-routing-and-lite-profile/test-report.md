# Test Report: Quick Routing And LITE Profile

**Overall: PASS, with one open criterion.** 3921 of 3921 tests pass, 16 of 16 held-out requests route as expected, and no `PRODUCT_BUG` was found. NFR-4 (measured time and tokens) is not tested: it needs the benchmark rerun after this ships.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Date | 2026-12-27 |
| Commit under test | `bbfc9eb`, plus the gap suite committed in `f6ee350` |
| Implementer model | `sonnet` |
| Tester model | `opus`, both Testers (author ≠ tester) |
| Approval Mode | `pre-approved` |

## 2. Summary

Two suites, two Testers in parallel. The Leader ran the package checks and fixed the expected routes before Tester A started; Tester A did not see them.

| Command | Result |
|---|---|
| `npm test` | 3921 pass, 0 fail (3848 before this spec) |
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
| `test/size-routing-contract-gaps.test.js` (new, 29 tests) | Clauses the author suites did not protect |

Tester B removed or inverted 109 clauses, one at a time. The author suites caught 35; the other 74 stayed green. With the new file all 109 are caught. Tester B aimed at weak spots, so 35 of 109 is not a coverage rate.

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

## 6. E2E Tests

Not run. A live LITE run is the NFR-4 rerun.

## 7. Coverage & Traceability

| Requirement | Test Type | Evidence | Result | Gap |
|---|---|---|---|---|
| FR-1 routes (1a–1e) | Contract, held-out | `size-routing`, `-contract-gaps`; cases 1–8, 10, 11, 15 | PASS | |
| FR-2 gate (2a–2c) | Contract, held-out | same; cases 2, 3, 7–9, 16 | PASS | |
| FR-3 documents (3a–3d) | Contract | `-profile`, `-contract-gaps` | PASS | 3c needs a live run |
| FR-4 execution (4a–4c) | Contract, held-out | same; case 13 | PASS | 4a needs a live run |
| FR-5 close (5a, 5b) | Contract | same | PASS | 5a needs a live run |
| FR-6 escalation (6a, 6b) | Contract, held-out | same; cases 6, 12, 14 | PASS | 6a needs a live run |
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
- The transcripts of the 16 routes and the 109 mutations are not saved in the repository. The routes are recorded here as reported; the mutations can be repeated against the committed tests.
- **LITE does not cover deployed software.** L7 needs `Deployed Surface: no`, so a one-function fix in a live app takes the Standard flow. This follows the approved FR-2. It limits who benefits, and is a decision for the maintainer.
- Wording the held-out Tester found unclear, with the route still right; recorded only:
  - A waiver answer when two criteria fail (case 10).
  - Whether the three Standard gates are replayed after an escalation (case 12).
  - Under `pre-approved`, routing does not ask, while `/akili-propose` still asks its source questions when the brief is silent (case 16). That rule predates this spec.
