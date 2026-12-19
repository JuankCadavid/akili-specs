# Judgment Day — changes/usage-guard-panel design.md

| Field | Value |
|---|---|
| Target | `design.md` + `requirements.md` + `proposal.md`, frozen copies (sha256 design `b0df421f…`, requirements `6b659593…`, proposal `cfaca2a6…`) |
| Code at | `37baac4` · host types Claude Code 2.1.341 |
| Mode | judgment_day, `/akili-specify` Step 2.5 Review Design (JC, 2026-12-10) |
| Judges | 2 blind, read-only, model sonnet (author opus) |
| Round | 0 (initial judgment) and 1 (correction + scoped re-judgment) |
| State | **approved**: no severe finding open; R-1 … R-6 recorded as info |

## Counts

| Kind | Count |
|---|---|
| Confirmed severe (both judges, severe) | 3 (C-1, C-2, C-3) |
| Confirmed, severity split (one severe, one warning) | 1 (C-4) |
| Confirmed warning (both judges) | 6 (W-1 … W-6) |
| Suspect (one judge) | 12 (S-1 … S-12) |
| Contradictions between judges | 0 |

## Confirmed severe

| ID | Judges | Finding | Evidence (as run) | Needs |
|---|---|---|---|---|
| C-1 | A J-1, B J-1 | The design adds a second `$.ui.toast(`; the contract test pins exactly one, in `press` | `test/akili-panel-contract.test.js:134-139` (`.length, 1`); orchestrator re-read confirms | FR-8 amendment (JC): the bound becomes "one in `press`, one in `checkAlerts`" |
| C-2 | A J-2, B J-1 | The new `alerts` atom breaks the closed seven-atom list | `test/akili-panel-contract.test.js:148-150` (`deepEqual` on 7 keys); orchestrator re-read confirms | FR-8 amendment (JC), or keep alert state in a module variable (FR-7 still met; lost on plugin reload) |
| C-3 | A J-3, B J-2 | `ui.render` gains `$.clock.now()`; the render may call only `$.ui.resolve` | `test/akili-panel-contract.test.js:154-157`; orchestrator re-read confirms | Design fix only: take `now` from `view.refreshedAt` (`register.jsx:48`), no test change |

## Confirmed, severity split

| ID | Judges | Finding | Evidence | Needs |
|---|---|---|---|---|
| C-4 | A J-11 (warning), B J-3 (severe) | §6 answers `Usage alert not saved: <reason>`; FR-6 says a store failure never reaches the command or the person as an error | `requirements.md` FR-6 vs `design.md` §6 last row | FR-6 carve-out for the command's own answer (both judges prefer telling the person), JC |

## Confirmed warnings

| ID | Judges | Finding | Proposed fix |
|---|---|---|---|
| W-1 | A J-7, B J-4 | `checkAlerts` reads then writes; `startSession` and the first `session.measure` can overlap and both toast; `update`'s fn may rerun (`types:23484-23490`) | Run `alertStep` inside the `update` updater (the `press` pattern, `register.jsx:170-173`), toast after it resolves; reset `alerts` before any await in `startSession` |
| W-2 | A J-10, B J-5 | Re-arm on "resetsAt differs" assumes `resetsAt` is stable within a window; no row | New `data-env` row, settled by T1 logging two successive `resetsAt`; compare at minute resolution |
| W-3 | A J-5, B J-6 | P-11 consumer sweep incomplete | Add `flow.test.js:1016, :1128, :1413-1414, :1717-1722`, `panel.test.tsx:880`, `contract.test.js:172-175`, plugin `README.md:5` (version) |
| W-4 | A J-12, B J-7 | No `live-path` row for the host dispatching args to `/akili-panel` (`register.jsx:158` no `argumentHint`, `:14/:209` OTHER_AKILI, `types:2541-2543`) | Add the row, settled at T5; add an `argumentHint` |
| W-5 | A J-6, B J-12 | A `week`/`5h` row is 44-46 columns at full width, wider than `ctx` (45): breakpoints shift | State it in §8, or cap the reset part; thread `now` into the `ladderStep` call (`flow.mjs:780`) |
| W-6 | A J-14, B J-12 | Adding `checkAlerts` to the `later()` list asserts nothing (the scan reads only hook blocks, `contract.test.js:56-59`) | Reword §9; FR-8's allowed edit is not the guard it reads as |

## Suspect (one judge, not auto-fixed)

| ID | Judge | Finding |
|---|---|---|
| S-1 | A J-4 (severe) | Bar is 12 cells (`flow.mjs:518` `BAR.cells: 12`), not 10 as §8 says — orchestrator re-read confirms the constant |
| S-2 | A J-8 | A hung `$.store.get` in `checkAlerts` inside `startSession` delays `startTimer` (`register.jsx:161-162`) |
| S-3 | A J-9 | Raising a threshold, or off-then-on while above, never re-arms |
| S-4 | A J-13 | Docs claim minimum 2.1.318 (`docs/plugins/akili-panel.md:5`); no row on when `rateLimits`/`timeoutMs` appeared |
| S-5 | A J-15 | New `STRINGS` entries must survive `flow-coverage.test.js:543-549` |
| S-6 | A J-16 | Cite drift: `later()` list at `contract.test.js:57` |
| S-7 | B J-7 | No `shared-state` row for the `usage` atom (writers `register.jsx:122, :128, :131`; reader `:257`) |
| S-8 | B J-7 | Two sessions read-modify-writing the single `usage-alert` key can lose an update; use `ifVersion` (`types:4890-4894`) or two keys |
| S-9 | B J-8 | DD-4 rationale wrong (at 21 rows Skills clips, not the title); 23 is right; P-12 cites a comment |
| S-10 | B J-9 | `resetSums` hand-builds usage (`register.jsx:131`) so `limits` must be added; the `:128` strip keeps stale limits |
| S-11 | B J-10 | P-13 refuted: `/clear` drops only `lasts:'transcript'` values (`types:19115-19117`); `alerts` likely survives |
| S-12 | B J-11 | Register an `argumentHint` (`types:2616`) |

## Premise Ledger attack

| Row | Judge A | Judge B |
|---|---|---|
| P-1, P-3, P-5, P-6, P-7, P-9, P-10 | confirmed | confirmed |
| P-2 (High, UNVERIFIED) | not re-run (live session) | not re-run (live session) |
| P-4, P-8 | confirmed | confirmed; live-path incomplete (W-4) |
| P-11 | refuted (incomplete) | incomplete (W-3) |
| P-12 (Low, UNVERIFIED) | confirmed in part | 21→23 confirmed by hand count; rationale refuted (S-9) |
| P-13 | confirmed | not confirmed; secondary citation (S-11) |

## Round 1 — correction (JC, 2026-12-10)

JC chose **Fix and Re-judge**. The quote: «FR-8: widen it to allow a second toast in checkAlerts (C-1) and an 8th atom `alerts` (C-2); update the contract test to permit exactly that and nothing looser. FR-6: add the exception … (C-4). C-3: fix in design via view.refreshedAt. Also fold in W-1..W-6, S-1, S-8, S-10 and S-11.»

| Work unit | Files |
|---|---|
| FR-6 exception, FR-8 widened, Amended row | `requirements.md` |
| C-3, W-1 … W-6, S-1, S-8, S-10, S-11; Premise Ledger 13 → 15 rows (P-13 re-grounded, P-14 and P-15 added) | `design.md` |

The fixes were made with the file-edit tools. The delta was frozen at `/private/tmp/claude-501/s/871843667243/scratchpad/jd-round1/` (`delta-design.diff`, `delta-requirements.diff`; design sha256 starts `0277c5a7`, requirements `25b7cc22`).

## Round 1 — scoped re-judgment

Two fresh blind re-judges (sonnet) saw only the frozen round-0 ledger and the delta.

| Ledger IDs | Re-judge A | Re-judge B |
|---|---|---|
| C-1, C-2, C-3, C-4, W-1 … W-6, S-1, S-8, S-10, S-11 | all resolved | all resolved |
| Count line «15 rows. 10 verified, 5 UNVERIFIED (2 High: P-2, P-14; 3 Low: P-12, P-13, P-15)» | matches | matches |

**New findings caused by the fixes (none severe):**

| ID | Judges | Severity | Finding | Proposed fix |
|---|---|---|---|---|
| R-1 | A R-3, B R-1 (**confirmed**) | warning | W-1 dropped the reset at session start. "A new session starts armed" (FR-7) now rests on the atom's initial value, and no row verifies that for resume or fork. P-13 covers `/clear` only | Restore one blind write `update($, alerts, () => ({}))` at the top of `startSession`. It does not read and then write, so W-1 still holds. Or widen P-13 to resume and fork |
| R-2 | B R-2 | warning (suspect) | P-14 (High) may be settled only at T5, after T2–T4 have built the routing. The Hand-off rule wants it settled as the owning task's first step | T1 always probes the args path (a headless `/probe-usage alert week 80`, or a short HITL step) |
| R-3 | A R-1 | warning (suspect) | The P-14 citation `types:2541-2543` does not reproduce. The args-rewrite sentence is at `types:2503-2506` («a hook rewrites it with `next({ ...e, args })`»). The orchestrator re-read confirms this | Cite `types:2503-2506` (and `:2536-2538` for "a hook above changed the arguments") |
| R-4 | A R-2 | warning (suspect) | The design says the render "already reads" `view.refreshedAt`. Today only `register.jsx:48` writes it, so `paneRows` gains a read | Reword, and add flow tests with and without `refreshedAt` |
| R-5 | A R-4 | warning (suspect) | `requirements.md:45` says the alert re-arms when "the window's reset time changes", which is looser than design §7's 10-minute tolerance. The orchestrator re-read confirms the line | Add "by more than 10 minutes (design §7)" |
| R-6 | A R-5 | info | The only-called-from assertion must skip the `function checkAlerts(` definition line | State this in the task |

## Terminal state

No severe finding is open after the scoped re-judgment, and every round-0 ID is resolved by both re-judges. R-1 … R-6 stay `info` under the skill's rule that only severe findings are fixed. JC decides whether to fold them in before Phase 3.

JUDGMENT: APPROVED ✅

## After the judgment — fixes made after review, not re-judged (JC, 2026-12-10)

JC: «Option 2: fold R-1, R-3, R-4, R-5 and R-6 as post-review fixes (not re-judged), then go to Phase 3 (tasks.md). R-2: JC authorizes T1 to run a second headless probe (claude -p, haiku, one turn, `/probe-usage alert week 80`), two runs total … execute stage only, do not run now.»

| ID | Change | File |
|---|---|---|
| R-1 | `startSession` first writes `alerts` back to armed with one write that does not read the atom. §5 lifetime and the §7 hook row are updated | `design.md` |
| R-2 | P-14 is always settled at T1 by a second headless run. §12 step 3b and the P-14 *Settled by* cell are updated | `design.md` |
| R-3 | The P-14 citation becomes `types:2503-2506` and `:2537-2538` | `design.md` |
| R-4 | The wording says `paneRows` **gains** a read of `view.refreshedAt`; flow tests cover it set and absent | `design.md` |
| R-5 | The Armed/fired definition says the alert re-arms on a reset-time change of more than 10 minutes | `requirements.md` |
| R-6 | The only-called-from scan skips the definition line | `design.md` |

S-7 was closed at the verification checklist (JC, 2026-12-10) by adding Premise Ledger row P-16, the `usage` atom's writers and reader. It was not re-judged.

These six changes are annotated **fixed, not re-judged** (R-1, R-2, R-3, R-4, R-5, R-6). The APPROVED verdict above covers the design as it stood at the round-1 delta.
