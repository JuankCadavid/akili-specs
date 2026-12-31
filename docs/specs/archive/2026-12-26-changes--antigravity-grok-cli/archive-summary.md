# Archive Summary: Antigravity Wrappers and Discovery, First-Class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/antigravity-grok-cli` |
| Branch | `feat/antigravity-grok-cli`, merged into `dev` by PR #201 (`501dae9`, 2026-12-26) |
| Archived from | `chore/backlog-trial-archive-kaizen` (local only) |
| Range | `6ae9d96..dabf338` |
| Approval Mode | `pre-approved` (routine gates, 2026-12-26) |

## 2. Original Spec Path

`docs/specs/changes/antigravity-grok-cli/`

## 3. Archive Date

2026-12-26

## 4. Final Status

**Delivered and merged into `dev`; not released.** Ten tasks. Validation: PASS with 4 WARN and 0 FAIL. The warnings stay open as follow-ups in section 9.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1, FR-2 | `akili routing` writes four Antigravity wrappers; the Reviewer's tier value differs from the Implementer's |
| FR-3, FR-4 | Commands are installed where Antigravity finds them, `--local` included, and `akili doctor` judges that folder |
| FR-5, FR-6 | `grok` is an install target, part of `--tool all`, `init` and detection |
| FR-7, FR-8 | `grok` is a sixth routing host; registries with five or six hosts are both valid |
| FR-9 | Projects written by v2.50 and v2.53 upgrade without `--force` |
| FR-10 | The tasks gate script reads Grok payloads |
| FR-11 | Commands and docs cover the six hosts |

## 6. Files Changed

91 files outside `docs/specs/`, +4,132 / −373. At T10: 679 authored lines, 2,008 test, 269 prose, 968 copied. Main files: `bin/{akili,routing,model-registry}.js`, `.claude/templates/`, four command files, the docs pages and `CHANGELOG.md`.

## 7. Test Evidence

3,845 of 3,845 tests, 0 skipped (baseline 3,589). No product bug. Accepted gaps: `test-report.md` §7.

## 8. Validation Summary

PASS, 4 WARN, 0 FAIL. The pre-deploy gate does not apply: the validator classified the change as `no` (W-4).

## 9. Accepted Warnings Or Follow-Ups

None of these is resolved by this archive.

| ID | Follow-up | Owner | State at archive |
|---|---|---|---|
| W-1 | Live validation 1 to 5 of `tasks.md` §5: which models agy's `pro` and `flash` run, whether grok honors a wrapper's `model:`, the keys of grok's edit payload, the IDE's workflow folder, and publishing the six-host file | Project owner. Items 1 to 4 before a release, item 5 after it | Open. P-2, P-11, P-12, P-16, P-17 and P-18 stay `UNVERIFIED` |
| W-2 | The four required Windows and Linux CI legs had not run at validation | Project owner | Open, with new evidence: all four report `SUCCESS` on `dabf338` in PR #201 (read 2026-12-26). The owner can close it |
| W-3 | An old `--local` Antigravity install now reads `MISSING` and exits 1, by design (FR-4) | None: accepted | Repair: `akili doctor --tool antigravity --local --fix`. Stated in the CHANGELOG |
| W-4 | `requirements.md` has no `Deployed Surface` row | Project owner | Open. Cause: see the kaizen entry, lesson 1 |

Other follow-ups, each needing its own spec or quick change:

- `akili doctor`'s repair hint omits `--local`, so a `--local` user who follows it writes to the global folder.
- A command folder that is a dangling link stops `doctor --fix` with `ENOENT`, as in v2.53.0.
- The skill-root table of `impeccable-bridge` lacks Grok CLI and Antigravity's `./.agents/skills`.
- The gate script lets `docs/./specs/…` and `docs//specs/…` through for Claude Code, Codex and Cursor (`tasks.md` §7: needs a Bug proposal).
- Duplicate Antigravity skill folders: decide after live validation item 4 (`tasks.md` §7).

CodeGraph: a re-index is recommended (`codegraph index`), since `bin/` changed.

## 10. Historical Notes

The design was escalated after two judgment-day fix rounds and closed by the owner with "Fix and finish" (`judgment.md`). Seven of the ten tasks failed at least one review; T7 passed on its last allowed attempt.

## 11. Diagrams

None.
