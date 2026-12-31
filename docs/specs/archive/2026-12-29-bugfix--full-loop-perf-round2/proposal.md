# Proposal: Full-loop performance, round 2

**The third benchmark run missed its target because UI rules had no limit, their checks had no limit, and validation stopped to ask about optional work. This change sets those limits and keeps every quality gate.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round2` |
| Type | Bug |
| Deliverable | software (rules text and its contract tests) |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Mandate wording | "Routine methodology gates are pre-approved (JC). Run the full loop (propose -> specify -> execute -> validate -> archive), run npm test and npm run verify:cli, and commit locally. No push." |
| Requirement source | JC's brief of 2026-12-29 and the r3 records. Source questions skipped — supplied by the brief (pre-approved mode) |
| Proposal gate | auto-approved (pre-approved mode) |
| Depends on | none. Follows the archived `bugfix/full-loop-performance-regression` and `changes/context-loading-policy` on this branch |

## 2. Intent

Make a UI task converge in fewer rounds, with checks in proportion to its risk, and let a pre-approved validation finish without optional questions.

## 3. Problem / Current Behavior

| | r1 | r3 | Target |
|---|---|---|---|
| Full loop | 107.3 min, 53.34M tokens, 5 stops | 145.8 min, 69.22M tokens, 3 stops | under r1, 14/14 |
| `/akili-validate` | 11.4 min, 7.05M | 29.0 min, 13.34M, 2 stops | — |
| Acceptance | 14/14 | 14/14 | 14/14 |

Source: `~/Development/akili-bench/progress.jsonl` (r3) and the brief (r1, and the 137.9 min net figure). One run per arm. r3's validate time includes about 1.8 min of a terminal restart and 3.2 min waiting on a permission prompt, which no rule here can remove.

## 4. Proposed Outcome

- A UI spec lists the interaction and focus cases it covers, and says what holds outside that list.
- A UI task checks those cases once, with no generated combinations, and a rework repeats only what it can have changed.
- A Reviewer reports all it finds in one round, and the approved list decides what is a FAIL.
- A pre-approved validation fixes FAIL findings, records WARN findings, and asks nothing about an optional engine.

## 5. Scope

1. `/akili-specify`: bounded interaction and focus rules in `design.md`, matched in `requirements.md` and `tasks.md`.
2. `/akili-execute`: proportionate UI checks, rework and continuation limits, one-round UI review.
3. `/akili-validate` and the engine question of `impeccable-bridge`: behavior under `pre-approved`.
4. The Reference files, docs pages, `CHANGELOG.md` and contract tests for the above.

## 6. Non-Goals

- No change to the review-skip conditions, overrides (a) to (g), the never-waived re-run, the 3-attempt ceiling, LITE, the pre-deploy gate, the personas or vendored Impeccable.
- No change to when a falsifier runs. T4 repeated its three falsifiers on each rework, as the current rule asks; that rule protects the red evidence and the brief does not name it for change. The backup copies made for those red runs, which the brief lists as a cost, stay for the same reason: the work is uncommitted, so a copy is the safe way back.
- No higher byte cap for a command or for the context loading policy.
- No claim of a measured gain: the rerun belongs to JC.

## 7. Affected Users, Systems, And Specs

Everyone who runs the three commands on UI work, and everyone who validates under `pre-approved`.

## 8. Visual Reference

- Source: None. Rules text only.

## 9. Bug Diagnosis

### Observed Symptom

Same brief, same acceptance as r1, 38.5 min and 15.88M tokens more.

### Reproduction Steps

Run `~/Development/akili-bench/PROMPT.md` through the Standard flow with this branch's commands. Not rerun here; the diagnosis reads the r3 spec records in `arm-full-r3/docs/specs/archive/2026-12-29-features--todo-app/` and `r3-monitor-notes.md`.

### Root Cause (confirmed)

| # | Cause | Evidence read | Rule responsible |
|---|---|---|---|
| 1 | Interaction rules with no limit | FR-13.S4 "the editor, its draft, caret and focus are unchanged"; FR-14.S3 "any reason", "nearest following row"; design §8.5. Attempts 1 and 2 failed on tied timestamps, a clock set back, and rows arriving with a filter change: each true to the letter | `/akili-specify` Step 2.2 bounds a message area only. Nothing bounds focus or row behavior |
| 2 | Checks with no limit | 7,680 generated cases by the Implementer, 163,840 by the Leader, 1.24 million random runs; `checks/t3.js` run by author and Leader on all three attempts | *Pre-review gate* says "Add no check that the task does not name", but nothing says so to the Implementer or names enumeration |
| 3 | Findings spread over rounds (not confirmed by r3) | Three review rounds, each with new issues (attempt 1: three, attempt 2: two). r3 does **not** prove that one full round would have saved one: the attempt 2 focus defect came from the Leader's own continuation brief. This cause rests on the brief | The report contract never asks for everything in one round |
| 4 | Validation asks and fixes too much | Stops at 13:28 (engine) and 13:49 (warnings); then W-1, W-3, W-8 fixed | Phase 8 asks "fix all, fix critical only, or keep only the report" in every mode; *Engine consent* "always stops for the user" |

**Corrections to the brief.**

- The 163,840 cases were a Leader probe, not a project test. The limit must bind the Leader too.
- The T4 FAIL findings were not polish: each broke a clause as written, and one named the wrong action to the user. The clauses were too wide, not the Reviewers too strict.
- Attempt 3's Reviewer filed a breach of FR-13.S4 as ADVISORY, and validation then failed it (V-1). So "narrow cases are ADVISORY" is safe only when the approved spec itself draws the line; otherwise the cost moves to `/akili-validate`.

**Reported by the brief, not checked here:** the time and token split per T4 attempt, the 486-line script and the skill reloads per spawn.

### Blast Radius

| Check | Recorded as | Result |
|---|---|---|
| **Already fixed?** | `git log --all --oneline -8 -- .claude/commands/akili-{execute,validate,specify}.md`; every branch's `akili-validate.md` searched for `WARN-level\|FAIL-level` | No. The newest commits are round 1, on this branch. No ticket exists |
| **Live path?** | Standard flow: Step 2.2 → `design.md` → Step 3.2 → `tasks.md` → `/akili-execute` 2.2 → 2.3 → Reviewer; `/akili-validate` Phase 5 → bridge Step 0 → *Engine consent*; Phase 8 | On the path: the r3 records show each rule in use |
| **Siblings on the same state** | `grep -rnE "consent" .claude/skills/impeccable-bridge .claude/commands` | `/akili-test`, `/akili-execute`, `/akili-audit design` and the `modern-web-guidance` gate also ask. The brief names validate only; they stay as they are |
| **Downstream consumers** | `grep -rlE "akili-validate" test docs .claude` | `akili-archive.md` readiness ("WARN findings are either accepted or assigned"); tests of the bridge, the trimmed commands and the docs pages |

### Fix Strategy

`/akili-specify` in Bug Mode. The regression test is a contract test over the shipped rules: red on today's text, green after.

## 10. Approach Options

| Option | Trade-off |
|---|---|
| **A. Bound the rules in the spec, then let review and checks follow that list (recommended)** | One source for what counts. Needs edits in three commands |
| B. Tell Reviewers to downgrade narrow findings | Smallest edit. It weakens the gate, and V-1 shows validation would fail the same finding later |
| C. Cap rounds or minutes for UI tasks | Predictable cost, but it can close a task with a real defect |

## 11. Recommended Approach

Option A. `akili-execute.md` has 10 bytes left under its cap and `akili-specify.md` 68, so the detail goes in the Reference files.

## 12. Risks, Dependencies, And Open Questions

- **A defect outside the list ships.** The spec states a floor that holds everywhere: no lost or wrong data, no false message, no security or access failure. A breach of the floor is always a FAIL.
- **Bounds used to hide work.** The list covers each user action in scope, and the user sees it at the design gate.
- **WARN findings pile up unseen.** Each is recorded with its consequence and shown in the final summary.

## 13. Success Criteria

- Each cause has a rule at the step that caused it, and a contract test that fails without it.
- The protections in *Non-Goals* are unchanged, and a test or a diff proves it.
- Byte caps hold; `npm test` and `npm run verify:cli` pass.

## 14. Next Step

```text
/akili-specify bugfix/full-loop-perf-round2
```
