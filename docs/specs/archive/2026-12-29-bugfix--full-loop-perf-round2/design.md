# Design: Full-loop performance, round 2

**The spec draws the line once. The checks, the Reviewer and the validator then use that same line.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round2` |
| Requirements | `requirements.md`, 2026-12-29 |
| Base commit | `94cc950` |
| Design gate | `auto-approved (pre-approved mode)`, 2026-12-29, after judgment-day; see `judgment.md` |

## 2. Overview And Surfaces

No runtime code, data model or API changes. The rule text was applied to a scratch copy and measured before this gate.

| File | Edit | Requirement |
|---|---|---|
| `.claude/commands/akili-specify.md` | Step 1.2 *Bounded interaction*; Step 2.2 *Interaction cases*; Step 3.2 *UI checks follow the list*; rationale trimmed for space | FR-1, FR-2 |
| `software-architect/references/specify-verification.md` | New section *Bounded interaction*; its intro | FR-1, FR-2 |
| `software-architect/references/context-loading.md` | The `specify-verification.md` row; two sentences shortened | FR-1 |
| `.claude/commands/akili-execute.md` | Step 2.2 *Proportion*, the skills line and the `Consumers` line; Step 2.3 *one round*; rationale trimmed for space | FR-2, FR-3 |
| `software-architect/references/execute-exceptions.md` | New section *Proportion*; *Gate* row 3; its intro | FR-2, FR-3 |
| `.claude/commands/akili-validate.md` | Phase 5 engine row; Phase 8 *Findings under `pre-approved`*; two readiness lines | FR-4 |
| `impeccable-bridge/SKILL.md` | Step 0 item 4, `consent needed` and `declined` rows, *Engine consent*, validate row; version 2.5 | FR-4 |
| `docs/commands/akili-{specify,execute,validate}.md`, `docs/skills/impeccable-bridge.md`, `CHANGELOG.md` | Summaries | NFR-3 |
| `test/full-loop-perf-round2.test.js`; `test/trim-commands.test.js`, `test/trim-commands-gaps.test.js`; the two bridge version assertions | Clause tests; closed list; section maps | All |

## 3. Rule Text

The shipped files hold the text; this table holds what each place must say.

| # | Place | Must say |
|---|---|---|
| 3.1 | `/akili-specify` Steps 1.2 and 2.2 | Read *Bounded interaction* before writing interaction or focus clauses, and what stays whole (1d); closed list and floor (1a, 1c) |
| 3.2 | `specify-verification.md` *Bounded interaction* | List, concrete results, floor text, requirements first and what is never limited, message areas, tasks, none (1a to 1e, 2a, 2b) |
| 3.3 | `/akili-specify` Step 3.2 | Each core flow and listed case once, no generated combinations (2a, 2b) |
| 3.4 | `/akili-execute` Step 2.2 | Trigger for *Proportion*, with the UI limit and the rework limits kept apart; the skills and `Consumers` lines point to it (2b, 2c, 2e) |
| 3.5 | `execute-exceptions.md` *Proportion* | Checks, rework and continuation, review (2a to 2e, 3b to 3d) |
| 3.6 | `execute-exceptions.md` *Gate* row 3 | A suite marked `left to the gate` is not a missing result (2c) |
| 3.7 | `/akili-execute` Step 2.3 spawn step | **one round**; for a UI task, copy the *Review* rules (3a) |
| 3.8 | `/akili-validate` Phase 5; bridge Step 0, state table, consent, validate row | No question under `pre-approved`, nothing downloaded, the record's text, not an answer (4a, 4b) |
| 3.9 | `/akili-validate` Phase 8 | The ordered table and its four rules (4c to 4g) |

## 4. Design Decisions

| ID | Decision | Why, and what was rejected |
|---|---|---|
| DD-1 | The spec, not the Reviewer, decides what is out of range | In r3 a Reviewer filed a clause breach as `ADVISORY` and validation failed it. Rejected: telling Reviewers to downgrade rare findings |
| DD-2 | The floor is part of the design | It keeps a real defect outside the list a FAIL. Focus position and row order are left out of it on purpose: they caused the extra rounds |
| DD-3 | The gate still runs an earlier task's browser suite, once per attempt | The brief asks not to repeat it on rework and also to keep every gate. Dropping the author's run halves the cost and keeps the check. Rejected: running it only at the last attempt, which nobody can name in advance. The author also runs it on attempt 3, the last one allowed |
| DD-4 | A rework of any task loads no applied skill again, by brief | A new worker starts empty, so the brief names the section a finding needs. Rejected: resuming the old worker, which not every host can do |
| DD-5 | Falsifier rules stay | An older red is owed again after a change. The brief does not name it for change |
| DD-6 | Validation skips the engine question and the download together | Consent is still explicit: nothing is fetched. Rejected: reading `pre-approved` as a yes |
| DD-7 | Only `/akili-validate` skips the question | The brief names it. The other steps that ask stay as they are |
| DD-8 | A WARN is accepted by default, with its consequence written down | `/akili-archive` needs a WARN accepted or followed up. The final summary shows them all |
| DD-9 | Commands stay under the old caps | Trims remove rationale, never a rule; base lines go on the closed list |
| DD-10 | Clauses are limited while Phase 1 writes them, never after its gate | Narrowing an approved clause under `pre-approved` would lower an obligation nobody saw. Found by both judges |

**Reversion challenge (Step 2.3).** Three things are taken away. *The author's run of an earlier suite:* a break is found by the gate instead and costs an attempt, which it would not if the author had seen it. Accepted for attempt 2; on attempt 3 the author runs it, because a failure there is a HALT. *The question about warnings:* a warning the user wanted fixed ships recorded; the summary lists it and a later request fixes it. *The question about the engine:* detector findings are missed; the gate stays `WARN` and the report says how to run it.

**Exceptions beside "always" (KZ `bugfix/full-loop-performance-regression` P1).** Searched the bridge and the commands for sentences that order the question, the skill load or the full result: Step 0 item 4, *Engine consent*, the state and validate rows, the skills and `Consumers` lines of Step 2.2 and *Gate* row 3 carry the exception or point to it. *One run each* keeps its rule: it covers suites the author runs.

**Consumers of the changed terms.** LITE uses the brief, gate and Reviewer steps of `/akili-execute`, so *Proportion* applies to a LITE UI task. A LITE spec's scenarios are its list (1e). `/akili-validate` is not run for most LITE specs.

## 5. Premise Ledger

8 verified, 1 `UNVERIFIED` (High: 1). Blast-radius triggers: `consumer`, `live-path`.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | T4's FAIL issues broke clauses as written, and one breach was filed as `ADVISORY` | data-env | r3 `execution.md` T4 *Attempt 1/2/3, verdicts*; r3 `validation-report.md` V-1 | `94cc950` | DD-1 (High) | — |
| P-2 | The 163,840 cases were the Leader's probe; the committed enumeration is 7,680 | data-env | r3 `execution.md` T4 *Attempt 3*, "Leader probe, separate from the author's test" | `94cc950` | 2b's wording (Low) | — |
| P-3 | The Reviewer persona already fails any breach of a requirement's own condition | other | `.claude/templates/reviewer.md` *Requirement Conformance* | `94cc950` | 3b would need a persona edit (High) | — |
| P-4 | A report without a check's result is an owed item | existence | `execute-exceptions.md` *Gate* row 3 | `94cc950` | 3.6 (Low) | — |
| P-5 | Path to the two r3 stops: `/akili-validate` Phase 5 engine row → bridge *Engine consent*; Phase 8 "ask whether to fix all" | live-path | `grep -n "Ask once per session\|fix critical only" .claude/commands/akili-validate.md` → 2 lines; `r3-monitor-notes.md` 13:28 and 13:49 | `94cc950` | FR-4 (High) | — |
| P-6 | Caps hold with the draft: 62,288, 58,807 and 7,479 bytes | data-env | `wc -c` on the scratch copy | `94cc950` | NFR-1 (High) | — |
| P-7 | Tests that trip on the draft: `trim-commands`, `trim-commands-gaps`, `impeccable-bridge` and `modern-web-guidance` (version) | consumer | Full suite on a copy with the draft; two further failures came from draft errors, since fixed. `grep -rln "Engine consent\|WARN findings" .claude docs` also gives `akili-test.md`, `modern-web.md`, `akili-archive.md`, whose text stays true | `94cc950` | Task scope (Low) | — |
| P-9 | A change to a requirement obligation needs the user even under `pre-approved` | other | `/akili-propose` Step 1, *Single-answer factual corrections do not pause*: "is not applied without the user" | `94cc950` | DD-10 (High) | — |
| P-8 | The rules make the full loop faster | other | `UNVERIFIED — confirm at source before relying on it` | — | The value of the spec (High) | JC, benchmark rerun |

## 6. Risks

| Risk | Answer |
|---|---|
| A list that omits a real case | The gate summary shows it; the floor still holds; an omitted user action breaks 1a and is a spec gap |
| Agents treat "about 10 checks" as a cap | The text says more is allowed with a reason |
| The author's silence hides a broken earlier suite | The gate runs it on every attempt |

Rollback: revert the commits. No data or install step is affected.

## 7. Budget

| Row | Estimate |
|---|---|
| Tasks | 3 |
| Authored lines | 80 |
| Review rounds | 6 |
| Test lines | 300 |
| Prose lines | 45 |
| Copied lines | 0 |

**Clause walk:** the 9 rows of section 3 and the 10 decisions compared with their clauses; 6 fixed after judgment-day round 1.
