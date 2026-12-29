# Tasks: Trim the context that each phase loads

| Field | Value |
|---|---|
| Spec Path | `changes/trim-loop-context` |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Phase 3 gate | auto-approved (pre-approved mode), 2026-12-29 |
| Order | T1 to T5 in parallel (no shared file), then T6, then T7 |
| Estimate | 900 authored, 450 test, 80 prose lines, about 1,200 copied |
| May close without a Reviewer | none: every task edits rules that other agents execute (override a) |

**Rules for every task.** Follow `design.md` section 3. Write `ledger/<task>.json` and keep `node docs/specs/changes/trim-loop-context/tools/line-ledger.js 6cad331 <ledger>` at 0 problems. Update an existing test only to follow a moved or reworded rule, with the same obligation; name each such test in the report. Files that two tasks need are given to one owner below.

**Verification of T1 to T6.** The ledger check; the existing tests that name the task's files; `git diff --check`; the byte counts against `design.md` section 2; the list of default sentences checked (rule 7).
**Falsifier.** On a copy, remove one obligation line of a changed file: the ledger check must report it.
**Red run.** predicted — greenfield artifact (observed in the task). **Disqualifier.** A row whose `now` text does not carry the obligation of its line, although the script accepts it: the Reviewer reads every row. **Consumers.** Tests found by `grep -l` on the file names; agents of every host. **Review.** full. **Skills.** `cognitive-doc-design`.

| Task | Status | Scope (only owner of these files) | Requirements |
|---|---|---|---|
| T1 Constitution | [x] | `akili-constitution.md`; new `constitution-routing.md`, `constitution-hooks.md`, `akili-tasks-gate.sh`; `.gitattributes`; `test/tasks-gate.test.js` and other tests of the constitution | FR-2, 2c, FR-3, FR-4 |
| T2 Specify | [x] | `akili-specify.md`, `specify-modes.md`, `specify-premise-ledger.md`, `specify-verification.md`; tests of these; `ledger/T2-rewrites.json` for T6 | FR-2, 2b, FR-3, FR-4 |
| T3 Execute and Leader | [x] | `akili-execute.md`, `execute-exceptions.md`, `execute-hosts.md`, `context-loading.md`, `leader.md`, new `leader-dispatch.md`; tests of these; `ledger/T3-rewrites.json` for T6 | FR-2, 2b, FR-3, FR-4 |
| T4 Bridge, validate, archive, kaizen | [x] | `impeccable-bridge/SKILL.md`, `design-routing.md`, new `bridge-exceptions.md`; `akili-validate.md`; `akili-archive.md`; `kaizen/SKILL.md`, new `apply-mode.md`; tests of these | FR-2, FR-3, FR-4 |
| T5 Personas and FR-5 | [x] | `implementer.md`, `reviewer.md`; `akili-test.md`, `akili-resume.md`, `akili-audit.md`; their tests; new `test/pre-approved-side-commands.test.js` | FR-2, FR-3, FR-4, FR-5 |
| T6 Measurement and shared tests | [x] | `scripts/phase-load.js`, `test/phase-load.test.js`, `test/trim-commands*.test.js` with their JSON fixture, `SKILL_FILE_EXPECTED` in `test/install-cursor.test.js`, a test that every reference path and section named in the rules exists | FR-1, FR-2d, NFR-2 |
| T7 Docs | [x] | `docs/` pages of the changed commands and skills, `docs/cli.md` if needed, `AGENTS.md` where it names moved parts, `CHANGELOG.md` with the before and after table | NFR-3 |

During T1 to T5, `test/trim-commands*.test.js` and `test/install-cursor.test.js` may be red for a reason that T6 owns. The report names each one. Nothing is committed for T2 and T3 until T6 is green.

NFR-1 is checked by the Leader: `git diff --exit-code 6cad331 -- .claude/skills/impeccable .claude/skills/software-architect/references/size-routing.md .claude/skills/software-architect/references/pre-deploy-gate.md docs/specs/kaizen-log.md`.
