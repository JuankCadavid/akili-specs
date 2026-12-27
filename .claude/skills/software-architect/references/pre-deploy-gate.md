# Pre-Deploy Gate

Used by every AKILI step that plans, checks or ships a deployed change: `/akili-specify`, `/akili-execute`, `/akili-test`, `/akili-validate` and `/akili-archive`. This file is the one place where applicability, the controls, the evidence states and the verdict live; the commands name this file and do not copy the controls. It is read by path, without activating `software-architect`. It sets what must be true before production traffic: it picks no vendor or product.

## When it applies

Each spec records `Deployed Surface: yes` or `Deployed Surface: no — <reason>` in the `requirements.md` Document Control. A **deployed surface** is software, or the configuration that exposes it, that runs in an environment other than a developer's machine.

- **`yes` rule:** the change ships or changes a service, API, webhook, web platform or worker, or the configuration that exposes one.
- **`no — <reason>` rule:** a library, a package, a local-only CLI, an app that only runs on the developer's machine when the request asks for no deployment, or documentation or tests that never reach a deployed artifact.
- **Classify rule:** any reader that meets a missing or unrecognized value, a `no` without a reason, or a `no` the change contradicts, classifies the change with the two rules above, records the result in its own output and continues with it. Not deployed: WARN only. Deployed: the gate applies.
- **Missing file:** a command that cannot read this file reports it. A missing reference is `BLOCKED`, never a reason to skip the gate.

## Controls

15 controls in five areas. The `PENDING` column: `target part` means only the part that needs the target environment may wait; `never` means all of it can be shown before.

### 1. Perimeter

| ID | Control | Evidence and negative check | `PENDING` |
|---|---|---|---|
| G1.1 | Abuse throttling on every reachable route: WAF, rate limit or quota, with the limit written down | The configured limit; a small burst over a low test limit in a non-production environment is rejected | target part |
| G1.2 | Only declared HTTP methods are processed | An undeclared method is rejected and has no side effect | target part |
| G1.3 | No way around the edge: default and preview hostnames, direct origin addresses and data stores are closed to the public or equally protected | A list of public entry points; a request to each unintended one is refused | target part |

### 2. Authentication and authorization

| ID | Control | Evidence and negative check | `PENDING` |
|---|---|---|---|
| G2.1 | Route inventory with one access class per route (public, authenticated, role, admin, webhook, operational); protected routes deny by default; the runtime identity has least privilege | An unclassified route is `FAIL`; anonymous, wrong-role and other-owner or other-tenant requests are denied; the identity's permissions have no unexplained wildcard | target part |
| G2.2 | Webhooks verify a signature (HMAC or asymmetric) over the raw body, in constant time, with replay protection, before any side effect | Missing, wrong, altered-body and replayed signatures are rejected | never |
| G2.3 | Admin and operational routes verify admin access on the server | A signed-in non-admin is denied | target part |
| G2.4 | Intentionally public read-only access has a written justification, an approver and strict caps on rate, payload, result size and cost. It never covers a route that changes state | The justification; a request over the payload or result cap is refused. The rate cap is G1.1 | never |

### 3. Headers and CORS

| ID | Control | Evidence and negative check | `PENDING` |
|---|---|---|---|
| G3.1 | HTTPS only, and the security headers that fit the service type | Plain HTTP is redirected or refused; the header set on a success and an error response | target part |
| G3.2 | CORS allows named origins only, or is not enabled; a wildcard origin is allowed only for a G2.4 public read-only route without credentials | On a route without an allowed wildcard, an unlisted origin gets no permission; credentials are never combined with a wildcard or reflected origin | target part |

### 4. Privacy, secrets and observability

| ID | Control | Evidence and negative check | `PENDING` |
|---|---|---|---|
| G4.1 | Structured application, access and edge logs without PII, raw IPs, tokens, cookies, authorization headers or secrets | A request that carries marker values; the search for them in the logs finds none | target part |
| G4.2 | Query strings and sensitive parameters are redacted in every log and in error reports | The same marker method, in a query string | target part |
| G4.3 | No secret, credential or cloud account identifier in git, packages or logs | A scan of the diff and of the built package or image; the G4.1 marker search covers logs | never |
| G4.4 | The deploy verifies its target environment and account first and stops on a mismatch or an unknown target | The guard run with a wrong expected value stops before any change | never |

### 5. Monitoring and health

| ID | Control | Evidence and negative check | `PENDING` |
|---|---|---|---|
| G5.1 | Health and error responses expose no internals: no versions, dependencies, hostnames, configuration, stack traces or secrets | The body of the health route and of a forced error | never |
| G5.2 | Uptime, error and abuse alerts are registered, with an owner, before production traffic opens | Alert definitions; a test notification that reached the owner | target part |

## Header set by type

For G3.1:

| Service type | Headers |
|---|---|
| Every HTTPS response | `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` |
| HTML | Also a CSP with `frame-ancestors` (`X-Frame-Options` for old browsers) and a `Referrer-Policy` |
| JSON API | Also `Cache-Control: no-store` on private data; framing headers only if it can return HTML |
| Service-to-service or webhook | The first two; CORS stays off |

## Evidence rules

- **Four states:** a control has exactly one of `PASS`, `FAIL`, `PENDING`, `N/A`. A control with no row, no evidence or any other state is `BLOCKED`, never passed.
- **`N/A`** carries a reason about the surface (no webhook is received, no browser client reaches it). It never rests on effort, schedule or "low risk".
- **`PENDING`** is allowed only for the target part of the controls marked `target part`, and needs all four:

1. The mechanism is committed.
2. Every part that can run locally or in a non-production environment has passed.
3. Only the target part is left.
4. The row names the exact check, the owner and "before production traffic opens".

A missing mechanism is `FAIL`.

- **Reuse:** an unaffected control may cite only a `PASS` in an earlier validation report, with its path, its date and the changed paths that show the control is unaffected. The project baseline is a plan, never evidence. `G4.3` and `G4.4` never reuse earlier evidence: check them again each time.
- **Redact evidence:** reports are committed, so record the status and the control names, never tokens, account identifiers or raw log lines with personal data.
- **Anonymous writes** that are the feature (sign-in, sign-up, contact form) are not public read-only. They need their own abuse control under G1.1 and a class in the G2.1 inventory.
- **Grouping:** one row may record several IDs when they share state and evidence, so a Lite or Bug spec stays short; all 15 IDs still appear.
- **Safe testing:** run negative checks locally or in a non-production environment. Never probe production or a third party, and never send load to find a limit.

## Verdict

`/akili-validate`, or the LITE close of `/akili-execute` (*Live software* in `size-routing.md`), takes the rows in order; the first matching row decides.

| Order | Condition | Gate | Spec consequence |
|---|---|---|---|
| 1 | Any control `FAIL` | FAIL | FAIL |
| 2 | The reference is missing; or a control has no row, no evidence, another state, a `PENDING` that breaks a rule, or an `N/A` without a valid reason | BLOCKED | Not PASS |
| 3 | Any allowed `PENDING` | WARN | `NOT CLEARED for production traffic` |
| 4 | All 15 are `PASS` or a valid `N/A` | PASS | `CLEARED` |

## Traffic

Production traffic opens at the first moment real users or callers can reach the change. It stays closed while the gate is not `CLEARED`.

- A deploy to a non-production environment, or to a target closed to production callers, is allowed.
- A deploy that reaches production callers at once (an in-place update, a deploy on merge) opens traffic. It waits for `CLEARED`, and its target parts are checked on a non-production copy.
- **Release step:** a deploy that opens production traffic is a release step recorded in the spec's `design.md`, run after `/akili-validate` (for a LITE spec, after the LITE close of `/akili-execute` unless waived: *Live software* in `size-routing.md`), never a task in `tasks.md`: validation needs the tasks closed, and the verdict comes after the last one.
- **No safe target:** a surface with no closed target and no non-production copy cannot reach `CLEARED` until it has one.
- **No waiver:** an agent never opens traffic on `NOT CLEARED`; a user's decision to do so is recorded and the verdict stays.
- After a `NOT CLEARED` deploy to a closed target, the owner runs the pending checks, records the redacted result, date and new state in each control's `test-report.md` row, and `/akili-validate` runs again, on the archived path (`archive/<folder>`) if the spec has moved; a `CLEARED` re-run also updates the `NOT CLEARED` line of `archive-summary.md`.

## How it differs from `/akili-security`

`/akili-security` searches a whole repository for vulnerabilities and writes findings; this gate is a fixed set of controls that one spec proves, with a negative check each, before its change takes production traffic.
