# akili-panel: the Claude Code side pane

`akili-panel` is a Claude Code plugin that keeps a side pane beside the chat. It shows where the active AKILI-SPECS spec stands and gives you a button for the next step, the session's model and a list of the skills AKILI ships. It only reads: it writes, moves or deletes no project file, and it starts no process. It keeps its own settings (the spec it last showed per project and the usage alert thresholds) in Claude Code's plugin store, outside the project. It is a plugin, not a skill, so it is outside the [skill inventory](../skills/README.md) (see [governance](../skills/governance.md#plugin-entries-are-not-skills)).

**Claude Code only**, version 2.1.318 or later. 2.1.318 is the plugin API it was built against; its tests ran on 2.1.318 and 2.1.322. No other AKILI target receives it.

## Quick path

1. Install it by one route (below), then restart Claude Code.
2. Type `/akili-panel`. The pane opens, or comes back if it is already open. It never opens unasked.
3. Work as usual. The pane refreshes after each `/akili-*` command (typed or run by the model), after each `/model`, after each finished turn, after `/clear`, and every 30 seconds while it is up.
4. Press the `Next:` button to run the next command as if you had typed it.
5. Press `Skills` to open the list, press a group, then press a skill to run it by name.

If Claude Code cannot place the pane, `/akili-panel` answers `Akili pane not shown: <reason>`.

## Install

Use **one** route per machine, not both. A duplicate load is not detected.

| Route | Command |
|---|---|
| With AKILI-SPECS | `akili install --tool claude`. It copies the plugin to `~/.claude/skills/akili-panel/` (`./.claude/skills/akili-panel/` with `--local`). |
| Marketplace | `/plugin install akili-panel --marketplace JuankCadavid/akili-specs`. It reads the marketplace file `.claude-plugin/marketplace.json` from that repository, so it works only once that file is pushed there. |

**Trust.** A plugin under a project's `.claude/skills/` loads only after you trust that project. The `~/.claude/skills` copy was observed loading in an already-trusted workspace; its behaviour in an untrusted one is unobserved. In the AKILI-SPECS repository itself the dogfood copy loads too, so do not add a second route there.

**Other tools.** `akili install --tool <opencode|antigravity|codex|cursor|grok|grokbot>` does not copy it. If an older installer left a copy in one of their skills folders, `akili doctor` reports `LEAKED akili-panel`, and `akili install` or `akili doctor --fix` removes it. An invalid Grok Bot ownership record blocks that removal.

## What the pane shows

| Row | Reads as |
|---|---|
| Title | `AKILI` in the theme's `planMode` colour above the header, in three sizes. Two rows of half-block letters (`▄▀█ █▄▀ █ █   █` over `█▀█ █ █ █ █▄▄ █`) when the pane is at least 15 columns wide and has room for them above `Next`; one bold `AKILI` row from 5 to 14 columns, or when only one row is spare; none under 5 columns or when `Next` would leave the visible rows. Opening the Skills section never changes the size. |
| Header | The spec alone while a title shows (`Akili  <spec>` when none does), then the branch (`⎇ <branch>`), ` · archived` when the shown spec is archived and `(n more active)` when other specs are open. A detached HEAD reads `detached @<sha>`, no repository reads `(no git)`. A long spec path is cut in the middle with `…`. A `─` rule follows. |
| `01 Constitution` | `✓` all 13 baseline documents present, `▶ (k/13)` some, `○` none. |
| `02 Cycle` | A bar of six segments, one per phase, and `<done>/6`. |
| `propose` to `archive` | The six phases under the cycle row, marks in one column. The current one is highlighted. `(blocked)` follows `▶` when a task is blocked, and `(no task status)` when `tasks.md` has no status. |
| `Could not read <path>: <reason>` | A file could not be read, shown in the error colour. The rest still draws; at most three such lines show. |
| `No docs/specs/ folder yet.` or `No active spec.` | Replaces the cycle and phase rows when there is nothing to show. |
| `ctx` | A bar, `<p>%` and `<used>/<window>`, under a second `─` rule. The bar turns to the warning colour from 80% and the error colour from 95%. `—` before the first response. |
| `usage` | Two lines under `ctx`. The first: `week ━━──── 31% · 5h ━━━─── 42%`, the share of the account's weekly and 5-hour allowance used, as Claude Code last reported it, each as a 6-cell bar and a percent. Each bar and each `<p>%` take `ctx`'s colours. A window with no current reading (none reported, or its reset time has passed) reads `week —` or `5h —`, with no bar and never `0%`. The second line, with a blank label column, gives the time left to reset under each window: `resets 3d` under `week` and `resets 2h` under `5h`, each starting under its window's name, with its ` · ` under the first line's ` · `. `<t>` is whole days (`3d`), else whole hours (`2h`), else minutes (`40m`), `<1m` under a minute. Where a window has no current reading, or no reset time to show, its place on the second line reads `—`. The second line is always drawn. |
| `session` | Tokens summed from finished turns, `<in> in / <out> out`, then ` · $<cost>`, Claude Code's session cost. |
| `model` | The session's model id, or `model —` when Claude Code gives none. Cut in the middle with `…` when long. |
| `Next: /<command> <spec>` | The next step. On the terminal it is a filled chip; on other surfaces it is the surface's primary button. |
| `Skills (<n>) ▸` | Below `Next`, behind its own rule. Closed each time the pane opens, showing a count. Press it to open `▾` the groups `core`, `conditional` and `stack`, each with its count; press a group to open its skill names (one group open at a time); press a skill name to run it. Nothing is drawn when no skill is listed. |

A narrow pane drops parts in a fixed order: `$`, the `session` row, `<used>/<window>`, half of the bar, then `01 Constitution` is cut to `01 Constit…` and the label column narrows, then the bars go. The two `usage` lines are the exception. They keep their bars at every width and step, and the reset line is never dropped: no step removes the reset times. Each of the two lines is cut with `…` on its own when it does not fit the pane, even inside the `5h` part, and the narrower label column (from the step that narrows it) applies to both. They never move a step for another row. The first line needs 48 columns (50 at most, when both windows read `100%`), and the second line is no wider. When the pane is too short for all its rows down to `Next`, the spec and the branch share one line, `Akili  <spec>  ⎇ <branch>` (cut with `…` like any row), and every other row stays; at full height the header keeps its two lines. Colours are the Claude Code theme's, and the pane asks for a transparent background; a surface may keep its own.

### The marks

| Mark | Meaning |
|---|---|
| `✓` | Done |
| `▶` | Current: the first phase not done |
| `○` | Not reached |

Which spec is shown: the one named by the last `/akili-*` command or Skill-tool run in this project (kept across sessions), else the spec matching the branch name, else the most recently edited.

## The Next button

| State | Button runs |
|---|---|
| Current phase is propose | `/akili-propose <spec>` |
| Current phase is specify | `/akili-specify <spec>` |
| Current phase is execute | `/akili-execute <spec>` |
| Current phase is test | `/akili-test <spec>` |
| Current phase is validate | `/akili-validate <spec>` |
| Current phase is archive | `/akili-archive <spec>` |
| No specs folder, or no active spec, Constitution not all present | `/akili-constitution` |
| No specs folder, or no active spec, Constitution all present | `/akili-propose` |
| Shown spec archived, others still active | `/akili-resume` |
| Shown spec archived, none other active | `/akili-propose` |

## The Skills section

| Part | Behaviour |
|---|---|
| List | The skills AKILI ships that this session can run: the plugin's catalog intersected with the commands the session lists. A skill the session cannot run is not shown. |
| Run | A press runs the skill by name with no arguments, through the same guard as `Next`. |
| Guard | Only one run is pending at a time: a press of `Next` or of a skill while one is pending does nothing. A refused run shows `Could not run /<command>: <reason>`. |
| Refresh | The model and the list are read again on each refresh (after `/model`, a finished turn, `/clear`, an `/akili-*` command, and every 30 seconds). |

When you add, remove or rebind a skill, update the catalog; see the [governance checklist](../skills/governance.md#acceptance-checklist-for-new-skills).

## Usage alerts

Off by default. Each window has its own threshold, a whole number from 1 to 100, kept for every session and project on the machine. The answer is the command's text: it never opens the pane.

| Command | Answer |
|---|---|
| `/akili-panel alert` | `Usage alerts: week 80% · 5h off` (each window: its threshold, or `off`) |
| `/akili-panel alert week 80`, `/akili-panel alert 5h 90` | Sets that window, then the same status line |
| `/akili-panel alert week off`, `/akili-panel alert 5h off` | Turns that window off, then the status line |
| `/akili-panel alert off` | `Usage alerts off.` and the status line |
| Any other form (`alert week 0`, `101`, `80.5`, `abc`, another window) | `Usage alert not changed. Use: /akili-panel alert [week\|5h] <1-100\|off>`; the setting stays |
| The setting cannot be read or saved | `Usage alert not saved: <reason>` (Claude Code starts the reason with `akili-panel:`); nothing changes. If another session changed it first: `Usage alert not saved: changed in another session. Try again.` |

`/akili-panel` with no arguments, or with any first word other than `alert`, opens the pane as before.

When a current reading reaches the threshold, one toast shows for 10 seconds, with or without the pane open: `Usage alert: week at 81% (threshold 80%)`. It does not repeat until the reading drops below the threshold, the threshold changes to another number, or the window resets (its reset time moves by more than 10 minutes, or is present in one report and missing in the other; the 10-minute tolerance has not been checked against real reports). A gap with no reading changes nothing. A new session starts armed, so a reading already above the threshold toasts once. A resumed or forked session counts as new, like the one after `/clear`. A new threshold counts from the next usage report.

## Limits

- Usage readings come from Claude Code's last response, so they lag; they cover the whole account, not this project; and they are informational. Nothing is paused or stopped.
- The alert compares the raw reading, so 79.6 shows `80%` but does not cross a threshold of 80.
- After `/clear`, a resume, a fork or a plugin reload, a window can toast at most one extra time.
- Whether a window's reset time (`resetsAt`) stays stable between reports (P-15 of the archived spec) is still under observation. The alert's reset detection relies on it.
- Pressing `Next` twice queues one run, and a skill press shares that guard. If Claude Code refuses a run, a message reads `Could not run /<command>: <reason>` and the pane is unchanged.
- Session token figures restart after `/clear` or a resume. The `$` figure is Claude Code's own: it restarts after `/clear` and, after a resume, counts from the first launch.
- It changes no command: an `/akili-*` command runs the same with or without the plugin.

## Credit

The `usage` row and the usage alerts were inspired by [PR #172](https://github.com/JuankCadavid/akili-specs/pull/172), "Propuesta: alertas configurables y control de consumo de Claude Code", by Héctor Tobón ([@htobon](https://github.com/htobon)). His proposal gave the idea of reading Claude Code's native usage windows and of a user-configurable alert, and its `claude-usage-budget` spec text is the origin of Phase 2 below. Phase 1 shipped in [#175](https://github.com/JuankCadavid/akili-specs/pull/175).

## Roadmap / Phase 2

The panel stays read-only: it alerts and never pauses anything. The automatic preventive pause remains planned for a dedicated spec of its own: a usage guard in `/akili-execute` and `/goal` that stops new work with a `USAGE_BUDGET_PAUSE` outcome, with a separate pause threshold and ceiling, a preflight at the start of a run and a safe checkpoint. It depends on a live probe of the host hooks and will not change the panel's read-only contract. Until that spec is approved, nothing in AKILI pauses on usage.
