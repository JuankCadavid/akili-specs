# Execution: Model Routing Rebaseline, December 2026

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Base | `6fa086b`; baseline suite 3146 tests, 3146 pass |
| Budget | 7 tasks · ~400 authored lines · 13 review rounds |
| Models | Leader `opus` (session); Implementer `opus`; Reviewer `sonnet`. No Step 8E wrappers in this worktree, so each worker loads its persona from `.agents/`. Author ≠ auditor holds |
| Personas | `doctor --agents --fix --allow-branch` run 2026-12-23; result "No persona drift blocking CI" |
| Suite runner | The full suite runs as four parallel parts; its 3146 test names equal those of plain `npm test` |

## 2. Task Execution History

### T1 — Fence digest and legacy fallback: PASS (2026-12-23)

- **Attempts:** 1. **Files changed:** `bin/routing.js`, `bin/akili.js`, `.gitattributes`, `.claude/templates/legacy/` (2 copies), `test/fixtures/routing-legacy-2.50/` (4 files), `test/routing.test.js`, `test/routing-io.test.js`.
- **Red before code:** FR-1 regression: expected `'replaced'`, actual `'refused (hand-edited fence; --force to regenerate)'`. FR-2 upgrade, both fixtures: the same. Refused legacy run: expected `'skipped (fence refused)'` ×5, actual `'created'` ×3 and others.
- **Falsifiers (scratch copies):** digest ignored → 4 fail. Legacy rendering dropped → 6 fail. Trailing newlines trimmed before hashing → 1 fail (blank-line test: expected `refused …`, actual `replaced`).
- **Evidence re-run (Leader, inline):** `VERIFIED`. Full suite 3166 tests, 3166 pass, 0 fail (3146 + 20). Both legacy files byte-identical to `6fa086b`; `pack:dry-run` lists 2; `install --tool all --dry-run` lists 0; `git diff --check` clean.
- **Reviewer (`sonnet`):** PASS. Every FR-1 and FR-2 clause in scope mapped to code and to a test; the `claude` fixture reproduced with the real old CLI.
- **ADVISORY:** (risk) a package ≤ 2.50.0 run on a newer answers file drops the digest and rewrites the fence. (reliability) no test guards NFR-4. (readability) the dial text exists twice until T3.
- **spawns:** implementer, not reported by host, ended complete; reviewer, not reported by host, ended complete.
- **Requirements covered:** FR-1; FR-2 except its placeholder clause; NFR-1, NFR-2, NFR-4.
- **Decisions made:** spec edit, `design.md` §5.1 and `requirements.md` FR-2: `--force` is offered only for a hand edit, because it does not repair a malformed fence.
- **Budget note:** 1 of 7 tasks, 1 of 13 rounds, ~82 authored lines of ~400.
- **Gate:** `auto-approved (pre-approved mode)`.
