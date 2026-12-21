# Tasks: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Budget (design §12) | 5 tasks · 50 authored lines (stop at 200) · 9 review rounds (stop at 14) · ~250 test and ~35 prose lines, reported only |
| PR strategy | One PR, ~335 added lines. Opening it is JC's action; this run stays local |
| `skip-eligible` tasks | none: every task edits rules text or the claims about it |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-21 |

## 2. Order

```text
T1 propose + mandate sentence → T2 execute → T3 specify → T4 personas + template line → T5 docs, sweep, full gate
```

Serial: T1 to T5 all append to one test file, and later tasks cite rules that earlier ones define.

## 3. Shared conventions

- Commit prefix `[SPEC:changes/streamline-gates-reviews]`. Local commits only.
- New tests go in `test/streamline-gates-reviews.test.js`. Like `test/command-contracts.test.js`, it locates the section or bullet first, reads a root that an environment variable can redirect to a scratch copy, and normalizes CRLF. No test reads `docs/specs/`.
- Tests are written first and seen failing on the unedited text. The failing assertion is quoted in `execution.md`.
- Each task runs its focused files, then the full suite, before review.
- Cite rules by name, never by line number (KZ-005).
- Read-only checks and scratch copies stay in this worktree or the session scratchpad. No test or check runs `akili update`.

## 4. Tasks

### T1 — `akili-propose.md`: pre-approval, hard stops, factual corrections

- **Status:** [x] · **Size:** S · **Depends on:** none
- **Requirements:** FR-4 (all scenarios); FR-5 (all clauses)
- **Design:** §9.1; DD-4, DD-5; P-4, P-5, P-10
- **Scope:** the five §9.1 sites in `.claude/commands/akili-propose.md`; the mandate sentence in both copies in `.claude/commands/akili-execute.md`; the `MANDATE` constant in `test/command-contracts.test.js`; new tests.
- **Verification:** `node --test test/command-contracts.test.js test/streamline-gates-reviews.test.js`, then `npm test`.
- **Falsifier:** in a scratch copy, remove "publish" from the hard-stop bullet → its test goes red. Restore the old sentence in one `akili-execute.md` copy → the identical-copy test goes red.
- **Red run:** observed at `49f18be`: `grep -c -F` in `akili-propose.md` → `mid-run` 0, `publish` 0, so both assertions fail on the current text.
- **Disqualifier:** a red caused by a missing file, section or syntax error; a test that finds the phrase anywhere in the file instead of in *Approval Mode*.
- **Consumers:** `test/command-contracts.test.js:63-122`; `docs/flow.md:494` (T5); `.claude/commands/akili-seo.md:107` (reads "routine pre-approval", stays true); design P-6 lists the files that read this command.
- **Review:** `full`. Defines what an unattended run may do.
- **Done:** both scenarios on publishing can be followed without conflict; every FR-4 and FR-5 clause has an assertion; both falsifiers seen red and quoted.
- **Skills:** `tdd`, `cognitive-doc-design`

### T2 — `akili-execute.md`: tripwire, review round, pivots

- **Status:** [x] · **Size:** M · **Depends on:** T1
- **Requirements:** FR-2 (all scenarios); FR-3 (both); FR-6; FR-1 *Unclear file*, second AND (files that appear during the run)
- **Design:** §9.2 with its nested-lines table; DD-1, DD-3, DD-6, DD-9; P-1, P-2, P-3, P-12
- **Scope:** §2.4 *Budget Tripwire* and *Pivot Detection*; Step 5 *Approval Mode*; *Pivot Protocol* step 3; new tests, including one that parses the factor and both floors from the shipped text and computes every worked example from them.
- **Verification:** as T1. The Reviewer also works two cases the text does not cite: 300 lines and 6 rounds (expected stops: 451 and 10).
- **Falsifier:** in a scratch copy, change the line floor from 150 to 100 → the example test goes red. Change "one attempt" to "one verdict" → the round test goes red. Delete the stale-task sentence → its test goes red.
- **Red run:** observed at `49f18be`: `grep -c -F` in `akili-execute.md` → `1.5×` 0, `One review round` 0, `every closed` 0.
- **Disqualifier:** an example test that hard-codes the expected stop and does not parse the thresholds; a Reviewer reading that works only the examples in the text.
- **Consumers:** `akili-execute.md:251,263,396` ("adds no round") and `:364` (`/goal` condition) are re-read and stay true; `test/command-contracts.test.js:110-122` reads the bullet's first line; `leader.md:193`; `docs/flow.md:494,506`.
- **Review:** `full`. The central rule of this spec.
- **Done:** FR-2, FR-3 and FR-6 clauses each have an assertion; P-12 outcome recorded; the first line of the bullet keeps the mandate sentence.
- **Skills:** `tdd`, `cognitive-doc-design`

### T3 — `akili-specify.md`: budget rows, clause walk, Disqualifier

- **Status:** [x] · **Size:** M · **Depends on:** T2
- **Requirements:** FR-1 (all scenarios); FR-7 *Writing the task*, THEN; FR-8 (all clauses); FR-9 Step 3.3 clause
- **Design:** §9.3; DD-2, DD-6, DD-10
- **Scope:** the §9.3 sites in `.claude/commands/akili-specify.md`; new tests.
- **Verification:** as T1.
- **Falsifier:** in a scratch copy, move the clause-walk text to the Verification Checklist only → its test goes red, because it must sit in Step 2.2. Delete "never" from the sentence on the three reported rows → its test goes red.
- **Red run:** observed at `49f18be`: `grep -c -F` in `akili-specify.md` → `wc -l` 0, `Clause walk` 0, `whole failing condition` 0.
- **Disqualifier:** a test that passes on the checklist copy alone; a red from a renamed section.
- **Consumers:** `test/command-contracts.test.js:306` (Step 2.4) and `:334-343` (Approval Mode, Step 2.5); `test/tasks-gate.test.js`; `.claude/skills/verification-anti-patterns/SKILL.md:85,91` (its description of Step 2.4 stays true).
- **Review:** `full`. Eight sites in one file.
- **Done:** no remaining sentence in the file says that any excess stops the run; every owned clause has an assertion; falsifiers quoted.
- **Skills:** `tdd`, `cognitive-doc-design`

### T4 — Personas and the `task.md` template line

- **Status:** [x] · **Size:** S · **Depends on:** T3
- **Requirements:** FR-7 *Writing the task*, AND (template); FR-7 *Reviewing the task* (all clauses); FR-9 coordinator clause and `.agents/` clause; NFR-3
- **Design:** §9.4; DD-8; P-7, P-8, P-9, P-14
- **Scope:** `reviewer.md` *Requirement Conformance*; one clause in `leader.md` *Width* bullet; the `task.md` item in `akili-constitution.md`; new tests; local refresh of `.agents/`. Three files, one site each, so one Reviewer can read them whole.
- **Verification:** as T1, plus `node bin/akili.js doctor --agents` before and after `node bin/akili.js doctor --agents --fix --allow-branch`, and `git status --short` with no `.agents/` line.
- **Falsifier:** in a scratch copy, delete "even when the Disqualifier is narrower" from `reviewer.md` → its test goes red. Before the refresh, `doctor --agents` must report the edited sections as not current.
- **Red run:** observed at `49f18be`: `grep -c -F` → `own failing condition` in `reviewer.md` 0; `whole failing condition` in `akili-constitution.md` 0.
- **Disqualifier:** a `doctor` run that reads current before the refresh, which would mean it compares the wrong copy.
- **Consumers:** `test/persona-digests.test.js`, `test/agents-doctor.test.js`, `test/agents-doctor-io.test.js`, `test/registry-drift.test.js`, and the files that read `leader.md` (`grep -rln "leader\.md" test/*.js`). `digests.json` and `since=` are not touched.
- **Review:** `full`. Changes when a Reviewer fails a task.
- **Done:** the `[advisory-grade]` limit still reads correctly beside the new rule; `doctor --agents` clean; nothing under `.agents/` staged.
- **Skills:** `tdd`

### T5 — Docs, CHANGELOG, sweep and full gate

- **Status:** [x] · **Size:** S · **Depends on:** T4
- **Requirements:** FR-9 (single definition, no surviving old rule, docs in step); NFR-1, NFR-2, NFR-4
- **Design:** §9.5; DD-8; P-2, P-11
- **Scope:** `docs/commands/akili-propose.md`, `akili-specify.md`, `akili-execute.md`; `docs/flow.md` precondition 2 and the coordinator merge row; `CHANGELOG.md` `Unreleased`; new tests for the docs. Sweep `.claude/`, `docs/` (except `docs/specs/`), `AGENTS.md` and `README.md` for: `tripwire`, `budget`, `overrun`, `exceed`, `up-front`, `expected LOC`, `Estimated LOC`, `merge`, and read every hit about these rules.
- **Verification:** `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`; the sweep's commands and each hit's disposition in `execution.md`.
- **Falsifier:** in a scratch copy, restore "exceeds it, **stop and escalate**" as the only condition in the tripwire bullet → the no-surviving-rule test goes red.
- **Red run:** observed at `49f18be`: `tripwire` in `docs/commands/akili-execute.md` 0; `Approval Mode` in `docs/commands/akili-propose.md` 0.
- **Disqualifier:** a sweep reported as clean with no hit list; a CHANGELOG claim about the set of files or rules with no command behind it (KZ-002); a test on `CHANGELOG.md` that breaks at the release cut (it reads the newest section that states the value).
- **Consumers:** tests that read `docs/flow.md` and `CHANGELOG.md` (found by grep before the edit and listed in the entry).
- **Review:** `checklist`. Descriptive text, but every claim is checked against the shipped rule.
- **Done:** all four commands pass with output quoted; every doc sentence matches its rule; running totals compared with the budget.
- **Skills:** `cognitive-doc-design`

## 5. Coverage

| Clause | Task |
|---|---|
| FR-1 *Copied files* THEN, BUT · *Tests and prose* THEN, AND IT MUST, AND · *Unclear file* THEN, AND (planned files) | T3 |
| FR-1 *Unclear file* AND (files that appear during the run) | T2 |
| FR-2 *Small overrun* THEN, AND, AND, BUT · *Scope explosion* THEN, AND IT MUST, AND · *Small estimate* THEN, AND · *Budget changes* THEN and its three ANDs, BUT | T2 |
| FR-3 both scenarios | T2 |
| FR-4 *Mid-run* THEN, BUT, AND IT MUST · *Hard stop* THEN, AND · *Publishing* THEN, BUT | T1 |
| FR-5 THEN, BUT, AND IT MUST, AND | T1 |
| FR-6 THEN, AND, BUT, and the spec-tension case | T2 |
| FR-7 *Writing* THEN | T3 |
| FR-7 *Writing* AND · *Reviewing* THEN, BUT, AND | T4 |
| FR-8 THEN, AND, AND, BUT | T3 |
| FR-9 single definition, no old rule, docs | T5 |
| FR-9 coordinator clause, `.agents/` | T4 |
| FR-9 Step 3.3 clause | T3 |
| NFR-1, NFR-4 | T5, checked at every task |
| NFR-2 | T1 to T5 |
| NFR-3 | T4; confirmed by `git diff --stat` at T5 |
