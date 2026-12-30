# Requirements: Known errors, round 4

| Field | Value |
|---|---|
| Spec Path | `bugfix/known-errors-round4` |
| Type / mode | Bug, Bug Mode |
| Depth | Standard |
| AI Agent | no |
| Deployed Surface | no — an npm package, a local hook and rules text; nothing is deployed |
| Approval Mode | pre-approved (JC, 2026-12-30) |
| Phase 1 gate | auto-approved (pre-approved mode), 2026-12-30 |

Each requirement states the corrected behavior. Each has a regression test, red on `0f2051d`.

## FR-1: Suggested commands reach the install that was checked

- **1a** WHEN `install`, `update` or `doctor` runs with `--local` THEN every `akili doctor` command it suggests carries `--local`. Every Grok Bot command, the ones that recover an ownership record included, carries its root flags, which already name the local folder.
- **1b** WHEN `doctor` finds missing entries THEN the repair command names the tools that have them, also on an auto-detected run, AND MUST NOT name a tool that was not checked.
- **1c** WHEN a target flag was given THEN the hint says to add the same target flags, AND MUST NOT invent their values.
- **1d** WHEN a run without `--local` and without target flags finds missing entries, AND the current folder holds a local install of one of those tools (Grok Bot excepted: its box has one install) in other folders than the ones checked, THEN `doctor` says so and gives the `--local` command.
- **1e** Without `--local` and target flags, today's hint text for a single tool stays the same.

## FR-2: One file, one answer from the tasks gate

- **2a** On Claude Code, Cursor and Codex, a path that names `docs/specs/<spec>/tasks.md` after folding `.`, `..` and doubled slashes, turning `\` into `/`, ignoring letter case and joining a relative path to the payload's `cwd` MUST be gated.
- **2b** The evidence is read from that file's own folder. A relative path that the gate already recognizes keeps today's reading, from the folder the hook runs in.
- **2c** Every decision of today for a path that the gate already recognizes MUST stay, and so must the Grok rules.
- **2d** A path outside `docs/specs/*/tasks.md` in every reading is allowed, as today.
- **2e** In a patch with several files, any of them can put the patch in scope, and a delete of a gated file is denied in every notation. Each gated file that gains a `[x]` needs the evidence of its own spec: a later file MUST NOT stand in for an earlier one.

## FR-3: The Impeccable bridge says what the launcher does

- **3a** An engine in the skill's `bin/` folder or at `~/.impeccable/bin/impeccable` counts only when its version equals `scripts/VERSION`; with no such file, any version counts. `IMPECCABLE_BIN` and `PATH` count at any version, except a `PATH` entry that is the same file as the home engine.
- **3b** A skipped engine is recorded. It MUST NOT be deleted or replaced without the user's consent.
- **3c** Exit 127 reads `Unevaluated (engine not available)` and names its possible causes: no engine found, an `IMPECCABLE_BIN` that cannot run, a download that failed or was refused. It MUST NOT count as a pass.
- **3d** The consented download runs without an `IMPECCABLE_BIN` that cannot run.
- **3e** The skill-root table lists Grok CLI and Antigravity's project folder `./.agents/skills`.

## FR-4: A broken link does not stop a repair

- **4a** WHEN a skill, command or plugin folder is a dangling link THEN `doctor --fix` replaces the link with the packaged folder and reports `FIXED`, for every tool.
- **4b** WHEN a command folder is a dangling link THEN plain `install` skips it as `(differs: SKILL.md)`, and `install --force` and `update` replace it.
- **4c** WHEN something else that is not a folder is at that path (a file, or a link to a file) THEN `doctor --fix` leaves it, reports the entry as `MISSING` with the reason, and goes on. For a command folder, plain `install` skips it and `--force` replaces it, as for a skill folder today.
- **4d** A link to an existing folder MUST behave as today.
- **4e** WHEN the skills or commands folder itself, or a folder above it, is a dangling link THEN a run that writes there (`install`, `update`, `doctor --fix`) stops with a message that names the link, exits 1, prints no stack trace, and MUST NOT remove the link.

## FR-5: One rule for a `MISMATCH`

- **5a** Every sentence that lists what consumes an attempt names the re-run `MISMATCH`: one attempt used, an implicit FAIL, never a runtime event or a continuation.

## FR-6: `docs/cli.md` describes `update` as it is

- **6a** The page says that `update` always replaces installed files, that `--force` changes nothing for it, and which entries it still leaves alone.
- **6b** The examples do what their titles say. The CLI's own help MUST NOT contradict the page.

## FR-7: The pending lessons are closed

- **7a** Each pending `upstream` item is a rule in the file where its reader finds it in time, or is closed with the reason it no longer applies.
- **7b** WHEN a rule gains an exception THEN the sentences that state the default are updated too. This is a rule for specs, and this spec follows it.
- **7c** After a HALT, the record and the question come first. The task's edits stay in the tree until the user chooses to stop or start over. The tree is read again just before any restore. The HALT MUST still stop, and unattributed paths are still never restored.
- **7d** Items that edit `AGENTS.md`, a skill reference or the digest are applied on a local branch cut from `dev`, never on this one, after a check of the fact each one names. The digest keeps at most 10 rows.

## Non-functional

- **NFR-1** `akili-specify.md` ≤ 62,289 bytes, `akili-execute.md` ≤ 58,816, and every phase stays under its ceiling in `test/phase-load.test.js` with no ceiling raised.
- **NFR-2** Unchanged against `0f2051d`: `.claude/skills/impeccable/`, `size-routing.md`, `pre-deploy-gate.md`, `context-loading.md`.
- **NFR-3** No existing test is removed or made weaker. A test that pins replaced text is updated to the new text.
- **NFR-4** The tests pass on Windows: a test that needs a symbolic link is skipped there with a reason.

## Defect classes

| Class | Gate |
|---|---|
| Wrong CLI output or crash | Tests that run `bin/akili.js` in a scratch HOME |
| Gate bypass or false block | Tests that run the script with each host's payload |
| Rule text missing, moved or inverted | Contract tests on the owning section |
| An agent that does not follow the text | No automated check. Accepted: the next benchmark run shows it |
