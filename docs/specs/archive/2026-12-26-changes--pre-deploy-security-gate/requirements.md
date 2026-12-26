# Requirements: Pre-Deploy Security and Observability Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/pre-deploy-security-gate` |
| Depth | Standard |
| Type | Change |
| Deliverable | software |
| AI Agent | no |
| Deployed Surface | no — prompts, documentation and tests; nothing here runs in a deployed environment |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-26)`, mandate quoted in `proposal.md` |
| Baseline | `npm test` at `5ba88e3`: 3421 tests, 3421 pass |
| Format source | No `docs/specs/general-setup/` here; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

## 2. Executive Summary

A spec that ships or changes a deployed service, API, webhook or web platform passes one gate of 15 controls before production traffic. Any other spec records `no` with a reason and carries nothing else.

## 3. Glossary

| Term | Meaning |
|---|---|
| Deployed surface | Software, or the configuration that exposes it, that runs in an environment other than a developer's machine |
| Gate | The *Pre-Deploy Gate* defined in one reference file |
| Control | One checkable row of the gate, `G<area>.<n>` |
| Opening production traffic | The first moment real users or callers can reach the change |

## 4. System Context & Scope

Scope and non-goals: `proposal.md` §5 and §6.

## 5. Stakeholders / Personas

The spec author, the Implementer and Tester who produce evidence, the validator, and the person who runs the deploy.

## 6. Functional Requirements

### FR-1: One definition of the gate

One reference file SHALL define applicability, controls, evidence states and verdict. Commands point to it and do not copy the controls.

- GIVEN a spec
- WHEN its author decides whether the gate applies
- THEN the file gives a `yes` rule (service, API, webhook, web platform, worker, and the configuration that exposes one) and a `no` rule (library, package, local-only CLI, documentation or tests that never reach a deployed artifact)
- AND a control has exactly one of four states: `PASS`, `FAIL`, `PENDING`, `N/A`
- AND `N/A` carries a reason about the surface
- BUT `N/A` must NOT rest on effort, schedule or "low risk"
- AND `PENDING` is allowed only for the target part of the controls the file marks, only when the mechanism is committed and every part that can run elsewhere has passed; it names the exact check, its owner and "before production traffic opens"
- AND earlier evidence is reused only from a `PASS` in an earlier validation report, with its path and date and the changed paths that show the control is unaffected
- BUT the project baseline must NOT count as evidence, and `G4.3` and `G4.4` must NOT reuse earlier evidence
- AND IT MUST treat a control with no row, no evidence or any other state as `BLOCKED`, never as passed
- AND IT MUST treat a missing reference file as `BLOCKED`, never as a reason to skip the gate

### FR-2: The five areas

- GIVEN a spec with `Deployed Surface: yes`
- WHEN its controls are evaluated
- THEN **perimeter** covers abuse throttling (WAF, rate limiting or quotas), HTTP method enforcement, and default or preview public hostnames, direct origin addresses and data stores closed to the public or equally protected
- AND **authentication and authorization** covers a route inventory with an access class per route, least privilege on protected routes, denial across owners and tenants, webhook signature verification, admin access verification, and intentionally public read-only access only with a written justification and strict abuse caps
- AND **headers and CORS** covers HTTPS only, `Strict-Transport-Security`, `X-Content-Type-Options`, and `X-Frame-Options` or a CSP as fits the service type, and a restrictive CORS policy where browser clients apply
- AND **privacy, secrets and observability** covers structured logs without PII, raw IPs, tokens or secrets; redaction of query strings and sensitive parameters; zero secrets, credentials or cloud account identifiers in git, packages or logs; and a deploy that verifies its target environment and account first
- AND **monitoring and health** covers health and error responses that leak nothing, and uptime, error and abuse alerting registered, with a delivered test notification, before production traffic opens
- BUT the public read-only justification must NOT cover a route that changes state
- AND IT MUST give each control its evidence and a negative check

### FR-3: `/akili-specify` plans the gate

- WHEN `requirements.md` is written THEN every spec carries `Deployed Surface: yes` or `no — <reason>`
- AND a `yes` spec has the applicable controls as requirements, the mechanism per control in `design.md`, and an owning task per control; one requirement, row or task may own several controls, so a Lite or Bug spec stays short
- AND a deploy that opens production traffic is recorded in `design.md` as a release step after validation, never as a task, because the verdict it waits for comes after the last task
- AND each phase gate checks what its phase produces
- BUT a `no` spec must NOT gain any other section or task

### FR-4: `/akili-execute` never deploys to the wrong place

- GIVEN a task that deploys or changes a deployed environment, whatever the `Deployed Surface` row says
- WHEN its brief is written
- THEN the target environment and account are verified against the expected ones before the first command that changes anything
- AND the expected target comes from the out-of-git source the baseline names, never from the account that is currently signed in
- AND a mismatch or an unknown target stops the task
- BUT production traffic must NOT be opened while the gate is not `CLEARED`, and pre-approval does not change that; a deploy that reaches production callers at once counts as opening it

### FR-5: `/akili-test` produces the evidence

- WHEN the row is `yes`, or is absent or invalid and the change is classified as deployed, THEN a pre-deploy gate suite runs the negative check of each control that can run locally or in a non-production environment named by the spec
- AND `test-report.md` records one row per control
- BUT a Tester must NOT deploy, probe production or a third party, or send load to find a limit

### FR-6: `/akili-validate` decides

- WHEN the row is `yes` THEN the first matching row decides: any `FAIL` gives FAIL; a control with no row, no evidence, another state, a disallowed `PENDING` or an invalid `N/A` gives BLOCKED; any allowed `PENDING` gives WARN and `NOT CLEARED for production traffic`; else PASS and `CLEARED`
- AND the spec is never PASS while the gate is FAIL or BLOCKED
- AND an absent or unrecognized row, or a `no` without a reason or that the change contradicts, makes validate classify the change itself and report a WARN spec defect; a deployed change then meets the same table, so it can be BLOCKED
- BUT a correct `no` must NOT produce a gate entry

### FR-7: Open checks survive the archive

- WHEN a spec is archived with `PENDING` controls THEN `archive-summary.md` lists each with its check and owner, and says `NOT CLEARED for production traffic`
- AND a later clearance records each result in the control's `test-report.md` row, runs `/akili-validate` on the archived path, and updates the summary
- BUT a gate that is FAIL, BLOCKED or absent must NOT count as archive-ready

### FR-8: A project baseline

- WHEN `/akili-constitution` writes `docs/infrastructure.md` for a project that deploys THEN it has a *Pre-Deploy Baseline* with the project's mechanism per area, which specs cite
- AND unknown entries read `not decided`
- AND it names the out-of-git source of the expected target environment and account
- BUT the file must NOT hold a secret, a credential or a cloud account identifier
- AND a project that deploys nothing records one line

### FR-9: Documented

- The user docs of each changed command, the `software-architect` page, `docs/flow.md`, `docs/overview.md` and `CHANGELOG.md` `[Unreleased]` SHALL describe the change. Released sections MUST stay unchanged.

## 7. Non-Functional Requirements

- **NFR-1:** all shipped text is English, stack-agnostic and vendor-neutral: no provider or product as a requirement, no internal name, domain, account, role or profile.
- **NFR-2:** the reference stays at or below 12 KB, so a `yes` spec pays a bounded cost.

## 8. Defect classes and gates

| Defect class | Gate |
|---|---|
| A clause of FR-1 to FR-8 is missing from the text an agent reads | `test/pre-deploy-gate.test.js`, one assertion per clause |
| Commands and reference disagree on states, verdicts or the row name | The same test |
| The new file does not install | `test/install-cursor.test.js` file count; `install --tool all --dry-run` |
| Vendor or internal strings | A test over the reference and the edited blocks; a `grep` over the diff before the last commit |
| The prose reads as clear but an agent would act wrongly | No automated check. Substitute: blind design review, independent task review |

## 9. Requirement ID Index

FR-1 to FR-9, NFR-1, NFR-2
