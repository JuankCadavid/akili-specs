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

**Model checkpoint:** This phase runs best on **T4 Context-Ingest** for repository ingestion and **T1 Architect** for baseline synthesis (with no project registry yet, use the packaged default in `docs/model-routing.md`). The `## Model Routing` registry in the root guide is a floor, not a ceiling: tell the user in one line, and offer to switch (`/model` in Claude Code, Codex and the Cursor CLI; the model selector on other hosts) at the first approval pause, only when the registry's model for the tier is stronger than the session's. When the session model is the stronger one, pass silently and flag the stale registry entry for update. Never block on this; continuing on the current model is always allowed.

Before classifying the repository, use the `brainstorming` skill to ask the user if this is a new project/MVP starting from 0, or an existing project with an established structure.

Classify the repository into one of three modes. The classification is non-destructive: it controls how aggressively the constitution drafts, scans, or preserves existing material.

- **Brand-new project (Seed Setup):** The user is starting from scratch: little or no application code, no stable project documentation, and no prior AKILI-SPECS artifacts.
- **Legacy codebase (Discovery Setup):** Meaningful application code, package manifests, infrastructure, tests, routes, components, or prior non-AKILI-SPECS docs exist, but the AKILI-SPECS baseline (`docs/prd.md`, `docs/ux-ui/design.md`, `docs/trd/trd.md`, `docs/specs/general-setup/`) is missing or skeletal. Analyze the existing project, and resolve CodeGraph as Step 1's *Existing Project CodeGraph Check* says before proceeding.
- **Active AKILI-SPECS project (Safe Update):** the AKILI-SPECS baseline already exists, prior specs live under `docs/specs/`, and an `.agents/` directory may already contain customized personas. The constitution must upgrade weak sections without overwriting customizations.

For all three modes:

1. Ensure `docs/` exists.
2. Ensure `docs/specs/` exists.
3. Ensure `docs/specs/general-setup/` exists (its templates, including `family.md` for spec families, are authored in Step 7).
4. Ensure `docs/specs/kaizen/` exists, scaffolded with a one-line `README.md` stating its role: *one kaizen entry file per spec, written by the `kaizen` skill's Record phase.*
5. Ensure `docs/specs/audits/` exists, scaffolded with a one-line `README.md` stating its role: *one drift report per `/akili-audit` run (`drift-*`) and one redacted index per `/akili-security` run (`security-*`).*
6. **Both READMEs are scaffolding, never content**, for any reader: a "most recent report" read that finds only the README must conclude the directory holds none, and a pending-item count over `docs/specs/kaizen/` must skip it.
7. Ensure root `AGENTS.md` exists or is enhanced — the project's single canonical agent guide.
8. `CLAUDE.md` is optional: only ensure it when the project already has one, or needs one for a host or toolchain that cannot read `AGENTS.md` directly. It must then be an `@AGENTS.md` import (see the rule at the end of this step), never a second copy of the guide.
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
- **Active AKILI-SPECS:** read existing files and any custom subagent rules; never change project space (the project block and any text outside owned sections) or a `custom-edited` section. Upgrade `.agents/` per Step 8B's Safe Update bullet, and fill in missing files.

**Legacy path migration (pre-TRD naming):**

Older AKILI-SPECS baselines used `docs/system-design/design.md` for the UX/UI blueprint and `docs/detailed-design/detailed-design.md` for the technical blueprint. When those legacy paths exist:

1. Treat them as the existing UX/UI Design document and TRD — never draft duplicates alongside them.
2. In Active AKILI-SPECS mode, propose migrating them with `git mv` to `docs/ux-ui/design.md` and `docs/trd/trd.md`, then update every reference in `CLAUDE.md`, `AGENTS.md`, `.agents/*.md`, and `docs/specs/` to the new paths.
3. If the user declines migration, keep the legacy paths and note the mapping in `AGENTS.md` so later AKILI-SPECS commands resolve them correctly.

**`AGENTS.md` is canonical; `CLAUDE.md` is never a prose pointer to it:**

`AGENTS.md` is the project's single agent guide: `## Model Routing`, `## Skill Map`, and every other constitutional section are scaffolded there and nowhere else. A root `CLAUDE.md` is optional and exists only as a compatibility shim for a host or toolchain that cannot read `AGENTS.md` directly.

1. **The shim is an `@AGENTS.md` import, never a summary.** Its first line must be exactly `@AGENTS.md`, with any Claude-specific content below the import. Never write a second copy of `## Model Routing` or `## Skill Map` into it.
2. **A prose pointer (`"see AGENTS.md for project conventions"`) is a defect, not a lighter shim.** When both files exist, Claude Code reads `CLAUDE.md` only, so a sentence that names the other file *replaces* the guide, and the project's policy silently stops loading. State this mechanism when you write or migrate a `CLAUDE.md`, not just the prohibition: an agent that does not know why will "simplify" the import back into a sentence.
3. **Do not offer a symlink as an alternative to the import.** The Edit and Write tools refuse to write through one, and on Windows git checks it out as a plain text file unless `core.symlinks` is enabled.
4. **Version floor and unavailability.** `AGENTS.md` support requires Claude Code **v2.1.277 or later**, and is unavailable on Amazon Bedrock or other third-party providers, with telemetry disabled, with `disableAllHooks` set, and in the first session after an install or upgrade. In any of these cases the `@AGENTS.md` import keeps the project readable: never delete an existing `CLAUDE.md` to force the migration.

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

**Delegation Thresholds (scout research):** apply the *Delegation Thresholds* from the packaged `leader.md` template to legacy/existing-project analysis: when a single question (architecture survey, styling-token inventory, module-boundary mapping) requires reading **4+ full source files**, spawn a scout/Explore subagent with fresh context and synthesize from its conclusions. CodeGraph lookups (below) do not count toward the threshold.

#### Existing Project CodeGraph Check

For existing projects, prefer CodeGraph for repository analysis when available:

1. If `.codegraph/` exists, use CodeGraph for symbol lookup, architecture context, callers/callees, and impact analysis before broad file scanning.
2. If `.codegraph/` does not exist and the `codegraph` CLI is available, ask the user whether to run `codegraph init -i` before continuing.
3. If the `codegraph` CLI is **not installed**, tell the user in one line — *"CodeGraph CLI not found — install with `npm install -g @colbymchenry/codegraph` (then `codegraph init -i`) for a higher-confidence scan; continuing on `Glob`/`Grep`"* — and continue. Never leave its absence silent.
4. If CodeGraph is unavailable or the user declines initialization, continue with normal `Glob`, `Grep`, and file reads. **Absence changes the tool, never the scope:** every extraction the scan calls for still runs, at the same depth. "No graph" is degraded confidence to *report*, not analysis to *skip*.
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

**Thin-seed protocol (Brand-new mode):** a one-line seed — *"necesito una app para vender carros"* — cannot support a PRD. Neither interrogate the user without end nor invent the product: **everything downstream treats the PRD as constitution, so invented details become binding**. Run this instead:

1. **Sufficiency check.** A seed is thin when it leaves ≥2 of these undecided: **(a)** who the users/actors are and which product shape this is (a car-sales seed can be a marketplace, a dealer platform, or classifieds), **(b)** the 2–4 core v1 flows, **(c)** how success is measured / monetization, **(d)** stack or platform preference, **(e)** hard constraints (region, compliance, integrations).
2. **One bounded clarification round — never an interrogation.** Batch at most **7 questions in a single message**, each carrying a **proposed default** (your best product judgment) so the user can answer with one word, answer partially, or say "decide tú". No second round unless the answers contradict each other.
3. **Everything the user did not decide lands as a labeled Assumption**, written with the Hypothesis Template, in the PRD's Assumptions section, never woven into the prose as settled fact. Step 9's summary lists what was *decided* and what was *assumed*, distinctly.
4. **A thin seed yields a thin PRD, honestly.** Scope it as an MVP with open questions; never invent an enterprise-grade product to fill the template.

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

**Use skills when relevant** (stack skills — load only the ones matching the project's stack; the same set feeds the `## Skill Map` in Step 8D). Read `software-architect` → `references/stack-detection.md`, apply its rows to the repository's manifests (Discovery, Safe Update) or map the seed intent's declared stack through them (Seed, where no manifest exists yet), and load each matching row's skills plus the any-stack skills the design calls for. The candidates:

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

Scaffold a `## Local Environment` section that captures how to start the project's local stack (database, backend, frontend). It defines a **contract, not a tool**: Docker Compose is the recommended primary route, but the contract must always document a fallback for users without Docker:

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
4. `family.md` — the manifest schema by which a **spec family** (a parent spec folder plus the child spec folders of its chunked scope) tracks order, dependencies, and status. `/akili-propose` or `/akili-specify` authors one **per spec family** only when a proposal is actually split; without one the spec is flat, with zero added obligations. Schema:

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

Never write this content into `CLAUDE.md`: a project that keeps one carries it only through its `@AGENTS.md` import.

The update should explain briefly:

- What each document is for
- When Claude should consult each one
- That these documents form the constitutional baseline for future AKILI-SPECS work
- How module specs should be organized under `docs/specs/`
- Which skills should be used for common work in the project (the `## Skill Map` added in Step 8D)
- Whether CodeGraph is initialized and how agents should use it for existing-project analysis
- Which model to switch to per AKILI-SPECS phase (the `## Model Routing` registry added in Step 8C)
- How to start the local stack: point at the `## Local Environment` contract in `docs/infrastructure.md` (Step 6B) — agents consult it instead of guessing start commands
- **Agent-lean verification commands:** record the canonical test/lint commands in their failure-only variant (a `test:agent` script, `--reporter=dot`/`--silent`, `eslint --quiet`); the Implementer and Tester personas run exactly these. The asymmetry rule travels with the commands: **failures always print complete and verbatim** (they are evidence), only passing noise is suppressed
- **The `Default Branch: <name>` pin:** write a literal `Default Branch: <name>` line into the constitution summary. Detect the name once, here — `git symbolic-ref refs/remotes/origin/HEAD --short` with its `origin/` prefix stripped, or the user's answer when that ref is unset — and **confirm it with the user before writing it**. This pin is the **primary source every AKILI command's branch test compares the checked-out branch against**; when it is absent (legacy projects), the `kaizen` skill's **Branch Context** rule owns the fallback resolution and its safe-default behavior
- **The optional `Integration Branch: <name>` pin:** offer a second literal line, written immediately after `Default Branch: <name>` in the same summary block, for projects that route spec branches through one shared integration branch before the default branch.
  - **Detection is a question to the user, never inferred** from a branch-name list or merge history: ask directly whether spec branches merge into one branch first, and that branch reaches the default branch on a release cadence. When the answer is yes, ask for the branch name as its own explicit step (a yes/no answer is not a name), and write the pin with that name only.
  - **When not to set it:** a trunk-based flow, where spec branches merge directly to the default branch — say so in one line and write no `Integration Branch:` pin.
  - **Confirm before writing the `Integration Branch:` pin:** show the user the exact assertion it makes, then write only on confirmation — *this branch is the team's single integration point; apply passes run here serially, and its merges to the default branch carry applied standardizations forward.*
  - **Exactly one name** for the `Integration Branch:` pin, and it must differ from the `Default Branch:` name.
  - **What the `Integration Branch:` pin changes:** the `kaizen` skill's apply-capable predicate (Branch Context) resolves to the pinned integration branch as the sole apply-capable branch, and the default branch records pending items instead of applying, as a spec branch does.
  - **Safe Update mode** adds the `Integration Branch:` pin only when it is absent from the existing summary; it never rewrites an existing pin. When it adds the pin, it also rewrites the adjacent write-discipline sentence below to apply-capable wording, and states in one line that already-deployed `.agents/*` personas keep the old phrasing until `akili doctor --agents --fix` runs (the next `/akili-audit` reports that as persona drift)
- **The shared-file write discipline** (in the root guides, because it binds every command and agent): on a spec branch, lifecycle side-effect writes — kaizen standardizations, `/akili-archive` guide/TRD syncs, `/akili-audit` outputs — **never edit shared guides, `.agents/` personas, packaged templates, or the TRD**. Each would-be edit is recorded as a pending item and applied on the apply-capable branch (the default branch, or the pinned integration branch when one exists — never both)
- **The concurrency convention** (in the root guides, because it binds **every** session, including ones that never load a persona): one AKILI session per checkout, additional sessions on `git worktree`, and no measurement command (build, benchmark, Lighthouse, E2E) run while a delegated agent is active

Preserve the repository's existing `CLAUDE.md` and `AGENTS.md` conventions and extend them.

**Nested agent guide inheritance:**

Root guides are the parent; major modules or packages may carry child guides:

1. A module/package gets a child `CLAUDE.md` and/or `AGENTS.md` **only when its conventions genuinely diverge from the root** (different stack, test runner, boundaries, or domain rules). Do not scaffold empty child guides for every folder.
2. Child guides stay thin and module-specific. They must never duplicate root rules: the root guide always applies, and children only add or narrow.
3. The root guides must carry a `## Module Guides` index: one line per child guide (`- <path> — <one-line scope>`). A child guide that is not referenced from the parent index is considered drift.
4. **Legacy mode:** create child guides only where the codebase scan shows divergent conventions, and build the parent index from what exists. **Active AKILI-SPECS mode:** preserve existing child guides, add missing parent index entries, and never overwrite customized children.

Agents load the root guide plus the child guide of the module they are touching.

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

The packaged methodology ships the default personas `{leader,implementer,reviewer,tester}.md` under `akili/templates/` inside the active tool's config directory:

- Claude Code: `~/.claude/akili/templates/`
- OpenCode: `~/.config/opencode/akili/templates/`
- Antigravity: `./.gemini/config/akili/templates/` (local) / `~/.gemini/config/akili/templates/` (global)
- Codex: `./.codex/akili/templates/` (local) / `~/.codex/akili/templates/` (global)
- Cursor: `./.cursor/akili/templates/` (local) / `$CURSOR_CONFIG_DIR/akili/templates/` if set, else `~/.cursor/akili/templates/` (global)
- Grok CLI: `./.grok/akili/templates/` (local) / `$GROK_HOME/akili/templates/` if set, else `~/.grok/akili/templates/` (global)

If the packaged templates are available, prefer copying them as the seed. Otherwise draft equivalent personas inline using the structure documented in this command and in `/akili-execute` and `/akili-test`: fence each drafted section with `<!-- akili:section id=<id> since=<release> -->` … `<!-- /akili:section -->` markers and add one empty `<!-- akili:project --> <!-- /akili:project -->` block after the primary instructions, so a later `akili doctor --agents --fix` can upgrade the draft. An inline draft of `leader.md` or `implementer.md` **must carry the shared-file write-discipline guardrail** the packaged templates carry: the spec-branch prohibition on lifecycle side-effect writes **together with its exemption for files an approved `tasks.md` names as the spec's own deliverable**. Never drop the exemption: without it the rule forbids the work of any project whose guides, personas, or templates *are* the product.

**Mode-specific scaffolding policy:**

- **Brand-new (Seed Setup):** copy the four default templates verbatim into `.agents/`. Tailor only the project name and detected stack if known.
- **Legacy (Discovery Setup):** copy the four default templates, then customize **each one individually** from the codebase scan, following the *Injection scope* table below. Give a persona only what its role consumes.
- **Active AKILI-SPECS (Safe Update):** for each existing persona, run the migration when it has no markers, replace every `outdated` section with the current template text, insert every `missing` section, and report every `custom-edited` section without touching it. **Never append an upgrade block for a rule an owned section already covers, and never rewrite the project block or any other project space** (`docs/cli.md` names what each state means). Prefer running `akili update` first, then `akili doctor --agents --fix`, and read its report; when the CLI is unavailable, apply the same steps by hand from the installed templates and their digests. For each missing persona file, install the default template (customized per the *Injection scope* table).

**Injection scope — what the scan writes into which persona:** every injection goes into the persona's `<!-- akili:project -->` … `<!-- /akili:project -->` block, never into an owned section, and only when the persona does not already carry it anywhere. One already living inside a `custom-edited` section is reported as a move to make by hand, never duplicated.

| Detected by the scan | `leader.md` | `implementer.md` | `reviewer.md` | `tester.md` |
| :--- | :---: | :---: | :---: | :---: |
| Design-token path (`docs/ux-ui/design.md`) | — | ✅ must comply | ✅ must audit | — |
| `trd.md` path | — | — | ✅ cites it in FAIL items | — |
| Test / verification command | — | ✅ runs it before reporting | — | ✅ runs the suite |
| Lint command | — | ✅ | — | — |
| Real test runner and its invocation | — | — | — | ✅ |
| Framework conventions | — | ✅ writes to them | ✅ audits conformance | ✅ test idioms |
| Directory boundaries | ✅ judges task independence | ✅ stays inside scope | ✅ flags violations | — |

**Never inject the whole bundle into all four.** It contradicts the templates (`tester.md` states it does *not* audit design-token conformance), it is paid again on every subagent spawn, and every extra copy is a place to drift when a command changes.

The Leader's row is the one most often dropped, because it writes no code. It needs **directory boundaries**: that is what it judges task independence against when deciding whether two tasks may run in parallel (the *Delegation Thresholds* row on concurrent writers in `leader.md`).

**Required content per persona** (the packaged templates carry it; check an inline draft or a customized copy against it):

- **`leader.md`** — orchestration sequence, rework loop with 3-attempt ceiling, structured FAIL handoff to the next Implementer spawn, `execution.md` audit-trail format, `tasks.md` status transitions, AKILI commit standard, Pivot Protocol escalation, **exemplar-file briefing** (each Implementer brief names the closest existing file as the pattern to imitate; skip when nothing comparable exists), the **Delegation Thresholds** floor *and* the **Delegation Ceiling** (one subagent beats several for one task; commit to the delegation; brief precisely once; bounded fan-out; never delegate your own verification — except that the independent Reviewer is `author ≠ auditor`, not self-verification, and must never be collapsed).
- **`implementer.md`** — strict context alignment to constitution + spec, **scope discipline in both directions** (no scope creep and no silent narrowing: finish the whole task, report completion only when it is actually complete, and list what is missing and why when it is not), **exemplar mimicry** (when the brief names an exemplar file, match its structure, naming, and idiom over personal preference; constitution and design spec still win on conflict), aesthetics and design-token compliance from `docs/ux-ui/design.md`, verification rigor (must run the task's verification command before reporting), structured completion report with an optional `Not Done / Assumptions` field.
- **`reviewer.md`** — read-only role, audit checklist (requirement conformance, design-token compliance, technical compliance, stability), structured PASS/FAIL output where every FAIL item lists *Discovered Issue*, *Violated Rule*, and *Remediation Suggestion*, and **inherited-claim re-check**: an `UNVERIFIABLE` claim inherited from an earlier task is re-checked, not accepted — verify the premise (interpreter, tool, credential) still holds.
- **`tester.md`** — single-suite scope (backend unit, frontend unit, integration, or E2E), thin per-suite context, explicit coverage of negative constraints (`BUT it must NOT`) and strict validations (`AND IT MUST`), bounded self-correction inner loop (max 3), distinction between a test defect (fix the test) and a product defect (keep the test red, report `PRODUCT_BUG`), **destructive-probe hygiene** (a probe that mutates a contract, config, or tracked source reverts immediately after each run, never in a batch at the end, and `git status` must be clean before the next probe), and structured `PASS`/`FAIL`/`PRODUCT_BUG` output with a per-scenario coverage slice. Author ≠ tester: prefer a different model than the Implementer.

**Cross-tool compatibility:**

The `.agents/` directory must be tool-agnostic:

- Pure Markdown + YAML frontmatter.
- All AKILI commands resolve `.agents/` relative to the active terminal's current working directory: it binds to the current workspace, and there is no global agents directory.
- Claude Code and OpenCode read `.agents/<role>.md` directly. **Antigravity does not**: it discovers agents under `.agents/agents/`, so it sees only the nested wrappers that Step 8E generates and that point back at these files.

---

### Step 8C: Scaffold Model Routing

**Collect the answers in chat, then let `akili routing` write.** One non-interactive run of the packaged CLI renders the project's `## Model Routing` section, the Step 8E agent wrappers (when the user opts in), and `.agents/model-routing.json` (the answers file a later run re-reads). When the binary is absent or predates `routing` (step 2's `akili help` probe tells you, before any routing command is composed), the **Fallback** below writes the same section by hand.

| What | Rule |
|---|---|
| Where | The project's root `AGENTS.md` **only**. Never write this section into `CLAUDE.md`: a project that keeps one carries it only through its `@AGENTS.md` import |
| Fence | The section sits inside an AKILI-owned fence: `<!-- akili:section id=model-routing since=<version> -->` on the line before `## Model Routing`, `<!-- /akili:section -->` after its last line. The CLI and the Fallback write the same fence id |
| Status | **Guidance** for the main loop: which model to switch to per phase. Enforced bindings for subagents live only in the Step 8E wrappers. Do not add `model:` frontmatter to any command and do not change the installer |
| Terminal | Never send the user to a terminal to run the interactive wizard (`akili routing` with no flags) — you ask the questions, the CLI only writes |

**1. Ask in chat, in this order** (the `QUESTION ORDER` contract of `collectAnswers` in the packaged `bin/routing.js`; the Fallback reuses these answers). Use your question tool. Each answer becomes a flag:

| # | Ask | Flag |
|---|---|---|
| 1 | Which hosts the project uses — Claude Code, OpenCode, Antigravity, Codex, Cursor (now Grok Build; the host key stays `cursor`), Grok CLI (the `grok` CLI; host key `grok`). Ask about **all six**, even when the user works in only one today: an unselected host keeps its registry column — its recorded one, else the defaults of the registry in use or `<CONFIRM SLUG>` placeholders — never a dropped column | `--hosts claude,opencode,antigravity,codex,cursor,grok` (the selected ones). On a re-run, omit it or name **every recorded host**: later runs no longer manage a host left out |
| 2 | Per selected host, in host order: the models the user can actually run there — plan and rate limits on Claude Code, the OpenCode roster, `agy models` on Antigravity, the `/model` roster **and account plan** on Codex, `grok models` on Cursor and on Grok CLI (plan-gated: Codex Sol and Astra; on Grok CLI `claude-opus-5-6`, `gpt-6.2-sol` and `gemini-helium`, without which T3 and T6 are `grok-4.7`; on Cursor the Plus plan has only Grok and Composer models, so T3 is `grok-4.7`. A Codex account that rejects Sol: `--models codex=gpt-6.1-terra,gpt-6-luna`, which keeps Reviewer ≠ Implementer. An Antigravity plan with only Helium and Hydrogen, no Neon: T1 `gemini-helium-high`, T3 `gemini-4-hydrogen-high`). For an id outside the roster of the registry in use: which tiers (T1–T6) it serves. For a dated id: why it is pinned (alias-first rule: on Claude Code use the floating `opus`, `sonnet`, `haiku`; pin a dated id only when the user deliberately wants to freeze a version) | `--models <host>=<id>[@T<n>[+T<m>]],…` (one per host); `--pin-reason <host>=<id>=<text>` per dated id |
| 3 | Per selected host: the CLI invocation (`claude`, `opencode`, `agy`, `codex`, `agent`, `grok`). **Ask; never probe the filesystem.** An unconfirmed invocation gets no flag and renders `<CONFIRM>` | `--cli <host>=<binary>` |
| 4 | Antigravity only: the Reviewer's tool names, **confirmed against the installed binary** (the *Google Antigravity* section that Step 8E names). Unconfirmed → no flag; the restriction is omitted and reported | `--antigravity-tools <a,b>` |
| 5 | OpenCode only: the agent directory, when not `.opencode/agent` | `--opencode-agent-dir <path>` |
| 6 | Step 8E's one question — bind the personas with native wrappers? | `--wrappers yes` or `--wrappers no` |
| 7 | Show the derived tier table and ask the user to accept or adjust it (step 2 below). A tier adjustment is a placement: re-run with the host's **full** model list in `--models`, the moved id written `<id>@T<n>` | `--yes` on the real run once accepted (the preview carries `--yes` too — without a TTY the CLI requires it) |
| 8 | A host whose Reviewer (T3) cannot differ from the Implementer (T2) is `unsatisfiable`: ask whether to add a model, dispatch its T3 to another host, or leave it (registry written, that host's wrappers skipped) | `--t3-cross-host <host>=<other>` |

**2. Probe, preview, then run.** When `.agents/model-routing.json` already exists, compose from *Upgrading a routed project* (end of this step) instead of the full command below. First run `akili help` once and look for `routing` in its output (`akili help | grep -c routing`). No `routing` in the help, or `akili` not resolving at all, means the **Fallback**, and you compose no routing command. When the help lists `routing`, show the derived table with the same command plus `--yes --dry-run` (no `--json`): it prints the tier table and the planned writes and writes nothing in the project. Without a TTY the CLI asks nothing and requires `--yes` even for a preview (it otherwise exits 1). Once the user accepts, run the command for real:

```bash
akili routing --project . --hosts <h1,h2> --models <host>=<id>[@T<n>[+T<m>]],… [--models …] --cli <host>=<binary> [--cli …] --wrappers yes|no [--t3-cross-host <host>=<other>] [--antigravity-tools <a,b>] [--opencode-agent-dir <path>] [--pin-reason <host>=<id>=<text>] --yes --json
```

Never add `--force` or `--adopt` on your own: each overwrites something the user owns, and each needs the user's answer (step 3).

**3. Read the result — three branches.** The step 2 probe picks the branch; the command's output is read only on the first.

| Branch | Probe (`akili help`) | What you see | Do |
|---|---|---|---|
| **CLI present, knows `routing`** | Lists `routing` | One JSON object on stdout: `dryRun`, `exitCode`, `hosts`, `writes[]` (`relPath`, `token`, and `note` only when there is something to report), `restrictions`, `authorAuditor`, `placeholdersByColumn`, `sectionBytes`, `stale`, `reports`, `hints`, `registry` | Keep it for Step 9. Act on the tokens in the next table |
| **CLI present, predates `routing`** | Runs, but lists no `routing` | Nothing to read — compose no command. If one ran anyway, this binary exits 1 with `ERROR: Unknown option '--project'` or `ERROR: Unknown command: routing` on stderr, and no flag fix helps | Run the **Fallback**. Tell the user a newer `akili-specs` package provides the command |
| **CLI absent** | The shell cannot resolve `akili` | Nothing to read | Run the **Fallback** |

On a binary whose `akili help` lists `routing`, any other `ERROR:` line (a usage error, a flag the CLI rejects) is not a fallback trigger: fix the flags from the message and re-run. The one exception is ``unknown host `grok` ``: that binary predates the Grok CLI host. Ask the user to update the package (`akili update`); never drop the host to make the run pass. If they decline, or the update fails or the error returns, run the **Fallback** for every selected host and report why.

**The registry in use.** A run takes model data from the newest valid registry (remote file, user cache or package) and checks `--models` ids against it. Tell the user which one: the preview's `registry:` line, or the `registry` object (`source`, `revision`, `updatedAt`, `url`, `remote`, `reason`). Relay `reports[]` as written, including new models and the warning that the registry may be older. When an id is not in that registry, ask for a corrected id (or its tiers) and re-run.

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

A role with no row in `writes[]` (dispatched cross-host, or a pick with no wrapper value) is explained in `reports[]`. The answers file otherwise reads `created`, `replaced` or `unchanged`: nothing to do.

**`stale[]` and held hosts.** Each `stale[]` line, `stale? <id> not in packaged roster (<date>)`, names a packaged model the registry in use retired, on any recorded host, selected or not; ids the user added are never listed. Report them, never edit them. A selected host whose roster has one is **held** when all six of its tiers are recorded (otherwise it derives from the models left): column, author ≠ auditor value and wrapper files stay as they are, and `reports[]` carries `<Host>: held — … move with: akili routing --models <host>=<ids> --yes`. Look for that line even when the wrapper token is `skipped (wrappers=no)`. Show the user the command, drop any model their plan lacks, and run it **only on their yes**; add `--force` only if they also agree to replace existing wrapper files.

In **Legacy** mode, annotate the project's actual tooling after the run, directly below the closing fence marker: an annotation inside the fence is a hand edit that the next `akili routing` run refuses.

In **Active AKILI-SPECS (Safe Update)** mode, also after a run that succeeds, **flag stale entries**: compare the project registry against the packaged default in `docs/model-routing.md` and list (do not edit) entries that name models the tool no longer offers or dated pins that an alias would now cover. The user decides whether to refresh them.

#### Fallback (no `akili routing`)

When the probe or the ``unknown host `grok` `` exception sends you to the Fallback, or `AGENTS.md` keeps an unfenced section whose gaps are filled by hand, read `software-architect/references/constitution-routing.md` (by path), section *Fallback*, and write by hand from it; if it cannot be read, write no section, say so and name `akili update`. The section it writes carries the same fence and **every** host column, an unknown roster as `<CONFIRM SLUG>` and never a dropped column. Do not overwrite an existing customized registry.

**Upgrading a routed project.** With an answers file present, `akili routing --yes` (preview with `--dry-run`, then `--json`) re-uses the recorded answers; add only the flags for what the user changes. **`--models <host>=…` replaces that host's whole roster**, so list every model the host should keep, not only the new one: `--models claude=opus,sonnet,haiku,fable@T1+T3` adds `fable`. Take the kept ids from `roster` in the answers file, each with its `@T<n>` placement and `--pin-reason` where it has one. Never carry a retired id over: passed by hand it stops counting as packaged, so the host loses its hold.

| What the project has | What the re-run does |
|---|---|
| A fence nobody edited | Recognizes it, by the digest in the answers file or, for a file from v2.34.0 to v2.50.0, by the previous rendering: `replaced`, exit 0 |
| A hand-edited fence, or one from before v2.34.0 that no longer matches | Refuses it without `--force` |
| An unfenced section | Skips it without `--adopt` |
| A host with retired models | Holds it: recorded models and wrapper files stay |
| A host with no retired models | Keeps its roster but derives its tiers again, so a pick can move to another model in that roster. Show the user any pick that moved |

New models reach a recorded host only through `--models`. Existing wrapper files change only with `--force`, which also overwrites a hand-edited fence.

Confirm the user's available models before writing concrete identifiers, for every host in question 1: an unanswered host gets `<CONFIRM SLUG>` placeholders, not a deleted column. **Rate limits are per-generation, not per-family**: a new top-tier generation draws on its own quota, so moving T1/T3 onto it neither frees nor inherits headroom. If the user carries a **frontier escalation** (the `fable` alias on T1/T3, or a dated pin), flag it for re-justification whenever the `opus` alias advances a generation: try the alias at `xhigh`/`max` before renewing the pin.

---

### Step 8D: Scaffold the Skill Map

Add or upgrade a `## Skill Map` section in the project's root `AGENTS.md` **only** (never duplicated into `CLAUDE.md`), so the project declares which stack-dependent skills apply to it. `core` and `conditional` skills are already wired into the command prompts; **`stack` skills are never hard-referenced by commands**, and this Skill Map is how they reach the agents (see the packaged `docs/skills/governance.md`).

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
3. **Environment-provided rows, when the user confirms the tooling.** A skill shipped by a *tool* rather than by AKILI belongs in this map too. Standing examples: an agent orchestrator's coordination skill (e.g. `orchestration`), loaded by the **Leader** before it dispatches cross-host or parallel work; `playwright-cli` (Microsoft's browser-automation skill), assigned to **E2E Testers** and browser-verification tasks when installed, instead of the Playwright MCP; the `hyperframes` family (HTML-based video composition), when the project's work includes producing video content, whose row's note names `video-production` as the AKILI route (the packaged bridge skill that carries the availability gate); and, for a project with a browser-rendered UI only, Modern Web Guidance (`modern-web-guidance`, Google Chrome's platform-implementation guides), whose row is an availability and pin note, never a skill to assign, with *When to load*: "never assigned or loaded directly; reached through `impeccable-bridge` → `references/modern-web.md` when a web UI task's route says `platform mwg`; optional `pin <x.y.z>`".
   Ask the user before adding one; never infer it from the filesystem, and never write the MWG row for a project with no web UI or assert that the skill is installed. Mark the row's *When to load* with the availability condition, because the map is **committed and shared while the tooling is per-developer**: a teammate without that tool must still be able to run every command, except that a spec whose `Deliverable` selects the skill (`Deliverable: video`) stops at `video-production`'s availability gate (a `platform` selector never stops). Never copy the skill into the repository: a vendored copy goes stale (see the packaged `docs/skills/governance.md` → *Environment-provided skills*).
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

Offer to generate **tool-native agent definitions** that bind the `.agents/` personas to the models in the `## Model Routing` registry (Step 8C). They enforce model routing for the multi-agent fan-out and make **author ≠ auditor structural**: the Reviewer wrapper is pinned to a different model than the Implementer wrapper.

Ask the user first (one question, the sixth of Step 8C): *"Bind the AKILI personas to models with native agent wrappers, so the Implementer/Reviewer/Tester automatically run on their tier's model?"* If declined, skip this step — the guidance-only flow keeps working.

**Generated by the same `akili routing` run.** The answer goes in as `--wrappers yes|no`; on `yes` the run writes the wrappers for every selected host from the same mapping as the registry, and its JSON reports each file's token and each Reviewer's restriction state. The *Per tool* sections and the rules below are the **contract** that run implements, and the **fallback** when Step 8C took its Fallback. Either way, existing wrapper files are skipped unless the user asks to replace them (rule 4; `--force` on the CLI).

**Which roles get a wrapper (every host).** T3 is the first T3 candidate (the user's T3 placements, then the registry's T3 preference, limited to the roster) that differs from the T2 pick. Compare model IDs; on Antigravity, two picks that both have a tier value differ only when those values differ, so two Gemini Helium IDs do not differ. Apply these before any per-tool rule: the first three rows end the decision, the last three add up.

| Case | Wrappers written for that host |
|---|---|
| The user declined wrappers | None |
| Held host (Step 8C) | None; existing files stay |
| `unsatisfiable`: no T3 candidate differs, or T2 is a `<CONFIRM …>` placeholder, and no cross-host Reviewer | None, all four roles; report it (Step 8C question 8). Never escalate to force a Reviewer |
| Reviewer dispatched cross-host | Every role but the Reviewer; report the dispatch |
| A role's tier has no mapping or is a `<CONFIRM …>` placeholder | Every role but that one; report it and ask for an ID |
| The Reviewer's `model` equals that of the Implementer file on disk | Every role but the Reviewer (rule 1) |

**Per tool.** Read `software-architect/references/constitution-routing.md` (by path), section *Per tool*, and in it only its opening role table and the section of each host concerned, when: a wrapper is written or checked by hand (Step 8C took its Fallback, or the OpenCode agents live in `opencode.json`); question 4 asks for Antigravity's tool names; or the run wrote or kept wrappers for a host other than Claude Code, whose section says what to verify and tell the user before Step 9. If it cannot be read, write no wrapper by hand, say so and name `akili update`.

**`.agents/` holds four tenants** (one repo, four non-colliding uses of the same directory name):

| Path | Tenant | Written by |
|---|---|---|
| `.agents/<role>.md` | AKILI personas (all hosts) | `/akili-constitution` Step 7 |
| `.agents/agents/akili-<role>/agent.md` | Antigravity wrappers | Step 8E, above |
| `.agents/skills/<name>/SKILL.md` | Codex, Cursor, Grok CLI and Antigravity repo-scope skills | `akili install --tool codex\|cursor\|grok\|antigravity --local` |
| `.agents/model-routing.json` | Model-routing answers (all hosts) — what a later `akili routing` run re-reads | `akili routing` (Step 8C); the Fallback writes none |

**Rules:**

1. The Reviewer wrapper's model MUST differ from the Implementer wrapper's model. A host where the registry cannot separate them is `unsatisfiable` (table above). Compare it with the Implementer file that will be on disk, including one kept without `--force`: if the two match, skip the Reviewer and name that file. The Tester wrapper should also **prefer** a model different from the Implementer's (author ≠ tester — a preference, not a hard rule); if they collapse, note it in the summary rather than blocking.
2. The Reviewer wrapper SHOULD carry the host's read-only restriction, and it is the **only** wrapper that carries one: the write-axis half of `author ≠ auditor`. Unlike rule 1 it is not blocking. Where the syntax cannot be confirmed, or naming a tool wrong would hang the agent, **omit it and say so**; where the host does not honor it in an agent file (Codex `sandbox_mode`), write it and say so. An omitted restriction leaves the Reviewer read-only by instruction, which works; an **unreported** omission is the real defect, because it looks like an enforced one.
3. Wrappers reference `.agents/<role>.md`; they never duplicate persona content. Editing a persona requires no wrapper change; changing a model means re-running `akili routing` (`--force` replaces an existing wrapper) or, by hand, editing the wrapper and the registry.
4. **Mode policy:** Brand-new/Legacy — create the wrappers when accepted. Active AKILI-SPECS — never overwrite existing wrapper files; create only missing ones and flag model drift between existing wrappers and the current registry.

---

### Step 8F: Scaffold Guardrail Hooks (opt-in)

Offer to scaffold a **guardrail hook**: a script plus an entry in the project's `.claude/settings.json`, on Codex in `.codex/hooks.json`, and on Cursor, after one question, optionally in `.cursor/hooks.json`. The design rule that gates what belongs here: **a hook may block a violation; it must never perform an action the methodology routes through judgment.** Auto-committing, auto-formatting into the diff and auto-syncing state are *actors* and stay out. Guardrails only.

Ask the user first (one question): *"Scaffold the AKILI guardrail hook, so a task cannot be marked `[x]` without Reviewer PASS evidence in `execution.md` — enforced by the harness, not by prompt discipline?"* If declined, skip — the prose rules keep working as before.

**When accepted:** read `software-architect/references/constitution-hooks.md` (by path), sections *Common* and *Claude Code*, plus the section of each other selected host (*Codex*, *Cursor*, *Grok CLI*), and follow them. The script is the packaged file `references/akili-tasks-gate.sh`, which you copy: you do not need to read it, and never retype it. If the reference cannot be read, write no hook, say so and name `akili update`. The *Host-data table* that the script's messages cite is a section of the same file: read it when the user asks about a denial or wants to change the script.

Never overwrite an existing gate script or hook entry, and never write into a hook or settings file that is not valid JSON: stop and name the file.
---

### Step 9: Present and Confirm

After drafting or enhancing the documents, generate a short, easy-to-understand summary covering:

- What was created vs enhanced
- Which of the three modes was applied (Brand-new / Legacy / Active AKILI-SPECS) and why
- Whether CodeGraph was used, initialized, declined, or unavailable
- The chosen spec taxonomy under `docs/specs/`
- The main problem statement and personas captured in the PRD
- The main UX/system decisions captured in the UX/UI design document
- The main technical decisions captured in the TRD
- The core infrastructure decisions captured in the Infrastructure document
- The state of `.agents/` (created from defaults, customized to detected stack, or preserved with upgrades) and any customizations applied
- The `## Model Routing` registry (Step 8C): whether `akili routing` wrote it or **the Fallback was used** (and why: binary absent, older than `routing`, or older than the Grok CLI host and not updated); that it was written to the root `AGENTS.md`, which host columns it carries, and any `<CONFIRM SLUG>` placeholders left for the user to fill. When the `--json` result exists, read these from it, never from memory: `hosts`, the placeholder count per column (`placeholdersByColumn`), every file written or skipped with its token and `note` (`writes`), each Reviewer's restriction state (`restrictions`), `authorAuditor` per host, and any `stale` ids. When `exitCode` is 1 with a `refused (…)` token on `AGENTS.md`, say plainly that the section was **not** written, whether the wrappers and the answers file were (`skipped (fence refused)` on their rows means nothing was), and what the user decided. Name each **held** host, its move command, and whether the user ran it. After a Fallback run, repeat that a later `akili routing` needs `--force` on the hand-written fence
- The `## Skill Map` (Step 8D): which stack skills were mapped, and on what evidence
- The Step 8E agent wrappers: declined, or generated. When generated, name per host each wrapper file written, the `model` value it binds, why any role has none, and whether the Reviewer carries the host's **read-only restriction** or is read-only by instruction only (Step 8E rule 2). The Reviewer's model differs from the Implementer's (T3 ≠ T2), while the Leader (T1) may share the Reviewer's model and the Tester (T2) the Implementer's. Then state plainly:
  - Codex: **the Reviewer is read-only by instruction**. The wrapper carries `sandbox_mode`, but an agent file does not override the parent's, so `restrictions` reading `applied` means written, not enforced.
  - Cursor: **the Reviewer is read-only by `readonly: true` only in apps that read `.cursor/agents/`**, which the `grok` CLI does not: there, neither the model nor the restriction applies.
  - Antigravity: the roster model a borrowed Reviewer value came from, and the model to start the session on.
  - Grok CLI: the Reviewer's `tools` limit and the `model:` binding are `UNVERIFIED`.
  - The `.agents/` four-tenant table of Step 8E, so the user knows the layout is collision-free.
- The Step 8F guardrail hook: declined, or scaffolded. When scaffolded, say that the PASS check is the v1 heuristic, and the state per selected host: **enforced** on Claude Code, Codex, and the Cursor CLI (observed 2026-10-01; **the Cursor IDE is unverified**), not yet observed live on the Grok CLI, **instructional** on OpenCode and Antigravity. On Codex, also name the script location used (its own `.codex/hooks/` copy, or the shared `.claude/hooks/akili-tasks-gate.sh`) and the hook-trust state ("hook trusted via `/hooks`: yes/no"): an untrusted hook is scaffolded but inert. On Cursor, also name the import-toggle answer (the *Include Third-Party Plugins, Skills, and Other Configs* setting: on / off / unknown) and which hook entry exists as a result (the imported `.claude/settings.json` entry alone, or that plus a native `.cursor/hooks.json` entry)
- **For Codex projects only:** a one-line check that the combined `AGENTS.md` (constitution summary + `## Model Routing` + `## Skill Map`) stays under Codex's project-doc read limit; the config key to raise if it doesn't is `project_doc_max_bytes` in `config.toml` (`Last verified: 2026-09-16` — <https://learn.chatgpt.com/docs/config-file/config-reference>). That page states no default byte count, so confirm the installed default before telling the user how close they are to it. When `akili routing` wrote the section, use `sectionBytes` from its `--json` result for the `## Model Routing` share
- Any assumptions and open questions that still need validation

Report a step that was **skipped** as explicitly as one that ran.

**Close with the next step, by mode** — never end at "baseline created" without saying what comes now:

| Mode | Next step to recommend |
|---|---|
| **Brand-new** | **Do not re-propose the seed** — the PRD *is* that intent, already reviewed here. Run `/akili-propose <first-milestone>` in its **Greenfield track**: it reads the PRD and decomposes the v1 scope into bounded changes with a build order. If v1 is genuinely one bounded piece, go straight to `/akili-specify <spec-path>` |
| **Legacy** | Normal flow: `/akili-propose <change>` for the first piece of work — or `/akili-audit` first if the goal is understanding drift before touching anything |
| **Active AKILI-SPECS** | `/akili-resume` to pick up in-flight specs, or `/akili-propose <change>` for new work |

**Context checkpoint:** once this phase is approved (under `pre-approved`, at once) and every decision given in chat is written to its file, the next command needs nothing from this session, and a session that keeps this phase's context pays for it again on every call. Name the host's context reset before the next command: in Claude Code, `/clear`, then the command. On another host, name its equivalent only if confirmed. It is one line, never a pause: when the same session was asked to run the next phase too, go on.

Ask the user whether to approve or request changes. Under `pre-approved` the phase is approved at once: present the summary and do not ask. If changes are requested, revise the affected documents and re-present.

---

## Verification Checklist

Before presenting the summary, confirm each of these. Report any that fail rather than closing the command silently.

- [ ] `docs/prd.md`, `docs/ux-ui/design.md`, `docs/trd/trd.md`, and `docs/infrastructure.md` exist and are non-empty.
- [ ] `docs/specs/general-setup/` templates exist, including `family.md`.
- [ ] `docs/specs/kaizen/` and `docs/specs/audits/` exist, each holding its one-line README and nothing that a reader could mistake for a kaizen entry file or an audit report.
- [ ] `.agents/` contains `leader.md`, `implementer.md`, `reviewer.md`, and `tester.md`.
- [ ] **CodeGraph was explicitly resolved, not silently skipped**, in Legacy/Discovery mode especially. Exactly one of: `.codegraph/` exists and was used; the user was offered `codegraph init -i` and accepted (initialized) or **declined**; or the CLI is unavailable. **"Optional" means the user chooses, not that the step may disappear**: Step 9 must name which of the four states applies.
- [ ] If Step 8E wrappers were generated for **Antigravity**, they live under `.agents/agents/` (not at the root of `.agents/`) and every dispatched role carries `subagent: true`. A wrapper missing either is inert without erroring.
- [ ] If Step 8E wrappers were generated, the **Reviewer** wrapper's state is named in the summary: it carries the host's read-only restriction; or it was deliberately omitted (syntax unconfirmable, or a wrong tool name would hang the agent); or it is written but not enforced (Codex `sandbox_mode`; Cursor in the `grok` CLI; Grok CLI `tools`, unverified); or no Reviewer wrapper exists (on Antigravity: no roster model gives a tier value other than the Implementer's). Verify no *other* wrapper carries one, and that the Reviewer's model differs from the Implementer's (rule 1).
- [ ] The Step 8F guardrail was **explicitly resolved**: declined and said so, or scaffolded. When scaffolded: the script at `.claude/hooks/akili-tasks-gate.sh` (on Codex, `.codex/hooks/akili-tasks-gate.sh` or the existing `.claude/hooks/` copy) equals the packaged file or its difference is reported; each entry was merged without clobbering existing hooks; the step stopped rather than wrote where `.claude/settings.json` or `.codex/hooks.json` was invalid JSON; the cross-host asymmetry is named. On a Cursor project, the step asked the import-toggle question, recorded the answer, and left exactly one entry **active** on Cursor: the imported `.claude/settings.json` entry when the toggle is on, or the native `.cursor/hooks.json` entry (`failClosed: true`, pointed at a resolved existing script path) when it is off or unknown.
- [ ] Scan-derived context was injected **per the Step 8B injection-scope table**, not as one bundle copied into all four personas: `tester.md` must **not** carry the design-token path, and `leader.md` **must** carry the directory boundaries.
- [ ] **A `## Model Routing` section exists in `AGENTS.md`, and is not duplicated into a `CLAUDE.md` body**: a kept `CLAUDE.md` carries it only through its `@AGENTS.md` import. `docs/model-routing.md` is the packaged reference and is **not** copied into the project.
- [ ] That registry carries **every supported host column** (Claude Code, OpenCode, Antigravity, Codex, Cursor, and Grok CLI), with `<CONFIRM SLUG>` placeholders for any roster the user could not confirm — never a dropped column.
- [ ] The registry includes the six tiers, the `Updated: <YYYY-MM>` stamp, the author ≠ auditor note, and the Effort dial subsection.
- [ ] **The `## Model Routing` section carries the `akili:section id=model-routing` fence**, and the summary says whether `akili routing` or the Fallback wrote it.
- [ ] **A `## Skill Map` section exists in `AGENTS.md`, and is not duplicated into a `CLAUDE.md` body** — same rule as `## Model Routing` above.
- [ ] In Safe Update mode, no project space was changed in the baseline docs, `.agents/`, the registry, or the Skill Map.
- [ ] Every legacy path migration proposed in Step 1 was either applied with references updated, or explicitly declined by the user.

---

## Outcome

At the end of `/akili-constitution`, the repository has a project-level baseline that `/akili-specify`, `/akili-execute`, `/akili-validate`, and `/akili-test` can rely on without guessing: the baseline documents, the `.agents/` personas, and a root `AGENTS.md` with a `## Model Routing` registry (the Reviewer on a different model than the Implementer) and a `## Skill Map`.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
