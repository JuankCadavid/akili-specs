# Kaizen Entry — changes/video-production-qa

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/video-production-qa` |
| Date | 2026-12-20 |
| Branch | JuankCadavid/video-production-qa (spec branch; the apply-capable branch is `dev`) |
| Archive Run | 1 |
| Approval Mode | pre-approved (Juan Carlos, 2026-12-20) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 11 | tasks.md |
| Reviewer FAIL rework attempts | 8: T1, T2, T3, T4, T6 (implicit FAIL, a pinned test went red), T7, T10, T11, once each | execution.md |
| HALTs / FATAL_FAILs | 0 | execution.md |
| Pivots | 0 | execution.md |
| Budget tripwires | 1 (LOC ~938 vs ~830 after T4; re-baselined to ≈ 1,000, final 992) | execution.md — Budget tripwire after T4 |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | ESCALATED after two rounds; residue fixed by owner decision | judgment.md |
| Validation FAIL / WARN | 1 / 3 at the first pass (NFR-1 own words; qa-gate order, FR-11 wording, report figures), all remediated | validation-report.md §11 |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 against a skip record. The NFR-1 residue escaped every per-task Reviewer and was caught at validate | validation-report.md |

## Lessons

- **KZ-changes--video-production-qa-1 — A task Disqualifier that restates an NFR narrowed its failing condition, so a Reviewer filed the NFR's own failure as ADVISORY.** (Product + Methodology, Medium)
  - Root cause: NFR-1 fails on "a sentence-level translation **or a reproduced list order**" anywhere. T8's Disqualifier restated it at group level only ("checklist items reordered back into source order"). The T8 Reviewer named the exact residues that validate later FAILed: teardown *Craft notes* / *To make ours* order, and TL3/TL4 echoes. It listed them under ADVISORY ("RISK (own words)") because the narrowed Disqualifier did not hold. The T7 Reviewer did the same for the pixel-format echo, and the Measurements row order also reached validate.
  - Evidence:
    - execution.md — T8 entry, ADVISORY bullets 1–2.
    - validation-report.md §11 items 1–6.
    - tasks.md — T8 Disqualifier.
    - requirements.md — NFR-1.
  - Standardization: → P1 (local), P2 (upstream)

## Noted, not a lesson

- **Requirement obligations shortened at write time** (recurrence, recorded as P3):
  - T3: design §7.1 said "keep" where FR-1 said "under version control".
  - T4: Attribution dropped three FR-12 statements.
  - T7: DD-8's 9:16 values were simplified.
- **Summary-surface overstatement** (recurrence, P4): T11 — the doc page's marker claim and the CHANGELOG's "observed" sizes.
- **Test LOC per clause ~13, not the budgeted ~8**, which fired the tripwire (recurrence, P5).
- **A parallel Implementer broke a test that pins a sentence** (T6, `FR-2 Output flag`): it inserted a clause inside the pinned sentence. Caught as an implicit FAIL. Not repeated.
- **The remediation Implementer had no read permission on the `/tmp` source files**, so the own-words source comparison could only run in the auditor. A brief that owes a source comparison could confirm the worker can read the source first. Seen once.
- **Three counts in the spec's own reports were wrong** (test-report and execution.md review rounds). Caught by the cross-document figure check at validate.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | standardization |
| Target | `docs/specs/general-setup/task.md` |
| Edit | Under the Disqualifier field guidance, add: "A Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower slice; when a Reviewer finds an instance of the requirement's own failing condition, it is a FAIL, never an ADVISORY." |
| Severity | Medium |
| Status | superseded (2026-12-26: the target `docs/specs/general-setup/task.md` does not exist in this repository, and changes/streamline-gates-reviews delivered the rule at its source — `.claude/commands/akili-constitution.md:351`, the `task.md` template: "the rule that a Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one"; the FAIL-never-ADVISORY half is in `.claude/templates/reviewer.md:36`) |

### P2

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` Step 3.2 task-quality rules and `.agents/reviewer.md`: a task Disqualifier that restates a requirement keeps its full failing condition; a Reviewer finding that matches a requirement's failing condition is a FAIL even when the task's narrower Disqualifier does not hold (changes/video-production-qa: NFR-1 list-order residues were filed ADVISORY at T7/T8 and failed validation). |
| Severity | Medium |
| Status | superseded (2026-12-26: already delivered by changes/streamline-gates-reviews — `.claude/commands/akili-specify.md:490`: "A Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one"; `.claude/templates/reviewer.md:36`: "A finding that meets the failing condition of a requirement the task covers is a `FAIL` issue on that requirement's own failing condition, even when the Disqualifier is narrower and does not hold; it is never filed as `ADVISORY`.") |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--gate-falsifiability-2 |
| Edit | Add source `changes/video-production-qa` and the recurrence note: "T3 lock file 'under version control' (design cell had shortened it to 'keep'), T4 three FR-12 Attribution statements, and T7 DD-8 9:16 values were dropped or shortened, each caught by the task Reviewer at a cost of one rework round." |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add source `changes/video-production-qa` and the recurrence note: "T11 doc page claimed every tool-specific command carries the marker, and the CHANGELOG called a reported figure 'observed'; one rework round." |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source `changes/video-production-qa` and the recurrence note: "text-contract clause tests ran ~13 lines each against ~8 budgeted (715 vs ~476 test LOC); fired the budget tripwire after T4." |
| Severity | Medium |
| Status | applied (2026-12-30) |
