# Kaizen Entry — changes/model-routing-remote-sync

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-remote-sync` |
| Date | 2026-12-25 |
| Branch | feat/model-routing-remote-sync |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 5 of 5 | tasks.md |
| Reviewer FAIL rework attempts | 3 (T1, T3, T5 × 1 each) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 4, all fixed (J-1, J-2, J-3, R-1) | judgment.md |
| Validation FAIL / WARN | 0 / 4 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--model-routing-remote-sync-1 — A falsifier that breaks a compound rule as a whole goes red for one part and hides that the other parts have no test.** (Methodology, Medium)
  - Root cause: the falsifier was written per rule or per function, while the rule had several members. In T1, removing the whole `models` check went red, so nobody saw that "non-empty" was untested. In T3, passing the remote registry on unmerged went red on the path, so the assertion about the suggested command looked proven although that field was never read in the test.
  - Evidence: execution.md — T1 attempt 1 and T3 attempt 1, both Reviewer FAIL; both closed by mutating each member separately.
  - Standardization: → P1

## Noted, not a lesson

- **Killing a process:** a Node process blocked in a DNS lookup does not end on `process.exit`; only a killed child process gives a hard deadline (judgment R-1). Specific to this design.
- **A guard over test text** (`require("https")` in `test/*.js`) stopped a harmless local helper; helpers belong in `test/fixtures/`.
- **An intermittent hang** of two `akili update` tests on Node 18, once, cause not proven (validation W-1).

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 3.2, Falsifiability item 7, append: "A rule with several members (a compound condition, a list of protected fields) gets one mutation per member; one mutation that breaks them all proves only the first assertion it meets." |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add `changes/model-routing-remote-sync` as a source. Recurrence: T5 shipped four sentences that were false in a tie or without their condition ("the cache is as new or newer", "a newer cache is used", "only replaced by a higher one", a stderr line without `--json`), and its rule walk marked them "yes". Naming the case that would make each sentence false found about ten more. Severity unchanged. |
| Severity | High |
| Status | applied (2026-12-30) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--leader-brief-contract-2 |
| Edit | Add `changes/model-routing-remote-sync` as a source. Recurrence: the T1 brief told the Implementer to drop models without a string id, which the design does not ask for; withdrawn after the first attempt. Severity unchanged. |
| Severity | High |
| Status | applied (2026-12-30) |
