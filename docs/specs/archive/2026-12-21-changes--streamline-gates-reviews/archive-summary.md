# Archive Summary: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/streamline-gates-reviews` |
| Branch | `feat/streamline-gates-reviews` (local only: not pushed, no PR) |
| Archive commit base | `babdfaf` |
| Approval Mode | `pre-approved (JC, 2026-12-21)` |

## 2. Original Spec Path

`docs/specs/changes/streamline-gates-reviews/`

## 3. Archive Date

2026-12-21

## 4. Final Status

**Delivered.** All five tasks are done. Validation: PASS with 1 WARN, 0 FAIL. Tests: 3114 of 3114.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | The budget has separate rows for authored, test, prose and copied lines; copied files are measured |
| FR-2 | A run stops only past 1.5× the estimate and at least 150 lines or 3 rounds above it, or for a task outside the approved list |
| FR-3 | One definition of a review round |
| FR-4 | Pre-approval can start mid-run; hard stops are a closed list that includes publishing |
| FR-5 | Single-answer factual corrections do not pause a pre-approved run |
| FR-6 | A pivot or approved amendment names the closed work it makes stale |
| FR-7 | A Disqualifier keeps its requirement's whole failing condition |
| FR-8 | Design rows are walked against their clause before the design gate |
| FR-9 | Each rule is defined once; docs, tests and personas are in step |
| NFR-1 to NFR-4 | Gates green, tests seen red first, release-owned files untouched, English |

## 6. Files Changed Summary

13 files, 1,053 insertions and 28 deletions over `dc045ea`, excluding `docs/specs/`.

| Area | Files | Added |
|---|---|---|
| Commands | `akili-propose.md`, `akili-execute.md`, `akili-specify.md`, `akili-constitution.md` | 42 |
| Personas | `leader.md`, `reviewer.md` | 2 |
| Docs | `docs/commands/akili-{propose,specify,execute}.md`, `docs/flow.md`, `CHANGELOG.md` | 24 |
| Tests | `test/streamline-gates-reviews.test.js` (new, 108 tests), `test/command-contracts.test.js` | 985 |

## 7. Test Evidence Summary

`test-report.md`: PASS, 0 `PRODUCT_BUG`. The author's 97 tests missed 29 of 75 deliberate rule changes. Eleven tests were added, and all 75 are now caught.

## 8. Validation Summary

`validation-report.md`: PASS with 1 WARN. Every clause was read against the shipped text, and the recorded figures were recomputed from git.

## 9. Accepted Warnings Or Follow-Ups

| # | Item | Route |
|---|---|---|
| 1 | W-1: the PR adds 1,053 lines against ~335 planned; 985 are tests | JC, when opening the PR. Recommended: one PR, reviewing the 68 lines of rules and docs first |
| 2 | Open advisories: loose CHANGELOG test keys, *Execution Log Format* missing the new fields, the user-set tripwire boundary, partial hard-stop lists in `leader.md` and `docs/flow.md` | Follow-up proposal if JC wants one. Listed in `validation-report.md` §7 |
| 3 | An agent may misread a rule that is present | Accepted in `requirements.md` §7. Kaizen entries record budget stops |
| 4 | Persona digests and `since=` markers for the edited sections | `scripts/release.js`, at the next release |
| 5 | Push, PR into `dev`, release | JC |

## 10. Historical Notes

- Three tasks needed a second attempt (T1, T2, T5): a publishing sentence that contradicted its example, a line measure that missed new files, and a rule defined twice in conflict.
- Budget: 44 of 50 authored lines and 8 of 9 review rounds. No stop, HALT, Pivot, waiver or skip.
- One execute-time spec edit: the *Measure* row of `design.md` §9.2.
- This spec ran under the rules it was changing, so `design.md` §12 wrote its own stop numbers out.

## 11. Diagrams

None. The spec has no diagram folder or slot, and no baseline diagram became stale.
