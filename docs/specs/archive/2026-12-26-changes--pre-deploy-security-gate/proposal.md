# Proposal: Pre-Deploy Security and Observability Gate

**Answer first:** AKILI can validate a deployed service as PASS without anyone checking its edge exposure, authentication boundary, headers, logs, deploy target or alerts. Add one vendor-neutral gate with 15 controls in five areas. It applies when a spec ships or changes something deployed, and it is `no` with a reason for a library or a local-only CLI.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/pre-deploy-security-gate` |
| Type | Change |
| Deliverable | software (methodology prompts, one skill reference, documentation, tests) |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-26)`. Mandate: "Routine methodology gates are pre-approved: proceed without waiting for confirmation, and choose the cleanest architectural fit yourself" |
| Requirement source | The owner's brief, 2026-12-26. Source questions skipped — supplied by the brief (pre-approved mode); no visual source, prompts and documentation only |
| Route | `/akili-quick` rejected: behavior change across several commands |
| Base | `origin/dev` @ `5ba88e3` |
| Depends on | none |
| Parallel-safe | yes |

## 2. Intent

A spec that puts something on a network should not close as PASS until its security and observability basics have evidence, or an open item with an owner.

## 3. Problem / Current Behavior

| Today | Evidence |
|---|---|
| `/akili-validate` mentions "error handling and observability where relevant" and "security and authorization boundaries for protected flows" as free-form checks, with no list, evidence rule or verdict | `.claude/commands/akili-validate.md`, *Phase 5: Quality Audit* |
| No command mentions rate limits, security headers, CORS, health exposure or a deploy-target check for a deployed service | `grep -n -i -E "security headers\|cors\|rate limit\|/health" .claude/commands/akili-{specify,execute,test,validate,archive}.md`: 1 hit, `start/health-check` for the local stack, which is not a control |
| `docs/infrastructure.md` has a one-line "Network & Security Architecture" item and no baseline that specs can cite | `.claude/commands/akili-constitution.md`, *Step 6* |
| `/akili-security` audits repository source on request; it is not part of the per-spec loop | `.claude/commands/akili-security.md` |

## 4. Proposed Outcome

Every spec records `Deployed Surface: yes` or `no`. For `yes`, the controls are planned in the design, tested with negative cases, judged by `/akili-validate`, and any check that must wait for the target environment follows the spec into its archive as an open item.

## 5. Scope

- One reference that defines the gate: applicability, controls, evidence, verdict.
- Wiring in `/akili-constitution`, `/akili-specify`, `/akili-execute`, `/akili-test`, `/akili-validate` and `/akili-archive`.
- User documentation, `CHANGELOG.md`, contract tests.

## 6. Non-Goals

- No new command, skill, install target or dependency.
- No scanner, and no command that deploys or probes production.
- No change to `/akili-security`, to the personas in `.claude/templates/`, or to a release.

## 7. Affected Users, Systems, And Specs

Every AKILI user with a deployed product, on all six install targets (they share `.claude/`). Related: the `AI Agent: yes` eval gate, whose Document Control pattern this follows.

## 8. Visual Reference

- Source: None
- Notes: prompts and documentation only.

## 9. Requirement Delta Preview

- **ADDED:** the gate definition; the `Deployed Surface` row; a gate suite in `/akili-test`; a gate verdict in `/akili-validate`; a target check before a deploy in `/akili-execute`; a project baseline in `docs/infrastructure.md`.
- **MODIFIED:** `/akili-archive` carries open pre-traffic checks into the summary.
- **REMOVED:** none.

## 10. Approach Options

| Option | For | Against |
|---|---|---|
| A. One reference in `software-architect`, read by path from the commands | One source of truth; same pattern as `backend-routing.md`; ships to every target; no new skill | One more file for a yes-spec to read |
| B. A new `pre-deploy-gate` skill | Discoverable by name | A new skill needs its own binding, docs page and count changes for one table |
| C. The full checklist inside `/akili-validate` only | Smallest diff | Found too late: design and tests never planned for it |
| D. Extend `/akili-security` | Security has one home | That command is an on-demand source audit, outside the per-spec loop |

## 11. Recommended Approach

**A.** The gate is a set of quality attributes with tactics and evidence, which is what `software-architect` owns.

## 12. Risks, Dependencies, And Open Questions

| Risk | Mitigation |
|---|---|
| A checklist that is ticked without evidence | Each control names its evidence and its negative test; no evidence is `BLOCKED`, not PASS |
| The gate blocks work that cannot be checked before the deploy | A `PENDING` state for named controls only, with an owner and the exact check |
| A missing row silently skips the gate | An absent or unrecognized row never means `no`: the reader classifies the change |
| Evidence leaks what the gate protects | A redaction rule for every report |

No open question.

## 13. Success Criteria

- A deployed spec cannot validate as PASS with a failing or unevidenced control.
- A library spec carries one row and nothing else.
- The text names no provider, product, domain, account or person as a requirement.

## 14. Next Step

```text
/akili-specify changes/pre-deploy-security-gate
```

Phase gate: `auto-approved (pre-approved mode)`, 2026-12-26.
