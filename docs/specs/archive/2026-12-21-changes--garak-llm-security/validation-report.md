# Validation Report — Optional garak LLM assessment in `/akili-security`

> **Verdict: PASS, ready to archive.** Every requirement is met. The audit found two inaccurate explanations in the shipped guide and some stale spec text; all are corrected. The recipe has never run against a live garak.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Date | 2026-12-21 |
| Baseline / audited commit | `d237b8f` / `25fc8d6`, plus the corrections in section 11 |
| Auditor | Opus, fresh context. The Implementer was Sonnet |
| Deliverable / AI Agent | software / no |

## 2. Summary

| Check | Result |
|---|---|
| Tasks | PASS, 5 of 5 |
| Requirements | PASS, 10 functional and 5 non-functional |
| Build and tests | PASS, 3038 tests, 0 fail |
| Design conformance | PASS |
| Open FAIL findings | 0 |

## 3. Task Completion

T1 to T5 are `[x]`, each with a Reviewer PASS and evidence in `execution.md`. Totals: 840 lines against about 845, and 8 of 10 review rounds.

## 4. File Existence

PASS. The guide and its test file exist; the changed files match the design. In the skill folder only `SKILL.md` (integration section) and the new guide differ from the baseline.

## 5. Build Integrity

| Command | Result |
|---|---|
| Full suite, three shards | 1069 + 1269 + 700 pass, 0 fail |
| `verify:cli`, `pack:dry-run`, `git diff --check` | Exit 0 |
| `install --tool all` and `doctor --tool all` in a throwaway HOME | Exit 0 |

## 6. Requirement Coverage

| ID | Verdict | Note |
|---|---|---|
| FR-1 to FR-5 | PASS | Surface, availability, gate, authorization, bounded probes |
| FR-6 | PASS | Was WARN: right rules, wrong reasons. Corrected |
| FR-7 to FR-10 | PASS | Evidence, records and severity, verified names, audit rules |
| NFR-1 to NFR-5 | PASS | The command is at 230 lines, exactly its limit |

## 7. Linting & Code Quality

No lint command exists for prompt text; contract tests take its place. Advisory notes, none blocking:

| Lens | Note |
|---|---|
| Risk | A probe with 1 of 16 outputs evaluated counts as complete; showing evaluated against expected would expose thin evidence |
| Reliability | Azure rejects an `AZURE_MODEL_NAME` missing from garak's built-in lists; the guide does not say so |
| Reliability | The checks before a run do not use the isolation variables |
| Reliability | Re-sync step 4 omits the `PIN` literal in `test/akili-security-command.test.js`, a gap older than this spec |
| Resilience | No rule for a **Print** run reported after the index is written |
| Readability | The gate paragraph is dense, and the command has no spare line |
| Readability | `docs/flow.md` and `docs/overview.md` do not mention `llm-observed` routing |

## 8. Design Conformance

PASS. Decisions, scope, non-goals and success criteria hold. One disclosed narrowing: custom Python targets run only behind a local HTTP wrapper (DD-9). Figures agree across documents after the corrections.

## 9. Test Evidence Summary

`test-report.md` is current: all functional clauses pinned, NFR-3 and NFR-4 checked by reading. The auditor checked 13 groups of garak facts against v0.18.0 source.

## 10. Agent Guide / Constitution Impact

None. No module was created or reshaped.

## 11. Remediation

| Finding | Status |
|---|---|
| W-1 Guide gave a wrong reason for keeping keys out of options | Fixed, wording supplied by the auditor |
| W-2 Guide said everything garak writes stays in the attempt directory | Fixed, confirmed by the auditor |
| W-3, W-4 Stale budget, task count and `verbose` claim in `execution.md` | Fixed |
| W-5 Split table in `design.md` | Fixed |

Accepted risk: garak was never installed or run, by user decision. The first real use should be a small run against a test endpoint.

## 12. Archive Readiness Recommendation

Ready once the user has reviewed this summary: `/akili-archive changes/garak-llm-security`
