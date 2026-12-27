# Execute Exceptions

Read by `/akili-execute` when an exception fires (runtime event, checkpoint, effort ceiling, blocked `[x]` write, HALT, waiver, pivot or amendment): read only the section for it. It is read by path, without activating `software-architect`.
The command keeps each block's name and hard rule; "above", "below" and Step numbers in these sections refer to `/akili-execute`.

## Events

| Role | Ladder (climbed in order; each rung recorded per attempt) |
|---|---|
| Implementer | **1** retry once immediately (spawn failure, pane timeout) — for a provider-limit death, first **probe the tree** for partial edits and record them · **2** retry-after-N (N = 3 minutes, one retry, background wait, announced — the background-wait rule in `leader.md` → *Winding down*) · **3** resume-by-message when the worker's context survives (message the worker; the contracted report is the terminating act; verify delivery per `leader.md`) · **4** a fresh worker audits the partial diff and continues (the brief carries the partial diff as the starting state) · **5** the existing Leader-inline ask — a user stop; the no-code rule stands |
| Reviewer | **Never inline** — the Leader reviewing work it supervised breaks `author ≠ auditor`, and a runtime failure does not suspend a correctness constraint. **1** retry once · **2** retry-after-N (same terms) · **3** a different model (`/model`) or the registry's cross-host dispatch · **4** waiver — **is** a `REVIEW_WAIVED` record (Execution Log Format, below) — a user stop; **never inline without the record** |
| Tester | The `/akili-test` Deployment Rule already defines the inline path — use it and record it |

**Entry rungs:** each event kind starts the climb at a fixed rung, and from there the ladder is climbed in order as the table above states — a spawn failure leaves no partial work and starts at rung 1; a pane / terminal timeout starts at rung 1 and is usually cleared by rung 2; a provider-limit death starts at rung 1's tree probe, then continues to rung 3 when the worker's context survives the death, or to rung 4 when it does not; idle-without-report never starts here — it enters this ladder only at `leader.md`'s replace step, as a fresh spawn. A later event in the same attempt, of any kind, **continues the climb** from whichever is higher — the rung already reached, or the new event's own entry rung: the climb never moves backwards, so a provider-limit death whose worker context survives still goes to rung 3 even when the attempt is only at rung 1 or 2, never detouring through a lower rung's fresh spawn. A spent rung is never re-run, and a rung whose condition does not hold (rung 3, when no worker context exists to message) is skipped. This keeps the ladder bounded per attempt — a flapping host cannot loop rungs 1–2 forever — and the attempt's `runtime events:` line names every event that occurred and the single rung that recovered the attempt.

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

## Ceiling

- **Effort Ceiling:** the effort bump has a ceiling — `xhigh` on T2, because `max` is barred on a cheaper tier. This ceiling rung applies only when a task's effort already sits at that ceiling before a rework retry; on the default `medium` start attempt 3 runs at `xhigh` and the rung never fires, while a task started at `high` or `xhigh` can reach it. At the ceiling, **escalate with a distinct auditor** when a Reviewer model exists that differs from the T3 pick (the next-tier Implementer model) and is at least as strong — the registry's frontier escalation pin when the host has one, or cross-host dispatch: move the Implementer to T3 at `xhigh` and the Reviewer to that distinct model, and record both. The Reviewer's model for this rung is chosen per spawn by the same switches as the Reviewer ladder's rung 3 (*Runtime-failure fallback*: a different model via `/model`, or the registry's cross-host dispatch), but the trigger is new and non-runtime — a rework retry at the ceiling, not a runtime event, so it adds no runtime-event record and consumes no extra attempt. The floor: never route the Reviewer to a weaker model than the escalated Implementer; on Claude Code the T3 fallback `sonnet` does not qualify, and a single-entry T3 host has no in-host candidate. **Otherwise hold:** keep T2 at `xhigh` as a fresh Implementer spawn carrying the full Attempt History, never letting Implementer and Reviewer share a model, and record `effort ceiling: held xhigh` in the entry. The rung never changes the **3-attempt** ceiling.

## Order

**Write the evidence before the checkbox — this order is load-bearing.** The two writes are not atomic, and a run can end between them: context exhaustion, an interrupt, a crash. Each order therefore has a failure state, and they are not equally bad.

| Order | If the run dies between the writes | Recoverable? |
|---|---|---|
| `execution.md` → `tasks.md` | Evidence recorded, task still `[ ]`/`[~]` | ✅ `/akili-resume` re-runs a task that was actually done — wasteful, but the audit trail shows the PASS and the Leader can reconcile |
| `tasks.md` → `execution.md` | Task reads `[x]`, **no record of why** | ❌ Indistinguishable from an unverified completion. The Reviewer PASS is gone and cannot be reconstructed |

The second state is the one AKILI cannot tolerate: a `[x]` with no attempt history is a **traceability hole that looks like a finished task**. `/akili-resume` reads `execution.md` to rebuild state and would skip it with nothing to flag. Redundant work is cheap; an unfalsifiable completion is not.

This also makes the ordering machine-checkable — a gate on `tasks.md` writes can require the matching PASS to already be in `execution.md`, which is impossible under the reverse order because the evidence does not exist yet at the moment of the write. **Projects that accepted `/akili-constitution` Step 8F have exactly that gate installed** (`.claude/hooks/akili-tasks-gate.sh`, Claude Code only): a `[x]` write without PASS evidence is blocked by the harness, and the block message names this rule. If you hit it, the fix is never to work around the hook — it is to write the evidence first, which is what this step already orders.

## HALT

1. **Rollback, by tree state.** Determine the state of the working tree before restoring anything:

   | Tree state | Action | `## HALT` records |
   |---|---|---|
   | **Clean** — only the halted task's changes are uncommitted | Run `git restore .` and `git clean -fd` to revert the working tree to a clean state. Do not leave broken code for the user to clean up | "clean tree — blanket restore" |
   | **Holds other PASSed work** — uncommitted changes attributable to earlier PASSed task entries | Restore scoped to the halted task's pathspec: the explicit file paths from its attempt entries' *files changed* lines — `git restore -- <paths>` for tracked files, `git clean -f -- <paths>` for the listed untracked files, **never a directory glob** | the pathspec used |
   | **Holds unattributed changes** — paths no task entry accounts for (another session, the user) | Run the pathspec restore above; the unattributed paths are **never restored** — escalate to the user | the unattributed paths, listed as "unattributed — not restored" |

   After any restore, run `git status --porcelain` and report what remains. **Residual:** a file the Implementer changed and did not report is outside the pathspec — the same hole the log format already has, now visible in the post-restore status.
2. Mark the task `[~]` in `tasks.md`.
3. Append a final `## HALT: <Task ID>` block to `execution.md` containing:
   - all three Reviewer `FAIL` reports
   - all three Implementer summaries
   - for a checkpoint-cap HALT: every checkpoint report and whatever FAIL reports exist, in place of the two bullets above
   - the verification output of the final attempt
   - the Leader's hypothesis on the root cause (spec ambiguity, missing context, environmental issue, etc.)
   - the tree-state branch taken, the pathspec used (if any), and any paths listed "unattributed — not restored"
3. Present the blocker to the user with a clear question — for example: *"The Reviewer rejected three attempts on the same `design token compliance` finding. The spec at `design.md#tokens` does not list a token for this surface. How would you like to proceed?"*
4. Do **not** advance to the next task automatically after a HALT.

## Waiver

| Field | Content |
|---|---|
| `flag` | `inline` · `same-model` · `degraded-pair` |
| cause | the events and rungs exhausted, in order |
| approved by | the user — never the Leader alone (message / time) |
| verification that stood in | command, exit status, who ran it |
| models | Implementer / auditor (if any) |

The flags name which property of the gate was lost: **`inline`** — no independent context (the Leader audited work it supervised); **`same-model`** — an independent context, but on the Implementer's model; **`degraded-pair`** — an independent context on a different model, below the registry's tier or outside it (a `PASS` was issued and stands — the record accompanies it so the metric stays honest). The task entry's Reviewer field reads `WAIVED (inline)` or `WAIVED (same-model)` for the first two, and `PASS (degraded-pair: <impl>/<rev>)` for the third.

## Pivot

  1. Stop the rework loop. Mark the current task as `[~]` (blocked) — even if rework attempts remain.
  2. Document the blocker, alternatives, and revised technical direction in `execution.md` inside a new `## Pivot Record: <Task ID>` section. If the pivot overturns an architecture decision recorded in the TRD, name the affected `ADR-NNN` in the Pivot Record — decisions are never edited in place; `/akili-archive`'s constitution sync writes the superseding ADR.
  3. Modify the spec's `requirements.md`, `design.md`, and/or `tasks.md` to map out the updated plan — then **close the correction with a two-direction sweep** (see `/akili-specify` → *Correction Closure*): grep the superseded value across the whole spec folder (forward — the old value survives at sites the pivot analysis did not cite), and grep references *to* the corrected sections (backward — a document that cited the old text may now assert a falsehood). A pivot amended by its cited-site list alone has failed both ways in the field and cost an extra review round. Then read the `git diff` of each amended document: every removed line is a removal the amendment intended. The sweep finds stale values; only the diff shows a heading or clause the edit destroyed.
     **Closed work made stale.** This applies to a pivot and to every user-approved amendment, including the one-line amendment approved for a spec tension (*Pivot Detection*). Search the closed tasks for output that describes the behavior being changed: a CHANGELOG entry, README text, user docs or help text. The Pivot Record, or for an amendment the `execution.md` entry that records it, lists each such task, or says `none` with the search that shows it. Each listed task is reopened, or its named lines are added to the scope and Done criteria of the task that implements the change. An amendment that updates only spec documents does not close while a listed line is still stale.
  4. Stop, explain the situation to the user, and obtain explicit review/approval on the pivot before resuming execution. Before resuming, **re-issue every Implementer brief already dispatched for the affected task** with the amended text — a brief composed before the pivot carries the superseded value, and the Implementer will honor it faithfully into a FAIL.
