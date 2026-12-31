# CLI Reference

The `akili` CLI installs the AKILI command prompts, skills, and helper resources into Claude Code, OpenCode, Google Antigravity, OpenAI Codex CLI, Cursor, Grok CLI, Grok Bot, or multiple tools.

## Prerequisites

Two layers: the **CLI** (installing/updating the package) and the **methodology** (running AKILI commands inside a host tool). Each dependency states which layer needs it and what happens without it.

**Required:**

| Dependency | Needed by | Without it |
|---|---|---|
| Node.js ≥ 18 | CLI | `akili install/update/doctor` cannot run (`engines` enforced) |
| `npm` or `pnpm` | CLI | No install/update path; the CLI probes both to detect how it was installed |
| Git | Methodology | Commits per task, worktree concurrency, HALT rollback, the tasks.md evidence gate, and `/akili-archive` all assume a git repo — the methodology is not designed for untracked folders |
| A host tool: Claude Code, OpenCode, Google Antigravity, OpenAI Codex CLI, Cursor, Grok CLI, and/or Grok Bot | Methodology | Commands and skills are markdown loaded by the host; without one there is nothing to execute them |

**Recommended (degrades gracefully):**

| Dependency | Used by | Without it |
|---|---|---|
| [CodeGraph](https://www.npmjs.com/package/@colbymchenry/codegraph) (`npm i -g @colbymchenry/codegraph`, then `codegraph init -i` per project) | `/akili-constitution` discovery scans, `/akili-audit` drift detection, `/akili-execute`/`/akili-test` worker briefs | Commands fall back to `Glob`/`Grep`; reports flag the lower-confidence scan explicitly |
| GitHub CLI (`gh`) | PR strategy in `/akili-execute` delivery, external-PR review flows | Manual PR creation/review in the browser |

**Conditional (only for specific features):**

| Dependency | Feature | Notes |
|---|---|---|
| Python 3 + `google-auth` + `google-api-python-client` | `/akili-seo` domain verification (`scripts/gsc_verify.py`) | Plus a Google service-account key; the rest of `/akili-seo` runs without Python (setup steps below) |
| Git for Windows (git-bash) | Step 8F guardrail hook on Windows | The hook runs via `bash`; Claude Code on Windows already requires git-bash, so this is normally already present. Codex's own Windows git-bash dependency is unconfirmed — name it explicitly for Windows Codex users |
| Archify skill (`npx skills add tt-a1i/archify`) | Interactive HTML views of diagram slots (optional) | Your own install; without it, diagrams stay Mermaid (see [Diagram Design](skills/diagram-design.md)) |
| Environment-provided skills (`orchestration`, `playwright-cli`, `hyperframes`, `modern-web-guidance`) | Skill Map rows that reference them | Per-developer installs; every command still runs without them, except that a spec whose `Deliverable` selects one (`Deliverable: video` and `hyperframes`, through `video-production`) stops at that skill's availability gate. A route or typed-mode selector never stops: a web UI task's `platform mwg` route or `/akili-audit modern-web` (Modern Web Guidance by Google Chrome, Apache-2.0; needs Node 22 or newer and your consent) continues without it and reports `not run` (see `docs/skills/governance.md` and [`impeccable-bridge`](skills/impeccable-bridge.md#modern-web-guidance-environment-provided)) |

`akili doctor` checks the recommended tooling and reports it under *Environment* without failing the health check. Cross-platform installs (Linux/macOS/Windows) are exercised by the CI workflow on every pull request and on every push to `dev` and `master`.

```bash
npm install -g @colbymchenry/codegraph
# then, inside each project you want indexed:
codegraph init -i
```

`akili doctor` checks for the CLI and reports it under *Environment* without failing the health check.

### `/akili-seo` Setup

Dependencies bundled with this repo: `scripts/gsc_verify.py` (Site Verification API helper, because the `gsc` MCP only wraps Search Console, not Site Verification) and `.mcp.json.example` (reference MCP server entries: `gsc` for `@mikusnuz/gsc-mcp`, the two AWS cost servers `aws-pricing` and `billing-cost-management`, and the [`akili-methodology` endpoint](model-routing.md#methodology-mcp-endpoint)).

Setup once per environment:

1. Enable **Site Verification API** and **Search Console API** in your Google Cloud project.
2. Create a service account, download its JSON key, store outside the repo.
3. Install Python deps: `pip install google-auth google-api-python-client`.
4. Copy the `gsc` block from `.mcp.json.example` into your global `~/.claude.json` (or a project `.mcp.json`) and set `GSC_SERVICE_ACCOUNT_KEY_PATH` to the absolute path of the key.

## Install

### Interactive Mode (Recommended)

Run the `init` command to launch an interactive wizard. It will guide you through selecting the target tools and choosing between global or local installation:

```bash
npx akili-specs init
# or, if installed globally
akili init
```

Ctrl-C at either question exits with code 130; nothing is installed.
With no input (stdin at end-of-input), `init` also exits 130; nothing is installed.

The tool prompt lists `1) Claude Code`, `2) OpenCode`, `3) Google Antigravity`, `4) OpenAI Codex CLI`,
`5) Cursor`, `6) Both (Claude Code + OpenCode)`, `7) All six` and `8) Grok CLI` (`7` is the six desktop tools; `init` does not offer Grok Bot — run `akili install --tool grokbot` on the box, see [Grok Bot](#grok-bot---tool-grokbot)). Inputs `5` and `6` changed
meaning from v2.31.0 — `5` used to mean Both and `6` used to mean All four; Both is now `6` and
All (now six tools) is `7`. Inputs `1` to `6` kept that meaning when Grok CLI arrived as `8`. Choosing local for Codex maps to `./.agents/skills` (commands and
skills) plus `./.codex/akili` (resources); choosing local for Cursor maps to `./.agents/skills`
(commands and skills) plus `./.cursor/akili` (resources); choosing local for Grok CLI maps to `./.agents/skills` plus
`./.grok/akili`; choosing local for Antigravity adds `./.agents/skills` to `./.gemini`.

### Manual Installation

Run directly from npm:

```bash
npx akili-specs install --tool claude
npx akili-specs install --tool opencode
npx akili-specs install --tool antigravity
npx akili-specs install --tool codex
npx akili-specs install --tool cursor
npx akili-specs install --tool grok
npx akili-specs install --tool grokbot   # on the Grok Bot box only; see Grok Bot below
npx akili-specs install --tool both
npx akili-specs install --tool all
```

When `--tool` is omitted, `install`, `update`, and `doctor` **auto-detect already-installed
targets** on disk (`~/.claude`, `~/.config/opencode`, `~/.gemini`, and — for Codex, Cursor and Grok CLI — a
non-empty `akili` resources directory under `$CODEX_HOME` (default `~/.codex`) / `$CURSOR_CONFIG_DIR`
(default `~/.cursor`) / `$GROK_HOME` (default `~/.grok`), or, for Codex only, an `akili-<cmd>/SKILL.md` command skill under
`~/.agents/skills`) and act on all of them — so a bare `akili update` refreshes every installed
tool, not just Claude. Grok Bot is detected by a non-empty `akili` resources directory at its
resolved resources root only (see [Grok Bot](#grok-bot---tool-grokbot)); a workflows folder alone never counts. A populated `~/.agents/skills` alone is **not** evidence of either a Codex or
a Cursor or Grok CLI install: that root is shared with other tools honoring the Agent Skills standard, so
the tenants are evidenced by different signals — among installs that wrote resources, no tool misreads another's. **Cursor and Grok CLI detect by their own resources root
only** — a command skill in the shared root never counts for them. **Codex** detects by its own
resources root, **or** by a command skill in the shared root, but only while no sibling tenant
writing to the same shared root has files of its own (resources; for a local Antigravity also its command
folders) — so a Cursor-only or Grok-CLI-only install that wrote resources is not misread as a Codex install, though a Codex
`--skills-only` install sitting beside such a sibling is not auto-detected this way (`--tool codex` still
works explicitly). A `--commands-only` Cursor or Grok CLI install writes no resources, so it is **auto-detected
as Codex** and a bare `update` acts on Codex; pass `--tool cursor` or `--tool grok`. A
first-time run with nothing installed defaults to Claude. An explicit `--tool <name>` always wins:

```bash
npx akili-specs install
```

Use a persistent global install if preferred:

```bash
npm install -g akili-specs
akili install --tool all
```

pnpm works everywhere npm does: `pnpm dlx akili-specs …` for one-off runs (the package lives on the npm registry, which pnpm consumes directly — no extra setup), `pnpm add -g akili-specs` for a global install (after a one-time `pnpm setup` so `PNPM_HOME` is on your `PATH`).

To install directly into the local project workspace instead of globally, use the `--local` flag:

```bash
akili install --tool both --local
```

### Confirm Commands Are Available

In your tool of choice, confirm AKILI commands are available (as slash commands, workflows, or — on Codex — skills invoked with `$`, e.g. `$akili-constitution`; on Antigravity and Grok CLI, skills typed `/akili-<name>` (see what was observed for [Antigravity](#invocation-and-reload) and [Grok CLI](#grok-cli---tool-grok)); on Cursor, skills invoked with `/`, e.g. `/akili-constitution` — `Last verified: 2026-10-01`, <https://cursor.com/docs/context/skills>: "Skills can also be manually invoked by typing / in Agent chat"):

```text
/akili-constitution
/akili-propose
/akili-specify
/akili-execute
/akili-test
/akili-validate
/akili-archive
/akili-seo
```

Then start a project with:

```text
/akili-constitution
```

Or, if the project already has a strong baseline:

```text
/akili-propose add-my-feature
```

### Local Checkout Install

If you are installing from this repository before publishing to npm, run:

```bash
node bin/akili.js install
node bin/akili.js install --tool opencode
node bin/akili.js install --tool both
```

Verify local checkout install:

```bash
node bin/akili.js doctor --tool both
```

### Manual Install

This is the copy-files route, distinct from the `npx` flag install in [Manual Installation](#manual-installation). If you do not want to use the CLI, copy the repository `.claude/commands` and `.claude/skills` folders into your tool configuration location.

Typical global install target:

- `~/.claude/commands/`
- `~/.claude/skills/`

Typical OpenCode global install target:

- `~/.config/opencode/commands/`
- `~/.config/opencode/skills/`

Example:

```bash
cp -R .claude/commands/* ~/.claude/commands/
cp -R .claude/skills/* ~/.claude/skills/
```

Manual OpenCode example:

```bash
mkdir -p ~/.config/opencode/commands ~/.config/opencode/skills
cp -R .claude/commands/* ~/.config/opencode/commands/
cp -R .claude/skills/* ~/.config/opencode/skills/
```

## Commands

| Command | Purpose |
|---|---|
| `akili init` | Interactive setup wizard for installation |
| `akili install` | Install commands, skills, and helper resources |
| `akili update` | Update the package to the latest version (via the package manager that owns the install — npm or pnpm), reinstall files, and print a changelog summary of what changed |
| `akili list` | List packaged commands, skills, and helper resources |
| `akili doctor` | Check whether expected files are installed |
| `akili routing` | Configure a project's model routing: writes the fenced `## Model Routing` section of `AGENTS.md`, the Step 8E agent wrappers, and `.agents/model-routing.json` from one set of answers (interactive wizard, or flags for a non-interactive run). See [Routing](#routing-akili-routing) |
| `akili check-update` | Print one line if a newer version is published to npm; silent + exit 0 when current with `--quiet` (built for session hooks). Registry checks are cached for 24h in `~/.akili-specs-update.json` |
| `akili notifications enable\|disable\|status` | **Opt-in** update announcements where users actually work: `enable` registers a `SessionStart` hook (`akili check-update --quiet`) in Claude Code's `~/.claude/settings.json` (respects `--claude-target`), so new versions are surfaced at session start. `disable` removes exactly that hook and leaves every other setting untouched; `status` reports the hook state and the last registry check. If `settings.json` is not valid JSON the command aborts without writing. Claude Code only for now |
| `akili help` | Show help |

Every command closes with a clear end-of-run summary:

- **`install`** — an **Install Summary** with per-tool `installed | overwritten | skipped` counts (a skip count reads `skipped N (identical I, differs D)`; each skip line reads `skip existing <path> (identical)` or `(differs: <names>)`; plus legacy cleanup), target paths, totals for multi-tool installs, a dry-run banner when `--dry-run` is used, and contextual next steps (when D > 0 a hint naming `akili update` or `akili install --force` with the same `--tool`, `--local` and `--target` flags; when D = 0 "already match"; OpenCode restart; `akili doctor` verification). A non-`--local` run whose printed roots lie under the home directory also prints a `Home: <dir>` line. Legacy cleanup removes artifacts from older versions on every run: `sdd-*` command files, the `sdd-jc` resources directory, and skill directories that were removed from the package (e.g. the 8 `gsap-*` skills replaced by `gsap-animation`); `akili doctor` reports still-present legacy skills as `STALE` and `--fix` deletes them. A retired skill that a newer package replaced prints `deleted retired skill <dir> (replaced by <replacement>)` on install and update, and `STALE <name> (retired, replaced by <replacement> — run with --fix or akili update to remove)` then `REMOVED <name> (retired, replaced by <replacement>)` on `doctor` / `--fix`. An entry that `npx @nestjs/skills` installed (it carries a `.nestjs-skills` marker) prints `skip foreign <path> (installed by npx @nestjs/skills)` and is never overwritten or deleted.
- **`doctor`** — a **Doctor Summary** with a per-tool `HEALTHY | REPAIRED | INCOMPLETE` status, `ok | missing | fixed` counts, and repair suggestions (`--fix` or `akili update`). `DIFFERS` marks a present entry whose content differs from the package: a warning, shown as `differs N` in the row only when N > 0, with a hint naming `akili update`. It never changes the exit code or status, and `--fix` never overwrites it. With `--local`, the suggested `doctor` commands carry `--local`. `doctor --fix` replaces a dangling skill, command or plugin folder link with the packaged folder. On a tool without an ownership record (every tool except Grok Bot), an `impeccable/` without `UPSTREAM.md` is not compared. The `akili-panel` plugin row appears for Claude only, as `OK`, `DIFFERS`, `MISSING` (`--fix` restores it) or `BLOCKED` (the folder holds a `SKILL.md`); on every other tool a copy of it reads `LEAKED`, and `install` or `--fix` removes it (an invalid Grok Bot ownership record blocks the removal).
- **`update`** — an **Update Summary** with the version change (`before → after`), install type, and the verification command, after the changelog of what changed.
- **`list`** — the commands, skills, a `Plugins:` block (Claude Code plugin entries such as `akili-panel`, which are not skills), and resources, then a totals line: commands, skills, plugins, resources, and the package version.

## Options

| Option | Applies To | Purpose |
|---|---|---|
| *(no `--tool`)* | install, update, doctor | **Auto-detect installed targets** and act on all of them; default to Claude when none found |
| `--tool claude` | install, update, doctor | Target Claude Code config |
| `--tool opencode` | install, update, doctor | Target OpenCode config |
| `--tool antigravity` | install, update, doctor | Target Google Antigravity config |
| `--tool codex` | install, update, doctor | Target OpenAI Codex CLI config |
| `--tool cursor` | install, update, doctor | Target Cursor config |
| `--tool grok` | install, update, doctor | Target the Grok CLI (see [Grok CLI](#grok-cli---tool-grok)) |
| `--tool both` | install, update, doctor | Target Claude and OpenCode |
| `--tool grokbot` | install, update, doctor | Target Grok Bot (run on the box; see [Grok Bot](#grok-bot---tool-grokbot)) |
| `--tool all` | install, update, doctor | Target Claude, OpenCode, Antigravity, Codex, Cursor, and Grok CLI — the six desktop tools; **never** Grok Bot |
| `--target <path>` | single-tool install/update/doctor | Override the selected tool target directory. For `--tool codex`, `cursor` or `grok` this selects a **single-root sandbox layout** — resources at `<path>/akili` and skills at `<path>/skills`, both under the one path — instead of the split default (`~/.codex/akili`, `~/.cursor/akili` or `~/.grok/akili`, plus `~/.agents/skills`). For `--tool grokbot` it selects `<path>/workflows` (commands and skills) and `<path>/akili` (resources). **Unverified:** whether Codex still reads `~/.codex/skills` as a legacy root (so `--target ~/.codex` would also produce a working legacy-style install) — the pinned skills page (`Last verified: 2026-09-16`, <https://learn.chatgpt.com/docs/build-skills>) documents only the `~/.agents/skills` Agent Skills root and does not state a legacy `~/.codex/skills` location; confirmed or retracted by the Codex install spec's live-validation task |
| `--claude-target <path>` | multiple tools | Override Claude target directory |
| `--opencode-target <path>` | multiple tools | Override OpenCode target directory |
| `--antigravity-target <path>` | multiple tools | Override Antigravity target directory |
| `--codex-target <path>` | multiple tools | Override the Codex config home (resources land at `<path>/akili`); does not move the skills root |
| `--codex-skills-target <path>` | multiple tools | Override the Codex skills root independently of `--codex-target` |
| `--cursor-target <path>` | multiple tools | Override the Cursor config home (resources land at `<path>/akili`); does not move the skills root |
| `--cursor-skills-target <path>` | multiple tools | Override the Cursor skills root independently of `--cursor-target` |
| `--grok-target <path>` | multiple tools | Override the Grok CLI home (resources land at `<path>/akili`). Default: `$GROK_HOME` if set and not blank, else `~/.grok` |
| `--grok-skills-target <path>` | multiple tools | Override the Grok CLI skills root. Default: `~/.agents/skills` |
| `--grokbot-target <path>` | multiple tools | Override the Grok Bot workflows root (commands and skills); resources follow at `<path>/../akili` unless overridden. Default: `$AKILI_GROKBOT_TARGET`, else `/home/box/agent-data/workflows` |
| `--grokbot-resources-target <path>` | multiple tools | Override the Grok Bot resources root independently of the workflows root |
| `--local`, `-l` | install, update, doctor | Target the current project directory (e.g., `./.claude`, or `./.agents/skills` + `./.codex/akili` for Codex, or `./.agents/skills` + `./.cursor/akili` for Cursor, or `./.agents/skills` + `./.grok/akili` for Grok CLI, or `./.gemini` + `./.agents/skills` for Antigravity, or `./.grokbot/workflows` + `./.grokbot/akili` for Grok Bot) instead of the global home directory |
| `--force` | install | Overwrite existing files. `update` always overwrites, with or without it |
| `--dry-run` | install, update | Show planned writes without writing files. With `update`, the package is not updated: the command a real run would use is printed, the file preview comes from the running version (the new one may differ) and the startup version check is skipped. Detection still runs `npm list` / `pnpm list` |
| `--commands-only` | install, update, doctor | Only install or check commands (on Codex, Cursor, Grok CLI, and Grok Bot, the 15 command skills — no `commands/` directory is ever written for any of them, in any mode) |
| `--skills-only` | install, update, doctor | Only install or check skills |
| `--fix` | doctor | Automatically repair and copy missing files |
| `--hosts <a,b>` | routing | Hosts to configure: `claude`, `opencode`, `antigravity`, `codex`, `cursor`, `grok` |
| `--models <host>=<id>[@T<n>[+T<m>]],...` | routing | Models for one host, replacing its whole recorded roster (repeatable; last per host wins) |
| `--cli <host>=<binary>` | routing | Confirmed CLI invocation for a host (repeatable) |
| `--wrappers yes\|no` | routing | Write native agent wrappers (Step 8E); `--yes` without it means `yes` |
| `--t3-cross-host <host>=<other>` | routing | Dispatch a host's Reviewer (T3) to another host (repeatable) |
| `--antigravity-tools <a,b>` | routing | Confirmed Antigravity tool names for the Reviewer restriction |
| `--opencode-agent-dir <path>` | routing | OpenCode wrapper directory. Default: `.opencode/agent` |
| `--pin-reason <host>=<id>=<text>` | routing | Recorded reason for a dated model id (repeatable) |
| `--yes` | routing | Accept the derived mapping without the confirm prompt |
| `--adopt` | routing | Adopt an unfenced `## Model Routing` section without asking |
| `--json` | routing | Print the plan result as JSON on stdout (nothing else) |
| `--project <path>` | routing | Project directory. Default: current directory |
| `--registry-url <url>` | routing | Model registry to fetch instead of the default ([Which registry a run uses](#which-registry-a-run-uses)) |
| `--offline` | routing | Use the packaged registry only: no network request and no registry cache |
| `--no-remote` | routing | The same switch as `--offline` |
| `--force` / `--dry-run` | routing | Overwrite wrappers and a hand-edited fence / print the plan only |

`--commands-only` and `--skills-only` are mutually exclusive.

## Install Targets

| Target | Use When |
|---|---|
| Claude | You use Claude Code slash commands and Claude skills. Only this target also receives the `akili-panel` plugin ([page](plugins/akili-panel.md)) |
| OpenCode | You use OpenCode commands and skills |
| Antigravity | You use Google Antigravity (CLI, App or IDE); see [Antigravity](#antigravity---tool-antigravity) |
| Codex | You use OpenAI Codex CLI and its Agent Skills |
| Cursor | You use Cursor (IDE agent) and its Agent Skills |
| Grok CLI | You use the `grok` command; see [Grok CLI](#grok-cli---tool-grok) |
| Both | You switch between Claude Code and OpenCode |
| Grok Bot | You run the AKILI CLI on the Grok Bot box (see [Grok Bot](#grok-bot---tool-grokbot)) |
| All | You use Claude, OpenCode, Google Antigravity, Codex, Cursor, and Grok CLI — the six desktop-tool paths, **not** Grok Bot, which you select explicitly with `--tool grokbot` |

Default targets:

```text
Claude:      ~/.claude
OpenCode:    ~/.config/opencode
Antigravity: ~/.gemini
Codex:       $CODEX_HOME if set, else ~/.codex (resources) + ~/.agents/skills (commands and skills)
Cursor:      $CURSOR_CONFIG_DIR if set, else ~/.cursor (resources) + ~/.agents/skills (commands and skills)
Grok CLI:    $GROK_HOME if set, else ~/.grok (resources) + ~/.agents/skills (commands and skills)
Grok Bot:    $AKILI_GROKBOT_TARGET if set, else /home/box/agent-data/workflows (commands and skills) + <parent of that>/akili (resources) — on the box; see Grok Bot below
```

Claude install layout:

```text
~/.claude/commands/
~/.claude/skills/
~/.claude/akili/scripts/
~/.claude/akili/templates/      (leader.md, implementer.md, reviewer.md, tester.md — used by /akili-constitution to scaffold project .agents/)
~/.claude/akili/.mcp.json.example
```

OpenCode install layout:

```text
~/.config/opencode/commands/
~/.config/opencode/skills/
~/.config/opencode/akili/scripts/
~/.config/opencode/akili/templates/
~/.config/opencode/akili/.mcp.json.example
```

OpenCode loads global command markdown files from `~/.config/opencode/commands/` and skills from `~/.config/opencode/skills/`. Restart OpenCode after install or update so it loads the new files.

Antigravity install layout:

```text
~/.gemini/config/skills/                 (commands as skills, and skills: what Antigravity reads)
~/.gemini/antigravity/global_workflows/  (commands, legacy workflow folder)
~/.gemini/config/akili/scripts/         (scripts mapped as config resources)
~/.gemini/config/akili/templates/       (multi-agent harness templates: leader, implementer, reviewer, tester)
~/.gemini/config/akili/.mcp.json.example
```

The other folders the install writes are listed under [Antigravity](#antigravity---tool-antigravity).

Codex install layout (global; `--local` maps both roots under `./`):

```text
~/.agents/skills/                 (Agent Skills root, shared with other tools honoring the standard)
  akili-archive/SKILL.md … akili-validate/SKILL.md   (the 15 commands, installed as skills — never a commands/ dir)
  tdd/SKILL.md, kaizen/SKILL.md, …                    (the 46 packaged skills, with their references/ trees)
~/.codex/akili/                   (resources root)
  scripts/
  templates/                      (leader, implementer, reviewer, tester personas)
  .mcp.json.example
```

Cursor install layout (global; `--local` maps both roots under `./`):

```text
~/.agents/skills/                 (Agent Skills root, shared with Codex and other tools honoring the standard)
  akili-archive/SKILL.md … akili-validate/SKILL.md   (the 15 commands, installed as skills — never a commands/ dir)
  tdd/SKILL.md, kaizen/SKILL.md, …                    (the 46 packaged skills, with their references/ trees)
$CURSOR_CONFIG_DIR/akili/ (or ~/.cursor/akili/)  (resources root)
  scripts/
  templates/                      (leader, implementer, reviewer, tester personas)
  .mcp.json.example
```

Grok CLI install layout (global; `--local` maps both roots under `./`):

```text
~/.agents/skills/                 (the same shared Agent Skills root)
  akili-archive/SKILL.md … akili-validate/SKILL.md   (the 15 commands, installed as skills)
  tdd/SKILL.md, kaizen/SKILL.md, …                    (the packaged skills, as for Codex)
$GROK_HOME/akili/ (or ~/.grok/akili/)  (resources root)
  scripts/
  templates/                      (leader, implementer, reviewer, tester personas)
  .mcp.json.example
```

Codex, Cursor and Grok CLI are the targets whose skills live only in a root shared with other tools, outside their own config home (a `--local` Antigravity install also writes there; Grok Bot has no config home, and its two roots are below): each
tool's skills root (`~/.agents/skills`, or `./.agents/skills` under `--local` — shared between
them) and its own resources root (`~/.codex/akili`, `~/.cursor/akili` or `~/.grok/akili`, or the `--local`
equivalents) move independently via `--codex-skills-target`/`--codex-target`,
`--cursor-skills-target`/`--cursor-target` and `--grok-skills-target`/`--grok-target`. Project-level artifacts written later by
`/akili-constitution` (`.codex/agents/akili-*.toml`, `.codex/hooks.json`, `.cursor/agents/akili-*.md`,
`.cursor/hooks.json`, `.grok/agents/akili-*.md`) are not part of the CLI install and are documented in the
[Command Reference](commands/akili-constitution.md).

Restart Claude Code, OpenCode, Google Antigravity, Codex, Cursor, Grok CLI, or Grok Bot (or open a new chat) after
install/update so running sessions load new commands and skills.

## Shared and compatibility skill roots (Codex, Cursor, Grok CLI, Claude Code)

Codex, Cursor and Grok CLI write their 15 command skills and 46 packaged skills into one shared root,
`~/.agents/skills` (or `./.agents/skills` under `--local`) — `--tool all` writes it once; a second
install from any of them sees it already populated and skips. Because these tenants write into the
same root, detecting *which* of them is installed cannot key on that root alone — see design DD-2
(summarized above, under *Manual Installation*): Cursor is evidenced only by its own resources
root; Codex is evidenced by its own resources root, or by the shared root's command skills when no
sibling tenant's resources root is populated. Separately from that shared root,
Cursor also reads `~/.claude/skills` and `~/.codex/skills` for compatibility ("For compatibility,
Cursor also loads skills from Claude and Codex directories", <https://cursor.com/docs/context/skills>,
`Last verified: 2026-10-01`), so a Claude Code user who also uses Cursor may see an AKILI skill
installed to both `~/.claude/skills` and `~/.agents/skills` show up twice in Cursor's `/` picker;
observed live 2026-10-01 (Cursor CLI, cursor-agent 2026.09.28–2026.10.01): a skill present in both roots is
listed **once**, from `~/.claude/skills` (one observation, this host — read as: the compatibility
root wins); the IDE picker was not observed.

## Antigravity (`--tool antigravity`)

**Commands are skills, typed `/akili-<name>`** (see [what was observed](#invocation-and-reload)). `--tool antigravity` keeps writing every folder earlier releases wrote and removes or moves none of their files.

```bash
akili install --tool antigravity           # ~/.gemini
akili install --tool antigravity --local   # ./.gemini and ./.agents/skills
akili doctor --tool antigravity            # add --local for a project install
```

### Invocation and reload

| Claim | Basis |
|---|---|
| The CLI expands `/akili-<name>` to a call of the `akili-<name>` skill | Observed 2026-12-26, agy 1.6.4, with `agy -p "/akili-resume …"` |
| A full command run; typing it in the App or the IDE | Vendor documentation (<https://antigravity.google/docs/skills>); not run by AKILI |
| `/skills reload` refreshes a running session | Vendor documentation (<https://antigravity.google/docs/cli-reference>); not run by AKILI |

### Paths per surface

| Surface | Global install | Project (`--local`) install | Observed by AKILI |
|---|---|---|---|
| CLI (`agy`) | `~/.gemini/config/skills` | `./.agents/skills` | Yes, agy 1.6.4: in a workspace it listed skills from `.agents/skills`, not from `.gemini/config/skills` or `.gemini/skills` |
| App | `~/.gemini/config/skills` | `UNVERIFIED` | No. The global path is from <https://antigravity.google/docs/skills> |
| IDE | `~/.gemini/config/skills` | `UNVERIFIED` | No. The global path is from the same page |
| Workspace agents (Step 8E wrappers, not installed by the CLI) | — | `.agents/agents/akili-<role>/agent.md` | Written by `akili routing` |

| Folder, under `~/.gemini` or `./.gemini` | Holds | Status |
|---|---|---|
| `config/skills` | Commands as skills, and skills | The folder doctor judges (global, or a custom target) |
| `config/akili` | Scripts, persona templates, `.mcp.json.example` | Resources |
| `antigravity/global_workflows` | Commands | Legacy workflow folder, still written. Whether the IDE still reads it is `UNVERIFIED` |
| `antigravity-cli/global_workflows`, `antigravity-cli/workflows` | Commands | Legacy workflow folders, still written |
| `skills`, `antigravity-cli/skills` | Commands as skills, and skills | Still written |

With `--local` and no custom target, `./.agents/skills` is written too. It is shared with other tools: it does not by itself make a later run detect Antigravity, retired-skill cleanup and the stale scan skip it, and a local Antigravity install does not make Codex, Cursor or Grok CLI detected. With `--target` or `--antigravity-target`, nothing is written outside the given folder, with or without `--local`.

### What doctor checks

A command or skill counts as installed only when it is in the discovery root: `~/.gemini/config/skills`, `./.agents/skills` for `--local`, or `<target>/config/skills` for a custom target. A workflow file alone reports `MISSING` and doctor exits 1. `--fix` writes the entry to every location that lacks it and never changes a file that exists. A missing legacy workflow folder is not an error.

An untouched global install from v2.53.0 reports nothing `MISSING`. Two setups now do, and `--fix` repairs them:

| Setup | Repair |
|---|---|
| A `--local` install made by v2.53.0 or earlier | `akili doctor --tool antigravity --local --fix` |
| A global install whose `config/skills` copies were deleted | `akili doctor --tool antigravity --fix` |

Type `--local` yourself: doctor's own repair hint omits it, and without it the fix writes to `~/.gemini`.

## Grok CLI (`--tool grok`)

`grok` is the Grok CLI. It is not Grok Bot and not the `cursor` host:

| Name | Product | Commands and skills | Resources | Routing wrappers | In `--tool all` | `init` |
|---|---|---|---|---|---|---|
| `grok` | Grok CLI (the `grok` command) | `~/.agents/skills` | `$GROK_HOME/akili`, else `~/.grok/akili` | `.grok/agents/` | yes | `8` |
| `grokbot` | Grok Bot (run on its box; see [Grok Bot](#grok-bot---tool-grokbot)) | `/home/box/agent-data/workflows` | `/home/box/agent-data/akili` | none | no | no |
| `cursor` | Cursor apps (the product's docs and CLI are now Grok Build; the key stays `cursor`) | `~/.agents/skills` | `$CURSOR_CONFIG_DIR/akili`, else `~/.cursor/akili` | `.cursor/agents/` (not read by the `grok` CLI) | yes | `5` |

```bash
akili install --tool grok
akili doctor --tool grok
akili routing --hosts grok    # .grok/agents/akili-<role>.md, in the current project
```

- **Roots:** `--grok-target` sets the Grok home, else a non-blank `$GROK_HOME`, else `~/.grok`. `--grok-skills-target` sets the skills root. `--target <path>` selects `<path>/akili` and `<path>/skills`. `--local` uses `./.grok/akili` and `./.agents/skills`, and ignores `$GROK_HOME`. Grok loads project skills from `./.agents/skills` only in a trusted folder (`grok inspect --json`, grok 2.0.25).
- **What is written:** resources under `<grok home>/akili` and nothing else there, no hook or config file.
- **Reviewer warning:** the Grok Reviewer can reach MCP tools through `CallDynamicTool` (grok 2.0.31), external MCP servers included, so it is not a fully read-only sandbox. Run reviews with no write-capable connectors or MCP servers active; see [model routing](model-routing.md).
- **Doctor:** checks commands, skills and resources, supports `--fix`, and shows an environment row for the `grok` binary. A missing binary does not change the exit code.
- **Invocation:** `grok inspect` lists the installed skills from `~/.agents/skills`. Typing `/akili-<name>` follows grok's skills guide and is `UNVERIFIED` by AKILI.

### Hooks in Grok

- **AKILI installs no hook for Grok CLI.** The opt-in gate of `/akili-constitution` Step 8F is the `.claude/settings.json` entry, which grok also runs, in a trusted folder only (`/hooks-trust`). No `.cursor/hooks.json` is written for it. See [Guardrail Hook Scaffolding](commands/akili-constitution.md#guardrail-hook-scaffolding-step-8f-opt-in).
- **Load errors for Cursor hooks:** grok also scans Cursor's hook files and can show load errors for entries in `~/.cursor/hooks.json`. AKILI writes none of those entries.
- **Your switch:** grok's hooks guide gives `[compat.cursor] hooks = false` in `~/.grok/config.toml` to stop that scan (`UNVERIFIED` by AKILI). AKILI never edits that file.

## Grok Bot (`--tool grokbot`)

**Run the CLI in a shell on the Grok Bot box.** `akili install --tool grokbot` writes the 15 commands and 46 packaged skills straight into the folder Grok Bot reads, and never touches a folder AKILI did not write. From another machine, open a shell on the box and run it there — the CLI prints and runs no `rsync`, `ssh` or copy step, and no copy or transfer step opens a network connection (the usual npm update check is unaffected).

```bash
akili install --tool grokbot            # on the box
akili doctor --tool grokbot
```

### Roots and precedence

| Root | Holds | First match wins |
|---|---|---|
| Workflows root | one `<name>/SKILL.md` folder per command and per skill | `--target <p>` with `--tool grokbot` → `<p>/workflows` · `--grokbot-target <p>` · `--local` → `./.grokbot/workflows` · `AKILI_GROKBOT_TARGET` (ignored when blank) · `/home/box/agent-data/workflows` |
| Resources root | persona templates, `digests.json`, scripts, `.mcp.json.example`, the ownership record `grokbot-owned.json` | `--grokbot-resources-target <p>` · otherwise `<parent of the workflows root>/akili` |

- `--local` wins over `AKILI_GROKBOT_TARGET`, as `CODEX_HOME` and `CURSOR_CONFIG_DIR` do. One quirk is shared with the other targets: an explicit `--grokbot-target` equal to the default reads as "not given", so together with `--local` the local path wins.
- The workflows root and the resources root must be on the same filesystem (takeover, below, moves entries between them; a split filesystem stops the takeover safely with `EXDEV`).
- `install`, `update` and `doctor` print the roots they used, and the next-steps block repeats your root flags in its `doctor` and takeover commands.

### What it installs

- Commands are installed **verbatim**, as skills (`<workflows root>/akili-<name>/SKILL.md`), and **best-effort**: Grok Bot has no slash commands, so `$ARGUMENTS` and subagent steps in a command may not apply.
- Grok Bot is **never part of `--tool all`** or `--tool both`; select it with `--tool grokbot`. A bare `akili update` / `akili doctor` on the box includes it only when its resources root is populated.
- `--dry-run` writes nothing, the ownership record included. `--skills-only` / `--commands-only` record only the entries they write.
- No legacy cleanup and no STALE scan ever runs in the workflows root.

### Foreign folders are protected

AKILI records the names it writes in `<resources root>/grokbot-owned.json`. A same-name entry that is not in the record — directory, file or symlink, dangling included — is **foreign** and is left byte-identical.

| Entry in the workflows root | `install` | `install --force` | `update` | `doctor` | `doctor --fix` |
|---|---|---|---|---|---|
| Absent | write, record | write, record | write, record | MISSING | write, record |
| Owned, present | skip | overwrite | overwrite | OK, or DIFFERS when its content differs (MISSING if its `SKILL.md` is gone) | restore a missing `SKILL.md` |
| Foreign | skip, `skip foreign` | **take over**: replace whole, record | skip — also with `update --force` | FOREIGN | untouched |

- **Takeover is explicit:** only `akili install --tool grokbot --force` replaces a foreign entry. It moves the entry aside to `<resources root>/.takeover/`, records the name, copies AKILI's folder in, then deletes the moved-aside copy. A failure before the copy leaves the foreign entry whole in place; if only the final delete fails, a warning names the leftover path (outside the workflows root).
- `doctor` exits non-zero when any item is MISSING or FOREIGN (`DIFFERS` never makes doctor fail), and its Grok Bot summary row reads INCOMPLETE with a `foreign N` count.
- A plain install with an invalid record and every AKILI entry already present prints `skip foreign` (never `blocked`) for every workflows entry, the warning, and exits 1; resources still print `skip existing`.

### Invalid or missing ownership record

If `grokbot-owned.json` exists but is not valid, AKILI folders read as foreign, the record is **never overwritten**, and `install`, `update` and `doctor --fix` write nothing into the workflows root (`install` and `update` exit 1). Recover:

1. Restore the record from a backup; **or**
2. Run `akili doctor --tool grokbot` first. Its FOREIGN lines show which same-name entries belong to other authors. Then delete the record and run `akili install --tool grokbot --force`, knowing that **every AKILI-named entry is replaced**.

### Accepted limits

- **Ownership is by name (J-18).** If another author deletes an AKILI folder and recreates one with the same name while the record still lists it, `update` overwrites it.
- **`doctor --fix` repairs a partial entry only when its `SKILL.md` is missing.** An install interrupted part-way leaves its entry recorded as owned (never foreign); a partial entry that already has its `SKILL.md` reads `DIFFERS` (naming the missing files), so run `akili update` to repair it.
- Other tools' skills sharing a root with Grok Bot (for example `--grokbot-target ~/.agents/skills`) read as foreign to it. This is documented, not prevented.

## Safety Rules

- With `install`, existing files are skipped by default. Each skipped existing entry (foreign entries excepted) is classified identical or differs; `--local` is the per-checkout route, including for each git worktree.
- Use `install --force` to overwrite old installed files.
- Use `--dry-run` before changing custom targets.
- `update` always replaces installed files with the packaged ones, so local edits to them are lost. It leaves alone what `install --force` alone can take over: foreign Grok Bot entries and a vendored skill that is not AKILI's copy.

## Examples

Preview an install of the six desktop tools (`all`, without Grok Bot):

```bash
akili install --tool all --dry-run
```

Install Codex into custom roots:

```bash
akili install --tool codex --codex-target ~/.codex --codex-skills-target ~/.agents/skills
```

Sandbox a Codex install fully under one path (single-root layout, `--target` with `--tool codex`):

```bash
akili install --tool codex --target /tmp/codex-sandbox
```

Install Claude commands into a local project folder:

```bash
akili install --tool claude --target ./.claude
```

Install both tools into custom directories:

```bash
akili install --tool both --claude-target ./.claude --opencode-target ./.opencode
```

Update Claude:

```bash
akili update --tool claude
```

Update OpenCode:

```bash
akili update --tool opencode
```

Update both:

```bash
akili update --tool both
```

With `install`, use `--force` when you want packaged files to replace older installed files. Without `--force`, `install` skips existing files and classifies them identical or differs; use `--local` to install per checkout, including per git worktree. `npx akili-specs update` only prints how to install: a package runner has no persistent installation to update.

Update Antigravity skills only:

```bash
akili update --tool antigravity --skills-only
```

Check all installs:

```bash
akili doctor --tool all
```

Expected result: every command, skill, and helper resource shows `OK`.

## Packaged Resources

The CLI installs helper resources under the target `akili/` directory:

| Resource | Purpose |
|---|---|
| `scripts/gsc_verify.py` | Google Site Verification helper used by `/akili-seo` |
| `scripts/parse_tests.js` | Jest/Vitest JSON test-output parser used by `/akili-test` to generate the requirement-to-test matrix |
| `templates/leader.md` | Default Leader (Orchestrator) persona for the multi-agent harness — copied into project `.agents/` by `/akili-constitution` |
| `templates/implementer.md` | Default Implementer persona for the multi-agent harness |
| `templates/reviewer.md` | Default Reviewer persona for the multi-agent harness |
| `templates/tester.md` | Default Tester persona for the `/akili-test` Leader → Tester(s) harness — copied into project `.agents/` by `/akili-constitution` |
| `.mcp.json.example` | Example MCP config: `gsc` (Google Search Console), the AWS cost servers `aws-pricing` and `billing-cost-management`, and the `akili-methodology` endpoint |

## Doctor: Environment Row and Legacy Copies (Codex, Cursor, Grok CLI)

`akili doctor` prints an *Environment (recommended, not required)* section — CodeGraph, GitHub CLI,
`playwright-cli`, and so on — that never fails the health check. When Codex is a resolved tool, this
section gains a `codex` row (`codex --version`) with the same never-fails semantics: a missing or
broken binary (including the known vendor `ENOENT` on some 0.66.0 installs) reports NOT FOUND with
the install hint (`npm install -g @openai/codex`) and does not flip the exit code or count toward
`missing`. Separately, if `<codex config home>/skills/akili-*` (`$CODEX_HOME`, default `~/.codex`) exists from an old manual copy while the standard
root (`~/.agents/skills`) is complete, `doctor --tool codex` prints one informational line naming the
legacy copy as present and unmanaged — it is never required and never deleted, because the installer
never wrote there.

When Cursor is a resolved tool, the Environment section gains a `cursor-agent` row with the same
never-fails semantics: it probes the `cursor-agent` binary — the unambiguous name, since `agent` is
too generic to probe reliably — and the row's install hint names both the macOS/Linux/WSL and
Windows install commands. Cursor's CLI is also invoked as `agent`, a documented alias of
`cursor-agent` (`Last verified: 2026-10-01` — <https://cursor.com/docs/cli/overview>). A missing or
broken binary reports NOT FOUND and does not flip the exit code or count toward `missing`.

When Grok CLI is a resolved tool, the section gains a `grok` row with the same semantics. Its hint names
grok's two install commands (`curl -fsSL https://x.ai/cli/install.sh | bash`; PowerShell
`irm https://x.ai/cli/install.ps1 | iex`).

## Routing (`akili routing`)

`akili routing` configures one project's model routing. From a single set of answers it writes three
things: the fenced `## Model Routing` section of the project's root `AGENTS.md`, the Step 8E agent
wrappers for the hosts you select (when you opt in), and `.agents/model-routing.json` — the answers
file a later run re-reads. It runs against the current directory (`--project <path>` to point
elsewhere), never against an install target. Every answer is validated and the whole plan is built
before the first write; a validation error exits 1 with no file touched.

`/akili-constitution` [Step 8C](commands/akili-constitution.md) runs it for you: it asks
the same questions in chat and runs one non-interactive `akili routing … --yes --json`, so you never
need the wizard inside an agent session. Run it yourself to re-route a project after your plan or
roster changes.

```bash
akili routing            # interactive wizard
akili routing --dry-run  # print the plan and the registry table; write nothing in the project
akili routing --hosts claude --models claude=opus,sonnet,haiku --cli claude=claude --wrappers yes --yes --json
```

### Which registry a run uses

Unless offline, a run uses the newest valid model registry among a remote file, a per-user cache and
the installed package. **By default this is a network request.** A failed one is not an error: the run
goes on with a fallback, and only an input that needs the remote registry can then fail. The file format
and its rules are in [Remote registry contract](model-routing.md#remote-registry-contract).

| Topic | Behavior |
|---|---|
| URL | `--registry-url <url>`, else `AKILI_MODEL_REGISTRY_URL`, else `https://akili.com.co/methodology/model-routing.json` (live) |
| Newest | Higher `revision`, then later `updatedAt`; on a full tie packaged, then remote, then cache |
| Limits | HTTPS (loopback HTTP for local servers), 4 s in total, 256 KiB |
| Cache | `~/.akili-specs-model-registry.json`, a good remote file of one URL |
| Fallback | A valid cache for the same URL that is newer than the packaged registry, else the packaged registry |

| Environment variable | Accepted values |
|---|---|
| `AKILI_MODEL_REGISTRY_URL` | A registry URL. Empty counts as unset. `--registry-url` overrides it |
| `AKILI_OFFLINE` | Any value except empty, `0` or `false` turns offline mode on |

**Offline mode** (`--offline`, `--no-remote` or `AKILI_OFFLINE`) reads the packaged registry only:
no request, the CLI's update check included, and the registry cache is neither read nor written. It
wins over `--registry-url`. Use it in CI and scripted runs, so the registry depends only on the
installed package.

`--dry-run` writes nothing in the project, but it can refresh the user cache.

Without `--json`, the run prints one line, before the first question:

```text
registry: <source> · revision <n> · <updatedAt>
```

When the remote was not used, the line ends with the reason in parentheses. With `--json`, the result
has a `registry` object instead. With `--json`, a usage error after a failed fetch also prints the line
on stderr.

| `registry` field | Value |
|---|---|
| `source` | Where the registry came from: `remote`, `cache` or `packaged` |
| `revision` | Revision of the registry in use |
| `updatedAt` | Timestamp of the registry in use |
| `url` | Origin and path only, without credentials or query string. `null` offline, or when the URL cannot be parsed or is not HTTP(S) |
| `remote` | `used`, `not-newer` (valid, but the package is as new or newer, or the cache is newer), `failed` or `offline` |
| `reason` | `null` when `remote` is `used`; otherwise a short phrase such as `offline`, `remote is not newer`, `HTTP 404` or `invalid JSON` |

Three reports can be added to `reports`:

| Report | When |
|---|---|
| `<Host>: new in this registry: <ids>. To use them, add them to the host's full --models list` | A selected host with a recorded roster lacks ids that the registry in use has and the package does not |
| `The registry used may be older than the one that recorded these models; run online before using a printed move command` | A `stale?` line appears and `remote` is `offline` or `failed` |
| ``Add the same --registry-url to the `akili routing` command above`` | `--registry-url` was given and a report prints a command |

**Known effects**

| Effect | What to do |
|---|---|
| A recorded host keeps its roster. A newer registry never adds a model to it | Add it with `--models` |
| A `--models` id that the registry in use does not know needs tiers (`@T<n>`) or the run fails, although the message says `packaged` | In scripts, use `--offline` with packaged ids, or give the tiers |
| A fenced `AGENTS.md` without its answers file is refused when a newer registry renders a different section | Commit `.agents/model-routing.json`, or use `--force` |
| The T6 Antigravity cell can differ: the published file drops the packaged `<CONFIRM ID>` entry and note | Nothing |
| `stale?` lines say `packaged roster` for whatever registry is in use | Read `source` to know which one |
| A project configured from a custom URL and later run against the default one can hold a host without the "may be older" report when the default remote answers | Pass the same `--registry-url` or set the variable |

### Question order

Each question is answered by its flag when given, else by the previous answers file, else asked.
Previous answers are final under `--yes` or without a TTY; otherwise they pre-fill the prompt
(Enter keeps them).

On a capable terminal — stdin is a TTY, raw mode is available (`setRawMode`), the prompt's output
stream is a TTY (stderr under `--json`, else stdout), and `TERM` is not `dumb` — both multi-select
questions (hosts, then each host's models) render as a keyboard list instead of a typed line. When
any of those four conditions fails, the comma form is used (same prompts and exit codes, except its
empty-reply error text now carries guidance too: `nothing selected: type at least one number, e.g.
1,3`, and Ctrl-C excepted: 130 on both forms), and single-choice prompts always stay typed.

| Key | Effect |
|---|---|
| `↑/↓` | Move the cursor one row; wraps at both ends |
| `space` | Toggle the current row |
| `a` | Toggle all rows — matches the on-screen hint `↑/↓ move · space toggles · a toggles all · Enter confirms` |
| Enter | Confirm — requires at least one checked row; otherwise shows a guidance line |
| Ctrl-C | Exit 130; nothing is written — in either form |

*The in-place redraw assumes the terminal is at least as wide as the longest option or hint line (about 60 columns).*

| # | Question | Flag |
|---|---|---|
| 1 | Which hosts you use | `--hosts` |
| 2 | Per host, the models it offers; a model outside the roster of the registry in use also takes its tiers (1–6), a dated id its reason | `--models`, `--pin-reason` |
| 3 | Per host, the CLI invocation (`-` leaves `<CONFIRM>`) | `--cli` |
| 4 | Antigravity Reviewer tool names (only when Antigravity is selected) | `--antigravity-tools` |
| 5 | OpenCode agent directory (only when OpenCode is selected) | `--opencode-agent-dir` |
| 6 | Bind the personas with native wrappers (Step 8E)? | `--wrappers` |
| 7 | The derived tier table: accept, adjust a tier, or quit | `--yes` skips 7 and 8 |
| 8 | Per host whose Reviewer cannot differ from its Implementer: add a model, dispatch T3 to another host, or leave it | `--t3-cross-host` |

**Without a TTY nothing is asked.** The run needs `--yes`, plus hosts and each host's models from
`--hosts` / `--models` or from the previous answers file; anything still missing exits non-zero with
the non-interactive form. A dated id needs its `--pin-reason`. The other answers default: no `--cli`
leaves `<CONFIRM>` in the CLI-invocation row, no `--wrappers` under `--yes` means `yes`, and no
`--antigravity-tools` omits the restriction and reports it.

### Flags

The routing options are listed under [Options](#options) (Applies To `routing`). Grammar the table
cannot hold:

- **`--hosts`** on a re-run is omitted or names every recorded host: a host left out keeps its registry
  column, but later runs no longer manage it.
- **`--models`** takes one host per flag; the last flag for a host wins. It replaces that host's whole
  roster, so list every model to keep, not only the new one. An id outside the roster of the
  registry in use needs its tiers (`@T1+T3`); `@` is reserved inside ids; the same id on T2 and T3 is an error,
  because the Reviewer could never differ from the Implementer.
- **`--pin-reason`** is required for a packaged id marked dated, or a user id carrying a date stamp
  (`YYYYMMDD` or `YYYY-MM-DD`); it becomes a footnote under the registry table.
- **`--force`** overwrites existing wrappers **and** regenerates a hand-edited fence; it
  neither repairs a malformed fence nor moves a held host. **`--dry-run`**
  prefixes every file line (and the `would create N dirs` line) with `[dry-run]`, prints the registry
  table, and writes nothing in the project; report lines such as `no changes`, the diff, and the table print
  unprefixed.
- **`--json`** prints the plan result (files and tokens, placeholders per column, `authorAuditor`,
  Reviewer restrictions, the section's byte length, `stale`, `reports`, `hints`, `registry`) and
  nothing else on stdout — what Step 8C reads.

### `AGENTS.md` states

The section lives inside an AKILI-owned fence, `<!-- akili:section id=model-routing since=… -->` …
`<!-- /akili:section -->`, the same marker grammar the personas use. One state per run:

| State | Detected when | Token |
|---|---|---|
| Fenced, clean | The fenced body is the one `akili routing` last wrote (see [Provenance](#provenance---force-and---adopt)) | `replaced`, or `unchanged` when the new body is byte-equal |
| Fenced, hand-edited | The fenced body is neither that one (or no answers file exists) nor this run's render | `refused (hand-edited fence; --force to regenerate)` (diff printed); `overwritten` with `--force` |
| Unfenced | A `## Model Routing` heading outside any fence | TTY: diff, then adopt or skip. No TTY: `adopted` with `--adopt`, else `skipped (unfenced; --adopt to replace)` |
| Absent | No such section | `appended` |
| No `AGENTS.md` | The file is missing | `created`, with the hint `run /akili-constitution to complete AGENTS.md` |
| Malformed | An open marker without a close, a close without an open, or two `model-routing` blocks | `refused (malformed fence)`; `AGENTS.md` is not written |

A fenced section with a stray `## Model Routing` heading outside the fence is handled as fenced and
reported (`+ stray "## Model Routing" heading at line N — remove it`). `CLAUDE.md` is read, never
written: if it carries the section, the run prints
`CLAUDE.md carries a Model Routing section — move it to AGENTS.md`.

Every planned file prints one line, `<token>  <path>`. Wrapper tokens: `created`, `unchanged`,
`overwritten`, `skipped (exists; --force to replace)` (with `— model drift: file says X, mapping says
Y` when the existing wrapper names another model), `skipped (wrappers=no)`,
`skipped (author ≠ auditor unsatisfiable)`, `skipped (retired models; host held)`, and
`skipped (fence refused)`. The answers file is `created`, `unchanged`, `replaced`, or
`skipped (fence refused)`. A run in which every file is `unchanged` or `skipped`
prints `no changes`.

**Exit code.** Any `refused (…)` line exits 1; every other outcome exits 0. What a refusal on
`AGENTS.md` does to the other files depends on `.agents/model-routing.json` before the run:

| Answers file | Wrappers and answers file |
|---|---|
| Absent, or with a valid `sectionDigest` | Handled as in any run, each with its own token |
| Present without a valid `sectionDigest` | Nothing is written: every row reads `skipped (fence refused)` |

Resolve the fence (undo the edit or pass `--force`; fix malformed markers by hand) and re-run.

### Provenance, `--force`, and `--adopt`

`sectionDigest` in `.agents/model-routing.json` is the SHA-256 of the fenced body the CLI last left in
`AGENTS.md`. A body that matches it is untouched, so an `akili-specs` upgrade reports `replaced` without
`--force`. With no valid digest (a file from v2.34.0 to v2.50.0), the body is compared with what the
recorded answers render now and what they rendered in those versions. Any other body is refused as a
hand edit, so a customized registry is never silently overwritten. Three cases reach that refusal
without anyone editing by hand:

- **A fence from before v2.34.0** that no longer matches. Read the printed diff, then re-run with
  `--force`.
- **After running v2.50.0 or earlier on a newer answers file.** That version refuses the fence but
  rewrites the file without the digest. The next run of this version still recognizes the fence if it
  was last written in the same month; otherwise its `Updated:` line differs, and it needs `--force`.
- **After the Step 8C inline fallback** (`software-architect` → `references/constitution-routing.md`,
  *Fallback*), which writes the fence but no answers file, the first
  `akili routing` run reads the fence as unknown provenance and needs `--force` — unless the
  hand-written body already equals the new render, which is `unchanged`.

To own the table yourself instead, remove the fence markers: the section then reads as unfenced, and
the run skips it unless you adopt it.

### Retired models and held hosts

For each recorded model that the registry in use retired, a run prints
`stale? <id> not in packaged roster (<date>)`. It covers unselected hosts too, never an id you added.

| Selected host | What a re-run does |
|---|---|
| Has a retired model, and all six tiers recorded | **Held**: its column, author ≠ auditor value and wrapper files stay as they are, and the run prints the command that moves it |
| Has a retired model, but not all six tiers recorded | Derives its tiers from the models left |
| Has none | Derives its tiers again from its recorded roster, so a pick can move to another model in it |

```text
Codex: held — its roster has retired models; move with: akili routing --models codex=gpt-6.3-astra,gpt-6.2-sol,gpt-6.1-terra,gpt-6-luna --yes (add --force to replace existing wrapper files)
```

The command lists the host's whole roster in the registry in use plus the ids you added; drop any model your plan
lacks. A pin reason that contains `"`, `$`, `` ` ``, `\` or `!` is printed in POSIX single quotes: on
cmd.exe, quote it again yourself. See [Upgrading an existing project](model-routing.md#upgrading-an-existing-project).

### Wrappers per host

Written only with `--wrappers yes`, and only for a host whose Reviewer differs from its Implementer.
The Reviewer is compared with the Implementer file that will be on disk after the run: when a file kept
without `--force` names the same model, the Reviewer is skipped and the report names that file.
Roles map to tiers as Leader T1, Implementer T2, Reviewer T3, Tester T2. A host whose Reviewer is
dispatched cross-host (`--t3-cross-host`) gets three wrappers and no Reviewer.

| Host | Files | Reviewer restriction | Effort | Shape pin |
|---|---|---|---|---|
| Claude Code | `.claude/agents/akili-<role>.md` | `tools: Read, Grep, Glob` | none | `constitution-routing.md`, *Per tool* → *Claude Code* (no vendor URL) |
| OpenCode | `.opencode/agent/akili-<role>.md` (`--opencode-agent-dir` overrides) | none — reported `read-only by instruction` on every run that writes it | none | `constitution-routing.md`, *Per tool* → *OpenCode* (no vendor URL) |
| Antigravity | `.agents/agents/akili-<role>/agent.md` | `tools:` only from confirmed names (`--antigravity-tools`); else omitted and reported | none in the wrapper: `model:` is a tier value (see [Antigravity wrappers](#antigravity-wrappers)), at the effort the host fixes | `constitution-routing.md`, *Per tool* → *Google Antigravity* (no vendor URL) |
| Codex | `.codex/agents/akili-<role>.toml` | `sandbox_mode = "read-only"`, which the vendor page no longer honors in an agent file (read 2026-12-23): read-only by instruction | `model_reasoning_effort` | <https://learn.chatgpt.com/docs/agent-configuration/subagents>, `Last verified: 2026-09-16` |
| Grok CLI | `.grok/agents/akili-<role>.md` | `tools: read_file, grep, list_dir`, Reviewer only (enforcement `UNVERIFIED`) | none | <https://docs.x.ai/build/overview>, `Last verified: 2026-12-26` |
| Cursor | `.cursor/agents/akili-<role>.md` | `readonly: true` | `[effort=<rung>]` bracket, only for a confirmed rung | <https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01` |

#### Antigravity wrappers

| Role | `model:` value |
|---|---|
| Leader | `inherit`, for every T1 pick. It follows the session, so start the session on the T1 model |
| Implementer, Tester | The tier value of the T2 pick: `pro` (Helium) or `flash` (Hydrogen). A Neon, Carbon, Claude or unknown pick has none, so the role is skipped and reported |
| Reviewer | The T3 pick's tier value; when it has none, the first value in your roster that differs from the Implementer's (T3 candidates first), reported with that model's id. When no model gives one, no Reviewer is written and the report says which family to add |

- A Reviewer never takes the Implementer's value or `inherit`. A host whose T2 and T3 picks cannot differ is skipped as a whole.
- One report line per role names the wrapper value and the registry table's pick when they differ.
- With the packaged roster: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`. Which model each value runs is `UNVERIFIED` on agy 1.6.4.
- Existing wrapper files are kept without `--force`; only missing ones are written.

- **Grok CLI:** `model:` is the registry's Grok CLI id. A `[subagents.models]` pin wins over it, and grok's guide says that with *Subagent model inheritance* on and only xAI models in the picker, "subagents then always inherit the parent's model". `UNVERIFIED`: that grok runs a subagent on the wrapper's model, that such a pin wins, and that grok enforces `tools:`.
- **Team upgrade:** an answers file that selects `grok` is refused by v2.53.0 and earlier ("unknown host"), so upgrade the whole team together. To go back to an older CLI, remove `grok` from the answers file first.

- **OpenCode, v1 limit:** only the agent-directory form is written. The `opencode.json` `agent`
  block stays manual (`constitution-routing.md`, *Per tool* → *OpenCode*), and no Reviewer restriction is written — its shape is
  unconfirmed.
- **Cursor (now Grok Build):** the `grok` CLI does not read `.cursor/agents/`, so there neither the model
  nor `readonly` applies; select the `grok` host to bind the roles there (see [Enforced routing](model-routing.md#enforced-routing-tool-native-agent-bindings)).
- **Cursor effort bracket:** written only when the roster entry's confirmed effort rungs contain the
  role's rung (Leader and Reviewer `high`, the others `medium`); otherwise the bracket is omitted and
  the summary says `effort bracket omitted — rung unconfirmed`.

### After a run

- **Commit the answers file and the wrappers.** A writing run prints the hint
  `commit .agents/model-routing.json and the wrappers — akili doctor --agents --fix refuses a dirty
  .agents/`: the answers file lives under `.agents/`, and `doctor --agents --fix` refuses an
  uncommitted `.agents/` (see [Guards](#guards)).
- **A cross-host Reviewer sticks.** A recorded dispatch (`authorAuditor` `cross-host: <other>` in
  `.agents/model-routing.json`) is carried into every later run. To change it, pass a different
  `--t3-cross-host`; to drop it, delete that host's `authorAuditor` entry from the answers file.
- **Packaged data, not installed resources.** The packaged registry
  (`.claude/templates/model-registry.json`) and the section template
  (`.claude/templates/model-routing.section.md`) ship in the package and are read from the package
  directory at run time. `install`, `update`, `list`, and `doctor` neither install nor list them. The
  section template always comes from the package; the model data can come from a
  [newer registry](#which-registry-a-run-uses), and the only file kept for that is the user cache.

## Persona Drift (`doctor --agents`)

`akili doctor --agents` is a project-scoped mode of `doctor`. It runs against `./.agents/` in the
current working directory — not an install target — and compares each persona file
(`leader.md`, `implementer.md`, `reviewer.md`, `tester.md`) against the CLI's own packaged
templates, section by section. `--fix` turns the report into an upgrade: it never appends an
"upgrade block," and it never changes a byte of project space — the one exception is line endings,
which are written as the file's majority line ending, so a mixed-EOL persona comes out uniform.

Before the persona report it scans the project `AGENTS.md` and `CLAUDE.md` Skill Map and prints one warning per retired skill still named there, as `RETIRED <retired-skill> (<file>:<line>) -> replace with <replacement>`. It is advisory: the exit status and `--fix` are unchanged.

### Marker grammar

The packaged templates fence their AKILI-owned text with HTML comment markers, invisible once the
file is rendered as Markdown:

| Element | Form | Rule |
|---|---|---|
| Section open | `<!-- akili:section id=<id> since=<vX.Y.Z> -->` | Own line |
| Section close | `<!-- /akili:section -->` | Own line |
| Project block | `<!-- akili:project -->` … `<!-- /akili:project -->` | Exactly one per persona |
| Migration record | `<!-- akili:migrated <release> not-located=<id,id\|none> -->` | At most one, immediately before the project block |

Everything inside the project block, plus any text outside an owned section (front matter, the
title, blank lines, unfenced prose), is **project space**: `--fix` never touches it.

### Flags

| Flag | Effect |
|---|---|
| `--agents` | Switches `doctor` into this mode. The meanings below apply only under `--agents` — `--fix`, `--force`, `--dry-run` and `--tool` are pre-existing `doctor` flags that keep their other meanings elsewhere (plain `doctor --fix` runs `doctor`'s own repair path, not this one) |
| `--fix` | Replaces every `outdated` section, inserts every `missing` section, migrates every `unmarked` persona, and installs the packaged template for an `absent` persona file |
| `--section <id>` | Repeatable. Lets `--fix` replace a `custom-edited` section, or insert an `unlocated` one, by id |
| `--allow-branch` | With `--fix`: overrides the branch guard |
| `--force` | With `--fix`: overrides the dirty-tree guard |
| `--dry-run` | With `--fix`: runs both guards, prints the full plan, and exits with the code the plan would produce; writes nothing (no backup). Without `--fix`, the guards never run, so there is nothing to simulate — it is plain report mode |
| `--tool <t>` | Prints that tool's root for information only — it does not change any state reported |

### Section states

One state per owned section per persona, each deciding the exit code:

| State | Meaning | Exit code |
|---|---|---|
| `current` | Equals the packaged template | 0 |
| `outdated` | Equals an earlier release's text, not the current one | 1 |
| `custom-edited` | Matches no known release's text | 0 |
| `missing` | The template has the section; the persona has no marker for it | 1 |
| `unlocated` | Missing, and the persona's migration record already lists it as not found | 0 |
| `extra` | The persona has a marker id the template no longer defines | 0 |
| `unreadable` | The marker grammar is malformed — unclosed, nested, a duplicate id, or the wrong project-block count | 1 |
| `unmarked` | The persona has no marker of any kind | 1 |
| `absent` | The persona file does not exist | 1 |

A persona with no marker at all is always `unmarked`, never `unreadable`. `custom-edited`,
`extra`, and `unlocated` stay the maintainer's own call and never fail CI; every other state does.
The report names the `akili-specs` release its packaged templates came from and, for information
only, the active tool's root.

### `--fix` rows

One row per change, shaped `LABEL  <id> (detail)` — the id and the parenthesized detail are each
printed only when the code has one to print:

- `INSTALLED` — an `absent` persona file installed from the packaged template (no id, no detail)
- `FIXED  <id> (matched <release>)` — an `outdated` section replaced with the current template text
- `FIXED  <id> (--section override)` — a `custom-edited` section replaced because `--section <id>` forced it
- `INSERTED  <id>` — a `missing` section inserted at its template position (no detail)
- `INSERTED  <id> (--section (removed from migration record))` — an `unlocated` section inserted because `--section <id>` forced it; its id is dropped from the migration record
- `SKIPPED  <id> (custom-edited; use --section)` — a `custom-edited` section left as is; pass `--section <id>` to force it
- `SKIPPED  <id> (unlocated; use --section)` — an `unlocated` section left as is; prints again on every later `--fix` until `--section <id>` forces it
- `SKIPPED (unreadable: <reason>)` — the whole persona file skipped because its marker grammar is malformed (one row per file, no id)
- `FENCED  <id> (exact)` — migration located a section by an exact text match
- `FENCED  <id> (heading)` — migration located a section by heading + opening sentence
- `NOT LOCATED  <id>` — migration could not find a section; nothing is touched (no detail)
- `BACKUP <path>` — printed just before a persona file is overwritten
- `REFUSED (branch: …)` / `REFUSED (dirty tree: …)` — a guard refused the run
- `(dry-run — no file written)` — appended under `--dry-run` wherever a real run would have written

Advisory: if `templates/digests.json` is missing or unreadable, every section is scored against an
empty digest table, so a section whose text differs from the current template always reads
`custom-edited` (exit 0), never `outdated`. Advisory: when `.agents/` itself does not exist, the
run prints `ABSENT <path> does not exist` and exits 1 before any per-persona row runs.

A run that wrote at least one persona closes with:

```text
commit `.agents/` before the next `--fix`, or pass `--force`
```

### Guards

`--fix` refuses to write unless both guards pass; `--dry-run` runs both and reports what they
would do, writing nothing either way.

- **Branch.** Resolved the way the `kaizen` skill resolves it: the root guide's
  `Integration Branch:` pin, else its `Default Branch:` pin, else the remote's `origin/HEAD`, else
  the unique `main`/`master` among local and `origin/` branches. Unresolved refuses. `--allow-branch`
  overrides it. A checkout that is not a git repository has no branch guard and proceeds, saying so.
- **Dirty tree.** `.agents/` must carry no uncommitted changes beyond the fix's own `.backup/`
  folder and the `.gitignore` line it writes. `--force` overrides it.

### Backup

Before a persona file is overwritten, `--fix` copies it to
`.agents/.backup/<role>.md.<YYYYMMDD-HHMMSS>` (local time) and adds `.backup/` to
`.agents/.gitignore` (created when missing). Restoring that backup reverses the write.

### Migration

A persona with no marker of any kind is migrated once, the first time `--fix` runs against it.
Each template section is located in the persona's text — first by an exact match against that
section's text at some release (current or past), then by a paired heading-plus-opening-sentence
match (a heading match alone never fences a section). A located section is cut from its own start
to the next section start at the same level or higher — a `###` heading never ends a section.
Anything not located is reported `not located` and left exactly as it is; nothing is deleted,
moved, or reordered. Migration always leaves the persona with exactly one empty project block and
a migration record naming every id it could not find, so a later run reports those as `unlocated`
rather than `missing`. A migration fences text, it does not upgrade it: a section fenced by exact
match to an *older* release is reported `outdated` right after the migration, so a migrated
persona needs one more `--fix` to be brought current — the first run migrates, the second replaces,
the third has nothing to do.

## CI & Verification

`scripts/ci/install-layout-regression.js` runs on every CI leg (ubuntu/windows × Node 18/22; macOS × Node 22, which skips pull requests) after the symlink-defense probe. It installs the **published** `akili-specs@2.23.2` into an isolated sandbox with `npm install --prefix <tmp>` and invokes that sandbox's own extracted `bin/akili.js` directly (not `npx` — on a cold runner `npx akili-specs@<version>` resolves by *bin name*, and the package's bin is named `akili`, not `akili-specs`, which fails outright with `sh: akili: not found`; the isolated prefix also can never silently resolve to a pre-existing global install the way `npx` can), alongside the working tree's `bin/akili.js`, into separate temp targets for each of `claude`, `opencode`, and `antigravity`, then compares the sorted relative file list and per-file SHA-256 of the two trees — the regression gate for the Codex registry generalization (`TOOL_REGISTRY` per-type roots + `commandsAsSkills`/`sharedSkillsRoot` flags). Any path present on only one side fails the job. A path present on both sides with a differing hash is tolerated **only** when the working tree's copy is byte-identical to its own current `.claude`/repo source file (a canonical-file edit this or another spec made, e.g. adding Codex paragraphs to a command) — printed as `EXPECTED-DIFF <tool> <path>` — and the tool then reports `LAYOUT-IDENTICAL <tool> (<n> expected source diffs)`; a byte-for-byte match with zero diffs reports `IDENTICAL <tool>`. Any other content difference (the install doesn't even match its own source) is an installer bug, not a canonical edit, and fails the job naming the path. To guard against a false pass (both sides silently resolving to the same local install), it also reads the resolved version from the sandbox's own installed `package.json` and fails loudly if it is not exactly `2.23.2`. It then runs the shared-root detection fixture in-process, extended from two states to **four** by the Cursor install target (symmetric per design DD-2): a scratch home with a foreign-only `~/.agents/skills` must not auto-detect Codex **or** Cursor (S1); adding one `akili-<cmd>/SKILL.md` must detect Codex only (S2); adding Cursor's own resources root instead must detect Cursor only, with Codex suppressed (S3); having both present must detect both (S4) — printing `FIXTURE OK: four-state detection holds` or a named false-positive/false-negative failure per state. The step **skips** (prints `SKIP: registry unreachable (<reason>)` and exits 0) only when the npm registry is unreachable — a real install failure (bad arguments, a broken package) still fails the job.

## Troubleshooting

If commands do not appear in your AI tool:

- Run `akili doctor --tool <claude|opencode|antigravity|codex|cursor|grok|grokbot|both|all>`.
- Restart Claude Code, OpenCode, Google Antigravity, Codex, Cursor, Grok CLI, or Grok Bot (or open a new chat).
- Confirm the target directory is the one your tool reads.
- Re-run with `--force` if older files should be replaced.

If helper resources are missing:

- Run `akili doctor --tool <target>` without `--commands-only` or `--skills-only`.
- Re-run `akili install --tool <target> --force`.
