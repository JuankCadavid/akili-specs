# Design: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Depth | Standard, compact |
| Requirements | `requirements.md` (FR-1 to FR-9, NFR-1 to NFR-4) |
| Verified at | `49f18be` |
| Lessons applied | KZ-004, KZ-005, KZ-002, KZ-changes--gate-falsifiability-2, KZ-changes--leader-brief-contract-2 |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-21, after design review. `judgment.md`: `fixed, not re-judged` |

## 2. Executive Summary

Each rule gets one home. The estimate lives in `/akili-specify` Step 2.4, the thresholds and round definition in the `/akili-execute` Budget Tripwire bullet, and the hard-stop list in `/akili-propose` Step 1. Everything else cites those by name.

## 3. Architecture Overview

| Rule | Defined in | Cited by |
|---|---|---|
| Budget rows and what they count (FR-1) | `akili-specify.md` Step 2.4 | `akili-execute.md` Budget Tripwire |
| Thresholds, review round, at-stop behavior (FR-2, FR-3) | `akili-execute.md` §2.4, *Budget Tripwire* | `akili-specify.md` Step 2.4, docs |
| Pre-approval, hard stops, factual corrections (FR-4, FR-5) | `akili-propose.md` Step 1, *Approval Mode* | `akili-specify.md`, `akili-execute.md` Step 5, `docs/flow.md` |
| Stale closed tasks (FR-6) | `akili-execute.md` *Pivot Protocol*, step 3 | docs |
| Disqualifier scope (FR-7) | `akili-specify.md` Step 3.2 (writing); `reviewer.md` *Audit Checklist* (judging) | `akili-constitution.md` Step 7, `task.md` item |
| Clause walk (FR-8) | `akili-specify.md` Step 2.2 guideline | Step 2.5 summary, Verification Checklist |

## 4. Extended Directory Structure

```text
.claude/commands/   akili-propose.md  akili-specify.md  akili-execute.md  akili-constitution.md
.claude/templates/  reviewer.md  leader.md
docs/               flow.md  commands/akili-{propose,specify,execute}.md
test/               command-contracts.test.js (mandate constant)
                    streamline-gates-reviews.test.js (new)
CHANGELOG.md
```

## 5. Data Model · 6. API Design · 7. Backend · 8. Frontend

Not applicable: text only.

## 9. Edit Design

### 9.1 `akili-propose.md` Step 1, *Approval Mode*

| Site | Change |
|---|---|
| `pre-approved` bullet | Replace "explicit up-front user mandate" with an explicit mandate given up front or mid-run. A mid-run mandate updates the row with who, date, wording and the gate it applies from; earlier gates keep their record; a single "continue" is not a mandate |
| "Pre-approval covers routine progress" bullet | Becomes the closed list of FR-4. Publishing item: "push, PR, merge into a shared branch, tag, release or publish". Then: an explicit request naming that action, in the mandate or in a separate message, approves that action only; a general mandate never does. Then: a stop that a command defines for itself also holds |
| "No mandate widens" bullet | The parenthesis gains `/akili-quick` escalations and the publishing item, so it matches the closed list. The same sentence changes in both `akili-execute.md` copies |
| New bullet | FR-5, naming `/akili-specify` *Correction Closure* and two exclusions: a refuted Premise Ledger row goes to the Pivot Protocol, and a severe `judgment-day` finding keeps its own stop |
| Review Checklist item | Drops nothing; adds the mid-run gate when the mandate came mid-run |

### 9.2 `akili-execute.md`

| Site | Change |
|---|---|
| §2.4 *Budget Tripwire* | The first line keeps the stop rule, the mandate sentence and "The tripwire is never logged `auto-approved`.", because the existing test reads that line. Nested lines hold the rest, listed below the table |
| Step 5 *Approval Mode* | Mandate sentence updated. The partial list ("a **HALT**, a Pivot, a budget tripwire, or a `FATAL_FAIL` always stops") becomes a citation of the hard-stop list. Adds: an overrun below the tripwire is routine and the summary shows totals beside the estimate; a single-answer factual correction follows `/akili-propose` Step 1 |
| *Pivot Protocol* step 3 | Adds the FR-6 rule for pivots and user-approved amendments |
| §2.4 *Pivot Detection* | The spec-tension amendment names that rule |

**Nested lines of the Budget Tripwire bullet**

| Topic | Content |
|---|---|
| Formula | For an estimate E, the run stops when authored lines reach `max(⌊1.5 × E⌋ + 1, E + 150)`, or review rounds reach `max(⌊1.5 × E⌋ + 1, E + 3)`, or a task outside the approved `tasks.md` would run. Worked examples: 600 → 901, 200 → 350, 10 rounds → 16, 4 rounds → 7 |
| Measure | Added lines from `git diff --numstat <base>`, where `<base>` is the commit before the first task, recorded in the first task's entry, plus every line of the task's new untracked files (`wc -l`), which that command omits and which are still uncommitted at finalize. `docs/specs/` is excluded. Each file goes to the authored, test, prose or copied row of Step 2.4; an unclear file is authored |
| Copied or generated during the run | Moves to the copied row only with its source path or generator command recorded in the entry |
| Review round | FR-3, whole |
| Below the tripwire | `budget note: <totals> vs <estimate> — <cause>` in the entry; never a tripwire block |
| At a stop | Delta, cause, and one new total for the whole spec: actuals so far plus all remaining tasks. The thresholds are recomputed from it |
| Changes | A user-approved amendment, pivot or new estimate updates E |
| Precedence | A user-set number, recorded with who and when, wins. An agent-written number that was auto-approved is not one |
| Older budgets | One undivided line number is compared with authored plus test lines. No budget: skip |

### 9.3 `akili-specify.md`

| Site | Change |
|---|---|
| *Approval Mode (inherited)* | Cites the hard stops and the factual-correction rule; its own sentence on severe `judgment-day` findings stays as it is |
| Step 2.2 guidelines | New **Clause walk** guideline, beside the existing one on restated tables; it says it runs before Step 2.5 |
| Step 2.4 | The three numbers become tasks, authored lines and review rounds, plus separate rows for test, prose and copied lines, with each class defined as in the requirements glossary. It states that copied files are measured with `wc -l`, that these three rows never stop a run, that `docs/specs/` is not counted, and that an unclear file is authored. "~50 LOC" becomes "~50 authored lines". The rules-document paragraph loses "each overrun stops the run for the user". The closing paragraph cites the `/akili-execute` thresholds |
| Step 2.5 | The summary includes the clause-walk count line |
| Step 3.2 | The Disqualifier bullet gains the FR-7 sentence |
| Step 3.3 | The LOC estimate shown is authored, test and prose lines together, because that is what a PR reviewer reads |
| Verification Checklist | Budget item reworded; clause-walk item added as a backstop |

### 9.4 Personas and `akili-constitution.md`

`reviewer.md` *Requirement Conformance* gains the FR-7 judging rule, with the `[advisory-grade]` limit named. The `task.md` item in `akili-constitution.md` gains the same rule in one clause. `leader.md`'s *Width* bullet for coordinators gains one clause: merge the children only after the user approved the merge phase, at launch or before the first merge.

### 9.5 Docs

| File | Change |
|---|---|
| `docs/commands/akili-propose.md` | New short *Approval Mode* section |
| `docs/commands/akili-specify.md` | Budget and clause-walk bullets |
| `docs/commands/akili-execute.md` | *Budget tripwire* guardrail; Pivot bullet gains the stale-task rule |
| `docs/flow.md` | Precondition 2 cites the hard-stop list. The coordinator's merge row says the user approves the merge phase first |
| `CHANGELOG.md` | `Unreleased` entry |

### Clause walk of this design

Every row that relaxes a rule or could contradict one:

| Row | Clause | Result |
|---|---|---|
| §9.1 publishing item vs the `docs/flow.md` fleet merge phase | FR-4 "a push, PR, merge into a shared branch … THEN the run stops for the user" | Contradiction found: the coordinator merges with no approval. Fixed in §9.5 (`docs/flow.md` row) |
| §9.1 FR-5 bullet vs *Premise Ledger* hand-off | FR-5 "AND IT MUST go to the Pivot Protocol when it refutes a Premise Ledger row" | Consistent; exclusion named in the bullet |
| §9.1 FR-5 bullet vs `judgment-day` stops | FR-5 "a severe `judgment-day` finding still stops for the user" | Gap found in review; exclusion added |
| §9.2 *Measure* (DD-1, DD-2) | FR-1 "lines under `docs/specs/` are not counted at all" and "these rows never trigger a stop" | Gap found in review: raw numstat counted everything. Fixed |
| §9.1 publishing request (DD-5) | FR-4 "a general mandate … must NOT count as one" | Consistent |

5 rows walked, 3 fixed.

## 10. Design Decisions

| ID | Decision | Why, and what was rejected |
|---|---|---|
| DD-1 | A stop needs both the 1.5× factor and an absolute floor | A factor alone stops tiny specs on noise; a floor alone never scales. The replay in `proposal.md` §3 supports 1.5×; the floors are judgment |
| DD-2 | Test, prose and copied lines never stop a run | Tests overran in most past specs and the stops were false alarms (AP-4). They stay visible in every entry |
| DD-3 | Rounds are keyed to task and attempt, not to verdict count | Lens reviewers read the same attempt; counting them twice punishes deeper review |
| DD-4 | The mandate sentence keeps its list and its three copies | The execute Leader does not load `/akili-propose`, so a bare pointer would hide the list at the moment it matters. The existing test keeps the copies identical |
| DD-5 | An explicit request for a named publishing action is its approval | Otherwise "push and open the PR" would be asked twice, which is new friction |
| DD-6 | Thresholds live in `/akili-execute`, estimates in `/akili-specify` | Each rule sits where it is applied |
| DD-7 | `/akili-test` is not edited | Its one sentence says the no-Tester stop *joins* the other exceptions; it does not claim to list them all. The proposal expected a one-line edit; it is not needed |
| DD-8 | `leader.md` gains one clause on merge approval | The proposal left it out. Both judges showed the coordinator reads the persona, and `docs/flow.md` is not installed into projects, so the stop would never reach it |
| DD-9 | The task signal is the approved `tasks.md`, not the design's task estimate | The user approves the list itself at the tasks gate; a second stop on the older guess adds nothing |
| DD-10 | Test and prose rows have no cap | Accepted risk: a runaway there shows only as a `budget note:`. "Unclear means authored" closes the route of hiding product code in those rows |

**Reversion challenge (Step 2.3).** DD-1, DD-2 and DD-9 loosen a shipped guard. Both judges were asked what that breaks. Answer: a small spec can grow several times over before the 150-line floor stops it (this one from 50 to 200), and test and prose growth is only logged. Both are accepted: the 3-attempt ceiling and the approved task list still bound each run.

## 11. Premise Ledger

Verified 13 · `UNVERIFIED` 1 (High 0, Low 1)

Blast-radius triggers: `consumer` fires (rule wording read by tests, docs and other commands); `shared-state` fires (the hard-stop list is restated in several files). `live-path`: none, no user action or branch point is changed in code.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The tripwire stops at any excess today | location | `.claude/commands/akili-execute.md:300` "When actual execution exceeds it, **stop and escalate to the user**" | 49f18be | DD-1 is unnecessary. High | — |
| P-2 | `tripwire` appears in shipped files only at these sites | shared-state | `grep -rn -i -F tripwire` over `.claude/commands .claude/templates .claude/skills docs/{flow,overview,cli,model-routing}.md docs/commands docs/skills AGENTS.md README.md` → 14 lines: `akili-test.md:65`; `akili-specify.md:403`; `akili-propose.md:114,115`; `akili-execute.md:251,263,300,360,364,396`; `leader.md:193`; `verification-anti-patterns/SKILL.md:95`; `docs/flow.md:494,506` | 49f18be | A site keeps the old rule. High | — |
| P-3 | `akili-execute.md:251,263,364,396` stay true: three say an event adds no round, one names the stop block | shared-state | read at those lines | 49f18be | §9.2 gains sites. Low | — |
| P-4 | The up-front condition is stated once | shared-state | `grep -rn -i -F up-front` over the P-2 scope → `akili-propose.md:113` only | 49f18be | A surviving copy contradicts FR-4. Low | — |
| P-5 | One test file pins the mandate sentence, in three copies | consumer | `grep -rlni "No mandate" test` → `test/command-contracts.test.js`; constant at `:63-64`, used at `:100-122` | 49f18be | T1 misses a red test. Low | — |
| P-6 | Sixteen test files read the four edited commands by path | consumer | `grep -rnE "akili-(specify\|execute\|propose\|constitution)\.md\|CMD\(\"(specify\|execute\|propose\|constitution)" test/*.js`, files counted → 16 (the `\|` here is table escaping; run it with a plain `|`) | 49f18be | A pin is found only at the full run, which every task runs. Low | — |
| P-7 | A persona text edit does not break the digest or doctor tests | other | scratch copy, one sentence added to `reviewer.md`, then `node --test` on `persona-digests`, `agents-doctor`, `agents-doctor-io`, `registry-drift` → 76 pass, 0 fail (Node 22.23.4) | 49f18be | T4 also edits test data. Low | — |
| P-8 | `scripts/release.js` owns `digests.json` and `since=` | location | `scripts/release.js:157-163` (`writeReleaseDigests`) | 49f18be | NFR-3 is wrong. Low | — |
| P-9 | `.agents/` is gitignored and now created from the templates, all current | existence | `.gitignore` `.agents/`; `git status --short` empty after the copy; `node bin/akili.js doctor --agents` → "No persona drift blocking CI" | 49f18be | FR-9 check cannot run. Low | — |
| P-10 | A refuted premise already goes to the Pivot Protocol | location | `akili-specify.md:367` "never into a quiet edit of the approved design" | 49f18be | FR-5 conflicts with a standing rule. High | — |
| P-11 | The fleet coordinator merges child branches with no user approval in its contract | location | `docs/flow.md:507`; `leader.md:196` "merging between waves" | 49f18be | The `docs/flow.md` merge edit is unnecessary. Low | — |
| P-13 | `akili-test.md` names other exceptions without claiming a full list, and a test pins that sentence | consumer | `akili-test.md:65` "joining the HALT, Pivot, budget tripwire, `FATAL_FAIL`, and `PRODUCT_BUG` exceptions"; `test/command-contracts.test.js:182` | 49f18be | DD-7 falls and T1 gains a file. Low | — |
| P-14 | `docs/flow.md` is not installed into projects | existence | `grep -n "flow.md" bin/akili.js` → 0 lines | 49f18be | DD-8 is unnecessary. Low | — |
| P-12 | Agents will compute the thresholds correctly from the text | other | `UNVERIFIED — confirm at source before relying on it` | — | The wording needs a table or script. Low | T2's Reviewer works the examples and two held-out cases |

## 12. Budget and Design Review

### Budget

| Row | Estimate | Tripwire |
|---|---|---|
| Tasks | 5 | any task outside `tasks.md` |
| Authored lines (commands and personas) | 50 | 200 |
| Review rounds | 9 (two per rules task, one for docs) | 14 |
| Test lines (reported) | ~250 | none |
| Prose lines (reported) | ~35 | none |
| Copied lines | 0 | none |

The tripwire column is written out because the rules on this branch change while it runs. The run stops on reaching it.

### Rollback

Revert the spec's commits. Nothing outside the repository changes.

### Design review

Recorded in `judgment.md`.
