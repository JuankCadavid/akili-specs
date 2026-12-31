# Validation Report — Full-loop performance, round 2

**Result: PASS with 5 warnings, accepted by default. Ready to archive.** Every behavior clause (1a to 5b) passes and the build is green. The one failure, F-1 (rewritten lines with no recorded reason), was fixed and reviewed. No shipped rule changed for it.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round2` |
| Validated | `c19d222`, against base `94cc950`, 2026-12-29; then the F-1 fix and the W-3 corrections, read uncommitted in the working tree |
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Validator | Opus 5.6, a separate session that wrote none of the change (see W-1) |
| Not applicable | Design review, agent eval gate, pre-deploy gate (`AI Agent: no`, `Deployed Surface: no`; the reason, an npm package, is correct) |

## 2. Summary

| Area | Result |
|---|---|
| Tasks and files | PASS: 3 of 3 tasks done, all with a Reviewer PASS; every file in design section 2 is changed, no other |
| Build | PASS |
| FR-1 to FR-5; NFR-1, NFR-3 | PASS, 23 of 23 clauses; PASS |
| NFR-2 | PASS after the fix (F-1 was FAIL) |
| Warnings | 5 (W-1 to W-5); W-3 is corrected |

## 3. Build Integrity

| Command | Result |
|---|---|
| Full suite, split runner | 4,250 of 4,250 pass, 0 skipped, 71 s |
| `npm run verify:cli`, `npm run pack:dry-run` | exit 0 (15 commands, 46 skills; 568 files) |
| `git diff --check`, also from the base | clean |
| 5b: `git diff --exit-code 94cc950 -- <protected files>` | exit 0 |

No `test-report.md`: `/akili-test` was outside the mandate. Coverage was checked directly.

## 4. Requirement Coverage

| Clause | Shipped text | Test | Result |
|---|---|---|---|
| 1a to 1e | `specify-verification.md` *Bounded interaction*; `/akili-specify` Steps 1.2 and 2.2; policy row | 7 tests | PASS |
| 2a | *Tasks* bullet; Step 3.2 | 1 test | PASS |
| 2b | *Tasks* bullet; *Proportion*, *Checks of a UI task*; Step 2.2 | 3 tests | PASS |
| 2c, 2d | *Proportion*, *Checks* and *At the gate*; *Gate* row 3 | 3 tests, plus the pointer tests | PASS |
| 2e | *Proportion*, *Skills*; the skills and report lines of Step 2.2 | 2 tests, plus the pointer tests | PASS |
| 3a to 3d | Step 2.3 *one round*; *Proportion*, *Review* | 5 tests | PASS |
| 4a to 4g | Phase 5 engine row; five bridge places; Phase 8 *Findings under `pre-approved`*; two readiness lines | 8 tests | PASS |
| 5a | No line of the five conditions, overrides (a) to (g) or the re-run changed. The 3-attempt bullet lost one sentence of rationale; its rule is word for word the same | Existing tests 6a, 6c | PASS (see F-1) |
| 5b | Protected files unchanged | Diff command | PASS |
| NFR-1 | 62,288 (< 62,289), 58,789 (< 58,816), 7,479 (≤ 7,500) bytes | Existing cap tests | PASS |
| NFR-2 | All 33 rewritten lines have a reason: 12 on the closed list, 21 in `execution.md` | Validator's own line list; the existing test cannot see this gap | PASS after the fix |
| NFR-3 | CHANGELOG and four docs pages match the shipped text; "No gain has been measured" is stated | Read | PASS |

**Mutations.** 38 single edits on a scratch copy: 25 turned the round 2 test red, each on the clause that owns the text. 13 stayed green, also under the neighboring suites. None removes a clause's only text:

- *Bounded interaction*: "Leave out longer chains"; "Name the control and its fallback"; "exact focus position and row order are not specified".
- *Proportion*: the unit test or browser script split; "one named regression case"; "never what is judged"; "at the task's limit"; "The earlier design report stands"; "A later round checks the fixes".
- Bridge: "always stops for the user" (the ban on downloading without a yes stays pinned).
- Policy row "Step 3.2 starts", and the UI triggers in the two Reference introductions.

## 5. Finding: FAIL, Fixed

**F-1, NFR-2: rewritten base lines without a recorded reason.** The clause says every base line is present, moved, or on the closed list with its reason. Of 33 non-blank base lines rewritten under `.claude/`, 12 were on the list.

| Lines that were not listed for this change | Count |
|---|---|
| `akili-execute.md`: the CodeGraph, exemplar, verification-command and *Maximum Retries* bullets | 4 |
| `akili-validate.md` | 4 |
| `impeccable-bridge/SKILL.md` | 6 |
| `context-loading.md`, `execute-exceptions.md`, `specify-verification.md` | 3 + 2 + 2 |

- **Why the test is green.** It compares with an older frozen base. The four `akili-execute.md` lines were already excused there for earlier specs, so this change could trim them again unseen. The other files have no list.
- **Consequence.** No rule was lost: I read all 33 lines. But a protected bullet (*Maximum Retries*) was edited with no record, which is what the clause exists to prevent.
- **Fix (attempt 1, Sonnet).** `execution.md` *Validation fix F-1* lists the 21 lines with reasons, and the four older list entries in `test/trim-commands.test.js` name this spec.
- **Review (Opus, this validator): PASS.** I compared my own list from git with the 21 rows: same lines, none missing or extra. Each "what changed" matches the old and new text, and each reason is true. The three affected test files pass, 94 of 94. The full suite was not run again here.

## 6. Findings: WARN

All are `accepted by default (pre-approved mode)`.

| # | Finding | Consequence | Follow-up |
|---|---|---|---|
| W-1 | Opus drafted the rule text, reviewed all three tasks, ran this validation and reviewed its fix. Sonnet applied the text and was judge B. `execution.md` says so openly | A blind spot of one model could pass every gate. Judge B did not re-read the round 2 fixes or later text | One read by another model before release |
| W-2 | `execution.md` lacks fields its format requires per task: running totals, `spawns`, files changed, and a `budget note` for 88 authored lines against 80 | Cost per task cannot be read later. The tripwire (230 lines, 9 rounds) was never near | Add the budget note; record the rest in the next spec |
| W-3 | **Corrected.** Three wrong statements. "The cap leaves 1 byte": it leaves 0. "11 bytes left" and "69": 10 and 68. "All three first reviews failed for the same reason": T2 also failed on a defect in the rule text | A reader misjudges the space left and the cause of the T2 rework | None. `proposal.md` section 11 and two sentences of `execution.md` are now right |
| W-4 | The 13 green mutations in section 4 | A later trim could remove these supporting sentences unseen | Pin the floor's last sentence and the policy trigger first |
| W-5 | The Step 2 pseudocode sends any missing result to a continuation, without the `left to the gate` exception. *Gate* row 3 states it, and its section must be read in that case | An agent that follows only the pseudocode wastes one continuation | Add the exception when bytes allow |

## 7. Recorded Advisories

I checked all 17 in `execution.md`. **None is a clause breach.** Closest calls:

| Advisory | Why it is not a FAIL |
|---|---|
| Pseudocode without the exception | 2c is stated in *Gate* row 3, which decides (W-5) |
| A respawn gets the original brief, which may say `skills: none` | 2e only says a respawn is not covered, and the text says so. The worker may start without skills |
| Limits not copied to a Verifier or Reviewer | 2b binds every role, and the text says so. A Reviewer has no command tool |
| The Modern Web Guidance question can still stop a run | 4a covers the engine only; the proposal names this limit |

## 8. Design Conformance And The Brief

Design 3.1 to 3.9 and DD-1 to DD-10 match the shipped text. I found no contradiction beyond W-5 among the three commands and their References. Counts for tests (4,219, 4,228, 4,239, 4,242, 4,250; 240, 357, 388), bytes, lines (88, 328, 30), rounds and the r3 figures match git and the r3 records; W-3 lists the exceptions, now corrected. The F-1 fix adds 4 test lines to the 328.

| Brief item | Result |
|---|---|
| Bounded interaction rules in `design.md` and `tasks.md` | Done, and in `requirements.md` |
| Short UI checks, no enumeration, no skill reload on rework | Done |
| No earlier browser suite on rework | **Deviation, stated (DD-3):** the author skips it, except on attempt 3; the gate still runs it once per attempt |
| One review round; narrow items `ADVISORY` | Done, with a **stated deviation (DD-1):** only outside the list and with no clause broken |
| Backup copies and repeated falsifiers | **Not changed, stated** (*Non-Goals*, DD-5) |
| Validate: fix FAIL only, record WARN, skip the engine; gates, policy and caps intact | Done |
| A faster loop | **Not proven.** Needs JC's benchmark rerun (P-8) |

**Agent guide / Constitution impact:** none. `AGENTS.md` stays true.

## 9. Remediation And Archive Readiness

Nothing blocks the archive. F-1 is fixed and W-3 corrected; W-1, W-2, W-4 and W-5 stay recorded with their follow-up. Commit the fix and this report first.

```text
/akili-archive bugfix/full-loop-perf-round2
```
