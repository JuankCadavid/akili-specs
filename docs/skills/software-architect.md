# `software-architect`

**Author:** Juan Carlos Cadavid — [jcadavid.com](https://jcadavid.com)

## Purpose

Makes the agent operate as a **senior software architect** during TRD and design work. Its differentiator is the **Decision Spine** — Scenario → Tactic → Tier & Style → Pattern → View & Record: non-functional requirements are captured as six-part, measurable quality-attribute scenarios (SEI format); tactics answer each scenario; a **robust-vs-lite gate** sizes the architecture (and therefore the infrastructure) with evidence; design patterns enter only bound to named problems; everything lands as C4 views and compact ADRs. Inspired by SEI's *Software Architecture in Practice* and *Documenting Software Architectures*, the C4 model (Simon Brown), the Refactoring.Guru pattern catalog, Clean/Hexagonal architecture, and Google Cloud's agentic AI guides.

## Use When

- `/akili-constitution` reaches **Step 5 (TRD)** — automatic, required; Step 6 (Infrastructure) derives its shape from the tier decision.
- `/akili-specify` Phase 2 designs an architecturally significant feature (new module/service, integration, data-flow, or NFR impact).
- The user asks for architecture review, NFR identification, stack sizing, or design-pattern guidance.

## Core Rules

- **No NFR without a measure** — every scenario ends in a testable response measure; "fast/secure/scalable" without numbers is banned output.
- **Minimum NFR sweep** — security, performance, scalability, availability always evaluated explicitly; "not architecturally significant" is valid, silence is not.
- **Start lite, escalate with evidence** — robust choices (microservices, polyglot data, multi-agent AI) require a scenario whose measure the lite option cannot meet, recorded as an ADR.
- **No pattern without a named problem** — each pattern cites the tactic it implements and the simpler alternative it beat.
- **Every diagram has a legend**; C4 Context + Container are the default view set.
- **Token frugality** — progressive disclosure via `references/` (NFR scenarios & tactics, architecture styles, design patterns, views & ADRs, agentic AI); conceptual designs only, no implementation code in documents.

## Backend Routing Matrix

It owns the backend routing matrix, `references/backend-routing.md`, which decides which skill leads each backend decision (its *Decision rule*, *Stack table*, *Matrix*, *Expertise cards* and *Backend route line* sections). Three named sources may lead when no skill is loaded for a decision: *existing design*, *the spec's scenarios* and *project conventions*. The matrix is read by path for any backend design, architecturally significant or not.

## Pre-Deploy Gate

It also owns `references/pre-deploy-gate.md`, the one place where the gate for a deployed change is defined: when it applies (the spec's `Deployed Surface` row), 15 controls in five areas, the evidence states, the verdict and the traffic rule. The commands that set the baseline, plan, execute, test, validate and archive a deployed change read it by path, without activating the skill. It picks no vendor or product, and it is not a repository vulnerability search (`/akili-security`). Summary: [AKILI Flow](../flow.md#12-pre-deploy-gate).

## Size Routing

It also owns `references/size-routing.md`, the one place where the size routes are defined: `/akili-quick`, the LITE profile or the Standard flow, the LITE gate and its limits, what a LITE spec runs, how it treats software that is already live, and when it escalates. The commands that route, specify, execute and test read it by path, without activating the skill. The LITE profile sizes the process; it is not the LITE architecture tier of this skill. Summary: [AKILI Flow](../flow.md#lite-profile-for-small-changes).

## Command References

These files in `references/` hold text of `/akili-constitution`, `/akili-specify`, `/akili-execute` and the Leader persona that only some runs need, or that a run needs only from a later phase. They are read by path at a stated moment, without activating the skill.

| File | Command | Read when |
|---|---|---|
| `execute-exceptions.md` | `/akili-execute` | A runtime event, a verification that needs a running stack, several independent tasks, a pre-review gate that is not plainly green, execute-time spec edits, checkpoint, a report with owed items, a task closed without a Reviewer (*Skip record*), retry at the effort ceiling, a budget overrun or change, a copied or generated file, a reshaped module, HALT, pivot or spec amendment, waiver or blocked `[x]` write |
| `execute-hosts.md` | `/akili-execute` | The host is not Claude Code or OpenCode, or the user asks for an unattended run |
| `specify-modes.md` | `/akili-specify` | One section per trigger: a bug, `Deliverable: video`, `AI Agent: yes`, `Deployed Surface: yes`, a generated mockup, a proposed split, no `## Skill Map`, a reversion of shipped behavior, or a change to rules text |
| `specify-premise-ledger.md` | `/akili-specify` | Phase 2 starts (every full run) |
| `specify-verification.md` | `/akili-specify` | Step 3.2 starts (every full run) |
| `leader-dispatch.md` | `/akili-execute` (`leader.md`) | A worker runs on another host or terminal, or more than one spec runs at the same time |
| `constitution-routing.md` | `/akili-constitution` | `akili routing` cannot write the registry (*Fallback*), or a wrapper is written or checked by hand, or its host has something to verify (*Per tool*) |
| `constitution-hooks.md` | `/akili-constitution` | You accept the guardrail hook: *Common*, *Claude Code* and each other selected host |
| `akili-tasks-gate.sh` | `/akili-constitution` | Not read: the hook script, copied into the project |

## Context Loading Policy

It also owns [`references/context-loading.md`](../../.claude/skills/software-architect/references/context-loading.md), the index of what specify, execute and validate load, when, how much, and which text owns each rule. `/akili-specify`, `/akili-execute` and `/akili-validate` read it by path at their first step, without activating the skill; workers do not read it. Summary: [AKILI Flow](../flow.md#context-loading-policy).

## Best Paired Commands

- `/akili-constitution` — runs the full spine in Step 5; hands the tier decision to Step 6.
- `/akili-specify` — feature-scale spine in Phase 2 `design.md`; its scenario→tactic→pattern traceability is what `judgment-day` audits.
- `/akili-test` — scenario response measures become non-functional test candidates.

## Source

- `../../.claude/skills/software-architect/SKILL.md`
