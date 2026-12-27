# Requirements: Overlapping-Message Rule And Pre-Review Check Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Depth | Standard |
| Type | Change |
| Deliverable | software (command text, documentation, tests) |
| AI Agent | no |
| Deployed Surface | no — command text shipped in an npm package; no service, API or worker |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)`, mandate quoted in `proposal.md` |
| Baseline | `npm test` at `311dd48`: 3848 pass, 0 fail, 0 skipped (Node 22.23.4) |
| Format source | No `docs/specs/general-setup/` here; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-27 |

## 2. Executive Summary

A UI design must say what happens when several results reach one message area close together, and the task that builds the area must test it from the first attempt. `/akili-execute` spawns a Reviewer only after the attempt's automated checks are green in a non-author re-run.

## 3. Glossary

| Term | Meaning |
|---|---|
| Message area | One place on a screen where results are shown or announced, such as a status line or live region |
| Source | Anything that writes to a message area: a user action, a late response, a background refresh |
| Overlap | A result arrives before an earlier one was cleared, or while another is still pending |
| Pre-review gate | The check of one attempt between the Implementer's completion report and any Reviewer |
| Re-run | The non-author evidence re-run that `/akili-execute` Step 2.3 already defines |

## 4. System Context & Scope

Scope and non-goals: `proposal.md` §5 and §6. Current behavior, with the correction to the brief: `proposal.md` §3 and `design.md` §3.

## 5. Stakeholders

Architects writing `design.md`; Leaders, Implementers and Reviewers running `/akili-execute`; the owner who pays for each review round.

## 6. Functional Requirements

### FR-1: The design states how overlapping results behave

`/akili-specify` Step 2.2 SHALL require it, and the design template that `/akili-constitution` Step 7 drafts SHALL carry it.

#### Scenario: Shared message area

- GIVEN a design with a message area that more than one source can write to
- WHEN the architect writes the UI section
- THEN it states how overlapping results combine, what clears them, and what is never dropped
- AND a background refresh or a late response counts as a source
- BUT a list of the messages one by one must NOT count as that statement

#### Scenario: No shared message area

- GIVEN a design with UI and no message area that has more than one source
- THEN the UI section says so in one line with the reason
- BUT a design with no UI must NOT be asked for anything

#### Scenario: Existing project

- GIVEN a project whose design template was written before this change
- WHEN `/akili-specify` runs
- THEN the rule still applies, without running the constitution again

### FR-2: The task that builds the area tests the rule

`/akili-specify` Step 3.2 SHALL turn the FR-1 statements into checks.

#### Scenario: Planning the task

- GIVEN an approved design with a shared message area
- WHEN the tasks are written
- THEN the Verification of the task that builds or changes the area lists automated checks for: each pair of sources that can overlap, in both arrival orders; the same result twice; a message whose text contains another message's text; and what clears the area
- AND IT MUST make the results really overlap, by holding one of them back
- AND sources that share one code path may share a check, when the task says which
- AND when the project cannot automate one of them, the task lists it as a manual step with the reason
- BUT the checks must NOT be left for a later task or for the Reviewer to find

### FR-3: No Reviewer before the checks are green

`/akili-execute` SHALL pass a pre-review gate on every attempt, rework included, before it spawns a Reviewer.

#### Scenario: What the gate runs

- GIVEN a completion report
- WHEN the gate runs
- THEN the re-run covers the task's whole Verification, the test suites its `Consumers` field names included, on every attempt
- AND manual steps stay part of the re-run, as today, and a failed one fails the gate like any check
- AND each automated check is deterministic (a command with a pass/fail result; a scripted browser session with assertions counts) and reproducible (a non-author can run it from the report)
- AND the Implementer's brief asks the report for each check's command, script path, setup and result
- BUT it must NOT add a check that the task does not name
- AND a checkpoint report must NOT run the gate, as today

#### Scenario: Outcomes

The first row that matches decides.

| # | State | What follows |
|---|---|---|
| 1 | The Implementer reports a verification it could not fix | Implicit FAIL, as today; no re-run is needed |
| 2 | In a valid run, any automated check or manual step fails, or its result differs from the report | `MISMATCH`: implicit FAIL, one attempt used, no Reviewer |
| 3 | The report lacks a check's result and does not say the check could not run, or lacks what a non-author needs to run it | The gate raises it as an owed item, under the accounting, cap and modes of the existing continuation rule: no attempt used, no Reviewer yet |
| 4 | A check or manual step cannot run, or its `Disqualifier` holds | `NOT GREEN`: no Reviewer and no attempt used. The Leader first tests the assumption (*Deferring a check*). If the check then runs, its result decides; if not, the task is `[~]` and goes to the user |
| 5 | The task has no automated check | Its manual steps passed. Recorded with the reason; condition 2 of *Review intensity* is not met, so a Reviewer is owed |
| 6 | Every automated check and manual step passes with the reported results | `VERIFIED`; *Review intensity* then decides whether a Reviewer is owed |

- AND a run spoiled by something other than the change (the Leader's own command error, leftover data, another agent's edits in progress) is not a valid run: its cause is recorded and it is run again with the leftover data gone and no other agent editing, the change itself untouched
- AND a check whose `Disqualifier` holds has no valid result, red or green: row 4 applies to that check, and a valid red of another check still matches row 2 first
- BUT a valid red must NOT be repeated until it passes
- AND a difference only in duration or timestamps is not a different result
- AND when a Verifier dies, the Leader runs the re-run inline

#### Scenario: Order the Leader follows

- GIVEN the numbered steps for a completion report
- THEN the gate is a numbered step between the report check and the Reviewer spawn
- AND the Reviewer's brief carries the re-run's result beside the Implementer's evidence

#### Scenario: Record

- GIVEN any attempt whose re-run ran or could not run (rows 2, 4, 5 and 6; row 1 is logged as a FAIL and row 3 on the `continuations:` line, as today)
- THEN its `execution.md` entry records the gate's result, the cause of any `NOT GREEN` or spoiled run, and the reason when there is no automated check

### FR-4: What stays the same

The 3-attempt ceiling, what uses an attempt, the *Review intensity* conditions and overrides, and the rule that the re-run is never waived SHALL NOT change. The re-run SHALL keep one definition, which the gate cites.

### FR-5: Documentation

`docs/flow.md` and the command pages under `docs/commands/` SHALL match the new behavior, and `CHANGELOG.md` SHALL describe the change and what an existing install must do to receive it. Neither may claim that the bench checks ran late or promise a number of attempts.

### FR-6: The effect is measured before it is announced

Added by Juan Carlos, 2026-12-27. The PR, the `CHANGELOG.md` entry and the release announce this as a performance change, with metrics and percentages against the 2026-12-27 benchmark.

| Metric | Baseline (`arm-full-r1`, akili-specs 2.53.0) | Success criterion for the rerun |
|---|---|---|
| Execute, time | 68.1 min | 61.3 min or less (at least 10% lower) |
| Execute, tokens | 35.03M | 31.53M or less (at least 10% lower) |
| Full loop, time | 107.3 min | Lower than the baseline |
| Full loop, tokens | 53.34M | Lower than the baseline |
| Full loop, human stops | 5 | 4 or fewer, with no HALT in execute |
| Acceptance checks | 14 of 14 | 14 of 14: a faster run that fails checks does not count |

Source: `~/Development/akili-bench/progress.jsonl`. The full-loop time runs from the first phase's start to the last phase's end. The 10% target is the agent's proposal; the owner may change it.

#### Scenario: Before the rerun

- GIVEN no post-fix benchmark has run
- WHEN the `CHANGELOG.md` entry is drafted
- THEN it states the baseline and carries `[TBD % after post-fix benchmark rerun]` in place of each measured percentage
- BUT it must NOT state an estimated or expected percentage as a result

#### Scenario: After the rerun

- GIVEN the same brief, models and approval mode were run again on the version that holds this change
- THEN each placeholder is replaced by the measured value, `(new - baseline) / baseline`, whether it is better or worse
- AND the entry says it compares one run with one run, and names the other changes in the measured version
- AND when a criterion is missed or an acceptance check fails, the measured values are still published and the change is not called a performance improvement
- AND IT MUST NOT ship in a released `CHANGELOG.md` section while a placeholder remains; a release cut before the rerun removes the performance paragraph instead, and the measured figures then go in the next release's entry, naming the version measured

The rerun happens after this spec's commits. Until then `/akili-validate` reports the criterion as pending, never as met.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | The rules depend on no framework, tool or project; a citation of the source evidence is allowed |
| NFR-2 | Every new rule has a contract test that fails when the rule is removed |
| NFR-3 | Existing tests stay green and unedited |

### Defect classes and gates

| Defect class | Gate |
|---|---|
| A clause missing from the shipped text | Contract tests; Reviewer clause walk |
| An input with no stated outcome (KZ-004) | Reviewer enumeration; test on the outcome table |
| Two definitions of one rule, or a stale restatement | Reviewer read of the whole step |
| A rule an agent reads differently than meant | No automated check. Substitute: the walk over the bench's T5, with held-out cases (task T5) |
| No real effect on time or tokens | The FR-6 rerun, after this spec; one run per side, so a small difference may be noise |
| A placeholder released as if it were a result | Contract test over the released `CHANGELOG.md` sections |

## 8. Requirement ID Index

FR-1, FR-2: `/akili-specify`, `/akili-constitution` · FR-3, FR-4: `/akili-execute` · FR-5: docs · FR-6: `CHANGELOG.md` and the benchmark rerun · NFR-1 to NFR-3: all tasks
