# Execution: Full-loop performance, round 2

| Field | Value |
|---|---|
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Order | T1 → T2 → T3 |
| Implementer / Reviewer | Sonnet / Opus (author ≠ auditor); no named agent wrappers in this repo |
| Suite runner | Split runner in the session scratchpad; its count equals `node --test` (4,219 on the base) |

## T1: `/akili-specify`, bounded interaction rules

| Step | Result |
|---|---|
| Attempt 1 | Text applied, 9 clause tests |
| Red 1, base files | 9 of 9 fail: `missing heading: Bounded interaction` (7), `expected one line starting: - **Interaction cases**`, the same for `- **Bounded interaction.**` |
| Red 2, "never narrow" → "narrow" | 1d fails: `missing: After that gate, never narrow a clause to fit the design` |
| Evidence re-run, attempt 1 (Leader) | VERIFIED: task set 240/240, full suite 4,228/4,228 |
| Review, attempt 1 | **FAIL**, 1 issue: the Step 1.2 trigger test stayed green with the trigger inverted, and with the policy row's "at Step 1.2" removed |
| Attempt 2 | Test only. Needles cover verb, path, section and condition; the same weakness fixed in 1a, 1e, 2a and 2b |
| Red, attempt 2 | Trigger inverted: `missing: When the work has UI, read …`. Policy phrase removed: `missing: *Bounded interaction* at Step 1.2` |
| Evidence re-run, attempt 2 (Leader) | VERIFIED: 240/240 and 4,228/4,228; `git diff --check` clean |
| Review, attempt 2 | **PASS** |
| Bytes | `akili-specify.md` 62,288 (< 62,289); `context-loading.md` 7,479 (≤ 7,500) |
| Gate | `auto-approved (pre-approved mode)` |

**Recorded advisories** (none becomes a task):

- Two sentences are not pinned by a test: "The exact focus position and row order are not specified" and "Leave out longer chains of events".
- No example separates a keyboard-access obligation from a choice of focus target, so "accessibility clauses are never limited" can be read two ways.
- The docs page says "usable by keyboard" without "reachable", and omits the 10-check guide and the `none` line.
- The final checklist of `akili-specify.md` has no item for interaction cases; the cap leaves 1 byte.
- "Workers follow their persona and brief" only implies the old "Workers do not".

## T2: `/akili-execute`, proportionate checks and one review round

| Step | Result |
|---|---|
| Attempt 1 | Text applied, 11 clause tests |
| Red 1, base files | 11 of 11 fail, among them `expected one line starting: - **Proportion:**` and `missing heading: Proportion` |
| Red 2 | "breaks no clause and" removed: only 3c fails. Trigger inverted: only the trigger test fails |
| Evidence re-run, attempt 1 (Leader) | VERIFIED: 354/354 and 4,239/4,239 |
| Review, attempt 1 | **FAIL**, 2 issues: the skills limit expired at attempt 3 and no report was asked to name its skills (a defect of the drafted text, DD-4); three obligations could be deleted with every test green |
| Attempt 2 | "any earlier report of this task"; the report request asks for the skills applied; needles added |
| Reds, attempt 2 | 5 mutations, 1 failure each, on the owning assertion |
| Evidence re-run, attempt 2 (Leader) | VERIFIED: 357/357 and 4,242/4,242; `git diff --check` clean |
| Review, attempt 2 | **PASS** |
| Bytes | `akili-execute.md` 58,789 (< 58,816) |
| 5a, NFR-1 | Pinned by existing tests: `full-loop-performance.test.js` 6a and 6c; `trim-commands.test.js` cap |
| Gate | `auto-approved (pre-approved mode)` |

**Recorded advisories** (none becomes a task):

- The Step 2 pseudocode and the docs page's continuation case do not name the `left to the gate` exception; *Gate* row 3 settles it.
- A checkpoint respawn inside attempt 2 or 3 gets the original brief, which may say `skills: none`, while *Proportion* says a respawn is not covered.
- When the owed item is the earlier browser suite itself, the continuation names it and *Proportion* leaves it to the gate; the gate decides.
- The floor text for LITE is cited by file name; the Leader has to paste it for a Reviewer. It is not said whether it covers an older Standard design with no list.
- The Reviewer and Verifier are bound by *Checks of a UI task*, but no step copies those limits into their briefs.
- The docs page omits that the author also runs the suite when a finding concerns it.
- The closed-list reason for the `Falsifier` line does not mention the removed provenance note.

## T3: `/akili-validate`, the engine question and the release note

| Step | Result |
|---|---|
| Attempt 1 | Text applied, 8 clause tests, docs, CHANGELOG, bridge 2.5 |
| Red 1, base files | 8 of 8 fail on missing lines or needles |
| Red 2 | 4 mutations (4a, 4b, 4d, 4f): each fails only its own test |
| Evidence re-run, attempt 1 (Leader) | VERIFIED: 388/388 and 4,250/4,250; protected-files diff exit 0 |
| Review, attempt 1 | **FAIL**, 2 issues, tests only: the engine half of 4g was not pinned; two readiness bullets were searched in the whole file |
| Attempt 2 | Both pinned in their own section |
| Reds, attempt 2 | Engine row "Do not ask": only 4g fails. WARN bullet moved: only 4d fails |
| Evidence re-run, attempt 2 (Leader) | VERIFIED: 388/388 and 4,250/4,250; protected-files diff exit 0; `git diff --check` clean |
| Review, attempt 2 | **PASS** |
| Gate | `auto-approved (pre-approved mode)` |

**Recorded advisories** (none becomes a task):

- No outcome is stated when a check repeated after a reviewed fix still fails; "starts at 1" could be read as a new count each time.
- A validation fix belongs to no task, but the Step 2.4 HALT marks a task and may restore the tree. Its blanket restore applies only when nothing else is uncommitted, so an uncommitted `validation-report.md` selects the scoped restore.
- With both a row 1 and a row 2 finding, the text does not say whether to fix before stopping.
- If the user already said no in the session, `not asked` would be a false record; plain `declined` fits.
- The Modern Web Guidance consent question can still stop a pre-approved validation.

## Summary

| | Estimate | Actual |
|---|---|---|
| Tasks | 3 | 3 |
| Review rounds | 6 | 6 |
| Authored lines (`.claude`, added) | 80 | 88 |
| Test lines (added) | 300 | 328 |
| Prose lines (docs, CHANGELOG, added) | 45 | 30 |

All three first reviews failed for the same reason: a clause test that stayed green with its rule inverted, moved or cut.

**Author and auditor.** The Leader (Opus) drafted the rule text, a Sonnet worker applied it and wrote the tests, and Opus reviewed. The check of the text by another model is judge B (Sonnet) in `judgment.md`.
