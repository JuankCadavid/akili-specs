# Validation Report — Full-loop performance, round 3

**Verdict: PASS with warnings. Ready to archive.** The validator found no FAIL. The Leader treated two of its seven warnings as failures, and fixed them with three small ambiguities (V-1). No FAIL is open.

## 1. Document Control

| Field | Value |
|---|---|
| Spec path | `bugfix/full-loop-perf-round3` |
| Date | 2026-12-29 |
| Validator | An independent agent on `sonnet`, which wrote none of the rule text. The text was drafted and reviewed on `opus` and applied on `sonnet` |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Deployed Surface / AI Agent | `no` / `no`. No pre-deploy or eval gate applies |
| `test-report.md` | Absent: `/akili-test` was not run. The clause tests and the full suite were checked directly |

## 2. Summary

| Area | Result |
|---|---|
| Tasks | PASS, 3 of 3, each on attempt 1 |
| Requirements | PASS for all clauses after V-1 (1b, 2b and 2e were WARN before it) |
| Build integrity | PASS: results in `execution.md`, *Final evidence* |
| Protected files | PASS: no difference from `485be7f` |
| Design conformance | PASS: the shipped text equals `design.md` section 3, except one table separator |

## 3. Requirement Coverage

| Clauses | Evidence | Result |
|---|---|---|
| 1a to 1e, 2a to 2g, 3a and 3b for validate | `test/full-loop-perf-round3-decisions.test.js` | PASS |
| 3a, 3b, 4a to 4d, NFR-1 | `test/full-loop-perf-round3-handoff.test.js` | PASS |
| 5a, 5b, 6a to 6e, NFR-3 | `test/full-loop-perf-round3-ui.test.js` | PASS |
| NFR-2 | `git diff --exit-code 485be7f` over the four paths | PASS |

**Four runs walked by the validator.** A pre-approved validate on `main` with ten warnings; its archive with two lesson edits; the same archive on a branch while a `dev` pin exists; a UI task with a moving Delete button. None ends in an optional question. In the third, nothing shared is edited.

**Mutations:** 15 by the validator, 13 red. The two green ones add a contradicting sentence; no clause is lost.

## 4. Findings

| ID | Finding | Outcome |
|---|---|---|
| F-1 | "Follow-up" and "factual correction" could both apply to one mismatch | Fixed (V-1) |
| F-2 | Archive 4.3 and 4.4 still spoke of a menu and an offer with no exception | Treated as FAIL of 2b and 2e; fixed (V-1) |
| F-3 | "No extra probe" did not name the self-check | Fixed (V-1) |
| F-4 | The CHANGELOG said LITE is unchanged, but LITE UI tasks get the self-check | Treated as FAIL of NFR-3; fixed (V-1) |
| F-5 | "After the last task" could include a halted task | Fixed (V-1) |
| F-6, F-7 | `judgment.md` closed as APPROVED although J-11 and J-12 were not re-judged; `proposal.md` left out r4's T2 | Single-answer factual corrections, applied |

## 5. Open warnings

Each is `accepted by default (pre-approved mode)`.

| ID | Warning | Consequence | Follow-up |
|---|---|---|---|
| W-1 | No gain is measured | The target may still be missed | JC reruns the benchmark, with `/clear` before each phase |
| W-2 | A command cannot clear a session | A loop run in one session keeps today's specify cost | A separate proposal if phases should run in fresh subagents |
| W-3 | No test catches an added sentence that contradicts a rule | A later edit could do so unseen | Review stays the gate |
| W-4 | `/akili-test`, `/akili-resume` and `/akili-audit` got no `pre-approved` or handoff rule | They may still ask, or keep a full session | Outside the brief |
| W-5 | `akili-specify.md` has 1 byte left and `akili-execute.md` 2 | The next edit must trim first | Trim before the next change |

The Reviewers' advisories are in `execution.md`.

## 6. Archive Readiness

Ready: all tasks are `[x]`, no FAIL is open, warnings are accepted, drift is recorded.
