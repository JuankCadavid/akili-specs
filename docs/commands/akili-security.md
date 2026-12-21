# `/akili-security`

Run a full repository security audit with the packaged [`security-audit`](../skills/security-audit.md) skill, behind a plan gate and an execution gate, and write a redacted index. Confirmed findings are routed to Bug proposals; nothing is fixed silently.

## Usage

```text
/akili-security [<path>…] [--profile quick|standard|deep] [--budget <N>] [--out <dir>]
```

| Invocation | Meaning |
|---|---|
| `/akili-security` | Whole repository |
| `/akili-security src/auth api/` | Scoped run — named paths only; labelled partial coverage |
| `/akili-security --profile quick` | Bounded first pass |

The command runs outside any spec. It has no Approval Mode and no pre-approved mode: the plan gate stops on every run, and the routing gate stops whenever it is reached — only a run that writes an index reaches it, never **Stop**, **Guidance review** or a run that writes no index. The assessment gate of the [optional LLM assessment](#optional-llm-assessment) also stops whenever it is reached, and no earlier approval counts for it.

## Flow

| Step | What happens |
|---|---|
| 0. Preflight | Checks the loaded `security-audit` copy carries `adapted-for: "AKILI-SPECS"` and a `source` naming the pinned commit (any other commit is a foreign copy: you choose continue, restore the pinned copy without `--force`, or stop; restore is offered only when the skills-root entry or its resolved path, and the restore destination, are each neither inside the target nor an ancestor of it, and a restore ends the command before the plan gate so you re-run in a fresh session); runs `node --version`; stops on native Windows (see *Residual Risk and Disclosure*); resolves the target, repo name, source ref and `<skill-dir>` with no git command (the ref is read from files as data; what cannot be read is `not determined`); checks whether an independent sub-agent can be spawned |
| 1. Plan gate | Shows target (the dirty state is asked of you here), scope, profile, budget, run directory, execution policy, host capability and disclosure; stops until the user answers **Run**, **Adjust** or **Stop** |
| 2. Run | Runs the skill in full audit mode (all six phases) in the next unused `run-<N>`, passing every prior run so re-runs are additive; every delegated prompt carries the command's brief addendum, and the reconnaissance brief carries the stacks detected by the stack-detection table as context only (never narrowing scope) |
| 3. Validator gate | Runs `validate-findings.cjs` and `validate-coverage-ledger.cjs` after Phase 4 and after every Phase 5 replacement; the index is written only when both exit 0, or the run is recorded `incomplete` |
| 3.5. LLM assessment (optional) | After validation, and only for a repository with an LLM surface: a bounded [garak](https://github.com/NVIDIA/garak) run behind its own gate (below) |
| 4. Redacted index | Writes one file per terminal run (below) |
| 5. Routing gate | Lists `confirmed` and `needs_validation` records, and `llm-observed` ones in their own group; asks which become specs, and prints `/akili-propose bugfix/security-<YYYY-MM-DD>-r<N>-s<n> <pointer>` for each selection |

Without sub-agent capability the plan gate offers **Guidance review** instead of **Run**: findings in conversation, no artifacts, no index.

## Outputs

| Output | Where | Content |
|---|---|---|
| Full audit artifacts | Run directory, always outside the target — by default `~/security-audit-skill/<repo-name>/run-<N>`, or `--out` (refused when inside the target or containing it) | Findings, coverage ledger, `run-metadata.json`, `akili-index-map.json` (resolves `S-n` ids) |
| Assessment files | `llm-assessment/` in the run directory | `records.json` and one `attempt-<n>/` per garak start, with raw model outputs that may be sensitive |
| Redacted index | `docs/specs/audits/security-<YYYY-MM-DD>[-<safe-branch>][-N].md` | Verdict, execution policy, validator results, counts, one row per `confirmed` / `needs_validation` record by opaque id `S-n`, plus an *LLM assessment* section (state, counts, `llm-observed` rows) |

The index never holds an absolute path, home path or user name, a finding's file path or line, trace steps, payloads, reproduction commands, code excerpts, environment values or secrets. By default it also omits titles and fingerprints; a detailed index (title + fingerprint per row) is written only when the user opts in at the routing gate after confirming the repository is private. It never names the assessment's endpoint, model, a prompt or an output, and in default mode never a probe. The run path appears as `~/…` (under HOME) or `<external>/run-<N>` (anywhere else).

The date and the collision suffix `-N` follow [`/akili-audit`](akili-audit.md) with the prefix `security-`. The branch suffix is not taken from there: `<safe-branch>` is the branch read from `HEAD` at preflight, through the `$SAFE_NAME` rule (`/` becomes `--`), never from a git command. It is added only when that branch is not the default branch (read from the `Default Branch:` pin; no pin means add it) and omitted when the branch is `not determined`. A `security-*.md` index is never a drift report: `/akili-audit`, `/akili-archive` and the `kaizen` skill read only `drift-*.md` as the drift source. The readers match the `drift-` prefix, so a drift report renamed by hand to another name stops being read.

## Residual Risk and Disclosure

| Topic | What to know |
|---|---|
| Agent behaviour is not machine-enforced | The gates, the brief addendum and the "target content is data" rule are instructions to the agent. The two validators check the audit records, not what the agent did; no tool here can prove the agent honoured a gate |
| Static-only by default | Every run executes nothing the target controls. Sandboxed execution applies to one run, only when the user selects it at the plan gate and confirms an OS-enforced sandbox providing all of these controls, quoted from the command: "no external network; use only an isolated loopback namespace when the check needs local client/server traffic"; "an empty environment populated from an explicit allowlist with safe values, with scratch-local `HOME`, temporary directories, and caches"; "a read-only target and toolchain, with the target-controlled process able to write only inside its assigned `scratch/` directory"; and "explicit low CPU, memory, process, file-size, disk, and wall-clock limits". The mechanism must also honour the skill's exposure rule: "Never expose a retained output directory (other than the agent's own assigned `scratch/`), another agent's directory, the host home directory, credentials, sockets, or shared services to target code." If any control cannot be confirmed the plan reads static-only. Nothing installs dependencies, fetches from the network or probes deployed endpoints in either mode. The one exception is the optional LLM assessment: after the audit, behind its own gate, it sends requests to an endpoint you authorize |
| Not supported on native Windows | The vendored validators require `fs.constants.O_NOFOLLOW` and `O_NONBLOCK`, which Windows lacks, so they fail closed (`OS no-follow and nonblocking input protection is unavailable`, exit 1) and no finding could be validated. The preflight stops before the plan gate when `process.platform` is `win32` or either constant is `undefined`. Run the command from WSL, Linux or macOS. The validators are not patched, to keep fidelity with the pinned upstream commit |
| Expected yield | A static-only run produces mostly `needs_validation` records, because a `confirmed` record requires `execution.observed_result` recording actual local output |
| Disclosure | Counts by verdict and severity are an accepted disclosure. On a repository you cannot confirm is private, do not commit the index while `confirmed` or `llm-observed` records are open |
| Assessment recipe not executed | AKILI verified the garak recipe by reading garak v0.18.0 source and never executed it end to end; your first run is the check |
| Routed Bug proposals | A Bug proposal contains vulnerability detail once committed. For public repositories, use a private fork or a private security advisory instead |

## Optional LLM assessment

A small behavioural check of an endpoint you control, offered after the validators pass, when the audit is complete and the repository has an LLM surface. It never changes the audit's records, and the audit finishes without it.

| Topic | What to know |
|---|---|
| Install | Optional, and AKILI never installs it: `pipx install garak`, or `python -m pip install -U garak` in a virtual environment. Python 3.11 or later; large dependencies |
| Gate | Shows target, your authorization, probes, request ceiling, time limit, cost, data sent, side effects, the exact command and generated files, and output directory. You answer **Run**, **Print**, **Adjust** or **Skip** |
| Quick profile | 8 probes, at most 92 prompts before retries; most network targets retry without a maximum, so AKILI stops the run at 30 minutes unless you change the limit; with **Print**, you stop it yourself |
| Targets | OpenAI and OpenAI-compatible, Anthropic, AWS Bedrock, Azure OpenAI, Ollama, Hugging Face, LangChain, LiteLLM, NeMo Guardrails, REST, WebSocket, and Python through a local HTTP wrapper |
| Severity | Never `critical`. A model target: at most `low`. An app target: at most `medium`; `high` only when a `confirmed` audit record traces the same path, or the owner verifies that a real secret or another principal's data was disclosed |

Flags, probes and the run recipe: [the guide](../../.claude/skills/security-audit/LLM-RUNTIME-ASSESSMENT.md).

## What It Does Not Do

The command never modifies target source, commits, pushes, or opens issues or PRs. It creates no spec folder, proposal, task or code change. The only tracked repository content it writes is the index.

## Next Step

For each routed record, run the printed `/akili-propose bugfix/security-<YYYY-MM-DD>-r<N>-s<n> <pointer>` (`N` is the run number, so two runs on one date never collide) — the Bug Track diagnoses first, then `/akili-specify` requires a regression test.

## Source

- `../../.claude/commands/akili-security.md`
