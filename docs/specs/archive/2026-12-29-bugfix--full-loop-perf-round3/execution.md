# Execution: Full-loop performance, round 3

| Field | Value |
|---|---|
| Base commit | `485be7f` for the rules; `24df0ca` holds the approved spec |
| Models | Leader `opus` (drafted the text); Implementers `sonnet`; Reviewers `opus`; judge A and the validator `sonnet` |
| Mode | T1 to T3 in parallel in one tree: no file is shared |
| Continue gates | auto-approved (pre-approved mode) |

## Evidence re-run (Leader, once for the three tasks, quiet tree)

Full suite: tests 4,291, pass 4,291, fail 0, skipped 0. `npm run verify:cli` exit 0. `npm run pack:dry-run` exit 0. `git diff --check` clean. Protected files (NFR-2) exit 0, unchanged. Sizes: specify 62,288, execute 58,807, policy 7,479. pre-review gate: VERIFIED for each task.

## T1: Validate and archive decide without optional questions

- **Final status:** PASS, 1 attempt, 2026-12-29
- **Files:** the eight of its Scope
- **Reds:** base rule files: 21 of 21 tests red. "Ask whether to commit": 1a red. Nine more mutations, all red
- **Reviewer:** `STATUS: PASS`. 13 mutations: 11 red; the two green ones lose no clause
- **ADVISORY:** (1) no test fixes the row order of the archive table; (2) the older Step 1 bullet on open FAIL findings has no test; (3) kaizen's "another edit of the same target" could name other specs' pending items; (4) the archive *Writable set* does not mention the mandate; (5) the archive page omits that already changed files are named
- **spawns:** Implementer 14 calls, 138,467 tokens, complete; Reviewer 11 calls, 130,903 tokens, complete

## T2: Phases hand over to a cleared session; judges use few calls

- **Final status:** PASS, 1 attempt, 2026-12-29
- **Files:** the nine of its Scope and `test/trim-commands.test.js` (reason extended)
- **Reds:** base rule files: 7 of 9 red (4d and NFR-1 pin base conditions). "never keep sampling" removed: 4b red. Eight more mutations, all red
- **Reviewer:** `STATUS: PASS`. 14 mutations: 13 red
- **ADVISORY:** (1) the adaptation bullet on the two-round ceiling has no test of its own; (2) "after the last task" does not name a last task left `[~]`; (3) order and wording of the `flow.md` rows
- **spawns:** Implementer 17 calls, 129,462 tokens, complete; Reviewer 9 calls, 118,790 tokens, complete

## T3: Short interaction cases and the UI self-check; release note

- **Final status:** PASS, 1 attempt, 2026-12-29
- **Files:** the six of its Scope
- **Reds:** base files: 11 of 11 red. "never `pass`" removed: 6b red. Six more mutations, all red
- **Decision:** the table separator ships as `| --- | --- |`, because `trim-commands.test.js` forbids repeating the command's `|---|---|` line in a Reference. The table is the same
- **Reviewer:** `STATUS: PASS`. 12 mutations: 11 red; the green one adds text
- **ADVISORY:** (1) *Checks of a UI task* does not list the self-check among what is not extra; (2) "with no browser automation" also reads onto the *Clauses* row; (3) no report value for a defect the author cannot fix; (4) under `gated`, `/akili-validate` names no path to *Proportion* for a fix (older gap); (5) the page says "both themes"; (6) no test fixes the number of bullets
- **spawns:** Implementer 20 calls, 141,833 tokens, complete; Reviewer 12 mutations in one script, 125,663 tokens, complete

## Budget totals

| Row | Estimate | Actual |
|---|---|---|
| Tasks | 3 | 3 |
| Authored lines (rules) | 60 | 50 |
| Test lines | 220 | 470 |
| Prose lines | 40 | 34 |
| Review rounds | 3 | 3 |

budget note: test lines ran at twice the estimate, one test per clause over full sentences. Test lines never stop the run.

## V-1: Validation fix batch (F-1 to F-5)

- **Final status:** PASS, 1 attempt, 2026-12-29. Implementer `sonnet`, Reviewer `opus`
- **Files:** archive, validate and execute commands, `kaizen`, `execute-exceptions.md`, `CHANGELOG.md`, `design.md` section 3, the three round-3 test files
- **Reds:** each new phrase removed on a copy turned a named test red
- **Evidence re-run (Leader):** 267 of 267 in the round-3, round-2, trim, gate and context-loading tests; `akili-execute.md` 58,814 bytes
- **Reviewer:** `STATUS: PASS`; 7 mutations, all red
- **ADVISORY:** (1) `design.md` still said APPROVED: corrected; (2) "after the last task closes" only partly settles a halted task; the HALT stop governs

## Final evidence (Leader, archived tree, no agent running)

| Check | Result |
|---|---|
| Full suite | 4,292 of 4,292, 0 failed, 0 skipped, 73 s. The parallel runner printed 4,293: one empty split of `antigravity-discovery` counts as an entry. The four split files match a plain `node --test` run by test name |
| `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` | exit 0 |
| Protected files and `kaizen-log.md` against `485be7f` | no difference |
| Sizes | specify 62,288 of 62,289; execute 58,814 of 58,816; policy 7,479 of 7,500 |
