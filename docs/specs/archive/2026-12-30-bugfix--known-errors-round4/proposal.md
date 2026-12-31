# Proposal: Known errors, round 4

**Eight reported items were checked on `dev` at `0f2051d`. Six are real and are fixed here (1, 2, 3, 4, 6, 7). Item 5 was already fixed by `f73c50d`; one incomplete list is left. Item 8 is not a lost test: the two totals came from two different counters.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/known-errors-round4` |
| Type | Bug |
| Deliverable | software |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Route | Standard. The LITE gate fails: several modules, a safety hook, and rules that other projects install |
| Approval Mode | pre-approved (JC, 2026-12-30) |
| Mandate wording | "/akili-propose bugfix/known-errors-round4 --pre-approved" and "local commits only, no push/PR/merge/tag/release/npm publish/akili update; do not weaken any review gate, security stop or test; do not touch ~/.claude" |
| Requirement source | JC's brief of 2026-12-30. Source questions skipped: supplied by the brief (pre-approved mode). No visual source: CLI, hook and rules text |
| Proposal gate | auto-approved (pre-approved mode) |
| Depends on | none |

## 2. Intent

Every hint, gate, guide and count that AKILI gives is true, and a broken link in a skills folder no longer stops a repair.

## 3. Problem / Current Behavior

| # | Item | State at `0f2051d` | Evidence |
|---|---|---|---|
| 1 | Hints lose `--local` | **Real** | `doctor --tool claude --local` prints `Run akili doctor --tool claude --fix`; `install --local` prints a verify command without `--local`; an auto-detected Codex run suggests `--tool claude` (`bin/akili.js`, `runDoctor`: `args.tool`) |
| 2 | Tasks gate skips equivalent paths | **Real** | An `Edit` that adds `[x]` with no PASS exits 2 for `docs/specs/x/tasks.md` and 0 for `docs/./specs/x/tasks.md`, `docs//specs/x/tasks.md`, `docs\specs\x\tasks.md`, `Docs/Specs/x/Tasks.md`, and `specs/x/tasks.md` with `cwd` in `docs/`. The same with `apply_patch` |
| 3a | Bridge accepts an old engine | **Real** | Location 3 counts at any version. The launcher uses it only when it equals `scripts/VERSION` (`impeccable/scripts/impeccable`, `home_bin` block) |
| 3b | Exit 127 has one stated cause | **Real** | `evaluation-gate.md`: "found and fetched no engine". The launcher also exits 127 for an `IMPECCABLE_BIN` that cannot run or that points back to it |
| 3c | Skill roots missing | **Real** | The table has no Grok CLI row and lacks Antigravity's `./.agents/skills` |
| 4 | Dangling link stops the repair | **Real** | `doctor --fix` exits 1 with a raw `ENOENT` for a skill folder that is a dangling link (Claude, Codex) and for a command folder (Codex). `install`, with or without `--force`, fails the same way for a command folder. Antigravity reports the skill as not repaired |
| 5 | `MISMATCH` contradiction | **Already fixed** by `f73c50d` | Two sentences said an attempt is used by a FAIL or a reported failure "and by nothing else". Both now name `MISMATCH`. Left: the list of non-runtime events in *Runtime-failure fallback* omits it. The brief's path `templates/commands/` does not exist; the file is `.claude/commands/akili-execute.md` |
| 6 | `update` wording | **Real** | `docs/cli.md` says `update` skips existing files unless `--force` is given. `runUpdate` always sets `args.force = true`. Three examples run `npx … update`, which only prints guidance |
| 7 | Pending kaizen lessons | **Real** | 76 open items, 70 `pending` and 6 `deferred`: 25 methodology edits (`upstream`), 9 guide, persona or reference edits, 42 digest updates |
| 8 | 4,332 → 4,331 tests | **No test lost, none flaky** | See below |

### Item 8: the exact cause

| Run | Commit | Tests |
|---|---|---|
| `npm test`, clean clone | `4ca0811` | 4,331, all pass |
| `npm test`, clean clone | `1d5c431` | 4,331, all pass |
| Private helper `suite.mjs`, same clone | `1d5c431` | **4,332** |

- The 4,332 was never an `npm test` result. It came from a scratch script of the previous session, which splits four slow files into name-pattern jobs and adds up the totals.
- For `test/antigravity-discovery.test.js` its last job (all tests except `FR-3` and `FR-4`) matches nothing. `node --test` reports a file with no matching test as 1 test. The file has 22 tests and the jobs add up to 7 + 8 + 7 + 1 = 23.
- The names at both commits are the same except for three renames ("claims no gain" → "claims no separate gain").
- Nothing in the repository needs a fix: the script is not in it.

## 4. Proposed Outcome

- A command that AKILI suggests repairs or checks the install the user just ran against.
- The gate gives one answer for one file, however its path is written.
- `doctor --fix`, `install` and `update` survive a dangling link.
- The bridge and `docs/cli.md` say what the launcher and the CLI do.
- The pending lessons are rules, or are closed with a reason.

## 5. Scope

Items 1 to 4, 6 and 7, the leftover of item 5, one regression test or more for each fix, and a CHANGELOG entry.

## 6. Non-Goals

- `akili update --dry-run` still updates the package: found here, reported, not fixed.
- A patch that renames a file onto `tasks.md` (`*** Move to:`) is not scanned: older gap, reported, not fixed.
- Rewriting custom target flags inside hints. The hint names them in words (decision DD-9 of `install-stale-skills`).
- Editing the vendored `impeccable/` folder, or `~/.claude`.

## 7. Affected Users, Systems, And Specs

`bin/akili.js`; `akili-tasks-gate.sh` (projects keep their old copy until they refresh it); `impeccable-bridge`; `/akili-specify`, `/akili-execute`, `judgment-day` and three personas; `docs/`.

## 8. Visual Reference

- Source: None. No UI.

## 9. Bug Diagnosis

### Reproduction and root cause

| # | Reproduce | Root cause (confirmed) |
|---|---|---|
| 1 | In an empty folder: `akili doctor --tool claude --local` | Hints are built from `args.tool` or the tool name and never from `args.local` |
| 2 | Send the hook an `Edit` for `docs/./specs/x/tasks.md` | `fold_path` and `normalize_path` run for Grok only; other hosts match the raw text |
| 3 | Compare the bridge with `impeccable/scripts/impeccable` | The bridge was not updated when the launcher gained its version check and new 127 exits, or when Grok CLI and Antigravity's shared root were added |
| 4 | `ln -s /nowhere ~/.claude/skills/tdd; akili doctor --tool claude --fix` | `existsSync` follows the link and says "absent"; `mkdirSync` then fails because the link is there |
| 6 | Read `runUpdate` | The doc predates the forced reinstall |

### Blast Radius

| Check | Result |
|---|---|
| **Already fixed?** | `git log --all --oneline 0f2051d.. -- bin/akili.js .claude/skills/software-architect/references/akili-tasks-gate.sh .claude/skills/impeccable-bridge docs/cli.md` after `git fetch origin`: no fix for 1 to 4 or 6. Item 5: `f73c50d` |
| **Live path?** | 1 and 4: `main` → `runDoctor`/`runInstall`/`runUpdate` → `doctorTool`/`installTool`, run in a scratch HOME. 2: the script run with real payload shapes. 3 and 6: text that agents and users read |
| **Siblings on the same state** | 1: `runDoctor`, `runInstall`, `runUpdate`. 2: Claude `Edit`/`Write`, Codex `apply_patch`, Cursor. 4: skill folders, command folders, the Claude plugin folder, a dangling root folder. Grok Bot already clears such entries (`clearNonDirectoryEntry`) |
| **Downstream consumers** | `test/tasks-gate.test.js`, `test/install-*.test.js`, `test/antigravity-*.test.js`, `test/impeccable-bridge.test.js`, `test/modern-web-guidance.test.js` (bridge version), `test/trim-commands*.test.js` (line ledger), `test/phase-load.test.js` (sizes), `test/full-loop-perf-round3-handoff.test.js` (judgment-day version) |

Security: item 2 let a task be marked done without a review record. No data is at risk in the others; a dangling link holds no file.

### Fix Strategy

The smallest correction at each root cause, through `/akili-specify` in Bug Mode, with a test that is red before the fix.

## 10. Approach Options

| Option | Result |
|---|---|
| A. One spec, five tasks with no shared file | **Chosen.** The fixes are independent and can run in parallel |
| B. One spec per item | Eight spec folders for small fixes |

## 11. Recommended Approach

Option A. Kaizen items that edit `AGENTS.md`, a skill reference or the digest are applied on a separate local branch cut from `dev`, because the project forbids those edits on a spec branch.

## 12. Risks, Dependencies, And Open Questions

- The gate gets stricter. Every decision it makes today for a path it already recognizes must stay.
- New rule text costs context. It goes into files read on a trigger where that is possible.
- Applies KZ-004 (list every input state with its outcome) to items 1, 2 and 4.

## 13. Success Criteria

Each fix has a test seen red on `0f2051d`; `npm test`, `verify:cli` and `pack:dry-run` pass; no gate, stop or test is weaker.

## 14. Next Step

`/akili-specify bugfix/known-errors-round4` in Bug Mode.
