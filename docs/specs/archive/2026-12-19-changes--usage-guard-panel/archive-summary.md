# Archive Summary — usage-guard-panel

**Outcome: delivered and validated (re-validation PASS, 2026-12-19).** The `akili-panel` plugin 1.2.0 shows read-only `week` and `5h` usage readings in the pane, and offers an opt-in usage alert per window. Nothing is paused, stopped or denied. P-15 stays OPEN (unverified), as JC decided. Nothing is committed or pushed yet.

## Document Control

| Field | Value |
|---|---|
| Original Spec Path | `docs/specs/changes/usage-guard-panel/` |
| Archive Path | `docs/specs/archive/2026-12-19-changes--usage-guard-panel/` |
| Archive Date | 2026-12-19 |
| Archive authority | JC, card t37s400: archive, with no commit, push or PR yet |
| Branch | `JuankCadavid/usage-guard-panel` (worktree), baseline `37baac4` |
| Final Status | **Done**: 5 of 5 tasks `[x]`; `/akili-test` PASS; `/akili-validate` PASS after JC's fixes |
| Approval Mode | `gated` |

## Requirements Delivered

| Requirement | Delivered as |
|---|---|
| FR-1 | Readings from `session.start`, `session.measure`, `/clear` and resume; only `five_hour` and `seven_day` kept; no stale value |
| FR-2 | One `usage` row under `ctx`: a 6-cell bar and percent per window in `ctx`'s tones, never dropped. A `usage-resets` line under it, always drawn, aligned under each window (`—` with no reading or reset time). On a short pane the header joins into one line. `PANE_ROWS` 23 |
| FR-3, FR-4 | `/akili-panel alert week\|5h <1-100\|off>` and `alert off`, stored machine-wide with `ifVersion`. Rejected values answer the rejection, change nothing and never open the pane |
| FR-5 | One toast per crossing. It re-arms below the threshold, on a window reset (more than 10 min), on a threshold change and in a new session. The windows are independent. The pane is never opened |
| FR-6 | Every hook passes `next(e)` once. Failures are logged at most, apart from the C-4 answer. Nothing is denied |
| FR-7 | A new session re-arms the alerts |
| FR-8 | Contract test changed exactly as amended (toast count 2, `alerts` atom, `checkAlerts` call sites); docs sentence and limits |
| FR-9 | `1.2.0` in `plugin.json` and the README; CHANGELOG entry (fixed at validate, F-1) |
| NFR-1 … NFR-5 | No model or network call; nothing stored outside the store; fails open; no toast flood; pure evaluator tested without the host |

## Files Changed Summary

The figures come from `git diff --stat` against `37baac4`: 12 tracked files (+599 / −62), plus 1 new test file (612 lines). **1,211 LOC.**

| Area | Files |
|---|---|
| Plugin code | `hooks/flow.mjs` (`limitsFrom`, `usageRows`, `parseAlertArgs`, `alertStep`, joined header), `hooks/register.jsx` (`usageFrom`, `checkAlerts`, `alerts` atom, `alertCommand`, `PANE_ROWS` 23), `types/index.d.ts` |
| Plugin metadata and docs | `.claude-plugin/plugin.json`, `README.md` |
| Plugin kit tests | `tests/panel.test.tsx` |
| Repo tests | `test/akili-panel-usage.test.js` (new), `test/akili-panel-contract.test.js`, `test/akili-panel-flow.test.js`, `test/akili-panel-flow-coverage.test.js`, `test/akili-panel-test-phase.test.js` |
| Docs | `docs/plugins/akili-panel.md`, `CHANGELOG.md` |
| Removed (generated, JC-authorized) | `.claude/skills/akili-panel/tsconfig.json`, and the kit's `.claude-plugin/types/` after each run |

## Test Evidence Summary

| Check | Result |
|---|---|
| `claude plugin test .claude/skills/akili-panel` | 135 pass, 0 fail |
| `npm test` | exit 0 (376 tests in the 5 panel files) |
| `claude plugin validate` | passed (no-icon warning only) |
| `npm run verify:cli` / `npm run pack:dry-run` | exit 0 / exit 0, 522 files, no `tsconfig.json` or `types/` |
| `git diff --check`; `git diff --stat 37baac4 -- .claude/commands` | clean; empty |
| T5 live check (HITL) | Items 1–10 PASS, each with JC's verbatim verdict |
| `test-report.md` | PASS: 0 product bugs, 0 flakes, 2 tests added (never seen red, A-8) |

## Validation Summary

| Run | Verdict | Findings |
|---|---|---|
| First (2026-12-19) | FAIL | F-1 FAIL (CHANGELOG described two rows); F-2 … F-6 WARN |
| Re-validation (2026-12-19) | **PASS**, archive-ready | F-1 … F-6 resolved, no regressions; new advisories A-11, A-12 |

## Accepted Warnings Or Follow-Ups

| # | Item | Owner / state |
|---|---|---|
| A-1 | Start the 30 s timer before the alert check in `startSession` | **Follow-up spec**, deferred by JC (2026-12-11) |
| A-5 / P-15 | `resetsAt` stability across reports is unverified; a host that alternates sending and omitting it would toast on each change | OPEN (unverified), by JC's decision |
| A-2 | `.catch` on the R-1 re-arm before `command.register` | Advisory, recorded |
| A-3, A-8 | Weak `toastDeny` kit cases; the two `/akili-test` tests never seen red | Advisory, recorded |
| A-4 | Docs do not name resume or fork as re-arm points | Advisory, recorded |
| A-6 | An invalid first entry of a kind hides a later valid one | Advisory, recorded |
| A-7, A-11, A-12 | Stale comments (`register.jsx:28`, `usage.test.js:4`, `flow.test.js:21`); `requirements.md:60` "Today" row; `execution.md:320` correction note | Advisory, recorded |
| A-9 | The 2026-12-11 T5 step list ("4b") is not pinned in the spec folder | Advisory, recorded |
| A-10 | Implementer spawns overran the 60-call bound (130 calls at Amendment 4) | Kaizen (digest-update) |

## Historical Notes

- **Two pivots and three amendments, all JC-approved.** The T5 item 10 failure (an 18-row pane) replaced the two rows with one `usage` row (Amendment 2). JC then asked for bars and the word `resets` (Amendment 3), and for an always-drawn reset line with a joined short-pane header (Amendment 4). A threshold change re-arms its alert (Amendment 1, T4 gate).
- **Budget:** raised five times by JC, from ~650 LOC and ~8 rounds to ~1,200 LOC and ~12 rounds, plus round 13 and a margin for test and validate. Actual: 1,211 LOC, 13 rounds.
- **Premise Ledger:** P-2, P-12, P-13 and P-14 were settled (T1 probe, recount, T5). P-15 stays OPEN.
- **Process slips, disclosed:** read-only Bash `grep` calls by the Leader, Reviewers and Implementers against JC's Read-only instruction, each recorded in `execution.md`.
- **Environment:** Orca's Claude Code button loaded the older 1.1.4 copy from `~/.claude/skills`. Live checks use `claude --plugin-dir .claude/skills/akili-panel`.

## Diagrams

None. The spec has no `diagrams/` folder, and its design touched no baseline diagram slot.
