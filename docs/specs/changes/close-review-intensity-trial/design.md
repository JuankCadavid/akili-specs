# Design: Close the Review-Intensity Trial

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/close-review-intensity-trial` |
| Depth | Lite |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

## 2. Executive Summary

One list item in the *Review intensity* block, one changelog bullet, one test file.

## 3. Premise Ledger

Verified: 6 · `UNVERIFIED`: 0 (High 0, Low 0).
Blast-radius triggers: `consumer` fires (rules text that other files cite). `live-path` and `shared-state` do not: no user action or shared code changes.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The predicate is defined once, in Step 2.3 | location | `.claude/commands/akili-execute.md:214-239` ("defined **here, and only here**", line 224) | `501dae9` | The sentence needs a second site. High | — |
| P-2 | The only shipped text that announces the trial is the 2.27.0 note | existence | `grep -rniE "\btrial" .claude/commands .claude/templates .claude/skills/kaizen docs/flow.md docs/model-routing.md AGENTS.md README.md docs/overview.md` → 4 hits, all in `docs/model-routing.md`, about vendor trials and an effort trial; the announcement is `CHANGELOG.md:687`, repeated in `releases/v2.27.0.md:19` | `501dae9` | More edit sites. Low | — |
| P-3 | No task was skipped | data-env | `grep -rl '^## REVIEW_SKIPPED' docs/specs/archive docs/specs/changes` → 0 files | `501dae9` | The verdict changes. High | — |
| P-4 | Three tasks claimed `skip-eligible`, and each was reviewed | data-env | `docs/specs/archive/2026-09-29-changes--review-intensity-routing/execution.md:581`, `2026-10-18-changes--archify-diagrams/execution.md:129`, `2026-10-18-changes--video-deliverable-track/execution.md:344` | `501dae9` | The note is wrong. Low | — |
| P-5 | No test pins the text of the *Review intensity* bullets | consumer | `grep -rln "Review intensity" test --include='*.test.js'` → 0 files | `501dae9` | An existing test needs an edit. Low | — |
| P-6 | Changelog tests must survive a release cut: they read the newest section that states the value | other | `AGENTS.md`, *Repository Purpose*, the `bin/persona.js` / `test/` bullet | `501dae9` | The test breaks at release. Low | — |

## 4. Text

**DD-1. A list item after "defined here, and only here" (FR-1).** It sits outside both tables, so neither changes. Text:

> - **Standing option.** The trial this predicate shipped with in AKILI-SPECS 2.27.0 is closed (*not exercised, no escaped defect*: no task in the AKILI-SPECS repository was ever skipped, so the verdict says nothing about how safe a skip is), and the predicate remains a standing option with its conditions and overrides unchanged.

It carries no date and no counts; those live in the changelog, where they do not go stale. This departs from proposal §5, which put a date in the sentence. Rejected: a paragraph above the conditions table, which every run would read before the rule itself.

**DD-2. One bullet under `[Unreleased]` → `### Changed` (FR-2).** Lead: `**The Review intensity trial is closed: not exercised, no escaped defect.**` It then states the closing date (2026-12-26, not the 2026-10-31 of the unapproved draft), what ends, the §4 data, why zero defects proves nothing, and the missing product data.

**DD-3. `test/review-intensity-trial-closed.test.js` (FR-3).** It finds the *Review intensity* block first and asserts inside it. For the changelog it takes the first section in document order that contains the lead (P-6). An environment variable points it at a scratch copy, as `test/streamline-gates-reviews.test.js` does. The test does not freeze the predicate: a later approved spec may change it.

No reversion: the trial's revert clause ends because the trial ends, and no shipped behavior is removed.

## 5. Budget

| Row | Estimate |
|---|---|
| Tasks | 1 |
| Authored lines | 1 |
| Review rounds | 2 |
| Test lines | 60 |
| Prose lines | 1 |
| Copied lines | 0 |

Clause walk: 3 decisions walked against FR-1 to FR-3, 0 fixed.
