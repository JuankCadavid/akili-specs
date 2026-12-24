# Requirements: Model Routing Rebaseline, December 2026

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Depth | Standard |
| Type | Change |
| Deliverable | software |
| AI Agent | no |
| Approval Mode | `pre-approved (JC, 2026-12-23)`, mandate quoted in `proposal.md` |
| Baseline | `npm test` at `6fa086b`: 3146 tests, 3146 pass, Node 22.23.4 |
| Format source | No `docs/specs/general-setup/` here; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-23 |

## 2. Executive Summary

`akili routing` stops treating its own earlier output as a hand edit. The packaged registry then moves to the models each host served on 2026-12-23, and every shipped text that names a model says the same thing.

## 3. Glossary

| Term | Meaning |
|---|---|
| Fence, body | The `<!-- akili:section id=model-routing … -->` block in a project's `AGENTS.md`, and the lines between its markers |
| Answers file | `.agents/model-routing.json` |
| Fence digest | A hash of the body `akili routing` last wrote, stored in the answers file |
| Legacy answers file | One without a fence digest (`akili-specs` ≤ 2.50.0) |
| Previous rendering | The body the package at `6fa086b` renders from the same answers |
| Wrapper value | The `model:` value an Antigravity agent file accepts: `inherit`, `flash` or `pro` |
| Bound value | What a wrapper writes for an id: its wrapper value when it has one, else the id |

## 4. System Context & Scope

Current behavior is cited in `proposal.md` §3 and in the design's Premise Ledger. In scope: FR-1 to FR-12. Out of scope: the proposal's §6.

## 5. Stakeholders

| Who | Needs |
|---|---|
| A new project | Packaged ids its hosts serve |
| An existing project, any host | A plain re-run that updates an untouched fence and names the ids that were retired |
| A project with a hand-edited fence | The edit stays protected |
| Maintainer | Doc table and JSON agree, enforced by the drift test |

## 6. Functional Requirements

### FR-1: A fence `akili routing` wrote is recognized across package changes

`akili routing` SHALL record the digest of the body now in `AGENTS.md`. On a later run, a body matching the recorded digest SHALL count as untouched.

#### Scenario: Package text changed, fence untouched (regression)
- GIVEN a project routed once, and package text that changed since
- WHEN `akili routing` runs again
- THEN `AGENTS.md` reports `replaced` and the exit code is 0
- AND IT MUST be red at baseline: `refused (hand-edited fence; --force to regenerate)`, exit 1

#### Scenario: Real hand edit
- GIVEN a recorded digest and a hand-edited line inside the fence
- WHEN it runs
- THEN it refuses with the diff and exits 1, and `--force` reports `overwritten`
- BUT it must NOT accept the edit because package text also changed
- AND IT MUST refuse an edit that only adds blank lines inside the fence
- AND IT MUST treat a digest that is not `sha256:` plus 64 lowercase hex as absent (FR-2 applies)

#### Scenario: Idempotent
- WHEN it runs twice with no change
- THEN the second run writes nothing and prints `no changes`
- AND IT MUST NOT move `updatedAt` because of the digest alone

#### Scenario: Only a written body is recorded
- GIVEN a run whose fence result is `refused …` or `skipped …`
- THEN the previous valid digest is kept, or none is recorded
- BUT it must NOT record the digest of a body that is not in `AGENTS.md`

### FR-2: Legacy answers files use the previous rendering

With no valid digest, a body SHALL count as untouched when it equals the current re-render or the previous rendering of the same answers.

#### Scenario: Routed by v2.50.0, then upgraded
- GIVEN a fence and answers file written by the real CLI at `6fa086b`
- WHEN this package runs `akili routing --yes`
- THEN it reports `replaced`, exits 0, and records a digest
- AND IT MUST NOT add a placeholder to any column, or turn any host's author ≠ auditor from `ok` to `unsatisfiable` (FR-11)
- AND IT MUST hold for an `AGENTS.md` with CRLF line endings

#### Scenario: Legacy and hand-edited
- THEN it refuses as today
- AND the answers file and every wrapper are left as they were, so that undoing the edit and running again reports `replaced`
- AND a report says to resolve the fence first, or, for a hand edit, pass `--force`

### FR-3: Packaged tiers

The packaged registry SHALL route as below. "Then" gives the fallback order.

| Tier | OpenCode Go (`opencode-go/…`) | Antigravity | Codex | Cursor |
|---|---|---|---|---|
| T1 | `glm-5.3`, then `deepseek-v4-pro` | `gemini-4-neon-high`, then `gemini-4-carbon-high`, `gemini-helium-high` | `gpt-6.2-sol`, then `gpt-6.1-terra` | `grok-4.7`, then `claude-opus-5-6` |
| T2 | `deepseek-v4.1-flash`, then `glm-5.3-flash` | `gemini-helium-medium`, then `gemini-4-hydrogen-medium` | `gpt-6-luna`, then `gpt-6.1-terra` | `composer-2.5`, then `grok-4.7` |
| T3 | `glm-5.3`, then `deepseek-v4-pro` | `gemini-4-neon-high`, then `claude-sonnet-5-5-high`, `gemini-4-carbon-high`, `gemini-4-hydrogen-high` | `gpt-6.2-sol`, then `gpt-6.1-terra` | `claude-opus-5-6`, then `gpt-6.2-sol`, `grok-4.7` |
| T4 | `deepseek-v4.1-flash`, then `mimo-v2.6-flash` | `gemini-helium-high`, then `gemini-4-hydrogen-high` | `gpt-6.2-sol`, then `gpt-6.1-terra` | `grok-4.7`, then `claude-sonnet-5-6` |
| T5 | `hy4-flash`, then `qwen3.8-flash` | `gemini-helium-low`, then `gemini-4-hydrogen-low` | `gpt-6-luna` | `composer-2.5`, then `gemini-helium` |
| T6 | `kimi-k3.1-pro`, then `glm-5.3-flash` | `gemini-4-neon-high` with a `<CONFIRM ID>` vision note, then `gemini-helium-high` | `gpt-6.1-terra`, then `gpt-6.2-sol` | `gemini-helium`, then `grok-4.7` |

The Claude Code column SHALL keep `opus`, `sonnet` and `haiku` with today's tiers. Every host's `lastVerified` SHALL read `2026-12-23`.

#### Scenario: Full packaged roster
- WHEN each host's full packaged roster is derived
- THEN primaries and first fallbacks equal the table, and author ≠ auditor is `ok` on all five hosts
- AND IT MUST write, for each host whose Reviewer wrapper exists, a Reviewer `model` different from the Implementer's

#### Scenario: Retired ids
- THEN `models[]` holds no Argon, 3.8 Flash, GPT-5.6, `deepseek-v4-flash`, `deepseek-v4-flash-vision-exp` or `mimo-v2.5` id
- BUT no host column is removed, and the host keys stay the same five

### FR-4: Author ≠ auditor compares bound values

Helium ids SHALL bind `pro` and Hydrogen ids `flash`. Neon, Carbon and Claude ids SHALL carry no wrapper value.

#### Scenario: Same bound value
- GIVEN the roster `gemini-helium-medium` and `gemini-helium-high@T3`, with no other T3 candidate
- THEN T3 is `unsatisfiable`

#### Scenario: Free and Plus plans (Helium and Hydrogen only)
- GIVEN every packaged Helium and Hydrogen id and nothing else, with no user placement
- THEN T1 is `gemini-helium-high`, T3 is `gemini-4-hydrogen-high`, author ≠ auditor is `ok`, the Implementer wrapper says `pro` and the Reviewer's says `flash`

#### Scenario: Roster without Sonnet
- THEN T3 is Neon and its fallback is `gemini-4-carbon-high`

#### Scenario: Cursor plan without third-party models
- GIVEN the roster `grok-4.7`, `composer-2.5`
- THEN T3 is `grok-4.7`, T2 is `composer-2.5`, and author ≠ auditor is `ok`

### FR-5: Effort dial

The Antigravity dial map SHALL render `xhigh` / `max` as `-xhigh` for each family whose packaged ids include that rung, and `-high` for the rest. The families SHALL come from the registry.
- AND a registry clone that gives another family an `xhigh` id lists it with no code change
- BUT it must NOT list a family without one

### FR-6: Wrapper outcome on the packaged roster

- Antigravity: Implementer and Tester are written with `model: pro`; Leader and Reviewer are skipped with a reason naming `gemini-4-neon-high`.
- Cursor: four wrappers are written, the Reviewer with `readonly: true`, none with an effort bracket.
- BUT it must NOT write an Antigravity `model:` other than `inherit`, `flash` or `pro`.

### FR-7: Section template

The template SHALL name the current families for Antigravity, Codex and Cursor, and the `fable` alias for frontier escalation. Its placeholder set SHALL NOT change.

### FR-8: Docs and rules agree

`docs/model-routing.md`, `/akili-constitution`, its docs page, `docs/cli.md` and `AGENTS.md` SHALL state the facts of FR-1 to FR-6 and FR-10 to FR-12. In addition:
- upgrade guidance says that new models reach an existing project only through `--models`, and existing wrapper files only through `--force`;
- the Antigravity text says a wrapper's `flash` or `pro` runs the effort the host fixes for it, not the tier's rung;
- the Codex text says Sol is plan-gated, and gives the Terra and Luna command for an account that rejects it;
- a source and date accompany each host's roster;
- the frontier section uses the `fable` alias, Fable 5.2 pricing, and says a pin to `claude-fable-5-2` is only for freezing;
- Argon is described as Enterprise-only on Antigravity **and** deprecated on Google's model page, with Carbon as the replacement;
- the Cursor text says the product's docs and CLI are now Grok Build, that the host key stays `cursor`, and that the `grok` CLI does not read `.cursor/agents/` (F-2);
- the Codex text says the vendor page no longer honors `sandbox_mode` in an agent file (F-1);
- upgrade guidance says an untouched fence is recognized, that a host with retired ids is held (FR-11), and how to move it;
- BUT no text may present measured or observed facts from an earlier date as re-verified on 2026-12-23.

### FR-9: CHANGELOG

`[Unreleased]` SHALL record the fence fix, the new roster per host, the dial rung, the `stale?` report, the held-host rule, the Reviewer check, the answers-file field and the upgrade step.

### FR-10: Retired packaged ids are reported

An entry of the run's merged roster with `source: "packaged"` whose id is no longer in its host's `models[]` SHALL print `stale? <id> not in packaged roster (<lastVerified>)` once.
- AND it covers unselected hosts kept from an earlier run
- BUT it must NOT report a `source: "user"` id

### FR-11: A host with retired packaged ids is held, never degraded

When a selected host's roster for this run contains a `source: "packaged"` id that is no longer in its `models[]`, `akili routing` SHALL keep that host's recorded mapping and author ≠ auditor value, SHALL plan no wrapper write for it, and SHALL print how to move.

#### Scenario: Plain re-run after the upgrade
- GIVEN a project routed by v2.50.0 on all five hosts
- WHEN `akili routing --yes` runs
- THEN the OpenCode, Antigravity and Codex columns keep their recorded picks, and their wrapper files are untouched
- AND each held host prints one line with a runnable `akili routing --models <host>=<ids> --yes` command that lists the host's packaged ids
- AND the command keeps every `source: "user"` entry of that host, with its tiers and any recorded pin reason
- AND the line says that existing wrapper files also need `--force`
- AND a second run prints `no changes`
- BUT it must NOT hold a host whose retired ids are all `source: "user"`

#### Scenario: Interactive re-run, Enter on every prompt
- GIVEN the same project on a terminal
- WHEN the user accepts every default
- THEN each held host keeps its column, and no placeholder is added
- AND the confirm table shows the recorded picks marked as held, and no question asks to repair or adjust a held host
- AND unchecking the retired ids and checking new ones moves the host

#### Scenario: Moving
- WHEN the printed command runs
- THEN the host derives from the new packaged roster (FR-3) and is no longer held

#### Scenario: No recorded mapping
- GIVEN retired packaged ids but no complete recorded mapping for that host
- THEN it derives as today

### FR-12: The Reviewer is compared with the Implementer file that will exist

A Reviewer wrapper SHALL NOT be written when its `model` equals the `model` of the Implementer file on disk after the run, including a file kept because `--force` was not given.

#### Scenario: Upgrade on Antigravity Free or Plus
- GIVEN an existing Implementer wrapper with `model: flash`, and a roster whose Reviewer binds `flash`
- WHEN it runs without `--force`
- THEN the Reviewer is skipped, with a report that names the kept Implementer file and `--force`
- AND with `--force` both are written, `pro` and `flash`

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | No new dependency, and no network read added to `akili routing`. The CLI's own update check, which runs before most commands in a terminal, is unchanged |
| NFR-2 | Works on Linux, macOS and Windows with Node 18 and 22, CRLF included |
| NFR-3 | `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` pass |
| NFR-4 | Legacy snapshot files are packed and never installed into a target |

### Defect classes and gates

| Defect class | Gate |
|---|---|
| Fence refused after an upgrade; hand edit accepted | FR-1 and FR-2 tests, including fixtures made by the real old CLI |
| Doc table and JSON disagree | `test/registry-drift.test.js` |
| Upgrade degrades a working project | FR-11 and FR-12 tests over the all-hosts legacy fixture |
| Wrong mapping or author = auditor | `deriveTiers` and `buildPlan` tests over every host |
| Packaged id not served | Roster comparison against captured CLI and API output, run once in T2 and at validation. CI cannot see it: **accepted**, dated by `lastVerified` |
| Stale claim in prose | Claim-keyed grep plus Reviewer reading |
| Overstated CHANGELOG clause (KZ-002) | Reviewer quote-check at HEAD |

## 8. Requirement ID Index

FR-1 fence digest · FR-2 legacy fallback · FR-3 tiers · FR-4 bound values · FR-5 dial · FR-6 wrappers · FR-7 template · FR-8 docs · FR-9 CHANGELOG · FR-10 stale report · FR-11 held host · FR-12 Reviewer check · NFR-1 to NFR-4
