# Proposal: Trim two command prompts and make the review skip usable

**Recommendation (Option A):** move detailed text of `/akili-specify` and `/akili-execute` into reference files read at a stated moment, and correct the two override rules that make *Review intensity* fire on every new task. Both prompts shrink by at least a fifth. In execute the moved text is mostly for exceptions a normal run never meets. In specify, 17.0 of the 21.0 KB moved is still read by every full run, only later. The benchmark supports a saving of about 2% of execute tokens, and the targets say so.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-commands-and-review-intensity` |
| Type | Change |
| Deliverable | software (methodology text, reference files, tests) |
| Stack (detected) | `none detected` for a packaged skill: `package.json` → no packaged skill |
| Requirement source | JC's brief of 2026-12-27 and `~/Development/akili-bench/progress.jsonl` |
| Visual source | none |
| Source questions | skipped — supplied by the brief (pre-approved mode) |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)` — "Si por favor inicia !!!!", auto-approve routine gates and drive to tested, validated local commits |
| Hard rules | Local commits only: no push, PR, merge, tag, release, npm publish or `akili update`. Never `screencapture`. English only |
| Proposal gate | `auto-approved (pre-approved mode)` |
| Depends on | none |
| Parallel-safe | no — `changes/quick-routing-and-lite-profile` and `changes/design-template-and-pre-review-checks` edit the same two commands on other branches |

## 2. Problem / Current Behavior

| Fact | Source |
|---|---|
| `akili-execute.md` is 73,520 bytes and `akili-specify.md` 77,862 | `wc -c .claude/commands/*.md` at `8d74473` |
| The full loop took 107.3 min, 53.34M tokens and 5 stops; execute took 68.1 min and 35.03M tokens, with 10 review rounds on 6 tasks and 0 skips | `progress.jsonl`, `arm-full-r1` |
| T1 and T6 were planned as `checklist` and still got a Reviewer. T1's record gives the reason: it "defines the exports that T3 consumes" | the arm's archived `execution.md:59`, `tasks.md` |
| T5 alone took 4 of the 10 rounds, on real defects | same file, `:513-519` |
| In the AKILI repository, 410 `Review` values produced 3 `skip-eligible` claims and 0 skips | `CHANGELOG.md`, *The Review intensity trial is closed* |

**Correction to the brief.** It says the prompts were re-read across 322 turns. In the transcripts only the Leader holds the command text; workers never load it. Execute had 76 Leader turns, 19.35M tokens, at about 250k tokens of context per turn. The execute prompt accounts for about 18.4k × 76 = 1.4M tokens, 4% of the phase. All 14 Reviewer spawns together used about 1.7M, 5%. The rest is Implementer work and the Leader's own accumulated context, which this spec does not change.

## 3. Proposed Outcome

- Every run starts from a shorter prompt. Exceptional paths (a worker dies, a checkpoint, a HALT, a pivot, a video or agent spec) read one named file when they happen.
- A low-risk task that proves itself closes without a Reviewer. A risky one is reviewed as today.
- The release can state measured figures against the 2026-12-27 baseline, and until the rerun it states a placeholder.

## 4. Scope and Non-Goals

**In:** the two commands, new reference files, the *Review intensity* predicate, the `Review` field guidance, docs that describe either, tests, `CHANGELOG.md`.

**Out:** the 3-attempt ceiling, the non-author evidence re-run, parallel lens reviewers, budget thresholds, personas, `bin/`, other commands' size, the benchmark rerun itself.

## 5. Visual Reference

- Source: None. Methodology text only.

## 6. Requirement Delta Preview

- **ADDED:** on-demand references with a trigger and a missing-file rule; a done-criteria check before a skip; a link from a skipped task to the next review; performance targets.
- **MODIFIED:** overrides (b) and (c), condition 3, and who may claim a skip.
- **REMOVED:** nothing.

## 7. Options

| Option | Trade-off |
|---|---|
| **A. Move conditional and late-phase text, narrow two overrides (recommended)** | Small, checkable, keeps every rule. Modest token gain |
| B. A Leader-only checklist replaces the Reviewer on every `checklist` task | Bigger gain, but the Leader would judge work it supervised, which the methodology forbids |
| C. Rewrite both commands shorter | Largest cut, but rules get lost in rewording, the costliest failure in `kaizen-log.md` |

## 8. Risks

| Risk | Answer |
|---|---|
| A rule is lost while moving | Text moves verbatim; a test compares it with the base commit |
| The Leader does not open the reference when it should | The trigger and the hard rule stay in the command; a missing file stops the affected path |
| A skipped task hides a defect | Rework, risk surfaces and changed contracts stay reviewed; the next Reviewer is told what was skipped |
| Merge conflicts with two sibling branches | Named for JC; whichever merges second re-runs the content test |

## 9. Success Criteria

See `requirements.md` NFR-1 and NFR-4.

## 10. Next Step

```text
/akili-specify changes/trim-commands-and-review-intensity
```
