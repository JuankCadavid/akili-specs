# AKILI Flow

AKILI keeps durable product, design, implementation, test, and validation context in repository files so agents do not have to infer the same project reality every session.

The workflow is inspired by OpenSpec's artifact-guided pattern, but AKILI adds a project constitution step, Claude/OpenCode skills, and explicit validation evidence before archive.

![AKILI-SPECS lifecycle: /akili-constitution sets the baseline once; each spec then runs /akili-propose, /akili-specify, /akili-execute, /akili-test, /akili-validate and /akili-archive, and a Kaizen retrospective feeds the next spec. Anytime commands: /akili-security, /akili-review (local or in CI), /akili-resume, /akili-audit, /akili-quick, /akili-seo, /akili-marketing and /akili-finops (monthly AWS cost estimate); confirmed /akili-security findings, and confirmed critical /akili-review findings from a local run, enter the Bug Track through /akili-propose. /akili-seo and /akili-marketing form the growth track, linked to /akili-constitution: the PRD seeds the brand voice and angles, and they return as cited defaults. Growth exception: /akili-seo stands alone, and so does /akili-finops (cost track); no command routes to or from either. Other routes: /akili-quick escalates to /akili-specify or /akili-propose, and /akili-propose can send a trivial change to /akili-quick; /akili-review escalates to /akili-security; /akili-audit sends remediation to /akili-propose, /akili-quick or /akili-constitution; a Pivot in /akili-execute returns to /akili-specify; /akili-resume points back into the spec loop. Platform: CI review templates run /akili-review, model routing feeds /akili-execute and /akili-test, and akili-panel follows the spec loop.](../assets/akili-flow-animated.svg)

<!-- akili-flow:mermaid:start -->
```mermaid
flowchart LR
  subgraph t_foundation["Foundation"]
    n_constitution["/akili-constitution<br/>Baseline docs and personas"]
  end
  subgraph t_loop["Spec loop"]
    n_propose["/akili-propose<br/>Classify and propose"]
    n_specify["/akili-specify<br/>Requirements, design, tasks"]
    n_execute["/akili-execute<br/>Leader, Implementer, Reviewer"]
    n_test["/akili-test<br/>Leader and Tester suites"]
    n_validate["/akili-validate<br/>Spec conformance check"]
    n_archive["/akili-archive<br/>Archive and retrospective"]
  end
  subgraph t_kaizen["Kaizen"]
    n_kaizen["Kaizen<br/>Retrospective on archive"]
  end
  subgraph t_operate["Operate"]
    n_resume["/akili-resume<br/>Dashboard and next step"]
    n_audit["/akili-audit<br/>Drift and design audit"]
    n_quick["/akili-quick<br/>Trivial fast-track"]
  end
  subgraph t_assurance["Assurance"]
    n_security["/akili-security<br/>Repository security audit"]
    n_review["/akili-review<br/>PR review, runs in CI"]
  end
  subgraph t_growth["Growth"]
    n_seo["/akili-seo<br/>Search audit and fix prompt"]
    n_marketing["/akili-marketing<br/>Social drafts, never published"]
  end
  subgraph t_cost["Cost"]
    n_finops["/akili-finops<br/>IaC inventory and cost estimate"]
  end
  subgraph t_platform["Platform"]
    n_skills["Skills<br/>Packaged methodology skills"]
    n_routing["Model routing<br/>akili routing, model tiers"]
    n_panel["akili-panel<br/>Claude Code side pane"]
    n_ci["CI review<br/>GitHub Actions templates"]
    n_harness["Agent personas<br/>.agents/ harness"]
  end
  n_constitution --> n_propose
  n_propose --> n_specify
  n_specify --> n_execute
  n_execute --> n_test
  n_test --> n_validate
  n_validate --> n_archive
  n_archive -.->|feedback| n_kaizen
  n_kaizen -.->|next spec starts smarter| n_propose
  n_security ==>|confirmed finding → Bug Track| n_propose
  n_review ==>|bug| n_propose
  n_review -.->|escalation| n_security
  n_quick -.->|escalation| n_specify
  n_quick -.->|escalation| n_propose
  n_propose -.->|escalation| n_quick
  n_audit -->|remediation| n_propose
  n_audit -->|remediation| n_quick
  n_audit -->|remediation| n_constitution
  n_execute -->|Pivot| n_specify
  n_resume -->|resume| t_loop
  n_constitution <-.->|PRD ↔ brand voice · angles| n_marketing
  n_ci ---|platform| n_review
  n_routing ---|platform| n_execute
  n_routing ---|platform| n_test
  n_panel ---|platform| t_loop
  classDef k_foundation stroke:#14161A,stroke-width:2px
  classDef k_loop stroke:#1F5FAD,stroke-width:2px
  classDef k_kaizen stroke:#93590C,stroke-width:2px
  classDef k_operate stroke:#4B5D73,stroke-width:2px
  classDef k_assurance stroke:#7A3E9D,stroke-width:2px
  classDef k_growth stroke:#2F7D4F,stroke-width:2px
  classDef k_cost stroke:#0F6F7C,stroke-width:2px
  classDef k_platform stroke:#5F6673,stroke-width:2px
  class n_constitution k_foundation
  class n_propose,n_specify,n_execute,n_test,n_validate,n_archive k_loop
  class n_kaizen k_kaizen
  class n_resume,n_audit,n_quick k_operate
  class n_security,n_review k_assurance
  class n_seo,n_marketing k_growth
  class n_finops k_cost
  class n_skills,n_routing,n_panel,n_ci,n_harness k_platform
```
<!-- akili-flow:mermaid:end -->

To embed the interactive diagram on another site, see [Embedding the AKILI flow diagram](flow-embed.md).

## Start Here

Use this flow for normal feature work:

1. `/akili-constitution` - create or strengthen the project baseline.
2. `/akili-propose <change-name-or-spec-path>` - capture intent, scope, and reviewable direction.
3. `/akili-specify <spec-path>` - define one feature, module, bugfix, or enhancement.
4. `/akili-execute <spec-path>` - implement the next approved task.
5. `/akili-test <spec-path>` - prove the behavior with tests and traceability.
6. `/akili-validate <spec-path>` - audit conformance before calling the work done.
7. `/akili-archive <spec-path>` - preserve completed work and remove it from active specs.

Eight anytime commands run outside this loop, at any time: `/akili-resume`, `/akili-audit`, `/akili-quick`, `/akili-seo`, `/akili-security`, `/akili-marketing`, `/akili-finops` and `/akili-review`. Confirmed `/akili-security` findings, and confirmed critical `/akili-review` findings from a local run, re-enter the loop through `/akili-propose` on the Bug Track. `/akili-seo` and `/akili-marketing` form the growth track, linked to `/akili-constitution` by the dashed edge in the figure.

Run `/akili-constitution` first in a new repository, after a major product pivot, or when the baseline docs are missing. For an established repository with a good baseline, start at `/akili-propose <change-name>` or `/akili-specify <spec-path>`.

Small changes and small apps that pass the LITE gate take a path with fewer phases: see [LITE Profile](#lite-profile-for-small-changes). A logic bug starts in `/akili-propose`.

**Brand-new project? Don't re-propose the seed prompt.** After the seed drives `/akili-constitution`, the PRD *is* that intent — already reviewed. The next step is `/akili-propose <first-milestone>`, which reads the PRD and decomposes the v1 scope into bounded, ordered chunks (or `/akili-specify` directly when v1 is one bounded piece). See [Day 1 on a Brand-New Project](#day-1-on-a-brand-new-project-from-seed-prompt-to-first-spec).

Use `/akili-propose` when the change needs review before full specification. For very small, obvious work, you may start directly with `/akili-specify <spec-path>`.

## Philosophy

```text
→ constitution before feature work
→ reviewable intent before implementation
→ behavior requirements before code
→ small verified tasks over broad rewrites
→ evidence before archive
```

## Core Concepts

| Concept | Meaning |
|---|---|
| Constitution | Project-wide context that should not be rediscovered every session |
| Proposal | A lightweight review document for intent, scope, options, and risks |
| Spec path | A folder under `docs/specs/` for one bounded piece of work |
| Requirement | A testable statement of expected behavior |
| Scenario | A concrete Given/When/Then example that proves a requirement |
| Design | The technical and UX approach for satisfying requirements |
| Task | A small executable unit linked to requirements and design sections |
| Report | Evidence that the implementation was tested and validated |
| Archive | Completed AKILI-SPECS history moved under `docs/specs/archive/` |
| Kaizen | The continuous-improvement loop that turns each spec's evidence into lessons and standards |

## Day 1 on a Brand-New Project (from seed prompt to first spec)

The most common point of confusion: after the seed prompt drives `/akili-constitution` (PRD, UX/UI, TRD, infrastructure, `.agents/`), **what do you do with the seed prompt now?**

**Nothing — you never feed it to `/akili-propose`.** The PRD *is* the seed intent, structured and already approved through the constitution's own review gate. Re-proposing it would duplicate the PRD inside a `proposal.md`. The day-1 sequence is:

```text
1. Seed prompt → /akili-constitution        (Brand-new mode: PRD, design, TRD, infra, .agents/)
2. /akili-propose <first-milestone>          (Greenfield track: reads the PRD — no re-pasting —
                                              and decomposes the v1 scope into bounded changes
                                              with a RICE/MoSCoW build order, one proposal per chunk,
                                              each referencing PRD sections instead of restating them)
3. /akili-specify <first-chunk>              (requirements, design, tasks for the first slice)
4. /akili-execute → /akili-test → /akili-validate → /akili-archive
5. Repeat 3–4 per chunk, in the build order from step 2
```

If the whole v1 is genuinely one bounded piece, skip step 2 and go straight to `/akili-specify`. The proposal layer earns its cost when the MVP needs *chunking and ordering* — not as a re-statement ritual.

**Thin seed?** A one-line seed ("an app to sell cars") triggers the constitution's thin-seed protocol before any PRD is drafted: one bounded clarification round (≤7 batched questions, each with a proposed default the user can veto in a word), everything undecided lands as a **labeled Assumption** rather than invented prose, and the PRD comes out MVP-scoped with open questions instead of enterprise-shaped with fabricated certainty — downstream commands treat PRD statements as approved truth, so fabricated specificity would get *built*.

## Primary Lifecycle

```text
You: /akili-constitution
AI:  Creates or strengthens the project baseline:
     ✓ docs/prd.md
     ✓ docs/ux-ui/design.md
     ✓ docs/trd/trd.md
     ✓ docs/specs/general-setup/
     ✓ CLAUDE.md and AGENTS.md

You: /akili-propose add-remember-me
AI:  Creates docs/specs/changes/add-remember-me/proposal.md
     ✓ problem, scope, non-goals
     ✓ affected systems
     ✓ requirement delta preview
     ✓ approach options and recommendation

You: /akili-specify changes/add-remember-me
AI:  Creates or updates:
     ✓ requirements.md
     ✓ design.md
     ✓ tasks.md

You: /akili-execute changes/add-remember-me
AI:  Runs the Leader → Implementer → Reviewer harness on the next approved task
     ✓ Implementer writes code and runs verification, within a bounded self-correction loop
     ✓ Leader re-runs the verification (pre-review gate); no Reviewer until the gate allows it
     ✓ Reviewer audits the diff and emits STATUS: PASS or STATUS: FAIL — skipped when Review intensity (Step 2.3) is met and no override applies, closing the task REVIEW_SKIPPED instead, after one run of the falsifier
     ✓ Up to 3 rework attempts on FAIL, then HALT for human guidance
     ✓ updates tasks.md
     ✓ appends execution.md with full PASS/FAIL audit trail
     ✓ commits with [SPEC:<spec-path>] and records verification evidence

You: /akili-test changes/add-remember-me
AI:  Creates test-report.md with requirement-to-test traceability (supports automated parsing via `scripts/parse_tests.js`)

You: /akili-validate changes/add-remember-me
AI:  Creates validation-report.md with PASS/WARN/FAIL/BLOCKED findings

You: /akili-archive changes/add-remember-me
AI:  Runs the Kaizen retrospective (writes docs/specs/kaizen/<safe-spec-slug>.md), moves completed work into docs/specs/archive/, and refreshes CodeGraph

Independent Auditing:
You: /akili-audit
AI:  Scans codebase and detects drift against baselines, generating docs/specs/audits/drift-<date>.md

You: /akili-security
AI:  Plans the audit behind a plan gate, writes a redacted index at docs/specs/audits/security-<date>.md, and routes each confirmed finding you select to /akili-propose (Bug Track)
```

## Fast-Track for Trivial Changes

Not every change needs the full lifecycle. For a genuinely trivial, low-risk change — a button color, a title's text, a small paragraph — use `/akili-quick`:

```text
You: /akili-quick login-button-color use the brand accent token on the primary login button
AI:  ✓ checks the triviality gate (cosmetic/copy-only, no behavior/data/API/auth change,
       ≤ ~20 LOC in one component, not a video composition, design-token safe)
     ✓ makes the edit directly
     ✓ runs a light verification (lint / type-check / existing test / manual note)
     ✓ appends a one-line entry to docs/specs/quick/quick-log.md
     ✓ commits with [SPEC:quick/login-button-color]
```

If the change fails the gate (it has logic, touches data/API/auth, needs a new design token, or is bigger than a tweak), `/akili-quick` stops and names the next route: [LITE](#lite-profile-for-small-changes) when the LITE gate passes, else `/akili-propose`. This keeps spec-to-code traceability intact while sparing small changes the full flow.

## LITE Profile for Small Changes

A change that is too big for `/akili-quick` but small and self-contained takes the **LITE profile** by default, when it passes the LITE gate. The route order, the gate and its limits are defined only in [`size-routing.md`](../.claude/skills/software-architect/references/size-routing.md).

```text
/akili-specify <spec-path>     no proposal (a logic bug starts in /akili-propose); you approve once
/akili-execute <spec-path>     builds and reviews
/akili-archive <spec-path>     after PASS or WARN; a FAIL stops the run
```

| Part | In LITE |
|---|---|
| Runs | `requirements.md`, `design.md` and `tasks.md` in one pass, with few tasks; one Implementer and one Reviewer on a different model; the non-author evidence re-run; the project's whole test suite and checks at the end |
| Does not run | A proposal (a bug keeps its diagnosis), the three phase gates, `judgment-day`, scouts and design agents, parallel lens reviewers, a separate Tester |
| Reports | Unless a criterion is waived or the spec escalated, `/akili-execute` writes `test-report.md` and `validation-report.md`, and `/akili-test` and `/akili-validate` do not run, except after a waived last review of a live change |
| Approval | One, over the three files. A bug also has its diagnosis approval in `/akili-propose` first |
| Project setup | Neither `/akili-constitution` nor `.agents/` is required |
| Escalates | A criterion that is not waived stops holding, or the task cap is exceeded: before approval it moves to the Standard flow; during execution it stops through the [Pivot Protocol](#3-the-pivot-protocol), except growth in size alone, which the budget tripwire decides |

**LITE checks are lighter than the full loop.** There is no separate Tester and no `judgment-day`: the Implementer writes the tests and the Reviewer checks the evidence behind each scenario.

Ask for the full loop by name and you get it. If you keep LITE although a criterion fails, the waiver is recorded, neither report is written, and `/akili-test` and `/akili-validate` are owed.

### Live Software

**LITE also covers small changes to software that is already live.** These take the full loop instead: a first launch, a new server entry point, a new source of untrusted input, or a change to the app's protections or deploy setup. So does a live app that lacks a required control.

The 15 security and monitoring controls of the [Pre-Deploy Gate](#12-pre-deploy-gate) stay mandatory:

* The independent Reviewer judges them inside `/akili-execute`, and nothing opens to production until `CLEARED`.
* LITE never deploys to production.
* With a waived criterion, `/akili-test` and `/akili-validate` judge them instead. A waived last review of a live change fails the verdict and leaves both commands owed.
* If the last review was waived and the "not deployed" label (`Deployed Surface: no`) is wrong or unproved, the run fails and the spec cannot close or be archived. It is never a warning, and nobody can accept it away.

**Where the software runs.** When neither the request nor the repository shows it, a `pre-approved` run treats it as deployed, takes the full loop and does not stop to ask. A normal run asks one question. This also holds for Standard specs. It covers only where the software runs: when it is unclear whether the software is an AI agent, every run stops and asks, `pre-approved` included.

A localhost setting in existing code proves nothing about an app being local; the rules that do are in [`size-routing.md`](../.claude/skills/software-architect/references/size-routing.md).

## Handling Bugs

Bugs are **not** treated exactly like normal changes — a bug starts from a *symptom*, not an *intent*, so the root cause must be understood before a fix is proposed. AKILI does this without a separate command: `/akili-propose` classifies the request and, when it detects a bug, follows the **Bug Track**.

```text
You: /akili-propose checkout-total-wrong the cart total is off by one item after removing a product
AI:  ✓ classifies this as a Bug (records Type: Bug)
     ✓ loads systematic-debugging
     ✓ captures: observed symptom, reproduction steps, CONFIRMED root cause, blast radius
     ✓ recommends a fix strategy and the route

You: /akili-specify bugfix/checkout-total-wrong
AI:  runs in Bug Mode — frames requirements around the corrected behavior and REQUIRES a
     regression test (red before the fix, green after) as a mandatory task
```

Routing by size:

- **Cosmetic bug** (e.g. a visible typo, wrong static label) → `/akili-quick`.
- **Bug with logic/behavior that passes the LITE gate** → `/akili-propose` (diagnose) → `/akili-specify` Bug Mode (fix + regression test) → `/akili-execute`, on the [LITE profile](#lite-profile-for-small-changes).
- **Any other bug** → `/akili-propose` (diagnose) → `/akili-specify` Bug Mode (fix + regression test) → `/akili-execute` → `/akili-test` → `/akili-validate`.

The regression test is the non-negotiable evidence that the bug is actually fixed and stays fixed. In the Standard flow, `/akili-validate` then carries any unresolved `PRODUCT_BUG` from the test evidence through as a FAIL.

## Project Modes

`/akili-constitution` begins by classifying the repository into one of three modes. Each mode adjusts how aggressively the constitution drafts, scans, or preserves existing material — and how the project `.agents/` harness is scaffolded.

| Mode | Meaning | Constitution Behavior | `.agents/` Behavior |
|---|---|---|---|
| Brand-new (Seed Setup) | Little or no application code, no AKILI-SPECS docs, starting from scratch | Draft baseline from user intent, chosen stack, assumptions, and open questions | Copy default Leader / Implementer / Reviewer personas verbatim |
| Legacy (Discovery Setup) | Real code, package manifests, routes, tests exist; AKILI-SPECS baseline missing or skeletal | Inspect repository reality — code, docs, architecture, tests, package manifests, and routes (CodeGraph preferred) — before drafting baseline docs; synthesize baseline from evidence | Copy defaults then customize with detected stack, design tokens, lint and test commands |
| Active AKILI-SPECS (Safe Update) | AKILI-SPECS baseline and possibly customized `.agents/` already in place | Upgrade weak sections, fill missing files, preserve custom rules | Replace each owned section per its drift state (`akili doctor --agents --fix`, see [CLI Reference](cli.md)); never append, and custom-edited sections and the project block are never touched |

For all three modes, `/akili-constitution` creates or enhances root `CLAUDE.md` and root `AGENTS.md` so Claude Code, OpenCode, Google Antigravity, Codex, Cursor, and Grok CLI receive the same project guidance.

For Legacy and Active-AKILI-SPECS modes, CodeGraph is preferred when `.codegraph/` exists: agents should use it for semantic code exploration, symbol lookup, callers/callees, and impact checks. If CodeGraph is missing but the CLI is available, the agent should ask before running `codegraph init -i`. If CodeGraph is unavailable or declined, normal file and content searches are used. If the `codegraph` CLI itself is not installed, the agent says so once — with the install command (`npm install -g @colbymchenry/codegraph`) — and continues. Either way the methodology proceeds with normal `Glob`, `Grep`, and file reads at the **same scan scope**: a missing graph lowers the confidence the reports record, it never shrinks the analysis.

## Artifacts

| Artifact | Created By | Purpose |
|---|---|---|
| `docs/prd.md` | `/akili-constitution` | Product purpose, personas, goals, scope, success metrics |
| `docs/ux-ui/design.md` | `/akili-constitution` | UX system, flows, screen inventory, tokens, accessibility expectations |
| `docs/trd/trd.md` | `/akili-constitution` | Technical architecture, modules, data, APIs, integrations, testing strategy |
| `docs/specs/general-setup/` | `/akili-constitution` | Project-specific templates for future specs (includes the `family.md` manifest schema) |
| `docs/specs/<spec-path>/proposal.md` | `/akili-propose` | Reviewable intent, scope, options, and risks |
| `docs/specs/<spec-path>/requirements.md` | `/akili-specify` | Behavior contracts and scenarios |
| `docs/specs/<spec-path>/design.md` | `/akili-specify` | Implementation approach and trade-offs |
| `docs/specs/<spec-path>/tasks.md` | `/akili-specify` | Small executable tasks with verification |
| `docs/specs/<spec-path>/execution.md` | `/akili-execute` | Task execution history and evidence |
| `docs/specs/<spec-path>/test-report.md` | `/akili-test` (LITE close: `/akili-execute`) | Requirement-to-test matrix and coverage gaps |
| `docs/specs/<spec-path>/validation-report.md` | `/akili-validate` (LITE close: `/akili-execute`) | Final conformance audit |
| `docs/specs/audits/drift-<YYYY-MM-DD>[-<safe-branch>][-N].md` | `/akili-audit` | One report per audit run: conformance auditing of documentation vs. codebase reality. Readers take the most recent `drift-*.md` by `Date of Audit` header, falling back to legacy `docs/specs/drift-report.md` only when the directory holds no `drift-*.md` file |
| `docs/specs/audits/modern-web-<YYYY-MM-DD>[-<safe-branch>][-N].md` | `/akili-audit modern-web` | One opt-in, report-only scan per run of web UI source for modern-platform replacements: the pin, the path, the gate state, kept and dropped counts, and each kept finding routed to `/akili-quick` or `/akili-propose`. Never a drift source |
| `docs/specs/audits/security-<YYYY-MM-DD>[-<safe-branch>][-N].md` | `/akili-security` | One redacted index per audit run: counts by verdict and severity, and opaque `S-n` rows for `confirmed` / `needs_validation` records, plus the *LLM assessment* section with `llm-observed` rows. Full findings stay in the run directory (always outside the target); never a drift source |
| `docs/marketing/angles.md` | `/akili-marketing` | The map of customer angles, one section per content pillar, approved per pillar; `campaign` and `post` cite its approved IDs. Unpublished draft content, outside the spec lifecycle |
| `docs/marketing/brand-voice.md`, `campaigns/<slug>/{brief,plan,calendar}.md`, `calendar-<YYYY-MM>.md`, `posts/<YYYY-MM-DD>-<slug>.md` | `/akili-marketing` | Unpublished social marketing drafts (brand voice, campaigns, calendar, posts), outside the spec lifecycle; never published by the command |
| `docs/finops/` (`README.md`, `accounts.json`, `inventory.md`/`.json`, `prices.json`, `assumptions.json`, `cost-model.md`, `estimates/<date>.md`/`.json`, `tagging-plan.md`) | `/akili-finops` | The IaC inventory and the list-price monthly AWS cost estimate of the project (in the target, or `--out`); every output passes a redaction gate, and re-runs keep `assumptions.json` and earlier estimates. Outside the spec lifecycle |
| `~/.akili/reviews/<repo>/<pr-<n>\|range-<short-sha>>/run-<k>/` (outside the target); `docs/specs/reviews/review-<YYYY-MM-DD>-<pr-<n>\|<safe-branch>>[-N].md` only with `--record` (or `history: true` in `.akili/review.yml`) | `/akili-review` | A local run's run directory holds `findings.json`, `REVIEW.md` and the prepared diff files (`--ci` writes nothing); the `docs/specs/reviews/` history file is opt-in and not a spec. Nothing under `docs/specs/` changes unless history is enabled (`--record` or `history: true`) |
| `docs/specs/kaizen/<safe-spec-slug>.md` | `/akili-archive` (Kaizen Record, any branch) | One entry file per spec: metrics, root-cause lessons, sub-threshold signals, and the pending-standardization queue |
| `docs/specs/kaizen-log.md` | the `kaizen` skill's Apply Mode (the apply-capable branch only — the digest's single writer) | The `## Active Lessons` digest read by `/akili-propose`, `/akili-specify`, `/akili-execute`, and `/akili-resume`; its legacy `## Entries` section is frozen history |
| `docs/specs/archive/.../archive-summary.md` | `/akili-archive` | Historical closure record |

## Review Gates

AKILI keeps humans in control at each important transition.

| Gate | Before Moving On, Confirm |
|---|---|
| Constitution | Baseline docs reflect the actual product and architecture |
| Proposal | Problem, scope, non-goals, and recommended approach are approved |
| Requirements | Observable behavior and scenarios are testable |
| Design | Technical approach fits the current repository |
| Tasks | Work is small enough to execute and verify incrementally |
| Execution | Each completed task has verification evidence |
| Testing | Key requirements have automated or accepted manual evidence |
| Validation | No unresolved FAIL findings remain |
| Archive | Warnings and follow-ups are accepted; Kaizen lessons are recorded and standardizations approved or deferred |

A LITE spec has one approval over Requirements, Design and Tasks, and no separate Proposal step (a bug keeps its diagnosis approval). It has no separate Testing or Validation step, unless a criterion is waived, the spec escalated or the last review of a [live change](#live-software) was waived.

## Review Points

Before implementation, review:

- whether the problem and scope are clear
- whether every requirement has at least one scenario
- whether design decisions explain trade-offs instead of only listing files
- whether tasks are small enough to execute independently
- whether every task has verification criteria

Before completion, review:

- whether all intended tasks are complete
- whether tests cover the key scenarios
- whether validation found unresolved failures
- whether the spec should be updated based on implementation discoveries

## Documentation Depth

Use the lightest documentation that still makes the work clear and verifiable.

| Depth | Use For | Capture |
|---|---|---|
| Quick (`/akili-quick`) | Genuinely trivial cosmetic/copy changes (button color, title text, small paragraph) | No spec docs — a one-line `quick-log.md` entry + `[SPEC:quick/<name>]` commit; escalates if not trivial |
| Lite | Small bugfixes, copy updates, narrow UI tweaks | Problem, affected requirement, scenario, focused task, verification command |
| LITE profile (process, not depth) | A change or small app that passes the [LITE gate](../.claude/skills/software-architect/references/size-routing.md) | Three short documents, one approval, few tasks, and, unless a criterion is waived or the spec escalated, the two reports written by `/akili-execute` |
| Standard | Normal features and enhancements | Requirements, scenarios, design decisions, tasks, tests |
| Full | Risky, cross-cutting, API, data, auth, migration, or SEO work | Business context, alternatives, data/API contracts, rollout, risks, observability, rollback, explicit traceability |
| Full plus constitution review | Cross-cutting architecture | Updates to project baseline docs and affected specs |

Lite depth does not skip rigor. It keeps the documents short, but every requirement still needs a testable scenario, every task still needs a done criterion, and validation still needs evidence. Depth and profile differ: a Lite-depth spec that fails the LITE gate keeps the Standard flow. The [LITE profile](#lite-profile-for-small-changes) does drop phases, so its checks are lighter than the full loop. `/akili-quick` is the only path that skips the spec documents — gated to genuinely trivial changes, and it auto-escalates anything larger to the LITE profile or `/akili-propose`.

## Spec Folder Shape

Each feature or change lives in one folder:

```text
docs/specs/<spec-path>/
├── proposal.md           # created by /akili-propose, optional but recommended
├── requirements.md
├── design.md
├── tasks.md
├── execution.md          # created by /akili-execute
├── test-report.md        # created by /akili-test (LITE close: `/akili-execute`)
├── validation-report.md  # created by /akili-validate (LITE close: `/akili-execute`)
└── archive-summary.md    # created by /akili-archive before moving
```

Commands accept a relative path under `docs/specs/`, not only a flat module name — for example `loan`, `enhancements/renewals` or `admin/user-management`. Choose paths that describe the domain and intent. When `/akili-propose add-remember-me` receives a bare change name, it defaults to `docs/specs/changes/add-remember-me/`. When it receives a nested path such as `bugfix/login-redirect`, it uses that path directly.

Common spec paths:

```text
docs/specs/loan/
docs/specs/changes/add-remember-me/
docs/specs/enhancements/renewals/
docs/specs/admin/user-management/
docs/specs/bugfix/login-redirect/
docs/specs/seo/example.com/
```

## Requirement Delta Preview

Proposals can include a lightweight delta preview. This makes reviews faster for brownfield work:

```markdown
## Requirement Delta Preview

### ADDED Requirements

- The system SHALL allow users to opt into extended sessions.

### MODIFIED Requirements

- Session expiration changes from a fixed timeout to configurable timeout policies.

### REMOVED Requirements

- Legacy session persistence behavior is removed after migration.
```

During `/akili-specify`, these previews become full requirements, scenarios, design decisions, and tasks.

## Writing Good Requirements

Write requirements as behavior contracts, not implementation plans.

Use this shape when possible:

```markdown
### Requirement: Session Expiration

The system SHALL expire inactive user sessions after the configured timeout.

#### Scenario: Idle timeout

- GIVEN an authenticated user has an active session
- WHEN the session remains inactive past the configured timeout
- THEN the system invalidates the session
- AND the user must authenticate again before accessing protected pages
- BUT it must NOT invalidate the session if a keep-alive ping was received
- AND IT MUST log the expiration event in the audit trail
```

Good requirements are:

- observable by a user, system, API client, or operator
- measurable enough to test
- equipped with rigorous negative constraints (`BUT it must NOT`) and strict validations (`AND IT MUST`) for boundary cases
- independent from internal class names or library choices
- linked to at least one implementation task
- covered by test evidence or an explicit accepted gap

## Shortcut Paths

For a small, obvious change in a repository with a strong baseline, you may start at `/akili-specify <spec-path>`.

For unclear, risky, cross-functional, or stakeholder-sensitive work, start at `/akili-propose <change-name-or-spec-path>`.

For a new repository, stale documentation, or a major product pivot, start at `/akili-constitution`.

## Practical Example

For a new admin user-management feature:

```text
/akili-constitution
/akili-propose admin/user-management
/akili-specify admin/user-management
/akili-execute admin/user-management
/akili-test admin/user-management
/akili-validate admin/user-management
/akili-archive admin/user-management
```

For a small login redirect bugfix in an established repo:

```text
/akili-specify bugfix/login-redirect
/akili-execute bugfix/login-redirect
/akili-test bugfix/login-redirect
/akili-validate bugfix/login-redirect
/akili-archive bugfix/login-redirect
```

For a reviewable named change using the default `changes/` path:

```text
/akili-propose add-remember-me
/akili-specify changes/add-remember-me
/akili-execute changes/add-remember-me
/akili-test changes/add-remember-me
/akili-validate changes/add-remember-me
/akili-archive changes/add-remember-me
```

---

## Context Discipline (when to /compact, when to /clear)

AKILI's file-based design exists precisely so that **conversation context is disposable at phase boundaries**: everything durable — specs, `execution.md`, `tasks.md`, guides, the kaizen entry files and their digest — lives in the repository, and `/akili-resume` rebuilds a session from files alone. That inverts the usual economics: resetting context is nearly free *at a boundary* and expensive *mid-task*, so the discipline is about **where**, not whether.

The agent **cannot** run `/compact` or `/clear` — those are user commands in the host. What the methodology does instead is have commands **recommend the right action at the right moment** (context checkpoints), the same pattern as model checkpoints:

| Moment | Checkpoint says | Why it is safe |
|---|---|---|
| After `/akili-archive` | `/clear`, then fresh session for new work | The cleanest boundary in the methodology — the spec is closed and fully externalized |
| After `/akili-constitution` approval | `/clear`, then the next command | The baseline docs, guides and `.agents/` are on disk, once every decision given in chat is written there |
| After `/akili-propose` approval | `/clear`, then the next command (`/akili-specify <spec-path>`) | The proposal is on disk, once every decision given in chat is written there. A line, never a pause |
| After `/akili-specify` approval | `/clear`, then `/akili-execute <spec-path>` fresh | Execution reloads everything from the spec files; nothing it needs lives only in chat |
| `/akili-execute` Step 5 (between tasks) | `/compact` (keep session) or park + `/clear` + `/akili-resume` | Task state is fully in `execution.md`/`tasks.md`; between tasks the conversation holds nothing irreplaceable |
| After the last `/akili-execute` task | `/clear`, then `/akili-test`, or what the LITE rules name | Results are in `execution.md`/`tasks.md`. A line, never a pause |
| After `/akili-validate` | `/clear`, then the next command (the archive command) | The verdict is on disk, once every decision given in chat is written there. A line, never a pause |
| Mid-task, context critically low | Not a checkpoint — the Leader's **wind-down protocol** governs: finish or park `[~]` with full history, write the audit trail, stop | Mid-loop is exactly where resetting destroys working state |

Host specifics: Claude Code has `/compact` (trim, keep session) and `/clear` (full reset) plus automatic compaction as a safety net. Other hosts have their own equivalents — per the methodology's own rule, **name them only when confirmed for the user's installed version, never by guessing**.

### Context Loading Policy

**Each file is loaded once, when a rule asks for it, and only the part that rule names.** [`context-loading.md`](../.claude/skills/software-architect/references/context-loading.md) lists what specify, execute (Leader, Implementer, Reviewer) and validate load, when, and how much. `/akili-specify`, `/akili-execute` and `/akili-validate` read their part at their first step.

| Rule | What it means |
|---|---|
| Once per run | A run is one command in one session. A methodology reference is not read again for each task. |
| Read it again | The file changed, another section is needed, or its exact words are quoted. |
| After compaction | After compaction, or in a cleared or resumed session, every section whose trigger already fired for the open work is read first. A summary is not the rule. |
| Owners win | The policy is an index. Where it and a command, persona or skill differ, that owner applies. |
| Checks stay | Reading less never skips a check, gate, review or override. |

If the file is missing, the command continues with its own rules.

---

## Multi-Spec Parallel Execution (fleet of sessions)

When one large proposal decomposes into several **independent** specs, they can be attacked in parallel — each spec in its own git worktree and branch, each running a **complete AKILI session** (its own Leader → Implementer → Reviewer loop), coordinated from a principal CLI. This is a different axis than the Leader's task fan-out: the unit of parallelism is a whole spec, and the coordinator is a **dispatcher of specs, not a Leader of tasks**. The coordinator's rules are in `software-architect` → `references/leader-dispatch.md`, *Coordinating a fleet of sessions*; if that file cannot be read, no fleet starts.

```text
Principal CLI (coordinator/dispatcher)
├── worktree spec-a  (branch: spec/a) → full AKILI session: /akili-execute a
├── worktree spec-b  (branch: spec/b) → full AKILI session: /akili-execute b
└── worktree spec-c  (branch: spec/c) → full AKILI session: /akili-execute c
     … then serial merges back, in dependency order
```

**Preconditions — all four, or the pattern does not apply:**

1. **Spec-level independence, decided at decomposition time, persisted in `family.md`, not at dispatch time.** When the specs originate from a chunked proposal, their `Parallel-safe` and `Depends on` columns in the parent `family.md` manifest (schema: `/akili-constitution` Step 7 general-setup templates) are the source for this precondition — the coordinator reads them, it does not re-derive independence. The underlying test is still the two-part one: disjoint files AND no shared build output/ports/dependency coupling *between the changes*. Specs that touch a shared contract go serial, in dependency order; specs with no manifest (flat specs) still need this judgment made explicitly before dispatch.
2. **`Approval Mode: pre-approved`** recorded in each spec's Document Control. A background session with interactive gates waits forever for a human who is not watching that terminal. The closed list of hard stops in `/akili-propose` Step 1 *Approval Mode* still stops each child — see the escalation rule below.
   **Per-host launch:** in Claude Code, start each child with `claude -p "/goal <condition>"`, using the canonical condition from the Unattended Mode block in `/akili-execute` Step 5 rather than a rewritten one — the loop runs to completion in that single invocation ([docs](https://code.claude.com/docs/en/goal.md)). In Google Antigravity, put the spec-completion goal and the same exception contract in the dispatch brief: the agent pursues the mission autonomously and produces artifacts, and completion is verified by you from those artifacts — the platform evaluates no completion condition ([source](https://antigravity.google/blog/introducing-google-antigravity)). For OpenCode there is no verified equivalent, so this guidance makes no claim. For Grok CLI none was checked, so it makes no claim either. For Codex, `/goal` gives Codex a persistent target to track while a larger task runs, and Codex "keeps the goal attached to the active chat while work continues" (<https://learn.chatgpt.com/docs/cli/slash-commands>, `Last verified: 2026-09-17`) — not a condition-evaluated loop that starts another turn — there is no verified equivalent for autonomous multi-turn dispatch; this guidance makes no claim beyond ordinary invocation, where a command installed as a skill is invoked `$akili-<name>` (`Last verified: 2026-09-16` — https://learn.chatgpt.com/docs/build-skills: "type `$` to mention a skill"). For Cursor there is likewise no verified unattended equivalent — its `goal`/`loop`/`autopilot` built-ins are observed to exist (cursor-agent 2026.09.26-dd393fe, 2026-10-01), but no cited source documents one looping on a condition — so this guidance makes no claim beyond ordinary invocation, where a command installed as a skill is invoked `/akili-<name>` (<https://cursor.com/docs/context/skills>, `Last verified: 2026-10-01`: "Skills can also be manually invoked by typing `/` in Agent chat").
3. **Worktree cost amortized.** Each worktree pays a fresh install/build. A 2-task spec does not earn one; a 10-task spec does.
4. **A dispatch mechanism with the delivery chain honored** — Orca orchestration when the project's Skill Map lists it (preferred: structured messages, worker_done waits), or terminal-driven sessions (tmux, agent CLIs) as the low-level transport. Same rules either way.

**The coordinator's contract (dispatcher, not Leader):**

| The coordinator does | The coordinator does NOT |
|---|---|
| Verify each target session is live, dispatch each spec with its return path declared (supervised vs handoff, said out loud) | Adjudicate Reviewer FAILs inside a child session — that is the child Leader's job |
| Enforce the delivery chain per child: send verified at the target (`terminal show`-equivalent), **idle ≠ delivered** (poke once on idle-without-report) | Read child `execution.md` files cover to cover — it consumes each child's bounded completion report |
| Receive per-spec completion reports (bounded summaries: final status, tasks done, verification evidence pointer, branch name) | Re-derive or re-verify the child's work — commit to the delegation |
| Escalate child exceptions (HALT / Pivot / tripwire) to the user — exceptions always reach a human, `pre-approved` never absorbs them | Absorb a HALT silently or "fix" a child's blocker itself |
| Once the user has approved the merge phase (at launch or before the first merge), order and execute the **serial merge phase** in dependency order, with an integration verification after each merge | Merge in parallel, or merge a branch whose spec did not reach a PASS/validated state |

**Width and waves at spec scale:** the same landing physics binds. Implementation parallelizes; **integration does not** — N branches means N serial merges plus integration verification, and each child's completion lands in the coordinator's one context. Default **2 concurrent spec sessions, at most 3**; a proposal that chunks into six specs runs as waves (2–3, merge, next wave), never as a six-wide fleet. Wave composition and merge order follow the `family.md` manifest's `#` (build order) and `Depends on` columns, not folder-discovery order. Merges happen between waves, so each wave starts from a master that already contains the previous wave — which also catches cross-spec drift early, while it is one merge old instead of six. Merging into a shared branch is a hard stop: a general mandate does not approve a merge into a shared branch, so the merge phase needs the user's approval first, at launch or before the first merge.

**Recovery is per-worktree and already solved:** a dead or interrupted child session is resumed in place with `/akili-resume` in its worktree — its `execution.md` is the handoff, exactly as in single-session work. The coordinator's own state is small by design (dispatch log + reports received), so it should be trivially reconstructible; keep it in a file, not in conversation.

---

## Advanced Engineering Capabilities

To support robust, long-term development cycles, AKILI includes the following specialized workflows:

### 1. Spec-to-Code Traceability (Git & Comments)
To establish high-traceability between spec files and source code:
* **Commit Messages:** Every commit made during `/akili-execute` must be prefixed with `[SPEC:<spec-path>]` (e.g. `git commit -m "[SPEC:changes/add-remember-me] implement secure cookie storage"`).
* **Comment Tracing:** For complex algorithms, API entry points, or core models, developers/agents should place a reference comment: `// @akili-spec <spec-path>`.

### 2. Specification Drift Auditing (`/akili-audit`)
Run `/akili-audit` independently to verify that the active codebase reflects active documentation. The command writes one report per run at `docs/specs/audits/drift-<YYYY-MM-DD>[-<safe-branch>][-N].md` — the branch slug added when the run is off the default branch or the default branch cannot be resolved, a numeric suffix on a same-day collision — so parallel runs coexist instead of overwriting one another. Readers take the most recent `drift-*.md` report by its `Date of Audit` header (ties broken by the newest filename, never filesystem mtime) and fall back to a legacy `docs/specs/drift-report.md` only when the directory holds no `drift-*.md` file; a `security-*.md` index in the same directory is never read as a drift report. Each report details:
* **Stale Specifications:** Documented endpoints/modules missing from code.
* **Undocumented Code:** Active code additions completely missing from the PRD, UX/UI design, or TRD docs.
* **Styling/Architecture Violations:** Active code violating styling tokens or engineering guidelines.
* **Agent Guide Drift:** Modules lacking a needed child `CLAUDE.md`/`AGENTS.md`, child guides missing from the parent's `## Module Guides` index, or root-guide structure descriptions that no longer match the codebase.

### 2b. Repository Security Auditing (`/akili-security`)
Run `/akili-security` independently, outside the spec lifecycle, for a gated security audit of the repository. The plan gate stops on every run, and the routing gate stops whenever it is reached (only a run that writes an index reaches it); the run is static-only unless sandboxed execution is approved for that run. For a repository with an LLM surface, an [optional LLM assessment](commands/akili-security.md#optional-llm-assessment) after validation sends requests to an endpoint you authorize, behind its own gate. Full findings stay in a run directory (always outside the target); the only tracked repository content the command writes is a redacted index at `docs/specs/audits/security-<YYYY-MM-DD>[-<safe-branch>][-N].md`. That index sits beside the drift reports but is never a drift source. Each confirmed finding the user selects is routed to a Bug proposal (`/akili-propose bugfix/security-<YYYY-MM-DD>-r<N>-s<n>`), which then follows the Bug Track. See [the command page](commands/akili-security.md) for residual risk and disclosure. It is not supported on native Windows (the vendored validators fail closed there); run it from WSL, Linux or macOS.

### 2c. Social Marketing (`/akili-marketing`)
Run `/akili-marketing <mode>` independently, outside the spec lifecycle, to draft social marketing for LinkedIn, Instagram and Facebook as reviewable Markdown under `docs/marketing/`. Seven modes: `brand` (brand voice and the foundations: ideal customer, ideal follower, offer, message), `angles` (the map of customer angles per content pillar), `campaign` (brief and plan), `calendar`, `post`, `review` and `repurpose`. The files it writes are `brand-voice.md`, `angles.md`, `campaigns/<slug>/{brief,plan,calendar}.md`, `calendar-<YYYY-MM>.md` and `posts/<YYYY-MM-DD>-<slug>.md`. A `campaign` plan slot names an approved angle ID (optionally a second), an approach out of five and three hook candidates; `post` records the approved angle ID(s) and an approach, and drafts with the one hook you pick of three. Neither cites an angle from a pillar section that is not validly `approved`, and no mode drafts a post for every angle times every approach. It drafts only and never publishes: each post ends at a copy-paste block that you place by hand. See [the command page](commands/akili-marketing.md) for the gate and the full mode reference.

**Growth track.** `/akili-seo` and `/akili-marketing` are the growth track: a documentation grouping of two anytime commands, not a command, so the count of anytime commands does not change. What flows between the growth track and the baseline:

| From | To | What flows |
|---|---|---|
| `docs/prd.md` (*Target Personas*, *Problem Statement*, *Customer Objections & Beliefs* if present) | `brand-voice.md` foundations and `angles.md` | `brand` pre-fills the foundations from those sections, each line citing its section, and asks you to confirm or edit; `angles` cites them as sources. Marketing never writes to the PRD |
| `brand-voice.md` (`filled: yes`) and `angles.md` (validly `approved` pillar sections) | `/akili-constitution` Step 2 | Foundations (customer, offer, positioning) and the objections and beliefs of approved pillars are offered as proposed defaults that cite the file; what you do not confirm lands as an Assumption. A `filled: no` voice, a `draft` pillar section and any post are never a source |
| User-supplied material (including a filled brand voice or an approved angles map) | `docs/prd.md` *Customer Objections & Beliefs* | `/akili-constitution` Step 3 may write this optional section only from material you supplied, with its source; with none it is omitted or reads `none supplied` |
| `/akili-seo` report | none | No data flows from the SEO report into marketing or the baseline |

### 2d. Pull-Request Review (`/akili-review`)
Run `/akili-review [<pr> | <base>..<head> | --staged]` independently, outside the spec lifecycle, to review a pull request, a commit range or the staged changes against its specs with the packaged `pr-review` skill: a filtered and tiered diff, one lens reviewer per lens and chunk, verified findings, and one summary comment. A local run writes the review to a run directory outside the target (the `--ci` form returns it as structured output and writes and posts nothing); PR comments are posted only with `--comment`, behind a confirmation gate, and only through the packaged scripts. It reviews only: it never edits target source, runs target code, commits, pushes, approves a PR or requests changes. A `docs/specs/reviews/` history file is written only with `--record` (or `history: true` in `.akili/review.yml`). Confirmed critical findings can be routed to a Bug proposal through `/akili-propose` in a local run. See [the command page](commands/akili-review.md) and [the skill page](skills/pr-review.md).

### 3. The Pivot Protocol
If discovery during `/akili-execute` invalidates requirements or design rules:
1. Mark the current task in `tasks.md` as `[~]` (blocked).
2. Append a `## Pivot Record: <Task ID>` under `execution.md` explaining the conflict, technical constraints, and proposed options.
3. Update `requirements.md`, `design.md`, and/or `tasks.md` in the spec folder.
4. Obtain user sign-off on the pivot before resuming execution.

### 4. CodeGraph Refresh Trigger
When compiling the `archive-summary.md` and moving folders to the archive via `/akili-archive`:
* The agent detects if `.codegraph/` configuration folders are present.
* The agent reminds or executes the re-indexing command (e.g., `codegraph index`) to guarantee semantic search utilities remain highly functional for subsequent sessions.

### 5. Automated Test Reporting (`scripts/parse_tests.js`)
Rather than manually compiling assertion results during `/akili-test`:
1. Execute tests outputting to JSON (e.g. `jest --json --outputFile=jest-results.json` or `vitest --reporter=json`).
2. Run `node <path-to-akili>/scripts/parse_tests.js jest-results.json` to generate the AKILI matrix table automatically for inclusion inside `test-report.md`.

### 6. Multi-Agent Harness (`/akili-execute` Triad and `/akili-test` Testers)

`/akili-execute` is implemented as a multi-agent orchestration rather than a single-agent script. The Leader role does not write production code; it delegates implementation and audit to two subordinate roles, then enforces a strict PASS/FAIL gate before the task advances.

**Roles** — all three live in the project's `.agents/` directory, scaffolded by `/akili-constitution` (for a spec with a `Profile` row, the installed templates are used when `.agents/` is missing):

| Role | File | Responsibilities |
|---|---|---|
| Leader | `.agents/leader.md` | Picks the next eligible task, delegates work, enforces the rework loop, updates `tasks.md` and `execution.md`, commits with `[SPEC:<spec-path>]` |
| Implementer | `.agents/implementer.md` | Writes code strictly within task scope, applies design tokens from `docs/ux-ui/design.md`, runs the verification command before reporting |
| Reviewer | `.agents/reviewer.md` | Read-only diff audit against requirements, design tokens, and the TRD; outputs a structured PASS or FAIL with *Discovered Issue*, *Violated Rule*, and *Remediation Suggestion* |

**Loop:**

```text
Leader picks the next task → spawns Implementer with task + persona
Implementer writes code, runs verification → reports back
if the Implementer reports STATUS: CHECKPOINT: no Reviewer; Leader respawns a fresh Implementer with the report, at most twice per task; a third checkpoint → HALT
Leader re-runs the whole verification (pre-review gate): no Reviewer before the gate allows it; each command once, falsifiers not repeated
  outcomes FAIL, continuation, NOT GREEN and VERIFIED, their conditions and their order are defined in /akili-execute Step 2.3, Pre-review gate (table: execute-exceptions.md, section Gate)
  cost: FAIL uses an attempt; a continuation and NOT GREEN use none; NOT GREEN sets the task [~] and goes to the user
If the gate allows it: Leader extracts git diff → spawns Reviewer with diff + persona and the whole brief in the spawn message, unless Review intensity (Step 2.3) is met and no override applies
Reviewer returns STATUS: PASS, STATUS: FAIL, or STATUS: FATAL_FAIL

if PASS, or the gate allows it and Review intensity is met with no override → append execution.md, then update tasks.md, commit, advance (closes as REVIEW_SKIPPED when no Reviewer ran, after one run of the falsifier)
if FAIL and attempts < 3 → respawn Implementer with the Reviewer's structured findings (or the re-run's MISMATCH evidence when no Reviewer ran)
if FATAL_FAIL → abort loop immediately, mark task [~], trigger Pivot Protocol
if 3 consecutive FAILs → HALT, mark task [~], present audit trail
```

**Why this exists:**

- **Eliminates confirmation bias.** The same agent that writes code does not also approve it.
- **Keeps each context tight.** Each role sees only the slice of spec it needs.
- **Hard PASS/FAIL gate.** Design tokens, requirements conformance, and stability are enforced before the task is marked `[x]`.

**Guardrails & Token Optimization:**

- **Maximum retries.** A hard ceiling of 3 rework attempts per task.
- **Fail-Fast (FATAL_FAIL).** Reviewer aborts the loop on critical architectural violations to save tokens.
- **Diff-Only Review.** The Reviewer reads only the git diff to drastically reduce context window size.
- **Structured feedback.** The Reviewer's FAIL report is forwarded unchanged to the next Implementer spawn.
- **Pivot Protocol takes precedence.** If discovery proves the spec itself is wrong, the loop stops immediately; rework retries are not consumed on a broken spec.

**Cross-tool compatibility:**

The `.agents/` directory is pure Markdown + YAML frontmatter and is resolved relative to the active workspace, so the harness runs under Claude Code, OpenCode, Google Antigravity, Codex, Cursor, and Grok CLI. Claude Code and OpenCode delegate through the Step 8E wrappers when present — each wrapper loads its own `.agents/<role>.md`, so the Leader neither re-reads nor re-sends persona content — and fall back to sub-prompt contexts seeded with the persona files when no wrappers exist. **Antigravity resolves agents one level deeper** — it discovers them under `.agents/agents/` and invokes them with `invoke_subagent`, which also requires `subagent: true` in the wrapper's frontmatter, so a persona left at the root of `.agents/` is invisible to it. [Step 8E](commands/akili-constitution.md) generates the nested wrappers, which stay thin and point back at the same persona files. **Grok CLI** reads its own wrappers from `.grok/agents/` and takes the commands and skills from the `.agents/skills/` tenant or `~/.agents/skills`. **Codex resolves a third tenant** — its repo-scope Agent Skills root is `.agents/skills/`, holding the AKILI commands and packaged skills installed with `akili install --tool codex --local`; Codex scans `.agents/skills` in every directory from the current working directory up to the repository root, plus the user-scope `$HOME/.agents/skills` (`Last verified: 2026-09-16` — https://learn.chatgpt.com/docs/build-skills). **Confirmed live 2026-09-17 (codex-cli 0.154.0):** asked to enumerate every non-`akili-` skill it can see, Codex did not surface `.agents/<role>.md` (or an `akili-<role>` name) as a skill — the tenant is collision-free. **Cursor adds no tenant of its own:** it reads the existing `.agents/skills/` tenant (above) plus `.claude/skills`, `.claude/agents`, and `.codex/agents` through its documented compatibility roots, and its own Step 8E wrappers live under the separate `.cursor/agents/` path (<https://cursor.com/docs/context/skills>, `Last verified: 2026-10-01`: "For compatibility, Cursor also loads skills from Claude and Codex directories").

One repo can hold all four tenants without collision — no file name is shared:

| Path | Tenant | Written by |
|---|---|---|
| `.agents/<role>.md` | AKILI personas (all hosts) | `/akili-constitution` Step 7 |
| `.agents/agents/akili-<role>/agent.md` | Antigravity wrappers | Step 8E (Antigravity) |
| `.agents/skills/<name>/SKILL.md` | Codex, Cursor, Grok CLI and Antigravity repo-scope skills | `akili install --tool codex\|cursor\|grok\|antigravity --local` |
| `.agents/model-routing.json` | Model-routing answers (all hosts) — what a later `akili routing` run re-reads | `akili routing` (Step 8C); the inline fallback writes none |

**`/akili-test` — Leader → Tester(s):**

`/akili-test` uses the same Leader pattern with a fourth persona, `.agents/tester.md`, and a token-aware **Deployment Rule**. The Leader partitions testing into suites (backend unit, frontend unit, integration, E2E) and decides how many Testers to spawn:

| Situation | Action |
|---|---|
| Lite depth or a single trivial suite | Run **inline** — no spawn (cheaper than delegating) |
| Standard/Full with one substantial suite | One Tester |
| Multiple **independent** suites | One Tester per suite, **in parallel** |
| Suites sharing files/fixtures | Testers run sequentially |

A LITE spec does not owe `/akili-test`. When a criterion is waived, the spec escalated or the last review of a [live change](#live-software) was waived, `/akili-test` and `/akili-validate` are owed. You may still run it, and it then runs in full.

Each Tester gets only its suite's requirements, scenarios, and test command (never the full spec set), explicitly covers negative constraints and strict validations, runs a bounded 3-attempt self-correction inner loop, and returns `STATUS: PASS`, `STATUS: FAIL`, or `STATUS: PRODUCT_BUG` — keeping a correct test red on a genuine product defect instead of rewriting it to pass. The Leader aggregates the per-suite coverage slices into the `test-report.md` requirement-to-test matrix. Ideally a Tester runs on a different model than the Implementer that wrote the code (author ≠ tester).

### 7. Capability-Tier Model Routing

Each AKILI-SPECS phase has a different dominant demand, so AKILI routes phases to models by **capability
tier** rather than using one model everywhere. Six tiers — **T1 Architect, T2 Coder, T3 Auditor,
T4 Context-Ingest, T5 Fast-Cheap, T6 Multimodal** — map to the phases:

| Phase / Role | Tier |
|---|---|
| `/akili-constitution` | T4 + T1 |
| `/akili-propose`, `/akili-specify` (requirements/design/tasks) | T1 |
| `/akili-quick` | T2 |
| `/akili-specify` (UX/UI design) | T6 |
| `/akili-execute` Leader / Implementer / Reviewer | T1 / T2 / T3 |
| `/akili-test` Leader / Tester(s) | T1 / T2 |
| `/akili-validate` | T3 |
| `/akili-audit` | T4 + T3 |
| `/akili-archive` | T5 |

A single editable registry binds each tier to a model **per tool** (Claude Code, OpenCode, Antigravity, Codex, Cursor, and Grok CLI),
using **floating aliases** (`opus`/`sonnet`/`haiku`) wherever they exist so the registry survives
model generations without edits. `/akili-constitution` (Step 8C) asks the routing questions in chat
and runs `akili routing`, which writes a fenced `## Model Routing` copy into the project's root
`AGENTS.md` (an inline fallback writes the same section by hand when the CLI is absent or older).

Routing operates at two levels:

* **Enforced (subagents):** `/akili-constitution` Step 8E can generate tool-native agent wrappers
  (`.claude/agents/akili-{leader,implementer,reviewer,tester}.md` in Claude Code, agent config in
  OpenCode, `.agents/agents/` in Antigravity, `.grok/agents/` in Grok CLI) that pin each persona to its tier's model, where the host accepts a value for it. `/akili-execute` and `/akili-test` prefer
  those named agents — so **author ≠ auditor** (Reviewer model ≠ Implementer model) holds by
  configuration on the fan-out where most tokens are spent.
* **Guided (main loop):** every command emits a one-line, never-blocking **model checkpoint** in
  its setup step when the phase's tier maps to a different model than the current session.

No `model:` frontmatter on commands and no installer changes. `/akili-audit` reports **Model
Registry Drift** (stale model names, dated pins where an alias exists, wrappers contradicting the
registry, and wrappers, `.agents/model-routing.json`, and the `## Model Routing` section disagreeing
after an `akili routing` run). See [model-routing.md](model-routing.md) for the tiers, principles, and the default
registry.

### 8. The Kaizen Loop

Other methodologies execute specs. **AKILI learns from every spec.**

AKILI embeds Kaizen (改善 — *kai* change, *zen* better) — continuous improvement through small, disciplined steps — as an executable
retrospective inside `/akili-archive`, powered by the packaged `kaizen` skill (authored by
Juan Carlos Cadavid — jcadavid.com, inspired by the Kaizen Institute glossary, Robert Maurer's small-steps method, and INTI's *Emprendiendo Kaizen*). Every `/akili-archive` automatically runs a bounded retrospective — no extra command, no extra ceremony. The loop runs in **two phases with two different homes**, so
parallel branches never contend for the same file.

```text
┌─────────┐    ┌─────────┐    ┌──────────────┐    ┌──────────┐
│ MEASURE │ ─▶ │  LEARN  │ ─▶ │ STANDARDIZE  │ ─▶ │  RECORD  │
│ rework, │    │ 0–3 root│    │ propose the  │    │ one entry│
│ pivots, │    │ -cause  │    │ 1–3 line edit│    │ file per │
│ bugs    │    │ lessons │    │ branch-gated │    │ spec     │
└─────────┘    └─────────┘    └──────────────┘    └──────────┘
   every /akili-archive, on any branch · docs/specs/kaizen/<slug>.md
                              │  pending items
                              ▼
                    ┌──────────────────────┐
                    │      APPLY MODE      │
                    │ HITL menu · approved │
                    │ edits · digest       │
                    └──────────────────────┘
   apply-capable branch · refreshes ## Active Lessons for the next spec
```

**Retrospective phase — any branch.** Every archive runs one bounded pass:

* **Measure:** hunt waste (MUDA) in the spec's own evidence — Reviewer rework attempts, pivots,
  PRODUCT_BUGs, severe judgment-day findings, validation WARN/FAIL, drift (the most recent
  `drift-*.md` report under `docs/specs/audits/`; a `security-*.md` index and a `modern-web-*.md` report are not drift sources).
* **Learn:** distill 0–3 lessons, each with a named root cause and cited evidence (Gemba: real facts, never speculation). Generic lessons
  are banned; a clean spec records a one-line clean-run entry instead. A root cause that already
  exists becomes a `digest-update` pending item, never a duplicate lesson or a live digest edit.
* **Standardize:** propose one 1–3 line edit per lesson to constitution guides, `general-setup`
  templates, design tokens, or `.agents/` personas — small steps, never rewrites. The proposals are always presented for review;
  whether they are *written* is gated on the branch — **no shared file is edited from a spec
  branch, or from the default branch while an `Integration Branch:` pin exists, approved or not**,
  and on the apply-capable branch every such edit still requires approval, which a `pre-approved`
  mandate gives for that spec's own items.
* **Record:** write one entry file per spec at `docs/specs/kaizen/<safe-spec-slug>.md`, carrying the
  metrics, the lessons, the sub-threshold `## Noted, not a lesson` signals, and the pending-item
  queue. Two branches archiving in parallel produce two distinct files and zero conflicts.

**Apply phase — the apply-capable branch only** (the pinned integration branch when the
`Integration Branch:` pin exists, otherwise the default branch — never both). Reached through the
skill's **Apply Mode** ("apply pending kaizen standardizations"; steps in the skill's
`references/apply-mode.md`), offered automatically by
`/akili-archive` when it already runs there, and surfaced with its count and highest severity by
`/akili-resume`. It works the whole backlog through the approval menu, re-verifies each approved
item before writing it (closing a refuted one as `superseded` instead), applies what was approved,
allocates ADR numbers for `trd-adr` items at that moment, collects approved Methodology items into
one upstream report (flipping them to `upstreamed`), and refreshes `docs/specs/kaizen-log.md`'s
capped `## Active Lessons` digest (10 rows max, normalized first) — the only part other commands
read, and written by this phase alone.

Lessons target the **Product** (this project), the **Methodology** itself — recorded as a
`Kind: upstream` pending item on any branch, collected into one upstream report at apply time and
flipped to `upstreamed` — or both, so the methodology learns from every tool built with it. The
retrospective never blocks the archive. This is the meaning behind the name: *akili* is Swahili for intelligence, and intelligence that does not learn is not intelligence.

### 9. Skill Binding (Governance)

The packaged skills are curated under a three-level binding taxonomy (see `docs/skills/governance.md`),
which answers *when and how each skill loads*:

* **core** — hard-wired to a precise command step: `kaizen` in `/akili-archive`, `judgment-day` in
  `/akili-specify`'s Review Design gate, `cognitive-doc-design` for every human-facing document,
  `brainstorming` for exploration, `product-manager-toolkit` in `/akili-constitution`,
  `systematic-debugging` in bug flows, `seo-audit` in `/akili-seo`, `social-marketing` in `/akili-marketing`, `pr-review` in `/akili-review`.
* **conditional** — loaded when the work touches its domain: Impeccable (through `impeccable-bridge`) leads UI work and `ui-ux-pro-max` / `frontend-design` /
  `stitch-design` / `open-design` / `gsap-animation` serve the activities the design routing matrix (`impeccable-bridge` → `references/design-routing.md`) assigns them, `video-production` for a spec whose Document Control records `Deliverable: video` (it stops at the availability gate when the environment-provided `hyperframes` router is missing: a `Deliverable` selector stops at its gate). Modern Web Guidance is environment-provided too, but a web UI task's `platform mwg` route and the typed `/akili-audit modern-web` mode never stop: they continue without it and report `not run` (see [impeccable-bridge](skills/impeccable-bridge.md#modern-web-guidance-environment-provided)).
* **stack** — framework/platform skills (`angular-developer`, `golang-pro`, `java-springboot`, `nestjs-feature` (leads the `nestjs*` set), `shadcn-ui`,
  `aws-serverless`, …) are never hardcoded into commands. `/akili-constitution` Step 8D writes a
  `## Skill Map` into the project's `AGENTS.md`/`CLAUDE.md` from the detected stack;
  `/akili-specify` derives each task's required skills from that map; the Leader passes them to the
  Implementer/Tester via dynamic skill loading. For backend work, which skill leads each decision is
  set by the backend routing matrix (`software-architect` → `references/backend-routing.md`); the stack skill supplies the idiom.

Every skill preserves its original author and license; AKILI adaptation is recorded as `adapted-by`
in the skill frontmatter. Curation by Juan Carlos Cadavid — jcadavid.com.

### 10. Video Deliverables

A spec whose `Deliverable` is `video` runs the same lifecycle with video-specific gates. The packaged `video-production` skill bridges AKILI phases to HyperFrames, which you install yourself; the skill stops at its availability gate when HyperFrames is missing. Details: [video-production](skills/video-production.md).

* `/akili-propose` records `Deliverable: video` beside `Type`.
* `/akili-specify` runs in Video Mode.
* `/akili-test` plans a render evidence suite in place of unit and E2E suites.
* `/akili-validate` requires a final look at the draft render, then the delivery render.

### 11. Diagram Slots

Baseline and design documents carry named diagram slots. The packaged `diagram-design` skill fills each as inline Mermaid (canonical) and, when Archify is installed, links an interactive view. Archify is optional and user-installed; without it the slot stands as Mermaid. Details: [diagram-design](skills/diagram-design.md).

* `/akili-constitution` Steps 3-5 fill the PRD, UX/UI and TRD slots whose condition holds (the TRD's C4 Context and C4 Container are always filled).
* `/akili-specify` Step 2.1 fills `design.md` slots when the design is architecturally significant.
* `/akili-archive` Step 2 loads the skill only when the spec has a `diagrams/` folder or slot, to link the spec's views and list baseline slots the design made stale as follow-ups; it fills none.

### 12. Pre-Deploy Gate

A spec that ships or changes a deployed service, API, webhook, web platform or worker, or the configuration that exposes one, records `Deployed Surface: yes` and passes 15 controls before production traffic; any other spec records `no` with a reason. Each control is `PASS`, `FAIL`, `PENDING` or `N/A`, and production traffic stays closed until the verdict is `CLEARED`. Details: [software-architect](skills/software-architect.md#pre-deploy-gate) (`references/pre-deploy-gate.md`).

* `/akili-constitution` Step 6C records the project's mechanism per area in the *Pre-Deploy Baseline* of `docs/infrastructure.md`.
* `/akili-specify` records the row and, when `yes`, plans requirements, mechanism and owning task per control, plus the release step in `design.md`.
* `/akili-execute` verifies the target environment and account before any deploy, whatever the row says, and keeps production traffic closed while the gate is not `CLEARED`.
* `/akili-test` plans a pre-deploy gate suite with the negative checks that can run locally or in a non-production environment the spec names.
* `/akili-validate` decides the verdict; for a LITE spec the `/akili-execute` close does, unless `/akili-validate` is owed.
* `/akili-archive` treats a gate that is FAIL, BLOCKED or absent as not ready and carries `PENDING` checks as follow-ups.

The controls, summarised by area:

* **Perimeter:** abuse throttling on every reachable route, only declared HTTP methods, no way around the edge.
* **Authentication and authorization:** a route inventory with access classes and least privilege, verified webhook signatures, server-side admin checks, justified and capped public read-only access.
* **Headers and CORS:** HTTPS only with the headers that fit the service type; CORS for named origins only or off, with a wildcard only for a justified public read-only route without credentials.
* **Privacy, secrets and observability:** logs without PII or secrets, redacted query strings, no secrets in git, packages or logs, a deploy that verifies its target.
* **Monitoring and health:** health and error responses expose no internals; alerts are registered before production traffic opens.

## Methodology Contract

- **User-Facing Summaries:** All major commands (`/akili-propose`, `/akili-specify`, `/akili-execute`, `/akili-validate`, `/akili-test`, `/akili-constitution`) generate a short, digestible summary on the screen before proceeding to the next step, ensuring developers always understand what the agent just did.
- `/akili-constitution` establishes the project baseline docs (`docs/prd.md`, `docs/ux-ui/design.md`, `docs/trd/trd.md`, `docs/infrastructure.md`) and `docs/specs/general-setup/` templates, and scaffolds the project `.agents/` harness (Leader, Implementer, Reviewer, Tester).
- `/akili-propose` creates a lightweight proposal before full specification. Evaluates massive instructions for **Scope Chunking** to split work into manageable modules. Integrates with **Figma MCP** and **Jira MCP** to extract visual context, requirements, and user stories.
- `/akili-specify` must follow those templates when generating module specs (a LITE spec can run without them). Enforces **Human-in-the-loop (HITL)** approval pauses after Requirements, Design, and Tasks (a LITE spec has one approval over the three). Promotes rigorous BDD scenarios (`BUT it must NOT`, `AND IT MUST`), allows blind adversarial design reviews via the `judgment-day` skill, outputs a final **Lines of Code (LOC) estimate** to recommend a safe Pull Request strategy, and explicitly injects **Design Impact** rules (from Figma contexts) into UI tasks and components.
- `/akili-execute` orchestrates a Leader → Implementer → Reviewer rework loop (max 3 retries) to implement tasks from an approved spec path. For a LITE spec with no waived criterion it also writes `test-report.md` and `validation-report.md`.
- `/akili-test` runs a Leader → Tester(s) harness: the Leader partitions testing into suites and delegates each to a Tester subagent (inline for trivial/Lite work; one Tester per independent suite, in parallel, otherwise). It validates requirement-to-test traceability, explicitly checking for negative constraints and strict boundaries.
- `/akili-validate` audits implementation conformance against the spec (including rigorous boundary validations) and constitutional baseline.
- `/akili-archive` preserves completed specs under `docs/specs/archive/` after validation, runs the Kaizen retrospective (measure → learn → standardize → record) into one entry file at `docs/specs/kaizen/<safe-spec-slug>.md`, syncs agent guides (child `CLAUDE.md`/`AGENTS.md` + the parent `## Module Guides` index) from the spec's `## Constitution Impact` notes, and recommends a CodeGraph re-index. Off the apply-capable branch (a spec branch, or the default branch while an `Integration Branch:` pin exists) the guide, factual-sweep, and TRD/ADR edits are recorded as pending items instead of written, and applied later on the apply-capable branch.
- `/akili-security` operates outside the main spec lifecycle: it audits the repository with the `security-audit` skill, the only tracked repository content it writes is a redacted index under `docs/specs/audits/`, and hands confirmed findings to the Bug Track through `/akili-propose`. An optional, separately gated LLM assessment can follow the audit. It never modifies target source or commits.
- `/akili-marketing` operates outside the main spec lifecycle: it drafts social marketing for LinkedIn, Instagram and Facebook as Markdown under `docs/marketing/` with the packaged `social-marketing` skill, and never publishes. See [the command page](commands/akili-marketing.md).
- `/akili-finops` operates outside the main spec lifecycle: it inventories the IaC sources of a project and estimates their monthly AWS cost at list price with the packaged `finops` skill, writes only under `docs/finops/`, and changes nothing in any account. See [the command page](commands/akili-finops.md).
- `/akili-review` operates outside the main spec lifecycle: it reviews a pull request, a commit range or staged changes with the packaged `pr-review` skill, in a local run writes its review to a run directory outside the target, posts a PR comment only with `--comment` after a confirmation gate, and never edits, approves or blocks. See [the command page](commands/akili-review.md).
- `/akili-seo` operates outside the main spec lifecycle: it provisions Google Search Console ownership for a domain and produces a standalone SEO audit under `docs/specs/seo/<domain>/`. Run it any time after deployment; rerun after major content or schema changes.

**Provenance** (how this repository was first populated; not methodology rules):

- Commands were sourced from the current global Claude command setup.
- Skills were copied with their bundled references and helper assets.

## Host Assumptions

- The host Claude environment can ask follow-up questions to the user during command execution.
- The host environment can load local skills referenced by the commands.
- Repository-specific build, lint, and test commands should be preferred over hardcoded stack assumptions.
