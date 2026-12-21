# Requirements: usage-guard-panel — weekly and 5-hour usage rows and an opt-in alert in the Akili pane

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/usage-guard-panel` |
| Depth | **Standard, kept compact**. New behaviour in a shipped plugin, with no install, data or auth change |
| Type | Change |
| Deliverable | `software` |
| AI Agent | `no`. The plugin runs fixed code, and no model chooses what it does |
| Approval Mode | `gated`. Every phase gate stops for JC |
| Status | **Approved** by JC, 2026-12-09: «Option 1: continue to Phase 2 (design.md). The three decisions are accepted: integer thresholds, an expired reset counts as no reading, and thresholds are global per machine.» |
| Amended | JC, 2026-12-10, after judgment-day (`judgment.md`): an FR-6 exception for the `alert` command's answer (C-4), and FR-8 widened to two toasts and eight atoms (C-1, C-2). JC, 2026-12-11, at the T4 gate: FR-5 re-arms on a threshold change, and the *Armed / fired* glossary row matches design §7. JC, 2026-12-14, T5 pivot (item 10 failed): FR-2 becomes **one combined `usage` row** («Pane fix = option 2, always one combined usage row … At 18 rows: keep the combined usage row and Next visible, no title»). JC, 2026-12-14, on the three choices inside it: the label `usage` confirmed; bars back; the word `resets` shown. JC, 2026-12-14, Amendment 4: the reset times move to a second line that always shows («dejemos entonces que aparezca más bien en una línea abajo, y que siempre aparezca, para que no pase eso que si se ensancha o no, y no aparece»; «Segunda línea con los tiempos alineados bajo cada ventana: resets 38m · resets 58m»). JC's gate answers, 2026-12-14: «18 filas: especificación y rama en una sola línea cuando el panel es bajo»; «Segunda línea aprobada: resets 38m · resets 58m alineados bajo cada ventana»; «Ventana sin lectura: mostrar —» |
| Date | 2026-12-09 |
| Proposal | `proposal.md`, approved by JC 2026-12-09 («Approved as-is»), with gate answers Q1–Q5 recorded in its Document Control |
| Origin | PR #172 (`htobon`, `feat/claude-usage-budget` → `dev`). This spec is Phase 1 of the usage guard. Phase 2 (pause) is a separate future spec |
| Parent specs | `docs/specs/archive/2026-11-06-changes--akili-panel/` (`parent FR-n`), `…-2026-11-09-changes--akili-panel-polish/`, `…-2026-11-11-changes--akili-panel-model-skills/` (`skills FR-n`) |
| Format source | `docs/specs/archive/2026-11-11-changes--akili-panel-model-skills/requirements.md`. This repo has no `docs/specs/general-setup/` |
| Baseline docs | None in this repo (`docs/prd.md`, `docs/ux-ui/design.md` and `docs/trd/trd.md` are absent). Root `AGENTS.md` is the reference |
| Verified at | `37baac4` |
| Host | Claude Code 2.1.341 (`claude --version`) |
| Branch | `JuankCadavid/usage-guard-panel`. No commit, push, PR, merge, tag or publish in this phase |

## 2. Executive Summary

The pane gains one row and one opt-in setting, and it blocks nothing:

1. **A `usage` row** under `ctx`, with a `week` part and a `5h` part (one row since the T5 pivot, JC 2026-12-14), and **a second line with each window's reset time**, always shown (Amendment 4, JC 2026-12-14). The parts show the share of the account's weekly and 5-hour Claude allowance used, as Claude Code last reported it. With no current reading they show `—`, never `0%`.
2. **A separate alert threshold for each window**, set with `/akili-panel alert …` to a whole number from 1 to 100, or off. Off is the default.
3. **One toast per crossing.** The toast fires when a window's reading reaches its threshold. It does not fire again until the reading drops back below the threshold, the threshold changes, or the window resets. It fires whether or not the pane is open.

Every hook still passes its event on unchanged. Nothing is denied, paused or rerouted. `/akili-execute`, `/goal` and every command stay as they are.

## 3. Glossary

| Term | Meaning |
|---|---|
| Window | One of the two rate-limit windows Claude Code reports: **5h** (`five_hour`) and **week** (`seven_day`). Other kinds (such as `spend_limit`) are ignored |
| Reading | A window's percent used and its reset time, as found in the latest usage report the host gives the plugin |
| Current reading | A reading whose percent is a finite number from 0 to 100, and whose reset time, when present, has not passed |
| No reading | Anything other than a current reading: the window is absent, `rateLimits` is empty, the percent is missing or not a finite number, or the reset time has passed |
| Threshold | The percent a person set for one window, a whole number from 1 to 100, or **off** |
| Crossing | A current reading at or above the window's threshold while that window's alert is **armed** |
| Armed / fired | A window's alert is armed until it fires. It re-arms on a current reading below the threshold, when the threshold changes to another number (JC, 2026-12-11), or on a new window: the reset time changes by more than 10 minutes, or only one of the two reports has a reset time (design §7; judgment R-5; widened by JC, 2026-12-11) |
| Usage report | `$.session.usage()` at session start and after `/clear` or resume, and each `session.measure` event |

## 4. System Context & Scope

| Today (plugin `1.1.5`, `.claude/skills/akili-panel/.claude-plugin/plugin.json`) | Evidence |
|---|---|
| The panel keeps context fill and cost from each usage report and drops `rateLimits` | `register.jsx:113-123` (`usageFrom`, `copyUsage`) |
| Usage is read at session start, on `session.measure`, and after `/clear` or resume | `register.jsx:161`, `:240-244`, `:129` |
| The footer is `ctx`, `session`, `model`, then `Next` and `Skills` | `flow.mjs:795-809`; `docs/plugins/akili-panel.md:41-45` |
| `/akili-panel` is the plugin's only command, and it opens the pane. Its hook answers without `next` | `register.jsx:207`; `test/akili-panel-contract.test.js:33-37` |
| Each other hook awaits `next(e)` once and returns its result, and the plugin's own work runs afterwards through `later()` | `test/akili-panel-contract.test.js:45-61` |
| The plugin already writes `$.store` (the remembered spec per project) and raises toasts | `register.jsx:89-100`, `:179` |
| The docs say the plugin "only reads: it writes, moves or deletes no project file, and it starts no process" | `docs/plugins/akili-panel.md:3` |
| `rateLimits` was `[]` in the one recorded live probe | archived panel design P-23 (`…-2026-11-06-changes--akili-panel/design.md:345`) |
| A reading carries `kind`, `percentUsed` and an optional ISO `resetsAt` | UNVERIFIED — confirm at source before relying on it (design Premise Ledger) |

**In scope:** keeping the two readings; the `usage` row (two rows until the T5 pivot, 2026-12-14); the per-window alert setting and its validation; the once-per-crossing toast; tests; plugin README, `docs/plugins/akili-panel.md`, `test/akili-panel-contract.test.js` (only where FR-8 says), `types/index.d.ts`, `plugin.json` version, `CHANGELOG.md`.

**Out of scope:** blocking, pausing or denying anything (`agent.spawn` deny, `USAGE_BUDGET_PAUSE`); `/akili-execute`, `/goal` and `.claude/commands/`; model choice; `spend_limit` and other kinds; private endpoints, cookies, OAuth, scraping and account files; other hosts; the installer.

## 5. Stakeholders / Personas

| Who | Needs |
|---|---|
| Developer sharing one Claude subscription with other work | To see weekly and 5-hour use beside the chat, and to be told once, not repeatedly, when a chosen level is reached |
| Developer on an API key or a seat with no rate-limit data | No false `0%`, no alert noise, and a pane that still works |
| Maintainer (JC) | A read-only plugin contract that stays as strong as today, and a pure evaluator that Phase 2 can reuse |

## 6. Functional Requirements

### FR-1: Keep the two readings from every usage report

The plugin SHALL keep, from every usage report, the 5h and week readings, each with its percent and reset time. Each report replaces the previous readings: a window missing from the latest report has no reading.

#### Scenario: Readings arrive

- GIVEN a usage report whose `rateLimits` holds `five_hour` at 42 and `seven_day` at 31
- WHEN the plugin processes it (at start, on `session.measure`, or after `/clear` or resume)
- THEN the kept readings are 5h = 42 and week = 31, each with the reset time the report gave
- BUT it must NOT keep any other kind (`spend_limit`, or an unknown kind)
- AND IT MUST keep context fill and cost exactly as today

#### Scenario: A later report has no window

- GIVEN kept readings for both windows
- WHEN the next report's `rateLimits` is empty, or omits a window
- THEN that window has no reading
- BUT it must NOT keep showing the earlier value as current

### FR-2: The `usage` row and its reset line (amended by JC, 2026-12-14, T5 pivot and Amendment 4)

The pane SHALL show two lines under `ctx` and above `session` (Amendment 4, JC 2026-12-14; design §8):

1. **The `usage` row.** In the label column it reads `usage`, then a `week` part and a `5h` part, joined by ` · `. Each part is the window's name, a bar and `<p>%` rounded to a whole number.
2. **The reset line.** The label column is blank. Each window's `resets <t>`, the time left to reset, starts under that window's name on the `usage` row when the width allows. It is always drawn: no width or ladder step removes it.

*Superseded (Amendment 3): the reset parts on the `usage` row itself, dropped first when the row did not fit.*

#### Scenario: Current readings

- GIVEN current readings week = 31 (resets in 3 days) and 5h = 42 (resets in 2 hours)
- WHEN the pane draws wide enough for every part
- THEN the `usage` row shows `week`, a bar, `31%`, then ` · `, `5h`, a bar, `42%`
- AND the reset line shows `resets 3d` under `week` and `resets 2h` under `5h`, with ` · ` under the `usage` row's ` · ` («Segunda línea aprobada: resets 38m · resets 58m alineados bajo cada ventana», JC 2026-12-14)
- AND IT MUST colour each bar and each `<p>%` with the `ctx` row's tones (warning from 80%, error from 95%)

#### Scenario: No reading

- GIVEN no reading for a window (empty `rateLimits`, missing or non-finite percent, or a reset time in the past)
- WHEN the pane draws
- THEN that window's part on the `usage` row reads `<window> —` (for example `week — · 5h` with its bar and `42%`)
- AND that window's place on the reset line shows `—`, aligned like a reset time («Ventana sin lectura: mostrar —», JC 2026-12-14), for example `—      · resets 58m` under `week — · 5h ━───── 22%`
- BUT it must NOT show `0%` or an empty bar for that window

#### Scenario: Narrow pane

- GIVEN a pane too narrow for a line
- WHEN the pane draws
- THEN each of the two lines is cut with `…` on its own, even inside the `5h` part
- BUT the reset line must NEVER be dropped, and the `usage` row must NEVER drop its bars, at any width or ladder step (JC, 2026-12-14)
- AND the order is written in `docs/plugins/akili-panel.md`
- AND IT MUST NOT change the ladder step of any other row
- AND IT MUST keep `Next` visible at the default pane height, as today

#### Scenario: Short pane (JC, 2026-12-14)

- GIVEN an 18-row pane with the layout JC checked in T5 item 10 (the kit's 18-row fixtures pin the same layout)
- WHEN the pane draws
- THEN the `usage` row and `Next` are both inside the visible rows
- BUT no AKILI title shows (accepted by JC)
- AND, because the reset line makes the body one row taller than 18, the `Akili <spec>` line and the branch line share one line, only when the pane is too short for the body («18 filas: especificación y rama en una sola línea cuando el panel es bajo», JC 2026-12-14)
- BUT no row is hidden: the reset line, `model` and the blank row above `Next` all stay («no lo ocultes, más bien hagamos una distribución bien organizada», JC 2026-12-14)
- AND at full height the header keeps its two lines

### FR-3: Per-window alert threshold setting

A person SHALL be able to set, show and clear a separate threshold for each window through `/akili-panel`:

| Input | Result |
|---|---|
| `/akili-panel alert week <n>` / `/akili-panel alert 5h <n>` | Sets that window's threshold to `<n>` and answers with the new setting |
| `/akili-panel alert week off` / `/akili-panel alert 5h off` | Turns that window's alert off |
| `/akili-panel alert off` | Turns both off |
| `/akili-panel alert` | Answers with both current settings |
| `/akili-panel` (no argument) | Opens the pane exactly as today |

The setting SHALL persist across sessions and projects on that machine, because the allowance is the account's, not a project's. Off is the default for both windows.

#### Scenario: Set and show

- GIVEN no threshold set
- WHEN the person runs `/akili-panel alert week 80`, then `/akili-panel alert`
- THEN the answer to the second command shows week 80 and 5h off
- AND IT MUST still show week 80 in a new session

#### Scenario: Plain open unchanged

- WHEN the person runs `/akili-panel` with no argument
- THEN the pane opens, with no setting change and no alert answer

### FR-4: Validation

The plugin SHALL accept a threshold only as a whole number from 1 to 100, and SHALL reject every other value with a message naming the accepted form, leaving the stored setting unchanged.

#### Scenario: Rejected values

- GIVEN week set to 80
- WHEN the person runs `/akili-panel alert week <v>` with `v` in `abc`, `0`, `-1`, `101`, `80.5` or an empty value, or names a window other than `week` or `5h`
- THEN the answer is a rejection naming the accepted form (`week|5h`, `1-100` or `off`)
- BUT it must NOT change the stored setting (week stays 80)
- AND IT MUST NOT open the pane or raise an alert as a side effect

### FR-5: Once per crossing

With a threshold set for a window, the plugin SHALL show one toast when a current reading for that window reaches the threshold while the alert is armed. The toast names the window, the reading and the threshold. It fires whether or not the pane is open, and it does not open the pane.

#### Scenario: One toast, then quiet

- GIVEN week threshold 80, armed
- WHEN week readings 79, 81, 85, 90 arrive in turn
- THEN exactly one toast shows, at 81
- BUT it must NOT show again at 85 or 90

#### Scenario: Re-arm below the threshold

- GIVEN week threshold 80 has fired at 81
- WHEN readings 70 then 82 arrive
- THEN a second toast shows at 82

#### Scenario: Re-arm on window reset

- GIVEN week threshold 80 has fired, and the next reading is still at or above 80
- WHEN that reading's reset time differs from the one at which the alert fired
- THEN a toast shows for the new window

#### Scenario: Re-arm on a threshold change (added by JC, 2026-12-11)

- GIVEN week threshold 80 has fired at 85
- WHEN the person sets the week threshold to 90, and a reading of 92 arrives
- THEN a toast shows, naming threshold 90
- BUT setting the same number again must NOT re-arm it, and the other window's alert must NOT change

#### Scenario: Already above at start

- GIVEN 5h threshold 50 and a first reading of 60 in a new session
- WHEN the session's first usage report arrives
- THEN one toast shows

#### Scenario: Windows are independent

- GIVEN week 80 and 5h 90
- WHEN week reaches 81 and 5h is at 85
- THEN only the week toast shows
- AND IT MUST track armed or fired for each window on its own

#### Scenario: No alert without a current reading or a threshold

- GIVEN a window with no threshold set, or with no reading
- WHEN usage reports arrive
- THEN no toast shows for that window
- BUT it must NOT treat "no reading" as a reading below the threshold for re-arming. A gap leaves the armed or fired state as it was

### FR-6: Fail open, block nothing

The plugin SHALL keep its read-only, pass-through contract with the host:

- every hook except `/akili-panel` awaits `next(e)` once and returns its result unchanged;
- reading, drawing and alerting run after the event, through `later()`;
- a failed or malformed usage report, a failed store read or write, or a failed toast is logged at most and never reaches the event, the command or the person as an error. **One exception (JC, 2026-12-10, judgment C-4):** when `/akili-panel alert …` cannot read or save the thresholds, its own answer is `Usage alert not saved: <reason>`, so the person knows the setting did not change. That answer is the command's text, never a thrown error, and the store is left unchanged.

#### Scenario: Malformed report

- GIVEN a usage report whose `rateLimits` is not an array, or whose entries lack fields
- WHEN the plugin processes it
- THEN both parts of the `usage` row read `—`, and no toast shows
- BUT it must NOT throw into the hook, change the event, or deny anything

#### Scenario: Nothing denied

- THEN no hook returns a deny, rewrites an event (`next({…})`), or listens to `agent.spawn`

### FR-7: Alert state per session

The armed or fired state SHALL live in the session, not in the store. A new session starts armed for each window, so FR-5's "already above at start" fires once per session at most.

#### Scenario: New session

- GIVEN week fired in session A
- WHEN session B starts with week still above the threshold
- THEN session B shows one toast

### FR-8: Contract and docs stay true

The spec SHALL leave the plugin's stated contract true, and SHALL record how the alert setting fits it:

- `test/akili-panel-contract.test.js` passes. Its hook set, its single registered command `akili-panel`, its `$.fs` allow-list (`list`, `exists`, `read`) and its bans stay as they are. **Widened by JC, 2026-12-10 (judgment C-1, C-2).** These are the only changes allowed, and none may be looser:
  - The `$.ui.toast(` count goes from exactly 1 to exactly 2: the existing call in `press`, and one in the alert-check function. Each call is asserted to sit in its own function's body.
  - The closed atom list goes from seven to exactly eight: the existing seven in their order, then `alerts`.
  - The alert-check function is asserted to be called only from the two usage functions that are already restricted to `later()`: the copy after a usage report, and the reset after `/clear` or resume.
- `docs/plugins/akili-panel.md:3` keeps its claim about project files and processes, and gains the fact that the plugin keeps its own settings (the remembered spec and the alert thresholds) in Claude Code's plugin store, outside the project.
- `docs/plugins/akili-panel.md` documents the `usage` row, its narrow-pane order, the alert command forms, and the limits: readings come from the last response, lag, cover the whole account, and are informational. Nothing is paused or stopped.

#### Scenario: Contract test unchanged in force

- WHEN `node --test test/akili-panel-contract.test.js` runs
- THEN every existing assertion passes with its bound unchanged, except the two bounds widened above (toast count 1 → 2, atom list 7 → 8), each set to exactly its new value

### FR-9: Release notes

`CHANGELOG.md` SHALL gain an `Unreleased` entry, and `plugin.json` a minor version (`1.1.5` → `1.2.0`). No npm release, tag or publish is part of this spec.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | No extra model call and no network call to obtain readings. Readings come only from the host's usage report |
| NFR-2 | Nothing about usage or the person leaves the session: no network, no file outside the plugin store |
| NFR-3 | Fail open (FR-6): a host without `rateLimits` behaves like today, plus one `usage` row reading `week — · 5h —` and a reset line with no time |
| NFR-4 | No toast flood: at most one toast per window per crossing (FR-5), and none without a threshold |
| NFR-5 | The alert evaluator is pure (inputs → state and toasts) and is tested without the host |

## 8. Defect Classes And Their Gates

| Defect class | Gate |
|---|---|
| Wrong reading kept, stale value kept, wrong kind kept | Unit tests on the pure reading extractor and the panel harness (`npm test`) |
| `0%` shown for no reading; expired reset still shown as current | Row tests (`npm test`) |
| Alert floods, misses a crossing, fails to re-arm, or re-arms on a gap | Evaluator table tests (`npm test`) |
| Bad threshold accepted, or a good one stored wrongly | Command tests in the panel harness (`npm test`) |
| Read-only contract broken (deny, rewritten event, work in the dispatch) | `test/akili-panel-contract.test.js` |
| The `usage` row pushes `Next` off the default or an 18-row pane, or breaks the narrow-pane ladder | Row-count and ladder tests in the panel harness (`npm test`); the **real-pane look** has no automated check, so it is a numbered human check at the HITL pause (no screen capture) |
| Host's real `rateLimits` shape differs from the one the code expects | Premise Ledger row settled by a live probe at execute; the toast's real appearance in Claude Code is a numbered human check at the HITL pause |
| Docs or CHANGELOG overstate the shipped behaviour (KZ-002) | Quote-check at HEAD by the Reviewer; no automated check |

## 9. Requirement ID Index

| ID | Title |
|---|---|
| FR-1 | Keep the two readings from every usage report |
| FR-2 | The `usage` row and its reset line (was `week` and `5h` rows; JC, 2026-12-14; reset line by Amendment 4) |
| FR-3 | Per-window alert threshold setting |
| FR-4 | Validation |
| FR-5 | Once per crossing |
| FR-6 | Fail open, block nothing |
| FR-7 | Alert state per session |
| FR-8 | Contract and docs stay true |
| FR-9 | Release notes |
| NFR-1 … NFR-5 | §7 |
