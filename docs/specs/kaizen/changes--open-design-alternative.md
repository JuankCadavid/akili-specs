# Kaizen Entry — changes/open-design-alternative

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Date | 2026-12-26 |
| Branch | feat/open-design-alternative |
| Archive Run | 1 |
| Approval Mode | pre-approved (routine gates) |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 3 of 3 | tasks.md |
| Reviewer FAIL rework attempts | 3 (T1, T2 and T3, one each) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 | execution.md |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | 3, fixed (J-1, J-2, J-13) | judgment.md |
| Validation FAIL / WARN | 0 / 7 findings on the first pass; 0 open | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

No new lesson. Each signal repeats a root cause that already has an ID, so it is recorded below as a `digest-update`.

## Noted, not a lesson

- A severe judgment-day finding was fixed without the pause that the methodology keeps in every mode. The Leader read a mandate to continue as wider than routine gates. It is recorded as a deviation in `judgment.md`.
- A test runner that lists `test/*.test.js` reports 9 fewer passes than `npm test`: `node --test` also runs helper and fixture files. A total is compared with the baseline only when both come from the same command.
- The whole-branch validator found a gap that three task Reviewers did not: the privacy rules were in the skill, but no workflow step applied them.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-004 |
| Edit | Add source changes/open-design-alternative. Recurrence: T2 failed because the local-only rule had no outcome when the local tool is not installed, and validation found that the new safeguard step had no outcome when the user refuses. Walk "tool missing" and "user says no" for every new rule. |
| Severity | High |
| Status | applied (2026-12-30) |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--gate-falsifiability-2 |
| Edit | Add source changes/open-design-alternative. Recurrence: T1 failed because five details of the owner's brief were blurred on the way into the skill; the requirement had already condensed them. The Implementer's brief now names the owner's brief as a source to read, not only the requirement. |
| Severity | High |
| Status | applied (2026-12-30) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--leader-brief-contract-1 |
| Edit | Add source changes/open-design-alternative. Recurrence: T3 added an exception to an ordered fallback while an older unconditional line of that fallback stayed in the same section. The design's edit-site table lists every line that states the old order, and the exception says "instead of", never "before". |
| Severity | Medium |
| Status | applied (2026-12-30) — to the lesson's own entry only; not promoted to the digest: the 10 current rows were kept over it |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-bugfix--init-ctrlc-abort-2 |
| Edit | Add source changes/open-design-alternative. Recurrence: 330 test lines estimated, 950 shipped, for one skill, one reference and four command edits. |
| Severity | Medium |
| Status | applied (2026-12-30) |
