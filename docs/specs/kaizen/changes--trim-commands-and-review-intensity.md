# Kaizen Entry — changes/trim-commands-and-review-intensity

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-commands-and-review-intensity` |
| Date | 2026-12-27 |
| Branch | feat/trim-commands-review-intensity |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-27) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 5 of 5 | tasks.md |
| Reviewer FAIL rework attempts | 2 (T1, T5 × 1 each) | execution.md |
| Evidence mismatches | 1 (T3, full suite) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0; 1 requirement amendment approved by JC (FR-3 override b) | execution.md |
| Budget tripwire | 0. Authored 73 / 130, rounds 11 / 8, test lines 729 / 300 | execution.md — *Final totals* |
| PRODUCT_BUGs | 1 (minor, fixed) | test-report.md |
| Judgment-day severe findings | 3 confirmed, 1 suspect | judgment.md |
| Validation FAIL / WARN | 0 / 3 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` / `REVIEW_SKIPPED` | 0 / 0 | execution.md |
| Escaped defects | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--trim-commands-and-review-intensity-1 — Text moved word for word can still break the sentences that stay behind.** (Methodology, Medium)
  - Root cause: the checks compared lines, and the Leader and a Reviewer checked that a phrase was in the base, not that its target was still beside it. "The runtime table", "(step 3)" and "this canonical condition" kept their words and lost their target.
  - Evidence: execution.md — T5 attempt 1 (Reviewer FAIL, issue 1); test-report.md §8.
  - Standardization: → P1 (upstream)
- **KZ-changes--trim-commands-and-review-intensity-2 — A narrowed rule loses cases one at a time.** (Methodology, High)
  - Root cause: the new override (b) and condition 3 were written from the case they should let through, not from the list they replaced. New stored fields, removals, API requests and edited tests were each found by a later reader, in four separate passes.
  - Evidence: execution.md — *Spec gap* and T3 attempt 3; validation-report.md — W-1, W-3.
  - Standardization: → P2 (upstream)

## Noted, not a lesson

- **A slow suite was load, not a defect.** Full runs took 73 s to 424 s, depending on two sibling sessions running their own suites. `os.tmpdir()` holds about 13,500 folders left by tests, mostly `release-next` and `sync-nestjs`; those tests do not clean up.
- **A held-out agent is not blind.** Commit subjects and memory load into every agent, so a commit subject can give an answer away.
- **Two halves of a comparison need the same words.** The walkthrough's base case said "exported" and the new one did not; a follow-up case closed it.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 3.2, for a task that moves text: list every phrase left behind or in another file that points at the moved text by name, position or number ("below", "that table", "step 3", an italic block name), and check that a reader reaches the target from there. A phrase that is unchanged is not evidence that it resolves. |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 2.2, when a rule that forces a check is narrowed: walk each item of the old rule against added, changed, removed and "no reader yet", and write the new rule's answer for each. An item whose answer changes is named to the user at the gate. |
| Severity | High |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-004 |
| Edit | Add source changes/trim-commands-and-review-intensity. Recurrence: T1's read triggers were single moments, so a spec resumed at a later phase reached none of them, and the missing-file rule overrode three existing fallbacks. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source changes/trim-commands-and-review-intensity. Recurrence: test lines estimated at 300, 729 shipped in two new files. |
| Severity | Low |
| Status | applied (2026-12-30) |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add source changes/trim-commands-and-review-intensity. Recurrence: the Leader wrote "the move did not create them" about six citations after searching for the words only; three were broken. The T5 Reviewer caught it. |
| Severity | Medium |
| Status | applied (2026-12-30) |
