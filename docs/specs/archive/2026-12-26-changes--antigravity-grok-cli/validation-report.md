# Validation Report — Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/antigravity-grok-cli` |
| Date | 2026-12-26 |
| Validator | Claude Opus 5.6, the Leader of the run; the Implementer ran on Sonnet |
| Range | `6ae9d96..HEAD`, branch `feat/antigravity-grok-cli` |

## 2. Summary

**PASS, with 4 WARN and 0 FAIL.** Ready to archive. The live host checks (W-1) are owed before a release.

## 3. Task Completion

T1 to T10: PASS. Each has the Leader's re-run and a Reviewer PASS on a different model. Seven tasks needed rework; T7 passed on its third and last attempt.

## 4. File Existence

Every path of design §4 exists. `.claude/templates/legacy/**` and `test/fixtures/routing-legacy-2.50/**` are not touched.

## 5. Build Integrity

3,845 of 3,845 tests; `verify:cli`, `pack:dry-run`, `git diff --check`, `install --tool all --dry-run`, `doctor --tool all`, and the CI layout and symlink scripts exit 0. No linter is configured.

## 6. Requirement Coverage

| Requirement | Result |
|---|---|
| FR-1 to FR-5, FR-7 to FR-10 | PASS |
| FR-6 | PASS; `update --tool all` for Grok CLI shown by reading, not by a test |
| FR-11 | PASS; dispatch proved as text only (W-1) |
| NFR-1, NFR-3, NFR-4 | PASS |
| NFR-2 | WARN: macOS with Node 22 only (W-2) |

Evidence per scenario and clause: `test-report.md` §4. `AI Agent: no`, so no eval gate.

## 7. Linting & Code Quality

Advisory only, all recorded in `execution.md`. The ones worth a follow-up:

- Doctor's repair hint omits `--local`. A v2.53 `--local` user who follows it writes to the global folder. The hint is older than this spec, but these users now see it.
- A command folder that is a dangling link still stops `--fix` with `ENOENT`, as in v2.53.0.
- The skill-root table of `impeccable-bridge` lacks Grok CLI and Antigravity's `./.agents/skills`.

## 8. Design Conformance

PASS. The non-goals hold: no folder removed, no host configuration written. Design §7.5 was clarified during T6 and is recorded there. Test and copied lines passed their estimates (2,008 against ~1,300 and 968 against ~330 at T10); those rows have no stop.

| Success criterion of the proposal | Result |
|---|---|
| 1. Four wrappers accepted by agy; Reviewer ≠ Implementer | PASS |
| 2. `grok` install, update and doctor; `grok inspect` lists commands and wrappers | PASS; update by reading |
| 3. Five-host and six-host files; v2.53.0 validator | PASS |
| 4. v2.50 and v2.53 projects upgrade without `--force` | PASS |
| 5. Existing Antigravity installs keep every file, doctor stays green | PASS for global; changed for `--local` (W-3) |
| 6. The four closing commands | PASS |

## 9. Test Evidence Summary

See `test-report.md`.

## 10. Agent Guide / Constitution Impact

No module was created or moved. `AGENTS.md` and `.claude/README.md` were updated in T9. CodeGraph re-index: at archive.

## 11. Remediation

- **W-1 (owner, before a release):** live validation 1 to 5 of `tasks.md` §5. Items 1 to 3 settle three High premises: which models agy's `pro` and `flash` run, whether grok honors a wrapper's `model:`, and the keys of grok's edit payload. A wrong payload key would block grok's edits in projects that have the hook.
- **W-2 (CI):** the four required Windows and Linux legs have not run; nothing was pushed.
- **W-3 (accepted by FR-4 *Existing v2.53 install*):** an old `--local` Antigravity install now shows `MISSING` and exit 1, because agy never read those folders. `akili doctor --tool antigravity --local --fix` repairs it. The CHANGELOG says so.
- **W-4 (spec defect):** `requirements.md` has no `Deployed Surface` row. Classified here as `no`: an npm CLI and prompt texts, with no service, API or worker exposed. The pre-deploy gate does not apply.

## 12. Archive Readiness Recommendation

Archive. Gate: `auto-approved (pre-approved mode)`.
