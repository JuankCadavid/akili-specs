# Specify Modes

Read by `/akili-specify` when a spec records `Deliverable: video`, `AI Agent: yes` or `Deployed Surface: yes`: read only the section for that mode. It is read by path, without activating `software-architect`.
The command keeps each mode's heading, definition and record rule; in *Deployed Surface Mode* item 2, "that reference" is `pre-deploy-gate.md`.

## Video Mode

- Load `video-production` before writing `requirements.md`; its phase map says what each document owns.
- **Copy the `Deliverable: video` row into `requirements.md` Document Control**, beside `Type`. `/akili-test` and `/akili-validate` read `requirements.md`, not the proposal, so this row is how they learn the deliverable.
- **Copy the `Delivery` row** (`render | deferred`) from the proposal into `requirements.md` Document Control, beside `Deliverable`, for the same reason: `/akili-validate` reads it there. An absent row means `render`.
- **Convert the Deliverable Outline.** When the proposal's section 9 is a Deliverable Outline (Step 1.2), its beats feed acceptance criterion 6 and the design's beat table, its assets feed criterion 9 and the evidence plan, and its constraints feed criteria 1–4, 10 and the `Delivery` row.
- Write the video acceptance criteria from `video-production`'s `references/acceptance-criteria.md`: each criterion carries a measurable value or an explicit `n/a - <reason>`, and the defect-class table maps each video defect class to its gate.
- The storyboard beat table lives in `design.md`; its approval at the Phase 2 gate is the storyboard approval. Do not create a separate storyboard document.
- **Bug x video:** when the spec is also in Bug Mode, the regression test is a frame or metadata check at the failing timestamp (snapshot or `ffprobe`, shape in `video-production`'s `references/render-evidence.md`), red before the fix and green after. A unit test of composition source alone does not satisfy the Bug Mode regression requirement.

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
