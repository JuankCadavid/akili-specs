# Proposal: Usage guard in akili-panel, Phase 1 (read-only)

**Recommendation:** keep the `five_hour` and `seven_day` readings that Claude Code already hands the panel and currently throws away. Show them as two rows under `ctx`, with `—` when there is no reading. Add an opt-in alert percentage, set through `/akili-panel` and checked for 0–100. It shows one toast per threshold crossing and re-arms after the reading drops below the threshold or the window resets. Nothing is blocked, and every hook still passes its event on unchanged. Pausing work (`USAGE_BUDGET_PAUSE`, `agent.spawn` deny) is Phase 2, a separate spec that follows a live probe.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/usage-guard-panel` |
| Slug | `usage-guard-panel`, the first token of the argument. The rest of the argument is proposal context |
| Type | Change |
| Deliverable | software (Claude Code plugin `akili-panel`) |
| Stack (detected) | Node.js (`package.json`) → no packaged skill |
| Approval Mode | gated |
| Status | **Approved** by JC, 2026-12-09: «Approved as-is». Gate answers: Q1 a separate threshold for each window (5h and weekly); Q2 the threshold accepts only 1–100; Q3 alerts fire even when the pane is closed; Q4 specify decides; Q5 the text sketch is enough, no mockup. JC also asked specify to document how the alert configuration (`/akili-panel alert …` in `command.run`, and the `$.store` use) fits `test/akili-panel-contract.test.js` and the "only reads" sentence in `docs/plugins/akili-panel.md`. These answers supersede §4's single `alert 80` form, §9 A3/A4 "0–100", and §12 Q1–Q5 |
| Superseded at specify | JC, 2026-12-10, after judgment-day (`judgment.md`). "The contract test passes unchanged" (§10 Option A, §13) is superseded by amended FR-8: the toast count becomes 2 and the atom list 8, and nothing looser changes. "A changed `resetsAt`" (§13) means a change of more than 10 minutes (design §7). The 10-cell bar of §4's sketch is 12 cells (`BAR.cells`). `requirements.md` and `design.md` govern |
| Date | 2026-12-09 |
| Requirement source | PR #172 by Hector Tobon (`htobon`, `feat/claude-usage-budget` → `dev`), `docs/specs/changes/claude-usage-budget/proposal.md` at `eb4bc93`. JC decided that we implement it ourselves, in two phases. This spec is Phase 1 only |
| Naming | "usage guard", not "budget", because the `/akili-execute` **Budget Tripwire** already uses that word |
| Depends on | none |
| Parallel-safe | yes. It touches only `.claude/skills/akili-panel/`, its tests and docs, and `CHANGELOG.md`. Phase 2 (pause) will depend on this spec |
| Base | `JuankCadavid/usage-guard-panel` at `37baac4` |

## 2. Intent

A developer who shares one Claude subscription between AKILI runs and other work should be able to see, beside the chat, how much of the weekly and 5-hour allowance is used. They should also be told once, without being flooded, when usage crosses a percentage they chose. This phase observes and informs only. It never stops work.

## 3. Problem / Current Behavior

| # | Today | Source |
|---|---|---|
| 1 | `usageFrom(context, cost)` keeps `ctxWindow`, `ctxPercent`, `ctxTokens` and `usd` only. `copyUsage` passes it `measured.context` and `measured.cost`, so `rateLimits` is dropped | `.claude/skills/akili-panel/hooks/register.jsx:113-123` |
| 2 | The panel reads usage in three places: `session.measure` → `copyUsage` (`:240-244`), `startSession` → `$.session.usage()` (`:161`), and `resetSums` after `/clear` or resume (`:129`) | `register.jsx:129`, `:161`, `:240-244` |
| 3 | The pane draws `ctx` (`ctxRow`) and `session` (`sessionRow`). `governedRows` and `paneRows` place them under `rule-tokens`, and a narrow pane drops parts in a fixed order | `.claude/skills/akili-panel/hooks/flow.mjs:609-626`, `:685-693`, `:795-797`; `docs/plugins/akili-panel.md:41-42`, `:48` |
| 4 | The usage atom's shape is `usage-1`, typed `AkiliPanelUsage = { ctxPercent?, ctxTokens?, ctxWindow?, usd? }`, with no rate-limit field | `register.jsx:18`; `.claude/skills/akili-panel/types/index.d.ts:16` |
| 5 | The plugin "only reads: it writes, moves or deletes no project file, and it starts no process" | `docs/plugins/akili-panel.md:3` |
| 6 | The contract test pins the hook set (3 × `command.run`, `session.end`, `session.measure`, `session.start`, `tool.call`, `turn.complete`, `turn.start`, `ui.render`). It requires each passing hook to `await next(e)` exactly once and `return ran`, and it requires `copyUsage` and its siblings to run only inside `later($, () => …)`. Only `akili-panel` may be registered as a command | `test/akili-panel-contract.test.js:33-37`, `:45-61` |
| 7 | The panel test fixtures already pass `rateLimits: []` in `measure` events | `.claude/skills/akili-panel/tests/panel.test.tsx:352`, `:738` |
| 8 | A live probe during the original panel spec returned `"rateLimits":[]` from `$.session.usage()` | `docs/specs/archive/2026-11-06-changes--akili-panel/design.md:345` (P-23) |
| 9 | Each rate-limit entry carries `kind` (`five_hour`, `seven_day`, gateway `spend_limit`), `percentUsed` and an optional ISO `resetsAt`, and the values reflect the last response only | UNVERIFIED — confirm at source before relying on it (PR #172 cites Anthropic's `claude-code.d.ts`; the archived panel proposal names `rateLimits[].percentUsed`; the host types file was not on disk this session) |
| 10 | The plugin already raises toasts (`$.ui.toast`) and keeps plugin-wide data in `$.store`, keyed per project root | `register.jsx:179`, `:46`, `:89-100`; `$.store` is per plugin, not per project (archived design `:133`) |

## 4. Proposed Outcome

The pane, with illustrative values (not a live reading):

```text
ctx      ███████░░░ 68%  136k/200k
week     ███░░░░░░░ 31%  resets Mon
5h       ████░░░░░░ 42%  resets 2h
session  1.2M in / 84k out · $3.10
```

- With no reading for a window (an empty `rateLimits` array, an API-key user, a cold start, or a seat type that reports none), that row reads `week —` or `5h —`. It never reads `0%`.
- With `/akili-panel alert 80`, the first reading at or above 80% for a window raises one toast, for example `Usage: weekly at 81% (alert 80%)`. Later readings at or above 80% stay quiet. The alert re-arms once a reading drops below 80% or the window's `resetsAt` changes. If the reading is already above 80% when the session starts, the alert fires once then.
- `/akili-panel alert off` turns alerts off. `/akili-panel alert` with no value shows the current setting. Values that are not numbers, or that fall outside 0–100, are rejected with a message, and the stored setting stays as it was.

## 5. Scope

| In | Out (see §6) |
|---|---|
| Keep `five_hour` and `seven_day` (percent and `resetsAt`) from `rateLimits` in all three read paths (§3 row 2) | `spend_limit` and any other kind |
| Two rows, `week` and `5h`, in the same bar style as `ctx`, with `—` when there is no reading. The narrow-pane drop order, the FR-7 ladder and `PANE_ROWS` are settled in specify | A redesign of the pane |
| An opt-in alert threshold, set with `/akili-panel alert <0-100>` or `off`, stored in `$.store`, with numbers outside 0–100 and non-numbers rejected | A new registered command. Only `akili-panel` stays registered |
| One toast per crossing for each window, re-armed below the threshold or on a window reset. Alert state lives in a session atom, and the toast runs inside `later()` | Repeated or periodic alerts |
| Contract test kept green. Panel tests extended: empty, missing, malformed and stale readings, plus re-arm cases | Live-account guarantees |
| `docs/plugins/akili-panel.md` rows and limits, `types/index.d.ts`, a plugin version bump, and `CHANGELOG.md` under `Unreleased` | npm release, tag or publish |

## 6. Non-Goals

- **No blocking.** No `agent.spawn` deny and no change to how `command.run` behaves. Every hook passes the event on unchanged (§3 row 6).
- `/akili-execute`, `/goal`, other commands and personas stay as they are. No `USAGE_BUDGET_PAUSE`, which is Phase 2 and gets its own spec after a live probe.
- No model picking. Model Routing already covers it.
- No private endpoints, cookies, OAuth, scraping or reading of account files. No other host. No AWS account IDs or secrets.
- No exact per-AKILI share of account usage, and no conversion from tokens or dollars to subscription percent.

## 7. Affected Users, Systems, And Specs

| Area | Effect |
|---|---|
| Claude Code users of `akili-panel` | New rows always. Alerts only after they opt in |
| `.claude/skills/akili-panel/hooks/register.jsx` | `usageFrom` / `copyUsage` / `resetSums` keep the rate limits. `/akili-panel` parses `alert` args. A new alert check runs in `later()` |
| `.claude/skills/akili-panel/hooks/flow.mjs` | Two new row builders, the `governedRows` / `paneRows` placement, `STRINGS` for the new text |
| `.claude/skills/akili-panel/types/index.d.ts` | `AkiliPanelUsage` gains rate-limit fields (atom shape `usage-1` → `usage-2`, to settle in specify) |
| `.claude/skills/akili-panel/.claude-plugin/plugin.json` | Minor version bump |
| `test/akili-panel-contract.test.js`, `.claude/skills/akili-panel/tests/panel.test.tsx`, other `test/akili-panel-*.test.js` | Consumers to sweep. The contract stays unchanged, and fixtures gain non-empty `rateLimits` |
| `docs/plugins/akili-panel.md`, `CHANGELOG.md` | Docs rows, the narrow-pane order, the alert setting and its limits |
| Related specs | `archive/2026-11-06-changes--akili-panel` and the `-polish` and `-model-skills` follow-ups, all archived. PR #172 (`changes/claude-usage-budget`) is the origin, and Phase 2 is a future spec |

## 8. Visual Reference

- Source: None (text rows in the existing pane, following the `ctx` row's established pattern).
- Location: none. The sketch in §4 is illustrative only.
- Notes: whether to generate a mockup is still open (see §12). No screenshot or screen capture will be taken.

## 9. Requirement Delta Preview

### ADDED Requirements

- **A1:** The panel keeps the latest `five_hour` and `seven_day` readings (percent used and reset time) from every usage read: start, `session.measure`, and the re-read after `/clear` or resume.
- **A2:** The pane shows `week` and `5h` rows. With no reading, or a malformed one, a row shows `—`, never `0%`.
- **A3:** An opt-in alert threshold, set with `/akili-panel alert <n>` and turned off with `/akili-panel alert off`. It accepts 0–100, rejects non-numbers and out-of-range values without changing the stored value, and persists across sessions.
- **A4:** With a threshold set, a window's reading at or above it raises one toast per crossing. The alert re-arms after a reading below the threshold or after the window's `resetsAt` changes, and its state is kept per session.

### MODIFIED Requirements

- **M1:** `/akili-panel` with an `alert …` argument answers with the setting result instead of opening the pane. With no argument, it opens the pane exactly as it does today.
- **M2:** `docs/plugins/akili-panel.md` gains the two rows, their place in the narrow-pane drop order, and the alert setting with its limits: readings lag, apply to the account and are informational.

### REMOVED Requirements

- None.

## 10. Approach Options

| Option | What | Benefit | Cost / risk |
|---|---|---|---|
| **A. Extend the observer in place (recommended)** | Widen `usageFrom` to keep the rate limits. Draw two rows in `flow.mjs`. Parse `alert` in the existing `/akili-panel` hook. Run a pure alert evaluator in `flow.mjs` from `copyUsage` inside `later()` | Smallest diff, one data path. The contract test passes unchanged. The pure evaluator is unit-testable | Two more rows on a fixed-height pane: the FR-7 ladder and the narrow-pane drop order need revisiting |
| B. One combined row (`limits  wk 31% · 5h 42%`) | Same data, one row | Less height pressure | Not the "weekly and 5-hour rows" the brief asks for. No bars |
| C. A separate usage-guard module or plugin | A new observer beside the panel | Isolates Phase 2 later | Duplicates the measurement hooks. Two plugins to install. Over-built for a read-only phase |

## 11. Recommended Approach

**Option A.** Keep the alert evaluator pure (`(readings, threshold, state) → { state, toasts }`) in `flow.mjs`, beside `turnTokens`, so it can be tested without the host, and so Phase 2 can reuse it for a pause decision. Fail open everywhere: a missing, empty, malformed or non-finite reading means `—` and no alert, and an alert evaluation that throws is logged, never surfaced. The threshold lives in `$.store`, which is the plugin's own store and not a project file. That keeps the "only reads" contract toward the project, and specify confirms that the docs sentence still holds as written.

## 12. Risks, Dependencies, And Open Questions

| # | Risk / question | Treatment |
|---|---|---|
| R1 | `rateLimits` is empty for API-key users, on a cold start, and for some Team/Enterprise seats (P-23 saw `[]`) | `—`, no alert, fail open. Specify runs a live probe to record the real `kind` / `percentUsed` / `resetsAt` shape (§3 row 9) before any test value is written (KZ-changes--leader-brief-contract-2: executed, not predicted) |
| R2 | Readings reflect the last response only and lag, and other sessions consume the same account | Docs say alerts are informational, not a cap |
| R3 | Two new rows on a 21-row fixed-height pane (`PANE_ROWS`) push `Next` and the title size | Specify settles row placement and the drop order (likely: `5h` before `week`, both before `session`) |
| R4 | Consumers of the usage atom, the row set and the docs table are easy to miss | A consumer sweep keyed on `usageFrom`, `usage-1`, `ctxRow`, `governedRows`, `rateLimits`, `PANE_ROWS` and the docs row table (KZ-changes--archify-diagrams-2) |
| R5 | Test effort runs about 3× the code on panel specs | Budget tests per clause (KZ-bugfix--init-ctrlc-abort-2) |
| R6 | A visual check of the new rows needs a person, and no screen capture is allowed | A HITL check numbered per item, a verdict recorded only for what JC's answer names (KZ-changes--akili-panel-polish-1) |
| R7 | Tests must not cite this active spec path | KZ-changes--archify-diagrams-1 |
| Q1 | One threshold for both windows (recommended), or one per window? | JC / specify |
| Q2 | Accept `0` (alerts on any reading), or `1–100`? The brief says 0–100 | JC / specify |
| Q3 | Should alerts fire while the pane is closed? Recommended: yes, since the user opted in and a toast does not open the pane | JC / specify |
| Q4 | Show reset time as relative (`resets 2h`) or absolute, and drop it first on a narrow pane? | Specify |
| Q5 | Generate a mockup of the rows (opt-in), or rely on the §4 sketch? | JC |

## 13. Success Criteria

- [ ] A `measure` event with `seven_day` 31% and `five_hour` 42% draws `week … 31%` and `5h … 42%`. With `rateLimits: []`, both rows read `—`.
- [ ] A malformed or non-finite `percentUsed` reads `—` and raises no alert.
- [ ] With the threshold at 80, the readings 79 → 81 → 85 → 90 raise exactly one toast. The readings 81 → 70 → 82 raise two. A changed `resetsAt` with a reading still above 80 raises a second toast.
- [ ] `/akili-panel alert abc`, `alert -1` and `alert 101` are rejected and the stored value is unchanged. `alert off` stops toasts. `/akili-panel` with no argument opens the pane as today.
- [ ] With no threshold set, no toast ever fires.
- [ ] `test/akili-panel-contract.test.js` passes unchanged: no `deny`, no `next({…})`, the same hook set, and only `akili-panel` registered.
- [ ] The existing panel tests pass. `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` are green.
- [ ] `/akili-execute`, `/goal` and every file under `.claude/commands/` are unchanged by this spec.

## 14. Next Step

```text
/akili-specify changes/usage-guard-panel
```
