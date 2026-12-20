# Proposal: OpenSEO Integration (guide + optional MCP bridge + 4-skill bundle)

**Recommendation:** ship one Standard-depth spec. It bundles four OpenSEO skills (MIT) as **adapted third-party** `conditional` skills, with their provenance files and a hash lock. `/akili-seo` gets an optional OpenSEO bridge that runs only when the OpenSEO MCP is connected, and a generic `docs/` guide covers the full 12-skill install. The core `seo-audit` skill stays byte-identical. Release class: **minor** (new skills, new optional command behavior).

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/openseo-integration` |
| Slug | `openseo-integration` — derived from free-text argument (it matches the worktree name) |
| Type | Change |
| Deliverable | software (methodology docs, skills, command prompt, installer-visible inventory, tests) |
| Stack (detected) | Node.js (`package.json`) → no packaged skill |
| Approval Mode | gated — proposal approved by JC, 2026-12-20 |
| Requirement source | The owner brief (`/akili-propose` argument, 2026-12-20). JC confirmed: no Jira ticket |
| Visual source | None: there is no UI surface. JC confirmed: no Figma |
| Upstream | `every-app/open-seo`, plugin `openseo` v1.0.38, commit `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (full SHA verified by JC, 2026-12-20; repo tag `v0.1.36`). MIT, Copyright (c) 2026 Ben Senescu |
| Upstream staging | `/tmp/openseo-upstream/` holds 4 `SKILL.md`, `LICENSE`, `plugin.json`, `.mcp.json` and `README.md`. Inspection only, never committed |
| Hard constraints | English only. Never `git push`, never open a PR, merge, tag or run `npm publish` |
| Depends on | none |
| Parallel-safe | no. It touches skill-count consumers that many tests share |

## Intent

Teams that already use OpenSEO for live SEO data should be able to use it from AKILI without giving up AKILI's tool-agnostic SEO audit. OpenSEO data should turn into repo tasks, and a run without OpenSEO must change nothing.

## Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| P1 | `/akili-seo` is built on Google Search Console. Its prerequisites are a service account, the `gsc` MCP and `gsc_verify.py`, and it never mentions OpenSEO | `.claude/commands/akili-seo.md:29-62` (Prerequisites), `:64-81` (Tool Inventory) |
| P2 | AKILI ships a core `seo-audit` skill. The upstream OpenSEO plugin ships a skill with the **same name**, so a loose copy of both under one skills directory collides | `ls .claude/skills \| grep seo` → `seo-audit`; `/tmp/openseo-upstream/skills/seo-audit/SKILL.md:2` → `name: seo-audit` |
| P3 | No doc explains how to connect the OpenSEO MCP or install its skills next to AKILI | `grep -rli openseo docs/ --exclude-dir=specs` → exit 1, no hits |
| P4 | The packaged inventory is 41 skills, and that number is pinned in tests and docs | `test/install-akili-panel.test.js:111,123,146,427-435`, `test/akili-marketing-docs.test.js:114-118`, `test/diagram-design.test.js:418` |
| P5 | Upstream `seo-audit` names itself in 3 places: its frontmatter `name` (line 2), a server-side report tag `skill: "seo-audit"` (line 21), and a public docs URL (line 102). `seo-project-setup` names it once, as a next-skill pointer (line 159) | `grep -n seo-audit /tmp/openseo-upstream/skills/*/SKILL.md` |
| P6 | The 4 bundled skills refer to 8 OpenSEO skills that are **not** bundled: `ai-prompt-research`, `competitor-analysis`, `competitive-landscape`, `keyword-research`, `keyword-clustering`, `link-prospecting`, `local-seo` and `seo-coach` | `ai-visibility-audit/SKILL.md:12`, `seo-audit/SKILL.md:12`, `seo-project-setup/SKILL.md:100,120,159-163` |
| P7 | OpenSEO tools spend paid credits and sign in through OAuth. Upstream `seo-audit` calls `whoami` "before spending" | `/tmp/openseo-upstream/skills/seo-audit/SKILL.md:25`; `README.md` (Connect section) |

## Proposed Outcome

| # | Outcome |
|---|---|
| O1 | **Guide** `docs/integrations/openseo.md`, generic and in English. It covers what OpenSEO is, how to connect its MCP on each AKILI host (the public endpoint `https://app.openseo.so/mcp` over HTTP with OAuth, or self-hosted), how to check the connection without spending credits, and how to install the 12 upstream skills (the plugin path, or the loose-skill path with `seo-audit` renamed to `openseo-audit`). It also says what AKILI bundles and what it does not. The guide names no private domain, client, credential or AWS ID |
| O2 | **Bundle**: four skills under `.claude/skills/`: `seo-project-setup`, `openseo-audit` (renamed from upstream `seo-audit`), `seo-report` and `ai-visibility-audit`. Each is `binding: conditional`, carries `author: Ben Senescu (OpenSEO)`, `source: https://github.com/every-app/open-seo (90ec204eea64ac7ee6347f01ddd50f3c8edbd246, v1.0.38)`, `license: MIT` and `adapted-by`, and has `LICENSE`, `NOTICE` and `UPSTREAM.md` beside it |
| O3 | **Bridge** in `/akili-seo`. Phase 0 detects the OpenSEO MCP (tool presence, a free call only). When the MCP is connected, it offers the chain `seo-project-setup → openseo-audit → seo-report`, plus `ai-visibility-audit` when GEO/AI visibility is in scope, behind a cost-consent gate. It then translates the report's moves into repo tasks inside the existing Phase 4 fix prompt. When the MCP is absent, the command behaves exactly as today and asks no new question |
| O4 | **Core untouched**: `.claude/skills/seo-audit/` stays byte-identical to `dev` |
| O5 | **Inventory and docs in step**: 41 → 45 skills everywhere the number is stated. That covers `SKILL_FILE_EXPECTED`, `SKILL_CATALOG` in `flow.mjs`, the doctor fixtures, `docs/skills/README.md`, `docs/overview.md`, the governance binding table, 4 `docs/skills/<name>.md` pages and `docs/cli.md` |
| O6 | **CHANGELOG** gets an `[Unreleased]` entry with explicit attribution: every-app/open-seo, MIT, Copyright (c) 2026 Ben Senescu, v1.0.38, commit `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` |

## Scope

- The 4 skill folders. Their adaptations are a closed set, each one listed in `NOTICE`:
  1. Frontmatter `name: seo-audit` → `name: openseo-audit` (in `openseo-audit` only).
  2. The AKILI governance `metadata` block, in all four.
  3. `seo-project-setup` line 159: the pointer `` `seo-audit` `` → `` `openseo-audit` ``.
  4. *(Decided, Q2)* a short scope prefix on the `description` of `openseo-audit` and `ai-visibility-audit` ("Requires the OpenSEO MCP."), so their triggers do not compete with core `seo-audit`.

  Two things stay **unchanged**: the server-side report tag `skill: "seo-audit"` and the public URL `openseo.so/docs/skills/seo-audit`. Both are identifiers on the OpenSEO side, not references to a local skill (decided, Q1).
- `UPSTREAM.md` per folder: source, commit, version, vendoring date, and two SHA-256 checksums per file (the upstream bytes and the shipped bytes). A `node:test` hash lock fails when a shipped byte changes, and names the file.
- `/akili-seo`: OpenSEO detection in Phase 0, an OpenSEO row in the Tool Inventory, one optional phase (working name **Phase 2C — OpenSEO bridge**), task translation in Phase 4, checklist rows and error-handling rows. The no-MCP path keeps the same flow and wording.
- `docs/integrations/openseo.md` (O1), the 4 skill pages, the README/overview/governance rows, the `docs/cli.md` totals and the CHANGELOG.
- Tests: text-contract tests for the bridge (both the MCP-present and MCP-absent branches), the hash lock, a no-private-identifier scan of the guide, the count updates, and the panel catalog.

## Non-Goals

- Bundling the other 8 OpenSEO skills. The guide covers installing them from upstream.
- Bundling or auto-writing an MCP config. AKILI never adds MCP server code or config to installs (AGENTS.md: *no MCP server … code here*), and the guide shows the config for the user to add.
- Any change to core `seo-audit`, its `references/` or its `evals/`.
- Any edit to command frontmatter, any `model:` key, and any change to installer logic. The new folders ride the existing copy loop.
- Calling OpenSEO tools during this spec's own tests. Live MCP validation is a HITL step.
- A `scripts/sync-openseo.js` sync script. It is a follow-up candidate (see Approach Options).

## Affected Users, Systems, And Specs

| Area | Impact |
|---|---|
| `/akili-seo` users | New optional phase, shown only when the MCP is connected |
| All six install targets | +4 skill folders (+16 files) through the existing loop. Existing files are skipped unless `--force` |
| Users who already installed OpenSEO skills loose under the same names | `install` reports `(identical)` or `(differs: …)` and skips. The guide explains what to do |
| `akili-panel` | `SKILL_CATALOG` +4 conditional entries. The plugin version bump follows the existing panel rule |
| Governance | The binding table gains a fourth third-party pattern: **adapted with provenance + hash lock** (see Recommended Approach) |
| Related specs | `changes/seo-analytics` (archived; Phase 2B is the shape the optional phase follows); the `migration-safety` admission (PR #169; the conditional-skill wiring convention) |

## Visual Reference

- Source: None
- Location: n/a
- Notes: methodology, docs and prompt change with no UI surface.

## Requirement Delta Preview

### ADDED Requirements

- `/akili-seo` detects the OpenSEO MCP with a free call and no credit spend. When the MCP is present, it offers the OpenSEO chain before any paid call, states that credits will be spent, and gets consent first.
- The chain runs `seo-project-setup` (only when the project context is missing) → `openseo-audit` → `seo-report`, plus `ai-visibility-audit` when the user opted into GEO. Each report's moves become numbered tasks in the Phase 4 fix prompt, each citing the OpenSEO report that justifies it.
- 4 conditional skills, each with MIT attribution, provenance files and a hash lock.
- The guide `docs/integrations/openseo.md`.

### MODIFIED Requirements

- `/akili-seo` Phase 0, Tool Inventory, Phase 4, the Verification Checklist and Error Handling all gain OpenSEO rows. The GSC-only behavior does not change when the MCP is absent.
- The packaged skill total goes from 41 to 45 in every consumer.
- `docs/skills/governance.md`: the third-party categories gain an **adapted with provenance** rule.

### REMOVED Requirements

- None.

## Approach Options

| Option | What | Pros | Cons |
|---|---|---|---|
| **A. Adapted third-party with provenance + hash lock** *(recommended)* | Closed list of adaptations (Scope 1–4) recorded in `NOTICE`. `UPSTREAM.md` holds checksums for both the upstream and the shipped bytes. A test locks the shipped bytes | Satisfies MIT (notice preserved). The rename is declared, not hidden, and tampering is caught | A new governance sub-rule. Upstream updates are manual until a sync script exists |
| B. Vendored verbatim (impeccable / NestJS category) | Byte-identical copy plus a sync script | Strongest provenance | Not possible as briefed: the vendored category allows only frontmatter `metadata` changes (`docs/skills/governance.md:49-50`), and the rename changes `name` and one line of a body |
| C. Plain contributed skill (migration-safety shape) | `SKILL.md` only, with metadata | Smallest | No `LICENSE` file beside third-party MIT code, and no drift guard. Weak for a fast-moving upstream (v1.0.38) |
| D. Guide only (Option A of the brief, no bundle) | Docs only | Zero inventory churn | Does not meet brief items (2) and (3) |

## Recommended Approach

**Option A.** It is the smallest path that both satisfies the MIT notice requirement and keeps the rename auditable. The conditional binding is honest because `/akili-seo` Phase 2C wires all four skills in the same change, which governance checklist item 2 requires. That avoids repeating the "not yet wired" exception that `migration-safety` carries. The bridge reuses the opt-in shape of `seo-analytics` Phase 2B: detect, ask once, skip silently when declined, and never block GSC phases.

Suggested task shape (finalized by `/akili-specify`):

1. Bundle and provenance.
2. Hash-lock test.
3. Governance sub-rule.
4. `/akili-seo` bridge.
5. Guide.
6. Skill pages and inventory rows.
7. Count consumers.
8. CHANGELOG.
9. HITL live check with a connected MCP.

## Risks, Dependencies, And Open Questions

| # | Item | Mitigation / decision needed |
|---|---|---|
| R1 | **Count consumers**: tests pin "41 skills" by number and also by member name | Search on counts **and** member names before editing (KZ-changes--archify-diagrams-2), and run the falsifying grep before any aggregate claim in the docs or the CHANGELOG (KZ-002) |
| R2 | **Trigger overlap**: both `openseo-audit` and core `seo-audit` describe auditing a website | The "Requires the OpenSEO MCP." description prefix (decided, Q2). Also, `/akili-seo` names the skill explicitly, so routing does not depend on triggers |
| R3 | **Dangling references** to the 8 non-bundled skills (P6) | Leave the bodies alone (adaptation stays minimal). The guide and the `openseo-audit` page state that those skills come from upstream. Upstream already says "if that skill is unavailable, say so and stop" for `seo-report`, and that is why `seo-report` ships in the bundle |
| R4 | **Paid credits and OAuth** (P7) | A consent gate before the first paid call, with `whoami` first. The bridge never runs under `pre-approved` without an explicit credit mandate (treated like a destructive action) |
| R5 | **Privacy**: the target domain is sent to a third-party SaaS | The guide and Phase 2C say so plainly. Consent is part of the same gate |
| R6 | **Commit pin**: the brief gave only the short SHA `90ec204`, and the staged files were not taken from a git checkout | Resolved: JC supplied the verified full SHA `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (tag `v0.1.36`). `UPSTREAM.md` records it and checksums the staged bytes |
| R7 | Collision for users who installed OpenSEO skills loose under the same names | Existing skip-by-default behavior. The guide documents `--force` and the rename |
| Q1 | Should the server report tag `skill: "seo-audit"` stay as is? | **Decided (JC, 2026-12-20): keep it** as the OpenSEO server report tag |
| Q2 | Add the "Requires the OpenSEO MCP." prefix to two `description` fields? | **Decided (JC, 2026-12-20): yes**, on `openseo-audit` and `ai-visibility-audit`, declared in `NOTICE` |
| Q3 | Full commit SHA for the pin? | **Decided (JC, 2026-12-20):** `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (plugin v1.0.38, repo tag `v0.1.36`) |
| Q4 | Split into 2 specs (guide alone, then bundle + bridge)? | **Decided (JC, 2026-12-20): no**, everything ships in this single spec |

## Success Criteria

1. `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` all pass. `install --tool all --dry-run` lists the 4 new skills and `doctor --tool all` reports them OK.
2. `git diff dev -- .claude/skills/seo-audit/` is empty.
3. The hash lock fails when one byte of a bundled skill is edited, and names the file.
4. With no OpenSEO MCP, an `/akili-seo` text-contract test shows the same phase flow and no new question.
5. With the MCP, the HITL walk shows detection, a consent prompt before any credit spend, the chain, and fix-prompt tasks that cite the OpenSEO report.
6. A scan of the guide finds no private domain, email, AWS account ID or credential pattern.
7. Every bundled folder carries `LICENSE` (upstream text, unchanged), `NOTICE` and `UPSTREAM.md`, and the CHANGELOG entry names every-app/open-seo, MIT, Ben Senescu, v1.0.38 and `90ec204eea64ac7ee6347f01ddd50f3c8edbd246`.

## Next Step

```text
/akili-specify changes/openseo-integration
```
