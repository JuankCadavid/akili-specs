# Requirements: Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/antigravity-grok-cli` |
| Depth | Full: cross-cutting, with upgrade and remote-data compatibility |
| Type | Change |
| Deliverable | software |
| AI Agent | no |
| Approval Mode | `pre-approved (owner, 2026-12-26)`, specify gates only; wording in `proposal.md` |
| Baseline | `npm test` at `e1df4d3`: 3589 tests, 3589 pass, Node 22.23.4 |
| Format source | No `docs/specs/general-setup/` here; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

## 2. Executive Summary

- **Antigravity:** `akili routing` writes all four role wrappers, and the Reviewer never shares the Implementer's model tier. Commands are found as skills, also in a `--local` install, and `akili doctor` checks the folder Antigravity really reads.
- **Grok CLI:** `grok` becomes an install target and a routing host of its own.
- **Compatibility:** registries with five or six hosts both work, and projects written by v2.50 or v2.53 upgrade without `--force`.

Two items were found during specify and were not in the proposal: the `--local` gap (FR-3) and AKILI's own guard hook refusing Grok's edits (FR-10).

## 3. Glossary

| Term | Meaning |
|---|---|
| agy | The Antigravity CLI, 1.6.4 |
| grok | The Grok CLI (Grok Build), 2.0.25. Not Grok Bot (`grokbot`), and not the `cursor` host |
| Wrapper | A host's agent file that loads an AKILI persona and names a model |
| Tier value | What agy accepts in a wrapper's `model:`: `inherit`, `flash` or `pro` |
| Table pick | The model id the `AGENTS.md` registry table shows for a role's tier |
| Fence | The `<!-- akili:section id=model-routing … -->` block in a project's `AGENTS.md` |
| Answers file | `.agents/model-routing.json` |
| Discovery root | The skill folder every Antigravity surface reads: `~/.gemini/config/skills`, or `./.agents/skills` in a workspace |
| Gate script | `akili-tasks-gate.sh`, the opt-in guard that `/akili-constitution` Step 8F writes |

## 4. System Context & Scope

Evidence for current behavior is in `proposal.md` §3 and `design.md` §13. Found since:

| Behavior today | Evidence (run 2026-12-26) |
|---|---|
| agy turns `/akili-resume` into a skill call | `agy -p "/akili-resume …"` in a write-denied sandbox: `expanded_commands` lists `akili-resume`, `type: skill` |
| In a workspace, agy lists skills from `.agents/skills` and not from `.gemini/config/skills` or `.gemini/skills` | One probe skill in each folder, `agy -p "/skills"`: only the `.agents/skills` one is listed |
| `akili install --tool antigravity --local` writes only under `./.gemini` | `baseAntigravity` in `bin/akili.js` |
| The gate script refuses any `tasks.md` edit from a tool named `search_replace` or `write`, grok's names | The shipped script, fed each payload: exit 2, `unrecognized tool`. The same edit named `Edit`: exit 0 |
| `/akili-execute` tells an Antigravity Leader there is no per-agent model binding, so existing wrappers go unused | `.claude/commands/akili-execute.md`, *Delegation mechanism by tool* |

In scope: FR-1 to FR-11. Out of scope: `proposal.md` §6.

## 5. Stakeholders

| Who | Needs |
|---|---|
| Antigravity user (CLI, App, IDE) | Four wrappers, commands that are found, no lost files |
| Grok CLI user | Install, doctor and routing under the right name |
| Existing project, v2.50 or v2.53 | An upgrade that keeps hand edits safe and needs no `--force` |
| v2.53 user with a remote registry | A published file their CLI still accepts |
| Maintainer | Texts, tables and data that agree |

## 6. Functional Requirements

### FR-1: Four Antigravity wrappers

`akili routing` SHALL write Leader, Implementer, Reviewer and Tester wrappers for Antigravity whenever T2 and T3 resolve to different picks and the roster holds a model on a tier value other than the Implementer's.

| Role | `model:` value |
|---|---|
| Leader | `inherit`, for every T1 pick that is a model id |
| Implementer, Tester | The tier value of the T2 pick, as today |
| Reviewer | The tier value of the T3 pick when it has one. Otherwise the first tier value that differs from the Implementer's, looking at the T3 candidates in the roster and then at the rest of the roster |

#### Scenario: Packaged roster

- GIVEN a project that selects every packaged Antigravity model
- WHEN `akili routing` runs
- THEN four wrappers are written: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`
- AND each file has a `model:` value agy accepts
- BUT no wrapper names a model id
- AND the Reviewer's value MUST differ from the Implementer's

#### Scenario: No separate tier

- GIVEN a roster whose T2 and T3 picks differ but which holds no model on another tier value, such as Neon High with Helium Medium
- WHEN `akili routing` runs
- THEN the Reviewer is skipped and the report says why and which model family to add
- AND adding any packaged model of that family makes the Reviewer appear on the next run
- AND the Leader, Implementer and Tester are still written
- BUT it must NOT write a Reviewer with the Implementer's value or with `inherit`

#### Scenario: Hydrogen outside the T3 list

- GIVEN a roster of Neon High, Helium Medium and Hydrogen Medium
- WHEN `akili routing` runs
- THEN four wrappers are written, with the Reviewer on `flash`

#### Scenario: No T2 and T3 split at all

- GIVEN a roster today's rules call unsatisfiable, such as Helium only
- WHEN `akili routing` runs
- THEN the host's wrappers are all skipped with today's report

#### Scenario: Existing files

- GIVEN wrappers already on disk
- WHEN `akili routing` runs without `--force`
- THEN existing files are kept, with today's model-drift note, and only missing ones are written
- AND the Reviewer is compared with the Implementer file that stays on disk

#### Scenario: Remote registry

- GIVEN a published five-host registry with today's Antigravity data and a newer revision than the package
- WHEN it is the registry in use
- THEN the same four wrappers are written
- BUT the registry JSON must NOT need a new `wrapperModel` value

### FR-2: The wrapper model is visible

#### Scenario: Wrapper differs from the table

- GIVEN a wrapper whose model differs from the role's table pick
- WHEN `akili routing` reports
- THEN one line per role names the role, the wrapper value and the table pick
- AND the Leader line says it runs on the session's model, so the session should start on the T1 model
- AND the Reviewer line names the roster model that gave the tier value

#### Scenario: Written guidance

- GIVEN a regenerated `AGENTS.md` fence
- WHEN a person reads its Antigravity paragraph
- THEN it states the Leader and Reviewer rule of FR-1
- BUT it must NOT claim that the wrapper runs the table's Neon model

### FR-3: Antigravity finds AKILI's commands

#### Scenario: Global install

- GIVEN `akili install --tool antigravity`
- WHEN it finishes
- THEN commands and skills are in the discovery root and in every folder v2.53 wrote
- AND the next steps say commands are skills, typed `/akili-<name>`, and that `/skills reload` refreshes a running session
- BUT no file an earlier version installed is removed or moved

#### Scenario: Local install

- GIVEN `akili install --tool antigravity --local`, or `akili init` with the local choice
- WHEN it finishes
- THEN commands and skills are also in `./.agents/skills`
- BUT `./.agents/skills` alone must NOT make a later run detect Antigravity as installed
- AND a local Antigravity install must NOT make a later run detect Codex, Cursor or Grok CLI
- AND retired-skill cleanup must NOT touch that shared folder

#### Scenario: Custom target

- GIVEN `--target` or `--antigravity-target`
- WHEN the install runs, with or without `--local`
- THEN nothing is written outside the given folder, and doctor judges by that folder's `config/skills`

### FR-4: Doctor checks what Antigravity reads

#### Scenario: Only legacy workflows

- GIVEN a command that exists only as a workflow file, or only in a folder that is not the discovery root
- WHEN `akili doctor --tool antigravity` runs
- THEN it reports the command `MISSING` and exits 1
- AND `--fix` restores it
- BUT `--fix` must NOT change a file that already exists

#### Scenario: Missing legacy workflow

- GIVEN every entry in the discovery root and no workflow folder
- WHEN doctor runs
- THEN Antigravity is `HEALTHY`

#### Scenario: Existing v2.53 install

- GIVEN an untouched global v2.53 install
- WHEN the new doctor runs
- THEN nothing is `MISSING`

An existing v2.53 `--local` install reports its entries as `MISSING`, because agy does not find them; `--fix` adds them.

### FR-5: `grok` install target

#### Scenario: Install

- GIVEN `akili install --tool grok`
- WHEN it runs
- THEN commands and skills go to `~/.agents/skills` and resources to `~/.grok/akili`
- AND `$GROK_HOME`, when set and not blank, replaces `~/.grok`
- AND `--grok-target`, `--grok-skills-target`, `--target` and `--local` work as their Cursor counterparts do
- AND `--local` ignores `$GROK_HOME`
- BUT it must NOT write any other file under the Grok home, nor any hook or config file

#### Scenario: Doctor

- GIVEN a `grok` install
- WHEN `akili doctor --tool grok` runs
- THEN it checks commands, skills and resources, supports `--fix`, and has an environment row for the `grok` binary
- AND a missing `grok` binary does not change the exit code

#### Scenario: Unknown tool name

- GIVEN a `--tool` value that is not accepted
- WHEN any command runs
- THEN the error lists both `grok` and `grokbot`

### FR-6: `grok` in `all`, `init` and detection

#### Scenario: All

- GIVEN `--tool all`
- WHEN install, update or doctor runs
- THEN it acts on six tools: Claude Code, OpenCode, Antigravity, Codex, Cursor and Grok CLI
- BUT NOT on Grok Bot

#### Scenario: Init

- GIVEN `akili init`
- WHEN the tool question is shown
- THEN the numbers 1 to 6 keep their meaning, 7 is all six tools and 8 is Grok CLI
- AND an unknown answer still means Claude Code

#### Scenario: Detection

- GIVEN a machine where only one of Codex, Cursor or Grok CLI was installed by AKILI
- WHEN `akili update` or `akili doctor` runs without `--tool`
- THEN only that tool is detected
- AND a v2.53 machine with five tools does not gain `grok` by itself

### FR-7: `grok` routing host

#### Scenario: Wrappers

- GIVEN `akili routing --hosts grok` with the packaged roster
- WHEN it runs
- THEN four files `.grok/agents/akili-<role>.md` are written with ids `grok models` lists
- AND the Reviewer's model differs from the Implementer's
- AND the Reviewer, and no other role, has a `tools:` line with read-only grok tool names
- BUT `claude-sonnet-5-6` must NOT be in the packaged roster, because `grok models` does not list it

#### Scenario: Everywhere a host is accepted

- GIVEN `grok` as a value of `--hosts`, `--models`, `--cli`, `--pin-reason` or `--t3-cross-host`, or in the wizard
- WHEN it is used
- THEN it behaves like the other hosts, and error texts list it
- AND the registry table, author ≠ auditor list, CLI row and `--json` output have a Grok CLI entry
- BUT the `cursor` host keeps its key, files and models

### FR-8: `grok` is optional in outside registries

#### Scenario: Five-host file

- GIVEN a valid remote or cached registry without `grok`
- WHEN it is used
- THEN it is accepted, and the `grok` entry comes from the package

#### Scenario: Six-host file

- GIVEN a valid registry with `grok`
- WHEN it is used
- THEN its `grok` data is used, while file paths and commands still come from the package
- AND an invalid `grok` entry rejects the file with a reason, as for any host

#### Scenario: Other hosts

- GIVEN a registry without one of the five original hosts
- WHEN it is validated
- THEN it is rejected

#### Scenario: Publishing

- GIVEN `npm run export:model-routing`
- WHEN it runs
- THEN it writes a valid six-host file with a revision above 1
- AND `--check` accepts five-host and six-host files
- AND the v2.53.0 CLI accepts the exported file

### FR-9: Existing projects upgrade

#### Scenario: Untouched fence

- GIVEN a project whose fence and answers file were written by the real v2.50.0 or v2.53.0 CLI
- WHEN the new `akili routing --yes` runs without `--force`
- THEN the fence is regenerated with the Grok CLI column and exit code 0
- AND a second run changes nothing
- BUT text outside the fence stays byte-identical

#### Scenario: Hand-edited fence

- GIVEN the same projects with one edited line inside the fence
- WHEN the same command runs
- THEN the fence is refused and stays byte-identical

#### Scenario: Answers without grok

- GIVEN a five-host answers file
- WHEN the new CLI re-runs with it
- THEN the hosts, rosters and mappings it records are kept
- AND `grok` is not selected and shows packaged defaults
- BUT it must NOT write `.grok/` files

### FR-10: AKILI's guard hook works in Grok

grok imports the project's `.claude/settings.json` hooks, so the gate script receives grok's tool names.

#### Scenario: Edit without a new `[x]`

- GIVEN a grok `search_replace` or `write` call on a spec's `tasks.md` that adds no `[x]`
- WHEN the gate script runs
- THEN it allows the call

#### Scenario: New `[x]`

- GIVEN the same tools adding an `[x]`
- WHEN `execution.md` has no `PASS`
- THEN the call is blocked, as for Claude Code
- AND it is allowed once `execution.md` has a `PASS`

#### Scenario: Unreadable payload

- GIVEN a grok call on `tasks.md` whose old or new text the script cannot read
- WHEN the script runs
- THEN it blocks the call
- AND a grok edit whose file path the script cannot find is blocked too, with a message that says so
- AND a path is judged by the file it names, whatever its notation: relative, `.` and `..` parts, doubled or back slashes, `~`, a `file://` URL, a Windows drive, another letter case. Links are not followed
- BUT decisions for Claude Code, Codex and Cursor payloads must NOT change

#### Scenario: No Cursor hook file for Grok

- GIVEN a project that uses the Grok CLI and not a Cursor app
- WHEN Step 8F runs
- THEN it relies on the `.claude/settings.json` entry and writes no `.cursor/hooks.json`
- AND the docs explain the load errors grok shows for Cursor hooks, and the user's switch `[compat.cursor] hooks = false`

### FR-11: Commands and docs say the same thing

#### Scenario: Agent instructions

- GIVEN `/akili-constitution`, `/akili-execute` and `/akili-test`
- WHEN an agent follows them on Antigravity or Grok CLI
- THEN they find the templates, ask about six hosts, and dispatch each role to its named wrapper when that file exists
- AND the hand-written fallback of Step 8C produces the same table columns as the CLI
- AND `/akili-audit` does not report an FR-1 wrapper value as contradicting the registry

#### Scenario: Docs

- GIVEN `README.md`, `docs/`, `AGENTS.md`, CLI help and `CHANGELOG.md`
- WHEN a reader looks for a target, host or path
- THEN no text gives five as the current number of desktop tools or routing hosts, or six as the number of install targets
- AND `docs/cli.md` separates `grok`, `grokbot` and `cursor` in one table, and lists Antigravity's paths per surface
- AND host behavior that was not observed is marked as unverified
- BUT released `CHANGELOG.md` sections, archived specs and the legacy templates must NOT change

## 7. Non-Functional Requirements

| ID | Requirement | Measure |
|---|---|---|
| NFR-1 | Nobody's host configuration is edited | No run writes `~/.grok/config.toml`, hook files or settings; tests compare a scratch home before and after |
| NFR-2 | Same behavior on Linux, macOS and Windows, Node 18 and 22 | The CI matrix; fixtures byte-exact under `test/fixtures/**` |
| NFR-3 | No regression | At least 3589 tests pass; `verify:cli`, `pack:dry-run` and `git diff --check` pass |
| NFR-4 | Tests use no network and no real home | Scratch `HOME`, `USERPROFILE` and `GROK_HOME`; loopback only |

## 8. Defect Classes and Gates

| Class | Gate |
|---|---|
| Wrong wrapper value or missing role | Unit tests per roster; `agy plugin validate` on generated files at closing |
| Reviewer equals Implementer | Unit tests over every subset of the packaged Antigravity roster (12 ids, 4,095 subsets) |
| Upgrade refused, or hand edit lost | Fixtures written by the real v2.50.0 and v2.53.0 CLIs |
| Registry rejected by old or new clients | Five-host and six-host tests; the real v2.53.0 validator at closing |
| Files in the wrong folder | Install and doctor tests in a scratch home |
| Stale "five" text or a missed host list | Contract tests plus a read of every search hit |
| Doc states false host behavior | **No automated check.** Substitute: the Reviewer checks each claim against `design.md` §13 |
| Host behavior differs from its docs at run time | **No automated check here:** the hosts must write to their home folders. Substitute: the owner's live validation, listed in `tasks.md` §5. Accepted risk until then |

## 9. Requirement ID Index

| ID | Name | ID | Name |
|---|---|---|---|
| FR-1 | Four Antigravity wrappers | FR-7 | `grok` routing host |
| FR-2 | Wrapper model is visible | FR-8 | `grok` optional in outside registries |
| FR-3 | Antigravity finds commands | FR-9 | Existing projects upgrade |
| FR-4 | Doctor checks what Antigravity reads | FR-10 | Guard hook works in Grok |
| FR-5 | `grok` install target | FR-11 | Commands and docs agree |
| FR-6 | `grok` in `all`, `init`, detection | NFR-1 to NFR-4 | Config untouched, platforms, no regression, isolated tests |
