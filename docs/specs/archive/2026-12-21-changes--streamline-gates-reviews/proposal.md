# Proposal: Streamline Gates and Reviews

**Recommendation (Option B):** keep the Budget Tripwire as a hard stop, but make it fire on scope explosion instead of estimation noise. Give it one formula, count only authored lines, and define what a review round is. Let the user pre-approve routine gates at any point in a run, with one closed list of stops that no mandate can lift. Ship the three pending Kaizen lessons that prevent rework. This is a text change to three commands, one persona and their docs and tests; no installer or CLI behavior changes.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Type | **Change** |
| Deliverable | software (methodology text and its contract tests) |
| Stack (detected) | `not evaluated`: no application stack is touched (Markdown prompts and `node:test` contract tests) |
| Approval Mode | `pre-approved (JC, 2026-12-21)`. Mandate, verbatim: "Routine gates are pre-approved by JC for this run (the orchestrator will approve routine gates and safe tool prompts here); stop and ask only for genuinely risky or major architectural decisions." |
| Operating limits | From the brief: local only. No `git push`, `gh pr create/merge`, `git tag`, `npm publish` or `akili update`. Do not touch `~/Development/sdd-jc-methodology` or other worktrees |
| Requirement source | The brief, plus the three Kaizen entries it names. `source questions skipped — supplied by the brief (pre-approved mode)`. The brief names no visual source, and the change has no UI |
| Depends on | none |
| Parallel-safe | yes, as of 2026-12-21: the two sibling branches (`feat/antigravity-gemini-4-routing`, `feat/vendored-skills-sync`) change only their own spec folders so far. Re-check `CHANGELOG.md` and the edited commands before merging |
| Date | 2026-12-21 |
| Status | Draft |

## 2. Intent

A user who authorizes an autonomous run should be stopped only when something needs their judgment. Today they are also stopped when an estimate was slightly wrong.

## 3. Problem / Current Behavior

| # | Claim | Citation |
|---|---|---|
| 1 | The tripwire has no headroom: any excess over the estimate stops the run | `.claude/commands/akili-execute.md` §2.4 *Budget Tripwire*: "When actual execution exceeds it, **stop and escalate to the user**" |
| 2 | The budget does not say which lines count. Step 2.4 asks for "expected LOC" and says nothing about copied, generated, test or prose lines | `.claude/commands/akili-specify.md` Step 2.4 |
| 3 | Specs have therefore invented their own headroom, or used none | `archive/2026-10-16-changes--routing-keyboard-select/execution.md:127` ("~430 (tripwire ~520)"); `kaizen/changes--openseo-integration.md` (~2,241 vs ~2,150, a stop at 4% over) |
| 4 | Vendored bytes were estimated, not measured: ~715 lines estimated, ~1,001 actual, which fired the tripwire. The files were already on disk | `kaizen/changes--openseo-integration.md` — *Budget for copied bytes* |
| 5 | Test lines overrun almost every time, and the methodology already calls the result a false alarm | `.claude/skills/verification-anti-patterns/SKILL.md` AP-4: "The budget tripwire fired as a false alarm in every case, desensitizing the team to real overruns" |
| 6 | A review round is only partly defined ("Reviewer verdicts only"), so two lenses on one attempt have counted as two rounds | `akili-execute.md` §2.4; `archive/2026-12-03-changes--akili-finops/execution.md:623` ("4 (two lenses × two attempts)") |
| 7 | Pre-approval is valid only as an "explicit up-front user mandate", though JC has also given mandates mid-run | `akili-propose.md` Step 1 *Approval Mode*; `archive/2026-10-21-changes--grokbot-target/execution.md:79` |
| 8 | The list of stops that no mandate can lift does not name push, PR, merge, release or publish | `akili-propose.md` Step 1 *Approval Mode* |
| 9 | Three lessons that would have prevented rework are recorded but not in the shipped text | `kaizen/changes--usage-guard-panel.md` P1, `kaizen/changes--video-production-qa.md` P1–P2, `kaizen/changes--openseo-integration.md` P4, all `pending` |

### Would 1.5× headroom have helped?

This replays the proposed line threshold on nine specs whose Kaizen entries record budget stops or raises. Ratios use the recorded totals. Those totals mix code, tests and sometimes copied lines on both sides of the ratio, so the last column is indicative, not exact. Two more entries record stops and are not in the table: `akili-finops` (11,185 / 5,500 = 2.03, would still stop) and `kaizen-loop-closure` (a round stop; no line figure recorded).

| Spec | Stops or raises recorded | Final or raised lines ÷ first recorded budget | Line stop at 1.5×? |
|---|---|---|---|
| `openseo-integration` | 1 | 2,618 / 2,150 = 1.22 | no |
| `video-production-qa` | 1 | 992 / 830 = 1.20 | no |
| `modern-web-guidance` | 2 | 1,469 / 1,120 = 1.31 | no |
| `golang-skill` | 2 | 330 / 260 = 1.27 (raised value) | no |
| `akili-panel-polish` | 2 | 1,100 / 650 = 1.69 (raised value; tests ~800 of the lines, code ~260) | at most one |
| `akili-panel-model-skills` | 2 | 1,228 / 750 = 1.64 (tests ran ~3× the code) | at most one |
| `usage-guard-panel` | 5 | 1,211 / 650 = 1.86 | one |
| `akili-panel` | 2 | 4,000 / 2,100 = 1.90 (raised value) | one |
| `grokbot-target` | 2 | 1,628 / 790 = 2.06 | one |

Four of the nine would have had no line stop, and the other five at most one each. In at least three of those five, most of the lines were tests, which the new measure does not count. The replay covers lines only; some recorded stops were about review rounds.

## 4. Proposed Outcome

- A small overrun is logged in the task's running totals and the run continues.
- A real scope explosion still stops the run, in every Approval Mode.
- One stop settles the budget for the rest of the spec, instead of a series of small raises.
- A pre-approved run has one closed, visible list of reasons to stop.
- Three known causes of rework are caught before review or validation.

## 5. Scope

### A. Budget Tripwire calibration (`akili-specify` Step 2.4, `akili-execute` §2.4)

| Rule | Proposed content |
|---|---|
| Lines that count | Authored product lines added: code, and rules text that agents execute |
| Lines reported, never a trigger | Test lines (estimated per AP-4), prose docs and `CHANGELOG.md` |
| Lines excluded | Vendored or copied files (measured with `wc -l` at specify time and listed on their own row), generated files, and `docs/specs/**` |
| Line tripwire | Stop when authored lines pass **1.5× the estimate and are at least 150 over it** |
| Round tripwire | Stop when rounds pass **1.5× the estimate and are at least 3 over it** |
| Task tripwire | Any task outside the approved `tasks.md` needs the user's approval. The approved `tasks.md` replaces the design's task estimate as the reference (design DD-9) |
| One review round | One Reviewer verdict (`PASS` or `FAIL`) on one attempt of one task. Parallel lenses or split reviewers on the same attempt are one round |
| Not a round | Runtime events, checkpoints, continuations, evidence re-runs, `judgment-day`, `/akili-test`, `/akili-validate` |
| Between estimate and tripwire | Logged in the running totals with the cause; no pause |
| At a stop | The Leader re-estimates **all** remaining tasks and asks once |
| User-approved amendment | Adds its own lines and rounds to the budget when it is approved |
| Precedence | A tripwire number the user set explicitly wins over the formula |

### B. Approval Mode (`akili-propose` Step 1; cited by `akili-specify` and `akili-execute`)

- A mandate may be given up front **or mid-run**. It is quoted, dated, and applies from that point on.
- One closed list of stops, defined once in `akili-propose`: HALT, Pivot, a tripped budget, `FATAL_FAIL`, `PRODUCT_BUG`, destructive or irreversible actions, `/akili-quick` escalations, and **push, PR, merge, tag, release or publish** (new). The existing command-specific stops stay: severe `judgment-day` findings, `REVIEW_WAIVED`, the Leader-inline ask, and no distinct Tester model.
- Under `pre-approved`, a **factual correction with a single possible answer** (a wrong count, path or quote) is applied and logged without a pause. Anything that changes scope, a design decision or risk still stops.

### C. Kaizen lessons

| Source | Where it lands |
|---|---|
| `usage-guard-panel` P1 | `akili-execute` *Pivot Protocol*: list every closed task whose output describes the changed behavior (CHANGELOG, README, user docs), then reopen it or quote-check the named lines in the same pass |
| `video-production-qa` P1–P2 | `akili-specify` Step 3.2, the `task.md` template line in `akili-constitution` Step 7, and `reviewer.md` *Audit Checklist*: a Disqualifier keeps the requirement's whole failing condition, and a finding that meets that condition is a `FAIL` even when the Disqualifier is narrower |
| `openseo-integration` P4 | `akili-specify`, before the design gate: check each design row against the exact clause it implements, quote the clause, and fix contradictions before approval |

### D. Sync and evidence

- Text-contract tests, including the pinned mandate sentence in `test/command-contracts.test.js`.
- `docs/flow.md`, `docs/commands/` pages that describe these rules, AP-4 wording if it conflicts, and `CHANGELOG.md` `Unreleased`.
- A grep for surviving copies of the old rules across `.claude/`, `docs/` and `AGENTS.md`.

**About `.agents/`:** it is gitignored and absent from this worktree, so it cannot be part of the commit. `.claude/` is the only source for all six install targets. Before `/akili-execute`, the local `.agents/` is created from this branch's `.claude/templates/`, without reading the main checkout. After the persona edit it is refreshed and checked with `node bin/akili.js doctor --agents`.

## 6. Non-Goals

- Removing the tripwire, or letting `pre-approved` pass it.
- Changing the 3-attempt ceiling, the Reviewer requirement, the evidence re-run or the *Review intensity* predicate (`changes/close-review-intensity-trial` owns that).
- Other pending Kaizen items, and stamping the status of these ones. Only Apply Mode on `dev` may do that.
- Hand-editing `digests.json` or `since=` markers; `scripts/release.js` owns them.

## 7. Affected Users, Systems, And Specs

| Area | Files |
|---|---|
| Commands | `akili-propose.md`, `akili-specify.md`, `akili-execute.md`; one line in `akili-constitution.md`. `akili-test.md` needs no edit (design DD-7) |
| Personas | `.claude/templates/reviewer.md` (*Audit Checklist*) and one clause in `leader.md` on merge approval (added after design review, design DD-8) |
| Docs and tests | `docs/flow.md`, `docs/commands/`, `CHANGELOG.md`, `test/` |
| Projects using AKILI | They get the command text on update, and the persona text through `akili doctor --agents --fix` |
| Specs already running | An explicit tripwire number stays in force. A bare estimate gets the new formula |

## 8. Visual Reference

- Source: None
- Notes: methodology text only; no UI.

## 9. Requirement Delta Preview

### ADDED Requirements

- The budget records authored, test and copied lines separately; copied lines are measured, not estimated.
- A review round has one definition, with a list of what does not count.
- Push, PR, merge, tag, release and publish always stop for the user.
- Design rows are checked against their requirement clauses before the design gate.
- A pivot names the closed tasks whose output it makes stale.

### MODIFIED Requirements

- The tripwire fires past a threshold instead of at the first line or round over the estimate.
- Pre-approval can start mid-run and covers single-answer factual corrections.
- A Disqualifier can no longer narrow the requirement it restates, and the Reviewer fails on the requirement's own condition.

### REMOVED Requirements

- None.

## 10. Approach Options

| Option | What it does | Trade-off |
|---|---|---|
| A. Better estimates only | Measure copied files and price tests per AP-4; keep the zero-headroom stop | Smallest edit, but a 4% miss still stops the run |
| **B. Calibrated tripwire, still a hard stop** | Everything in Scope | More text to keep consistent; an overrun below 1.5× is seen in the log, not at a stop |
| C. Tripwire auto-passes under `pre-approved` | Log the overrun and continue | Fewest stops, but nothing would catch a runaway autonomous run |

## 11. Recommended Approach

**Option B.** Option A leaves the main complaint in place. Option C removes the only size check from the runs that nobody is watching.

## 12. Risks, Dependencies, And Open Questions

| Risk | Mitigation |
|---|---|
| Rules restated in several files drift apart (KZ-002, KZ-changes--gate-falsifiability-2) | Define each rule once and cite it by name; sweep for old wording; contract tests |
| Tests or docs grow without a stop | They are still reported in every task's running totals |
| 1.5×, 150 lines and 3 rounds are judgment calls | The line replay in §3 supports 1.5×. The two floors have no replay behind them; Kaizen entries already record budget stops, so they can be tuned later |
| This spec edits the rules it runs under | It runs under the text on this branch at the start of `/akili-execute`, and its design records the budget in the new form with explicit tripwire numbers |

**Decision taken, open to correction:** the brief's list of hard stops does not mention the Pivot Protocol or the tripwire. This proposal keeps both. A Pivot means the approved spec is wrong, and goal (b) asks the tripwire to keep catching real scope explosion.

**Open questions:** none that block `/akili-specify`.

## 13. Success Criteria

- An overrun below the threshold produces a log line and no stop; one above it stops in both Approval Modes.
- The tripwire formula, the review-round definition and the list of stops are each defined in one place.
- Each Kaizen lesson in §5C is present in shipped text and pinned by a test that was seen failing first.
- No surviving text says that any excess over the estimate stops the run.
- `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` pass.

## 14. Next Step

```text
/akili-specify changes/streamline-gates-reviews
```
