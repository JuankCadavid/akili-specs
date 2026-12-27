# Design: Overlapping-Message Rule And Pre-Review Check Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Depth | Standard |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)` |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-27, after judgment-day (`judgment.md`) |

## 2. Executive Summary

Three commands and their docs pages change, by addition. The overlap rule has one full text, in `/akili-specify` Step 2.2; the task rule and the constitution point to it. The pre-review gate is a short block next to the existing re-run paragraph. It cites that paragraph and adds only what is missing: what the gate checks, the six outcomes, its place in the numbered steps, and its record.

## 3. Premise Ledger

9 verified · 0 `UNVERIFIED`
Blast-radius triggers: `consumer` (numbered steps and command text that tests and docs read). No user action, shared state or lifecycle is changed.

"T5 log" is `~/Development/akili-bench/arm-full-r1/docs/specs/archive/2026-12-27-changes--todo-app/execution.md`, outside this repository.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | No shipped text states how overlapping results in one message area combine | existence | `grep -rniE "message area\|overlapping\|status message" .claude/commands .claude/templates docs/*.md` → 0 hits; a judge searched `.claude/skills` and found no contrary rule | `8d74473` | FR-1 is unnecessary. High | — |
| P-2 | T5's checks passed, and were re-run by the Leader, on every failed attempt | data-env | T5 log, lines 301 to 371: attempts 1, 2 and 3 each read "Evidence re-run (Leader, inline): VERIFIED" and then a Reviewer **FAIL** | bench `d29bb7a` | DD-1 and DD-3 change. High | — |
| P-3 | The package ships no `design.md` template; `/akili-constitution` Step 7 item 2 describes what the project's template holds | location | `ls .claude/templates` (no `design.md`); `.claude/commands/akili-constitution.md:350` | `8d74473` | The rule goes to a file instead. High | — |
| P-4 | The loop pseudocode already puts the re-run before the Reviewer, and the numbered steps omit it | location | `.claude/commands/akili-execute.md:148-156` against `:259-277` (items 0, 1, 2) | `8d74473` | DD-3 changes. High | — |
| P-5 | A red or different re-run is already an implicit FAIL that uses an attempt | other | `.claude/commands/akili-execute.md:242` | `8d74473` | FR-4 changes. High | — |
| P-6 | Only item 0 of the Step 2.3 numbered steps is cited by number, so later items may be renumbered | consumer | `grep -rnE "Step 2\.3 item\|item [0-9]\b.*Step 2\.3\|2\.3.{0,20}item" .claude docs/*.md test AGENTS.md` → 1 hit, `akili-execute.md:440`, item 0 | `8d74473` | A pointer goes stale. Low | — |
| P-7 | No test pins the text of the edited sentences | consumer | `grep -nE "evidence re-run\|re-execut\|conformance Reviewer with\|Extracts the\|Checks the report" test/*.js` → 1 hit, `streamline-gates-reviews.test.js:356`, on the *Review round* bullet, which stays | `8d74473` | A test must change. Low | — |
| P-8 | Suites named in `Consumers` are already part of a task's Verification, so the gate does not widen the re-run | other | `.claude/commands/akili-specify.md`, Step 3.2 *Consumer Sweep*: "those files are part of the Verification" | `8d74473` | DD-3 changes. Low | — |
| P-9 | The Implementer's report shape asks for the command and its output, not for a script path or setup | location | `.claude/templates/implementer.md`, *Reporting Completion*, fields 2 and 3 | `8d74473` | The brief edit is unnecessary. Low | — |

## 4. Surfaces

| File | Site | Change |
|---|---|---|
| `.claude/commands/akili-specify.md` | Step 2.2, *Guidelines* | New bullet: the overlap rule (§5.1) |
| same | Step 3.2, *Task quality rules* | New bullet: the checks (§5.2) |
| same | *Verification Checklist* | One item for both |
| `.claude/commands/akili-constitution.md` | Step 7, item 2 | The rule's sentence in the frontend section, naming Step 2.2 as its definition |
| `.claude/commands/akili-execute.md` | Step 2 loop | The re-run line gains `NOT GREEN`, with its exit: `[~]`, user |
| same | Step 2.2, the *verification command* bullet | The brief asks the report for each check's command, script path, setup and result |
| same | Step 2.3, after *The evidence re-run* | New block: **Pre-review gate** (§5.3) |
| same | Step 2.3, numbered steps | New item 2, the gate; the spawn becomes item 3 and its brief gains the re-run's result |
| same | Step 2.4, *Evidence Re-Run Never Waived* | One sentence: no Reviewer before the gate is green |
| same | *Execution Log Format*, task entry | New line: `pre-review gate:` (§5.4) |
| `docs/flow.md` | §6 *Loop*, and the example session | The gate line |
| `docs/commands/akili-execute.md` | *Per-task loop* steps 5 to 7; *Guardrails*; the log lines named in *Outputs* | `NOT GREEN`, and no Reviewer before the gate |
| `docs/commands/akili-specify.md`, `docs/commands/akili-constitution.md` | The design and template lines | The overlap rule |
| `CHANGELOG.md` | *Unreleased* | Entry with the update step for an existing install (`akili install --force` or `akili update`, both overwrite local edits; an existing design template is not rewritten, and `/akili-specify` applies the rule anyway). No claim that checks ran late, no promised number of attempts. A performance paragraph per §5.5 |
| `test/pre-review-gate.test.js` | new | Contract tests |

No persona file changes, so `digests.json` and the `since=` markers stay as they are. No data model, API or backend module exists here.

## 5. Rules

### 5.1 Overlapping results (FR-1)

- **Trigger:** a message area with more than one source; a background refresh and a late response are sources.
- **Content:** how overlapping results combine, what clears them, what is never dropped. A list of messages one by one does not answer it.
- **States:** UI with no such area → one line, `Shared message areas: none — <reason>`. No UI → nothing is written.
- **Evidence:** the bench spec, cited once, in the repository's usual parenthesis form.

### 5.2 Checks for the rule (FR-2)

The task that builds or changes the area lists, in its own Verification, automated checks for:

| Check | T5 defect it answers |
|---|---|
| Each pair of sources that can overlap, in both arrival orders | Attempts 1 and 2 |
| The same result twice | T5 advisory |
| A message whose text contains another's | Attempt 3 |
| What clears the area | — |

One result is held back so that the overlap is real. Sources on one code path may share a check, and the task says which. A check the project cannot automate is listed as a manual step with the reason. The checks are never deferred to a later task.

### 5.3 Pre-review gate (FR-3)

- **Runs on:** every completion report, rework included. Never on a checkpoint.
- **Covers:** what the re-run covers today, whole, on each attempt; nothing the task does not name. Manual steps stay in the re-run, and a failed one is a `MISMATCH`. Manual steps alone never count as an automated check.
- **Deterministic:** a command with a pass/fail result; a scripted browser session with assertions counts. **Reproducible:** a non-author can run it from the report.
- **Outcomes:** the six ordered rows of FR-3 *Outcomes*, with every obligation of each cell. The first match decides, so a valid red wins over a check that cannot run. A report that says a check could not run, and gives what a non-author needs to run it, goes to row 4, not row 3, so the Leader tests the reason first (amended after validation, W-1). Row 3 is raised by the gate under item 0's accounting, cap and modes; item 0's own trigger does not change. Row 5 adds no override: with no command there is no "command with a pass/fail result", so condition 2 is not met.
- **Valid run:** a run spoiled by the Leader's command error, leftover data or another agent's edits is recorded with its cause and run again with the leftover data gone and no other agent editing; the change itself is never cleaned or restored. A check whose `Disqualifier` holds has no valid result, red or green, and goes to row 4; a valid red of another check still matches row 2 first. A valid red is never repeated until it passes. Durations and timestamps are not results.
- **Verifier death:** the Leader runs it inline.

### 5.4 Record

One line per attempt for rows 2, 4, 5 and 6: `pre-review gate: <VERIFIED | MISMATCH | NOT GREEN (<check>: <cause>; probe: <result>) | no automated check (<reason>)>`, plus `; spoiled run: <cause>` when one happened. Row 1 is logged as a FAIL and row 3 on the `continuations:` line, both as today. The list of final statuses does not change: a task stopped by the gate is `[~]`, recorded as a blocker is today.

### 5.5 Performance paragraph (FR-6)

| Part | Content |
|---|---|
| Now, in the draft | Each baseline value (execute 68.1 min, 35.03M tokens; full loop 107.3 min, 53.34M tokens, 5 stops) with `[TBD % after post-fix benchmark rerun]` in place of the measured change; acceptance 14 of 14; no estimate |
| Rerun conditions, written in the draft | Same brief, models and approval mode, on the version that holds this change |
| After the rerun | Each placeholder becomes `(new - baseline) / baseline`, better or worse. The entry says one run against one run and names the other changes in that version. The PR and the release use the same figures |
| Missed criterion or failed acceptance check | Values are published; the change is not called a performance improvement |
| Owner of the rerun and the final edit | Juan Carlos, before the release. `/akili-validate` reports FR-6's criterion as pending |
| Guard | A test fails when a released section holds `[TBD`. A release cut before the rerun removes the paragraph, and the figures go in the next release's entry, naming the version measured; so the guard never holds back an unrelated release for long |

## 6. Design Decisions

| ID | Decision | Rejected | Reason |
|---|---|---|---|
| DD-1 | Connect the design rule to the checks of the building task | The gate alone | P-2: green checks that miss the case would pass any gate |
| DD-2 | The rule's one definition is in `/akili-specify` | A definition in the constitution | A project with an older template still gets it |
| DD-3 | The gate cites the existing re-run and leaves it as it is | A second set of runs before the Reviewer | P-4 and P-5: the run exists; a second one costs time and proves nothing new |
| DD-4 | A check that cannot run stops the task without using an attempt | Counting it as FAIL; sending the Reviewer anyway | Nothing was shown to be wrong, and the brief asks for checks that ran and passed |
| DD-5 | No persona edit; the brief asks for script path and setup | Restating the gate in `leader.md`; a new report field in `implementer.md` | The Leader reads the command on every run, and a copy can drift; the brief reaches projects whose personas are older |
| DD-6 | An incomplete report is an owed item | Sending it to the user | The existing continuation rule already covers it, with its cap |
| DD-7 | A 10% execute target, and only "lower" for the full loop | A higher number; no number | Two of the ten execute attempts (T5 log: T2 two, T5 four, the rest one; `progress.jsonl` records one for T2) were T5 reworks that planned checks could have avoided; other phases are not touched by this change. The figure is a target, never a claim |

No decision reverts delivered behavior, so there is no reversion to challenge. DD-4 settles a case the text left open.

## 7. Clause Walk

Rows walked: 30. Rows fixed: 10, after judgment (marked *).

| Row | Clause it implements |
|---|---|
| §5.1 content | "how overlapping results combine, what clears them, and what is never dropped" |
| §5.1 sources | "a background refresh or a late response counts as a source" |
| §5.1 list | "a list of the messages one by one must NOT count as that statement" |
| §5.1 no such area | "the UI section says so in one line with the reason" |
| §5.1 no UI | "a design with no UI must NOT be asked for anything" |
| §5.2 table | "each pair of sources that can overlap, in both arrival orders; the same result twice; a message whose text contains another message's text; and what clears the area" |
| §5.2 held back | "AND IT MUST make the results really overlap" |
| §5.2 shared check | "when the task says which" |
| §5.2 manual * | "the task lists it as a manual step with the reason" |
| §5.2 never deferred | "must NOT be left for a later task or for the Reviewer to find" |
| §5.3 covers | "the task's whole Verification … on every attempt" |
| §5.3 nothing unnamed | "must NOT add a check that the task does not name" |
| §5.3 checkpoint * | "a checkpoint report must NOT run the gate" |
| §5.3 manual steps * | "manual steps stay part of the re-run, as today, and a failed one fails the gate like any check" |
| §4 brief * | "each check's command, script path, setup and result" |
| Outcome 1 | "Implicit FAIL, as today" |
| Outcome 2 | "one attempt used, no Reviewer" |
| Outcome 3 | "raises it as an owed item, under the accounting, cap and modes of the existing continuation rule" |
| Outcome 4 | "no Reviewer and no attempt used" |
| Outcome 5 | "condition 2 of *Review intensity* is not met, so a Reviewer is owed" |
| Outcome 6 | "*Review intensity* then decides" |
| §5.3 valid run * | "is not a valid run"; "must NOT be repeated until it passes"; duration; Verifier |
| §5.4 record * | "records the gate's result, the cause … and the reason" |
| §4 spawn brief | "the Reviewer's brief carries the re-run's result" |
| §5.5 after the rerun * | "`(new - baseline) / baseline`, whether it is better or worse"; "names the other changes in the measured version" |
| §5.5 rerun conditions * | "the same brief, models and approval mode" |
| §5.5 missed criterion * | "the change is not called a performance improvement" |
| §5.5 owner * | "`/akili-validate` reports the criterion as pending, never as met" |
| §5.5 placeholder | "must NOT state an estimated or expected percentage as a result" |
| §5.5 release test | "MUST NOT ship in a released `CHANGELOG.md` section while a placeholder remains" |

## 8. Budget

| Row | Estimate |
|---|---|
| Tasks | 5 |
| Authored lines | 50 |
| Review rounds | 10 |
| Test lines | 230 |
| Prose lines | 35 |
| Copied lines | 0 |

Rollback: revert the commits. Nothing is migrated or stored.
