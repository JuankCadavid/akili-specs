# Tasks: usage-guard-panel — read-only usage rows and an opt-in alert in the Akili pane

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/usage-guard-panel` |
| Status | **Tasks approved** by JC, 2026-12-10: «Option 1: approve tasks, continue to the final verification checklist, single PR to dev». The verification checklist below passes. **Spec approved** by JC, 2026-12-10: «Option 1: add the missing shared-state row for the usage atom and approve the spec». Next: `/akili-execute changes/usage-guard-panel` in a fresh session |
| PR strategy | One PR into `dev` (JC). Review order: `flow.mjs` and the usage tests, then `register.jsx` with the contract-test diff, then the docs |
| Execute authority | JC, 2026-12-10: `npm test`, `claude plugin validate` / `claude plugin test` on `.claude/skills/akili-panel`, and the rest of the common verification. The only deletion allowed is the generated `.claude/skills/akili-panel/.claude-plugin/types/` folder after those runs: no other `rm`, no other scripts. T1 stays limited to the two authorized haiku runs |
| Design | `design.md`, approved by JC 2026-12-10 (Option 2). `judgment.md`: `JUDGMENT: APPROVED ✅` after round 1; R-1 … R-6 fixed, not re-judged |
| Requirements | `requirements.md`, approved 2026-12-09 and amended 2026-12-10 (FR-6 exception, FR-8 widened, R-5 glossary) |
| Format source | `docs/specs/archive/2026-11-11-changes--akili-panel-model-skills/tasks.md` (this repo has no `docs/specs/general-setup/`) |
| Baseline | `37baac4` |
| Approval Mode | `gated` |
| Budget (design §13) | 5 tasks, ~1,200 LOC and ~12 review rounds (raised by JC from ~650 to ~900 at the T2 gate, 2026-12-10, to ~960 at the T3 gate, 2026-12-11, to ~1,050 LOC and ~10 rounds at the T5 pivot, 2026-12-14, and to ~1,200 LOC and ~12 rounds for Amendment 4, 2026-12-14; review round 13 and margin for `/akili-test` and `/akili-validate` authorized by JC, 2026-12-19) |
| Live probe authority | JC, 2026-12-09 and 2026-12-10: T1 may run **two** headless runs, `claude -p`, `--model haiku`, `--max-turns 1`, with a throwaway plugin in the session scratchpad, outside the repo, **at execute only**. No screen capture, ever |

## Dependency graph

```text
T1 (live probe: P-2, P-14, P-15) ──► T2 (flow.mjs pure functions + tests) ──► T3 (register.jsx wiring, types, contract, kit tests) ──► T4 (docs, README, version, CHANGELOG) ──► T5 (live check, HITL)
```

Strictly sequential. T2 is worth building only once T1 has settled the reading's shape (P-2, **High**) and the command's args path (P-14, **High**). T3 changes the pins T2 cannot reach (contract, kit, `PANE_ROWS`).

## Common verification (every code task)

- `npm test`
- `claude plugin validate .claude/skills/akili-panel`
- `claude plugin test .claude/skills/akili-panel`. Pass the repo path, never a global copy. Delete the `.claude/skills/akili-panel/.claude-plugin/types/` folder it leaves behind before `npm test`, because the install tests fail on it.
- `git diff --check`
- `git diff --stat 37baac4 -- .claude/commands` must be empty. `/akili-execute`, `/goal` and every command are untouched (proposal scope).

T2 may leave red only the pins T3 owns: contract `:134-139`, `:148-150` and `:164-176`, and kit `:880`. Every other check holds at every code task. `npm test` and `claude plugin test` are fully green once T3 closes.

---

### T1: Live probe of the host (settles P-2, P-14, P-15)

| Field | Value |
|---|---|
| Status | `[x]` (PASS 2026-12-10, `execution.md` T1) |
| Size | S (probe plugin ~50 LOC in the session scratchpad; **no repo code**) |
| Depends on | — |
| Requirements | FR-1 *Readings arrive* (premise), FR-3 table (premise: args reach the hook), FR-5 *Re-arm on window reset* (premise: `resetsAt` stable within a window) |
| Design | §12 (steps 2, 3, 3b, 4); Premise Ledger P-2, P-14, P-15; §7 same-window tolerance |
| Scope | **First step, before anything else:** write a throwaway plugin `probe-usage` under `<scratchpad>/probe-usage/`, with `plugin.json`, `hooks/hooks.json` and one module. It hooks `session.start`, logging `$.session.usage()`, and `session.measure`, logging `e.rateLimits` and `e.changed`. Each `$.ui.log` line carries **only** `kind`, `percentUsed`, `resetsAt` and `changed`. It registers the command `probe-usage` and logs `JSON.stringify(e.args)` from its own `command.run` hook, answering `{ text: 'ok' }` without `next`. Run 1, from an empty temp folder: `claude -p "Reply with the single word ok." --model haiku --max-turns 1 --plugin-dir <scratchpad>/probe-usage --debug-file <scratchpad>/probe.log`. Run 2: `claude -p "/probe-usage alert week 80" --model haiku --max-turns 1 --plugin-dir <scratchpad>/probe-usage --debug-file <scratchpad>/probe-args.log`. Quote the probe lines from both logs verbatim in `execution.md`. **Fallback (HITL):** run 1 logs `rateLimits: []`, or run 2 shows no args line. JC then starts one interactive `claude --plugin-dir <scratchpad>/probe-usage --debug-file …`, sends one prompt, types `/probe-usage alert week 80`, and the same lines are quoted. **Outcomes:** the P-1 shape seen → T2 proceeds. A different shape, or args that never reach the hook → Pivot Protocol before T2. Still empty after the fallback → T2 proceeds on the types, and the non-empty look becomes T5 item 1. Settle P-15 by recording the gap between the successive `resetsAt` values of each window (the `session.start` read and the `session.measure`) |
| Tests | Manual, quoted in `execution.md` |
| Falsifier | Run the probe's command with no args (`/probe-usage`): it must log `""`, so a probe that always logs the expected string is caught. This runs offline as a kit test, `claude plugin test <scratchpad>/probe-usage`, with no model call and no third headless run (JC, 2026-12-10, execute-time amendment). A `rateLimits` line must carry `kind` values the host sent, so a probe that prints a fixture is caught: the probe holds no literal `five_hour`, which `grep -c five_hour <scratchpad>/probe-usage/hooks/*` (expected `0`) checks |
| Red run | n/a. This is a probe, not a test; the falsifier outcomes are quoted in `execution.md` |
| Disqualifier | A log line written before the host's `session.measure` (only the start read) settles the shape but not P-15: P-15 needs two values per window, or it stays UNVERIFIED and moves to T5. A probe that logs more than the four fields, or any token, account id or e-mail, is discarded and re-run, and the log is deleted. A third headless run is **not** authorized: ask JC instead |
| Consumers | none (no repo file) |
| Review | `checklist`: the Reviewer checks that both runs' quotes exist, that only the four fields were logged, that the falsifiers ran, and that nothing landed under the repo |
| Done criteria | P-2, P-14 and P-15 each recorded as verified or refuted in `execution.md`, with verbatim quotes. The design's Premise Ledger rows are updated with those citations; a refutation goes through the Pivot Protocol, never a quiet edit. Probe files stay in the scratchpad and `git status` shows nothing new outside `docs/specs/changes/usage-guard-panel/` |
| Skills | `systematic-debugging` |

### T2: Pure functions and rows in `flow.mjs`

| Field | Value |
|---|---|
| Status | `[x]` (PASS 2026-12-10, `execution.md` T2) |
| Size | M (~90 LOC code, ~250 LOC tests) |
| Depends on | T1 (P-2 and P-14 not refuted) |
| Requirements | FR-1 (*Readings arrive*, including BUT no other kind; *A later report has no window*, including BUT no stale value; the extractor part), FR-2 (*Current readings*, including AND `ctx` tones; *No reading*, including BUT no `0%`/empty bar and an expired reset; *Narrow pane*, the ladder part), FR-4 (*Rejected values*, the parser part: `abc`, `0`, `-1`, `101`, `80.5`, empty, unknown window), FR-5 (every scenario, including BUT not again at 85/90, AND each window on its own, BUT a gap does not re-arm), NFR-4, NFR-5 |
| Design | §5 (kept vs dropped), §6 (parser grammar and answer texts), §7 (`alertStep` rule table, same-window tolerance of 10 min, raw-percent comparison), §8 (rows, 12-cell bar, width 45→46, reset format, drop order); DD-2, DD-3, DD-7; P-1, P-3, P-10, P-15 |
| Scope | `hooks/flow.mjs`:<br>- `limitsFrom(rateLimits)` follows §5's kept-vs-dropped table.<br>- `limitRow('week'\|'5h', reading, s, now)` builds from `s.cells` and `ctxTone`, with the reset part `3d`/`2h`/`40m`/`<1m`. An expired `resetsAt` or a missing reading → `<label> —`.<br>- Both rows go into `governedRows` between `ctx` and `session`.<br>- `paneRows` and `ladderStep` take `now` from `view && view.refreshedAt` (R-4); with none, no expiry check.<br>- `parseAlertArgs(args)` → `{ kind: 'show'\|'set'\|'off'\|'reject', window?, value? }` with `^\d+$` and 1–100.<br>- `alertStep({ readings, thresholds, state, now })` → `{ state, toasts }`, per the §7 table.<br>- `STRINGS` entries for the answers, the rejection, the not-saved texts and the toast. Each function entry must survive `('a','b')` (`flow-coverage.test.js:545`).<br><br>New `test/akili-panel-usage.test.js` with the table tests. Update the row pins `test/akili-panel-flow.test.js:966-970`, `:1009`, `:1016`, `:1128`, `:1413-1414` and `:1717-1720`; leave `:1722`'s count to T3.<br><br>`Design route: load impeccable-bridge → design-routing.md; playbook layout, adapt; ENV-2; mode Operate; polish light; motion none` |
| Tests | `node --test test/akili-panel-usage.test.js test/akili-panel-flow.test.js test/akili-panel-flow-coverage.test.js` |
| Falsifier | Each mutation must turn the named test red:<br>- Keep `spend_limit` in `limitsFrom` → the BUT-other-kind test.<br>- Return `0` for a missing percent → the no-`0%` test.<br>- Drop the expiry check → the past-`resetsAt` fixture (`now` > `resetsAt`) still showing a percent.<br>- In `alertStep`, treat "no reading" as below the threshold → the gap fixture (fired, gap, 85 → expected no toast).<br>- Remove the `fired` check → the 79/81/85/90 fixture shows 3 toasts.<br>- Set the tolerance to 0 → the jitter fixture (same window, `resetsAt` +30 s) toasts twice.<br>- Compare the rounded percent instead of the raw one → the 79.6 vs 80 fixture toasts.<br>- Accept `80.5` → the parser test.<br>- Make one window's state shared → the independent-windows fixture |
| Red run | Baseline observed at specify (`grep -c` on `flow.mjs` at `37baac4`): `limitsFrom` → `0`, `limitRow` → `0`, `parseAlertArgs` → `0`, `alertStep` → `0`, `refreshedAt` → `0`; `ls test/akili-panel-usage.test.js` → `No such file or directory`. `predicted — greenfield artifact (observed in T2)` for every new assertion; each red is quoted verbatim in `execution.md` before its green |
| Disqualifier | The table tests build their expected values from `requirements.md` scenarios, never by calling the function under test. Row tests check text and tone parts, not that a terminal paints them; that is T5. No test reads `docs/specs/` (KZ-changes--archify-diagrams-1). A red from an import or setup error is not a red |
| Consumers | `test/akili-panel-flow.test.js` (`:966-970`, `:1009`, `:1016`, `:1128`, `:1413-1414`, `:1717-1722`, width pins `:1177-1224` unchanged), `test/akili-panel-flow-coverage.test.js` (`:543-549`), `test/akili-panel-test-phase.test.js` (`:78`), `register.jsx` (`paneRows` caller). Design P-11 |
| Review | `full`: new behaviour across FR-1, FR-2, FR-4 and FR-5 |
| Done criteria | All listed tests green, and each falsifier observed red and quoted. Pre-existing row tests change only in the id lists, where the diff adds only `week` and `5h`. The completion report names the playbook run, `polish light` and its result, and `finish review: not run (AKILI execute)` |
| Skills | `tdd`, `impeccable-bridge` |

### T3: Wiring in `register.jsx`, the state contract and the kit tests

| Field | Value |
|---|---|
| Status | `[x]` (PASS 2026-12-10, attempt 2, `execution.md` T3; amendment PASS 2026-12-11; amendment 2 (one `usage` row) PASS 2026-12-14; amendment 3 (bars, `resets`, bars never dropped) PASS 2026-12-14; amendment 4 (reset line, joined short-pane header) PASS 2026-12-14; `—` for no reset time confirmed by JC 2026-12-18) |
| Amendment 4 (JC, 2026-12-14) | The reset times move to a second line, `usage-resets`, always drawn (requirements FR-2 as amended; design §8 *Amendment 4*, DD-3, DD-4, P-12). Scope: `usageRow` in `hooks/flow.mjs` (now `usageRows`) returns two rows (line 1: label, bars, percents; line 2: blank label column, each `resets <t>` starting under its window's name and ` · ` under line 1's ` · `; `—` in the place of a window with no reading, or with no reset time to show); no reset-drop step, `s.window` ignored for line 2, each line cut with `…` on its own; `hooks/register.jsx` `PANE_ROWS` from a recount (expected 23); `paneRows` joins the `Akili <spec>` line and the branch line into one only when the body down to `Next` has more rows than the pane shows (JC 2026-12-14); `test/akili-panel-usage.test.js`, `test/akili-panel-flow.test.js` and `tests/panel.test.tsx` row texts, id lists, counts and the 18/19-row cases; `docs/plugins/akili-panel.md` row table and drop order. **Falsifiers**, each seen red then reverted: (i) a reset part back on line 1 → the line 1 text test; (j) line 2 missing at some width or ladder step (e.g. drawn only when `s.window`, or only when it fits) → the always-drawn sweep; (k) line 2 misaligned (e.g. the `5h` time not under `5h`) → the alignment test; (l) bars dropped (at a width or at step 7) → the bars-never-drop tests; (m) the header lines not joined at 18 rows, or joined at full height → the short-pane tests (`Next` outside 18 rows) and the full-height header test; (n) blank instead of `—` for a window with no reading on line 2 → the no-reading line 2 test. Red before green for every new assertion. Branch total within ~1,200 LOC and ~12 review rounds |
| Amendment 3 (JC, 2026-12-14) | The `usage` row gets its bars back and the word `resets` (requirements FR-2 as amended again; design §8 *Amended again*). Scope: `usageRow` in `hooks/flow.mjs` (a 6-cell bar per window, filled cells and percent in `ctxTone`; ` resets <t>`; drop order decided by JC 2026-12-14: reset parts → `…`, **bars never dropped** at any width or step; reset parts also off at step 4); `test/akili-panel-usage.test.js` row tests; the kit's `windowRows` helper and texts in `tests/panel.test.tsx` if the bars change them; `docs/plugins/akili-panel.md` row and drop order. **Falsifiers**, each seen red then reverted: (e) bars dropped before the cut (at a width, or at step 7) → the bars-never-drop tests (replaces "bars before reset parts", JC 2026-12-14); (f) no tone on the bar → the bar-tone test; (g) a reset part without the word `resets` → the full-row text test; (h) a bar drawn for a window with no reading → the no-reading test. Red before green for every new assertion. `PANE_ROWS` and the row count are unchanged. Branch total within ~1,050 LOC (estimate 975–990) |
| Amendment 2 (JC, 2026-12-14, T5 pivot) | One combined `usage` row replaces the `week` and `5h` rows (requirements FR-2 as amended; design §8, DD-2, DD-4). Scope: `hooks/flow.mjs` (`limitRow` → `usageRow`, outside `governedRows`, which returns to its baseline body; `paneRows` draws `ctx`, `usage`); `hooks/register.jsx` `PANE_ROWS` from a recount at the contract fixture (expected 22) and its comment; `test/akili-panel-usage.test.js` row tests rewritten for one row (text, per-percent tones, reset part, no reading per window, expiry, no `now`, self-fit narrow cases, the ladder unchanged by `limits`, 18-row layout: `usage` and `Next` inside 18 rows, no title); `test/akili-panel-flow.test.js` and `tests/panel.test.tsx` row-id lists, counts and texts (`week`/`5h` → `usage`), with the 18-row kit cases expecting `usage` and `Next` visible and no title; `docs/plugins/akili-panel.md` (the row table, the drop order) and the plugin `README.md` only if it names the rows. **Falsifiers**, each seen red then reverted: (a) put `usageRow` back into `governedRows` → the ladder-unchanged test; (b) draw two rows again → the 18-row tests (`Next` outside 18 rows); (c) drop the tone from the percent → the tone test; (d) keep the reset parts when the row does not fit → the self-fit test. New assertions are seen red before green. No assertion is loosened, skipped or deleted except those that pin the two-row layout, each replaced by its one-row equivalent. Branch total within ~1,050 LOC (estimate 940–975) |
| Amendment (JC, 2026-12-11) | Changing a threshold re-arms its alert (FR-5 *Re-arm on a threshold change*, design §7). Scope: `alertStep` in `hooks/flow.mjs`, `types/index.d.ts`, tests in `test/akili-panel-usage.test.js` and `tests/panel.test.tsx`, and one sentence in `docs/plugins/akili-panel.md` *Usage alerts*. Tests red before green. Falsifiers, each red then reverted: drop the threshold comparison → the 85/80 → 90 → 92 test shows no second toast; re-arm on every report → the same-number test toasts again. Existing assertions take the new state field; none is loosened. Within ~960 LOC |
| Size | M (~60 LOC code, ~200 LOC tests) |
| Depends on | T2 |
| Requirements | FR-1 (*Readings arrive* at start, on measure and after `/clear` or resume; AND ctx/cost as today), FR-2 *Narrow pane* AND `Next` visible (`PANE_ROWS`), FR-3 (the whole table; *Set and show*, including AND a new session; *Plain open unchanged*), FR-4 (BUT setting unchanged; AND IT MUST NOT open the pane or alert), FR-5 (fires with the pane closed; does not open the pane), FR-6 (every clause, including the C-4 exception and *Nothing denied*), FR-7 (*New session*), FR-8 (contract changes exactly as amended), NFR-1, NFR-2, NFR-3 |
| Design | §5 (`alerts` atom, `usage-alert` key with `ifVersion`), §6, §7 (hooks table, `checkAlerts` inside `update`, `startSession` blind re-arm), §8 (`PANE_ROWS`), §9; DD-1, DD-4, DD-5, DD-6, DD-8, DD-9; P-4, P-6, P-7, P-8, P-9, P-12, P-13, P-14, P-16 |
| Scope | **First step (settles P-12):** count the closed full layout's rows from `paneRows` after T2, using the fixture at `contract.test.js:164-176`, and set `PANE_ROWS` from that count. The design expects 23; a different count is recorded, and DD-4 follows the count.<br><br>`hooks/register.jsx`:<br>- `usageFrom(context, cost, rateLimits)`; `copyUsage` passes `measured.rateLimits` and then calls `checkAlerts`.<br>- `resetSums`: the `:128` strip also drops `limits`, the `:131` write adds the fresh `limits`, then `checkAlerts` runs.<br>- Atom `alerts` (`shape: 'alerts-1'`, initial `{}`), declared after `skillsUi`.<br>- `startSession`: first `update($, alerts, () => ({}))` (R-1), and the registration gains `argumentHint: '[alert week|5h <1-100|off>]'`.<br>- `checkAlerts`: read the thresholds, run `alertStep` inside `update`, keep the last call's toasts, then `$.ui.toast(text, { timeoutMs: 10000 })`; everything is wrapped, and a rejection goes to `$.ui.log`.<br>- The own hook routes `alert …` to `alertCommand`: versioned `$.store.get`, `set(…, { ifVersion })`, the answer texts of §6.<br><br>`types/index.d.ts`: `AkiliPanelUsage.limits`, `AkiliPanelAlerts`, and a `PluginState` entry.<br><br>`test/akili-panel-contract.test.js`, exactly as amended FR-8:<br>- `:134-139`: toast count `2`, with a body check for `checkAlerts` beside the `press` one.<br>- `:148-150`: append `'alerts'`.<br>- One new test: `checkAlerts(` occurs only in the bodies of `copyUsage` and `resetSums`; the scan skips the `async function checkAlerts(` line (R-6).<br>- No other assertion changes. `:154-157` and `:164-176` pass untouched.<br><br>`test/akili-panel-flow.test.js:1722` and `tests/panel.test.tsx:880` take the new count.<br><br>**Kit pins missed by P-11 (added by JC, 2026-12-10):** `tests/panel.test.tsx` `:993` (×2), `:1016` (×4), `:1047`, `:1268` and `:1435` take the new row count, and the `:1258` no-title boundary moves with it. Update the expectations; do not loosen, skip or delete any assertion.<br><br>`tests/panel.test.tsx` new kit cases:<br>- measure with `five_hour` 42 / `seven_day` 31 → `usage.limits`;<br>- each command form of FR-3/FR-4 with the store before and after;<br>- a store rejection → `Usage alert not saved: …`;<br>- an `ifVersion` miss → `…changed in another session…`;<br>- 79/81/85/90 → one toast with the pane closed and not opened;<br>- 81/70/82 → two toasts;<br>- a new session after a fire → one toast;<br>- malformed `rateLimits` → no throw, the event passed on unchanged |
| Tests | `node --test test/akili-panel-contract.test.js test/akili-panel-flow.test.js` · `claude plugin test .claude/skills/akili-panel` · full common verification |
| Falsifier | Each mutation must turn the named test red:<br>- Add a third `$.ui.toast(` anywhere → contract toast count.<br>- Move the toast out of `checkAlerts` → its body check.<br>- Declare a 9th atom → the atom list.<br>- Call `checkAlerts` from a hook block → the only-called-from test.<br>- Call `$.clock.now()` in the render → `:154-157`.<br>- Drop the `startSession` re-arm → the new-session kit case shows 0 toasts.<br>- Read-then-write outside `update` with two overlapping measures → the duplicate-toast kit case (two `measure` events dispatched without awaiting the first `later()`).<br>- Write the store without `ifVersion` → the `ifVersion`-miss kit case answers "Usage alerts: …".<br>- Open the pane for `alert 101` → the FR-4 kit case |
| Red run | Baseline observed at specify (`grep -cF` on `register.jsx` at `37baac4`): `checkAlerts` → `0`, `key: 'alerts'` → `0`, `argumentHint` → `0`, `rateLimits` → `0`, `ui.toast(` → `1`. Kit fixtures today pass `rateLimits: []` only (`panel.test.tsx:352`, `:738`). `predicted — greenfield artifact (observed in T3)` for every new kit case and the new contract test; each red is quoted in `execution.md` |
| Disqualifier | A green `npm test` with the `.claude-plugin/types/` folder still present is void: delete it and re-run. The overlap kit case is evidence only when the two measures really overlap. If it shows 1 toast with the mutation applied, the fixture is inert, and that is reported, not passed. A contract test edited beyond the three amended changes fails review whatever its colour |
| Consumers | `test/akili-panel-contract.test.js` (`:134-139`, `:148-150`, `:154-157`, `:164-176`), `test/akili-panel-flow.test.js` (`:1722`), `tests/panel.test.tsx` (`:352`, `:738`, `:880`), `types/index.d.ts`. Design P-11 |
| Review | `full`: the contract change and state handling |
| Done criteria | Common verification green, and each falsifier observed red and quoted. The `git diff` of the contract test shows only the three amended changes. P-12's count and P-13's outcome (if observed) are recorded in `execution.md` |
| Skills | `tdd`, `systematic-debugging` |

### T4: Docs, README, version and CHANGELOG

| Field | Value |
|---|---|
| Status | `[x]` (PASS 2026-12-11, attempt 2, `execution.md` T4) |
| Size | S (~50 LOC docs) |
| Depends on | T3 |
| Requirements | FR-2 *Narrow pane* (the order written in the docs), FR-8 (the docs sentence and the documented limits), FR-9 |
| Design | §8 (drop order, width note), §9 (the sentence), DD-8; P-13 (worst case after `/clear`) |
| Scope | `docs/plugins/akili-panel.md`:<br>- `:3` gains the store sentence of design §9.<br>- The footer table gains `week` and `5h`.<br>- The narrow drop order.<br>- The alert command forms and the not-saved answer.<br>- The limits: readings come from the last response, lag, cover the whole account and are informational; 79.6 shows 80% but does not cross 80; at most one extra toast after `/clear` or a plugin reload. Nothing is paused or stopped.<br><br>`.claude/skills/akili-panel/README.md`: `:3` gets the same store fact, and `:5` changes `1.1.5` → `1.2.0`.<br><br>`plugin.json`: `1.1.5` → `1.2.0`.<br><br>`CHANGELOG.md` `## [Unreleased]`: one entry |
| Tests | `npm test` (install and doc tests) · `grep -n "1.1.5" .claude/skills/akili-panel/README.md .claude/skills/akili-panel/.claude-plugin/plugin.json` → no hit |
| Falsifier | Leave `README.md:5` at `1.1.5` → the version grep hits. Claim in the docs that alerts "pause" or "stop" work → the Reviewer's quote-check against FR-6 refuses it (no automated check, per the requirements' defect table) |
| Red run | Baseline observed at specify: `plugin.json:3` `"version": "1.1.5"`; `README.md:5` `Version \`1.1.5\``; `grep -c "plugin store" docs/plugins/akili-panel.md` → `0` (run 2026-12-10 at `37baac4`) |
| Disqualifier | A docs sentence that describes intent instead of shipped behaviour is not evidence. Every claim is quoted against the code at HEAD (KZ-002) |
| Consumers | `docs/plugins/akili-panel.md:3` and `.claude/skills/akili-panel/README.md:3` (the "only reads" sentence, the P-11 grep); tests pinning the plugin version: `grep -rn "1\.1\.5" test .claude/skills/akili-panel/tests` → no hit (run 2026-12-10 at `37baac4`); re-run at T4 start |
| Review | `checklist`: quote-check each docs claim at HEAD |
| Done criteria | Docs, README, version and CHANGELOG updated; the grep above shows no hit; `npm test` green; the Reviewer's quote-check passes |
| Skills | `cognitive-doc-design` |

### T5: Live check (HITL)

| Field | Value |
|---|---|
| Status | `[x]` (PASS 2026-12-19, checklist review attempt 3, round 13; every item 1–10 has JC's verbatim verdict, `execution.md` T5; P-13 observed, P-15 OPEN) |
| Size | S (no code) |
| Depends on | T4 |
| Requirements | FR-2 (real-pane look), FR-5 (real toast), FR-3 (real command), FR-7, requirements §8 rows "real-pane look" and "toast appearance" |
| Design | §8, DD-8; P-13 (and P-2, P-14, P-15 if T1 left any open) |
| Scope | JC runs one interactive Claude Code session with the plugin from the repo (`--plugin-dir .claude/skills/akili-panel`). Every item is numbered, and JC answers each by number. **No screen capture**; the agent reads only what JC writes, or `orca terminal read --screen` if JC allows it.<br>1. (Only if T1 left P-2 or P-14 open, before anything else) the rows show real percents, and `/akili-panel alert week 80` answers.<br>2. `week` and `5h` rows sit between `ctx` and `session`, with the same column and tones (passed 2026-12-14 for two rows; since the pivot, the one `usage` row sits there, and the re-check session looks at it).<br>3. A narrow pane drops parts in the documented order, and `Next` stays visible.<br>4. `/akili-panel alert week 1` → a toast shows within one turn, with the pane closed, and the pane stays closed.<br>5. Another turn → no second toast.<br>6. `/akili-panel alert week 101` → the rejection, and the setting is unchanged.<br>7. `/clear`, one prompt → count the toasts (settles P-13).<br>8. `/akili-panel alert off`.<br>9. (Added by JC, 2026-12-10) P-15, **open after T1**: compare a window's `resetsAt` across successive reports (within 10 minutes of each other?), and across a real reset if one falls inside the session. If it cannot be observed, P-15 stays OPEN (unverified) and is never recorded as verified. **Repeat-toast risk (JC, 2026-12-10), tied to P-15:** if the host sends `resetsAt` only in some reports, §7's "one side absent is a new window" rule would toast again on each change; report any repeated toast.<br>10. (Added by JC, 2026-12-10) An 18-row pane: the AKILI title no longer fits, and `Next` sits one row below the edge. JC checks how it looks. **Failed 2026-12-14 → pivot to one `usage` row; re-checked after the T3 amendment 2: at 18 rows the `usage` row and `Next` are visible, with no title.** Item 7 is re-run in the same session (JC, 2026-12-14, option A). |
| Tests | Manual, numbered |
| Falsifier | Item 4 with `alert week 100` and a reading below 100 → no toast. If a toast shows, item 4 is not evidence |
| Red run | n/a. This is a human check |
| Disqualifier | A verdict is recorded only for the items JC's answer names (KZ-changes--akili-panel-polish-1). An item JC does not answer stays open, never assumed |
| Consumers | none |
| Review | `checklist`: the Reviewer checks that every numbered item has JC's verbatim verdict |
| Done criteria | Each item has JC's verdict quoted in `execution.md`; P-13 is updated in the design with the observed outcome; any failure goes to the Pivot Protocol |
| Skills | none |

---

## Coverage (scenario and clause level)

| Requirement | Scenario or clause | Owner |
|---|---|---|
| FR-1 | *Readings arrive*: the kept readings; BUT no other kind | T2 (extractor), T3 (all three read paths) |
| FR-1 | *Readings arrive*: AND ctx/cost exactly as today | T3 (kit, measure case) |
| FR-1 | *A later report has no window*, including BUT not the earlier value | T2 |
| FR-2 | *Current readings*, including AND the `ctx` tones | T2; look in T5 item 2 |
| FR-2 | *No reading*, including BUT no `0%` / empty bar | T2 |
| FR-2 | *Narrow pane*: order in the docs | T2 (ladder), T4 (docs) |
| FR-2 | *Narrow pane*: AND `Next` visible; AND no other row's ladder step changes | T3 (`PANE_ROWS`, `:164-176`; amendment 2), T5 item 3 |
| FR-2 | One `usage` row; *Short pane* (18 rows: `usage` and `Next` visible, no title) | T3 (amendment 2); T5 re-check of item 10 |
| FR-2 | The reset line: always drawn, aligned under each window, `—` for no reading, cut on its own; the joined header line at 18 rows, two lines at full height | T3 (Amendment 4); T5 re-check of items 3 and 10 |
| FR-3 | Command table, machine-wide persistence, off by default | T3; T5 items 4, 8 |
| FR-3 | *Set and show*, including AND in a new session | T3 (kit) |
| FR-3 | *Plain open unchanged* | T3 (kit) |
| FR-4 | *Rejected values*: rejection text | T2 (parser), T3 (answer) |
| FR-4 | BUT setting unchanged; AND IT MUST NOT open the pane or alert | T3 (kit); T5 item 6 |
| FR-5 | *One toast, then quiet*, including BUT not at 85/90 | T2 (table), T3 (kit); T5 items 4–5 |
| FR-5 | *Re-arm below the threshold* | T2, T3 |
| FR-5 | *Re-arm on window reset* (> 10 min) | T2 (tolerance fixtures) |
| FR-5 | *Re-arm on a threshold change*, including BUT not on the same number, BUT the other window unchanged | T3 (amendment) |
| FR-5 | *Already above at start* | T2, T3 |
| FR-5 | *Windows are independent*, including AND each window on its own | T2 |
| FR-5 | *No alert without a reading or a threshold*, including BUT a gap does not re-arm | T2 |
| FR-5 | Fires whether or not the pane is open, and never opens it | T3 (kit); T5 item 4 |
| FR-6 | Hooks pass `next(e)` once; work in `later()` | T3 (contract) |
| FR-6 | Failures logged at most; the C-4 exception | T3 (kit, store rejection) |
| FR-6 | *Malformed report*, including BUT no throw, no event change, no deny | T2 (extractor), T3 (kit) |
| FR-6 | *Nothing denied* | T3 (contract, unchanged assertions) |
| FR-7 | *New session* | T3 (kit, re-arm) |
| FR-8 | Contract changes exactly as amended | T3 |
| FR-8 | Docs sentence and documented limits | T4 |
| FR-8 | *Contract test unchanged in force* | T3 |
| FR-9 | CHANGELOG, `1.2.0` | T4 |
| NFR-1, NFR-2 | No model or network call; nothing outside the store | T1 (probe logs four fields only), T3 (contract bans unchanged) |
| NFR-3 | Fail open with no `rateLimits` | T2, T3 |
| NFR-4 | No toast flood | T2, T3 (overlap case) |
| NFR-5 | Pure evaluator, tested without the host | T2 |

## Verification Checklist (2026-12-10)

| Item | Result |
|---|---|
| Spec files exist and are non-empty | Pass. `wc -l`: proposal 158, requirements 286, design 211, tasks 173, plus `judgment.md` 125 |
| Follow the `general-setup` conventions | Pass, with a note: the repo has no `docs/specs/general-setup/`, so the format source is the archived akili-panel specs (recorded in each Document Control) |
| Depth re-checked against the finished design | Pass. Standard compact; budget of 5 tasks and ~650 LOC (design §13) |
| Budget recorded | Pass. Design §13 |
| Reversion DDs challenged | Pass. Design §10: none reverts shipped behaviour (DD-9 exists to avoid one) |
| Premise Ledger present | Pass. 16 rows |
| Each row cited as run, or the marker with an owner | Pass. 11 cited; 5 carry `UNVERIFIED — confirm at source before relying on it` (`grep -c` → 5), each with a task owner |
| Each fired trigger has its row | Pass. `live-path`: P-4, P-5, P-8, P-14. `consumer`: P-11. `shared-state`: P-7 (`$.store`) and P-16 (the `usage` atom, added 2026-12-10 at JC's request; judgment S-7 closed) |
| UNVERIFIED rows owned; the consumer row in the `Consumers` fields | Pass. P-2, P-14, P-15 → T1; P-12 → T3; P-13 → T5; P-11 → T2, T3, T4 |
| Defect classes mapped to gates | Pass. `requirements.md` §8, with the real-pane look and the toast look as numbered HITL checks |
| Requirements describe behaviour; scenarios carry their BUT / AND IT MUST clauses | Pass |
| Every scenario and clause owned by a task | Pass. Coverage table above |
| Tasks reference requirements and design; every task has done criteria | Pass |
| No dependency cycle | Pass. T1 → T2 → T3 → T4 → T5 |
| Bug Mode, video and AI-agent items | n/a. `Type: Change`, `Deliverable: software`, `AI Agent: no` |
| Spec path matches the taxonomy | Pass. `changes/usage-guard-panel` |
| Only real skills | Pass. `tdd`, `impeccable-bridge`, `systematic-debugging` and `cognitive-doc-design` each have `.claude/skills/<name>/SKILL.md` |
| Four verification fields on every task | Pass. Falsifier, Red run, Disqualifier and Consumers each appear 5 times; every Red run is an observed baseline, `predicted — greenfield artifact (observed in T2/T3)`, or n/a for a probe or human check |
| Tasks that may skip review named at the gate | Pass. None (`grep -c skip-eligible` → 0); stated at the Step 3.3 gate |
| Rendered-measurement checklist | n/a. No gate measures rendered geometry in a browser; the pane's real look is the T5 human check |

Every UNVERIFIED Premise Ledger row has an owner here: P-2 (T1), P-12 (T3, first step), P-13 (T5 item 7), P-14 (T1), P-15 (T1; still open after it → T5 item 9, 2026-12-10). The `consumer` row P-11 appears in the `Consumers` fields of T2, T3 and T4.
