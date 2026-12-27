# Test Report: Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/antigravity-grok-cli` |
| Date | 2026-12-26 |
| Status | **PASS with accepted gaps**, no product bug |
| Tester | One Tester, on Opus; the Implementer ran on Sonnet (author ≠ tester) |

## 2. Summary

| Run | Result |
|---|---|
| Full suite with the new file, macOS, Node 22, three shards at once | 3,845 pass, 0 fail, 0 skipped (baseline 3,589) |
| Tester's run: the new file and the 32 changed test files | 1,176 pass, 0 fail |
| `test/antigravity-grok-coverage.test.js` (new) | 8 tests; each went red under at least one mutation in a scratch copy |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` | exit 0 |

The Tester's own status was `FAIL`, for coverage gaps only. The Leader accepts the gaps in section 7 with the evidence given there.

## 3. Unit and integration tests

One `node:test` suite. No frontend and no E2E suite: the product is a CLI and command texts. The new file closes eight gaps or weak spots, among them: a second install over an existing one, links not followed by the gate script, no Cursor hook file for Grok, stale counts in current docs, and the two targets used together.

## 4. Coverage & Traceability

| Requirement | Scenario / clause | Type | Test file :: test name | Result | Gap or note |
|---|---|---|---|---|---|
| FR-1 | Packaged roster: four wrappers, `inherit`/`pro`/`flash`/`pro` | unit + CLI | `routing.test.js` :: FR-1 / FR-2 packaged roster: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`; one line for the Leader, one for the Reviewer<br>`routing-io.test.js` :: antigravity full packaged roster: four wrappers on disk, the two wrapper lines; a second run keeps them | PASS | — |
| FR-1 | Packaged: every `model:` value is one agy accepts | unit | `routing.test.js` :: FR-1: over all 4,095 non-empty packaged rosters no Reviewer shares the Implementer's value, no wrapper names a model id, and the advice works | PASS | Set `inherit`/`flash`/`pro` only; the `agy plugin validate` run is manual (T10) |
| FR-1 | Packaged BUT no wrapper names a model id | unit | `routing.test.js` :: FR-1: over all 4,095 non-empty packaged rosters no Reviewer shares the Implementer's value, no wrapper names a model id, and the advice works | PASS | — |
| FR-1 | Packaged AND Reviewer MUST differ from Implementer | unit | `routing.test.js` :: FR-1: over all 4,095 non-empty packaged rosters no Reviewer shares the Implementer's value, no wrapper names a model id, and the advice works<br>`routing.test.js` :: FR-1 / FR-2 packaged roster: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`; one line for the Leader, one for the Reviewer | PASS | — |
| FR-1 | No separate tier: Reviewer skipped, reason and family named | unit | `routing.test.js` :: FR-1 No separate tier: no roster model on another tier value -> Reviewer skipped naming the value and the family; the other three written | PASS | — |
| FR-1 | No separate tier AND adding any model of that family makes it appear | unit | `routing.test.js` :: FR-1: over all 4,095 non-empty packaged rosters no Reviewer shares the Implementer's value, no wrapper names a model id, and the advice works | PASS | — |
| FR-1 | No separate tier AND the other three are written | unit | `routing.test.js` :: FR-1 No separate tier: no roster model on another tier value -> Reviewer skipped naming the value and the family; the other three written | PASS | — |
| FR-1 | No separate tier BUT must NOT write the Implementer's value or `inherit` | unit | `routing.test.js` :: FR-1 No separate tier: no roster model on another tier value -> Reviewer skipped naming the value and the family; the other three written<br>`routing.test.js` :: FR-1: over all 4,095 non-empty packaged rosters no Reviewer shares the Implementer's value, no wrapper names a model id, and the advice works | PASS | — |
| FR-1 | Hydrogen outside the T3 list: four, Reviewer `flash` | unit | `routing.test.js` :: FR-1 Hydrogen outside the T3 list: Neon High, Helium Medium, Hydrogen Medium -> four wrappers, Reviewer `flash`<br>`antigravity-grok-coverage.test.js` :: FR-3 + FR-5 + FR-7 + NFR-1: local Antigravity and Grok CLI installs, then routing, live together and edit no host configuration | PASS | — |
| FR-1 | No T2/T3 split: all skipped with today's report | unit | `routing.test.js` :: FR-1 No T2 and T3 split: Helium only -> all four skipped with today's token, no wrapper line | PASS | — |
| FR-1 | Existing files kept, drift note, only missing written | unit + CLI | `routing.test.js` :: FR-1 Existing files: kept without --force, only missing written; the Reviewer is compared with the Implementer file on disk<br>`routing-grok.test.js` :: upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file | PASS | — |
| FR-1 | Existing AND Reviewer compared with the Implementer file on disk | unit | `routing.test.js` :: FR-1 Existing files: kept without --force, only missing written; the Reviewer is compared with the Implementer file on disk | PASS | — |
| FR-1 | Remote registry: same four wrappers | integration | `routing-remote.test.js` :: newer five-host remote with today's Antigravity data: four wrappers, Reviewer on another value | PASS | — |
| FR-1 | Remote BUT must NOT need a new `wrapperModel` value | unit | `routing-grok.test.js` :: compatibility: no packaged model carries a `wrapperModel` outside flash\|pro | PASS | — |
| FR-2 | Wrapper differs: one line with role, value, pick | unit + CLI | `routing.test.js` :: FR-1 / FR-2 packaged roster: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`; one line for the Leader, one for the Reviewer | PASS | Design §7.1 gives the Implementer and Tester no line, because their value is the tier of their pick |
| FR-2 | AND Leader line: session model, start on T1 | unit + CLI | `routing.test.js` :: FR-1 / FR-2 packaged roster: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`; one line for the Leader, one for the Reviewer | PASS | — |
| FR-2 | AND Reviewer line names the lending model | unit + CLI | `routing.test.js` :: FR-1 / FR-2 packaged roster: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`; one line for the Leader, one for the Reviewer<br>`routing.test.js` :: FR-1: a user placement on T3 heads the search order | PASS | — |
| FR-2 | Written guidance: rule stated in the fence | unit | `routing.test.js` :: FR-2 Written guidance: the fence states the Leader and Reviewer rule and names no Neon wrapper model | PASS | — |
| FR-2 | Written BUT must NOT claim the Neon model runs | unit | `routing.test.js` :: FR-2 Written guidance: the fence states the Leader and Reviewer rule and names no Neon wrapper model | PASS | — |
| FR-3 | Global: discovery root and every v2.53 folder | integration | `antigravity-discovery.test.js` :: FR-3 global install: every v2.53 folder, the discovery root, and the next steps | PASS | — |
| FR-3 | Global AND next steps text | integration | `antigravity-discovery.test.js` :: FR-3 global install: every v2.53 folder, the discovery root, and the next steps | PASS | — |
| FR-3 | Global BUT no earlier file removed or moved | integration | `antigravity-grok-coverage.test.js` :: FR-3 Global install: over an earlier install, no file is removed, moved or changed | PASS | Was a gap: author tests only used fresh homes |
| FR-3 | Local: also `./.agents/skills` | integration | `antigravity-discovery.test.js` :: FR-3 local install: also writes ./.agents/skills, and says how to use the commands | PASS | — |
| FR-3 | Local through `akili init` | integration | `antigravity-discovery.test.js` :: FR-3 init: the local choice writes ./.agents/skills too | PASS | — |
| FR-3 | Local BUT `./.agents/skills` alone must NOT detect Antigravity | integration | `antigravity-discovery.test.js` :: FR-3 detection: ./.agents/skills alone does not detect Antigravity | PASS | — |
| FR-3 | Local AND must NOT detect Codex, Cursor or Grok CLI | integration | `antigravity-discovery.test.js` :: FR-3 detection: a local Antigravity install<br>`antigravity-grok-coverage.test.js` :: FR-3 + FR-5 + FR-7 + NFR-1: local Antigravity and Grok CLI installs, then routing, live together and edit no host configuration | PASS | — |
| FR-3 | Local AND cleanup must NOT touch the shared folder | integration | `antigravity-discovery.test.js` :: FR-3 retired-skill cleanup and the stale scan never touch ./.agents/skills | PASS | — |
| FR-3 | Custom target: nothing outside, with or without `--local` | integration | `antigravity-discovery.test.js` :: FR-3 custom target: ${label} | PASS | — |
| FR-3 | Custom target AND doctor judges `config/skills` | integration | `antigravity-discovery.test.js` :: FR-3 custom target: ${label} | PASS | — |
| FR-4 | Only a workflow file: MISSING, exit 1 | integration | `antigravity-grok-coverage.test.js` :: FR-4 Only legacy workflows: a command left only as workflow files is MISSING, exit 1; --fix restores it | PASS | Was weak: a skill copy also stayed in the author case |
| FR-4 | Only in another folder: MISSING, exit 1 | integration | `antigravity-discovery.test.js` :: FR-4 only elsewhere: a command or skill absent from config/skills is MISSING; --fix adds, never overwrites<br>`antigravity-discovery.test.js` :: FR-4 v2.53 local install: MISSING, exit 1; --fix adds the shared root and keeps the rest | PASS | — |
| FR-4 | AND `--fix` restores it | integration | `antigravity-discovery.test.js` :: FR-4 only elsewhere: a command or skill absent from config/skills is MISSING; --fix adds, never overwrites<br>`antigravity-grok-coverage.test.js` :: FR-4 Only legacy workflows: a command left only as workflow files is MISSING, exit 1; --fix restores it | PASS | — |
| FR-4 | BUT `--fix` must NOT change an existing file | integration | `antigravity-discovery.test.js` :: FR-4 only elsewhere: a command or skill absent from config/skills is MISSING; --fix adds, never overwrites<br>`antigravity-discovery.test.js` :: FR-4 --fix reports an entry it cannot repair: MISSING, exit 1, nothing overwritten | PASS | — |
| FR-4 | Missing legacy workflow folders: HEALTHY | integration | `antigravity-discovery.test.js` :: FR-4 missing legacy workflow folders: HEALTHY | PASS | — |
| FR-4 | Existing global v2.53 install: nothing MISSING | integration | `antigravity-discovery.test.js` :: FR-4 v2.53 global install: nothing is MISSING | PASS | Weak: the home is written by today's CLI. Checked by hand with the real v2.53.0: Antigravity HEALTHY, missing 0 |
| FR-4 | Existing `--local` v2.53 install: MISSING, `--fix` adds | integration | `antigravity-discovery.test.js` :: FR-4 v2.53 local install: MISSING, exit 1; --fix adds the shared root and keeps the rest | PASS | — |
| FR-5 | Install: `~/.agents/skills` and `~/.grok/akili` | integration | `install-grok.test.js` :: FR-5 install: writes only ~/.agents/skills and ~/.grok/akili | PASS | — |
| FR-5 | AND `$GROK_HOME`, set and not blank | integration | `install-grok.test.js` :: FR-5: $GROK_HOME, set and not blank, replaces ~/.grok<br>`install-grok.test.js` :: FR-5: a blank $GROK_HOME counts as unset | PASS | — |
| FR-5 | AND the target flags and `--local` | integration | `install-grok.test.js` :: FR-5: --grok-target and --grok-skills-target relocate the two roots independently<br>`install-grok.test.js` :: FR-5: --target with --tool grok selects <path>/akili and <path>/skills | PASS | — |
| FR-5 | AND `--local` ignores `$GROK_HOME` | integration | `install-grok.test.js` :: FR-5: --local writes ./.grok/akili and ./.agents/skills and ignores $GROK_HOME | PASS | — |
| FR-5 | BUT must NOT write another file, hook or config | integration | `install-grok.test.js` :: FR-5 install: writes only ~/.agents/skills and ~/.grok/akili<br>`install-grok.test.js` :: NFR-1: install, forced reinstall and doctor --fix leave the Grok home's own files byte-identical<br>`antigravity-grok-coverage.test.js` :: FR-3 + FR-5 + FR-7 + NFR-1: local Antigravity and Grok CLI installs, then routing, live together and edit no host configuration | PASS | — |
| FR-5 | Doctor: checks, `--fix`, environment row | integration | `install-grok.test.js` :: FR-5 doctor: healthy after install; a removed file is MISSING, then --fix restores it<br>`install-grok.test.js` :: FR-5 doctor: a grok binary on PATH reads OK<br>`install-grok.test.js` :: FR-5 doctor on win32: an installed grok.exe (no .cmd shim) reads OK | PASS | — |
| FR-5 | AND a missing binary keeps the exit code | integration | `install-grok.test.js` :: FR-5 doctor: a missing grok binary prints NOT FOUND with both install commands and never changes the exit code | PASS | — |
| FR-5 | Unknown tool: error lists `grok` and `grokbot` | integration | `install-grok.test.js` :: FR-5: the unknown --tool error lists both grok and grokbot; help names the grok flags<br>`antigravity-grok-coverage.test.js` :: FR-5 Unknown tool name: doctor lists both grok and grokbot too | PASS | `install` and `doctor` run; `update` not run |
| FR-6 | All: six tools, install and doctor | integration | `install-grok.test.js` :: FR-6 all: six tools, never Grok Bot, and the verify hint is --tool all | PASS | — |
| FR-6 | All: `update` | integration | `akili-panel-cli-coverage.test.js` :: FR-2 Update: a real `akili update` over an older all-tools install adds the plugin for Claude and for no one else | PARTIAL | PARTIAL: no test asserts that `update --tool all` acts on grok |
| FR-6 | All BUT NOT Grok Bot | integration | `install-grok.test.js` :: FR-6 all: six tools, never Grok Bot, and the verify hint is --tool all | PASS | Install and doctor only |
| FR-6 | Init: 1 to 6 unchanged, 7 all six, 8 Grok CLI | integration | `install-grok.test.js` :: FR-6 init: the menu keeps 1-6, then 7) All six and 8) Grok CLI<br>`install-grok.test.js` :: FR-6 init: answer ${answer} installs | PASS | — |
| FR-6 | Init AND an unknown answer is Claude Code | integration | `install-grok.test.js` :: FR-6 init: answer ${answer} installs | PASS | Case 99 |
| FR-6 | Detection: only the installed one of three | integration | `install-grok.test.js` :: FR-6 detection: a machine where AKILI installed only ${tool} detects only ${tool} | PASS | `doctor` run; `update` shares the detection code |
| FR-6 | Detection AND v2.53 with five tools gains no grok | integration | `install-grok.test.js` :: FR-6 detection: a v2.53 home with five tools does not gain grok | PASS | Also by hand with a home the real v2.53.0 wrote: five detected, no `.grok` |
| FR-7 | Wrappers: four files, ids from `grok models` | CLI | `routing-grok.test.js` :: `akili routing --hosts grok`: four wrapper files, Reviewer on another model, Reviewer alone restricted | PASS | Ids are literals of P-19; not asked from a live grok |
| FR-7 | AND Reviewer model differs from Implementer | CLI | `routing-grok.test.js` :: `akili routing --hosts grok`: four wrapper files, Reviewer on another model, Reviewer alone restricted<br>`antigravity-grok-coverage.test.js` :: FR-3 + FR-5 + FR-7 + NFR-1: local Antigravity and Grok CLI installs, then routing, live together and edit no host configuration | PASS | — |
| FR-7 | AND the Reviewer alone has `tools:` | CLI | `routing-grok.test.js` :: `akili routing --hosts grok`: four wrapper files, Reviewer on another model, Reviewer alone restricted | PASS | — |
| FR-7 | BUT `claude-sonnet-5-6` must NOT be packaged | unit | `routing-grok.test.js` :: packaged registry: the grok entry is design §5.1 | PASS | — |
| FR-7 | Everywhere: flags, wizard, error texts | unit | `routing-grok.test.js` :: every host flag accepts grok, and error texts list it<br>`routing-grok.test.js` :: wizard: grok is the sixth host and behaves like the others<br>`routing-grok.test.js` :: --t3-cross-host grok: the Reviewer is dispatched, and rendering names Grok CLI | PASS | — |
| FR-7 | AND table, author ≠ auditor, CLI row, `--json` | CLI | `routing-grok.test.js` :: `akili routing --hosts grok`: four wrapper files, Reviewer on another model, Reviewer alone restricted | PASS | — |
| FR-7 | BUT `cursor` keeps key, files and models | unit | `routing-grok.test.js` :: cursor keeps its key, files and models | PASS | — |
| FR-8 | Five-host file: accepted, grok from the package | unit + integration | `routing-grok.test.js` :: merge: a five-host file gets the whole packaged grok entry<br>`routing-remote.test.js` :: ${shape}-host file: used from the remote, then from the cache, with grok routed | PASS | — |
| FR-8 | Six-host file: its grok data used, paths from the package | unit + integration | `routing-grok.test.js` :: merge: a six-host file gives grok data, the package gives paths and commands<br>`routing-remote.test.js` :: ${shape}-host file: used from the remote, then from the cache, with grok routed | PASS | — |
| FR-8 | AND an invalid grok entry rejects with a reason | unit | `routing-grok.test.js` :: validate: an invalid grok entry rejects the file (${field} #${i}) | PASS | — |
| FR-8 | Other hosts: a file without one is rejected | unit | `routing-grok.test.js` :: validate: a file without \`${host}\` is rejected | PASS | — |
| FR-8 | Publishing: valid six-host file, revision above 1 | CLI | `export-model-routing.test.js` :: Export: the file holds six hosts, grok included, at a revision above 1<br>`export-model-routing.test.js` :: Export: a valid file with the mechanics, the same revision and updatedAt, no placeholder, removals listed | PASS | — |
| FR-8 | AND `--check` accepts five and six hosts | CLI | `routing-grok.test.js` :: export --check accepts a five-host and a six-host file | PASS | — |
| FR-8 | AND the v2.53.0 CLI accepts the export | manual | — | PASS (by hand) | No automated test (needs the old tag). By hand: the v2.53.0 validator returned no problem, and its `routing` read the file over loopback, `registry: remote · revision 2`, exit 0 |
| FR-9 | Untouched fence: regenerated, Grok column, exit 0 | CLI, real fixtures | `routing-grok.test.js` :: upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file | PASS | — |
| FR-9 | AND a second run changes nothing | CLI, real fixtures | `routing-grok.test.js` :: upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file | PASS | — |
| FR-9 | BUT text outside the fence stays byte-identical | CLI, real fixtures | `routing-grok.test.js` :: upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file | PASS | — |
| FR-9 | Hand-edited fence: refused, byte-identical | CLI, real fixtures | `routing-grok.test.js` :: upgrade (${name}): one edited line inside the fence -> refused; the fence and every file on disk byte-identical | PASS | — |
| FR-9 | Answers without grok: hosts, rosters, mappings kept | CLI, real fixtures | `routing-grok.test.js` :: upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file | PASS | — |
| FR-9 | AND grok not selected, packaged defaults | unit + CLI | `routing-grok.test.js` :: a five-host answers file: grok is not selected, shows packaged defaults, writes no .grok/ file<br>`routing-grok.test.js` :: upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file | PASS | — |
| FR-9 | BUT must NOT write `.grok/` files | CLI, real fixtures | `routing-grok.test.js` :: upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file | PASS | — |
| FR-10 | Edit with no new `[x]`: allowed | script | `tasks-gate.test.js` :: grok ${tool}, ${name}: allow, deny, then allow with PASS<br>`antigravity-grok-coverage.test.js` :: FR-10: the Step 8F entry alone gates a Grok Implementer's edit in a routed project | PASS | — |
| FR-10 | New `[x]` without PASS: blocked | script | `tasks-gate.test.js` :: grok ${tool}, ${name}: allow, deny, then allow with PASS<br>`antigravity-grok-coverage.test.js` :: FR-10: the Step 8F entry alone gates a Grok Implementer's edit in a routed project | PASS | — |
| FR-10 | AND allowed with a PASS | script | `tasks-gate.test.js` :: grok ${tool}, ${name}: allow, deny, then allow with PASS<br>`antigravity-grok-coverage.test.js` :: FR-10: the Step 8F entry alone gates a Grok Implementer's edit in a routed project | PASS | — |
| FR-10 | Unreadable text: blocked | script | `tasks-gate.test.js` :: grok ${tool} without ${missing} is denied<br>`tasks-gate.test.js` :: grok ${tool} without content and contents is denied<br>`tasks-gate.test.js` :: grok truncated input on tasks.md is denied | PASS | — |
| FR-10 | AND no file path: blocked with a message | script | `tasks-gate.test.js` :: grok with no readable path is denied, naming the keys and how to report | PASS | — |
| FR-10 | AND path judged by the file it names, any notation | script | `tasks-gate.test.js` :: grok ${tool}, ${name}: allow, deny, then allow with PASS<br>`tasks-gate.test.js` :: grok path that cannot be found is denied: ${name}<br>`tasks-gate.test.js` :: grok path that folds away from docs/specs is allowed | PASS | — |
| FR-10 | Links are not followed | script | `antigravity-grok-coverage.test.js` :: FR-10: the Step 8F entry alone gates a Grok Implementer's edit in a routed project | PASS | Was a gap |
| FR-10 | BUT Claude Code, Codex and Cursor decisions must NOT change | script | `tasks-gate.test.js` :: existing host, unchanged decision: ${name} | PASS | 29 recorded payloads, each with and without PASS |
| FR-10 | No Cursor hook file: Step 8F writes no `.cursor/hooks.json` | text + script | `antigravity-grok-coverage.test.js` :: FR-10 No Cursor hook file for Grok: Step 8F and the docs say so<br>`antigravity-grok-coverage.test.js` :: FR-10: the Step 8F entry alone gates a Grok Implementer's edit in a routed project | PASS | Was a gap. Proves the wording, and that the one entry is enough; not that an agent obeys |
| FR-10 | AND docs: load errors and `[compat.cursor] hooks = false` | text | `antigravity-grok-coverage.test.js` :: FR-10 No Cursor hook file for Grok: Step 8F and the docs say so | PASS | Was a gap |
| FR-11 | Agent instructions: find the templates | text | `model-routing-contract.test.js` :: Step 8B names the local and global Antigravity template paths<br>`antigravity-grok-coverage.test.js` :: FR-11 Agent instructions: the constitution names Grok CLI's template folders and asks about all six hosts | PASS | Grok part was a gap |
| FR-11 | AND ask about six hosts | text | `antigravity-grok-coverage.test.js` :: FR-11 Agent instructions: the constitution names Grok CLI's template folders and asks about all six hosts | PASS | Was a gap |
| FR-11 | AND dispatch to the named wrapper when it exists | text | `model-routing-contract.test.js` :: /${name} dispatches Antigravity and Grok CLI roles to named wrappers | PARTIAL | PARTIAL: wording only; dispatch needs live hosts |
| FR-11 | AND the Step 8C fallback has the CLI columns | text vs render | `model-routing-contract.test.js` :: Step 8C Fallback table has the columns the CLI renders | PASS | — |
| FR-11 | AND audit does not report FR-1 values | text | `model-routing-contract.test.js` :: /akili-audit accepts the FR-1 Antigravity values and flags the rest | PASS | Wording only |
| FR-11 | Docs: no stale five or six | text | `antigravity-grok-coverage.test.js` :: FR-11 Docs: no current text counts five desktop tools or hosts, or six install targets; the tables are there<br>`docs-overview.test.js` :: (h) Grok Bot is covered by none of init, --tool all or routing wrappers | PASS | Was a gap. Matches known phrasings only |
| FR-11 | AND `docs/cli.md`: names table, paths per surface | text | `antigravity-grok-coverage.test.js` :: FR-11 Docs: no current text counts five desktop tools or hosts, or six install targets; the tables are there | PASS | Was a gap |
| FR-11 | AND unobserved behavior marked unverified | text | `antigravity-grok-coverage.test.js` :: FR-11 Docs: no current text counts five desktop tools or hosts, or six install targets; the tables are there<br>`routing-grok.test.js` :: section template: Cursor and Grok CLI each have their own paragraph | PARTIAL | PARTIAL: App and IDE rows and the fence only; the rest is Reviewer reading |
| FR-11 | BUT released CHANGELOG and archived specs must NOT change | manual | — | PASS (by hand) | No automated test (needs git history). By hand, `6ae9d96` against HEAD: text from `[2.53.0]` down has the same SHA-1; 0 archived files changed |
| FR-11 | BUT legacy templates must NOT change | unit | `routing.test.js` :: FR-2: the frozen legacy files are the bytes of 6fa086b | PASS | — |
| NFR-1 | No host configuration edited | integration | `install-grok.test.js` :: NFR-1: install, forced reinstall and doctor --fix leave the Grok home's own files byte-identical<br>`antigravity-grok-coverage.test.js` :: FR-3 + FR-5 + FR-7 + NFR-1: local Antigravity and Grok CLI installs, then routing, live together and edit no host configuration | PASS | — |
| NFR-2 | Linux, Windows, Node 18 and 22 | CI | — | NOT PROVED HERE | Not run here; needs the CI legs |
| NFR-3 | No regression | suite | — | NOT PROVED HERE | Full suite not re-run here (T10 ran it); 33 files run: 1,176 pass |
| NFR-4 | No network, no real home | review | — | NOT PROVED HERE | By reading the new test files; no automated guard |

## 5. Checks by hand

| Check | Result |
|---|---|
| The v2.53.0 validator and its `routing` command read the exported six-host file | Accepted, `revision 2`, exit 0 |
| Doctor on a global home written by the real v2.53.0 | Antigravity `HEALTHY`, 0 missing; `grok` not detected |
| `agy plugin validate` on the four generated wrappers; then with a model id | Passed; `Invalid model tier` |
| `grok inspect --json` after `install --tool grok` in a scratch home | 15 `akili-*` commands, all from `.agents/skills` |
| `grok inspect --json` in a scratch project | The four `.grok/agents` wrappers |
| Released CHANGELOG sections and archived specs | Unchanged since `6ae9d96` |

## 6. Remediation

None.

## 7. Accepted Gaps

| Gap | Why accepted |
|---|---|
| FR-6: no test asserts that `update --tool all` acts on Grok CLI | The owner's rules for this run forbid `akili update`. By reading: `runUpdate` calls `runInstall`, and `--tool all` returns `ALL_TOOLS`, which holds `grok`; install is tested. A test with the existing stub npm can be added later |
| FR-11: dispatch to named wrappers is tested as text only | Needs live hosts: `tasks.md` §5, item 2 |
| FR-11: not every "unverified" mark has a test | The Reviewer checked each claim against the ledger |
| NFR-2: Windows, Linux and Node 18 | CI legs, after a push |
| NFR-4: no automated guard | Read in the new test files; scratch homes and offline mode |
