# Design: Full-loop performance, round 3

**Ten text edits in existing sections. No new file, no new gate, no removed gate. The texts below are what ships; the task applies them as written.**

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round3` |
| Phase 2 gate | auto-approved (pre-approved mode), 2026-12-29; `fixed, not re-judged: J-11, J-12` |
| Interaction cases | n/a — no UI |
| Reversion challenge | n/a — nothing that exists is removed except one explanatory clause in `akili-execute.md` (3.5) |

## 1. Decisions

| ID | Decision | Reason |
|---|---|---|
| DD-1 | The mandate counts as the approval for this spec's own lesson edits | Every rule that says "no approval, no edit" stays true, so no guard is reworded |
| DD-2 | Apply all, not the menu's own recommendation | The menu recommends *Defer* when no lesson is High; the brief asks for the edits to be applied |
| DD-3 | The branch gate is untouched | It protects parallel branches, which a mandate knows nothing about |
| DD-4 | The handoff is a line in the closing report | A command cannot clear a session, and a pause would undo goal 1 |
| DD-5 | Judges batch and stop sampling; they do not read less | Their job includes comparing figures across every document in scope |
| DD-6 | The self-check lives in *Proportion* | `/akili-execute` Step 2.2 already sends the Leader there for every UI task and every rework, and `/akili-validate` fixes run through the same steps. No byte is needed in a command that has 27 left |
| DD-7 | The second-click rule sits in *Bounded interaction* | V-1 escaped because no clause named the case. The self-check is the second net |

## 2. Premise Ledger

8 rows: 8 verified, 0 `UNVERIFIED`. Verified at `485be7f`.

| ID | Class | Claim | Citation as run → result | Impact |
|---|---|---|---|---|
| P-1 | existing behavior | Archive never mentions the mode | `grep -c 'pre-approved' .claude/commands/akili-archive.md` → 0 | High |
| P-2 | existing behavior | UI tasks and reworks already read *Proportion* | `grep -c 'When the task builds UI, or the spawn is a rework or a continuation, read' .claude/commands/akili-execute.md` → 1 | High |
| P-3 | existing behavior | The gate already treats a missing result as an owed item | `grep -c 'report lacks a result and does not say the check could not run' .claude/commands/akili-execute.md` → 1 | High |
| P-4 | limits | Free bytes: specify 1, execute 27, policy 21 | `wc -c .claude/commands/akili-specify.md .claude/commands/akili-execute.md .claude/skills/software-architect/references/context-loading.md` → 62288, 58789, 7479 | Medium |
| P-5 | consumer | The execute checkpoint line may change: its base line is on the closed list | `grep -c 'line: "\*\*Context checkpoint (this gate' test/trim-commands.test.js` → 1 | Medium |
| P-6 | existing behavior | A validation fix runs through the execute steps | `grep -c 'runs as ./akili-execute. Steps 2.2 to 2.4 state' .claude/commands/akili-validate.md` → 1 | High |
| P-7 | existing behavior | The phases that name a context reset at their end are specify and archive | `grep -c 'Context checkpoint' .claude/commands/akili-{constitution,propose,specify,execute,validate,archive}.md` → 0, 0, 1, 1, 0, 1 (execute's covers the gap between tasks, not the last one) | High |
| P-8 | existing behavior | After the last task, the Standard flow goes to `/akili-test`; a LITE close names its own next command | `grep -c 'name `/akili-archive` as the next command' .claude/skills/software-architect/references/size-routing.md; grep -c '/akili-test' docs/flow.md` → 1; 25 | High |

## 3. Text

### 3.1 `akili-validate.md`, *Findings under `pre-approved`*, two bullets after "A default acceptance" (FR-1)

Phase 8, after "follow *Findings under `pre-approved`* instead of asking.":

> Its *No closing questions* and *Commit* rules also apply when there are no findings.

The bullets:

> - **No closing questions.** End with statements and the next command. Never ask whether to commit, fix a WARN, change a requirement or the design, or download a tool. A change that a WARN suggests is written as its follow-up, except the factual correction above. Only row 1 and a check that needs a person ask.
> - **Commit.** Commit the report, the fixes and their spec edits locally, on the current branch, with the `[SPEC:<spec-path>]` prefix. Stage only what this run changed, and never push. When a file mixes that with earlier uncommitted work, stage only this run's part, or leave the file out and name it. When a project rule or the user forbids commits on this branch, leave the changes uncommitted and say so in one line.

### 3.2 `akili-archive.md`, new `### Step 1.1: Decisions under `pre-approved`` after Step 1 (FR-2)

> The mode comes from the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal. Under `gated`, or with no row, skip this step. Otherwise decide these without asking, and log each in `archive-summary.md` as `auto-approved (pre-approved mode)`:
>
> | Question | Decision |
> |---|---|
> | `test-report.md` is missing | Accepted when `validation-report.md` gives evidence for every requirement and has no open FAIL or BLOCKED result. Otherwise stop and ask |
> | WARN findings | Accepted as the validation report records them |
> | This spec's own lesson edits (Step 4.3) | On the apply-capable branch, applied by the `kaizen` skill's *Under `pre-approved`* rule. The mandate is the approval that this command asks for. Off that branch they stay pending, as always |
> | Pending items of other specs (Step 4.4) | Not applied and not asked about: give their count and highest severity in one line |
> | Commit | After Step 5, commit the archive locally with the `[SPEC:<spec-path>]` prefix: the moved spec folder whole and the other files this run changed, never a push. When one of those other files also holds earlier uncommitted work, stage only this run's part, or leave it out and name it. Name any file of the folder that held uncommitted changes before this run. When a project rule or the user forbids commits on this branch, leave the changes uncommitted and say so in one line |
> | Optional tools, such as a CodeGraph index | Named in the report, not asked |
>
> Everything else in Step 1 still stops: a missing required document or `validation-report.md`, an open FAIL, a required task that is not `[x]`, the pre-deploy gate, a wrong or unproved `no`, and a parent spec with open children.

Step 4.3, after "(solo fast path).":

> Under `pre-approved`, Step 1.1 applies this spec's own items without that menu.

Step 4.4, end of **Apply-capable-branch runs offer the backlog.**:

> Under `pre-approved`, Step 1.1 replaces the offer with a count.

### 3.3 `kaizen/SKILL.md`, *Standardize*, after the menu's recommendation (FR-2); version 2.1

> **Under `pre-approved`** (the spec's `Approval Mode` row), on the apply-capable branch, no menu fires. The mandate is the approval for this spec's own items, and for no other. Apply all of them, whatever their severity: run Apply Mode over these items only, with no menu, and note `auto-approved (pre-approved mode)` in the entry file. Two different edits of one file are both applied when they do not contradict each other. The closing report names an upstream report as a file still to be sent. Leave an item `pending`, with its reason and without a question, when the probe cannot settle it, when it contradicts another edit of the same target, another spec's pending item included, or when it would remove or weaken a rule, a check, a review or an approval. The Branch Context gate is unchanged.

### 3.4 Handoff lines (FR-3)

`akili-constitution.md`, Step 9, after the next-step table; `akili-propose.md`, end of *Report To User*, before the approval question; `akili-validate.md`, Phase 8, after the archive command:

> **Context checkpoint:** once this phase is approved (under `pre-approved`, at once) and every decision given in chat is written to its file, the next command needs nothing from this session, and a session that keeps this phase's context pays for it again on every call. Name the host's context reset before the next command: in Claude Code, `/clear`, then the command. On another host, name its equivalent only if confirmed. It is one line, never a pause: when the same session was asked to run the next phase too, go on.

### 3.5 `akili-execute.md`, Step 5, *Context checkpoint* (FR-3)

Remove " — between tasks is the one moment mid-spec where the conversation holds nothing irreplaceable" (the bold opener already says it). Add at the end:

> After the last task closes, name that reset, then the route's next command: `/akili-test`, or what *LITE Profile* names.

### 3.6 `judgment-day/SKILL.md`, *AKILI-SPECS Integration*, one adaptation rule (FR-4); version 1.10

> - **Few calls, same review.** Put these rules in both judges' briefs. Read each document once, several per call. Re-run every Premise Ledger citation, all together in one command where the host allows it. A citation that fails or varies is repeated once, alone; then report what was seen, and never keep sampling. In a re-judgment, re-run only the citations that the fix changed or a finding concerns. None of this narrows what a judge may question.

### 3.7 `specify-verification.md`, *Bounded interaction* (FR-5)

Append to **List the cases**:

> Keep it short: one row per case with an ID, written once. Other documents cite the ID.

New bullet after it:

> - **Second click.** When an action adds, removes or moves controls, the list says what a second click at the same spot does, for every control that can start the move (Cancel, Dismiss and Retry included). A destructive control never receives it.

### 3.8 `execute-exceptions.md`, *Proportion*, before **Rework and continuation** (FR-6)

> **Self-check of a UI task.** Copied into the Implementer's brief, reworks and a UI fix from `/akili-validate` included. The author runs it once, on the finished code, before reporting. Use the task's short browser script where there is one; a row that a listed check already covers is not run twice, and the rows need no reason under the browser-check number. They are the author's own check: the gate repeats only what the task's Verification runs.
>
> | Row | Look at |
> |---|---|
> | Focus after a click | Where focus is after each action, read after the last request the action starts. Also with a click that does not focus the control, as Safari does for buttons and checkboxes |
> | Second click | A double click on every control that adds, removes or moves rows or controls. The result is the one the spec gives. No action is sent twice by accident, and no other destructive control receives the click |
> | 320 px | The longest title, error and button label: no horizontal scroll, clipping or overlap |
> | Themes | Every theme the product has: text, borders, focus ring and states are readable |
> | States | Disabled, pending, hover and active look different, and match what the control does |
> | Targets | Every control has the design's minimum size, those the browser draws included |
> | Messages | Each text is still true after the list changes, empties or fails to load |
> | Clauses | Each other requirement, NFR and token rule the task names, walked once |
>
> - **Fix first.** Fix what it finds before reporting, then check every other control with the same cause, and repeat each row the fix can affect.
> - **Report.** One line per row: `self-check: <row> pass`, `fixed: <what>`, `n/a — <reason>` or `not run — <reason>`. On a rework, repeat only the rows the fix can affect and write `unchanged` for the rest. With no browser automation, read the code for the row and write `not run`, never `pass`. `not run` is only for a row the host cannot run. It stops nothing, but the task then always gets a Reviewer, who receives the row as unverified. A missing row is an owed item (*Gate* row 3).
> - **No substitute.** The evidence re-run and the Reviewer are owed as before. The Reviewer gets the lines as claims to test, never as a reason to look less or to lower a FAIL.

*Checks of a UI task*, second bullet, at its end:

> The self-check below is not extra either.

### 3.9 Docs and release note (NFR-3)

`docs/commands/akili-{validate,archive,execute,specify,constitution,propose}.md`, `docs/skills/{kaizen,judgment-day}.md`, the *Context Discipline* table of `docs/flow.md`, the *Kaizen Loop* bullet of `AGENTS.md`, one `CHANGELOG.md` entry.

## 4. Budget

| Row | Estimate |
|---|---|
| Tasks | 3 |
| Authored lines (rules) | 60 |
| Test lines | 220 |
| Prose lines (docs, changelog) | 40 |
| Review rounds | 3 |

## 5. Expected effect, not measured

Calculated from r4: a cleared session before specify would start near 98,000 tokens instead of 268,600. Over 17 turns, less about 45,000 tokens of documents read again, that is about 2M tokens. The judges' extra eight turns on about 110,000 tokens are up to 0.9M more. The gap to r1 is 2.29M for the whole loop. Only the rerun can confirm it.
