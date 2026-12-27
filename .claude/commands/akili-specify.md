---
name: akili-specify
description: Draft detailed requirements, UI/UX designs, and technical tasks for a proposed feature.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Generate AKILI-SPECS for Module

Generate a clear Spec-Driven Development document set for one bounded module, feature, bugfix, or enhancement inside `docs/specs/`.

The goal is not to create long documents. The goal is to make the intended behavior, design choices, implementation tasks, and verification path easy to review before code is written.

If `proposal.md` already exists for the same spec path, treat it as the approved intent and convert it into full requirements, design, and tasks. If no proposal exists, create the spec directly from the user's request and repository context.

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

Depth and profile differ: the documents, tasks and gate of a LITE spec are set by *LITE Profile*. A Lite-depth spec that fails the LITE gate keeps short documents and the Standard flow, with no `Profile: LITE` row.

### Bug Mode

When the spec is a **bug** — the proposal's Document Control says `Type: Bug`, the spec path is `bugfix/*`, or the user frames it as a defect — specify runs in **Bug Mode** on top of the chosen depth (usually Lite):

- Treat the proposal's **Bug Diagnosis** (confirmed root cause + reproduction) as the source of truth. If no proposal exists, first confirm the root cause with the `systematic-debugging` skill before writing the fix plan — do not specify a fix for a guessed cause. A bug that takes the LITE route is the exception: with no proposal, first run the `/akili-propose` *Bug Track*, with its diagnosis approval, before drafting (*LITE Profile*).
- Frame requirements around the **corrected behavior**, with a scenario that encodes the exact failing case from the reproduction steps.
- **A regression test is mandatory.** At least one task must add a test that reproduces the bug — **red before the fix, green after** — and the requirement's scenario must map to it. This is non-negotiable evidence that the bug is actually fixed and stays fixed.
- Keep the fix scoped to the root cause; do not fold unrelated cleanup into a bugfix.

### Video Mode

When the proposal's Document Control says `Deliverable: video`, specify runs in **Video Mode** on top of the chosen depth. An absent `Deliverable` row means `software`: Video Mode does not apply and nothing below changes. Video Mode is orthogonal to Bug Mode; a spec may be in both.

- Load `video-production` before writing `requirements.md`; its phase map says what each document owns.
- **Copy the `Deliverable: video` row into `requirements.md` Document Control**, beside `Type`. `/akili-test` and `/akili-validate` read `requirements.md`, not the proposal, so this row is how they learn the deliverable.
- **Copy the `Delivery` row** (`render | deferred`) from the proposal into `requirements.md` Document Control, beside `Deliverable`, for the same reason: `/akili-validate` reads it there. An absent row means `render`.
- **Convert the Deliverable Outline.** When the proposal's section 9 is a Deliverable Outline (Step 1.2), its beats feed acceptance criterion 6 and the design's beat table, its assets feed criterion 9 and the evidence plan, and its constraints feed criteria 1–4, 10 and the `Delivery` row.
- Write the video acceptance criteria from `video-production`'s `references/acceptance-criteria.md`: each criterion carries a measurable value or an explicit `n/a - <reason>`, and the defect-class table maps each video defect class to its gate.
- The storyboard beat table lives in `design.md`; its approval at the Phase 2 gate is the storyboard approval. Do not create a separate storyboard document.
- **Bug x video:** when the spec is also in Bug Mode, the regression test is a frame or metadata check at the failing timestamp (snapshot or `ffprobe`, shape in `video-production`'s `references/render-evidence.md`), red before the fix and green after. A unit test of composition source alone does not satisfy the Bug Mode regression requirement.

### LITE Profile

Before drafting anything, with or without a `proposal.md`, read `software-architect/references/size-routing.md` by path, without activating the skill, and apply its *Routes* and *LITE gate*.

Take the first row below that matches. Routes are those of the reference's *Routes* table.

| Case | Action |
|---|---|
| The file cannot be read | Say so and use the Standard flow |
| `requirements.md` already exists without `Profile: LITE` | The spec has started in the Standard flow. Never add the row or lower it to LITE, unless the user asks and the gate passes. If they ask and the gate fails, take the LITE-or-quick stop row below |
| Route 1: the user names LITE or quick, now or in the proposal's `Route` row, and that route's gate fails | Stop, name the failed criterion and let the user decide. If they keep LITE, it is a waiver as *Routes* defines |
| Route 1: the user names Standard, the full loop or LITE, now or in the proposal's `Route` row | Use the named route, without argument. Standard or full loop: Standard flow. LITE: take the Route 3 row, even for a quick-size request |
| Route 2: a quick-size request | Name `/akili-quick <name>` and stop, unless the user wants a spec. Then take the rows below |
| Route 3: the gate passes | LITE is the default: write the `Profile: LITE` row and follow *Documents and approval* |
| Route 4: the gate fails | Standard flow, with no `Profile: LITE` row |

For a LITE spec, *Documents and approval* wins wherever the rest of this command says otherwise: files, document contents, format source when `docs/specs/general-setup/` is missing, gates, judgment-day, scouts, design agents and the mockup offer. Before approval, apply the file's *Escalation*; its *Compatibility* says what an existing `Profile` row means. When the pre-deploy gate applies, apply *Live software* too, with its mechanism check before approval.

### AI Agent Mode

An **AI agent** is software the spec delivers in which a model decides, at runtime, what to say to a person or which action or tool call to take; a fixed script, a rules engine, and AKILI's own command prompts are not one. Item 1 runs on every spec and only records the row. When the spec delivers an agent, specify runs in **AI Agent Mode** on top of the chosen depth: items 2-6 apply only when `AI Agent: yes`. AI Agent Mode is orthogonal to Bug Mode and Video Mode.

1. **Detect and record.** Write `AI Agent: yes` or `AI Agent: no` as a `requirements.md` Document Control row beside `Type`, on every spec, never leaving it absent. When the proposal leaves it unclear, or with no proposal the request does, ask one question and do not guess. This stop holds in every mode, `pre-approved` included: wait for the answer. An absent row means `no`; an unrecognized value is read as `no` and reported as unrecognized at the next gate.
2. **Load** `ai-agent-development` before writing `requirements.md`, reading `references/guardrails.md`, `references/evals.md` and `references/akili-spec-mapping.md`.
3. **`requirements.md`** gains a **Guardrails** section (one `BUT it must NOT` clause per guardrail, each with its own negative case set and zero tolerance, every layer the agent has covered or marked `n/a — <reason>`) and an **Evals** section (offline case sets, thresholds, the regression trigger, and a rubric for any free-generated output).
4. **`design.md`** records the eval seam and an online monitoring plan (metrics, sampling, alert threshold, owner).
5. **`tasks.md`** carries an eval-gate task with the four parts named in `akili-spec-mapping.md` section 3, and every task lists `ai-agent-development` in its skills.
6. **Gates, per phase.** Each gate checks what its phase produces and does not pass an `AI Agent: yes` spec while any of it is missing. The Phase 1 gate checks the `AI Agent` row and the Guardrails and Evals sections in `requirements.md` (items 1 and 3). The Phase 2 gate checks the eval seam and the online monitoring plan in `design.md` (item 4). The Phase 3 gate checks the eval-gate task and `ai-agent-development` on every task in `tasks.md` (item 5).

### Deployed Surface Mode

A **deployed surface** is software, or the configuration that exposes it, that runs in an environment other than a developer's machine. Item 1 runs on every spec and only records the row. Items 2-6 apply only when `Deployed Surface: yes`. The mode is orthogonal to the other modes and to the depth. A `no` spec gains only its row: no other section and no task.

1. **Detect and record.** Write `Deployed Surface: yes` or `Deployed Surface: no — <reason>` as a `requirements.md` Document Control row beside `Type`, on every spec, never leaving it absent. Decide with the *When it applies* rules of `software-architect/references/pre-deploy-gate.md`, read by path. When the proposal leaves it unclear, or with no proposal the request and the repository do, ask one question and do not guess. Under `pre-approved`, with or without a proposal, do not ask: when neither the request nor the repository shows where the software runs, record `yes` and log the assumption in the `LITE gate` row or, in the Standard flow, in the requirements gate row (*LITE gate* in `software-architect/references/size-routing.md`).
2. **Read** that reference before writing `requirements.md`, without activating the skill. If the file is missing, report it at every gate: a missing reference never turns the gate off.
3. **`requirements.md`** carries the applicable controls as requirements; a control that does not apply records `N/A` with its reason.
4. **`design.md`** records the mechanism per control, citing the *Pre-Deploy Baseline* of `docs/infrastructure.md` where it has one. It also records the release step: a deploy that opens production traffic, run after `/akili-validate` (*Traffic* in the reference), or for a LITE spec after the LITE close of `/akili-execute` unless waived (*Live software* in `software-architect/references/size-routing.md`).
5. **`tasks.md`** gives an owning task per control. One requirement, row or task may own several controls, so a Lite or Bug spec stays short. The release step is never a task in `tasks.md`.
6. **Gates, per phase.** Each gate checks what its phase produces and does not pass a `Deployed Surface: yes` spec while any of it is missing. The Phase 1 gate checks the row and the control requirements (items 1 and 3). The Phase 2 gate checks the mechanism per control (item 4). The Phase 3 gate checks the owning tasks (item 5).

### Approval Mode (inherited)

Read `Approval Mode` from the proposal's Document Control (see `/akili-propose`). Under `pre-approved`, each phase's routine approval gate auto-passes and is **logged as `auto-approved (pre-approved mode)`** in the document produced by that phase — the gate is recorded, never silently skipped. The hard stops are the closed list in `/akili-propose` Step 1 *Approval Mode*, and they still stop for the user, as do severe judgment-day findings, a budget that will not fit the depth, and a discovery that invalidates the proposal. A single-answer factual correction follows the same section: it is applied with the *Correction Closure* sweep and logged, not paused. Judgment-day itself always runs — pre-approval skips *pauses*, not *review*. The one exception is a LITE spec (*LITE Profile*): judgment-day does not run, and `design.md` records the skip. A design corrected with **Fix only** (Step 2.5) is never recorded as `JUDGMENT: APPROVED`: `judgment.md` closes with the annotation `fixed, not re-judged` and the fixed finding IDs, and severe findings still stop under `pre-approved`.

With no proposal, read the `Approval Mode` row from the `requirements.md` Document Control. A LITE spec writes it there, and it still applies after an escalation (*LITE Profile*).

### Delegation During an Interactive Phase

When this command delegates work to a subagent (the design agent in Step 2.1, scouts, judgment-day reviewers), two rules apply — both field lessons:

1. **The mode is declared, never implicit.** Every delegation is either **synchronous with its expected duration announced** ("spawning the design agent — typically a few minutes"), or **backgrounded with an explicit return notice** ("running in background; I will report when the draft is ready"). A silent background wait is indistinguishable from a hang, and the user interrupting it is not their mistake — it is the correct reading of what they were shown. If no signal arrives within the announced window, fall back inline and say so.
2. **Runtime failure degrades to inline, never blocks the phase.** If the harness cannot spawn the subagent at all (spawn errors, terminal/pane failures), retry once, then do the work inline and record the fallback in the affected document's Document Control. Specify's delegated roles (designer, scout) are safe to absorb inline — unlike execute's Reviewer, no independence constraint is broken by doing so.

### Step 0: Setup

**Model checkpoint:** This phase runs best on **T1 Architect** for requirements/design **and for the Phase 3 `tasks.md` decomposition** — breaking the design into executable tasks with correct boundaries and dependencies is reasoning, not cheap formatting; a bad decomposition poisons every downstream Implementer (re-check at Phase 3 only to switch to **T6 Multimodal** when visual design is in scope). If the project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) maps that tier to a model different from the current session model, check the direction first — the registry is a floor, not a ceiling: if the session model is the stronger one (e.g. a newer generation than a stale entry), pass silently and flag the registry entry for update instead of recommending a downgrade. Only when the registry model is stronger for this tier, tell the user in one line — e.g. *"Phases 1–3 are T1 — the registry recommends `/model opus`; you are on haiku"* — and offer to switch (`/model …` in Claude Code, the model selector in OpenCode) at the first approval pause. Never block on this; continuing on the current model is always allowed.

**Token Optimization (Prompt Caching):** To maximize prompt caching, always read the constitutional baseline documents FIRST and in the exact same order across all sessions before reading task-specific files.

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
   - A generated mockup under `docs/specs/$SPEC_PATH/mockup/`, `.stitch/designs`, or a `.stitch/DESIGN.md` reference → read those artifacts (screens, HTML, design tokens); use `stitch-design` to interpret `.stitch` artifacts. Mockups generated with the Claude Design MCP (`claude-design`) are read directly from their exported HTML/screenshots.
   - A Visual Reference under `docs/specs/$SPEC_PATH/mockup/opendesign/` → read the saved HTML, assets and screenshots directly; no OpenDesign app or daemon is needed. Derive the design tokens from the `DESIGN.md` saved there, and compare them with `docs/ux-ui/design.md`. With no saved `DESIGN.md`, derive them from the HTML and CSS and compare them the same way. `docs/ux-ui/design.md` stays the authority: record each difference for the design gate, and never merge it silently.
   - Any mockup produced during `/akili-propose` counts as visual design context for the `Design Impact` steps below, exactly like a Figma link.
4. Read nearby or dependent specs under `docs/specs/` that overlap with the requested path.
   - **Non-spec carve-outs.** These directories under `docs/specs/` are never a spec and are never read as one: `archive/`, `general-setup/`, `quick/`, `kaizen/`, `audits/`, `reviews/`, plus any family container — a folder whose only spec file is `family.md`. `general-setup/` is still read as the template source named earlier in this step — as templates, never as a nearby spec.
   - Also read `docs/specs/kaizen-log.md` if it exists — ONLY the `## Active Lessons` table (skip `## Entries`).
5. **Spec family membership:** if `docs/specs/$SPEC_PATH` is listed as a child row in a parent `family.md` (the spec-family manifest — schema defined once in `akili-constitution.md` Step 7 item 4; do not restate it here), read that manifest and let the child's order, `Depends on`, and `Status` inform this spec. **Warn (never block)** when a `Depends on` child's `Status` is not `done`. Do not create sibling spec folders outside the manifest's closed set.
6. Respect the repository's current package layout and naming conventions instead of assuming a fixed stack.
7. **CodeGraph over full reads:** If `.codegraph/` exists, use `codegraph_search` and `codegraph_context` to inspect relevant code paths instead of reading full source files or using generic `grep`/`glob`. This drastically reduces input tokens.
8. **Delegation Thresholds (scout research):** Beyond the constitutional docs above, apply the *Delegation Thresholds* from `.agents/leader.md` to source-code exploration in every Explore step of this command — if answering a design question requires reading **4+ full source files**, spawn a scout/Explore subagent with fresh context and consume its conclusions instead of reading the files inline. CodeGraph lookups (rule 7) do not count toward the threshold. A LITE spec spawns no scout (*LITE Profile*).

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
- When recommending the build order of the split specs, score them with RICE or MoSCoW from the `product-manager-toolkit` skill (AKILI-SPECS Integration section) instead of guessing.
- If the user agrees, this command carries the **same spec-family manifest contract as `/akili-propose`'s Scope Chunking**: before creating any child folder, write `family.md` in the parent folder (schema defined once in `akili-constitution.md` Step 7 item 4 — reference it, do not restate the table) seeded with the agreed order, `Depends on`, `Parallel-safe`, and `Status: pending` for every chunk. The manifest's child set is **closed** — never create a folder without a prior manifest row; a late addition first proposes a manifest edit and gets HITL approval before its folder exists. Then draft a `proposal.md` or jump straight to the split documents (`requirements.md`, `design.md`, `tasks.md`) for each chunk.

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
- **numbers from images are not sources** — a figure transcribed from a screenshot or a pasted table is proposal context; before it enters a requirement, scenario, or design cell, open the page (or run the command) it came from, confirm the column and unit, and pin it — the unit error the screenshot hides is the one no downstream grep can see
- **claims about current behavior cite or mark** — a statement in *System Context & Scope* about how the system behaves today carries its evidence inline: a citation as run, or the marker `UNVERIFIED — confirm at source before relying on it` when nothing here settles it. `requirements.md` holds no table of these claims — at Phase 2 the ones that pass the dependence test become rows of the **Premise Ledger**, whose citation rules, classes, and row shape are defined once in the Step 2.2 *Premise Ledger* block
- separate goals from requirements
- write behavior contracts, not implementation plans
- **Design Impact:** IF the proposal includes any visual design context (Figma, an agent-generated mockup, or a `.stitch/DESIGN.md` reference), ensure UI states (loading, error, empty, success) and responsive behaviors are captured as explicit requirements.
- include concrete scenarios for key requirements using `GIVEN`, `WHEN`, `THEN`, and optional `AND`
- make requirement strength explicit with `SHALL`, `MUST`, `SHOULD`, or `MAY` where useful

**Name the defect classes, then choose the gate against them.** Before settling on verification commands, list the **classes of defect this spec can actually produce**, then state which command catches each one. The failure this prevents is specific and expensive: a gate that passes while the artifact is wrong. An automated check reports green, the Reviewer sees a passing verification, the task advances — and the defect ships or burns rework attempts on a loop that cannot see it.

Visual and rendered output is where this bites hardest. `axe` cannot evaluate contrast over a rasterized image, and no automated checker can tell a *plausible but false* alt text from a true one — both pass every green gate. A spec that produces rendered imagery whose gate is `npm test` + `axe` has **no gate for its dominant defect class**, only a gate for its rarest.

| Situation | What `requirements.md` must say |
|---|---|
| Every defect class has a command that catches it | Nothing extra — the mapping is the gate |
| A class has no automated check | **Say so explicitly** and name the substitute: a human check at the HITL pause, or a phase routed to a model that *can* evaluate it (visual review is **T6 Multimodal** — see the registry's *Cross-host dispatch*, since the strongest column for that tier is often not the session's own host) |
| A class is unmeasurable and unsubstituted | Record it as an accepted risk in the spec. An acknowledged blind spot is recoverable; an unacknowledged one is what consumes rework attempts |
| *Compiler-only defect* | Gate: the project's build/type-check command — needed when the compiler is stricter than the test runner; no substitute needed, it is automated |
| *Layout/geometry defect* | Gate: a rendered measurement in a real browser or component-test harness per Step 3.2's rendered-measurement checklist; when unavailable, the existing substitute — a human check at the HITL pause or a T6 visual review |

**A gate blind to the defect class the spec most often produces is not a gate.** Do not let the presence of *a* verification command stand in for coverage of the defects that matter.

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

If the proposal instead carries a **Deliverable Outline** (`Deliverable: video`, Change track), convert it as Video Mode states: beats become acceptance criterion 6 and the beat table, assets become criterion 9 and the evidence plan, constraints become criteria 1–4 and 10 and the `Delivery` row. The Outline replaces the Delta, so there is no delta to convert.

#### Step 1.3 — Present & Approve

Present a clear summary of the generated requirements on the screen (including the main scenarios, rules, and any explicit negative constraints) so the user can review what was done before deciding.

**LITE spec:** skip this menu and its wait; go on to `design.md`. The single gate is at Step 3.3.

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

**Verify premises while the code is open.** A claim the design will take as given about the existing system is cheapest to check now, in the pass that already has the file open — checking it at Step 2.2, after the decision resting on it is drafted, tests a premise against a design that already reads as its own justification. Record each check as a citation as run and carry it into the **Premise Ledger** the design writes (Step 2.2 — *Premise Ledger* block, which defines what a citation must contain). When exploration is delegated, the scout returns its findings as citations as run, never as a summary the architect would have to re-derive. In **Bug Mode** the proposal's **Blast Radius** results are those citations; when the proposal carries no Blast Radius section, run its four checks — already fixed · live path · siblings · consumers, defined in `/akili-propose` — here, during exploration.

If the feature is architecturally significant (a new module or service, a new integration or data flow, a persistence or communication-topology change, or any stated NFR impact), load `software-architect` and apply its Decision Spine: NFR scenarios with measurable responses, tactics, robust-vs-lite sizing, pattern selection bound to named problems, and ADR-style design decisions. When a design decision overturns an existing TRD ADR, record it as **superseding** (name the old `ADR-NNN`; the archive sync writes the new entry and flips the old one to `superseded`) — never rewrite an accepted ADR in place.

If the work includes meaningful UI/UX impact, load `impeccable-bridge` (lead design skill) and follow its phase map: record the page mode of each screen in scope and the chosen direction in `design.md`, and treat `docs/ux-ui/design.md` as the design source of truth. Next to each screen's page mode, record its environment class (`ENV-*`) with the evidence that decided it, classified per `impeccable-bridge` → `references/design-routing.md` → *Environment classification*. When a new world or a whole new surface is in scope, settle the direction here — including the roll and any locked comp or sketch — and record it in `design.md`, because `/akili-execute` is code-led and builds against it.

- Skill source `vendored` or `user-installed` → Impeccable leads direction (`shape`); `ui-ux-pro-max` is a reference catalog only. Engine states follow the Step 2.1 row of `impeccable-bridge` → *Who does what in each state*.
- Skill source `missing` → the fallback in `impeccable-bridge` → *Fallback (skill source `missing`)*, and the direction is recorded as before.

If the work involves animation (scroll effects, transitions, motion design), route it per `design-routing.md` → *Motion*: Impeccable `animate` owns whether motion exists and its purpose; load `gsap-animation` only when the project uses GSAP or the design records it.

If the design is architecturally significant (the same test as above), load `diagram-design` and fill the `design.md` slots the change alters.

If `Deliverable: video`, load `video-production` and write the storyboard beat table into `design.md` (Video Mode).

Use additional stack skills as needed — prefer the project's `## Skill Map` (in root `AGENTS.md`/`CLAUDE.md`) when it exists. With no Skill Map, apply the stack-detection table: read `software-architect` → `references/stack-detection.md` and apply its rows to the repository's manifests, or, when the repository has no manifest yet (a greenfield project), map the stack the PRD or TRD declares through the same rows. Pick each matched row's skills from the list below, plus the any-stack skills the design calls for. Outcome by input:

- A manifest or a declared stack that matches a row: that row's skills.
- A manifest or a declared stack that matches no row: no packaged skill for it, so the design records `none — project conventions` for that stack and takes its idioms from the project's own code and guides.
- Neither a manifest nor a declared stack: no stack skill; the design records `none — project conventions`.
- A manifest the table could not read (`not read: <path> (<reason>)`): treated as no match, with the not-read line noted in the design.
- Scan evidence never adds a packaged skill the table did not match.
- When `stack-detection.md` is absent, pick from the list below by the design's stack as before and say so once.

With no Skill Map, otherwise pick from:

- `nestjs-feature`
- `nestjs`
- `nestjs-auth`
- `nestjs-data`
- `nestjs-production`
- `nestjs-testing`
- `golang-pro`
- `java-springboot`
- `api-design-principles`
- `error-handling-patterns`
- `aws-serverless`
- `shadcn-ui`
- `tailwind-design-system`
- `vercel-react-best-practices`
- `react-doctor`
- `angular-developer`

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
- tie design sections back to requirements explicitly
- record meaningful trade-offs and rejected alternatives for non-trivial decisions
- call out data, API, security, error-handling, observability, and rollback concerns when relevant
- keep design decisions practical enough that an implementer can act without re-discovery
- **New enumerated values walk their consumers.** When the design adds a value to an existing enumerated type (a status, a kind, a mode, a branch context), the surface table lists every existing step that consumes that type and states what the new value does there — a step written for the old value set is read literally against the new one, and naming only the steps you *add* is the KZ-004 fall-through class applied to a design instead of a scan (three of four Reviewer FAILs in `changes/kaizen-loop-closure`).
- **A rule keyed to a field's states lists every state the field can hold.** When a requirement or design gives a reader one action per state of a cell, status, or field, enumerate the states first — the ones another rule forbids included, because an auditor reads non-conforming input — and give each an action or a stated fall-through.
- **A named mechanism is checked against the moment it must act.** When a requirement names the step, list, or check that delivers an obligation at a gate, open the command text and confirm that step runs before the gate it guards; a mechanism that runs after can only report that the obligation was missed.
- **A design table that restates a requirement's table keeps every cell's obligations.** When the design re-draws a table the requirement holds (states and actions, fields, outcomes), compare each cell with the requirement's cell before approval; a shortened cell still names every obligation of the cell it shortens. Reviewers audit shipped text against the design, so a clause dropped here ships and passes.
- **Clause walk.** Before Step 2.5, compare every error row, flow step, and decision that relaxes another rule with the exact `THEN`, `BUT` or `AND IT MUST` clause of the requirement it implements, and quote that clause beside the row. A row that contradicts its clause is fixed before the gate. The Step 2.5 summary states how many rows were walked and how many were fixed. The Verification Checklist item is a backstop that runs after approval; the walk is not that item.
- **A sentence that covers two role or value sets names each set where it applies.** A trailing qualifier or parenthetical attaches to the clause just before it; when it describes the *other* set, name that set ("the Leader and Reviewer are skipped; only the Implementer and Tester are written"), because Implementers copy design wording verbatim (`changes/antigravity-argon-registry` T5).
- **Premise Ledger.** A **premise** is a statement the design makes about the **existing** system — code, data, environment, contract, or standing rule — that the design takes as given rather than creates. `design.md` carries a **Premise Ledger** section holding one row per premise the design depends on. This block is the single definition of its row shape, classes, triggers, and citation rules; every other surface cites it by name and restates none of it.

  - **Admission — the dependence test.** A claim earns a row only when *if this claim were false, a design decision, a task, or the scope would change*. Yes → row; no → no row. A true statement about the repository whose falsity changes no decision, task, or scope item is trivia and stays out.
  - **Written first.** The Premise Ledger is written **before** the design decisions that build on it. That is an order of work, not a position in the document: a premise discovered while a decision is being written is admitted before that decision is finished, because a decision already written reads as its own justification (a design that named a sibling form as the target "with matching fields" never wrote the row that would have tested which component the URL actually mounts — `changes--kp-report-modal-auto-create`).
  - **Row shape — seven columns.**

    | Column | Content | Absent-value |
    |---|---|---|
    | `#` | `P-n`, stable within the spec | — |
    | Claim | One sentence about the existing system, stated so it can be false | — |
    | Class | One value from the closed set below | — |
    | Citation (as run) | Per the citation rules below | `UNVERIFIED — confirm at source before relying on it` |
    | Verified at | Short commit SHA the citation was run against | `—` when `UNVERIFIED` |
    | If false | The design decision, task, or scope item that changes, with Impact `High` or `Low` | — |
    | Settled by | For `UNVERIFIED` rows: the settling check and its owner | `—` when verified |

    `#`, Claim, Class, and *If false* have no absent value — every row fills them. Impact is `High` when a false premise overturns a design decision, discards a task, or makes the spec unnecessary, and `Low` when a task adjusts and the approach stands.
  - **Two fixed lines open the section:** the **count line** — verified, `UNVERIFIED`, and the `UNVERIFIED` split by Impact — and the **trigger line**, naming which blast-radius triggers fired, or reading `Blast-radius triggers: none apply — <reason>` when none did.
  - **Stated-empty.** A design that names no existing code, data, contract, or rule replaces the table with one line: `Premise Ledger: none — <reason>`. An absent section is never a valid empty state (KZ-004).
  - **Classes — a closed set of seven.**

    | Class | The claim says | Row required when |
    |---|---|---|
    | `location` | Where a behavior lives, or who owns it | the dependence test admits it |
    | `existence` | Something exists, does not exist, or is already fixed | the dependence test admits it |
    | `data-env` | A fact about data, vocabulary, configuration, or an environment | the dependence test admits it |
    | `other` | Any other premise, including a standing project rule the design relies on or must obey | the dependence test admits it |
    | `live-path` | The code the design changes is what the named user action actually reaches | its trigger below fires |
    | `shared-state` | Which siblings share the state or lifecycle the design changes, and what each does with it | its trigger below fires |
    | `consumer` | Who reads the contract the design changes | its trigger below fires |

    `other` is the stated fall-through: a premise the six named classes do not fit is still a row, classed `other` — the set is closed without being brittle (KZ-004). "Secondary source" is not a class; it is what citation rule (d) forbids.
  - **Blast-radius triggers.** The last three classes are required only when their trigger fires. A triggered class with no row is a defect; an untriggered class with no row is correct, and the trigger line is what makes the two distinguishable.

    | Trigger — the design… | Required row | The row must contain |
    |---|---|---|
    | names a user action, or a branch point (a portfolio, an API version, a flag) | `live-path` | the dispatch chain from the entry point to the changed code, naming each branch point and the branch taken; the changed code's own `file:line` proves the code exists, not that the user reaches it (`bugfix--evidence-storage-link-validation` KZ-EVL-1) |
    | changes state, a service, a base class, or a lifecycle hook that more than one component uses, or a condition or signal more than one block or component reads | `shared-state` | every sibling, each with its mechanism at `file:line` — a sibling is any reader of that state, condition, or signal, a conditional block in the same template included; all of them, never a sample, and a count without the list is not a row (`changes--realtime-section-completion`) |
    | changes an exported symbol, a selector or DOM hook, an emitted event, a response shape, or a stored field | `consumer` | every reader found by a search over the whole repository, with the command, pattern, and scope as run — end-to-end suites and suites CI skips included, never a list derived from the files sitting beside the changed component (`changes--sidebar-toggle-consolidation` KZ-STC-1). When the change adds or removes a member of an enumerated set (a packaged skill, a command, a host), the search keys on an existing member's name as well as on the set's count, because a fixture or listing that enumerates the members pins the set without ever stating its size. The search also keys on every phrase the change removes or rewords, and covers hand-written catalogs in plugin, hook, and script code that list the members by name — a count pattern and a member-name grep over docs miss both. |

    When no trigger fires, write the line in full: `Blast-radius triggers: none apply — <reason>`.
  - **Citation rules.** Each rule ships with the reading that falsifies a row claiming to meet it.
    - **(a) As run.** A citation is a `file:line`, or a command with its pattern, its scope, and the hit or count it returned, and it reproduces from the repository root at the row's *Verified at* commit. **Falsifier:** a citation a reader cannot re-run because its scope or its pattern is unstated.
    - **(b) Negative existence.** A "no X exists" claim — no coverage, no consumer, no prior fix, no writer — quotes the command, pattern, and scope **verbatim as run** and includes the concept's known alternate names, because a "verified absent" claim is only as true as its search pattern. **Falsifier:** the row records a pattern other than the one executed (`changes--clear-filters` KZ-changes--clear-filters-1).
    - **(c) Parity.** A "same as the sibling" claim names the sibling's mechanism at `file:line`. **Falsifier:** a parity row whose evidence is a component name, a comment, or a resemblance between two field lists.
    - **(d) Primary source.** A citation points at the code that writes or reads the thing, the definition of the contract, or the route or dispatch table. A UI label, a comment, a component name, a document, another spec's summary, and a person's recollection are **secondary**. A fact stated by a person, **including the user**, is recorded `UNVERIFIED` with `user-stated` in *Settled by* until a primary source confirms it. **Falsifier:** a response field cited to the label the UI paints (`changes--result-indicator-back-link`), a reachability fact written as verified on the strength of the statement that produced it (`bugfix--emerging-result-contributor-catalog`), or a schema cited as proof that the data is written (`changes--my-work-board`).
    - **(e) Run before written.** A citation stating a present-tense reading is executed **before** it is written, never reconstructed afterwards (KZ-changes--leader-brief-contract-2). **Falsifier:** a count in a row that no command run in the session produced.
    - **(f) Runtime-bound.** A `data-env` row about runtime behaviour (an exit code, a signal, an API's rejection) names the runtime and version the citation ran on, and, when the project's CI matrix spans versions of that runtime, is verified on the matrix's newest member too — or the design asserts a version-invariant property instead. **Falsifier:** a row citing one local probe for behaviour the CI matrix exercises on a different major or minor (`changes/routing-keyboard-select` P-5: exit 0 on Node 22.12, `AbortError` on 22.23 — one Pivot).
  - **`UNVERIFIED` is a visible state, never a blank and never an omitted row.** A premise the architect cannot verify keeps its row and carries the row shape's `UNVERIFIED` marker in its citation cell — byte for byte the string `/akili-execute` Step 2.2 clause (c) gives the brief contract, so one grep finds every open fact in a spec folder. A premise about an environment no command in the repository can reach is still a row (`changes--cognito-email-otp-login`). *Settled by* names the **settling check** — the first check able to confirm or refute the claim — and **one owner**: a task ID, `judgment-day`, the HITL pause, or a named person. "To be confirmed" with no owner is not a row.
  - **Hand-off — what leaves the Premise Ledger.** Three cases reach `tasks.md` through fields that already exist; no new task field is added.
    - A `consumer` row is copied into the owning task's existing `Consumers` field, beside the test files Step 3.2's **Consumer Sweep** rule finds. One owner per sweep: that rule owns the test-file sweep, the Premise Ledger owns the design-time readers (other apps, reports, siblings), and the field holds the union.
    - An `UNVERIFIED` row is settled by its owning task **as that task's first step**, before anything is built on it, and the task's Done criteria record the outcome.
    - A premise a check **refutes** goes to the Pivot Protocol (`/akili-execute` — *Error Handling & Pivot Protocol*), never into a quiet edit of the approved design.
    - **All other classes have no hand-off** — they act through their *If false* cell, which is why that cell names a decision, a task, or a scope item rather than a consequence in the abstract.
  - **Every depth, no minimum.** Lite, Standard, and Full carry the same row shape and the same two opening lines. There is no minimum row count — a design writes the rows its dependence test admits and no others.
  - **Bug Mode source of rows.** The proposal's **Blast Radius** results become rows, each cited with the commit it was verified at. When the proposal carries no Blast Radius section — an older proposal, or a bug specified without a proposal — the architect runs those same four checks (already fixed · live path · siblings · consumers, defined in `/akili-propose`) during Step 2.1 and writes the results as rows here.
- **Code Suppression:** DO NOT generate code snippets or implementation examples in `design.md`. Design decisions must remain conceptual to conserve output tokens. The actual code will be written during execution.

#### Step 2.3 — Challenge Reversions

**Every design decision that reverts behavior already delivered gets one cheap challenge before it reaches `tasks.md`.** The Implementer has an auditor; the Reviewer audits its diff on a different model. **The Leader's own design decisions have none** — they go from judgment straight to implementation, and a wrong one is not caught by a FAIL, it is *implemented correctly* and discovered two rework rounds later.

Trigger: a DD that removes, disables, or inverts something the codebase already ships — a blend mode, a fallback, a guard, a cache, a retry, a defaulted prop. Adding is not a reversion; taking away is.

The challenge is deliberately small — **one reviewer, one question: "what does removing this break?"** Not a `judgment-day` panel (that stays the **Review Design** option of Step 2.5 — *Present & Approve* for the design as a whole), not a fan-out. The Delegation Ceiling applies: this is a two-minute pass bought to avoid two rework rounds, and it stops being worth it the moment it grows.

Record the answer next to the DD. If the challenge names a concrete breakage the design does not address, fix the design now — reaching `tasks.md` with it costs an Implementer spawn, a Reviewer spawn, and a rework attempt to learn the same thing.

Skip only in **Lite** depth *and* when the reverted behavior has no test covering it and no visible surface. When in doubt, run it: one question is cheaper than one rework attempt.

#### Step 2.4 — Size Against the Design

**The depth chosen in Phase 0 was a guess made before the design existed. Now it can be checked.** This is the only point in the flow where the estimate is knowable and still free to act on.

State three numbers from the design just written: **expected tasks, expected authored lines, expected review rounds.** Report **test lines, prose lines and copied lines** on a row of their own each. Then compare the three numbers to the declared depth:

| Row | Counts | Stops a run |
|---|---|---|
| Authored lines | Added lines of code, and of rules text that agents execute (commands, personas, skills, templates) | Yes, past the thresholds of the `/akili-execute` *Budget Tripwire* |
| Test lines | Added lines in test files and test fixtures | Never |
| Prose lines | Added lines in documents that people read and agents do not execute (`docs/` pages, README, CHANGELOG) | Never |
| Copied lines | Lines of vendored or copied files, and of files written by a named generator command | Never |

The test, prose and copied rows never trigger a stop. They are reported so a runaway there stays visible. Lines under `docs/specs/` are not counted at all. A file that does not clearly fit the test, prose or copied row counts as authored.

**Copied files.** A copied file that already exists on disk is measured with `wc -l`, never estimated, and never added to the authored row. A file counts as copied or generated only when its source path or generator command is recorded; record it beside the row for a planned file. The `/akili-execute` *Budget Tripwire* defines the same rule for a file that appears during the run.

**Review rounds for rules documents.** When the tasks edit text that other agents execute (personas, commands, templates), estimate two review rounds per task. One round per task plus a shared margin has under-run on such specs. A review round is defined in the `/akili-execute` *Budget Tripwire*.

**A cap set before its content is re-measured here.** When a requirement fixes a numeric cap on an artifact the design has now drafted — bytes of a persona, lines of a file, rows of a table — draft the content plainly and measure it before the design gate; a cap that does not hold is raised or the content is cut here, never met later by compressing obligations away (`changes/subagent-context-budget`: one review round lost to compression, then a Pivot).

| Signal | Action |
|---|---|
| Estimate lands far **below** the depth (e.g. `Standard` chosen, design resolves to one task under ~50 authored lines) | Say so plainly and offer to drop a level — or, for a genuinely cosmetic one-liner, to abandon the spec for `/akili-quick`. `/akili-propose` routes by size *before* the design exists; this is the re-check *after* |
| Estimate lands far **above** the depth | Recommend the higher depth, or splitting the spec. A `Lite` spec that resolves to eight tasks was mis-scoped, not ambitious |
| Estimate matches | Say nothing beyond recording the numbers |

**Video gate multiplier.** When `Deliverable: video`, estimate guard/gate code (check scripts, falsifier harnesses, parity tools) at 2–3× its first estimate and record the factor beside the number in the budget. A `software` spec takes no factor.

Write the three numbers and the three reported rows into `design.md` as a **budget**, one row each for tasks, authored lines, review rounds, test lines, prose lines and copied lines. They are not a cap on quality — they are a **tripwire**: `/akili-execute` compares actuals against them at every task's finalize. It stops and escalates to the user only past the thresholds defined in its *Budget Tripwire*; a smaller overrun is logged as a `budget note:` and the run continues. Exceeding a budget is information, not failure; continuing silently past the thresholds is how a twenty-line change consumes a fourteen-task machinery.

#### Step 2.5 — Present & Approve

Present a clear summary of the generated design on the screen (including the architecture, data models, API endpoints, and main design decisions) so the user can review what was done before deciding. Include the **budget** from Step 2.4 and the outcome of any **reversion challenge** from Step 2.3 — both are decisions the user is entitled to overrule. State the **Clause walk** count line: rows walked and rows fixed. Print the **Premise Ledger**'s count line as written, and every `UNVERIFIED` row in full — claim, Impact, and the *Settled by* owner — since a row that stays inside the document is a row the user cannot correct. When any open row carries `High` Impact, recommend **Review Design** and name the rows that drove the recommendation; the recommendation does not gate the menu, and **Continue** stays available because the user may hold knowledge the repository does not. Under `pre-approved` this adds no stop — judgment-day always runs in that mode, so the Premise Ledger is attacked either way. A LITE spec is the exception: judgment-day does not run, and `design.md` records the skip.

**LITE spec:** skip this menu, the Review Design handling below and the wait; go on to `tasks.md`. The single gate is at Step 3.3.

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
- `Review` — one of `skip-eligible`, `checklist`, `full`, `lenses`, plus a one-line reason; `skip-eligible` names a claim the task must prove at execute time (the *Review intensity* block, `/akili-execute` Step 2.3), never an instruction to skip. A task with no `Review` field defaults to the `checklist` depth band — a depth default, not a guarantee that a review runs. A `tasks.md` that carries no `Review` field at all predates this change: every one of its tasks gets a conformance Reviewer, exactly as today (FR-10)
- done criteria
- relevant skills

Skill inventory should use real, available skills only. Derive each task's required skills from the project's `## Skill Map` (root `AGENTS.md`/`CLAUDE.md`) plus the conditional skills that match the task (`impeccable-bridge` for UI, routed by `impeccable-bridge` → `references/design-routing.md`; `gsap-animation` only where *Motion* there allows it; backend skills routed by `software-architect` → `references/backend-routing.md`).

If `Deliverable: video`, every task of the spec lists `video-production` in its skills (task skill lists are the Leader's defaults at `/akili-execute`).

Task quality rules:

- one task should be small enough to complete and verify in one focused session
- **a task that edits rules text is bounded by what one review can read.** When a task's scope lists more than about eight edit sites, or sites in more than one rules document (a command, a persona, a template), split it per file: each Reviewer reads the changed text whole and stops at the first contradiction it meets, so sites past that point stay unread, and a five-round task costs more than two three-round tasks (`changes/subagent-context-budget` T3: 17 sites in two files, five rounds, three defects present from attempt 1)
- every task must reference the requirements it satisfies
- **coverage closes at scenario and clause granularity, not requirement ID.** A requirement "appearing in a task" is the weakest possible claim: every scenario and every `BUT` / `AND IT MUST` clause of every requirement must be owned by a named task, and the decomposition is not complete until that mapping closes. The failure an ID-keyed table invites is specific: a spec shipped three scenario-level orphans that its requirement-ID traceability table read as covered — and twice, an apparent gap was "cleared" by citing a *different* requirement that was satisfied. **A gap may never be discharged by citing a different requirement**; a clearance must quote the exact clause it claims to cover
- every task must include a concrete verification command or manual check
- **every task must state what *disqualifies* the evidence, not only what satisfies it.** A gate that defines only when to pass **invites passing**: given a criterion for success and none for doubt, an agent that produces *a* number will read it as *the* number. Write the no-pass clause next to the pass clause — *"if the three runs vary by more than the effect you are measuring, the number is not evidence; report the spread instead of committing."* This matters most for **measured** signals (performance, timing, layout metrics, flake-prone suites), where a value can be produced without meaning anything, and it is a different blindness from the defect-class mapping above: that one asks whether the gate can *see* the defect, this one asks whether the gate knows when its own reading is **worthless**. An inconclusive verification is a legitimate outcome and must be reportable as one — never collapsed into a pass because the command exited `0`. A Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one
- **A removal or rename sweep is keyed on the obligation, not on the identifier being removed.** A rule that mandates the thing you are deleting may never name it — *"written to **both** root guides"* survives every `grep` for the filename, and a heading-level inventory cannot see a bullet lost under a heading that survives in both files. Specify the sweep on what the rule *obliges* (the collective plural, `both`, `each`) and at the granularity the loss would occur, then read every hit.
- **A list a requirement ports into another role's persona is re-derived from that role's contract, not copied.** Walk each item against the receiving role's authority and its output contract: drop an item only the source role can take, and when the list is exhaustive ("only"), confirm it still names the role's success terminal.
- **name the input that would make the check fail.** The disqualifier above asks whether a *produced reading* is worthless; this asks the prior question — **could any input make this check report failure at all?** A check chosen from the same frame as the claim cannot falsify it, and reports green forever: a path claim evidenced only in the repo where that path exists by construction; a byte-comparison that normalizes both sides before comparing; an authority cited for a fact it does not contain; a budget reported in the one unit under which it cannot be exceeded. Each passed its own gate and failed the world. So next to each verification, write the concrete input that would produce a FAIL — **if you cannot name one, the check is not evidence, however green it reports**, and the task needs a different check or an explicit gap. Name also the **environment path that could make it pass for the wrong reason** — a global install shadowing the artifact under test, a warm cache, a binary already on PATH — and have the task mask it; a local green that a cold runner cannot reproduce was never evidence

  **Falsifiability** — this rule is necessary and not sufficient: the field shows five ways a named falsifier still certifies a defect, plus the case of gates that measure rendered output:

  1. **Expressible falsifier** — the task names the mutation *and* the fixture row(s) or stub behavior on which correct and mutated readings diverge; a fixture on which the named mutation leaves the reading unchanged is no gate (the `tdd` skill's *inert fixture*; a counting gate whose fixture held one "Other" element let the naive and the cascade count coincide — `changes--toc-center-guard` KZ-2; an attribute selector that silently stopped matching once the fix turned the attribute into a binding read the same on the buggy and the fixed code — `bugfix--other-fields-toc-visibility` KZ-OTV-2). The Done criteria require the falsifier **executed against the post-change code**: revert the change or apply the named mutation and observe the gate go red — a gate that stays green under its own falsifier asserts nothing. A `Falsifier`, a verification count, or an expected outcome that states a **present-tense reading** ("the pre-change file: grep = 1", "1 hit", "→ rung 2") is **run or walked before it is written** — the count names its baseline (pre-existing hits enumerated), and an expected outcome is derived from the text the task will ship, never from the intent behind it.
  2. **Assertion-level red run** — the Done criteria require the test observed failing *on the behavioral assertion*; a red from setup, an unmatched intercept, a timeout, or a synchronous mock that never reaches the timing under test is not a red. When the defect is a timing race, the task requires deferred timing in the test (deferred observables, or the harness's equivalent) so the race is actually exercised — a green under synchronous mocks is not evidence for this class (`bugfix--confirm-submission-title-and-disclaimer` — the pre-fix code never issued the intercepted request, so the red was a timeout, not the assertion; `bugfix--phase-filter-missing-phases-prod` — synchronous mocks resolved during first change detection and hid the race).
  3. **Real-artifact lock** — a presence or opt-in claim is bound to the shipped artifact: a static read of the real file or a rendered measurement of the real element, never a fragment authored in the test (the `tdd` skill's *plumbing test*) or a class or attribute list; visibility near a clipping ancestor is a bounding-rect comparison against that ancestor, because a visibility heuristic checks paintability, not containment (deleting `[scrollHost]` from the real template left 210 fragment tests green — `changes--sp-shell-app-viewport` KZ-3; a 76 %-clipped popover passed `be.visible` — `bugfix--reporting-table-actions-clipped` KZ-RTA-2).
  4. **Compile gate** — when the project's build or type-check is stricter than its test runner, any task that assigns into a typed contract includes the build/type-check command in its Verification, with the falsifier "assign a value of the wrong shape → build red, tests still green" (169/169 green under a runner that erases type-only imports, five Reviewer PASSes, code never compiled — `bugfix--lead-center-full-catalog` KZ-1).
  5. **Consumer Sweep** — when a task extends or changes a shared exported symbol, a DOM hook or selector, or an emitted event, run one grep per changed symbol over the project's test files — unit, component, and E2E, including suites CI skips or a token gates — and list every file that pins it in the task's `Consumers` field; those files are part of the Verification, and "no automated coverage exists" is never asserted without that grep in hand (a sibling suite pinned an exported map's exact key list — `result-framework-reporting--programme-results-created-by-filter` KZ-1; a token-gated E2E suite broke silently — `changes--sidebar-toggle-consolidation` KZ-STC-1). A task that rewords or removes prose greps the test files for each removed phrase as well — a test pinning the old wording fails only after the Reviewer has passed the rewording.
  6. **Rendered-measurement checklist** — *only when a gate asserts size, overflow, visibility, position, or containment of a rendered element*: measure the **baseline** of the pre-existing element before any zero-overflow assertion (a container that is a swipe strip by design already overflows); assert the production **fonts** — text and icon faces — are loaded in the harness, or self-host them; read **geometry** (bounding rects, scroll metrics, computed style), never class presence; use at least **two viewports** that differ on the dimension the gate depends on — a second width including the squeeze band where columns starve, or a second, shorter height that forces the intended scrolling ancestor; state viewport ACs in **effective CSS px** with the host zoom named; check **clip containment** where a scroll boundary is near (`bilateral--ai-processing-feedback` L1 — a zero-overflow gate on a swipe strip cost a Pivot; `changes--aow-identity-column-starvation` KZ-2 — a missing icon font produced a false red).
  7. **Enumeration-wide falsifier** — a negative constraint phrased over a closed set ("on any host, in any mode", "for every column") names a falsifier that runs the mutation on *every* member of that set and in every mode the task text names, never only the packaged or default path: in `changes/model-routing-configurator` FR-3's MUST held for the registry id but not the value the wrapper binds, passed eleven Reviewers and eleven live cases, and fell to one validator probe that placed an id on one host.
  8. **Executed, not predicted** — a falsifier's expected red is observed at baseline and quoted in the task before the tasks gate ("→ `expected 'opus', got 'sonnet'`"), never written as a prediction ("→ goes red", "→ times out"); four predictions in `changes/model-routing-configurator` (T2, T5, T8, T13) were wrong, each caught only because the Implementer executed it and reported the discrepancy. **Greenfield exception:** when the falsifier's target does not exist at specify time, the expected red cannot be observed; write `predicted — greenfield artifact (observed in <task>)` and name the task that creates the artifact. That task's `Red run` field and Done criteria require the red observed and quoted verbatim in its `execution.md` entry before the task closes (`/akili-execute` enforces it, the Reviewer audits the quoted red); a red that differs from the prediction is recorded as the observed value. It never applies to a falsifier whose target exists at specify time.
- **a presence-assertion is not a behavioral proof.** A check that an artifact exists — a CSS class in the markup, a config key, an attribute, a `MUST` clause in a document — proves presence, not effect. A green test has certified a truncation clamp whose classes were all present and whose effect was a no-op, and five `MUST` clauses have sat in a document describing a procedure that could not be executed. When a task's verification is a presence-assertion, the task must record **what that assertion cannot prove** and name the check that proves the behavior itself (a rendered measurement, an executed procedure). And **a property the harness structurally cannot evaluate is not covered**: jsdom cannot measure layout or contrast, and a checker that returns "incomplete" without failing has evaluated nothing — record such properties as explicit gaps or route them to a harness that can (a visual check at a HITL pause, a T6 review, a real browser run). The real-artifact-lock rule in the Falsifiability block names the check that proves the behavior.
- **a walkthrough over the cases its rules cite is an inert fixture.** When a task's gate is a walkthrough or retro-fit of example cases against shipped prose, the task names at least one **held-out** case the text does not cite, and every case is judged against the general sentence with its parenthetical example stripped — a case the reader can find by its citation proves the citation, not the rule.
- tasks should explicitly address the negative constraints (`BUT it must NOT`) and strict validations (`AND IT MUST`) defined in their respective requirement scenarios
- **Bug Mode:** IF this is a bug, one task MUST add a regression test that reproduces the defect (red before the fix, green after) and reference the corrected-behavior requirement. Its verification is that the test fails on current code and passes after the fix.
- **Design Impact:** IF the proposal includes any visual design context (Figma, an agent-generated mockup, or a `.stitch/DESIGN.md` reference), ensure frontend tasks are atomic, focusing on specific UI components, layouts, styling, and states extracted from the design or mockup artifacts.
- tasks should avoid broad instructions like "implement feature" without scoped subtasks
- tasks may be grouped by phase, but dependencies must remain explicit
- **Phase-scoped gates:** when a requirement makes more than one phase gate refuse on missing items, name for each gate only the items that phase produces (Phase 1: requirements content; Phase 2: `design.md`; Phase 3: `tasks.md`) — a gate that checks a later phase's artifact can never pass.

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
- A **PR Strategy Recommendation**: If the estimate exceeds ~400 LOC or the task graph is highly complex, recommend splitting the implementation into multiple Pull Requests and suggest logical boundaries (e.g., "PR 1: Backend/API, PR 2: Frontend UI"). When PRs are chained, note that their descriptions should follow `cognitive-doc-design` review-empathy rules (what to review first, what is out of scope, link previous/next PR).
- The **`skip-eligible` task list**: name every task carrying that `Review` value together with its one-line reason, so the user sees the intended skip list here — not only inside the document — and can reject the classification at this gate before execution starts. State plainly when no task is `skip-eligible`.

**LITE spec:** this is the single gate over `requirements.md`, `design.md` and `tasks.md`; present all three, with what Steps 1.3 and 2.5 would show, and make their checks.

Then explicitly ask the user how to proceed, providing these options:

1. **Continue** (Proceed to the final Verification Checklist)
2. **Adjust** (Refine or change the tasks or PR strategy)
3. **Stop** (Pause the specification process here)
4. **Type something** (Provide custom instructions or feedback)

Wait for the user's response before moving on.

---

## Correction Closure (every Adjust round)

A correction is not applied when the cited site is fixed — it is applied when the superseded value is gone from everywhere it lived. Amendments guided only by a finding's list of sites fail in **both directions**: *forward* (the old value survives at sites the finding did not cite) and *backward* (fixing one document falsifies what other documents asserted by citing it — a class of defect that has cost extra review rounds in the field). On every Adjust round that changes a value, name, count, or behavior claim:

1. **Sweep forward:** grep the superseded value across the whole spec folder and the baseline docs it cites. The correction closes only when every hit is updated or recorded as intentionally kept. The forward sweep greps the superseded concept's paraphrase terms as well as its literal strings — a paraphrase that survives the literal grep is the KZ-006 blindness in sweep form.
2. **Sweep backward:** grep for references *to* the corrected section and re-read what each referrer asserts — a document that cited the old text may now state a falsehood.

This is the same sweep `/akili-archive` mandates for root guides (its factual-claims sweep exists because per-item syncs only fire where a finding points — which is exactly how a stale claim survives). A spec Adjust round earns it for the same reason.

A gate adjustment applied without re-judgment is still a correction: when it adds a forbidden field, a fixed form, or a new constraint, walk every clause that produces or consumes that field (another FR, a task's scope, another adjustment) before the gate closes — two adjustments approved together can contradict each other.

## Verification Checklist

After all three documents are approved, verify:

- [ ] All 3 files exist with non-empty content
- [ ] If `Profile: LITE`: the files match *Documents and approval* in `software-architect/references/size-routing.md` (`LITE gate` row, edge sweep, task count, `Review` value, one gate, judgment-day skip in `design.md`)
- [ ] All documents follow `docs/specs/general-setup/` conventions
- [ ] The chosen depth is appropriate for the risk and size of the work — and was **re-checked against the finished design** (Step 2.4), not left as the Phase 0 guess
- [ ] `design.md` records a **budget** (expected tasks, authored lines and review rounds, with test, prose and copied lines on rows of their own) that `/akili-execute` can trip against
- [ ] The **Clause walk** of Step 2.2 ran before the design gate and its count line was shown at Step 2.5 — a backstop that runs after approval; the walk is not this item
- [ ] Every DD that **reverts already-delivered behavior** carries the outcome of its Step 2.3 challenge
- [ ] `design.md` carries a **Premise Ledger** — the table, or the stated-empty line with its reason; an absent section is not an empty one
- [ ] Every Premise Ledger row carries a citation as run, or the `UNVERIFIED` marker with a named owner in *Settled by*
- [ ] Every blast-radius trigger the design fires has its row, and a design that fires none carries the `Blast-radius triggers: none apply — <reason>` line
- [ ] Every `UNVERIFIED` row is owned by a named task or check — and every `consumer` row also appears in its owning task's `Consumers` field
- [ ] `requirements.md` names the **defect classes this spec can produce** and maps each to the command that catches it — with any class lacking an automated check either substituted (human check at a HITL pause, or a T6 visual review) or recorded as an accepted risk — for a LITE spec, one line naming the class and its command is enough
- [ ] Requirements describe observable behavior, not implementation details
- [ ] Key requirements include Given/When/Then scenarios with strict `BUT` and `AND IT MUST` rules where applicable
- [ ] Every requirement appears in at least one task — **and every scenario and `BUT` / `AND IT MUST` clause within it is owned by a named task** (ID-level presence is not closure; see the coverage rule in Step 3.2)
- [ ] Every task references requirements and design sections
- [ ] Every task has clear done criteria and verification guidance that accounts for the negative scenarios
- [ ] The task dependency graph has no circular dependencies
- [ ] For a bug (Bug Mode): the root cause is reflected in the requirements and at least one task adds a regression test (red before, green after)
- [ ] The spec path matches the repo's chosen taxonomy under `docs/specs/`
- [ ] Only real, available skills are referenced in tasks
- [ ] If `Deliverable: video`: `requirements.md` Document Control carries the `Deliverable` row, the beat table is in `design.md`, and every task lists `video-production`; a proposal `Delivery` row is copied beside it
- [ ] If `AI Agent: yes`: `requirements.md` carries the Guardrails and Evals sections, `design.md` the eval seam and online monitoring plan, `tasks.md` the eval-gate task, every task lists `ai-agent-development`, and no phase gate passed with any of these missing
- [ ] `requirements.md` records `Deployed Surface: yes` or `no — <reason>`; when `yes`, each applicable control has its requirement, its mechanism in `design.md` and an owning task in `tasks.md`
- [ ] Every task carries the four verification fields — Falsifier, Red run, Disqualifier, Consumers — with n/a or none written for the ones that do not apply, never blank; every `Red run` is an observed red quoted in the task, except a `predicted — greenfield artifact (observed in <task>)` entry whose observing task requires the quoted red in `execution.md`
- [ ] Every `skip-eligible` task was named with its reason in the Step 3.3 presentation list — not only inside the document — so the user saw the skip list and could reject the classification before execution started
- [ ] Every gate that asserts size, overflow, visibility, position, or containment satisfies the rendered-measurement checklist in Step 3.2

---

## Review Handoff

When the spec is ready, generate a short, easy-to-understand summary (summary facil de entender de lo que se hizo) that reflects what was done. It must include:

1. Spec path and chosen depth: Lite, Standard, or Full
2. Problem being solved
3. Requirements and key scenarios
4. Important design decisions and risks
5. Task count, estimated LOC (authored, test and prose lines together, as in Step 3.3), and recommended PR strategy (single vs. multiple PRs)
6. Recommended first task
7. Open questions or assumptions that still need user confirmation

If a proposal existed, mention whether the generated spec stayed aligned with it or changed based on implementation discovery.

**Context checkpoint:** the spec documents are now the durable context — `/akili-execute` reloads everything it needs from files, not from this conversation. If this session ran long (heavy exploration, judgment-day rounds, mockups), recommend starting execution in a fresh session: `/clear` in Claude Code, then `/akili-execute <spec-path>` — the handoff costs nothing because nothing execution needs lives only in chat. You can only recommend, not run it; recommend it here, at the boundary, not mid-loop.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
