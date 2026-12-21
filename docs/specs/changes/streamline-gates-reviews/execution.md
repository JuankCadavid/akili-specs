# Execution Log: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Started | 2026-12-21 |
| Base commit for line counts | `dc045ea` |
| Approval Mode | `pre-approved (JC, 2026-12-21)` |
| Budget (design §12) | 5 tasks · 50 authored lines (stop at 200) · 9 review rounds (stop at 14) · ~250 test and ~35 prose lines, reported only |
| Models | Leader and Reviewer `opus` (T1, T3) · Implementer `sonnet` (T2) |
| Personas | `node bin/akili.js doctor --agents` before the first spawn: all sections `CURRENT`. No Step 8E wrappers in this repository, so workers load the persona file themselves |
| Baseline documents | This repository has no `docs/prd.md`, `docs/trd/trd.md` or `docs/ux-ui/design.md` |

## 2. Task Execution History

### T1 — `akili-propose.md`: pre-approval, hard stops, factual corrections

- **Final status:** PASS on attempt 2 · 2026-12-21
- **Requirements covered:** FR-4 (all scenarios), FR-5 (all clauses)
- **Skills:** `tdd`, `cognitive-doc-design` (as listed)

**Attempt 1** (effort `medium`)

- Files changed: `.claude/commands/akili-propose.md`, `.claude/commands/akili-execute.md` (mandate sentence, two copies), `test/command-contracts.test.js` (`MANDATE`), `test/streamline-gates-reviews.test.js` (new).
- Red run on the unedited text: 15 of 16 new tests failed. Example: `hard-stop list must read exactly as the closed list`. Tests 11 to 14 failed with `expected a line starting …` because their bullet did not exist; its section did. Test 16 (identical copies) passed there, because the three old copies also matched each other; its red is the mutation the task prescribes (below).
- Falsifiers: "publish" removed from the hard-stop bullet → `not ok 5 - FR-4 Hard stop THEN: the closed list names every hard stop, publishing included`. Old sentence restored in one `/akili-execute` copy → `not ok 16 - FR-9 THEN: the mandate sentence is byte-identical in /akili-propose and both /akili-execute copies`.
- Verification: focused 68 pass, 0 fail; `npm test` 3022 pass, 0 fail.
- Evidence re-run (Leader-inline): `VERIFIED`, both falsifiers included.
- Reviewer: `FAIL`, one issue. The hard-stop bullet said "An explicit request naming **one** publishing action … approves **that action only**" beside the example "push this branch and open the PR", which names two actions. Violated FR-4 *Publishing on request*, design §9.1 and DD-5, and the T1 Done line on the publishing scenarios. Remediation: drop the "one" quantifier, pin the new wording and the example.

**Attempt 2** (effort `high`)

- Files changed: `.claude/commands/akili-propose.md` (one phrase), `test/streamline-gates-reviews.test.js` (the *Publishing on request THEN* test).
- Red before the fix: `not ok 8 - FR-4 Publishing on request THEN: a named request approves each action it names and no other`.
- Falsifier: attempt 1 wording restored → test 8 red, only that one.
- Verification: focused 68 pass, 0 fail; `npm test` 3022 pass, 0 fail; `git diff --check` clean.
- Evidence re-run (Leader-inline): `VERIFIED`.
- Reviewer: `PASS`. "All five design §9.1 sites, the mandate sentence in both `/akili-execute` copies, and the `MANDATE` constant match FR-4, FR-5 and FR-9 bullets 1–2 as far as T1 owns them, and the attempt 1 issue is resolved."

**ADVISORY** (recorded, not acted on)

- Risk: the bullet says "An explicit request" and leaves "from the user" implied.
- Reliability: the `/akili-execute` copies of the mandate sentence do not mention the named-request approval, so its Leader may ask again. It fails safe and follows §9.1.
- Readability: "their content is unknown until they fire" fits HALT or a Pivot better than a push or a tag.
- Reliability: the `approvalMode()` test helper returns all of Step 1, not only the *Approval Mode* block.

- **spawns:** Implementer 17 calls, 97301 tokens, ended complete; Reviewer 8 calls, 100580 tokens, ended complete; Implementer 15 calls, 79499 tokens, ended complete; Reviewer 8 calls, 98828 tokens, ended complete
- **Totals vs budget:** tasks 1/5 · authored 7/50 (stop at 200) · review rounds 2/9 (stop at 14) · test 158 · prose 0 · copied 0
- **Gate:** `auto-approved (pre-approved mode)`

### T2 — `akili-execute.md`: tripwire, review round, pivots

- **Final status:** PASS on attempt 2 · 2026-12-21
- **Requirements covered:** FR-2 (all scenarios), FR-3 (both), FR-6, FR-1 *Unclear file* second AND
- **Skills:** `tdd`, `cognitive-doc-design` (as listed)

**Attempt 1** (effort `high`: this is the central rule of the spec)

- Files changed: `.claude/commands/akili-execute.md`, `test/streamline-gates-reviews.test.js`.
- Red run on the unedited text: 23 of the 27 new tests failed. Example: `expected a nested line "  - **Formula.**" under the Budget Tripwire bullet`. The other four guard sentences that must survive, so they pass on the old text. Each goes red under a mutation run by the Leader: never-`auto-approved` sentence deleted → test 17; "adds no round" → "adds a round" → test 33; "never auto-passed" → "auto-pass" → test 35; "two-direction sweep" → "sweep" → test 42.
- Falsifiers: line floor 150 → 100 → `not ok 20`, `200 lines: the text stops at 350, the thresholds stop at 301`. "one attempt" → "one verdict" → `not ok 30`. Stale-task sentence deleted → `not ok 41`.
- Verification: focused 95 pass, 0 fail; `npm test` 3049 pass, 0 fail. The Implementer's report says "28 new tests"; the count is 27 (3022 → 3049).
- Evidence re-run (Leader-inline): `VERIFIED`.
- Reviewer: `FAIL`, one issue. *Measure* counted lines with `git diff --numstat <base>` only, which omits untracked files. The comparison runs before the task's commit, so a new file counted as 0 at its own gate: estimate 600, running total 500, a new 450-line file, and the run would continue at a real total of 950. Violated FR-2 ("at every task's finalize", *Scope explosion*). Remediation: count new untracked files, assert it, and record the same clarification in design §9.2.

**Attempt 2** (effort `xhigh`)

- Files changed: `.claude/commands/akili-execute.md` (*Measure*), `test/streamline-gates-reviews.test.js` (*Measure* test).
- Git fact shown in a throwaway repository: a 450-line untracked file is absent from `git diff --numstat <base>`.
- Red before the fix: the *Measure* test, on `/plus every line of the task's new untracked files \(`wc -l`\)/`. Falsifier: clause deleted → `not ok 28`, only that one.
- Verification: focused 95 pass, 0 fail; `npm test` 3049 pass, 0 fail; `git diff --check` clean.
- Evidence re-run (Leader-inline): `VERIFIED`.
- Reviewer: `PASS`. "The attempt 1 issue is resolved, and every obligation of FR-2, FR-3, FR-6 and FR-1 *Unclear file* (second AND) is present in the shipped text."

**P-12 outcome.** Both Reviewers worked the two held-out cases from the shipped text and got the expected stops: 300 lines → 451 (450 continues), 6 rounds → 10 (9 continues). No table or script is needed.

**Decisions made**

- Execute-time spec edit: `design.md` §9.2 *Nested lines*, *Measure* row, 2026-12-21. Added the task's new untracked files (`wc -l`). Reason: the attempt 1 finding. It adds to the row and changes no requirement; the attempt 2 Reviewer checked it by name. Sweep: `grep -rn numstat` over the spec folder → the edited row and the clause-walk row, which stays true. Carried into the T3 Reviewer brief.

**ADVISORY** (recorded, not acted on)

- *Measure* counts "the task's" untracked files. That is right when each task commits at finalize; if earlier PASSed work stays uncommitted, its untracked files would drop out of the total.
- *Formula* opens with "Each signal", but the task signal has no factor or floor; the next sentence states it correctly.
- *Measure* says test rows never stop the run, while *Older budgets* counts test lines toward a stop.
- *Precedence* does not say whether a user-set number stops on reaching it or on passing it.
- *Execution Log Format* does not list `<base>`, the running totals or `budget note:`.

- **spawns:** Implementer 22 calls, 129903 tokens, ended complete; Reviewer 10 calls, 119776 tokens, ended complete; Implementer 21 calls, 101245 tokens, ended complete; Reviewer 10 calls, 117883 tokens, ended complete
- **Totals vs budget:** tasks 2/5 · authored 18/50 (stop at 200) · review rounds 4/9 (stop at 14) · test 423/~250 · prose 0/~35 · copied 0
- budget note: test 423 vs ~250 — one assertion per THEN, AND and BUT clause, plus the parser that computes the worked examples. Reported row; it never stops the run
- **Gate:** `auto-approved (pre-approved mode)`

### T3 — `akili-specify.md`: budget rows, clause walk, Disqualifier

- **Final status:** PASS on attempt 1 · 2026-12-21
- **Requirements covered:** FR-1 (all scenarios), FR-7 *Writing the task* THEN, FR-8 (all clauses), FR-9 Step 3.3 clause
- **Skills:** `tdd`, `cognitive-doc-design` (as listed)

**Attempt 1** (effort `high`: eight sites in one rules file)

- Files changed: `.claude/commands/akili-specify.md`, `test/streamline-gates-reviews.test.js`.
- Red run on the unedited text: 23 of the 25 new tests failed. Example: `expected Step 2.2 to carry a **Clause walk.** guideline`. The other two guard sentences that must survive (Video multiplier, the Step 3.2 no-pass clause); the Implementer showed each red under a mutation. Its report says "23 new tests"; the count is 25 (3049 → 3074).
- Falsifiers: clause walk moved to the checklist only → tests 46, 47, 48, 49 and 51 red. "never" deleted from the reported-rows sentence → `not ok 54`. "whole" deleted from the Disqualifier sentence → `not ok 65`.
- Verification: `command-contracts`, `streamline-gates-reviews` and `tasks-gate` 133 pass, 0 fail; `npm test` 3074 pass, 0 fail; `git diff --check` clean.
- Evidence re-run (Leader-inline): `VERIFIED`, three falsifiers included.
- Reviewer: `PASS`. "Every owned clause of FR-1, FR-7 (*Writing the task*, THEN), FR-8 and FR-9 (Step 3.3) is in `.claude/commands/akili-specify.md`, in the section design §9.3 names. No remaining sentence there says that any excess stops the run." It checked the amended *Measure* row by name: no contradiction.

**ADVISORY** (recorded, not acted on)

- "Then compare the three numbers to the declared depth:" now leads into the line-class table; the table it refers to comes four paragraphs later.
- Step 2.4 records a planned copied file's source beside the budget row, while `/akili-execute` wants it in the task's entry.
- The clause walk does not say what to do with a row that implements no requirement clause.
- No test pins "record it beside the row for a planned file". One test title cites DD-10 where DD-6 is the decision.

- **spawns:** Implementer 35 calls, 156450 tokens, ended complete; Reviewer 10 calls, 140610 tokens, ended complete
- **Totals vs budget:** tasks 3/5 · authored 41/50 (stop at 200) · review rounds 5/9 (stop at 14) · test 627/~250 · prose 0/~35 · copied 0
- budget note: test 627 vs ~250 — same cause as T2, one assertion per clause. Reported row; it never stops the run
- **Gate:** `auto-approved (pre-approved mode)`

### T4 — Personas and the `task.md` template line

- **Final status:** PASS on attempt 1 · 2026-12-21
- **Requirements covered:** FR-7 *Writing the task* AND, FR-7 *Reviewing the task* (all clauses), FR-9 coordinator and `.agents/` clauses, NFR-3
- **Skills:** `tdd` (as listed)

**Attempt 1** (effort `medium`)

- Files changed: `.claude/templates/reviewer.md`, `.claude/templates/leader.md`, `.claude/commands/akili-constitution.md`, `test/streamline-gates-reviews.test.js`. Local only, gitignored: `.agents/reviewer.md`, `.agents/leader.md`.
- Red run on the unedited text: 6 of the 7 new tests failed (69, 70, 71, 73, 74, 75), each on wording absent from its located bullet. Test 72 guards the existing `[advisory-grade]` bullet; "can never FAIL" → "can FAIL" turns it red. The Implementer's report says "8 tests"; the count is 7 (3074 → 3081).
- Falsifier: "even when the Disqualifier is narrower" deleted → `not ok 69`, only that one.
- `doctor --agents` on the pre-edit personas: `OUTDATED delegation (matched 2.30.0)`, `OUTDATED audit-checklist (matched 2.48.0)`. After `doctor --agents --fix --allow-branch`: "No persona drift blocking CI". The Leader reproduced both states.
- NFR-3: `digests.json` diff empty; no `since=` line in the diff; `git status --short` has no `.agents/` line.
- Verification: focused files plus `persona-digests`, `agents-doctor`, `agents-doctor-io` and `registry-drift` 203 pass, 0 fail; `npm test` 3081 pass, 0 fail; `git diff --check` clean.
- Evidence re-run (Leader-inline): `VERIFIED`.
- Reviewer: `PASS`. "All three edits state every FR-7 and FR-9 clause assigned to T4, each at its designed site, and `digests.json`, the `since=` markers and git's view of `.agents/` are unchanged."

**ADVISORY** (recorded, not acted on)

- The sentence added to the `leader.md` *Width* bullet is one long line in a hard-wrapped block.
- The `reviewer.md` rule says "a requirement the task covers"; the two writing-side rules say "a requirement or NFR".

- **spawns:** Implementer 13 calls, 94867 tokens, ended complete; Reviewer 4 calls, 92175 tokens, ended complete
- **Totals vs budget:** tasks 4/5 · authored 44/50 (stop at 200) · review rounds 6/9 (stop at 14) · test 675/~250 · prose 0/~35 · copied 0
- budget note: test 675 vs ~250 — same cause as T2. Reported row; it never stops the run
- **Gate:** `auto-approved (pre-approved mode)`
