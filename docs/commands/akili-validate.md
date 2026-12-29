# `/akili-validate`

Audit whether implementation matches the approved spec and constitutional baseline.

## Usage

```text
/akili-validate <spec-path>
```

## Use When

- Implementation and test evidence are ready for final conformance review.
- You need a clear PASS/WARN/FAIL/BLOCKED report.
- You want to know whether a spec is archive-ready.

## Inputs

Reads:

- `proposal.md` when present
- `requirements.md`
- `design.md`
- `tasks.md`
- `execution.md` when present
- `test-report.md` when present
- constitution docs and agent guidance

## Outputs

Creates or updates:

```text
docs/specs/<spec-path>/validation-report.md
```

## Result Levels

| Result | Meaning |
|---|---|
| PASS | Requirement, task, or check is satisfied with evidence |
| WARN | Acceptable but risky, missing evidence, or minor drift |
| FAIL | Does not satisfy the requirement, task, or check |
| BLOCKED | Validation could not complete because context, tooling, or access is missing |

## Checks

- task completion and execution notes
- expected file existence
- build, lint, and type-check integrity
- requirement coverage — **reuses `test-report.md`** as the primary evidence (its requirement-to-test matrix and `PASS`/`FAIL`/`PRODUCT_BUG` verdicts) instead of re-deriving coverage; an unresolved `PRODUCT_BUG` forces a FAIL
- test evidence summary
- architecture and design conformance, including UI consistency with the proposal's **Visual Reference** (Figma or a generated mockup, including one under `docs/specs/<spec-path>/mockup/opendesign/`) when the spec was designed against one
- a lightweight **Agent Guide / Constitution Impact** check: if `execution.md` records module-boundary changes, confirm the child guides and the parent `## Module Guides` index are not stale (flagged WARN and left for `/akili-archive`)
- UI/UX, API, security, accessibility, error handling, and observability as relevant

## Agent Specs

When `requirements.md` records `AI Agent: yes` (an absent row means `no`), validate loads `ai-agent-development` in its setup and applies an **agent eval gate**: it refuses PASS without an eval-gate task, recorded Agent Evals results, and an online monitoring plan in `design.md`. A guardrail violation or a missed threshold is a **FAIL**; a triggered no-pass condition is **BLOCKED**. Validate does not report the spec PASS while the gate is FAIL or BLOCKED, and the report records the verdict and the row that decided it.

## Pre-approved Runs

With `Approval Mode: pre-approved`, validation does not ask what to fix. The first matching row decides:

| Finding | What happens |
|---|---|
| A hard stop, a `PRODUCT_BUG`, a BLOCKED result, or a FAIL whose fix changes a requirement, design decision or scope, or needs something only you can give | Stops and asks |
| Any other FAIL | Fixed, re-run by a non-author and reviewed on a different model; halts after 3 failed attempts |
| WARN | Recorded with its consequence and follow-up, accepted by default, not fixed (unless the mandate asks, or it is a single-answer factual correction of a spec document) |

A default acceptance lifts no gate, a FAIL is never recorded as a WARN, and checks that need a person still ask. If the design engine is missing, validation does not ask to download it: it records `declined (pre-approved, not asked)`, the design gate reads `WARN`, and the report says how to run the detector later. With no `Approval Mode` row, or under `gated`, it asks as before.

A pre-approved run ends with statements and the next command, with or without findings: it asks nothing about committing, fixing a WARN, changing a requirement or the design, or downloading a tool (a hard stop and a check that needs a person still ask). It commits the report, its fixes and their spec edits locally and never pushes; it stages only what the run changed, and where a project rule or you forbid commits on the branch it leaves them uncommitted and says so.

## Deployed Surface

When the change is a deployed surface (`Deployed Surface: yes`, or a classified change, below), validate judges the *Pre-Deploy Gate* rows of `test-report.md`, or earlier evidence where the reference allows it, against `software-architect` → `references/pre-deploy-gate.md`. The first matching row decides (a [LITE spec](../flow.md#live-software) gets this verdict from the `/akili-execute` close, unless `/akili-validate` is owed):

| Order | Condition | Gate | Spec consequence |
|---|---|---|---|
| 1 | Any control `FAIL` | FAIL | FAIL |
| 2 | The reference is missing; or a control has no row, no evidence, another state, a `PENDING` that breaks a rule, or an `N/A` without a valid reason | BLOCKED | Not PASS |
| 3 | Any allowed `PENDING` | WARN | `NOT CLEARED for production traffic` |
| 4 | All 15 are `PASS` or a valid `N/A` | PASS | `CLEARED` |

Validate does not report the spec PASS while the gate is FAIL or BLOCKED, and the report records the verdict, the row that decided it and `CLEARED` or `NOT CLEARED for production traffic`. When the row is absent or unrecognized, or is a `no` without a reason or one the change contradicts, validate classifies the change itself and reports a WARN (spec defect); a deployed change then meets the same table. In a LITE spec whose last review was waived, a wrong or unproved `no` is a FAIL instead of a WARN, and accepting it does not lift it. If the reference is missing and the row is not a valid `no`, the gate is BLOCKED. A correct `no` gets no gate and no gate entry. A `CLEARED` run on an archived path also updates the `NOT CLEARED` line of `archive-summary.md`.

## Video Specs

When `requirements.md` records `Deliverable: video` (an absent row means software), validate loads `video-production` in its setup so the availability gate fires here too; if the gate stops, validation is BLOCKED. Then:

- `check` is the build-integrity command, and a passing `check` never replaces the final look.
- **Final look:** validate does not report PASS for the spec without one, whatever else is green. Decoded frames of the draft render are reviewed against every acceptance criterion and the storyboard in `design.md`, by a human at the HITL pause or a tier-T6 multimodal review. The look and its verdict are recorded in the report.
- **Delivery render:** run only after the final look is approved, locally, and never while a delegated agent is active.

## Next Step

If archive-ready:

```text
/akili-archive <spec-path>
```

The report also names the host's context reset (`/clear` in Claude Code) before that command. It is one line, never a pause.

If not archive-ready, fix the critical findings or update the spec with accepted drift before archiving.
