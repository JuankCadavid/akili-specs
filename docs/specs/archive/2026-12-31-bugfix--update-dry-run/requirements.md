# Requirements: `akili update --dry-run`

**A dry run of `update` starts no package-manager update, writes nothing and says what would happen. A normal `update` does not change.**

## Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/update-dry-run` |
| Type | Bug (Bug Mode) |
| Deliverable | software |
| Profile | LITE |
| LITE gate | L1 about 30 authored lines. L2 one package, one task. L3 no dependency. L4 no security surface. L5 no contract altered: the flag regains its documented meaning (`docs/cli.md:252`). L6 no stored data touched. L7 no AI agent; already live per the brief; no new entry point, input or control. L8 the brief states the result |
| AI Agent | no |
| Deployed Surface | yes — the brief states that the published updater is live software |
| Approval Mode | `pre-approved` (Juan Carlos, 2026-12-31), quoted in `proposal.md` |
| Requested phases | The brief also asks for test and validate. The LITE close owns those reports; both commands' checks are run for them too |

## Intent

People use `--dry-run` to decide. It must never do the thing it previews.

## Requirements

### FR-1: A dry run changes nothing

`akili update --dry-run` SHALL NOT start a package install or write a file.

#### Scenario 1a: global or local install, npm or pnpm

- GIVEN akili-specs is installed globally or in the project, through npm or pnpm
- WHEN the user runs `akili update --dry-run`
- THEN the only package-manager command that runs is the read-only `list` used for detection
- AND every file and folder in the home and project folders is the same as before, including outdated, locally edited and retired AKILI entries
- AND the exit code is 0

#### Scenario 1b: run from a terminal

- GIVEN stdout is a terminal and there is no cached version check
- WHEN the user runs `akili update --dry-run`
- THEN AKILI makes no registry request and writes no `~/.akili-specs-update.json`

### FR-2: A dry run says what would happen

#### Scenario 2a: preview text

- WHEN scenario 1a runs
- THEN the output names the exact package command that a real run would use, and lists the files that would be written
- AND IT MUST say that the package was not updated, and that the file preview comes from the running version, so the new version may differ
- BUT it must NOT say that the package was updated or that files were reinstalled

### FR-3: A normal update is preserved

#### Scenario 3a: no flag

- GIVEN the installs of scenario 1a
- WHEN the user runs `akili update`
- THEN the same package command runs as before (`npm install [-g] akili-specs@latest`, `pnpm add [-g] akili-specs@latest`), files are reinstalled and the Update Summary is printed
- AND on a terminal the startup version check still runs

#### Scenario 3b: package runner

- GIVEN no persistent install (`npx`, `pnpm dlx`)
- WHEN the user runs `akili update`, with or without `--dry-run`
- THEN the existing "No persistent installation to update" message is printed and nothing is installed

## Edge sweep

| Case | Answer |
|---|---|
| Changed from a second tab or client | n/a — one command-line run, no shared state |
| Repeated action | Scenario 1a: a run that changes nothing can be repeated |
| Restart or reload | n/a — no state is kept |
| Empty, missing and largest input | Scenario 3b (no install); 1a also runs on an empty target folder |
| A failed write or request | n/a — a dry run makes no write or request. The failure path of a real update is unchanged |
| Untrusted text shown | n/a — every printed value is a literal or a local path |

## Defect classes and gates

| Class | Gate |
|---|---|
| The update runs during a preview | `node --test test/update-dry-run.test.js`: stub call log |
| A preview writes a file | Same file: tree snapshot before and after |
| A normal update breaks | Same file, and `npm test` |
| False text in docs or CHANGELOG | The Reviewer reads each clause against the code |
| Windows behavior | Not run locally: the stub is a POSIX script, as in `test/known-errors-round4-cli.test.js`. Accepted risk; the changed branch has no platform-specific code |

## Pre-deploy controls

The surface is a command that runs on the user's machine. It listens on nothing and has no server.

| Controls | State | Reason or requirement |
|---|---|---|
| G1.1, G1.2, G1.3 | N/A | No route, HTTP method or edge |
| G2.1, G2.2, G2.3, G2.4 | N/A | No route, webhook, admin or public access |
| G3.1, G3.2 | N/A | Serves no HTTP response |
| G4.1, G4.2 | N/A | Writes no application, access or edge log |
| G4.3 | Required | No secret or account identifier in the diff or the package |
| G4.4 | N/A | No target environment or account: the change ships inside an npm package that the maintainer publishes |
| G5.1, G5.2 | N/A | No health route, no server error response and no running service to alert on |
