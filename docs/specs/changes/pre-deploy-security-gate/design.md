# Design: Pre-Deploy Security and Observability Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/pre-deploy-security-gate` |
| Depth | Standard (re-checked in §9: matches) |
| Architecturally significant | No: prompts and one reference; no code path changes |
| Stack skills | `none — project conventions` |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

## 2. Executive Summary

One reference, `software-architect/references/pre-deploy-gate.md`, owns the gate. Six commands read it by path when the change is deployed; the target check of a deploy task applies whatever the row says. Data model, API, backend and frontend: n/a.

## 3. Architecture Overview

| Command | Role | Writes |
|---|---|---|
| `/akili-constitution` Step 6C | Baseline: the project's mechanism per area | `docs/infrastructure.md` → *Pre-Deploy Baseline* |
| `/akili-specify` *Deployed Surface Mode* | Classify, then plan | The row; requirements; mechanism per control; owning tasks |
| `/akili-execute` Step 2.1 | Verify the target before any deploy, whatever the row says; keep traffic closed | Task evidence |
| `/akili-test` Phase 1 and 4 | Gate suite with the negative checks | *Pre-Deploy Gate* section |
| `/akili-validate` Phase 0 and 4 | Verdict | Verdict in *Requirement Coverage* |
| `/akili-archive` Step 2 | Carry open checks | *Accepted Warnings Or Follow-Ups* |

## 4. Files

| Path | Change |
|---|---|
| `.claude/skills/software-architect/references/pre-deploy-gate.md` | New: the gate |
| `.claude/skills/software-architect/SKILL.md` | One routing row |
| `.claude/commands/akili-{constitution,specify,execute,test,validate,archive}.md` | Wiring (§3) |
| `docs/commands/akili-{constitution,specify,execute,test,validate,archive}.md`, `docs/skills/software-architect.md`, `docs/flow.md`, `docs/overview.md` | User documentation |
| `CHANGELOG.md` | `[Unreleased]` |
| `test/pre-deploy-gate.test.js` | New: contract test |
| `test/install-cursor.test.js` | File count +1 |
| `test/ai-agent-guardrails-evals.test.js` | Its table helper stops at the end of its own table |

## 5. Controls

`PENDING` column: `target part` means only the part that needs the target environment may wait; `never` means all of it can be shown before.

| ID | Control | Evidence and negative check | `PENDING` |
|---|---|---|---|
| G1.1 | Abuse throttling on every reachable route: WAF, rate limit or quota, with the limit written down | The configured limit; a small burst over a low test limit in a non-production environment is rejected | target part |
| G1.2 | Only declared HTTP methods are processed | An undeclared method is rejected and has no side effect | target part |
| G1.3 | No way around the edge: default and preview hostnames, direct origin addresses and data stores are closed to the public or equally protected | A list of public entry points; a request to each unintended one is refused | target part |
| G2.1 | Route inventory with one access class per route (public, authenticated, role, admin, webhook, operational); protected routes deny by default; the runtime identity has least privilege | An unclassified route is `FAIL`; anonymous, wrong-role and other-owner or other-tenant requests are denied; the identity's permissions have no unexplained wildcard | target part |
| G2.2 | Webhooks verify a signature (HMAC or asymmetric) over the raw body, in constant time, with replay protection, before any side effect | Missing, wrong, altered-body and replayed signatures are rejected | never |
| G2.3 | Admin and operational routes verify admin access on the server | A signed-in non-admin is denied | target part |
| G2.4 | Intentionally public read-only access has a written justification, an approver and strict caps on rate, payload, result size and cost | The justification; a request over the payload or result cap is refused. The rate cap is G1.1 | never |
| G3.1 | HTTPS only, and the security headers that fit the service type | Plain HTTP is redirected or refused; the header set on a success and an error response | target part |
| G3.2 | CORS allows named origins only, or is not enabled; a wildcard origin is allowed only for a G2.4 public read-only route without credentials | On a route without an allowed wildcard, an unlisted origin gets no permission; credentials are never combined with a wildcard or reflected origin | target part |
| G4.1 | Structured application, access and edge logs without PII, raw IPs, tokens, cookies, authorization headers or secrets | A request that carries marker values; the search for them in the logs finds none | target part |
| G4.2 | Query strings and sensitive parameters are redacted in every log and in error reports | The same marker method, in a query string | target part |
| G4.3 | No secret, credential or cloud account identifier in git, packages or logs | A scan of the diff and of the built package or image; the G4.1 marker search covers logs | never |
| G4.4 | The deploy verifies its target environment and account first and stops on a mismatch or an unknown target | The guard run with a wrong expected value stops before any change | never |
| G5.1 | Health and error responses expose no internals: no versions, dependencies, hostnames, configuration, stack traces or secrets | The body of the health route and of a forced error | never |
| G5.2 | Uptime, error and abuse alerts are registered, with an owner, before production traffic opens | Alert definitions; a test notification that reached the owner | target part |

**`PENDING` needs all four:** the mechanism is committed; every part that can run locally or in a non-production environment has passed; only the target part is left; the row names the exact check, the owner and "before production traffic opens". A missing mechanism is `FAIL`.

**Header set by type (G3.1):** every HTTPS response: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`. HTML: also a CSP with `frame-ancestors` (`X-Frame-Options` for old browsers) and a `Referrer-Policy`. JSON API: also `Cache-Control: no-store` on private data; framing headers only if it can return HTML. Service-to-service or webhook: the first two; CORS stays off.

## 6. Row, Verdict And Traffic (clause walk)

**Row.** Any reader that meets a missing or unrecognized value, a `no` without a reason, or a `no` the change contradicts, classifies the change with the applicability rule, records the result in its own output, and continues with it. Not deployed: WARN only. Deployed: the gate applies.

| Order | Condition | Gate | Spec consequence | Clause (FR-6) |
|---|---|---|---|---|
| 1 | Any control `FAIL` | FAIL | FAIL | "any `FAIL` gives FAIL" |
| 2 | The reference is missing; or a control has no row, no evidence, another state, a `PENDING` that breaks a rule, or an `N/A` without a valid reason | BLOCKED | Not PASS | "a control with no row, no evidence, another state, a disallowed `PENDING` or an invalid `N/A` gives BLOCKED" |
| 3 | Any allowed `PENDING` | WARN | `NOT CLEARED for production traffic` | "any allowed `PENDING` gives WARN and `NOT CLEARED`" |
| 4 | All 15 are `PASS` or a valid `N/A` | PASS | `CLEARED` | "else PASS and `CLEARED`" |

**Traffic.** `/akili-execute` may deploy to a non-production environment, or to a target closed to production callers. A deploy that reaches production callers at once (an in-place update, a deploy on merge) opens traffic, so it waits for `CLEARED`, and its target parts are checked on a non-production copy. That deploy is a release step in the spec's `design.md`, after `/akili-validate`, and never a task: validation needs the tasks closed. A surface with no closed target and no non-production copy cannot reach `CLEARED` until it has one. The gate has no waiver: an agent never opens traffic on `NOT CLEARED`, and a user who decides to do so has that decision recorded, with the verdict unchanged. After a `NOT CLEARED` deploy to a closed target, the owner runs the pending checks, records the redacted result, date and new state in each control's `test-report.md` row, and `/akili-validate` runs again, on the archived path (`archive/<folder>`) if the spec has moved; a `CLEARED` re-run also updates the `NOT CLEARED` line of `archive-summary.md`.

Clause walk: 4 verdict rows and the row and traffic rules walked; 2 fixed after the blind review (J-1, J-3), 1 clarified in T1 (the release step).

## 7. Design Decisions

- **DD-1: one reference in `software-architect`, read by path without activating the skill.** Same pattern as `backend-routing.md` (P-1). Rejected: a new skill, a copy in `/akili-validate`, `/akili-security` (`proposal.md` §10).
- **DD-2: the row fails closed.** `AI Agent` reads an absent row as `no` (P-2). A security gate that a missing line turns off is not a gate, so here the reader classifies the change. The rule holds in execute, test and validate, because validate alone would run after the deploy. A deployed spec written before this version can therefore be `BLOCKED`; a library gets a WARN.
- **DD-3: `PENDING` covers a target part, never a missing mechanism.** Without it, a first deploy could never validate; without the limit, a service with no throttling could postpone it. Five controls are never `PENDING`.
- **DD-4: the gate clears traffic, and the spec's result stays separate.** WARN lets a spec be archived with open checks; `NOT CLEARED` says what must not happen yet.
- **DD-5: an unaffected control may cite an earlier `PASS`,** from a validation report, with path, date and the changed paths that show it is unaffected. The baseline is a plan, never evidence. `G4.3` and `G4.4` are always checked again.
- **DD-6: evidence is redacted.** Reports are committed, so they record status and control names, never tokens, account identifiers or raw log lines with personal data.
- **DD-7: anonymous writes that are the feature** (sign-in, sign-up, contact form) are not public read-only. They need their own abuse control under G1.1 and a class in the G2.1 inventory.
- **DD-9: rows may group controls.** A Lite or Bug spec can record several IDs in one row, requirement or task when they share state and evidence; all 15 IDs still appear.
- **DD-8: no persona changes.** Personas are versioned through `digests.json` at release; the commands carry the rule, and the Leader's brief passes it on.

No decision reverts shipped behavior, so there is no reversion challenge.

## 8. Premise Ledger

Premises: 8 verified, 0 `UNVERIFIED` (High 0, Low 0).
Blast-radius triggers: `consumer` (command text and the packaged file set are read by tests and by the installer).

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | `backend-routing.md` is read by path without activating the skill | other | `.claude/skills/software-architect/SKILL.md`, *Routing*: "without activating this skill" | `5ba88e3` | DD-1 (High) | — |
| P-2 | An absent `AI Agent` row means `no` | other | `akili-specify.md`, *AI Agent Mode* item 1: "An absent row means `no`" | `5ba88e3` | DD-2 (Low) | — |
| P-3 | Skill folders install recursively, so a new reference needs no installer change | location | `bin/akili.js` `copyTreeSync`, called per skill folder by `copyDirectoryContents` | `5ba88e3` | Scope (High) | — |
| P-4 | One test pins the packaged skill file count | consumer | `grep -n SKILL_FILE_EXPECTED test/*.js`: the constant is in `test/install-cursor.test.js` only | `5ba88e3` | T1 (Low) | — |
| P-5 | Digests cover `.claude/templates/` only, so command edits need no digest work | consumer | `scripts/release.js`: `TEMPLATES_DIR = path.join(ROOT, ".claude", "templates")` | `5ba88e3` | DD-8 (Low) | — |
| P-6 | The five per-spec commands have no list of these controls today | existence | `proposal.md` §3, the `grep` over the five files | `5ba88e3` | The spec (High) | — |
| P-7 | Tests read these commands by section and by line prefix | consumer | `grep -ln "akili-validate\|akili-specify" test/*.js`: 21 files; the full suite is the check | `5ba88e3` | T1 (Low) | — |
| P-8 | `/akili-validate` can run on an archived path | other | `akili-validate.md`, *Arguments*: `$SPEC_PATH` is a "Relative path under `docs/specs/`"; the archive is `docs/specs/archive/` | `5ba88e3` | §6 Traffic (Low) | — |

## 9. Budget

2 tasks · ~170 authored lines (reference and commands) · ~80 prose lines (docs, CHANGELOG) · ~300 test lines · 3 review rounds.
