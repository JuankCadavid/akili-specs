# Execute Exceptions

Read by `/akili-execute` when an exception fires (runtime event, a verification that needs a running stack, several independent tasks, a pre-review gate that is not plainly green, a UI task, a rework or a continuation, execute-time spec edits, checkpoint, a report with owed items, effort ceiling, budget overrun or change, a copied or generated file, blocked `[x]` write, reshaped module, HALT, waiver, a task that closes without a Reviewer, pivot or amendment): read only the section for it. It is read by path, without activating `software-architect`.
The command keeps each block's name and hard rule; "above", "below" and Step numbers in these sections refer to `/akili-execute`.

## Events

| Role | Ladder (climbed in order; each rung recorded per attempt) |
|---|---|
| Implementer | **1** retry once immediately (spawn failure, pane timeout) — for a provider-limit death, first **probe the tree** for partial edits and record them · **2** retry-after-N (N = 3 minutes, one retry, background wait, announced — the background-wait rule in `leader.md` → *Winding down*) · **3** resume-by-message when the worker's context survives (message the worker; the contracted report is the terminating act; verify delivery per `leader.md`) · **4** a fresh worker audits the partial diff and continues (the brief carries the partial diff as the starting state) · **5** the existing Leader-inline ask — a user stop; the no-code rule stands |
| Reviewer | **Never inline** — the Leader reviewing work it supervised breaks `author ≠ auditor`, and a runtime failure does not suspend a correctness constraint. **1** retry once · **2** retry-after-N (same terms) · **3** a different model (`/model`) or the registry's cross-host dispatch · **4** waiver — **is** a `REVIEW_WAIVED` record (Execution Log Format, below) — a user stop; **never inline without the record** |
| Tester | The `/akili-test` Deployment Rule already defines the inline path — use it and record it |

**Entry rungs:** each event kind starts the climb at a fixed rung, and from there the ladder is climbed in order as the table above states — a spawn failure leaves no partial work and starts at rung 1; a pane / terminal timeout starts at rung 1 and is usually cleared by rung 2; a provider-limit death starts at rung 1's tree probe, then continues to rung 3 when the worker's context survives the death, or to rung 4 when it does not; idle-without-report never starts here — it enters this ladder only at `leader.md`'s replace step, as a fresh spawn. A later event in the same attempt, of any kind, **continues the climb** from whichever is higher — the rung already reached, or the new event's own entry rung: the climb never moves backwards, so a provider-limit death whose worker context survives still goes to rung 3 even when the attempt is only at rung 1 or 2, never detouring through a lower rung's fresh spawn. A spent rung is never re-run, and a rung whose condition does not hold (rung 3, when no worker context exists to message) is skipped. This keeps the ladder bounded per attempt — a flapping host cannot loop rungs 1–2 forever — and the attempt's `runtime events:` line names every event that occurred and the single rung that recovered the attempt.

## Environment

- **Environment-dependent verification:** if the verification needs a running stack (integration behavior, manual smoke, anything hitting the database or a live server), consult the `## Local Environment` contract in `docs/infrastructure.md` and run its **pre-check** now — before spawning the Implementer. If the primary route is unavailable (e.g. the Docker daemon is off), ask the user, in every mode, whether to start it or proceed via the contract's fallback route; pass the resolved start/health-check commands in the Implementer's brief. If no contract exists, note the gap and recommend `/akili-constitution` (Step 6B) after the run.

## Parallel

4. **Parallel Execution:** If multiple tasks are eligible AND they are completely independent (e.g., they touch completely different domains or files), you MAY spawn multiple Implementers in parallel to execute them concurrently. Otherwise, prefer executing the first task by document order to avoid merge conflicts. **Width cap:** default 2 concurrent, at most 3–4 — ten independent tasks means waves of 2–4 landed between waves, never ten workers; the binding constraint is your own landing budget, per `.agents/leader.md` → *The landing is the bottleneck*.

## Gate

**Outcomes.** The first row that matches decides.

| # | State | What follows |
| --- | --- | --- |
| 1 | The Implementer reports a verification it could not fix | Implicit FAIL, as today; no re-run is needed |
| 2 | In a valid run, any automated check or manual step fails, or its result differs from the report | `MISMATCH`: implicit FAIL, one attempt used, no Reviewer |
| 3 | The report lacks a check's result and does not say the check could not run, or lacks what a non-author needs to run it, or lacks the red of a falsifier the task names. A suite that *Proportion* lets the author mark `left to the gate` is not a missing result: the gate's own run decides it | The gate raises it as an owed item, under the accounting, cap and modes of item 0's continuation (section *Continuation*): no attempt used, no Reviewer yet |
| 4 | A check or manual step cannot run, or its `Disqualifier` holds | `NOT GREEN`: no Reviewer and no attempt used. The Leader first tests the assumption (`.agents/leader.md` → *Deferring a check*). If the check then runs, its result decides; if not, the task is `[~]` and goes to the user |
| 5 | The task has no automated check | Its manual steps passed. Record the reason; condition 2 of *Review intensity* is not met, so a Reviewer is owed |
| 6 | Every automated check and manual step passes with the reported results | `VERIFIED`; *Review intensity* then decides whether a Reviewer is owed |

**Limits.**

- **Spoiled run.** A run spoiled by something other than the change (the Leader's own command error, leftover data, another agent's edits in progress) is not a valid run. Record its cause and run it again with the leftover data gone and no other agent editing, the change itself untouched.
- **Disqualifier.** A check whose `Disqualifier` holds has no valid result, red or green: row 4 applies to that check, and a valid red of another check still matches row 2 first.
- **Valid red.** Never repeat it until it passes.
- **Timing.** A difference only in duration or timestamps is not a different result.
- **Verifier death.** When a Verifier dies, the Leader runs the re-run inline.
- **Record.** Rows 2, 4, 5 and 6 go on the `pre-review gate:` line of the task entry. Row 1 is logged as a FAIL and row 3 on the `continuations:` line, both as today. The final statuses do not change: a task the gate stops is `[~]`, recorded as a blocker is today.

## Proportion

These limits cover what is repeated, never what is judged. Everything else in Steps 2.2 and 2.3 still applies: the full brief, the falsifier rules, the evidence re-run, the Reviewer and the 3-attempt ceiling.

**Checks of a UI task.** They bind the Implementer, the Leader, a Verifier and the Reviewer.

- Check each core flow and each case the spec lists once: state logic in a unit test, the rest in one short browser script. About 10 browser checks is normal; more needs a reason in the task.
- Never enumerate: no generated combinations of states, orders or focus positions, no random runs, and no extra probe beside the task's checks. Three things are not extra: each member of a closed set the spec names, the reproduction of one reported finding, and the test of an assumption (*Gate* row 4). The self-check below is not extra either.
- A defect found gets one named regression case.

**Self-check of a UI task.** Copied into the Implementer's brief, reworks and a UI fix from `/akili-validate` included. The author runs it once, on the finished code, before reporting. Use the task's short browser script where there is one; a row that a listed check already covers is not run twice, and the rows need no reason under the browser-check number. They are the author's own check: the gate repeats only what the task's Verification runs.

| Row | Look at |
| --- | --- |
| Focus after a click | Where focus is after each action, read after the last request the action starts. Also with a click that does not focus the control, as Safari does for buttons and checkboxes |
| Second click | A double click on every control that adds, removes or moves rows or controls. The result is the one the spec gives. No action is sent twice by accident, and no other destructive control receives the click |
| 320 px | The longest title, error and button label: no horizontal scroll, clipping or overlap |
| Themes | Every theme the product has: text, borders, focus ring and states are readable |
| States | Disabled, pending, hover and active look different, and match what the control does |
| Targets | Every control has the design's minimum size, those the browser draws included |
| Messages | Each text is still true after the list changes, empties or fails to load |
| Clauses | Each other requirement, NFR and token rule the task names, walked once |

- **Fix first.** Fix what it finds before reporting, then check every other control with the same cause, and repeat each row the fix can affect.
- **Report.** One line per row: `self-check: <row> pass`, `fixed: <what>`, `n/a — <reason>` or `not run — <reason>`. On a rework, repeat only the rows the fix can affect and write `unchanged` for the rest. With no browser automation, read the code for the row and write `not run`, never `pass`. `not run` is only for a row the host cannot run. It stops nothing, but the task then always gets a Reviewer, who receives the row as unverified. A missing row is an owed item (*Gate* row 3).
- **No substitute.** The evidence re-run and the Reviewer are owed as before. The Reviewer gets the lines as claims to test, never as a reason to look less or to lower a FAIL.

**Rework and continuation**, of any task. A checkpoint respawn is neither.

- **Skills.** Do not load again a skill that any earlier report of this task names as applied: write `skills: none, applied in attempt <n>`. One that no earlier report names is loaded as usual. When a finding or an owed item needs a rule, name its file and section. When UI changes, name the craft-floor and `polish` sections or files too: both are still owed at the task's limit. The earlier design report stands for the rest.
- **Checks.** The Implementer runs the task's Verification as usual, with one exception: it leaves an earlier task's browser suite to the gate and reports `left to the gate: <suite>`. It runs that suite itself on attempt 3, or when a finding is about what it covers.
- **At the gate.** The gate runs that suite once, on every attempt. A pass counts as the reported result, and a failure is a `MISMATCH`.

**Review.** Copied into the brief of each Reviewer of a UI task.

- **One round.** Judge the whole diff against the whole list and report every issue together. A later round checks the fixes and what they changed; anything else it finds is reported by the same two rules.
- **FAIL:** a breach of a requirement or design clause, a listed case, the floor, a design token, or an accessibility, security or data rule. It is never filed as `ADVISORY`, however rare the case.
- **`ADVISORY`:** polish that breaks no clause or token, and a chain of events outside the list that breaks no clause and keeps the floor.
- **Build facts.** `finish review: not run (AKILI execute)` is the expected record of a UI build, never a finding. At `polish` `light` (Operate, Read) the author reports missing tokens and conceptual mismatches and does not fix them; at `full` (Persuade, Experience) a missing token is added only when the approved design covers it, and conceptual mismatches outside the task's scope are reported, not fixed. A later task may record `established system: <files loaded>; base <task ID>` instead of the full set, and at ENV-0 the record is `skill source missing — frontend-design`.
- With no written floor (a LITE spec), use the floor text of `specify-verification.md`, *Bounded interaction*. A design with no list is judged by its clauses as written. The Leader never turns a FAIL into an `ADVISORY`.

## Edits

   - **execute-time spec edits since the previous PASS**: each `requirements.md` / `design.md` section the Leader edited during execution — without changing an approved requirement's meaning — is listed as a named conformance check (e.g. "conformance to `design.md#<section>` as amended <date>"); the same sections are carried once more in the next task's Reviewer brief, then drop. Record the edit in the current entry's *decisions made* at the moment you make it. **Boundary:** an edit that changes what an approved requirement means is a Pivot (*Error Handling & Pivot Protocol*, cited by name) — never an edit-carry

## Forward spec edits

- decisions made — including any execute-time spec edits (file + section + reason), recorded at the moment each edit is made. A factual correction that makes shipped text differ from `requirements.md` or `design.md` is such an edit: correct that document in the same task commit, with the *Correction Closure* sweep (`/akili-specify`) — a log line alone leaves the spec stating the superseded value

## Checkpoint

- **Precedence.** A report that names a blocker is handled as a blocker (item 0's *Names a blocker*) whatever its status line says. A checkpoint whose *Tree state* reports the verification failing is still a checkpoint, never an implicit FAIL.
- **Action.** Start a fresh Implementer — never resume the old one. Give it the original brief, the attempt's feedback if any, and the checkpoint report copied verbatim, never as a pointer and never paraphrased; tell it the working tree already holds the files *Tree state* lists and that it reads those and no other uncommitted change; and tell it which checkpoint this is, first or second.
- **Files.** Record the files changed as *Tree state* lists them, and confirm each exists as a change in the working tree. With parallel Implementers the tree alone cannot say whose change is whose, so the respawned worker is told to read only the files its own checkpoint lists.
- **Pivot flag.** A checkpoint whose *Notes* carries a Pivot-Detection flag goes to Pivot Detection (Step 2.4) before any respawn.
- **What does not run.** No evidence re-run and no Reviewer on the checkpoint — both run only on the completion report of the attempt's last spawn, over the whole diff.
- **Effort.** Unchanged. The effort bump belongs to a FAIL, not a checkpoint.
- **Accounting.** A checkpoint consumes no rework attempt, is not a runtime event, and adds no round to the Budget Tripwire; record it on its own line in the entry, written only when one fires.
- **Cap.** At most **2** checkpoints per task, counted across all attempts, separate from the continuation cap. A third checkpoint ends the task as a HALT by Step 4, with the cause recorded as the checkpoint cap; its record holds every checkpoint report and whatever FAIL reports exist.
- **Mode.** A respawn happens without a pause in both `gated` and `pre-approved` modes. Every checkpoint is reported at the task's continue gate (Step 5).

## Continuation

   - **Names no blocker, under `pre-approved`** → re-spawn naming the owed items; at most 2 continuations per task; a third such report → `[~]` and escalate.
   - **Names no blocker, under `gated`** → unchanged — re-spawn for the remainder, or mark `[~]` and escalate.
   - **Precedence for mixed content:** any named blocker → `[~]` and escalate, whatever else the field holds; otherwise, any owed item without a blocker is continuation-eligible, and the continuation names only the owed items — assumptions or judgment calls in the same field are carried into `execution.md` verbatim, not re-sent as work; otherwise — no owed item at all, whether assumptions-only or an inconclusive verification — never a continuation.
   - **Accounting:** a continuation consumes no rework attempt, is not a runtime event, and adds no round to the Budget Tripwire; record it on its own line in the entry: `continuations: <n> (<items named>)`, written only when a continuation fires.

## Ceiling

- **Effort Ceiling:** the effort bump has a ceiling — `xhigh` on T2, because `max` is barred on a cheaper tier. This ceiling rung applies only when a task's effort already sits at that ceiling before a rework retry; on the default `medium` start attempt 3 runs at `xhigh` and the rung never fires, while a task started at `high` or `xhigh` can reach it. At the ceiling, **escalate with a distinct auditor** when a Reviewer model exists that differs from the T3 pick (the next-tier Implementer model) and is at least as strong — the registry's frontier escalation pin when the host has one, or cross-host dispatch: move the Implementer to T3 at `xhigh` and the Reviewer to that distinct model, and record both. The Reviewer's model for this rung is chosen per spawn by the same switches as the Reviewer ladder's rung 3 (*Runtime-failure fallback*: a different model via `/model`, or the registry's cross-host dispatch), but the trigger is new and non-runtime — a rework retry at the ceiling, not a runtime event, so it adds no runtime-event record and consumes no extra attempt. The floor: never route the Reviewer to a weaker model than the escalated Implementer; on Claude Code the T3 fallback `sonnet` does not qualify, and a single-entry T3 host has no in-host candidate. **Otherwise hold:** keep T2 at `xhigh` as a fresh Implementer spawn carrying the full Attempt History, never letting Implementer and Reviewer share a model, and record `effort ceiling: held xhigh` in the entry. The rung never changes the **3-attempt** ceiling.

## Budget

  - **Formula.** Each signal stops the run only when the total is more than 1.5× the estimate and at least 150 lines (3 rounds) above it. For an estimate E, the run stops when authored lines reach `max(⌊1.5 × E⌋ + 1, E + 150)`, when review rounds reach `max(⌊1.5 × E⌋ + 1, E + 3)`, or a task outside the approved `tasks.md` would run; the approved list is the task signal, not the design's task estimate. Worked examples: an estimate of 600 lines stops at 901 and continues at 900; 200 lines stops at 350 and continues at 349; 10 rounds stops at 16 and continues at 15; 4 rounds stops at 7 and continues at 6.
  - **Copied or generated during the run.** A planned file follows `/akili-specify` Step 2.4, with its source recorded beside the budget row. A file that appears during the run counts as copied or generated only when its source path or generator command is recorded in the task's entry; otherwise it counts as authored.
  - **Below the tripwire.** An overrun short of the thresholds is routine and the run continues. Log `budget note: <totals> vs <estimate> — <cause>` in the task's `execution.md` entry; the Step 5 summary shows the totals beside the estimate. The note is not worded as a budget-tripwire block: the `/goal` condition in Step 5 ends an unattended run on a block.
  - **At a stop.** Report the delta, the cause and one new estimate for the whole spec: actuals so far plus all remaining tasks. The stop holds under `pre-approved` as well as `gated` and is never logged `auto-approved`.
  - **Changes.** When the user approves an amendment, a pivot or a new estimate, the estimate is updated and the thresholds are recomputed from it.
  - **Precedence.** A tripwire number the user set explicitly, recorded with who and when, wins over the computed one. A number written only by the agent and auto-approved is not the user's.
  - **Older budgets.** A budget with a single undivided line number is compared with authored and test lines together, under the same thresholds; a spec with no recorded budget skips the check.
  - **Profile row.** A spec with a `Profile` row is always checked, at every finalize and at any depth.

## Order

**Write the evidence before the checkbox — this order is load-bearing.** The two writes are not atomic, and a run can end between them: context exhaustion, an interrupt, a crash. Each order therefore has a failure state, and they are not equally bad.

| Order | If the run dies between the writes | Recoverable? |
|---|---|---|
| `execution.md` → `tasks.md` | Evidence recorded, task still `[ ]`/`[~]` | ✅ `/akili-resume` re-runs a task that was actually done — wasteful, but the audit trail shows the PASS and the Leader can reconcile |
| `tasks.md` → `execution.md` | Task reads `[x]`, **no record of why** | ❌ Indistinguishable from an unverified completion. The Reviewer PASS is gone and cannot be reconstructed |

The second state is the one AKILI cannot tolerate: a `[x]` with no attempt history is a **traceability hole that looks like a finished task**. `/akili-resume` reads `execution.md` to rebuild state and would skip it with nothing to flag. Redundant work is cheap; an unfalsifiable completion is not.

This also makes the ordering machine-checkable — a gate on `tasks.md` writes can require the matching PASS to already be in `execution.md`, which is impossible under the reverse order because the evidence does not exist yet at the moment of the write. **Projects that accepted `/akili-constitution` Step 8F have exactly that gate installed** (`.claude/hooks/akili-tasks-gate.sh`, Claude Code only): a `[x]` write without PASS evidence is blocked by the harness, and the block message names this rule. If you hit it, the fix is never to work around the hook — it is to write the evidence first, which is what this step already orders.

## Impact

5. **Constitution Impact Check:** If the task created a new module/package, moved a module boundary, or changed a module's public surface, append a `## Constitution Impact: <Task ID>` block to `execution.md` recording:
   - which module was created or reshaped
   - whether a child `CLAUDE.md`/`AGENTS.md` is needed for it (or an existing child guide became stale)
   - which parent guide's `## Module Guides` index needs a new or updated reference
   - that a CodeGraph re-index is pending
   These notes are consumed by `/akili-archive` (Constitution & Graph Sync). If skipping the sync until archive would leave the root guides actively misleading (e.g. a new top-level package agents keep guessing about), update the affected guides immediately in the same task commit instead of deferring.

## HALT

1. Mark the task `[~]` in `tasks.md`.
2. Append a final `## HALT: <Task ID>` block to `execution.md`, after reading the tree state from the table in item 4, with the paths a restore would touch. It contains:
   - all three Reviewer `FAIL` reports
   - all three Implementer summaries
   - for a checkpoint-cap HALT: every checkpoint report and whatever FAIL reports exist, in place of the two bullets above
   - the verification output of the final attempt
   - the Leader's hypothesis on the root cause (spec ambiguity, missing context, environmental issue, etc.)
   - the tree-state branch that would apply, its pathspec (if any), and any paths listed "unattributed — not restored"
3. Present the blocker to the user with a clear question — for example: *"The Reviewer rejected three attempts on the same `design token compliance` finding. The spec at `design.md#tokens` does not list a token for this surface. How would you like to proceed?"* Ask with the task's edits left uncommitted in the tree.
4. **Rollback, by tree state — only after the answer.** Restore only when the user chooses to stop, going on to another task included, or to start over, never before another attempt that the user grants, a waiver or a Pivot. A restore never touches this spec's folder: it holds the `[~]` and this block. **Read the tree state again first**, because it may have changed during the question, and ask again when it now holds changes the block does not list. Determine the state of the working tree before restoring anything:

   | Tree state | Action | `## HALT` records |
   |---|---|---|
   | **Clean** — only the halted task's changes and this spec's own records are uncommitted | From the repository root, run `git restore -- . ':(exclude)docs/specs/<spec-path>'` and `git clean -fd -e docs/specs/<spec-path>` to revert the working tree, this spec's folder apart. The user chose to stop or to start over, so no broken code stays behind | "clean tree — blanket restore" |
   | **Holds other PASSed work** — uncommitted changes attributable to earlier PASSed task entries | Restore scoped to the halted task's pathspec: the explicit file paths from its attempt entries' *files changed* lines — `git restore -- <paths>` for tracked files, `git clean -f -- <paths>` for the listed untracked files, **never a directory glob** | the pathspec used |
   | **Holds unattributed changes** — paths no task entry accounts for (another session, the user) | Run the pathspec restore above; the unattributed paths are **never restored** — escalate to the user | the unattributed paths, listed as "unattributed — not restored" |

   After any restore, run `git status --porcelain` and report what remains, and add the restore and its pathspec to the block. **Residual:** a file the Implementer changed and did not report is outside the pathspec — the same hole the log format already has, now visible in the post-restore status.
5. Do **not** advance to the next task automatically after a HALT. With no answer, or in a new session, the edits stay and the block says so; the next session asks before it restores.

## Waiver

| Field | Content |
|---|---|
| `flag` | `inline` · `same-model` · `degraded-pair` |
| cause | the events and rungs exhausted, in order |
| approved by | the user — never the Leader alone (message / time) |
| verification that stood in | command, exit status, who ran it |
| models | Implementer / auditor (if any) |

The flags name which property of the gate was lost: **`inline`** — no independent context (the Leader audited work it supervised); **`same-model`** — an independent context, but on the Implementer's model; **`degraded-pair`** — an independent context on a different model, below the registry's tier or outside it (a `PASS` was issued and stands — the record accompanies it so the metric stays honest). The task entry's Reviewer field reads `WAIVED (inline)` or `WAIVED (same-model)` for the first two, and `PASS (degraded-pair: <impl>/<rev>)` for the third.

## Skip record

| Field | Content |
|---|---|
| predicate evidence | the executed falsifier's command and red output; the deterministic-verification basis; the `Consumers` value; the result of each Done criterion |
| overrides checked | that each override (a)–(g) was evaluated and none applied |
| evidence re-run | `VERIFIED — verification PASS`, the mode (inline or Verifier), and who performed it |
| models | the Implementer's model |

## Pivot

**Why a spec tension is never carried to closure:** in `changes/persona-upgrade` three carried tensions (FR-4 vs design §5.1, FR-4 vs FR-5, FR-10 vs DD-11) passed every Reviewer and surfaced as validation FAILs.

  1. Stop the rework loop. Mark the current task as `[~]` (blocked) — even if rework attempts remain.
  2. Document the blocker, alternatives, and revised technical direction in `execution.md` inside a new `## Pivot Record: <Task ID>` section. If the pivot overturns an architecture decision recorded in the TRD, name the affected `ADR-NNN` in the Pivot Record — decisions are never edited in place; `/akili-archive`'s constitution sync writes the superseding ADR.
  3. Modify the spec's `requirements.md`, `design.md`, and/or `tasks.md` to map out the updated plan — then **close the correction with a two-direction sweep** (see `/akili-specify` → *Correction Closure*): grep the superseded value across the whole spec folder (forward — the old value survives at sites the pivot analysis did not cite), and grep references *to* the corrected sections (backward — a document that cited the old text may now assert a falsehood). A pivot amended by its cited-site list alone has failed both ways in the field and cost an extra review round. Then read the `git diff` of each amended document: every removed line is a removal the amendment intended. The sweep finds stale values; only the diff shows a heading or clause the edit destroyed.
     **Closed work made stale.** This applies to a pivot and to every user-approved amendment, including the one-line amendment approved for a spec tension (*Pivot Detection*). Search the closed tasks for output that describes the behavior being changed: a CHANGELOG entry, README text, user docs or help text. The Pivot Record, or for an amendment the `execution.md` entry that records it, lists each such task, or says `none` with the search that shows it. Each listed task is reopened, or its named lines are added to the scope and Done criteria of the task that implements the change. An amendment that updates only spec documents does not close while a listed line is still stale.
  4. Stop, explain the situation to the user, and obtain explicit review/approval on the pivot before resuming execution. Before resuming, **re-issue every Implementer brief already dispatched for the affected task** with the amended text — a brief composed before the pivot carries the superseded value, and the Implementer will honor it faithfully into a FAIL.
