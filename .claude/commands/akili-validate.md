---
name: akili-validate
description: Validate that the implemented feature strictly matches all requirements, design tokens, and user flows.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Validate AKILI-SPECS Implementation

Validate that a spec path's implementation matches its AKILI-SPECS documents. Produce `validation-report.md` with pass, warning, fail, and remediation details.

Validation is the final conformance audit. It checks whether the implementation still matches the approved requirements, scenarios, design decisions, tasks, tests, and constitutional baseline.

> **Recommended model tier:** T3 Auditor (deep independent review). Ensure you are using a strong reasoning model that differs from the one used during implementation.

## Usage

```
/akili-validate <spec-path>
```

**Examples:**

- `/akili-validate loan`
- `/akili-validate enhancements/renewals`

## Arguments

- `$ARGUMENTS` — The first whitespace- or newline-delimited token is the spec path, written `$SPEC_PATH` below; everything after it is context and is never interpolated into a path or a command line.
- `$SPEC_PATH` — Relative path under `docs/specs/` containing `requirements.md`, `design.md`, `tasks.md`, and optionally `execution.md`.

## Output

Create or update `docs/specs/$SPEC_PATH/validation-report.md`.

Validation should produce a clear recommendation for whether the spec can be archived with `/akili-archive $SPEC_PATH`.

Use these result levels consistently:

| Result | Meaning |
|---|---|
| PASS | The implementation satisfies the requirement, task, or check with evidence |
| WARN | The implementation is acceptable but has risk, missing evidence, or minor drift |
| FAIL | The implementation does not satisfy the requirement, task, or check |
| BLOCKED | Validation could not complete because required context, tooling, or access is missing |

---

## Behavior

### Phase 0: Load Context

**Model checkpoint:** This phase runs best on **T3 Auditor** — and it MUST resolve to a different model than the one that implemented the work (author ≠ auditor). If the project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) maps that tier to a model different from the current session model, check the direction first — the registry is a floor, not a ceiling: if the session model is the stronger one (e.g. a newer generation than a stale entry), pass silently and flag the registry entry for update instead of recommending a downgrade. Only when the registry model is stronger for this tier, tell the user in one line — e.g. *"This phase is T3 — the registry recommends `/model opus`; you are on sonnet, which also implemented the spec"* — and offer to switch (`/model …` in Claude Code, the model selector in OpenCode) at the first approval pause. Never block on this; continuing on the current model is always allowed.

**Token Optimization (Prompt Caching):** Always read the constitutional baseline documents FIRST, in the exact same order across all sessions, before task-specific files. Load the rest by `software-architect/references/context-loading.md`, sections *Rules*, *Validate* and, for UI work, *Impeccable*, read once now; if missing, continue.

1. Read constitutional context (IN THIS ORDER):
   - root `CLAUDE.md`
   - `AGENTS.md`
   - `docs/prd.md`
   - `docs/ux-ui/design.md` (legacy fallback: `docs/system-design/design.md`)
   - `docs/trd/trd.md` (legacy fallback: `docs/detailed-design/detailed-design.md`)
   - `docs/specs/general-setup/`
   - package-level `CLAUDE.md` files if they exist
2. Read spec context:
   - `docs/specs/$SPEC_PATH/proposal.md` if present. If it has a **Visual Reference** section, note the design source (Figma, an agent-generated mockup under `docs/specs/$SPEC_PATH/mockup/`, including an OpenDesign one under `docs/specs/$SPEC_PATH/mockup/opendesign/`, or a `.stitch/DESIGN.md` reference) so UI conformance can be audited against it, not only `docs/ux-ui/design.md`. A difference between the mockup and `docs/ux-ui/design.md` that was settled at the design gate is not a finding.
   - `docs/specs/$SPEC_PATH/requirements.md`
   - When `requirements.md` records `Deliverable: video` (an absent row means software), load the `video-production` skill now so its availability gate fires here too; if the gate stops, validation is BLOCKED.
   - When `requirements.md` Document Control records `AI Agent: yes`, load the `ai-agent-development` skill now. An absent row reads as `no`; an unrecognized value reads as `no` and the report notes it as WARN (spec defect).
   - **Deployed Surface row:** read `software-architect/references/pre-deploy-gate.md` by path when `requirements.md` records `Deployed Surface: yes`. When the row is absent or unrecognized, or is a `no` without a reason, or a `no` the change contradicts, classify the change yourself with that file and report a WARN (spec defect); a deployed change then meets the same table in Phase 4, so it can be BLOCKED. **Exception, FAIL instead of WARN:** when a `Profile: LITE` spec records `no` and its last task closed with `REVIEW_WAIVED`, read *Close* (*Waived last review of a `no`*) and the L7 bullets of *LITE gate* in `software-architect/references/size-routing.md` by path, and always classify the change yourself; a wrong or unproved `no` makes the spec FAIL, and accepting the finding does not lift it. If the file is missing and the row is not a valid `no`, the gate is BLOCKED.
   - `docs/specs/$SPEC_PATH/design.md`
   - `docs/specs/$SPEC_PATH/tasks.md`
   - `docs/specs/$SPEC_PATH/execution.md` if present (including any `## Constitution Impact` notes)
   - `docs/specs/$SPEC_PATH/test-report.md` if present. **Reuse its evidence** — the requirement-to-test matrix and each suite's `PASS` / `FAIL` / `PRODUCT_BUG` status — instead of re-deriving coverage from scratch. This is a deliberate token saving: validate audits and cross-checks the recorded evidence rather than re-running the whole test analysis.

### Phase 1: Task Completion Check

Verify task status coverage and report PASS, WARN, or FAIL per task.

Check that completed tasks include execution notes and verification evidence.

### Phase 2: File Existence Check

Parse the design file tree and verify expected new, modified, and deleted files.

### Phase 3: Build Integrity

Run the project's relevant build, type-check, and lint commands.

Prefer the commands defined by the repo rather than assuming a fixed stack.

If no command exists, record the gap and recommend the smallest useful command to add.

When `Deliverable: video`, `hyperframes check` is the build-integrity command (invoked as `video-production` instructs, including its telemetry rule). A passing `check` is not approval: it never replaces the final look in Phase 6.

**Environment boot smoke (optional):** when `docs/infrastructure.md` has a `## Local Environment` contract and the spec's behavior warrants it, boot the stack per the contract (pre-check first; fallback route if the primary is unavailable) and confirm the health check passes. Record boot failure as **FAIL**, a missing contract as a **WARN** gap recommending `/akili-constitution` (Step 6B).

### Phase 4: Requirement Coverage Verification

For every requirement in `requirements.md`, verify:

1. it appears in at least one task — checked at **scenario and clause granularity**: every scenario and every `BUT` / `AND IT MUST` clause is owned by a named task. An apparent gap is never discharged by citing a *different* requirement that is satisfied; the clearance must quote the exact clause it claims to cover (ID-level presence in a traceability table is not closure — scenario-level orphans have shipped under a complete-looking ID-keyed table)
2. mapped tasks are complete when full implementation is claimed
3. code evidence exists
4. key scenarios have automated or documented manual test evidence
5. negative constraints (`BUT it must NOT`) and strict validations (`AND IT MUST`) have been explicitly implemented and verified
6. behavior matches the requirement intent, not only the task wording

**Reuse `test-report.md` as the primary coverage evidence** when it exists. Cross-check its requirement-to-test matrix against `requirements.md` rather than re-deriving coverage, and carry its verdicts through:

- A recorded `PRODUCT_BUG` (a correct test kept red on a real defect) is an unresolved failure → mark the affected requirement **FAIL**.
- A `FAIL`, `GAP`, flaky, or `AUTOMATION_DEFERRED` entry without an accepted remediation → mark **WARN** (or FAIL if it covers a negative constraint or strict validation).
- If `test-report.md` is missing or stale relative to the current code, note it and fall back to verifying coverage directly.

**Agent eval gate (when `requirements.md` records `AI Agent: yes`):** validate refuses PASS without an eval gate whose recorded results clear it. Apply, in order:

| Condition | Verdict |
|---|---|
| No eval-gate task in `tasks.md`, or no Agent Evals results in `test-report.md` | **FAIL** |
| Any guardrail violation recorded | **FAIL** |
| Any threshold missed | **FAIL** |
| No online monitoring plan in `design.md` | **FAIL** |
| A no-pass condition triggered | **BLOCKED** |
| None of the above | the eval gate passes |

The report records the eval gate's verdict and the row that decided it. Validate MUST NOT report the spec PASS while the eval gate is FAIL or BLOCKED, and MUST report a guardrail violation as FAIL whatever the aggregate scores are. A spec without `AI Agent: yes` (including an absent or unrecognized row) gets no eval gate and no eval-gate entry.

**Pre-deploy gate (when the change is a deployed surface, per Phase 0, or the reference is missing and the row is not a valid `no`):** judge the *Pre-Deploy Gate* rows of `test-report.md`, or earlier evidence where the reference allows it, against the *Controls* and *Evidence rules* of `software-architect/references/pre-deploy-gate.md`. Take the rows in order; the first matching row decides.

| Order | Condition | Gate | Spec consequence |
|---|---|---|---|
| 1 | Any control `FAIL` | FAIL | FAIL |
| 2 | The reference is missing; or a control has no row, no evidence, another state, a `PENDING` that breaks a rule, or an `N/A` without a valid reason | BLOCKED | Not PASS |
| 3 | Any allowed `PENDING` | WARN | `NOT CLEARED for production traffic` |
| 4 | All 15 are `PASS` or a valid `N/A` | PASS | `CLEARED` |

Validate MUST NOT report the spec PASS while the gate is FAIL or BLOCKED. A correct `no` gets no gate and no gate entry. A `CLEARED` run on an archived path also updates the `NOT CLEARED` line of `archive-summary.md`.

### Phase 5: Quality Audit

Use skills as needed:

- **Stack skills come from the project's `## Skill Map`** (root `AGENTS.md`/`CLAUDE.md`) — load the entries matching the code under validation; do not assume a fixed list.
- Conditional skills by situation: `impeccable-bridge` (lead design skill; fallback `ui-ux-pro-max` + `frontend-design` only when its skill source is `missing`) for UX/UI-heavy validation; `systematic-debugging` when failures or inconsistencies appear.

Check for:

- architecture compliance
- API quality
- frontend quality
- design-system compliance
- UX consistency with the UX/UI design document, and with the proposal's **Visual Reference** (a Figma design or an agent-generated mockup) when the spec was designed against one
- error handling and observability where relevant
- accessibility and responsive behavior for UI work
- security and authorization boundaries for protected flows

**4R lens sweep (advisory):** Sweep the implementation through the four execution review lenses — **readability, reliability, resilience, risk** (see `.agents/reviewer.md`). Findings that are not spec violations are reported as **advisory** notes in the validation report (they inform remediation and future specs, but only spec violations drive PASS/WARN/FAIL). Also carry forward any unresolved `ADVISORY` findings recorded in `execution.md` so they surface in the report instead of dying in the audit trail.

**UI design review (UI-heavy specs).** Load `impeccable-bridge`, run its Step 0 (skill source and engine gate), record both values, and with the app running act on this row of its *Who does what in each state* table (`/akili-validate` design gate):

| State | Consequence here |
|---|---|
| Skill source `vendored` / `user-installed` | Impeccable leads: run `critique` and `audit` on each screen in scope, judged against the screen's page mode in `docs/ux-ui/design.md` or the spec's `design.md` |
| Skill source `missing` | Run the same review with `ui-ux-pro-max` + `frontend-design`; run the detector only if an engine exists; continue, no STOP |
| Engine `ready` / `installed (consented)` | Gate active: run the bridge's *Detector gate* (scan matrix at both viewports, first-visit pass for Persuade and Operate screens) on the dev server URL and the changed UI source. Its *Exit codes* table decides: a `2` not fixed or waived is **FAIL**; `Unevaluated` rows are reported and never count as a pass |
| Engine `consent needed` | Ask once per session through the bridge's *Engine consent*, then take the row the answer selects. Under `pre-approved`, do not ask and download nothing: record `declined (pre-approved, not asked)`, take the `declined` row and go on |
| Engine `declined` / `unavailable` | Detector rows read `Unevaluated (engine not installed)` with the reason; the design gate cannot be `PASS` on them: it is `WARN`, and the report says why |

First-visit pass without browser automation: the bridge's *First-visit pass* rule holds. The HITL pause asks the user for a manual fold check at every first-visit viewport (the bridge's *First-visit pass*) and records the result; without one the design gate is `WARN (unverified first visit)`, never `PASS`.

When `execution.md` records MWG guide ids, check the built code against those guides through `modern-web.md` → *Test and validate reads* (in `impeccable-bridge` `references/`); a contradiction is a finding, and an MWG state other than `ready` is recorded, never failed on.

Record in the validation report a **Design Review** section: skill source and engine state, the scan matrix, waivers, and the critique/audit findings with what was fixed. This review adds no performance gate.

### Phase 6: Design Conformance

Compare the implementation against the module design and the constitutional docs where relevant.

If the implementation intentionally differs from the design, verify that the design or execution notes explain the change. Otherwise mark the drift as WARN or FAIL depending on risk.

**Cross-document figure check:** numbers are claims, and two documents agreeing is not evidence — it is often one wrong idea copied forward. Contrast every count, total, and quantity a spec document asserts against the prose of the other in-scope documents (requirements ↔ design ↔ supporting analyses): a figure contradicted by another document's own prose is a finding, and it is detectable without opening any external artifact.

**Final look (when `Deliverable: video`):** validate MUST NOT report PASS for the spec without a final look, whatever else is green. Review decoded frames of the draft render against every acceptance criterion and the storyboard in `design.md`, as `video-production` `references/render-evidence.md` describes. The reviewer is a human at the HITL pause, or a tier-T6 Multimodal review routed per the registry's *Cross-host dispatch* (see `/akili-specify`, the defect-class rule's substitute for classes with no automated check). Record the look and its verdict in the report; until it is recorded and approved, the video requirements are at best BLOCKED.

**Delivery render (when `Deliverable: video`):** only after the final look is approved, run the local `render --quality delivery` as `video-production` instructs, in the window after any delegated agent's completion report, never while one is active. When `requirements.md` records `Delivery: deferred`, skip the delivery render but keep the final look in full: it still runs on the draft render and still gates PASS. Record `Delivery: deferred — final look on draft render <path>` in the report, which never states the delivery render ran. A `Delivery` value other than `render` or `deferred` is read as `render` and reported in the validation report as an unrecognized value; an absent row means `render`. `Delivery` on a software spec is ignored.

If `proposal.md` exists, also verify that final behavior remains aligned with the approved intent, scope, non-goals, and success criteria. When the proposal has a **Visual Reference** (Figma or a generated mockup), confirm the delivered UI is consistent with it.

**Agent Guide / Constitution Impact check (lightweight):** If `execution.md` contains `## Constitution Impact` notes (a task created or reshaped a module, moved a boundary, or changed a public surface), verify that the referenced child `CLAUDE.md`/`AGENTS.md` and the parent `## Module Guides` index are present and not stale. Do not perform a full guide-drift sweep here — that is `/akili-audit`'s job — but flag any unsynced guide as **WARN** and note it as pending work for `/akili-archive` (Constitution & Graph Sync).

### Phase 7: Generate Validation Report

Create `docs/specs/$SPEC_PATH/validation-report.md`. Write it following `cognitive-doc-design`: lead with the verdict, progressive disclosure, tables over prose.

The report must include:

1. Document Control
2. Summary
3. Task Completion
4. File Existence
5. Build Integrity
6. Requirement Coverage (when `AI Agent: yes`, the eval gate's verdict and the row that decided it are recorded here, not in a new section). When the pre-deploy gate applies, this section also records the pre-deploy gate's verdict and the row that decided it, with `CLEARED` or `NOT CLEARED for production traffic`
7. Linting & Code Quality (including 4R advisory findings, labeled as advisory)
8. Design Conformance
9. Test Evidence Summary
10. Agent Guide / Constitution Impact
11. Remediation
12. Archive Readiness Recommendation

The report title must be `# Validation Report — {Spec Name}`.

### Phase 8: Report to User

Generate a short, easy-to-understand summary (summary facil de entender de lo que se hizo) of the overall status, key findings, remediation count, and archive readiness. If issues exist, ask whether to fix all, fix critical only, or keep only the report. Under `pre-approved`, follow *Findings under `pre-approved`* instead of asking. Its *No closing questions* and *Commit* rules also apply when there are no findings. If the work is archive-ready, show the exact next command:

```text
/akili-archive $SPEC_PATH
```

**Context checkpoint:** once this phase is approved (under `pre-approved`, at once) and every decision given in chat is written to its file, the next command needs nothing from this session, and a session that keeps this phase's context pays for it again on every call. Name the host's context reset before the next command: in Claude Code, `/clear`, then the command. On another host, name its equivalent only if confirmed. It is one line, never a pause: when the same session was asked to run the next phase too, go on.

**Findings under `pre-approved`.** The mode comes from the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal; with no row, ask as under `gated`. The first row that matches decides:

| Order | Finding | Action |
|---|---|---|
| 1 | A hard stop of `/akili-propose` Step 1 *Approval Mode* (a `PRODUCT_BUG` recorded in `test-report.md` included), a BLOCKED result, or a FAIL whose fix changes a requirement, a design decision or the scope, or needs something only the user can give | Stop and ask |
| 2 | Any other FAIL | Fix it without asking, then update the report |
| 3 | WARN | Do not stop and do not fix it. Record its consequence and its follow-up, marked `accepted by default (pre-approved mode)` |

- **A fix** runs as `/akili-execute` Steps 2.2 to 2.4 state: an Implementer briefed on the FAIL findings only, the evidence re-run by a non-author, a Reviewer on a different model, and a HALT after 3 failed attempts. The count is its own and starts at 1; override (e) applies, so it always gets a Reviewer. Record it in `execution.md`. Then repeat the checks that failed and those the fix can affect, never the whole validation.
- **A WARN is fixed** only when the mandate asks for it, or when it is a single-answer factual correction of a spec document. Never record a FAIL as a WARN to avoid its fix.
- **A default acceptance** lifts no gate: `NOT CLEARED for production traffic` stays, and a design gate at `WARN` stays `WARN`. The summary lists every WARN, so the user can still ask for a fix.
- **No closing questions.** End with statements and the next command. Never ask whether to commit, fix a WARN, change a requirement or the design, or download a tool. A change that a WARN suggests is written as its follow-up, except the factual correction above. Only row 1 and a check that needs a person ask.
- **Commit.** Commit the report, the fixes and their spec edits locally, on the current branch, with the `[SPEC:<spec-path>]` prefix. Stage only what this run changed, and never push. When a file mixes that with earlier uncommitted work, stage only this run's part, or leave the file out and name it. When a project rule or the user forbids commits on this branch, leave the changes uncommitted and say so in one line.
- **A check that needs a person** (the final look, the manual fold check) still asks.

---

## Error Handling

- If AKILI-SPECS documents are missing, report the missing files and stop.
- If build fails, continue other checks when possible.
- If a skill is unavailable, fall back to the next documented skill and note it in the report.
- If no tasks are complete, still allow partial validation but make the incompleteness explicit.
- If implementation evidence is inconclusive, mark WARN or BLOCKED instead of guessing.
- If validation finds spec drift, recommend whether to update the spec, update implementation, or split follow-up work.
- If validation corrects a spec document, apply **correction closure** (see `/akili-specify` → *Correction Closure*): grep the superseded value across the whole spec folder (forward — sites the finding did not cite), and grep references *to* the corrected section (backward — a document that cited the old text may now assert a falsehood). A correction whose sweep did not run is not applied, only relocated.

---

## Archive Readiness Guidance

The work is ready to consider complete when:

- all required tasks are `[x]`
- no FAIL findings remain unresolved
- WARN findings are accepted, by the user or by default under `pre-approved`, or have follow-up tasks
- tests cover the key requirements and scenarios
- implementation drift is reflected in the AKILI-SPECS docs or execution notes
- the user has reviewed the validation summary, or the mode is `pre-approved` and it was shown

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
