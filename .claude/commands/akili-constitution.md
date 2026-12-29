---
name: akili-constitution
description: Establish or strengthen the project-wide AKILI-SPECS foundation and baseline docs (PRD, UX/UI Design, TRD).
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Establish AKILI-SPECS Constitution

Establish or strengthen the project-wide AKILI-SPECS foundation. This command creates the documentation baseline that all later module-level AKILI-SPECS work depends on.

## Usage

```
/akili-constitution
```

## Behavior

### Step 0: Determine Project Mode and Foundation Setup

**Model checkpoint:** This phase runs best on **T4 Context-Ingest** for repository ingestion and **T1 Architect** for baseline synthesis (if no project registry exists yet, use the packaged default in `docs/model-routing.md`). If the project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) maps that tier to a model different from the current session model, check the direction first — the registry is a floor, not a ceiling: if the session model is the stronger one (e.g. a newer generation than a stale entry), pass silently and flag the registry entry for update instead of recommending a downgrade. Only when the registry model is stronger for this tier, tell the user in one line — e.g. *"Baseline synthesis is T1 — the default registry recommends `/model opus`; you are on haiku"* — and offer to switch (`/model …` in Claude Code, the model selector in OpenCode) at the first approval pause. Never block on this; continuing on the current model is always allowed.

Before classifying the repository, use the `brainstorming` skill to ask the user if this is a new project/MVP starting from 0, or if it is an existing project with an established structure.

Based on the response, classify the repository into one of three modes. The classification is non-destructive — it controls how aggressively the constitution drafts, scans, or preserves existing material.

- **Brand-new project (Seed Setup):** The user is starting from scratch. Prepare the project from 0. There is little or no application code, no stable project documentation, and no prior AKILI-SPECS artifacts.
- **Legacy codebase (Discovery Setup):** The user indicates an existing project structure. Analyze the existing project and explicitly prompt to install CodeGraph (`codegraph init -i`) before proceeding. Meaningful application code, package manifests, infrastructure, tests, routes, components, or prior non-AKILI-SPECS docs exist, but the AKILI-SPECS baseline (`docs/prd.md`, `docs/ux-ui/design.md`, `docs/trd/trd.md`, `docs/specs/general-setup/`) is missing or skeletal.
- **Active AKILI-SPECS project (Safe Update):** the AKILI-SPECS baseline already exists, prior specs live under `docs/specs/`, and an `.agents/` directory may already contain customized personas. The constitution must upgrade weak sections without overwriting customizations.

For all three modes:

1. Ensure `docs/` exists.
2. Ensure `docs/specs/` exists.
3. Ensure `docs/specs/general-setup/` exists (its templates, including `family.md` for spec families, are authored in Step 7).
4. Ensure `docs/specs/kaizen/` exists, scaffolded with a one-line `README.md` stating its role: *one kaizen entry file per spec, written by the `kaizen` skill's Record phase.*
5. Ensure `docs/specs/audits/` exists, scaffolded with a one-line `README.md` stating its role: *one drift report per `/akili-audit` run (`drift-*`) and one redacted index per `/akili-security` run (`security-*`).*
6. **Both READMEs are scaffolding, never content.** A README never counts as a kaizen entry file or as an audit report for any reader: a "most recent report" read that finds only the README must conclude the directory holds none, and a pending-item count over `docs/specs/kaizen/` must skip it.
7. Ensure root `AGENTS.md` exists or is enhanced — the project's single canonical agent guide.
8. `CLAUDE.md` is optional: only ensure it when the project already has one, or when it needs one for a host or toolchain that cannot read `AGENTS.md` directly. When you do ensure it, it must be an `@AGENTS.md` import (see the rule immediately below this list), never a second copy of the guide.
9. Ensure project-level `.agents/` exists with `leader.md`, `implementer.md`, `reviewer.md`, and `tester.md` (see Step 8B).
10. Default behavior is to enhance existing project docs in place instead of creating parallel copies.

The constitutional baseline must cover these files:

- `docs/prd.md`
- `docs/ux-ui/design.md`
- `docs/trd/trd.md`
- `docs/infrastructure.md`
- `docs/specs/general-setup/requirements.md`
- `docs/specs/general-setup/design.md`
- `docs/specs/general-setup/task.md`
- `docs/specs/general-setup/family.md`
- `AGENTS.md`
- `CLAUDE.md` (optional — only when the project keeps or needs one, as an `@AGENTS.md` import)
- `.agents/leader.md`
- `.agents/implementer.md`
- `.agents/reviewer.md`
- `.agents/tester.md`

**Mode-specific drafting policy:**

- **Brand-new:** prompt the user for a seed intent (product idea, target users, stack preference), then draft baselines and `.agents/` from the default templates plus that intent.
- **Legacy:** do not draft the baseline until repository reality has been inspected and summarized. Use CodeGraph or `Grep` to extract components, API surfaces, styling tokens, and module boundaries; synthesize the baseline from that evidence; tailor `.agents/` personas to the detected stack (frameworks, test runner, design tokens).
- **Active AKILI-SPECS:** read existing files and any custom subagent rules; never change project space (the project block and any text outside owned sections) or a `custom-edited` section. Upgrade `.agents/` by replacing owned sections per Step 8B's Safe Update bullet, and fill in missing files.

**Legacy path migration (pre-TRD naming):**

Older AKILI-SPECS baselines used `docs/system-design/design.md` for the UX/UI blueprint and `docs/detailed-design/detailed-design.md` for the technical blueprint. When those legacy paths exist:

1. Treat them as the existing UX/UI Design document and TRD — never draft duplicates alongside them.
2. In Active AKILI-SPECS mode, propose migrating them with `git mv` to `docs/ux-ui/design.md` and `docs/trd/trd.md`, then update every reference in `CLAUDE.md`, `AGENTS.md`, `.agents/*.md`, and `docs/specs/` to the new paths.
3. If the user declines migration, keep the legacy paths and note the mapping in `AGENTS.md` so later AKILI-SPECS commands resolve them correctly.

**`AGENTS.md` is canonical; `CLAUDE.md` is never a prose pointer to it:**

`AGENTS.md` is the project's single agent guide — `## Model Routing`, `## Skill Map`, and every other constitutional section are scaffolded there and nowhere else (Step 8, Step 8C, Step 8D). A root `CLAUDE.md` is optional and, when present, exists only as a compatibility shim for a host or toolchain that cannot read `AGENTS.md` directly.

1. **The shim is an `@AGENTS.md` import, never a summary.** When a `CLAUDE.md` is kept or created, its first line must be exactly `@AGENTS.md`, with any Claude-specific content below the import. Never write a second copy of `## Model Routing` or `## Skill Map` into it.
2. **A prose pointer (`"see AGENTS.md for project conventions"`) is a defect, not a lighter-weight compatibility shim.** When `CLAUDE.md` exists alongside `AGENTS.md`, Claude Code reads `CLAUDE.md` only and does not consult `AGENTS.md` at all — so a sentence that merely names the other file does not point a reader at the guide, it *replaces* the guide with a sentence about the guide, and the project's actual policy silently stops loading. State the mechanism when you write or migrate a `CLAUDE.md`, not just the prohibition: an agent that knows only "don't write prose" will still "simplify" a stray import back into a tidy sentence the next time it touches the file; an agent that knows *why* — the two guides coexist, `CLAUDE.md` wins, prose carries no `@import` — will not.
3. **Do not offer a symlink as an alternative to the import.** The Edit and Write tools refuse to write through a symlink, and a symlink committed to git checks out as a plain text file on Windows unless the checkout has `core.symlinks` enabled — a silent failure mode this methodology's cross-host support cannot assume away.
4. **Version floor and unavailability.** `AGENTS.md` support requires Claude Code **v2.1.277 or later**. It is also unavailable on Amazon Bedrock or other third-party providers, with telemetry disabled, with `disableAllHooks` set, and in the first session immediately after an install or upgrade. In any of these cases, the `@AGENTS.md` import in `CLAUDE.md` is the route that keeps the project readable — never delete an existing `CLAUDE.md` to force the migration.

---

### Step 1: Read Project Context First

Before writing anything, read the repository context carefully:

1. Root `CLAUDE.md` if it exists
2. Root `AGENTS.md` if it exists
3. Package-level `CLAUDE.md` and `AGENTS.md` files if they exist
4. Existing `docs/prd.md`
5. Existing `docs/ux-ui/design.md`
6. Existing `docs/trd/trd.md`
7. Existing `docs/specs/` folders to extract terminology, taxonomy, and prior feature history
8. Any architecture, infrastructure, setup, or product docs already present under `docs/`

Also inspect the codebase to understand:

- Product domain and business model
- Main user roles and workflows
- Current frontend/backend/shared architecture
- Existing visual patterns and design system signals
- Technical constraints already enforced by the repo
- Existing spec taxonomy under `docs/specs/` such as domain, enhancement, bugfix, or epic folders

Do not write generic placeholder documentation when the repository already contains enough context to infer a strong baseline.

**Delegation Thresholds (scout research):** For legacy/existing-project analysis, apply the *Delegation Thresholds* from the packaged `leader.md` template — when inspecting the codebase requires reading **4+ full source files** for a single question (architecture survey, styling-token inventory, module-boundary mapping), spawn a scout/Explore subagent with fresh context and synthesize from its conclusions instead of reading everything inline. CodeGraph lookups (below) do not count toward the threshold.

#### Existing Project CodeGraph Check

For existing projects, prefer CodeGraph for repository analysis when available:

1. If `.codegraph/` exists, use CodeGraph for symbol lookup, architecture context, callers/callees, and impact analysis before broad file scanning.
2. If `.codegraph/` does not exist and the `codegraph` CLI is available, ask the user whether to run `codegraph init -i` before continuing.
3. If the `codegraph` CLI is **not installed**, tell the user in one line — *"CodeGraph CLI not found — install with `npm install -g @colbymchenry/codegraph` (then `codegraph init -i`) for a higher-confidence scan; continuing on `Glob`/`Grep`"* — and continue. Without this line, "unavailable" is a permanent, silent state: the user cannot choose a tool they never hear about, and `akili doctor` only catches it if they think to run it.
4. If CodeGraph is unavailable or the user declines initialization, continue with normal `Glob`, `Grep`, and file reads. **Absence changes the tool, never the scope:** every extraction the scan calls for still runs, at the same depth, via `Glob`/`Grep` and file reads — "no graph" is degraded confidence to *report*, not analysis to *skip*. A scan that silently shrank because the graph was missing is the failure mode this list exists to prevent.
5. Never block the constitution on CodeGraph. Treat it as an optional context accelerator.
6. Do not commit generated CodeGraph databases. Only durable configuration such as `.codegraph/config.json` may be committed when useful.

When CodeGraph is used, summarize the evidence it revealed in the constitution output: dominant languages/frameworks, important modules, entry points, routes/API surfaces, test layout, and high-impact dependencies.

---

### Step 2: Clarify Missing Business Context

If essential product context is missing or ambiguous, ask focused user questions before drafting the documents.

Focus especially on:

- The core problem the product solves
- Primary personas and user roles
- Business goals and expected outcomes
- Success metrics or KPIs
- Scope boundaries and non-goals
- Known constraints, dependencies, and risks
- Infrastructure expectations (e.g., AWS, deployment platforms, architectural rules, specific cloud components required)
- Preferred `docs/specs/` taxonomy when the repo does not already imply one

Use the `product-manager-toolkit` skill's **Customer Interview Guide** and **Hypothesis Template** as the question script. If the user has interview transcripts or raw customer feedback available, offer its `customer_interview_analyzer.py` helper to extract pain points, jobs-to-be-done, and themes before drafting.

Ask only what is needed to avoid unstable assumptions.

- **Marketing seeds (optional):** when `docs/marketing/brand-voice.md` reads `filled: yes`, offer its foundations (customer, offer, positioning) and the objections and beliefs of pillar sections in `docs/marketing/angles.md` that are validly `approved` per `/akili-marketing` `## Invariants`, as **proposed defaults** that cite the file. Whatever the user does not confirm lands as an Assumption carrying that citation, never as settled fact. A `filled: no` brand voice, a `draft` pillar section and any post are never a source.

**Thin-seed protocol (Brand-new mode):** a one-line seed — *"necesito una app para vender carros"* — cannot support a PRD, and the two failure modes are opposite: an unbounded interrogation that exhausts the user, or a fully fabricated product the Step 9 gate rubber-stamps in one "approve". The second is the dangerous one: **everything downstream treats the PRD as constitution, so invented details become binding** — a fabricated PRD is not a draft, it is a false constitution that `/akili-specify` and `/akili-execute` will faithfully obey. Run this instead:

1. **Sufficiency check.** A seed is thin when it leaves ≥2 of these undecided: **(a)** who the users/actors are and which product shape this is (the car-sales seed alone spans C2C marketplace, dealer inventory platform, and classifieds — three different products), **(b)** the 2–4 core v1 flows, **(c)** how success is measured / monetization, **(d)** stack or platform preference, **(e)** hard constraints (region, compliance, integrations).
2. **One bounded clarification round — never an interrogation.** Batch at most **7 questions in a single message**, each carrying a **proposed default** so the user can answer with one word, answer partially, or say "decide tú". No second round unless the answers contradict each other. The defaults are your best product judgment made visible — the user vetoes cheaply instead of authoring from scratch.
3. **Everything the user did not decide lands as a labeled Assumption**, written with the Hypothesis Template, in the PRD's Assumptions section — never silently woven into the prose as settled fact. Step 9's summary lists them so the approval covers what was *decided* and what was *assumed*, distinctly.
4. **A thin seed yields a thin PRD, honestly.** Scope it as an MVP with open questions rather than inventing an enterprise-grade product to fill the template. Fabricated specificity is worse than acknowledged uncertainty: the uncertainty gets resolved in the next cycle; the fabrication gets *built*.

---

### Step 3: Create or Enhance the General PRD

Create or enhance `docs/prd.md` as a concise living document.

**Primary skill:** `product-manager-toolkit` — follow its **AKILI-SPECS Integration** section: the Required PRD structure below is canonical (never substitute the toolkit's own PRD templates); use its North Star Metric framework for "Goals & Success Metrics", jobs-to-be-done for "Target Personas", and its Hypothesis Template for "Assumptions". Write the document following `cognitive-doc-design`: lead with the answer, progressive disclosure, tables and checklists over prose.

**Conditional skill:** load `diagram-design` and fill the PRD slots whose condition holds.

**PRD rules:**

- Lead with the why: problem statement, business context, user need
- Keep it concise and maintainable
- Define measurable success metrics before implementation begins
- Define explicit out-of-scope items
- Use user-centric requirements and user stories
- Use testable acceptance criteria
- Collaborate through assumptions and open questions rather than pretending certainty
- Keep it AI-ready with clean headings and concise bullets

**Pitfalls to avoid:**

- Do not mix goals with requirements
- Do not use vague language like "fast" or "intuitive" without measurable meaning
- Do not treat the PRD as static
- Do not force a predetermined technical solution into the PRD

**Required PRD structure:**

1. Overview & Purpose
2. Problem Statement
3. Target Personas
4. Goals & Success Metrics
5. Scope (In / Out)
6. User Stories
7. Acceptance Criteria
8. Assumptions, Dependencies, & Constraints
9. Open Questions

After the nine required sections, the PRD may carry an optional **Customer Objections & Beliefs** section. Fill it only from material the user supplied (interviews, sales notes, a filled brand voice, an approved angles map) and cite the source; with no such material, omit it or write `none supplied`, never invent entries (thin-seed rule).

When `docs/prd.md` already exists, preserve useful content and upgrade weak sections to follow the rules above.

---

### Step 4: Create or Enhance the UX/UI Design Document

Create or enhance `docs/ux-ui/design.md` as the UI/UX system blueprint.

**Lead design skill:** load `impeccable-bridge` and run its Step 0 (*Skill source and engine gate*); record the skill source it names.

- Skill source `vendored` or `user-installed` → Impeccable leads; `init`/`document` produce the derived `PRODUCT.md`/`DESIGN.md` from `docs/prd.md` and this document, never a second authority. Use `ui-ux-pro-max` only as a reference catalog. The engine states (`ready`, `consent needed`, `declined`, `unavailable`) follow the Step 4 row of `impeccable-bridge` → *Who does what in each state*; they never select the fallback.
- Skill source `missing` → the fallback chain in `impeccable-bridge` → *Fallback (skill source `missing`)*; record the gap.

**This document is the single design source of truth** (see `impeccable-bridge` → *Design source of truth*). Record a page mode (Persuade, Operate, Read or Experience) for each screen in the Screen Inventory, and accepted detector exceptions under Design Decisions as a *Design Waivers* list, one row per waiver with five columns: Rule, Scope, Reason, Approver, Date (`impeccable-bridge` → *Design Waivers*). Give each approved clause a stable ID `<n>-<nn>` (section number, then a two-digit counter) as the first token of its line: never reuse one, backfill existing clauses in document order, and cite the ID in a waiver's Reason cell. Add a `Primary CTA` column to the Screen Inventory: a selector or attribute naming the main action of each Persuade and Operate screen, or `—` for a screen with none (never prose such as "Sign-up button"). Optionally add a Primary CTA style under *Component Inventory* (the class, token or attribute that marks it). The first-visit pass reads both (`impeccable-bridge` → *First-visit pass*). Under *Responsive Behavior* optionally list `desktop`, `mobile` and the short-height pair, each `WxH` (optional; defaults apply when absent).

**Record the craft and polish checks.** With skill source `vendored` or `user-installed`, once the tokens are settled, read Impeccable's `craft-floor.md` and `polish.md` once and write a *Craft and Polish Checks* subsection under *Design Tokens*, as `impeccable-bridge` → `references/design-routing.md` → *Craft and polish record* says. Later UI tasks use it instead of reading the two files again. It gets no `Compared:` line here: the first UI task compares it. An existing section whose `Source:` line differs from the skill source Step 0 names is written again, without that line. With skill source `missing`, write none.

**Conditional skill:** load `diagram-design` and fill the UX/UI slots whose condition holds.

This document represents the visual and interaction system, not the low-level technical implementation.

**Required structure:**

1. Product Experience Principles
2. Information Architecture
3. Primary User Flows
4. Screen Inventory
5. Navigation Model
6. Layout Patterns
7. Design Tokens
8. Component Inventory
9. Responsive Behavior
10. Accessibility Expectations
11. Dark Mode Behavior
12. Design Decisions
13. Open Gaps / Open Questions

**Document intent:**

- Define a reusable, consistent UI/UX system
- Capture visual consistency, accessibility, and interaction rules
- Reference existing brand, color, typography, and component patterns from the repository when available
- Prefer clarity over decorative language

When the file already exists, refine it in place instead of replacing established valid patterns.

---

### Step 5: Create or Enhance the TRD (Technical Requirements Document)

Create or enhance `docs/trd/trd.md` as the technical implementation blueprint.

**Required skill:** load `software-architect` before drafting the TRD and apply its Decision Spine throughout this step — capture NFRs as six-part quality-attribute scenarios with measurable responses, choose tactics, decide the robust-vs-lite tier and architecture style, bind design patterns to named problems, and document with C4 views plus ADRs.

**Conditional skill:** load `diagram-design` and fill the TRD slots whose condition holds; C4 Context and C4 Container are always filled.

**Use skills when relevant** (stack skills — load only the ones matching the project's stack; the same set feeds the `## Skill Map` in Step 8D). The stack skills the stack-detection table matches are the ones to offer: read `software-architect` → `references/stack-detection.md`, apply its rows to the repository's manifests (Discovery, Safe Update) or map the seed intent's declared stack through them (Seed, where no manifest exists yet), and load each matching row's skills plus the any-stack skills the design calls for:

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

When the product includes an AI agent, load `ai-agent-development`.

**Required structure:**

1. System Overview
2. Architecture Overview & Decisions (C4 Context + Container with legends, style choice, robust-vs-lite tier decision, ADR index)
3. Quality Attribute Scenarios (Non-Functional Requirements — six-part scenarios with measurable responses and chosen tactics; security, performance, scalability, and availability always evaluated)
4. Domain Modules & Responsibilities
5. Data Model & Entities
6. API Surface & Contracts
7. Backend Workflows & Business Rules
8. Frontend Architecture & State Boundaries
9. Integration Points
10. Security & Authorization Model
11. Error Handling & Observability
12. Testing Strategy
13. Technical Constraints & Assumptions

---

### Step 6: Create or Enhance the Infrastructure Document

Create or enhance `docs/infrastructure.md` as the environments blueprint — from the developer's laptop to PROD.

The infrastructure shape derives from the TRD's robust-vs-lite tier decision (Step 5, `software-architect` skill) — never precedes it. Cite the tier decision and its ADR at the top of the document.

**Required structure:**

1. Target Environment (e.g., AWS, GCP, Vercel, On-prem)
2. Core Cloud Components (e.g., Lambda, S3, RDS, ECS)
3. Deployment Strategy (e.g., CI/CD, Terraform, CDK)
4. Network & Security Architecture
5. Infrastructure Rules & Constraints
6. Local Environment (the contract below)
7. Pre-Deploy Baseline (Step 6C)

If this information is missing during the initial setup or discovery phase, explicitly ask the user for the intended infrastructure specifications before drafting this document.

#### Step 6B: The Local Environment Contract

Scaffold a `## Local Environment` section that captures how to start the project's local stack (database, backend, frontend). The methodology defines a **contract, not a tool** — Docker Compose is the recommended primary route, but the contract must always document a fallback for users without Docker:

| Element | What to record |
|---------|----------------|
| Primary route (recommended) | e.g. `docker compose up -d` |
| Fallback route (no Docker) | e.g. `npm run dev` per service + a local or cloud dev database |
| Pre-check | e.g. `docker info` — on failure (daemon off, not installed), surface it and offer: start Docker, or use the fallback. Never block silently |
| Seed / reset data | explicit commands |
| Health check | how to verify the stack is up |
| URLs / ports | frontend, backend, database |

Mode-specific behavior:

- **Legacy / Active:** derive the contract from evidence — existing `docker-compose*.yml`, `Makefile`, `package.json` scripts, README run instructions; for each stack detected through `software-architect` → `references/stack-detection.md`, that table's *Run and build commands read from* cell names where its build, test and run commands come from. Do not invent commands; ask the user to confirm anything ambiguous.
- **Brand-new:** offer to scaffold a development compose file (db + backend + frontend) matching the TRD stack. If the user declines or has no Docker, record the native fallback as the primary route.

**Boundary rule (record it in the section):** the local environment is **disposable** — agents may freely start, seed, and reset it to verify work. Deployments to cloud/PROD are **governed** — they follow this document's sections 1–5 (components, IaC, CI/CD defined at constitution time) and are never improvised by agents.

#### Step 6C: The Pre-Deploy Baseline

For a project that deploys, scaffold a `## Pre-Deploy Baseline` section that specs cite. It records the project's mechanism per area of `software-architect/references/pre-deploy-gate.md` (read by path): perimeter; authentication and authorization; headers and CORS; privacy, secrets and observability; monitoring and health.

- An unknown entry reads `not decided`; never invent one.
- Name the out-of-git source of the expected target environment and account, which `/akili-execute` checks before a deploy.
- `docs/infrastructure.md` holds no secret, credential or cloud account identifier.
- The baseline is a plan, never evidence: each spec proves its own controls.

A project that deploys nothing records one line saying so.

---

### Step 7: Create or Enhance General Setup Templates

Create or enhance the canonical templates under `docs/specs/general-setup/`.

These files define the format that `/akili-specify` must follow later:

1. `requirements.md` — requirement numbering, structure, and writing standards
2. `design.md` — architecture, data model, API, frontend, and decision-record structure, including the Premise Ledger section named in `/akili-specify` Step 2.2's *Premise Ledger* block, with its row shape and absent-values inherited from that block and never redefined here; its frontend section carries the rule that, when more than one source can write to one message area, the section states how overlapping results combine, what clears them, and what is never dropped, as `/akili-specify` Step 2.2 *Overlapping results in one message area* defines it, never redefined here
3. `task.md` — task format, dependency graph format, testing expectations, and execution conventions, including the four Verification fields (`Falsifier`, `Red run`, `Disqualifier`, `Consumers`) named in `/akili-specify` Step 3.2's Falsifiability block, with the absent-value rule: `n/a (no test gate)` for `Red run` when the gate is not a test, `none (no shared symbol changed)` for `Consumers`, and no field ever left blank, and the `Review` field (one of `skip-eligible`, `checklist`, `full`, `lenses`) named in `/akili-specify` Step 3.2, with its absent-value rule defined there, and the rule that a Disqualifier that restates a requirement or NFR keeps that requirement's whole failing condition, never a narrower one
4. `family.md` — the manifest schema a **spec family** (a parent spec folder plus the child spec folders produced when its scope was chunked) uses to track order, dependencies, and status. `/akili-propose` or `/akili-specify` authors one **per spec family** only when a proposal is actually split — its absence means the spec is flat, with zero added obligations. Schema:

   - **Document Control:** parent spec path, date created, last updated, spec-family status (`open` / `complete`).
   - **Child table** — one row per child spec, columns:

     | Column | Values | Meaning |
     |---|---|---|
     | `#` | 1..n | Build order |
     | `Spec Path` | `<family>/<child>` | Must correspond to a real folder |
     | `Depends on` | spec path(s) \| `none` | Serial ordering constraint |
     | `Parallel-safe` | `yes` / `no` | Fleet eligibility |
     | `Status` | `pending` / `active` / `done` / `blocked` | Small vocabulary — phase detail lives in each child's own documents |

   - **Closed-set rule (state this inside every `family.md`):** the table is the exhaustive child set of the spec family; no AKILI command creates a child spec folder without a prior manifest row; adding a row is a HITL-approved manifest edit.

These are methodology templates for future specs, not a feature spec themselves.

They must reflect:

- The repo's current architecture and package layout
- The chosen `docs/specs/` taxonomy
- The approved PRD, UX/UI design, and TRD conventions

---

### Step 8: Update Root Agent Guides

Update root `AGENTS.md` **only** — the project's single canonical agent guide — so it references:

- `docs/prd.md`
- `docs/ux-ui/design.md`
- `docs/trd/trd.md`
- `docs/infrastructure.md`
- `docs/specs/general-setup/` (including the `family.md` template for spec families)

Never write this content into `CLAUDE.md`: a project that keeps one carries it only as an `@AGENTS.md` import (see the rule after Step 0's file list), which already includes these references by inheritance.

The update should explain briefly:

- What each document is for
- When Claude should consult each one
- That these documents form the constitutional baseline for future AKILI-SPECS work
- How module specs should be organized under `docs/specs/`
- Which skills should be used for common work in the project (the `## Skill Map` added in Step 8D)
- Whether CodeGraph is initialized and how agents should use it for existing-project analysis
- Which model to switch to per AKILI-SPECS phase (the `## Model Routing` registry added in Step 8C)
- How to start the local stack: point at the `## Local Environment` contract in `docs/infrastructure.md` (Step 6B) — agents consult it instead of guessing start commands
- **Agent-lean verification commands:** record the canonical test/lint commands in their failure-only variant (a `test:agent` script, `--reporter=dot`/`--silent`, `eslint --quiet`) — a green run needs one summary line, and everything above it is waste paid on every verification of every task. The asymmetry rule travels with the commands: **failures always print complete and verbatim** (they are evidence — the Structured Feedback rule), only passing noise is suppressed. Personas inherit this automatically: Implementer and Tester run "the project's real command", so making the canonical command lean is the whole change
- **The `Default Branch: <name>` pin:** write a literal `Default Branch: <name>` line into the constitution summary. Detect the name once, here, at constitution time — `git symbolic-ref refs/remotes/origin/HEAD --short` with its `origin/` prefix stripped, or the user's answer when that ref is unset — and **confirm it with the user before writing it**. This pin is the **primary source every AKILI command's branch test compares the checked-out branch against**: commands read it from the root guides they already load, so no command duplicates a resolution procedure and none needs to load a skill for one comparison. When the pin is absent (legacy projects), the `kaizen` skill's **Branch Context** rule owns the fallback resolution and its safe-default behavior; the pin exists so that fallback is the exception, not the path
- **The optional `Integration Branch: <name>` pin:** offer a second literal line, written immediately after `Default Branch: <name>` in the same summary block, for projects that route spec branches through one shared integration branch before it reaches the default branch.
  - **Detection is a question to the user, never inferred:** ask directly whether spec branches merge into one branch first, and that branch reaches the default branch on a release cadence. When the answer is yes, ask for the branch name as its own explicit step — a yes/no answer is not a name, and the pin is written with that name only. No heuristic resolves the `Integration Branch:` pin from a branch-name list or merge history — only the user knows which branch integrates.
  - **When to set the `Integration Branch:` pin:** spec branches merge into the named branch, and that branch reaches the default branch on release cadence.
  - **When not to set it:** a trunk-based flow, where spec branches merge directly to the default branch — say so in one line and write no `Integration Branch:` pin.
  - **Confirm before writing the `Integration Branch:` pin:** show the user the exact assertion it makes, then write only on confirmation — *this branch is the team's single integration point; apply passes run here serially, and its merges to the default branch carry applied standardizations forward.*
  - **Exactly one name** for the `Integration Branch:` pin, and it must differ from the `Default Branch:` name.
  - **What the `Integration Branch:` pin changes:** the `kaizen` skill's apply-capable predicate (Branch Context) now resolves to the pinned integration branch as the sole apply-capable branch, and the default branch records pending items instead of applying — the same non-writing behavior a spec branch already has.
  - **Safe Update mode** adds the `Integration Branch:` pin only when it is absent from the existing summary; it never rewrites an existing pin. When Safe Update does add the pin, it also rewrites the adjacent write-discipline sentence below — which previously named the default branch as the only place edits land — to apply-capable wording, and states in one line that already-deployed `.agents/*` personas keep the old phrasing until `akili doctor --agents --fix` runs — the next `/akili-audit` reports that as persona drift (the predecessor's known W-1 interaction)
- **The shared-file write discipline:** on a spec branch, lifecycle side-effect writes — kaizen standardizations, `/akili-archive` guide/TRD syncs, `/akili-audit` outputs — **never edit shared guides, `.agents/` personas, packaged templates, or the TRD**. Each would-be edit is recorded as a pending item and applied on the apply-capable branch (the default branch, or the pinned integration branch when one exists — never both). This belongs in the root guides because it binds every command and every agent, including sessions that never load the `kaizen` skill
- **The concurrency convention:** one AKILI session per checkout, additional sessions on `git worktree`, and no measurement command (build, benchmark, Lighthouse, E2E) run while a delegated agent is active. This belongs in the root guides rather than only in `.agents/leader.md` because it binds **every** session that opens the repo, including ones that never load a persona — and its failures are filesystem-level, so no diff review can catch them

Preserve the repository's existing `CLAUDE.md` and `AGENTS.md` conventions and extend them.

**Nested agent guide inheritance:**

Root guides are the parent; major modules or packages may carry child guides. Establish this convention explicitly:

1. A module/package gets a child `CLAUDE.md` and/or `AGENTS.md` **only when its conventions genuinely diverge from the root** (different stack, test runner, boundaries, or domain rules). Do not scaffold empty child guides for every folder.
2. Child guides stay thin and module-specific. They must never duplicate root rules — inheritance means the root guide always applies and children only add or narrow.
3. The root guides must carry a `## Module Guides` index: one line per child guide (`- <path> — <one-line scope>`). A child guide that is not referenced from the parent index is considered drift.
4. **Legacy mode:** create child guides only where the codebase scan shows divergent conventions, and build the parent index from what exists. **Active AKILI-SPECS mode:** preserve existing child guides, add missing parent index entries, and never overwrite customized children.

This index is what keeps agent context inheritance working: agents load the root guide plus the child guide of the module they are touching.

---

### Step 8B: Scaffold the `.agents/` Personas

Establish or upgrade the project-level `.agents/` directory that powers the AKILI multi-agent harness: the Leader → Implementer → Reviewer loop used by `/akili-execute`, and the Leader → Tester(s) harness used by `/akili-test`.

Target layout:

```text
<project-root>/
├── .agents/
│   ├── leader.md        # Orchestration playbook, task tracking, .agents references
│   ├── implementer.md   # Coding guidelines, testing standards, design-token discipline
│   ├── reviewer.md      # Spec conformance audit, design-token compliance, structured FAIL output
│   └── tester.md        # Per-suite QA authoring/execution, bounded inner loop, PASS/FAIL/PRODUCT_BUG output
```

**Source of truth for templates:**

The packaged methodology ships default personas under `akili/templates/` inside the active tool's config directory:

- Claude Code: `~/.claude/akili/templates/{leader,implementer,reviewer,tester}.md`
- OpenCode: `~/.config/opencode/akili/templates/{leader,implementer,reviewer,tester}.md`
- Antigravity: `./.gemini/config/akili/templates/{leader,implementer,reviewer,tester}.md` (local) / `~/.gemini/config/akili/templates/{leader,implementer,reviewer,tester}.md` (global)
- Codex: `./.codex/akili/templates/{leader,implementer,reviewer,tester}.md` (local) / `~/.codex/akili/templates/{leader,implementer,reviewer,tester}.md` (global)
- Cursor: `./.cursor/akili/templates/{leader,implementer,reviewer,tester}.md` (local) / `$CURSOR_CONFIG_DIR/akili/templates/{leader,implementer,reviewer,tester}.md` if set, else `~/.cursor/akili/templates/{leader,implementer,reviewer,tester}.md` (global)
- Grok CLI: `./.grok/akili/templates/{leader,implementer,reviewer,tester}.md` (local) / `$GROK_HOME/akili/templates/{leader,implementer,reviewer,tester}.md` if set, else `~/.grok/akili/templates/{leader,implementer,reviewer,tester}.md` (global)

If the packaged templates are available, prefer copying them as the seed; otherwise draft equivalent personas inline using the structure documented in this command and the `/akili-execute` and `/akili-test` commands, fencing each drafted section with `<!-- akili:section id=<id> since=<release> -->` … `<!-- /akili:section -->` markers and adding one empty `<!-- akili:project --> <!-- /akili:project -->` block after the primary instructions — the same shape a packaged template would carry, so a later `akili doctor --agents --fix` can upgrade the draft the same way it upgrades a copied template. An inline draft of `leader.md` or `implementer.md` **must carry the shared-file write-discipline guardrail** the packaged templates carry — the spec-branch prohibition on lifecycle side-effect writes **together with its exemption for files an approved `tasks.md` names as the spec's own deliverable**. Dropping the exemption is not a shorter rule, it is a wrong one: it forbids the work of any project whose guides, personas, or templates *are* the product.

**Mode-specific scaffolding policy:**

- **Brand-new (Seed Setup):** copy the four default templates verbatim into `.agents/`. Tailor only the project name and detected stack if known.
- **Legacy (Discovery Setup):** copy the four default templates, then customize **each one individually** from the codebase scan, following the *Injection scope* table below. Give a persona only what its role consumes.
- **Active AKILI-SPECS (Safe Update):** for each existing persona, run the migration when it has no markers, replace every `outdated` section with the current template text, insert every `missing` section, and report every `custom-edited` section without touching it — **never append an upgrade block for a rule an owned section already covers, and never rewrite the project block or any other project space** (`docs/cli.md` names what each state means). Prefer running `akili update` first, then `akili doctor --agents --fix`, and read its report; when the CLI is unavailable, apply the same steps by hand from the installed templates and their digests. For each missing persona file, install the default template (customized per the *Injection scope* table).

**Injection scope — what the scan writes into the project block of which persona:** every injection below is written into the persona's `<!-- akili:project -->` … `<!-- /akili:project -->` block, never into an owned section, and only when the persona does not already carry it anywhere — one already living inside a `custom-edited` section is reported as a move to make by hand, never duplicated.

| Detected by the scan | `leader.md` | `implementer.md` | `reviewer.md` | `tester.md` |
| :--- | :---: | :---: | :---: | :---: |
| Design-token path (`docs/ux-ui/design.md`) | — | ✅ must comply | ✅ must audit | — |
| `trd.md` path | — | — | ✅ cites it in FAIL items | — |
| Test / verification command | — | ✅ runs it before reporting | — | ✅ runs the suite |
| Lint command | — | ✅ | — | — |
| Real test runner and its invocation | — | — | — | ✅ |
| Framework conventions | — | ✅ writes to them | ✅ audits conformance | ✅ test idioms |
| Directory boundaries | ✅ judges task independence | ✅ stays inside scope | ✅ flags violations | — |

**Never inject the whole bundle into all four.** Scoping is not tidiness — it is correctness and cost:

1. **The packaged templates already forbid some of it.** `tester.md` states it does *not* audit design-token conformance; writing the token path into it contradicts the very file being copied.
2. **Personas are re-read on every subagent spawn.** An injection copied into all four is paid on every task of every spec, not once at scaffold time.
3. **Every extra copy is a place to drift.** Change the test command later and three personas start describing a command that no longer exists — silently, until an agent runs the stale one.
4. **Irrelevant context competes with relevant context.** A Reviewer handed the lint command must first decide it does not apply.

The Leader's row is the one most often dropped: it writes no code, so scans tend to give it nothing. It needs **directory boundaries** specifically, because that is what it judges task independence against when deciding whether two tasks may run in parallel (see the *Delegation Thresholds* row on concurrent writers in `leader.md`).

**Required content per persona:**

- **`leader.md`** — orchestration sequence, rework loop with 3-attempt ceiling, structured FAIL handoff to the next Implementer spawn, `execution.md` audit-trail format, `tasks.md` status transitions, AKILI commit standard, Pivot Protocol escalation, **exemplar-file briefing** (each Implementer brief names the closest existing file as the pattern to imitate when one exists — a worked example steers a model better than a list of conventions; skip when nothing comparable exists), the **Delegation Thresholds** floor *and* the **Delegation Ceiling** (one subagent beats several for one task; commit to the delegation; brief precisely once; bounded fan-out; never delegate your own verification — with the explicit carve-out that the independent Reviewer is `author ≠ auditor`, not self-verification, and must never be collapsed).
- **`implementer.md`** — strict context alignment to constitution + spec, **scope discipline in both directions** (no scope creep, but also no silent narrowing — finish the whole task and report completion only when it is actually complete, listing what is missing and why when it is not), **exemplar mimicry** (when the brief names an exemplar file, match its structure, naming, and idiom over personal preference — constitution and design spec still win on conflict), aesthetics and design-token compliance from `docs/ux-ui/design.md`, verification rigor (must run the task's verification command before reporting), structured completion report with an optional `Not Done / Assumptions` field.
- **`reviewer.md`** — read-only role, audit checklist (requirement conformance, design-token compliance, technical compliance, stability), structured PASS/FAIL output where every FAIL item lists *Discovered Issue*, *Violated Rule*, and *Remediation Suggestion*, and **inherited-claim re-check**: an `UNVERIFIABLE` claim inherited from an earlier task is a claim to re-check, not to accept — verify the premise (interpreter, tool, credential) still holds before it becomes a permanently accepted gap.
- **`tester.md`** — single-suite scope (backend unit, frontend unit, integration, or E2E), thin per-suite context, explicit coverage of negative constraints (`BUT it must NOT`) and strict validations (`AND IT MUST`), bounded self-correction inner loop (max 3), distinction between a test defect (fix the test) and a product defect (keep the test red, report `PRODUCT_BUG`), **destructive-probe hygiene**: a probe that mutates a contract, config, or tracked source reverts immediately after each run — never batch reverts to the end — and `git status` must be clean before the next probe (a killed turn leaves a mutated gate that a later green run reads as health), and structured `PASS`/`FAIL`/`PRODUCT_BUG` output with a per-scenario coverage slice. Author ≠ tester: prefer a different model than the Implementer.

**Cross-tool compatibility:**

The `.agents/` directory must be tool-agnostic:

- Pure Markdown + YAML frontmatter, natively compatible with Antigravity, Claude Code, and OpenCode.
- All AKILI commands resolve the `.agents/` path relative to the active terminal's current working directory, binding it strictly to the current workspace (no global agents directory).
- Claude Code and OpenCode delegate via sub-prompt contexts seeded with the persona content, so they read `.agents/<role>.md` directly. **Antigravity does not** — it discovers agents under `.agents/agents/` and reaches them via `invoke_subagent`, which additionally requires `subagent: true` in the wrapper's frontmatter. A persona left at `.agents/<role>.md` is therefore invisible to it; Step 8E generates the nested wrappers that point back at these files.

---

### Step 8C: Scaffold Model Routing

**Collect the answers in chat, then let `akili routing` write.** One non-interactive run of the
packaged CLI renders the project's `## Model Routing` section, the Step 8E agent wrappers (when the
user opts in), and `.agents/model-routing.json` (the answers file a later run re-reads) from the
same answers. When the binary is absent or predates `routing` — step 2's `akili help` probe tells
you which, before any routing command is composed — the **Fallback** below writes the same section
by hand.

| What | Rule |
|---|---|
| Where | The project's root `AGENTS.md` **only** — the project's single canonical agent guide — so each project carries its own per-tool model-selection registry. Never write this section into `CLAUDE.md`: a project that keeps one carries it only as an `@AGENTS.md` import (see the rule after Step 0's file list), which already includes this section by reference |
| Fence | The section sits inside an AKILI-owned fence: `<!-- akili:section id=model-routing since=<version> -->` on the line before `## Model Routing`, `<!-- /akili:section -->` after its last line. The CLI and the Fallback write the same fence id |
| Status | **Guidance** for the main loop — it tells humans and agents which model to switch to per phase; enforced bindings for subagents live only in the Step 8E wrappers. Do not add `model:` frontmatter to any command and do not change the installer |
| Terminal | Never send the user to a terminal to run the interactive wizard (`akili routing` with no flags) — you ask the questions, the CLI only writes |

**1. Ask in chat, in this order.** Use your question tool. The order is the `QUESTION ORDER`
contract of `collectAnswers` in the packaged `bin/routing.js`; the Fallback reuses these answers, so
it works from the same questions in the same order. Each answer becomes a flag:

| # | Ask | Flag |
|---|---|---|
| 1 | Which hosts the project uses — Claude Code, OpenCode, Antigravity, Codex, Cursor (now Grok Build; the host key stays `cursor`), Grok CLI (the `grok` CLI; host key `grok`). Ask about **all six**, even when the user works in only one today: an unselected host keeps its registry column — its recorded one, else the defaults of the registry in use or `<CONFIRM SLUG>` placeholders — never a dropped column | `--hosts claude,opencode,antigravity,codex,cursor,grok` (the selected ones). On a re-run, omit it or name **every recorded host**: later runs no longer manage a host left out |
| 2 | Per selected host, in host order: the models the user can actually run there — plan and rate limits on Claude Code, the OpenCode roster, `agy models` on Antigravity, the `/model` roster **and account plan** on Codex, `grok models` on Cursor and on Grok CLI (the Fallback's item 4 names each). For an id outside the roster of the registry in use: which tiers (T1–T6) it serves. For a dated id: why it is pinned (the alias-first rule) | `--models <host>=<id>[@T<n>[+T<m>]],…` (one per host); `--pin-reason <host>=<id>=<text>` per dated id |
| 3 | Per selected host: the CLI invocation (`claude`, `opencode`, `agy`, `codex`, `agent`, `grok`). **Ask; never probe the filesystem.** An unconfirmed invocation gets no flag and renders `<CONFIRM>` | `--cli <host>=<binary>` |
| 4 | Antigravity only: the Reviewer's tool names, **confirmed against the installed binary** (Step 8E). Unconfirmed → no flag; the restriction is omitted and reported | `--antigravity-tools <a,b>` |
| 5 | OpenCode only: the agent directory, when not `.opencode/agent` | `--opencode-agent-dir <path>` |
| 6 | Step 8E's one question — bind the personas with native wrappers? | `--wrappers yes` or `--wrappers no` |
| 7 | Show the derived tier table and ask the user to accept or adjust it (step 2 below). A tier adjustment is a placement: re-run with the host's **full** model list in `--models`, the moved id written `<id>@T<n>` | `--yes` on the real run once accepted (the preview carries `--yes` too — without a TTY the CLI requires it) |
| 8 | A host whose Reviewer (T3) cannot differ from the Implementer (T2) is `unsatisfiable`: ask whether to add a model, dispatch its T3 to another host, or leave it (registry written, that host's wrappers skipped) | `--t3-cross-host <host>=<other>` |

**2. Probe, preview, then run.** When `.agents/model-routing.json` already exists, compose from *Upgrading
a routed project* (end of this step) instead of the full command below. Before composing, run `akili help` once and look for
`routing` in its output (`akili help | grep -c routing`): a binary that ships the command lists it,
an older one does not. The probe decides the branch in step 3 — no `routing` in the help, or `akili`
not resolving at all, means the **Fallback**, and you compose no routing command. When the help
lists `routing`, show the derived table with the same command plus `--yes --dry-run` (no `--json`):
without a TTY the CLI requires `--yes` even for a preview (it otherwise exits 1 with an
`ERROR: stdin is not a TTY and answers are still missing: --yes …` line), and `--dry-run` still writes
nothing in the project — it prints the tier table and the planned writes. Once the user accepts, run the command
for real:

```bash
akili routing --project . --hosts <h1,h2> --models <host>=<id>[@T<n>[+T<m>]],… [--models …] --cli <host>=<binary> [--cli …] --wrappers yes|no [--t3-cross-host <host>=<other>] [--antigravity-tools <a,b>] [--opencode-agent-dir <path>] [--pin-reason <host>=<id>=<text>] --yes --json
```

Without a TTY the CLI asks nothing, so `--yes` is required. Never add `--force` or `--adopt` on
your own — each overwrites something the user owns, and each needs the user's answer (step 3).

**3. Read the result — three branches.** The step 2 probe picks the branch; the command's output
is read only on the first.

| Branch | Probe (`akili help`) | What you see | Do |
|---|---|---|---|
| **CLI present, knows `routing`** | Lists `routing` | One JSON object on stdout: `dryRun`, `exitCode`, `hosts`, `writes[]` (`relPath`, `token`, and `note` only when there is something to report), `restrictions`, `authorAuditor`, `placeholdersByColumn`, `sectionBytes`, `stale`, `reports`, `hints`, `registry` | Keep it for Step 9. Act on the tokens in the next table |
| **CLI present, predates `routing`** | Runs, but lists no `routing` | Nothing to read — compose no command. If one ran anyway, this binary exits 1 with `ERROR: Unknown option '--project'` on stderr for the composed command (its strict parser rejects the first routing flag before reaching the command name), or `ERROR: Unknown command: routing` for a bare `akili routing` | Run the **Fallback**. Tell the user a newer `akili-specs` package provides the command |
| **CLI absent** | The shell cannot resolve `akili` | Nothing to read | Run the **Fallback** |

On a binary whose `akili help` lists `routing`, any other `ERROR:` line (a usage error, a flag the
CLI rejects) is not a fallback trigger: fix the flags from the message and re-run. The one exception is
``unknown host `grok` ``: that binary predates the Grok CLI host. Ask the user to update the package
(`akili update`); never drop the host to make the run pass. If they decline, or the update fails or the
error returns, run the **Fallback** for every selected host and report why. On a binary whose
help lacks `routing`, no flag fix helps — `Unknown option '--project'` is that binary's answer to
every composed routing command; run the Fallback.

**The registry in use.** A run takes model data from the newest valid registry (remote file, user
cache or package) and checks `--models` ids against it. Tell the user which one: the preview's
`registry:` line, or the `registry` object (`source`, `revision`, `updatedAt`, `url`, `remote`,
`reason`). Relay `reports[]` as written, including new models and the warning that the registry may
be older. When an id is not in that registry, ask for a corrected id (or its tiers) and re-run.

| `AGENTS.md` token | Meaning | Do |
|---|---|---|
| `created` · `appended` · `replaced` · `unchanged` · `adopted` · `overwritten` | The section is in place | Nothing |
| `skipped (unfenced; --adopt to replace)` | An unfenced `## Model Routing` section exists — the Safe Update case | Show the user its diff (re-run with `--yes --dry-run`, no `--json`). Ask: adopt it (re-run with `--adopt`, each host's full model list in `--models`, the user's existing pins included as `<id>@T<n>`), or keep it and fill gaps by hand per the Fallback's mode policy |
| `refused (hand-edited fence; --force to regenerate)` | The fenced body is not the one `akili routing` last wrote — a hand edit, a section the Fallback wrote, or one from before v2.34.0 | `exitCode` is 1. Show the diff (same dry run) and say what was written (next table). Ask: undo the edit and re-run, or regenerate with `--force`, which also replaces existing wrapper files |
| `refused (malformed fence)` | Broken or duplicated `model-routing` markers | `exitCode` is 1; `--force` does not repair it. Say what was written (next table), ask the user to repair the markers, then re-run |

**A refused fence has two outcomes for the other files.** Read their rows in `writes[]`, never assume:

| `.agents/model-routing.json` before the run | Wrappers and answers file |
|---|---|
| Absent, or with a valid `sectionDigest` | Handled as in any run: they **were** written, each with its own token |
| Present without a valid `sectionDigest` (written by v2.50.0 or earlier, or by a run whose fence was never written) | **Nothing** was written: every row reads `skipped (fence refused)` |

| Wrapper token (`writes[]`) | Do |
|---|---|
| `created` · `unchanged` · `overwritten` | Nothing |
| `skipped (wrappers=no)` | Nothing; the user declined wrappers |
| `skipped (exists; --force to replace)` | Report it with its `note` (`model drift: file says X, mapping says Y`). Replace with `--force` only when the user says so |
| `skipped (author ≠ auditor unsatisfiable)` | On all four roles: question 8. On the Reviewer alone: its model equals the Implementer's, usually in a file kept without `--force`; show the `reports[]` line, which names that file and the fix |
| `skipped (retired models; host held)` | The host keeps its recorded routing and wrapper files. Offer the move command (below) |
| `skipped (fence refused)` | Also appears on the answers file. Resolve the fence first, then re-run |

A role with no row in `writes[]` (dispatched cross-host, or a pick with no wrapper value) is explained in
`reports[]`. The answers file otherwise reads `created`, `replaced` or `unchanged`: nothing to do.

**`stale[]` and held hosts.** Each `stale[]` line, `stale? <id> not in packaged roster (<date>)`, names a
packaged model the registry in use retired, on any recorded host, selected or not; ids the user added are
never listed. Report them, never edit them. A selected host whose roster has one is **held** when all six
of its tiers are recorded (otherwise it derives from the models left): column, author ≠ auditor value and
wrapper files stay as they are, and `reports[]` carries
`<Host>: held — … move with: akili routing --models <host>=<ids> --yes`. Look for that line even when the
wrapper token is `skipped (wrappers=no)`. Show the user the command, drop any model their plan lacks, and
run it **only on their yes**; add `--force` only if they also agree to replace existing wrapper files.

In **Legacy** mode, annotate the project's actual tooling after the run, directly below the closing fence
marker: an annotation inside the fence is a hand edit that the next `akili routing` run refuses.

#### Fallback (no `akili routing`)

Run this only on the two fallback branches above, or after the ``unknown host `grok` `` exception. Reuse the answers already collected, then
write by hand:

- the section, inside the same fence — `<!-- akili:section id=model-routing since=<version> -->`
  and `<!-- /akili:section -->`, each marker on its own line; `<version>` is `v` plus the installed
  AKILI version, one token with no spaces;
- the Step 8E wrappers, when the user opted in;
- no answers file.

Tell the user: a later `akili routing` run finds this fence without an answers file, treats it as
hand-edited, and needs `--force` to regenerate it.

The canonical reference is the packaged `docs/model-routing.md` (criteria-first philosophy, the six
capability tiers, the phase→tier mapping, and the model registry). Mirror its content into the
project guides so the project does not depend on the package's `docs/` after install.

**The scaffolded `## Model Routing` section must contain:**

1. A one-line statement of the criteria-first philosophy and the guiding principles
   (match the dominant demand; ARCHITECT = BUILDER; **author ≠ auditor**; reserve deep-reasoning for
   propose/specify/verify **and the orchestrating Leader**; fast & cheap for archive/formatting only
   — **`tasks.md` decomposition is T1, not cheap formatting**).
2. The six capability tiers (T1 Architect, T2 Coder, T3 Auditor, T4 Context-Ingest, T5 Fast-Cheap,
   T6 Multimodal) with one-line definitions — T1 covers architecture reasoning, **task decomposition**,
   **and live orchestration judgment** (decomposition in flight, runtime skill selection, FAIL
   adjudication, pivot).
3. The phase→tier mapping for the real AKILI phases, with the `/akili-execute` triad split into
   Leader (T1, orchestration judgment — writes no code but selects skills, adjudicates FAILs, and
   decides pivots), Implementer (T2), and Reviewer (T3), and an explicit note that the Reviewer model
   must differ from the Implementer model. `/akili-test` is likewise split into its Leader (T1,
   orchestration) and Tester(s) (T2, test authoring), with a note to prefer a Tester model different
   from the Implementer (author ≠ tester).
4. The editable model registry table with columns `Tier | Claude Code | OpenCode | Antigravity | Codex | Cursor | Grok CLI | Fallback`
   (the `docs/model-routing.md` header order), plus
   an `Updated: <YYYY-MM>` stamp. **Alias-first rule:** the Claude Code column uses floating aliases
   (`opus`, `sonnet`, `haiku`) — they always resolve to the latest generation, so the registry
   survives model churn with zero edits; pin a dated model ID only when the user deliberately wants
   to freeze a version, and record why. Fill the OpenCode column from the user's confirmed roster
   (slugs are concrete — no alias mechanism); if it is unknown, leave clearly-marked
   `<CONFIRM SLUG>` placeholders rather than guessing. Fill the **Antigravity** column the same way —
   name the family and effort ID rather than an alias: **Gemini Neon** for T1, T3 and T6 (T6 keeps
   `<CONFIRM ID>` for vision), **Gemini Helium** for the volume tiers T2, T4 and T5. Confirm the exact ID
   with the user by running `agy models`, mapping the AKILI effort dial onto the ID suffix (`low`→`-low`,
   `medium`→`-medium`, `high`→`-high`, `xhigh`/`max`→`-xhigh` for Neon, Helium and Hydrogen, `-high` for
   every other family), and placeholdering what cannot be confirmed with `<CONFIRM ID>`. Not every plan
   has Neon: on one with only Helium and Hydrogen, T1 is `gemini-helium-high` and T3 `gemini-4-hydrogen-high`.

   Resolve the **Codex** column the same way: the registry names a tier family (Sol for T1, T3 and T4,
   Luna for T2 and T5, Terra for T6; Astra where the plan allows), and the exact slug for the Step 8E
   `model =` field (`gpt-6.2-sol`, `gpt-6-luna`, `gpt-6.1-terra`, `gpt-6.3-astra`) is confirmed against the
   user's own `/model` roster **and account plan** — Sol and Astra are plan-gated. On an account that
   rejects Sol, keep author ≠ auditor with Reviewer `gpt-6.1-terra` ≠ Implementer `gpt-6-luna`; on the CLI,
   `akili routing --models codex=gpt-6.1-terra,gpt-6-luna --yes`.

   Resolve the **Cursor** column the same way, with concrete IDs: `grok-4.7` for T1 and T4, `composer-2.5`
   for T2 and T5, `claude-opus-5-6` for T3, `gemini-helium` for T6. The product's docs and CLI are now Grok
   Build, and its roster is multi-vendor: the Plus plan has only Grok and Composer models, so there T3 is
   `grok-4.7`. Confirm each ID with `grok models`; what cannot be confirmed takes a `<CONFIRM SLUG>`
   placeholder. When the model's `/model` picker shows an effort parameter, map the AKILI dial onto it
   (`low`→`[effort=low]`, `medium`→`[effort=medium]`, `high`/`xhigh`/`max`→`[effort=high]` `<CONFIRM>` for
   the highest rung the chosen model exposes); a model that shows none takes no bracket.

   Resolve the **Grok CLI** column with the IDs of the packaged registry: `grok-4.7` for T1 and T4,
   `composer-2.5` for T2 and T5, `claude-opus-5-6` for T3 (then `gpt-6.2-sol`), `gemini-helium` for T6. `claude-opus-5-6`,
   `gpt-6.2-sol` and `gemini-helium` are plan-gated: without them T3 and T6 are `grok-4.7`. Confirm each ID
   with `grok models`; what cannot be confirmed takes a `<CONFIRM SLUG>` placeholder. No effort bracket:
   no rung is bound on this host.

   **Emit every host column, always — including the hosts you are not currently running in.** The
   registry belongs to the *project*, not to the session that scaffolded it: the repository outlives
   any one tool, and the same repo is routinely opened in a different host later (or by a different
   teammate, or by a planning layer that delegates to whichever agent it prefers). A registry
   scaffolded from OpenCode that omits the Claude Code column leaves the next Claude Code session
   with nothing to read, and silently breaks the Step 8E wrappers and every command's model
   checkpoint. **An unknown roster is a `<CONFIRM SLUG>` placeholder, never a dropped column.**
   The supported hosts are **Claude Code, OpenCode, Antigravity, Codex, Cursor, and Grok CLI** — all six are
   install targets of the packaged CLI, so all six get a column.

   **The CLI invocation for every host column.** A registry naming *which* host to reach without
   naming *how* forces every future session to guess a binary, and the product name is not
   reliably the command — Antigravity's CLI is **`agy`**, not `antigravity`; Codex's CLI is
   **`codex`**, and inside it AKILI commands are invoked as skills with **`$akili-<name>`**, not a
   `/akili-<name>` slash command (`Last verified: 2026-09-16` —
   https://learn.chatgpt.com/docs/build-skills: "type `$` to mention a skill"). Cursor's CLI is
   **`agent`** or **`grok`** — both start Grok (grok 2.0.25, 2026-12-23); the command is not `cursor` — and inside it
   AKILI commands are invoked as skills with a **`/akili-<name>`** slash command, unlike Codex's `$` form
   (<https://cursor.com/docs/context/skills>, read 2026-10-01). Grok CLI's invocation is **`grok`**, with
   commands as **`/akili-<name>`**. Guessing the binary does not fail loudly:
   it yields a confident "this host is unreachable"
   that then shapes the plan.
   **Ask the user for each invocation rather than probing the filesystem** — binaries vary with
   install method, live outside the repo, and an absent one may simply not be installed *here*
   while the column stays valid for a teammate. Record confirmed values; placeholder the rest.

   **A `Cross-host dispatch` line.** State which host owns which capability when they differ —
   most commonly *"T6 Multimodal → Antigravity (Gemini vision)"*, since that is the one tier where
   another host beats the session's own column. Record the **routing preference only, never the
   dispatcher**: whether the user has an agent orchestrator installed is a property of their
   machine, not of the project, and naming a specific tool here would date the registry and couple
   the project to it. The rule the line encodes: *reach across hosts before degrading within one,
   but only for a real capability gap — a cross-host spawn costs a fresh context, which a
   one-tier difference does not repay.* This is what gives every command's model checkpoint its
   third option (dispatch the phase) alongside switch-model and continue-as-is.
5. The instruction: *"To change models, re-run `akili routing` — it regenerates only this fenced
   section — or remove the fence and edit the table by hand. Never pin a dated model name where a
   floating alias exists. Never add `model:` to command frontmatter; enforced bindings live only in
   the Step 8E agent wrappers."*
6. A compact **Effort dial** subsection (mirroring the packaged `docs/model-routing.md` → *Effort
   dial*): effort is the second, **per-task** routing dimension, orthogonal to the tier — the tier
   picks the model, effort picks how hard it thinks on *this* task. Include: (a) the effort-by-signal
   table (trivial/mechanical → `low`; standard scope → `medium`; complex — algorithm, concurrency,
   security, ambiguity → `xhigh`; correctness-critical → `max`); (b) default effort by role (T1
   propose/specify/Leader `high`; T2 Implementer/Tester `medium`, flex by task; T3 Reviewer `high`;
   T5 archive `low`); (c) the rework rule (*bump effort one level on every retry*); (d) the
   tier↔effort rule (*never `max` a cheaper tier — escalate the tier instead*); (e) the
   **re-baseline rule** (*effort defaults are per-generation and must be swept — `medium`/`high`/`xhigh`
   on a real spec — whenever the underlying model generation changes; the tier mapping survives model
   churn, these defaults do not, and a task that arrives under-specified — a `[~]` resume or a
   post-Pivot retry — starts one level higher*); and (f) **effort is not a verbosity dial** (*lowering
   effort does not reliably shorten output — fix long reports in the brief via `caveman` /
   `cognitive-doc-design`, never by dropping effort*). The `/akili-execute` and `/akili-test` Leaders
   read this subsection to set each worker's effort.

**Mode-specific policy (mirror Step 8B):**

- **Brand-new (Seed Setup):** insert the full `## Model Routing` section using the packaged defaults.
- **Legacy (Discovery Setup):** insert the section and, where detected, annotate the registry with
  the project's actual tooling (e.g. note if the team already standardizes on a specific model).
- **Active AKILI-SPECS (Safe Update):** **do not overwrite** an existing customized registry. If the section
  is missing, add it; if it exists, only fill gaps (missing tiers, **a missing host column**, missing
  author ≠ auditor note) without changing the user's pinned models. A registry carrying only the host
  it was scaffolded from is the common case here — restore the missing column with packaged defaults
  or `<CONFIRM SLUG>` placeholders, and leave every existing value untouched. Additionally, **flag stale entries**: compare the
  project registry against the packaged default in `docs/model-routing.md` and list (do not edit)
  entries that name models the tool no longer offers or dated pins that an alias would now cover —
  the user decides whether to refresh them.

**Upgrading a routed project.** With an answers file present, `akili routing --yes` (preview with
`--dry-run`, then `--json`) re-uses the recorded answers; add only the flags for what the user changes.
**`--models <host>=…` replaces that host's whole roster**, so a change lists every model the host should
keep, not only the new one: `--models claude=opus,sonnet,haiku,fable@T1+T3` adds `fable`. Take the kept
ids from `roster` in the answers file, each with its `@T<n>` placement and `--pin-reason` where it has one.
Never carry a retired id over: passed by hand it stops counting as packaged, so the host loses its hold.

| What the project has | What the re-run does |
|---|---|
| A fence nobody edited | Recognizes it, by the digest in the answers file or, for a file from v2.34.0 to v2.50.0, by the previous rendering: `replaced`, exit 0 |
| A hand-edited fence, or one from before v2.34.0 that no longer matches | Refuses it without `--force` |
| An unfenced section | Skips it without `--adopt` |
| A host with retired models | Holds it: recorded models and wrapper files stay |
| A host with no retired models | Keeps its roster but derives its tiers again, so a pick can move to another model in that roster. Show the user any pick that moved |

New models reach a recorded host only through `--models`. Existing wrapper files change only with
`--force`, which also overwrites a hand-edited fence.

Confirm the user's available models before writing concrete identifiers: which tier they run in
Claude Code (and their plan's rate limits) and which models their OpenCode roster exposes. Ask about
**both** even when the user is clearly working in only one of them today — an unanswered host gets
`<CONFIRM SLUG>` placeholders, not a deleted column (see the emit-every-host rule above). Note that
**rate limits are per-generation, not per-family** — a new top-tier generation draws on its own quota
rather than inheriting the previous one's pool, so moving T1/T3 onto it neither frees nor inherits
headroom. If the user carries a **frontier escalation** (the `fable` alias on T1/T3, or a dated pin), flag it for
re-justification whenever the `opus` alias advances a generation: each generation narrows the gap the
pin was bought to close, so try the alias at `xhigh`/`max` before renewing the pin.

---

### Step 8D: Scaffold the Skill Map

Add or upgrade a `## Skill Map` section in the project's root `AGENTS.md` **only** so the project
declares which stack-dependent skills apply to it. As with `## Model Routing` (Step 8C), never
duplicate this section into `CLAUDE.md` — a kept `CLAUDE.md` carries it only through the
`@AGENTS.md` import. AKILI binds skills at three levels
(see the packaged `docs/skills/governance.md`): `core` and `conditional` skills are already wired
into the command prompts; **`stack` skills are never hard-referenced by commands** — this Skill Map
is how they reach the agents.

**The scaffolded `## Skill Map` section must contain:**

1. A table `Skill | Applies To | When to load` listing only the stack skills that match the
   detected or declared stack, found by applying `software-architect` → `references/stack-detection.md`. Each row the table produced from a manifest names that manifest path in *Applies To*; a Seed row names the declared stack; an any-stack row (`api-design-principles`, `error-handling-patterns`) names the design condition that applies (an HTTP or GraphQL API, any backend), never a manifest; an environment-provided row (item 3) names its tooling condition. Never invent a manifest path for a row that has none.
   Candidates shipped with AKILI: `angular-developer`, `nestjs-feature`, `nestjs`, `nestjs-auth`, `nestjs-data`, `nestjs-production`, `nestjs-testing`, `golang-pro`, `java-springboot`,
   `shadcn-ui`, `tailwind-design-system`, `react-doctor`, `vercel-react-best-practices`,
   `aws-serverless`, `api-design-principles`, `error-handling-patterns`.
   Projects may add their own.
2. The instruction: *"During `/akili-specify`, derive each task's required skills from this map.
   During `/akili-execute` and `/akili-test`, the Leader assigns these skills and the
   Implementer/Tester must load them before writing code or tests."*
3. **Environment-provided rows, when the user confirms the tooling.** A skill shipped by a *tool*
   rather than by AKILI belongs in this map too. Standing examples: an agent orchestrator's
   coordination skill (e.g. `orchestration`), loaded by the **Leader** before it dispatches
   cross-host or parallel work; `playwright-cli` (Microsoft's browser-automation skill), assigned
   to **E2E Testers** and browser-verification tasks when installed — the token-lean alternative
   to loading the Playwright MCP schemas into every session; and the `hyperframes` family
   (HTML-based video composition), when the project's work includes producing explainer, demo, or
   launch-video content; its row's note names `video-production` as the AKILI route (the packaged
   bridge skill that carries the availability gate); and, for a project with a browser-rendered UI
   only, Modern Web Guidance (`modern-web-guidance`, Google Chrome's platform-implementation
   guides), whose row is an availability and pin note, never a skill to assign, with *When to
   load*: "never assigned or loaded directly; reached through `impeccable-bridge` →
   `references/modern-web.md` when a web UI task's route says `platform mwg`; optional
   `pin <x.y.z>`". Ask the user before adding one; never infer it from the filesystem, and never
   write the MWG row for a project with no web UI or assert that the skill is installed.
   Mark the row's *When to load* with the availability condition, because the map is **committed and
   shared while the tooling is per-developer** — a teammate without that tool must still be able to
   run every command, except that a spec whose `Deliverable` selects the skill
   (`Deliverable: video`) stops at `video-production`'s availability gate (a `platform` selector never stops). Never copy the skill into the repository: these stubs are thin on purpose
   because the tool's binary serves the version-matched guide, so a vendored copy goes stale and
   starts instructing agents to call flags that no longer exist (see the packaged
   `docs/skills/governance.md` → *Environment-provided skills*).
4. **A `### Design routing` block under `## Skill Map`, when the project has UI.** Resolve it from
   the stack and design-system evidence, using the ladder in `impeccable-bridge` →
   `references/design-routing.md` → *Environment classification*. Fields, one line each:
   environment class(es) with the evidence path · design lead (`impeccable` via
   `impeccable-bridge`, or the ENV-0 fallback) · implementation layers (the stack skills that
   implement UI, named only from the Skill Map just built) · motion library (detected, or `none`) ·
   mockup route (direction picker first; Stitch or OpenDesign on request; MCP availability is per developer) ·
   platform guidance (`modern-web-guidance`, environment-provided, pin source `skill-map` when the
   Skill Map MWG row carries a valid `pin <x.y.z>`, `default` otherwise; or `none — <reason>`) ·
   one line pointing at the matrix by name (`impeccable-bridge` → `references/design-routing.md`).
   The block holds **no matrix rows**: the matrix stays in the skill, so the block never goes stale.
5. **A `### Backend routing` block under `## Skill Map`, when the project has server-side code**
   (any stack, packaged skill or not). A project with no server-side code gets no block. Fields,
   one line each: stack(s) with the evidence path · stack support skill per stack, named only from
   the Skill Map just built, or `none — project conventions` · one line pointing at the matrix by
   name (`software-architect` → `references/backend-routing.md`).
   The block holds **no matrix rows**: the matrix stays in the skill, so the block never goes stale.

**Mode-specific policy (mirror Step 8B):**

- **Brand-new (Seed Setup):** build the map from the seed intent's declared stack, mapped through
  the rows of `references/stack-detection.md`; resolve the `### Design routing` block from that
  declared stack.
- **Legacy (Discovery Setup):** build the map by applying `references/stack-detection.md` to the
  repository's manifests. Packaged stack-skill rows come only from the table; scan evidence
  (frameworks, UI library, cloud tooling actually present) feeds the routing blocks and the stacks
  the table reports as `no packaged skill`, never a packaged-skill row. Do not list skills for
  frameworks the repo does not use. Resolve the `### Design routing` block from the scan evidence.
- **Active AKILI-SPECS (Safe Update):** preserve an existing customized map; only add rows for
  stack elements newly detected by `references/stack-detection.md` and remove rows the user confirms are obsolete. Preserve a
  customized `### Design routing` block; propose only newly detected evidence for it, never
  restated matrix rows.
- The `### Backend routing` block follows the same three policies: declared stack (Seed), scan
  evidence (Discovery), preserved and only newly detected evidence proposed (Safe Update).

---

### Step 8E: Bind Personas to Models (Tool-Native Agent Wrappers)

Offer to generate **tool-native agent definitions** that bind the `.agents/` personas to the models
in the `## Model Routing` registry (Step 8C). This turns model routing from guidance into
enforcement for the multi-agent fan-out — where most tokens are spent — and makes
**author ≠ auditor structural**: the Reviewer wrapper is pinned to a different model than the
Implementer wrapper in configuration, not by human discipline.

Ask the user first (one question): *"Bind the AKILI personas to models with native agent wrappers,
so the Implementer/Reviewer/Tester automatically run on their tier's model?"* If declined, skip
this step — the guidance-only flow keeps working.

**Generated by the same `akili routing` run.** Step 8C asks this question as its sixth and passes
the answer as `--wrappers yes|no`; on `yes` the run writes the wrappers for every selected host from
the same mapping as the registry, and its JSON reports each file's token and each Reviewer's
restriction state. The per-tool bullets and the rules below are the **contract** that run
implements, and the **fallback**: when Step 8C took its Fallback, write the wrappers by hand from
them. Either way, existing wrapper files are skipped unless the user asks to replace them (rule 4;
`--force` on the CLI).

**Which roles get a wrapper (every host).** T3 is the first T3 candidate (the user's T3 placements, then the
registry's T3 preference, limited to the roster) that differs from the T2 pick. Compare model IDs; on
Antigravity, two picks that both have a tier value differ only when those values differ, so two Gemini Helium
IDs do not differ. Apply these before any per-tool rule: the first three rows end the decision, the last three
add up.

| Case | Wrappers written for that host |
|---|---|
| The user declined wrappers | None |
| Held host (Step 8C) | None; existing files stay |
| `unsatisfiable`: no T3 candidate differs, or T2 is a `<CONFIRM …>` placeholder, and no cross-host Reviewer | None, all four roles; report it (Step 8C question 8). Never escalate to force a Reviewer |
| Reviewer dispatched cross-host | Every role but the Reviewer; report the dispatch |
| A role's tier has no mapping or is a `<CONFIRM …>` placeholder | Every role but that one; report it and ask for an ID |
| The Reviewer's `model` equals that of the Implementer file on disk | Every role but the Reviewer (rule 1) |

**Per tool:**

- **Claude Code:** create project-level `.claude/agents/akili-leader.md`, `akili-implementer.md`,
  `akili-reviewer.md`, and `akili-tester.md`. Each wrapper is thin:

  ```markdown
  ---
  name: akili-implementer
  description: AKILI Implementer — executes one spec task with strict scope and verification.
  model: sonnet
  ---
  Read `.agents/implementer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  Models come from the registry's Claude Code column as **aliases**, from the mapping: leader T1
  (orchestration judgment), implementer T2, reviewer T3, tester T2 (e.g. `opus` / `sonnet` /
  `opus` / `sonnet` on the packaged roster). Never copy the persona body into the wrapper —
  `.agents/` stays the single source of truth.

  **The Reviewer wrapper additionally carries a `tools` allowlist — it is the one wrapper that
  gets one.** `.agents/reviewer.md` opens by declaring the role read-only, but an instruction is
  something the model *complies with*, and a diff that looks one edit away from passing is exactly
  the moment compliance is most tempting. `author ≠ auditor` is already structural on the model
  axis (a different model than the Implementer); this makes it structural on the **write** axis too,
  so an auditor that starts fixing what it is auditing is stopped by configuration rather than by
  discipline:

  ```markdown
  ---
  name: akili-reviewer
  description: AKILI Reviewer — independent audit of the Implementer's diff against the spec.
  model: opus
  tools: Read, Grep, Glob
  ---
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  Those three are what the role actually consumes. **No `Bash`** — the Leader extracts the git diff
  and passes it in (`/akili-execute` Step 2.3), so the Reviewer never runs a command. **No
  `Write`/`Edit`** — that is the whole point. `Read`/`Grep`/`Glob` stay because the persona permits
  reading a full source file *"unless absolutely necessary to verify the diff"*, and removing that
  escape hatch would force a FAIL whenever the diff alone is genuinely ambiguous. Restrict the
  Reviewer and **nowhere else**: the Leader orchestrates, the Implementer writes and verifies, and
  the Tester authors and runs suites — all three need broad access, and an allowlist on them buys
  nothing and breaks the role.

- **OpenCode:** create the equivalent project agent definitions (`.opencode/agent/akili-*.md` or
  the `agent` block of `opencode.json`, matching the user's OpenCode version; `akili routing` writes
  only the directory form, so the `opencode.json` form is always written by hand) with `model:` set
  to the registry's OpenCode slugs, from the mapping: leader T1 (orchestration judgment), reviewer
  T3, implementer T2, tester T2 (e.g. leader and reviewer `opencode-go/glm-5.3`, implementer
  `opencode-go/deepseek-v4.1-flash` on the packaged roster). **Leader and Reviewer share the T1/T3
  model** — that is not a break of `author ≠ auditor`, which is enforced between Implementer
  (`deepseek-v4.1-flash`) and Reviewer (`glm-5.3`), the two roles the guarantee actually
  governs. Prefer a Tester on a **different model than the Implementer** (author ≠ tester — e.g.
  `opencode-go/glm-5.3-flash`); where the mapping gives both the T2 pick, note it per rule 1.

  Apply the same **read-only restriction to the Reviewer wrapper only**, for the reason given in the
  Claude Code bullet. OpenCode's mechanism for this has changed across versions — it has been both a
  `tools` map and a `permission` block — so **confirm the field name and shape against the user's
  installed version before writing it**, exactly as you already do for the agent-definition location
  itself. If it cannot be confirmed, **omit the restriction** rather than guessing, and record in the
  Step 9 summary that the OpenCode Reviewer is read-only by instruction rather than by
  configuration. A wrapper that fails to load is worse than one that relies on the persona.

- **Google Antigravity:** create up to four wrappers, `.agents/agents/akili-<role>/agent.md` —
  `akili-leader/`, `akili-implementer/`, `akili-reviewer/`, `akili-tester/` (the flat form
  `.agents/agents/<name>.md` is equivalent). `model:` is a tier value (`inherit`, `flash` or `pro`), never
  a model ID. A registry model has the tier value of its `wrapperModel`: Gemini Helium is `pro`, Gemini
  Hydrogen is `flash`; Neon, Carbon, Claude and a user-added ID have none. The table applies to the roles
  the every-host table above leaves.

  | Role | Its tier's pick | `model:` |
  |---|---|---|
  | Leader (T1) | any model ID | `inherit` — it follows the session |
  | Implementer, Tester (T2) | has a tier value | that value |
  | Implementer, Tester (T2) | has none | no wrapper; report it |
  | Reviewer (T3) | has a tier value | that value; never borrow (an equal value made the host `unsatisfiable`; a kept Implementer file is rule 1) |
  | Reviewer (T3) | has none, and the roster holds a model whose value differs from the Implementer's | **borrow** the value of the first such model |
  | Reviewer (T3) | has none, and no roster model differs | no wrapper; say to add a Gemini Hydrogen model when the Implementer is on `pro`, a Gemini Helium model when it is on `flash` |

  - **Roster:** the models the user confirmed for this host. **Search order:** the user's own T3 placements,
    then the registry's T3 preference (packaged: `gemini-4-neon-high`, `claude-sonnet-5-5-high`,
    `gemini-4-carbon-high`, `gemini-4-hydrogen-high`), both limited to the roster; then the rest of the
    roster in its own order.
  - **Implementer value** is that of the T2 pick. When it has none, the Reviewer borrows the first tier
    value in the search order; when the whole roster has none, say to add a Hydrogen or Helium model.
  - **Packaged roster:** all four are written — Leader `inherit`, Implementer and Tester `pro`, Reviewer
    `flash`, borrowed from `gemini-4-hydrogen-high`.
  - **Tell the user** to start the session on the T1 pick (`gemini-4-neon-high` on the packaged roster),
    and name the roster model the Reviewer borrowed from. `UNVERIFIED` on agy 1.6.4: that `pro` runs
    Gemini Helium and `flash` Gemini Hydrogen.

  **The nesting is required** — Antigravity discovers agents under `.agents/agents/`, so a persona
  left at `.agents/<role>.md` is invisible to it. Same thin wrapper, richer frontmatter:

  ```markdown
  ---
  name: akili-implementer
  description: AKILI Implementer — executes one spec task with strict scope and verification.
  model: pro
  subagent: true
  mainAgent: false
  ---
  Read `.agents/implementer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  `description` is one fixed line per role, the same on every host; the body sentence names that role's
  persona file:

  | Role | `description` |
  |---|---|
  | Leader | AKILI Leader — orchestrates the spec run, selects skills, adjudicates FAILs, and writes no code. |
  | Implementer | AKILI Implementer — executes one spec task with strict scope and verification. |
  | Reviewer | AKILI Reviewer — independent audit of the Implementer's diff against the spec. |
  | Tester | AKILI Tester — authors and runs one test suite and reports PASS, FAIL, or PRODUCT_BUG. |

  | Field | Why AKILI sets it |
  |---|---|
  | `model` | `inherit` \| `flash` \| `pro`, from the table above. The host fixes the effort for `flash` and `pro`; the tier's rung does not reach the wrapper |
  | `subagent: true` | **Required** for the Leader to reach it via `invoke_subagent`. Without it the wrapper exists and is never invocable |
  | `mainAgent: false` | Keeps Implementer/Reviewer/Tester out of the primary-agent picker — they are only ever dispatched. The Leader has `mainAgent: true` |
  | `tools` | When a Reviewer wrapper is written, its read-only role stops being an instruction and becomes a **restriction** |

  **Only the Reviewer is restricted, as on every host; what differs here is the failure mode.** Apply `tools`
  to the Reviewer and nowhere else — every other wrapper needs broad tool access — but note that on
  this host a mistake is far more expensive than on the other hosts. The vendor documents that an
  unmapped or misspelled tool name **hangs the subagent process**, so a wrong guess fails silently
  rather than erroring. **Confirm every name against the installed binary, not against the vendor's
  documentation** — the published example has been observed naming a tool absent from the shipped
  CLI, so copying it verbatim is itself a way to hang the Reviewer. When the names cannot be
  confirmed, **omit `tools` entirely** and record in the summary that the Reviewer is read-only by
  instruction rather than by restriction. A hung Reviewer is worse than an unenforced one.

  **Verifying the wrappers — `agy agents` gives a false negative.** That subcommand enumerates only
  **global** agents (`~/.gemini/config/agents/`); it takes no workspace flag and never reports
  project-level ones, so an empty listing says nothing about wrappers written under `.agents/agents/`.
  Verify in-session instead: open the CLI in the project and run **`/agents`**. Tell the user what a
  correct result looks like: of the AKILI wrappers, `/agents` lists only `akili-leader`. That picker selects
  the *primary* agent, and Implementer / Reviewer / Tester carry `mainAgent: false` precisely so they stay
  out of it. The failure signal is the Implementer, Reviewer or Tester listed as a main agent: the roles
  meant to be dispatch-only are selectable.

- **OpenAI Codex:** create project-level `.codex/agents/akili-leader.toml`, `akili-implementer.toml`,
  `akili-reviewer.toml`, and `akili-tester.toml`. TOML uses `key = value`, never YAML colons:

  ```toml
  name = "akili-reviewer"
  description = "AKILI Reviewer — independent audit of the Implementer's diff against the spec."
  developer_instructions = """
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  """
  model = "gpt-6.2-sol"
  model_reasoning_effort = "high"
  sandbox_mode = "read-only"
  ```

  | Field | Value rule |
  |---|---|
  | `name` | `akili-<role>` |
  | `description` | One line: when the Leader should request this role |
  | `developer_instructions` | **References** `.agents/<role>.md` ("read and follow it verbatim before acting") — never inlines the persona; `.agents/` stays the single source of truth, as on every other host |
  | `model` | Registry's Codex column for the role's tier; Reviewer's model MUST differ from the Implementer's (rule 1 below) |
  | `model_reasoning_effort` | Effort dial default per role: Leader `high`, Reviewer `high`, Implementer `medium`, Tester `medium` — overridable per task by the brief, same as every other host |
  | `sandbox_mode` | **Reviewer only:** `"read-only"`. Write it, but **do not count on it**: the vendor page now lists it among settings that "don't override the parent configuration when placed in a custom agent file" (<https://learn.chatgpt.com/docs/agent-configuration/subagents>, read 2026-12-23). Report this Reviewer as read-only by instruction (rule 2 below). Leader/Implementer/Tester omit the key |
  | `mcp_servers` | Omitted (inherit) |

  Field list: the same page, `Last verified: 2026-09-16`. It stated the three required fields (`name`,
  `description`, `developer_instructions`) and listed `model`,
  `model_reasoning_effort`, `sandbox_mode`, and `mcp_servers` among the "other
  supported `config.toml` keys"; it named no per-agent tool allowlist.

  Effort mapping — AKILI dial → `model_reasoning_effort`: `low`→`low`, `medium`→`medium`,
  `high`→`high`, `xhigh`→`xhigh`, `max`→`max`. History, 2026-09-17 (codex-cli 0.154.0):
  `-c model_reasoning_effort=<v>` accepted all six rungs — `low`, `medium`, `high`, `xhigh`, `max`,
  `ultra` — on `gpt-5.6-luna`; `ultra` exists above `max` with no AKILI dial rung mapped to it.
  Server-side clamping beyond what the CLI accepts is not observable from the CLI. There was no
  standalone `/reasoning` command (third independent fetch,
  <https://learn.chatgpt.com/docs/cli/slash-commands>, `Last verified: 2026-09-17`).

  **Codex spawn is model-driven; an observed mechanism, not a cited contract.** The Leader requests
  the named role in the brief (*"request `akili-reviewer` with this diff"*); the subagents page
  documents no tool name, so DD-7's "model-driven, no tool contract to cite" framing stands.
  **Observed live 2026-09-17 (codex-cli 0.154.0):** the Leader's own rollout shows it calling a
  `spawn_agent` tool (`namespace: "collaboration"`, `agent_type` set to the wrapper's `name`,
  `fork_turns: "all"`) once per requested role; the subagent's final report returns to the Leader,
  and the spawned thread is inspectable with `/subagents`. This is undocumented, observed API — not
  a contract the constitution text cites as guaranteed — so it is recorded as a dated pin, not a
  spec.

- **Cursor:** create project-level `.cursor/agents/akili-leader.md`, `akili-implementer.md`,
  `akili-reviewer.md`, and `akili-tester.md` — Markdown with YAML frontmatter, the same thin-wrapper
  shape as Claude Code. **The `grok` CLI does not read this folder** (`grok inspect`, grok 2.0.25,
  2026-12-23): it reads `.grok/agents/`, the Grok CLI bullet below. In that CLI (`agent` starts it too)
  neither `model` nor `readonly` below applies; select the Grok CLI host to bind the roles there.
  The wrappers serve the apps that do read `.cursor/agents/`:

  ```markdown
  ---
  name: akili-reviewer
  description: AKILI Reviewer — independent audit of the Implementer's diff against the spec.
  model: claude-opus-5-6
  readonly: true
  ---
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  | Field | Value rule |
  |---|---|
  | `name` | `akili-<role>` |
  | `description` | One line: when the Leader should delegate to this role |
  | `model` | The registry's Cursor column for the role's tier — a concrete ID (whether the editor's Agents Window accepts the `grok models` IDs is unconfirmed; check its picker), with a bracket `[effort=<rung>]` only for a confirmed rung (below); the Reviewer's model MUST differ from the Implementer's (rule 1 below) |
  | `readonly` | **Reviewer only:** `true` — "restricted write permissions (no file edits, no state-changing shell commands)" (<https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01`); the write-axis half of author ≠ auditor (rule 2 below). Every other wrapper omits the field |
  | `is_background` | Omitted (defaults to `false`) — the Leader waits on the returned report |
  | body | **References** `.agents/<role>.md` — never inlines the persona; `.agents/` stays the single source of truth, as on every other host |

  **Effort mapping** — AKILI dial → the `model` bracket parameter: `low`→`[effort=low]`,
  `medium`→`[effort=medium]`, `high`/`xhigh`/`max`→`[effort=high]` `<CONFIRM>` (the highest rung
  the chosen model exposes on the live picker — never claim a rung beyond what is confirmed there).
  A model whose picker shows no effort parameter takes no bracket; no packaged Cursor ID has a confirmed
  rung, so `akili routing` writes none.

  **Depth limit.** "The main agent and its direct subagents can launch subagents, but a subagent
  launched by another subagent can't launch further ones" (<https://cursor.com/docs/context/subagents>,
  `Last verified: 2026-10-01`). Consequence: a Leader that is itself a spawned subagent still reaches
  Implementer/Reviewer/Tester at depth 2; those workers cannot spawn further at depth 3, which the
  AKILI personas never require.

  **Precedence over `.claude/agents/`.** "Project subagents take precedence when names conflict.
  When multiple locations contain subagents with the same name, `.cursor/` takes precedence over
  `.claude/` or `.codex/`" (same page) — so a dual-host project keeps both wrapper sets without
  renaming; the Cursor set wins in an app that reads it. What Cursor does with the Claude Code
  alias `model: opus` in a `.claude/agents/` wrapper, in a project that has **no** `.cursor/agents/`
  set at all, is `UNVERIFIED — confirm at source before relying on it`.

  **`readonly` and verification commands.** The restriction covers "file edits" and
  "state-changing shell commands"; the Reviewer needs neither — the Leader passes the diff and the
  evidence (`/akili-execute` Step 2.3), exactly as the Claude Code bullet already states. History,
  2026-10-01 (Cursor CLI): a `readonly: true` subagent ran in Cursor's *ask mode* — it created
  no file and could not run even `ls` ("cannot run non read-only tools"); read-only inspection
  tools still worked. The Reviewer needs no command (the Leader passes diff and evidence), so the
  stricter restriction costs nothing.

  Pin: <https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01` (field table,
  `readonly` quote, precedence quote, depth-limit quote); those pages now redirect to Grok Build.

- **Grok CLI:** create project-level `.grok/agents/akili-leader.md`, `akili-implementer.md`,
  `akili-reviewer.md`, and `akili-tester.md` — the Claude Code wrapper shape: `name`, `description` (the
  role lines in the Antigravity bullet), `model`, then the persona sentence. `model` is the registry's Grok
  CLI column for the role's tier: Leader T1, Implementer T2, Reviewer T3, Tester T2 (packaged:
  `grok-4.7`, `composer-2.5`, `claude-opus-5-6`, `composer-2.5`). No effort bracket. Only the Reviewer has a
  `tools` line; no other role gets one:

  ```markdown
  ---
  name: akili-reviewer
  description: AKILI Reviewer — independent audit of the Implementer's diff against the spec.
  model: claude-opus-5-6
  tools: read_file, grep, list_dir
  ---
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  A `[subagents.models]` pin wins over the wrapper's `model:`, and grok's guide says that with its
  *Subagent model inheritance* setting on and only xAI models in the picker, "subagents then always inherit
  the parent's model". `UNVERIFIED`: that grok runs a subagent on the model its wrapper names, that a
  `[subagents.models]` pin wins over that model, that grok enforces the `tools` list, and what grok does with
  a Claude alias from a `.claude/agents/` wrapper it also sees. So tell the user to check the model a
  Reviewer run reports and to treat the Reviewer as read-only by instruction.

**`.agents/` holds four tenants** (one repo, four non-colliding uses of the same directory name):

| Path | Tenant | Written by |
|---|---|---|
| `.agents/<role>.md` | AKILI personas (all hosts) | `/akili-constitution` Step 7 |
| `.agents/agents/akili-<role>/agent.md` | Antigravity wrappers | Step 8E, above |
| `.agents/skills/<name>/SKILL.md` | Codex, Cursor, Grok CLI and Antigravity repo-scope skills | `akili install --tool codex\|cursor\|grok\|antigravity --local` |
| `.agents/model-routing.json` | Model-routing answers (all hosts) — what a later `akili routing` run re-reads | `akili routing` (Step 8C); the Fallback writes none |

Codex scans `.agents/skills` in every directory from the working directory up to the repository
root, plus the user-scope `$HOME/.agents/skills` (`Last verified: 2026-09-16` —
<https://learn.chatgpt.com/docs/build-skills>). **Confirmed live 2026-09-17 (codex-cli 0.154.0):**
asked to enumerate every non-`akili-` skill it can see, Codex did not surface `.agents/<role>.md`
(or an `akili-<role>` name) as a skill — the tenant is collision-free.

Cursor adds no row of its own: it reads this `.agents/skills/` tenant plus `.claude/skills`,
`.claude/agents`, and `.codex/agents` through its documented compatibility roots, and keeps its
own wrappers under `.cursor/agents/` (<https://cursor.com/docs/context/skills>,
`Last verified: 2026-10-01`: "For compatibility, Cursor also loads skills from Claude and Codex
directories").

**Rules:**

1. The Reviewer wrapper's model MUST differ from the Implementer wrapper's model. A host where the
   registry cannot separate them is `unsatisfiable` (table above). Compare it with the
   Implementer file that will be on disk, including one kept without `--force`: if the two match, skip the
   Reviewer and name that file. The Tester wrapper
   should also **prefer** a model different from the Implementer's (author ≠ tester — a preference,
   not a hard rule); if they collapse, note it in the summary rather than blocking.
2. The Reviewer wrapper SHOULD carry the host's read-only restriction, and it is the **only**
   wrapper that carries one. This is the write-axis half of `author ≠ auditor`; rule 1 is the model
   axis. Unlike rule 1 it is not blocking — where the syntax cannot be confirmed, or naming a tool
   wrong would hang the agent, **omit it and say so**; where the host does not honor it in an agent file
   (Codex `sandbox_mode`), write it and say so. An omitted restriction leaves the Reviewer
   read-only by instruction, which is the status quo and works; an **unreported** omission is the
   real defect, because it is indistinguishable from an enforced one.
3. Wrappers reference `.agents/<role>.md`; they never duplicate persona content. Editing a persona
   requires no wrapper change; changing a model means re-running `akili routing`
   (`--force` replaces an existing wrapper) or, by hand, editing the wrapper and the registry.
4. **Mode policy:** Brand-new/Legacy — create the wrappers when accepted. Active AKILI-SPECS —
   never overwrite existing wrapper files; create only missing ones and flag model drift between
   existing wrappers and the current registry.

---

### Step 8F: Scaffold Guardrail Hooks (opt-in)

Offer to scaffold **guardrail hooks** into the project's `.claude/settings.json` and, on Codex,
`.codex/hooks.json`, and, on Cursor, a question plus an optional `.cursor/hooks.json` entry (below)
— harness-level enforcement of methodology invariants that today live only as
prose. The design rule that gates what belongs here: **a hook may block a violation; it must never
perform an action the methodology routes through judgment.** Auto-committing, auto-formatting into
the diff, auto-syncing state are *actors* and stay out — they would automate the exact moments the
gates exist to protect (an auto-commit per edit would even empty the working-tree diff the Reviewer
audits). Guardrails only.

Ask the user first (one question): *"Scaffold the AKILI guardrail hook, so a task cannot be marked
`[x]` without Reviewer PASS evidence in `execution.md` — enforced by the harness, not by prompt
discipline?"* If declined, skip — the prose rules keep working as before.

**When accepted:**

1. Write the gate script (executable) with exactly this content. On Claude Code it lives at
   `.claude/hooks/akili-tasks-gate.sh`. On Codex it lives at `.codex/hooks/akili-tasks-gate.sh`,
   **unless `.claude/hooks/akili-tasks-gate.sh` already exists in the project**, in which case
   point the Codex hook entry at that one instead of writing a second copy — one script, up to
   three host entries (Claude Code, Codex, and, on Cursor, a native-fallback entry only when the
   import toggle calls for one — below):

   ```bash
   #!/bin/bash
   # AKILI guardrail: a task cannot flip to [x] without Reviewer PASS evidence
   # in the same spec's execution.md (evidence before checkbox).
   # Scaffolded by /akili-constitution Step 8F. PreToolUse hook — Claude Code, Codex,
   # the Grok CLI (through the .claude/settings.json entry), and (imported, or via a
   # native entry) Cursor; the host-data table below names their tools and payload paths.
   input=$(cat)
   # A Cursor payload carries a top-level "cursor_version"
   # key that Claude Code and Codex payloads never carry. allow() emits
   # {"permission":"allow"} ONLY when that marker is present, so a native
   # .cursor/hooks.json entry with failClosed: true (which reads empty
   # stdout as a hook FAILURE, not an allow -- observed live 2026-10-01) sees
   # a real allow response, while Claude Code and Codex keep getting empty
   # stdout exactly as before.
   is_cursor=$(printf '%s' "$input" | jq -r 'if has("cursor_version") then "1" else "" end')
   allow() { [ -n "$is_cursor" ] && printf '%s' '{"permission":"allow"}'; exit 0; }
   # The [x] count and PASS check, shared by every host: it reads old, new and fp,
   # denies with exit 2, allows when no [x] is added, else returns.
   count_x() { printf '%s' "$1" | grep -o '\[x\]' | wc -l | tr -d ' '; }
   check_evidence() {
     [ "$(count_x "$new")" -le "$(count_x "$old")" ] && allow
     exec_md="$(dirname "$fp")/execution.md"
     if [ ! -f "$exec_md" ]; then
       echo "BLOCKED (AKILI guardrail): flipping a task to [x] but $exec_md does not exist. Evidence first: append the execution.md entry with the Reviewer PASS before updating tasks.md (/akili-execute Step 3 order)." >&2
       exit 2
     fi
     if ! grep -q "PASS" "$exec_md"; then
       echo "BLOCKED (AKILI guardrail): $exec_md contains no PASS evidence. A task reaches [x] only after a Reviewer PASS is recorded (evidence before checkbox)." >&2
       exit 2
     fi
   }
   # Grok CLI: only its payloads carry a top-level "hookEventName". It runs the
   # .claude/settings.json entry with its own tool names and path keys, so it has
   # its own rules, in this order: path, notation, scope, truncated, tool,
   # evidence. Every other payload skips this block.
   is_grok=$(printf '%s' "$input" | jq -r 'if has("hookEventName") then "1" else "" end')
   # A jq value as text; jq on Windows ends lines with CRLF.
   field() { printf '%s' "$input" | jq -r "$1" | tr -d '\r'; }
   decode_percent() {
     local rest="$1" out="" hex
     while :; do
       case "$rest" in *%*) ;; *) break ;; esac
       out="$out${rest%%\%*}"
       rest="${rest#*\%}"
       hex="${rest:0:2}"
       case "$hex" in
         [0-9A-Fa-f][0-9A-Fa-f]) out="$out$(printf '%b' "\\x$hex")"; rest="${rest:2}" ;;
         *) out="$out%" ;;
       esac
     done
     printf '%s' "$out$rest"
   }
   # Folds doubled slashes, "." and ".." as text (links are not followed).
   fold_path() {
     local lead="" out="" seg IFS=/
     case "$1" in //*) lead="//" ;; /*) lead="/" ;; esac
     set -f
     for seg in $1; do
       case "$seg" in
         ''|.) ;;
         ..)
           case "$out" in
             '') [ -z "$lead" ] && out=".." ;;
             ..|*/..) out="$out/.." ;;
             [A-Za-z]:) ;;
             */*) out="${out%/*}" ;;
             *) out="" ;;
           esac
           ;;
         *) out="${out:+$out/}$seg" ;;
       esac
     done
     printf '%s' "$lead$out"
   }
   # The file a path names, whatever its notation. The order of the steps matters.
   # Returns 1 when the path cannot be found. "url" says it was a file:// URL.
   normalize_path() {
     local p="$1" cwd="$2" url="$3" home="$HOME" drive
     # (a) the %XX parts of a URL
     [ -n "$url" ] && p=$(decode_percent "$p")
     # (b) backslashes, in the path, the cwd and the home folder
     p=$(printf '%s' "$p" | tr '\\' '/')
     cwd=$(printf '%s' "$cwd" | tr '\\' '/')
     home=$(printf '%s' "$home" | tr '\\' '/')
     # (c) the slash a URL puts before a drive letter
     if [ -n "$url" ]; then
       case "$p" in /[A-Za-z]:*) p="${p#/}" ;; esac
     fi
     # (d) a leading ~/
     case "$p" in "~/"*) p="$home/${p#??}" ;; esac
     [ -n "$p" ] || return 1
     # (e) a relative path joins the session's folder. Only "/" and "X:/" are
     # absolute: "X:rest" is relative to a folder on drive X.
     case "$p" in
       /*|[A-Za-z]:/*) ;;
       [A-Za-z]:*)
         drive=$(printf '%s' "${p:0:2}" | tr '[:upper:]' '[:lower:]')
         [ "$(printf '%s' "${cwd:0:2}" | tr '[:upper:]' '[:lower:]')" = "$drive" ] || return 1
         p="$cwd/${p:2}"
         ;;
       *) [ -n "$cwd" ] && p="$cwd/$p" ;;
     esac
     case "$p" in /*|[A-Za-z]:/*) ;; *) return 1 ;; esac
     # (f)
     fold_path "$p"
   }
   if [ -n "$is_grok" ]; then
     # Bytes, not characters: a decoded %XX need not be valid UTF-8.
     export LC_ALL=C
     raw=$(field '[.resolvedPath, (.tool_input | .file_path, .path, .target_file, .target_notebook)] | map(select(type == "string" and . != "")) | first // empty')
     tool=$(field '.tool_name // empty')
     if [ -z "$raw" ]; then
       echo "BLOCKED (AKILI guardrail): this Grok \"$tool\" call names no file under resolvedPath, or under tool_input.file_path, path, target_file or target_notebook, so it is denied fail-closed. Report it at https://github.com/JuankCadavid/akili-specs/issues with the tool name and these tool_input keys (no values): $(field '.tool_input | if type == "object" then keys | join(", ") else type end')." >&2
       exit 2
     fi
     cwd=$(field '.cwd // empty')
     # (a) a file:// URL, in any letter case. A raw "?" or "#" starts a query or
     # fragment; Grok's own reading of it is not observed, so both readings, cut
     # and uncut, are judged and each must pass.
     url="" target="$raw" has_cut=""
     case "$target" in
       [Ff][Ii][Ll][Ee]://[Ll][Oo][Cc][Aa][Ll][Hh][Oo][Ss][Tt]/*) url=1; target="${target:16}" ;;
       [Ff][Ii][Ll][Ee]://*) url=1; target="${target:7}" ;;
     esac
     if [ -n "$url" ]; then
       case "$target" in *[?#]*) has_cut=1 ;; esac
     fi
     # Steps (b) to (f) and the rules after them, for one reading of the path.
     # Each reading runs in a subshell: allow ends that one only.
     judge() {
     fp=$(normalize_path "$1" "$cwd" "$url") || {
       echo "BLOCKED (AKILI guardrail): the path \"$raw\" cannot be found: it is empty, or it is relative and the payload's cwd (\"$cwd\") does not make it absolute, so this Grok call is denied fail-closed." >&2
       exit 2
     }
     # Scope ignores letter case; the disk is read with the path as written.
     case "$(printf '%s' "$fp" | tr '[:upper:]' '[:lower:]')" in
       */docs/specs/*/tasks.md|docs/specs/*/tasks.md) ;;
       *) allow ;;
     esac
     if [ "$(field '.toolInputTruncated == true')" = "true" ]; then
       echo "BLOCKED (AKILI guardrail): Grok truncated the input of this write to $fp, and the hidden text could hold a [x], so it is denied fail-closed. Make the edit smaller." >&2
       exit 2
     fi
     case "$tool" in
       search_replace|StrReplace)
         if [ "$(field '.tool_input | (.old_string | type) == "string" and (.new_string | type) == "string"')" != "true" ]; then
           echo "BLOCKED (AKILI guardrail): $tool payload for $fp carried no readable old_string and new_string, so it is denied fail-closed (/akili-constitution Step 8F)." >&2
           exit 2
         fi
         old=$(field '.tool_input.old_string')
         new=$(field '.tool_input.new_string')
         ;;
       write|Write)
         if [ "$(field '.tool_input | (.content // .contents | type) == "string"')" != "true" ]; then
           echo "BLOCKED (AKILI guardrail): $tool payload for $fp carried no readable content or contents, so it is denied fail-closed (/akili-constitution Step 8F)." >&2
           exit 2
         fi
         old=$(cat "$fp" 2>/dev/null || printf '')
         new=$(field '.tool_input.content // .tool_input.contents')
         ;;
       *)
         echo "BLOCKED (AKILI guardrail): unrecognized tool \"$tool\" writing to $fp; the gate cannot extract the new content, so the write is denied fail-closed (/akili-constitution Step 8F host-data table)." >&2
         exit 2
         ;;
     esac
     check_evidence
     allow
     }
     ( judge "$target" ) || exit 2
     if [ -n "$has_cut" ]; then
       ( judge "${target%%[?#]*}" ) || exit 2
     fi
     allow
   fi
   tool=$(printf '%s' "$input" | jq -r '.tool_name // empty')
   cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
   fp=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')
   if [ "$tool" = "apply_patch" ] && [ -z "$fp" ]; then
     # Codex's apply_patch names no file_path field directly, and it is a
     # MULTI-FILE format: .tool_input.command can carry several
     # "*** Update/Add/Delete File: <path>" headers in one call, each on its
     # own line, possibly CRLF-terminated. Scan EVERY header — not just the
     # first — and strip a trailing \r before matching, so a later header
     # naming tasks.md is never hidden behind an earlier header naming
     # something else, and a CRLF line ending never defeats the glob below.
     if [ -z "$cmd" ]; then
       echo "BLOCKED (AKILI guardrail): apply_patch payload carried neither .tool_input.file_path nor .tool_input.command; the gate cannot determine whether this write targets a tasks.md file, so it is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
       exit 2
     fi
     headers=$(printf '%s' "$cmd" | sed -nE 's/^\*\*\* (Update|Add|Delete) File: (.*)$/\1 \2/p' | tr -d '\r')
     if [ -z "$headers" ]; then
       echo "BLOCKED (AKILI guardrail): apply_patch payload's command text carried no recognized \"*** Update File:\"/\"*** Add File:\"/\"*** Delete File:\" header; the gate cannot determine whether this write targets a tasks.md file, so it is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
       exit 2
     fi
     is_delete=""
     while IFS= read -r header_line; do
       [ -z "$header_line" ] && continue
       h_verb=${header_line%% *}
       h_path=${header_line#* }
       case "$h_path" in
         */docs/specs/*/tasks.md|docs/specs/*/tasks.md)
           fp="$h_path"
           [ "$h_verb" = "Delete" ] && is_delete=1
           ;;
       esac
     done <<HEADERS
$headers
HEADERS
     if [ -n "$is_delete" ]; then
       # Deleting a tasks.md file has no "new content" to extract at all —
       # an unsupported verb for this gate. Deny rather than let a deletion
       # (which trivially can't raise the [x] count) pass unexamined.
       echo "BLOCKED (AKILI guardrail): apply_patch payload deletes $fp — unsupported verb for this gate (no new content to check), so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
       exit 2
     fi
     if [ -z "$fp" ]; then
       # No header in this patch names a tasks.md path at all: genuinely out
       # of scope, the same as any other non-tasks.md write.
       allow
     fi
   fi
   case "$fp" in
     */docs/specs/*/tasks.md) ;;
     docs/specs/*/tasks.md) ;;
     *) allow ;;
   esac
   case "$tool" in
     Edit)
       old=$(printf '%s' "$input" | jq -r '.tool_input.old_string // ""')
       new=$(printf '%s' "$input" | jq -r '.tool_input.new_string // ""')
       ;;
     Write)
       old=$(cat "$fp" 2>/dev/null || printf '')
       new=$(printf '%s' "$input" | jq -r '.tool_input.content // .tool_input.new_content // ""')
       if [ -z "$new" ]; then
         echo "BLOCKED (AKILI guardrail): write payload for $fp carried no readable new content (neither .tool_input.content nor .tool_input.new_content); the gate cannot check it, so the write is denied fail-closed (/akili-constitution Step 8F host-data table)." >&2
         exit 2
       fi
       ;;
     apply_patch)
       # Codex host: .tool_input.command carries the whole patch as one string,
       # not discrete old/new fields (host-data table below). A patch with no
       # readable command text is denied fail-closed, never passed through
       # (DD-6, §5.4 item 2 of the Codex install design) — this is the
       # terminal branch a tasks.md write lands in when the gate cannot
       # extract its new content at all.
       if [ -z "$cmd" ]; then
         echo "BLOCKED (AKILI guardrail): apply_patch payload for $fp carried no readable command text; the gate cannot extract the new content, so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
         exit 2
       fi
       old=""
       # Every line starting with "+" is added content — apply_patch has no
       # unified-diff "+++ b/file" header to exclude, so do NOT add a
       # "not another +" guard here: a real added line "++ [x] ..." (a
       # Markdown "+" bullet reading "+ [x] ...") would be silently dropped
       # by such a guard, undercounting [x] and producing a false allow
       # (attempt-2 defect this closes). Over-matching here only produces a
       # false deny, the safe direction.
       new=$(printf '%s' "$cmd" | grep -E '^\+' || printf '')
       ;;
     *)
       # A matcher should only ever route Edit/Write/apply_patch here; an
       # unrecognized tool name reaching a tasks.md path is denied rather
       # than guessed at — another fail-closed terminal branch, never exit 0.
       echo "BLOCKED (AKILI guardrail): unrecognized tool \"$tool\" writing to $fp; the gate cannot extract the new content, so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
       exit 2
       ;;
   esac
   check_evidence
   [ -n "$is_cursor" ] && printf '%s' '{"permission":"allow"}'
   exit 0
   ```

   **Every reachable terminal branch, and which one a `docs/specs/*/tasks.md` write lands in:**
   for Claude Code, Codex and Cursor payloads, four `exit 0` — no header in an `apply_patch` command names a tasks.md path at all; the resolved
   path is outside `docs/specs/*/tasks.md` (non-`apply_patch` tools); the edit adds no new `[x]`;
   `execution.md` already shows a `PASS` — and eight `exit 2`, all fail-closed: a `Write` to a
   tasks.md path whose payload carries neither `.tool_input.content` nor `.tool_input.new_content`;
   an `apply_patch` call with **neither** `.tool_input.file_path` **nor** `.tool_input.command`; an
   `apply_patch` command with no recognized `*** Update/Add/Delete File:` header at all; an
   `apply_patch` command where **any** header matching a tasks.md path is a `*** Delete File:`
   (deletion is an unsupported verb — there is no new content to check); an `apply_patch` call that
   resolved a tasks.md path directly from `.tool_input.file_path` with an otherwise-empty
   `.tool_input.command`; a tool name the host-data table below does not recognize; a missing
   `execution.md`; or an `execution.md` with no `PASS`.

   **A Grok payload** (top-level `hookEventName`) never reaches those branches. It has two `exit 0`
   through `allow` — the normalized path is not a spec's `tasks.md`; or the edit is allowed by the
   shared evidence check (no new `[x]`, or a `PASS` on disk) — and eight `exit 2`: no file path
   under the keys in the table below; a path that cannot be found (empty, or still relative after
   joining the payload's `cwd`, a drive letter without a slash on another drive included);
   truncated input; `search_replace`/`StrReplace` without both
   strings; `write`/`Write` without `content` or `contents`; any other tool name (`hashline_edit`
   and `EditNotebook` included); a missing `execution.md`; or an `execution.md` with no `PASS`.

   The path is judged by the file it names: a `file://` URL (with `%XX`), backslashes, a Windows
   drive, `~/`, a path relative to the session's folder, `.`, `..` and doubled slashes are all
   normalized as text, and `docs/specs/*/tasks.md` is matched in any letter case. A raw `?` or `#`
   in a `file://` URL gives two readings, cut and uncut, and each one that is a spec's `tasks.md`
   must pass. Links are not followed.

   **Three of the four `exit 0` terminals route through `allow`; the final terminal inlines the same
   guarded printf ahead of the literal `exit 0` the fixture extractor requires as the last line.**
   (Vendor pin for the marker: hooks page, *Common schema* → *Input (all hooks)*: "All hooks receive
   a base set of fields in addition to their hook-specific fields", with the row `cursor_version` —
   "Cursor application version", <https://cursor.com/docs/agent/hooks>, `Last verified: 2026-10-01`
   — the IDE payload is documented to carry it too, not observed in the IDE.) Each prints `{"permission":"allow"}`
   on stdout when the payload carries a top-level `cursor_version` key, and prints nothing otherwise
   — so a Claude Code or Codex payload (neither carries that key) sees the exact same empty stdout as
   before this change. The reason: observed live 2026-10-01 (cursor-agent 2026.10.01-14929f9), a
   native `.cursor/hooks.json` entry with `failClosed: true` treated the script's empty-stdout
   `exit 0` as a hook **failure**, not an allow, and blocked the write — "Tool blocked because this
   hook is configured to fail closed (block when it fails). Hook "bash
   .claude/hooks/akili-tasks-gate.sh" returned no output." The deny path (`exit 2` + stderr) was
   unaffected on that same entry. Emitting the JSON only for Cursor payloads closes that gap without
   touching what Claude Code or Codex ever see on stdout.

   **`apply_patch` is multi-file, and its headers can be CRLF-terminated — the parser scans every
   header, not just the first, and strips `\r` before matching (the attempt-1 defect this closes).**
   A single call can carry several `*** Update/Add/Delete File:` lines; matching only the first
   header let one naming `docs/specs/*/tasks.md` hide behind an earlier header naming something
   else, and an unstripped trailing `\r` let a CRLF-terminated header defeat the exact-match glob —
   both fell through to the path filter's `exit 0` default while genuinely writing a `[x]` with no
   PASS evidence anywhere, the silent-pass failure DD-6 exists to close. The scan checks **every**
   header before deciding: any header naming a tasks.md path routes to the evidence check (or the
   Delete-verb deny above), and none of the three `apply_patch`-specific `exit 2` branches is ever
   allowed to resolve to `exit 0`.

   **Host-data table** (tool names and payload paths the script above reads):

   | Host | Matcher / tool name | Path to the target file | Path to old/new content |
   |---|---|---|---|
   | Claude Code | `Edit`\|`Write` | `.tool_input.file_path` | Edit: `.tool_input.old_string` / `.tool_input.new_string`; Write: current file on disk / `.tool_input.content` |
   | Codex | `apply_patch` (confirmed live 2026-09-17, codex-cli 0.154.0 — the hooks page: "file edits performed through `apply_patch`") | No `.tool_input.file_path` field (confirmed live) — parsed from **every** `*** Update/Add/Delete File: <path>` header line inside `.tool_input.command`, which carries an **absolute** path (a single call can carry several; CRLF-terminated headers have their trailing `\r` stripped before matching) | `.tool_input.command` carries the entire patch as one string, not discrete old/new fields (confirmed live); added lines are `+`-prefixed hunk lines |
   | Grok CLI | `search_replace`\|`StrReplace`, `write`\|`Write` (the `.claude/settings.json` matcher `Edit\|Write` reaches them through Grok's tool aliases) | First of `.resolvedPath`, then `.tool_input.file_path`, `path`, `target_file`, `target_notebook`; relative to `.cwd` | `search_replace`: `.tool_input.old_string` / `.tool_input.new_string`; `write`: current file on disk / `.tool_input.content` or `contents`. The default toolset's key names are `UNVERIFIED — confirm at source before relying on it`; an unknown key is denied, never passed |
   | Cursor | `Write` (Cursor maps `Edit`→`Write` on import; native edits also arrive as `Write`) | `.tool_input.file_path` | Old content = the current file on disk; new content = `.tool_input.content` — observed live 2026-10-01 (Cursor CLI): an Edit-mapped `Write` carries `file_path` + `content` = the whole post-edit file; `new_content` never appeared; the script's `content // new_content` chain takes the first branch |

   **Raw `PreToolUse` payload, confirmed live 2026-09-17 (codex-cli 0.154.0).** Codex's top-level
   fields are: `session_id, turn_id, transcript_path, cwd, hook_event_name, model, permission_mode,
   tool_name, tool_input, tool_use_id`.

   **A known false deny, by design.** The `new` content extraction reads every `+`-prefixed line in
   the *whole* multi-file `apply_patch` command, not just the hunk under the matched `tasks.md`
   header — so a `[x]` added to an unrelated file in the same patch call can trip the evidence
   check on a `tasks.md` write that itself added no checkbox. This is the safe direction (fail-closed
   errs toward denying, never toward the silent-allow attempt-1/2 closed), so a maintainer seeing
   this should record the PASS evidence rather than treat the denial as a script bug.

   **Denial mechanism.** The hooks page documents two ways a hook may deny: exit code `2` with the
   reason on stderr (what the script above already does, unchanged from the existing Claude Code
   behavior), or a `permissionDecision: "deny"` object nested under `hookSpecificOutput` returned on
   stdout (`Last verified: 2026-09-16` — <https://learn.chatgpt.com/docs/hooks>). **Decided live
   2026-09-17 (codex-cli 0.154.0):** stderr + exit 2 is honored — Codex logged `ERROR
   codex_core::tools::router: error=Command blocked by PreToolUse hook: …` and blocked the write; the
   `permissionDecision` JSON form was not needed.

   **Cursor's denial and allow paths — both confirmed, allow path entry-dependent.** The
   third-party hooks page states plainly: "Exit code 2: Block the action" — so the denial side of
   this gate is confirmed on both the imported and the native entry (`Last verified: 2026-10-01`;
   `exit 2` + stderr denied on both, cursor-agent 2026.09.26 and 2026.10.01-14929f9). The allow side
   is **entry-dependent**: observed live 2026-10-01, on the **imported** `.claude/settings.json`
   entry an empty-stdout `exit 0` passed (fail-open semantics) — the write landed, no JSON output
   needed. On a **native `.cursor/hooks.json` entry with `failClosed: true`**, the same empty-stdout
   `exit 0` is read as a hook **failure**, not an allow, and the write was blocked: "Tool blocked
   because this hook is configured to fail closed (block when it fails). Hook "bash
   .claude/hooks/akili-tasks-gate.sh" returned no output." So the script now emits
   `{"permission":"allow"}` on every allow terminal when the payload carries a Cursor-only marker
   (`cursor_version`) — re-observed **allowed** on the same native entry after the change (a
   with-PASS write landed on disk), with the without-PASS write still denied on that entry
   unaffected (deny never depended on stdout).

2. Merge into the project's `.claude/settings.json` (**read it first; if it exists but is invalid
   JSON, stop and report — never overwrite a file you could not parse**):

   ```json
   {
     "hooks": {
       "PreToolUse": [
         {
           "matcher": "Edit|Write",
           "hooks": [
             { "type": "command", "command": "bash .claude/hooks/akili-tasks-gate.sh" }
           ]
         }
       ]
     }
   }
   ```

   Merge, never replace: preserve every existing hook and setting. Project scope on purpose — the
   file is committed, so the guardrail binds every teammate's session in this repo, which is the
   point.

3. **On Codex:** merge the equivalent entry into the project's `.codex/hooks.json` (**read it
   first; if it exists but is invalid JSON, stop and name the file — never overwrite a file you
   could not parse**), top-level `hooks` → `PreToolUse` → one entry with a matcher naming Codex's
   file-write tool and a command hook invoking the same gate script:

   ```json
   {
     "hooks": {
       "PreToolUse": [
         {
           "matcher": "apply_patch",
           "hooks": [
             { "type": "command", "command": "bash .codex/hooks/akili-tasks-gate.sh" }
           ]
         }
       ]
     }
   }
   ```

   Same merge rules as `.claude/settings.json`: read first; abort on invalid JSON, naming the file;
   append, never clobber a foreign entry; idempotent on re-run — detect the akili command string
   before appending a second copy. Pin: <https://learn.chatgpt.com/docs/hooks> —
   `Last verified: 2026-09-16`.

4. **On Cursor** (the Cursor app; for the Grok CLI see step 5)**:** Cursor imports the project's `.claude/settings.json` `PreToolUse` entry by
   default (third-party hooks page, `Last verified: 2026-10-01` — the setting *Include Third-Party
   Plugins, Skills, and Other Configs* is on by default), so write the Claude Code entry (step 2)
   first, the same as on every other host. Then **ask the user one question**: *"Is Cursor's
   'Include Third-Party Plugins, Skills, and Other Configs' setting on (its default)?"* — a UI
   setting no repository file reveals.

   - **On** → write no native entry. Two entries would run the gate script twice per write.
   - **Off** or **unknown** → merge a native entry into `.cursor/hooks.json`: top-level `version: 1`
     and `hooks.preToolUse[]` → one entry `{ "command": "bash <resolved script path>", "matcher":
     "Write", "failClosed": true }`, where the resolved script path is, in order: an existing
     `.claude/hooks/akili-tasks-gate.sh`; else an existing `.codex/hooks/akili-tasks-gate.sh`; else
     write a new `.cursor/hooks/akili-tasks-gate.sh` — never point the entry at a path that does not
     exist.

   ```json
   {
     "version": 1,
     "hooks": {
       "preToolUse": [
         {
           "command": "bash .claude/hooks/akili-tasks-gate.sh",
           "matcher": "Write",
           "failClosed": true
         }
       ]
     }
   }
   ```

   Same merge rules as `.claude/settings.json` and `.codex/hooks.json`, restated in full because a
   native Cursor file is more likely than either to already hold a foreign entry: read it first;
   if it exists but is invalid JSON, abort without writing and name the file — never overwrite a
   file you could not parse; append without clobbering any foreign `preToolUse` entry (a machine's
   own `~/.cursor/hooks.json` has been observed already holding another tool's `preToolUse`
   entries); idempotent on re-run — detect the akili command string before appending a second copy.
   `failClosed: true` means a crash, timeout, non-zero exit, or no output blocks the action instead
   of silently allowing it (<https://cursor.com/docs/agent/hooks>, `Last verified: 2026-10-01`).
   Pins: <https://cursor.com/docs/reference/third-party-hooks>,
   <https://cursor.com/docs/agent/hooks>, both `Last verified: 2026-10-01`.

5. **On the Grok CLI:** write the Claude Code entry (step 2) and the script it names, and no other
   entry. Grok runs the project's `.claude/settings.json` `PreToolUse` hooks, so write **no
   `.cursor/hooks.json` for the Grok CLI**; that file is written only for a Cursor app, by the
   question in step 4. Tell the user that Grok runs project hooks only in a trusted folder (run
   `/hooks-trust`). On Windows, a bare `bash` command may run in WSL or not at all; Grok's setting
   `GROK_SHELL=bash` runs it under Git Bash. The hook on Grok for Windows is unverified.

**Hook trust (Codex only).** A scaffolded `.codex/hooks.json` entry is not active until the user
trusts it: tell the user to run `/hooks` in a Codex session and trust the new or changed hook — the
pinned slash-commands page: "Inspect configured hooks, **trust new or changed hooks**, or disable
non-managed hooks before they run" (<https://learn.chatgpt.com/docs/cli/slash-commands>,
`Last verified: 2026-09-17`). Non-interactive `codex exec` automation has no session in which to run
`/hooks`, so it needs `--dangerously-bypass-hook-trust` instead. Until one of these happens, the
gate is scaffolded but inert.

**Commits under the sandbox (Codex only).** `[x]` writes the gate allows still have to be committed:
Codex's default `workspace-write` sandbox protects `.git/` (a commit attempt failed live with
`.git/index.lock: Operation not permitted`, codex-cli 0.154.0, 2026-09-17), so `/akili-execute`
Step 3's commit needs an approval (`--approve-for-me` or interactive) rather than running under the
bare sandbox.

**What the gate enforces and what it deliberately tolerates:** it blocks the `[x]`-without-evidence
write for *everyone* in the checkout — agents mid-loop and humans alike; a human with a legitimate
reason records the evidence or disables the hook, both of which are visible acts. The PASS check is
a **v1 heuristic** (any `PASS` in the spec's `execution.md`) — coarse, but it catches the failure
that matters (a checkbox with no audit trail at all), and its ordering premise is exactly
`/akili-execute` Step 3's evidence-first rule, which is what makes this gate *possible*. Projects
wanting a sharper marker (per-task-ID matching) can harden the script; note the heuristic in the
Step 9 summary either way.

**Honesty across hosts:** the gate is **enforced** on Claude Code and Codex — both wire the script
into a real `PreToolUse` hook; on the Grok CLI it runs from the `.claude/settings.json` entry once
the folder is trusted, and is **not yet observed live**; **enforced on the Cursor CLI** (observed live 2026-10-01,
cursor-agent 2026.09.26→2026.10.01: the **imported** `.claude/settings.json` entry denied a `[x]`
write without PASS and allowed it with PASS; payload `tool_input.content` = whole file; hook ran
from the project root). On a **native `.cursor/hooks.json` entry with `failClosed: true`**, the
allow path needed the `cursor_version`-gated allow output above: empty stdout is a hook *failure* under
`failClosed`, not an allow, and the unmodified script's with-PASS write was blocked live
2026-10-01 ("…returned no output"); re-observed **allowed** on the same native entry once the
script started emitting `{"permission":"allow"}` on a Cursor payload, with the without-PASS write
still denied unaffected — **the Cursor IDE is unverified** (`UNVERIFIED — confirm at source before relying on
it`: the IDE half of the live validation was deferred). Name the
imported path's fail-open default too: Cursor's own pages state that a non-2 exit code (a crash,
timeout, or a missing `bash`) fails open on the imported entry, which is exactly why the native
fallback entry sets `failClosed: true`; a missing `jq` does not raise that exit code at all —
`tool`/`fp`/`is_cursor` come back empty, the path filter's `*) allow` exits 0 with empty stdout. On
the **imported** entry that is a silent allow (fail-open, unchanged); on the **native
`failClosed: true`** entry, empty stdout is a hook failure, so the write is blocked — reasoned from
the script plus the 2026-10-01 "returned no output" observation above, not separately observed. On
OpenCode and Antigravity the same invariant remains
**instructional** — prose only (the commands' own rules) — record in the summary which state
applies, the same asymmetry Step 8E already documents for the Reviewer's write restriction. On
Windows the hook additionally depends on git-bash (`bash .claude/hooks/akili-tasks-gate.sh`) —
normally already present because Claude Code on Windows requires Git for Windows, but name it if
the project has Windows teammates; Codex's own Windows git-bash dependency is unconfirmed and
should be named as such if the project has Windows Codex users.

**Mode policy:** Brand-new/Legacy — scaffold when accepted. Active AKILI-SPECS — never overwrite an
existing `akili-tasks-gate.sh`, an existing `.codex/hooks.json` entry, or an existing
`.cursor/hooks.json` entry (the project may have hardened any of them); create only what is
missing, and flag drift between an existing script and this template without touching it. So an
existing project keeps its old script. A script without the Grok CLI rules either blocks Grok's
edits to `tasks.md` or lets them through unchecked, depending on the path key Grok sends; to refresh
it, the user deletes the script and runs Step 8F again.

---

### Step 9: Present and Confirm

After drafting or enhancing the documents, generate a short, easy-to-understand summary (summary facil de entender de lo que se hizo) covering:

- What was created vs enhanced
- Which of the three modes was applied (Brand-new / Legacy / Active AKILI-SPECS) and why
- Whether CodeGraph was used, initialized, declined, or unavailable
- The chosen spec taxonomy under `docs/specs/`
- The main problem statement and personas captured in the PRD
- The main UX/system decisions captured in the UX/UI design document
- The main technical decisions captured in the TRD
- The core infrastructure decisions captured in the Infrastructure document
- The state of `.agents/` (created from defaults, customized to detected stack, or preserved with upgrades) and any customizations applied
- The `## Model Routing` registry (Step 8C): whether `akili routing` wrote it or **the Fallback was used** (and why — binary absent; older than `routing`: its `akili help` listed no `routing`; or older than the Grok CLI host and not updated); that it was written to the root `AGENTS.md`, which host columns it carries, and any `<CONFIRM SLUG>` placeholders left for the user to fill. When the `--json` result exists, read these from it, never from memory: the hosts configured (`hosts`), the placeholder count per column (`placeholdersByColumn`), every file written or skipped with its token (`writes`; a `note` appears only when there is something to report), each Reviewer's restriction state (`restrictions`), `authorAuditor` per host, and any `stale` ids. When `exitCode` is 1 with a `refused (…)` token on `AGENTS.md`, say plainly that the section was **not** written, whether the wrappers and the answers file were (`skipped (fence refused)` on their rows means nothing was), and what the user decided (step 3 of Step 8C). Name each **held** host, its move command, and whether the user ran it. After a Fallback run, repeat that a later `akili routing` needs `--force` on the hand-written fence
- The `## Skill Map` (Step 8D): which stack skills were mapped, and on what evidence
- The Step 8E agent wrappers: generated (and for which tool), or declined — and whether the Reviewer wrapper carries the host's **read-only restriction** or is read-only by instruction only (name which, per Step 8E rule 2). On Codex, name each wrapper file written (`.codex/agents/akili-{leader,implementer,reviewer,tester}.toml`), the `model` value each wrapper binds as the mapping yields it — the Reviewer's model differs from the Implementer's (T3 ≠ T2), while the Leader (T1) may share the Reviewer's model and the Tester (T2) the Implementer's — and state plainly that **the Reviewer is read-only by instruction**: the wrapper carries `sandbox_mode`, but the vendor page says an agent file does not override the parent's, so `restrictions` reading `applied` for Codex means written, not enforced. On Cursor, name each wrapper file written (`.cursor/agents/akili-{leader,implementer,reviewer,tester}.md`), the `model` value each wrapper binds as the mapping yields it — the Reviewer's model differs from the Implementer's (T3 ≠ T2), while the Leader (T1) may share the Reviewer's model and the Tester (T2) the Implementer's — and state plainly that **the Reviewer is read-only by `readonly: true` only in apps that read `.cursor/agents/`**, which the `grok` CLI does not: there, neither the model nor the restriction applies. On Antigravity, name each wrapper written with its `model` value, the roster model a borrowed Reviewer value came from, and the model to start the session on. On Grok CLI, name each wrapper file written (`.grok/agents/akili-{leader,implementer,reviewer,tester}.md`), the `model` value each binds and why any role has none, and state that the Reviewer's `tools` limit and the `model:` binding are `UNVERIFIED`. Also name the `.agents/` four-tenant table (personas / Antigravity wrappers / Codex, Cursor, Grok CLI and Antigravity skills / the `akili routing` answers file, defined in Step 8E) so the user knows the layout is collision-free.
- The Step 8F guardrail hook: scaffolded (noting it is **enforced** on Claude Code, Codex, and the Cursor CLI (observed 2026-10-01; the Cursor IDE is unverified), **instructional** on OpenCode and Antigravity, and that the PASS check is the v1 heuristic), or declined. Name which script location was used for Codex (its own `.codex/hooks/` copy, or the shared `.claude/hooks/akili-tasks-gate.sh`). On Codex, also name the hook-trust state ("hook trusted via `/hooks`: yes/no") — an untrusted hook is scaffolded but inert. On a Cursor-hosted project, name the import-toggle answer (the *Include Third-Party Plugins, Skills, and Other Configs* setting: on / off / unknown), which hook entry exists as a result (the imported `.claude/settings.json` entry alone, or that plus a native `.cursor/hooks.json` entry), and that enforcement there is **enforced on the Cursor CLI** (observed 2026-10-01) — **the Cursor IDE is unverified**.
- **For Codex projects only:** a one-line check that the combined `AGENTS.md` (constitution summary + `## Model Routing` + `## Skill Map`) stays under Codex's project-doc read limit — the config key to raise if it doesn't is `project_doc_max_bytes` in `config.toml` (`Last verified: 2026-09-16` — <https://learn.chatgpt.com/docs/config-file/config-reference>: "Maximum bytes read from `AGENTS.md` when building project instructions"). The reference page does not state a default byte count in the table itself, so confirm the installed default before telling the user how close they are to it. When `akili routing` wrote the section, its `--json` result carries the section's byte length (`sectionBytes`) — use it for the `## Model Routing` share of the total.
- Any assumptions and open questions that still need validation

Report a step that was **skipped** as explicitly as one that ran — a silently omitted Step 8C is the failure this summary exists to catch.

**Close with the next step, by mode** — the handoff out of the constitution is where new users get lost, so never end at "baseline created" without saying what comes now:

| Mode | Next step to recommend |
|---|---|
| **Brand-new** | **Do not re-propose the seed** — the PRD *is* that intent, already reviewed here. Run `/akili-propose <first-milestone>` in its **Greenfield track**: it reads the PRD and decomposes the v1 scope into bounded changes with a build order (no re-pasting the seed prompt). If v1 is genuinely one bounded piece, go straight to `/akili-specify <spec-path>` |
| **Legacy** | Normal flow: `/akili-propose <change>` for the first piece of work — or `/akili-audit` first if the goal is understanding drift before touching anything |
| **Active AKILI-SPECS** | `/akili-resume` to pick up in-flight specs, or `/akili-propose <change>` for new work |

**Context checkpoint:** once this phase is approved (under `pre-approved`, at once) and every decision given in chat is written to its file, the next command needs nothing from this session, and a session that keeps this phase's context pays for it again on every call. Name the host's context reset before the next command: in Claude Code, `/clear`, then the command. On another host, name its equivalent only if confirmed. It is one line, never a pause: when the same session was asked to run the next phase too, go on.

Ask the user whether to approve or request changes. If changes are requested, revise the affected documents and re-present.

---

## Verification Checklist

Before presenting the summary, confirm each of these. Report any that fail rather than closing the command silently.

- [ ] `docs/prd.md`, `docs/ux-ui/design.md`, `docs/trd/trd.md`, and `docs/infrastructure.md` exist and are non-empty.
- [ ] `docs/specs/general-setup/` templates exist, including `family.md`.
- [ ] `docs/specs/kaizen/` and `docs/specs/audits/` exist, each holding its one-line README and nothing that a reader could mistake for a kaizen entry file or an audit report.
- [ ] `.agents/` contains `leader.md`, `implementer.md`, `reviewer.md`, and `tester.md`.
- [ ] **CodeGraph was explicitly resolved, not silently skipped** — in Legacy/Discovery mode especially, where it is the difference between synthesizing the baseline from a graph and synthesizing it from `grep` output. Exactly one of: `.codegraph/` exists and was used; the user was offered `codegraph init -i` and **declined**; or the CLI is unavailable. **"Optional" means the user chooses, not that the step may disappear** — an unreported skip is indistinguishable from a considered decision, and Step 9 must name which of the four states applies.
- [ ] If Step 8E wrappers were generated for **Antigravity**, they live under `.agents/agents/` (not at the root of `.agents/`, where Antigravity cannot see them) and every dispatched role carries `subagent: true`. A wrapper missing either is inert without erroring.
- [ ] If Step 8E wrappers were generated, the **Reviewer** wrapper's state is named in the summary: either it carries the host's read-only restriction, or it was deliberately omitted (syntax unconfirmable, or a wrong tool name would hang the agent), or it is written but not enforced (Codex `sandbox_mode`; Cursor in the `grok` CLI; Grok CLI `tools`, unverified), or no Reviewer wrapper exists (on Antigravity: no roster model gives a tier value other than the Implementer's). Verify no *other* wrapper carries one — a restricted Leader, Implementer, or Tester is a broken role, not a stricter one. Both `author ≠ auditor` axes should hold: a Reviewer model different from the Implementer's (rule 1) **and** no write tools (rule 2).
- [ ] The Step 8F guardrail was **explicitly resolved** — scaffolded (script exists at `.claude/hooks/akili-tasks-gate.sh`, settings entry merged without clobbering existing hooks, cross-host asymmetry named) or declined and said so. If scaffolded into a project whose `.claude/settings.json` was invalid JSON, the step must have stopped rather than written. On a Codex project, the same holds for `.codex/hooks.json`: entry merged without clobbering, script located at `.codex/hooks/akili-tasks-gate.sh` or pointed at an existing `.claude/hooks/` copy, and the step stopped rather than wrote if the file was invalid JSON. On a Cursor project, the step must have asked the import-toggle question, recorded the answer, and written at most one entry **active** on Cursor — the imported `.claude/settings.json` entry alone when the toggle is on (the sole active entry; no native entry is written), or the native `.cursor/hooks.json` entry (`failClosed: true`, pointed at a resolved existing script path) added when the toggle is off or unknown — never two entries active at once; the Step 9 summary names which entry exists and states the gate as **enforced on the Cursor CLI** (observed 2026-10-01), **the Cursor IDE unverified**.
- [ ] Scan-derived context was injected **per the Step 8B injection-scope table**, not as one bundle copied into all four personas. Two spot-checks settle it: `tester.md` must **not** carry the design-token path (it does not audit tokens), and `leader.md` **must** carry the directory boundaries (it judges task independence against them).
- [ ] **A `## Model Routing` section exists in `AGENTS.md`, and is not duplicated into a `CLAUDE.md` body** — `docs/model-routing.md` is the packaged reference and is deliberately **not** copied into the project. If the project keeps a `CLAUDE.md`, it carries the registry only through its `@AGENTS.md` import, never as a second copy.
- [ ] That registry carries **every supported host column** (Claude Code, OpenCode, Antigravity, Codex, Cursor, and Grok CLI — all six are CLI install targets), with `<CONFIRM SLUG>` placeholders for any roster the user could not confirm — never a dropped column.
- [ ] The registry includes the six tiers, the `Updated: <YYYY-MM>` stamp, the author ≠ auditor note, and the Effort dial subsection.
- [ ] **The `## Model Routing` section carries the `akili:section id=model-routing` fence**, and the summary says whether `akili routing` or the Fallback wrote it — both write the fence, so a later `akili routing` run can find the section.
- [ ] **A `## Skill Map` section exists in `AGENTS.md`, and is not duplicated into a `CLAUDE.md` body** — same rule as `## Model Routing` above.
- [ ] In Safe Update mode, no project space was changed in the baseline docs, `.agents/`, the registry, or the Skill Map.
- [ ] Every legacy path migration proposed in Step 1 was either applied with references updated, or explicitly declined by the user.

---

## Outcome

At the end of `/akili-constitution`, the repository should have a project-level baseline that future `/akili-specify`, `/akili-execute`, `/akili-validate`, and `/akili-test` work can rely on without guessing the structure or conventions. The `.agents/` personas must be in place so that `/akili-execute` can run the Leader → Implementer → Reviewer rework loop and `/akili-test` can run the Leader → Tester(s) harness without falling back to inline personas. The root `AGENTS.md` must also carry a `## Model Routing` registry (Step 8C) so each phase runs on a model matched to its demand, with the Reviewer on a different model than the Implementer, and a `## Skill Map` (Step 8D) so stack-dependent skills reach the agents without being hardcoded into commands.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
