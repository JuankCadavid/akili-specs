# Validation Report — Quick Routing And LITE Profile

**Verdict: WARN.** The shipped rules meet every requirement clause except one part of scenario 2c, and no FAIL remains. Two points stay open as follow-ups: that part, and the benchmark rerun. No live change can close through LITE, archive or open production traffic without the 15 controls being judged by someone other than the author, as long as it is recorded as deployed.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Date | 2026-12-27 |
| Validated | `35b44b1..3654aa9` (the reopened part from `a68b0c7`), plus the spec-text corrections committed with this report |
| Auditor | Independent agent, `opus`; Implementer was `sonnet` |

## 2. Summary: Open Points

| # | Level | Point | Status |
|---|---|---|---|
| W-1 | Closed | The Leader's waiver and two-task-cap amendments | Accepted by JC, 2026-12-27 |
| W-2 | WARN | Scenario 2c: a `pre-approved` run must not stop to ask. Closed for deployment by JC's answer. *AI Agent Mode* in `/akili-specify` still asks one question when it is unclear whether the software is an AI agent. Not a security bypass: an unclear value fails L7 | Closed after archive: JC confirmed the stop. 2c now has the exception and the rule says it holds in every mode |
| W-3 | WARN | NFR-4 is not measured | Follow-up: benchmark rerun, then fill the seven CHANGELOG placeholders. The release test blocks a release until then |

**Residual risk, NOT accepted by JC (2026-12-27), fixed after archive:** when the user waives the last independent review, a wrong or unproved `Deployed Surface: no` is now a hard `FAIL` and blocks the close, where it used to end as `WARN`. `/akili-validate` and `/akili-archive` classify the change again. What remains: a wrong label that the Leader and the archive check both miss cannot be failed by any rule.

## 3. Task Completion

| Task | Verdict | Reason |
|---|---|---|
| T1, T2, T4, T5 | PASS | |
| T3 | WARN | W-2 |
| T6 | PASS | Its missing test-line total is now in `execution.md` |

## 4. File Existence

PASS. Every file in the design's edit list exists. Three more changed, listed in `execution.md`. `bin/`, personas, panel, `/akili-validate`, `/akili-archive` and `/akili-resume` are untouched.

## 5. Build Integrity

| Command | Result |
|---|---|
| `npm test` | 3963 pass, 0 fail |
| `npm run verify:cli` | exit 0 |
| `npm run pack:dry-run` | exit 0 |
| `git diff --check` | clean |

## 6. Requirement Coverage

| Requirement | Verdict | Reason |
|---|---|---|
| FR-1, FR-3, FR-4, FR-5, FR-6 | PASS | Contract tests; several scenarios still need a live run |
| FR-2 | WARN | W-2 |
| FR-7 | PASS | Two stated exceptions: older local-only apps and unclear deployment |
| FR-8 | PASS | All eight scenarios have an owning task and shipped text |
| NFR-1, NFR-2, NFR-3, NFR-5 | PASS | |
| NFR-4 | WARN | W-3 |

**Security paths checked for FR-8:** normal close, waived last review, waived criterion, interrupted close, escalation, quick and resume. In `pre-deploy-gate.md` only two sentences changed; the controls, the evidence rules and the verdict table are identical to `a68b0c7`.

## 7. Linting & Code Quality

Advisory, no effect on the verdict:

- **Reliability:** when the user insists on `/akili-quick` after its gate fails, no text gives an outcome.
- **Resilience:** if `size-routing.md` cannot be read, `/akili-execute` says Standard flow, but its short LITE lines in Steps 1 and 5 still apply. A run that dies between a `FAIL` report and `[~]` resumes as complete.
- **Risk:** the CHANGELOG test accepts any number as measured, so a person must check the rerun figures.
- **Readability:** the route table does not say which wins when the user's words now differ from the proposal's `Route` row. `docs/flow.md` shows literal backticks in its folder tree and uses "LITE close" without defining it.

## 8. Design Conformance

PASS. DD-1 to DD-14 are implemented. The first ten premises were true at `8d74473`. Figures agree across documents and with the benchmark log.

The baseline run had no `/akili-propose` phase and did not run `/akili-test`, so a complete loop would cost more than 107.3 min. CHANGELOG and NFR-4 say so.

## 9. Test Evidence Summary

Reused from `test-report.md`: 30 of 30 held-out cases as expected (16 on size, 14 on live software), 109 of 109 mutations of the first rules and 38 of 38 of the live-software rules caught, no `PRODUCT_BUG`. No live LITE run has been made.

## 10. Agent Guide / Constitution Impact

PASS. `AGENTS.md` has the *Size Routing* bullet. No module was created.

## 11. Remediation

- First validation: three wrong statements, corrected.
- After the reopening: stale text in the proposal, design section 6, T5 scope, test report and this report, corrected. No shipped file needed a change.

## 12. Archive Readiness Recommendation

Ready to archive. JC asked for the archive after re-validation; W-2, W-3 and the residual risk of section 2 are assigned as follow-ups in `archive-summary.md`.
