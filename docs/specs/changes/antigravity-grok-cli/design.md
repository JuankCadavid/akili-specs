# Design: Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/antigravity-grok-cli` |
| Depth | Full (re-checked in §12: matches) |
| Verified at | `d1020db` unless a row says otherwise. Code there equals `e1df4d3` |
| Architecturally significant | No: new entries in existing tables, no new module, store or service |
| Stack skills | `none — project conventions` |
| Backend lead | `software-architect` for DD-4 to DD-6 (data compatibility) |
| Lessons applied | KZ-changes--archify-diagrams-2 (P-14), KZ-002 (DD-13), KZ-004 (§7.4, §7.5), KZ-005, KZ-bugfix--init-ctrlc-abort-2 (§12) |
| Phase 2 gate | pending `judgment.md` |

## 2. Executive Summary

1. **Antigravity wrappers.** The Leader is always `inherit`. A Reviewer pick with no tier value borrows it from the next T3 candidate that differs from the Implementer. The registry JSON does not change for this.
2. **Antigravity discovery.** One discovery root per scope decides doctor's verdict. `--local` gains `./.agents/skills`. Every old path stays.
3. **Grok CLI.** A seventh `TOOL_REGISTRY` entry with Cursor's shape, and a sixth routing host.
4. **Compatibility.** `grok` is the one optional host in outside registries. Rendering follows the hosts a registry holds, so the frozen legacy registry keeps rendering five columns.
5. **Guard hook.** The gate script learns grok's two edit tool names and stays fail-closed.

## 3. Architecture Overview

| Component | After |
|---|---|
| `bin/routing.js` | `HOST_KEYS` ends with `grok`; rendering loops use the registry's own hosts; Antigravity planning takes the roster; one new Reviewer restriction kind |
| `bin/model-registry.js` | One optional host; merge fills it from the package |
| `.claude/templates/model-registry.json` | `hosts.grok`; `revision` 2; new `updatedAt` |
| `.claude/templates/model-routing.section.md` | Antigravity wrapper sentence; Cursor paragraph split into Cursor and Grok CLI |
| `bin/akili.js` | `grok` target; six-tool lists; Antigravity local root and discovery root; doctor rule; next-step lines; `init` option 8 |
| `akili-constitution.md` | Template lookup, Steps 8C, 8E and 8F, gate script |
| `akili-execute.md`, `akili-test.md` | Antigravity and Grok CLI dispatch bullets |

No diagram: the data flow is unchanged from `changes/model-routing-remote-sync`.

## 4. Extended Directory Structure

| Path | Change |
|---|---|
| `test/fixtures/routing-2.53/{claude-antigravity,all-hosts}/` | New: `AGENTS.md`, answers file and wrappers written by the real CLI at tag `v2.53.0`, with the command recorded beside them |
| `test/install-grok.test.js`, `test/antigravity-discovery.test.js`, `test/routing-grok.test.js` | New |
| `.claude/templates/legacy/**`, `test/fixtures/routing-legacy-2.50/**` | Not touched |

`test/fixtures/**` is already `-text` in `.gitattributes`.

## 5. Data Model

### 5.1 `hosts.grok`

| Field | Value |
|---|---|
| `label` | `Grok CLI` |
| `cliSuggestion` | `grok`, commands invoked as `/akili-<name>` |
| `lastVerified` | 2026-12-26 |
| `pin` | `https://docs.x.ai/build/overview` |
| `wrapper` | `.grok/agents/akili-<role>.md`, shape `md-yaml`, restriction `grok-tools`, `effortField` `none` |
| Models | `grok-4.7`, `composer-2.5`; plan-gated: `claude-opus-5-6`, `gpt-6.2-sol`, `gemini-helium` |

| Tier | Preference | Difference from `cursor` |
|---|---|---|
| T1 | `grok-4.7`, `claude-opus-5-6` | none |
| T2 | `composer-2.5`, `grok-4.7` | none |
| T3 | `claude-opus-5-6`, `gpt-6.2-sol`, `grok-4.7` | none |
| T4 | `grok-4.7`, `claude-opus-5-6` | Opus replaces `claude-sonnet-5-6` |
| T5 | `composer-2.5`, `gemini-helium` | none |
| T6 | `gemini-helium`, `grok-4.7` | none |

The T3 note is Cursor's. No `effortRungs` are claimed.

### 5.2 Registry states for `grok`

| State in a remote or cached file | Result |
|---|---|
| Absent | Valid. The merge copies the whole packaged entry |
| Valid object | Its data is used; `label` data and mechanics follow today's merge rule |
| Present but not valid, `null` included | The file is rejected with the reason |
| Absent, and `crossHost.T6` is `grok` | Valid: the packaged entry fills it |

The packaged file must hold all six; a test asserts it.

### 5.3 Answers file

No new field and no version change. `hosts` may now contain `grok`. A v2.53 CLI refuses such a file with its own "unknown host" error, so a team that selects `grok` upgrades together; the docs say so.

## 6. CLI Surface

| Surface | Change |
|---|---|
| `--tool` | Accepts `grok`; `all` covers six |
| `--grok-target <path>` | Grok home. Default `$GROK_HOME` if set and not blank, else `~/.grok` |
| `--grok-skills-target <path>` | Default `~/.agents/skills` |
| `--target` with `--tool grok` | `<path>/akili` and `<path>/skills` |
| `--local` with grok | `./.grok/akili` and `./.agents/skills` |
| `akili init` | 1 to 6 unchanged; `7) All six`; `8) Grok CLI` |
| `akili routing` host flags | Accept `grok` |

## 7. Module Design

### 7.1 Antigravity wrapper planning (FR-1, FR-2)

The checks that run before the host-specific part stay first: no mapping, cross-host, or a placeholder skips the role.

| Role | T pick state | Result |
|---|---|---|
| Leader | Any model id | `inherit` |
| Implementer, Tester | Has a tier value | That value |
| Implementer, Tester | None (Neon, Carbon, Claude or a user id) | Skipped with today's text |
| Reviewer | Has a tier value | That value |
| Reviewer | None; a T3 candidate in the roster has a tier value other than the Implementer's | That candidate's value, reported |
| Reviewer | None; no such candidate | Skipped; the text names the Implementer's value and says to add a Hydrogen model (or a Helium one when the Implementer is on `flash`) |

- **Candidates** are the same ordered list tier derivation uses for T3: user placements, then the packaged preference, limited to the roster.
- **Implementer value** is that of the T2 pick. When the T2 pick has none, the first candidate with a tier value is used; there is no Implementer wrapper to collide with.
- The existing last check stays after this: a Reviewer equal to the Implementer file on disk is not written.
- An `unsatisfiable` or held host is skipped before planning matters, as today.
- Every report line compares the wrapper value with the table pick, only for wrappers that are planned. Implementer and Tester lines are not added: their pick and tier value already correspond.

### 7.2 Rendering by the registry's hosts (FR-7, FR-9)

- Table header, separator, cells, fallbacks, pins, author ≠ auditor lines, CLI row, cross-host lines and placeholder counts iterate the hosts the given registry holds, in `HOST_KEYS` order. Header names come from the labels.
- The legacy registry holds five hosts with the same labels, so its body stays byte-identical. The existing v2.50 fixtures prove it.
- A host key missing from the registry in use renders as its key, so a previous answers file naming `grok` cannot crash the legacy rendering.

### 7.3 Grok wrapper

Same shape as the Claude wrapper. The Reviewer gets `tools: read_file, grep, list_dir`. No other role gets a `tools` line.

### 7.4 Antigravity install and doctor (FR-3, FR-4)

| Aspect | Decision |
|---|---|
| Discovery root | `config/skills` under the Antigravity home. With `--local` and no custom target: `./.agents/skills` |
| Local skill roots | Today's three under `./.gemini`, then `./.agents/skills` as the fourth, so location numbers in existing doctor output keep their meaning |
| Shared folder | The added root is marked shared: detection and retired-skill cleanup skip it |
| `init` local | Sets the same default target, so it gets the same root |
| Custom target | No added root |
| Next-step line | Shown after any non-dry Antigravity install |
| Labels | Workflow folders are called legacy in code, help and docs; they are still written |

Doctor, per command or skill:

| Discovery root | Other places | Result |
|---|---|---|
| Present | Any | Present: compared in every location, as today |
| Absent | Any | `MISSING`; with `--fix`, written to each location that lacks it, never over an existing entry |

Skill presence means `SKILL.md` exists. A folder without it counts as lacking; `--fix` then adds only the files that are absent. Tools without a discovery root keep today's rule.

### 7.5 Gate script (FR-10)

| Tool name | Handling |
|---|---|
| `Edit` | Unchanged |
| `search_replace` | As `Edit`, but denied when `old_string` or `new_string` is not in the payload |
| `Write` | Unchanged |
| `write` | As `Write`, its missing-content denial included |
| `apply_patch` | Unchanged |
| `StrReplace`, `EditNotebook` and `Write` under grok's Cursor preset | They name the file in `path`, so the script sees no file and allows. **Known gap**, documented; that preset is not the default |
| Anything else on `tasks.md` | Denied, unchanged |

- grok shortens strings when a payload passes 128 KiB and sets `toolInputTruncated`. A shortened text can hide an `[x]`, so a grok payload with that flag set is denied.
- Existing projects keep their old script, because Step 8F never overwrites one. `docs/commands/akili-constitution.md` says how to refresh it: delete the script and run Step 8F again.

### 7.6 Command texts (FR-11)

- **Dispatch on Antigravity:** use the named agents when `.agents/agents/akili-*` exist; otherwise the persona prompt, as today.
- **Dispatch on Grok CLI:** use the named agents in `.grok/agents/`; if they are absent, the persona prompt. A `.claude/agents` set alone is also visible to grok, with Claude aliases whose meaning there is unverified; the text tells the Leader to prefer the persona prompt in that case.
- **Step 8E on Antigravity:** the texts saying that the Leader and Reviewer are skipped, and that `/agents` may list no AKILI entry, are replaced by the rule in §7.1.

## 8. Frontend / UX

None. Terminal text only.

## 9. Error Handling, Security, Rollback

| Concern | Handling |
|---|---|
| Remote data | Paths and commands come only from the package, `grok` included |
| Host config | Never written; the docs give the user the switch |
| Rollback, CLI | Downgrading to v2.53 works: it reads the digest and regenerates five columns. Answers that select `grok` must drop it first |
| Rollback, registry | The published five-host file keeps working with the new CLI |

## 10. Design Decisions

| ID | Decision | Rejected | Why |
|---|---|---|---|
| DD-1 | Leader `inherit` always, even when T1 has a tier value | Keep `pro` for Helium picks | Owner decision. As main agent the Leader runs the session anyway |
| DD-2 | Reviewer borrows from T3 candidates in the roster | Write `flash` even if the user has no Hydrogen | The roster is what the user says they can run |
| DD-3 | Wrapper values are computed, not stored | `wrapperModel: "inherit"` in JSON | v2.53 clients reject the whole file (P-6) |
| DD-4 | `grok` optional, five others required | All six required; all optional | The first rejects today's published file; the second accepts broken files |
| DD-5 | Render by the registry's hosts | A second frozen host list | One mechanism serves both legacy and current |
| DD-6 | No frozen v2.53 template | Snapshot it like v2.50 | v2.51 and later record a fence digest, which alone identifies the fence (P-3) |
| DD-7 | A separate `grok` host | Point `cursor` at `.grok/agents` | Would break projects whose Cursor app reads `.cursor/agents` |
| DD-8 | Doctor judges one discovery root | Any skill root | A CLI-only folder looks healthy while the App and IDE find nothing |
| DD-9 | Add `./.agents/skills` for local Antigravity | Document that local does not work | FR-3; one more entry in an existing list |
| DD-10 | `init` option 8 for grok | Renumber 6 and 7 | A renumbering already happened once and is documented as a trap |
| DD-11 | Extend the gate script | Leave grok out of the hook | grok imports the hook anyway, so today it blocks `/akili-execute` (P-9) |
| DD-12 | Keep all Antigravity folders | Remove duplicates | IDE use of the legacy folder is unverified (P-12); removal is out of scope |
| DD-13 | Docs mark unobserved host behavior | State the vendor text as fact | KZ-002 |

### Reversion challenge

Asked of one reviewer: *what does removing this break?* Recorded in `judgment.md`.

| Reverted behavior | Outcome |
|---|---|
| Doctor accepts a workflow file as an installed Antigravity command (DD-8) | pending |
| A Helium T1 pick writes a `pro` Leader (DD-1) | pending |
| `HOST_KEYS` never holds a Grok host (`docs-overview-contract` test) | pending |

## 11. Clause Walk

| Row | Clause it implements | Match |
|---|---|---|
| §7.1 Leader | "Leader `inherit`" for every id | yes |
| §7.1 Reviewer, no candidate | "it must NOT write a Reviewer with the Implementer's value or with `inherit`" | yes |
| §7.1 Implementer, none | "The tier value of the T2 pick, as today" | yes: skipped as today |
| §7.1 report lines | "one line per role names the role, the wrapper value and the table pick" | yes |
| §7.2 legacy | "the fence is regenerated … exit code 0" | yes |
| §7.4 custom target | "nothing is written outside the given folder" | yes |
| §7.4 `--fix` | "`--fix` must NOT change a file that already exists" | fixed: an entry folder without `SKILL.md` now gets only absent files |
| §7.4 shared folder | "must NOT make a later run detect Antigravity"; "cleanup must NOT touch" | yes |
| §5.2 `null` | "an invalid `grok` entry rejects the file with a reason" | yes |
| §6 `init` | "1 to 6 keep their meaning, 7 is all six tools and 8 is Grok CLI" | yes |
| §7.5 `search_replace` | "whose old or new text the script cannot read … blocks the call" | fixed: truncated payloads added |
| §7.5 Cursor preset | FR-10 names `search_replace` and `write` only | yes, gap stated |
| §7.3 | "the Reviewer, and no other role, has a `tools:` line" | yes |

Clause walk: 13 rows walked, 2 fixed.

## 12. Budget

| Measure | Estimate |
|---|---|
| Tasks | 10 |
| Authored lines | ~430 (`bin/` ~210, registry ~75, command texts, gate script, template and `AGENTS.md` ~145) |
| Review rounds | 17 |
| Test lines | ~1,150 (budgeted per clause) |
| Prose lines | ~230 |
| Copied lines | ~330: `test/fixtures/routing-2.53/`, written by `akili routing` at tag `v2.53.0` |

## 13. Premise Ledger

Premise Ledger: 12 verified, 5 `UNVERIFIED` (1 High, 4 Low).
Blast-radius triggers: `live-path` (P-9, P-10), `shared-state` (P-13), `consumer` (P-14, P-15).

Host rows were run on macOS with agy 1.6.4 and grok 2.0.25 on 2026-12-26.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | agy accepts `inherit`, `flash` and `pro` in `model:` and drops an agent that names a model id | data-env | `agy plugin validate` on one probe agent per value: `Validation passed`; for `gemini-4-neon-high`: `Invalid model tier … The loader skips this agent` | `d1020db` | DD-1 to DD-3, High | — |
| P-2 | On agy 1.6.4 `pro` and `flash` run different models: Helium and Hydrogen | data-env | UNVERIFIED — confirm at source before relying on it. Seen on 1.6.3 (2026-12-23). On 1.6.4 the sandboxed probe failed: agy must create a folder under `~/.gemini` to start a subagent | — | FR-1 separation, High | Owner, live validation item 1 (`tasks.md` §5) |
| P-3 | Every CLI from v2.51.0 records a fence digest, and v2.50.0 does not | existence | `git show <tag>:bin/routing.js \| grep -c sectionDigest`: v2.50.0 0; v2.51.0, v2.52.0, v2.53.0 7 each | `d1020db` | DD-6, High | — |
| P-4 | The legacy registry has five hosts whose labels and wrapper shapes equal today's | data-env | Node comparison of the two JSON files: 5 keys, all equal | `d1020db` | DD-5, High | — |
| P-5 | Every row and column of the rendered fence comes from `HOST_KEYS` loops, except one hard-coded header | location | `bin/routing.js`: `tableColumns`, `collectPins`, `tableParts`, `placeholdersByColumn`, `sectionContext` | `d1020db` | §7.2, Low | — |
| P-6 | The v2.53.0 validator accepts five and six hosts and rejects `wrapperModel: "inherit"` | data-env | `validateRegistry` extracted from tag `v2.53.0`: `[]` and `[]`. `bin/model-registry.js` `checkModel`: `must be flash or pro` | `d1020db` | DD-3, DD-4, High | — |
| P-7 | In a workspace agy reads `.agents/skills`, not `.gemini/config/skills` or `.gemini/skills` | data-env | One probe skill per folder, `agy -p "/skills"`: only `loc-agents` listed | `d1020db` | DD-9, High | — |
| P-8 | `~/.gemini/config/skills` is read by the CLI, App and IDE | data-env | <https://antigravity.google/docs/skills>, table of roots; CLI part also seen in `agy -p "/skills"` | `d1020db` | DD-8, High | — |
| P-9 | grok runs the project's `.claude/settings.json` `PreToolUse` hook for its edits, with `tool_name` `search_replace` or `write`, and the gate script denies those on `tasks.md` | live-path | Chain: grok edit → `.claude/settings.json`, matcher `Edit\|Write` → alias `search_replace` → script → `*)` branch. `~/.grok/docs/user-guide/10-hooks.md`, *Hook Locations* and *Tool Name Aliases*; script run with each payload: exit 2 | `d1020db` | DD-11, T6 dropped, High | — |
| P-10 | grok loads `.grok/agents/*.md` and prefers it over `.claude/agents` | live-path | Chain: Leader names `akili-<role>` → grok's agent list → `.grok/agents`. `grok inspect --json`: a probe with `model` and `tools` listed with that source path; same name in three folders resolved to `.grok/agents` | `d1020db` | DD-7, High | — |
| P-11 | grok's edit payload carries `file_path`, `old_string` and `new_string`; `write` carries `content` | data-env | UNVERIFIED — confirm at source before relying on it. The bundled hooks page names the tools, not their input keys | — | §7.5: the script denies instead of allowing, Low | Owner, live validation item 3 |
| P-12 | The Antigravity IDE still reads `~/.gemini/antigravity/global_workflows` | data-env | UNVERIFIED — confirm at source before relying on it | — | DD-12 could remove the folder later, Low | Owner, live validation item 4 |
| P-13 | These read the Antigravity skill folder list: install, doctor, detection, cleanup | shared-state | `bin/akili.js`: `installTool` (writes each), `doctorTool` (any location counts), `isToolInstalled` (any non-empty folder counts), `cleanupLegacyFiles` (deletes retired skills unless the root is shared). `grep -n 'paths.skills' bin/akili.js` | `d1020db` | §7.4, High | — |
| P-14 | Readers of the host and tool sets are the files in §13.1 | consumer | Searches in §13.1 | `d1020db` | Task scopes, Low | — |
| P-15 | `planWrapper` is called only in `bin/routing.js`; `renderWrapper` also by `test/routing.test.js` | consumer | `grep -rlF planWrapper` and `renderWrapper` over `test bin scripts docs .claude README.md AGENTS.md assets` | `d1020db` | T3 scope, Low | — |
| P-16 | grok enforces `tools: read_file, grep, list_dir` as a read-only limit | data-env | UNVERIFIED — confirm at source before relying on it. Names are from the bundled headless and hooks pages; `grok inspect` loads the file but does not show tools | — | The Reviewer is read-only by instruction, Low | Owner, live validation item 2 |
| P-17 | What grok does with a Claude alias such as `model: opus` | data-env | UNVERIFIED — confirm at source before relying on it | — | §7.6 wording, Low | Owner, live validation item 2 |

### 13.1 Consumers

Scope of every search: `test bin scripts docs/*.md docs/commands docs/skills .claude README.md AGENTS.md`.

| Pattern | Files |
|---|---|
| `"cursor"` | `bin/akili.js`, `bin/routing.js`, `scripts/ci/install-layout-regression.js`, both registries, the v2.50 fixture, and tests `install-akili-panel`, `model-registry`, `impeccable-vendor`, `open-design`, `routing-io`, `open-design-coverage`, `akili-review-contract-coverage`, `install-grokbot`, `routing-remote-coverage`, `registry-drift`, `routing-rebaseline-coverage`, `routing`, `install-cursor`, `akili-panel-cli-coverage` |
| `HOST_KEYS` | `bin/routing.js`, `bin/model-registry.js`, `bin/akili.js`; tests `model-routing-contract`, `docs-overview-contract`, `routing` |
| `All five`, `all five`, `five desktop` | `bin/akili.js`, `docs/cli.md`, `docs/overview.md`, `docs/model-routing.md`, `docs/commands/akili-constitution.md`, `akili-constitution.md`; tests `init-pty`, `install-grokbot`, `routing-remote-coverage`. `docs/commands/akili-archive.md` also matches and is unrelated |
| `Codex \| Cursor` (table header) | `bin/routing.js`, `docs/model-routing.md`, `akili-constitution.md`; test `routing` and the v2.50 fixtures |
| `.cursor/agents` | `docs/{cli,model-routing,flow}.md`, `docs/commands/{akili-constitution,akili-execute,akili-test}.md`, the three commands, `AGENTS.md`; tests `routing-io`, `routing`, `routing-remote-coverage`, `routing-rebaseline-coverage` |
| `global_workflows` | `bin/akili.js`, `docs/cli.md`, `scripts/ci/install-layout-regression.js`; tests `finops-suite-b-gaps`, `akili-review-contract-coverage`, `social-marketing-install` |
| `has no Antigravity wrapper`, `no wrapper` | `bin/routing.js`, `docs/{cli,model-routing,flow}.md`, `docs/commands/akili-constitution.md`, `akili-constitution.md`; test `routing` |
| `ALL_TOOLS` | `bin/akili.js`; test `docs-overview` |
| `tasks-gate` | `akili-constitution.md`, `akili-execute.md`, `docs/commands/akili-constitution.md`; test `tasks-gate` |
