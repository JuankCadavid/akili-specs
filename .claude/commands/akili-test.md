---
name: akili-test
description: Write and execute comprehensive automated unit/integration tests for the implemented feature.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Test AKILI-SPECS Implementation

Run automated and, when needed, manual tests against a spec path's implementation using the AKILI **Leader → Tester(s)** multi-agent harness. Produce `test-report.md` with results, requirement coverage, scenario traceability, and failures.

In this command you act as the **Leader** (Orchestrator). You partition testing into per-suite units, delegate each unit to a focused **Tester** subagent, aggregate their structured reports, and assemble the final `test-report.md`. Testing should prove the behavior promised in `requirements.md`, not only increase test count.

> **Recommended model tier:** Leader on T1 (orchestration judgment — partitions suites, selects each Tester's skills, adjudicates results; writes no tests), each Tester on T2 Coder (test authoring + verification). See the `## Model Routing` registry in the project's `AGENTS.md` / `CLAUDE.md`. The Tester's *role* is T2; its *model* MUST differ from every Implementer model that wrote the code under test (author ≠ tester) — the chain is under *Delegation mechanism by tool*.

## Usage

```
/akili-test <spec-path>
```

**Examples:**

- `/akili-test loan`
- `/akili-test enhancements/renewals`

## Arguments

- `$ARGUMENTS` — The first whitespace- or newline-delimited token is the spec path, written `$SPEC_PATH` below; everything after it is context and is never interpolated into a path or a command line.
- `$SPEC_PATH` — Relative path under `docs/specs/` that contains `requirements.md`, `design.md`, and `tasks.md`.

## Output

Create or update `docs/specs/$SPEC_PATH/test-report.md` with:

- commands run and their results
- requirement-to-test matrix
- scenario coverage status
- failures and remediation steps
- accepted gaps with reasons when full automation is not practical

---

## Multi-Agent Harness

The Leader delegates concrete test authoring to the **Tester** persona defined in the project's `.agents/` directory:

- `.agents/tester.md` — the persona used when delegating a single test suite (backend unit, frontend unit, integration, or E2E).

If `.agents/tester.md` is missing, run `/akili-constitution` first to scaffold it. Do not invent the persona inline. A spec whose `requirements.md` Document Control has a `Profile` row is the exception: do not stop. Wherever this command reads an `.agents/` persona, read the file of the same name in the installed `akili/templates/` folder, seed the Tester with it even where a wrapper exists, and do not create `.agents/`. Stop only when neither exists (`software-architect/references/size-routing.md`, read by path).

**Delegation mechanism by tool:**

- **Claude Code / OpenCode:** if the project has a tool-native `akili-tester` agent wrapper (scaffolded by `/akili-constitution` Step 8E with a `model:` binding from the `## Model Routing` registry), **spawn that named agent** so each Tester runs on its tier's model, provided that model is none of the Implementer models (author ≠ tester; see the *Tester model rule* below). Otherwise, spawn a focused subagent (or sub-prompt context) seeded with `tester.md` plus the suite's context slice.
- **Google Antigravity:** if the project has `.agents/agents/akili-tester/agent.md` (or the flat `akili-tester.md`; `/akili-constitution` Step 8E), invoke that named agent with `invoke_subagent` (or the equivalent), provided its model is none of the Implementer models. Otherwise, invoke a subagent with the prompt read from `.agents/tester.md`. The *Tester model rule* below binds either way. A wrapper names a tier value (`flash` or `pro`), so an Implementer and a Tester on the same value are the same model.
- **Codex:** if the project has `.codex/agents/akili-tester.toml` (scaffolded by `/akili-constitution` Step 8E), request the named `akili-tester` role by name with the suite's context slice — Codex spawns it, routes the work, and waits; consume the consolidated result. Otherwise, fall back to a sub-prompt seeded with `tester.md`. **Observed live 2026-09-17 (codex-cli 0.154.0), per the model-driven-orchestration note in `/akili-execute`:** the Leader calls a `spawn_agent` tool with the wrapper's name as `agent_type`; the subagent's final report returns to the Leader, and the thread is inspectable with `/subagents`.
- **Cursor:** if the project has `.cursor/agents/akili-tester.md` (scaffolded by `/akili-constitution` Step 8E), invoke the named `akili-tester` subagent with the suite's context slice — Cursor's Task tool launches it and returns its report to the Leader; several independent suites spawn several Testers via several Task calls in one message, which run in parallel (<https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01`). Otherwise, fall back to a sub-prompt seeded with `tester.md`.
- **Grok CLI:** if the project has `.grok/agents/akili-tester.md` (`/akili-constitution` Step 8E), request that named agent, provided its model is none of the Implementer models. Otherwise, fall back to a sub-prompt seeded with `tester.md` — also when only `.claude/agents/` has the wrapper: grok sees it too, but what it does with a Claude alias is `UNVERIFIED`, so prefer the persona prompt and treat the role as having no wrapper. The *Tester model rule* below binds either way. That grok runs a named agent on its wrapper's `model` is `UNVERIFIED`.

**Tester model rule (MUST, every host, every spawn):** the Tester's model MUST be none of the Implementer models that wrote the code under test. The Implementer models are: the registry's T2 pick or the `akili-implementer` wrapper's `model` binding, plus every model escalation recorded in `execution.md`. Resolve in this order:

1. Use the `akili-tester` wrapper when its model is none of the Implementer models.
2. Otherwise spawn the Tester on another model the host offers (a per-spawn model choice, such as `/model` in Claude Code).
3. Otherwise use the registry's cross-host dispatch.
4. Otherwise **stop** and tell the user no distinct Tester model is available. This stop is an exception: it is never auto-passed under `pre-approved`, joining the HALT, Pivot, budget tripwire, `FATAL_FAIL`, and `PRODUCT_BUG` exceptions.

**Token discipline — thin context per Tester (this is the core saving):**

- Give each Tester **only its slice**: its assigned suite, the specific requirements + Given/When/Then scenarios that suite must prove, and the project's test command. Never hand a Tester the full `requirements.md`/`design.md`/`tasks.md` unless a scenario genuinely needs it.
- **Prefer pointers over copies inside the slice** for a host Tester: name the scenario IDs and their section anchors in `requirements.md` and instruct the Tester to read them **verbatim at the source** — the exact text still reaches it, as its own cacheable input rather than as your output. Copy scenario text only for a **non-host** worker that cannot resolve project paths (see *Cross-host dispatch*), where the self-contained brief remains mandatory.
- **Author TDD coverage, when execute produced it:** if `execution.md` task entries cite red→green test files (`tdd` was assigned during `/akili-execute`), put those paths in the affected suite's slice with the instruction to **cite, not rewrite** — the Tester marks those scenarios covered by the author's tests in its matrix and spends its budget on what the author's loop does not prove (negative constraints, integration, E2E).
- **CodeGraph, when `.codegraph/` exists:** tell each Tester to locate the code under test via graph lookups (`codegraph_search` for the symbol, `codegraph_callers` for its usage surface) instead of exploratory full-file reads. **Staleness rule:** the graph indexes the last re-index, which is **not** the implementation under test. For the files this spec changed, the working tree wins; the graph is for the *surrounding* code the spec did not touch. Put that boundary in each slice.
- Each Tester's context is discarded when it finishes, so per-suite contexts never accumulate in one growing window.
- Load the `caveman` skill and apply its Scope Contract: Leader→Tester context slices and Tester structured reports use `full` compression; `test-report.md`, `PRODUCT_BUG` escalations to the user, and verbatim evidence (requirement and Given/When/Then scenario text quoted in slices, test output, `STATUS:` lines, error strings) are never compressed.
- The Leader writes no tests itself unless the Deployment Rule below says to run inline, or a Tester exhausts its inner loop and the user approves a Leader fallback (under `pre-approved`, never asked: the failure goes to `/akili-validate`, Phase 5).

**Deployment Rule (how many Testers to spawn):**

| Situation | Action |
|---|---|
| Lite depth, or a single trivial suite (e.g. one bugfix test) | **Run inline** — the Leader authors it directly, but only when the Leader's own model is not among the Implementer models (see the *Tester model rule*); otherwise delegate. Spawning a subagent would cost more tokens than the work saves. |
| Standard / Full depth with one substantial suite | Spawn **one** Tester for that suite. |
| Multiple suites that are **independent** (touch different domains/files — e.g. backend unit vs frontend unit vs E2E) | Spawn **one Tester per suite, in parallel**. |
| Multiple suites that **share files or fixtures** | Spawn Testers **sequentially** (or a single Tester covering them) to avoid conflicting writes. |

The Leader decides the count from the spec's depth and the independence of the suites — favor the fewest spawns that still keep each context small and each suite independent.

---

## Behavior

### Phase 0: Load Context (Leader)

**Model checkpoint:** As Leader you run best on **T1**: you partition suites, **select each Tester's skills**, and adjudicate results. You write no tests. Testers route through the `akili-tester` wrapper (role T2, model distinct) when present. The project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) is a floor, not a ceiling: if the session model is the stronger one, pass silently and flag the stale registry entry for update. Only when the registry's T1 model is stronger, tell the user in one line and offer to switch at the first approval pause (`/model` in Claude Code, Codex and the Cursor CLI; the model selector on other hosts); under `pre-approved`, only the line. Never block on this: continuing on the current model is always allowed.

**Token Optimization (Prompt Caching):** To maximize prompt caching, always read the constitutional baseline documents FIRST and in the exact same order across all sessions before reading task-specific files.

1. Read project-level context (IN THIS ORDER):
   - root `CLAUDE.md`
   - `AGENTS.md`
   - `docs/prd.md`
   - `docs/ux-ui/design.md` (legacy fallback: `docs/system-design/design.md`)
   - `docs/trd/trd.md` (legacy fallback: `docs/detailed-design/detailed-design.md`)
   - Package-level `CLAUDE.md` and `AGENTS.md` files if they exist
2. Read spec context:
   - `docs/specs/$SPEC_PATH/requirements.md`
   - `docs/specs/$SPEC_PATH/design.md`
   - `docs/specs/$SPEC_PATH/tasks.md`
3. Read the Tester persona `.agents/tester.md` **only when the project has no Step 8E `akili-tester` wrapper** — the wrapper's body loads the persona in the Tester's own context, so the Leader reading it too pays the same tokens twice. Verify the file exists either way (stop and direct the user to `/akili-constitution` if `.agents/tester.md` is missing — a wrapper pointing at a missing persona spawns a Tester with no contract). A spec with a `Profile` row uses the installed `akili/templates/tester.md` instead, as *Multi-Agent Harness* states, and stops only when neither exists.
4. Identify backend, frontend, and end-to-end scope from the design and tasks.
5. Extract key requirements, Given/When/Then scenarios, negative constraints (`BUT it must NOT`), and strict validations (`AND IT MUST`) from `requirements.md`.

### Phase 1: Plan Suites & Delegation (Leader)

1. Partition the work into concrete **suites**: backend unit, frontend unit, integration, E2E — only those the spec actually needs.
   - When `requirements.md` Document Control has `Deliverable: video` (an absent row means software), plan a **render evidence** suite for the video tasks in place of unit/E2E, per `video-production` (load its `references/render-evidence.md` for the evidence set and pass conditions). The render evidence suite runs alone, after every other Tester has reported — it renders, so never beside an active agent, even when it is independent of the other suites.
   - When `requirements.md` Document Control has `AI Agent: yes`, plan an **agent eval suite** that runs the eval-gate task's verification command(s) over the offline, regression and guardrail sets. Exit code 0 is not the gate: the gate is each set's threshold and a zero guardrail-violation count. A Tester must not change expected values, thresholds or the rubric to make a set pass; a mismatch is a `FAIL` or a `PRODUCT_BUG`. Record online evals as out of this command's reach, never as run. An absent row reads as `no`; an unrecognized value reads as `no` and the test report notes it.
   - When the pre-deploy gate applies (`Deployed Surface: yes`, or the row is absent or invalid (per the *Classify rule*) and the change classifies as deployed, per `software-architect/references/pre-deploy-gate.md`), plan a **pre-deploy gate suite** that runs the negative check of each control that can run locally or in a non-production environment named by the spec. Each suite slice states that a Tester must not deploy, probe production or a third party, or send load to find a limit. If the reference is missing, report it: it never turns the gate off.
2. For each suite, assemble a **context slice**: the target requirements + scenarios, the negative/strict rules to assert, the repo test command, and the relevant skills.
   - **No test infrastructure is a STOP, not an improvisation.** If the project has no test command for a suite — no runner chosen, no config, no `test` script — do **not** let a Tester pick a framework inside its inner loop: choosing the runner is a **stack decision** that belongs to the TRD, and scaffolding it is a **spec task** with its own Implementer → Reviewer pass. Stop, tell the user which suites are blocked on missing infrastructure, and recommend the route: add the scaffolding task to this spec (or a quick prior spec) and re-run `/akili-test` after it lands. Proceed normally with any suite whose infrastructure does exist.
   - **Missing HyperFrames is the same STOP** (applies only when `Deliverable: video`): if the render evidence suite has no HyperFrames install when suites are planned, treat it as missing test infrastructure — stop, tell the user the install route from `video-production`, and write no substitute test.
   - **A missing eval runner is the same STOP** (applies only when `AI Agent: yes`): if the eval-gate task names no runnable command, or its runner is absent, treat it as missing test infrastructure — stop, tell the user, and improvise no substitute eval.
   - **Integration/E2E suites additionally get the `## Local Environment` contract** from `docs/infrastructure.md` (start, seed/reset, health-check commands and URLs) so Testers never guess how to bring the stack up. Run the contract's **pre-check at planning time** — if the primary route is unavailable (e.g. Docker daemon off), resolve it with the user (start it, or use the fallback route) before spawning suites, not mid-suite; under `pre-approved`, do not ask: try the documented start once, then the fallback route, then stop. If no contract exists, note the gap in the test report and recommend `/akili-constitution` (Step 6B).
   - **The slice carries a reference-section entry for each reference document** — `docs/trd/trd.md` and `docs/ux-ui/design.md`: the path the project uses (the Leader resolves it, legacy paths included) and the named sections, or the word `none`. An omitted entry is not a valid empty state. `none` is the expected value for a suite with no UI behavior and no scenario in the slice that cites that document. A suite that covers meaningful UI/UX behavior names the design sections it checks visual consistency against instead — `none` is not valid for that suite.
3. Apply the **Deployment Rule** to decide inline vs delegated, and parallel vs sequential.
4. **Select each suite's skills and effort as Leader — you own both decisions.** The ownership rules are canonical in `.agents/leader.md` → *Delegation Discipline* (task/Skill-Map lists are overridable defaults; deviations recorded — here, in the test report's Summary). Suite-specific flavor: `systematic-debugging` for failure-heavy suites, `impeccable-bridge` for UI-heavy E2E (with `ui-ux-pro-max` as catalog); effort `low` for a trivial single-assertion suite, `xhigh` for complex integration/concurrency suites. Where the tool exposes a per-spawn effort knob, set it; otherwise steer depth in the suite's context slice.

### Phase 2: Execute Suites (Tester per suite)

For each suite, the assigned Tester (or the Leader inline) must:

- Author focused tests that prove one behavior clearly.
- **Explicitly** cover negative constraints (`BUT it must NOT`) and strict boundary validations (`AND IT MUST`).
- Map every test back to its requirement and scenario.
- Run the suite and apply the **bounded self-correction inner loop** (max 3 attempts):
  - fix genuine **test defects** and re-run;
  - keep a failing test that reveals a genuine **product defect** red, and report it as `STATUS: PRODUCT_BUG` instead of rewriting it to pass;
  - on each retry, **bump the effort one level** (`medium` → `high` → `xhigh`) — a fix that failed is usually under-thinking, not missing instructions.
- Prefer unit tests for internal logic, integration tests for cross-module/API behavior, and E2E only for critical user journeys — not every small component state.

Each Tester concludes with exactly one status — `PASS`, `FAIL`, or `PRODUCT_BUG` — plus a per-scenario coverage slice, per `.agents/tester.md`.

### Phase 3: Aggregate & Traceability (Leader)

Collect every Tester's coverage slice into one requirement-to-test matrix so every key requirement has test evidence or an explicit gap. Ensure negative constraints and strict validations are mapped. Carry through any `PRODUCT_BUG` findings as failures with remediation.

Recommended matrix columns:

| Requirement | Scenario | Test Type | Test File or Command | Result | Gap or Notes |
|---|---|---|---|---|---|

### Phase 4: Generate Test Report (Leader)

Create `docs/specs/$SPEC_PATH/test-report.md`. Write it following `cognitive-doc-design`: lead with the answer (overall status first), progressive disclosure, tables over prose.

**Automated Test Parsing Option:** If the repository uses standard testing frameworks (like Jest or Vitest) and has a AKILI test parsing helper installed (e.g. `akili/scripts/parse_tests.js`), you may run the tests outputting to JSON (e.g. `jest --json --outputFile=jest-results.json` or `vitest --reporter=json --outputFile=test-results.json`) and run:
`node <path-to-akili>/scripts/parse_tests.js jest-results.json`
to automatically scaffold the results matrix directly into the test report sections.

The report must include:

1. Document Control
2. Summary
3. Backend Unit Tests
4. Frontend Unit Tests
5. Integration Tests
6. E2E Tests
7. Coverage & Traceability
8. Remediation
9. Accepted Gaps, if any

**Video deliverable (`Deliverable: video`):** with no software suite, sections 3–6 are replaced by **Render Evidence** (the evidence-set table), **Final-look pending** (what only the final look can decide), and **Deferred suspicions** (a Tester's suspected visual issues, each with timestamp and still path). Never carry Backend Unit, Frontend Unit, Integration, or E2E sections marked n/a. A spec that also has software suites keeps those suites' sections alongside the video ones.

**Agent Evals (`AI Agent: yes` only):** add an **Agent Evals** section recording, per set (offline, regression, guardrail): cases in the set, cases scored, the metric against its threshold, guardrail violations, and the no-pass status (`clear` or the triggered condition). Online evals are listed as out of reach. A spec without `AI Agent: yes` gets no Agent Evals section.

**Pre-Deploy Gate (only when the gate applies):** add a **Pre-Deploy Gate** section with one row per control of `software-architect/references/pre-deploy-gate.md`: ID, state, redacted evidence, and for a `PENDING` the exact check and its owner. A spec the gate does not apply to gets no such section; an absent or invalid row is noted with the classification.

When Testers were delegated, record in the Summary how many suites ran, how many Testers were spawned (and whether in parallel), any suite run inline, and any lookup note a Tester's report held.

### Phase 5: Report to User (Leader)

Generate a short, easy-to-understand summary (summary facil de entender de lo que se hizo) of the overall test status, test counts, requirement coverage, scenario gaps, product bugs found, and top failures. If failures exist, except under `pre-approved` (below), ask whether to fix failures, add missing tests, fix all, or keep only the report.

**Under `pre-approved`** (the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal), ask no closing question. Record failures and gaps in the report as they are, and offer no fix: a failure that the Testers could not settle goes to `/akili-validate`. Commit the tests and the report locally with the `[SPEC:<spec-path>]` prefix, only what this run changed, and never push. When a project rule or the user forbids commits on this branch, leave them uncommitted and say so. Then name the context reset (`/clear` in Claude Code) and `/akili-validate <spec-path>`. With an unavailable environment, try the documented start once, then the fallback route of the environment contract, then stop. These still stop: `PRODUCT_BUG`, a missing persona, an environment that does not start, no test infrastructure, no eval runner (when `AI Agent: yes`), no distinct Tester model, and the hard stops of `/akili-propose` Step 1. An engine that needs consent is not downloaded: record the suite as `Unevaluated`.

---

## UX Testing Guidance

When a spec includes meaningful UI/UX behavior, verify more than raw functionality:

- flow clarity
- responsive behavior
- state transitions
- accessibility basics
- visual consistency with `docs/ux-ui/design.md`

- design-detector findings: load `impeccable-bridge`, run its Step 0 and record the skill source and engine state; always read its `references/evaluation-gate.md` before planning; its *Who does what in each state* table (`/akili-test` detector suite row) decides the suite:

  | State | Consequence here |
  |---|---|
  | Skill source `vendored` / `user-installed` | Plan a **design-detector suite** per that file's *Detector gate* (the bridge's launcher form, scan matrix at both viewports) |
  | Skill source `missing` | Plan it only if an engine exists; otherwise note the suite as not run and use `ui-ux-pro-max` (catalog), `frontend-design` and the UX/UI design document as the fallback reference |
  | Engine `ready` / `installed (consented)` | The suite runs; record the command, target, viewport, exit code and findings by rule id as evidence (non-`0` results are reported for `/akili-validate`'s gate, not judged here) |
  | Engine `consent needed` | Ask once per session through the bridge's *Engine consent* before planning, or record the suite as `Unevaluated`. Under `pre-approved`, do not ask or download: record it as `Unevaluated` |
  | Engine `declined` / `unavailable` | Record `Unevaluated (engine not installed)` and the reason; the suite is not run |

  When `execution.md` records MWG guide ids, a frontend or E2E Tester may use them as a source for platform assertions through `modern-web.md` → *Test and validate reads* (in `impeccable-bridge` `references/`); an MWG state other than `ready` is recorded, never failed.

---

## Testing Rules

- Do not mark a requirement covered just because related code exists.
- Do not hide missing coverage; record it as an explicit gap with remediation.
- Prefer repository-specific test commands over hardcoded framework assumptions.
- If a test is flaky, record the flake and avoid treating it as passing evidence until stabilized.
- If no automated test is practical, document the manual verification steps and why automation was deferred.
- A Tester must never rewrite a test to hide a genuine product defect; a real failure is reported as `PRODUCT_BUG`, not silenced.
- Test-infrastructure decisions (runner choice, framework config, CI test wiring) are never made inside this command: a missing test command stops the affected suite (Phase 1) and does not license a Tester to choose.
- **Pre-deploy gate:** a Tester must not deploy, probe production or a third party, or send load to find a limit. What needs the target environment is recorded as the *Evidence rules* of `software-architect/references/pre-deploy-gate.md` say, never run against production.
- **Performance/load testing is out of scope for this command's four software suite types** (backend unit, frontend unit, integration, E2E; the `Deliverable: video` render evidence suite and the `AI Agent: yes` agent eval suite are separate). Performance is an NFR: it enters through the TRD's quality-attribute scenarios (`software-architect` skill) and, when a spec commits to a measurable target, through that spec's own verification tasks.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
