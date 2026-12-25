# Kaizen Entry — changes/garak-llm-security

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Date | 2026-12-21 |
| Branch | feat/garak-llm-security |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 5 of 5 | tasks.md |
| Reviewer FAIL rework attempts | 3 (T1, T2, T3 × 1 each) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| Budget tripwire | 1 (after `/akili-test`: 800 of about 800, 38 more needed; raised to about 845; final 840) | execution.md — Budget Tripwire |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 2, each from one judge, both fixed (JD-1, JD-2) | judgment.md |
| Validation FAIL / WARN | 0 / 5 (all corrected) | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

None new. Every signal repeats a root cause already on file; each is recorded below as a `digest-update`.

## Noted, not a lesson

- **A name check is not a behavior check.** The clone script proved every garak flag, probe and variable exists, but nothing checked what the text says they do. The Leader's own check covered only names. If this repeats outside KZ-001, consider a gate that lists each behavior claim with its source line.
- **The auditor's first fix was also wrong.** "Target settings" overclaimed and was caught only because the corrected text went back for confirmation. One occurrence.
- **The Leader's brief was wrong twice** (WebSocket `$KEY` in T1, fewer Step 5 fields than FR-8 in T2). The Implementer corrected both from the source.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-001 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: proposal G4 read `start_run`'s dump loop but not its exact-type filter, which skips the `defaultdict` holding plugin options. "garak copies its options into the report" then passed two judges, every Reviewer and the Tester, was pinned by a contract test, and was found at validation (W-1). The row was retired from the digest; this recurrence restores it. |
| Severity | Medium |
| Status | applied (2026-12-22) — the row returns to the digest at its earlier severity, High (chosen during the apply pass, confirmed by JC on 2026-12-22; this item proposed Medium) |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: the guide said "Everything garak writes goes under" the attempt directory, false for `--version` and `--list_probes` (W-2); the T3 docs page said a 30 minute limit "ends the run", false with **Print**; `execution.md` kept a stale budget row and task count after T5 (W-3). Severity unchanged. |
| Severity | High |
| Status | applied (2026-12-22) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--gate-falsifiability-2 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: T2 attempt 1 dropped FR-5 *Custom*'s refusal of `all`, `probes.*` and tier-only selections, although the coverage table assigned it to T2; T3 attempt 1 dropped "open" from an existing Disclosure rule. The Reviewer caught both, one round each. Severity unchanged. |
| Severity | High |
| Status | applied (2026-12-22) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--video-production-hardening-1 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: T1's tests stayed green under six Reviewer mutations, and the Tester's walk built from the requirement text found three clauses and NFR-1 still not fully pinned after every task had passed. |
| Severity | Medium |
| Status | applied (2026-12-22) — the lesson has no digest row of its own; by a choice made during the apply pass, confirmed by JC on 2026-12-22, the note went into the `KZ-changes--gate-falsifiability-2` row, which already cites it |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: the budget planned 500 test lines and was fully used when `/akili-test` began, so 38 lines of gap tests fired the tripwire. Reserve a share of the test budget for `/akili-test`. |
| Severity | Medium |
| Status | applied (2026-12-22) |

## Apply Pass — 2026-12-22

- Scope set by JC: only P1–P5 of this file, on `dev` (the Integration Branch pin). Pending items of other specs were not touched, including those that share a target with P2, P3 or P5.
- Re-verify: P2, P3 and P5 target live digest rows. P4's lesson heading is in `changes--video-production-hardening.md`. `KZ-001` has no digest row and no entry-file heading; its heading is in the frozen `## Entries` of `docs/specs/kaizen-log.md`, accepted as in the `changes/review-intensity-routing` pass.
- To stay at 10 rows, the digest retired `KZ-changes--archify-diagrams-1` (Medium, two source specs, Applied 2026-10-19, no pending item linked). Its rule for tests stays in `.claude/templates/tester.md`; the wider reading from its recurrence (any shipped file, not only tests) now lives only in `changes--akili-security-followup.md`.
- **Deviation from "institutionalized longest first" (chosen during the apply pass, confirmed by JC on 2026-12-22):** that rule would have retired `KZ-changes--leader-brief-contract-2`. It was kept because it is High and has recurred in many specs.
