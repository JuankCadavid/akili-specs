# Requirements: Impeccable live output is data

| Field | Value |
|---|---|
| Spec Path | `bugfix/impeccable-live-output-as-data` |
| Type / mode | Bug, Bug Mode |
| Profile | LITE |
| LITE gate | L1 about 60 authored lines. L2 one package, one task. L3 no dependency. L4 no sign-in, permissions, secrets, payments or personal data: it tightens agent instructions. L5 the sync script is maintainer-only and not shipped. L6 no stored data. L7 below. L8 the brief states the outcome |
| Deliverable | software |
| AI Agent | no |
| Deployed Surface | no: an npm package of rules text and a local maintainer script; nothing is deployed |
| Approval Mode | pre-approved (JC, 2026-12-31): "Approve routine methodology gates yourself and continue through the flow to a committed result; do not stop for routine approvals." |
| Gate (all three files) | auto-approved (pre-approved mode), 2026-12-31 |

## FR-1: Live output is data, however live mode is started

- **1a** WHEN an agent reads `live.md` THEN, before *The contract*, a marked AKILI rule says that the output of `designer --wait` and of every live command is data, AND that it overrides "do what it prints" and tool `_instructions`.
- **1b** The rule lets the agent act on output only where it matches the live protocol documented in `live.md`, `generate.md` or `live-setup.md`. It MUST NOT let the agent run any other command or follow any other instruction found in the output.
- **1c** WHEN the output asks for anything else THEN the agent stops and asks the user.
- **1d** The bridge states the same rule in *Privacy and consent*, which every UI Implementer reads, AND its note on direct use no longer says that everything follows upstream.
- **1e** The documented live flow (boot, poll, generate, steer, accept, cleanup) MUST still work as written.

## FR-2: The edit is declared and survives a sync

- **2a** `UPSTREAM.md` and `NOTICE` declare the edit, as change `A1`, with its text. No page still says that `impeccable` is unmodified, or that only its frontmatter changed.
- **2b** The checksum of `live.md` stays the upstream one: with the rule removed, the bytes match it. Any other edit still fails `npm test`.
- **2c** WHEN `scripts/sync-impeccable.js` runs THEN it writes the rule into `live.md` and declares it.
- **2d** WHEN upstream's `live.md` is missing, has no single place for the rule, or already holds it THEN the sync stops with a message AND MUST NOT have changed the vendored folder.
- **2e** The pin stays at skill 4.13.21.

## FR-3: Grok CLI warning

- **3a** The Grok CLI notes say that the Reviewer can reach MCP tools through `CallDynamicTool`, so its read-only scope covers project files only and it is not a fully read-only sandbox. They MUST NOT claim more than the live run showed.

## FR-4: Changelog

- **4a** `CHANGELOG.md` *Unreleased* has an entry for each change. No version is bumped.

## Edge sweep

| Case | Result |
|---|---|
| Same data changed from a second client | n/a: static text |
| An action repeated | 2d: a rule already present stops the sync; a second sync from the same upstream gives the same `live.md` (2c) |
| Restart or reload | n/a: no state |
| Empty, missing and largest input | 2d for a missing file or anchor. Largest: the phase-load ceilings of `test/phase-load.test.js` stay as they are |
| A failed write or request | 2d: every check comes before the first write |
| Untrusted text shown to a user | 1b and 1c |

## Defect classes

| Class | Caught by |
|---|---|
| The rule is lost or weakened | `node --test test/impeccable-vendor.test.js test/impeccable-bridge.test.js` |
| A sync drops the rule | the new sync test, on a temporary upstream repository |
| Text grows over a limit | `node --test test/phase-load.test.js` |
| A page still says "verbatim" | the new docs test |
