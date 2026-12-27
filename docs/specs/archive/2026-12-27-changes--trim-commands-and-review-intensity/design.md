# Design: Trim two command prompts and make the review skip usable

**Five reference files take the moved text, line for line. Each command keeps the heading, the trigger, the hard rule and a pointer. The predicate changes in one place.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-commands-and-review-intensity` |
| Requirements | FR-1 to FR-4, NFR-1 to NFR-5 |
| Verified at | `8d74473` |
| Design gate | see `judgment.md` |

## 2. Premise Ledger

Verified: 12 · `UNVERIFIED`: 1 (High 0, Low 1).
Blast-radius triggers: `consumer` and `shared-state` fire (rules text that tests, personas, skills and docs cite). `live-path` does not.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | Commands already read `software-architect` references by path, without activating the skill | existence | `.claude/skills/software-architect/references/pre-deploy-gate.md:3`; `akili-specify.md:90` | `8d74473` | DD-1. High | — |
| P-2 | Every target receives skill folders with their `references/` trees | data-env | `bin/akili.js:1512` copies `SOURCE_SKILLS` into each target's skills folder | `8d74473` | DD-1. High | — |
| P-3 | One test pins the count of packaged skill files | consumer | `grep -rn "SKILL_FILE_EXPECTED =" test` → 1 hit, `test/install-cursor.test.js:269` | `8d74473` | T1 scope. Low | — |
| P-4 | The predicate is defined once | location | `akili-execute.md:224`, "defined **here, and only here**" | `8d74473` | More edit sites. High | — |
| P-5 | Readers of `REVIEW_SKIPPED` outside the two commands use its heading and predicate evidence, so an added row breaks none; the panel does not read it | consumer | `grep -rln "REVIEW_SKIPPED" .claude` → `akili-execute.md`, `akili-resume.md`, `akili-archive.md`, `kaizen/SKILL.md` | `8d74473` | A reader edit is needed. Low | — |
| P-6 | Tests that read either command by section exist in many files | consumer | `grep -rlE "akili-(execute\|specify)" test --include='*.js'` → 26 files; at least five more list the whole commands folder (`flow-data`, `docs-overview`, `antigravity-discovery`, `flow-figure-contract`, `akili-panel-cli-coverage`); the full suite is the sweep that settles it | `8d74473` | T1 and T2 `Consumers`. Low | — |
| P-7 | The benchmark's T1 was reviewed only for override (b) | data-env | the arm's archived `execution.md:59`: "a Reviewer was used because T1 defines the exports that T3 consumes" | bench arm | NFR-4 target. Low | — |
| P-8 | Personas name command blocks, so names must survive | shared-state | `.claude/templates/leader.md:92`, `reviewer.md:71` name *Review intensity*; `judgment-day/SKILL.md` names the *Premise Ledger* block | `8d74473` | FR-1 1d. High | — |
| P-10 | The mapped lines total 18,430 bytes of execute and 20,953 of specify | data-env | byte count of the §3 ranges with a Node script: 55,090 and 56,909 bytes remain | `8d74473` | NFR-1 cannot be met. High | — |
| P-11 | The Step 8F hook blocks `[x]` when `execution.md` has no `PASS` | shared-state | `akili-constitution.md`, Step 8F script: `if ! grep -q "PASS" "$exec_md"` | `8d74473` | A first-task skip is blocked in projects with the hook. High | — |
| P-12 | Execute had 76 Leader turns and 14 Reviewer spawns; Reviewer spawns used about 1.7M tokens | data-env | usage entries of the arm's session files under the Claude projects folder, deduplicated by message id, 12:33:15Z to 13:41:21Z: 76 in the execute session, plus 2 closing messages of the constitution session (78 in all). The arm's own `spawns:` lines give about 1.03M because the host counts differently | bench arm | NFR-4 target. Low | — |
| P-13 | A sibling branch freezes the *evidence re-run* paragraph, the *Review intensity* table and its overrides | other | `git show feat/design-template-pre-review-checks:docs/specs/changes/design-template-and-pre-review-checks/tasks.md`, T2 Scope: "stay byte for byte" | `64bce1d` | DD-9. Its freeze conflicts with T3, so whichever branch merges second updates it; reported to JC. Low | — |
| P-9 | A Leader opens a reference when its trigger fires | other | `UNVERIFIED — confirm at source before relying on it` | — | FR-1. Low: the hard rule stays in the command | the walkthrough in T5; then the NFR-4 rerun |

## 3. What moves

Line numbers are those of the base commit. A block moves whole, except where a row names lines that stay.

| Reference (new) | Read when | Moved from |
|---|---|---|
| `specify-modes.md` | `Deliverable: video`, `AI Agent: yes` or `Deployed Surface: yes` | specify: Video Mode 66–72; AI Agent Mode items 2–6 (79–83); Deployed Surface Mode items 2–6 (90–94) |
| `specify-premise-ledger.md` | start of Phase 2, before Step 2.1 (**deferred**: every full run) | specify: 330–383 |
| `specify-verification.md` | start of Step 3.2 (**deferred**: every full run) | specify: Falsifiability 497–504 |
| `execute-exceptions.md` | a runtime event, a `STATUS: CHECKPOINT` report, a retry at the effort ceiling, a HALT, a pivot or spec amendment, a waiver, a blocked `[x]` write | execute: ladder table and entry rungs 71–77; checkpoint bullets 246–249 and 252–256; effort ceiling 298; evidence-order reasons 325–334; HALT steps 348–366; `REVIEW_WAIVED` table and flags 419–427; pivot steps 452–456 |
| `execute-hosts.md` | the host is not Claude Code or OpenCode, or the user asks for an unattended run | execute: host bullets 60–63; unattended text 376–384 |

What stays in the command at each site: the heading or bold name; one sentence with the trigger, path and section; and the hard rule.

| Site | Hard rule that stays |
|---|---|
| Reports with no checkpoint status | Lines 250, 251 and 257 stay whole: they cover reports that never fire the checkpoint trigger |
| Evidence order | Write `execution.md` before the checkbox, always; a hook block is answered by writing the evidence, never by a workaround |
| Hosts | Named wrapper when it exists, else the persona prompt. `/goal` never under `gated`; hosts other than Claude Code run attended |
| Runtime events | An event consumes no attempt. The Reviewer is never replaced by the Leader. A waiver needs the user |
| Checkpoint | No re-run and no Reviewer on it; a fresh Implementer; at most 2 per task, the third is a HALT |
| Effort ceiling | `xhigh` on T2. Never a Reviewer weaker than the Implementer, never the same model |
| HALT | Mark `[~]`, record, ask the user, do not advance. Never restore a path that no task entry accounts for |
| Pivot | Stop, mark `[~]`, no attempt consumed, user approval before resuming |
| Waiver | The record is written before `[x]`, approved by the user |
| Modes | AI Agent and Deployed Surface: detect and record the row on every spec; while the mode is `yes`, no phase gate passes with the items that phase produces missing. Video Mode has no such gate rule in the base, so its pointer adds none |
| Premise Ledger | The section is mandatory; an absent one is never an empty state |
| Falsifiability | Every check names an input that makes it fail, run before it is claimed |

One paragraph, *Reference files*, sits before Step 0 of each command: read the named section when the trigger fires, or earlier when another step cites its rules; **a session that enters at a later phase, or resumes a task, first reads every section whose trigger has already passed and that applies**; if one of the files this spec adds cannot be read, stop that path, name it and `akili update`, and do not continue from memory. The paragraph names those files: any other file in the same folder keeps the missing-file rule stated where it is cited. Host dispatch is the exception: a host whose section cannot be read uses the persona prompt.

**Size.** After the move, 55,090 bytes of execute and 56,909 of specify remain (P-10). NFR-1 leaves 3,726 and 5,380 bytes for pointers, hard rules and the T3 edits. T2 ends at 57,900 or less, so T3 has at least 916 bytes and mostly replaces text. (Amended 2026-12-27: the first cap, 1,900 bytes for T2, forced the pointers into shorthand.)

## 4. Decisions

| ID | Decision | Why | Rejected |
|---|---|---|---|
| DD-1 | References live in `software-architect/references/` | Same pattern as two shipped files, works on every host, no new skill and no installer change | A new skill: changes the skill count in about 20 places. `commands/` subfolder: Claude Code would list each file as a command. `akili/` resources: a different path per host |
| DD-2 | Move verbatim, never reword | A reworded rule is a lost rule (KZ-changes--gate-falsifiability-2) | Shortening while moving |
| DD-3 | The content test embeds nothing: it reads a frozen copy of both base files from `test/fixtures/trim-base/` | CI checkouts are shallow, so `git show 8d74473` may fail | Reading git history |
| DD-4 | Budget rules stay in the command | They run at every task's finalize | Moving 4.6 KB that every task reads: unlike the two deferred files, it would be needed from the first task |
| DD-5 | Condition 4 asks for each Done criterion to be confirmed by command | Two overrides get narrower, so the evidence gets stricter | Narrowing alone |
| DD-6 | No new closing record | `/akili-resume`, `/akili-archive` and `kaizen` already know `REVIEW_SKIPPED` | `REVIEW_CHECKLIST` |
| DD-7 | A task with no `Review` value is always reviewed | An old or incomplete plan never made the claim | Treating it as `checklist` |
| DD-8 | The skip record says `VERIFIED — verification PASS` | It satisfies the Step 8F hook (P-11) without editing `/akili-constitution` or hooks already deployed | Editing the hook script |
| DD-9 | The condition 4 duty is written in the predicate, not in the *evidence re-run* paragraph | That paragraph stays mechanical, and a sibling branch freezes it (P-13) | Editing both |

**Reversion challenge (overrides b and c): what does narrowing these break?** A new internal symbol with a wrong signature can now pass unreviewed. It is caught when its first reader is built and reviewed, and FR-4 4a names it to that Reviewer. If no later task is reviewed, `/akili-test` and `/akili-validate` are the remaining checks. Contracts seen outside the spec, stored data, events and API responses (3g), security, data loss, rework and rules text stay reviewed.

## 5. Surfaces that state the predicate

`docs/commands/akili-execute.md` (the `Review` paragraph), `docs/commands/akili-specify.md`, `docs/commands/akili-constitution.md` (line 42, found by the T3 Reviewer), `docs/flow.md`, `docs/model-routing.md` → *Review intensity*, `akili-specify.md` Step 3.2 (`Review` field) and Step 3.3 (list). They cite the predicate by name; only sentences that contradict FR-3 or FR-4 change. The `CHANGELOG.md` *Unreleased* note on the closed trial says the predicate stays "unchanged"; that clause gains "until this release's change above".

## 6. Budget

| Row | Estimate |
|---|---|
| Tasks | 5 |
| Authored lines | 130 |
| Review rounds | 8 |
| Test lines | 300 |
| Prose lines | 40 |
| Copied lines | 1,227 (152 moved lines, source `akili-execute.md` and `akili-specify.md`; 1,075 frozen base lines) |

Clause walk: 12 hard-rule rows and 9 decisions walked against FR-1 to FR-4, 0 open.
