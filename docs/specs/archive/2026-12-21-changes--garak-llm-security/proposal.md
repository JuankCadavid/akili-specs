# Proposal: Optional garak LLM assessment in `/akili-security`

**Recommendation:** add one optional, separately gated step to `/akili-security` that runs NVIDIA garak against an LLM endpoint the user owns, after the source audit has passed its validators. The command keeps only the gate; the method lives in one new AKILI-owned companion file in the `security-audit` skill. Nothing vendored changes, and no dependency is added. Release class: **minor**.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Slug | `garak-llm-security` — derived from free-text argument (matches the branch name) |
| Type | Change |
| Deliverable | software (command prompt, skill companion, docs, tests) |
| Stack (detected) | Node.js (`package.json`) → no packaged skill |
| Approval Mode | pre-approved (session user, 2026-12-21). Mandate: "Pre-approved mode for routine gates (hard stops stay intact: push, PR, merge, tag, release, publish, AWS, rm -rf, akili update, global Claude install/model changes; everything strictly local)" and "Then drive the whole flow locally" |
| Added constraint | garak is **never installed** while building this spec (session user, 2026-12-21). Flags are verified by reading the source and docs of tag `v0.18.0` |
| Requirement source | The owner brief (`/akili-propose` argument). `source questions skipped — supplied by the brief (pre-approved mode)` |
| Upstream | `NVIDIA/garak`, tag `v0.18.0`, commit `2809f29c66238b25e9bcc4626b64631dcb61bea6`, Apache-2.0. Not vendored: no garak file is copied |
| Depends on | none |
| Parallel-safe | no. It touches the skill file count and the security docs that shared tests pin |

## 2. Intent

A source audit can show that untrusted text reaches a model, but not how that model behaves. Teams with an LLM feature should be able to add a small, consented behavioural check to the same audit, and get its results in the same index and routing.

## 3. Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| P1 | `/akili-security` has no step that exercises a model. It mentions no garak | `grep -ci garak .claude/commands/akili-security.md` → `0` |
| P2 | The audit forbids live endpoints on every run | `.claude/commands/akili-security.md:72` ("nothing installs dependencies, fetches from the network, or probes deployed endpoints") |
| P3 | The vendored skill forbids probing deployed endpoints and spending paid API quota | `.claude/skills/security-audit/SKILL.md:50` |
| P4 | The skill has source-level LLM attack classes, and sends unobservable model behaviour to `needs_validation` | `.claude/skills/security-audit/AI-AND-LLM.md:17` |
| P5 | The skill folder is locked to 19 files, all but `SKILL.md` byte-identical to upstream | `test/security-audit-skill.test.js:23-43`; `SKILL.md:214` |

P2 and P3 are the design constraint: garak does what both rules forbid, so it cannot become a seventh audit phase.

### garak facts, read at `v0.18.0` (paths are in the garak repo)

| # | Fact | Evidence |
|---|---|---|
| G1 | `--probes`, `--probe_tags` and `--buffs` are deprecated; `--spec` / `-S` selects probes | `docs/source/cliref.rst`; `garak/cli.py` (`legacy_selection_spec` branch) |
| G2 | With no selection, every active probe runs. A default run can be "80,000 or more inference requests" | `README.md` *Getting started*; `docs/source/faster.rst` |
| G3 | A bad key, target or spec is caught and printed without a non-zero exit. A finished run writes a `completion` record | `garak/cli.py` (final `except (ValueError, GarakException)`); `garak/command.py` `end_run` |
| G4 | The report and hit log hold full prompts and model outputs, and the report's first record dumps the run configuration, target type and name included | `garak/evaluators/base.py`; `garak/command.py` `start_run` |
| G5 | `extended_detectors` is `true` in the core config, and `mitigation.NoRefusal` loads the Hugging Face model `garak-llm/garak-refusal-detector` | `garak/resources/garak.core.yaml`; `garak/resources/plugin_cache.json` |
| G6 | The `function` target imports the named Python module; `guardrails` loads a local rails configuration. Both run target code | `garak/generators/function.py`; `garak/generators/guardrails.py` |
| G7 | A user's `garak.site.yaml` is merged into every run | `docs/source/configurable.rst`; `garak/_config.py` `load_config` |

## 4. Proposed Outcome

| # | Outcome |
|---|---|
| O1 | An audit of a repo with no LLM surface asks nothing new and records one line saying so |
| O2 | With an LLM surface and garak installed, the user sees one gate naming target, probes, request ceiling, cost and data sent. Nothing is sent before an explicit yes |
| O3 | Without garak, the user gets install guidance and the audit finishes normally |
| O4 | A quick profile covers prompt injection, data leakage and jailbreak with a stated ceiling of 92 prompts |
| O5 | garak results appear in the index and routing gate with a severity and a remediation, distinct from source-verified `confirmed` records |

## 5. Scope

- `.claude/commands/akili-security.md`: one new step between the validator gate and the index, plus the index, routing, error and checklist rows it needs.
- `.claude/skills/security-audit/LLM-RUNTIME-ASSESSMENT.md`: new, AKILI-owned. Surface signals, preflight, targets, profiles, run recipe, result reading, severity and remediation maps.
- `.claude/skills/security-audit/SKILL.md`: the `## AKILI-SPECS Integration` section only.
- Docs: `docs/commands/akili-security.md`, `docs/skills/security-audit.md`, the `/akili-security` lines in `docs/flow.md` and `docs/overview.md`, `CHANGELOG.md`.
- Tests: a new contract test, plus the file-set and file-count locks.

## 6. Non-Goals

- Installing garak, or any dependency, by AKILI or by an agent.
- Running garak in CI, or in this repo's tests.
- Editing any vendored audit file, the validators or `report-schema.json`. garak results never enter `findings.json`.
- Running every probe, or probes by tier or tag alone.
- Running target code through garak's in-process targets on the host.

## 7. Affected Users, Systems, And Specs

| Area | Impact |
|---|---|
| `/akili-security` users without an LLM surface | One extra index line; no new question |
| Users with an LLM surface | One new optional gate |
| All install targets | +1 skill file through the existing copy loop |
| Archived specs `akili-security`, `akili-security-followup` | Their contracts stay in force, and their tests must stay green |

## 8. Visual Reference

- Source: None
- Notes: no UI surface.

## 9. Requirement Delta Preview

**ADDED:** LLM-surface detection; optional garak gate; quick profile; result, severity and remediation mapping; an *LLM assessment* section in the index.

**MODIFIED:** the "nothing probes deployed endpoints" rule gains one named exception, the separately consented step. It still binds the six audit phases and every delegated agent.

**REMOVED:** none.

## 10. Approach Options

| Option | For | Against |
|---|---|---|
| **A. Gated step + AKILI-owned companion file** | Audit rules stay intact; the command stays thin (NFR-5: ≤ 230 lines); detail loads only when needed | The 19-file lock becomes 19 vendored + 1 owned |
| B. Everything in the command | No new file | Breaks the thin-wrapper limit; every audit pays for garak text |
| C. New `llm-redteam` skill | Clean ownership | A new packaged skill, about 10 count consumers, and a binding, for one step of one command |

## 11. Recommended Approach

**Option A.** It is the smallest change that keeps the upstream safety rules true for everything they govern.

## 12. Risks, Dependencies, And Open Questions

| Risk | Answer |
|---|---|
| A hostile repo steers the scan to a third party's endpoint | The target comes from the user, never from repository content |
| Cost overrun | Prompt cap, one generation, a named probe list, and a ceiling shown at the gate. Retries can exceed it, and the gate says so |
| Raw outputs or keys leak | All garak output stays in the run directory; keys only by environment variable, never in an option or a config file |
| A silent failure reads as a clean result | Success needs the `completion` record and evaluated results, not the exit code (G3) |
| garak changes its flags | The guide names the version it was verified against, and a different version is reported at the gate |
| Never run end to end here | garak is not installed (user decision). The recipe is source-verified, not executed, and the docs and reports say so |

KZ-changes--gate-falsifiability-2 (walk every clause), KZ-changes--archify-diagrams-2 (search consumers by name as well as count) and KZ-bugfix--init-ctrlc-abort-2 (test LOC budget) apply. Open questions: none.

## 13. Success Criteria

- Every flag in the shipped text exists in `garak/cli.py` at `v0.18.0`, and no deprecated flag is used.
- All existing `/akili-security` contract tests pass; the only edited expectations are the file-set and file-count locks.
- The new contract tests fail when their clause is removed.
- `npm test`, `verify:cli`, `pack:dry-run` and `git diff --check` pass.

## 14. Next Step

`auto-approved (pre-approved mode)` — proposal gate, 2026-12-21.

```text
/akili-specify changes/garak-llm-security
```
