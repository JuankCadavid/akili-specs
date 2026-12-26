# Execution Log: OpenDesign as a Third Design Alternative

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Approval Mode | `pre-approved` (routine gates) |
| Measurement base | the spec commit that precedes T1 |
| Personas | `.agents/` copied from the main checkout and updated with `akili doctor --agents --fix`; no tool-native wrappers, so workers are seeded from the persona files |

## 2. Task Execution History

### T1 — The `open-design` skill and its registration

- **Final status:** PASS · **Date:** 2026-12-26 · **Attempts:** 2 · **Base:** `f4f709e`
- **Attempt 1**
  - Files: `.claude/skills/open-design/{SKILL.md,references/setup.md,references/mcp-tools.md}`, `docs/skills/open-design.md`, `test/open-design.test.js` (new); `flow.mjs` catalog; `docs/{cli,overview}.md`, `docs/skills/{README,governance}.md`; six existing tests and the doctor fixture (set and count literals, and two row offsets that move because the conditional group grew by one).
  - Falsifiers run, then restored: `search_files` removed from `mcp-tools.md` → the 22-tool test failed with `'search_files'` missing from `Files`; `flow.mjs` entry removed → `skills missing from SKILL_CATALOG: open-design`.
  - Evidence re-run (Leader): `VERIFIED` — 3438 tests, 3438 pass, 0 fail, 0 skipped; `verify:cli` 46 skills.
  - Reviewer: **FAIL**, 3 issues: (1) no "when to choose it" content (design §4); (2) the `OD_DATA_DIR` row lost the `<cwd>/.od` fallback, the read-only app folder and `EPERM` (FR-5, P-4); (3) `queued`, the two deck choices, "not approved production code" and "octal-dump utility" were dropped or weakened (brief §3).
- **Attempt 2**
  - Files: `SKILL.md`, `references/setup.md`, `test/open-design.test.js`.
  - Red first: 7 of 10 new assertions failed on the missing phrases (for example `missing: <cwd>/.od`); the other 3 cover text that already existed.
  - Evidence re-run (Leader): `VERIFIED` — 3448 tests, 3448 pass, 0 fail, 0 skipped; pack and `git diff --check` exit 0.
  - Reviewer: **PASS**.
- **Spawns:** Implementer (`sonnet`) and Reviewer (`opus`): calls and tokens not reported by host; the Implementer counts about 20 calls in attempt 1.
- **Leader additions, `[advisory-grade]`:** a non-zero `skippedFileCount` counts as missing files (confirmed in `mcp.ts`); assertions for setup commands and the recharge row.
- **ADVISORY (recorded only):** `setup.md` says to copy `args` as shown but not `env`; one note in `mcp-tools.md` on the project fallback is broader than `delete_project` and the run tools.
- **Requirements covered:** FR-5, FR-6 except `AGENTS.md` (T2), FR-7 (skill page), NFR-1 to NFR-3.
- **Gate:** `auto-approved (pre-approved mode)`
- **Running totals after T1:** counted with T2 below; review rounds 2.

### T2 — The shared reference and the routing text

- **Final status:** PASS · **Date:** 2026-12-26 · **Attempts:** 2
- **Attempt 1**
  - Files: `impeccable-bridge/references/design-tools.md` (new), `design-routing.md`, `impeccable-bridge/SKILL.md`, `AGENTS.md`, `docs/flow.md`, `docs/skills/impeccable-bridge.md`; tests `open-design`, `design-skill-routing`, `impeccable-bridge`, `install-cursor`.
  - Red first: 12 tests failed on the missing `design-tools.md` (`ENOENT`), 3 on missing routing lines (for example `missing row: | open-design (packaged)`).
  - Falsifier run, then restored: Claude Design and `open-design` swapped in the selection rule → `AssertionError: selection order: … at 62,141,101`.
  - Evidence re-run (Leader): `VERIFIED` — 3463 tests, 3463 pass, 0 fail, 0 skipped.
  - Reviewer: **FAIL**, 1 issue: confidential material with OpenDesign unavailable had no stated outcome (KZ-004, FR-1's BUT clause), and "the next tool" does not exist after the last tool.
- **Attempt 2**
  - Files: `design-tools.md`, `test/open-design.test.js`. Red first: 3 assertions on the missing sentences.
  - Evidence re-run (Leader): `VERIFIED` — 3464 tests, 3464 pass, 0 fail, 0 skipped; pack and `git diff --check` exit 0.
  - Reviewer: **PASS**, no advisory. The matrix rows, the environment ladder and the image-credit clause show no diff.
- **Decision — execute-time spec edit:** `design.md` §5, row 1 and the modifier, now state both outcomes. The Reviewer confirmed that the meaning of FR-1 is unchanged.
- **Leader addition, `[advisory-grade]`:** the comparison table says that OpenDesign telemetry is on by default and can carry prompts.
- **Spawns:** Implementer (`sonnet`) and Reviewer (`opus`): not reported by host; the Implementer counts about 17 calls in attempt 1.
- **ADVISORY (recorded only):** the *Fallback* section of the bridge and line 29 of its docs page still name only `stitch-design` for mockups.
- **Requirements covered:** FR-1, FR-6 (`AGENTS.md`), FR-7 (bridge page, `flow.md`), NFR-1, NFR-3.
- **Running totals:** tasks 2 of 3; authored 271 (estimate 280, stop at 430); review rounds 4 (estimate 6, stop at 10); test 404 (estimate 330); prose 52 (estimate 130). `budget note:` test lines are above the estimate because both reviews asked for one assertion per clause.
- **Gate:** `auto-approved (pre-approved mode)`

### T3 — The commands, their pages and the changelog

- **Final status:** PASS · **Date:** 2026-12-26 · **Attempts:** 2
- **Attempt 1**
  - Files: `.claude/commands/akili-{propose,specify,validate,constitution}.md`, `docs/commands/akili-{propose,specify,validate}.md`, `CHANGELOG.md`, `test/open-design.test.js`.
  - Red first: 12 tests, for example `missing order: stitch-design < Claude Design < open-design < self-contained HTML sketch at 143,165,-1,187`.
  - Falsifier run, then restored: `mockup/opendesign/` removed from `akili-validate.md` → `FR-4 validate recognizes mockup/opendesign/ … missing`.
  - Evidence re-run (Leader): `VERIFIED` — 3479 tests, 3479 pass, 0 fail, 0 skipped.
  - Reviewer: **FAIL**, 2 issues: (1) the older line "If Stitch MCP is unavailable, fall back to the Claude Design MCP" could still switch silently, or send confidential material to a hosted tool, because the route bullet said "before the order"; (2) the CHANGELOG test would break when a later spec names `open-design`.
- **Attempt 2**
  - Files: `akili-propose.md` (route bullet), `CHANGELOG.md`, `test/open-design.test.js`. The bullet now says that `design-tools.md` decides instead of the order and every fallback in the section.
  - Red first: 2 assertions. The CHANGELOG test stayed green in a simulated release cut with a newer section that names `open-design`.
  - Evidence re-run (Leader): `VERIFIED` — 3479 tests, 3479 pass, 0 fail, 0 skipped; `verify:cli` 46 skills; pack and `git diff --check` exit 0.
  - Reviewer: **PASS**, no open advisory.
- **NFR-1 scan (added lines since the base of the branch):** patterns for home and private paths, ARNs, 12-digit numbers, access keys, email addresses and profile flags. Hits: only the package's author credit and one secret pattern inside a test. URLs: the OpenDesign repository and one design MCP address that the repository already published.
- **Spawns:** Implementer (`sonnet`) and Reviewer (`opus`): not reported by host; the Implementer counts about 13 calls in attempt 1.
- **Requirements covered:** FR-2, FR-3, FR-4, FR-7, NFR-1.
- **Running totals:** tasks 3 of 3; authored 283 (estimate 280, stop at 430); review rounds 6 (estimate 6); test 521 (estimate 330); prose 61 (estimate 130). `budget note:` only test lines are above the estimate, for the reason logged in T2.
- **Gate:** `auto-approved (pre-approved mode)`

### Validation remediation

- **Final status:** PASS · **Date:** 2026-12-26 · no new task: every edit completes a clause of FR-1, FR-3, FR-4 or FR-5
- **Source:** an independent validator (`opus`) that read the finished branch as a whole.
- **Edits:** `open-design/SKILL.md` (new step 1, *Safeguard*, before any brief or run, with the outcome when the user refuses; the source of the `designSystem` id; the first-run privacy banner), `design-tools.md` (telemetry, and the image provider of the comp-led path), `akili-validate.md` (a difference settled at the design gate is not a finding), both OpenDesign test files.
- **Red first:** 9 assertions, for example the missing `sensitive or confidential material` step. The step pin in the coverage tests also went red (7 steps, not 6); the Tester confirmed that the change was intended and now pins the step names in order. Mutation: safeguard moved below `start_run` → `the safeguard (row 4) comes before collect_brief (row 1)`.
- **Spec edits:** FR-5 (privacy clause), `design.md` §5 (modifier), `judgment.md` (the missed pause is now recorded as a deviation).
- **Re-check:** validator **PASS**; it asked for the refusal outcome, which was then added.
- **Test totals:** T1 to T3 above count `test/*.test.js` only, 9 below `npm test`; `test-report.md` explains the difference.

## 3. Summary

All three tasks passed, each on its second attempt. Every first-attempt FAIL was a real gap in the text, not a failed test: blurred setup facts (T1), an input with no outcome (T2) and an older fallback line that contradicted the new rule (T3).
