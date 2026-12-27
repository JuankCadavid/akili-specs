# Design: Overlapping-Message Rule And Pre-Review Check Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Depth | Standard |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)` |
| Phase 2 gate | see §9 |

## 2. Executive Summary

Four command and docs surfaces change, by addition. The overlap rule has one full text, in `/akili-specify` Step 2.2; the task rule and the constitution point to it. The pre-review gate is a short block next to the existing re-run paragraph. It cites that paragraph and adds only what is missing: what the gate covers, the four outcomes, and its place in the numbered steps.

## 3. Premise Ledger

7 verified · 0 `UNVERIFIED`
Blast-radius triggers: `consumer` (numbered steps and command text that tests and docs read). No user action, shared state or lifecycle is changed.

"T5 log" is `~/Development/akili-bench/arm-full-r1/docs/specs/archive/2026-12-27-changes--todo-app/execution.md`, outside this repository.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | No shipped text states how overlapping results in one message area combine | existence | `grep -rniE "message area\|overlapping\|status message" .claude/commands .claude/templates docs/*.md` → 0 hits | `8d74473` | FR-1 is unnecessary. High | — |
| P-2 | T5's checks passed, and were re-run by the Leader, on every failed attempt | data-env | T5 log, lines 301 to 371: attempts 1, 2 and 3 each read "Evidence re-run (Leader, inline): VERIFIED" and then a Reviewer **FAIL** | bench `d29bb7a` | DD-1 and DD-3 change. High | — |
| P-3 | The package ships no `design.md` template; `/akili-constitution` Step 7 item 2 describes what the project's template holds | location | `ls .claude/templates` (no `design.md`); `.claude/commands/akili-constitution.md:350` | `8d74473` | The rule goes to a file instead. High | — |
| P-4 | The loop pseudocode already puts the re-run before the Reviewer, and the numbered steps omit it | location | `.claude/commands/akili-execute.md:148-156` against `:259-277` (items 0, 1, 2) | `8d74473` | DD-3 changes. High | — |
| P-5 | A red or different re-run is already an implicit FAIL that uses an attempt | other | `.claude/commands/akili-execute.md:242` | `8d74473` | FR-4 changes. High | — |
| P-6 | Only item 0 of the Step 2.3 numbered steps is cited by number, so later items may be renumbered | consumer | `grep -rnE "Step 2\.3 item\|item [0-9]\b.*Step 2\.3\|2\.3.{0,20}item" .claude docs/*.md test AGENTS.md` → 1 hit, `akili-execute.md:440`, item 0 | `8d74473` | A pointer goes stale. Low | — |
| P-7 | No test pins the text of the edited sentences | consumer | `grep -nE "evidence re-run\|re-execut\|conformance Reviewer with\|Extracts the\|Checks the report" test/*.js` → 1 hit, `streamline-gates-reviews.test.js:356`, on the *Review round* bullet, which stays | `8d74473` | A test must change. Low | — |

## 4. Surfaces

| File | Site | Change |
|---|---|---|
| `.claude/commands/akili-specify.md` | Step 2.2, *Guidelines* | New bullet: the overlap rule (§5.1) |
| same | Step 3.2, *Task quality rules* | New bullet: the checks (§5.2) |
| same | *Verification Checklist* | One item for both |
| `.claude/commands/akili-constitution.md` | Step 7, item 2 | The rule's sentence in the frontend section, naming Step 2.2 as its definition |
| `.claude/commands/akili-execute.md` | Step 2 loop | The re-run line names the gate and its not-green branch |
| same | Step 2.3, after *The evidence re-run* | New block: **Pre-review gate** (§5.3) |
| same | Step 2.3, numbered steps | New item 2, the gate; the spawn becomes item 3 and its brief gains the re-run's result |
| same | Step 2.4, *Evidence Re-Run Never Waived* | One sentence: no Reviewer before the gate is green |
| `docs/flow.md` | §6 *Loop*, and the example session | The gate line |
| `CHANGELOG.md` | *Unreleased* | Entry |
| `test/pre-review-gate.test.js` | new | Contract tests |

No persona file changes, so `digests.json` and the `since=` markers stay as they are. No data model, API or backend module exists here.

## 5. Rules

### 5.1 Overlapping results (FR-1)

- **Trigger:** a message area with more than one source; a background refresh and a late response are sources.
- **Content:** how overlapping results combine, what clears them, what is never dropped. A list of messages one by one does not answer it.
- **States:** UI with no such area → one line, `Shared message areas: none — <reason>`. No UI → nothing is written.
- **Evidence:** the bench spec, cited once, in the repository's usual parenthesis form.

### 5.2 Checks for the rule (FR-2)

The task that builds or changes the area lists, in its own Verification, automated checks for:

| Check | T5 defect it answers |
|---|---|
| Each pair of sources that can overlap, in both arrival orders | Attempts 1 and 2 |
| The same result twice | T5 advisory |
| A message whose text contains another's | Attempt 3 |
| What clears the area | — |

One result is held back so that the overlap is real. Sources on one code path may share a check, and the task says which. The checks are never deferred to a later task.

### 5.3 Pre-review gate (FR-3)

- **Covers:** every automated check in the task's Verification and every suite in `Consumers`, all of them on each attempt, and nothing the task does not name. Manual checks and reads stay with the Reviewer.
- **Deterministic:** a command with a pass/fail result. **Reproducible:** a non-author can run it from the report alone (command, script path, setup).
- **Outcomes:** the four rows of FR-3's *Outcomes* scenario, with every obligation of each cell.
- **Two limits:** a red check is never repeated until it passes; durations and timestamps are not results.

## 6. Design Decisions

| ID | Decision | Rejected | Reason |
|---|---|---|---|
| DD-1 | Connect the design rule to the checks of the building task | The gate alone | P-2: green checks that miss the case would pass any gate |
| DD-2 | The rule's one definition is in `/akili-specify` | A definition in the constitution | A project with an older template still gets it |
| DD-3 | The gate cites the existing re-run and leaves it as it is | A second set of runs before the Reviewer | P-4 and P-5: the run exists; a second one costs time and proves nothing new |
| DD-4 | A check that cannot run stops the task without using an attempt | Counting it as FAIL; sending the Reviewer anyway | Nothing was shown to be wrong, and the brief asks for checks that ran and passed |
| DD-5 | No persona edit | Restating the gate in `leader.md` | The Leader reads the command on every run; a copy can drift |

No decision reverts delivered behavior, so there is no reversion to challenge. DD-4 settles a case the text left open.

## 7. Clause Walk

Rows walked: 11 (four outcome rows, five §5.2 and §5.3 rules, two §5.1 states). Rows fixed: 0.

| Row | Clause it implements |
|---|---|
| Green | "`VERIFIED`; *Review intensity* then decides whether a Reviewer is owed" |
| Red or different | "`MISMATCH`: implicit FAIL, one attempt used, no Reviewer" |
| Cannot run | "Not green: no Reviewer and no attempt used" |
| No automated check | "the Reviewer is owed as today" |
| Never repeated until green | "AND IT MUST NOT turn a red result green by repeating it" |
| Nothing the task does not name | "BUT it must NOT add a check that the task does not name" |
| Never deferred | "BUT the checks must NOT be left for a later task or for the Reviewer to find" |
| Held back | "AND IT MUST make the results really overlap" |
| Shared check | "when the task says which" |
| No such area | "the UI section says so in one line with the reason" |
| No UI | "a design with no UI must NOT be asked for anything" |

## 8. Budget

| Row | Estimate |
|---|---|
| Tasks | 4 |
| Authored lines | 35 |
| Review rounds | 8 |
| Test lines | 170 |
| Prose lines | 15 |
| Copied lines | 0 |

Rollback: revert the commits. Nothing is migrated or stored.

## 9. Phase 2 Gate

Pending judgment-day.
