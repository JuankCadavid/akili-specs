# Requirements: Trim the context that each phase loads

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-loop-context` |
| Type | Change |
| AI Agent | no |
| Deployed Surface | no — an npm package of prompts and a local CLI |
| Depth | Standard (*LITE gate* fails: more than one module and rules text that agents execute) |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Phase 1 gate | auto-approved (pre-approved mode), 2026-12-29 |

**Route**: a Standard spec with UI on Claude Code, wrappers present, no failure path, with the agent counts of r4. **Obligation**: who must do or not do what, when, with its limits and exceptions.

## FR-1: Measured load

- 1a. A script SHALL print, for a git revision or the working tree, the bytes and estimated tokens (bytes / 4) of the Route per phase and per file, with how often each file is loaded.
- 1b. It SHALL list every AKILI file or section that the rules load on the Route, also when r4 did not read it, SHALL say that vendored Impeccable, stack skills and project files are not counted, and SHALL stop on a file or section it cannot find.
- 1c. A test SHALL fail when a phase exceeds its ceiling.

## FR-2: Smaller phases

- 2a. Each phase SHALL load about 20 % less than at `6cad331` on the Route. A phase that cannot reach it without breaking FR-3 SHALL record its real figure and why.
- 2b. `akili-specify.md` SHALL be at most 54,000 bytes and `akili-execute.md` at most 50,800. Their caps (62,289 and 58,816) stay.
- 2c. The hook script SHALL ship as a file that `/akili-constitution` copies. Its bytes SHALL equal those of the block it replaces.
- 2d. A part that the Route does not need SHALL be read only when its trigger fires. The pointer SHALL name the file, the section and the trigger, and what to do when the file cannot be read.

## FR-3: Nothing is lost

- 3a. Every obligation of the base text SHALL still be stated in a file that the same reader loads by the time it must act.
- 3b. Every base line that is no longer present word for word SHALL have a ledger row: the text that now carries its obligation, or why it carried none. A move to another file SHALL name the pointer that sends the reader there. A Reviewer SHALL judge every row.
- 3c. BUT a gate, hard stop, limit, threshold, override, reviewer or evidence rule must NOT become weaker, wider or optional.
- 3d. A block name that another file cites SHALL keep its name, or every citation SHALL follow it.
- 3e. An existing test MAY change only to follow text that moved or was reworded, with the same obligation still asserted. It must NOT be deleted or loosened.

## FR-4: No stale defaults

- 4a. In the files of FR-2, each sentence that states a default (ask, offer, wait, menu, always, never, only) SHALL agree with every later exception for the same case, or point to it.

## FR-5: `pre-approved` in test, resume and audit

- 5a. `/akili-test` SHALL ask no optional question: failures and gaps are recorded, no fix is offered, tests and report are committed locally, and the next command is named. BUT `PRODUCT_BUG`, a missing persona, an environment that does not start, missing test infrastructure, a missing eval runner and no distinct Tester model SHALL still stop.
- 5b. `/akili-resume` SHALL end with the next command as a statement when one active spec is `pre-approved`, nothing blocks it, no result is FAIL or BLOCKED, and there is a single next command. In every other case it asks as today.
- 5c. `/akili-audit` SHALL ask no optional question when the request itself is pre-approved: it uses CodeGraph when present and otherwise records its absence, downloads nothing, and records the recommended route of each finding. It changes nothing but its report, as today.
- 5d. A download, a push and every hard stop keep their own approval.

## NFR

- NFR-1. Unchanged against `6cad331`: `.claude/skills/impeccable/`, `size-routing.md`, `pre-deploy-gate.md`, `docs/specs/kaizen-log.md`.
- NFR-2. Install, update and doctor work for all seven targets, with the new files counted.
- NFR-3. Docs and CHANGELOG describe the change, give the before and after table, and claim no measured token gain.

## Defect classes

| Class | Check |
|---|---|
| Lost or weakened rule | Ledger check (every changed base line has a row), clause tests, Reviewer, validator |
| Pointer to a missing file or section | Test over every reference path and section |
| Hook script altered | Byte comparison and `test/tasks-gate.test.js` |
| Size creeps back | Ceiling test |
| An agent that follows the shorter text differently | No automated check: the validator walks it, and JC's next benchmark. Accepted risk |
