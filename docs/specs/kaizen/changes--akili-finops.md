# Kaizen Entry — changes/akili-finops

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Date | 2026-12-03 |
| Branch | feat/akili-finops |
| Archive Run | 1 |
| Approval Mode | gated (spec branch: every proposal recorded `pending`; apply on `dev`) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 16 (12 planned + T13–T16 from validation W-1…W-3 and the Aurora MySQL gap) | tasks.md |
| Reviewer FAIL rework attempts | 10 of 34 rounds (T2 ×1, T3 ×1, T4 ×1, T5 ×2, T6 ×1, T7 ×1, T8 ×1, T10 ×1, T13 ×1) | execution.md |
| HALTs / FATAL_FAILs | 0 | execution.md |
| Pivots | 1 (T1: DD-26 comma rule) | execution.md — ## Pivot Record: T1 |
| Budget stops / changes | 3 JC raises (T3 gate; T4 tripwire; validation follow-up) + task cap 15 → 16 for T16. Plan 12 tasks · ≈ 5,500 LOC · 24 rounds → actual 16 · 11,185 · 34 | execution.md — Budget change entries |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 6 (4 both-judge, 2 single-judge confirmed), all folded into the spec before execution | judgment.md — Counts |
| Validation FAIL / WARN | 0 / 5 (W-1…W-4 closed by T13–T16 and a text correction; W-5 Windows clears on push) | validation-report.md §11 |
| AWS calls | 17 (T4) + 8 (T15) + 2 (T16), each list JC-approved before running; 0 unapproved | execution.md — call logs |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--akili-finops-1 — The coverage list was never checked against the pilot's real resource types before the pricing tasks ran.** (Methodology, Medium)
  - Root cause: FR-9's coverage list was drafted from general knowledge, and the only real-world read (T12, pilot run) was ordered after every pricing task (T4–T11). The pilot's likely largest line, Aurora, surfaced only at `/akili-validate`, which added T15 and T16, three JC gates and 10 more Price List calls after the plan had closed.
  - Evidence: validation-report.md §11 W-2; design.md DD-30 ("Pilot: the Aurora writer was the likely largest unpriced line"); tasks.md §2 Task Graph (T12 after T11); execution.md — T15, T16 entries.
  - Standardization: → P1
- **KZ-changes--akili-finops-2 — Price List discovery calls filtered on an assumed attribute value, so they could confirm a guess but never reveal the real one.** (Product, Medium)
  - Root cause: the T15 calls filtered `databaseEngine=Aurora MySQL`; the Aurora MySQL Standard storage and I/O SKUs are listed under `databaseEngine=Any`, so they returned nothing. Only a second list filtered on `usagetype` (the identifier) found them, at the cost of another approval round and T16.
  - Evidence: execution.md — T15 continuation call log (calls 2, 3) and *T16 — AWS call log* (calls A, B); design.md P-24 (amended 2026-12-03).
  - Standardization: → P2

## Noted, not a lesson

- Missed named consumers drove 3 of the 10 Reviewer FAILs (T8 `.mcp.json.example` warnings; T10 CHANGELOG byte-size line; T13 `README.md` per-stack lines). Each was caught by the Reviewer before closing; below the lesson bar, feeds the recurrence check.
- Two KZ-002-class overstatements (T6 IAM row naming an uncalled action; T10 CHANGELOG size) were caught by the Reviewer, not escaped; KZ-002 is working as standardized.
- Real Price List fixtures counted toward LOC until JC's T4 count rule excluded `test/fixtures/**`; budget the count rule at specify time when a spec ships recorded API responses.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` task ordering: when a spec carries a pilot run and a fixed coverage list (types, services, endpoints), schedule the pilot's read-only discovery step (inventory only, no pricing or writes) before the tasks that implement the list, and amend the list from what it finds. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | standardization |
| Target | `.claude/skills/finops/references/coverage.md` |
| Edit | Add under the price table: "Adding a type: the first discovery call filters on `usagetype` plus `regionCode` and `productFamily`, never on an assumed attribute value (`databaseEngine`, `deploymentOption`, …); read those values from the response, then write the selector (P-24: Aurora MySQL Standard is listed under `databaseEngine` `Any`)." |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source `changes/akili-finops` and the note: **recurred (changes/akili-finops: plan ≈ 5,500 LOC, 11,185 authored (2.0×); T1–T3 ran 2.2× plan; three budget raises by JC; tests and verbatim Price List fixtures were the bulk — fixtures excluded from LOC by JC's count rule at T4)**. Severity stays Medium. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | factual-sweep |
| Target | `AGENTS.md` (root; `CLAUDE.md` imports it) — *Repository Purpose* |
| Edit | Stale: "This repository holds the methodology only and has no cloud infrastructure. The hosted AKILI MCP service lives in a separate private repository: do not add MCP server, AWS or deploy code here." → Replacement: "This repository holds the methodology only and has no cloud infrastructure. The hosted AKILI MCP service lives in a separate private repository: do not add MCP server, deploy or infrastructure code here. The one exception is the `finops` skill's scripts, which make read-only, free AWS CLI calls (Price List, CloudFormation reads) through one allowlist in `scripts/lib/aws.cjs`." |
| Severity | Low |
| Status | applied (2026-12-30) |
