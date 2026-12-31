# Skill Governance

**The rule in one line:** every skill in this package declares who wrote it, how AKILI binds it into the flow, and why its size is justified — or it does not ship.

AKILI-SPECS is a curated methodology, not a skill dump. Skills are admitted through the analysis below, adapted to the methodology, and attributed to their original authors. Curation and adaptation by Juan Carlos Cadavid — jcadavid.com.

## Binding Taxonomy

Every skill declares `metadata.binding` in its `SKILL.md` frontmatter. The binding level answers the question: *when and how does this skill get loaded?*

| Binding | When it loads | Mechanism |
|---|---|---|
| `core` | Always, at a precise step of a command | The command text hard-loads it ("load the `X` skill") |
| `conditional` | When the work touches its domain | A conditional line in the command ("if the work involves X, load `Y`") |
| `stack` | Depends on the project's technology stack, **or on the developer's tooling environment** | `/akili-constitution` writes a **`## Skill Map`** into the project's `AGENTS.md`/`CLAUDE.md`; `/akili-specify` derives per-task required skills in `tasks.md`; the Leader assigns them to Implementer/Tester via dynamic skill loading |

**Environment-provided skills are referenced, never vendored.** Some skills that belong in the Skill
Map are shipped by a *tool* rather than by AKILI — standing examples: an agent orchestrator's
coordination skill (`orchestration`), Microsoft's `playwright-cli` browser-automation skill (the
token-lean alternative to loading the Playwright MCP schemas into every session), and the
`hyperframes` video-composition family, `archify` (tt-a1i's interactive diagram renderer, MIT), and
`modern-web-guidance` (Modern Web Guidance, Google Chrome, Apache-2.0: referenced, never vendored, and no byte of it ships in this package). Four rules govern them:

1. **Never copy one into `.claude/skills/`.** These stubs are deliberately thin because the tool's
   own binary serves the version-matched guide; a vendored copy goes stale the moment the tool
   updates, and would then instruct agents to call flags that no longer exist. Reference the skill
   by name and let the environment provide it.
2. **Availability is per-developer, not per-project.** The Skill Map is committed and shared, so an
   environment-skill row records *what to use when it is present*, never an assumption that it is.
   A teammate without the tool simply never loads it, and every command still runs without it. The one
   narrowing is rule 4: a spec whose `Deliverable` selects an environment-provided skill stops at that
   skill's availability gate instead of proceeding. A route or typed-mode selector never narrows: it continues without the skill.
3. **Attribution stays with the author.** These skills are not AKILI's and carry no AKILI
   authorship frontmatter; the acceptance checklist below applies only to skills we ship.
4. **Command text may load-direct one only behind a selector and a gate.** A command step may
   **load-direct** an environment-provided skill (tell the agent to load or run it) only when (a) the spec records a `Deliverable` selector that calls for it, or another recorded selector does (the three below), and
   (b) that skill's own availability gate runs first, inside a packaged bridge. The three selectors are (1) a spec's `Deliverable` row;
   (2) a web UI task's route field `platform mwg`, including the same spec's `/akili-test` and `/akili-validate` reads of the guide ids that task recorded; and
   (3) a command mode the user types (`/akili-audit modern-web`). Illustrative and Skill Map-builder mentions (for example the examples in
   `/akili-constitution` Step 8D that name `hyperframes`, `orchestration` or `playwright-cli`) direct no
   load and are not restricted. An environment-provided skill reached this way is **never a skills-list name**: it is never named in a task's skills list, in a Leader brief's lead or support names, or as a Skill Map skill to assign or load, because the Implementer loads those names before coding. A Skill Map row for it is an availability and pin note only. Outcome when the skill is missing, per selector: a `Deliverable` selector **stops** at the gate, prints the install route, and never falls back to a hand-built substitute; a route or typed-mode selector **continues** without the skill and reports `not run`. Today's instances: `Deliverable: video` in the spec's Document Control loads the packaged bridge skill `video-production` (AKILI-authored, listed below), and the bridge, not the command, runs the availability gate for the environment-provided `hyperframes` router (standalone, or plugin-namespaced) and routes to it; the other two selectors reach `modern-web-guidance` only through `impeccable-bridge` → `references/modern-web.md`, which holds the gate. Specs with none of the selectors, including every software spec without a web UI task, never reach a gate and are unaffected.

### Vendored third-party (verbatim)

A second, narrower category for a skill AKILI ships **unmodified from its upstream**, because AKILI's design steps need every install to carry the same instructions. It is not the loophole in the environment-provided rule above: that rule stays as written for `orchestration`, `playwright-cli`, `hyperframes` and `archify`, and none of them may be copied on the strength of this category.

A skill belongs here only when all four rules hold:

1. **Unmodified upstream build.** The folder is a copy of the upstream's own build, byte-identical to it.
2. **Frontmatter-only modification, declared.** The one permitted change is the AKILI governance block (`metadata`: author, source, adapted-by, adapted-for, binding) in the vendored `SKILL.md`, and `NOTICE` states it.
3. **Three provenance files beside the skill.** `LICENSE` (upstream's, preserved), `NOTICE` (upstream's notices plus the modification statement, and that AKILI is not affiliated with the upstream project), and `UPSTREAM.md` (source, commit, versions, vendoring date, per-file checksums).
4. **A hash-locked test, and a pin that moves only through the script.** `npm test` fails, naming the file, when any vendored byte differs from `UPSTREAM.md`; hand edits are caught, not trusted. The pin moves only through its sync script (`scripts/sync-impeccable.js`, `scripts/sync-nestjs-skills.js`; maintainer-only, from a local upstream checkout, no network); the pin check at release is in [`release-checklist.md`](../release-checklist.md).

The official NestJS set is six sibling folders from one upstream, accepted against acceptance checklist item 4 (*Size justified*), which prefers one skill with `references/`: fusing the six into one skill would change upstream bytes and break rule 1 (unmodified upstream build).

Adapted skills (`adapted-by`, body edited) are not in this category; they follow the acceptance checklist below. A vendored skill still declares a `metadata.binding` and still needs its `docs/skills/<name>.md` page and README row.

**Current members:**

- The official NestJS set, six folders pinned together at `@nestjs/skills` v0.1.4 (Kamil Mysliwiec, MIT, `nestjs/agent-skills`): `nestjs`, `nestjs-feature`, `nestjs-auth`, `nestjs-data`, `nestjs-testing`, `nestjs-production`. Each has its own `UPSTREAM.md` and `docs/skills/<name>.md` page; `nestjs-feature` leads `implement` on NestJS (see `backend-routing.md`).

**Supersession.** Impeccable moved here from *Environment-provided skills* (on 2026-12-31 it moved on to *Adapted third-party with provenance* below). This supersedes `changes/impeccable-design` NFR-1 (its no-vendoring rule, as applied to Impeccable) and the paragraph that recorded it in this file. Reports and specs written under the earlier rule describe the state at their time and are not rewritten.

### Adapted third-party with provenance

A third category for a skill AKILI ships from an upstream with a **closed list of declared text changes**, because the upstream's own text cannot ship as is: a name that collides with an AKILI skill, a cross-reference to a renamed skill, a description that must state its prerequisite. It does not weaken *Vendored third-party (verbatim)* above: those four rules stay as written, and no verbatim member may use the exception below.

The four vendored-verbatim rules apply, except:

1. **Rules 1 and 2 allow a closed, numbered list of text changes** (`A1`, `A2`, and so on), in place of the unmodified build and the frontmatter-only change. Each is declared verbatim in `NOTICE` and `UPSTREAM.md`; a change not on the list is a defect.
2. **No sync script is required while the pin moves by hand.** A pin move goes through a new AKILI spec and re-runs the admission scan against the acceptance checklist below.

`LICENSE`, `NOTICE`, `UPSTREAM.md` and the hash-locked test (rules 3 and 4) are required as for the verbatim category.

**Current members:** the four OpenSEO skills `seo-project-setup`, `openseo-audit` (upstream `seo-audit`, renamed), `seo-report` and `ai-visibility-audit` (Ben Senescu, MIT, `every-app/open-seo`, plugin v1.0.41). Each has its own `docs/skills/<name>.md` page, and the hash lock is `test/openseo-bundle.test.js`. Binding `conditional`, wired at `/akili-seo` Phase 2C.

Also a member: `impeccable` (Paul Bakaus, Apache-2.0, `pbakaus/impeccable`), with the frontmatter block and one text change, `A1`, the AKILI output rule in `reference/live.md`. It keeps its sync script, `scripts/sync-impeccable.js`, which applies `A1`, and its hash lock, `test/impeccable-vendor.test.js`. Its page is [`impeccable.md`](impeccable.md); the other AKILI rules around it (skill source, engine gate, detector gate, fallback) live in `impeccable-bridge`.

### Current assignment

| Binding | Skills |
|---|---|
| `core` | `kaizen` (archive), `judgment-day` (specify), `cognitive-doc-design` (all human-facing docs), `brainstorming` (constitution, propose), `product-manager-toolkit` (constitution), `software-architect` (constitution TRD/infra, specify design), `caveman` (execute/test transient inter-agent output), `systematic-debugging` (bug flows), `seo-audit` (seo), `security-audit` (security), `social-marketing` (marketing), `pr-review` (review), `finops` (finops) |
| `conditional` | `ui-ux-pro-max` (catalog), `impeccable` (vendored third-party, lead design skill), `impeccable-bridge` (the AKILI layer over it), `frontend-design`, `stitch-design` (UI work, routed per the design routing matrix), `open-design` (OpenDesign mockups, chosen per `impeccable-bridge` → `references/design-tools.md`), `gsap-animation` (animation implementation layer), `diagram-design` (diagram slots of constitution/specify/archive), `video-production` (video deliverables), `ai-agent-development` (AI agent specs), `seo-project-setup` (`/akili-seo` Phase 2C), `openseo-audit` (`/akili-seo` Phase 2C), `seo-report` (`/akili-seo` Phase 2C), `ai-visibility-audit` (`/akili-seo` Phase 2C), `tdd` (logic-heavy tasks — assigned per task by the `/akili-execute` Leader via `leader.md`'s skill-decision rule, not by a conditional line in command text; the documented exception to the wiring norm), `verification-anti-patterns` (verification traps for Reviewers, Testers and Leaders; not yet wired — a follow-up maintainer spec will add load lines; a documented exception to the wiring-in-the-same-change rule), `migration-safety` (schema/data migration tasks; not yet wired — a follow-up maintainer spec will add it to `leader.md`'s skill-decision rule; a documented exception to the wiring-in-the-same-change rule) |
| `stack` | `angular-developer`, `golang-pro`, `java-springboot`, `nestjs`, `nestjs-feature`, `nestjs-auth`, `nestjs-data`, `nestjs-testing`, `nestjs-production` (vendored official set), `shadcn-ui`, `tailwind-design-system`, `react-doctor`, `vercel-react-best-practices`, `aws-serverless`, `api-design-principles`, `error-handling-patterns` |

Routing matrices — design (`impeccable-bridge` → `references/design-routing.md`) and backend (`software-architect` → `references/backend-routing.md`) — are each held once, in the skill that owns the decisions; every other surface names the file (and a section where it points into one), never a line number, and never copies a row.

Rules of thumb:

- A skill earns `core` only when a command step would be *wrong* without it (a retrospective without `kaizen` is not the AKILI archive).
- `conditional` skills are stack-agnostic capabilities that many but not all specs need (UI, animation).
- `stack` skills must never be **load-directed** in command text (a command step telling the agent to load a named stack skill) — commands stay tool- and framework-agnostic. They reach the agent through the project Skill Map and per-task skill lists. **Three documented carve-outs:** (1) the Skill Map *builder* in `/akili-constitution` (Step 8D, and the Step 5 TRD bootstrap that feeds it — constitution runs *before* the map exists) may enumerate the packaged stack skills as the candidate pool it selects from; (2) an explicit **no-map fallback list** that defers to the Skill Map first ("prefer the `## Skill Map` when it exists; otherwise pick from: …") is acceptable; (3) purely *illustrative* examples ("e.g. `nestjs-feature`") that explicitly defer to the task list / Skill Map are acceptable. A step that says "use these skills:" followed by stack-skill names, with **no** Skill Map deferral, is a violation.

## Plugin entries are not skills

**A folder under `.claude/skills/` that holds a plugin is not a skill, and the rules in this file do not apply to it.**

The installer tells the two apart by one test: the manifest `.claude-plugin/plugin.json` is present and `SKILL.md` is absent. A folder that passes it is a plugin entry. Every other folder is a skill and follows this file.

| Question | Plugin entry |
|---|---|
| What does it declare? | Author and license in `plugin.json`. No `SKILL.md`, and no `metadata.binding`. |
| Which taxonomy and checklist apply? | None. It has no binding level, and the acceptance checklist below is for skills only. |
| Where is it documented? | In the `docs/plugins/` folder, outside the skill inventory. It gets no page in `docs/skills/`, no row in the `docs/skills/README.md` table, and no row in `docs/overview.md`. |
| Which tools receive it? | Claude Code only. `akili list` shows it under `Plugins:`, and `akili doctor` checks it for Claude Code only. If a copy turns up in another tool's skills folder, `akili doctor` reports it as `LEAKED`, and `akili install` or `akili doctor --fix` removes it. An invalid Grok Bot ownership record blocks the removal. |
| Does it count as a skill? | No. Skill counts in docs and tests exclude plugin entries. |

Adding a plugin entry changes no skill count.

## Frontmatter Schema

Every packaged skill carries this frontmatter (original fields are preserved, never overwritten):

```yaml
---
name: <skill-name>
description: "<trigger keywords + what it does>"
license: <original license — never altered>
metadata:
  author: <original author, or "community (origin unverified)">
  source: <URL or collection of origin, when known>
  adapted-by: "Juan Carlos Cadavid — jcadavid.com"
  adapted-for: "AKILI-SPECS"
  binding: core | conditional | stack
  version: "<preserved or 1.0>"
---
```

Attribution is non-negotiable: MIT and Apache-2.0 licenses require preserving the original copyright and license notices. `adapted-by` records curation and AKILI adaptation — it never replaces the original `author`.

**Original-authorship variant:** skills authored originally for AKILI-SPECS (e.g. `kaizen`, `software-architect`) carry `author: Juan Carlos Cadavid — jcadavid.com` and may declare `inspired-by:` (a list of the works the method synthesizes) instead of `source`/`adapted-by`/`adapted-for` — there is no upstream to adapt from, but intellectual influences are still credited.

## Adaptation Levels

| Level | Who gets it | What it is |
|---|---|---|
| 1 — Attribution | All skills | The standard frontmatter above |
| 2 — Integration | `core` and deeply-used `conditional` skills only | An `## AKILI-SPECS Integration` section in the body: a table mapping the skill's tools to exact moments in the AKILI flow, plus adaptation rules |

`stack` skills deliberately get **no** integration section — they are loaded per task and extra methodology prose in them is token waste (MUDA).

## Acceptance Checklist for New Skills

A skill enters `.claude/skills/` only when all of these hold. If any box fails, the skill stays out.

1. **Need** — a real AKILI phase or supported stack needs it; name the command step or Skill Map slot it will occupy.
2. **Binding declared** — `core`, `conditional`, or `stack`, with the exact integration point. A `core`/`conditional` skill must actually be wired into command text in the same change; a skill referenced by no command and no Skill Map is dead weight and does not ship.
3. **Attribution complete** — original author, source, and license identified and preserved; `adapted-by` added. If the origin cannot be verified after a genuine search, mark `author: community (origin unverified)`. A third-party skill's admission review quotes its scan commands verbatim and treats a scanner exit status of 2 (tool error) as "not run", never as 0 hits; hidden-character checks use a tool that supports the pattern on the host (perl, not BSD `grep -P`).
4. **Size justified** — prefer one skill with `references/` (progressive disclosure) over families of sibling skills; large data/scripts payloads need a stated reason.
5. **Docs + CHANGELOG** — a `docs/skills/<name>.md` page, a truthful row in `docs/skills/README.md` (Binding column included), a row in `docs/overview.md` under its purpose group, and a `CHANGELOG.md` entry.
6. **Panel catalog** — adding, removing or rebinding a skill updates `SKILL_CATALOG` in `.claude/skills/akili-panel/hooks/flow.mjs`; `test/akili-panel-catalog.test.js` fails until it matches the folders on disk.

The same checklist applies in reverse: when a skill loses its integration points, remove it or re-bind it — do not let the inventory drift from the commands.

## Removal / Fusion Log

| Date | Change | Reason |
|---|---|---|
| 2026-11-23 | `nestjs-expert` retired, replaced by the six vendored official NestJS skills (`nestjs`, `nestjs-feature`, `nestjs-auth`, `nestjs-data`, `nestjs-testing`, `nestjs-production`) | The upstream NestJS team now ships official skills; one maintained source replaces a community adaptation; spec `changes/nestjs-official-skills` (FR-4) |
| 2026-12-31 | `impeccable` moved from *Vendored third-party (verbatim)* to *Adapted third-party with provenance* | Live mode output must be bounded as data inside the vendored text, which the verbatim rules forbid; spec `bugfix/impeccable-live-output-as-data` |
| 2026-10-30 | `impeccable` moved from *Environment-provided skills* to *Vendored third-party (verbatim)* | Design steps need every install to carry the same Impeccable instructions; spec `changes/impeccable-hardening` (FR-14) |
| 2026-07-20 | `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-react`, `gsap-frameworks`, `gsap-performance`, `gsap-utils` → fused into `gsap-animation` | 8 sibling skills, ~104 KB, zero command wiring; one `conditional` skill with `references/` preserves the content and is actually loaded |
