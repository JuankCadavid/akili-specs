# Design: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Depth | Standard, compact |
| Requirements | `requirements.md` (FR-1 to FR-9, NFR-1 to NFR-4) |
| Verified at | `49f18be` |
| Lessons applied | KZ-004, KZ-005, KZ-002, KZ-changes--gate-falsifiability-2, KZ-changes--leader-brief-contract-2 |
| Phase 2 gate | see §12 |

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
.claude/templates/  reviewer.md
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
| "Pre-approval covers routine progress" bullet | Becomes the closed list of FR-4. Publishing item: "push, PR, merge into a shared branch, tag, release or publish". Then: an explicit request naming that action approves that action only; a general mandate never does. Then: a stop that a command defines for itself also holds |
| "No mandate widens" bullet | The parenthesis gains the publishing item. The same sentence changes in both `akili-execute.md` copies |
| New bullet | FR-5, naming `/akili-specify` *Correction Closure* and the Premise Ledger exclusion |
| Review Checklist item | Drops nothing; adds the mid-run gate when the mandate came mid-run |

### 9.2 `akili-execute.md`

| Site | Change |
|---|---|
| §2.4 *Budget Tripwire* | Rewritten: what is compared (added lines, net of rework, from `git diff --numstat` against the commit before the first task), thresholds, worked examples, round definition, log-only band, at-stop behavior, re-estimation, precedence, undivided budgets, no-budget skip. Keeps the mandate sentence and "The tripwire is never logged `auto-approved`." |
| Step 5 *Approval Mode* | Mandate sentence updated. Adds: an overrun below the tripwire is routine; a single-answer factual correction follows `/akili-propose` Step 1 |
| *Pivot Protocol* step 3 | Adds the FR-6 rule for pivots and user-approved amendments |

### 9.3 `akili-specify.md`

| Site | Change |
|---|---|
| *Approval Mode (inherited)* | Cites the hard stops and the factual-correction rule |
| Step 2.2 guidelines | New **Clause walk** guideline, beside the existing one on restated tables; it says it runs before Step 2.5 |
| Step 2.4 | The three numbers become tasks, authored lines and review rounds, plus separate rows for test, prose and copied lines. The rules-document paragraph loses "each overrun stops the run for the user". The closing paragraph cites the `/akili-execute` thresholds |
| Step 2.5 | The summary includes the clause-walk count line |
| Step 3.2 | The Disqualifier bullet gains the FR-7 sentence |
| Verification Checklist | Budget item reworded; clause-walk item added as a backstop |

### 9.4 `reviewer.md` and `akili-constitution.md`

`reviewer.md` *Requirement Conformance* gains the FR-7 judging rule, with the `[advisory-grade]` limit named. The `task.md` item in `akili-constitution.md` gains one clause that points to `/akili-specify` Step 3.2.

### 9.5 Docs

| File | Change |
|---|---|
| `docs/commands/akili-propose.md` | New short *Approval Mode* section |
| `docs/commands/akili-specify.md` | Budget and clause-walk bullets |
| `docs/commands/akili-execute.md` | *Budget tripwire* guardrail; Pivot bullet gains the stale-task rule |
| `docs/flow.md` | Precondition 2 cites the hard-stop list. The coordinator's merge row says the user approves the merge phase first |
| `CHANGELOG.md` | `Unreleased` entry |

### Clause walk of this design

The two flows that could contradict a requirement, checked before the gate:

| Row | Clause | Result |
|---|---|---|
| §9.1 publishing item vs the `docs/flow.md` fleet merge phase | FR-4 "a push, PR, merge into a shared branch … THEN the run stops for the user" | Contradiction found: the coordinator merges with no approval. Fixed in §9.5 (`docs/flow.md` row) |
| §9.1 FR-5 bullet vs *Premise Ledger* hand-off | FR-5 "AND IT MUST go to the Pivot Protocol when it refutes a Premise Ledger row" | Consistent; exclusion named in the bullet |

2 rows walked, 1 fixed.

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
| DD-8 | `leader.md` is not edited | "A child's HALT, Pivot, or budget tripwire stops that child" stays true, and its merge-between-waves rule points to `docs/flow.md`, which gains the approval |

**Reversion challenge (Step 2.3).** DD-1 and DD-2 loosen a shipped guard. "What does removing the zero-headroom stop break?" is put to the design judges in §12.

## 11. Premise Ledger

Verified 11 · `UNVERIFIED` 1 (High 0, Low 1)

Blast-radius triggers: `consumer` fires (rule wording read by tests, docs and other commands); `shared-state` fires (the hard-stop list is restated in several files). `live-path`: none, no user action or branch point is changed in code.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The tripwire stops at any excess today | location | `.claude/commands/akili-execute.md:300` "When actual execution exceeds it, **stop and escalate to the user**" | 49f18be | DD-1 is unnecessary. High | — |
| P-2 | `tripwire` appears in shipped files only at these sites | shared-state | `grep -rn -i -F tripwire` over `.claude/commands .claude/templates .claude/skills docs/{flow,overview,cli,model-routing}.md docs/commands docs/skills AGENTS.md README.md` → 14 lines: `akili-test.md:65`; `akili-specify.md:403`; `akili-propose.md:114,115`; `akili-execute.md:251,263,300,360,364,396`; `leader.md:193`; `verification-anti-patterns/SKILL.md:95`; `docs/flow.md:494,506` | 49f18be | A site keeps the old rule. High | — |
| P-3 | `akili-execute.md:251,263,364,396` stay true: three say an event adds no round, one names the stop block | shared-state | read at those lines | 49f18be | §9.2 gains sites. Low | — |
| P-4 | The up-front condition is stated once | shared-state | `grep -rn -i -F up-front` over the P-2 scope → `akili-propose.md:113` only | 49f18be | A surviving copy contradicts FR-4. Low | — |
| P-5 | One test file pins the mandate sentence, in three copies | consumer | `grep -rlni "No mandate" test` → `test/command-contracts.test.js`; constant at `:63-64`, used at `:100-122` | 49f18be | T1 misses a red test. Low | — |
| P-6 | Sixteen test files read the four edited commands by path | consumer | `grep -rnE "akili-(specify\|execute\|propose\|constitution)\.md\|CMD\(\"(specify\|execute\|propose\|constitution)" test/*.js`, files counted → 16 | 49f18be | A pin is found only at the full run, which every task runs. Low | — |
| P-7 | A persona text edit does not break the digest or doctor tests | other | scratch copy, one sentence added to `reviewer.md`, then `node --test` on `persona-digests`, `agents-doctor`, `agents-doctor-io`, `registry-drift` → 76 pass, 0 fail (Node 22.23.4) | 49f18be | T4 also edits test data. Low | — |
| P-8 | `scripts/release.js` owns `digests.json` and `since=` | location | `scripts/release.js:157-163` (`writeReleaseDigests`) | 49f18be | NFR-3 is wrong. Low | — |
| P-9 | `.agents/` is gitignored and now created from the templates, all current | existence | `.gitignore` `.agents/`; `git status --short` empty after the copy; `node bin/akili.js doctor --agents` → "No persona drift blocking CI" | 49f18be | FR-9 check cannot run. Low | — |
| P-10 | A refuted premise already goes to the Pivot Protocol | location | `akili-specify.md:367` "never into a quiet edit of the approved design" | 49f18be | FR-5 conflicts with a standing rule. High | — |
| P-11 | The fleet coordinator merges child branches with no user approval in its contract | location | `docs/flow.md:507`; `leader.md:195` "merging between waves" | 49f18be | The `docs/flow.md` merge edit is unnecessary. Low | — |
| P-12 | Agents will compute the thresholds correctly from the text | other | `UNVERIFIED — confirm at source before relying on it` | — | The wording needs a table or script. Low | T2's Reviewer works the examples and two held-out cases |

## 12. Budget and Design Review

### Budget

| Row | Estimate | Tripwire |
|---|---|---|
| Tasks | 5 | any task outside `tasks.md` |
| Authored lines (commands and persona) | 45 | 195 |
| Review rounds | 9 (two per rules task, one for docs) | 14 |
| Test lines (reported) | ~250 | none |
| Prose lines (reported) | ~35 | none |
| Copied lines | 0 | none |

The tripwire column is the explicit number for this run, stated here because the rules on this branch change while it runs. A run stops on reaching it.

### Rollback

Revert the spec's commits. Nothing outside the repository changes.

### Design review

Recorded in `judgment.md`.
