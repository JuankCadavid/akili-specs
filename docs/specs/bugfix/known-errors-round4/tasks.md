# Tasks: Known errors, round 4

| Field | Value |
|---|---|
| Spec Path | `bugfix/known-errors-round4` |
| Approval Mode | pre-approved (JC, 2026-12-30) |
| Phase 3 gate | auto-approved (pre-approved mode), 2026-12-30 |
| Order | T1 to T4 in parallel: no file is shared. T5 last |
| May close without a Reviewer | none |

**Tests.** `node:test`, header `// @akili-spec bugfix/known-errors-round4`. A CLI test runs `bin/akili.js` in a scratch HOME and a scratch folder; no test may touch the real home or run `akili update` without stub `npm` and `pnpm` first on `PATH`. A test that needs a link is skipped on Windows with a reason. A rules-text test reads the section that owns the rule and holds the condition, the verb and the negation.

**Suite.** The full suite, `verify:cli`, `pack:dry-run` and the installer checks run once, by the Leader, when no agent edits; `phase-load` too, because T3 and T4 both add to the same phases. A task runs its own tests plus the test files that name its files.

**Red run.** Each new test is seen red on the `0f2051d` text or code before the fix, and quoted. Undo a mutation only from a byte copy.

Fields shared by all tasks: **Disqualifier** a test that passes before the fix, unless its name says it pins behavior that must stay; **Review** full; **Skills** `systematic-debugging`.

## T1: Hints and broken links in the CLI

- [ ] **Status:** pending · **Size:** M · **Depends on:** none
- **Requirements:** FR-1, FR-4, FR-6b (help) · **Design:** 3
- **Scope:** `bin/akili.js`, `test/known-errors-round4-cli.test.js`
- **Verification:** own file; `test/install-*.test.js`, `test/antigravity-*.test.js`, `test/retired-skills.test.js`, `test/akili-panel-cli-coverage.test.js`; `git diff --check`
- **Falsifier:** remove ` --local` from the helper → 1a red; skip the link removal in the repair → 4a red; remove the root check → 4e red; drop the root flags of the recovery text → 1a red
- **Consumers:** the listed test files; `docs/cli.md` (T3)

## T2: One path rule in the tasks gate

- [ ] **Status:** pending · **Size:** S · **Depends on:** none
- **Requirements:** FR-2 · **Design:** 4
- **Scope:** `akili-tasks-gate.sh` and `constitution-hooks.md` in `.claude/skills/software-architect/references/`, `docs/commands/akili-constitution.md`, `test/known-errors-round4-gate.test.js`
- **Verification:** own file; `test/tasks-gate.test.js`, `test/antigravity-grok-coverage.test.js`, `test/trim-commands-gaps.test.js`; `git diff --check`
- **Falsifier:** drop the normalized match → each notation test red; replace the raw path by the folded one → the "decision stays" test for `docs/specs/x/../../../src/tasks.md` red; judge only the last header → the two-spec patch test red, in both orders and with either file in a new notation
- **Consumers:** the listed test files

## T3: Bridge, CLI page and CHANGELOG

- [ ] **Status:** pending · **Size:** S · **Depends on:** none
- **Requirements:** FR-3, FR-6 · **Design:** 5.1, 5.3
- **Scope:** `.claude/skills/impeccable-bridge/SKILL.md` and its `references/evaluation-gate.md`, `docs/skills/impeccable-bridge.md`, `docs/cli.md`, `CHANGELOG.md` (*Unreleased* → *Fixed* and *Changed*, for the whole spec), the bridge version pin in `test/modern-web-guidance.test.js`, `test/known-errors-round4-docs.test.js`
- **Verification:** own file; every `test/*.test.js` that names one of the scoped files; `git diff --check`
- **Falsifier:** one inversion per obligation in 5.1 and 5.3, run by one script
- **Consumers:** tests found by `grep -l` on the scoped file names

## T4: The `MISMATCH` list and the pending methodology lessons

- [ ] **Status:** pending · **Size:** M · **Depends on:** none
- **Requirements:** FR-5, FR-7a to 7c, NFR-1, NFR-2 · **Design:** 5.2, 6.1 to 6.6
- **Scope:** `specify-modes.md`, `specify-premise-ledger.md`, `specify-verification.md` and `execute-exceptions.md` (*HALT*) in `.claude/skills/software-architect/references/`; `.claude/commands/akili-specify.md` Step 2.2; the *Runtime-failure fallback* line, the *Spawn budget* line and Step 4 of `.claude/commands/akili-execute.md`, with their ledger reasons in `test/trim-commands.test.js` or `rewrites.json`; `leader.md`, `implementer.md`, `tester.md` in `.claude/templates/`; `.claude/skills/judgment-day/SKILL.md` and its version pin; `docs/commands/akili-execute.md`, `docs/commands/akili-specify.md` (*One run each*); the copies of current sections in `test/fixtures/personas/`; `test/known-errors-round4-lessons.test.js`
- **Verification:** own file; every `test/*.test.js` that names one of the scoped files, with `persona-digests`, `agents-doctor` and `trim-commands*`; `git diff --check`
- **Falsifier:** one inversion or deletion per rule of design 5.2 and 6, run by one script
- **Consumers:** tests found by `grep -l` on the scoped file names

## T5: Apply the other pending kaizen items on a branch from `dev`

- [ ] **Status:** pending · **Size:** S · **Depends on:** T4
- **Requirements:** FR-7d · **Design:** DD-10, 6.7
- **Scope:** branch `kaizen/apply-2026-12-30` in its own worktree, cut from `origin/dev`: `AGENTS.md`, `.claude/skills/finops/references/coverage.md`, `docs/specs/kaizen-log.md`, the status rows in `docs/specs/kaizen/*.md`, the upstream report. Nothing on this branch but the record in `execution.md`
- **Verification:** a script lists no `pending` item without a reason; the digest has ≤ 10 rows; `npm test` on that branch
- **Falsifier:** restore one status row → the script lists it
- **Consumers:** none

## Coverage

| Clause | Task |
|---|---|
| 1a to 1e, 4a to 4e, 6b (help) | T1 |
| 2a to 2e | T2 |
| 3a to 3e, 6a, 6b (page) | T3 |
| 5a, 7a to 7c, NFR-1, NFR-2 | T4 |
| 7d | T5 |
| NFR-3, NFR-4 | every task; Leader for the suite |
