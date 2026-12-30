# Kaizen Entry — changes/antigravity-grok-cli

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/antigravity-grok-cli` |
| Date | 2026-12-26 |
| Branch | chore/backlog-trial-archive-kaizen (the spec ran on feat/antigravity-grok-cli, merged by PR #201) |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 10 of 10 | tasks.md |
| Reviewer FAIL rework attempts | 8 (T7 x2; T1, T4, T5, T6, T8, T9 x1) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 9 (C-1 to C-4, S-1 to S-3, N-1, M-1), all fixed; M-1 not re-judged | judgment.md |
| Validation FAIL / WARN | 0 / 4 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--antigravity-grok-cli-1 — A spec run in this repository followed the installed command, not the one in the checkout.** (Product, Low)
  - Root cause: a slash command loads the user-global copy under `~/.claude/commands/`, which changes only on install. `/akili-specify` in this checkout asks for a `Deployed Surface` row on every spec; the installed copy does not mention it, so the row was never written and validation raised W-4.
  - Evidence: validation-report.md — W-4. `grep -c "Deployed Surface" ~/.claude/commands/akili-specify.md` → 0, file dated 2026-12-26 09:56; the checkout's copy has the *Deployed Surface Mode* section. Second occurrence: K-10 in `changes--akili-security.md`.
  - Standardization: → P1

## Noted, not a lesson

- A probe ran `doctor --fix --local` in the worktree after a failed `cd` and wrote two folders there (execution.md — T5, Incident). A probe that writes should stop when `cd` fails.
- Three tasks (T1, T7, T9) failed a review partly because the text stated a host's behavior as fact while the Premise Ledger held it `UNVERIFIED`. Citing the row did not prevent it: T1 cites P-18 and T9 cites all the open rows, while T7 cites none. Related: KZ-changes--docs-refresh-2-34-1.
- T7 passed on its third and last attempt: prose that restates what the CLI computes was compared with the CLI only in review.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | standardization |
| Target | `AGENTS.md` |
| Edit | When a spec runs in this repository, read the command and skill text from this checkout's `.claude/`, not from the installed copy: a slash command loads `~/.claude/`, which can be older than the checkout. |
| Severity | Low |
| Status | applied (2026-12-30) |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-004 |
| Edit | Add source changes/antigravity-grok-cli. Recurrence in four tasks: T5 (a linked or dangling skill folder printed `FIXED` while still absent), T6 (drive-relative paths, URL fragments and a missing `cwd` had no outcome), T7 (placeholder, cross-host and declined-update cases had none), T8 (a role skipped by rule was called a gap). List every input state with its outcome before the first attempt. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--archify-diagrams-2 |
| Edit | Add source changes/antigravity-grok-cli. Recurrence: adding the `grok` member, the design's consumer list missed five surfaces (judgment C-4), and T4 still found six test files that pinned the tool list. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add source changes/antigravity-grok-cli. Recurrence: T9 failed on two false general claims in the docs: a fallback model given as the pick, and "no tool misreads another's install", which a `--commands-only` install disproves. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source changes/antigravity-grok-cli. Recurrence: about 1,300 test lines estimated, 2,008 at T10. Copied fixtures: about 330 estimated, 968 shipped. |
| Severity | Medium |
| Status | applied (2026-12-30) |
