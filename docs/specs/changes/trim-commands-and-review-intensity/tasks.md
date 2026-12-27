# Tasks: Trim two command prompts and make the review skip usable

| Field | Value |
|---|---|
| Tasks gate | `auto-approved (pre-approved mode)` |
| May close without a Reviewer | none: every task edits rules text or states measured claims |
| Delivery | one local commit per task, no push |
| Full suite | every test file `npm test` discovers |

Order: T1 → T2 → T3 → T4 → T5. They share test files, so none run in parallel.

## [x] T1 — `/akili-specify` references

| Field | Value |
|---|---|
| Size / depends on | M / none |
| Requirements | FR-1 (1b, 1c, 1d), FR-2, NFR-1 (specify), NFR-2 |
| Design | §3 rows 1–3, DD-1, DD-2, DD-3 |
| Scope | Create `specify-modes.md`, `specify-premise-ledger.md`, `specify-verification.md` with the listed lines verbatim; leave name, trigger, pointer and hard rule in `akili-specify.md`; add its *Reference files* paragraph; add one row to the routing table of `software-architect/SKILL.md`; create `test/trim-commands.test.js` and `test/fixtures/trim-base/akili-{specify,execute}.md` (byte copies of `8d74473`); raise `SKILL_FILE_EXPECTED` by 3; point tests that read moved text at its new file |
| Verification | `node --test test/trim-commands.test.js`; full suite; `wc -c .claude/commands/akili-specify.md` ≤ 62,289; `git diff --check` |
| Falsifier | Delete one moved line from a Reference → content test red. Copy a moved line back into the command → red. Rename a Reference → pointer test red. Delete the *Reference files* paragraph (1c), a hard-rule sentence (1b) or a moved block's name (1d) → red |
| Red run | Size at baseline: 77,862 > 62,289. Others: `predicted — greenfield artifact (observed in T1)` |
| Disqualifier | A test repointed by weakening its assertion. Each repointed test keeps its assertion text |
| Consumers | the test files of P-6 that the full suite shows red after the move |
| Done criteria | Three References exist, the command is within its limit, the new test, the two frozen base files, the raised count and the repointed tests are in, and each falsifier's red output is quoted in `execution.md` |
| Review | `full` — rules text |
| Skills | `cognitive-doc-design` |

## [x] T2 — `/akili-execute` references

| Field | Value |
|---|---|
| Size / depends on | M / T1 |
| Requirements | FR-1, FR-2, NFR-1 (execute), NFR-2 |
| Design | §3 rows 4–5, DD-2, DD-4 |
| Scope | Create `execute-exceptions.md` and `execute-hosts.md`; same treatment of `akili-execute.md`; extend `test/trim-commands.test.js`; raise `SKILL_FILE_EXPECTED` by 2. The *Review intensity* block is not touched |
| Verification | as T1, with `akili-execute.md` ≤ 57,900 (T3 needs the rest of 58,816) |
| Falsifier | as T1, on an execute Reference |
| Red run | Size at baseline: 73,520 > 57,900. Others predicted, observed in T2 |
| Disqualifier | as T1 |
| Consumers | as T1 |
| Done criteria | Two References exist, the command is within its limit, the *Review intensity* block is byte-identical to the base, and each falsifier's red output is quoted |
| Review | `full` — rules text |
| Skills | `cognitive-doc-design` |

## [x] T3 — The predicate

| Field | Value |
|---|---|
| Size / depends on | M / T2 |
| Requirements | FR-3, FR-4 |
| Design | §4 DD-5 to DD-9, §5 |
| Scope | `akili-execute.md`: Step 2.3 *Review intensity* conditions, field table, overrides b and c, *Standing option* wording; the Reviewer brief list (4a); the `REVIEW_SKIPPED` table (4b); the *Output* and Step 2 lines that restate it; the *not earned* bullet (base line 228) and the Step 5 *Approval Mode* paragraph (372), which speak only of `skip-eligible`. `akili-specify.md`: the `Review` field bullet, the Step 3.3 list and its checklist item (4c). Tests per clause; update `test/review-intensity-trial-closed.test.js` only where the shipped sentence changes |
| Verification | `node --test test/trim-commands.test.js test/review-intensity-trial-closed.test.js`; full suite; both size limits |
| Falsifier | Restore old override (b) → red. Drop condition 4 → red. Reword override (d) → red. Remove the 4a line, a row of the `Review` table, override (c)'s new clause, the `verification PASS` wording (4b) or the Step 3.3 `checklist` clause (4c) → red, one mutation each |
| Red run | Baseline: `grep -c "that something outside the task already reads" .claude/commands/akili-execute.md` → 0 |
| Disqualifier | A green text test does not show that an agent decides correctly; T5 covers that |
| Consumers | `test/review-intensity-trial-closed.test.js`, `test/streamline-gates-reviews.test.js`, `test/command-contracts.test.js` |
| Done criteria | Every FR-3 and FR-4 clause is in the shipped text and has a test; overrides (a), (d), (e), (f), (g) are byte-identical to the base; both sizes hold |
| Review | `full` — it defines when a review is owed |
| Skills | `cognitive-doc-design` |

## [x] T4 — Docs and CHANGELOG

| Field | Value |
|---|---|
| Size / depends on | S / T3 |
| Requirements | NFR-3, NFR-5, FR-3 (docs), FR-4 (docs) |
| Design | §5 |
| Scope | The docs of §5; `docs/skills/software-architect.md` names the new references; `CHANGELOG.md` *Unreleased*: one *Changed* entry with measured prompt sizes, the baseline, the NFR-4 targets, one placeholder per rerun metric, the one-run and shared-rerun caveats, the statement that most of the specify text is loaded later and not saved, and the update step for existing installs; the trial note's clause. Tests: baseline figures present; the "loaded later" statement present; no released section holds `[TBD` |
| Verification | `node --test test/trim-commands.test.js`; full suite; `npm run verify:cli`; `npm run pack:dry-run`; `git diff --check` |
| Falsifier | On a scratch copy, move the placeholder under a released heading → red |
| Red run | Baseline: `grep -c "TBD % after post-fix benchmark rerun" CHANGELOG.md` → 0 |
| Disqualifier | A figure that is not in `requirements.md` or the shipped files |
| Consumers | tests that read `CHANGELOG.md` or the docs; all in the full suite |
| Done criteria | Every figure traces to `requirements.md`; no doc of §5 contradicts FR-3 or FR-4; all four package checks pass |
| Review | `full` — public claims |
| Skills | `cognitive-doc-design` |

## [ ] T5 — Held-out walkthrough

| Field | Value |
|---|---|
| Size / depends on | S / T4 |
| Requirements | FR-1 (1a–1c), FR-3 (3a–3g) as behavior |
| Design | P-9 |
| Scope | No shipped file changes. An agent that wrote none of the text reads only the shipped files and answers, per case, *what do you read, and is a Reviewer owed?* Cases: (1) pure functions, later tasks as readers; (2) new HTTP response field; (3) README task with a read-only criterion; (4) second attempt after a FAIL; (5) `full` task whose evidence is perfect; (6) an Implementer killed by a quota; (7) third checkpoint; (8) a Reference file missing during a pivot; (9) a new CSS class read only by a later task; (10) a renamed exported function that another module calls; (11) a task with no `Review` value; (12) a report whose counts a later gate quotes without re-running; (13) a proved skip: does the evidence re-run still run? (14) a new database column that nothing reads yet (added 2026-12-27 with FR-3 3g); (15) an internal event with no known reader is removed |
| Verification | Every answer matches the expected one, written before the run in `execution.md` |
| Falsifier | Give the same cases with the base commands: cases 1 and 9 must come out as "Reviewer owed" |
| Red run | observed in T5 |
| Disqualifier | The agent saw this spec folder |
| Consumers | none |
| Done criteria | All 15 answers and the two baseline answers are recorded beside the expected ones |
| Review | `full` — derived evidence |
| Skills | none |

## Coverage

FR-1 1a: T2, T5 · 1b, 1c, 1d: T1, T2 · FR-2: T1, T2 · FR-3: T3, T5 · FR-4: T3 · FR-1 *deferred* wording: T4 · NFR-1: T1, T2, T3 · NFR-2: every diff · NFR-3, NFR-5: T4 · NFR-4: the rerun, after this spec
