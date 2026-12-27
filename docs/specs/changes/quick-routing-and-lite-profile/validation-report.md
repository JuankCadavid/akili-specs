# Validation Report — Quick Routing And LITE Profile

**Verdict: WARN.** The shipped rules meet every requirement clause except one conflicting sentence, and no FAIL remains. Three points are open for JC: an amendment to approved requirements, that sentence, and the benchmark rerun.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Date | 2026-12-27 |
| Validated | `35b44b1..f6ee350`, plus the text corrections committed with this report |
| Auditor | Independent agent, `opus`; Implementer was `sonnet` |

## 2. Summary: Open Points

| # | Level | Point | Needed |
|---|---|---|---|
| W-1 | WARN | After approval, the Leader amended FR-1, FR-2 and FR-6: the waiver's consequences and a two-task cap no waiver lifts. This should have stopped as a Pivot | JC confirms or changes it |
| W-2 | WARN | Scenario 2c says a `pre-approved` run must not stop to ask about an unclear criterion. `/akili-specify` still says "ask one question and do not guess" in *AI Agent Mode* and *Deployed Surface Mode*, so an unclear L7 fails the gate and then asks | JC decides what the Standard flow records when it is unclear |
| W-3 | WARN | NFR-4 is not measured | Benchmark rerun, then fill the seven CHANGELOG placeholders. The release test blocks a release until then |

## 3. Task Completion

| Task | Verdict | Reason |
|---|---|---|
| T1 | WARN | W-1 |
| T2 | PASS | |
| T3 | WARN | W-2 |
| T4 | PASS | |

## 4. File Existence

PASS. Every file in the design's edit list exists. Three more changed, listed in `execution.md`. `bin/`, personas, panel, `/akili-validate`, `/akili-archive` and `/akili-resume` are untouched.

## 5. Build Integrity

| Command | Result |
|---|---|
| `npm test` | 3921 pass, 0 fail |
| `npm run verify:cli` | exit 0 |
| `npm run pack:dry-run` | exit 0 |
| `git diff --check` | clean |

## 6. Requirement Coverage

| Requirement | Verdict | Reason |
|---|---|---|
| FR-1 | WARN | W-1 |
| FR-2 | WARN | W-1, W-2 |
| FR-3, FR-4, FR-5 | PASS | Contract tests; several scenarios still need a live run |
| FR-6 | WARN | W-1 |
| FR-7 | PASS | One stated exception for older local-only apps |
| NFR-1, NFR-2, NFR-3, NFR-5 | PASS | |
| NFR-4 | WARN | W-3 |

## 7. Linting & Code Quality

Advisory, no effect on the verdict:

- **Reliability:** when the user insists on `/akili-quick` after its gate fails, no text gives an outcome.
- **Resilience:** if `size-routing.md` cannot be read, `/akili-execute` says Standard flow, but its short LITE lines in Steps 1 and 5 still apply. A run that dies between a `FAIL` report and `[~]` resumes as complete.
- **Risk:** the CHANGELOG test accepts any number as measured, so a person must check the rerun figures.
- **Readability:** the route table does not say which wins when the user's words now differ from the proposal's `Route` row. `docs/flow.md` shows literal backticks in its folder tree and uses "LITE close" without defining it.

## 8. Design Conformance

PASS. DD-1 to DD-9 are implemented. All ten premises were true at `8d74473`. Figures agree across documents and with the benchmark log.

The baseline run had no `/akili-propose` phase and did not run `/akili-test`, so a complete loop would cost more than 107.3 min. CHANGELOG and NFR-4 say so.

## 9. Test Evidence Summary

Reused from `test-report.md`: 16 of 16 held-out routes as expected, 109 of 109 mutations caught, no `PRODUCT_BUG`. No live LITE run has been made.

## 10. Agent Guide / Constitution Impact

PASS. `AGENTS.md` has the *Size Routing* bullet. No module was created.

## 11. Remediation

The first audit was FAIL for three wrong statements: a wrong source for the approval mode, a wrong test file name, and a wrong commit for the test count. All three are corrected and re-checked by the auditor, with the other documentation findings. W-1 to W-3 remain.

## 12. Archive Readiness Recommendation

Ready to archive once JC settles W-1 and settles or accepts W-2. W-3 can stay as a follow-up, because the rerun needs the shipped code.
