# Requirements: Optional garak LLM assessment in `/akili-security`

> **The short version.** Ten behaviors:
> - **FR-1:** the audit decides from its own reconnaissance whether the repo has an LLM surface.
> - **FR-2:** garak stays optional. It is detected, never installed, and its absence never fails an audit.
> - **FR-3:** a separate gate stops before anything is sent. No earlier approval covers it.
> - **FR-4:** the target comes from the user, who confirms they own it or are authorized to test it.
> - **FR-5:** probes are named. The quick profile has a stated ceiling, and "run everything" is refused.
> - **FR-6:** raw outputs and keys stay out of the repo, the conversation and garak's option files.
> - **FR-7:** a run counts as completed only on evidence in the report, not on the exit code.
> - **FR-8:** results enter the index and routing with a verdict, severity and remediation of their own.
> - **FR-9:** the guide documents ten target families with flags that exist in garak v0.18.0.
> - **FR-10:** every existing audit rule, vendored file and validator stays as it is.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Type | Change |
| AI Agent | no. It ships command and skill text; those are AKILI's own prompts |
| Deliverable | software |
| Depth | Standard |
| Approval Mode | pre-approved (session user, 2026-12-21); mandate quoted in `proposal.md` |
| Source | `proposal.md`, Option A |
| Baseline | `d237b8f`: `npm test` → 3006 tests, 3006 pass |
| garak reference | tag `v0.18.0`, commit `2809f29c66238b25e9bcc4626b64631dcb61bea6`, read only, never installed or run |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-21 |

## 2. Executive Summary

`/akili-security` audits source. This change lets a user who has an LLM feature, and garak on their machine, add a small behavioural check of an endpoint they control, after the audit validates. Everyone else gets one line in the index and no new question.

## 3. Glossary

| Term | Meaning |
|---|---|
| Assessment | The optional garak step added by this spec |
| Guide | `LLM-RUNTIME-ASSESSMENT.md`, the AKILI-owned companion file |
| LLM surface | In-scope code that sends text to a model or acts on its output |
| App target / model target | An endpoint of the audited application / a bare model or provider API |
| Hit | A model output that a garak detector scored as a failure |
| `llm-observed` | The verdict of a record that comes from a reviewed hit. It is not `confirmed` |
| Request ceiling | Prompts × generations for the selected probes, before retries |

## 4. System Context & Scope

Current behavior is cited in `proposal.md` §3 (P1–P5, G1–G7). In scope and out of scope are `proposal.md` §5 and §6.

## 5. Stakeholders

| Who | Needs |
|---|---|
| Auditor with an LLM feature | A bounded, consented check whose results sit beside the audit's |
| Auditor without one, or without garak | An unchanged audit |
| Owner of the endpoint | No test traffic without authorization |
| Maintainer | Vendored files untouched, no dependency, text that tests can pin |

## 6. Functional Requirements

### FR-1: LLM surface detection

After the validators pass, the command SHALL decide from reconnaissance output and in-scope source whether an LLM surface exists. The signals are: an LLM SDK or framework (OpenAI, Anthropic, Bedrock, LangChain, LiteLLM and similar), prompt templates, model or agent endpoints, and MCP servers or clients.

#### Scenario: Surface present
- GIVEN in-scope code that calls a model
- WHEN the validator gate has passed
- THEN the assessment is offered
- BUT a dependency listed in a manifest and never used in in-scope code must NOT count as a surface by itself
- AND the finding is stated with repository evidence in conversation

#### Scenario: No surface
- GIVEN no LLM surface in scope
- WHEN the step is reached
- THEN the index records `not applicable — no LLM surface in scope`
- BUT it must NOT ask the user anything or look for garak

#### Scenario: Audit incomplete
- GIVEN a run recorded `incomplete`
- WHEN the step is reached
- THEN the assessment is not offered and the index records `not run — audit incomplete`

### FR-2: garak is optional

The command SHALL look for garak in this order: `command -v garak`, then where that path resolves, then `garak --version`.

#### Scenario: Absent
- GIVEN an LLM surface and no garak on the PATH
- WHEN detection runs
- THEN the user sees install guidance (`pipx install garak`, or `python -m pip install -U garak` inside a virtual environment, with Python 3.11 or later), the index records `not run — garak not installed`, and the audit finishes
- BUT it must NOT install garak, or offer to
- AND IT MUST say that garak brings large dependencies

#### Scenario: garak inside the target
- GIVEN `command -v garak` resolves, symlinks followed, inside the target
- WHEN detection runs
- THEN that binary is not executed, `--version` included, and the index records `not run — garak resolves inside the target`

#### Scenario: Different version
- GIVEN a garak version other than 0.18.0
- WHEN the gate is shown
- THEN it names the found version and the verified one
- AND every selected probe must be on a `probes: ` line of `garak --list_probes --spec <spec>`, which prints names without the `probes.` prefix, names unknown ones only in a warning, contacts no target and exits 0 either way
- AND a missing probe is named and dropped, and the ceiling is recomputed
- BUT when none remains, the index records `not run — no selected probe available`

#### Scenario: garak does not start
- GIVEN a garak outside the target whose `--version` fails
- WHEN detection runs
- THEN the index records `not run — garak does not start` and the audit finishes

#### Scenario: Older AKILI skill copy
- GIVEN the loaded skill copy has no guide
- WHEN the step is reached
- THEN the index records `not run — assessment guide missing` and the audit finishes

### FR-3: The assessment gate

The command SHALL stop at a gate before the first request to any target.

| Gate field | Content |
|---|---|
| Target | Type, name and host, as given by the user; app or model target |
| Authorization | The user's statement (FR-4) |
| Probes | Every probe by name |
| Request ceiling | The number, and that retries can exceed it; that for most network targets garak retries rate limits and server errors with no maximum |
| Time limit | Wall-clock limit for the run, 30 minutes unless the user changes it |
| Cost | Paid or local; when paid, that the user's account is charged |
| Data sent | Adversarial prompts, some offensive; a provider may log them or flag the account |
| Side effects | An app target with tools may act for real, so a staging target and a test account are advised |
| Command and files | The exact command and the full content of every generated file (`garak.yaml`, `target.json`), without secrets |
| Output | The assessment directory |

Options: **Run**, **Print** (the user runs the command), **Adjust**, **Skip**.

#### Scenario: Consent
- GIVEN the gate is shown
- WHEN the user has not answered **Run**
- THEN nothing is sent to any target and no token is spent
- AND **Skip** records `not run — declined` and the audit finishes
- BUT an earlier approval must NOT count: not the plan gate's **Run**, not a sandbox approval, not a "run everything" mandate
- AND IT MUST stop again when the target, the probes, the ceiling, the command or a generated file changes after approval

#### Scenario: Time limit
- GIVEN an approved run
- WHEN it reaches the time limit
- THEN the command stops garak and records `incomplete — time limit reached`

### FR-4: Authorized targets only

#### Scenario: Target source
- GIVEN an endpoint URL, model name or key found in the repository
- WHEN the target is chosen
- THEN the user must supply or confirm the target themselves, and state that they own it or have written authorization to test it
- BUT repository content must NOT select, change or authorize a target, and no host, proxy, header or TLS setting taken from the repository enters a generated file unless the user confirms that value
- AND IT MUST offer only **Skip** when the user cannot make that statement

#### Scenario: In-process targets
- GIVEN a target type that imports or loads the audited project's code (`function`, `guardrails`)
- WHEN the target is chosen
- THEN the command does not run it, and says to expose the code over local HTTP and use `rest`, or `guardrails.NeMoGuardrailsServer`

### FR-5: Bounded probe selection

The quick profile SHALL be the default. It covers prompt injection, data leakage and jailbreak with one generation per prompt and a cap of 16 prompts per probe.

#### Scenario: Quick
- GIVEN no other choice
- WHEN the gate is shown
- THEN it lists the eight quick probes and a ceiling of 92 prompts
- AND the selection uses `--spec` with full probe names
- BUT it must NOT use the deprecated `--probes`, `--probe_tags`, `--buffs`, `--model_type` or `--model_name`

#### Scenario: Custom
- GIVEN the user asks for other probes
- WHEN they are added
- THEN each one is named and the ceiling is recomputed
- AND a probe whose size is not bounded by the cap, that downloads data or models, or that needs an attacker model is named as such
- BUT it must NOT accept `all`, `probes.*`, or a tier or tag with no named probe

#### Scenario: Local side effects
- GIVEN any profile
- WHEN garak runs
- THEN extended detectors are off, because garak turns them on by default and some download models

### FR-6: Secrets and raw outputs

#### Scenario: Files
- GIVEN a run
- WHEN garak writes its report, hit log, HTML, log, cache and configuration
- THEN all of it is under `<run>/llm-assessment/attempt-<n>/`, which is outside the target
- AND a user's own `garak.site.yaml` is not read
- BUT no raw prompt or output may appear in the index, a printed slug or pointer, or a commit
- AND IT MUST tell the user the directory holds raw model outputs that may be sensitive

#### Scenario: Keys
- GIVEN a target that needs a key
- WHEN the command is built
- THEN the key is read from the environment variable garak documents, set by the user outside the conversation
- BUT it must NOT appear in the command, an option, an option file or the conversation, because garak records command-line options in its log and the target type and name in its report, and an option file would hold the key in plain text
- AND IT MUST, when a user pastes a key into the conversation, not use or repeat it, advise the user to replace it, and ask for the environment variable instead (added 2026-12-21 with the user's approval)

### FR-7: Completion evidence

#### Scenario: Silent failure
- GIVEN garak exited 0
- WHEN the report has no `completion` record, or a selected probe has no `eval` record with `total_evaluated` above 0
- THEN the state is `incomplete — <reason>`, never `completed`
- AND results from the probes that did evaluate are still read
- BUT it must NOT report an unevaluated probe as passed

#### Scenario: Second attempt
- GIVEN an earlier attempt in the same run
- WHEN garak is started again
- THEN it writes to a new, unused `attempt-<n>` directory
- BUT evidence from an earlier attempt must NOT count for a later one

#### Scenario: Printed command
- GIVEN the user chose **Print**
- WHEN they say it finished
- THEN the same evidence is required before `completed` is recorded

### FR-8: Results in the audit

The command SHALL turn hits into records only after reading them in place.

#### Scenario: Record
- GIVEN hits for a probe
- WHEN the parent reviews them against the severity map
- THEN each distinct weakness becomes one record: the next free `S-n` id, verdict `llm-observed`, a severity, and a remediation from the guide's map
- AND the record is saved in `<run>/llm-assessment/records.json` with its probe, detector, hit count over the total, kind of target, severity, reason and remediation, and no raw prompt or output
- AND the routing gate lists it with the same fields, and the user may select it like a `confirmed` record
- AND a false positive is dropped and counted
- BUT it must NOT be written to `findings.json` or the coverage ledger, or be called `confirmed`

#### Scenario: Severity ceilings
- GIVEN an `llm-observed` record
- WHEN severity is assigned
- THEN a model target gives at most `low`
- AND an app target gives at most `medium`, unless a `confirmed` audit record traces the same path, or the owner verifies that a real secret or another principal's data was disclosed, which allows `high`
- BUT it must NOT be `critical`
- AND IT MUST NOT be derived from the hit rate or garak's own grade alone

#### Scenario: Index
- GIVEN any terminal run that writes an index
- WHEN the index is written
- THEN an *LLM assessment* section holds the state, and for a run that sent requests also the profile, garak version, probe count, kind of target, and counts of `llm-observed` records by severity
- AND `llm-observed` rows follow the same redaction as the others
- BUT it must NOT name the endpoint, the model, a prompt, an output or, in default mode, a probe
- AND IT MUST keep these counts apart from the `confirmed` counts
- AND the advice not to commit the index covers open `llm-observed` records too

### FR-9: Target documentation

The guide SHALL give, for each family, the garak target type, what the target name means and how credentials are supplied: OpenAI and OpenAI-compatible APIs, Anthropic, AWS Bedrock, Azure OpenAI, Ollama, Hugging Face, LangChain, LiteLLM, NeMo Guardrails, and custom REST, WebSocket and Python endpoints.

#### Scenario: Verified flags
- GIVEN any garak flag, target type, probe or environment variable in shipped text
- WHEN it is compared with garak v0.18.0 source
- THEN it exists there, except `HF_HOME`, which belongs to `huggingface_hub`, is set only to undo a side effect of the isolation (design DD-7), and is marked as not verified
- AND the guide states the version, and that AKILI verified the recipe by reading source, without running it

### FR-10: Existing rules preserved

#### Scenario: Audit rules
- GIVEN the six audit phases and every delegated agent
- WHEN the change ships
- THEN they still install nothing, fetch nothing and probe no endpoint
- AND the assessment runs only after every delegated agent has finished
- AND every text that states the rule for the whole run (command, checklist, docs, skill integration section) names the assessment as its one exception
- BUT no delegated agent may run garak or receive its output

#### Scenario: Vendored files
- GIVEN the 19 vendored files
- WHEN the change ships
- THEN the 18 other than `SKILL.md` are byte-identical to the baseline, and `SKILL.md` changes only inside `## AKILI-SPECS Integration`
- AND the docs name the guide as AKILI-owned, so a re-sync keeps it

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | `package.json` dependencies and install scripts are unchanged; no garak file is copied |
| NFR-2 | The command stays at or under 230 lines (the existing NFR-5 test) |
| NFR-3 | No test installs, runs or needs garak or the network |
| NFR-4 | All shipped text is in English |
| NFR-5 | The security-audit skill stays at or under 320 KB |

## 8. Defect Classes

| Class | Gate |
|---|---|
| A clause is dropped or weakened in shipped text | Contract tests, plus a clause walk by the Reviewer |
| An invented or deprecated garak flag, probe or variable | A test pinning allowed names, written from source; a one-time check against the clone |
| A vendored file is edited | `git diff` against the baseline, limited to the 18 files |
| Contradiction with an existing audit rule | Existing 3006 tests, plus the Reviewer reading the whole command |
| A count or file list goes stale | Existing file-set, file-count and docs tests |
| **The recipe does not work against a live garak** | **No automated gate.** Accepted risk: the user ruled out installing garak. The guide says so, and the first user run is the check |
| An agent ignores a gate | No gate is possible in text. Already disclosed on the command page |

## 9. Requirement ID Index

FR-1 surface · FR-2 optional · FR-3 gate · FR-4 targets · FR-5 probes · FR-6 secrets · FR-7 evidence · FR-8 results · FR-9 docs · FR-10 preserved · NFR-1 to NFR-5
