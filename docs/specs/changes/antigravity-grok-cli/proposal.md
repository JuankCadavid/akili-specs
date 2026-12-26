# Proposal: Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/antigravity-grok-cli` |
| Slug | `antigravity-grok-cli`, derived from free-text argument and branch name |
| Type | Change |
| Deliverable | software |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Stack (detected), not product code | Test fixtures `test/fixtures/finops/sam/template.yaml` and `test/fixtures/finops/two-sources/cdk/cdk.json` → `aws-serverless`; vendored `dotfiles/.tmux/plugins/tmux-which-key/plugin/pyyaml/pyproject.toml` → no packaged skill |
| Approval Mode | `pre-approved (owner, 2026-12-26)` for the `/akili-specify` gates only, from its Phase 1. Wording: "Now run /akili-specify changes/antigravity-grok-cli and proceed cleanly through the specify artifacts." The proposal gate was `gated` and approved by the owner. `/akili-execute` is not covered |
| Requirement source | Owner brief, 2026-12-26: live validation against v2.53.0 |
| Base | `origin/dev` at `e1df4d3`; `npm test` there: 3589 pass, 0 fail |
| Depends on | none |
| Parallel-safe | no: shares `bin/akili.js`, `bin/routing.js` and the registry with any routing or installer spec |
| Date | 2026-12-26 |

## 2. Intent

A user of Antigravity or the Grok CLI gets the same AKILI setup as on the other hosts: four role wrappers that load, commands they can find, and an install target that `akili doctor` can check.

## 3. Problem / Current Behavior

Checks marked *run* were executed on 2026-12-26 with agy 1.6.4 and grok 2.0.25, in scratch folders.

### 3.1 Antigravity Leader and Reviewer wrappers are missing

| Fact | Evidence |
|---|---|
| With the packaged Neon picks for T1 and T3, only the Implementer and Tester wrappers are planned | *run*: `akili routing --hosts antigravity … --offline --dry-run` prints `Antigravity Leader: no wrapper` and `Antigravity Reviewer: no wrapper` |
| The skip is deliberate | `planWrapper` in `bin/routing.js`, `agy-yaml` case; `docs/model-routing.md`, "A wrapper names `flash` or `pro`, never a model id" |
| **A Neon mapping cannot be added.** agy rejects concrete ids and drops the agent | *run*: `agy plugin validate` with `model: gemini-4-neon-high` prints `Invalid model tier gemini-4-neon-high. The loader skips this agent` |
| agy accepts `inherit`, `flash`, `pro` and `flash_lite` | *run*: same command, `Validation passed` for each. The vendor page lists only the first three (<https://antigravity.google/docs/subagents>) |
| `inherit` is the vendor default: the agent runs on the session's model | Same page, `model` row |
| `pro` runs Helium and `flash` runs Hydrogen | Probed on agy 1.6.3, 2026-12-23 (`docs/model-routing.md`). On 1.6.4: `UNVERIFIED — confirm at source before relying on it` |

### 3.2 Antigravity commands: skills already are the slash commands

| Fact | Evidence |
|---|---|
| agy lists all 15 `akili-*` skills | *run*: `agy -p "/skills"` |
| The CLI turns every skill into `/<skill-name>` unless it sets `disable-slash-command: true` | <https://antigravity.google/docs/skills>, *Slash command conversion* |
| AKILI's installed command skills do not set that flag | *run*: search for the flag in the 15 installed `akili-*/SKILL.md` files of two skill roots, no match |
| "No built-in `/akili-*` commands" was therefore probably the model describing its built-ins, not a discovery failure | Inference. Running one `/akili-*` command end to end on 1.6.4: `UNVERIFIED — confirm at source before relying on it` |
| `.md` workflows are deprecated in favour of skills | agy's bundled `migrate-workflows` skill |
| AKILI writes workflows to three folders, none of them on that skill's scan list (`~/.gemini/config/global_workflows`, `~/.gemini/config/workflows`) | `TOOL_REGISTRY.antigravity` in `bin/akili.js` |
| AKILI writes each skill to three roots. The CLI reads all three, plus `~/.agents/skills`, where AKILI installs for Codex and Cursor. The App does not read two of them | Same registry entry; vendor skills page |
| `docs/cli.md` presents the workflow folder as where commands live and lists one of the three skill roots | `docs/cli.md`, *Antigravity install layout* |

Whether the duplicate copies use up agy's 20,000-token customization budget is `UNVERIFIED — confirm at source before relying on it`.

### 3.3 Grok CLI has no target of its own

| Fact | Evidence |
|---|---|
| `--tool grok` and a `grok` routing host do not exist. `grokbot` is a different product | `--tool` whitelist in `bin/akili.js`; `HOST_KEYS` in `bin/routing.js` |
| grok already loads the `akili-*` skills from `~/.agents/skills` | *run*: `grok inspect --json`, `source.path` |
| grok reads `.grok/agents/` and `.claude/agents/`, not `.cursor/agents/` | *run*: one probe agent in each folder. AKILI's Cursor wrappers therefore do nothing in grok |
| A project with Claude wrappers exposes them to grok, with Claude aliases such as `model: opus` | *run*: the `.claude/agents` probe was listed. How grok resolves `opus`: `UNVERIFIED — confirm at source before relying on it` |
| `.grok/agents/` wins when both folders hold the same name | *run*: `akili-reviewer` in all three folders resolved to `.grok/agents/` |
| **AKILI does not cause the hook load errors.** Of 9 seen, 8 are entries in `~/.cursor/hooks.json` that grok leaves off by default, and 1 is an `async` field in `~/.claude/settings.json`. Every one of those hooks belongs to Orca | *run*: `grok inspect`, then each hook command checked by owner. The brief reported 10 errors; the difference is not explained |
| AKILI writes no Cursor hooks. Its one hook is the opt-in Claude Code `SessionStart` notifier, without `async` | `akili notifications` code in `bin/akili.js` |

### 3.4 Remote registry constraints

| Change to the published JSON | Effect | Evidence (*run* against the live file, revision 1, five hosts) |
|---|---|---|
| Add a `grok` host | v2.53.0 clients accept it and ignore it | `validateRegistry` returns `[]` |
| Add `wrapperModel: "inherit"` | v2.53.0 clients reject the whole file | `must be flash or pro` |
| New CLI with `grok` simply added to `HOST_KEYS` | It rejects today's five-host file | `hosts.grok: must be an object` |

## 4. Proposed Outcome

- `akili routing` on Antigravity, with the packaged roster, writes four wrappers that `agy plugin validate` accepts, and the Reviewer never shares the Implementer's model.
- Antigravity users read one clear rule: commands are skills, typed `/akili-<name>`. IDE users keep the files they have.
- `akili install --tool grok`, `akili doctor --tool grok` and `akili routing --hosts grok` work.
- The new CLI accepts five-host and six-host registries, and v2.53.0 clients keep accepting what AKILI publishes.

## 5. Scope

**A. Antigravity wrappers**
- Fallback in wrapper planning for a pick with no agy tier, with no new `wrapperModel` value in the JSON.
- A report line whenever the wrapper runs a different model than the registry table shows.
- Keep the skip, with its reason, when no fallback keeps Reviewer and Implementer apart.

**B. Antigravity discovery**
- Installer: keep every current path; mark the workflow folders as legacy in code and output.
- Doctor: judge Antigravity by its skill roots; a missing legacy workflow is not a failure for CLI users.
- Docs: real discovery paths per surface (CLI, App, IDE), skill-based invocation, `/skills` and `/skills reload`.

**C. Grok CLI**
- `--tool grok`: skills in `~/.agents/skills`, resources in `~/.grok/akili` (following `$GROK_HOME`), with the target flags, `--local`, `update`, detection and `doctor` behavior that Cursor has.
- `grok` routing host: `.grok/agents/akili-<role>.md`, models confirmed with `grok models`, and a read-only Reviewer through grok's `tools` field once its tool names are confirmed.
- Hooks: AKILI installs none for grok. Docs explain the errors and the user's own switch, `[compat.cursor] hooks = false`. AKILI never edits `~/.grok/config.toml`.

**D. Registry compatibility**
- `grok` is optional in a remote or cached registry; when absent, the packaged `grok` entry is used. The five existing hosts stay required.
- Existing `AGENTS.md` fences and five-host answers files still upgrade without `--force`. The v2.34–2.50 legacy rendering stays fixed at five hosts.
- The packaged revision goes up, and `npm run export:model-routing` produces a valid six-host file.

**E. Tests, `CHANGELOG.md` `[Unreleased]`, docs** (`README.md`, `docs/cli.md`, `docs/model-routing.md`, `docs/overview.md`, `docs/flow.md`), `/akili-constitution` Steps 8C and 8E, `AGENTS.md`.

## 6. Non-Goals

- Publishing the JSON to akili.com.co or changing the hosted MCP service (separate repository).
- Fixing or editing Orca's hooks, or any user hook or config file.
- Removing Antigravity files already installed, or renaming the `cursor` host.
- Any change to Grok Bot (`grokbot`).
- Push, PR, tag, release, publish, `akili update`, or changes to the global install.

## 7. Affected Users, Systems, And Specs

| Area | Affected |
|---|---|
| Users | Antigravity CLI, App and IDE; Grok CLI; anyone running `--tool all` (decision 2) |
| Code | `bin/akili.js`, `bin/routing.js`, `bin/model-registry.js`, `.claude/templates/model-registry.json`, `model-routing.section.md` |
| Tests that pin today's set | `docs-overview-contract.test.js` (asserts no `/grok/i` host), `init-pty.test.js` ("All five"), `model-registry.test.js`, `registry-drift.test.js`, `install-grokbot.test.js` |
| Earlier specs | `antigravity-argon-registry`, `model-routing-2026-12-rebaseline`, `model-routing-remote-sync`, `cursor-install-target`, `grokbot-target` |

## 8. Visual Reference

- Source: None
- Notes: command-line and documentation change, no UI.

## 9. Requirement Delta Preview

### ADDED Requirements
- `grok` install target, doctor checks and routing host.
- A registry without `grok` is valid and is completed from the package.
- Antigravity wrapper fallback, reported to the user.

### MODIFIED Requirements
- An Antigravity pick with no agy tier no longer always skips its role.
- Antigravity docs and doctor put skills first; workflows are legacy.
- The rendered registry table gains a Grok column.

### REMOVED Requirements
- None.

## 10. Approach Options

### Antigravity wrappers

| Option | Leader | Reviewer | Trade-off |
|---|---|---|---|
| 1. `inherit` for both | Session model | Session model | Keeps Neon when the session runs Neon. If the session runs Helium, Reviewer and Implementer are the same model and nothing detects it |
| 2. Tier fallback for both | `pro` | `flash` | Always separate, but the Leader leaves the session's model for no benefit |
| **3. Mixed (recommended)** | `inherit` | `flash`, from the Hydrogen entry already in T3's list | Separation holds whatever the session runs. The Reviewer is Hydrogen, a lower pick than Neon |

### Grok host

| Option | Trade-off |
|---|---|
| 1. Point the `cursor` host at `.grok/agents` | Smallest, but breaks projects whose Cursor apps read `.cursor/agents` |
| **2. Separate `grok` host (recommended)** | One more column and key; needs the compatibility work in D |

### Delivery

One spec, as the brief asks. A and C both edit `bin/routing.js`, so splitting them would not allow parallel work. Suggested task order: D, A, C, B, E.

## 11. Recommended Approach

Mixed Antigravity fallback, separate `grok` host, `grok` optional in remote data, and no removal of Antigravity paths. This is the smallest change that gives four working wrappers without weakening author ≠ auditor or breaking v2.53.0 clients.

## 12. Risks, Dependencies, And Open Questions

### Decisions for the owner

Decided by the owner on 2026-12-26.

| # | Question | Decision |
|---|---|---|
| 1 | Antigravity Reviewer: guaranteed separation on Hydrogen (`flash`), or Neon through `inherit` with separation depending on the session? | Leader `inherit`, Reviewer `flash` (Hydrogen), so the Reviewer differs from the Implementer even when the session runs Helium. Document it clearly |
| 2 | Does `--tool all` include `grok`? | Yes: six desktop tools. It writes `~/.grok/akili` for everyone who uses `all` |
| 3 | Live `agy` prompts during specify? | A couple of short, isolated ones, without modifying `~/.gemini`, `~/.grok`, `~/.claude` or the main checkout |

### Risks

| Risk | Mitigation |
|---|---|
| A new table column makes existing fences look hand-edited | Upgrade tests from real v2.50 and v2.53 output |
| Missed places that list five hosts | Search by member name, count and wording (KZ-changes--archify-diagrams-2) |
| Docs overstate host behavior | Check each claim against its source (KZ-002) |
| Test size underestimated | Budget tests per clause (KZ-bugfix--init-ctrlc-abort-2) |
| `grok` confused with `grokbot` or `cursor`: the `agent` binary starts grok too | One comparison table in `docs/cli.md`; doctor probes `grok` |
| The model list came from a cursor.com sign-in; other Grok accounts may see fewer models | Mark plan-gated models; users choose with `--models` |

### To settle at specify

Outcomes are in `design.md` §13.

- What `pro` and `flash` run on agy 1.6.4, and one real `/akili-*` run. Both use a little of the owner's Antigravity quota.
- grok: tool names for a read-only Reviewer, and how it resolves `model: opus`.

## 13. Success Criteria

1. With the packaged roster, `--hosts antigravity` plans four wrappers; each passes `agy plugin validate`, and the Reviewer's `model` differs from the Implementer's.
2. `install`, `update` and `doctor` pass for `--tool grok` in a temporary home, and `grok inspect` lists the `akili-*` skills and the four `.grok/agents` wrappers.
3. Tests cover the new CLI with five-host and six-host remote and cached files, and the v2.53.0 validator with the exported six-host file.
4. Fences and answers files written by v2.50 and v2.53 upgrade without `--force`.
5. Existing Antigravity installs keep every file, and doctor stays green on them.
6. `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` pass.

## 14. Next Step

```text
/akili-specify changes/antigravity-grok-cli
```
