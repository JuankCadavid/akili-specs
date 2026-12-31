---
name: akili-specify
description: Draft detailed requirements, UI/UX designs, and technical tasks for a proposed feature.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Generate AKILI-SPECS for Module

Generate a clear Spec-Driven Development document set for one bounded module, feature, bugfix, or enhancement inside `docs/specs/`.

Keep the documents short: the intended behavior, design choices, implementation tasks, and verification path must be easy to review before code is written.

If `proposal.md` already exists for the same spec path, treat it as the approved intent and convert it into full requirements, design, and tasks. Otherwise create the spec from the user's request and repository context.

## Usage

```
/akili-specify <spec-path>
```

**Examples:**

- `/akili-specify loan`
- `/akili-specify enhancements/renewals`
- `/akili-specify admin/user-management`

## Arguments

- `$ARGUMENTS` — The first whitespace- or newline-delimited token is the spec path, written `$SPEC_PATH` below; everything after it is context and is never interpolated into a path or a command line.
- `$SPEC_PATH` — Relative path under `docs/specs/` where the spec should live. It may be a flat module name or a nested taxonomy path.

## Output

Create or update these files under `docs/specs/$SPEC_PATH/`:

- `proposal.md` — optional prior intent document created by `/akili-propose`
- `requirements.md` — what behavior must exist and why it matters
- `design.md` — how the behavior will be implemented within the current architecture
- `tasks.md` — small executable tasks linked to requirements and design sections

Use the lightest useful depth:

| Depth | Use For | Documentation Style |
|---|---|---|
| Lite | Small bugfixes, copy updates, narrow UI tweaks | Extreme brevity: 1-2 bullet points for requirements, skip architectural boilerplate, 1 strictly focused task. Output tokens must be minimized. |
| Standard | Normal features and enhancements | Full requirements, scenarios, design decisions, task breakdown |
| Full | Risky, cross-cutting, API, data, auth, or migration work | Include alternatives, rollout, risks, observability, rollback |

Lite mode still requires testable requirements, scenarios, and done criteria.

Depth is not the profile: the documents, tasks and gate of a LITE spec are set by *LITE Profile*.

### Bug Mode

When the spec is a **bug** — the proposal's Document Control says `Type: Bug`, the spec path is `bugfix/*`, or the user frames it as a defect — specify runs in **Bug Mode** on top of the chosen depth (usually Lite).

When the spec is a bug, read `software-architect/references/specify-modes.md`, section *Bug Mode*, before writing `requirements.md`: never specify a fix for a guessed cause, and at least one task adds a regression test, red before the fix and green after.

### Video Mode

When the proposal's Document Control says `Deliverable: video`, specify runs in **Video Mode** on top of the chosen depth. An absent `Deliverable` row means `software`: Video Mode does not apply and nothing below changes. Video Mode is orthogonal to Bug Mode; a spec may be in both.

When `Deliverable: video`, read `software-architect/references/specify-modes.md`, section *Video Mode*, before writing `requirements.md`.

### LITE Profile

Before drafting anything, with or without a `proposal.md`, read `software-architect/references/size-routing.md` by path, without activating the skill. Apply its *Routes*, its *LITE gate* and the first matching row of *Specify cases*. If the file cannot be read, say so and use the Standard flow.

LITE is the default when the gate passes; otherwise write no `Profile: LITE` row. Never lower a spec that started in the Standard flow to LITE, unless the user asks and the gate passes. When the user names LITE or quick and that gate fails, stop, name the failed criterion and let the user decide.

For a LITE spec, *Documents and approval* wins wherever the rest of this command says otherwise: files, document contents, format source when `docs/specs/general-setup/` is missing, gates, judgment-day, scouts, design agents and the mockup offer. Before approval, apply the file's *Escalation*; its *Compatibility* says what an existing `Profile` row means. When the pre-deploy gate applies, apply *Live software* too, with its mechanism check before approval.

### AI Agent Mode

An **AI agent** is software the spec delivers in which a model decides, at runtime, what to say to a person or which action or tool call to take; a fixed script, a rules engine, and AKILI's own command prompts are not one. Item 1 runs on every spec and only records the row. When the spec delivers an agent, specify runs in **AI Agent Mode** on top of the chosen depth: items 2-6 apply only when `AI Agent: yes`. AI Agent Mode is orthogonal to Bug Mode and Video Mode.

1. **Detect and record.** Write `AI Agent: yes` or `AI Agent: no` as a `requirements.md` Document Control row beside `Type`, on every spec, never leaving it absent. When the proposal leaves it unclear, or with no proposal the request does, ask one question and do not guess. This stop holds in every mode, `pre-approved` included: wait for the answer. An absent row means `no`; an unrecognized value is read as `no` and reported as unrecognized at the next gate.

When `AI Agent: yes`, read `software-architect/references/specify-modes.md`, section *AI Agent Mode*, before writing `requirements.md`. Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces.

### Deployed Surface Mode

A **deployed surface** is software, or the configuration that exposes it, that runs in an environment other than a developer's machine. Item 1 runs on every spec and only records the row. Items 2-6 apply only when `Deployed Surface: yes`. The mode is orthogonal to the other modes and to the depth. A `no` spec gains only its row: no other section and no task.

1. **Detect and record.** Write `Deployed Surface: yes` or `Deployed Surface: no — <reason>` as a `requirements.md` Document Control row beside `Type`, on every spec, never leaving it absent. Decide with the *When it applies* rules of `software-architect/references/pre-deploy-gate.md`, read by path. When the proposal leaves it unclear, or with no proposal the request and the repository do, ask one question and do not guess. Under `pre-approved`, with or without a proposal, do not ask: when neither the request nor the repository shows where the software runs, record `yes` and log the assumption in the `LITE gate` row or, in the Standard flow, in the requirements gate row (*LITE gate* in `software-architect/references/size-routing.md`).

When `Deployed Surface: yes`, read `software-architect/references/specify-modes.md`, section *Deployed Surface Mode*, before writing `requirements.md`. Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces.

### Approval Mode (inherited)

Read `Approval Mode` from the proposal's Document Control (see `/akili-propose`). Under `pre-approved`, each phase's routine approval gate auto-passes and is **logged as `auto-approved (pre-approved mode)`** in the document produced by that phase — the gate is recorded, never silently skipped. The hard stops are the closed list in `/akili-propose` Step 1 *Approval Mode*, and they still stop for the user, as do severe judgment-day findings, a budget that will not fit the depth, and a discovery that invalidates the proposal. A single-answer factual correction follows the same section: it is applied with the *Correction Closure* sweep and logged, not paused. Judgment-day itself always runs — pre-approval skips *pauses*, not *review*. The one exception is a LITE spec (*LITE Profile*): judgment-day does not run, and `design.md` records the skip. A design corrected with **Fix only** (Step 2.5) is never recorded as `JUDGMENT: APPROVED`: `judgment.md` closes with the annotation `fixed, not re-judged` and the fixed finding IDs, and severe findings still stop under `pre-approved`.

With no proposal, read the `Approval Mode` row from the `requirements.md` Document Control. It still applies after an escalation.

### Delegation During an Interactive Phase

When this command delegates work to a subagent (the design agent in Step 2.1, scouts, judgment-day reviewers), two rules apply:

1. **The mode is declared, never implicit.** Every delegation is either **synchronous with its expected duration announced**, or **backgrounded with an explicit return notice**. If no signal arrives within the announced window, fall back inline and say so.
2. **Runtime failure degrades to inline, never blocks the phase.** If the harness cannot spawn the subagent at all (spawn errors, terminal/pane failures), retry once, then do the work inline and record the fallback in the affected document's Document Control. This holds for specify's delegated roles (designer, scout), never for execute's Reviewer.

**Reference files.** Some rules of this command live in three files in `software-architect/references/`: `specify-modes.md`, `specify-premise-ledger.md` and `specify-verification.md`. Read the named section when its trigger fires, or earlier when another step cites its rules. A session that enters at a later phase, or resumes a task, first reads every section whose trigger has already passed and that applies to this spec. If one of these three files cannot be read, stop that path, name the file and `akili update`, and do not continue from memory. Any other file in that folder keeps the missing-file rule stated where it is cited.

### Step 0: Setup

**Model checkpoint:** This phase runs best on **T1 Architect** for requirements, design **and the Phase 3 `tasks.md` decomposition** (re-check at Phase 3 only to switch to **T6 Multimodal** when visual design is in scope). The project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) is a floor, not a ceiling: if the session model is the stronger one, pass silently and flag the stale registry entry for update. Only when the registry's model for this tier is stronger, tell the user in one line and offer to switch at the first approval pause (`/model` in Claude Code, Codex and the Cursor CLI; the model selector on other hosts). Never block on this or add a pause for it.

**Token Optimization (Prompt Caching):** Always read the constitutional baseline documents FIRST, in the exact same order across all sessions, before task-specific files. Load the rest by `software-architect/references/context-loading.md`, sections *Rules*, *Specify* and, for UI work, *Impeccable*, read once now; if missing, continue.

1. Create directory `docs/specs/$SPEC_PATH/` if it does not exist.
2. Read project-level reference context (IN THIS ORDER):
   - Root `CLAUDE.md`
   - `AGENTS.md`
   - `docs/prd.md`
   - `docs/ux-ui/design.md` (legacy fallback: `docs/system-design/design.md`)
   - `docs/trd/trd.md` (legacy fallback: `docs/detailed-design/detailed-design.md`)
   - The constitutional templates in `docs/specs/general-setup/` (`requirements.md`, `design.md`, `task.md`, `family.md`)
   - Package-level `CLAUDE.md` files if they exist
3. Read `docs/specs/$SPEC_PATH/proposal.md` if it exists. If it has a **Visual Reference** section, treat the referenced source as approved visual design context and load it:
   - A Figma URL → use the Figma MCP when available.
   - When the source is a generated mockup (under `docs/specs/$SPEC_PATH/mockup/` or `.stitch/`, from Stitch, Claude Design or OpenDesign), read `software-architect/references/specify-modes.md`, section *Visual Reference*, and load it that way.
   - Any mockup produced during `/akili-propose` counts as visual design context for the `Design Impact` steps below, exactly like a Figma link.
4. Read nearby or dependent specs under `docs/specs/` that overlap with the requested path.
   - **Non-spec carve-outs.** These directories under `docs/specs/` are never a spec and are never read as one: `archive/`, `general-setup/`, `quick/`, `kaizen/`, `audits/`, `reviews/`, plus any family container — a folder whose only spec file is `family.md`. `general-setup/` is still read as the template source named earlier in this step — as templates, never as a nearby spec.
   - Also read `docs/specs/kaizen-log.md` if it exists — ONLY the `## Active Lessons` table (skip `## Entries`).
5. **Spec family membership:** if a parent `family.md` (the spec-family manifest, schema in `akili-constitution.md` Step 7 item 4) lists `docs/specs/$SPEC_PATH` as a child row, read it and let the child's order, `Depends on`, and `Status` inform this spec. **Warn (never block)** when a `Depends on` child's `Status` is not `done`. Do not create sibling spec folders outside the manifest's closed set.
6. Respect the repository's current package layout and naming conventions instead of assuming a fixed stack.
7. **CodeGraph over full reads:** If `.codegraph/` exists, use `codegraph_search` and `codegraph_context` to inspect relevant code paths instead of reading full source files or using generic `grep`/`glob`.
8. **Delegation Thresholds (scout research):** Beyond the constitutional docs above, apply the *Delegation Thresholds* from `.agents/leader.md` in every Explore step of this command: if answering a design question requires reading **4+ full source files**, spawn a scout/Explore subagent with fresh context and use its conclusions instead of reading the files inline. CodeGraph lookups (rule 7) do not count. A LITE spec spawns no scout (*LITE Profile*).

---

### Phase 1: Requirements (`requirements.md`)

**Role:** Product Owner — define what is being built and why.

#### Step 1.1 — Explore & Scope Chunking

Use `brainstorming` and, when helpful, `product-manager-toolkit` to clarify:

- user problem and target actors
- scope boundaries and dependencies
- primary flows and feature areas
- success metrics and constraints

**Scope Chunking:** If the user provides a very large instruction or epic, evaluate if it is too massive for a single spec.
- If it spans multiple distinct modules or features, propose splitting the spec into multiple separate specs.
- When you propose a split, read `software-architect/references/specify-modes.md`, section *Spec Family*, before you order the parts or create any folder.

#### Step 1.2 — Write

Generate `requirements.md` using `docs/specs/general-setup/requirements.md` as the format source. Write every spec document (`requirements.md`, `design.md`, `tasks.md`) following `cognitive-doc-design`: lead with the answer, progressive disclosure, and tables/checklists/scenarios over prose.

Minimum content:

1. Document Control
2. Executive Summary
3. Glossary
4. System Context & Scope
5. Stakeholders / Personas
6. Functional Requirements
7. Non-Functional Requirements
8. Requirement ID Index

Guidelines:

- follow the repo's established requirement ID pattern from `general-setup`
- align with `docs/prd.md`
- align with `proposal.md` when present
- reference existing specs when this work extends another feature
- use measurable, testable language
- **numbers from images are not sources** — before a figure from a screenshot or a pasted table enters a requirement, scenario, or design cell, open the page (or run the command) it came from, confirm the column and unit, and pin it
- **claims about current behavior cite or mark** — a statement in *System Context & Scope* about how the system behaves today carries its evidence inline: a citation as run, or the marker `UNVERIFIED — confirm at source before relying on it`. `requirements.md` holds no table of these claims: at Phase 2 the ones that pass the dependence test become rows of the **Premise Ledger** (Step 2.2)
- **Bounded interaction.** When the work has UI, read `software-architect/references/specify-verification.md`, section *Bounded interaction*, before writing its interaction or focus clauses: each names the cases it covers. Security, access, privacy, data and accessibility clauses stay whole
- separate goals from requirements
- write behavior contracts, not implementation plans
- **Design Impact:** IF the proposal includes any visual design context (Figma, a generated mockup, or a `.stitch/DESIGN.md` reference), capture UI states (loading, error, empty, success) and responsive behaviors as explicit requirements.
- include concrete scenarios for key requirements using `GIVEN`, `WHEN`, `THEN`, and optional `AND`
- make requirement strength explicit with `SHALL`, `MUST`, `SHOULD`, or `MAY` where useful

**Name the defect classes, then choose the gate against them.** Before settling on verification commands, list the **classes of defect this spec can actually produce**, then state which command catches each one.

Visual and rendered output needs its own check: `axe` cannot evaluate contrast over a rasterized image, and no automated checker can tell a *plausible but false* alt text from a true one. A spec that produces rendered imagery whose gate is `npm test` + `axe` has **no gate for its dominant defect class**.

| Situation | What `requirements.md` must say |
|---|---|
| Every defect class has a command that catches it | Nothing extra — the mapping is the gate |
| A class has no automated check | **Say so explicitly** and name the substitute: a human check at the HITL pause, or a phase routed to a model that *can* evaluate it (visual review is **T6 Multimodal** — see the registry's *Cross-host dispatch*, since the strongest column for that tier is often not the session's own host) |
| A class is unmeasurable and unsubstituted | Record it as an accepted risk in the spec. An acknowledged blind spot is recoverable; an unacknowledged one is what consumes rework attempts |
| *Compiler-only defect* | Gate: the project's build/type-check command — needed when the compiler is stricter than the test runner; no substitute needed, it is automated |
| *Layout/geometry defect* | Gate: a rendered measurement in a real browser or component-test harness per Step 3.2's rendered-measurement checklist; when unavailable, the existing substitute — a human check at the HITL pause or a T6 visual review |

**A gate blind to the defect class the spec most often produces is not a gate.**

Recommended requirement shape:

```markdown
### Requirement: Short Behavior Name

The system SHALL provide the observable behavior.

#### Scenario: Main case

- GIVEN the relevant starting state
- WHEN the triggering action happens
- THEN the expected outcome occurs
- AND any required side effect is visible
- BUT it must NOT [explicit constraint or negative path]
- AND IT MUST [explicit validation or boundary condition]
```

Avoid putting internal class names, library choices, or step-by-step implementation details in requirements. Those belong in `design.md` or `tasks.md`.

If `proposal.md` includes a Requirement Delta Preview, convert it into full requirements:

- `ADDED` items become new requirements and scenarios
- `MODIFIED` items become updated behavior descriptions with before/after context
- `REMOVED` items become explicit deprecation or removal requirements with migration notes when relevant

If the proposal instead carries a **Deliverable Outline** (`Deliverable: video`, Change track), convert it as *Video Mode* states. The Outline replaces the Delta, so there is no delta to convert.

#### Step 1.3 — Present & Approve

Present a clear summary of the generated requirements on the screen (including the main scenarios, rules, and any explicit negative constraints).

**LITE spec:** skip this menu and its wait; go on to `design.md`. The single gate is at Step 3.3.

**`pre-approved`:** no menu and no wait; log the gate (*Approval Mode*).

Then explicitly ask the user how to proceed, providing these options:

1. **Continue** (Proceed to Phase 2: `design.md`)
2. **Adjust** (Refine or change the requirements)
3. **Stop** (Pause the specification process here)
4. **Type something** (Provide custom instructions or feedback)

Wait for the user's response before moving on.

---

### Phase 2: Design (`design.md`)

**Role:** System Architect — define how the feature will be built.

#### Step 2.1 — Explore

Use `brainstorming` to explore trade-offs before writing.

**Verify premises while the code is open.** Check each claim the design will take as given about the existing system now, before the decision that rests on it is drafted. Record each check as a citation as run and carry it into the **Premise Ledger** the design writes (Step 2.2). When exploration is delegated, the scout returns its findings as citations as run, never as a summary. In **Bug Mode** the proposal's **Blast Radius** results are those citations; when the proposal carries no Blast Radius section, run its four checks here (already fixed · live path · siblings · consumers, defined in `/akili-propose`).

If the feature is architecturally significant (a new module or service, a new integration or data flow, a persistence or communication-topology change, or any stated NFR impact), load `software-architect` and apply its Decision Spine: NFR scenarios with measurable responses, tactics, robust-vs-lite sizing, pattern selection bound to named problems, and ADR-style design decisions. When a design decision overturns an existing TRD ADR, record it as **superseding** (name the old `ADR-NNN`; the archive sync writes the new entry and flips the old one to `superseded`) — never rewrite an accepted ADR in place.

If the work includes meaningful UI/UX impact, load `impeccable-bridge` (lead design skill) and follow its phase map: record the page mode of each screen in scope and the chosen direction in `design.md`, and treat `docs/ux-ui/design.md` as the design source of truth. Next to each screen's page mode, record its environment class (`ENV-*`) with the evidence that decided it, classified per `impeccable-bridge` → `references/design-routing.md` → *Environment classification*. When a new world or a whole new surface is in scope, settle the direction here — including the roll and any locked comp or sketch — and record it in `design.md`, because `/akili-execute` is code-led and builds against it.

- Skill source `vendored` or `user-installed` → Impeccable leads direction (`shape`); `ui-ux-pro-max` is a reference catalog only. Engine states follow the Step 2.1 row of `impeccable-bridge` → *Who does what in each state*.
- Skill source `missing` → the fallback in `impeccable-bridge` → *Fallback (skill source `missing`)*, and the direction is recorded as before.

If the work involves animation (scroll effects, transitions, motion design), route it per `design-routing.md` → *Motion*: Impeccable `animate` owns whether motion exists and its purpose; load `gsap-animation` only when the project uses GSAP or the design records it.

If the design is architecturally significant (the same test as above), load `diagram-design` and fill the `design.md` slots the change alters.

Use additional stack skills as needed — prefer the project's `## Skill Map` (in root `AGENTS.md`/`CLAUDE.md`) when it exists. When the project has no Skill Map, read `software-architect/references/specify-modes.md`, section *Stack Skills*, and select them as it says.

When the design has backend work, settle each backend decision's lead from `software-architect` → `references/backend-routing.md` (read it by path, whether or not the design is architecturally significant) and record it next to the decision; when that file is absent, proceed as today and say so once.

#### Step 2.2 — Write

Generate `design.md` using `docs/specs/general-setup/design.md` as the format source. Apply relevant Active Lessons from `docs/specs/kaizen-log.md` and cite the lesson ID next to the design decision it shaped.

Minimum content:

1. Document Control
2. Executive Summary
3. Architecture Overview
4. Extended Directory Structure
5. Data Model
6. API Design
7. Backend Module Design
8. Frontend / UX Component Architecture
9. Shared Contracts or Package Extensions
10. Design Decisions
11. Premise Ledger

Guidelines:

- extend existing architecture rather than replacing it
- use current repo paths and package names
- include UI/UX decisions when the feature affects screens, flows, or components
- **Design Impact:** IF the proposal includes any visual design context (Figma, an agent-generated mockup, or a `.stitch/DESIGN.md` reference), break down the visual design into a clear Frontend Component Architecture (e.g., atomic components) and define the necessary Design Tokens (colors, typography). When the source is a generated mockup, derive the tokens from its artifacts (HTML/screens, `.stitch/DESIGN.md`, or the `DESIGN.md` saved with an OpenDesign mockup).
- **Overlapping results in one message area.** A message area is one place on a screen where results are shown or announced. When more than one source can write to one message area, the UI section states how overlapping results combine, what clears them, and what is never dropped (`changes/todo-app` in the 2026-12-27 benchmark: one task, three Reviewer FAILs and a HALT, each attempt fixing one order of events). A background refresh or a late response counts as a source. A list of the messages one by one does not count as that statement. UI with no such area says so in one line: `Shared message areas: none — <reason>`. A design with no UI writes nothing. The rule applies even when the project's design template predates this rule.
- **Interaction cases** (*Bounded interaction*), for UI work that is not LITE: a closed list with concrete results and a floor, or `none — <reason>`
- tie design sections back to requirements explicitly
- record meaningful trade-offs and rejected alternatives for non-trivial decisions
- call out data, API, security, error-handling, observability, and rollback concerns when relevant
- keep design decisions practical enough that an implementer can act without re-discovery
- **New enumerated values walk their consumers.** When the design adds a value to an existing enumerated type (a status, a kind, a mode, a branch context), the surface table lists every existing step that consumes that type and states what the new value does there; naming only the steps you *add* is not enough.
- **A rule keyed to a field's states lists every state the field can hold.** When a requirement or design gives a reader one action per state of a cell, status, or field, enumerate the states first, the ones another rule forbids included, and give each an action or a stated fall-through.
- **A design table that restates a requirement's table keeps every cell's obligations.** When the design re-draws a table the requirement holds (states and actions, fields, outcomes), compare each cell with the requirement's cell before approval; a shortened cell still names every obligation of the cell it shortens.
- **Rules text:** When the spec changes text that other agents execute (a command, a persona, a skill, a template), read `software-architect/references/specify-modes.md`, section *Rules Text*, before writing `design.md`; it also sizes the budget and splits the tasks.
- **Clause walk.** Before Step 2.5, compare every error row, flow step, and decision that relaxes another rule with the exact `THEN`, `BUT` or `AND IT MUST` clause of the requirement it implements, and quote that clause beside the row. A row that contradicts its clause is fixed before the gate. The Step 2.5 summary states how many rows were walked and how many were fixed.
- **A state that waits names its exit.** For each state such as pending, blocked or not cleared, state who acts, where the result is recorded and which later step reads it, and walk one item from entry to exit.
- **A sentence that covers two role or value sets names each set where it applies.** When a trailing qualifier or parenthetical describes the *other* set, name that set ("the Leader and Reviewer are skipped; only the Implementer and Tester are written").
- **Premise Ledger.** A **premise** is a statement the design makes about the **existing** system — code, data, environment, contract, or standing rule — that the design takes as given rather than creates. `design.md` carries a **Premise Ledger** section holding one row per premise the design depends on.

  Read `software-architect/references/specify-premise-ledger.md`, section *Premise Ledger*, at the start of Phase 2, before Step 2.1; the section is mandatory, and an absent one is never an empty state.
- **Code Suppression:** DO NOT generate code snippets or implementation examples in `design.md`. Design decisions must remain conceptual to conserve output tokens.

#### Step 2.3 — Challenge Reversions

**Every design decision that reverts behavior already delivered gets one cheap challenge before it reaches `tasks.md`.**

Trigger: a DD that removes, disables, or inverts something the codebase already ships — a blend mode, a fallback, a guard, a cache, a retry, a defaulted prop. Adding is not a reversion; taking away is.

Skip only in **Lite** depth *and* when the reverted behavior has no test covering it and no visible surface. When in doubt, run it.

When the trigger fires and the skip does not apply, read `software-architect/references/specify-modes.md`, section *Reversion Challenge*, run the challenge, and record its answer next to the DD.

#### Step 2.4 — Size Against the Design

**The depth was chosen before the design existed. Check it now against the design.**

State three numbers from the design just written: **expected tasks, expected authored lines, expected review rounds.** Report **test lines, prose lines and copied lines** on a row of their own each. Then compare the three numbers to the declared depth:

| Row | Counts | Stops a run |
|---|---|---|
| Authored lines | Added lines of code, and of rules text that agents execute (commands, personas, skills, templates) | Yes, past the thresholds of the `/akili-execute` *Budget Tripwire* |
| Test lines | Added lines in test files and test fixtures | Never |
| Prose lines | Added lines in documents that people read and agents do not execute (`docs/` pages, README, CHANGELOG) | Never |
| Copied lines | Lines of vendored or copied files, and of files written by a named generator command | Never |

The test, prose and copied rows never trigger a stop. Lines under `docs/specs/` are not counted at all. A file that does not clearly fit the test, prose or copied row counts as authored.

**Copied files.** A copied file that already exists on disk is measured with `wc -l`, never estimated, and never added to the authored row. A file counts as copied or generated only when its source path or generator command is recorded; record it beside the row for a planned file. The `/akili-execute` *Budget Tripwire* defines the same rule for a file that appears during the run.

**A cap set before its content is re-measured here.** When a requirement fixes a numeric cap on an artifact the design has now drafted — bytes of a persona, lines of a file, rows of a table — draft the content plainly and measure it before the design gate; a cap that does not hold is raised or the content is cut here, never met later by compressing obligations away.

| Signal | Action |
|---|---|
| Estimate lands far **below** the depth (e.g. `Standard` chosen, design resolves to one task under ~50 authored lines) | Say so plainly and offer to drop a level — or, for a genuinely cosmetic one-liner, to abandon the spec for `/akili-quick`. `/akili-propose` routes by size *before* the design exists; this is the re-check *after*. Under `pre-approved`, do not ask or wait: keep the declared depth, record the finding beside the budget and go on (*Approval Mode*) |
| Estimate lands far **above** the depth | Recommend the higher depth, or splitting the spec. A `Lite` spec that resolves to eight tasks was mis-scoped, not ambitious. Under `pre-approved` this is a hard stop too: a budget that will not fit the depth waits for the user (*Approval Mode*) |
| Estimate matches | Say nothing beyond recording the numbers |

Write the three numbers and the three reported rows into `design.md` as a **budget**, one row each for tasks, authored lines, review rounds, test lines, prose lines and copied lines. They are a **tripwire**: `/akili-execute` compares actuals against them at every task's finalize. It stops and escalates to the user only past the thresholds defined in its *Budget Tripwire*; a smaller overrun is logged as a `budget note:` and the run continues.

#### Step 2.5 — Present & Approve

Present a clear summary of the generated design on the screen (including the architecture, data models, API endpoints, and main design decisions). Include the **budget** from Step 2.4 and the outcome of any **reversion challenge** from Step 2.3. State the **Clause walk** count line: rows walked and rows fixed. Print the **Premise Ledger**'s count line as written, and every `UNVERIFIED` row in full: claim, Impact, and the *Settled by* owner. When any open row carries `High` Impact, recommend **Review Design** and name the rows that drove the recommendation; it does not gate the menu, and **Continue** stays available. Under `pre-approved` this adds no stop, because judgment-day always runs in that mode. On a LITE spec it does not run.

**LITE spec:** skip this menu, the Review Design handling below and the wait; go on to `tasks.md`. The single gate is at Step 3.3.

**`pre-approved`, not LITE:** no menu and no wait. Run **Review Design**. Findings that are not severe are fixed as under **Fix only**, or recorded in `judgment.md`, without a menu, then go on; severe findings stop (*Approval Mode*).

Then explicitly ask the user how to proceed, providing these options:

1. **Review Design** (Use the `judgment-day` skill to review the design before moving on)
2. **Continue** (Proceed to Phase 3: `tasks.md`)
3. **Adjust** (Refine or change the design)
4. **Stop** (Pause the specification process here)
5. **Type something** (Provide custom instructions or feedback)

If the user selects **Review Design** and the `judgment-day` judges detect issues that need correction, present the following options to handle the findings:

1. **Fix and Re-judge** (Apply fixes for the findings and run the judgment again)
2. **Fix only** (Apply fixes but do not run the judgment again; `judgment.md` closes with `fixed, not re-judged` and the fixed finding IDs, never `JUDGMENT: APPROVED`)
3. **Continue** (Accept the design as-is and proceed to Phase 3: `tasks.md`)
4. **Stop** (Pause the specification process here)
5. **Type something** (Provide custom instructions or feedback)

Wait for the user's response before moving on.

---

### Phase 3: Tasks (`tasks.md`)

**Role:** Tech Lead — define the implementation plan.

#### Step 3.1 — Explore

Use `brainstorming` to determine sequencing, dependencies, parallelization, and test strategy.

#### Step 3.2 — Write

Generate `tasks.md` using `docs/specs/general-setup/task.md` as the format source.

Each task should include:

- status
- size
- dependencies
- requirements covered
- design references
- scope
- tests
- verification fields — Falsifier, Red run, Disqualifier, Consumers (see the Falsifiability block below; absent values are written as n/a or none, never left blank). For a greenfield artifact only, `Red run` may read `predicted — greenfield artifact (observed in <task>)`, and that task's Done criteria carry the obligation (Falsifiability item 8)
- `Review` — one of `skip-eligible`, `checklist`, `full`, `lenses`, plus a one-line reason. A `skip-eligible` or `checklist` task may close without a Reviewer only when it proves the predicate at execute time (the *Review intensity* block, `/akili-execute` Step 2.3); neither value is an instruction to skip. `full` and `lenses` are always reviewed, and so is a task with no `Review` field, including every task of a `tasks.md` that has none (FR-10)
  - A `skip-eligible` task writes its Disqualifier and every Done criterion as a command and its result; a `checklist` task does so where a command can settle them. A doubt no command settles stays, never reworded, and the task is `checklist` or `full`
- done criteria
- relevant skills

Use real, available skills only. Derive each task's skills from the project's `## Skill Map` (root `AGENTS.md`/`CLAUDE.md`) plus the conditional skills that match the task (`impeccable-bridge` for UI, routed by `impeccable-bridge` → `references/design-routing.md`; `gsap-animation` only where *Motion* there allows it; backend skills routed by `software-architect` → `references/backend-routing.md`).

Task quality rules:

- one task should be small enough to complete and verify in one focused session
- **bundle coupled work.** Setup, entry-point, page-shell or harness work goes in the task of the first slice that needs it. Before joining it or splitting it out, read `software-architect/references/specify-verification.md`, section *Bundling*
- every task must reference the requirements it satisfies
- **coverage closes at scenario and clause granularity, not requirement ID.** Every scenario and every `BUT` / `AND IT MUST` clause of every requirement must be owned by a named task, and the decomposition is not complete until that mapping closes. **A gap may never be discharged by citing a different requirement**; a clearance must quote the exact clause it claims to cover
- every task must include a concrete verification command or manual check
- **every task must state what *disqualifies* the evidence, not only what satisfies it.** Write the no-pass clause next to the pass clause — *"if the three runs vary by more than the effect you are measuring, the number is not evidence; report the spread instead of committing."* It matters most for **measured** signals (performance, timing, layout, flake-prone suites). An inconclusive verification is a legitimate outcome and must be reportable as one, never collapsed into a pass because the command exited `0`. A Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one
- **A removal or rename sweep is keyed on the obligation, not on the identifier being removed.** A rule that mandates the thing you are deleting may never name it (*"written to **both** root guides"*). Specify the sweep on what the rule *obliges* (the collective plural, `both`, `each`) and at the granularity the loss would occur (a bullet, not only a heading), then read every hit.
- **name the input that would make the check fail.** Next to each verification, write the concrete input that would produce a FAIL — **if you cannot name one, the check is not evidence, however green it reports**, and the task needs a different check or an explicit gap. A check chosen from the same frame as the claim cannot falsify it, such as a byte-comparison that normalizes both sides before comparing. Name also the **environment path that could make it pass for the wrong reason** — a global install shadowing the artifact under test, a warm cache, a binary already on PATH — and have the task mask it

  **Falsifiability** — a named falsifier can still certify a defect:

  Read `software-architect/references/specify-verification.md`, section *Falsifiability*, at the start of Step 3.2 (its rules include the *Consumer Sweep*); every check names an input that makes it fail, run before it is claimed.
- **a presence-assertion is not a behavioral proof** (*Falsifiability*): the task records what that assertion cannot prove and names the check that proves the behavior itself; a property the harness cannot evaluate is an explicit gap.
- tasks should explicitly address the negative constraints (`BUT it must NOT`) and strict validations (`AND IT MUST`) defined in their respective requirement scenarios
- **Bug Mode:** IF this is a bug, one task MUST add the regression test and reference the corrected-behavior requirement. Its verification is that the test fails on current code and passes after the fix.
- **Design Impact:** IF the proposal includes visual design context, keep frontend tasks atomic: specific UI components, layouts, styling, and states extracted from the design or mockup artifacts.
- **Checks for a shared message area.** When the design has a message area covered by Step 2.2 *Overlapping results in one message area*, the Verification of the task that builds or changes the area lists automated checks for: each pair of sources that can overlap, in both arrival orders; the same result twice; a message whose text contains another message's text; and what clears the area. One result is held back so that the overlap is real. Sources on one code path may share a check, and the task says which. A check the project cannot automate is listed as a manual step with the reason. None of these checks is left for a later task or for the Reviewer to find.
- **UI checks follow the list** (*Bounded interaction*): each core flow and listed case once; no generated combinations beyond a closed set the spec names.
- tasks should avoid broad instructions like "implement feature" without scoped subtasks
- tasks may be grouped by phase, but dependencies must remain explicit

Preferred backend skill rule:

- every backend task's Scope carries a `Backend route:` line (form in `backend-routing.md` → *Backend route line*)
- its skills list names exactly the routed backend skills that line names; other skills are unaffected
- `test-first` appears on the line only when the task lists `tdd`; specify only recommends `tdd`, the Leader's final assignment decides, and the Leader adding or dropping `tdd` is a deviation record in `execution.md`
- stack support comes from the project's `## Skill Map`; when it has none for the stack, the line says `none — project conventions`

Preferred UI/UX skill rule:

- every UI task's Scope carries a `Design route:` line (form in `design-routing.md` → *Design route line*), and its Done criteria carry that section's evidence sentence
- a web UI task's `Design route:` line carries the `platform` field (values and the not-web form in `design-routing.md` → *Design route line*); `modern-web-guidance` is never added to a task's skills list, and a spec with no web UI task is unchanged in behavior (no MWG gate, load or install route)
- its skills list `impeccable-bridge` plus the project's `## Skill Map` stack skills (the implementation layer, per `design-routing.md`)
- add `ui-ux-pro-max` only when the task needs catalog options (palette, font pairing, style by industry)
- at `ENV-0` (Impeccable skill source `missing`) the lead is `frontend-design`, per `impeccable-bridge` → *Who does what in each state*; `stitch-design` remains the mockup fallback
- an OpenDesign mockup and its `DESIGN.md` under `mockup/opendesign/` are respected as the visual input when present

#### Step 3.3 — Present & Approve

Present a clear summary of the generated tasks on the screen, including:
- A high-level list of the tasks to be implemented so the user understands the plan without reading the full document.
- An **Estimated Lines of Code (LOC)** output for the entire spec, counting authored, test and prose lines together, because that is what a PR reviewer reads.
- A **PR Strategy Recommendation**: If the estimate exceeds ~400 LOC or the task graph is highly complex, recommend splitting the implementation into multiple Pull Requests and suggest logical boundaries. When PRs are chained, note that their descriptions should follow `cognitive-doc-design` review-empathy rules (what to review first, what is out of scope, link previous/next PR).
- The **`skip-eligible` and `checklist` task list**: these may close without a Reviewer. Name every task carrying either `Review` value together with its one-line reason, so the user can reject the classification at this gate before execution starts. State plainly when no task carries either value.

**LITE spec:** this is the single gate over `requirements.md`, `design.md` and `tasks.md`; present all three, with what Steps 1.3 and 2.5 would show, and make their checks.

**`pre-approved`:** no menu and no wait; log the gate and go on to the Verification Checklist (*Approval Mode*).

Then explicitly ask the user how to proceed, providing these options:

1. **Continue** (Proceed to the final Verification Checklist)
2. **Adjust** (Refine or change the tasks or PR strategy)
3. **Stop** (Pause the specification process here)
4. **Type something** (Provide custom instructions or feedback)

Wait for the user's response before moving on.

---

## Correction Closure (every Adjust round)

A correction is applied only when the superseded value is gone from everywhere it lived, not when the cited site is fixed. On every Adjust round that changes a value, name, count, or behavior claim:

1. **Sweep forward:** grep the superseded value, its literal strings and the paraphrase terms of the concept, across the whole spec folder and the baseline docs it cites. The correction closes only when every hit is updated or recorded as intentionally kept.
2. **Sweep backward:** grep for references *to* the corrected section and re-read what each referrer asserts, and correct any that now states a falsehood.

A gate adjustment applied without re-judgment is still a correction: when it adds a forbidden field, a fixed form, or a new constraint, walk every clause that produces or consumes that field (another FR, a task's scope, another adjustment) before the gate closes.

## Verification Checklist

After all three documents are approved, verify:

- [ ] All 3 files exist with non-empty content
- [ ] If `Profile: LITE`: the files match *Documents and approval* in `software-architect/references/size-routing.md`
- [ ] All documents follow `docs/specs/general-setup/` conventions
- [ ] The depth was **re-checked against the finished design** (Step 2.4) and fits its risk and size
- [ ] `design.md` records a **budget** (expected tasks, authored lines and review rounds, with test, prose and copied lines on rows of their own) that `/akili-execute` can trip against
- [ ] The **Clause walk** ran before the design gate and Step 2.5 showed its count line — a backstop that runs after approval; the walk is not this item
- [ ] Every DD that **reverts already-delivered behavior** carries its Step 2.3 outcome
- [ ] `design.md` carries a **Premise Ledger**: the table, or the stated-empty line with its reason
- [ ] Every Premise Ledger row carries a citation as run, or the `UNVERIFIED` marker with a named owner in *Settled by*
- [ ] Every blast-radius trigger that fires has its row; when none fires, the `Blast-radius triggers: none apply — <reason>` line is there
- [ ] Every `UNVERIFIED` row is owned by a named task or check, and every `consumer` row is also in its task's `Consumers` field
- [ ] `requirements.md` names the **defect classes this spec can produce** and maps each to the command that catches it, a substitute (human check at a HITL pause, or a T6 visual review) or an accepted risk — one line each is enough for a LITE spec
- [ ] Requirements describe observable behavior, not implementation details
- [ ] Key requirements include Given/When/Then scenarios with strict `BUT` and `AND IT MUST` rules where applicable
- [ ] Every requirement appears in at least one task, **and every scenario and `BUT` / `AND IT MUST` clause within it is owned by a named task**
- [ ] Every task references requirements and design sections
- [ ] Every task has clear done criteria and verification guidance that accounts for the negative scenarios
- [ ] Each shared message area states how overlapping results behave (or UI with none carries `Shared message areas: none — <reason>`), and its task lists the Step 3.2 checks in its Verification
- [ ] The task dependency graph has no circular dependencies
- [ ] For a bug: the requirements reflect the root cause and one task adds the regression test (red before, green after)
- [ ] The spec path matches the repo's chosen taxonomy under `docs/specs/`
- [ ] Only real, available skills are referenced in tasks
- [ ] If `Deliverable: video`: `requirements.md` Document Control carries the `Deliverable` row, the beat table is in `design.md`, and every task lists `video-production`; a proposal `Delivery` row is copied beside it
- [ ] If `AI Agent: yes`: `requirements.md` carries the Guardrails and Evals sections, `design.md` the eval seam and online monitoring plan, `tasks.md` the eval-gate task, every task lists `ai-agent-development`, and no phase gate passed with any of these missing
- [ ] `requirements.md` records `Deployed Surface: yes` or `no — <reason>`; when `yes`, each applicable control has its requirement, its mechanism in `design.md` and an owning task in `tasks.md`
- [ ] Every task carries the four verification fields, n/a or none where one does not apply, never blank; every `Red run` is an observed red quoted in the task, except a `predicted — greenfield artifact (observed in <task>)` entry whose observing task requires the quoted red in `execution.md`
- [ ] Every `skip-eligible` and `checklist` task was named with its reason in the Step 3.3 presentation list
- [ ] Every gate that asserts size, overflow, visibility, position, or containment satisfies the rendered-measurement checklist in Step 3.2

---

## Review Handoff

When the spec is ready, generate a short, easy-to-understand summary that reflects what was done. It must include:

1. Spec path and chosen depth: Lite, Standard, or Full
2. Problem being solved
3. Requirements and key scenarios
4. Important design decisions and risks
5. Task count, estimated LOC (authored, test and prose lines together, as in Step 3.3), and recommended PR strategy (single vs. multiple PRs)
6. Recommended first task
7. Open questions or assumptions that still need user confirmation

If a proposal existed, mention whether the generated spec stayed aligned with it or changed based on implementation discovery.

**Context checkpoint:** `/akili-execute` reloads everything it needs from the spec files, not from this conversation. If this session ran long (heavy exploration, judgment-day rounds, mockups), recommend starting execution in a fresh session: `/clear` in Claude Code, then `/akili-execute <spec-path>`. You can only recommend, not run it; recommend it here, at the boundary, not mid-loop.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
