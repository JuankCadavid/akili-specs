# Requirements: Close the Review-Intensity Trial

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/close-review-intensity-trial` |
| Depth | Lite |
| Type | Change |
| Deliverable | software (methodology text) |
| AI Agent | no |
| Deployed Surface | no — one sentence of a prompt, a changelog note and a test; nothing here runs in a deployed environment |
| Approval Mode | `pre-approved` (JC, 2026-12-26), quoted in `proposal.md` |
| Baseline | `npm test` at `501dae9`: 3845 tests, 3845 pass, scratch `HOME` |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

## 2. Executive Summary

The trial announced in 2.27.0 is closed with the verdict **not exercised, no escaped defect**. `/akili-execute` says so in one sentence, `CHANGELOG.md` records the data, and the predicate does not change.

## 3. Glossary

| Term | Meaning |
|---|---|
| Predicate | The *Review intensity* rule of `/akili-execute` Step 2.3: four conditions and overrides (a) to (g) |
| Claim | A task whose `Review` field says `skip-eligible` |
| Skip | A task closed with a `## REVIEW_SKIPPED` record instead of a Reviewer verdict |
| Escaped defect | A defect found later in a task that was skipped |

## 4. System Context & Scope

Measured 2026-12-26 at `501dae9`, over `docs/specs/archive/` folders dated 2026-09-29 or later:

| Measure | Value | How |
|---|---|---|
| Specs with a `tasks.md` | 55 (56 folders; the discarded `review-intensity-trial-terms` has none) | folder walk |
| Of those, specs with at least one per-task `Review` value | 52 (none: `premise-ledger`, `impeccable-design`, `mcp-separation`) | parser over all three forms: table row, list item, task-table column |
| Per-task `Review` values | 410: `full` 252, `checklist` 150, `lenses` 5, `skip-eligible` 3 | same parser |
| Claims | 3: `review-intensity-routing` T6 (the spec that wrote the rule), `archify-diagrams` T5, `video-deliverable-track` T12 | same parser, cross-checked with `grep -rn "skip-eligible" docs/specs/archive/*/tasks.md` |
| Claims refused by the predicate and reviewed | 3 of 3 | each spec's `execution.md`: condition 2 for T6; condition 3 and override (a) for T5; condition 2 and override (c) for T12 |
| Skips | 0 | `grep -rl '^## REVIEW_SKIPPED' docs/specs/archive docs/specs/changes` → 0 files |
| Escaped defects | 0, because no task was skipped | follows from the row above |

Out of scope: the conditions, the overrides, `skip-eligible`, `REVIEW_SKIPPED`, the `Review` field, personas, and any measurement in product projects.

## 5. Stakeholders

Leaders who read `/akili-execute`; maintainers who read the changelog.

## 6. Functional Requirements

### FR-1: The command states that the trial is closed

`/akili-execute` Step 2.3 SHALL state in one sentence, inside the *Review intensity* block, that the trial is closed and the predicate remains a standing option.

#### Scenario: A Leader reads the block

- GIVEN a Leader evaluating *Review intensity*
- WHEN it reads the block
- THEN it learns that the trial is closed and the predicate remains a standing option
- BUT the sentence must NOT add, remove or relax a condition or an override
- AND it must NOT present zero escaped defects as evidence that skipping is safe; it names the AKILI-SPECS repository as the scope of the verdict
- AND the four conditions and the overrides MUST be byte-identical to `501dae9`

### FR-2: The changelog records the verdict and its data

`CHANGELOG.md` `[Unreleased]` SHALL carry a note with the verdict and the data of §4.

#### Scenario: A maintainer looks for the trial's result

- GIVEN the 2.27.0 note that announced the trial
- WHEN the maintainer searches the changelog for its outcome
- THEN the note gives the verdict *not exercised, no escaped defect*, the closing date (2026-12-26, the day Option A was approved), the 55 specs measured, the three claims and the zero skips
- AND it MUST say that no data was collected from product projects
- BUT it must NOT present zero escaped defects as evidence that skipping is safe
- AND the 2.27.0 section MUST stay unchanged

### FR-3: A contract test pins both texts

The suite SHALL fail when the sentence or the note is removed or loses its verdict.

#### Scenario: The next release is cut

- GIVEN the note has moved from `[Unreleased]` to a version section
- WHEN the suite runs
- THEN the test still finds the note and passes

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | Every number in the note is a §4 value (KZ-002) |

**Defect classes and their gates**

| Class | Gate |
|---|---|
| Sentence or note missing | contract test (FR-3) |
| A predicate byte changed | `git diff 501dae9 -- .claude/commands/akili-execute.md` shows one added line and no removed line |
| Wrong number in the note | the Reviewer compares it with §4 and re-runs the searches |
| Sentence read as a change of behavior, or either text read as proof that skipping is safe | no automated check; the Reviewer reads both |
| Missing product-data statement in the note | contract test (FR-3) |

## 8. Requirement ID Index

FR-1, FR-2, FR-3, NFR-1.
