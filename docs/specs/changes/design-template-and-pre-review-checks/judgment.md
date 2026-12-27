# Judgment: Design Of The Overlapping-Message Rule And Pre-Review Check Gate

| Field | Value |
|---|---|
| Target | `requirements.md` and `design.md` at `aab170a` |
| Judges | Two blind, read-only judges (`sonnet`); the author ran on `opus` |
| Rounds | 1, then two fix rounds, each re-judged |
| Premise Ledger | 7 of 7 rows reproduced by both judges |
| State | approved |
| Round-one correction | Approved by the user, 2026-12-27: "Fix all, re-judge"; the overlap checks of FR-2 are kept |

## Confirmed severe (both judges)

| ID | Finding | Proposed fix |
|---|---|---|
| JD-1 | The gate's results have no place in the execution log: `design.md` §4 has no *Execution Log Format* row, though FR-3 requires a record and the proposal promised one | Add the log-format site: gate result, cause when not green, the `no automated check` line, and the `[~]` record |
| JD-2 | Three clauses are missing from the design: a checkpoint does not run the gate; what an existing install must do; no claim that checks ran late and no promised number of attempts | Carry all three in §4 and §5, with tests |

## Suspect (severe for one judge)

| ID | Finding | Other judge | Proposed fix |
|---|---|---|---|
| JD-3 | A run spoiled by the Leader's own mistake, or by another Implementer's half-done edit, would use an attempt. T5's log has such a replay | warning | A spoiled run is not a result: record the cause and run again in a quiet tree. The no-repeat rule covers valid runs only |
| JD-4 | The Implementer's report carries no script path or setup, so "reproducible from the report" could send ordinary tasks to the user | warning | The Implementer brief asks for command, script path and setup; a missing one is a continuation, not a stop |
| JD-5 | "Manual checks stay with the Reviewer" is wrong: the Reviewer has no shell, and the re-run already covers them | not raised | Manual checks stay with the existing re-run; the gate only decides whether a Reviewer may be spawned |
| JD-6 | `docs/commands/akili-execute.md` restates the flow and is not in §4 | not raised | Add it |

## Info (warnings and suggestions)

- One check red while another cannot run: a valid red wins.
- An Implementer-reported failure stays an implicit FAIL, ahead of "cannot run".
- A scripted browser session with assertions is an automated check.
- FR-2 needs an outcome for a project with no harness for UI checks.
- The gate adds the `Consumers` suites to the re-run; the re-run paragraph must say so.
- With no automated check, *Review intensity* condition 2 must not pass as vacuously true.
- NFR-1 against the bench citation; the surface count in §2; a wider scope for P-1; the clause walk is partial.

## Round one: fix and re-judgment

Fix `a95ac2d`. Both judges: JD-1 to JD-6 closed. Defects caused by the fix:

| ID | Severity | Finding | Fixed in |
|---|---|---|---|
| R1-1 | severe (both) | A failed manual step could end `VERIFIED` | `601fb5d` |
| R1-2 | warning | Outcome 5 read as a new override; outcome 3 did not fit item 0's trigger; no log value for rows 1 and 3; a missing result matched no row | `601fb5d` |
| R1-3 | suggestion | "Clean tree" could prompt an agent to clean the change itself | `601fb5d` |

## Round two: fix and re-judgment

FR-6 was added by the user during round one (`79b72b3`) and judged in the same delta. Its baseline figures match `progress.jsonl` for both judges.

| ID | Severity | Finding | Fixed in |
|---|---|---|---|
| R2-1 | severe (one judge), warning (the other) | §5.5 dropped clauses of FR-6 | `d092508` |
| R2-2 | warning | No outcome for a missed criterion; DD-7 counted nine attempts, the log shows ten | `d092508` |
| R2-3 | warning | A `Disqualifier` could hide a valid red of another check | the commit after `d092508` |
| R2-4 | suggestion | Figures after an early release; paragraph tests after its removal | FR-6, §5.5 and T4, with this record |

Final verdict of both judges at `d092508`: no severe finding. R2-3 and R2-4 were corrected after it.

JUDGMENT: APPROVED ✅
