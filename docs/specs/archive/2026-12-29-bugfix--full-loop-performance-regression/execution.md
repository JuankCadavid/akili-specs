# Execution: Full-loop performance regression

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Base | `9bb181c`, the commit before the first task |
| Baseline suite | 4,129 tests, 0 failures, at `2a66e1a` |
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Models | Leader Opus, Implementer Sonnet, Reviewer Opus |
| Personas | `.agents/` copied from the main checkout and updated with `doctor --agents --fix` |

## 2. Task Execution History

### T1: `/akili-execute` — PASS

- **Attempts:** 1. Implementer Sonnet, Reviewer Opus.
- **Files:** `akili-execute.md`; `execute-exceptions.md`; `docs/commands/akili-execute.md`; `docs/flow.md`; `test/full-loop-performance.test.js` (new); `test/trim-commands.test.js`
- **Requirements:** 2c, 2d, 2e, 4a to 4c, 5c, 6a, 6c, NFR-1, NFR-2
- **Implementer evidence:** the six named test files pass. Falsifier 1 (base files): `pass 2`, `fail 15`, "missing: Run each command once, or as often as the task asks"; the two passes are 6a and 6c. Falsifier 2 ("limits the audit"): 4c fails. Its first try at falsifier 1 placed no base file because of a shell error; the figures are from the corrected run.
- **Leader re-run:** full suite 4,146 pass, 0 fail (4,129 plus 17 new); 58,814 bytes; `git diff --check` clean; protected files unchanged against `9bb181c`; both rules files byte-equal to the judged text
- **pre-review gate:** VERIFIED
- **spawns:** Implementer 1, Reviewer 1. **checkpoints:** 0
- **Reviewer:** `STATUS: PASS`, no blocking finding
- **Correction logged:** T1's Falsifier and Disqualifier now except 6a and 6c, which keep base wording. Source: the Reviewer's first advisory. No scope change.

Advisories, recorded and not worked in:

| ID | Where | Note |
|---|---|---|
| A-1 | *Command-settled fields* | "such a Done criterion" can be read as "without a command the task wrote". Errs toward an extra review |
| A-2 | Step 2 loop | The row 3 branch does not name the missing falsifier red; the *Falsifier* bullet and *Gate* row 3 do |
| A-3 | *Gate* row 3 | No "or older", and no outcome when the author says a falsifier could not run |
| A-4 | `docs/flow.md`, `docs/commands/akili-execute.md` | Two shortenings: "or as often as the task asks", "or older" |
| A-5 | Test file | Two docs lines have no needle |

### T2: `/akili-specify` — PASS

- **Attempts:** 1, plus one continuation. Implementer Sonnet, Reviewer Opus.
- **Files:** `akili-specify.md`; `specify-verification.md`; `docs/commands/akili-specify.md`; `test/full-loop-performance.test.js`; `test/trim-commands-gaps.test.js`
- **Requirements:** 1a to 1d, 2a, 2b, 2f, 5a, 5b, NFR-1, NFR-2
- **Implementer evidence:** the four named test files pass. Falsifier 1 (base files): all 13 new tests fail, "missing heading: Bundling". Falsifier 2 ("lightest"): 1b fails.
- **Continuation:** the Implementer reported that the judged text did not say FR-5b's "must NOT be reworded". "never reworded" was added and pinned; the old wording fails 5b. No attempt used.
- **Leader re-run:** full suite 4,159 pass, 0 fail (4,146 plus 13 new); 62,272 bytes; `git diff --check` clean; protected files unchanged against `9bb181c`
- **pre-review gate:** continuation, then VERIFIED
- **spawns:** Implementer 1 (continued once), Reviewer 1. **checkpoints:** 0
- **Reviewer:** `STATUS: PASS`, no blocking finding

Advisories, recorded and not worked in:

| ID | Where | Note |
|---|---|---|
| A-6 | Skip-claim line | Read alone it could move a `lenses` task to `full`; the sentence before it limits it to the other two values |
| A-7 | *Keep apart* | Calls the one-screen rule a Step 3.2 rule; it lives in `design-routing.md`, *Sizing note* |
| A-8 | *Bundling* evidence | Leaves out T5's later reopening (one more run and review) |
| A-9 | Item 9 evidence | 22 to 29 are the Leader's counts; the Implementer ran slightly fewer |
| A-10 | Test 1a | Its needle would survive "never goes in" |

### T3: `impeccable-bridge` and release note — PASS

- **Attempts:** 2. Implementer Sonnet, Reviewer Opus.
- **Files:** `impeccable-bridge/SKILL.md`; `references/design-routing.md`; `docs/skills/impeccable-bridge.md`; `CHANGELOG.md`; `test/full-loop-performance.test.js`; the version assertions in `test/impeccable-bridge.test.js` and `test/modern-web-guidance.test.js`
- **Requirements:** 3a to 3d, 6b, NFR-3
- **Attempt 1:** seven named test files pass. Falsifier 1 (base files): 31 pass, 6 fail, "missing heading: Established system"; 6b keeps base wording and passes. Falsifier 2 ("any condition"): 3b and the first 3a test fail. Leader re-run: 4,166 pass, 0 fail (4,159 plus 7 new).
- **Reviewer, attempt 1:** `STATUS: FAIL`. The bridge intro said Impeccable's skill "is always read first", against the new "Not read again".
- **Attempt 2:** the intro and the same sentence in `docs/skills/impeccable-bridge.md` point to the exception. The platform reference at ENV-3, an advisory of the same review, was added to *Still owed*, because leaving it out would drop an existing check. Old wording: 3c and 3d fail.
- **Leader re-run, attempt 2:** full suite 4,166 pass, 0 fail; `git diff --check` clean; protected files unchanged against `9bb181c`; `verify:cli` and `pack:dry-run` pass
- **pre-review gate:** VERIFIED, both attempts
- **spawns:** Implementer 1 (continued once), Reviewer 1 (continued once). **checkpoints:** 0
- **Reviewer, attempt 2:** `STATUS: PASS`

Advisories, recorded and not worked in:

| ID | Where | Note |
|---|---|---|
| A-11 | *Established system* | Does not tell a new worker to read the named sections of the design files; only the general brief does |
| A-12 | *Done criteria* | Does not ask for the craft floor line that condition 2 needs; step 8 does |
| A-13 | `CHANGELOG.md` | Two shortenings: craft floor and `polish` still read by default; three listed reasons keep work apart, not any |
| A-14 | Docs page | Leaves out that the earlier task's log must name the craft floor and `polish` |
| A-15 | Tests 6b, 3d | 6b only catches the new phrases; no needle covers the Step 0 record |

### T1 reopened after validation (W-1) — PASS

- **Why:** the skip run never told the Leader to undo the falsifier's change. With no Reviewer to follow, a mutation could have been committed.
- **Files:** `akili-execute.md` (*Falsifier* bullet), `docs/commands/akili-execute.md`, `CHANGELOG.md`, both spec test files
- **Implementer evidence:** old wording fails 2d and the docs test ("missing: run it once yourself, restore the tree…")
- **Leader re-run:** full suite 4,178 pass, 0 fail (4,166 plus the Tester's 12); 58,815 bytes; protected files unchanged; `verify:cli`, `pack:dry-run`, `git diff --check` clean
- **pre-review gate:** VERIFIED. **Reviewer:** `STATUS: PASS`
- **Advisories:** A-16, `git diff` omits untracked files, so "same diff" does not see a mutation in a new file. A-17, one repeated needle in test 2d.

**Correction logged:** T3's Falsifier and Disqualifier now except 6b, as T1's do for 6a and 6c. Source: validation W-3. No scope change.

### Spawns

Tokens are the host's figure per agent, continuations included.

| Agent | Turns given | Tokens | Ended |
|---|---|---|---|
| Judges A, B | 2 each | 150,034; 117,273 | completed |
| T1 Implementer, Reviewer | 2 each | 139,035; 112,806 | completed |
| T2 Implementer, Reviewer | 2; 1 | 117,187; 107,780 | completed |
| T3 Implementer, Reviewer | 2 each | 120,911; 107,332 | completed |
| Tester, validator, walkthrough | 1 each | 126,605; 137,617; 82,699 | completed |

## 3. Budget

| Row | Estimate | Actual |
|---|---|---|
| Tasks | 3 | 3, one reopened |
| Authored lines | 60 | 60 |
| Review rounds | 6 | 5 |
| Test lines | 200 | 460 |
| Prose lines | 40 | 33 |
| Copied lines | 0 | 0 |
