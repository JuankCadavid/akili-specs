# Specify Modes

Read by `/akili-specify`, one section at a time, only when its trigger fires: a mode of the spec (`Type: Bug`, `Deliverable: video`, `AI Agent: yes`, `Deployed Surface: yes`), a generated mockup, a proposed split, a project with no `## Skill Map`, a design decision that reverts shipped behavior, or a change to text that other agents execute. It is read by path, without activating `software-architect`.
The command keeps each mode's heading, definition and record rule; in *Deployed Surface Mode* item 2, "that reference" is `pre-deploy-gate.md`.

## Video Mode

- Load `video-production` before writing `requirements.md`; its phase map says what each document owns.
- **Copy the `Deliverable: video` row into `requirements.md` Document Control**, beside `Type`. `/akili-test` and `/akili-validate` read `requirements.md`, not the proposal, so this row is how they learn the deliverable.
- **Copy the `Delivery` row** (`render | deferred`) from the proposal into `requirements.md` Document Control, beside `Deliverable`, for the same reason: `/akili-validate` reads it there. An absent row means `render`.
- **Convert the Deliverable Outline.** When the proposal's section 9 is a Deliverable Outline (Step 1.2), its beats feed acceptance criterion 6 and the design's beat table, its assets feed criterion 9 and the evidence plan, and its constraints feed criteria 1–4, 10 and the `Delivery` row.
- Write the video acceptance criteria from `video-production`'s `references/acceptance-criteria.md`: each criterion carries a measurable value or an explicit `n/a - <reason>`, and the defect-class table maps each video defect class to its gate.
- The storyboard beat table lives in `design.md`; its approval at the Phase 2 gate is the storyboard approval. Do not create a separate storyboard document.
- **Bug x video:** when the spec is also in Bug Mode, the regression test is a frame or metadata check at the failing timestamp (snapshot or `ffprobe`, shape in `video-production`'s `references/render-evidence.md`), red before the fix and green after. A unit test of composition source alone does not satisfy the Bug Mode regression requirement.
- **Video gate multiplier.** When `Deliverable: video`, estimate guard/gate code (check scripts, falsifier harnesses, parity tools) at 2–3× its first estimate and record the factor beside the number in the budget. A `software` spec takes no factor.
- **Video tasks.** Every task of the spec lists `video-production` in its skills (task skill lists are the Leader's defaults at `/akili-execute`).

## AI Agent Mode

2. **Load** `ai-agent-development` before writing `requirements.md`, reading `references/guardrails.md`, `references/evals.md` and `references/akili-spec-mapping.md`.
3. **`requirements.md`** gains a **Guardrails** section (one `BUT it must NOT` clause per guardrail, each with its own negative case set and zero tolerance, every layer the agent has covered or marked `n/a — <reason>`) and an **Evals** section (offline case sets, thresholds, the regression trigger, and a rubric for any free-generated output).
4. **`design.md`** records the eval seam and an online monitoring plan (metrics, sampling, alert threshold, owner).
5. **`tasks.md`** carries an eval-gate task with the four parts named in `akili-spec-mapping.md` section 3, and every task lists `ai-agent-development` in its skills.
6. **Gates, per phase.** Each gate checks what its phase produces and does not pass an `AI Agent: yes` spec while any of it is missing. The Phase 1 gate checks the `AI Agent` row and the Guardrails and Evals sections in `requirements.md` (items 1 and 3). The Phase 2 gate checks the eval seam and the online monitoring plan in `design.md` (item 4). The Phase 3 gate checks the eval-gate task and `ai-agent-development` on every task in `tasks.md` (item 5).

## Deployed Surface Mode

2. **Read** that reference before writing `requirements.md`, without activating the skill. If the file is missing, report it at every gate: a missing reference never turns the gate off.
3. **`requirements.md`** carries the applicable controls as requirements; a control that does not apply records `N/A` with its reason.
4. **`design.md`** records the mechanism per control, citing the *Pre-Deploy Baseline* of `docs/infrastructure.md` where it has one. It also records the release step: a deploy that opens production traffic, run after `/akili-validate` (*Traffic* in the reference), or for a LITE spec after the LITE close of `/akili-execute` unless waived (*Live software* in `software-architect/references/size-routing.md`).
5. **`tasks.md`** gives an owning task per control. One requirement, row or task may own several controls, so a Lite or Bug spec stays short. The release step is never a task in `tasks.md`.
6. **Gates, per phase.** Each gate checks what its phase produces and does not pass a `Deployed Surface: yes` spec while any of it is missing. The Phase 1 gate checks the row and the control requirements (items 1 and 3). The Phase 2 gate checks the mechanism per control (item 4). The Phase 3 gate checks the owning tasks (item 5).

## Bug Mode

- Treat the proposal's **Bug Diagnosis** (confirmed root cause + reproduction) as the source of truth. If no proposal exists, first confirm the root cause with the `systematic-debugging` skill before writing the fix plan — do not specify a fix for a guessed cause. A bug that takes the LITE route is the exception: with no proposal, first run the `/akili-propose` *Bug Track*, with its diagnosis approval.
- Frame requirements around the **corrected behavior**, with a scenario that encodes the exact failing case from the reproduction steps.
- **A regression test is mandatory.** At least one task must add a test that reproduces the bug — **red before the fix, green after** — and the requirement's scenario must map to it. This is non-negotiable evidence that the bug is actually fixed and stays fixed.
- Keep the fix scoped to the root cause; do not fold unrelated cleanup into a bugfix.

## Visual Reference

- A generated mockup under `docs/specs/$SPEC_PATH/mockup/`, `.stitch/designs`, or a `.stitch/DESIGN.md` reference → read those artifacts (screens, HTML, design tokens); use `stitch-design` to interpret `.stitch` artifacts. Mockups generated with the Claude Design MCP (`claude-design`) are read directly from their exported HTML/screenshots.
- A Visual Reference under `docs/specs/$SPEC_PATH/mockup/opendesign/` → read the saved HTML, assets and screenshots directly; no OpenDesign app or daemon is needed. Derive the design tokens from the `DESIGN.md` saved there, and compare them with `docs/ux-ui/design.md`. With no saved `DESIGN.md`, derive them from the HTML and CSS and compare them the same way. `docs/ux-ui/design.md` stays the authority: record each difference for the design gate, and never merge it silently.

## Spec Family

- When recommending the build order of the split specs, score them with RICE or MoSCoW from the `product-manager-toolkit` skill (AKILI-SPECS Integration section) instead of guessing.
- If the user agrees, this command carries the **same spec-family manifest contract as `/akili-propose`'s Scope Chunking**: before creating any child folder, write `family.md` in the parent folder (schema defined once in `akili-constitution.md` Step 7 item 4 — reference it, do not restate the table) seeded with the agreed order, `Depends on`, `Parallel-safe`, and `Status: pending` for every chunk. The manifest's child set is **closed** — never create a folder without a prior manifest row; a late addition first proposes a manifest edit and gets HITL approval before its folder exists. Then draft a `proposal.md` or jump straight to the split documents (`requirements.md`, `design.md`, `tasks.md`) for each chunk.

## Stack Skills

With no Skill Map, apply the stack-detection table: read `software-architect` → `references/stack-detection.md` and apply its rows to the repository's manifests, or, when the repository has no manifest yet (a greenfield project), map the stack the PRD or TRD declares through the same rows. Pick each matched row's skills from the list below, plus the any-stack skills the design calls for. Outcome by input:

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

## Reversion Challenge

The challenge is deliberately small — **one reviewer, one question: "what does removing this break?"** Not a `judgment-day` panel (that stays the **Review Design** option of Step 2.5 — *Present & Approve* for the design as a whole), not a fan-out. The Delegation Ceiling applies: this is a two-minute pass bought to avoid two rework rounds, and it stops being worth it the moment it grows.

Record the answer next to the DD. If the challenge names a concrete breakage the design does not address, fix the design now — reaching `tasks.md` with it costs an Implementer spawn, a Reviewer spawn, and a rework attempt to learn the same thing.

## Rules Text

- **A named mechanism is checked against the moment it must act.** When a requirement names the step, list, or check that delivers an obligation at a gate, open the command text and confirm that step runs before the gate it guards; a mechanism that runs after can only report that the obligation was missed.

**Review rounds for rules documents.** When the tasks edit text that other agents execute (personas, commands, templates), estimate two review rounds per task. One round per task plus a shared margin has under-run on such specs. A review round is defined in the `/akili-execute` *Budget Tripwire*.

- **a task that edits rules text is bounded by what one review can read.** When a task's scope lists more than about eight edit sites, or sites in more than one rules document (a command, a persona, a template), split it per file, because a Reviewer stops at the first contradiction it meets and sites past it stay unread (`changes/subagent-context-budget` T3)
- **A list a requirement ports into another role's persona is re-derived from that role's contract, not copied.** Walk each item against the receiving role's authority and its output contract: drop an item only the source role can take, and when the list is exhaustive ("only"), confirm it still names the role's success terminal.
- **Phase-scoped gates:** when a requirement makes more than one phase gate refuse on missing items, name for each gate only the items that phase produces (Phase 1: requirements content; Phase 2: `design.md`; Phase 3: `tasks.md`) — a gate that checks a later phase's artifact can never pass.
- **An exception updates its default.** When the design adds an exception to a rule, search the rule's file, the other commands and skills, and the docs for every sentence that states the default ("always", "never", "every", "only", "first", "ask", "offer", "menu"). List each hit in the design. Give it the exception, a pointer to it, or the reason it needs none.
- **A narrowed check is walked.** When a rule that forces a check is narrowed, walk each item of the old rule as added, changed, removed and "no reader yet", and write the new answer. At the gate, name every item whose answer changes.
- **A rule that reads an earlier result** is walked at attempts 1, 2 and 3, and names who writes the value it reads.
- **A new check is complete** when the design states its set-up, run, outcomes, record and restore steps, and who sees the diff after it.
- **An obligation has a reader.** For each obligation placed in a shared reference, name the command step that reads that section and the input the check needs.
- **Moved text.** For each moved line, record whether the normal path needs it. If it does, the line stays, or its read trigger is the normal path. List every phrase that points at it by name, position or number ("below", "step 3"), and check that a reader reaches the target from there. The Reviewer checks both.
- **An adapted workflow** quotes each source step's name and number, and says whether it runs before or after implementation.
- **One definition.** When rules are added to more than one file, the last rules task lists each new rule with the one sentence that defines it and reads every other mention against it. Two that disagree are a FAIL.
- **An ordered outcome table** is never restated in prose. A docs page points to it and says only what each outcome costs.
