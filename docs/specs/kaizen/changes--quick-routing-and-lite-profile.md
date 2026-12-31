# Kaizen Entry — changes/quick-routing-and-lite-profile

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Date | 2026-12-27 |
| Branch | feat/loop-performance-routing (spec branch) |
| Archive Run | 1 |
| Approval Mode | pre-approved (JC, 2026-12-27) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 6 | tasks.md |
| Reviewer FAIL rework attempts | 10 (T1 x2, T2 x1, T3 x2, T4 x2, T5 x2, T6 x1) | execution.md |
| HALTs / FATAL_FAILs | 0 | execution.md |
| Pivots | 1 (JC extended LITE to live software) | execution.md, *Pivot Record* |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 9 (JD-1 to JD-6, JD-15, JD-16, JD-25) | judgment.md |
| Validation FAIL / WARN | 0 / 2 at the close; both audits first returned FAIL on spec text | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md, validation-report.md |

## Lessons

- **KZ-changes--quick-routing-and-lite-profile-1 — A rule in a shared reference does nothing if the command that must obey it does not read that section.** (Methodology, Medium)
  - Root cause: the check of a wrong `Deployed Surface: no` was written under *LITE gate*, while `/akili-execute` reads only *Execution*, *Close*, *Escalation* and *Live software*. The text was correct, so tests that looked for the sentence passed. The next attempt fixed the place but did not give the Reviewer the diff the check needs.
  - Evidence: execution.md, T5, attempts 1 and 2.
  - Standardization: → P1

- **KZ-changes--quick-routing-and-lite-profile-2 — A rule that switches safety controls off was built from hints that dangerous systems also show.** (Methodology, Medium)
  - Root cause: the "local app" test accepted a localhost bind. A live app behind a proxy binds there too, so it could skip all 15 controls. The design was checked against the case it was written for, a new local app, and not against a live system with the same hints. It took two rounds to close.
  - Evidence: judgment.md, JD-15 and JD-25.
  - Standardization: → P2

## Noted, not a lesson

- One loose word ("waived review" for "waived last review") spread to ten places in the docs and three in the rules and requirements (execution.md, T6 attempt 1 and *Correction after T6*). It feeds KZ-002.
- 27 of 38 mutations of new rule text stayed green on T5's first attempt, and 32 of 46 on T6's. The brief did not ask for one assertion per obligation.
- Three full-suite runs overlapped the next attempt's edits and could not be counted.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` design checklist: "For each obligation placed in a shared reference, name the command step that reads that section and the input the check needs. An obligation no step reads is a design gap." |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `judgment-day` review criteria: "For each rule that turns a safety check off, describe a dangerous system that shows the same signals. If one exists, the rule needs a positive statement, not a hint." |
| Severity | Medium |
| Status | upstreamed (2026-12-30, docs/specs/kaizen/upstream-2026-12-30.md); delivered by bugfix/known-errors-round4 |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--persona-upgrade-3 |
| Edit | Add source `changes/quick-routing-and-lite-profile` and the recurrence note: "the Reviewer found FR-1 in tension with FR-3 and FR-6; the Leader amended three approved requirements without the Pivot stop. JC accepted it later." |
| Severity | Medium |
| Status | applied (2026-12-30) — to the lesson's own entry only; not promoted to the digest: the 10 current rows were kept over it |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source `changes/quick-routing-and-lite-profile` and the recurrence note: "about 917 test lines against 250 estimated in the first part, and 182 against 140 after the reopening." |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--archify-diagrams-2 |
| Edit | Add source `changes/quick-routing-and-lite-profile` and the recurrence note: "`Consumers` missed `assets/flow/akili-flow.json`, which quotes command prose; T2 was committed with `test/flow-data.test.js` red because only the listed suites ran." |
| Severity | Medium |
| Status | applied (2026-12-30) |
