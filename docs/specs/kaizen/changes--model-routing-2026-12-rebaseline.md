# Kaizen Entry — changes/model-routing-2026-12-rebaseline

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Date | 2026-12-24 |
| Branch | feat/model-routing-2026-12-rebaseline |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 7 of 7 | tasks.md |
| Reviewer FAIL rework attempts | 4 (T3, T4, T5, T7 × 1 each) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 3, all fixed (J-1 = B-1, B-2, R2-1 = R-1) | judgment.md |
| Validation FAIL / WARN | 2 / 5 at the first pass; 0 / 2 open | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--model-routing-2026-12-rebaseline-1 — A consumer search over the repository cannot see state already deployed in users' projects.** (Methodology, Medium)
  - Root cause: the Premise Ledger's `consumer` trigger asks for "every reader found by a search over the whole repository". Changing the packaged registry also changes how the tool reads answers files, `AGENTS.md` sections and wrappers it wrote earlier in other projects, and no repository search lists those. The first design therefore had no rule for a recorded mapping whose models were retired: a plain re-run would have written placeholders over a working routing, exit 0.
  - Evidence: judgment.md — Round 1, J-1/B-1 and B-2; Round 2, R2-1/R-1; design.md §13 P-12 (search scope limited to repository paths).
  - Standardization: → P1

## Noted, not a lesson

- **The Leader's brief was wrong three times:** a `max_tokens` quote without its context (T4), a digest claim true only within the same month (T6), and "no network read" (T7). The first two are the unverified-brief class of `changes--cursor-install-target.md`; the third is P4 below.
- **Vendor facts written outside the ledger were the ones that failed.** Validation's F-1 sat in no ledger row, although `tasks.md` §3 forbade that. One occurrence as a mechanism; its effect is counted under P2.
- **Running the documented commands found what reading did not:** T5's roster-replacement trap and T4's `--hosts` trap both came from executing the text.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, Premise Ledger, `consumer` trigger, append: "When the change alters packaged data or a format the tool has already written into users' projects, add a row for that deployed state: run the new version over output of the last release and record what a plain re-run does to it." |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add `changes/model-routing-2026-12-rebaseline` as a source. Recurrence: T4 claimed "An upgrade never changes your models on its own", false for a host with no retired models; two T7 CHANGELOG clauses overstated the fence fix and what a re-run moves; validation F-2 found "Neon has only `-high` and `-xhigh`", false in `agy models` and copied from design §7. Severity unchanged. |
| Severity | High |
| Status | applied (2026-12-30) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-001 |
| Edit | Add `changes/model-routing-2026-12-rebaseline` as a source. Recurrence: a 64,000 `max_tokens` quote was about compaction summaries, while the same guide gives 128,000 for agentic coding (T4); Fable 5.2's effort was written as `high` citing a page that lists `medium` (validation F-1); the 30-day retention note named one of the two models the retention rule covers (W-3). Severity unchanged. |
| Severity | High |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--leader-brief-contract-2 |
| Edit | Add `changes/model-routing-2026-12-rebaseline` as a source. Recurrence: NFR-1 said `akili routing` makes no network read, although the CLI's own update check runs before most commands in a terminal. This is the same false reading as `changes/grokbot-target` FR-7; it was reworded at T7. Severity unchanged. |
| Severity | High |
| Status | applied (2026-12-30) |
