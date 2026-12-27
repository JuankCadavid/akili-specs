# Proposal: Overlapping-Message Rule And Pre-Review Check Gate

**Answer first:** give every UI design a rule for results that overlap in one message area, make each task that builds such an area test that rule from attempt 1, and make "all automated checks green, re-run by a non-author" an explicit gate that `/akili-execute` passes before it spawns a Reviewer.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Type | Change |
| Deliverable | software (command text, one docs page, tests) |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)`. Mandate: "Si por favor inicia !!!!", auto-approve routine gates and drive to tested, validated local commits |
| Requirement source | The brief; `~/Development/akili-bench/arm-full-r1/docs/specs/kaizen/upstream-2026-12-27.md` (KZ-changes--todo-app-1); `~/Development/akili-bench/progress.jsonl` |
| Source questions | skipped — supplied by the brief (pre-approved mode); visual source: none |
| Base | `8d74473` |
| Depends on | none |
| Parallel-safe | no — `CHANGELOG.md` and two shared command files |
| Out of bounds | push, PR, merge, tag, release, npm publish, `akili update`, `screencapture` |

## 2. Intent

Stop the rework cycle seen in the bench, where one task took four attempts and a HALT, by closing the design gap that caused it and by never spending a Reviewer on work whose checks are not green.

## 3. Problem / Current Behavior

"T5 log" is `~/Development/akili-bench/arm-full-r1/docs/specs/archive/2026-12-27-changes--todo-app/execution.md`, entry T5.

| # | Today | Evidence |
|---|---|---|
| 1 | No design rule asks how overlapping results combine in one message area | `grep -rniE "message area\|overlapping\|status message" .claude/commands .claude/templates docs/*.md`: 0 hits at `8d74473` |
| 2 | That gap cost three Reviewer FAILs and a HALT; each attempt fixed the reported order of events and left another one open | T5 log, attempts 1 to 3 and *HALT: T5*; upstream report, row KZ-changes--todo-app-1 |
| 3 | The project design template is drafted by `/akili-constitution` Step 7; its item 2 names no UI content rule. The package ships no `design.md` template file | `.claude/commands/akili-constitution.md`, *Step 7*, item 2 |
| 4 | The non-author re-run comes before the Reviewer only in the loop pseudocode. The numbered steps the Leader follows go from the report to the diff to the Reviewer and never name it | `.claude/commands/akili-execute.md`, Step 2 loop; Step 2.3, *When the Implementer reports completion* |
| 5 | No text says what makes a check deterministic or reproducible, or what happens when a check cannot run | same file, *The evidence re-run* |

### Correction to the brief

The brief says T5's checks "ran late". The T5 log says otherwise: in every attempt the checks ran and passed, and the Leader re-ran them (`VERIFIED`), with the Reviewer's verdict recorded after that. They passed because none covered the failing order of events; in attempt 1 a check even "expected the defect", and attempt 3's defect was found by reading.

A gate alone would therefore not have saved T5. This proposal keeps the requested gate and also connects the design rule to the checks (scope item 2), which is the part that addresses T5.

## 4. Proposed Outcome

- A design with a shared message area states how overlapping results combine, what clears them, and what is never dropped.
- The task that builds the area carries a deterministic check for each of those statements, in each arrival order, from attempt 1.
- No Reviewer is spawned for an attempt until its automated checks are green in a non-author re-run.

## 5. Scope

1. The rule in `/akili-specify` Step 2.2 and in the design template of `/akili-constitution` Step 7.
2. A task rule in `/akili-specify` Step 3.2 that turns the design statements into checks.
3. A named **Pre-review gate** in `/akili-execute` Step 2.3, with its outcomes, cited from the loop, the numbered steps, the guardrails and the log format.
4. `docs/flow.md`, `CHANGELOG.md`, and contract tests.

## 6. Non-Goals

- No change to the 3-attempt ceiling, the *Review intensity* predicate, its overrides, or what consumes an attempt.
- No persona edit: the Implementer already must not report completion on a failing verification.
- No new command, hook, CLI behavior or packaged template file.
- No duplicate-click rule (KZ-changes--todo-app-2); that lesson was not sent upstream.

## 7. Affected Users, Systems, And Specs

Users of `/akili-constitution`, `/akili-specify` and `/akili-execute` on all install targets. Builds on the archived `changes/review-intensity-routing` and `changes/streamline-gates-reviews`, whose tests must stay green. A project with an existing design template gets the rule through `/akili-specify`, without re-running the constitution.

## 8. Visual Reference

- Source: None. Command text, documentation and tests only.

## 9. Requirement Delta Preview

### ADDED Requirements

- Overlapping-results rule for a shared message area, in the design step and the design template.
- Checks for that rule in the task that builds the area.
- Pre-review gate with a stated outcome for: green, red or different, cannot run, no automated check.

### MODIFIED Requirements

- The Leader's numbered steps name the re-run between the completion report and the Reviewer. The re-run itself stays as it is: always, by a non-author, never waived.

### REMOVED Requirements

- None.

## 10. Approach Options

| Option | Trade-off |
|---|---|
| A. Design rule only | Smallest, but ignores half of the request, and nothing tests the rule |
| B. Design rule, checks derived from it, and a named gate around the existing re-run (recommended) | About 40 lines of rules text; reuses the re-run and its accounting |
| C. B plus a new script or hook that blocks the Reviewer spawn | Enforced by code, but host-specific, and the re-run already exists |

## 11. Recommended Approach

Option B. It is the smallest change that covers both requests and the cause the log shows.

## 12. Risks, Dependencies, And Open Questions

- **Two definitions of the re-run.** The gate must cite the existing paragraph, not restate it.
- **Unstated outcomes** (KZ-004): the gate lists every input, including a check that cannot run and a task with no automated check.
- **Attempt accounting** must not change: only a red or different result is a `MISMATCH`.
- One bench run is thin evidence; no attempt count is promised, and a rerun is one more run, on a version that also holds other changes.

Open questions: none.

## 13. Success Criteria

- The three commands carry the rules, and contract tests fail when any one of them is removed.
- A walk of the T5 events against the new text names a planned check for each of the message-order defects before attempt 1.
- `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` pass.

- **Measured effect (added by Juan Carlos, 2026-12-27):** a benchmark rerun after this ships, compared with the 2026-12-27 baseline (full loop 107.3 min, 53.34M tokens, 5 stops; execute 68.1 min, 35.03M tokens). Criteria: `requirements.md` FR-6. The CHANGELOG draft carries placeholders until then.

## 14. Next Step

```text
/akili-specify changes/design-template-and-pre-review-checks
```
