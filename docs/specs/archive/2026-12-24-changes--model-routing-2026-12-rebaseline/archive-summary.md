# Archive Summary: Model Routing Rebaseline, December 2026

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/model-routing-2026-12-rebaseline` |
| Branch | `feat/model-routing-2026-12-rebaseline` (local only: not pushed, no PR) |
| Base / last commit before the archive | `6fa086b` / `fa669f4` |
| Approval Mode | `pre-approved (JC, 2026-12-23)` |

## 2. Original Spec Path

`docs/specs/changes/model-routing-2026-12-rebaseline/`

## 3. Archive Date

2026-12-24

## 4. Final Status

**Delivered.** All seven tasks are done. Validation: PASS with 2 open WARN, 0 open FAIL. Tests: 3205 of 3205 on macOS.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1, FR-2 | `akili routing` tells an untouched `AGENTS.md` section from a hand edit by its recorded digest, and recognizes sections written by v2.34.0 to v2.50.0 |
| FR-3, FR-4 | December 2026 models and picks for all five hosts, plan-gated rosters included |
| FR-5 to FR-7 | Effort dial read from the registry, wrappers per host, model families refreshed |
| FR-8 | `docs/model-routing.md`, `docs/cli.md`, the constitution command and its page, and `AGENTS.md` agree with the registry |
| FR-9 | CHANGELOG entry under `[Unreleased]` |
| FR-10 | Each retired packaged model still recorded is reported once as `stale?` |
| FR-11 | A host mapped to retired models keeps its routing and gets a runnable move command |
| FR-12 | The Reviewer is checked against the Implementer file that stays on disk |
| NFR-1, NFR-3, NFR-4 | Met |
| NFR-2 | Met on macOS; Linux and Windows wait for CI (W-4) |

## 6. Files Changed Summary

21 files, 2,702 insertions and 597 deletions over `6fa086b`, excluding `docs/specs/`.

| Area | Added | Removed |
|---|---|---|
| `bin/routing.js`, `bin/akili.js` | 193 | 40 |
| Registry and section template | 68 | 74 |
| Frozen legacy copies (2 files) | 268 | 0 |
| `akili-constitution.md` command | 125 | 94 |
| Docs, `AGENTS.md`, CHANGELOG | 323 | 311 |
| Tests, fixtures, `.gitattributes` | 1,725 | 78 |

## 7. Test Evidence Summary

`test-report.md`: PASS, 0 `PRODUCT_BUG`. 3146 tests at the base, 3205 now. Each of 14 deliberate faults turned a new test red.

## 8. Validation Summary

`validation-report.md`: the first pass failed on two sentences of `docs/model-routing.md`; code and data were clean. Both, and three warnings, were corrected and re-checked. The upgrade from the v2.50.0 CLI was run on five hosts.

## 9. Accepted Warnings Or Follow-Ups

| # | Item | Route |
|---|---|---|
| 1 | W-4: Linux and Windows not run | The six CI legs on the PR |
| 2 | W-5: which Codex plans include Terra (P-8), whether the editor accepts the packaged ids in `.cursor/agents/` (P-15), and the four Codex ids on a live account | JC |
| 3 | Decisions: the `cursor` column name; GLM-5.3 over DeepSeek V4 Pro for OpenCode T1 and T3; plan-gated Sol as the Codex default | JC; the shipped defaults stand until changed |
| 4 | Grok Build may replace a model the plan lacks, the packaged Reviewer included; `composer-2.5[fast=false]` is the explicit standard variant; Terra needs Codex CLI 0.159.0 or later | Follow-up proposal |
| 5 | `TypeError` on an answers file with no digest and a missing tier (older than this spec); two author = auditor cases outside FR-12; the move command has no `--hosts` | Follow-up proposal |
| 6 | Codex `sandbox_mode` in an agent file is not honored; the `grok` CLI does not read `.cursor/agents/` | Follow-up proposal |
| 7 | Remote registry, scheduled refresh and MCP endpoint | Separate spec, by JC's decision of 2026-12-23 |
| 8 | Push, PR into `dev`, minor release | JC |

## 10. Historical Notes

- Judgment day found that a plain re-run after the upgrade would write placeholders over a working Codex or Antigravity routing. That finding produced FR-11 and FR-12.
- Four tasks needed a second attempt (T3, T4, T5, T7), all on wording. No HALT, Pivot, waiver, skip or tripwire.
- Budget: about 390 of 400 authored lines and 11 of 13 review rounds.
- This spec absorbed the local-only spec on `feat/antigravity-gemini-4-routing` (`5060f38`) as input. That branch and worktree were not modified.

## 11. Diagrams

None. The spec has no diagram folder or slot, and no baseline diagram became stale.
