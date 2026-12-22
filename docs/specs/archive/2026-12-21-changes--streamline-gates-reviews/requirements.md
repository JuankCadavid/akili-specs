# Requirements: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Depth | Standard. Methodology text, its contract tests and docs. No API, data, auth, migration or installer change |
| Type | Change |
| Deliverable | software |
| AI Agent | no. AKILI's own command prompts are not an AI agent |
| Approval Mode | `pre-approved (JC, 2026-12-21)`. Mandate: "Routine gates are pre-approved by JC for this run … stop and ask only for genuinely risky or major architectural decisions." |
| Proposal | `proposal.md`, Option B, approved by JC 2026-12-21: "Both points confirmed: keep Pivot Protocol and the budget tripwire as hard stops, and create .agents/ locally from .claude/templates/ (gitignored, not committed) to verify sync with doctor --agents" |
| Operating limits | Local only: no push, PR, merge, tag, publish or `akili update`. No other worktree is touched |
| Format source | This repository has no `docs/specs/general-setup/`; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-21 |
| Amended | 2026-12-21 after design review (`judgment.md`): FR-1, FR-2, FR-4, FR-5, FR-6, FR-9, NFR-3 clarified. No requirement was dropped |

## 2. Executive Summary

| Area | What changes | FR |
|---|---|---|
| What a budget counts | Authored, test, prose and copied lines are separated; copied lines are measured | FR-1 |
| When the tripwire fires | Past a threshold, in every Approval Mode; smaller overruns are logged | FR-2 |
| What a review round is | One attempt of one task that got a Reviewer verdict | FR-3 |
| Pre-approval | May start mid-run; one closed list of hard stops, now with publishing actions | FR-4 |
| Factual corrections | A correction with one possible answer does not pause a pre-approved run | FR-5 |
| Pivots | Closed tasks whose output goes stale are named and handled | FR-6 |
| Disqualifiers | Never narrower than the requirement they restate | FR-7 |
| Design rows | Checked against their requirement clause before the design gate | FR-8 |
| Mirrors | Docs, tests and personas state the same rules | FR-9 |

## 3. Glossary

| Term | Meaning |
|---|---|
| Authored lines | Added lines of code, and of rules text that agents execute (commands, personas, skills, templates) |
| Test lines | Added lines in test files and test fixtures |
| Prose lines | Added lines in documents that people read and agents do not execute (`docs/` pages, README, CHANGELOG) |
| Copied lines | Lines of vendored or copied files, and of files written by a named generator command |
| Estimate | The numbers `design.md` records at `/akili-specify` Step 2.4 |
| Tripwire | The point past the estimate where the run stops for the user |
| Review round | Defined by FR-3 |
| Hard stop | A stop that no pre-approval lifts; the closed list in FR-4 |
| Routine gate | A continue or approve gate that is not a hard stop |

## 4. System Context & Scope

Current behavior is cited in `proposal.md` §3 and, where a design decision depends on it, in the Premise Ledger of `design.md`. Scope and non-goals are those of `proposal.md` §5 and §6, with one narrowing: `/akili-test` is not edited (design DD-7).

## 5. Stakeholders

| Who | Need |
|---|---|
| The user running a spec | To be stopped only when judgment is needed |
| The Leader | A stop rule it can compute, not interpret |
| The Reviewer | A clear line between `FAIL` and `ADVISORY` |

## 6. Functional Requirements

### FR-1: The budget separates what is counted

`/akili-specify` Step 2.4 SHALL record in `design.md` the expected tasks, authored lines and review rounds, and report test, prose and copied lines on their own rows.

#### Scenario: Copied files

- GIVEN a design that vendors or copies files that already exist on disk
- WHEN the budget is written
- THEN their size is measured with `wc -l` and recorded on a separate row
- BUT it must NOT be estimated, and must NOT be added to the authored lines

#### Scenario: Tests and prose

- GIVEN a design with test files, prose docs or `CHANGELOG.md` edits
- WHEN the budget is written
- THEN their lines are estimated on rows of their own
- AND IT MUST be stated that these rows never trigger a stop
- AND lines under `docs/specs/` are not counted at all

#### Scenario: Unclear file

- GIVEN a changed file that does not clearly fit the test, prose or copied row
- WHEN lines are counted
- THEN it counts as authored
- AND a file counts as copied or generated only when its source path or generator command is recorded, whether it was planned at specify time or appeared during the run

### FR-2: The tripwire fires on scope explosion

`/akili-execute` SHALL compare running totals with the estimate at every task's finalize, and define the thresholds in one place.

| Signal | The run stops when |
|---|---|
| Authored lines | actual is more than 1.5× the estimate **and** at least 150 above it |
| Review rounds | actual is more than 1.5× the estimate **and** at least 3 above it |
| Tasks | a task outside the approved `tasks.md` would run |

#### Scenario: Small overrun

- GIVEN an estimate of 600 authored lines and 10 review rounds
- WHEN the totals reach 900 lines or 15 rounds
- THEN the overrun and its cause are logged as a `budget note:` in the task's `execution.md` entry
- AND the Step 5 summary shows the totals beside the estimate
- AND the note must NOT be worded as a budget-tripwire block, which ends an unattended run
- BUT the run must NOT stop for it

#### Scenario: Scope explosion

- GIVEN the same estimate
- WHEN the totals reach 901 lines or 16 rounds
- THEN the Leader stops and escalates with the delta, the cause and one new estimate for the whole spec (actuals so far plus **all** remaining tasks)
- AND IT MUST stop under `pre-approved` as well as `gated`
- AND the stop is never logged as `auto-approved`

#### Scenario: Small estimate

- GIVEN an estimate of 200 authored lines and 4 review rounds
- WHEN the totals reach 349 lines or 6 rounds
- THEN the run continues
- AND it stops at 350 lines or 7 rounds

#### Scenario: Budget changes and older budgets

- WHEN the user approves an amendment, a pivot or a new estimate
- THEN the estimate is updated and the thresholds are recomputed from it
- AND a tripwire number the user set explicitly, recorded with who and when, wins over the computed one
- BUT a number written only by the agent and auto-approved must NOT count as the user's
- AND a budget with a single undivided line number is compared with code and test lines together, under the same thresholds
- AND a spec with no recorded budget skips the check, as today

### FR-3: A review round has one definition

A review round SHALL be one attempt of one task that received a Reviewer verdict (`PASS`, `FAIL` or `FATAL_FAIL`).

#### Scenario: Several reviewers on one attempt

- GIVEN parallel lens reviewers, or a second Reviewer, on the same attempt
- WHEN rounds are counted
- THEN they count as one round

#### Scenario: Events that are not rounds

- WHEN a runtime event, checkpoint, continuation, evidence re-run, `judgment-day`, `/akili-test` or `/akili-validate` run happens
- THEN it adds no round

### FR-4: Pre-approval can start mid-run and has a closed list of hard stops

`/akili-propose` Step 1 SHALL define both rules, and other commands SHALL cite them.

#### Scenario: Mandate given mid-run

- GIVEN a `gated` run
- WHEN the user explicitly authorizes the rest of it
- THEN `Approval Mode` is updated with who, when, the quoted wording and the gate it applies from
- BUT gates already passed must NOT be relabelled
- AND IT MUST still be an explicit user mandate, never inferred from a single "continue"

#### Scenario: Hard stop under pre-approval

- GIVEN `pre-approved` under a general mandate, however strongly worded
- WHEN any of these arises: HALT, Pivot Protocol, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, a destructive or irreversible action, a `/akili-quick` escalation, or a push, PR, merge into a shared branch, tag, release or publish
- THEN the run stops for the user
- AND stops that a command defines for itself still apply

#### Scenario: Publishing on request

- GIVEN the user explicitly asked for a named publishing action, in the mandate or in a separate message, such as "push this branch and open the PR"
- WHEN the run reaches that action
- THEN that request is its approval, for that action only
- BUT a general mandate ("run the whole cycle") must NOT count as one

### FR-5: Single-answer factual corrections do not pause

Under `pre-approved`, a factual correction with one possible answer SHALL be applied and logged without a pause.

#### Scenario: Wrong count, path or quote

- GIVEN a spec document states a fact that its source contradicts, and the source gives exactly one right value
- WHEN the correction changes no requirement obligation, design decision, task scope or risk
- THEN it is applied with the *Correction Closure* sweep and logged with the source
- BUT a correction that changes any of those must NOT be applied without the user
- AND IT MUST go to the Pivot Protocol when it refutes a Premise Ledger row
- AND a severe `judgment-day` finding still stops for the user, even when its fix is a single-answer correction

### FR-6: A pivot names the closed work it makes stale

The Pivot Protocol in `/akili-execute` SHALL cover closed tasks whose output describes the behavior being changed. The rule applies to a pivot and to any user-approved amendment, including a one-line amendment approved for a spec tension.

#### Scenario: Stale summary

- GIVEN a closed task that shipped a CHANGELOG entry, README text, user docs or help text about the behavior
- WHEN a pivot or approved amendment changes that behavior
- THEN the record lists each such task, or says `none` with the search that shows it
- AND each listed task is reopened, or its named lines are added to the scope and Done criteria of the task that implements the change
- BUT an amendment that updates only spec documents must NOT close while a listed line is still stale

### FR-7: A Disqualifier keeps the whole failing condition

#### Scenario: Writing the task

- GIVEN a task Disqualifier that restates a requirement or NFR
- WHEN `/akili-specify` Step 3.2 writes it
- THEN it keeps that requirement's whole failing condition
- AND the `task.md` template described in `/akili-constitution` states the same rule

#### Scenario: Reviewing the task

- GIVEN a finding that meets the failing condition of a requirement the task covers
- WHEN the task's Disqualifier is narrower and does not hold
- THEN the Reviewer reports a `FAIL` issue
- BUT it must NOT be filed as `ADVISORY`
- AND an item that only the Leader's brief added as `[advisory-grade]` still cannot fail the task

### FR-8: Design rows are checked against their clause before approval

#### Scenario: Clause walk

- GIVEN a design with error rows, flow steps, or decisions that relax another rule
- WHEN the design is about to be presented at Step 2.5
- THEN each such row has been compared with the exact `THEN`, `BUT` or `AND IT MUST` clause it implements, and quotes that clause
- AND a row that contradicts its clause is fixed before the gate
- AND the Step 2.5 summary states how many rows were walked and how many were fixed
- BUT the walk must NOT be only an item in the final checklist, which runs after approval

### FR-9: One rule, one definition, everywhere in step

- Each rule above SHALL be defined once in `.claude/` and cited by name elsewhere. The owner-mandate sentence is the one deliberate exception: its three copies stay identical and test-pinned.
- No shipped text SHALL say that any excess over the estimate stops the run, or that a mandate must be given up front.
- `docs/commands/` for the three commands, `docs/flow.md` and `CHANGELOG.md` `Unreleased` SHALL match the shipped rules.
- The coordinator persona text in `leader.md` SHALL say that merging child branches needs the user's approval, and `/akili-specify` Step 3.3 SHALL say which lines its PR-size estimate counts.
- `.agents/` SHALL be refreshed locally from `.claude/templates/`, and `doctor --agents` SHALL report no outdated section. `.agents/` must NOT be committed.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` pass |
| NFR-2 | Every new contract test is seen failing on the pre-change text for the reason it names |
| NFR-3 | `digests.json`, `since=` markers and Kaizen item statuses are unchanged |
| NFR-4 | All text is in English |

### Defect classes

| Class | Caught by |
|---|---|
| A rule is missing or reworded away | Contract tests that read the shipped file |
| Worked examples disagree with the thresholds | A test that computes each example from the thresholds it parses |
| Two files state conflicting rules | FR-9 sweep plus the Reviewer reading the changed text whole |
| A rule is present but an agent misreads it | No automated check. Substitute: Reviewer walk through the scenarios. **Accepted risk** beyond that; the next specs' Kaizen entries record budget stops and will show it |

## 8. Requirement ID Index

FR-1 budget rows · FR-2 thresholds · FR-3 review round · FR-4 pre-approval · FR-5 factual corrections · FR-6 pivots · FR-7 Disqualifiers · FR-8 clause walk · FR-9 sync · NFR-1 to NFR-4
