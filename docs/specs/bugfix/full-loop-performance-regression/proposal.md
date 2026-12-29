# Proposal: Full-loop performance regression

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Slug | derived from the free-text argument |
| Type | Bug |
| Deliverable | software (rules text and its contract tests) |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Mandate wording | "approve routine methodology gates and drive straight through specify, execute, test, validate, and archive with local commits only (NEVER git push, PR, merge, tag, release, npm publish, or screencapture)" |
| Requirement source | The brief of 2026-12-29 and the two benchmark transcripts. Source questions skipped — supplied by the brief (pre-approved mode) |
| Proposal gate | auto-approved (pre-approved mode) |
| Depends on | none |

## 2. Intent

Make the Standard flow stop paying for work that adds no evidence, and keep every check that protects the result.

## 3. Problem / Current Behavior

One full loop on the same Todo brief became slower and dearer after the 2026-12-27 rule changes.

| | arm-full-r1 | arm-full-r2 | Change |
|---|---|---|---|
| Full loop | 107.3 min, 53.34M tokens | 142.7 min, 73.82M tokens | +33.0%, +38.4% |
| `/akili-execute` | 68.1 min, 35.03M tokens | 114.5 min, 57.83M tokens | +68.1%, +65.1% |

Source: `~/Development/akili-bench/progress.jsonl` (r2) and the brief (r1). It is one run per arm, r1 ran the v2.52.0 commands, and r2's T7 lost time to a Chrome process that did not exit. The figures show the direction, not an exact cost per cause.

## 4. Proposed Outcome

The same spec produces fewer Implementer and Reviewer cycles, each suite and falsifier runs once per role that owes it, a Reviewer starts from a complete brief, and a truly mechanical task can close without a Reviewer.

## 5. Scope

1. `/akili-specify` Phase 3: bundle coupled setup, entry-point and shell work into its vertical slice; no repeat counts; command-checkable fields on tasks marked `skip-eligible` or `checklist`.
2. `/akili-execute` Step 2.3: what the re-run covers, and a structured Reviewer brief.
3. `impeccable-bridge`: load only what the task's new surface needs once the design system is recorded.
4. Docs pages, `CHANGELOG.md` and contract tests for the above.
5. The approved W-1 / W-3 wording (commit `dd2ab9f`), which the brief lists as an override to keep. It was cherry-picked before this spec's base commit.

## 6. Non-Goals

- No change to the overrides beyond item 5, to LITE rules, to pre-deploy checks, to the 3-attempt ceiling or to `author ≠ auditor`.
- No edit to vendored Impeccable files or to the personas.
- No claim of a measured gain: the benchmark rerun belongs to JC.

## 7. Affected Users, Systems, And Specs

Everyone who runs `/akili-specify` and `/akili-execute` on any host. Related archived specs: `trim-commands-and-review-intensity`, `design-template-and-pre-review-checks`, `quick-routing-and-lite-profile`, `design-skill-routing`.

## 8. Visual Reference

- Source: None. Rules text only.

## 9. Bug Diagnosis

### Observed Symptom

`/akili-execute` took 46.4 minutes and 22.8M tokens more in r2 than in r1, for the same brief and the same 14/14 acceptance.

### Reproduction Steps

Run the prompt in `~/Development/akili-bench/PROMPT.md` through the Standard flow with the r2 commands, then read each subagent's transcript. Not rerun here: a rerun takes over two hours and belongs to JC. The diagnosis reads the r1 and r2 transcripts.

### Root Cause (confirmed)

| # | Cause | Evidence read | Rule responsible |
|---|---|---|---|
| 1 | Coupled work split into its own tasks | r2 T4 (server process): one Implementer and one Reviewer for `src/server.js`; T5 (empty page, styles, harness): two of each. r1 had neither task | `akili-specify.md` Step 3.2 says how small a task must be and never when to join two |
| 2 | Falsifiers and suites repeated without a limit | r2 T5: 3 falsifiers named, 16 more mutations added by the Implementer, 22 variants run by the Leader. T6: 29, twice by the Implementer and again by the Leader. T7: 22. `tasks.md` itself asked for "three times in a row" and "five times in a row" | *Falsifiability* never caps the count; the gate's *Covers* says "whole Verification", and `Falsifier` is written inside Verification |
| 3 | Impeccable read whole by each UI task | r2 T6 and T7 each read six files: routing, `SKILL.md`, craft floor, polish and two playbooks | `design-routing.md` *Build route* steps 1, 2, 5 and 7 ask for all of them on every UI task |
| 4 | Reviewer starts without its brief | r2 split-review prompts were 430 to 806 characters and named a temp file. Reviewers then read 9 to 22 files over 4 to 7 turns; r1 prompts were 2,000 to 3,900 characters, 2 to 4 turns | Step 2.3 lets a large diff go to a file and never says the brief may not; nothing asks for line ranges |
| 5 | The skip never fires | T1's Disqualifier read "a test that only checks that some error exists"; the log says "not met (the Disqualifier needs a judgment)". T8's Done criteria needed a look at the page | Conditions 2 and 4 need commands; Step 3.2 never asks for fields that can meet them |

**Correction to the brief on cause 3.** r1's two UI tasks also read `SKILL.md`, the craft floor, polish and several playbooks. The reload is a cost both runs pay, not what made r2 slower. It is worth removing, but cause 2 explains the UI difference.

### Blast Radius

| Check | Recorded as | Result |
|---|---|---|
| **Already fixed?** | `git log --all --oneline -8 -- .claude/commands/akili-execute.md`, and a comparison of every branch's copy of the three files with `HEAD` | No. `JuankCadavid/bench-post-fix` holds the r2 results and the W-1 / W-3 wording, no fix. No ticket exists |
| **Live path?** | Standard flow: `/akili-specify` Step 3.2 → `tasks.md` → `/akili-execute` Step 2.2 → 2.3 gate → Reviewer; UI: task skill list → `impeccable-bridge` → `design-routing.md` *Build route* | On the path: the r2 log and prompts show each rule in use |
| **Siblings on the same state** | `grep -nE "review\|falsif\|re-run" size-routing.md` | LITE cites Step 2.3's re-run and gate, and never uses the skip. It inherits the re-run scope and the brief, and keeps its own rules |
| **Downstream consumers** | `grep -rlE "akili-execute\|akili-specify\|impeccable-bridge" test/*.js` and the docs pages | 40 test files; `docs/commands/akili-execute.md`, `docs/commands/akili-specify.md`, `docs/flow.md`, `docs/skills/impeccable-bridge.md` |

### Fix Strategy

`/akili-specify` in Bug Mode. The regression test is a contract test over the shipped rules: red on today's text, green after.

## 10. Approach Options

| Option | Trade-off |
|---|---|
| **A. Targeted rules at the five causes (recommended)** | Small, keeps every gate. Depends on agents following text |
| B. Revert the 2026-12-27 rule changes | Loses the pre-review gate and the override fixes, which are not the cause |
| C. Drop Reviewers for small tasks | Breaks `author ≠ auditor`; excluded by the brief |

## 11. Recommended Approach

Option A. `akili-execute.md` has 8 bytes left under its 58,816-byte cap and `akili-specify.md` 109 under 62,289, so detail goes in the Reference files and the commands keep one hard rule and a pointer.

## 12. Risks, Dependencies, And Open Questions

- **Weaker evidence.** A falsifier run once can pass by luck on a race. Repeats stay allowed for a concurrency or flakiness defect.
- **Skip abuse.** Rewriting a real doubt so that it looks like a command would hide it. The task must be marked `full` instead.
- **Larger tasks.** A bundled task still has to fit one focused session.
- **Merge.** `dd2ab9f` also lives on `JuankCadavid/bench-post-fix`. Identical text merges cleanly.

## 13. Success Criteria

- Each cause has a rule at the step that caused it, and a contract test that fails without it.
- Every review-always override, LITE rule and pre-deploy rule is unchanged, W-1 / W-3 wording aside, and a test proves it.
- Both commands stay under their byte caps; the full suite passes.
- Speed is judged only by a rerun by JC.

## 14. Next Step

```text
/akili-specify bugfix/full-loop-performance-regression
```
