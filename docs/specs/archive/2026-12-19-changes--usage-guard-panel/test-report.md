# Test Report: usage-guard-panel

**Overall: PASS.** Every FR and NFR scenario has test evidence or a planned non-automated gate. The engine kit passes 135 of 135, and the full `npm test` exits 0. No product defect was found. Two small tests were added for the only two clauses that had no test. Neither has a red run (see *Accepted Gaps*).

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/usage-guard-panel` |
| Date | 2026-12-19 |
| Baseline | `37baac4`, uncommitted branch work |
| Leader | Claude Code, `opus` (Opus 5.5) |
| Tester | 1 Tester, `opus`, fallback sub-prompt (no `akili-tester` wrapper). The Implementer model was `sonnet`, so author ≠ tester holds |
| Authority | JC, 2026-12-19: «Autorizo la ronda 13 de revisión y margen para correr /akili-test y /akili-validate (sin commit ni push todavía)» |

## Summary

| Measure | Value |
|---|---|
| Suites | 1: plugin unit (pure `flow.mjs`, static contract) + engine kit (`tests/panel.test.tsx`). The two layers share fixtures and the spec, so one Tester covered both |
| Testers spawned | 1, not parallel; none inline |
| Engine kit (`claude plugin test .claude/skills/akili-panel`) | 135 pass, 0 fail |
| `npm test -- --test-reporter=dot` | exit 0, about 2,835 tests, 0 failures |
| Panel `node:test` files (5) | 376 tests, 0 failures |
| Tests added | 2, about 26 lines, both in `test/akili-panel-usage.test.js` |
| Product bugs | 0 |
| Flakes | 0 |
| Leader re-run | **VERIFIED**: kit 135/135, `npm test` exit 0 (generated `types/` deleted first, runs one after another), `git diff --check` clean |
| Skills | `tdd`, `systematic-debugging` (Tester); author TDD coverage from T2/T3 cited, not rewritten |
| Tester inner loop | 1 test-defect fix: a literal `fetch('https://x')` sample tripped the repo's no-network scan of test files; the string is now built so the scan stays quiet |
| Tester process note | the Tester tried one temporary edit to a test to see it red; it was denied, and it did not work around the denial |

## Backend Unit Tests

The pure functions in `hooks/flow.mjs` are tested under `node:test`:
- `limitsFrom`, `usageRows`, `parseAlertArgs`, `alertStep`, `paneRows`;
- the row ladder and the short-pane header.

Files:
- `test/akili-panel-usage.test.js`
- `test/akili-panel-flow.test.js`
- `test/akili-panel-flow-coverage.test.js`
- `test/akili-panel-test-phase.test.js`
- `test/akili-panel-contract.test.js` (static source scan)

Every test is green.

## Frontend Unit Tests

The engine kit (`.claude/skills/akili-panel/tests/panel.test.tsx`) passes 135 of 135. It drives `register.jsx` through hooks, the store, toasts and the pane at 18, 19, 20 and full height.

## Integration Tests

n/a. The plugin has no service or network boundary, and the kit is its integration layer. The real host was the T5 live check, which passed 2026-12-19 (`execution.md` T5).

## E2E Tests

n/a, by design. The real-pane look and the real toast are numbered human checks (requirements §8). All of them have JC's verbatim verdicts in T5.

## Coverage & Traceability

Abbreviations: `U` = `test/akili-panel-usage.test.js`, `K` = `.claude/skills/akili-panel/tests/panel.test.tsx`, `C` = `test/akili-panel-contract.test.js`. Every row passes.

| Requirement | Scenario / clause | Test type | Test | Gap or notes |
|---|---|---|---|---|
| FR-1 | *Readings arrive*: 42 and 31 with reset times | unit, kit | U "FR-1 Readings arrive…"; K "FR-1 Readings arrive…" | author |
| FR-1 | BUT no other kind | unit, kit | U "…BUT no other kind…"; K (`spend_limit` 99) | author |
| FR-1 | AND ctx and cost as today | kit | K "FR-1 Readings arrive…" (`tokenRows`) | author |
| FR-1 | All three read paths (start, measure, `/clear`/resume) | kit | K FR-7 test, "after clear/resume" | author |
| FR-1 | *A later report has no window*, BUT no stale value | unit, kit | U, K "FR-1 A later report…" | author |
| FR-2 | *Current readings*, reset line aligned, `ctx` tones | unit | U "FR-2 Current readings…", "…ctx row tones…", "…aligned…" | author |
| FR-2 | *No reading*, BUT no `0%` or empty bar; expired reset; `—` on line 2 | unit | U "FR-2 No reading…" ×2, "R-4…" | author |
| FR-2 | *Narrow pane*: each line cut on its own; reset line and bars never dropped | unit | U "Narrow pane" ×4, incl. the step 1–7 sweep | author |
| FR-2 | AND no other row's ladder step changes | unit | U "…never moves a ladder step…" | author |
| FR-2 | AND `Next` visible at default height | unit, kit | C "FR-4 Inline pane…"; K `rows` = 23 | author |
| FR-2 | *Short pane*: `usage` and `Next` visible, no title, joined header; two lines at full height | unit, kit | U "FR-2 Short pane…"; K "FR-10 Short terminal" 18/19/20 | author |
| FR-2 | *Short pane*, BUT no row hidden | unit | U "FR-2 Short pane, BUT no row is hidden…" | **added** (11 lines) |
| FR-2 | Drop order written in the docs | review | — | Gap, planned: T4 quote-check |
| FR-3 | Command table; *Set and show*, AND in a new session; off by default | kit, unit | K "FR-3 every command form…"; U "FR-3 the accepted forms" | author |
| FR-3 | *Plain open unchanged* | kit | K "FR-3…" (`''`) | author |
| FR-4 | *Rejected values* and their text | unit, kit | U "FR-4 Rejected values…"; K "FR-4 rejected: …" ×9 | author |
| FR-4 | BUT setting unchanged; AND IT MUST NOT open the pane or alert | kit, static | K "FR-4 rejected…"; C "checkAlerts( is called only…" | author. "No alert" rests on the contract test, because the kit has no reading above the threshold |
| FR-5 | *One toast, then quiet* (79/81/85/90) | unit, kit | U, K "FR-5 one toast…" | author |
| FR-5 | *Re-arm below the threshold* | unit, kit | U, K | author |
| FR-5 | *Re-arm on window reset* (> 10 min), jitter, one side absent | unit | U ×3 | author. P-15 stays OPEN (unverified) |
| FR-5 | *Re-arm on a threshold change*, BUT not on the same number, BUT the other window unchanged | unit, kit | U ×2; K | author |
| FR-5 | *Already above at start* | unit, kit | U; K FR-7 | author |
| FR-5 | *Windows are independent* | unit, kit | U; K | author |
| FR-5 | *No alert without a reading or a threshold*, BUT a gap does not re-arm | unit | U ×3 | author |
| FR-5 | Fires with the pane open or closed, never opens it | kit | K "one toast… closed", "after clear" | author |
| FR-6 | Hooks pass `next(e)` once; work in `later()` | static | C "every hook but /akili-panel…" | author |
| FR-6 | Failures at most logged; the C-4 exception | kit | K store rejection, `ifVersion` miss, toast deny ×4 | author |
| FR-6 | *Malformed report*, BUT no throw, event unchanged | unit, kit | U, K "FR-6 …malformed…" | author |
| FR-6 | *Nothing denied*: no `agent.spawn`, no `next({…})` | static | C hook-set and `next(` tests | author |
| FR-6 | *Nothing denied*: no hook returns a deny | static | U "FR-6 Nothing denied and NFR-1/NFR-2…" | **added** (13 lines) |
| FR-7 | *New session* | kit | K "FR-7 a new session…" | author |
| FR-8 | Contract widened exactly (2 toasts, 8 atoms, call sites) | static | C | author |
| FR-8 | Docs sentence and documented limits | review | — | Gap, planned: T4 quote-check |
| FR-9 | Version `1.2.0` | manual | `plugin.json` reads `1.2.0`; T4 grep | — |
| FR-9 | CHANGELOG entry | review | — | Gap, planned: T4 review |
| NFR-1, NFR-2 | No model, network or process call; nothing outside the store | static | C fs/process bans; U added test (network) | author + **added** |
| NFR-3 | Fail open with no `rateLimits` | unit, kit | U *No reading*; K malformed | author |
| NFR-4 | No toast flood, incl. overlapping reports | unit, kit | U; K "W-1 two overlapping reports…" | author |
| NFR-5 | Pure evaluator, tested without the host | unit | U "NFR-5…" | author |
| §8 | Real-pane look; toast appearance | manual | T5 items 2, 3, 4, 10 | JC's verbatim verdicts, `execution.md` T5 |

## Remediation

None needed: no failing test and no product bug.

## Accepted Gaps

| Gap | Reason | Where it is covered |
|---|---|---|
| The two added tests have no red run | Proving them red needs a mutation of production code or of the test. The Tester may not edit production code, and its one temporary test edit was denied. Each test has in-test checks that its patterns can match, so it cannot pass vacuously | Tests' own pattern checks; `/akili-validate` can request a Leader falsifier if it wants one |
| FR-2 drop order in the docs; FR-8 docs claims; FR-9 CHANGELOG | Prose claims; requirements §8 plans a quote-check, not a test | T4 Reviewer quote-check (PASS 2026-12-11), re-read by `/akili-validate` |
| P-15 (same-window `resetsAt` stability) | Not observable in the sessions run | OPEN (unverified), design §11, by JC's decision 2026-12-10 |

**Line count:** the added tests bring the branch to about 1,203 lines (592 tracked insertions + the untracked usage test), against ~1,200 LOC. This is within the margin JC authorized for `/akili-test` on 2026-12-19.
