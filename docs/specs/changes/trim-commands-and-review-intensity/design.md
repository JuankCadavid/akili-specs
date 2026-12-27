# Design: Trim two command prompts and make the review skip usable

**Five reference files take the conditional text, line for line. Each command keeps the heading, the trigger, the hard rule and a pointer. The predicate changes in one place.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-commands-and-review-intensity` |
| Requirements | FR-1 to FR-4, NFR-1 to NFR-5 |
| Verified at | `8d74473` |
| Design gate | see `judgment.md` |

## 2. Premise Ledger

Verified: 8 · `UNVERIFIED`: 1 (High 0, Low 1).
Blast-radius triggers: `consumer` and `shared-state` fire (rules text that tests, personas, skills and docs cite). `live-path` does not.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | Commands already read `software-architect` references by path, without activating the skill | existence | `.claude/skills/software-architect/references/pre-deploy-gate.md:3`; `akili-specify.md:90` | `8d74473` | DD-1. High | — |
| P-2 | Every target receives skill folders with their `references/` trees | data-env | `bin/akili.js:1512` copies `SOURCE_SKILLS` into each target's skills folder | `8d74473` | DD-1. High | — |
| P-3 | One test pins the count of packaged skill files | consumer | `grep -rn "SKILL_FILE_EXPECTED =" test` → 1 hit, `test/install-cursor.test.js:269` | `8d74473` | T1 scope. Low | — |
| P-4 | The predicate is defined once | location | `akili-execute.md:224`, "defined **here, and only here**" | `8d74473` | More edit sites. High | — |
| P-5 | `REVIEW_SKIPPED` readers use the block's heading, not its fields | consumer | `grep -rn "REVIEW_SKIPPED" .claude --include='*.md'` → `akili-resume.md`, `akili-archive.md`, `kaizen/SKILL.md`; each names the block or its predicate evidence | `8d74473` | A field added to the record needs a reader edit. Low | — |
| P-6 | Tests that read either command by section exist in many files | consumer | `grep -rlE "akili-(execute\|specify)" test --include='*.js'` | `8d74473` | T1 and T2 `Consumers`. Low | — |
| P-7 | The benchmark's T1 was reviewed only for override (b) | data-env | the arm's archived `execution.md:59`: "a Reviewer was used because T1 defines the exports that T3 consumes" | bench arm | NFR-4 target. Low | — |
| P-8 | Personas name command blocks, so names must survive | shared-state | `.claude/templates/leader.md:92`, `reviewer.md:71` name *Review intensity*; `judgment-day/SKILL.md` names the *Premise Ledger* block | `8d74473` | FR-1 1d. High | — |
| P-9 | A Leader opens a reference when its trigger fires | other | `UNVERIFIED — confirm at source before relying on it` | — | FR-1. Low: the hard rule stays in the command | the walkthrough in T5; then the NFR-4 rerun |

## 3. What moves

Line numbers are those of the base commit. A block moves whole.

| Reference (new) | Read when | Moved from |
|---|---|---|
| `specify-modes.md` | `Deliverable: video`, `AI Agent: yes` or `Deployed Surface: yes` | specify: Video Mode 66–72; AI Agent Mode items 2–6 (79–83); Deployed Surface Mode items 2–6 (90–94) |
| `specify-premise-ledger.md` | start of Phase 2, before Step 2.1 | specify: 330–383 |
| `specify-verification.md` | start of Step 3.2 | specify: Falsifiability 497–504 |
| `execute-exceptions.md` | a runtime event, a `STATUS: CHECKPOINT` report, a retry at the effort ceiling, a HALT, a pivot or spec amendment, a waiver | execute: ladder table and entry rungs 71–77; checkpoint bullets 246–257; effort ceiling 298; HALT steps 348–365; `REVIEW_WAIVED` table and flags 419–427; pivot steps 452–456 |
| `execute-hosts.md` | the host is not Claude Code or OpenCode, or the user asks for an unattended run | execute: host bullets 60–63; unattended text 376–384 |

What stays in the command at each site: the heading or bold name; one sentence with the trigger, path and section; and the hard rule.

| Site | Hard rule that stays |
|---|---|
| Runtime events | An event consumes no attempt. The Reviewer is never replaced by the Leader. A waiver needs the user |
| Checkpoint | No re-run and no Reviewer on it; a fresh Implementer; at most 2 per task, the third is a HALT |
| Effort ceiling | `xhigh` on T2. Never a Reviewer weaker than the Implementer, never the same model |
| HALT | Mark `[~]`, record, ask the user, do not advance. Never restore a path that no task entry accounts for |
| Pivot | Stop, mark `[~]`, no attempt consumed, user approval before resuming |
| Waiver | The record is written before `[x]`, approved by the user |
| Modes | Detect and record the row on every spec. While a mode is `yes`, no phase gate passes with its items missing |
| Premise Ledger | The section is mandatory; an absent one is never an empty state |
| Falsifiability | Every check names an input that makes it fail, run before it is claimed |

One paragraph, *Reference files*, sits before Step 0 of each command: read the named section when the trigger fires and not before; if the file cannot be read, stop that path, name it and `akili update`, and do not continue from memory. Host dispatch is the exception: a host with no readable file uses the persona prompt.

**Size.** The moved lines are about 21,000 bytes of execute and 23,000 of specify. Pointers and hard rules may add at most 2,500 and 3,500 bytes, which NFR-1 allows with the predicate's own growth counted.

## 4. Decisions

| ID | Decision | Why | Rejected |
|---|---|---|---|
| DD-1 | References live in `software-architect/references/` | Same pattern as two shipped files, works on every host, no new skill and no installer change | A new skill: changes the skill count in about 20 places. `commands/` subfolder: Claude Code would list each file as a command. `akili/` resources: a different path per host |
| DD-2 | Move verbatim, never reword | A reworded rule is a lost rule (KZ-changes--gate-falsifiability-2) | Shortening while moving |
| DD-3 | The content test embeds nothing: it reads a frozen copy of both base files from `test/fixtures/trim-base/` | CI checkouts are shallow, so `git show 8d74473` may fail | Reading git history |
| DD-4 | Budget rules stay in the command | They run at every task's finalize | Moving 4.6 KB that every run reads |
| DD-5 | Condition 4 asks for each Done criterion to be confirmed by command | Two overrides get narrower, so the evidence gets stricter | Narrowing alone |
| DD-6 | No new closing record | `/akili-resume`, `/akili-archive`, `kaizen` and the panel already know `REVIEW_SKIPPED` | `REVIEW_CHECKLIST` |
| DD-7 | A task with no `Review` value is always reviewed | An old or incomplete plan never made the claim | Treating it as `checklist` |

**Reversion challenge (overrides b and c): what does narrowing these break?** A new internal symbol with a wrong signature can now pass unreviewed. It is caught when its first reader is built and reviewed, and FR-4 4a names it to that Reviewer. If no later task is reviewed, `/akili-test` and `/akili-validate` are the remaining checks. Contracts seen outside the spec, security, data loss, rework and rules text stay reviewed.

## 5. Surfaces that state the predicate

`docs/commands/akili-execute.md` (the `Review` paragraph), `docs/commands/akili-specify.md`, `docs/flow.md`, `docs/model-routing.md` → *Review intensity*, `akili-specify.md` Step 3.2 (`Review` field) and Step 3.3 (list). They cite the predicate by name; only sentences that contradict FR-3 or FR-4 change. The `CHANGELOG.md` *Unreleased* note on the closed trial says the predicate stays "unchanged"; that clause gains "until this release's change below".

## 6. Budget

| Row | Estimate |
|---|---|
| Tasks | 5 |
| Authored lines | 130 |
| Review rounds | 8 |
| Test lines | 300 |
| Prose lines | 40 |
| Copied lines | 1,240 (about 160 moved lines, source `akili-execute.md` and `akili-specify.md`; 1,077 frozen base lines) |

Clause walk: 9 hard-rule rows and 7 decisions walked against FR-1 to FR-4, 0 open.
