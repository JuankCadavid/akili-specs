# Kaizen Entry — changes/pre-deploy-security-gate

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/pre-deploy-security-gate` |
| Date | 2026-12-26 |
| Branch | feat/pre-deploy-security-gate |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 2 of 2 | tasks.md |
| Reviewer FAIL rework attempts | 2 (T1 ×1, T2 ×1) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 7, fixed (J-1 to J-7) | judgment.md |
| Validation FAIL / WARN | 0 / 1 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--pre-deploy-security-gate-1 — A waiting state needs its exit designed with it: who acts, where the result is written, and which step reads it.** (Methodology, Medium)
  - Root cause: the design defined `PENDING` and `NOT CLEARED` by how a control enters them. The exit was one phrase, "runs again". So a deploy waited for a verdict that comes only after its own task closes, and a re-run would read the same `PENDING` row again.
  - Evidence: judgment.md J-3; execution.md T1, the clarification in attempt 1 and Reviewer issue 1. Three finds, by three different readers.
  - Standardization: → P1

## Noted, not a lesson

- `npm run export:model-routing -- --check` needs a file argument; a brief quoted it without one again (first noted in `changes/model-routing-mcp-endpoint`).

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, *Clause walk*, append: "A state that waits (pending, blocked, not cleared) also names its exit: who acts, where the result is recorded, and which later step reads it. Walk one item from entry to exit." |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--streamline-gates-reviews-1 |
| Edit | Add `changes/pre-deploy-security-gate` as a source. Recurrence: in T1 attempt 1, 21 of 23 Reviewer mutations stayed green, among them "need not verify a signature" and "continues on a mismatch". Pinning the 15 control rows as exact rows closed the class. Severity raised from Low to Medium. |
| Severity | Medium |
| Status | applied (2026-12-30) — to the lesson's own entry only; not promoted to the digest: the 10 current rows were kept over it |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-004 |
| Edit | Add `changes/pre-deploy-security-gate` as a source. Recurrence: an unlisted control state fell through to `CLEARED` (J-7), and a missing reference with an absent row had no outcome (T1 Reviewer issue 3). Severity unchanged. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | guide-sync |
| Target | `AGENTS.md` → *Development Rules* |
| Edit | "**Pre-Deploy Gate:** every spec records `Deployed Surface: yes` or `no — <reason>`; a deployed change passes the 15 controls of `software-architect` → `references/pre-deploy-gate.md` before production traffic. Commands point to that file and never copy the controls." |
| Severity | Low |
| Status | applied (2026-12-30) |
