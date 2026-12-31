# Kaizen Entry — changes/streamline-gates-reviews

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Date | 2026-12-21 |
| Branch | feat/streamline-gates-reviews |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-21) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 5 of 5 | tasks.md |
| Reviewer FAIL rework attempts | 3 (T1, T2, T5 × 1 each) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 (1 execute-time clarification, `design.md` §9.2 *Measure*) | execution.md — T2, Decisions made |
| Budget tripwire | 0. Authored 44 / 50, rounds 8 / 9; test lines 909 / ~250 (reported only) | execution.md — §3 |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 0 confirmed, 2 suspect (both fixed) | judgment.md |
| Validation FAIL / WARN | 0 / 1 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--streamline-gates-reviews-1 — A clause test built from a phrase fragment survives when the rule's verb is inverted.** (Methodology, Low)
  - Root cause: the author's assertions matched text that starts after the verb or the "not", and the falsifiers mostly deleted phrases or changed values. Deleting a phrase removes the fragment and goes red; inverting the word before it does not. "The run **continues** when …" and "do **not** always stop" left all 149 tests green. This refines KZ-changes--video-production-hardening-1, whose walk only *removes* phrases.
  - Evidence: test-report.md §5, *Mutations only the new tests catch* (29 of 75).
  - Standardization: → P1 (upstream)
  - Recurrence, recorded 2026-12-30: `changes/pre-deploy-security-gate` (its P2); severity raised to Medium.
- **KZ-changes--streamline-gates-reviews-2 — A phrase sweep cannot find two new definitions that disagree.** (Methodology, Medium)
  - Root cause: T2 and T3 each wrote the copied-file rule, with different places to record the source. A sweep looks for old wording, and both texts were new. T3's Reviewer saw the mismatch and filed it as `ADVISORY`, because FR-9 (one definition) belonged to T5; nothing carried it there. T5's Reviewer failed it.
  - Evidence: execution.md — T3 ADVISORY bullet 2; T5 attempt 1 (Reviewer FAIL) and *Decisions made*, process note.
  - Standardization: → P2 (upstream)

## Noted, not a lesson

- **Pending items this spec already delivers.** Their text is in the shipped rules, so the next apply pass on `dev` can close them instead of sending them upstream; `upstream` items skip the re-verify probe, so nothing else would catch it. This branch does not touch their status.
  - `changes--usage-guard-panel.md` P1: `/akili-execute` *Pivot Protocol* step 3.
  - `changes--video-production-qa.md` P2: `/akili-specify` Step 3.2 and `reviewer.md`. Its P1 targets `docs/specs/general-setup/task.md`, which this repository does not have.
  - `changes--openseo-integration.md` P4: `/akili-specify` Step 2.2 *Clause walk*.
- **Quantifier against its own example.** T1 attempt 1 said "one publishing action" beside an example naming two. Single occurrence.
- **Loose CHANGELOG test keys.** Some tests find their section by a word such as "mid-run". No failure yet; feeds the recurrence check against the `AGENTS.md` rule on CHANGELOG tests.
- **First run under the calibrated tripwire.** Test lines ended at 3.6 times the estimate with no stop, as designed. Under the old rule they would have stopped the run at T2.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 3.2, for clause-level contract tests: the mutation walk also **inverts** each rule, not only removes it — flip the verb, drop or add the "not", turn "only" into "also" — in every file that states the rule. An assertion includes the verb and the negation, never a fragment that starts after them. |
| Severity | Low |
| Status | upstreamed (2026-12-26, docs/specs/kaizen/upstream-2026-12-26.md) |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 3.2, when a spec adds rules to more than one file: the last rules task runs a **definition check** — list each new rule with the one sentence that defines it, and read every other mention against that sentence. A Reviewer who finds two that disagree reports it as a `FAIL`, or as a forward pointer to the task that owns the single-definition requirement, never only as `ADVISORY`. |
| Severity | Medium |
| Status | upstreamed (2026-12-26, docs/specs/kaizen/upstream-2026-12-26.md) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add `changes/streamline-gates-reviews` as a source. Recurrence note: "recurred (changes/streamline-gates-reviews: the T5 CHANGELOG said the clause walk covers 'each relaxing design row' when the rule also covers error rows and flow steps, and six more clauses needed correcting; caught by the Leader's quote-check before review. Three Implementer reports miscounted their own new tests)". Severity stays High. |
| Severity | High |
| Status | applied (2026-12-26) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--leader-brief-contract-2 |
| Edit | Add `changes/streamline-gates-reviews` as a source. Recurrence note: "recurred (changes/streamline-gates-reviews T2: the design prescribed `git diff --numstat <base>` as the line measure without running it in the state where the rule fires, before the task's commit, where new files are untracked and count as 0. One rework round. A command that rules text prescribes is run once in that state)". Severity stays High. |
| Severity | High |
| Status | applied (2026-12-26) |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add `changes/streamline-gates-reviews` as a source. Recurrence note: "recurred (changes/streamline-gates-reviews: ~250 test lines estimated, 909 at the end of execute and 985 after `/akili-test`, one assertion per clause plus docs pins. It no longer stops a run, but it made the PR 1,053 lines against ~335 planned, validation W-1)". Severity stays Medium. |
| Severity | Medium |
| Status | applied (2026-12-26) |

## Apply Pass — 2026-12-26

- Scope set by JC on 2026-12-26: P1–P5 of this file, plus closing the items under *Noted, not a lesson* that the shipped rules already deliver. No other pending item was touched, including those that share a target with P3 or P5.
- **Branch Context:** the pin is `Integration Branch: dev`. The pass ran on `chore/backlog-trial-archive-kaizen`, not on a `dev` checkout. JC's instruction treats it as the `kaizen/apply-*` branch of `AGENTS.md` (*Kaizen Loop*): it was cut from `origin/dev` at `501dae9`, and its edits land only through a PR into `dev`.
- **Re-verify:** P3, P4 and P5 each target one live digest row, and this entry is their source. P1 and P2 are `upstream`, exempt from the probe.
- **Digest:** three rows updated, none added or retired; it stays at 10. Severities and statuses are unchanged.
- **Closed as `superseded`** (the text shipped before this pass, so nothing was written): `changes--usage-guard-panel.md` P1, `changes--openseo-integration.md` P4, `changes--video-production-qa.md` P1 and P2. The evidence is in each item's `Status`.
