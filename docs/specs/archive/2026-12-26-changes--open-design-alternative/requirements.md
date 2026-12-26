# Requirements: OpenDesign as a Third Design Alternative

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Depth | Standard |
| Type | Change |
| Deliverable | software (command text, one skill, documentation, tests) |
| AI Agent | no |
| Approval Mode | `pre-approved (the user, 2026-12-26)`, mandate quoted in `proposal.md` |
| Baseline | `npm test` at `5ba88e3`: 3421 pass, 0 fail, 0 skipped; `npm run verify:cli`: 45 skills |
| Format source | No `docs/specs/general-setup/` here; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

## 2. Executive Summary

A spec can use OpenDesign for its mockup, chosen by one documented rule beside Stitch and Claude Design. Later phases read the saved result as approved visual context. The recommended order and the Impeccable-first rule stay as they are.

## 3. Glossary

| Term | Meaning |
|---|---|
| OpenDesign | Open-source, local-first design workspace (`nexu-io/open-design`, Apache-2.0), checked at version 0.27.4 |
| Daemon | The local OpenDesign process that holds the projects and answers `od mcp` |
| Design tools | Stitch (`stitch-design`), Claude Design (its MCP server) and OpenDesign (`open-design`) |
| OpenDesign mockup | The files saved under `docs/specs/<spec-path>/mockup/opendesign/` |

## 4. System Context & Scope

Scope and non-goals: `proposal.md` §5 and §6. Current behavior is cited in `proposal.md` §3 and in the Premise Ledger (`design.md` §3).

## 5. Stakeholders

Users choosing a mockup tool; users with confidential material; agents running the three commands; the maintainer who keeps the skill inventory true.

## 6. Functional Requirements

### FR-1: One shared reference compares the design tools

`impeccable-bridge/references/design-tools.md` SHALL hold the comparison and the selection rule, once.

#### Scenario: No tool named

- GIVEN a mockup is needed and neither the user nor the brief names a tool
- WHEN the agent reads the reference
- THEN the order is `stitch-design` (recommended default), Claude Design (fallback), `open-design` (third peer alternative), then a self-contained HTML mockup when none is available
- AND it says what each tool is best at; for OpenDesign: local-first work, sensitive client projects, reusable `DESIGN.md` contracts, editable HTML web and mobile prototypes, HTML decks, motion sketches

#### Scenario: Tool named

- GIVEN the user or the brief names a tool
- THEN that tool is used
- AND when it is unavailable the agent says so and offers its setup or the next tool in the order
- BUT it must NOT switch tools silently

#### Scenario: Material must stay local

- GIVEN the user says the material is confidential or must stay local, and names no tool
- THEN, among the three design tools, the agent recommends OpenDesign first, says that the model provider still sees the prompts, and lets the user choose
- AND with Impeccable present the direction picker is still offered first, with OpenDesign named beside it as the local-first mockup tool
- BUT it must NOT send the material to a hosted design tool because of the default order

#### Scenario: Impeccable present

- GIVEN the Impeccable skill source is `vendored` or `user-installed`
- THEN the direction picker is still offered first, and Stitch and OpenDesign are used on request, as is Claude Design when the user names it
- BUT it must NOT change the picker, its image-credit question, any matrix lead cell or the environment ladder

### FR-2: `/akili-propose` offers and records OpenDesign

- GIVEN a change with a user interface and no visual input
- WHEN the Mockup Fallback runs
- THEN OpenDesign is an option in the FR-1 order, and the command points at the shared reference
- AND the Visual Reference `Source` accepts `Generated mockup (open-design)` and its `Location` shows `docs/specs/<spec-path>/mockup/opendesign/`
- BUT it must NOT make a mockup mandatory

### FR-3: `/akili-specify` reads an OpenDesign mockup

- GIVEN a Visual Reference that points at `mockup/opendesign/`
- WHEN specify loads its context
- THEN it reads the saved HTML, assets and screenshots directly, without the daemon
- AND it derives the design tokens from the `DESIGN.md` saved with the mockup, compared with `docs/ux-ui/design.md`; with no saved `DESIGN.md`, from the HTML and CSS
- AND IT MUST keep `docs/ux-ui/design.md` as the authority: a difference is recorded for the design gate, never merged silently
- BUT it must NOT weaken the existing UI/UX skill rule; one added line says an OpenDesign mockup and its `DESIGN.md` are respected when present

### FR-4: `/akili-validate` recognizes the location

- GIVEN a spec designed against an OpenDesign mockup
- WHEN validate reads the Visual Reference
- THEN `docs/specs/<spec-path>/mockup/opendesign/` is a recognized source for the UI conformance check

### FR-5: The `open-design` skill is a usable guide

#### Scenario: Availability and workflow

- GIVEN an agent with the OpenDesign MCP server
- WHEN it follows the skill
- THEN it checks availability with `list_projects` and knows the desktop app or daemon must be running
- AND it runs `create_project` (name, `designSystem`) → `start_run` (prompt, skill or plugin, `requestId`) → `get_run` until `succeeded`, `failed` or `canceled` → review of `previewUrl` → `get_artifact`, with each terminal status given an action
- AND it passes the project id from `create_project` in `start_run`, `get_artifact` and the file tools, because the default is whatever project is open in the app; `get_run` and `cancel_run` take the `runId`
- AND the brief step is defined: `collect_brief` and `confirm_brief` for a new artifact; the requirements the user already confirmed (in the session, the brief or the proposal) replace them
- AND `requestId` is one UUID per confirmed generation: reused unchanged after a lost response or a timeout, and for a resumed Cloud run; a changed prompt or a new generation gets a new one
- AND `succeeded` without a `previewUrl` has its own outcome: relay `agentMessage`, then start a new run with the answer
- AND polling is every 30–60 seconds, with a run expected to take 5–30 minutes
- AND the entry HTML, its referenced files, the `DESIGN.md` used, and desktop and mobile screenshots are saved under `docs/specs/<spec-path>/mockup/opendesign/`
- AND binary files (`binary: true`) and a cut bundle (`truncated: true`) are detected, the missing files are copied from the project folder or fetched from the preview, and what could not be saved is listed
- AND the screenshots come from the host's browser tool, or from the user; with neither, the gap is recorded and the mockup is not reported as reviewed
- BUT it must NOT cancel a slow run to replace it with `write_file`

#### Scenario: Reference content

- THEN the skill lists the 22 MCP tools in six groups, and the resources `od://design-systems/<id>/DESIGN.md`, `od://skills/<id>/SKILL.md` and `od://focus/active`
- AND it names useful skills and templates as examples, saying which are passed as `skill` and which as `plugin`, with the live lists as the authority
- AND it states that a run produces HTML/SVG and no native `.pptx`, `.docx` or `.pdf`, and that "PPT", "deck" or "PDF" is clarified first

#### Scenario: Privacy and safety

- THEN it says: use the local app, and OpenDesign Cloud only with the user's approval; no sensitive client data in briefs or prompts without approval
- AND it reports `PRIVACY.md` truthfully: projects and BYOK keys stay on the machine; product analytics **and quality traces** are on by default; with content sharing on, traces carry prompts, responses and tool data to OpenDesign's telemetry; both can be turned off ("Don't share" in the first-run privacy banner, or Settings → Privacy) before sensitive work, and the workflow asks the user to confirm this and to approve the prompt content before `collect_brief`; safety and reliability telemetry can remain; the model provider still sees the prompts
- AND exported React, Next.js or Vue code is a starting point, and the prototype is reviewed on desktop and mobile before it is approved visual context
- BUT it must NOT call `delete_project` or `delete_file` unless the user asks

#### Scenario: Setup

- THEN it covers Claude Code, Cursor, Antigravity, Codex CLI and a generic stdio client, with the configuration path where one is known, and the 17 agent slugs of `od mcp install`
- AND it warns that `/usr/bin/od` on macOS can shadow the OpenDesign `od`, that the Settings → MCP server snippet is the route for desktop installs, and what `OD_DATA_DIR` and `ELECTRON_RUN_AS_NODE=1` are for
- AND it says the connector runs on the machine where the daemon runs, and ends with a check: `list_projects`, then read a `DESIGN.md` resource
- BUT it must NOT contain a machine-specific path, a secret, or a brand's design content

### FR-6: The package registers the skill

- WHEN a user runs `akili list`, `install` or `doctor` for any target
- THEN `open-design` is a packaged skill with binding `conditional`, and the total is 46
- AND the panel catalog, `docs/cli.md`, the skill inventories, `AGENTS.md` and the test fixtures agree
- BUT `.mcp.json.example` must NOT change

### FR-7: The change is documented

- `docs/commands/` SHALL describe the changed steps, `docs/skills/open-design.md` SHALL exist, and `CHANGELOG.md` `[Unreleased]` SHALL state the skill, the reference and the command changes. Released sections MUST stay unchanged.

## 7. Non-Functional Requirements

- **NFR-1 Hygiene:** added lines are in English and generic: no private brand content, internal domain, account ID, profile name, secret or person as the requester.
- **NFR-2 Size:** `open-design/SKILL.md` stays under 200 lines; setup and tool detail sit in `references/`.
- **NFR-3 Compatibility:** Node >= 18, no new dependency, tests pass offline and on Windows checkouts (CRLF).

## 8. Defect classes and gates

| Defect class | Gate |
|---|---|
| A required clause is missing from shipped text | `test/open-design.test.js`, one assertion group per scenario |
| The order or the Impeccable-first rule changes | The existing `test/design-skill-routing*.test.js`, their assertions on order and lead cells unmodified |
| A count, catalog or fixture is stale | The existing count, catalog, fixture and install tests |
| Two shipped passages contradict each other | No automated check. Substitute: the Reviewer reads every edited file whole |
| A fact about OpenDesign is wrong or goes stale | No offline test. Substitute: facts checked against the 0.27.4 source and the live tool schemas (Premise Ledger); later drift is an accepted risk, and the text carries the version |
| Internal detail leaks into added lines | A scan of the added lines of the diff, recorded in `execution.md` |

## 9. Requirement ID Index

FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, NFR-1, NFR-2, NFR-3
