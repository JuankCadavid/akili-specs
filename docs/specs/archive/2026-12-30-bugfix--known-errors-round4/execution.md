# Execution log: Known errors, round 4

| Field | Value |
|---|---|
| Mode | pre-approved; routine gates logged as `auto-approved (pre-approved mode)` |
| Implementers / Reviewers | `sonnet` / `opus` (author and auditor differ) |
| Wave 1 | T1 to T4 in parallel, one owner per file |
| Wave 2 | T5, by the Leader, on its own branch and worktree |

## T1 Hints and broken links in the CLI — PASS, attempt 2

- Files: `bin/akili.js`, `test/known-errors-round4-cli.test.js` (34 tests).
- Red on `0f2051d`: 1a to 1d and 6b by missing text; 4a, 4b, 4e by `ENOENT … mkdir`; 4c by `ENOTDIR`. Tests that pin behavior that stays (1e, 4d, two negatives of 1d) were green before.
- Attempt 1 `FAIL`: a false `FIXED` for the Claude plugin; a stack trace in partial Grok Bot runs with a dangling resources folder; a working link was removed when its target could not be read.
- Attempt 2 `PASS`. The Reviewer ran 252 real CLI cells (7 tools, 6 entry states, 6 verbs) on the base and on the new code, before the attempt 2 fix, and replayed its cases after it. Falsifiers all red.
- Added inside the design's intent: a root that is a link with an unreadable target stops with a message; it was a stack trace.

## T2 One path rule in the tasks gate — PASS, attempt 3

- Files: `akili-tasks-gate.sh`, `constitution-hooks.md`, `docs/commands/akili-constitution.md`, `test/known-errors-round4-gate.test.js`, `test/tasks-gate.test.js`.
- `test/tasks-gate.test.js`: three rows pinned the bypass (`/./`, `//`, `TASKS.MD` allowed without a PASS). They now expect the denial that FR-2a asks for (NFR-3).
- Attempt 1 `FAIL`: every CR was removed from a path, so `docs/specs/b\r/tasks.md` read the evidence of `b`. Attempt 2 `FAIL`: one CR too few was removed from a CRLF patch read through a CRLF `jq`. Attempt 3 `PASS`.
- Old against new: 10,600 payloads by the author at attempt 2 and 1,500 random ones by the Reviewer at attempt 3; no denial became an allow. The Reviewer notes one exception outside them, a tool name of exactly `Edit` plus a CR, which cannot be told from a CRLF `jq` and still needs a real PASS. Patch product: 384 cases, 0 wrong.
- CRLF `jq` was simulated on macOS. Windows itself is checked by CI.

## T3 Bridge, CLI page and CHANGELOG — PASS, attempt 2

- Files: the bridge (2.7), `evaluation-gate.md`, `docs/skills/impeccable-bridge.md`, `docs/cli.md`, `CHANGELOG.md`, two version pins, `test/known-errors-round4-docs.test.js` (13 tests, 12 red on the base; the other pins `update` behavior that stays).
- Attempt 1 `FAIL`: with a skipped engine, the first stderr line is a notice and hides the cause of exit `127`; the CHANGELOG overstated the local notice; five obligations had no falsifier.
- Attempt 2 `PASS`.
- `test/impeccable-bridge.test.js` was not in the task's list: it holds a second pin of the bridge version. One line, approved by the Leader.

## T4 The `MISMATCH` list and the methodology lessons — PASS, attempt 2

- Files: as in `tasks.md`, plus `test/trim-commands-gaps.test.js` (the HALT region is read as two regions, same lines) and `test/known-errors-round4-lessons.test.js` (34 tests, all red on the base).
- Item 5: every sentence that lists what consumes an attempt now names `MISMATCH`. The contradiction itself was already gone at `0f2051d` (`f73c50d`).
- Attempt 1 `FAIL`: *Pilot first* sat in a section its reader may never open; "go on to another task" after a HALT had no outcome; 16 obligations had no pin.
- Attempt 2 `PASS`. 38 falsifiers red. Rewritten lines outside the two trimmed commands: the *HALT* section of `execute-exceptions.md`, item 9 and item 1 of *Falsifiability*, the call bound in `implementer.md`.
- Sizes: specify 157,442 bytes (ceiling 157,650, not raised).

## T5 Pending kaizen items, on `kaizen/apply-2026-12-30` — PASS, attempt 2

- Author: the Leader (`opus`); Reviewer: `sonnet`. Branch cut from `origin/dev` `0f2051d`, commit `74393cc`, local only.
- 76 open items closed: 24 upstreamed (`docs/specs/kaizen/upstream-2026-12-30.md`), 3 superseded, the rest applied. Two guide edits in `AGENTS.md`, one rule in finops `coverage.md`, one CHANGELOG line. Digest: 10 rows, none removed.
- A script lists 0 open items; with one status row restored it lists that one. Suite on that branch: 4,331 of 4,331, run before the CHANGELOG line; the tests that read the CHANGELOG ran again after it, 1,143 of 1,143.
- Attempt 1 `FAIL`: eight statuses gave a false reason, and three raised severities were not recorded. Attempt 2 `PASS`.
- **Merge order:** this spec first, or both together. `git merge-tree` finds no conflict.

## Totals

- Suite at `2d9672f`: 4,434 of 4,434. `verify:cli`, `pack:dry-run`, `git diff --check`, `install --tool all --dry-run`: exit 0. `doctor --tool all` exits 1 here and on the base: this machine's installed copy is older.
- Non-author re-run: each Reviewer ran the task's tests and its own mutations; the Leader ran the suite.
- `spawns:` 4 Implementers, 5 Reviewers and 1 validator, resumed for rework. Calls and tokens were not added up per task.
- `budget note:` about 290 authored lines vs 300, 1,040 test lines vs 800, 12 review rounds vs 9, the validation fix included: every task needed a second attempt and T2 a third. Below the tripwire (451 lines, 14 rounds).

## Validation fix F-1 (FR-7c) — PASS, attempt 1

- The new HALT order writes the `[~]` and the `## HALT` block before the restore, and the *Clean* row then erased both. The design, both judges and the T4 reviews missed it; the validator reproduced it.
- The two commands now leave out this spec's folder. Five new tests, red on the old text; three run the commands taken from the row in scratch repositories. Reviewer: nine folder states, only the spec folder differs from the old result.

## Advisories (recorded, not acted on)

- Gate, older gaps: Unicode look-alikes of `tasks.md`; a trailing dot or space in the name; an `apply_patch` with a `file_path` is judged by that path only.
- `akili update` is still suggested without "same flags" after `--grokbot-target` (as designed).
- Step 0.4 of the bridge has a code mark inside another one. `design-evaluation.md` still says "its first stderr line".
- *Moved text* gives the Reviewer a duty in a file the Reviewer does not read. "Pause" after a HALT is not named; it reads as "no answer": the edits stay.
- The *Clean* restore assumes that `docs/specs/` sits at the git root. In a project kept in a subfolder of its repository, `git clean -e` can still delete an untracked record.
- `docs/cli.md` does not describe the stop on a broken root folder, the `not repaired` line or the notice about an unchecked local install. `reviewer.md` has no rule for undoing a mutation.
