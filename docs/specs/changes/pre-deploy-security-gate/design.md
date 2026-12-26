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

One reference, `software-architect/references/pre-deploy-gate.md`, owns the gate. Six commands read it by path, and only when `Deployed Surface: yes`. Data model, API, backend and frontend: n/a.

## 3. Architecture Overview

| Command | Role | Writes |
|---|---|---|
| `/akili-constitution` Step 6C | Baseline: the project's mechanism per area | `docs/infrastructure.md` → *Pre-Deploy Baseline* |
| `/akili-specify` *Deployed Surface Mode* | Classify, then plan | The row; requirements; mechanism per control; owning tasks |
| `/akili-execute` Step 2.1 | Verify the target before a deploy; keep traffic closed | Task evidence |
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

## 5. Controls

The evidence column is a summary; the reference carries the evidence and the negative check of each.

| ID | Control | May be `PENDING` |
|---|---|---|
| G1.1 | Abuse throttling on every reachable route | yes |
| G1.2 | Only declared HTTP methods are processed | yes |
| G1.3 | Default and preview public hostnames disabled or equally protected | yes |
| G2.1 | Protected routes deny anonymous and under-privileged callers; the runtime identity has least privilege | no |
| G2.2 | Webhooks verify a signature over the raw body, with replay protection, before any side effect | no |
| G2.3 | Admin and operational routes verify admin access | no |
| G2.4 | Public read-only access has a written justification and strict abuse caps | no |
| G3.1 | Security headers that fit the service type | yes |
| G3.2 | Restrictive CORS, or none | yes |
| G4.1 | Structured logs without PII, raw IPs, tokens or secrets | no |
| G4.2 | Query strings and sensitive parameters redacted, edge and access logs included | yes |
| G4.3 | No secret, credential or cloud account identifier in git, packages or logs | no |
| G4.4 | The deploy verifies its target environment and account, and stops on a mismatch | no |
| G5.1 | Health endpoint that exposes no internals | no |
| G5.2 | Uptime, error and abuse alerts registered, with an owner | yes |

`PENDING` is `yes` only where the edge or the target environment holds the answer. The rest can be checked locally or in a non-production environment.

## 6. Verdict (clause walk)

| Order | Condition | Gate | Spec consequence | Clause (FR-6) |
|---|---|---|---|---|
| 1 | Any control `FAIL` | FAIL | FAIL | "any `FAIL` gives FAIL" |
| 2 | A control with no row or evidence, a `PENDING` the reference does not allow or without check and owner, an `N/A` without a valid reason | BLOCKED | Not PASS | "a control with no evidence, a disallowed `PENDING` or an invalid `N/A` gives BLOCKED" |
| 3 | Any allowed `PENDING` | WARN | `NOT CLEARED for production traffic` | "any allowed `PENDING` gives WARN and `NOT CLEARED`" |
| 4 | None of the above | PASS | `CLEARED` | "else PASS and `CLEARED`" |

Clause walk: 4 rows walked, 0 fixed.

After a `NOT CLEARED` deploy with traffic still closed, the owner runs the pending checks on the target and `/akili-validate` runs again.

## 7. Design Decisions

- **DD-1: one reference in `software-architect`, read by path without activating the skill.** Same pattern as `backend-routing.md` (P-1). Rejected: a new skill, a copy in `/akili-validate`, `/akili-security` (`proposal.md` §10).
- **DD-2: the row fails closed.** `AI Agent` reads an absent row as `no` (P-2). A security gate that a missing line turns off is not a gate, so here the reader classifies the change. Specs written before this version meet the same rule and get a WARN, not a silent skip.
- **DD-3: `PENDING` is a closed list.** Without it, a first deploy could never validate; without the limit, every control would be postponed. Authentication, secrets and target checks are never `PENDING`.
- **DD-4: the gate clears traffic, and the spec's result stays separate.** WARN lets a spec be archived with open checks; `NOT CLEARED` says what must not happen yet.
- **DD-5: an unchanged control may cite earlier evidence.** A small change to a live service cites the baseline or an earlier validation report with its date, if the change cannot affect that control.
- **DD-6: evidence is redacted.** Reports are committed, so they record status and control names, never tokens, account identifiers or raw log lines with personal data.
- **DD-7: anonymous writes that are the feature** (sign-in, sign-up, contact form) are not public read-only. They need their own abuse control under G1.1 and G2.1.
- **DD-8: no persona changes.** Personas are versioned through `digests.json` at release; the commands carry the rule, and the Leader's brief passes it on.

No decision reverts shipped behavior, so there is no reversion challenge.

## 8. Premise Ledger

Premises: 7 verified, 0 `UNVERIFIED` (High 0, Low 0).
Blast-radius triggers: `consumer` (command text and the packaged file set are read by tests and by the installer).

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | `backend-routing.md` is read by path without activating the skill | other | `.claude/skills/software-architect/SKILL.md`, *Routing*: "without activating this skill" | `5ba88e3` | DD-1 (High) | — |
| P-2 | An absent `AI Agent` row means `no` | other | `akili-specify.md`, *AI Agent Mode* item 1: "An absent row means `no`" | `5ba88e3` | DD-2 (Low) | — |
| P-3 | Skill folders install recursively, so a new reference needs no installer change | location | `bin/akili.js` `copyTreeSync`, called per skill folder by `copyDirectoryContents` | `5ba88e3` | Scope (High) | — |
| P-4 | One test pins the packaged skill file count | consumer | `grep -n SKILL_FILE_EXPECTED test/*.js`: the constant is in `test/install-cursor.test.js` only | `5ba88e3` | T1 (Low) | — |
| P-5 | Digests cover `.claude/templates/` only, so command edits need no digest work | consumer | `scripts/release.js`: `TEMPLATES_DIR = path.join(ROOT, ".claude", "templates")` | `5ba88e3` | DD-8 (Low) | — |
| P-6 | The five per-spec commands have no list of these controls today | existence | `proposal.md` §3, the `grep` over the five files | `5ba88e3` | The spec (High) | — |
| P-7 | Tests read these commands by section and by line prefix | consumer | `grep -ln "akili-validate\|akili-specify" test/*.js`: 26 files; the full suite is the check | `5ba88e3` | T2 (Low) | — |

## 9. Budget

2 tasks · ~150 authored lines (reference and commands) · ~80 prose lines (docs, CHANGELOG) · ~300 test lines · 3 review rounds.
