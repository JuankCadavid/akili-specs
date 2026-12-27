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
- AND the gate is decided by the automated checks: each is deterministic (a command with a pass/fail result; a scripted browser session with assertions counts) and reproducible (a non-author can run it from the report)
- AND the Implementer's brief asks the report for each check's command, script path, setup and result
- AND manual steps stay part of the re-run, as today
- BUT it must NOT add a check that the task does not name
- AND a checkpoint report must NOT run the gate, as today

#### Scenario: Outcomes

The first row that matches decides.

| # | State | What follows |
|---|---|---|
| 1 | The Implementer reports a verification it could not fix | Implicit FAIL, as today; no re-run is needed |
| 2 | In a valid run, any automated check fails or its result differs from the report | `MISMATCH`: implicit FAIL, one attempt used, no Reviewer |
| 3 | The report lacks what a non-author needs to run a check | An owed item, handled by the existing continuation rule: no attempt used, no Reviewer yet |
| 4 | A check cannot run, or its `Disqualifier` holds | `NOT GREEN`: no Reviewer and no attempt used. The Leader first tests the assumption (*Deferring a check*). If the check then runs, its result decides; if not, the task is `[~]` and goes to the user |
| 5 | The task has no automated check | Recorded with the reason; a Reviewer is owed whatever *Review intensity* says |
| 6 | Every automated check passes with the reported results | `VERIFIED`; *Review intensity* then decides whether a Reviewer is owed |

- AND a run spoiled by something other than the change (the Leader's own command error, leftover data, another agent's edits in progress) is not a valid run: its cause is recorded and it is run again in a clean, quiet tree
- BUT a valid red must NOT be repeated until it passes
- AND a difference only in duration or timestamps is not a different result
- AND when a Verifier dies, the Leader runs the re-run inline

#### Scenario: Order the Leader follows

- GIVEN the numbered steps for a completion report
- THEN the gate is a numbered step between the report check and the Reviewer spawn
- AND the Reviewer's brief carries the re-run's result beside the Implementer's evidence

#### Scenario: Record

- GIVEN any attempt that reached the gate
- THEN its `execution.md` entry records the gate's result, the cause of any `NOT GREEN` or spoiled run, and the reason when there is no automated check

### FR-4: What stays the same

The 3-attempt ceiling, what uses an attempt, the *Review intensity* conditions and overrides, and the rule that the re-run is never waived SHALL NOT change. The re-run SHALL keep one definition, which the gate cites.

### FR-5: Documentation

`docs/flow.md` and the command pages under `docs/commands/` SHALL match the new behavior, and `CHANGELOG.md` SHALL describe the change and what an existing install must do to receive it. Neither may claim that the bench checks ran late or promise a number of attempts.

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
| A rule an agent reads differently than meant | No automated check. Substitute: the T5 walk with a held-out case (T4) |
| Real effect on attempts | Accepted risk: not measurable without a new bench run |

## 8. Requirement ID Index

FR-1, FR-2: `/akili-specify`, `/akili-constitution` · FR-3, FR-4: `/akili-execute` · FR-5: docs · NFR-1 to NFR-3: all tasks
