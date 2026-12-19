# Design: usage-guard-panel

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/usage-guard-panel` |
| Depth | Standard, kept compact |
| Status | **Approved** by JC, 2026-12-10: «Option 2: fold R-1, R-3, R-4, R-5 and R-6 as post-review fixes (not re-judged), then go to Phase 3». Judgment-day `JUDGMENT: APPROVED ✅` after round 1; R-1 … R-6 are fixed, not re-judged (`judgment.md`) |
| Date | 2026-12-09, revised 2026-12-10 |
| Requirements | `requirements.md`, approved by JC 2026-12-09 and amended 2026-12-10 (FR-6 exception, FR-8 widened) |
| Round-1 fixes | C-1, C-2, C-3, C-4, W-1 … W-6, S-1, S-8, S-10, S-11 (JC, 2026-12-10). Each change below carries its finding ID |
| Verified at | `37baac4` |
| API authority | `types/claude-code.d.ts` of the bundled `plugin-authoring` skill, Claude Code **2.1.341**, at `/private/tmp/claude-501/bundled-skills/2.1.341/6ce3acba10529eac645f2eb331a3df94/plugin-authoring/types/claude-code.d.ts` (31,938 lines). Cited below as `types:<line>`. The path is per process, so re-run `grep -n "export type SessionRateLimit"` on a fresh load to find it again |
| Stack | Node.js (`package.json`) → no packaged skill. JSX function-hook plugin: `none — project conventions` (the parent panel specs) |
| Architecturally significant | No. One plugin extended in place, with no new module, service, integration or persistence topology. `software-architect` and `diagram-design` are not loaded |
| UI | Terminal pane rows only, following the `ctx` row's established pattern. No new direction, so `impeccable-bridge` is not loaded and no mockup is made (proposal Q5) |

## 2. Executive Summary

- **Data:** `usageFrom` gains the `rateLimits` argument. It keeps `five_hour` and `seven_day` as `{ percent, resetsAt }`, with `resetsAt` held in milliseconds, under a new `limits` field of the existing `usage` atom. All three read paths already call `usageFrom`, so each one keeps the readings.
- **Rows (amended 2026-12-14, T5 pivot and Amendment 4, §8):** one pure builder in `flow.mjs`, `usageRows` (was `usageRow`), returning two lines: `usage  week <bar> 31% · 5h <bar> 42%`, then a reset line with `resets 3d` under `week` and `resets 2h` under `5h`, always drawn. *Superseded (Amendment 3): `resets <t>` on the `usage` row, dropped when the row did not fit.* Like `model`, it sits outside `governedRows`, so it never moves a ladder step; it fits itself. *Superseded: two rows, `week` and `5h`, inside `governedRows`.* `paneRows` takes `now` from `view.refreshedAt`, the time of the last 30 s refresh. That field is written today (`register.jsx:48`) but read nowhere, so this adds one read inside `paneRows`. The `view` atom already reaches it (R-4). A passed `resetsAt` therefore reads `—`, and the reset part is relative (`3d`, `2h`, `40m`). The render gains no host call (C-3).
- **Setting:** the `/akili-panel` hook, which already answers without `next` (`register.jsx:207`), routes args whose first word is `alert` to a pure parser and keeps the plain open path. Thresholds are stored under one `$.store` key, `usage-alert`, written with `ifVersion` so two sessions cannot silently overwrite each other (S-8).
- **Alert:** a pure evaluator `alertStep({ readings, thresholds, state, now })` returns `{ state, toasts }`. It runs from `copyUsage` inside `later()`, inside the `update` of a new session atom `alerts`, so two overlapping checks cannot both toast (W-1).
- **Contract:** the hook set, the registered command, the `$.fs` allow-list and the bans all stay. Under amended FR-8, the contract test widens exactly two bounds: toasts 1 → 2 and atoms 7 → 8. It also gains one tightening assertion, that `checkAlerts` is called only from `copyUsage` and `resetSums` (C-1, C-2, W-6).
- **(b) The real shape is settled twice:** the host types (verified, P-1) and a **live probe at T1** (P-2) before T2 builds on it.

## 3. Architecture Overview

```text
session.start ─┐                      ┌─ usage atom { ctx…, usd, limits: { '5h', week } }
session.measure├─ later → copyUsage ──┤
/clear|resume ─┘   (usageFrom)        └─ checkAlerts → alertStep (pure) → $.ui.toast × n
                                                  ▲ thresholds: $.store 'usage-alert'
                                                  ▲ state: alerts atom (session), stepped inside update()
/akili-panel <args> ── own hook ── args starts 'alert' ? parseAlertArgs → $.store (ifVersion) / answer { text }
                                 : openPane (unchanged)
ui.render Pane ── paneRows({ view, usage, … }) → ctx, usage, usage-resets, session, model, Next
                  (now = view.refreshedAt; no new read, no host call)
```

## 4. Extended Directory Structure

| Path | Change |
|---|---|
| `.claude/skills/akili-panel/hooks/flow.mjs` | `limitsFrom`, `usageRows` (the `usage` row and its reset line, outside `governedRows`; 2026-12-14, Amendment 4), its `paneRows` placement, `now` (from `view.refreshedAt`) for the row (W-5), `parseAlertArgs`, `alertStep`, `STRINGS` entries. New `STRINGS` functions must survive the `('a','b')` call at `test/akili-panel-flow-coverage.test.js:545` |
| `.claude/skills/akili-panel/hooks/register.jsx` | `usageFrom(context, cost, rateLimits)`, `copyUsage` → `checkAlerts`, `resetSums` (S-10), the `alerts` atom, `/akili-panel` args routing, the `argumentHint` on the registration (W-4), `PANE_ROWS`. The render block is unchanged (C-3) |
| `.claude/skills/akili-panel/types/index.d.ts` | `AkiliPanelUsage.limits`, `AkiliPanelAlerts` |
| `.claude/skills/akili-panel/tests/panel.test.tsx` | Engine-kit cases: limits from `measure`, the command forms, one toast per crossing |
| `test/akili-panel-flow.test.js`, `test/akili-panel-flow-coverage.test.js` (new cases may go in a new `test/akili-panel-usage.test.js`) | Pure function tests, and the updated row pins listed in P-11 (W-3) |
| `test/akili-panel-contract.test.js` | Exactly the amended FR-8 changes (§9): `:134-139` toast count 1 → 2, with a body check for `checkAlerts`; `:148-150` atom list + `alerts`; one new assertion that `checkAlerts(` appears only in the bodies of `copyUsage` and `resetSums`. Nothing else changes |
| `.claude/skills/akili-panel/README.md:5` | `Version 1.1.5` → `1.2.0` (W-3) |
| `docs/plugins/akili-panel.md`, `.claude/skills/akili-panel/README.md` | The "only reads" sentence extended, the rows, the narrow order, the alert command and its limits |
| `.claude/skills/akili-panel/.claude-plugin/plugin.json`, `CHANGELOG.md` | `1.1.5` → `1.2.0`, an `Unreleased` entry |

## 5. Data Model

| Holder | Field | Shape | Lifetime |
|---|---|---|---|
| `usage` atom (shape `usage-1`, kept) | `limits` | `{ '5h'?: { percent, resetsAt? }, week?: { percent, resetsAt? } }`, where `percent` is the raw `percentUsed` and `resetsAt` is in ms | Session; replaced by every usage report (FR-1) |
| `alerts` atom (new, shape `alerts-1`, the 8th atom under amended FR-8) | per window | `{ fired: boolean, threshold?: number, resetsAt?: number }`; initial value `{}` = both armed | Session (FR-7). `startSession` first writes it back to armed (`{}`) with one blind write that does not read (R-1). So a new, resumed or forked session starts armed, whatever the host keeps. A hot reload re-runs `session.start` too, and re-arms the same way: at most one repeat toast per window, accepted. What `/clear` does to it is P-13 |
| `$.store` key `usage-alert` | thresholds | `{ week: 1..100 \| null, '5h': 1..100 \| null }`, absent = both off | Machine-wide, every session and project (FR-3). Written read-versioned then `set(…, { ifVersion })` (`types:4862-4885`), S-8 |

**Kept vs dropped (FR-1):**

| Input | Kept as |
|---|---|
| `kind` `five_hour` / `seven_day` with finite `percentUsed` in 0–100 | that window, with `percent` |
| `resetsAt` parseable ISO | `resetsAt` ms. An unparseable value is dropped and the percent kept |
| Any other kind, a non-finite or out-of-range percent, or a non-array `rateLimits` | nothing (the window is absent) |
| A duplicate kind | the first entry |

The atom keeps shape `usage-1`. An old value without `limits` reads as "no reading", which is FR-2's correct output, so a shape bump would only discard `ctx` and `usd` for nothing (DD-6).

## 6. API Design (command surface)

| Args (trimmed, case-insensitive, whitespace-split) | Answer `{ text }` | Store |
|---|---|---|
| `''` | `openPane` (unchanged) | — |
| first word not `alert` | `openPane` (unchanged: today any args open the pane) | — |
| `alert` | `Usage alerts: week <n>% \| off · 5h <n>% \| off` | read |
| `alert off` | `Usage alerts off.` + the status line | both `null` |
| `alert week\|5h off` | status line | that window `null` |
| `alert week\|5h <n>`, `n` matching `^\d+$` and 1 ≤ n ≤ 100 | status line | that window `n` |
| anything else after `alert` | `Usage alert not changed. Use: /akili-panel alert [week\|5h] <1-100\|off>` | untouched |
| store read or write rejects | `Usage alert not saved: <reason>`, the FR-6 exception (C-4). Claude Code starts its reason with the plugin's name, so the person reads `Usage alert not saved: akili-panel: …`, for example `Usage alert not saved: akili-panel: $.store.set: store down` (JC, 2026-12-11; observed in the test kit) | untouched (the store writes nothing on reject, `types:4859-4861`) |
| the `ifVersion` write answers `isSet: false` (another session changed the key between this read and write) | `Usage alert not saved: changed in another session. Try again.` (S-8) | untouched |

**Toast text** (wording accepted by JC, 2026-12-10): `Usage alert: <week|5h> at <n>% (threshold <t>%)`, with `<n>` rounded for display only, for example `Usage alert: week at 81% (threshold 80%)`.

The answer never opens the pane and never raises a toast (FR-4). A store failure reaches the person only through this answer, never as a thrown error. Every other store path stays silent, per FR-6 (C-4).

The registration gains `argumentHint: '[alert week|5h <1-100|off>]'` (`types:2616`, `CommandSpec.argumentHint`), so the form shows in the typeahead (W-4). The registered command list stays `akili-panel` only. Whether the host really delivers the typed words in `e.args` to this hook is P-14. A new threshold takes effect at the next usage report: `session.measure` fires after each main-thread turn (`types:6847-6849`).

## 7. Backend Module Design (hooks)

| Hook | Change | Contract |
|---|---|---|
| `session.start` → `startSession` | `copyUsage($, await $.session.usage())` now also keeps `limits`. The registration gains the `argumentHint`. Its first write is `update($, alerts, () => ({}))`, a blind write that does not read the atom, before `copyUsage` runs (R-1). A check in flight from an earlier event can still land after it, and the worst case is one toast that would have shown anyway. The read-in-`update` rule of W-1 is unchanged | Inside `later()` as today |
| `session.measure` | `copyUsage($, e)`. `e.rateLimits` is in `SessionMeasureInput` (`types:17622`) | Unchanged block text |
| `session.end` (clear/resume) → `resetSums` | The `:128` strip also drops `limits`, so a failed or hanging re-read leaves no stale reading. The `:131` write, which builds the object by hand, adds `limits` from the fresh read. Then `checkAlerts` runs on it, as `copyUsage` does (S-10) | Inside `later()` as today |
| `command.run { command: 'akili-panel' }` | `($, e) => alertArgs(e.args) ? alertCommand($, e.args) : openPane($)` | The own block: answers without `next`, as today (P-4) |
| `ui.render Pane` | **Unchanged.** `paneRows` already receives `view`, and gains one read of `view.refreshedAt` as `now`. It is written today but read nowhere (R-4). Flow tests cover both cases, `refreshedAt` set and absent (`register.jsx:48`, set from `$.clock.now()` on every refresh while the pane is up). Before the first refresh `view` is `null`, so `now` is absent and no expiry check runs. A reading can look up to 30 s old, which the minute-resolution reset part cannot show (C-3) | Not a passing hook. The NFR-4 render test at `contract.test.js:154-157` passes unchanged |

`checkAlerts($, limits)` reads the thresholds from the store first. It then runs `alertStep` **inside** `update($, alerts, fn)`, keeping the `toasts` of the last `fn` call (`update` may re-run `fn` on a version miss, `types:23484-23486`), the same capture pattern as `press` (`register.jsx:170-173`). Only after `update` resolves does it call `$.ui.toast(text, { timeoutMs: 10000 })` for each kept toast. If two checks overlap, the second `fn` sees the first one's `fired: true` and returns no toast (W-1). The whole call is wrapped: any rejection goes to `$.ui.log` and stops (FR-6). `checkAlerts` is called only from `copyUsage` and from the end of `resetSums`, both of which run only inside `later()` (W-6).

**`alertStep` rules, per window (FR-5, FR-7):**

| Threshold | Reading | State before | Toast | State after |
|---|---|---|---|---|
| off | any | any | no | unchanged |
| set | none (absent or expired) | any | no | unchanged (a gap neither re-arms nor fires) |
| set | `percent < t` | any | no | `fired: false` |
| set | `percent ≥ t` | armed | **yes** | `fired: true, threshold: t, resetsAt` |
| set | `percent ≥ t` | fired at the same threshold, same window | no | unchanged |
| set | `percent ≥ t` | fired at another threshold (JC, 2026-12-11) | **yes** | `fired: true, threshold: t, resetsAt` |
| set | `percent ≥ t` | fired, new window (incl. one side of `resetsAt` absent) | **yes** | `fired: true, threshold: t, resetsAt` |

**Threshold change (JC, 2026-12-11):** the fired state keeps the threshold it fired at, and the next check compares it with the stored one. Every open session therefore re-arms on its own, with no extra write from the alert command. Setting the same number again changes nothing, and neither does turning the alert off and back on at that same number, because "off" leaves the state unchanged.

**Same window vs new window (W-2):** two `resetsAt` values are the same window when they differ by **10 minutes or less**, and a new window otherwise. A real reset moves `resetsAt` forward by about the window's length (hours or days). Report-to-report jitter, if the host derives `resetsAt` from "now plus time left", stays within seconds. The tolerance rests on P-15, which is **OPEN (unverified)**: T1 could not settle it, and T5 item 9 owns it. If T5 shows a larger drift, the constant changes, and the rule stands.

The comparison uses the raw `percentUsed`, which has at most one decimal (`types:17962-17967`). So 79.6 shows `80%` but does not cross a threshold of 80. This is recorded in the docs.

## 8. Frontend / UX Component Architecture (pane rows)

**Amended by JC, 2026-12-14 (T5 pivot, item 10 failed):** one combined row replaces the `week` and `5h` rows. JC: «Pane fix = option 2, always one combined usage row … At 18 rows: keep the combined usage row and Next visible, no title.»

**Amended again by JC, 2026-12-14 (Amendment 3):** the label `usage` confirmed; bars back, «even if that means cutting the row when it doesn't fit»; the word `resets` shown. JC left the drop order to the Leader («decide the drop order sensibly and document it»).

**Drop order decided by JC, 2026-12-14 (overrules the Leader's order of reset parts, then bars, then cut):** «the bars are NEVER dropped. When the row doesn't fit: first drop the ' resets <t>' parts, then cut the row with '…', even if that cuts the 5h part. This applies at every width and every ladder step».

**Amendment 4, JC, 2026-12-14 (budget +150 lines and +2 rounds):** «dejemos entonces que aparezca más bien en una línea abajo, y que siempre aparezca, para que no pase eso que si se ensancha o no, y no aparece». Layout, JC verbatim: «Segunda línea con los tiempos alineados bajo cada ventana: resets 38m · resets 58m». It supersedes the Amendment 3 table and its reset-part drop step; the bars-never-dropped rule stands.

| Line | Id | Full | Too wide | No reading |
|---|---|---|---|---|
| 1 | `usage` | `usage` in the label column, then `week ━━──── 31% · 5h ━━━─── 42%` | cut with `…` (`fitParts`), even inside the `5h` part; the bars stay | that window's part reads `week —` or `5h —`, with no bar |
| 2 | `usage-resets` | blank label column, then `resets 3d` starting under `week`, ` · ` under line 1's ` · `, and `resets 2h` starting under `5h` | cut with `…` on its own; never dropped | `—` in that window's place, aligned the same way (JC, 2026-12-14) |

- **Alignment (JC, 2026-12-14: «Segunda línea aprobada: resets 38m · resets 58m alineados bajo cada ventana»):** each window's entry on line 2 starts at the column where its name starts on line 1, and line 2's ` · ` sits at the column of line 1's ` · `. Full: `usage            week ━───── 20% · 5h ━───── 22%` over `                 resets 38m      · resets 58m`. The columns come from line 1's text as drawn, so they follow the label column (17, or 13 from step 6) and the percent width.
- **No reading on line 2 (JC, 2026-12-14: «Ventana sin lectura: mostrar —»):** that window's entry is `—`, aligned the same way: `usage            week — · 5h ━───── 22%` over `                 —      · resets 58m`. A reading with no reset time to show (no `resetsAt`, or no `now` before the first refresh, R-4) shows `—` as well, since line 2 is always drawn (Leader's reading of JC's answer, 2026-12-14, reported at the gate).
- **Short pane (JC, 2026-12-14: «18 filas: especificación y rama en una sola línea cuando el panel es bajo»):** when the body down to `Next` has more rows than the pane shows, the `Akili <spec>` line and the branch line are drawn as one line, `Akili  <spec>  ⎇ <branch>`, cut with `…` like any row. That happens only when no title fits, so the title rules are unchanged. At full height the header keeps two lines. No row is hidden («no lo ocultes»).
- **Order:** `rule-tokens`, `ctx`, `usage`, `usage-resets`, `session`, `model`, `gap`, `Next`. Within each line, `week` comes before `5h`: the longer window first (DD-2).
- *Superseded by Amendment 4 (kept for the record): the Amendment 3 table: full `week ━━──── 31% resets 3d · 5h ━━━─── 42% resets 2h`, reset parts gone when too wide or at step 4+, then the cut.*
- **Label column** 17, or 13 from step 6, the same as `ctx`.
- **Bars:** 6 cells each (`BAR.halfCells`), built like `ctx`'s bar: filled cells in `ctxTone`, empty cells `subtle`; a real 0 draws an empty bar. Two 12-cell bars would make the full row 80–84 columns.
- **Tones:** each bar's filled cells and each `<p>%` take `ctxTone` (warning ≥ 80, error ≥ 95), so the percent carries the window's colour as well. The window names, the reset parts and ` · ` keep the default tone.
- **Reset part:** `resets <t>` on the reset line (Amendment 4; it was ` resets <t>` after the percent): whole days ≥ 1 day (`3d`), else whole hours ≥ 1 h (`2h`), else minutes (`40m`), floor, `<1m` under a minute. It needs `now` (`view.refreshedAt`, R-4); with none, no reset part and no expiry check.
- **Drop order (Amendment 4, JC, 2026-12-14):** nothing is dropped from either line. Each line is cut with `…` on its own when it is wider than the pane. **The bars are never dropped**, at any width or ladder step: the row ignores `s.cells`, so step 5's half bars and step 7's no-bars do not reach it. The reset line ignores `s.window`, so step 4 no longer removes the reset times (DD-3 now applies to `<used>/<window>` only), and step 6 still narrows the label column to 13 on both lines. *Superseded: the Leader's order of reset parts, then bars, then the cut; then JC's Amendment 3 order of reset parts, then the cut.*
- **Width:** line 1 is 48 columns for `week 31% · 5h 42%`, and 50 at worst (`100%`). Line 2 is shorter than line 1 when aligned, so it is cut only where line 1 also is. Below that each line is cut with `…`, first inside the `5h` part. From step 6 the label column is 13, which takes 4 off each figure. So a pane narrower than about 48 columns cuts the lines. The row fits itself, as `modelRow` does (parent DD-5): it sits **outside** `governedRows`, so it never moves a ladder step for another row, and the ladder and its width pins are as before this spec (`test/akili-panel-flow.test.js:1177-1224`). *Superseded: two rows inside `governedRows`, with the step-1 fit width raised to 46 (T2); then one row without bars or the word `resets` (Amendment 2).*
- **Both lines always present**, like `ctx`. They count toward the title-size `n`, so `PANE_ROWS` 22 → 23 keeps the closed full layout's title and `Next` (P-12, DD-4; recounted from `paneRows` at the contract fixture). **Short pane:** in the layout of T5 item 10 the body becomes 19 rows; at 18 rows the joined header line (above) brings it back to 18, with `usage`, its reset line and `Next` visible and no title. The one-row AKILI title now needs 20 rows in that layout (was 19). *Superseded (Amendments 2 and 3): `PANE_ROWS` 22, and an 18-row body.*
- **Narrow drop order** (docs): `$`, the `session` row, `<used>/<window>`, half of every bar, the label column, then the bars. The `usage` row and its reset line are the exception: neither moves with the ladder; the row keeps its bars at every step, the reset line is always drawn, and each line is cut with `…` on its own (JC, 2026-12-14, Amendment 4).

## 9. Shared Contracts

| Contract | Before | After |
|---|---|---|
| `test/akili-panel-contract.test.js` hook list | 10 blocks | 10 blocks, unchanged |
| Registered commands | `akili-panel` | `akili-panel` |
| `$.fs` calls | `list`, `exists`, `read` | unchanged; nothing new touches `$.fs` |
| Functions allowed only inside `later()` (hook-block scan) | `startSession … runRefresh` (`test:57`) | unchanged. `checkAlerts` is never called from a hook block, so adding it to this list would assert nothing (W-6). Instead a new assertion checks that `checkAlerts(` appears only in the bodies of `copyUsage` and `resetSums`, both already on the list. The scan skips the `async function checkAlerts(` definition line (R-6) |
| `$.ui.toast(` count | exactly 1, in `press` (`test:134-139`) | exactly 2: one in `press`, one in `checkAlerts`, each asserted in its own body (amended FR-8, C-1) |
| Closed atom list | 7 (`test:148-150`) | exactly 8: the seven in order, then `alerts` (amended FR-8, C-2) |
| Render host calls | `['ui.resolve']` (`test:154-157`) | unchanged (C-3) |
| `docs/plugins/akili-panel.md:3`, `README.md:3` "only reads" | project files and processes | same claim, plus: «It keeps its own settings (the spec it last showed per project and the usage alert thresholds) in Claude Code's plugin store, outside the project.» (P-6) |

**How the alert setting fits the contract (JC's ask):**
- The `/akili-panel` block is the contract test's one `own` block, so it is excluded from `passing`. That rule is at `test/akili-panel-contract.test.js:21-23`: `own: /command: 'akili-panel'/.test(firstLine)` and `passing = blocks.filter(… && !b.own)`. Its registration line is `register.jsx:207`, `on('command.run', { command: 'akili-panel' }, ($) => openPane($))`, which never calls `next`. So answering `alert …` there with `{ text }` is the same shape as today's open, and every pass-through assertion keeps its full force on the other nine blocks. The contract test widens only the two bounds JC approved (toasts, atoms), each to an exact value, and gains one tightening assertion. No assertion becomes looser than "exactly".
- `$.store` is not a project file. It is «a JSON file of the plugin's own under the user's Claude Code configuration directory, which sessions share» (`types:4857-4859`), and the plugin already writes it (`register.jsx:89-100`). The contract test bans `$.fs` writes, `$.prompt.`, `$.session.append` and `$.process`, and it says nothing about `$.store`. So the sentence's claim about project files stays true. The docs gain the store fact so the word "only reads" does not overstate (KZ-002).

## 10. Design Decisions

| DD | Decision | Rejected | Requirement |
|---|---|---|---|
| DD-1 | Keep limits in the existing `usage` atom through `usageFrom`, the one path all three reads share | A separate `limits` atom (a fourth writer to keep in step) | FR-1 |
| DD-2 | **Amended by JC, 2026-12-14 (T5 pivot):** one combined `usage` row between `ctx` and `session`, `week` before `5h`, outside the ladder | Two rows (an 18-row pane lost `Next`, T5 item 10); give-way rows on short panes (option 1, not chosen); `Next` above the usage rows (option 3) | FR-2 |
| DD-3 | Relative reset time (proposal Q4), on its own always-drawn line since Amendment 4 (JC, 2026-12-14); *superseded: dropped with `<used>/<window>` at step 4* | An absolute date (wider, and time-zone bound) | FR-2 |
| DD-4 | `PANE_ROWS` 21 → 23 (two rows, T3), → 22 (one row, Amendment 2), → 23 again (the reset line, Amendment 4; recounted from `paneRows`) | Keep 21 and let the title shrink in every full layout | FR-2 |
| DD-5 | Thresholds read from `$.store` on each check, not cached | A session cache (a change from another session would go unseen until restart) | FR-3 |
| DD-6 | Keep shape `usage-1` | Bump to `usage-2` (discards `ctx`/`usd` on reload for no gain) | FR-1 |
| DD-7 | Pure `alertStep` in `flow.mjs`, the host-free module the flow tests import | Logic inside `register.jsx` (testable only in the engine kit) | NFR-5, and Phase 2 reuse |
| DD-8 | Floating toast with `timeoutMs: 10000` | `place: 'bar'` (it can wait behind other lines, `types:20702-20708`); the 4 s default (easy to miss) | FR-5 |
| DD-9 | Only `alert` as a first word routes to settings; any other args still open the pane | Rejecting unknown args (a reversion of today's open-on-any-args) | FR-3 |

**Reversion challenge (Step 2.3):** no DD removes, disables or inverts shipped behaviour. DD-4 grows the requested height, and DD-9 exists to avoid a reversion. Nothing to challenge.

## 11. Premise Ledger

Count: 16 rows. 11 verified, 5 `UNVERIFIED` (2 High: P-2, P-14; 3 Low: P-12, P-13, P-15) at specify. After T1 (2026-12-10): 12 verified (P-14 added), P-2 verified on the `session.measure` path only, and 4 rows `UNVERIFIED` (P-2's start-read half, High; P-12, P-13, P-15, Low). After T5 (2026-12-19): P-12 settled at 23 (counted from `paneRows`, Amendment 4); P-2's start-read half observed by JC in an interactive session (T5 item 1); P-13 observed (0 toasts after `/clear`); only P-15 stays OPEN (unverified).
Blast-radius triggers: `live-path` (the `/akili-panel` command and the usage read paths), `shared-state` (the `$.store` shared with `recordKept`; the `usage` atom read by `paneRows`), `consumer` (exported `paneRows` / `STRINGS` / row ids, and the docs sentence).

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | A rate-limit entry is `{ kind: string, percentUsed: number, resetsAt?: string }`. `kind` is `five_hour`, `seven_day` or a gateway's `spend_limit`. `percentUsed` is 0–100 with at most one decimal, past 100 only on an exceeded spend limit. `resetsAt` is ISO 8601 | data-env | `types:17956-17972` (Claude Code 2.1.341) | `37baac4` | `limitsFrom` and the kept-vs-dropped table change (High) | — |
| P-2 | A live subscription session on this account delivers non-empty `rateLimits` with `five_hour` and `seven_day` in the P-1 shape, through both `$.session.usage()` and `session.measure` | data-env | **`session.measure` path verified at T1** (2026-12-10, `claude -p --model haiku`, `execution.md` T1): `probe.log:494` `probe-usage:measure [{"kind":"five_hour","percentUsed":4,"resetsAt":"2026-12-10T22:00:00.000Z"},{"kind":"seven_day","percentUsed":14,"resetsAt":"2026-12-14T17:00:00.000Z"}]`. **`$.session.usage()` at `session.start`:** observed by JC at T5 item 1 (2026-12-14, interactive session): «before the first prompt, week and 5h already showed a percentage». Not seen in a log. It returned `[]` in both T1 headless runs (`probe.log:331`, `probe-args.log:315`), as in the earlier probe (archived panel design P-23) | `37baac4` (measure path) | A different shape → Pivot before T2. Always empty → the rows ship with only their `—` path proven, and the non-empty look moves to the T5 HITL check (High) | **T1 live probe** (§12), as its first step, before T2 |
| P-3 | `rateLimits` is empty off a subscription or before the first reading, and the host leaves out a figure it lacks rather than zeroing it | data-env | `types:17619-17622`, `types:18431-18434`, `:18454-18457` | `37baac4` | The `—` rule would need another trigger (Low) | — |
| P-4 | The `/akili-panel` hook answers without calling `next`, and the contract test exempts exactly that block | live-path | `register.jsx:207` `on('command.run', { command: 'akili-panel' }, ($) => openPane($))`; `test/akili-panel-contract.test.js:21-23` (`own` / `!b.own`) | `37baac4` | The alert command would need another seat, and the contract test would need a stated change (High) | — |
| P-5 | `e.args` is everything after the command name as typed, `""` when nothing was | live-path | `types:2503-2507` (`CommandRunInput.args`) | `37baac4` | The parser input changes (Low) | — |
| P-6 | `$.store` is the plugin's own JSON file in the user's Claude Code configuration directory, shared by sessions. A write that cannot get the lock rejects with nothing written | data-env | `types:4857-4861` | `37baac4` | The docs sentence and DD-5 change (Low) | — |
| P-7 | The existing store writer prunes only keys starting `spec:`, so a `usage-alert` key survives it | shared-state | `register.jsx:89` (`.filter((k) => k.startsWith('spec:'))`), `:100` (deletes only keys of `entries`, built from that filtered list) | `37baac4` | Thresholds could be deleted by spec pruning (High) | — |
| P-8 | `session.measure` fires after each main-thread turn and when a window moves a whole point. `e.rateLimits` carries the windows the last response reported | live-path | `types:6847-6849`, `types:17617-17622`, `:17636` | `37baac4` | Readings would refresh less often; no decision changes (Low) | — |
| P-9 | `$.ui.toast(text, { timeoutMs })` is available from any hook. `key` and `priority` require `place: 'bar'` | data-env | `types:10379-10389`, `types:20696-20720` | `37baac4` | DD-8 changes (Low) | — |
| P-10 | FR-7's ladder measures `governedRows`. `stepShape` drops `usd` at step 2, `session` at 3, `window` at 4, half bars at 5, the 13-column label at 6 and bars at 7 | location | `flow.mjs:563-573` (`stepShape`), `:685-693` (`governedRows`), `:697-704` (`ladderStep`) | `37baac4` | The §8 drop table changes (Low) | — |
| P-11 | Readers of the changed contracts (row ids and order, `paneRows`, `STRINGS`, the `usage` atom, the "only reads" sentence) are exactly the files listed in tasks' `Consumers` | consumer | `grep -rln "usageFrom\|ctxRow\|governedRows\|usage-1\|rateLimits\|PANE_ROWS\|ladderStep\|paneRows\|AkiliPanelUsage\|STRINGS\b" test .claude/skills/akili-panel docs/plugins scripts .github` → `test/akili-panel-test-phase.test.js`, `test/akili-panel-flow.test.js`, `test/akili-panel-contract.test.js`, `test/akili-panel-flow-coverage.test.js`, and in the plugin `types/index.d.ts`, `hooks/register.jsx`, `tests/panel.test.tsx`, `hooks/flow.mjs`. `grep -rn "only reads" README.md docs .claude/skills/akili-panel/README.md CHANGELOG.md` (archive excluded) → `docs/plugins/akili-panel.md:3`, `.claude/skills/akili-panel/README.md:3`. Row pins, each read with `sed -n` (W-3): `test/akili-panel-flow.test.js:966-970` (exact id list), `:1009` (column-17 list), `:1016` and `:1128` (`['title','ctx','session','model']`), `:1413-1414` (empty-project ids), `:1717-1722` (closed ids, `closed.length, 21`); `.claude/skills/akili-panel/tests/panel.test.tsx:880` (`rows).toBe(21)`); `test/akili-panel-contract.test.js:134-139` (toast count), `:148-150` (atom list), `:164-176` (rows asked = `PANE_ROWS`); `test/akili-panel-flow-coverage.test.js:543-549` (every `STRINGS` function called with `('a','b')`); `.claude/skills/akili-panel/README.md:5` (`Version 1.1.5`) | `37baac4` | A missed pin fails after review (Low) | — |
| P-12 | `PANE_ROWS` 21 is the closed full layout's height, so two more always-present rows need +2 to keep the title and `Next` in it | other | **Settled by count** (`execution.md` T3 amendment 4): the closed full layout at the contract fixture counts 23 rows from `paneRows`, and `PANE_ROWS` is 23 (`register.jsx:16`); `test/akili-panel-contract.test.js` asserts rows asked = the closed layout. Before T3: `register.jsx:13` (comment «the closed full layout's height: Next stays inside it»), arithmetic not yet counted | branch, 2026-12-14 | DD-4's value changes (Low) | **T3**, first step: count the full-layout rows from `paneRows` and set `PANE_ROWS` from the count. Settled at 23 with two rows (T3); recounted by the T3 one-row amendment (2026-12-14), 22; recounted again by Amendment 4 (reset line): 23 |
| P-13 | After `/clear`, the `alerts` atom (no `lasts`) either keeps its value or returns to its initial armed value. Either outcome is acceptable: kept means no extra toast, and reset means at most one more toast per window. The docs state the latter as the worst case (S-11) | data-env | **Observed at T5 check 7** (2026-12-18, live Orca session with the branch plugin, run by the supervisor in tab `term_57e41d06` with JC's screen-read permission, result approved by JC 2026-12-19, `execution.md` *T5 re-check after Amendment 4* and *Answers to the T5 checklist FAIL*): `/akili-panel alert week 2`, one prompt → the toast `Usage alert: week at 4% (threshold 2%)`; then `/clear` and one prompt, screen polled every 3 s for 75 s → **0 toasts**. That fits the kept-value branch (the atom keeps its value across `/clear`). Observed once, on one window, so the docs keep the worst case (at most one more toast per window). Before T5, primary sources pointed both ways: `/clear` "goes on under a new session id, and no `session.start` fires for it" (`types:17295-17296`), and `$.state` is "held by the host for the session" (`types:4903`), which suggested a reset; `types:19115-19117` names only `lasts` values as ones "`/clear` starts without", and is silent on plain values. `register.jsx:35-36` is a comment (secondary) | branch plugin 1.2.0, live (2026-12-18) | Only the docs' worst-case sentence changes; no decision does (Low) | **T5** check 7: observed, 0 toasts after `/clear` |
| P-14 | Typing `/akili-panel alert week 80` reaches the own hook with `e.args === 'alert week 80'`. The dispatch chain is: host command dispatch → the hooks matching `akili-panel`. The own hook is at `register.jsx:207`. `OTHER_AKILI` (`/^akili-(?!panel$)/`, `register.jsx:14`) excludes this command, so the `:209` hook never runs. The `model` matcher (`:215`) does not match. No other hook in this plugin rewrites args, and a hook above in another plugin may: «a hook rewrites it with `next({ ...e, args })`» (`types:2503-2506`), and «a hook above changed the arguments» (`types:2537-2538`) (R-3) | live-path | **Verified at T1** (2026-12-10, `execution.md` T1). `probe-args.log:427`: `probe-usage:args "alert week 80"`, logged from the probe's own `command.run` hook for `claude -p "/probe-usage alert week 80"`. `probe-args.log:428`: `answered command.run without next()`. The no-args case logs `""` (offline `claude plugin test` on the probe, JC's choice). Before T1, `CommandRunInput.args` was documented as typed (`types:2503-2507`, P-5), but every existing test ran the command with `args: ''` (W-4) | `37baac4` | FR-3's command surface needs another entry point → Pivot (High) | **T1**, always (R-2): a second headless run, `claude -p "/probe-usage alert week 80" --model haiku --max-turns 1`, logs `e.args` from the probe's own command hook. JC authorized it on 2026-12-10, two runs in total. If headless does not dispatch plugin commands, the interactive fallback (§12 step 3) covers it, and T2 waits until then |
| P-16 | The `usage` atom has exactly three writers and one reader in the plugin. The writers are `copyUsage` (`:122`, replaces the whole value), the `resetSums` strip (`:128`, drops the fill, keeps the rest) and the `resetSums` re-read (`:131`, builds the value by hand). The reader is the `ui.render` Pane hook (`:257`). Adding `limits` therefore needs: `usageFrom` for `:122`, the `:128` strip to also drop `limits`, the `:131` write to add `limits`, and `paneRows` to read it. No other reader drops or misreads the new field (judgment S-7) | shared-state | `grep -n "\$, usage\b\|, usage," .claude/skills/akili-panel/hooks/register.jsx` → `:122`, `:128`, `:131`, `:257` (4 hits, run 2026-12-10); `flow.mjs` takes `usage` only as the `paneRows` / `ladderStep` input (`flow.mjs:780`) | `37baac4` | A missed writer would keep stale `limits` or drop them silently; §7's `resetSums` row and T3's scope change (Low) | — |
| P-15 | Within one window, `resetsAt` stays within 10 minutes across successive reports, and a reset moves it by much more (W-2) | data-env | UNVERIFIED — confirm at source before relying on it. `types:17971` says only "ISO 8601"; nothing states its stability. T1 (2026-12-10) gave no start/measure pair, because the start read was `[]`. Two back-to-back measures 0.7 s apart gave a 0 s gap for both windows (`probe.log:494`, `:530`), and both values sit on whole-hour boundaries (`22:00:00.000Z`, `17:00:00.000Z`). That is a same-window sample only, so neither the 10-minute tolerance nor a reset is tested | — | The same-window tolerance constant changes (Low) | **OPEN (unverified)** after T1, kept open by JC 2026-12-10. Owner: **T5 item 9** |

## 12. How the `rateLimits` shape is validated before implementing (JC's ask b)

| Step | Source | Owner | Settles |
|---|---|---|---|
| 1 | The host types, read at this design: `types:17956-17972`, `:17610-17637`, `:18436-18457` | Done (P-1, P-3, P-8) | The contract shape |
| 2 | **Live probe, headless.** A throwaway `probe-usage` plugin in the session scratchpad (outside the repo), logging only `kind`, `percentUsed`, `resetsAt` and `changed` from `$.session.usage()` at `session.start` and from each `session.measure`. Run as `claude -p "Reply with the single word ok." --model haiku --max-turns 1 --plugin-dir <scratchpad>/probe-usage --debug-file <scratchpad>/probe.log` from an empty temp folder, on JC's subscription login | T1 | P-2 on headless |
| 3 | If step 2 logs `[]` (headless may carry no reading): the same probe in **one interactive session** JC starts with `claude --plugin-dir <scratchpad>/probe-usage --debug-file …`, sending one prompt. This is a HITL pause | T1 (JC) | P-2 interactive |
| 3b | Each logged report also records `resetsAt` per window, so two successive values settle P-15. **A second headless run** (JC authorized, 2026-12-10, R-2), `claude -p "/probe-usage alert week 80" --model haiku --max-turns 1 --plugin-dir <scratchpad>/probe-usage --debug-file <scratchpad>/probe-args.log`, has the probe's own command hook log `e.args`, settling P-14. Two headless runs in total, both at the execute stage only. If headless does not dispatch the command, JC types it in the step-3 session | T1 | P-14, P-15 |
| 4 | Outcome. Same shape → T2 proceeds and quotes the probe lines in `execution.md`. Different shape → Pivot Protocol. Still empty → T2 proceeds on the types, and the non-empty look is a numbered T5 check | T1 | Gate for T2 |

The probe never logs tokens, account IDs or anything beyond those four fields, and no file of it enters the repo.

## 13. Budget (Step 2.4)

| Measure | Estimate |
|---|---|
| Tasks | 5: T1 probe; T2 `flow.mjs` pure functions + their tests; T3 `register.jsx` wiring + types + contract line + engine-kit tests; T4 docs, README, version, CHANGELOG; T5 live check (HITL) |
| LOC | ~650: code ~150, tests ~450 (3× code per KZ-bugfix--init-ctrlc-abort-2), docs ~50 |
| Review rounds | ~8 (two each for T2–T4, plus slack for the T5 record per KZ-changes--akili-panel-polish-1) |

These match Standard depth.

**Raised by JC, 2026-12-10, at the T2 gate: ~900 LOC** (from ~650). T2 ended at about 555, most of it tests (433), and T3 and T4 are planned at about 310 more. Tasks and review rounds are unchanged, and it is still a single PR into `dev`. The budget tripwire then compared against ~900.

**Raised by JC, 2026-12-11, at the T3 gate: ~960 LOC** (from ~900). T3 ended at 891, and T4 is planned at about 50. Tasks, review rounds and the single PR are unchanged. The budget tripwire now compares against ~960.

**Raised by JC, 2026-12-14, at the T5 pivot: ~1,050 LOC and ~10 review rounds** (from ~960 and ~8), single PR into `dev`. Before any code the Leader estimated the one-row change at a branch total of about 940–975 (≤ 990 with margin): most of the work rewrites lines this branch already added. The tripwire now compares against ~1,050.

**Raised by JC, 2026-12-14, Amendment 4: ~1,200 LOC and ~12 review rounds** («Sí, sube el presupuesto: +150 líneas y +2 rondas»). The branch stood at 1,024 lines and 9 rounds after Amendment 3. The tripwire now compares against ~1,200.
