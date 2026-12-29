# Tasks: Full-loop performance, round 3

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round3` |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Phase 3 gate | auto-approved (pre-approved mode), 2026-12-29 |
| Order | T1, T2 and T3 in parallel: no file is shared |
| Estimate | 60 authored, 220 test and 40 prose lines; one PR |
| May close without a Reviewer | none: every task edits rules that other agents execute (override a) |

**Text.** Ship the text of `design.md` section 3 as written, without the `> ` quote marks.

**Tests.** `node:test`, header `// @akili-spec bugfix/full-loop-perf-round3`, one test per clause. Each reads the one line, row or section that owns the rule, never the whole file, and asserts the whole rule with its negations and exceptions, so that a cut, moved or inverted sentence turns it red. Reuse the helpers' shape of `test/full-loop-perf-round2.test.js`.

**Suite.** The full suite, `npm run verify:cli` and `npm run pack:dry-run` run once, by the Leader, when the three tasks are in the tree and no agent is editing. A task runs its own test file plus the existing tests that name its files.

**What the tests cannot prove.** That an agent follows the text or that the loop is cheaper. Only JC's rerun shows that.

Fields shared by all tasks: **Red run** predicted — greenfield artifact (observed in the task); **Disqualifier** a clause test that passes on the base text (`485be7f`), except one that pins base wording and says so in its name; **Review** full; **Skills** none.

## T1: Validate and archive decide without optional questions

- [x] **Status:** done, attempt 1 · **Size:** S · **Depends on:** none
- **Requirements:** FR-1, FR-2, and FR-3 for `/akili-validate` · **Design:** 3.1, 3.2, 3.3, 3.4 (validate)
- **Scope:** `.claude/commands/akili-validate.md`, `.claude/commands/akili-archive.md`, `.claude/skills/kaizen/SKILL.md`, `docs/commands/akili-validate.md`, `docs/commands/akili-archive.md`, `docs/skills/kaizen.md`, the *Kaizen Loop* bullet of `AGENTS.md`, `test/full-loop-perf-round3-decisions.test.js`
- **Verification:** `node --test test/full-loop-perf-round3-decisions.test.js` plus each `test/*.test.js` that names one of the scoped files; `git diff --check`
- **Falsifier:** with the base files restored, every test for new text fails. With "Never ask whether to commit" changed to "Ask whether to commit", the 1a test fails
- **Consumers:** tests found by `grep -l` on the scoped file names

## T2: Phases hand over to a cleared session; judges use few calls

- [x] **Status:** done, attempt 1 · **Size:** S · **Depends on:** none
- **Requirements:** FR-3 (other commands), FR-4, NFR-1 · **Design:** 3.4 (constitution, propose), 3.5, 3.6
- **Scope:** `.claude/commands/akili-constitution.md`, `.claude/commands/akili-propose.md`, `.claude/commands/akili-execute.md`, `.claude/skills/judgment-day/SKILL.md`, `docs/commands/akili-constitution.md`, `docs/commands/akili-propose.md`, `docs/skills/judgment-day.md`, *Context Discipline* of `docs/flow.md`, `test/full-loop-perf-round3-handoff.test.js`; the recorded reason in `test/trim-commands.test.js` when the closed list needs it
- **Verification:** as T1 with its own file; `wc -c .claude/commands/akili-execute.md` ≤ 58,816
- **Falsifier:** with the base files restored, every test for new text fails. With "never keep sampling" removed, the 4b test fails
- **Consumers:** as T1

## T3: Short interaction cases and the UI self-check; release note

- [x] **Status:** done, attempt 1 · **Size:** S · **Depends on:** none
- **Requirements:** FR-5, FR-6, NFR-3 · **Design:** 3.7, 3.8, 3.9
- **Scope:** `specify-verification.md` and `execute-exceptions.md` in `.claude/skills/software-architect/references/`, `docs/commands/akili-specify.md`, `docs/commands/akili-execute.md` (the self-check, and the handoff after the last task), one `CHANGELOG.md` entry under *Unreleased* → *Performance* for the whole spec, `test/full-loop-perf-round3-ui.test.js`
- **Verification:** as T1 with its own file
- **Falsifier:** with the base files restored, every test for new text fails. With "never `pass`" removed, the 6b test fails
- **Consumers:** as T1

## Coverage

| Clause | Task |
|---|---|
| 1a to 1e, 2a to 2g | T1 |
| 3a | T1 (validate), T2 (constitution, propose, execute) |
| 3b, 4a to 4d | T2; 3b for validate in T1 |
| 5a, 5b, 6a to 6e | T3 |
| NFR-1 | T2; Leader for the other two files |
| NFR-2 | Leader: `git diff --exit-code 485be7f -- .claude/skills/impeccable .claude/templates .claude/skills/software-architect/references/size-routing.md .claude/skills/software-architect/references/pre-deploy-gate.md` |
| NFR-3 | T1 and T2 (docs), T3 (docs, CHANGELOG) |
