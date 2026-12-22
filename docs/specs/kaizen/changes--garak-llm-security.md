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
| Status | pending |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: the guide said "Everything garak writes goes under" the attempt directory, false for `--version` and `--list_probes` (W-2); the T3 docs page said a 30 minute limit "ends the run", false with **Print**; `execution.md` kept a stale budget row and task count after T5 (W-3). Severity unchanged. |
| Severity | High |
| Status | pending |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--gate-falsifiability-2 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: T2 attempt 1 dropped FR-5 *Custom*'s refusal of `all`, `probes.*` and tier-only selections, although the coverage table assigned it to T2; T3 attempt 1 dropped "open" from an existing Disclosure rule. The Reviewer caught both, one round each. Severity unchanged. |
| Severity | High |
| Status | pending |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--video-production-hardening-1 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: T1's tests stayed green under six Reviewer mutations, and the Tester's walk built from the requirement text found three clauses and NFR-1 still not fully pinned after every task had passed. |
| Severity | Medium |
| Status | pending |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add `changes/garak-llm-security` as a source. Recurrence: the budget planned 500 test lines and was fully used when `/akili-test` began, so 38 lines of gap tests fired the tripwire. Reserve a share of the test budget for `/akili-test`. |
| Severity | Medium |
| Status | pending |
