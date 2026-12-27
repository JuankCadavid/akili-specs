# Requirements: Trim two command prompts and make the review skip usable

**Conditional text moves out of two commands without losing a rule, and a low-risk task that proves itself closes without a Reviewer.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-commands-and-review-intensity` |
| Type | Change |
| Deliverable | software |
| AI Agent | no |
| Deployed Surface | no — an npm package of prompts, docs and tests |
| Depth | Standard |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)`, inherited |
| Base commit | `8d74473` |
| Requirements gate | `auto-approved (pre-approved mode)` |

## 2. Glossary

| Term | Meaning |
|---|---|
| Reference | A file under `.claude/skills/software-architect/references/` that a command reads by path at a stated moment |
| Trigger | The event that makes a run read a Reference |
| Skip | A task closed with a `## REVIEW_SKIPPED` record |
| Predicate | The *Review intensity* conditions and overrides in `/akili-execute` Step 2.3 |

## 3. Functional Requirements

### FR-1: Conditional text is read on demand

Both commands SHALL keep every rule a normal run applies, and SHALL move text that only some runs need into References.

- **1a** GIVEN a run with no worker failure, checkpoint, HALT or pivot, WHEN `/akili-execute` runs, THEN it needs no exception Reference.
- **1b** GIVEN a trigger, THEN the command names it, the Reference path and the section to read, AND the hard rule that applies at that moment stays in the command.
- **1c** GIVEN a Reference that cannot be read, THEN the command stops that path, reports the file and names `akili update`, BUT it must NOT continue from memory.
- **1d** Host files, personas and docs that cite a moved block by name MUST still find that name in the command.

### FR-2: No rule is lost

- **2a** GIVEN the base commit, WHEN each command is compared with the new command plus its References, THEN every base line is present verbatim, or is on a closed list of intended rewrites kept in the test, each with its reason.
- **2b** The moved text MUST NOT also stay in the command: one rule, one place.

### FR-3: The predicate can be met by a low-risk task

The predicate SHALL be:

| # | Condition |
|---|---|
| 1 | The falsifier was executed on the finished code and seen red (unchanged) |
| 2 | Every check is fully deterministic (unchanged) |
| 3 | `Consumers` reads `none`, or names only test files that the evidence re-run ran green |
| 4 | Every Done criterion was confirmed by the non-author re-run, with a command and its result recorded per criterion |
| 5 | No override applies |

Overrides (a), (d), (e), (f) and (g) stay word for word. Two change:

| # | New text |
|---|---|
| b | Fires when the task **changes** an enumeration, contract, exported symbol, selector, DOM hook or event that something outside the task already reads; or when it serves or writes an external contract (an API response, an emitted event, a stored format), new or changed. A new internal symbol whose only readers are later tasks of this spec does not fire it |
| c | Fires when the task produces derived evidence that a later gate relies on **without re-running it** |

The `Review` field decides who may skip:

| Value | Effect |
|---|---|
| `skip-eligible` | The plan expects the predicate to be proved |
| `checklist` | A Reviewer runs unless the predicate is proved |
| `full`, `lenses` | Always reviewed |
| absent on one task, or in the whole file | Always reviewed |

- **3a** GIVEN a `checklist` task that adds pure functions with executed falsifiers, no consumers and later tasks as only readers, THEN it closes as `REVIEW_SKIPPED`.
- **3b** GIVEN a task that adds or changes an HTTP response, THEN a Reviewer runs, whatever its field says.
- **3c** GIVEN any FAIL on the task, THEN every later attempt gets a Reviewer.
- **3d** GIVEN a Done criterion that only a reading can confirm, THEN condition 4 fails and a Reviewer runs.
- **3e** GIVEN a task that looks simple but fails a condition, THEN a Reviewer runs, BUT the Leader must NOT waive it on judgment.
- **3f** The evidence re-run MUST still run on every task.

### FR-4: A skip stays visible

- **4a** GIVEN a skipped task, WHEN a later task that depends on it is reviewed, THEN that Reviewer's brief names the skipped task and its files.
- **4b** GIVEN a skip, THEN its record holds the result of each Done criterion.
- **4c** GIVEN the tasks gate of `/akili-specify`, THEN it lists `skip-eligible` and `checklist` tasks as those that may close without a Reviewer.

## 4. Non-Functional Requirements

- **NFR-1 Size.** `akili-execute.md` SHALL be at most 55,100 bytes and `akili-specify.md` at most 58,400: at least 25% below 73,520 and 77,862. A test pins both.
- **NFR-2 Contained.** No edit to `bin/`, `.claude/templates/`, or a command other than these two. No new skill, so skill counts do not change.
- **NFR-3 No unmeasured claim.** Shipped text gives measured change only as `[TBD % after post-fix benchmark rerun]` until the rerun. Targets are called targets. Prompt size is already measured and may be stated.
- **NFR-4 Measured performance (JC, 2026-12-27).** A rerun of the same full loop and prompt is compared with `arm-full-r1`:

| Metric | Baseline | Target | Change |
|---|---|---|---|
| Execute, tokens | 35.03M | 33.6M or less | at least 4% lower |
| Execute, time | 68.1 min | below baseline | lower |
| Review rounds on `checklist` and `skip-eligible` tasks that pass first time | 2 of 2 | 0 | 100% lower |
| Full loop, tokens | 53.34M | below baseline | lower |
| Full loop, time | 107.3 min | below baseline | lower |
| Human stops | 5 | 5 or fewer | not worse |
| Acceptance | 14/14 | 14/14 | no loss |
| Defects found later in a skipped task | 0 | 0 | no loss |

  - The 4% is derived: about 0.4M from the shorter prompt over 76 Leader turns, and about 1M from two fewer reviews and their Leader turns. It is the agent's proposal; JC may change it.
  - One run per arm. Attempt counts vary between runs, so execute totals are also given per attempt.
  - Two sibling specs ship toward the same baseline. A combined rerun measures the three together, and the announcement must not credit this one alone.
  - A missed target is reported with its real number. The target is not edited to fit.
- **NFR-5 Announcement draft.** `CHANGELOG.md` *Unreleased* carries a performance entry with the baseline, the targets and the placeholder. No released section may hold the placeholder.

## 5. Defect Classes And Gates

| Class | Gate |
|---|---|
| A rule lost or duplicated in the move | content test against the base commit (FR-2) |
| A pointer to a missing file or section | contract test (FR-1) |
| A reader skips a risky task | held-out walkthrough by an agent that did not write the text; Reviewer |
| A sentence elsewhere still states the old predicate | Reviewer; consumer search |
| No real saving | the NFR-4 rerun. Open until then: `/akili-validate` reports `WARN` |

## 6. Requirement Index

FR-1 on demand · FR-2 nothing lost · FR-3 predicate · FR-4 visible · NFR-1..5
