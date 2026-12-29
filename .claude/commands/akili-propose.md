---
name: akili-propose
description: Propose new features or changes by initiating a new detailed technical spec process.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Propose AKILI-SPECS Change

Create a lightweight proposal for one bounded change before generating full AKILI-SPECS documents.

The proposal is the reviewable intent layer. It should help the user decide whether the change is worth specifying before time is spent on requirements, design, tasks, or implementation.

> **Recommended model tier:** T1 Architect (deep reasoning, architecture, trade-offs). Ensure you are using the strongest reasoning model available for this phase.

## Usage

```
/akili-propose <slug-or-path> [free-text context]
```

**Examples:**

- `/akili-propose add-remember-me`
- `/akili-propose bugfix/login-redirect`
- `/akili-propose enhancements/renewals`
- `/akili-propose ui-aesthetic-refresh quiero renovar la estética de todos los componentes con un look premium…`

## Arguments

- `$ARGUMENTS` - A change name or a relative path under `docs/specs/`, optionally followed by free-text context.

Path resolution:

- If the first token contains `/`, treat it as the literal spec path.
- If the first token is a bare kebab-case name, use `changes/<name>` as the spec path — unless the brief mandates a literal path for that bare slug (e.g. `docs/specs/<slug>/`): the mandated path wins, and Document Control records `Spec Path: <path> — literal path mandated by the brief`.
- **If `$ARGUMENTS` does not look like a slug or path at all** — it reads as a sentence or a paragraph of intent — **never interpolate it into the spec path.** Derive a kebab-case slug of at most 4 words from the core intent, resolve the path from that, and record the derivation in Document Control (`Slug: ui-aesthetic-refresh — derived from free-text argument`). The full text becomes proposal context, not a directory name. A rendered path like `changes/<60-word-paragraph>` is always a parsing failure, never something to present to the user.

Examples:

| Input | Spec Path | Proposal Path |
|---|---|---|
| `add-remember-me` | `changes/add-remember-me` | `docs/specs/changes/add-remember-me/proposal.md` |
| `bugfix/login-redirect` | `bugfix/login-redirect` | `docs/specs/bugfix/login-redirect/proposal.md` |

## Output

Create or update:

```text
docs/specs/$SPEC_PATH/proposal.md
```

Do not create `requirements.md`, `design.md`, or `tasks.md` in this command unless the user explicitly asks. Those belong to `/akili-specify`.

## Behavior

### Step 0: Resolve Path And Load Context

**Model checkpoint:** This phase runs best on **T1 Architect** (deep reasoning). If the project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) maps that tier to a model different from the current session model, check the direction first — the registry is a floor, not a ceiling: if the session model is the stronger one (e.g. a newer generation than a stale entry), pass silently and flag the registry entry for update instead of recommending a downgrade. Only when the registry model is stronger for this tier, tell the user in one line — e.g. *"This phase is T1 — the registry recommends `/model opus`; you are on sonnet"* — and offer to switch (`/model …` in Claude Code, the model selector in OpenCode) at the first approval pause. Never block on this; continuing on the current model is always allowed.

**Token Optimization (Prompt Caching):** To maximize prompt caching, always read the constitutional baseline documents FIRST and in the exact same order across all sessions before reading task-specific files.

1. Resolve `$SPEC_PATH` using the path rules above.
2. Create `docs/specs/$SPEC_PATH/` if it does not exist.
3. Read project-level context when available (IN THIS ORDER):
   - root `CLAUDE.md`
   - `AGENTS.md`
   - `docs/prd.md`
   - `docs/ux-ui/design.md` (legacy fallback: `docs/system-design/design.md`)
   - `docs/trd/trd.md` (legacy fallback: `docs/detailed-design/detailed-design.md`)
   - `docs/specs/general-setup/`
   - package-level `CLAUDE.md` files
4. Read nearby or related specs under `docs/specs/`.
   - **Non-spec carve-outs.** These directories under `docs/specs/` are never a spec and are never read as one: `archive/`, `general-setup/`, `quick/`, `kaizen/`, `audits/`, `reviews/`, plus any family container — a folder whose only spec file is `family.md`. `general-setup/` is still read as the template source named earlier in this step — as templates, never as a related spec.
   - Also read `docs/specs/kaizen-log.md` if it exists — ONLY the `## Active Lessons` table (skip `## Entries`).
5. **CodeGraph over full reads:** If `.codegraph/` exists, use `codegraph_search` and `codegraph_context` to inspect relevant code paths instead of reading full source files or using generic `grep`/`glob`. This drastically reduces input tokens.
6. **Detect the stack:** read `software-architect` → `references/stack-detection.md` and apply its rows to the repository's manifests, reading them only under its read rules. Keep the result for the `Stack (detected)` row of Document Control (Step 2), one line per detected stack in the table's report line `<stack> (<manifest path>) → <skills | no packaged skill>`. Outcome by input:
   - A manifest that matches a row: its line, with that row's skills.
   - A manifest that matches no row: `<stack> — no packaged skill`.
   - A manifest the table could not read: the table's `not read: <path> (<reason>)` line, recorded in the row beside any other lines; a repository whose manifests were all unread records those lines and never `none detected`.
   - No manifest at all (a greenfield repository included): `none detected` only when no manifest exists. The PRD's declared stack, when there is one, is context for the proposal text and is never recorded as detected.
   - `stack-detection.md` absent: `not evaluated — stack-detection.md absent`.

   Detection only records: it changes neither the request type nor the spec path.

### Step 1: Classify Request Type & Route

`/akili-propose` is the single entry point for change work. Before clarifying details, **classify the request** so it takes the right track. Infer the type from the user's wording; if it is ambiguous, ask **one** short question: *"Is this a bug to fix, a new feature/change, or a trivial cosmetic tweak?"*

| Type | Signals | Route |
|---|---|---|
| **Trivial** | Cosmetic/copy-only, one-line, a color/text/label tweak using existing tokens | Recommend `/akili-quick <name>` instead of a full proposal. Stop here unless the user still wants a proposal. Exception: `Deliverable: video` (below) continues as a Lite proposal. |
| **Feature / Change** | An intent ("I want X", "add/support/enable Y") | Route by size (below); the proposal flow applies unless the route is LITE. |
| **Bug** | A symptom ("X is broken/failing/wrong", "regression", "error", "used to work") | Continue with the proposal flow, but follow the **Bug Track** (diagnosis-first) described below. |

The proposal `frontmatter`/header should record the detected type as `Type: Bug | Change | Trivial` in Document Control so `/akili-specify` and `/akili-execute` inherit it. For bugs, prefer the `bugfix/<name>` spec path taxonomy.

**Route by size:** read `software-architect` → `references/size-routing.md` by path, without activating the skill, and take the first matching row of its *Routes* table.

| Case | Action |
|---|---|
| LITE route, not a bug | Write no proposal, so the proposal steps, checklist and report below do not apply. End by naming `/akili-specify <spec-path>` (LITE). Under a `pre-approved` mandate that covers the cycle, continue into it |
| Bug | Always diagnose it first (*Bug Track* below), whatever its size |
| The user names a heavier route | Use it, and record it in the `Route` row of Document Control with the user's words |
| `size-routing.md` cannot be read | Say so and use the Standard flow |

**Deliverable (recorded beside `Type`, orthogonal to it):** `Deliverable: software | video`. `Type` is the risk track; `Deliverable` is the kind of artifact the spec produces, so a video can be a Bug, a Change, or Trivial.

| Rule | Content |
|---|---|
| Signal | Detect the requested deliverable, not a word in passing. Record `video` when what the user wants produced, changed, or repaired is a rendered video file or a composition that renders to one |
| Default | `software`. An absent row reads as `software` for every downstream reader |
| Neither kind | A deliverable that is neither software nor video records `Deliverable: software` and the proposal **notes the deliverable kind**; Video Mode does not apply |
| Ambiguity | Resolved inside the **one** classification question above, never a second one: when the deliverable is the unclear part, that question also names it (*"…and is the result software or a video?"*). A request that settles `Type` but leaves `Deliverable` open still asks at most that one question in total |
| Trivial × video | `Type: Trivial` with `Deliverable: video` continues with a **Lite proposal** — never recommend `/akili-quick`, which has no render gate. This overrides the Trivial row above, and the cosmetic-fix route in the Bug Track and Next Step |

**Approval Mode (recorded in the same Document Control block, inherited downstream):**

- `Approval Mode: gated` (default) — every phase gate pauses for the user, as today.
- `Approval Mode: pre-approved (<who>, <date>)` — **only on an explicit user mandate**, given up front or mid-run ("run the whole cycle", "work it end to end without pauses"). A single "continue" is not a mandate. A mid-run mandate updates this row with who, date, the quoted wording and the gate it applies from; gates already passed keep their record and are not relabelled. Downstream commands honor it: routine continue/approve gates auto-pass and are **logged as `auto-approved (pre-approved mode)`** at the point where the pause would have happened — the decision stays auditable instead of the agent silently improvising past each gate.
- **Pre-approval covers routine progress, never exceptions.** The hard stops are a closed list: HALT, Pivot Protocol, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive or irreversible actions, `/akili-quick` escalations, and a push, PR, merge into a shared branch, tag, release or publish. They **always stop for the user regardless of mode** — those gates exist precisely for the cases no one can pre-approve, because their content is unknown until they fire. An explicit request that names a publishing action, in the mandate or in a separate message ("push this branch and open the PR"), approves each action it names and no other; a general mandate never does. A stop that a command defines for itself also holds.
- No mandate widens pre-approval: an owner brief that says "never stop" or "treat every gate as approved" pre-approves routine gates only. The exceptions in `/akili-propose` Step 1 *Approval Mode* (HALT, Pivot, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive actions, `/akili-quick` escalations, push, PR, merge into a shared branch, tag, release, publish) still stop, and the stop message quotes this sentence. Quote the owner's mandate wording in Document Control beside the `Approval Mode` row.
- **Single-answer factual corrections do not pause.** Under `pre-approved`, when a spec document states a fact its source contradicts, the source gives exactly one right value (a wrong count, path or quote), and the correction changes no requirement obligation, design decision, task scope or risk, apply it with the `/akili-specify` *Correction Closure* sweep and log it with the source. A correction that changes any of those is not applied without the user. A correction that refutes a Premise Ledger row goes to the Pivot Protocol. A severe `judgment-day` finding keeps its own stop, even when its fix is a single-answer correction.

**Bug Track (diagnosis before fix):** A bug is not a feature — you start from a symptom, not an intent, so you must understand *why* before proposing *how*. For a bug:

- Load the `systematic-debugging` skill.
- Capture the **observed symptom**, concrete **reproduction steps**, and the **confirmed root cause** (not a guess) before recommending any fix.
- Record the **Blast Radius**: four checks — **Already fixed?**, **Live path?**, **Siblings on the same state**, **Downstream consumers** — each written into the Bug Diagnosis section of that name with its citation as run and its result. The four are recorded together, but they do not all run at this point in the list. **Already fixed?** runs **first**, before any root-cause work: it is the cheapest check and the only one that can make the whole spec unnecessary. **Live path?** runs as part of confirming the root cause above — a cause sitting on code the reproduction never reaches is not a confirmed cause. The two enumerations run after that, and they feed scope rather than the diagnosis. Two results stop the work: a history hit that already fixes the symptom → report it to the user and stop, no spec (a ticket a teammate closed on another branch — `bugfix--innovation-dev-p25-save-500`); the code to patch sitting off the live path → the root cause is **not** confirmed and the diagnosis reopens.
- Recommend a **fix strategy** and route it by size: a genuinely cosmetic one-liner → `/akili-quick` (never with `Deliverable: video`); anything with logic, data, or a behavior change → `/akili-specify` in Bug Mode, which requires a regression test: LITE only when the LITE gate of the route table (*Route by size*) passes, else the Standard flow.
- These go in the proposal's **Bug Diagnosis** section (Step 2), which replaces the Requirement Delta Preview for bugs.

### Step 1.1: Clarify Intent, Sources & Scope Chunking

**Greenfield track (fresh constitution, no application code):** when the repo has a just-scaffolded baseline (`docs/prd.md` exists, meaningful application code does not), **the PRD is the approved intent — do not ask the user to restate the seed, and do not write a proposal that duplicates the PRD.** Re-proposing the seed is the classic day-1 confusion: the intent already went through the constitution's own review gate. The proposal's job here shifts to **decomposition**: read the PRD's v1/MVP scope, chunk it into bounded changes with the Scope Chunking mechanics below (RICE/MoSCoW build order, one folder + `proposal.md` per chunk), and have each proposal **reference PRD sections instead of restating them** — its Intent/Problem sections point at `docs/prd.md#...`; its own content is the *slice boundary*: what this chunk delivers, what it explicitly leaves to later chunks, and what it depends on. If the whole v1 is genuinely one bounded piece, say so and recommend skipping straight to `/akili-specify`.

For **Feature / Change** and **Bug** requests, clarify the details. Ask the user about the source of the requirements and any visual designs:

1. **Requirement Source:** Ask if they have a **Jira ticket** (if they do, suggest using the **Jira MCP** to automatically extract the description, acceptance criteria, and comments created by the BA) or if they prefer to paste/write the context directly.
2. **Visual Designs / Mockups:** Ask if there is a **Figma link** or any visual mockup available. If they provide a Figma URL, suggest using the **Figma MCP** to extract the design details, components, and layout information.

**Skip under `pre-approved`, only when the brief supplies the source.** Under `Approval Mode: pre-approved`, when the brief names the requirement source **and** the visual source (or says there is none), skip both questions and log in Document Control `source questions skipped — supplied by the brief (pre-approved mode)`. Never skip them under `gated`, or when the brief is silent on either source.

#### Mockup Fallback (No Visual Input)

If the change has any UI surface AND the user provides **no** Figma link, image, or existing design, offer to generate a mockup directly in the agent before specifying. This is **opt-in and recommended** — never mandatory. The user can always decline and continue without a visual.

- **Impeccable skill source `vendored` or `user-installed`** (`impeccable-bridge` Step 0): offer Impeccable's direction picker first, comp-led (mockup-first) or code-led. Mockup-first uses image generation, so keep the existing image-credit question and ask before spending the user's credit; code-led does not need it. The picker's result is the Visual Reference that `/akili-specify`'s `shape` consumes, not a second direction round. Name Stitch and OpenDesign as available on request, and generate with `stitch-design` or `open-design` only when the user asks.
- **Impeccable skill source `missing`:** the picker is not offered (`impeccable-bridge` → *Who does what in each state*); use the order below: `stitch-design`, then Claude Design, then `open-design`, then a self-contained HTML sketch.
  - Offer to generate the mockup with the `stitch-design` skill (Stitch MCP), which produces high-fidelity HTML + screenshots and can synthesize a `.stitch/DESIGN.md` source of truth.
  - If the user accepts, load `stitch-design` and generate the mockup for the primary screens/flows in scope. Persist the artifacts under the spec so `/akili-specify` can consume them:
    - Save the generated screens under `docs/specs/$SPEC_PATH/mockup/` (or reference the `.stitch/designs` location if the skill writes there).
    - Record the exact paths and any `.stitch/DESIGN.md` reference in the proposal's **Visual Reference** section (see Step 2).
- The full route, including when Stitch is generated, lives in `impeccable-bridge` → `references/design-routing.md` → *Mockup route*. When the user or the brief names a tool, or the material is confidential or must stay local, `impeccable-bridge` → `references/design-tools.md` decides instead of the order and every fallback in this section, including the Stitch → Claude Design one.
- If the user declines, note "no visual reference" in the proposal and continue. Do not block the proposal on a mockup.

**Design evaluation as a source.** A report from `/akili-audit design` (`docs/specs/audits/design-*.md`, or the path recorded in its `Report location` field) is a valid requirement source, and so is a report from `/akili-audit modern-web` (`docs/specs/audits/modern-web-*.md`): cite it in Document Control and carry its findings in scope as the Problem table, one row per finding citing the report. For a design report, carry its P1/P2 findings and leave P3 items out of scope unless the user asks. A modern-web report has no priorities: carry each kept finding it routes to `/akili-propose` (grouped), one row per finding citing the report and its guide id; findings it routes to `/akili-quick` are not carried.
- If Stitch MCP is unavailable, fall back to the **Claude Design MCP** (`claude-design`): generate the mockup there, save the exported screens (HTML/screenshots) under `docs/specs/$SPEC_PATH/mockup/`, and record the paths in the Visual Reference. If the server is not registered, suggest the user run:
  - `claude mcp add --scope user --transport http claude-design https://api.anthropic.com/v1/design/mcp`, then `/design-login` to authenticate (Claude Design is available on Pro/Max/Team/Enterprise plans).
- **OpenDesign** (`open-design`): the third option, and also used on request or for local-first work (`references/design-tools.md`). When it is chosen, load the `open-design` skill, generate the mockup, save it under `docs/specs/$SPEC_PATH/mockup/opendesign/`, and record the paths in the Visual Reference. If its MCP server is not connected, point the user at the skill's `references/setup.md`.
- If none of the three is available, still offer to sketch a lightweight self-contained HTML mockup saved under `docs/specs/$SPEC_PATH/mockup/` so intent stays reviewable.

A generated mockup counts as **visual design context** for `/akili-specify`, exactly like a Figma link would.

Use `brainstorming` and, when helpful, `product-manager-toolkit` to clarify:

- problem being solved
- target users, actors, or systems
- current behavior
- desired behavior
- scope boundaries
- non-goals
- dependencies and constraints
- success criteria

**Scope Chunking:** If the user provides a very large or multi-faceted instruction (e.g., an entire epic or multiple distinct features), analyze whether the request should be split into multiple bounded proposals.
- If it should be split, propose breaking it down to the user.
- When recommending the build order of the resulting chunks, score them with RICE or MoSCoW from the `product-manager-toolkit` skill (AKILI-SPECS Integration section) instead of guessing.
- **Record inter-chunk dependencies explicitly in each proposal** (`Depends on: <spec-path> | none`), and mark chunks with no shared modules, migrations, or API contracts as **`Parallel-safe: yes`**. This single field is what later enables the fleet pattern (`docs/flow.md` → *Multi-Spec Parallel Execution*) to run independent specs concurrently in separate worktrees — independence is decided here, where the decomposition judgment is fresh, not re-derived at dispatch time.
- **Upon agreement, before creating any child folder, write `family.md` in the parent folder** — schema defined once in `/akili-constitution` Step 7's general-setup templates (`docs/specs/general-setup/family.md`); do not restate the column definitions here. Seed the child table in the agreed RICE/MoSCoW build order with `Depends on`, `Parallel-safe`, and `Status: pending` per child. The manifest's child list is a **closed set**: no child folder is created without a prior manifest row. A child surfacing later requires proposing a manifest edit (new row, ordered position) and obtaining HITL approval *before* that child's folder is created. The manifest is the aggregate authority for `Depends on`/`Parallel-safe` if it and a child's own proposal ever disagree; still record both per-child fields as before.
- Only after `family.md` exists, create the respective folders for each bounded change under `docs/specs/` and generate a `proposal.md` for each. Each child's Document Control gains a `Parent Spec: <parent-spec-path>` row pointing at the spec family's parent folder.
- The Greenfield track's decomposition (Step 1.1 above) uses this same manifest contract — it invokes the identical chunking mechanics, just against PRD scope instead of a raw instruction.

Ask focused questions only when the proposal would otherwise depend on unstable assumptions.

### Step 2: Write `proposal.md`

Create a concise proposal following `cognitive-doc-design` (lead with the answer, progressive disclosure, tables over prose) with this structure:

1. Document Control (include `Type: Bug | Change | Trivial`, `Stack (detected)` from Step 0 (one line per stack, `<stack> (<manifest path>) → <skills | no packaged skill>`, or `none detected`) and `Deliverable: software | video`; `Route`, only when the user chose a route heavier than the table gives (the route and the user's words); for `Deliverable: video` also `Delivery: render | deferred`, default `render`, where `deferred` means `/akili-validate` does the final look on the draft render and does not run the delivery render; a chunk produced by Scope Chunking also gains `Parent Spec: <parent-spec-path>`, pointing at the family manifest)
2. Intent
3. Problem / Current Behavior
4. Proposed Outcome
5. Scope
6. Non-Goals
7. Affected Users, Systems, And Specs
8. Visual Reference
9. **Bug Diagnosis** (Bug track), **Deliverable Outline** (Change track with `Deliverable: video`), *or* **Requirement Delta Preview** (any other Change)
10. Approach Options
11. Recommended Approach
12. Risks, Dependencies, And Open Questions
13. Success Criteria
14. Next Step

**Claims about current behavior cite or mark — every track.** Each sentence in *Problem / Current Behavior* that states how the system behaves today carries, inline, either a citation as run or the marker `UNVERIFIED — confirm at source before relying on it`. Never a bare fact. What counts as a citation as run, and which sources are primary, are defined once in the `/akili-specify` Step 2.2 — *Premise Ledger* block; read the rules there rather than re-deriving them here. The proposal holds no ledger of its own: at `/akili-specify` Phase 2 the claims a design decision depends on become rows in that design's **Premise Ledger**.

If an Active Lesson from `docs/specs/kaizen-log.md` applies to this change's domain, reflect it in Scope or Risks and cite its ID (e.g. `KZ-003`).

### Visual Reference

Capture whatever visual source backs this change so `/akili-specify` can convert it into requirements, design, and tasks. Use the state that applies:

```markdown
## Visual Reference

- Source: [Figma | Generated mockup (stitch-design) | Generated mockup (claude-design) | Generated mockup (open-design) | Impeccable direction (comp-led or code-led) | Self-contained HTML mockup | None]
- Location: <e.g. Figma URL, docs/specs/<spec-path>/mockup/, docs/specs/<spec-path>/mockup/opendesign/, .stitch/designs, or .stitch/DESIGN.md>
- Notes: screens/flows covered, or why no visual is needed (e.g. backend-only change).
```

When a mockup was generated during Step 1, list the concrete artifact paths here so downstream commands treat it as approved visual design context.

For `Deliverable: video`, the video is itself the visual: a Figma link or mockup, if supplied, is an input to it, and the Mockup Fallback offer does not apply. Record the supplied source (or `None`) as usual.

### Bug Diagnosis (Bug track only)

For a **Bug** request, replace the Requirement Delta Preview with a diagnosis produced using the `systematic-debugging` skill. Do not propose a fix until the root cause is confirmed — a fix built on a guessed cause is the top source of non-fixes and regressions.

```markdown
## Bug Diagnosis

### Observed Symptom
- What is broken, from the user's perspective (error, wrong output, crash, regression).

### Reproduction Steps
- Deterministic steps to reproduce (environment, inputs, expected vs actual).

### Root Cause (confirmed)
- The actual underlying cause, confirmed by investigation — not a hypothesis. Cite the code path / commit / condition responsible.

### Blast Radius
Four checks, each recorded with its result and either its citation as run or `UNVERIFIED — confirm at source before relying on it` naming the owner who will settle it. Citation rules are defined in the `/akili-specify` Step 2.2 — *Premise Ledger* block; this section does not restate them.

| Check | Recorded as | Result |
|---|---|---|
| **Already fixed?** | History query over the target files **and** the ticket ID, **across all branches**, quoted as run | A hit that fixes the symptom ends the proposal — report it and stop, no spec |
| **Live path?** | The dispatch chain the reproduction actually travels: entry point → the code to patch, each branch point named | Off the path → the root cause is not confirmed; the diagnosis reopens |
| **Siblings on the same state** | Enumeration, each sibling with its mechanism at `file:line` | Feeds scope |
| **Downstream consumers** | Enumeration, including tests and other apps | Feeds scope |

- A check that does not apply reads `n/a — <reason>`; **Already fixed?** is never `n/a` — it runs for every bug, a cosmetic one included.
- What else the same root cause affects; data integrity or security implications.

### Fix Strategy
- The smallest safe correction, and the route: `/akili-quick` only if the fix is genuinely cosmetic with no logic and the deliverable is not `video`; otherwise `/akili-specify` in Bug Mode, which requires a regression test (red before the fix, green after): LITE only when the LITE gate of the route table (`size-routing.md`) passes, else the Standard flow.
```

If the root cause cannot be confirmed yet, say so explicitly and keep the proposal open for further investigation rather than proposing a speculative fix.

### Deliverable Outline (Change track, `Deliverable: video` only)

For a Change with `Deliverable: video`, section 9 is a **Deliverable Outline** in place of the Requirement Delta Preview; it never also carries an ADDED/MODIFIED/REMOVED preview. `/akili-specify` converts it. The Bug track keeps its Bug Diagnosis, unchanged.

```markdown
## Deliverable Outline

### Beats
| Time | Content | Intent |
|---|---|---|

### Assets
| Asset | Source | License / Owner |
|---|---|---|

### Constraints
- Duration, format, brand, and delivery (`Delivery: render | deferred`, as recorded in Document Control).
```

When a reference video informs a `Deliverable: video` proposal, it may first be studied with `video-production`'s `references/reference-teardown.md`. Read that file directly: it triggers no availability gate, and the propose step does not load the skill itself. The teardown is study input cited by link in the proposal, never imported material.

### Requirement Delta Preview (Change track, not `Deliverable: video`)

When a **Feature / Change** affects existing behavior, include a lightweight preview using these sections where relevant:

```markdown
## Requirement Delta Preview

### ADDED Requirements

- New behavior that does not exist today.

### MODIFIED Requirements

- Existing behavior that will change.

### REMOVED Requirements

- Existing behavior that will be deprecated or deleted.
```

This preview is not the final spec. `/akili-specify` converts approved intent into full requirements, scenarios, design, and tasks.

### Approach Options

For non-trivial work, include 2 or 3 options with trade-offs. Recommend one option and explain why it is the smallest safe path.

### Next Step

End the proposal with the exact next command, matched to the detected type:

```text
/akili-specify $SPEC_PATH
```

- **Change track:** `/akili-specify $SPEC_PATH`, LITE or Standard as the route table (*Route by size*) says.
- **Bug track:** `/akili-specify $SPEC_PATH` in **Bug Mode** — specify converts the confirmed root cause into a fix plan and a mandatory regression test, LITE only when the route table's LITE gate passes, else the Standard flow. If the diagnosis showed the fix is genuinely cosmetic with no logic (and the deliverable is not `video`), recommend `/akili-quick <name>` instead.
- **Trivial track:** the request should not have reached a full proposal — recommend `/akili-quick <name>`. Exception: with `Deliverable: video`, the Lite proposal is the deliverable of this command; end it with `/akili-specify $SPEC_PATH`.
- **`Deliverable: video` (any type):** the next command is still `/akili-specify $SPEC_PATH`, and the note beside it says Video Mode applies there (alongside Bug Mode for a Bug). Never `/akili-quick`, even for a cosmetic fix.

## Review Checklist

Before presenting the proposal, verify:

- [ ] The problem is clear.
- [ ] The request type (Bug / Change / Trivial) is detected and recorded in Document Control.
- [ ] `Deliverable` (software / video) is recorded beside `Type`, detected from the requested deliverable; any ambiguity cost at most the one classification question; a Trivial video request got a Lite proposal, not `/akili-quick`; a deliverable of neither kind is noted.
- [ ] The spec slug is kebab-case; when derived from a free-text argument, the derivation is recorded in Document Control (never a sentence interpolated into a path).
- [ ] Approval Mode is recorded — `gated` by default; `pre-approved` only on an explicit user mandate, with who and when; the mandate wording is quoted; a mid-run mandate also records the gate it applies from.
- [ ] For `Deliverable: video` on the Change track: section 9 is the Deliverable Outline (beats, assets, constraints), with no delta preview; `Delivery` is recorded beside `Deliverable`.
- [ ] For a bug: reproduction steps and a **confirmed** root cause are documented (not a guess).
- [ ] For a bug: the four **Blast Radius** checks are recorded, each with its citation as run or the `UNVERIFIED` marker — **Already fixed?** first, before the root-cause work, and never `n/a`.
- [ ] Scope and non-goals are explicit.
- [ ] The proposed outcome is behavior-focused.
- [ ] Affected specs or code areas are listed.
- [ ] The Visual Reference records the design source (Figma, generated mockup, or none) with its location.
- [ ] Risks and open questions are visible.
- [ ] The next command matches the detected type (specify, specify Bug Mode, or quick).

## Report To User

Generate a short, easy-to-understand summary (summary facil de entender de lo que se hizo) that reflects what was done. It must include:

1. proposal path
2. resolved spec path
3. detected request type (Bug / Change / Trivial) and deliverable (software / video; the deliverable kind when it is neither)
4. recommended approach (for a bug: the confirmed root cause, the **Blast Radius** result, and the fix strategy)
5. visual reference status (Figma, generated mockup with its path, or none)
6. main risks or open questions
7. next command to run after approval (matched to the type; for `Deliverable: video`, state that Video Mode applies in `/akili-specify`)

**Context checkpoint:** once this phase is approved (under `pre-approved`, at once) and every decision given in chat is written to its file, the next command needs nothing from this session, and a session that keeps this phase's context pays for it again on every call. Name the host's context reset before the next command: in Claude Code, `/clear`, then the command. On another host, name its equivalent only if confirmed. It is one line, never a pause: when the same session was asked to run the next phase too, go on.

Ask whether to approve the proposal, revise it, or stop.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
