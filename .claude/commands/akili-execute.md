---
name: akili-execute
description: Execute approved specs systematically following the AKILI-SPECS methodology with spec-to-code traceability.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Execute AKILI-SPECS Tasks

Execute implementation tasks from an approved AKILI-SPECS spec path using the AKILI **Leader → Implementer → Reviewer** multi-agent triad. Read `tasks.md`, choose the next eligible task, delegate implementation, audit the diff, retry on failure (max 3 attempts), update task status, and record the full audit trail in `execution.md`.

Execution should be incremental. Do not turn one approved task into a broader refactor unless the spec explicitly requires it or the user approves the scope change.

## Usage

```
/akili-execute <spec-path>
```

**Examples:**

- `/akili-execute loan`
- `/akili-execute enhancements/renewals`

## Arguments

- `$ARGUMENTS` — The first whitespace- or newline-delimited token is the spec path, written `$SPEC_PATH` below; everything after it is context and is never interpolated into a path or a command line.
- `$SPEC_PATH` — Relative path under `docs/specs/` that already contains `requirements.md`, `design.md`, and `tasks.md`.

## Output

Each successful task execution should produce:

- focused code or documentation changes within task scope
- updated task status in `tasks.md`
- an appended audit entry in `execution.md` covering every Implementer attempt and every Reviewer verdict
- verification evidence from the command or check listed in the task
- a closing record — a Reviewer `PASS`, a `REVIEW_WAIVED` record, or a `REVIEW_SKIPPED` record — before the task is marked complete

Use `[~]` for a started but incomplete or blocked task, `[x]` for a completed task, and `[ ]` for pending work.

---

## Multi-Agent Triad

In this command you act as the **Leader** (Orchestrator). You delegate concrete work to two subordinate agent roles defined in the project's `.agents/` directory:

- `.agents/leader.md` — orchestration rules and audit conventions (your own playbook).
- `.agents/implementer.md` — the persona used when delegating implementation.
- `.agents/reviewer.md` — the persona used when delegating spec-conformance audit.

If `.agents/` is missing, run `/akili-constitution` first to scaffold it. Do not invent personas inline — the constitution is the source of truth. A spec with a `Profile` row does not stop here (*LITE Profile*).

If `.agents/` exists, run `akili doctor --agents` before the first spawn (when the CLI is available; otherwise compare against the installed templates per `docs/cli.md` → *Persona Drift*). A persona reported `outdated`, `unmarked` or `missing` does not carry the current rules, and a rule stated only in the brief is not enforced (`changes/persona-upgrade`). Run `akili doctor --agents --fix` (or report the drift to the user) before spawning; do not paper over it in the brief.

**Delegation mechanism by tool:**

- **Claude Code / OpenCode:** if the project has tool-native AKILI agent wrappers (scaffolded by `/akili-constitution` Step 8E — e.g. `.claude/agents/akili-implementer.md` / `akili-reviewer.md` with `model:` bindings from the `## Model Routing` registry), **spawn those named agents** so each role runs on its tier's model and author ≠ auditor is enforced by configuration. Otherwise, spawn a focused subagent (or sub-prompt context) seeded with the persona file plus the task/diff context.
- **Other hosts** (Antigravity, Codex, Cursor, Grok CLI): before dispatching, read `software-architect/references/execute-hosts.md`, section *Dispatch*. Spawn the named wrapper when the project has one for that role; otherwise use the persona prompt.

The Leader does not write production code itself unless the rework loop is exhausted and the user has explicitly approved a fallback.

**Runtime-failure fallback (per role):** a **runtime event** is neither a work FAIL nor a spec problem — **spawn failure** (the harness could not start the worker), **provider-limit death** (the worker was killed mid-task by a quota, rate, or session limit), **pane / terminal timeout** (a transient host failure), or **idle-without-report** (the worker's turn ended without its contracted report — handled entirely by `leader.md`'s idle-without-report protocol, cited by name, nothing restated here). Closing the enumeration, these are **not** runtime events and consume an attempt or stop the loop by the existing rules: an Implementer-reported verification failure (implicit FAIL), a Reviewer `FAIL`, a `FATAL_FAIL`, a Pivot-Detection stop, and a project-stack outage (Step 2.1's environment pre-check and `leader.md` → *Deferring a check*).

**Accounting rule:** an attempt is consumed by a Reviewer `FAIL` or an Implementer-reported verification failure, and by nothing else — a checkpoint is not a reported verification failure. No runtime event touches the attempt counter. Each role climbs its own fixed ladder, rung by rung, never improvising:

On a runtime event, read `software-architect/references/execute-exceptions.md`, section *Events* (the ladder and its **Entry rungs**). The event consumes no attempt. The Leader never does the Reviewer's work, and a waiver needs the user.

**Delegation Thresholds:** the Leader's inline-vs-delegate boundary is quantified in `.agents/leader.md` → *Delegation Thresholds* (inline only for 1-file checks and puntual verifications; 4+ full-file reads → scout subagent; 2+ non-trivial file writes → Implementer; CodeGraph lookups don't count toward the read threshold). Apply it to your own research inside this command.

**Delegation Ceiling:** that table is the floor; `.agents/leader.md` → *Delegation Ceiling* is the cap, and on current-generation models it is the one that binds. One subagent beats several for a single task, parallelism is bounded by the count of genuinely independent tasks in `tasks.md`, you commit to a delegation rather than re-deriving its result, and you never spawn a subagent to verify your own work. **The Implementer → Reviewer gate is exempt** — it is `author ≠ auditor` independence, not self-verification, and is never collapsed for efficiency.

**Communication economy:** load the `caveman` skill and apply its Scope Contract to all transient output in this command — inter-agent messages (Leader ↔ Implementer/Reviewer briefs, reports, feedback relays) at `full`, user-visible progress lines at `lite`. It never applies to `execution.md` audit entries, PR descriptions, HITL summaries, Pivot blockers, or verbatim evidence (Reviewer FAIL reports pass unchanged — the Structured Feedback rule wins).

### LITE Profile

When the `requirements.md` Document Control has a `Profile` row, read by path, in Step 0, without activating the skill, the L7 bullets of *LITE gate* and the *Execution*, *Execute steps*, *Close*, *Live software*, *Escalation* and *Compatibility* sections of `software-architect/references/size-routing.md`. If it cannot be read, say so and use the Standard flow. No `Profile` row: skip this section.

- **`LITE`:** those sections win over any step below that says otherwise. Run the *Baseline* before the first Implementer spawn. The last Reviewer checks a `Deployed Surface: no` against the diff of the whole spec, and judges the gate checks when the pre-deploy gate applies. When that review is waived, check the `no` yourself before the verdict. A wrong or unproved `no` is a hard `FAIL`, never a `WARN`, and the spec does not close (*Close*).
- **Any other value:** Standard flow, plus the persona fallback and *Budget Tripwire* rules of *Execution*.
- **Missing `.agents/`, any value:** do not stop. Use the installed `akili/templates/` personas (*Execution*).

---

## Behavior

**Reference files.** Some rules of this command live in `software-architect/references/`: `execute-exceptions.md` and `execute-hosts.md`. Read the named section when its trigger fires, or earlier when another step cites its rules. A session that resumes a `[~]` task first reads each section whose trigger already fired for that task, as `execution.md` shows. If one of these two files cannot be read, stop that path, name the file and `akili update`, and do not continue from memory. One exception: when the dispatch section cannot be read, use the persona prompt. Any other file in that folder keeps the missing-file rule stated where it is cited.

### Step 0: Load Context

**Model checkpoint:** As Leader you run best on **T1** — orchestration here is judgment, not dispatch: you decompose in flight, **select each Implementer's skills**, adjudicate Reviewer FAILs, and decide pivots. You write no code, but these calls gate the whole run (low volume, high leverage). The Implementer/Reviewer route through the Step 8E agent wrappers (their own tier models — Implementer T2, Reviewer T3) when present. If the project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) maps T1 to a model different from the current session model, check the direction first — the registry is a floor, not a ceiling: if the session model is the stronger one (e.g. a newer generation than a stale entry), pass silently and flag the registry entry for update instead of recommending a downgrade. Only when the registry model is stronger for this tier, tell the user in one line — e.g. *"The Leader loop is T1 — the registry recommends `/model opus`; you are on sonnet"* — and offer to switch (`/model …` in Claude Code, the model selector in OpenCode, `/model` in Codex — which also sets reasoning effort when available, `Last verified: 2026-09-17` — https://learn.chatgpt.com/docs/cli/slash-commands; `/model` in the Cursor `agent` CLI, <https://cursor.com/docs/cli/reference/configuration>, `Last verified: 2026-10-01`, and the IDE's model picker (`UNVERIFIED — confirm at source before relying on it`)) at the first approval pause. Never block on this; continuing on the current model is always allowed.

**Token Optimization (Prompt Caching):** Always read the constitutional baseline documents FIRST, in the exact same order across all sessions, before task-specific files. Load the rest by `software-architect/references/context-loading.md`, sections *Rules*, *Execute* and, for UI work, *Impeccable*, read once now; if missing, continue.

1. Read the project constitutional docs (IN THIS ORDER):
   - root `CLAUDE.md`
   - `AGENTS.md`
   - `docs/prd.md`
   - `docs/ux-ui/design.md` (legacy fallback: `docs/system-design/design.md`)
   - `docs/trd/trd.md` (legacy fallback: `docs/detailed-design/detailed-design.md`)
   - Package-level `CLAUDE.md` and `AGENTS.md` files if they exist

   (Not `docs/specs/general-setup/`: it holds format templates.)
2. Read the AKILI-SPECS documents for the spec path:
   - `docs/specs/$SPEC_PATH/requirements.md`
   - `docs/specs/$SPEC_PATH/design.md`
   - `docs/specs/$SPEC_PATH/tasks.md`
3. Read `docs/specs/$SPEC_PATH/execution.md` if it exists — **bounded, never cover to cover**: the Document Control block, the entry for any `[~]` task you may resume, and the most recent task entry. Routine task selection does not need the rest. The full read belongs to `/akili-resume`, a HALT investigation, or a Pivot.
   - Also read `docs/specs/kaizen-log.md` if it exists — ONLY the `## Active Lessons` table (skip `## Entries`).
4. Read the agent personas — **which ones depends on how you will spawn**:
   - `.agents/leader.md` — always: it is your own playbook.
   - `.agents/implementer.md` and `.agents/reviewer.md` — **only when the project has no Step 8E wrapper for that role.** A wrapper spawn loads its own persona. With wrappers, orchestrate against the roles' **contracts** (the report shapes and `STATUS:` lines defined here).
5. Identify current task state: `[x]`, `[~]`, `[ ]`.

### Step 1: Select Next Task(s)

1. Find the next executable task by document order where:
   - status is `[ ]` or `[~]`
   - all dependencies are `[x]`
2. If a task is `[~]`, resume it using `execution.md` context.
3. If no tasks are eligible, report completion or blocking state and stop. LITE spec: the *Close* may still be owed (*Execute steps*).
4. **Parallel Execution:** Run the first eligible task by document order. When several are completely independent, read `software-architect/references/execute-exceptions.md`, section *Parallel*, before spawning more than one Implementer. Default 2, never more than 4.

### Step 2: Execute Task via Rework Loop

The Leader executes each task through a bounded loop. The loop terminates on a passing verdict — a Reviewer `PASS`, or a task that meets **Review intensity** (Step 2.3) with no Reviewer owed — on HALT after 3 failed attempts or a third checkpoint (the checkpoint cap), or on a Pivot.

```text
attempt = 1
checkpoints = 0
feedback = none
loop:
  spawn Implementer with task scope + design context + feedback (if any)
  receive Implementer report (changes + verification evidence)
  if report is STATUS: CHECKPOINT:          # Step 2.3, Checkpoint report
    if report names a blocker:              # Precedence: item 0's *Names a blocker* wins over any status line
      mark task [~], escalate to user
      exit loop
    if Notes carries a Pivot-Detection flag:  # Pivot flag: before any respawn
      trigger Pivot Protocol (Step 2.4)
      exit loop
    checkpoints += 1
    if checkpoints > 2:                     # checkpoint cap
      HALT, mark task [~], present audit trail (Step 4)
      exit loop
    feedback = feedback (if any) + checkpoint report (verbatim) + which checkpoint; attempt unchanged
    continue loop
  extract git diff
  evidence re-run (non-author) -> VERIFIED | MISMATCH | NOT GREEN   # Step 2.3, Pre-review gate — re-run always, never waived
  if MISMATCH:                              # gate row 2
    verdict = FAIL
  elif report lacks a result and does not say the check could not run, or lacks what the re-run needs:   # row 3, owed item
    continuation under item 0's cap and modes; attempt unchanged
    continue loop
  elif NOT GREEN:                           # row 4, assumption already tested
    mark task [~], escalate to user         # attempt unchanged
    exit loop
  elif Review intensity met (Step 2.3) and no override applies:
    verdict = SKIPPED   # after the skip run; gate never owed — write REVIEW_SKIPPED, not a Reviewer PASS
  else:
    spawn Reviewer with diff + spec context
    verdict = Reviewer verdict (PASS | FAIL)
  on runtime event: recover per the runtime table (*Events*); attempt unchanged
  if verdict in (PASS, SKIPPED):
    finalize task (Step 3)
    exit loop
  else (FAIL):
    append FAIL findings to execution.md
    if attempt >= 3:
      HALT, mark task [~], present audit trail (Step 4)
      exit loop
    feedback = Reviewer issues, or the re-run's MISMATCH evidence if no Reviewer ran
    effort = bump one level (medium → high → xhigh)   # a failed fix is usually under-thinking
    # already at the tier ceiling (xhigh on T2) before this retry: no bump, no `max` — apply the ceiling rung (Loop Rules)
    attempt += 1
    continue loop
```

#### 2.1 — Read Scope & Design (Leader)

- Re-read the specific design sections referenced by the task.
- Re-read the requirements and scenarios covered by the task.
- Identify the smallest safe change that satisfies the task.
- Identify the verification command listed in the task.
- **Environment-dependent verification:** when the verification needs a running stack, read `software-architect/references/execute-exceptions.md`, section *Environment*, and run its pre-check now, before spawning the Implementer.
- **Deploy target check:** for any task that deploys or changes a deployed environment, whatever the `Deployed Surface` row says, the brief requires verifying the target environment and account against the expected ones before the first command that changes anything. The expected target comes from the out-of-git source that the *Pre-Deploy Baseline* in `docs/infrastructure.md` names, never from the account that is currently signed in. A mismatch or an unknown target stops the task. Never open production traffic while the gate is not `CLEARED`, and pre-approval does not change this; a deploy that reaches production callers at once counts as opening it (*Traffic* in `software-architect/references/pre-deploy-gate.md`). An absent or invalid row (per the *Classify rule*) does not turn the gate off: classify the change with that reference.

#### 2.2 — Spawn Implementer

Delegate to the Implementer with a **pointer brief, not an anthology**. A host worker (see *Cross-host dispatch*) can read any project file itself, and what it reads lands in its context as cacheable input — while content you inline lands as your **output**, the most expensive tokens in the loop. Name paths and sections; copy only what the list below says to copy. A **non-host** worker is the standing exception: it cannot resolve project paths, so it keeps the self-contained brief.

- the persona: **nothing** when spawning the Step 8E wrapper — its body already loads `.agents/implementer.md`. Only the fallback sub-prompt path (no wrapper) seeds the persona content
- **Spawn budget:** for a **host** worker, name the budget as the one its own persona states, tell it the task text is already in this brief so it does not open `tasks.md`, and, on a respawn, which checkpoint this is, first or second. For a **non-host** worker (the standing exception), the same, with the two bounds copied — **3** consecutive same-failure cycles, or **60 tool calls** — and the seven checkpoint fields copied in order: *Bound reached*, *Done*, *Remaining*, *Tree state*, *Tried and failed*, *Next step*, *Notes*
- the active task ID, title, and scope from `tasks.md` (copied)
- **pointers** to the relevant sections of `requirements.md` and `design.md` — path + section anchor, with the instruction to read the named scenarios **verbatim at the source**
- **the constitution by reference** — root guides by path (`CLAUDE.md`, `AGENTS.md`); for each of `docs/trd/trd.md` and `docs/ux-ui/design.md`, the path and the sections this task touches, or the word `none` — an omitted entry is not a valid empty state. For a **non-host** worker (the standing exception, above), the brief substitutes for what a persona otherwise does: the root-guide rules that bind this task, copied, stand in for the worker's own full read; the named sections, copied, stand in for reading them at the source; and, since no persona gives that worker an action for any other state, you settle the entry to named sections or `none` yourself before writing the brief. For the one case that can still arise mid-task — the work touching a reference document the brief gave it nothing from — the brief adds a single instruction: stop and report. That is a stop, not a fallback; it adds no option the task lacks
- **CodeGraph, when `.codegraph/` exists:** instruct the Implementer to resolve unfamiliar code through graph lookups — `codegraph_context` for the task area, `codegraph_impact` before touching a shared symbol — instead of exploratory full-file reads. A lookup answers "what is this / who uses it" for a fraction of the tokens of the file that contains it; a file it is about to edit follows the persona's *Bounded reads* rule instead of a full read for discovery. **Staleness rule — include it in the brief:** the graph reflects the last index, not this run's changes, and it cannot flag its own staleness. For files this spec has already touched (earlier task entries, the current diff), **the working tree wins** — read the file, don't trust the graph. If `.codegraph/` is absent, say nothing
- **an exemplar file, when one exists** — the path of the existing file most similar to what this task produces, as a pattern anchor: *"mimic `src/modules/orders/orders.service.ts` — structure, naming, error handling, test layout"*. On conflict, the constitution and design spec still win over the exemplar. Skip it when nothing comparable exists
- the skill set **you select for this task as Leader** — the selection judgment (task list and `## Skill Map` as overridable defaults, deviations recorded in `execution.md`) is canonical in `.agents/leader.md` → *Delegation Discipline*, which is already in your context. In the brief, instruct explicitly: *"You MUST use the `skill` tool to load these skills: [names] BEFORE you begin writing code"* (a rework or continuation: *Proportion*)
- the **effort you select for this task** — the dial and its defaults are canonical in `.agents/leader.md` → *Delegation Discipline* and the registry's *Effort dial*. Where the tool exposes a per-spawn effort knob, set it; otherwise steer depth in the brief
- any prior Reviewer feedback when this is a rework attempt — **copied verbatim, never a pointer** (the Structured Feedback rule wins over brief economy), plus a one-line **Attempt History** so the retry does not repeat the dead end: *"attempt 1 tried X and failed with Y — do not repeat X"*
- any Active Lessons from `docs/specs/kaizen-log.md` relevant to the task's domain — **copied rows, never a pointer**: a pointer would make the worker read the full log, which costs more than the rows. Pointer-vs-copy is decided by economy, not dogma — point at what the worker would read anyway, copy what spares it a bigger read
- **any forward pointers recorded in `execution.md` against this task — copied, and re-read at the moment you compose this brief.** Earlier tasks' Reviewers routinely defer a branch to a later task, and the Leader records it; the record creates the appearance of ownership without the mechanism of transfer.
- the verification command to run before reporting completion (copied); ask the report, for each check, for its command, script path, setup and result; and for the skills applied
- the task's `Falsifier`, `Red run`, and `Consumers` fields, copied beside the verification command: instruct the Implementer to run every suite `Consumers` names (one may be left to the gate: *Proportion*) and to report the assertion the red failed on. When the task carries none of these fields, the brief says so instead of copying nothing silently: `no Falsifier / Red run / Consumers fields in this task`
- **one run each:** the brief asks for each named `Falsifier` once, on the finished code, its red quoted, with no other variants, and for each suite once after the last change. A later change makes both stale: run them again. Otherwise repeat only when the task asks for it
- **Proportion:** When the task builds UI, or the spawn is a rework or a continuation, read `software-architect/references/execute-exceptions.md`, section *Proportion*, and add the limits that apply. UI task: no generated combinations, by any role, beyond a closed set the spec names. Rework or continuation: no applied skill loaded again, and an earlier task's browser suite left to the gate
- **when its own verification may be the gate:** the brief tells the Implementer that, absent an override, its executed falsifier and fully deterministic verification may be the only check this task gets before it closes — see *Review intensity* at Step 2.3.

The Implementer must keep changes minimal and within task scope, follow the design spec exactly unless the spec is clearly incomplete or contradictory, and run the verification before reporting completion (rework or continuation: *Proportion*).

**Brief contract.** The brief is law to the worker: whatever it adds or drops is executed faithfully, so what goes into it is bound by five clauses.

- **(a) Narrow-never-widen.** The brief may restrict a task — fewer files, a tighter scope, an explicit order — but must add no fallback, option, "honest alternative", or deliverable the task text lacks; if the task cannot be done as written, that is a spec gap for the Pivot Protocol, never a workaround in the brief. `AGENTS.md`'s *Scope only grows through approval* binds the brief exactly as it binds advisories, and a tag of `[advisory-grade]` does not lift this clause — narrow-never-widen still governs. **Falsifier:** a brief line offering to record an unmeasurable value "as not measurable" for a task that requires the measurement.
- **(b) Convention files, by lookup.** Name every convention file governing the target using this two-step lookup and nothing wider: walk the target's folder up to the repository root, listing every agent guide (`CLAUDE.md` / `AGENTS.md`) and every cap or contract file such a guide names, one listing per level; then add the constitution's `## Module Guides` entries whose path prefixes the target, plus any file the task or design already cites. A chain deeper than the *Delegation Thresholds*' read budget goes to a scout, never an open-ended search. When the lookup finds nothing, say so: `convention files: none found by lookup`. **Falsifier:** zero convention files named for a target whose folder holds a `CLAUDE.md`.
- **(c) Source-or-`UNVERIFIED`.** Every infrastructure or third-party fact the brief states — an environment-variable meaning, a message envelope, a response key, a route — cites a source the worker can read (file + section, or a command output) or carries the marker `UNVERIFIED — confirm at source before relying on it`. **Falsifier:** a bare "the env var means X" with no source and no marker.
- **(d) Advisory-grade tagging.** Any item the Leader adds beyond the task text is tagged `[advisory-grade]`; the Reviewer audits an advisory-grade item as `ADVISORY` only and can never FAIL the task on it. The tag lowers the item's tier — it does not license the addition, and narrow-never-widen (a) still forbids new scope; a Leader who needs the scope raises it to the user. **Falsifier:** a brief whose Leader-added test item is untagged and reads as though it were already part of the task.
- **(e) Copied verification fields.** Alongside the verification command, the brief carries the task's `Falsifier`, `Red run`, and `Consumers` fields — see the bullet above. **Falsifier:** a brief that copies the command alone for a task whose fields are present.

#### 2.3 — Spawn Reviewer

**Review intensity.** A task MAY close without a conformance Reviewer only when every condition below holds, evaluated by the Leader against the **Implementer's actual report — never against the task's `Review` field or the plan**:

| # | Condition |
|---|---|
| 1 | The task's `Falsifier` was **executed against the post-change code and the gate observed red**, and the report records the command and its red output |
| 2 | Every check in the task's Verification is **fully deterministic** — a command with a pass/fail result; the task's `Disqualifier` names no read or judgment |
| 3 | The task's `Consumers` field reads `none`, or names only test files that the evidence re-run ran green and that this task did not modify |
| 4 | Whoever performs the evidence re-run also confirmed every Done criterion by command, and the result is recorded per criterion. A task with no Done criteria, or with one that needs a reading, fails this condition |
| 5 | No override below applies |

- **Applicability.** The task's `Review` field decides whether the predicate applies; the report, never the field, proves it (table below).
- A `Profile: LITE` spec never uses this predicate: every attempt gets a Reviewer, and no task closes with `REVIEW_SKIPPED`.
- The predicate is defined **here, and only here** — every other surface cites it by name.
- **Standing option.** The trial of 2.27.0 is closed (*not exercised, no escaped defect*: no task in the AKILI-SPECS repository was ever skipped, so it says nothing about how safe a skip is), and the predicate remains a standing option.
- A task whose `Review` field says `skip-eligible` but whose report fails any condition receives a normal conformance review; the field is a **claim to be proved**, never a guarantee.
- **Command-settled fields.** A `Disqualifier` is not a judgment when the task itself writes the command that settles all of it and the result that means it holds: the re-run runs that command and records the result. The Leader never supplies one. A `Disqualifier` without it still fails condition 2, and such a Done criterion still fails condition 4.
- The Leader does not substitute its own judgment that a task "looks simple" for any condition — a diff's size decides nothing here.
- When a `skip-eligible` claim is **not earned** (an unproved `checklist` is not one), the mismatch between plan and report is reported at the task's continue gate (Step 5) **even under `pre-approved` mode**.

| `Review` value | Effect |
| --- | --- |
| `skip-eligible` | The plan expects the predicate to be proved. A claim that fails is reported at the continue gate |
| `checklist` | A Reviewer runs unless the predicate is proved. An unproved one is routine and needs no report |
| `full`, `lenses` | Always reviewed |
| absent on one task, or in the whole file | Always reviewed |

**Overrides — stated immediately beneath the predicate, so no reader meets one without the other.** A conformance Reviewer is spawned, whatever the predicate says, when **any** of these holds, evaluated against **what the task does**, never against how its verification is phrased:

| # | Override |
|---|---|
| a | The task defines or edits an obligation other readers execute |
| b | Fires when the task **changes** an enumeration, contract, exported symbol, selector, DOM hook or event that something outside the task already reads; or when it adds, changes or removes an API request or response, an emitted event, or a stored format or field, whoever reads it, even if nothing does yet; or a package export, CLI flag, exit code or configuration key that users or systems outside the project read. A test file that condition 3 covers is not an outside reader. A new internal symbol whose only readers are later tasks of this spec does not fire it |
| c | Fires when the task produces derived evidence that a later gate relies on **without re-running it** |
| d | The task reverts behavior already delivered |
| e | The task is a **rework attempt** following any FAIL |
| f | The task touches a security, authentication, or data-loss surface |
| g | The Leader judges a review warranted — always permitted, and never requiring justification |

**The evidence re-run — always, by a non-author.** For **every** task, whether or not a conformance Reviewer runs, the task's verification is re-executed by a context other than the one that authored the change, and the outputs compared against what the author reported. The re-run is **mechanical**: re-execute the commands and compare — it is not an audit of the diff against the spec, and it carries no authority to judge conformance. Two execution modes, both acceptable: **Leader-inline** (already classed as inline work under *Delegation Thresholds*), or a spawned **Verifier** when the command set crosses the inline threshold. The result is recorded per task as `VERIFIED` or `MISMATCH`, naming the command and both outputs on a mismatch. A `MISMATCH` is an **implicit FAIL**, consuming a rework attempt exactly as an Implementer-reported verification failure does today. **The re-run is never waived — by any category, predicate, mode, or approval setting.** On a LITE spec, the last task's re-run also runs the *Last re-run* of the *Close*, before it can reach `[x]`.

**Pre-review gate.** No Reviewer is spawned before the checks are green. The gate applies *The evidence re-run* (above) and sets its scope and outcomes.

- **Runs on.** Run it on every completion report, rework included. Never on a checkpoint.
- **Covers.** The re-run covers the task's whole Verification (its commands and manual steps), with the test suites its `Consumers` field names, on every attempt. Manual steps stay part of the re-run, and a failed one fails the gate like any check. Add no check that the task does not name. Run each command once, or as often as the task asks.
- **Falsifier.** The author's evidence, not part of the re-run: do not repeat it. If the task names one, the report quotes a red seen on the final code; a missing or older red is owed. Except the **skip run**: before a `REVIEW_SKIPPED` close, run it once yourself, restore the tree (same diff as before), and record the red. Not red is a `MISMATCH`; if it cannot run, a Reviewer is owed.
- **Each automated check.** It is deterministic: a command with a pass/fail result (a scripted browser session with assertions counts). It is reproducible: a non-author can run it from the report. Manual steps alone never count as an automated check.
- **Green.** When the task has an automated check, and every check and manual step passes with the reported results, the result is `VERIFIED`; *Review intensity* then decides whether a Reviewer is owed.

When the Implementer reports a verification it could not fix, a check or manual step fails, differs from the report, is missing from it or cannot run, the report lacks what the re-run needs or a named falsifier's red, a `Disqualifier` holds, the task has no automated check, a run was spoiled or a Verifier died, read `software-architect/references/execute-exceptions.md`, section *Gate* (its outcome rows and limits). Until its row allows it, spawn no Reviewer. Never repeat a valid red until it passes.

**Checkpoint report.** The report's first line is `STATUS: CHECKPOINT`. The Leader reads three of its fields — *Tree state*, *Remaining*, and *Notes* — and defines none of them again here; the persona owns every field's definition. The status line is what decides which counter a report belongs to: a report with owed items and no status line is a continuation (item 0, below), never a checkpoint.

When a report starts with `STATUS: CHECKPOINT`, read `software-architect/references/execute-exceptions.md`, section *Checkpoint*. Do not re-run evidence or spawn a Reviewer on it; spawn a fresh Implementer. A task gets at most 2 checkpoints, and a third is a HALT.

- **Implementer `FATAL_FAIL`.** Stated here: it ends the task by Step 4, exactly as the persona has always reported it.
- **Failing verification, no blocker, no status line.** An implicit FAIL, never a continuation.
- **Fall-through.** A report that is neither a completion report (item 0 and the items after it, below) nor any status above is handled as idle-without-report — a completion report carries no status line.

When the Implementer reports completion, the Leader:

0. **Checks the report for a `Not Done / Assumptions` field first.** If present, the task is not complete regardless of what else the report says: carry that text into `execution.md` verbatim, then act on it by content:
   - **Names a blocker** → `[~]` and escalate, as today.
   - When it names no blocker, read `software-architect/references/execute-exceptions.md`, section *Continuation*, before acting on it. At most 2 continuations per task; one consumes no attempt.

   A task with an outstanding gap never reaches `[x]`, **even on a Reviewer `PASS`** — the Reviewer audits what was written, not what was omitted.
1. Extracts the **git diff** of changes since the start of the attempt. To save tokens, the Reviewer MUST ONLY be given the diff, not the entire source files, unless absolutely necessary for context.
2. Runs the **Pre-review gate** (above) on the report. No Reviewer until the gate is green: a `MISMATCH`, an owed item or a `NOT GREEN` follows its row instead.
3. Spawns a conformance Reviewer with the following — unless **Review intensity** (above) is met and no override applies, in which case this step is skipped and the task proceeds directly to Step 3:
   - **the whole brief, in the spawn message**, for each lens Reviewer too: requirement IDs, changed files, verification summary with each falsifier's quoted red as a named check, and the items below. Never a path to a brief file; only the diff may go to a file
   - **one round:** ask for every issue it can find now, never the first few; for a UI task, copy the *Review* rules of *Proportion*
   - the persona: **nothing** when spawning the Step 8E wrapper (its body loads `.agents/reviewer.md`); persona content only in the fallback sub-prompt path
   - the **git diff, delivered by size**: a diff of ≤ 300 lines stays inline. Above 300 lines, the Leader writes the diff it extracted to a file in the session scratchpad, outside the working tree, and the brief names the path with the instruction to `Read` it; the wrapper-restricted Reviewer keeps `Read` (only `Bash` is withheld), so the file resolves. A **non-host** Reviewer keeps the inline diff at any size — the same standing exception Step 2.2 already names for non-host workers
   - **pointers** to the relevant sections of `requirements.md`, `design.md`, `trd.md`, and `docs/ux-ui/design.md`, each with its path, heading and current line range. A range says where to start and never limits the audit: the Reviewer keeps `Read`/`Grep`/`Glob` to go further
   - the Implementer's verification evidence (copied — transient worker output, it lives in no file), with the re-run's result beside it
   - **skipped dependencies**: each task this one depends on that closed as `REVIEW_SKIPPED`, named with its files
   - **execute-time spec edits:** when the Leader made any since the previous PASS, read `software-architect/references/execute-exceptions.md`, section *Edits*. Each edited section is a named conformance check in this brief and the next one; an edit that changes an approved requirement's meaning is a Pivot.

**Review lens modes (4R):** the Reviewer audits spec conformance (the gate) plus four advisory lenses — **readability, reliability, resilience, risk** — per `.agents/reviewer.md`. The mode is selected by the task's effort dial; there is no separate configuration:

| Mode | When | Mechanics |
|------|------|-----------|
| **Lens checklist** (default) | Effort `low` / `medium` / `high` | The single Reviewer sweeps all four lenses; non-spec-violation findings return in an `ADVISORY` block. **Spec conformance remains the only PASS/FAIL gate** |
| **Parallel lens reviewers** | Effort `xhigh` / `max`, or the task touches security, migrations, or data-loss surfaces | Spawn 2–4 lens-scoped Reviewers in parallel (each gets the same diff + one named lens + baseline spec conformance). Any lens may FAIL; the Leader adjudicates whether a lens FAIL is in-scope for the task **before** consuming a rework attempt |

`ADVISORY` findings are recorded in `execution.md` with the task's entry and never trigger rework — the 3-attempt ceiling binds to spec conformance only.

The Reviewer is read-only. Its returned message is a **report contract**: the first line is `STATUS:` — nothing before it — followed by the summary, then the issues list, then `ADVISORY`; the whole message stays under **~600 words**. Issues beyond the ceiling go to a file in the session scratchpad that the Leader reads by path, with the count stated on the summary line (e.g. `ISSUES: 5 — 3 inline, 2 in <path>`); the *Structured Feedback* rule (2.4, below) then relays the report **and** the overflow file verbatim to the next Implementer. The `STATUS:` line reads one of:

- **`STATUS: PASS`** + a 1–2 sentence summary (+ optional `ADVISORY` block with 4R lens findings)
- **`STATUS: FAIL`** + a structured list of issues, each containing:
  1. **Discovered Issue** — what is incorrect or missing
  2. **Violated Rule** — the specific spec document and section violated
  3. **Remediation Suggestion** — what the Implementer must change
- **`STATUS: FATAL_FAIL`** — Used ONLY if the Reviewer detects a critical architectural violation, a broken fundamental design token, or a completely unviable approach that cannot be fixed by simple iteration. This triggers an immediate abort of the rework loop (Fail-Fast) to save tokens.

#### 2.4 — Loop Guardrails

- **Maximum Retries:** A hard ceiling of **3 rework attempts** per task. **Accounting rule** (Step 2 preamble, *Runtime-failure fallback*): an attempt is consumed by a Reviewer `FAIL` or an Implementer-reported verification failure, and by nothing else — a runtime event recovered per the *Events* ladder never touches this ceiling.
- **Effort Ceiling:** when a rework retry finds the Implementer already at `xhigh` on T2, read `software-architect/references/execute-exceptions.md`, section *Ceiling*. Never use a Reviewer weaker than the Implementer or on the same model.
- **Evidence Re-Run Never Waived:** the non-author re-run defined in *Review intensity* (Step 2.3) runs on every task, whatever the mode, category, or approval setting — a `MISMATCH` is an **implicit FAIL**, consuming a rework attempt exactly as an Implementer-reported verification failure does. No Reviewer is spawned before the *Pre-review gate* (Step 2.3) allows it.
- **Advisory Never Gates:** `ADVISORY` (4R lens) findings are recorded in `execution.md` but never count as FAIL issues, never trigger rework, and never consume attempts. If an advisory finding is serious enough to block, the Reviewer must restate it as a spec-violation FAIL issue (or the Leader escalates it to the user as a potential spec gap via the Pivot Protocol).
- **Advisory Never Becomes A Task:** an advisory is **recorded and dies there**. You may not mint a new task in this spec from one, and you may not widen an existing task to absorb it. The rule above stops advisories from *gating*; this one stops them from *growing the spec* — the other direction, and the one that does the real damage. **A task not in the approved `tasks.md` is scope the user never approved**, and it arrives with none of the review the approved tasks got: no requirement backing it, no design decision, no budget line. The only route from advisory to new work is out of this spec: record it, finish what was approved, and let the user decide whether it earns a proposal. When an advisory genuinely cannot wait, that is a **spec gap** — escalate via the Pivot Protocol and let the user reopen the spec, which re-runs the budget and the approval gate rather than bypassing both.
- **Wind Down Before You Run Out:** a rework loop is up to 3 attempts × (Implementer + Reviewer), plus up to 2 checkpoint respawns per task — six delegated round trips plus up to 2 more, plus adjudication. **Do not open one you cannot see through.** When context runs low, follow *Winding down* in `.agents/leader.md` (already in your context — that section is canonical): finish or park the task in flight (`[~]` + full attempt history, never silently), spend what remains on `execution.md`, and transfer ownership rather than leaving a supervised delegation outstanding — with the user's explicit ask able to lift that default.
- **Budget Tripwire:** `design.md` carries a budget from `/akili-specify` Step 2.4 (expected tasks, authored lines, review rounds, with test, prose and copied lines reported on rows of their own). When the totals pass the thresholds below, **stop and escalate to the user** with the delta and the cause — do not continue on the assumption that finishing is what was wanted; the stop is for scope explosion, not on every excess, and a smaller overrun is logged and the run continues (*Below the tripwire*). Exceeding a budget is information, not failure; the cost of a mis-sized spec is only recoverable while it is still running. A spec with no recorded budget (written before this existed, or `Lite` depth) simply skips this check. The comparison runs at every task's Step 3 finalize — the Leader writes the running totals (tasks, authored lines, review rounds) into that task's `execution.md` entry — so a stop happens at the gate where the totals cross, never at the closing summary (`changes/routing-keyboard-select`: ~850 LOC against a ~520 tripwire, noticed only in §3). No mandate widens pre-approval: an owner brief that says "never stop" or "treat every gate as approved" pre-approves routine gates only. The exceptions in `/akili-propose` Step 1 *Approval Mode* (HALT, Pivot, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive actions, `/akili-quick` escalations, push, PR, merge into a shared branch, tag, release, publish) still stop, and the stop message quotes this sentence. The tripwire is never logged `auto-approved`.
  - **Thresholds:** When a total passes its estimate, a tripwire number is recorded, the budget has one undivided line number, the run stops on the budget, or the user approves an amendment, a pivot or a new estimate, read `software-architect/references/execute-exceptions.md`, section *Budget* (*Formula*, *Below the tripwire*, *At a stop*, *Changes*, *Precedence*, *Older budgets*). A task outside the approved `tasks.md` always stops the run. A spec with a `Profile` row is always checked.
  - **Measure.** Count the added lines from `git diff --numstat <base>`, where `<base>` is the commit before the first task, recorded in the first task's entry, plus every line of the task's new untracked files (`wc -l`): the diff omits them and they are still uncommitted at finalize, so without them a new file counts as 0 at its own task's gate. Files under `docs/specs/` are not counted. Each remaining file goes to the authored, test, prose or copied row of `/akili-specify` Step 2.4; an unclear file counts as authored. The test, prose and copied rows are reported in every entry and never stop the run.
  - **Copied or generated files:** When a file was copied or generated, read `software-architect/references/execute-exceptions.md`, section *Budget*. With no recorded source or generator command it counts as authored.
  - **Review round.** One review round is one attempt of one task that received a Reviewer verdict (`PASS`, `FAIL` or `FATAL_FAIL`). Parallel lens reviewers, or a second Reviewer, on the same attempt count as one round. These add no round: a runtime event and the rung that recovered it, a checkpoint, a continuation, the non-author evidence re-run, a `judgment-day` run, a `/akili-test` run, and a `/akili-validate` run.
- **Fail-Fast (FATAL_FAIL):** If the Reviewer issues a `STATUS: FATAL_FAIL`, immediately HALT the loop, mark the task `[~]`, and trigger the Pivot Protocol. Do not consume remaining rework attempts.
- **Structured Feedback:** On `FAIL`, pass the full Reviewer report unchanged to the next Implementer spawn. Do not paraphrase.
- **Escalation on HALT:** After 3 failed attempts, a third checkpoint (the checkpoint cap), or a FATAL_FAIL, mark the task `[~]`, log the full loop history in `execution.md`, and present the audit trail to the user for guidance.
- **Pivot Detection:** If either the Implementer or the Reviewer surfaces evidence that the spec itself is wrong or unviable (not merely the implementation), stop looping immediately and trigger the Pivot Protocol below — do not consume rework attempts on a broken spec. **A spec tension is the lightest Pivot evidence, not an advisory:** when a Reviewer shows two approved clauses the code cannot both satisfy (a requirement sentence against a design decision, or two requirement clauses), present it at the next gate as a one-line amendment proposal and record the user's answer in the spec document; the amendment carries the stale-task rule of the Pivot Protocol (step 3) in *Pivot*. Never "carry it to the user at closure".

### Step 3: Finalize on PASS

Only after one of the three closing records — a Reviewer `PASS`; the `REVIEW_WAIVED` record, once the Reviewer ladder is exhausted; or the `REVIEW_SKIPPED` record, once **Review intensity** (Step 2.3) is met and no override applies —:

1. Append a structured entry to `execution.md` (see log format below) covering every attempt in this task's loop.
2. Update `tasks.md` from `[ ]` (or `[~]`) to `[x]`.

**Write the evidence before the checkbox — this order is load-bearing:** always write `execution.md` first. Answer a hook block by writing the evidence, never by a workaround. When a `[x]` write is blocked, read `software-architect/references/execute-exceptions.md`, section *Order*.
3. **Git Commit Staging:** Always follow the **AKILI Spec Reference** commit standard. Prefix the commit message with `[SPEC:<spec-path>]` (e.g. `git commit -m "[SPEC:changes/add-remember-me] implement secure cookie storage"`). When writing a PR description for the spec's work, load `cognitive-doc-design` and follow its PR and Review Docs rules: state what to review first, what is intentionally out of scope, and link chained PRs.
4. **Code Traceability:** Add file-level or block-level comment spec references (`// @akili-spec <spec-path>`) in critical or complex codebase additions to assist future audits.
5. **Constitution Impact Check:** When the task created a new module/package, moved a module boundary, or changed a module's public surface, read `software-architect/references/execute-exceptions.md`, section *Impact*, and append its `## Constitution Impact: <Task ID>` block to `execution.md`.

### Step 4: HALT on Rework Limit

If 3 attempts fail in a row, a third checkpoint arrives (the checkpoint cap), or a FATAL_FAIL occurs:

On a HALT, read `software-architect/references/execute-exceptions.md`, section *HALT*, before restoring anything. Mark the task `[~]`, record the HALT, ask the user, and do not advance. Never restore a path that no task entry accounts for.

### Step 5: Continue or Pause

After a task PASSes or HALTs, generate a short, easy-to-understand summary (summary facil de entender de lo que se hizo) of the task result, verification outcome, every checkpoint the task fired, the Reviewer summary, and the next eligible task. Ask whether to continue, pause, or skip the next task.

**LITE spec:** this gate does not apply between its tasks or before the *Close* (*Execute steps*). Every hard stop and a `FAIL` verdict still stop for the user.

**Approval Mode (inherited from the proposal's Document Control):** under `pre-approved`, this continue/pause gate auto-passes after a **PASS** or a `REVIEW_SKIPPED` closure — log `auto-approved (pre-approved mode)` with the task's `execution.md` entry and proceed to the next eligible task. A skip is **routine**, not an exception: the predicate is objective and the skip list was already approved at the tasks gate, so it auto-passes like any other routine progress (DD-6). The mode never carries past an exception: the hard stops of `/akili-propose` Step 1 *Approval Mode* (its closed list) always stop for the user — pre-approval covers routine progress, not the cases whose content nobody could know in advance. An overrun below the tripwire is routine in every mode: the run continues, and this gate's summary shows the totals beside the estimate. A single-answer factual correction follows `/akili-propose` Step 1 *Approval Mode*. A `REVIEW_WAIVED` decision and the Leader-inline ask (Implementer ladder rung 5) are stops for the user too, never auto-passed — both remove or replace the correctness gate, the same class of exception the list above already covers. A `skip-eligible` claim that turns out **not earned** (unlike an unproved `checklist`, which is routine) is a different case again: per Step 2.3, that mismatch is reported at this continue gate even under `pre-approved` — it is not the routine skip this paragraph auto-passes. No mandate widens pre-approval: an owner brief that says "never stop" or "treat every gate as approved" pre-approves routine gates only. The exceptions in `/akili-propose` Step 1 *Approval Mode* (HALT, Pivot, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive actions, `/akili-quick` escalations, push, PR, merge into a shared branch, tag, release, publish) still stop, and the stop message quotes this sentence. A tripwire stop is never logged `auto-approved`. With no proposal, read the `Approval Mode` row in `requirements.md`.

**Unattended Mode (Claude Code + `pre-approved` only):** When the user asks for an unattended run, on any host, Claude Code included, read `software-architect/references/execute-hosts.md`, section *Unattended*. Never use `/goal` under `gated`. Sessions on other hosts run attended.

**Context checkpoint (this gate is the safe boundary inside a spec):** a task just closed and its full state is in `execution.md` + `tasks.md`. If your context is getting heavy, say so in one line with the honest options: **`/compact` now** (keeps the session, trims history — safe here, destructive mid-loop), or **park and reset** (`/clear`, then `/akili-resume` rebuilds from the audit trail). You cannot run either — recommend at this gate. This checkpoint fires even under `pre-approved` mode: it costs one line, not a pause. After the last task closes, name that reset, then the route's next command: `/akili-test`, or what *LITE Profile* names.

---

## Execution Log Format (`execution.md`)

The execution log is created on first run and appended to on subsequent runs. It is the canonical audit trail of the multi-agent loop.

Minimum sections:

1. Document Control
2. Task Execution History
3. Summary when all tasks are complete

Each task entry must record:

- final status (`PASS` / `WAIVED (flag)` / `SKIPPED` / `HALT` / `pivot`)
- date
- task ID and title
- number of Implementer attempts run
- for each attempt: files changed, Implementer verification command + result, Reviewer verdict + summary or full FAIL findings, and a `runtime events: <kind> ×n → <rung>` line naming any runtime events recovered on that attempt and the rung that recovered them. A checkpointed spawn's files enter this `files changed` line exactly as any other spawn's do
- `pre-review gate: <VERIFIED | MISMATCH | NOT GREEN (<check>: <cause>; probe: <result>) | no automated check (<reason>)>`, plus `; spoiled run: <cause>` when one happened — one line per attempt for *Gate* rows 2, 4, 5 and 6
- `checkpoints: <n> (<bound>, …)`, beside `continuations:` — written only when a checkpoint fires this task, naming the bound each one reached
- `spawns: <role> <calls> calls, <tokens> tokens, ended <complete | checkpoint | partial | fail | fatal | died>; …` — one item per spawn, written always. The values are the ones the host reports to the Leader when the worker finishes; when the host reports none, the item reads `not reported by host`, carrying the worker's own counts where its report gives them — the Leader never estimates. The line is information only: it gates nothing, fails nothing, and adds no round to the Budget Tripwire. An entry written before this line existed reads as "not recorded". `ended: partial` is a report carrying `Not Done / Assumptions`; `ended: died` is a runtime event
- any `ADVISORY` (4R lens) findings from the final Reviewer verdict, labeled as advisory
- requirements covered
- decisions made — including any execute-time spec edits (file + section + reason), recorded at the moment each edit is made. A factual correction that makes shipped text differ from `requirements.md` or `design.md` is such an edit: correct that document in the same task commit, with the *Correction Closure* sweep (`/akili-specify`) — a log line alone leaves the spec stating the superseded value
- issues encountered — a worker's lookup note, when its report holds one, is one thing this field holds
- final verification result

A minimal PASS-on-first-attempt entry can be compact; a HALT or rework entry must include the full attempt-by-attempt history.

**`## REVIEW_WAIVED: <Task ID>`** — written by the Leader, before `[x]`, whenever a task closes without a Reviewer `PASS` from an independent context on a different model at the registry's tier:

When a waiver is needed, read `software-architect/references/execute-exceptions.md`, section *Waiver*. Write the record before `[x]`, and only with the user's approval.

**`## REVIEW_SKIPPED: <Task ID>`** — written by the Leader, before `[x]`, whenever a task closes because **Review intensity** (Step 2.3) was met and no override applied — a sibling record beside `REVIEW_WAIVED`, never a flag on it:

| Field | Content |
|---|---|
| predicate evidence | the executed falsifier's command and red output; the deterministic-verification basis; the `Consumers` value; the result of each Done criterion |
| overrides checked | that each override (a)–(g) was evaluated and none applied |
| evidence re-run | `VERIFIED — verification PASS`, the mode (inline or Verifier), and who performed it |
| models | the Implementer's model |

A `REVIEW_SKIPPED` record and a `REVIEW_WAIVED` record are never the same event, and no report, document, or metric presents them as one state: a skip is a gate the predicate proved was **never owed**; a waiver is a gate that **was owed and lost**. The two stay separately greppable and separately counted — counting "tasks without a Reviewer `PASS`" conflates them and answers no real question.

**A task with none of a Reviewer `PASS`, a `REVIEW_WAIVED` record, or a `REVIEW_SKIPPED` record in `execution.md` is not closable.** Step 2.3 item 0 (a `Not Done / Assumptions` gap blocks `[x]` even on PASS) applies to a skip and a waiver identically. An `execution.md` written before these records existed carries neither block — their absence reads as "no skip or waiver recorded", never as an inferred PASS.

---

## Error Handling & Pivot Protocol

- If required AKILI-SPECS files are missing, stop and report what is missing.
- If `.agents/` is missing, stop and direct the user to run `/akili-constitution`. With a `Profile` row, use the installed templates (*LITE Profile*).
- If the design is ambiguous, the Leader asks the user before spawning the Implementer — do not pass an ambiguous task into the loop.
- If verification fails inside the Implementer, the Implementer fixes and re-runs within its persona's bounded self-correction loop; if the bound is reached with the task unfinished, it reports a checkpoint (Step 2.3) instead of looping further, or `STATUS: FATAL_FAIL` if hopelessly stuck. A completion-time report of a verification it could not fix, carrying no `STATUS: CHECKPOINT` line, is an implicit FAIL, and the Leader treats it as such.
- If a task is blocked, report the blocker and move to the next eligible task only if appropriate.
- **Pivot Protocol:** If Implementer or Reviewer discoveries reveal that the approved requirements or design are wrong or technically unviable:
  On a pivot or any user-approved spec amendment, read `software-architect/references/execute-exceptions.md`, section *Pivot*. On a pivot, stop and mark the task `[~]`; it consumes no attempt. Resume only after the user approves.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
