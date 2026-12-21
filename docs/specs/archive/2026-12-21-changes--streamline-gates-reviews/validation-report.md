# Validation Report — Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/streamline-gates-reviews` |
| Date | 2026-12-21 |
| Branch / HEAD validated | `feat/streamline-gates-reviews` @ `75a12b9` |
| Base | `dc045ea` |
| Deliverable / AI Agent | software / no (no eval gate) |
| Auditor | Opus 5.5. The Implementer ran on `sonnet`, so author ≠ auditor. The same session led the execute and test phases |
| Baseline documents | None in this repository: no PRD, TRD, UX/UI design, `general-setup/` or infrastructure contract |

## 2. Summary

**Overall: PASS, with 1 WARN. Ready to archive.**

| Result | Count | What |
|---|---|---|
| PASS | 9 FR, 4 NFR, 5 tasks | Every clause is in the shipped text and has evidence |
| WARN | 1 | W-1: the PR is about three times the size planned |
| FAIL | 0 | |
| BLOCKED | 0 | |

## 3. Task Completion

| Task | Status | Attempts | Reviewer | Evidence re-run | Commit | Result |
|---|---|---|---|---|---|---|
| T1 | `[x]` | 2 | PASS | VERIFIED | `491238e` | PASS |
| T2 | `[x]` | 2 | PASS | VERIFIED | `4db3182` | PASS |
| T3 | `[x]` | 1 | PASS | VERIFIED | `e91d418` | PASS |
| T4 | `[x]` | 1 | PASS | VERIFIED | `9217c00` | PASS |
| T5 | `[x]` | 2 | PASS | VERIFIED | `a5fc9ce` | PASS |

No waiver, skip, HALT or Pivot. Every commit carries the `[SPEC:…]` prefix.

## 4. File Existence

`git diff --name-status dc045ea` matches the `design.md` §4 tree: 6 command and persona files, 4 docs pages, `CHANGELOG.md`, 1 modified test and 1 new test. The only other changes are this spec's own documents. Nothing was deleted. **PASS**

## 5. Build Integrity

Run in this phase, on `75a12b9`:

| Command | Result |
|---|---|
| `npm test` | 3114 pass, 0 fail, 0 skipped |
| `npm run verify:cli` | exit 0: 15 commands, 45 skills, 1 plugin, 8 resources |
| `npm run pack:dry-run` | exit 0 |
| `git diff --check dc045ea` | exit 0 |
| `node bin/akili.js doctor --agents` | exit 0, "No persona drift blocking CI" |

The spec has no runtime behavior, so no environment smoke applies. **PASS**

## 6. Requirement Coverage

The clause-to-task ownership table in `tasks.md` §5 was checked against `requirements.md`: no scenario, `BUT` or `AND IT MUST` clause is unowned. Each shipped rule was then read against its clause.

| Requirement | Where it ships | Negative and strict clauses confirmed in the text | Result |
|---|---|---|---|
| FR-1 Budget rows | `/akili-specify` Step 2.4 | "never estimated, and never added to the authored row"; the three rows "never trigger a stop"; `docs/specs/` "not counted at all" | PASS |
| FR-2 Tripwire | `/akili-execute` §2.4 *Budget Tripwire* | Holds "under `pre-approved` as well as `gated`"; never `auto-approved`; the note is "not worded as a budget-tripwire block"; an auto-approved agent number "is not the user's" | PASS |
| FR-3 Review round | Same bullet, *Review round* | All seven non-round events listed | PASS |
| FR-4 Pre-approval | `/akili-propose` Step 1 *Approval Mode* | "A single 'continue' is not a mandate"; passed gates "are not relabelled"; "a general mandate never does" | PASS |
| FR-5 Factual corrections | Same section | "not applied without the user"; Premise Ledger row goes to the Pivot Protocol; severe `judgment-day` finding "keeps its own stop" | PASS |
| FR-6 Stale closed work | `/akili-execute` *Pivot Protocol* step 3 | A specs-only amendment "does not close while a listed line is still stale" | PASS |
| FR-7 Disqualifiers | `/akili-specify` Step 3.2, `/akili-constitution`, `reviewer.md` | "never a narrower one"; "never filed as `ADVISORY`"; the `[advisory-grade]` limit is kept | PASS |
| FR-8 Clause walk | `/akili-specify` Step 2.2 and 2.5 | Runs before Step 2.5; "the walk is not that item" | PASS |
| FR-9 One definition, in step | All of the above, docs, `CHANGELOG.md`, `leader.md` | Three identical mandate copies (the stated exception); `.agents/` current and untracked | PASS |

| NFR | Evidence | Result |
|---|---|---|
| NFR-1 | Section 5 | PASS |
| NFR-2 | `execution.md` red runs; 103 of 160 contract tests fail on `dc045ea` for assertion reasons | PASS |
| NFR-3 | No diff in `digests.json`, `since=` markers or Kaizen files | PASS |
| NFR-4 | Changed text read in this phase: English | PASS |

**Extra sweep.** The T5 sweep did not search for `pre-approv`, `Approval Mode`, `LOC` or publishing verbs. This phase did, across the commands, personas, docs, `AGENTS.md` and `README.md`. No surviving old rule and no command that publishes under a general mandate was found.

## 7. Linting & Code Quality

The repository has no linter for prose; `git diff --check` is clean.

**4R advisories (never gate).** Carried from `execution.md` and `test-report.md`, the ones most likely to matter first. Two T3 advisories, on the copied-file source and its missing pin, were resolved in T5.

| Lens | Advisory |
|---|---|
| Reliability | Some CHANGELOG tests find their section by loose keys (`/mid-run/`, `/[Cc]lause walk/`). A later entry reusing those words would turn them red. One test added by `/akili-test` uses the same `/mid-run/` key |
| Reliability | *Execution Log Format* does not list `<base>`, the running totals or `budget note:`, although the *Budget Tripwire* requires them |
| Reliability | *Precedence* does not say whether a user-set number stops on reaching it or on passing it |
| Reliability | *Measure* counts only "the task's" untracked files, which assumes each task commits at finalize |
| Readability | `leader.md` and the escalation row in `docs/flow.md` name three hard stops, not the closed list |
| Readability | "Test rows never stop the run" does not mention the older undivided budget, where they count |
| Risk | The `/akili-execute` mandate copies do not mention the named-request approval, so a Leader may ask again. It fails safe |

The remaining wording-level advisories stay in `execution.md` under each task.

## 8. Design Conformance

| Check | Result |
|---|---|
| §9.1 to §9.5 edit sites | All present as designed |
| DD-1 to DD-10 | Followed. `/akili-test` is unedited (DD-7) |
| Execute-time edit, §9.2 *Measure* | Explained in `execution.md` T2 and checked by the Reviewer; changes no requirement |
| Proposal intent, scope, non-goals | Held. The tripwire, 3-attempt ceiling, Reviewer and evidence re-run are intact. The two departures (`leader.md` added, `/akili-test` dropped) are recorded in DD-7 and DD-8 |
| Proposal success criteria | All five met |

**Cross-document figures**, recomputed from git:

| Figure | Recorded | Recomputed | Result |
|---|---|---|---|
| Authored lines | 44 | 44 | PASS |
| Prose lines | 24 | 24 | PASS |
| Test lines at T5 | 909 | 909 | PASS |
| Review rounds | 8 | 8 (2+2+1+1+2) | PASS |
| Premise Ledger | 13 verified, 1 unverified | 14 rows | PASS |
| Own tripwires | 200 lines, 14 rounds | max(76, 200), max(14, 12) | PASS |
| PR size, `tasks.md` §1 | ~335 added lines | 1,053 (44 + 24 + 985 test) | **WARN**, W-1 |

## 9. Test Evidence Summary

`test-report.md` (same day, same code) is PASS: every clause mapped, 0 `PRODUCT_BUG`. It added 11 tests after 29 of 75 deliberate rule changes went unnoticed; all 75 are now caught, confirmed by a second run.

Its main accepted gap stands: tests cannot show that an agent *follows* a rule that is present. `requirements.md` §7 accepts that risk.

## 10. Agent Guide / Constitution Impact

None. `execution.md` records no module created or reshaped, and `AGENTS.md` states none of the changed rules. **PASS**

## 11. Remediation

| ID | Level | Finding | Recommendation |
|---|---|---|---|
| W-1 | WARN | `tasks.md` recommends one PR of ~335 added lines. The branch adds 1,053 by the measure Step 3.3 now uses, past its ~400-line split guideline. 985 of them are tests | Keep one PR and say so in its description: 68 lines of rules and docs to review first, then the tests. Splitting would separate the rules from the tests that pin them. The maintainer decides when opening the PR |

No code or spec change is required.

## 12. Archive Readiness Recommendation

**Ready to archive.** All tasks are `[x]`, nothing failed, and the one WARN concerns how the PR is presented.

```text
/akili-archive changes/streamline-gates-reviews
```
