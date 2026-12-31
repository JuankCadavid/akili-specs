# `/akili-test`

Run or create tests for a spec path and produce requirement-level evidence, using the AKILI **Leader → Tester(s)** multi-agent harness.

## Usage

```text
/akili-test <spec-path>
```

## Use When

- Implementation tasks are complete or ready for verification.
- You need a requirement-to-test matrix.
- Manual gaps must be documented explicitly.

A [LITE](../../.claude/skills/software-architect/references/size-routing.md) spec does not owe this command: `/akili-execute` writes its `test-report.md`. When a criterion is waived or the spec escalated to Standard, no such report replaces it and `/akili-test` and `/akili-validate` are owed. Both are also owed after a waived last review of a [live change](../flow.md#live-software). You may run it any time; it then runs in full.

## Multi-Agent Harness

The main session acts as the **Leader** (orchestrator). It partitions testing into suites (backend unit, frontend unit, integration, E2E) and delegates each to a focused **Tester** subagent defined in `.agents/tester.md`, then aggregates the structured reports.

- **Deployment Rule (token-aware):** Lite depth or a single trivial suite runs **inline** (no spawn); Standard/Full or multiple independent suites get **one Tester per suite**, spawned **in parallel** when they touch different files. Suites that share files run sequentially. The Leader picks the fewest spawns that keep each context small.
- **Thin context per Tester:** each Tester gets only its suite's requirements, scenarios, and test command — never the full spec set — and its context is discarded on completion, so per-suite contexts never accumulate.
- **Author ≠ tester:** Testers prefer a different model than the Implementer that wrote the code, reducing confirmation bias.
- Each Tester reports one status — `PASS`, `FAIL`, or `PRODUCT_BUG` — plus a per-scenario coverage slice. A `PRODUCT_BUG` keeps a correct test red instead of rewriting it to pass.

If `.agents/tester.md` is missing, run `/akili-constitution` first to scaffold it. A spec with a `Profile` row is the exception: it uses the installed persona template.

**Video specs:** when `requirements.md` Document Control has `Deliverable: video` (an absent row means software), the Leader plans a **render evidence** suite for the video tasks in place of unit/E2E, per `video-production`. The render evidence suite runs alone, after every other Tester has reported — it renders, so never beside an active agent, even when it is independent of the other suites. If the suite has no HyperFrames install when suites are planned, that is missing test infrastructure: the command stops, tells the user the install route from `video-production`, and writes no substitute test.

**Agent specs:** when `requirements.md` Document Control has `AI Agent: yes` (an absent row means `no`), the Leader plans an **agent eval suite** that runs the eval-gate task's verification command(s) over the offline, regression and guardrail sets. Exit code 0 is not the gate: the gate is each set's threshold and a zero guardrail-violation count. A Tester must not change expected values, thresholds or the rubric to make a set pass. Online evals are recorded as out of this command's reach, never as run. If the eval-gate task names no runnable command, or its runner is absent, that is missing test infrastructure: the command stops, tells the user, and improvises no substitute eval.

**Deployed specs:** when the pre-deploy gate applies (`Deployed Surface: yes`, or the row is absent or invalid and the change classifies as deployed, per `software-architect` → `references/pre-deploy-gate.md`), the Leader plans a **pre-deploy gate suite** that runs the negative check of each control that can run locally or in a non-production environment named by the spec. A Tester must not deploy, probe production or a third party, or send load to find a limit. `test-report.md` gains a **Pre-Deploy Gate** section with one row per control: ID, state, redacted evidence, and for a `PENDING` the exact check and its owner. A missing reference file is reported and never turns the gate off.

**Cross-tool spawn:** Claude Code / OpenCode spawn the Step 8E `akili-tester` wrapper when present; Google Antigravity invokes `.agents/agents/akili-tester` with `invoke_subagent` when present and its model is none of the Implementer models, else a subagent seeded with `tester.md`; **Grok CLI** requests `.grok/agents/akili-tester.md` on the same condition, else the persona prompt (that grok runs it on the wrapper model is `UNVERIFIED`); **Codex**, if `.codex/agents/akili-tester.toml` exists, has the Leader request the named `akili-tester` role by name with the suite's context slice — Codex spawns it, routes the work, and waits. **Cursor**, if `.cursor/agents/akili-tester.md` exists, has the Leader invoke the named subagent with the suite's context slice — Cursor's Task tool launches it and returns its report to the Leader; several independent suites spawn several Testers in one message, running in parallel (<https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01`). Without wrappers, every host falls back to a sub-prompt seeded with `tester.md`. **Observed live 2026-09-17 (codex-cli 0.154.0), per the model-driven-orchestration note in `/akili-execute`:** the Leader calls a `spawn_agent` tool with the wrapper's name as `agent_type`; the subagent's report returns to the Leader, inspectable with `/subagents`.

**Model checkpoint:** the Leader runs best on **T1**; Testers route through their Step 8E wrapper (T2) when present. Switch with `/model` in Claude Code, the OpenCode model selector, `/model` in Codex (also sets reasoning effort when available — no separate `/reasoning` command; `Last verified: 2026-09-17` — <https://learn.chatgpt.com/docs/cli/slash-commands>), or in Grok CLI (`UNVERIFIED`), or `/model` in the Cursor `agent` CLI (`Last verified: 2026-10-01` — <https://cursor.com/docs/cli/reference/configuration>; the IDE's model picker is `UNVERIFIED — confirm at source before relying on it`). The registry is a floor, not a ceiling: a stronger session model than the registry entry means the registry is stale, not that you should downgrade.

## Inputs

Reads:

- `docs/specs/<spec-path>/requirements.md`
- `docs/specs/<spec-path>/design.md`
- `docs/specs/<spec-path>/tasks.md`
- `.agents/tester.md`
- project-level constitution docs and agent guidance

## Outputs

Creates or updates:

```text
docs/specs/<spec-path>/test-report.md
```

The report includes:

- commands run and results
- backend unit test evidence
- frontend unit test evidence
- integration test evidence
- E2E test evidence
- render evidence (only when `Deliverable: video`)
- Agent Evals (only when `AI Agent: yes`): per set, cases scored, the metric against its threshold, guardrail violations and the no-pass status
- requirement-to-test matrix
- scenario coverage status
- failures and remediation
- accepted gaps with reasons

## Skills Commonly Used

- `nestjs-testing`
- `systematic-debugging`
- `vercel-react-best-practices`
- `react-doctor`
- `ui-ux-pro-max`
- `frontend-design`

## Key Rule

Testing must prove the behavior promised in `requirements.md`, not only increase test count.

## Under `pre-approved`

The command asks no closing question and offers no fix. It records failures and gaps in the report, commits the tests and the report locally (never a push, and no commit where a project rule or you forbid it), and names the context reset and `/akili-validate`. If the environment is unavailable, it tries the documented start once, then the fallback route, then stops. An engine that needs consent is not downloaded: its suite is `Unevaluated`.

It still stops for a `PRODUCT_BUG`, a missing persona, an environment that does not start, missing test infrastructure or eval runner, no distinct Tester model, and the hard stops of `/akili-propose` Step 1.

## Next Step

After test evidence is recorded:

```text
/akili-validate <spec-path>
```
