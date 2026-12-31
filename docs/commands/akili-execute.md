# `/akili-execute`

Implement the next eligible task from an approved spec path using the AKILI **Leader → Implementer → Reviewer** multi-agent harness. In Claude Code, a spec whose Approval Mode is `pre-approved` can additionally be driven to completion unattended with `/goal` — the command text's Step 5 carries the canonical condition template and its requirements.

## Usage

```text
/akili-execute <spec-path>
```

## Use When

- `requirements.md`, `design.md`, and `tasks.md` are approved.
- `.agents/` is in place (scaffolded by `/akili-constitution`). For a spec with a `Profile` row, the installed persona templates are used when `.agents/` is missing.
- You want incremental, audited execution instead of broad untracked implementation.
- A previous task is marked `[~]` and should be resumed.

## Inputs

Reads:

- `docs/specs/<spec-path>/requirements.md`
- `docs/specs/<spec-path>/design.md`
- `docs/specs/<spec-path>/tasks.md`
- `docs/specs/<spec-path>/execution.md` when present
- `docs/specs/kaizen-log.md` when present — only the `## Active Lessons` digest; the Leader passes matching rows to the Implementer per task
- Constitution docs (`docs/prd.md`, `docs/ux-ui/design.md`, `docs/trd/trd.md`)
- `CLAUDE.md` and `AGENTS.md`
- `.agents/leader.md`; `.agents/implementer.md` and `.agents/reviewer.md` only for a role with no Step 8E wrapper
- On demand, by path: `software-architect` → `references/execute-exceptions.md` (for example *Skip record* and *Forward spec edits*), `execute-hosts.md`, and `leader-dispatch.md` when a worker runs on another host or terminal, or several specs run at the same time

## LITE Profile

For a spec with `Profile: LITE`, the [size routing reference](../../.claude/skills/software-architect/references/size-routing.md) applies over the steps below:

- One Implementer and one Reviewer on a different model per attempt, the non-author evidence re-run, the 3-attempt ceiling and every hard stop stay. No `REVIEW_SKIPPED`, no parallel lens reviewers, no pause between tasks.
- The project's existing tests and checks run before the first task and again at the last re-run.
- When the pre-deploy gate applies, gate checks run before the last task's review, that Reviewer judges the controls, and nothing opens to production until `CLEARED` ([Live Software](../flow.md#live-software)).
- Unless a criterion is waived, the same run writes `test-report.md` and `validation-report.md`, so `/akili-test` and `/akili-validate` are not owed, except after a waived last review of a live change. Next is `/akili-archive` on `PASS` or `WARN`; on `FAIL` the run stops for you.
- When the last review was waived, a wrong or unproved `Deployed Surface: no` is a `FAIL`, never a `WARN` ([Live Software](../flow.md#live-software)).
- There is no separate Tester and no `judgment-day`: these checks are lighter than the full loop.
- A criterion that stops holding and is not waived, or a task past the task cap, stops the run through the Pivot Protocol. Growth in size alone goes to the Budget Tripwire instead, and a waived criterion never escalates.
- With a waived criterion neither report is written, and `/akili-test` and `/akili-validate` are owed.

## Behavior

`/akili-execute` runs each task through a bounded rework loop. The caller acts as the **Leader** and delegates to two subordinate roles.

Each task may carry a `Review` field (`skip-eligible` / `checklist` / `full` / `lenses`), written at `/akili-specify`. It is a **claim**, not an instruction: a `skip-eligible` or `checklist` task closes without a Reviewer only when the Leader, at Step 2.3, proves the predicate against the Implementer's actual report — never against the field or the plan. `full` and `lenses` tasks are always reviewed, and so is a task with no `Review` value, including every task of a `tasks.md` that has none.

| Role | File | Responsibilities |
|---|---|---|
| Leader | `.agents/leader.md` | Picks the next task, delegates, enforces the loop, updates `tasks.md` and `execution.md`, commits |
| Implementer | `.agents/implementer.md` | Writes code strictly within task scope, applies design tokens, runs verification before reporting, within a bounded self-correction loop |
| Reviewer | `.agents/reviewer.md` | Read-only diff audit; emits `STATUS: PASS` or `STATUS: FAIL` with structured findings |

### Per-task loop

```text
1. Leader selects the next [ ] or [~] task whose dependencies are complete
2. Spawn Implementer with task scope, design context, and prior FAIL feedback (if rework)
3. Implementer writes code and runs the verification command, within a bounded self-correction loop, then reports back
4. If the Implementer reports STATUS: CHECKPOINT instead of completing: no re-run, no Reviewer; Leader respawns a fresh Implementer with the report, at most twice per task; a third checkpoint → HALT
5. Leader extracts git diff and re-runs the task's whole verification itself (or via a Verifier) — always, on every task, never waived; each command runs once, or as often as the task asks, and falsifiers are not repeated
6. Pre-review gate: no Reviewer is spawned before it allows it (MISMATCH, an incomplete report and NOT GREEN are under Guardrails)
7. If the gate allows it: spawn a Reviewer, unless Review intensity (`/akili-execute` Step 2.3) is met and no override applies — in which case the Reviewer is skipped and, after one run of the falsifier (the skip run), the task closes REVIEW_SKIPPED. A spawned Reviewer gets the whole brief in the spawn message
8. Reviewer returns STATUS: PASS or STATUS: FAIL
   (a runtime event — spawn failure, provider-limit death, pane/terminal timeout — recovers per the Leader's per-role ladder; the attempt count is unchanged)

if PASS, REVIEW_SKIPPED, or the Reviewer ladder is exhausted and a REVIEW_WAIVED record is written → append execution.md, then update tasks.md to [x], commit, advance to next task
if FAIL  → log issues; if attempts < 3, respawn Implementer with the unchanged Reviewer report (or the re-run's MISMATCH evidence when no Reviewer ran)
if 3 consecutive FAILs → HALT, mark task [~], present full audit trail
```

On a task's close — PASS, REVIEW_SKIPPED, or REVIEW_WAIVED — if it created a new module/package or moved a module boundary, the Leader also appends a `## Constitution Impact: <Task ID>` block to `execution.md` (child guide needed, parent `## Module Guides` index entry, pending CodeGraph re-index). `/akili-archive` consumes these notes during Constitution & Graph Sync.

### Reviewer output contract

The Reviewer is read-only, and its returned message is a **report contract**: `STATUS: PASS` or `STATUS: FAIL` is the first line — nothing before it — followed by the summary, then the issues list, then `ADVISORY`. The whole message stays under ~600 words; issues beyond that ceiling go to a scratchpad file the Leader reads by path, with the count stated on the summary line.

On `FAIL`, every finding lists three fields so the Implementer has actionable instructions on the next loop iteration:

- **Discovered Issue** — what is incorrect or missing.
- **Violated Rule** — the specific spec document and section that the diff contradicts.
- **Remediation Suggestion** — what the next Implementer attempt must change.

## Outputs

- Focused code or documentation changes (only after Reviewer PASS, a `REVIEW_SKIPPED` closure, or a `REVIEW_WAIVED` record when the Reviewer ladder is exhausted).
- Updated `tasks.md` with `[x]`, `[~]`, or `[ ]` status.
- Updated `execution.md` with files changed, requirements covered, decisions, every Implementer attempt, every Reviewer verdict (or the reason none ran), verification evidence, the `checkpoints:`, `spawns:` and `pre-review gate:` lines, and final status (`PASS` / `WAIVED (flag)` / `SKIPPED` / `HALT` / `pivot`).
- When a task closes because Review intensity (Step 2.3) was met and no override applied, a `## REVIEW_SKIPPED` record naming the predicate evidence, the skip run's red included — a sibling of `REVIEW_WAIVED`, never merged with it: a skip is a gate proved never owed, a waiver is a gate that was owed and lost.
- When a task closes without an independent Reviewer PASS or an earned skip, a `## REVIEW_WAIVED` record (flag, cause, who approved, the verification that stood in, models involved).
- Commit prefixed with `[SPEC:<spec-path>]`.

## Guardrails

- **Maximum retries.** Hard ceiling of 3 rework attempts per task. An attempt is consumed only by a Reviewer `FAIL`, an Implementer-reported verification failure, or a re-run `MISMATCH` — a runtime event (spawn failure, provider-limit death, pane/terminal timeout) recovers per the Leader's per-role ladder and never touches the ceiling. After 3 consecutive FAILs the loop HALTS and presents the audit trail.
- **UI checks run once.** Each core flow and listed case is checked once, and no role enumerates combinations of states, orders or focus positions beyond a closed set the spec names.
- **A UI task reads the design bridge by section.** The Leader runs the *Step 0* of `impeccable-bridge` once, and each UI brief carries the result and the sections to read. The Implementer reads those by path and does not load the skill whole, unless the brief gives no folder or sections, or a path cannot be read.
- **The author checks a UI change first.** On every UI task, its reworks and a UI fix from `/akili-validate`, the author runs a self-check once on the finished code, before reporting: focus after a click, second click, 320 px, both themes, control states, target size, messages that stay true, and the task's other clauses. It fixes what it finds, checks every other control with the same cause, and reports one line per row; a missing row is owed at the gate, and a row that could not be run is `not run`, never a pass, so the task always gets a Reviewer. It replaces nothing: the evidence re-run and the Reviewer are owed as before, and nothing lowers what counts as a `FAIL`.
- **A rework repeats less.** On a rework or continuation, skills that any earlier report of the task applied are not loaded again, and an earlier task's browser suite is left to the gate, which still runs it on every attempt (the author runs it on attempt 3).
- **One round of review.** Each Reviewer reports every issue it finds at once. On a UI task, breaking a clause, listed case, the floor, a token, or an accessibility, security or data rule is a `FAIL`, however rare. `ADVISORY` is only polish, or a chain of events outside the list, that breaks none of these.
- **Evidence re-run, always.** Every task's verification is re-executed by a context other than its author — Leader-inline or a spawned Verifier — whatever Review intensity decides for the Reviewer; a mismatch is an implicit FAIL and consumes a rework attempt like any other. This duty is never waived. Each command runs once, or as often as the task asks. The falsifier is not repeated: the report quotes its red, and a missing red is owed. The one exception is the skip run, before a `REVIEW_SKIPPED` close, after which the tree is restored: not red is a `MISMATCH`, and if it cannot run, a Reviewer is owed.
- **Complete Reviewer brief.** The brief is in the spawn message, never a path to a brief file; only the diff may go to a file. Falsifier reds are a named check, and section line ranges say where to start, never what the audit is limited to.
- **No Reviewer before the pre-review gate.** The gate runs on every completion report, rework included, never on a checkpoint. It adds no check that the task does not name. `/akili-execute` Step 2.3, *Pre-review gate*, is the definition, with its outcome table in `software-architect/references/execute-exceptions.md`, section *Gate*; this bullet only summarizes it. Two limits come before any case below. A run spoiled by something other than the change is recorded and run again. A check or manual step whose `Disqualifier` holds has no valid result, red or green, so it can never make a `MISMATCH`: it falls to the `NOT GREEN` case below. A valid red of another check still matches the `MISMATCH` case first. After these limits, the first case below that matches decides.
  - An Implementer-reported verification failure is a FAIL, as before; no re-run is needed.
  - In a valid run, a check or manual step that fails, or differs from the report, is a `MISMATCH`: a FAIL, one attempt used, no Reviewer.
  - A report that lacks a check's result and does not say the check could not run, or lacks what a non-author needs to run it, is a continuation, under the existing continuation cap and modes: no attempt used, no Reviewer yet.
  - A check or manual step that cannot run, or whose `Disqualifier` holds, is `NOT GREEN`: no Reviewer, no attempt used. The Leader first tests the assumption. If the check then runs, its result decides; if not, the task is `[~]` and goes to the user.
  - A task with no automated check needs its manual steps to pass, and a Reviewer is then owed.
  - When everything passes as reported, the result is `VERIFIED`, and Review intensity decides whether a Reviewer is owed.
- **Structured feedback.** The Reviewer's FAIL report is passed back unchanged to the next Implementer — no paraphrasing.
- **Budget tripwire.** At every task's finalize the Leader compares running totals with the `design.md` budget; a spec with no recorded budget skips the check (a spec with a `Profile` row is always checked). The run stops when authored lines or review rounds are more than 1.5× the estimate and at least 150 lines / 3 rounds above it, or when a task outside the approved `tasks.md` would run. The stop holds under `pre-approved` and `gated`. A smaller overrun is logged as a `budget note:` and the run continues. A review round is one attempt of one task that received a Reviewer verdict. Test, prose and copied lines are reported and never stop a run. The `/akili-execute` *Budget Tripwire* defines the thresholds and the review round; this page only summarizes them.
- **No scope creep.** The Implementer keeps changes minimal and within task scope; broad refactors require user approval.
- **Brief contract.** The Leader's Implementer brief is bound by five clauses: narrow-never-widen (no fallback or option the task text lacks), convention files named by a bounded lookup, every third-party fact sourced or marked `UNVERIFIED`, any Leader-added item tagged `[advisory-grade]` (audited only, never gating), and the task's verification fields copied alongside the command.
- **No completion without PASS, `REVIEW_SKIPPED`, or `REVIEW_WAIVED`.** A task is never marked `[x]` until the Reviewer PASSes, Review intensity (Step 2.3) is met with no override and a `## REVIEW_SKIPPED` record is written, or — when the Reviewer ladder is exhausted — a `## REVIEW_WAIVED` record is written with the user's approval.
- **Rollback by tree state.** On HALT, the Leader records and asks first, with the task's edits left in the tree; it restores only after the answer, when you choose to stop, going on to another task included, or to start over, never before another attempt you grant, a waiver or a Pivot, and it reads the tree again just before. At that restore, a clean tree gets a full restore; a tree holding other PASSed work restores only the halted task's own file paths (never a directory glob); unattributed changes are never restored and are escalated to the user. In every case a restore never touches this spec's folder, so the `[~]` and the HALT record stay.
- **Deploy target check.** For any task that deploys or changes a deployed environment, whatever the `Deployed Surface` row says, the brief requires verifying the target environment and account against the expected ones before the first command that changes anything. The expected target comes from the out-of-git source that the *Pre-Deploy Baseline* in `docs/infrastructure.md` names, never from the account that is currently signed in; a mismatch or an unknown target stops the task. Production traffic is never opened while the gate is not `CLEARED`, pre-approval included, and a deploy that reaches production callers at once counts as opening it. An absent or invalid row is classified, not skipped (`software-architect` → `references/pre-deploy-gate.md`).
- **Pivot Protocol takes precedence.** If discovery proves the spec itself is wrong, the loop stops immediately and a `## Pivot Record` is opened in `execution.md` for user sign-off — rework retries are not consumed on a broken spec, and any Implementer brief already dispatched for the affected task is re-issued with the amended text before resuming. The same step covers closed tasks made stale: those whose output (a CHANGELOG entry, README text, user docs or help text) describes the behavior being changed are listed in the Pivot Record, or the record says `none` with the search, and each is reopened or has its named lines added to the scope and Done criteria of the task that implements the change. This also applies to a user-approved amendment; for an amendment, the `execution.md` entry that records it takes the place of the Pivot Record.

## Cross-tool support

The `.agents/` directory is pure Markdown + YAML frontmatter and is resolved relative to the active workspace.

- **Claude Code / OpenCode:** Leader delegates by spawning the Step 8E agent wrappers when present (each wrapper loads its own persona, so the Leader sends a pointer brief — task scope plus spec section anchors, not inlined content); without wrappers, it spawns focused subagent or sub-prompt contexts seeded with the persona file plus task/diff context.
- **Google Antigravity:** per role, the Leader invokes the named `akili-<role>` agent from `.agents/agents/` when it exists (Step 8E), otherwise a subagent with the prompt read from `.agents/<role>.md`, using `invoke_subagent`. The Reviewer may be the only one missing: a persona-prompt Reviewer has no bound model, so the user is told that author ≠ auditor is not enforced. Which model `flash` and `pro` run is `UNVERIFIED`.
- **Grok CLI:** per role, the named agent in `.grok/agents/` when it exists, otherwise the persona prompt, also when only `.claude/agents/` has the wrapper. That grok runs a named agent on its wrapper's `model` is `UNVERIFIED`.
- **Codex:** if `.codex/agents/akili-implementer.toml` / `akili-reviewer.toml` exist (Step 8E), the Leader requests the named `akili-implementer` / `akili-reviewer` role by name with the brief — Codex itself spawns it, routes the work, and waits; the Leader consumes the consolidated result. Without wrappers, it falls back to a sub-prompt seeded with the persona file, as on the other hosts. **Observed live 2026-09-17 (codex-cli 0.154.0), undocumented API:** the Leader calls a `spawn_agent` tool with the wrapper's name as `agent_type`; the subagent's report returns to the Leader, inspectable with `/subagents`. Codex's default sandbox protects `.git/`, so the Step 3 commit needs an approval.
- **Cursor:** if `.cursor/agents/akili-implementer.md` / `akili-reviewer.md` exist (Step 8E), invoke the named subagent with the brief — Cursor's Task tool launches it and returns its report to the Leader; independently-ready briefs batched into one message run in parallel. A subagent launched by another subagent cannot itself launch further ones (depth limit), which the AKILI personas never require. Without wrappers, it falls back to a sub-prompt seeded with the persona file, as on the other hosts (<https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01`).

**Model checkpoint:** the Leader runs best on **T1**. If the project's `## Model Routing` registry maps T1 to a stronger model than the current session, switch with `/model` in Claude Code, the OpenCode model selector, `/model` in Codex (which also sets reasoning effort when available — there is no separate `/reasoning` command; `Last verified: 2026-09-17` — <https://learn.chatgpt.com/docs/cli/slash-commands>), or in Grok CLI (`UNVERIFIED`), or `/model` in the Cursor `agent` CLI (`Last verified: 2026-10-01` — <https://cursor.com/docs/cli/reference/configuration>; the IDE's model picker is `UNVERIFIED — confirm at source before relying on it`). The registry is a floor, not a ceiling: if the session model is already the stronger one, this is a stale registry entry, not a reason to downgrade.

**Unattended Mode:** confirmed live 2026-09-17 (codex-cli 0.154.0) — Codex's `/goal` "keeps the goal attached to the active chat while work continues" (<https://learn.chatgpt.com/docs/cli/slash-commands>, `Last verified: 2026-09-17`), a persistent-target note, not a condition-evaluated loop like Claude Code's `/goal`. There is **no verified equivalent** to Claude Code's unattended looping for Codex — the same wording used for OpenCode. Cursor ships `goal`/`loop`/`autopilot` built-in skills (observed, cursor-agent 2026.09.26-dd393fe, 2026-10-01), but no cited source documents one of them evaluating a condition and starting another turn the way Claude Code's `/goal` does — **no verified equivalent for Cursor** either. Run Codex and Cursor sessions attended, and Grok CLI ones too (none was checked for it).

## Next Step

Continue executing tasks until implementation is complete, then run (a LITE spec with no waived criterion goes to `/akili-archive` on `PASS` or `WARN` instead):

```text
/akili-test <spec-path>
```

After the last task, the command names the host's context reset (in Claude Code, `/clear`) and then the route's next command: `/akili-test`, or what *LITE Profile* names. It is a line, never a pause.
