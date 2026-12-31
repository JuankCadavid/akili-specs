# `/akili-specify`

Generate the requirements, design, and task plan for one bounded feature, bugfix, enhancement, or module.

## Usage

```text
/akili-specify <spec-path>
```

Examples:

```text
/akili-specify loan
/akili-specify enhancements/renewals
/akili-specify admin/user-management
```

## Use When

- A proposal has been approved and needs full specification.
- A small change is clear enough to specify directly, including every LITE spec (see *LITE Profile*).
- A feature needs behavior, design, task, and verification traceability before coding.

## Inputs

Reads context from:

- `docs/specs/<spec-path>/proposal.md` when present
- `docs/specs/general-setup/`
- `docs/prd.md`
- `docs/ux-ui/design.md`
- `docs/trd/trd.md`
- related specs under `docs/specs/`
- `docs/specs/kaizen-log.md` when present — only the `## Active Lessons` digest; relevant lessons are applied and cited by ID in design decisions
- root and package-level agent guidance files

## Outputs

Creates or updates:

```text
docs/specs/<spec-path>/requirements.md
docs/specs/<spec-path>/design.md
docs/specs/<spec-path>/tasks.md
```

## Documentation Depth

| Depth | Use For |
|---|---|
| Lite | Small bugfixes, copy updates, narrow UI tweaks |
| Standard | Normal features and enhancements |
| Full | Risky, cross-cutting, API, data, auth, migration, or high-impact work |

Depth sets how long the documents are. The LITE profile below sets the process.

## LITE Profile

Before drafting, the command applies the [size routing reference](../../.claude/skills/software-architect/references/size-routing.md). A spec that passes the LITE gate gets `Profile: LITE` in `requirements.md`, and:

- `requirements.md` (with a fixed edge-case sweep), `design.md` and `tasks.md` are written in one pass, with few tasks.
- One approval covers the three files. A bug also has its diagnosis approval first.
- `judgment-day`, scouts, design agents and the mockup offer do not run, and `/akili-constitution` is not required. There is no separate Tester later either, so LITE checks are lighter than the full loop.
- [Changes to live software](../flow.md#live-software) can be LITE. When the pre-deploy gate applies, the controls are planned in the same pass, and a mechanism must exist for each applicable one before approval.
- Before approval, if a criterion that is not waived fails, or the task cap is exceeded (waiver or not), the spec continues in the Standard flow.

## Key Rules

- Requirements describe observable behavior, not implementation details.
- A number transcribed from a screenshot or pasted table is proposal context, not a source — confirm it against the page or command it came from before it enters a requirement, scenario, or design cell.
- Key requirements include Given/When/Then scenarios.
- Design extends the current architecture instead of replacing it.
- Architecturally significant designs load `diagram-design` at Step 2.1 to fill the `design.md` diagram slots the change alters, as inline Mermaid; an Archify view is linked only when Archify is installed.
- **Budget.** `design.md` records the expected tasks, authored lines and review rounds, with test lines, prose lines and copied lines on rows of their own. Those three rows never stop a run, lines under `docs/specs/` are not counted, and a file that does not clearly fit the test, prose or copied row counts as authored. When a run stops is defined by the `/akili-execute` *Budget Tripwire*.
- **Clause walk.** Before the design gate, each error row, flow step and decision that relaxes another rule is compared with the exact `THEN`, `BUT` or `AND IT MUST` clause of the requirement it implements, and that clause is quoted beside the row. A row that contradicts its clause is fixed before the gate. The design summary states how many rows were walked and how many were fixed.
- **Shared message areas.** When more than one source can write to one message area (a status line, a live region), the design states how overlapping results combine, what clears them, and what is never dropped. The task that builds or changes the area lists automated checks for: each pair of sources that can overlap, in both arrival orders; the same result twice; a message whose text contains another message's text; and what clears the area. A check the project cannot automate is a manual step with the reason.
- **Bounded interaction.** For work with UI, `design.md` holds one closed list of interaction cases, each with a concrete result and where focus goes (a LITE spec writes no table: its scenarios are the list).
  - **Floor.** Outside the list, no data or typed text is lost, nothing false is shown, every control stays usable by keyboard, and no security or access rule is broken.
  - **Requirements.** Each interaction or focus clause names its cases when it is written, so you see the limit at the requirements gate. After that gate a clause is never narrowed to fit the design: the list grows or you are asked. Security, access, privacy, data integrity and accessibility clauses are never limited this way.
  - **Short cases.** Each case is one table row with an ID, written once, and other documents cite the ID.
  - **Second click.** When an action adds, removes or moves controls, the list says what a second click at the same spot does, for every control that can start the move. A destructive control never receives it.
  - **Checks.** Each core flow and listed case is checked once; no generated combinations of states or orders, beyond a closed set the spec names.
- **Premise Ledger.** `design.md` carries one row for every claim the design takes as *given* about the existing system rather than creates, and those rows are written before the decisions that lean on them. A claim earns a row only when its falsity would change a design decision, a task, or the scope — true trivia stays out. A claim nothing in the repository settles keeps its row, marked `UNVERIFIED`, naming the check and the one owner who will settle it; a design that names no existing code, data, contract, or rule says so in a single stated-empty line rather than dropping the section. Row shape, the closed set of seven classes (`location`, `existence`, `data-env`, `other`, `live-path`, `shared-state`, `consumer`), the blast-radius triggers, and the citation rules are defined once in the command's Step 2.2 *Premise Ledger* block, which every other surface cites by name.
- Tasks reference requirements, design sections, dependencies, done criteria, verification, and relevant skills.
- Verification commands are matched to the spec's named defect classes, including two explicit gates: a **compiler-only defect** (gate: the project's build/type-check command, needed when the compiler is stricter than the test runner) and a **layout/geometry defect** (gate: a rendered measurement per the rendered-measurement checklist below, or the existing HITL/T6 substitute when one isn't available).
- Every task's verification carries four named fields — **Falsifier**, **Red run**, **Disqualifier**, and **Consumers** — with absent values written as `n/a` or `none`, never left blank. A Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one.
- **Review intensity.** Each task also carries a `Review` field (`skip-eligible`, `checklist`, `full`, `lenses`) plus a one-line reason. `skip-eligible` names a claim the task must earn at execute time (`/akili-execute` Step 2.3's *Review intensity* check) — never an instruction to skip outright, and a claim that turns out unearned still gets a normal conformance review. A `checklist` task may also close without a Reviewer when it proves the same predicate; `full` and `lenses` tasks, and a task with no `Review` value, are always reviewed. Step 3.3's presentation names every `skip-eligible` and `checklist` task with its reason before the user approves — not only inside the document — and the Verification Checklist confirms it happened. A `tasks.md` written before this field existed carries none: every one of its tasks gets a conformance Reviewer, unchanged (FR-10). When earned, the task closes with a `REVIEW_SKIPPED` record instead of a Reviewer `PASS`. A `skip-eligible` task writes its Disqualifier and every Done criterion as a command and its result, and a `checklist` task does so where a command can settle them; a doubt that no command settles is not reworded, and keeps the task `checklist` or `full`.
- **Bundling.** Setup, entry-point, page-shell and harness work goes in the task of the first slice that needs it. It stays apart when two parallel slices need it, the joined task is too big for one session, or another split rule applies, and its Scope then says why. A joined task keeps every check of its parts and the strictest `Review` value; work is never joined to avoid a review.
- **Falsifiability:** a task's verification must name an input that would make the check fail, not only a criterion for passing. Seven rules apply:
  - *Expressible falsifier* — name the mutation and the fixture row or stub behavior where correct and mutated readings diverge, and run the mutation against the post-change code; a count or expected outcome stated as a present-tense reading is run or walked before it is written.
  - *Assertion-level red run* — the `Red run` cited must fail on the behavioral assertion, not on setup, an intercept, a timeout, or a synchronous mock.
  - *Real-artifact lock* — presence and visibility claims bind to the shipped file or a rendered measurement, never a fragment authored in the test.
  - *Compile gate* — when the build/type-check is stricter than the test runner, a task assigning into a typed contract includes it in Verification.
  - *Consumer Sweep* — a changed shared symbol, DOM hook, or event gets one grep per symbol over unit, component, and E2E suites, listed under `Consumers`; reworded or removed prose gets one grep per removed phrase over the test files.
  - *Rendered-measurement checklist* — only when a gate asserts size, overflow, visibility, position, or containment: baseline, production fonts, real geometry (never class presence), at least two viewports differing on the dimension the gate depends on, effective CSS px with zoom named, and clip containment.
  - *One run each* — one falsifier per non-trivial invariant and no list of variants, run once on the finished code and again only after a later change. No suite has to pass several times in a row, except for a concurrency or flakiness defect or a measured value whose spread decides the result, and the task then states the count and the reason. A falsifier over a closed set still runs on every member, and a task whose tests pin rules text runs one inversion or deletion per obligation.
- Before final approval, every task's four verification fields (`Falsifier`, `Red run`, `Disqualifier`, `Consumers`) are checked present with `n/a`/`none` rather than blank, and every gate asserting size, overflow, visibility, position, or containment is checked against the rendered-measurement checklist above.
- Any visual design context in the proposal — a Figma link, an agent-generated mockup under `docs/specs/<spec-path>/mockup/`, or a `.stitch/DESIGN.md` reference — is treated as approved input and drives the `Design Impact` guidance across requirements, design, and tasks.
- An OpenDesign mockup under `docs/specs/<spec-path>/mockup/opendesign/` is read from its saved files, without the daemon. Design tokens come from the `DESIGN.md` saved there, or from the HTML and CSS when there is none. `docs/ux-ui/design.md` stays the authority: differences go to the design gate.
- For UI work, specify loads `impeccable-bridge`, records the environment class and the chosen direction, and gives every UI task a `Design route:` line (form and routing: `impeccable-bridge` → `references/design-routing.md`); at `ENV-0` the lead is `frontend-design`.
- For backend work, specify reads the backend routing matrix by path (`software-architect` → `references/backend-routing.md`), settles each backend decision's lead and records it next to the decision, and gives every backend task a `Backend route:` line (form: *Backend route line* in that file); when the file is absent it proceeds without it and says so once.
- **Read on demand:** the detail of the four modes below, and of generated mockups, split proposals, projects with no Skill Map, reversions of shipped behavior and changes to rules text, is in `software-architect` → `references/specify-modes.md`, one section each. The command reads a section only when its trigger fires.
- **Video Mode:** when the proposal's Document Control says `Deliverable: video`, specify loads `video-production` before writing `requirements.md`, copies the `Deliverable: video` row into `requirements.md` Document Control (`/akili-test` and `/akili-validate` read `requirements.md`, not the proposal), writes video acceptance criteria where each carries a measurable value or an explicit `n/a - <reason>`, writes the storyboard beat table into `design.md`, and lists `video-production` on every task. An absent `Deliverable` row means `software`: Video Mode does not apply. It is orthogonal to Bug Mode; when both apply, the regression test is a frame or metadata check at the failing timestamp.
- **AI Agent Mode:** every spec records `AI Agent: yes` or `AI Agent: no` as a `requirements.md` Document Control row (an absent row means `no`). When it is unclear, the command stops and asks, also under `pre-approved`. When `yes`, specify loads `ai-agent-development` before writing `requirements.md`, which gains a **Guardrails** section and an **Evals** section; `design.md` records the eval seam and an online monitoring plan, and `tasks.md` carries an eval-gate task. Each gate checks what its phase produces: Phase 1 the `AI Agent` row and the Guardrails and Evals sections, Phase 2 the eval seam and the monitoring plan in `design.md`, Phase 3 the eval-gate task and `ai-agent-development` on every task. It is orthogonal to Bug Mode and Video Mode.
- **Deployed Surface Mode:** every spec records `Deployed Surface: yes` or `Deployed Surface: no — <reason>` as a `requirements.md` Document Control row, decided with the rules of `software-architect` → `references/pre-deploy-gate.md`; a `no` spec gains only its row. When `yes`, `requirements.md` carries the applicable controls (one that does not apply records `N/A` with its reason), `design.md` records the mechanism per control and the release step (a deploy that opens production traffic, run after `/akili-validate`, or for a LITE spec after the `/akili-execute` close unless waived), and `tasks.md` gives an owning task per control. One requirement, row or task may own several controls, and the release step is never a task. Each phase gate checks what its phase produces. A missing reference file is reported at every gate and never turns the gate off. When it is unclear [where the software runs](../flow.md#live-software), a `pre-approved` run records `yes` without asking; otherwise the command asks.
- **Bug Mode:** when the spec is a bug (`Type: Bug`, a `bugfix/*` path, or framed as a defect), specify frames requirements around the corrected behavior from the confirmed root cause and **requires a regression test** — at least one task adds a test that is red before the fix and green after. The root cause is confirmed with `systematic-debugging` if no proposal diagnosis exists.
- The user approves requirements, design, and tasks before implementation begins (once, over all three, for a LITE spec). The design summary prints the Premise Ledger's count line as written and every open `UNVERIFIED` row in full, so a row the user could correct never stays buried in the document; an open row of `High` impact makes **Review Design** the recommendation, and **Continue** stays available.
- **Scope Chunking** mirrors `/akili-propose`'s manifest contract: splitting a proposal into children writes/updates the parent's `family.md` before any child folder exists. Running `/akili-specify` on a manifest-listed child reads that parent manifest first and warns (never blocks) if a dependency child isn't `done` yet.

## Next Step

After approval:

```text
/akili-execute <spec-path>
```
