# Kaizen Entry — changes/model-routing-mcp-endpoint

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-mcp-endpoint` |
| Date | 2026-12-25 |
| Branch | docs/model-routing-mcp-endpoint |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 1 of 1 | tasks.md |
| Reviewer FAIL rework attempts | 0 | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 1, fixed (J-1) | judgment.md |
| Validation FAIL / WARN | 0 / 1 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--model-routing-mcp-endpoint-1 — A value the other side negotiates is not proved by one request that already contains it.** (Methodology, Medium)
  - Root cause: premise P-1 cited an `initialize` response of `2025-03-26` to a request that asked for `2025-03-26`. The server echoes the version it is asked for, so the reading repeated the question. The row did not show the request value, so the gap was not visible.
  - Evidence: judgment.md J-1 (both judges); design.md P-1 as corrected.
  - Standardization: → P1

## Noted, not a lesson

- `npm run export:model-routing -- --check` needs a file argument; a brief that quotes it without one cannot be run as written.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, Premise Ledger citation rule (f), append: "A row about a value the other side negotiates or echoes (a protocol version, a locale, a format) quotes the value sent, and is run with at least one other value and one invalid value." |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |
