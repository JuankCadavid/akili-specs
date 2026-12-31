---
name: akili-audit
description: Run spec-to-code drift auditing to detect differences between active codebase reality and the active UX/UI design and TRD, run `design` mode to evaluate the design quality of an existing product (read-only, P1–P3 findings), or run `modern-web` mode for an opt-in, report-only scan of web UI source for modern-platform replacements.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Audit AKILI Specifications for Drift

Detect and report drift between the project's specifications (PRD, UX/UI Design, and TRD) and the actual implementation in the codebase.

## Usage

```
/akili-audit
/akili-audit design [<url|path>]
/akili-audit modern-web [<path>]
```

With no argument the command runs the spec-to-code **drift audit** below. With `design` it runs a **design evaluation** of an existing product instead (see *Design Evaluation Mode*); the drift steps do not run in that mode. With `modern-web` it runs an opt-in, report-only **modern web scan** of the project's web UI source (see *Modern Web Mode*); the drift steps do not run in that mode either. The mode is chosen by the argument and by nothing else: the user typing `modern-web` is the opt-in. In every mode, a pre-approved request follows *When the request is pre-approved* (Step 4).

## Behavior

### Step 0: Read Project Specifications

**Model checkpoint:** This phase runs best on **T4 Context-Ingest** for the scan and **T3 Auditor** for judging drift; recommend the deeper tier's model. The project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) is a floor, not a ceiling: if the session model is the stronger one, pass silently and flag the stale registry entry for update. Only when the registry's model is stronger, tell the user in one line and offer to switch at the first approval pause (`/model` in Claude Code, Codex and the Cursor CLI; the model selector on other hosts); when the request is pre-approved, only the line. Never block on this: continuing on the current model is always allowed.

First, read the constitutional documentation baseline in the repository:

1. `docs/prd.md`
2. `docs/ux-ui/design.md` (legacy fallback: `docs/system-design/design.md`)
3. `docs/trd/trd.md` (legacy fallback: `docs/detailed-design/detailed-design.md`)
4. Any active specs in `docs/specs/` that are not yet archived.
   - **Non-spec carve-outs.** These directories under `docs/specs/` are never a spec and are never read as one: `archive/`, `general-setup/`, `quick/`, `kaizen/`, `audits/`, `reviews/`, plus any family container — a folder whose only spec file is `family.md`. `audits/` matters most here: it holds this command's own prior drift reports, which are audit output and never audit input.

### Step 1: Scan Active Codebase

Perform codebase analysis (preferring CodeGraph if `.codegraph/` exists, or utilizing Grep, Glob, and file structures) to extract:

**CodeGraph check — offer it, do not just use it if present.** If `.codegraph/` **does not** exist and the `codegraph` CLI is available, **ask the user whether to run `codegraph init -i` before scanning**, except when the request is pre-approved (Step 4): do not ask, start no index. Never block the audit on it: a declined or unavailable graph proceeds on `Glob`/`Grep`. If the CLI is **not installed**, tell the user in one line how to fix that permanently — *"CodeGraph CLI not found — install with `npm install -g @colbymchenry/codegraph` (then `codegraph init -i`) for a higher-confidence audit; continuing on `Glob`/`Grep`"*. **Absence changes the tool, never the scope**: every Step 2 drift category is still swept, at full depth, via `Glob`/`Grep`. Record which of the five states applied (used / offered and declined / unavailable / not applicable / not initialized (pre-approved, not asked)) in the report's **Code Graph Used** field: a scan without the graph has a different confidence profile.

1. **API Surfaces & Services:** Active REST/GraphQL endpoints, controllers, and domain services.
2. **Database Schemas & Models:** Active database tables, ORM entities, and schema migrations.
3. **UI Components & Pages:** Actual directory structure of frontend views, components, and design tokens.
4. **Key Modules & Dependencies:** Registered packages, external integrations, and package manifest frameworks. Detect the stacks by reading `software-architect` → `references/stack-detection.md` and applying its rows to the repository's manifests (a manifest that matches no row is `<stack> — no packaged skill`; an unreadable manifest is reported as the table's `not read:` line; a repository with no manifest has no detected stack; with the table absent, say so once and skip the detection); step 2 compares them with the Skill Map.

**Delegation Thresholds (scout scan):** Apply the *Delegation Thresholds* from `.agents/leader.md` to this scan — when a single extraction above requires reading **4+ full source files**, delegate it to a scout/Explore subagent per area (API, schema, UI, modules) and judge drift from their conclusions in Step 2. CodeGraph lookups do not count toward the threshold. This keeps the T3 drift-judging context clean of raw file dumps.

### Step 2: Compare Documentation vs. Codebase Reality

Audit for discrepancies, classifying findings under the following categories:

* **Stale Specification (Documentation > Codebase):** Features, API endpoints, views, or database fields documented in the specs/TRD but completely missing or commented out in the codebase.
* **Undocumented Feature (Codebase > Documentation):** Modules, API endpoints, major components, or integrations added to the codebase but completely missing from the PRD, UX/UI Design, or TRD.
* **Visual/Design Token Mismatch:** Colors, typography, spacing, or component structures used in the codebase that violate the styling tokens and design principles declared in `docs/ux-ui/design.md`.
* **Technical Constraints Violation:** Architectural layout in the codebase that conflicts with patterns (e.g. testing requirements, security rules, file structuring) documented in `docs/trd/trd.md`.
* **Skill Map drift:** with the area 4 detection result and the project's `## Skill Map` (root `AGENTS.md`/`CLAUDE.md`), report in both directions. First, a detected stack that has packaged skills and no matching Skill Map row; a `<stack> — no packaged skill` result is not drift, because no row could exist for it. Second, a Skill Map stack row (a row for a stack skill, not an environment-provided or any-stack row) with no matching manifest; a row for a Seed project's declared stack, which has no manifest yet, is not drift, and a row whose manifest came back `not read: <path>` is not evaluated, reported with that line. When the project has no `## Skill Map`, report each detected stack as unmapped in one line and do not evaluate the second direction. When `stack-detection.md` is absent, report this category unevaluated with that reason and say so once. Report only — never edit the Skill Map; the fix is `/akili-constitution` Safe Update.
* **Agent Guide Drift:** Modules whose conventions clearly diverge from the root but lack a child `CLAUDE.md`/`AGENTS.md`, child guides missing from the parent's `## Module Guides` index, guide entries pointing at modules that no longer exist, or root-guide structure descriptions that no longer match the codebase.
* **Persona injection bleed:** scan-derived project context repeated across all four `.agents/*.md` personas instead of scoped to the role that consumes it (`/akili-constitution` Step 8B → *Injection scope*). Report-only: Safe Update never rewrites the project block, and each extra copy is re-read on **every** subagent spawn and can go stale silently. The two clearest tells: a design-token path in `tester.md` (which explicitly does not audit tokens), and directory boundaries **missing** from `leader.md` (which needs them to judge task independence). Remediation is a manual trim — `akili doctor --agents --fix` does not touch the project block.
* **Model Registry Drift:** The project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) names models the host tool no longer offers, uses dated model pins where a floating alias exists (violating the alias-first rule) without a recorded reason, is missing tiers or the author ≠ auditor note versus the packaged default in `docs/model-routing.md`, or the Step 8E agent wrappers (`.claude/agents/akili-*.md` / OpenCode agent config / `.agents/agents/akili-*/agent.md` / `.grok/agents/akili-*.md`) declare models that contradict the registry (an Antigravity wrapper names a tier value, not an ID, so compare by the registry model's `wrapperModel`: a Leader on `inherit` is not a contradiction, and neither is a Reviewer whose tier value differs from the Implementer's, even when it is not the T3 pick's; a Leader on any other value is one, and so is a Reviewer on `inherit` or on the Implementer's value), or the wrappers, `.agents/model-routing.json` (the answers file `akili routing` writes and re-reads), and the fenced `## Model Routing` section disagree with one another — `akili routing --dry-run --yes` re-plans from that answers file and prints each disagreement as a `— model drift: file says X, mapping says Y` note on a wrapper or a `refused (hand-edited fence; --force to regenerate)` line on `AGENTS.md`. Report only — never edit the registry or wrappers during the audit.
* **Antigravity wrapper gaps (silent — the harness degrades without erroring):** the project carries `.agents/*.md` personas but no `.agents/agents/` wrappers, so **Antigravity cannot see the personas at all** — it discovers agents one level deeper, and the run silently falls back to an unprimed generic agent. Also flag a wrapper missing **`subagent: true`** (it exists but the Leader can never reach it via `invoke_subagent`), a Reviewer or Implementer without `mainAgent: false` (they leak into the primary-agent picker as selectable main agents), and a Reviewer whose `tools` list grants write access — the one host where read-only can be *enforced* rather than merely instructed. A wrapper that routing skips by rule is not a gap (`/akili-constitution` Step 8E), so test a missing one against those rules, read from `.agents/model-routing.json`; this overrides the first sentence above. No role is a gap when `wrappers` is `no`, on a held host (`akili routing --dry-run --yes` reports it), or when `authorAuditor.antigravity` is `unsatisfiable`. A single role is not a gap when its tier's `mapping.antigravity` `primary` is absent or a `<CONFIRM …>` placeholder, and an Implementer or Tester is not one when the T2 pick has no tier value. A missing Reviewer is also not a gap when (a) `authorAuditor.antigravity` is `cross-host: <host>`, (b) no roster model has a tier value other than the Implementer's (note that author ≠ auditor is not bound there), or (c) its value would equal that of the Implementer file kept on disk: report that file's model drift instead, fixed by `akili routing --force`. In any other case it is a gap. With no answers file, or one whose `hosts` omits `antigravity`, report missing wrappers unevaluated. Every failure in this group is quiet: nothing errors, the loop just stops being the loop.
* **Missing host column (high impact):** the registry carries fewer host columns than the packaged default — typically because it was scaffolded from a single tool and the others were dropped instead of placeholdered. **The registry belongs to the project, not to the session that wrote it**: a missing column leaves any future session in that host with nothing to read, and silently breaks its Step 8E wrappers and every command's model checkpoint. Flag the absent column and name the packaged defaults that would restore it; the fix is `<CONFIRM SLUG>` placeholders, never a deleted column.
* **Tier/model mismatch:** a model sits in a tier whose dominant demand it does not serve — a small-context model in **T4 Context-Ingest**, a non-vision model in **T6 Multimodal**, a slow deep-reasoner in the high-volume **T2** fan-out, or T2 and T3 resolving to the same model (breaking `author ≠ auditor`). Compare each entry against the tier definitions and the *Why these models* rationale in `docs/model-routing.md` rather than against the slugs alone: the registry can be perfectly well-formed and still route a phase to a model that cannot do the job. Adjacent tiers swapped with each other is the common shape.
* **Model Generation Drift:** Aliases absorb a new model generation silently, so the *registry* can be perfectly current while everything calibrated around it has gone stale. Flag, without editing: (a) a **frontier escalation pin** whose recorded reason predates the current `opus` generation — each generation narrows the gap the pin was bought to close, so it needs re-justification against the alias at `xhigh`/`max`; (b) an **`Updated:` stamp older than the current model generation**, meaning the effort defaults were never swept for it (`docs/model-routing.md` → *Effort dial* → re-baseline rule); and (c) `.agents/*.md` personas whose sections `akili doctor --agents` reports as `outdated`, `missing` or `unmarked` against the CLI's packaged templates, reported as counts by state (`docs/cli.md` names what each state means) — run it when the CLI is available, or read the states by hand from the installed templates under `akili/templates/` in the active tool's config root and `digests.json`, probing both the home-directory root and its `--local` project-root variant (that same config root sitting under the project instead of the home directory) and stopping at the first hit, `--local` first since it is the one actually governing this project when both are present — resolved per `/akili-constitution` Step 8B; a template with no deployed persona at all, flagged as absent; a persona with no packaged template to compare against, left unscored rather than counted as drift; or, if the template root cannot be resolved at all, the sub-check reported **unevaluated** with the reason rather than letting that failure collapse into the unscored branch. The **Delegation Ceiling** in `leader.md` and the both-directions **Scope Discipline** in `implementer.md` are the highest-signal worked examples of this shape, not the closed set the comparison is limited to — a guardrail the templates gain tomorrow is caught the same way, without ever being named here. Remediation is `akili doctor --agents --fix`.
* **Phase→Tier Drift:** Compare every phase→tier assignment in the project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) against the packaged `docs/model-routing.md`'s canonical mapping and report every difference — the local registry, its mirror, and the Step 8E wrappers all agreeing with each other is not conformance; a project can be entirely self-consistent and still be running a phase on the wrong tier. A phase present in only one source — local with no packaged counterpart, or packaged with no local entry — counts as a difference in its own right: report it naming which side is missing, never silently absorbed into "no finding" and never guessing a tier value for the missing side. Resolve the packaged mapping by walking this order, stopping at the first hit and recording which source answered: (a) the packaged `docs/model-routing.md` — probe `./node_modules/akili-specs/docs/model-routing.md`, then each package manager's global root separately (`npm root -g` **and** `pnpm root -g`, since pnpm keeps its own global tree and probing only npm misses it); (b) if (a) finds nothing, the installed command files' own Model checkpoints, with search roots **derived from `bin/akili.js`'s `TOOL_REGISTRY`** rather than a hand-written list here — for every configured host, probe both its home-directory root and its `--local` project-root variant, stopping at the first hit, `--local` first since it is the one actually governing this project when both are present; (c) if neither resolves, report this category **unevaluated** with the reason, and name it that way in the Conformance Matrix rather than letting the absence read as a pass. Each finding states the phase, the local tier, the packaged tier, and the packaged rationale for that tier cited by file and line so it can be judged without opening another file, plus which resolution source answered and its confidence — a table hit from (a) outranks prose parsed from (b). Priority follows the packaged tier: a difference on a phase the packaged default marks **T1** or **T3** is High, since those phases gate downstream quality; every other difference is Medium. Report only: never edit the registry, the mirror, or a wrapper; never declare the project wrong, only the difference and its upstream reasoning, leaving the verdict to the maintainer; and never emit a "checked, all good" entry into Identified Discrepancies for a matching phase — a drift report lists drift, not confirmations. A project may accept a divergence deliberately by adding a blockquote to its registry carrying the fixed marker ``> **Accepted divergence:** `<phase>` runs on `<tier>` instead of packaged `<packaged-tier>` — <reason>. (accepted <YYYY-MM-DD>)`` — only a line matching that marker exactly counts as a record; a line that merely resembles it is ordinary prose, so a malformed record still surfaces as an unexplained divergence rather than silently acquitting one. Where a matching record exists, compare **both** of its stored values against current reality: its stated `<tier>` against the project's current local tier, and its stated `<packaged-tier>` against the packaged tier resolved above. Both still matching, the phase produces no finding; either has drifted, the record no longer matches what it was written against and the phase is re-reported like any unrecorded divergence. A record silences only the phase it names — every other diverging phase is still reported — and no divergence is ever treated as accepted merely because a previous audit reported it and said nothing more; the audit itself never writes, edits, or removes an acceptance line, only the maintainer does.

### Step 3: Write Drift Report

Write **one report file per audit run** (per `cognitive-doc-design`: lead with the verdict, tables over prose), creating `docs/specs/audits/` if it does not exist:

```text
docs/specs/audits/drift-<YYYY-MM-DD>[-<safe-branch>][-N].md
```

Separators are single hyphens. The three parts:

| Part | Rule |
|---|---|
| `<YYYY-MM-DD>` | Today's date — the same value written into the report's `Date of Audit` header |
| `[-<safe-branch>]` | The current branch (`git rev-parse --abbrev-ref HEAD`) through the archive's `$SAFE_NAME` rule (`/` → `--`, so `feat/b` → `feat--b`). Add it when the current branch is **not** the default branch, **and also when the default branch cannot be resolved** — an extra suffix never collides, a missing one can. The default branch is the `Default Branch:` line pinned in the constitution summary of the root `AGENTS.md`/`CLAUDE.md` — the same files Step 0's model checkpoint reads; read the pin there. No pin means unresolved, so add the suffix. Never restate a git resolution chain here — the full fallback resolution lives in the `kaizen` skill's Branch Context and is that skill's to own |
| `[-N]` | A numeric suffix (`-2`, `-3`, …) only when the resulting filename already exists, so a same-day re-run never overwrites an earlier report |

**Reading reports back.** The **most recent report** is the one with the highest `Date of Audit` header *inside* the `drift-*.md` files (a `security-*.md` index is not a drift report), ties broken by the newest filename in lexical order — never filesystem mtime, which a checkout destroys. Legacy `docs/specs/drift-report.md` is a permanent read fallback, used only when `docs/specs/audits/` holds no `drift-*.md` file (a scaffolded `README.md` or `.gitkeep` is not a report). This command never modifies, overwrites, or deletes that legacy file.

The Drift Report must follow this format:

```markdown
# AKILI Drift Audit Report

- **Date of Audit:** YYYY-MM-DD
- **Code Graph Used:** Yes/No, with the state from Step 1
- **Overall Conformance Score:** X% (An evaluation of how closely the docs match the code)

## Executive Summary
A brief overview of the codebase alignment state and major areas of specification drift.

## Identified Discrepancies

### 🔴 High Priority (Breaking/Critical)
- **[Discrepancy Name]:** Description of what is documented vs. what is coded.
  - **Affected Spec File:** [link text](file:///absolute/path/to/spec)
  - **Affected Code File:** [link text](file:///absolute/path/to/code)
  - **Remediation:** Action needed (either update code or update docs).

### 🟡 Medium Priority (Inconsistencies/Gaps)
- ...

### 🟢 Low Priority (Style/Cleanups)
- ...

## Conformance Matrix

| Spec Section | Code Reality Status | Alignment Status | Notes |
| :--- | :--- | :--- | :--- |
| Product Requirements (PRD) | [Details] | [Aligned / Drifted] | |
| UX/UI Design / Screen Inventory | [Details] | [Aligned / Drifted] | |
| TRD (APIs/DB) | [Details] | [Aligned / Drifted] | |
| Agent Guides (root + `## Module Guides` index) | [Details] | [Aligned / Drifted] | |
| Model Routing (registry + Step 8E wrappers) | [Details] | [Aligned / Drifted] | |
| Methodology Conformance (Phase→Tier Drift + persona structural check) | [Details] | [Aligned / Drifted / Unevaluated] | |

## Recommended Next Steps
Specific actions to resolve the discrepancies (e.g., "Run `/akili-constitution` to enhance baseline", "Update `trd.md` with active REST APIs", or "Schedule a task to implement missing validation tests").
```

### Step 4: Report to User

**When the request is pre-approved** (the user said so for this run; an audit has no `Approval Mode` row), ask no optional question. Use CodeGraph when `.codegraph/` exists; otherwise go on without it, start no index, and record `unavailable` when the CLI is missing or `not initialized (pre-approved, not asked)` when only the index is. Download nothing: record what an engine or a tool would have covered as `Unevaluated` or `not run`, with the state. End with the recommended route of each finding, and start none of them. The audit still changes only its report.

Summarize the conformance score, key discrepancies found, and recommended remediation paths. Unless the request is pre-approved (above), ask the user whether they would like to:
1. Fix documented specs (update baseline docs in place).
2. Schedule task specs to implement missing functionality in the code.
3. Keep the report for review.

---

## Design Evaluation Mode

`/akili-audit design [<url|path>]` evaluates the design of a product that already exists — built with AKILI or not — and writes a findings report with prioritized fixes. It is report-only, like the drift audit.

1. Load `impeccable-bridge` and follow `references/design-evaluation.md` (steps E0–E7). Run its Step 0 (skill source and engine gate) and record both values. Always read its `references/evaluation-gate.md` before evaluating.
2. Target: the given URL (rendered rules need one) or path; with no argument, the project's running dev server, else the UI source folders. A target you cannot reach is reported, never guessed.
3. Reference: `docs/ux-ui/design.md` when present; when absent, the evaluation infers the current design from the product and says so — it never writes the baseline doc (that belongs to `/akili-constitution`).
4. Act on the `/akili-audit design` row of the bridge's *Who does what in each state* table, report-only:

   | State | Consequence here |
   |---|---|
   | Skill source `vendored` / `user-installed` | Run Impeccable `critique` and `audit` per screen |
   | Skill source `missing` | Run the checklist review with `ui-ux-pro-max` + `frontend-design`; detector only if an engine exists |
   | Engine `ready` / `installed (consented)` | Run that file's *Detector gate* on the target: scan matrix at both viewports, first-visit pass for Persuade and Operate screens; its *Exit codes* table reads each result |
   | Engine `consent needed` | Ask once per session through the bridge's *Engine consent*, then take the row the answer selects. When the request is pre-approved, do not ask or download: `Unevaluated`, with the state |
   | Engine `declined` / `unavailable` | Detector rows read `Unevaluated (engine not installed)` with the reason |
5. Write the report at the reference's E6 location (the default `docs/specs/audits/design-<YYYY-MM-DD>[-<safe-branch>][-N].md`, or the user-directed path) with the reference template: findings rated **P1** (broken or inaccessible), **P2** (inconsistent or off-direction), **P3** (polish), each with screen, evidence, rule id when the detector raised it, and a fix.
6. Route the fixes in the report and in the summary to the user: a small, low-risk fix → `/akili-quick`; anything larger, or a group of related P1/P2 findings → `/akili-propose`, which accepts the report as its requirement source.

A `design-*.md` file is never a drift report: the drift *Reading reports back* rule reads only `drift-*.md`.

---

## Modern Web Mode

`/akili-audit modern-web [<path>]` inventories web UI source that modern platform guidance could replace, through Modern Web Guidance's `legacy-scan`. It is report-only and runs only when the user types the mode.

1. Load `impeccable-bridge` and follow `.claude/skills/impeccable-bridge/references/modern-web.md` → *Audit scan*. That section is the single source of the procedure (applicability, gate, the pinned call and its flags, the finding rubric, the report contents); this command does not restate it.
2. Not applicable (no web UI source under the path) or a gate state other than `ready`: the scan is not offered or is recorded `not run: <state>`, and the audit otherwise behaves as today. When the request is pre-approved, `consent needed` is not asked: record `not run: consent needed`. A state other than `ready` never fails, stops or blocks the audit.
3. Write the report at `docs/specs/audits/modern-web-<YYYY-MM-DD>[-<safe-branch>][-N].md`, with the drift reports' suffix rule above.
4. Report-only: the report is the mode's only write, and upstream's *Modernize* step is never run. Route the findings in the report and in the summary: a trivial fix → `/akili-quick`; a group of related findings → `/akili-propose`. Findings never become tasks of a running spec.

A `modern-web-*.md` file is never a drift report: the drift *Reading reports back* rule reads only `drift-*.md`.

---

## Verification Checklist

In **modern-web mode**, confirm instead: the report exists at its `modern-web-*.md` path and is non-empty; it states the pin, the path scanned, the gate state, the kept and dropped counts and the coverage caveat, or reads `not applicable` / `not run: <state>`; every kept finding has a file, a guide id and a routed fix (`/akili-quick` or `/akili-propose`); *Modernize* was not run; and nothing but that report was written.

In **design mode**, confirm instead: the report exists at its E6 location (the default `design-*.md` path or the recorded user-directed path) and is non-empty; it states the skill source and engine state, the target, the scan matrix (command, viewport, exit code per pass, or `Unevaluated` with the reason); every finding has a priority, evidence and a routed fix; and nothing outside `docs/specs/audits/` was edited, except a recorded user-directed report location and a recorded consented `npm ci`.

For the drift audit, before presenting the summary, confirm each of these. Report any that fail rather than closing the command silently.

- [ ] This run's report file under `docs/specs/audits/` (`drift-<YYYY-MM-DD>[-<safe-branch>][-N].md`) exists, is non-empty, and carries a conformance score plus the date of audit. A legacy `docs/specs/drift-report.md` left in place by an older run never satisfies this item — it is a read fallback, not this run's output.
- [ ] **The `Code Graph Used` field states which of the five states applied** — used, offered and declined, unavailable, not applicable, or not initialized (pre-approved, not asked). A scan without the graph is legitimate; one that never says so lets its score be read with a confidence it did not earn.
- [ ] Every discrepancy names both its **spec file** and its **code file**, with a remediation direction (change the code, or change the doc).
- [ ] All drift categories in Step 2 were actually swept — including the ones with no findings, which are reported as clean rather than omitted. **A category silently skipped and a category with nothing to report look identical in the output**, which is what makes the omission free. For Phase→Tier Drift and the persona structural check, that clean signal is the Conformance Matrix's **Methodology Conformance** row — a matching phase is never an entry in Identified Discrepancies, which stays silent on a match per that category's own "no checked, all good" rule.
- [ ] The Conformance Matrix covers every row, including **Agent Guides**, **Model Routing**, and **Methodology Conformance**.
- [ ] **Nothing was edited.** This command is report-only: no registry, no Step 8E wrapper, no persona, no baseline doc, no code. Remediation is the user's call after Step 4 and belongs to a later command.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
