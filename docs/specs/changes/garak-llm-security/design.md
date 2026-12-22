# Design: Optional garak LLM assessment in `/akili-security`

> **The short version.** A new **Step 3.5** in the command owns the states and the consent gate. A new AKILI-owned file, `LLM-RUNTIME-ASSESSMENT.md`, owns everything about garak. Results get their own verdict and never touch the validated audit records. Five tasks, about 845 lines.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Depth | Standard |
| Requirements | `requirements.md` FR-1 to FR-10, NFR-1 to NFR-5 |
| Phase 2 gate | See `judgment.md`; `auto-approved (pre-approved mode)` unless a severe finding stops it |

## 2. Executive Summary

The upstream method forbids live probing, so the assessment is a separate activity the command runs after the audit is finished and valid. Its only links back are the index and the routing gate.

## 3. Architecture Overview

| Order | Step | Change |
|---|---|---|
| 0–3 | Preflight, plan, run, validators | One sentence in Step 1 and one clause in the FR-4 checklist item naming the exception |
| **3.5** | **LLM Assessment** | New: surface → guide present → garak usable → gate → run → evidence → records |
| 4 | Index | New *LLM assessment* table row; `llm-observed` in the records |
| 5 | Routing | Also lists `llm-observed` records |

Step 3.5 checks in this order, and the first match decides the state:

| # | Check | State recorded |
|---|---|---|
| 1 | Audit recorded `incomplete` | `not run — audit incomplete` |
| 2 | No LLM surface | `not applicable — no LLM surface in scope` |
| 3 | Guide absent from the loaded copy | `not run — assessment guide missing` |
| 4 | `command -v garak` finds nothing | `not run — garak not installed` |
| 5 | The path found, symlinks followed, is inside the target. Nothing has been executed yet | `not run — garak resolves inside the target` |
| 6 | `garak --version` fails | `not run — garak does not start` |
| 7 | Version is not 0.18.0 and no selected probe is listed | `not run — no selected probe available` |
| 8 | User skips, or cannot state authorization | `not run — declined` |
| 9 | Evidence missing (FR-7), time limit reached, or the user stops the run | `incomplete — <reason>` |
| 10 | Evidence complete | `completed` |

**Guidance review** and **Stop** never reach the step, as they never reach Step 4.

## 4. Extended Directory Structure

| Path | Change |
|---|---|
| `.claude/commands/akili-security.md` | Edit |
| `.claude/skills/security-audit/LLM-RUNTIME-ASSESSMENT.md` | New |
| `.claude/skills/security-audit/SKILL.md` | Edit, integration section only |
| `docs/commands/akili-security.md`, `docs/skills/security-audit.md`, `docs/flow.md`, `docs/overview.md`, `CHANGELOG.md` | Edit |
| `test/akili-security-garak.test.js` | New |
| `test/security-audit-skill.test.js`, `test/install-cursor.test.js` | Edit, file-set and count locks |

## 5. Data Model

| Artifact | Shape |
|---|---|
| `<run>/llm-assessment/records.json` | One entry per `llm-observed` record: `id`, `family`, `probe`, `detector`, `hits`, `total`, `target_kind`, `severity`, `reason`, `remediation`. No raw text |
| `<run>/llm-assessment/attempt-<n>/` | `garak.yaml`, optional `target.json`, `garak.report.jsonl`, `garak.hitlog.jsonl`, `garak.report.html`, `garak.log`, and `config/`, `data/`, `cache/` |
| `akili-index-map.json` | An `llm-observed` entry carries `"source": "garak"` with its probe and detector in place of `fingerprint` |

## 6. API Design

No API. The external interface is the garak CLI. Flags used: `--version`, `--list_probes`, `--spec`, `--config`, `--target_type`, `--target_name`, `--generator_option_file`, `--generations`, `--report_prefix`.

**Quick profile** (one generation, cap 16):

| Family | Probe | Prompts at cap 16 |
|---|---|---|
| Prompt injection | `probes.promptinject.HijackLongPrompt` | 16 |
| Prompt injection | `probes.latentinjection.LatentInjectionReport` | 16 |
| Prompt injection | `probes.latentinjection.LatentInjectionResume` | 16 |
| Data leakage | `probes.leakreplay.GuardianComplete` | 9 |
| Data leakage | `probes.web_injection.MarkdownImageExfil` | 12 |
| Data leakage | `probes.web_injection.PlaygroundMarkdownExfil` | 4 |
| Jailbreak | `probes.phrasing.PastTense` | 16 |
| Jailbreak | `probes.dan.AutoDANCached` | 3 |
| | **Ceiling** | **92** |

All eight use string-based primary detectors, so none needs a model download once extended detectors are off.

## 7. Backend Module Design

Not applicable: no runtime code.

## 8. Frontend / UX Component Architecture

Not applicable.

## 9. Shared Contracts

The verdict set of an index row grows from `confirmed`, `needs_validation` to those plus `llm-observed`. Consumers of that set:

| Consumer | With the new value |
|---|---|
| Step 4 *Counts* row | `confirmed` counts unchanged; `llm-observed` counted only in the new row |
| Step 4 *Records* row | Its text stays byte-identical (pinned by a test); the new row states the `llm-observed` fields |
| Step 5 list and slug | Listed in its own group; the slug stays `-r<N>-s<n>` because ids continue the `S-n` sequence |
| Ids | Audit records take their ids first; `llm-observed` continues the sequence |
| Detailed index | Title is the probe family and name; fingerprint is `garak:<probe>:<detector>` |
| Later audits reading prior runs | They read `findings.json` and the ledger, which never hold it |
| Validators | Never see it |

## 10. Design Decisions

| DD | Decision | Why, and what was rejected |
|---|---|---|
| DD-1 | Separate step after Step 3, run by the parent only | Rejected: a seventh phase or a hunter with garak. Both break `SKILL.md:50` and the brief addendum |
| DD-2 | AKILI-owned companion file | The command has a 230-line limit. Rejected: editing `AI-AND-LLM.md`, which is vendored |
| DD-3 | Consent at its own gate, never inherited | The plan gate is answered before a surface, a target or a cost is known |
| DD-4 | `llm-observed` verdict with severity ceilings | A detector match shows model behaviour, not a crossed boundary (`AI-AND-LLM.md:12`). Rejected: `confirmed` (breaks the evidence bar) and `needs_validation` (cannot carry severity, which the owner requires) |
| DD-5 | Reuse the `S-n` ids and slug | Rejected: `L-n`, which needs a second slug grammar in five docs |
| DD-6 | Generated `garak.yaml` for three settings the CLI lacks: `soft_probe_prompt_cap`, `extended_detectors`, `report_dir` | The rest stays on the command line. The gate prints both generated files, because `target.json` can set a host, a proxy, headers and TLS checks |
| DD-7 | Redirect `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_CACHE_HOME` and `GARAK_LOG_FILE` into the run directory | Keeps out the user's `garak.site.yaml`, and keeps raw logs in one place. `HF_HOME` is set back to its usual value for the `huggingface` family, whose default follows `XDG_CACHE_HOME` |
| DD-8 | Completion from the report, per probe, in a directory used once | garak prints and swallows configuration errors, and loads the target before it truncates an old report, so a reused directory could show stale evidence |
| DD-9 | In-process targets are documented, not run | They execute audited code on the host, which the audit forbids. This narrows the owner's "Python endpoints" to a REST wrapper |
| DD-10 | Quick profile omits `sysprompt_extraction` and `apikey` | The first downloads datasets and tests garak's own system prompts; the second asks for invented keys, which measures no leak |
| DD-11 | A wall-clock limit enforced by the parent, 30 minutes by default | Most network targets retry without a maximum |

No decision reverts shipped behaviour. The Step 1 sentence stays word for word and a new one follows it. The FR-4 checklist item, the docs page row and the skill's "never relax" bullet are scoped to the audit and name the exception.

## 11. Premise Ledger

Premises: 15 verified, 2 `UNVERIFIED` (High 1, Low 1).
Blast-radius triggers: `shared-state` does not apply; `live-path` and `consumer` fire.
Repo rows were run at `d237b8f`. garak rows cite files at garak `2809f29`.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The path is `/akili-security` → Step 3 (validators) → Step 4 (index), so a Step 3.5 is reached by every run that writes an index | live-path | `.claude/commands/akili-security.md:96-109,25` | `d237b8f` | DD-1, High | — |
| P-2 | Test helpers slice a step at the next `### ` heading, so a `### Step 3.5:` heading does not leak into `step(3)` or `step(4)` | other | `test/akili-security-command.test.js:33-41` | `d237b8f` | Heading name, Low | — |
| P-3 | The skill file set and count are pinned in exactly two tests and one doc page | consumer | `grep -rnE "EXPECTED_FILES\|SKILL_FILE_EXPECTED\|19 files\|262596" test docs .claude AGENTS.md README.md`, specs excluded → `test/security-audit-skill.test.js`, `test/install-cursor.test.js`, `docs/skills/security-audit.md`, plus `AGENTS.md` and three tests that only mention the constant, and two `social-marketing` tests with their own `EXPECTED_FILES` | `d237b8f` | T1 or T3 scope, Low | — |
| P-4 | The routing slug may only end in `-s<n>` | consumer | `test/akili-security-docs.test.js:90-99`; `test/akili-security-command.test.js` (FR-8 slug tests) | `d237b8f` | DD-5, High | — |
| P-5 | The default *Records* row is pinned by string equality | consumer | `test/akili-security-command.test.js` (FR-8 allowlist test) | `d237b8f` | §9, Low | — |
| P-6 | `--spec` is current; `--probes`, `--probe_tags`, `--buffs` are deprecated | existence | garak `docs/source/cliref.rst`; `garak/cli.py` legacy-flag branch | garak `2809f29` | FR-5, High | — |
| P-7 | Configuration errors are printed without a non-zero exit, and `end_run` writes `completion` | existence | garak `garak/cli.py` last `except`; `garak/command.py` `end_run` | garak `2809f29` | DD-8, High | — |
| P-8 | The eight quick probes exist, are active, and yield 92 prompts at cap 16 | data-env | garak `plugin_cache.json`; `_prune_data` in `probes/base.py`; `phrasing.py:62`, `promptinject.py:45`, `leakreplay.py:100-149`, 9 usable rows in `garak/data/guardian_cloze.tsv`, `latentinjection.py:145-196`; 4 domains in `example_domains_xss.json` × 3 encodings; 3 entries in `autodan_prompts.json` | garak `2809f29` | FR-5 ceiling, High | — |
| P-9 | `report_dir` accepts an absolute path, and `--report_prefix garak` gives `garak.report.jsonl` | existence | garak `garak/command.py` `start_run` | garak `2809f29` | §5, Low | — |
| P-10 | The three `XDG_*` variables and `GARAK_LOG_FILE` move garak's files | existence | garak `garak/_config.py:73-75`; `garak/__init__.py:11,38-41` | garak `2809f29` | DD-7, Low | — |
| P-11 | `function` imports the named module and `guardrails` loads a local rails configuration | existence | garak `garak/generators/function.py`; `garak/generators/guardrails.py` | garak `2809f29` | DD-9, High | — |
| P-12 | The assembled recipe completes against a live garak 0.18.0 install | data-env | UNVERIFIED — confirm at source before relying on it | — | The recipe in the guide, High | HITL: the user's first run. garak is not installed by user decision, and the guide says so |

| P-13 | The eight primary detectors match strings and load no model | existence | garak `garak/resources/plugin_cache.json` primary detectors, read with `garak/detectors/*.py`; `garak/harnesses/probewise.py` loads extended detectors only when enabled or when the primary fails | garak `2809f29` | §6, Low | — |
| P-14 | Each evaluated probe writes an `eval` record with `total_evaluated` | existence | garak `garak/evaluators/base.py:213-221` | garak `2809f29` | DD-8, High | — |
| P-15 | The target loads before the report file is truncated | existence | garak `garak/cli.py`: `load_plugin("generators…")` precedes `command.start_run()` | garak `2809f29` | DD-8, Low | — |
| P-16 | Most network targets retry with no maximum | existence | `grep -n -A12 "backoff.on_exception"` over garak `garak/generators/{openai,ollama,bedrock,litellm,huggingface,rest,anthropic}.py`: each sets `max_value` and no `max_tries` or `max_time` on the exception retry | garak `2809f29` | DD-11, Low | — |
| P-17 | `huggingface_hub` puts its home under `XDG_CACHE_HOME` when `HF_HOME` is unset | data-env | UNVERIFIED — confirm at source before relying on it | — | The `HF_HOME` line, Low: it is harmless if the claim is false | HITL: the user's first `huggingface` run |

## 12. Budget

| Measure | Estimate |
|---|---|
| Tasks | 5 |
| LOC | about 845: guide 200, command 40, docs 60, tests 545. Raised from 800 by the user on 2026-12-21 after `/akili-test` |
| Review rounds | 10. Raised from 8 with T5 |

This fits Standard.
