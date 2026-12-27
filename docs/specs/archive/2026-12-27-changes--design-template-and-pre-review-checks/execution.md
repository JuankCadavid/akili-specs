# Execution: Overlapping-Message Rule And Pre-Review Check Gate

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)` |
| Base commit | `64bce1d` (before the first task) |
| Personas | `.agents/` copied from the main checkout and fixed with `akili doctor --agents --fix --allow-branch` before the first spawn |
| Models | Implementer `sonnet`, Reviewer `opus`, no Step 8E wrappers (persona prompts) |

## Task Execution History

### T1: `/akili-specify` — the overlap rule and its checks

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 1 |
| Requirements | FR-1 (all but the template half, T3), FR-2, NFR-1 to NFR-3 |

- **Files:** `.claude/commands/akili-specify.md` (+3), `test/pre-review-gate.test.js` (new, 76 lines)
- **Red run**, tests before the edit: 20 of 20 fail, `error: expected one line starting: - **Overlapping results in one message area.**`
- **Implementer verification:** focused 20 pass; full suite 3868 pass (2216 + 1652), 0 fail; `git diff --check` clean
- **Evidence re-run (Leader, inline):** VERIFIED, same counts
- **Falsifiers**, run by the Implementer and again by the Leader: Step 2.2 bullet deleted, 9 fail; Step 3.2 bullet deleted, 10 fail; file restored
- **Reviewer:** PASS. "Every FR-1 and FR-2 clause that T1 owns is in the shipped text and has a test scoped to its line."
- **ADVISORY:** (Reliability) the text does not say who owns the checks when a later task adds a second source to an area; T5 may note how a reader resolves it. (Readability) the definition of a message area has no test.
- spawns: implementer 10 calls, 102882 tokens, ended complete; reviewer 8 calls, 104838 tokens, ended complete
- **Budget:** tasks 1 of 5; authored 3 of 50; test 76 of 230; prose 0 of 35; review rounds 1 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

### T2: `/akili-execute` — the pre-review gate

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 1 |
| Requirements | FR-3, FR-4, NFR-1 to NFR-3 |

- **Files:** `.claude/commands/akili-execute.md` (seven sites), `test/pre-review-gate.test.js` (extended, now 145 lines)
- **Red run**, tests before the edit: 24 of 45 fail, for example `FR-3 runs on: every completion report, never a checkpoint` with `error: 'missing: **Pre-review gate.** .. **Checkpoint report.**'`
- **Implementer verification:** three focused files 156 pass; full suite 3894 pass (2216 + 1678), 0 fail; `git diff --check` clean
- pre-review gate: VERIFIED
- **Evidence re-run (Leader, inline):** same counts. The *Review intensity*, *Overrides* and evidence re-run blocks are identical to `c068e41`
- **Falsifiers**, run by the Implementer and again by the Leader: gate block deleted, 17 fail; rows 2 and 4 swapped, 1 fails (`rows are in order and the first match decides`); "manual step" removed from rows 2 and 6, 2 fail; file restored each time
- **continuations:** 1 (branch order of the loop). The Leader found before the review that the loop tested the owed item before `MISMATCH`, against the outcome table. The new order test was red on the old order: `error: 'order: 477,150,313,516,671'`
- **Reviewer:** PASS. "Every FR-3 clause and all six outcome rows are in the shipped text, term by term and in order."
- **Issue encountered:** the Leader launched the Reviewer in the same step as the second re-run, so it did not wait for the result, and a falsifier changed the audited file for a few seconds. The Reviewer was told, read the settled file again, and based its verdict only on that reading. Later tasks launch the Reviewer after the re-run has returned.
- **ADVISORY:** (Readability) the sentence that opens Step 2 does not list the `NOT GREEN` exit, nor the older blocker exit; the loop comment "re-run always" sits beside row 1's "no re-run is needed"; step 2 says "until the gate is green", while row 5 has nothing to be green. (Reliability) the FR-4 test pins the structure of the unchanged blocks, not their wording.
- spawns: implementer 14 calls, 119294 tokens, ended complete; reviewer 16 calls, 139081 tokens, ended complete
- **Budget:** tasks 2 of 5; authored 42 of 50; test 145 of 230; prose 0 of 35; review rounds 2 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

### T3: design template and documentation pages

| Field | Value |
|---|---|
| Final status | PASS, after a HALT and a user-authorized 4th attempt |
| Date | 2026-12-27 |
| Attempts | 4 (3, then 1 authorized by the user) |
| Requirements | FR-1, FR-2, FR-3, FR-5, NFR-2, NFR-3 |

- **Files:** `.claude/commands/akili-constitution.md`, `docs/commands/akili-constitution.md`, `docs/commands/akili-specify.md`, `docs/commands/akili-execute.md`, `docs/flow.md`, `test/pre-review-gate.test.js`
- **Attempt 1:** pre-review gate: VERIFIED (3900 pass, 0 fail). Reviewer FAIL, 2 issues: the rework line in `docs/flow.md` ignored a FAIL with no Reviewer; both `MISMATCH` sentences omitted the valid-run condition.
- **Attempt 2:** pre-review gate: VERIFIED (3907 pass, 0 fail). Reviewer FAIL, 1 issue: with "the first case that matches decides", a red check whose `Disqualifier` holds still reached `MISMATCH` on both pages.
  - Spoiled run, recorded and run again: the Leader's first re-run had 1 failure of 3907 in `test/install-grokbot-edge.test.js`, where `doctor` reported `playwright-cli` as found in one call and not found in the other. Probable cause, not proven: the probe's 5-second limit (`bin/akili.js:2324`) under a load average of 25 to 35; the tool answers in 0.2 s when run alone. T3 touches neither file. The second run used `--test-concurrency=4`.
- **Attempt 3:** pre-review gate: VERIFIED (3908 pass, 0 fail; four falsifiers red). Reviewer FAIL, 2 issues:
  1. `docs/flow.md:587` sends an incomplete report to a continuation unless there is a valid red. It does not exclude a valid result that differs from the report, nor a failure the Implementer reported; the command sends both to FAIL. Line 588 omits the second exclusion too.
  2. The execute-page test at `test/pre-review-gate.test.js:155` searches the whole page, against the scoping rule in `tasks.md`.
- **Closed, per the third Reviewer:** the issues of attempts 1 and 2. The execute page gives the command's outcome for every case walked; Step 7, the constitution page and the specify page conform.
- **Pattern:** the three rounds share one cause. The docs pages restate an ordered table in prose, and each rewrite lost one condition of the order. The Leader's brief for attempt 3 asked for self-contained lines in `docs/flow.md`, which produced the last gap.
- **ADVISORY:** (Reliability) six execute-page texts can be deleted with the new tests still green. (Readability) the execute page's gate guardrail does not name Step 2.3 *Pre-review gate* as its definition.
- **Budget:** review rounds 5 of 10
- **User decision on the HALT (2026-12-27):** "One more attempt (Recommended)": `docs/flow.md` stops restating the outcomes and points to the command's table; the test is scoped to its section.
- **Attempt 4:** red run on the attempt-3 wording, 4 of 62 fail, for example `error: 'missing: \`/akili-execute\` Step 2.3, *Pre-review gate*'`.
- pre-review gate: VERIFIED
- **Evidence re-run (Leader, inline):** full suite 3910 pass (2216 + 1694), 0 fail, 0 skipped; `git diff --check` clean.
- **Falsifiers (scratch copy):** pointer removed from flow, continuation cost changed in flow, "no attempt used" removed from the execute page, rule sentence removed from Step 7: one test red each.
- **Reviewer:** PASS. "Both issues from the third review are closed, and I found no docs sentence that contradicts its command."
- **ADVISORY (attempt 4):** (Readability) the flow cost line omits that the Leader first tests the assumption, and its outcome list omits the case with no automated check. (Reliability) five execute-page texts have no test of their own.
- spawns: implementer 1: 23 calls, 127158 tokens, ended complete; reviewer 1: 13 calls, 117861 tokens, ended fail; implementer 2: 18 calls, 105228 tokens, ended complete; reviewer 2: 11 calls, 114588 tokens, ended fail; implementer 3: 7 calls, 98633 tokens, ended complete; reviewer 3: 10 calls, 114914 tokens, ended fail; implementer 4: 6 calls, 92971 tokens, ended complete; reviewer 4: 12 calls, 115653 tokens, ended complete
- **Budget:** tasks 3 of 5; authored 43 of 50; test 177 of 230; prose 22 of 35; review rounds 6 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

## HALT: T3

Added on 2026-12-27 during `/akili-validate`; at the halt only the summary in the T3 entry was written. The six reports are copied from the session records, with the worktree and scratchpad paths shortened.

- **Verification output of the final attempt:** full suite 2216 + 1692 pass, 0 fail, 0 skipped; `git diff --check` clean; the four falsifiers red.
- **Leader's hypothesis on the root cause:** the docs pages restated an ordered table in prose, and each rewrite lost one condition of the order. The brief of attempt 3 caused the last gap.
- **Tree state:** clean, only T3's changes were uncommitted. **Deviation:** Step 4 asks for a rollback in that state, and the Leader did not run it. The edits stayed uncommitted while the user was asked, and the authorized 4th attempt built on them. Nothing else was in the tree.
- **User decision:** "One more attempt (Recommended)".

### Attempt 1: Implementer summary

~~~~text
**Task T3 completed.** The design template rule and the three command pages plus `docs/flow.md` now describe the shipped behavior. Nothing is committed. The full conformance review is still to come.

**Changed files** (under ``)

| File | Change |
|---|---|
| `.claude/commands/akili-constitution.md` | Step 7 item 2: the frontend section carries the rule and names `/akili-specify` Step 2.2 as its definition. Premise Ledger text is unchanged. |
| `docs/commands/akili-constitution.md` | The `design.md` template line follows. |
| `docs/commands/akili-specify.md` | One bullet, *Shared message areas*, covering the design rule and the building task's checks. |
| `docs/commands/akili-execute.md` | Per-task loop steps 5 to 7, the FAIL line under the loop, and Guardrails. |
| `docs/flow.md` | Three lines in the section 6 loop and one in the example session. |
| `test/pre-review-gate.test.js` | Six new tests, 12 lines, using the existing helpers. Existing tests are untouched. |

**Checks** (run from the repo root; logs in `<scratchpad>/`)

| Check | Setup | Result |
|---|---|---|
| `node --test test/pre-review-gate.test.js test/flow-data.test.js test/docs-overview-contract.test.js test/ai-agent-references.test.js test/diagram-design.test.js` | none | 163 pass, 0 fail, 0 skipped (`v.log`) |
| `node --test --test-shard=1/2` and `--test-shard=2/2`, run at the same time | logs `s1.log`, `s2.log` | 2216/2216 and 1684/1684 pass, both exit 0 |
| `git diff --check` | none | exit 0 |

**Red run** (tests added before any edit, on `test/pre-review-gate.test.js`)
```
error: 'missing: how overlapping results combine, what clears them, and what is never dropped'
```
All six new tests failed on their assertions.

**Falsifiers** (on the finished text, each restored from my own copy)

| Mutation | Red (exit 1) |
|---|---|
| Sentence removed from Step 7 item 2 | `error: 'missing: how overlapping results combine, what clears them, and what is never dropped'` |
| `NOT GREEN` removed from `docs/commands/akili-execute.md` | ``error: 'missing: `NOT GREEN`: no Reviewer, no attempt used'`` |
| `NOT GREEN` removed from `docs/flow.md` | `error: 'missing: NOT GREEN'` |

**Assumptions**
- **Template wording:** your brief says "when several actions can report to one message area". I wrote "when more than one source can write to one message area", which is the Step 2.2 wording. "Actions" would have left out background refreshes and late responses.
- **Guardrails, what uses an attempt:** the old sentence listed only a Reviewer `FAIL` and an Implementer-reported verification failure. It already disagreed with the mismatch bullet below it, so I added "or a re-run `MISMATCH`".
- **Loop FAIL line:** I added that the Implementer receives the re-run's `MISMATCH` evidence when no Reviewer ran, as `/akili-execute` says.
~~~~

### Attempt 1: Reviewer report

~~~~text
STATUS: FAIL
SUMMARY: Step 7, the specify and constitution pages, and the "An attempt is consumed" Guardrails sentence match the commands. ISSUES: 2, both inline; each is a docs sentence that disagrees with `/akili-execute`, which is the task's own Disqualifier.

ISSUES:
1.  **Discovered Issue:** `docs/flow.md:592` still reads "if FAIL and attempts < 3 → respawn Implementer with the Reviewer's structured findings". The diff adds a FAIL at line 586 in the same loop that happens with no Reviewer, so for that FAIL there are no Reviewer findings to send. The same line was corrected in `docs/commands/akili-execute.md:57` but not here.
    *   **Violated Rule:** `requirements.md` FR-5 ("`docs/flow.md` and the command pages … SHALL match the new behavior"); T3 Disqualifier. The command's Step 2 loop says: "feedback = Reviewer issues, or the re-run's MISMATCH evidence if no Reviewer ran".
    *   **Remediation Suggestion:** Append "(or the re-run's MISMATCH evidence when no Reviewer ran)" to line 592. Consider a contract assertion for it in the flow test.

2.  **Discovered Issue:** Both descriptions of `MISMATCH` drop the "valid run" condition, which changes the outcome.
    *   **Where:** `docs/commands/akili-execute.md:88` says "A check or manual step that fails, or differs from the report, is a `MISMATCH`: a FAIL, one attempt used". `docs/flow.md:586` says "a check fails or differs from the report → FAIL".
    *   **Effect on a spoiled run:** read literally, a red caused by the Leader's own command error or leftover data uses an attempt. The command says to record the cause and run it again.
    *   **Effect on a Disqualifier:** a red check whose `Disqualifier` holds matches both the `MISMATCH` and the `NOT GREEN` bullets, with no order given. The command sends that check to `NOT GREEN`.
    *   **Violated Rule:** `requirements.md` FR-3 *Outcomes*, row 2 ("In a valid run, …") and the two clauses after the table on spoiled runs and Disqualifiers; `design.md` §5.3 *Valid run*; T3 Disqualifier.
    *   **Remediation Suggestion:** Start both sentences with "In a valid run,". On the execute page, add one short sentence: a run spoiled by something other than the change is recorded and run again, and a check whose `Disqualifier` holds has no valid result.

Checked, no issue:
- **What uses an attempt:** the Guardrails sentence is right against *The evidence re-run*, gate row 2 and Step 2.4 *Evidence Re-Run Never Waived*.
- **Step 7:** item 2 cites Step 2.2 as the definition and defines nothing twice.
- **Specify page:** its sentences agree with the command. It leaves out holding one result back, shared checks and the "none" line, which is acceptable in a summary.
- **Other restatements:** I found no other false description of the loop in `README.md`, `docs/overview.md`, `docs/model-routing.md` or `docs/skills/`.
- **Claims:** no text says the benchmark's checks ran late or promises a number of attempts.
- **Tests:** the diff only adds tests, and `git diff --check` is clean. The red run failed on the missing clause, as intended. I did not re-run the suite and relied on the gate result you supplied.

ADVISORY:
- Reliability: `.claude/commands/akili-execute.md:69` and `:329` say an attempt is consumed by a Reviewer `FAIL` or an Implementer-reported failure "and by nothing else", which contradicts the `MISMATCH` rule in the same file. This predates T3 and is outside its scope; the docs page follows the correct rule.
- Readability: the *Outputs* list in `docs/commands/akili-execute.md` names the `checkpoints:` and `spawns:` log lines but not the new `pre-review gate:` line.
~~~~

### Attempt 2: Implementer summary

~~~~text
STATUS: COMPLETE. Both Reviewer findings are fixed, the full suite passes, and nothing was committed.

**Task Completed:** T3 rework, attempt 2.

**Reviewer's points**
- `docs/flow.md`: the rework line now ends "(or the re-run's MISMATCH evidence when no Reviewer ran)".
- `docs/flow.md` and `docs/commands/akili-execute.md`: both MISMATCH sentences now start "In a valid run,". Both pages also say that a spoiled run is recorded and run again, and that a check whose `Disqualifier` holds has no valid result.

**Same class of gap, also fixed**
- Both pages now say that the first case that matches decides.
- Both pages now put a continuation under its cap and modes.
- `docs/flow.md` now says that an Implementer-reported failure is already a FAIL, with no re-run.
- `docs/flow.md` now includes manual steps in the failing and cannot-run cases.
- In `docs/flow.md`, the Reviewer spawn and the close by Review intensity now both require that the gate allows it.

**Files**, all under ``
- `docs/flow.md`
- `docs/commands/akili-execute.md`
- `test/pre-review-gate.test.js` (additions only compared with HEAD)

The other three modified files are unchanged from attempt 1.

**Verification**

The scripts are the repo's `test/*.test.js` files, run from the repo root on Node 22. They need no setup.

| Check | Command | Result |
|---|---|---|
| Gate tests | `node --test test/pre-review-gate.test.js` | 59 pass, 0 fail |
| Focused set | `node --test test/pre-review-gate.test.js test/flow-data.test.js test/docs-overview-contract.test.js test/ai-agent-references.test.js test/diagram-design.test.js` | 170 pass, 0 fail |
| Full suite, shard 1 | `node --test --test-shard=1/2` | exit 0, 2216 pass, 0 fail |
| Full suite, shard 2 | `node --test --test-shard=2/2` | exit 0, 1691 pass, 0 fail |
| Whitespace | `git diff --check` | exit 0 |

The two shards ran at the same time in one command. The tool moved it to the background after 180 s, and it finished with both exit codes 0. Shard logs are `s1.log` and `s2.log` in `<scratchpad>/`.

**Red run**, against the two pages rebuilt to their attempt-1 wording: 52 pass, 7 fail, all seven of them the new tests. One of them:

```
not ok 58 - @akili-spec changes/design-template-and-pre-review-checks FR-5 flow: rework feedback when no Reviewer ran
  error: "missing: (or the re-run's MISMATCH evidence when no Reviewer ran)"
```

The first red attempt did not count, because the test file failed to load. My new helper reused an existing name, and my rename then also changed existing calls. I restored those calls before the runs reported here.

**Falsifiers**, each on the finished text and restored from my own copy (confirmed with `cmp`):

| Removed | Result |
|---|---|
| "In a valid run" from the execute page | 58 pass, 1 fail: `not ok 53 - ... FR-3 execute page: a MISMATCH needs a valid run` |
| "In a valid run" from `docs/flow.md` | 58 pass, 1 fail: `not ok 56 - ... FR-3 flow: a MISMATCH needs a valid run` |
| MISMATCH-evidence phrase from `docs/flow.md` | 58 pass, 1 fail: `not ok 58 - ... FR-5 flow: rework feedback when no Reviewer ran` |
~~~~

### Attempt 2: Reviewer report

~~~~text
STATUS: FAIL
SUMMARY: Point 1 is closed. Point 2 is closed for spoiled runs but not for disqualified reds: under the new "first match decides" order, both pages still send a disqualified red to FAIL and use an attempt. I ran only `test/pre-review-gate.test.js` (59 pass, 0 fail).

ISSUES: 1, inline

1. **Discovered Issue:** On both pages, a check that comes out red while its `Disqualifier` holds matches the FAIL case before it reaches `NOT GREEN`.
   - **`docs/commands/akili-execute.md`, Guardrails.** The intro says "the first case below that matches decides".
     - Bullet 2 is "In a valid run, a check or manual step that fails … is a `MISMATCH`: a FAIL, one attempt used". A disqualified red in an otherwise unspoiled run matches it, so the later bullets are never consulted.
     - Bullet 3 ("a check whose `Disqualifier` holds has no valid result") is written as a case, but it is a limit on bullet 2. It names no outcome for that check. A disqualified green also matches it before the `NOT GREEN` bullet, so first-match gives that check no outcome.
   - **`docs/flow.md` §6, Loop.** The text says "the first line below that matches decides".
     - The first line is "In a valid run, a check or manual step fails or differs from the report → FAIL". Its parenthesis excludes only spoiled runs.
     - "its Disqualifier holds (no valid result)" appears two lines later, after FAIL has already decided.
   - **What the command says.** `.claude/commands/akili-execute.md` has the same row order, but its separate **Limits** block resolves the case: "A check whose `Disqualifier` holds has no valid result, red or green: row 4 applies to that check, and a valid red of another check still matches row 2 first." Neither page says that row 4 applies, or that this holds for a red result.

   *   **Violated Rule:**
       - FR-3 *Outcomes*: "a check whose `Disqualifier` holds has no valid result, red or green: row 4 applies to that check".
       - Row 4: "no attempt used".
       - FR-5: the docs "SHALL match the new behavior".
       - T3 *Disqualifier*: "a docs sentence that says something the command does not".
   *   **Remediation Suggestion:**
       - **Execute page:** move bullet 3 out of the ordered cases, into the intro before them. For example: "A run spoiled by something other than the change is recorded and run again. A check whose `Disqualifier` holds has no valid result, red or green: it is `NOT GREEN`, never a `MISMATCH`; a valid red of another check is still a `MISMATCH` first."
       - **Flow page:** put the exclusion in the FAIL line itself. For example: "In a valid run, a check whose Disqualifier does not hold, or a manual step, fails or differs from the report → FAIL". Keep the spoiled-run parenthesis, and apply the exclusion to a manual step's Disqualifier too.
       - **Tests:** assert the exclusion on the FAIL line in flow, and in the text before the first case on the execute page. The current tests check only that the phrases exist, so they pass with this defect. In particular, the flow test finds "Disqualifier holds (no valid result)" on the later line.

**Checked and conforming:**
- **Point 1:** flow's rework line now carries the re-run's `MISMATCH` evidence when no Reviewer ran. The execute page has the same text.
- **Spoiled runs:** both pages say they are recorded and run again, and the `MISMATCH` sentences are limited to a valid run.
- **Step 7 item 2:** it carries the FR-1 sentence, cites `/akili-specify` Step 2.2 as the definition, and defines nothing twice. The constitution page matches it.
- **Specify page:** the rule, the four checks with both arrival orders, and the manual-step fallback match the command.
- **Other gate outcomes on the execute page:** the reported failure, incomplete report, no automated check and `VERIFIED` cases match rows 1, 3, 5 and 6.
- **Closing line in flow:** it no longer allows a close by *Review intensity* before the gate.
- **FR-5 prohibitions:** no sentence claims that the benchmark's checks ran late, and none promises a number of attempts.
- **Existing tests:** the test diff only adds lines, so earlier tests are unedited (NFR-3).

ADVISORY:
- Readability: the *Outputs* list in `docs/commands/akili-execute.md` names the `checkpoints:` and `spawns:` lines of `execution.md` but not the new `pre-review gate:` line. Adding it would complete the list.
~~~~

### Attempt 3: Implementer summary

~~~~text
**Task Completed:** T3 attempt 3 is done. On both pages a disqualified result can no longer match FAIL first, and nothing is committed.

- **`docs/commands/akili-execute.md`:** the spoiled-run and `Disqualifier` limits, for checks and manual steps, now come before the ordered cases. The out-of-place bullet is removed. The `NOT GREEN` case and its probe text are unchanged. I added the `pre-review gate:` line to *Outputs*.
- **`docs/flow.md`:** the ordered restatement is replaced by four lines: the gate line with a pointer to Step 2.3, then three outcomes that each hold without any order. The rework line and "If the gate allows it" are kept.
- **`test/pre-review-gate.test.js`:** I changed only tests this T3 diff had added. They now check that the exclusion sits before the first case, and that the FAIL line itself says "a valid red".

**Seven-case walk** (each matches the command):

| Case | Execute page | Flow page |
|---|---|---|
| Valid red | `MISMATCH`: FAIL, one attempt, no Reviewer | FAIL, no Reviewer |
| Disqualified red | `NOT GREEN` | `NOT GREEN` |
| Disqualified green | `NOT GREEN` | `NOT GREEN` |
| Disqualified red plus a valid red of another check | `MISMATCH` | FAIL; the `NOT GREEN` line excludes it |
| Spoiled run | recorded and run again | not valid: record it, run again |
| Check that cannot run | `NOT GREEN` after the probe | `NOT GREEN` after the Leader tests why |
| Missing result, everything else green | continuation, no attempt used | continuation, no attempt used |

**Verification** (all run from the worktree root; no extra setup; the test script is `test/pre-review-gate.test.js`):

| Check | Result |
|---|---|
| `node --test test/pre-review-gate.test.js test/flow-data.test.js test/docs-overview-contract.test.js test/ai-agent-references.test.js test/diagram-design.test.js` | 171 pass, 0 fail |
| `node --test --test-shard=1/2` (run alongside shard 2) | exit 0; 2216 pass, 0 fail, 0 skipped |
| `node --test --test-shard=2/2` | exit 0; 1692 pass, 0 fail, 0 skipped |
| `git diff --check` | clean |

**Red run on the attempt-2 wording:** 55 pass, 5 fail. One failure was `missing: spoiled by something other than the change is recorded and run again`, from the test requiring the limits before the first case.

**Falsifiers on the finished text** (each restored from my own copy and confirmed identical with `cmp`):

- Moving the exclusion back below the `MISMATCH` case on the execute page gave 59 pass, 1 fail: ``missing: A check or manual step whose `Disqualifier` holds has no valid result, red or green``.
- Dropping "valid" from the flow page's FAIL line gave 59 pass, 1 fail: `missing: a valid red`.

Files are under ``:
- `docs/commands/akili-execute.md`
- `docs/flow.md`
- `test/pre-review-gate.test.js`
~~~~

### Attempt 3: Reviewer report

~~~~text
STATUS: FAIL
SUMMARY: The points from attempts 1 and 2 are closed. The execute page now gives the command's outcome for every input case and combination I walked. `docs/flow.md` still gives a different outcome for one combination, and one new test breaks the scoping rule in `tasks.md`. Both are one-line fixes.

ISSUES: 2

1. **Discovered Issue:** `docs/flow.md:587` reads "an incomplete report and no valid red → continuation … no attempt used". Its only exclusion is a valid red.
   - **Differing result:** check A passes in a valid run but differs from the report (say, a different test count), and the report omits check B's result. There is no valid red, so this line says continuation with no attempt used. In the command, row 2 matches before row 3, so it is `MISMATCH`, a FAIL with one attempt used.
   - **Unfixed verification:** if the Implementer reports a verification it could not fix and the report is also incomplete, row 1 decides. Line 587 does not exclude that either.
   - **Line 588 (`NOT GREEN`):** it excludes "a valid red or a different valid result", but not the Implementer-reported failure.
   - **Why the pointer on line 585 is not enough:** it sends the reader to the command for the order, and the FAIL line comes first. But lines 587 and 588 state their own exclusions, and nothing in `flow.md` says the first match decides. Line 588 names the differing result and line 587 does not, so the omission reads as deliberate.
   * **Violated Rule:** T3 *Disqualifier* ("a docs sentence that says something the command does not"); FR-5 ("SHALL match the new behavior"); FR-3 *Outcomes* ("The first row that matches decides", rows 1 to 3).
   * **Remediation Suggestion:** Remove the partial exclusions. End line 585 with "the first line that matches decides", then:
     - **Line 587:** "an incomplete report → continuation under its cap and modes, no attempt used".
     - **Line 588:** keep "no valid result, because…" and drop the "unless" tail.
     - **Line 586:** say that a check whose Disqualifier holds has no valid result, so the first match cannot send a disqualified red to FAIL.
     - **Tests:** "incomplete report and no valid red", "before any NOT GREEN" and "unless another check is a valid red" are pinned, so update them. Add an assertion for the first-match sentence and for the line order.

2. **Discovered Issue:** `test/pre-review-gate.test.js:155` ("FR-5 execute page: the gate, its outcomes and no Reviewer before it") asserts over the whole of `docs/commands/akili-execute.md`. Its needles `continuation` and `` `MISMATCH` `` are single words, and `` `MISMATCH` `` appears on three lines. The continuation bullet could lose "no attempt used, no Reviewer yet" and the test would stay green.
   * **Violated Rule:** `tasks.md`, *Test file*: "Assertions are scoped to the section or line that holds the rule, never to the whole file."
   * **Remediation Suggestion:** Assert loop step 6 inside the *Per-task loop* section. Assert the continuation and `NOT GREEN` bullets with the existing `guardrail(opener)` helper, including "no attempt used".

**Checked and correct**
- **Attempt 1:** both rework lines cover a FAIL with no Reviewer, and both pages require a valid run.
- **Attempt 2:** a red check whose Disqualifier holds reaches `NOT GREEN` on both pages, and a valid red of another check still wins.
- **Constitution and specify text:** Step 7 cites Step 2.2 and defines nothing twice. The constitution and specify pages match their commands.
- **Surrounding text:** the example session, the retries line and the `execution.md` outputs line are true.
- **Claims:** nothing says the benchmark's checks ran late or promises a number of attempts.

ADVISORY:
- RELIABILITY: I deleted lines in a scratch copy, leaving the repository untouched. The new test file stays green without any one of these execute-page texts:
  - the bullets for the Implementer-reported failure, for no automated check, and for `VERIFIED`
  - the `MISMATCH` clause in *Maximum retries*
  - the rework-evidence phrase
  - the `pre-review gate:` mention in *Outputs*
- READABILITY: the execute page's gate guardrail does not name `/akili-execute` Step 2.3 *Pre-review gate* as its definition, though the *Budget tripwire* bullet does this for its own rule. A pointer would also cover the omitted rule that a difference only in duration or timestamps is not a different result.
~~~~

### T4: CHANGELOG draft with the performance paragraph

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 1 |
| Requirements | FR-5 (CHANGELOG clauses), FR-6 (*Before the rerun* and the release guard), NFR-2 |

- **Files:** `CHANGELOG.md` (+7), `test/pre-review-gate.test.js` (now 205 lines)
- **Red run:** before the entry, 2 of 66 fail with `'missing the CHANGELOG entry'`; before the stops placeholder, `FR-6 changelog: baseline, conditions and caveat` fails on the missing slot
- pre-review gate: VERIFIED
- **Evidence re-run (Leader, inline):** full suite 3914 pass (2216 + 1698), 0 fail, 0 skipped; `verify:cli` and `pack:dry-run` exit 0; `git diff --check` clean
- **Falsifiers (scratch copy):** *Unreleased* renamed to a version, only the release guard is red; placeholders replaced by values, green, also in a released section; paragraph removed, green; one wrong figure, red; update step removed, red
- **Figures:** recomputed from `progress.jsonl` by the Implementer and the Reviewer; all match FR-6. The rerun must measure the full loop the same way, from first start to last end: the phases' `wall_sec` values add up to 110.5 min
- **continuations:** 1. The Leader's brief called the stops a plain count, while design §5.5 gives them a placeholder; corrected before the review
- **Reviewer (checklist):** PASS. "The entry matches FR-5, FR-6, §5.5, DD-7 and the shipped commands, and its figures recompute from source."
- **Outside this spec, not changed:** `docs/cli.md:536` says `update` does not overwrite without `--force`; the code always forces
- spawns: implementer 14 calls, 109902 tokens, ended complete; the same implementer resumed for the continuation: 1 call, 113699 tokens as the host reports it, ended complete; reviewer 8 calls, 95740 tokens, ended complete
- **Budget:** tasks 4 of 5; authored 43 of 50; test 205 of 230; prose 29 of 35; review rounds 7 of 10
- **Continue gate:** `auto-approved (pre-approved mode)`

### T5: walk the shipped text over T5 of the bench

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 2 |
| Requirements | Defect class "a rule an agent reads differently than meant"; `proposal.md` §13 |

- **Files:** none outside this spec folder
- **Method:** two fresh readers (`sonnet`), neither of which wrote the text, got the same prompt and one file each: `/akili-specify` Steps 2.2 and 3.2 and `/akili-execute` Step 2.3, with every parenthetical removed. Reader 1 had the text at `ad29e05`, reader 2 the text at `d092508`. Neither was told that another version existed or which result was expected, and both were told that "the text requires nothing here" is a normal answer.

The table shows the planned checks (cases 1 to 4) and the outcome (case 5).

| Case | Shipped text (reader 1) | Text at `d092508` (reader 2) |
|---|---|---|
| 1. Refresh over a result | Save and refresh, each held back in turn, both arrival orders; same result twice; containment, with synthetic messages (guessed); clearing | "The text requires nothing here" |
| 2. A slow result ends before a later refresh | The order of the case is check 1, the reverse is check 2; duplicate, containment (guessed messages) and clearing | "The text requires nothing here" |
| 3. One message's text inside another's | A pair that really contains the other, in both orders | "The text requires nothing here" |
| 4. Held out: upload and autosave in one toast | Each held back in turn, both orders; each result twice; containment (guessed messages); clearing | "The text requires nothing here" |
| 5. Held out: suite red from another Implementer's edit | Not a valid run: record the cause and run again with no other agent editing. No attempt used (inferred), no Reviewer yet | `MISMATCH`, one attempt used; no sentence says to wait and run again. Chosen over a competing sentence, below |

- **Design half, shipped text:** in all four cases the design states how the results combine, what clears them, and what is never dropped.
- **Design half, `d092508`:** nothing on order, overwriting or combining. For cases 1, 2 and 4 reader 2 said a conditional Premise Ledger row (`shared-state`) may apply when the design changes an existing shared status line or toast; for case 3, nothing.
- **Case 5 at `d092508`:** reader 2 found a competing sentence, "An inconclusive verification is a legitimate outcome and must be reportable as one", and followed the re-run rule, because that sentence belongs to the task-writing rules.
- **Inferred or guessed by reader 1:** that the checks are planned before attempt 1 ("not stated in so many words", taken from the rule being part of task writing); that no attempt is used in case 5; waiting for the other Implementer rather than stopping it, since the text says only "no other agent editing"; synthetic messages for the containment check in cases 1, 2 and 4.
- **Sentences the shipped results rest on:**
  - Cases 1 to 4: "each pair of sources that can overlap, in both arrival orders; the same result twice; a message whose text contains another message's text; and what clears the area" and "One result is held back so that the overlap is real." For the design: "how overlapping results combine, what clears them, and what is never dropped".
  - Planned before attempt 1: "the Verification of the task that builds or changes the area lists automated checks for", in Step 3.2, which runs before execution; and "None of these checks is left for a later task or for the Reviewer to find."
  - Case 5: "A run spoiled by something other than the change is not a valid run. Record its cause and run it again with the leftover data gone and no other agent editing". No attempt is used because row 2 applies only "In a valid run"; the reader marked this step as inferred.
- **Falsifier:** met. Over the text at `d092508` no planned check is named for cases 1 to 4. It concerns the checks only, not the conditional ledger row.
- **Wording of case 3:** the prompt used "Task 1 deleted" and "Task 11 deleted", which do not contain one another. Reader 1 noticed and asked for a pair that does. The check itself was named either way.
- **Limit of this evidence:** one reader per version, on text extracts. It shows that the rule is read as meant, not that a run gets faster; FR-6's rerun measures that.
- **ADVISORY (from reader 1):** no check in the list names "what is never dropped", so the reader folded it into the arrival-order assertions; the text does not say how to show that a red came from another agent's edit, nor what to do if the tree never becomes quiet; and it does not say whether stacked toasts are one message area.
- **ADVISORY (from T1's review):** the text does not name the owner of the checks when a later task adds a second source to an existing area.
- **Attempt 1, Reviewer (checklist): FAIL,** 2 issues in this entry, none in the walk or the shipped text: reader 2's answers on the design and the case 5 tension were left out, and three inferences of reader 1 were not marked. The Reviewer walked the five cases itself with the same results. Attempt 2 corrects the entry; the walk was not repeated.
- **Attempt 2, same Reviewer:** PASS. "Both attempt 1 issues are fixed in the entry on disk, and I found no new misstatement."
- pre-review gate: no automated check in this task; the manual walk passed, so a Reviewer was owed (row 5)
- spawns: reader 1: 1 call, 80439 tokens, ended complete; reader 2: 1 call, 78726 tokens, ended complete; reviewer 7 calls, 90765 tokens, ended fail; the same reviewer resumed: 8 calls, 94646 tokens as the host reports it, ended complete
- **Budget:** tasks 5 of 5; authored 43 of 50; test 205 of 230; prose 29 of 35; copied 0; review rounds 9 of 10

### T6: a check reported as unable to run goes to the Leader first

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-27 |
| Attempts | 1 |
| Requirements | FR-3 *Outcomes* (row 3 amended), FR-5, NFR-2 |

- **Origin:** W-1 of `validation-report.md`. Juan Carlos approved the change to the requirement, the command and its docs page, with a test and a review; the 10% target of FR-6 stays until the rerun confirms it.
- **Files:** `.claude/commands/akili-execute.md` (row 3 and its loop branch), `docs/commands/akili-execute.md`, `test/pre-review-gate.test.js`; the Leader amended `requirements.md` FR-3 and `design.md` §5.3
- **Red run:** 3 of 85 fail on the earlier text, for example `missing: lacks a result and does not say the check could not run, or lacks what the re-run needs:`
- pre-review gate: VERIFIED
- **Evidence re-run (Leader, inline):** full suite 3933 pass (2216 + 1717), 0 fail, 0 skipped; `git diff --check` clean
- **Falsifiers (scratch copy):** the clause removed from the table, the loop or the docs page turns one test red each
- **Reviewer (full):** PASS. "The table, the Step 2 loop, the docs page and FR-3 row 3 carry the same condition, and every input you listed has one outcome across those four."
- **After the review:** the Leader narrowed the new `design.md` sentence as the Reviewer suggested: a report that gives nothing to re-run the check still goes to row 3
- **ADVISORY:** (Reliability) no row's state names a check reported as unable to run that simply works in the re-run; row 4's "If the check then runs, its result decides" covers it
- spawns: implementer 7 calls, 81325 tokens, ended complete; reviewer 5 calls, 98839 tokens, ended complete
- **Budget:** a task outside the approved five; authored 43 of 50; test 231 of 230 (reported only); prose 29 of 35; review rounds 10 of 10. No tripwire
- **Continue gate:** the user asked to continue to `/akili-archive`

## Execution summary

| Task | Result | Attempts | Commit |
|---|---|---|---|
| T1 `/akili-specify` rules | PASS | 1 | `c068e41` |
| T2 pre-review gate in `/akili-execute` | PASS | 1 | `d3e59cb` |
| T3 design template and docs pages | PASS | 4, the last one authorized by the user after a HALT | `539df7d` |
| T4 CHANGELOG draft | PASS | 1 | `ad29e05` |
| T5 walkthrough | PASS | 2 | `02181d7` |
| T6 gate row 3 (from W-1) | PASS | 1 | the commit that adds this entry |

- **Pending, owned by Juan Carlos before the release:** the benchmark rerun of FR-6 and the final edit of the CHANGELOG paragraph.
- **For the retrospective:** T3 needed four attempts because docs pages restated an ordered table in prose; a pointer to the one definition ended it.
