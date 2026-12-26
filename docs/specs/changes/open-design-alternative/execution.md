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
