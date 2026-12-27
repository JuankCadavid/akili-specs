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
| Lessons applied | KZ-changes--archify-diagrams-2 (§13.1), KZ-002 (DD-13), KZ-004 (§7.4, §7.5), KZ-005, KZ-bugfix--init-ctrlc-abort-2 (§12) |
| Review | Round 1 at `9ace2bd`: 7 severe findings. Re-judgment 1 at `d5a82cf`: 1 severe. Re-judgment 2 at `7223af9`: 1 severe. All fixed; the last one is `fixed, not re-judged`, on the owner's choice "Fix and finish" (`judgment.md`) |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-26, after the owner's decision on the last finding |

## 2. Executive Summary

1. **Antigravity wrappers.** The Leader is always `inherit`. A Reviewer pick with no tier value borrows it from another roster model on a tier the Implementer does not use. The registry JSON does not change for this.
2. **Antigravity discovery.** One discovery root per scope decides doctor's verdict. `--local` gains `./.agents/skills`. Every old path stays.
3. **Grok CLI.** A seventh `TOOL_REGISTRY` entry with Cursor's shape, and a sixth routing host.
4. **Compatibility.** `grok` is the one optional host in outside registries. Rendering follows the hosts a registry holds, so the frozen legacy registry keeps rendering five columns.
5. **Guard hook.** The gate script recognizes grok payloads and denies what it cannot read, the file path included.

## 3. Architecture Overview

| Component | After |
|---|---|
| `bin/routing.js` | `HOST_KEYS` ends with `grok`; rendering loops use the registry's own hosts; Antigravity planning takes the roster; one new Reviewer restriction kind |
| `bin/model-registry.js` | One optional host; merge fills it from the package |
| `.claude/templates/model-registry.json` | `hosts.grok`; `revision` 2; new `updatedAt` |
| `.claude/templates/model-routing.section.md` | Antigravity wrapper sentence; Cursor paragraph split into Cursor and Grok CLI |
| `bin/akili.js` | `grok` target; six-tool lists; Antigravity local root and discovery root; doctor rule; next-step lines; `init` option 8; an environment row for `grok`; Codex detection |
| `akili-constitution.md` | Template lookup, Steps 8C, 8E and 8F, gate script |
| `akili-execute.md`, `akili-test.md` | Antigravity and Grok CLI dispatch bullets |
| `akili-audit.md` | *Model Registry Drift* and *Antigravity wrapper gaps* know the FR-1 rule; the wrapper list gains `.grok/agents/` |
| `README.md`, `docs/**`, `AGENTS.md`, `CONTRIBUTING.md`, `.claude/README.md`, `CHANGELOG.md` | §7.7 |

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
| `cliSuggestion` | ``grok — commands invoked as `/akili-<name>` ``: the form with a spaced em dash, because the wizard takes the text before it as the default |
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

The packaged ids are the ones `grok models` listed (P-19). The T3 note is Cursor's. No `effortRungs` are claimed.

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
| Reviewer | None; the roster holds a model with a tier value other than the Implementer's | The first such model's value, reported with its id |
| Reviewer | None; no such model | Skipped; the text names the Implementer's value and says to add a Hydrogen model when that is `pro`, or a Helium one when it is `flash` |

- **Search order:** the T3 list tier derivation uses (user placements, then the packaged preference, limited to the roster), then the remaining roster in its own order.
- **The advice always works.** Any packaged Hydrogen or Helium id has a tier value. If the added model becomes the new T2 pick, the old one is left to borrow from. Checked at design time over all 4,095 roster subsets: no collision, no failed advice. The test in T3 locks it.
- **Implementer value** is that of the T2 pick. When the T2 pick has none, no Implementer wrapper is written, so the Reviewer takes the first tier value in the search order, whichever it is.
- The existing last check stays after this: a Reviewer equal to the Implementer file on disk is not written.
- An `unsatisfiable` or held host is skipped as a whole, as today, even where a tier split would be possible.
- Every report line compares the wrapper value with the table pick, only for wrappers that are planned. Implementer and Tester lines are not added: their pick and tier value already correspond.
- The Leader line ends with the advice to start the session on the T1 pick. The Reviewer line names the model it borrowed from.
- Template paragraph for Antigravity: wrappers name a tier value and not an id; the Leader follows the session, so start it on the T1 model; when the T3 pick has no tier value, the Reviewer runs on `flash` (Hydrogen), or on `pro` when the Implementer is on `flash`.

### 7.2 Rendering by the registry's hosts (FR-7, FR-9)

- Table header, separator, cells, fallbacks, pins, author ≠ auditor lines, CLI row, cross-host lines and placeholder counts iterate the hosts the given registry holds, in `HOST_KEYS` order. Header names come from the labels.
- The legacy registry holds five hosts with the same labels, so its body stays byte-identical. The existing v2.50 fixtures prove it.
- A host key missing from the registry in use renders as its key, so a previous answers file naming `grok` cannot crash the legacy rendering.

### 7.3 Grok wrapper

Same shape as the Claude wrapper. The Reviewer gets `tools: read_file, grep, list_dir`. No other role gets a `tools` line. Separation rests on grok honoring `model:` in the agent file (P-18). The docs carry the caveat that `[subagents.models]` pins win over it, and that with grok's *Subagent model inheritance* setting on, and only xAI models in the picker, "subagents then always inherit the parent's model". The packaged roster includes other vendors' models.

### 7.4 Antigravity install and doctor (FR-3, FR-4)

| Aspect | Decision |
|---|---|
| Discovery root | `config/skills` under the Antigravity home. With `--local` and no custom target: `./.agents/skills` |
| Local skill roots | Today's three under `./.gemini`, then `./.agents/skills` as the fourth, so location numbers in existing doctor output keep their meaning |
| Shared folder | The added root is marked shared. Antigravity detection, install-time retired-skill cleanup, and doctor's stale-skill scan with its `--fix` all skip it |
| Codex detection | A sibling is any other tool that writes the same skill folder and has its own resources, not only tools flagged as shared-root. Antigravity counts only when local, and its own `./.gemini` command folders count as evidence too, so a `--commands-only` install is covered. Cursor and Grok CLI detect by resources alone, so they need no change |
| `init` local | Sets the same default target, so it gets the same root |
| Custom target | No added root; the discovery root is `<target>/config/skills` |
| Next-step line | Shown after any non-dry Antigravity install |
| Labels | Workflow folders are called legacy in code, help and docs; they are still written |

Doctor, per command or skill:

| Discovery root | Other places | Result |
|---|---|---|
| Present | Any | Present: compared in every location, as today |
| Absent | Any | `MISSING`; with `--fix`, written to each location that lacks it, never over an existing entry |

Skill presence means `SKILL.md` exists. A folder without it counts as lacking; `--fix` then adds only the files that are absent. Tools without a discovery root keep today's rule. Users who deleted their `config/skills` copies, and old `--local` installs, will see `MISSING`; the CHANGELOG says so.

**Grok CLI in doctor:** one `RECOMMENDED_ENV` row, binary `grok`, shown only when `grok` is checked. It never changes the exit code. Install hints are the two commands in grok's own guide (`curl -fsSL https://x.ai/cli/install.sh | bash`; PowerShell `irm https://x.ai/cli/install.ps1 | iex`).

### 7.5 Gate script (FR-10)

A payload is grok's when it has the top-level key `hookEventName` (P-21). Every rule below applies only to those; other payloads take today's path unchanged.

| Step | Rule for a grok payload |
|---|---|
| 1. Path | First of `resolvedPath`, then `tool_input` `file_path`, `path`, `target_file`, `target_notebook`. None: deny, naming the keys tried |
| 2. Normalize | In this order: (a) for a `file://` URL, in any letter case, strip `file://localhost` or else `file://`, and decode its `%XX` parts; a raw `?` or `#` starts a query or fragment, and because grok's own reading is not observed, the call is judged as `tasks.md` when either the cut or the uncut path is one; (b) turn backslashes into slashes in the path, in `cwd` and in the home folder; (c) drop a slash that stands before a drive letter of a URL; (d) replace a leading `~/` with the home folder; (e) join to `cwd` unless the path starts with `/` or with a drive letter and a slash; `X:rest` without the slash is relative to `cwd` when `cwd` is on the same drive, and otherwise cannot be found; a path that is still not absolute after the join, or is empty, cannot be found either, and is denied with a message naming `cwd`; (f) fold doubled slashes, `.` and `..` as text, keeping a leading `//` |
| 3. Scope | Compare without letter case. Not a spec's `tasks.md`: allow. `execution.md` is looked up beside the normalized path |
| 4. Truncated | `toolInputTruncated` is true: deny, because the hidden text could hold an `[x]` |
| 5. Tool | By the table below |
| 6. Evidence | The shared `[x]` count and `PASS` check, unchanged |

| Tool name | Old and new text |
|---|---|
| `search_replace`, `StrReplace` | `old_string` and `new_string`; deny when either key is absent |
| `write`, `Write` | The file on disk and `content` or `contents`; deny when both keys are absent |
| Anything else, `hashline_edit` and `EditNotebook` included | Deny |

- Links are not followed, as grok's own `resolvedPath` does not follow them. The same notations also pass the gate for the other hosts today; that is left alone here, because FR-10 keeps their decisions unchanged, and is a follow-up in `tasks.md` §7.
- Step 1 can block every grok edit if grok names the file in a way the script does not know. That is loud and safe; the message says how to report it. The key names are P-11.
- `hashline_edit` belongs to an optional grok toolset. Its edits to `tasks.md` are always denied; the docs say so.
- Existing projects keep their old script, because Step 8F never overwrites one. `docs/commands/akili-constitution.md` says how to refresh it: delete the script and run Step 8F again.
- **Step 8F for the Grok CLI:** write the `.claude/settings.json` entry and no other. `.cursor/hooks.json` is written only for a Cursor app, by today's question. The step tells the user that grok runs project hooks only in a trusted folder (`/hooks-trust`). On Windows, grok's hooks page says a bare `bash` command may run in WSL or not at all; the docs name its setting `GROK_SHELL=bash` and mark the hook on Windows as unverified.

### 7.6 Command texts (FR-11)

- **Dispatch on Antigravity:** per role, use the named agent when `.agents/agents/akili-<role>` exists; otherwise the persona prompt, as today. The Reviewer may be the only one missing.
- **Dispatch on Grok CLI:** per role, use the named agent in `.grok/agents/`; if it is absent, the persona prompt. A `.claude/agents` set alone is also visible to grok, with Claude aliases whose meaning there is unverified; the text tells the Leader to prefer the persona prompt in that case.
- **Step 8E on Antigravity:** the texts saying that the Leader and Reviewer are skipped, and that `/agents` may list no AKILI entry, are replaced by the rule in §7.1.
- **Audit:** an Antigravity Leader on `inherit`, or a Reviewer whose tier value differs from the Implementer's, is not a contradiction. A Reviewer with the Implementer's value, or on `inherit`, is.

### 7.7 Human docs (FR-11)

| Text | Content |
|---|---|
| `docs/cli.md` | Grok CLI target; one table separating `grok`, `grokbot` and `cursor`; Antigravity paths per surface (CLI, App, IDE, workspace) with the legacy folders named; `/skills reload`; wrapper table; hook load errors and the user's switch `[compat.cursor] hooks = false` |
| `docs/model-routing.md` | Six columns, the FR-1 rule, optional `grok` in the contract, wrapper caveats |
| Overviews and `AGENTS.md` | Six desktop tools, seven install targets, six routing hosts |
| `CONTRIBUTING.md` | Seven install targets |
| `CHANGELOG.md` `[Unreleased]` | One entry per user-visible change, with the doctor and team-upgrade notes |
| Unobserved host behavior | Marked unverified, from the open rows of §13 |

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
| DD-2 | Reviewer borrows from the whole roster, T3 candidates first | T3 candidates only; or `flash` even if the user has no Hydrogen | The T3 list holds one Hydrogen id, so T3 only leaves workable rosters without a Reviewer. The roster is what the user says they can run |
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
| DD-14 | Recognize grok by its envelope, then deny what cannot be read | Map only the tool names | The path key varies by toolset; an unknown key would let an `[x]` through |

### Reversion challenge

Asked of one reviewer: *what does removing this break?* Details in `judgment.md`.

| Reverted behavior | Outcome |
|---|---|
| Doctor accepts a workflow file as an installed Antigravity command (DD-8) | No test. Old `--local` installs and pruned `config/skills` folders show `MISSING`: accepted, in the CHANGELOG |
| A Helium T1 pick writes a `pro` Leader (DD-1) | Expectations in `routing.test.js`; an existing Leader is kept and reported as drift. Accepted |
| `HOST_KEYS` never holds a Grok host | Two assertions, in `docs-overview-contract` and `docs-overview`, are narrowed to `grokbot` |

## 11. Clause Walk

| Scenario | Clause that could break | Design | Match |
|---|---|---|---|
| FR-1 Packaged roster | "no wrapper names a model id"; "MUST differ from the Implementer's" | §7.1 | yes |
| FR-1 No separate tier | "adding any packaged model of that family makes the Reviewer appear" | §7.1 search order | fixed (C-2) |
| FR-1 Hydrogen outside the T3 list | "four wrappers are written, with the Reviewer on `flash`" | §7.1 search order | fixed (C-2) |
| FR-1 No split at all | "all skipped with today's report" | §7.1 `unsatisfiable` | fixed (S-1) |
| FR-1 Existing files | "compared with the Implementer file that stays on disk" | §7.1 last check | yes |
| FR-1 Remote registry | "must NOT need a new `wrapperModel` value" | DD-3 | yes |
| FR-2 Wrapper differs | "the session should start on the T1 model"; "names the roster model" | §7.1 report lines | fixed (J10) |
| FR-2 Written guidance | "must NOT claim that the wrapper runs the table's Neon model" | §7.1 template paragraph | fixed (J10) |
| FR-3 Global install | "no file an earlier version installed is removed or moved" | §7.4, DD-12 | yes |
| FR-3 Local install | "must NOT make a later run detect Codex, Cursor or Grok CLI" | §7.4 Codex detection | fixed (C-3) |
| FR-3 Custom target | "judges by that folder's `config/skills`" | §7.4 custom target | fixed (challenge) |
| FR-4 Only legacy workflows | "`--fix` must NOT change a file that already exists" | §7.4 doctor table | yes |
| FR-4 Missing legacy workflow; v2.53 install | "`HEALTHY`"; "nothing is `MISSING`" | §7.4 doctor table | yes |
| FR-5 Install | "must NOT write any other file under the Grok home" | §6, §9 | yes |
| FR-5 Doctor | "a missing `grok` binary does not change the exit code" | §7.4 Grok CLI in doctor | fixed (S-2) |
| FR-5 Unknown name | "lists both `grok` and `grokbot`" | §6 `--tool` | yes |
| FR-6 All | "six tools … NOT on Grok Bot" | §6 | yes |
| FR-6 Init | "1 to 6 keep their meaning, 7 is all six tools and 8 is Grok CLI" | §6, DD-10 | yes |
| FR-6 Detection | "only that tool is detected" | §7.4 Codex detection | yes |
| FR-7 Wrappers | "the Reviewer, and no other role, has a `tools:` line" | §5.1, §7.3 | yes |
| FR-7 Everywhere | "the `cursor` host keeps its key, files and models" | §6, §7.2, DD-7 | yes |
| FR-8 all four | "rejects the file with a reason"; "`--check` accepts five-host and six-host files" | §5.2, DD-4 | yes |
| FR-9 Untouched fence | "exit code 0"; "a second run changes nothing" | §7.2, DD-6 | yes |
| FR-9 Hand-edited fence | "stays byte-identical" | Fence rules unchanged, DD-6 | yes |
| FR-9 Answers without grok | "must NOT write `.grok/` files" | §5.3 | yes |
| FR-10 Edit; new `[x]` | "it allows the call"; "blocked, as for Claude Code" | §7.5 | yes |
| FR-10 Path notation | "judged by the file it names, whatever its notation" | §7.5 step 2 | fixed (N-1) |
| FR-10 Unreadable payload | "whose file path the script cannot find is blocked"; "decisions for Claude Code, Codex and Cursor payloads must NOT change" | §7.5 steps 1, 2, 4 | fixed (C-1) |
| FR-10 No Cursor hook file | "writes no `.cursor/hooks.json`"; "the user's switch" | §7.5 last bullet, §7.7 | fixed (F8) |
| FR-11 Agent instructions | "does not report an FR-1 wrapper value as contradicting" | §7.6 | fixed (C-4) |
| FR-11 Docs | "or six as the number of install targets" | §7.7, §13.1 | fixed (C-4) |
| NFR-1 | "No run writes `~/.grok/config.toml`" | §9 | yes |

Clause walk: 32 rows walked, 13 fixed during the review. Two more were fixed before it: `--fix` on a folder without `SKILL.md`, and truncated payloads.

## 12. Budget

| Measure | Estimate |
|---|---|
| Tasks | 10 |
| Authored lines | ~520 (`bin/` ~240, registry ~75, gate script ~75, command texts, template and `AGENTS.md` ~130) |
| Review rounds | 18 |
| Test lines | ~1,300 (budgeted per clause) |
| Prose lines | ~260 |
| Copied lines | ~330: `test/fixtures/routing-2.53/`, written by `akili routing` at tag `v2.53.0` |

## 13. Premise Ledger

Premise Ledger: 15 verified, 6 `UNVERIFIED` (3 High, 3 Low).
Blast-radius triggers: `live-path` (P-9, P-10), `shared-state` (P-13), `consumer` (P-14, P-15).

Host rows were run on macOS with agy 1.6.4 and grok 2.0.25 on 2026-12-26.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | agy accepts `inherit`, `flash` and `pro` in `model:` and drops an agent that names a model id | data-env | `agy plugin validate` on one probe agent per value: `Validation passed`; for `gemini-4-neon-high`: `Invalid model tier … The loader skips this agent` | `d1020db` | DD-1 to DD-3, High | — |
| P-2 | On agy 1.6.4 `pro` and `flash` run different models: Helium and Hydrogen | data-env | UNVERIFIED — confirm at source before relying on it. Seen on 1.6.3 (2026-12-23). On 1.6.4 the sandboxed probe failed: agy must create a folder under `~/.gemini` to start a subagent | — | FR-1 separation, High | Owner, live validation item 1 (`tasks.md` §5) |
| P-3 | Every CLI from v2.51.0 records a fence digest, and v2.50.0 does not | existence | `git show <tag>:bin/routing.js \| grep -c sectionDigest`: v2.50.0 0; v2.51.0, v2.52.0, v2.53.0 7 each | `d1020db` | DD-6, High | — |
| P-4 | The legacy registry has five hosts whose labels and wrapper shapes equal today's | data-env | Node comparison of the two JSON files: 5 keys, all equal | `d1020db` | DD-5, High | — |
| P-5 | Every row and column of the rendered fence comes from `HOST_KEYS` loops, except one hard-coded header | location | `bin/routing.js`: `tableColumns`, `collectPins`, `tableParts`, `placeholdersByColumn`, `sectionContext` | `d1020db` | §7.2, Low | — |
| P-6 | The v2.53.0 validator accepts five and six hosts and rejects `wrapperModel: "inherit"` | data-env | `validateRegistry` from tag `v2.53.0`, on `toPublishable` output with and without a sixth host: `[]` and `[]`. `bin/model-registry.js` `checkModel`: `must be flash or pro` | `d1020db` | DD-3, DD-4, High | — |
| P-7 | In a workspace agy reads `.agents/skills`, not `.gemini/config/skills` or `.gemini/skills` | data-env | One probe skill per folder, `agy -p "/skills"`: only `loc-agents` listed | `d1020db` | DD-9, High | — |
| P-8 | `~/.gemini/config/skills` is read by the CLI, App and IDE | data-env | <https://antigravity.google/docs/skills>, table of roots; CLI part also seen in `agy -p "/skills"` | `d1020db` | DD-8, High | — |
| P-9 | grok runs the project's `.claude/settings.json` `PreToolUse` hook for its edits, with `tool_name` `search_replace` or `write`, and the gate script denies those on `tasks.md` | live-path | Chain: grok edit → `.claude/settings.json`, matcher `Edit\|Write` → alias `search_replace` → script → `*)` branch. `~/.grok/docs/user-guide/10-hooks.md`, *Hook Locations* and *Tool Name Aliases*; script run with each payload: exit 2 | `d1020db` | DD-11, T6 dropped, High | — |
| P-10 | grok loads `.grok/agents/*.md` and prefers it over `.claude/agents` | live-path | Chain: Leader names `akili-<role>` → grok's agent list → `.grok/agents`. `grok inspect --json`: a probe with `model` and `tools` listed with that source path; same name in three folders resolved to `.grok/agents` | `d1020db` | DD-7, High | — |
| P-11 | grok's edit payload names the file under a key in §7.5 step 1, and its text under the keys in the tool table | data-env | UNVERIFIED — confirm at source before relying on it. The hooks page documents `resolvedPath` (daemon route), `path` (Cursor preset) and `file_path` in general text, without naming the default toolset's keys; `14-headless-mode.md` shows `path` for a read; the binary's own strings show `old_string`, `new_string` and `target_file` | — | With an unknown path key the script denies every grok edit in a project with the hook; with unknown text keys, every `tasks.md` edit. High | Owner, live validation item 3 |
| P-12 | The Antigravity IDE still reads `~/.gemini/antigravity/global_workflows` | data-env | UNVERIFIED — confirm at source before relying on it | — | DD-12 could remove the folder later, Low | Owner, live validation item 4 |
| P-13 | These read a tool's skill folder list: install, doctor's presence check, doctor's stale-skill scan, detection of the same tool, detection of Codex, and cleanup | shared-state | `bin/akili.js`: `installTool` (writes each); `doctorTool` (any location counts; the stale scan with `--fix` deletes retired skills unless the root is shared); `isToolInstalled` (any non-empty folder counts; for Codex, any `akili-*` skill in the shared folder counts unless a sibling flagged shared-root has resources); `cleanupLegacyFiles` (deletes retired skills unless the root is shared). `doctor --local` with only Antigravity files plus one skill in `./.agents/skills`: `Auto-detected … antigravity, codex` | `9ace2bd` | §7.4, High | — |
| P-14 | Readers of the host and tool sets are the files in §13.1 | consumer | Searches in §13.1 | `d1020db` | Task scopes, Low | — |
| P-15 | `planWrapper` is called only in `bin/routing.js`; `renderWrapper` also by `test/routing.test.js` | consumer | `grep -rlF planWrapper` and `renderWrapper` over `test bin scripts docs .claude README.md AGENTS.md assets` | `d1020db` | T3 scope, Low | — |
| P-16 | grok enforces `tools: read_file, grep, list_dir` as a read-only limit | data-env | UNVERIFIED — confirm at source before relying on it. Names are from the bundled headless and hooks pages; `grok inspect` loads the file but does not show tools | — | The Reviewer is read-only by instruction, Low | Owner, live validation item 2 |
| P-17 | What grok does with a Claude alias such as `model: opus` | data-env | UNVERIFIED — confirm at source before relying on it | — | §7.6 wording, Low | Owner, live validation item 2 |
| P-18 | grok runs a subagent on the `model:` its `.grok/agents` file names | data-env | UNVERIFIED — confirm at source before relying on it. `16-subagents.md` says an `explore` agent file "that names its own model" keeps it, and that with *Subagent model inheritance* on and only xAI models offered "subagents then always inherit the parent's model"; it does not state what other agent files do | — | FR-7 separation, High | Owner, live validation item 2 |
| P-19 | `grok models` lists the five packaged ids and not `claude-sonnet-5-6` | data-env | `grok models`, signed in through cursor.com. Other accounts may see fewer | `d1020db` | §5.1, Low | — |
| P-20 | grok loads skills from `~/.agents/skills` | data-env | `grok inspect --json`: the `akili-*` skills have that `source.path` | `d1020db` | FR-5 paths, High | — |
| P-21 | Only grok sends a top-level `hookEventName` | data-env | grok: `10-hooks.md`, common fields. Codex: recorded field list in `akili-constitution.md` Step 8F, `hook_event_name` only. Claude Code: <https://code.claude.com/docs/en/hooks>, input `hook_event_name`; the camelCase name appears only in hook output. Cursor: `10-hooks.md`, the list of what "Cursor sends", `hook_event_name` only | `9ace2bd` | §7.5: another host would get grok's stricter path rules, Low | — |

### 13.1 Consumers

Scope of every search: `test bin scripts docs/*.md docs/commands docs/skills .claude README.md AGENTS.md`.

| Pattern | Files |
|---|---|
| `"cursor"` | `bin/akili.js`, `bin/routing.js`, `scripts/ci/install-layout-regression.js`, both registries, the v2.50 fixture, and tests `install-akili-panel`, `model-registry`, `impeccable-vendor`, `open-design`, `routing-io`, `open-design-coverage`, `akili-review-contract-coverage`, `install-grokbot`, `routing-remote-coverage`, `registry-drift`, `routing-rebaseline-coverage`, `routing`, `install-cursor`, `akili-panel-cli-coverage` |
| `/grok/i` | Tests `docs-overview` (forbids the word anywhere in `bin/routing.js`) and `docs-overview-contract` |
| Six install targets: `[Ss]ix (install targets\|targets\|tools\|hosts)`, and by member list `Antigravity.*Cursor`; `CONTRIBUTING.md` added to the scope | `CONTRIBUTING.md`, `AGENTS.md`, `README.md`, `.claude/README.md`, `docs/{README,overview,flow,cli,model-routing}.md`, `docs/commands/{README,akili-constitution,akili-test}.md`, `docs/skills/impeccable.md`, `docs/integrations/openseo.md`; tests `docs-overview` (six target rows), `finops-command`, `impeccable-vendor` and `routing-rebaseline-coverage` (titles only). Also matched, covered by other rows or unrelated: `bin/akili.js`, `bin/routing.js`, the v2.50 fixtures, tests `routing`, `backend-skill-routing-coverage`, `modern-web-guidance`, `open-design-coverage` |
| Packaged `revision` | Tests `model-registry` (content lock), `routing-remote` (literal 2 for its newer file, becomes 3), `registry-source` and `export-model-routing` (relative, no change) |
| `contradict the registry` | `akili-audit.md` |
| `HOST_KEYS` | `bin/routing.js`, `bin/model-registry.js`, `bin/akili.js`; tests `model-routing-contract`, `docs-overview-contract`, `routing` |
| `All five`, `all five`, `five desktop` | `bin/akili.js`, `docs/cli.md`, `docs/overview.md`, `docs/model-routing.md`, `docs/commands/akili-constitution.md`, `akili-constitution.md`; tests `init-pty`, `install-grokbot`, `routing-remote-coverage`. `docs/commands/akili-archive.md` also matches and is unrelated |
| `Codex \| Cursor` (table header) | `bin/routing.js`, `docs/model-routing.md`, `akili-constitution.md`; test `routing` and the v2.50 fixtures |
| `.cursor/agents` | `docs/{cli,model-routing,flow}.md`, `docs/commands/{akili-constitution,akili-execute,akili-test}.md`, the three commands, `AGENTS.md`; tests `routing-io`, `routing`, `routing-remote-coverage`, `routing-rebaseline-coverage` |
| `global_workflows` | `bin/akili.js`, `docs/cli.md`, `scripts/ci/install-layout-regression.js`; tests `finops-suite-b-gaps`, `akili-review-contract-coverage`, `social-marketing-install` |
| `has no Antigravity wrapper`, `no wrapper` | `bin/routing.js`, `docs/{cli,model-routing,flow}.md`, `docs/commands/akili-constitution.md`, `akili-constitution.md`; test `routing`. Also matched, unrelated: `akili-execute.md`, `docs/skills/security-audit.md`, two vendored skill files, test `akili-security-docs` |
| `ALL_TOOLS` | `bin/akili.js`; test `docs-overview` |
| `tasks-gate` | `akili-constitution.md`, `akili-execute.md`, `docs/commands/akili-constitution.md`; test `tasks-gate` |
