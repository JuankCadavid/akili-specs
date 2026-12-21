# Design: OpenSEO integration (guide, `/akili-seo` bridge, 4-skill bundle)

> **The short version.**
> - **Bundle.** Four folders under `.claude/skills/`, each holding `SKILL.md`, `LICENSE`, `NOTICE` and `UPSTREAM.md`, a new governance category (*adapted third-party with provenance*), sha256 over raw bytes hard-coded in a test, and `-text` in `.gitattributes`.
> - **Installer.** The only installer change is adding four names to `VENDORED_ENTRIES`, which brings the existing foreign-copy protection of install, update and doctor.
> - **`/akili-seo`.** Phase 0 detects OpenSEO by **tool presence only** (no call before consent) and asks one consent question. A new **Phase 2C** runs the chain after the GSC and analytics phases. Phase 3 gains section **14. OpenSEO Findings**, so items 14 and 15 become 15 and 16. Phase 4 carries the High `OS-<n>` findings.
> - **Guide.** `docs/integrations/openseo.md`, generic.
> - **Budget.** 11 tasks, about 2,150 LOC (raised to about 2,600 by the session user after the T8 tripwire, 2026-12-20; measured at validation: 2,618 insertions over `a271a4d`, excluding `docs/specs/`; see `execution.md`), 22 review rounds.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/openseo-integration` |
| Type / Deliverable / AI Agent | Change / software / no |
| Depth | Standard (re-checked in §12: it holds) |
| Approval Mode | gated. Phase 2 gate: Continue chosen by JC on 2026-12-20, judgment-day not run; FR-4 amendment accepted; P-10 rule set to generic presence detection (DD-6) |
| Source | `requirements.md` (commit `1e6b910`), approved by JC on 2026-12-20 with FR-10 accepted |
| Baseline | `1e6b910` |
| Correction to requirements | DD-6 moves the first OpenSEO call to after consent. FR-4's *Connected* and *Present but unauthenticated* scenarios are amended to match (tool presence at Phase 0; the auth check right after consent). It is listed for approval at this gate. Sweep: `proposal.md` O3 and its delta line still say "a free call"; they are kept unchanged as the approved intent record and are superseded by DD-6 |

## 2. Executive Summary

| Area | Decision |
|---|---|
| Bundle category | *Adapted third-party with provenance* (DD-1): the vendored-verbatim rules plus a closed list of declared text changes |
| Drift guard | sha256 over raw bytes, two hashes per `SKILL.md` (upstream and shipped), hard-coded in `test/openseo-bundle.test.js` and mirrored in `UPSTREAM.md` (DD-2) |
| Foreign copies | The four names join `VENDORED_ENTRIES` (DD-4). Grok Bot is already covered by its ownership record (P-2) |
| Detection | Tool presence, with no call. The first call is `whoami`, right after consent (DD-6) |
| Chain placement | Phase 2C, after Phases 2 and 2B, so OpenSEO findings can be merged with GSC findings rather than repeating them (DD-7) |
| Report | A new section 14 and renumbered 15 and 16. `OS-<n>` findings join the SEO priority list, and off-repo actions stay in section 14 (DD-8) |
| Guide | One page. A host-neutral config shape, plus the Claude Code command; for other hosts the user adds the same server through that host's MCP settings (DD-10) |

## 3. Architecture Overview

```mermaid
flowchart LR
  P0[Phase 0: tool presence, then consent question] -->|declined / not connected| G[Phases 1-2B as today]
  P0 -->|consented| G
  G --> C{OpenSEO consented?}
  C -->|no| P3[Phase 3 report]
  C -->|yes| W[2C.1 whoami]
  W -->|fails| S[state line] --> P3
  W --> PS[2C.2 project: seo-project-setup if no match]
  PS --> OA[2C.3 openseo-audit delivered through seo-report]
  OA --> AV[2C.4 ai-visibility-audit if chosen]
  AV --> TR[2C.5 classify and merge moves]
  TR --> P3 --> P4[Phase 4 fix prompt with OS-n High]
```

Nothing new runs at install time beyond the copy loop. The bundle is plain text; the bridge is command prose that an agent executes.

## 4. Extended Directory Structure

```text
.claude/skills/
  seo-project-setup/  SKILL.md  LICENSE  NOTICE  UPSTREAM.md     (new)
  openseo-audit/      SKILL.md  LICENSE  NOTICE  UPSTREAM.md     (new)
  seo-report/         SKILL.md  LICENSE  NOTICE  UPSTREAM.md     (new)
  ai-visibility-audit/SKILL.md  LICENSE  NOTICE  UPSTREAM.md     (new)
  seo-audit/                                                     (unchanged, FR-3)
.claude/commands/akili-seo.md                                     (edited, DD-5)
bin/akili.js                                                      (VENDORED_ENTRIES +4, comments)
docs/integrations/openseo.md                                      (new folder and page)
docs/skills/{seo-project-setup,openseo-audit,seo-report,ai-visibility-audit}.md   (new)
docs/skills/README.md · docs/skills/governance.md · docs/overview.md · docs/cli.md · docs/commands/akili-seo.md   (edited)
.claude/skills/akili-panel/hooks/flow.mjs                         (SKILL_CATALOG +4)
.gitattributes · CHANGELOG.md                                     (edited)
test/openseo-bundle.test.js · test/openseo-bridge.test.js · test/install-openseo-foreign.test.js   (new)
test/*                                                            (count and fixture consumers, P-13 to P-15)
```

## 5. Data Model: adaptations and hashes

| ID | File | Exact change (text form; reversed by the test) |
|---|---|---|
| A1 | `openseo-audit/SKILL.md` line 2 | `name: seo-audit` → `name: openseo-audit` |
| A2 | all four `SKILL.md` | These lines are appended immediately before the closing `---`: `license: MIT`, `metadata:`, `  author: "Ben Senescu (OpenSEO)"`, `  source: "https://github.com/every-app/open-seo (90ec204eea64ac7ee6347f01ddd50f3c8edbd246, plugin v1.0.38)"`, `  adapted-by: "Juan Carlos Cadavid — jcadavid.com"`, `  adapted-for: "AKILI-SPECS (adapted; see NOTICE and UPSTREAM.md)"`, `  binding: conditional`, `  version: "1.0.38"` |
| A3 | `seo-project-setup/SKILL.md` line 159 | the first `` `seo-audit` `` on that line → `` `openseo-audit` `` |
| A4 | `openseo-audit` description | `description: "Audit a website` → `description: "Requires the OpenSEO MCP. Audit a website` |
| A4 | `ai-visibility-audit` description | `description: Audit how a brand` → `description: Requires the OpenSEO MCP. Audit how a brand` (a plain YAML scalar with no second `: `, P-7) |

| Folder | Adaptations | Upstream `SKILL.md` sha256 (P-5) |
|---|---|---|
| `seo-project-setup` | A2, A3 | `88b3e255c15c40ee49f5367d1dd41767ae3d54129d811e3151ae67eb8d62ca94` |
| `openseo-audit` | A1, A2, A4 | `a1c18062ebb489332817d2ae1af497429d24591bbe448043acc369f5f99081db` |
| `seo-report` | A2 | `084583fd91f0642b847972760d2c47d9110c606ab454785374ff36453afd7cc3` |
| `ai-visibility-audit` | A2, A4 | `03d18e44077e0072bc0768385c59b704a71e37c4704ec9eee01bd53dc3233651` |
| `LICENSE` (each folder) | none | `c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06` |

Each folder's `UPSTREAM.md` follows the NestJS shape (P-17): the fields Source, Commit (full SHA), Tag `v0.1.36`, Plugin version `1.0.38`, Vendored (date) and Synced by (`by hand; no sync script` (non-goal)), then **Modifications** (the A-rows of that folder, verbatim), then **Checksums** with two blocks: `upstream` and `shipped`, `sha256  path`. The shipped hashes are computed in T1 and copied into the test in T2.

## 6. API Design

No HTTP API is added. The external contract is the OpenSEO MCP tool set, which the bundled skills already drive. The bridge itself names only `whoami` (2C.1) and `list_projects` (2C.2); every other tool call belongs to the skills.

## 7. Backend Module Design: edit sites

### 7.1 `/akili-seo` (DD-5): at most about 60 added lines (NFR-6)

| Site | Change |
|---|---|
| Prerequisites, after item 7 | **Optional: OpenSEO bridge** (item 8): the OpenSEO MCP connected on the host plus the four bundled skills; link to `docs/integrations/openseo.md`. Item 8 never stops the run: a separate sentence after the `:62` stop rule says so, and the `:62` sentence itself stays byte-identical, as FR-8 *Absent MCP regression* BUT requires (amended at T5 on 2026-12-20; the earlier text said the `:62` sentence gains "or 8") |
| Tool Inventory | Rows `0 OpenSEO detection` (tool presence, no call), `2C.1 Connection` (`whoami`, OpenSEO MCP), `2C.2–2C.4 Chain` (the bundled skills) |
| Phase 0, new step 6 | Detection by tool presence (DD-6): records `OpenSEO: connected` or `OpenSEO: not connected`. With `not connected` nothing else happens: no question, no warning |
| Phase 0, new step 7 | Only when connected: **one** consent question, asked once, separate from step 5. It offers (a) the OpenSEO audit and, as a separate choice on top of it, (b) the AI visibility audit; yes runs the audit, and (b) runs only when also chosen, never alone (FR-6 runs `openseo-audit` unconditionally after consent; amended at T6 on 2026-12-20). It names credit spending and that the domain is sent to OpenSEO, and says the consent is never inferred from a pre-approval that does not name credits (FR-5, P-18). No or no answer: `OpenSEO: not run — declined at Phase 0` |
| New `### Phase 2C: OpenSEO bridge (optional)` after Phase 2B | 2C.1 `whoami`; a failure gives `OpenSEO: not determined — <reason>`, the one-line OAuth hint, and the phase skipped. 2C.2 `list_projects` by domain; no match → load `seo-project-setup`; a match → `project setup: skipped — project exists`. 2C.3 load **`openseo-audit`** (never core `seo-audit`); it saves through `seo-report`. 2C.4 load `ai-visibility-audit` only if (b) was also chosen. 2C.5 classify each move (DD-9) and merge any move that repeats a Phase 2 finding, citing both. A missing skill gives `skipped — <skill> not installed; see docs/integrations/openseo.md`. Any failure gives `OpenSEO: stopped at <step> — <reason>`: keep saved reports, never retry a paid call blindly, and continue to Phase 3 |
| Phase 3 list | Insert `14. OpenSEO Findings`: the state line, `OS-<n>` findings in the `seo-audit` format, each citing the report title and the id or link from `save_report`, then **Off-repo actions**. The old 14 and 15 become `15. Remediation Plan` and `16. Re-audit Schedule`. Remediation Plan: `OS-<n>` items join the SEO priority list (they are SEO findings), never the Measurement & Compliance group |
| Phase 3 state sentence (`:313`) | Add: "Section 14 holds findings or one OpenSEO state string from Phase 0 or 2C." The OpenSEO state set is closed: `connected`, `not connected`, `not run — declined at Phase 0`, `not determined — <reason>`, `stopped at <step> — <reason>`, `run` |
| Phase 4 | The prompt includes High `OS-<n>` findings by ID; **Off-repo actions are never in the prompt** |
| Phase 5 | One bullet: the OpenSEO state, and when it ran, the OpenSEO report titles |
| Verification Checklist | +3 rows: the state is named; no OAuth token, account email, credit balance or report HTML in any file; off-repo actions are absent from the prompt |
| Error Handling | +2 rows: the 2C.1 connection check fails (OAuth not completed) → `not determined`, complete the OAuth prompt; out of credits, auth expiry or a server error after the connection check → `stopped at`, keep saved reports, no blind retry (amended at T7 on 2026-12-20 to match FR-8 *Error mid-chain*, which names auth expiry as a `stopped at` case) |
| **Kept verbatim** (P-11) | `**Required skill:** load \`seo-audit\` before starting this phase and apply it throughout:`, `### Phase 3: Write \`seo-audit-report.md\``, `### Phase 4: Generate a Fix Prompt`, `### Phase 5: Present & Approve` |

### 7.2 Installer (DD-4)

`VENDORED_ENTRIES` gains `seo-project-setup`, `openseo-audit`, `seo-report` and `ai-visibility-audit`; the comments at `bin/akili.js:893-905` and `:1433` and the doctor comment at `:1975` name the new members. `policy.detail` needs no change: a foreign copy with no `version:` line gets an empty detail (P-1). Grok Bot needs no change (P-2).

## 8. Frontend / UX Component Architecture

There is no UI. The `akili-panel` Skills pane shows the four names under `conditional` through `SKILL_CATALOG`, so the count reads 12 → 16 (P-15). The plugin stays at the unreleased `1.2.0` (P-16).

## 9. Shared Contracts or Package Extensions

| Contract | Change |
|---|---|
| Packaged skill set | 41 → 45; `SKILL_FILE_EXPECTED` +16 (4 × `SKILL.md`, `LICENSE`, `NOTICE`, `UPSTREAM.md`) |
| `VENDORED_ENTRIES` | 7 → 11 names |
| `/akili-seo` report sections | 15 → 16, renumbered from 14 |
| Governance categories | + *Adapted third-party with provenance* |

## 10. Design Decisions

| ID | Decision | Why / rejected alternatives | Satisfies |
|---|---|---|---|
| DD-1 | New governance category **adapted third-party with provenance**. Its rules: the vendored-verbatim rules 1–4 apply, except that rules 1 and 2 allow a closed, numbered list of text changes, each declared verbatim in `NOTICE` and `UPSTREAM.md` (amended at T9 on 2026-12-20: the earlier text named rule 1 only, but rule 2 also forbids A1, A3 and A4, as this row's own citation `governance.md:49-50` shows); no sync script is required while the pin moves by hand, and a pin move re-runs the admission scan | Verbatim is impossible with A1/A3/A4 (`governance.md:49-50`). The plain contributed shape lacks `LICENSE` and a drift guard (proposal Option C) | FR-1, FR-2, FR-11 |
| DD-2 | sha256 over raw bytes. The test reverses A2 (by deleting the exact appended lines) and then A1, A3 and A4 (each an exact one-occurrence replacement, asserting that the occurrence exists), and compares the result to the upstream hash. It also compares each shipped file to its shipped hash, and checks that `UPSTREAM.md` lists the same values. Hashes are hard-coded (NFR-1) | Matches the NestJS UPSTREAM.md shape and the java-springboot hard-coding (P-17). Git blob SHA-1 was rejected because there is no upstream git checkout to compare against (the staging is plain files) | FR-1 |
| DD-3 | `metadata.version: "1.0.38"` (the upstream plugin version) | The governance schema says "preserved or 1.0"; upstream has no skill version, so the plugin version is the truest value preserved | FR-2 |
| DD-4 | Four names added to `VENDORED_ENTRIES`, and no new logic | It reuses the tested foreign-copy path: install and update skip whole, `install --force` takes over, and doctor marks the copy "not AKILI's copy; not compared" (P-1, P-3). Rejected: an ownership record (Grok Bot only) and a new marker file | FR-10 |
| DD-5 | The bridge is one new optional phase, 2C, shaped like 2B; the command holds steps and states, the skills hold the method | The 2B shape is proven (`changes/seo-analytics`) and keeps NFR-6. Rejected: spreading OpenSEO steps across Phases 2.x (it would mix two data sources' rules inside GSC steps) | FR-4 to FR-8 |
| DD-6 | Detection is **tool presence only**; the first call (`whoami`) comes after consent. Presence is judged **generically** from the session's tool inventory: OpenSEO is present when the inventory holds tools served by a connected MCP server named `openseo`, or tools carrying OpenSEO's own names (`whoami`, `list_projects`, `get_project_context`, `run_site_audit`, `save_report`) together. The command never hard-codes one host's tool prefix (JC, Phase 2 gate, 2026-12-20) | A call at Phase 0 can start an OAuth prompt and, if `whoami` or `list_projects` were billable, would spend before consent (P-8, P-9). Presence costs nothing and asks nothing. Trade-off: auth failures surface at 2C.1 rather than Phase 0, so FR-4 is amended (§1) | FR-4, FR-5 |
| DD-7 | 2C runs after 2 and 2B | Merging needs the GSC findings first (FR-6 *No duplication*). Rejected: running before Phase 1 (findings could not be merged; a GSC stop would waste credits already spent) | FR-6, FR-8 |
| DD-8 | Insert section 14 and renumber 15 and 16; update the analytics test that pins the old numbers (P-12) | The findings belong before the plan that orders them. Rejected: appending as 16 after Re-audit Schedule (it reads backwards) and folding the findings into item 13 (wrong topic) | FR-7 |
| DD-9 | **Repo-actionable** means the fix changes what the site serves: page content, templates, markup, metadata, structured data, `robots.txt`, sitemaps, redirects, internal links, or performance assets. **Off-repo** means third-party pages, backlinks and outreach, business listings, the AI visibility tracker, and OpenSEO project settings. A move that has both parts is split. When the site's code is not in this repo, the Fix names the URL and page element | A closed rule with a stated fall-through (KZ-004): a move that matches neither list is off-repo and is flagged `classification: review` | FR-7 |
| DD-10 | The guide gives: the host-neutral MCP shape (`type: http`, URL `https://app.openseo.so/mcp`, the upstream `.mcp.json` shape); the Claude Code command (`claude mcp add --transport http openseo https://app.openseo.so/mcp`, P-19); for the other five hosts, "add the same HTTP server in that host's MCP settings", with no unverified syntax; self-hosting by its public upstream link; the free check phrase; the 12-skill table; the plugin path vs. loose path with the rename; collisions and `--force`; the `/akili-seo` flow | Asserting per-host syntax AKILI has not verified would ship falsehoods (KZ-002) | FR-9 |
| DD-11 | The guide scan test uses a URL host allow-list (`openseo.so`, `app.openseo.so`, `github.com`, `example.com`) and rejects email addresses, `AKIA`/`ASIA` keys, 12-digit runs, `/Users/`, `/home/<name>/` and `C:\Users\` | It falsifies FR-9 *Generic content* mechanically. Plain-prose client names are the accepted residual (requirements §8) | FR-9 |
| DD-12 | Docs: 4 skill pages (Purpose, Use When, Upstream and license, AKILI adaptations, Integration point: `/akili-seo` Phase 2C); README rows, `conditional`, author "Ben Senescu — OpenSEO (MIT)"; overview rows; a mechanism row "OpenSEO bridge (`/akili-seo`)" and glossary "Phase 2C"; `docs/commands/akili-seo.md` gets one section; `docs/cli.md` totals 45 | The FR-11 inventory; the docs-overview tests require the rows | FR-9, FR-11 |
| DD-13 | `assets/flow/akili-flow.json` is not edited; the four quoted lines stay verbatim | Adding nodes would change the pinned route and evidence counts (`test/flow-data.test.js:378`); the bridge is optional detail | NFR-5 |
| DD-14 | One CHANGELOG `### Added` entry under `[Unreleased]`, written last, each claim quote-checked against HEAD (KZ-002) | — | FR-12 |

**Reversion challenge (Step 2.3):** no DD removes, disables or inverts delivered behavior. DD-8 renumbers two items; their content is unchanged. Not triggered.

## 11. Premise Ledger

Verified 19 · `UNVERIFIED` 3 (High 1, Low 2).

Blast-radius triggers:
- `consumer` fires: four members join the packaged skills, the panel catalog, `VENDORED_ENTRIES` and the governance table; report sections are renumbered; `/akili-seo` lines are quoted by the flow data.
- `live-path` fires: the user actions `akili install` / `akili update` reach the foreign-copy policy (P-2).
- `shared-state` fires: `VENDORED_ENTRIES` is read by two components (P-1, P-3).

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The install policy judges only `VENDORED_ENTRIES` names; a folder holding `UPSTREAM.md` is owned, any other is foreign; `--force` (install only) takes over; `detail` reads a frontmatter `version:` | shared-state | `bin/akili.js:906-927`, `:932-945`, `:421` | `1e6b910` | DD-4 needs new logic (High) | — |
| P-2 | Live path: `install`/`update` skills → `makePluginPolicy(policy \|\| makeImpeccableForeignPolicy(...))` for every tool without an ownership record; Grok Bot passes its ownership policy, under which any unlisted existing name is foreign | live-path | `bin/akili.js:1428-1437`; `:744` | `1e6b910` | FR-10 on Grok Bot needs a change (Low) | — |
| P-3 | Doctor skips comparison for a `VENDORED_ENTRIES` name lacking `UPSTREAM.md` and prints "(not AKILI's copy; not compared)" | shared-state | `bin/akili.js:1983-1990` | `1e6b910` | Doctor would report foreign copies as DIFFERS (Low) | — |
| P-4 | `update` forces writes over non-vendored names | data-env | `bin/akili.js:421` comment and `forceExplicit` assignment | `1e6b910` | FR-10 would be moot (Low) | — |
| P-5 | Upstream sha256 values as in §5 | data-env | `shasum -a 256 LICENSE skills/*/SKILL.md` in `/tmp/openseo-upstream` (shasum 6.02, macOS) | `1e6b910` | Hash lock pinned to wrong bytes (High) | — |
| P-6 | Upstream names `seo-audit` only at `seo-audit/SKILL.md:2,21,102` and `seo-project-setup/SKILL.md:159` | existence | `grep -n seo-audit /tmp/openseo-upstream/skills/*/SKILL.md` → 4 lines; `grep -c` → 0, 3, 1, 0 | `1e6b910` | The A-list is incomplete (High) | — |
| P-7 | Each upstream frontmatter holds only `name` and `description`; the `ai-visibility-audit` description is a plain scalar with no `: ` | data-env | `head -5` of each file; `sed -n 3p …/ai-visibility-audit/SKILL.md \| grep -c ': .*: '` → 0 | `1e6b910` | A2/A4 produce invalid YAML (High) | — |
| P-8 | `whoami` spends no credits | data-env | `UNVERIFIED — confirm at source before relying on it` (upstream `seo-project-setup/SKILL.md:42` calls it a connectivity check; that is a secondary source) | — | 2C.1 spends before the skills' own gates (Low: it runs after consent) | T11 HITL, JC |
| P-9 | The first OpenSEO tool use triggers the OAuth prompt | data-env | `UNVERIFIED — confirm at source before relying on it` (upstream `README.md` Connect section, secondary) | — | The 2C.1 hint text changes (Low) | T11 HITL, JC |
| P-10 | On a host, the OpenSEO MCP's tools are identifiable in the session's tool inventory, by their server (`openseo`) or by OpenSEO's tool names together, whatever prefix the host adds, so the generic presence rule of DD-6 is decidable | live-path | `UNVERIFIED — confirm at source before relying on it` (no OpenSEO MCP in this session; the names are from upstream skill text) | — | DD-6 detection fails; it would need a call or a user question (High) | T11 HITL, JC (first check of the walk) |
| P-11 | The flow data quotes four `/akili-seo` lines verbatim, and the test resolves every quote | consumer | `assets/flow/akili-flow.json:240-243`; `test/flow-data.test.js:372` | `1e6b910` | DD-13 breaks `npm test` (Low) | — |
| P-12 | Readers of `/akili-seo` text: `test/seo-analytics.test.js:292-305` pins `14. Remediation Plan` / `15. Re-audit Schedule`; `test/seo-analytics-contract.test.js`, `test/design-skill-routing.test.js:156,204` and `test/flow-data.test.js` read the command | consumer | `grep -ln "akili-seo.md" test/*.js` → 4 files; `grep -n "Remediation Plan\|14\. \|15\. " test/seo-analytics*.test.js` | `1e6b910` | T5 misses a pinned line (Low) | — |
| P-13 | Readers of the total 41: `test/install-akili-panel.test.js:111,114,123,146,398,399,427,433,435`; `test/akili-panel-cli-coverage.test.js:508,518,520,543`; `test/akili-panel-flow.test.js:1504,1520,1523,1763`; `test/install-cursor.test.js:245,408` (comments), `:263` (`SKILL_FILE_EXPECTED`), `:262-267` message; `test/diagram-design.test.js:418`; `test/akili-marketing-docs.test.js:114,118`; `docs/cli.md:327,339,360,377` | consumer | `grep -rn -E "\b41\b" --include=*.js --include=*.md --include=*.mjs --include=*.txt --include=*.json . \| grep -i skill`, excluding `node_modules`, `.git`, `specs`; unrelated hits removed by hand (CHANGELOG:11, `seo-audit/references/geo.md:41`, `nestjs-feature/.../structure.md:67`, `vercel…/AGENTS.md:44`, `akili-security-command.test.js:222`, `install-stale-skills.test.js:344-345`) | `1e6b910` | T9 misses a count (Low) | — |
| P-14 | Lists that enumerate the skills by name: `test/akili-panel-flow.test.js:1448` (conditional list); `test/fixtures/doctor-codex-baseline.txt` (OK lines, read by `install-cursor`, `install-grokbot` and `akili-security-command` tests); `flow.mjs:775-800` `SKILL_CATALOG`; `docs/skills/governance.md:70`; `docs/skills/README.md`; `docs/overview.md:86` group | consumer | `grep -rln "verification-anti-patterns" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=specs .` → 12 files (shipped `SKILL.md`s, the `releases/v2.49.0.md` history and CHANGELOG are not enumerations); `grep -rln doctor-codex-baseline test` → 3 | `1e6b910` | T9 misses a fixture (Low) | — |
| P-15 | The panel group counts pin `conditional (12)` | consumer | `test/akili-panel-flow.test.js:1522,1544` | `1e6b910` | T9 misses a count (Low) | — |
| P-16 | The panel plugin is at unreleased `1.2.0`, so catalog edits ride it | other | `.claude/skills/akili-panel/.claude-plugin/plugin.json:3`; `CHANGELOG.md:11` ("riding in the unreleased plugin `1.2.0`") | `1e6b910` | A version bump is needed (Low) | — |
| P-17 | Precedents: NestJS `UPSTREAM.md` holds sha256 checksums of the upstream bytes; java-springboot hard-codes hashes in its test and has `-text` | other | `.claude/skills/nestjs-feature/UPSTREAM.md`; `test/java-springboot-skill.test.js:19-31`; `.gitattributes` (`java-springboot/** -text`) | `1e6b910` | DD-2 loses its precedent (Low) | — |
| P-18 | `/akili-seo` has no Approval Mode notion | other | `grep -ci "approval mode\|pre-approved" .claude/commands/akili-seo.md` → `0` | `1e6b910` | FR-5's pre-approved rule must hook an existing mechanism (Low) | — |
| P-19 | AKILI command text already uses `claude mcp add --scope user --transport http <name> <url>` | other | `.claude/commands/akili-propose.md:151` | `1e6b910` | DD-10's Claude Code line loses its precedent (Low) | — |
| P-20 | `docs/integrations/` does not exist and no shipped doc names OpenSEO | existence | `ls docs` (no `integrations`); `grep -rli openseo docs/ --exclude-dir=specs` → exit 1 | `1e6b910` | A page would be duplicated (Low) | — |
| P-21 | No AKILI skill folder is already named like a bundle member | existence | `ls .claude/skills \| grep -i -E "seo\|report\|visib\|setup"` → `seo-audit` only | `1e6b910` | A name collision inside the package (High) | — |
| P-22 | The installer's CI layout regression uses its own foreign names (`seo-audit-foreign`, …), not bundle names | consumer | `scripts/ci/install-layout-regression.js:541` | `1e6b910` | That script needs an edit (Low) | — |

The two `consumer` lists (P-13, P-14) and P-12 are copied into the owning tasks' `Consumers` fields at Phase 3.

## 12. Budget (Step 2.4)

| Item | Estimate |
|---|---|
| Tasks | 11 |
| LOC | About 2,150 (raised to about 2,600 by the session user after the T8 tripwire, 2026-12-20; measured at validation: 2,618 insertions over `a271a4d`, excluding `docs/specs/`; see `execution.md`). Estimate breakdown: vendored bytes about 515 (4 `SKILL.md` + 4 `LICENSE`); provenance about 200 (`NOTICE` + `UPSTREAM.md`); command about 60; guide about 150; docs pages and rows about 230; installer about 10; tests about 1,000 (about 70 THEN/BUT/AND IT MUST clauses at about 15 LOC each, KZ-bugfix--init-ctrlc-abort-2) |
| Review rounds | 22: two per task, since most tasks edit text that agents execute |

The depth holds: Standard fits 11 tasks; no auth, data or migration risk calls for Full.

## 13. Verification Plan

| Gate | Command |
|---|---|
| Bytes and provenance | `node --test test/openseo-bundle.test.js` |
| Bridge text | `node --test test/openseo-bridge.test.js test/seo-analytics.test.js test/flow-data.test.js` |
| Foreign copies | `node --test test/install-openseo-foreign.test.js` |
| Full | `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`, `node bin/akili.js install --tool all --dry-run`, `node bin/akili.js doctor --tool all` |
| Runtime behavior | T11 HITL: P-10 first; then a connected walk, a walk with the MCP disabled, and one held-out case |
