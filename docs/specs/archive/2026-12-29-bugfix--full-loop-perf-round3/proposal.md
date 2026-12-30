# Proposal: Full-loop performance, round 3

**The fourth benchmark run beat run 1 on time but not on tokens, and it still stopped twice to ask. The questions come from missing rules for commits and lesson edits. The extra tokens come mostly from running a phase in a session that is already full, not from the reference files. This change fixes both, and gives UI authors a short self-check built from the defects that failed review.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round3` |
| Type | Bug |
| Deliverable | software (rules text and its contract tests) |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Route | Standard. The LITE gate fails on L2 (three tasks) and L5 (rules that other projects install) |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Mandate wording | "Bugfix, approval mode pre-approved (routine gates: recommended option)." "Quality must not drop: keep review gates and tests. Run the full test suite, commit locally only. No push, no screencapture." |
| Requirement source | JC's brief of 2026-12-29 and the r4 records. Source questions skipped — supplied by the brief (pre-approved mode); rules text has no visual source |
| Proposal gate | auto-approved (pre-approved mode) |
| Depends on | none. Follows `bugfix/full-loop-perf-round2` on this branch |

## 2. Intent

A pre-approved loop runs to its end without optional questions, spends fewer tokens in specify, and gets UI tasks through review on the first attempt more often.

## 3. Problem / Current Behavior

| | r1 | r4 | Note |
|---|---|---|---|
| Full loop | 107.3 min, 53.34M | 102.1 min, 55.63M | Time target met, token target missed by 2.29M |
| Specify, as logged | 3.96M | 7.88M | The r1 figure is too low, see below |
| Specify, recounted from the transcripts | 5.99M | 7.87M | Real gap: 1.88M |
| Stops | 5 | 2 | validate 1, archive 1 |

Sources: `~/Development/akili-bench/progress.jsonl`, `r3-monitor-notes.md`, and the session transcripts of both arms (one usage row per message, the rule of `phases.mjs`). One run per arm.

## 4. Proposed Outcome

- Under `pre-approved`, validate and archive ask only about real risk or ambiguity, apply this spec's lesson edits, and commit locally.
- Each phase ends by telling the user to start the next one in a cleared session.
- Design judges do the same review with fewer calls.
- A UI author checks eight known failure points before review.

## 5. Scope

1. `/akili-validate`, `/akili-archive` and the `kaizen` skill: decisions under `pre-approved`.
2. Handoff lines in `/akili-constitution`, `/akili-propose`, `/akili-execute` and `/akili-validate`; `judgment-day` call limits.
3. *Bounded interaction* (short cases, second click) and *Proportion* (UI self-check).
4. Docs pages, `CHANGELOG.md`, `AGENTS.md` kaizen line, contract tests.

## 6. Non-Goals

- No change to the hard stops, review-skip conditions and overrides, the evidence re-run, the 3-attempt ceiling, LITE, the pre-deploy gate, the personas or vendored Impeccable.
- No lesson edit from a spec branch, and none for other specs' backlog without a user decision.
- No higher byte cap. No claim of a measured gain: the rerun belongs to JC.

## 7. Affected Users, Systems, And Specs

Everyone who runs the full loop, most of all under `pre-approved` or on UI work.

## 8. Visual Reference

- Source: None. Rules text only.

## 9. Bug Diagnosis

### Observed Symptom

r4 stopped at the end of validate (four questions) and of archive (three). Specify used 1.88M tokens more than r1. T2, T3, T4 and fix V-1 each needed a second attempt; T2 has no UI.

### Reproduction Steps

Run `~/Development/akili-bench/PROMPT.md` through the Standard flow with this branch's commands. Not rerun here; the diagnosis reads the r4 transcripts and records.

### Root Cause (confirmed)

| # | Cause | Evidence read | Rule responsible |
|---|---|---|---|
| 1 | Validate has no rule for what is left after the findings | Its last message at 21:25:30Z asks: commit? fix four warnings first? amend FR-10? download the design checker? | *Findings under `pre-approved`* (Phase 8) decides FAIL and WARN, but says nothing of a commit, a proposed amendment or closing questions |
| 2 | Archive has no `pre-approved` rule at all | Its message at 21:29:33Z asks: apply three edits? commit? index? | Step 4.3 and the kaizen *Standardize* menu need approval in every mode; the string `pre-approved` appears in `akili-archive.md` 0 times |
| 3 | A phase inherits the whole earlier session | Context at the first turn: specify 268,598 tokens, archive 349,201, validate 164,997; execute, started after `/clear`, 97,824. Specify's main session: 17 turns, 5.63M | Only specify and archive recommend `/clear` at their end; constitution, propose, execute (last task) and validate do not |
| 4 | Design judges make more calls on a full context | r4: 21 turns, 2.24M. r1: 13 turns, 0.81M. One judge sampled one flaky citation in five separate turns | `judgment-day` asks for every citation to be re-run and sets no way to do it |
| 5 | UI defects of known kinds reach the Reviewer | See the next table | *Proportion* limits checks but never names the ones an author owes before review |

**What failed in r4's UI work** (`execution.md` of the r4 spec):

| Where | Issue |
|---|---|
| T3 attempt 1 | Focus stays on `body` after a click in Safari; a disabled checkbox looks enabled; a scrollbar color has no effect; spacing; a browser-drawn button under 44 px |
| T4 attempt 1 | A new field needs a second file (NFR-6); an error text stays after it stops being true; two checks read focus before the last answer |
| V-1, and its attempt 1 | A double click on Delete, then on Cancel, Dismiss or Retry, deletes the next todo when rows move up |
| Found by the author, not the Reviewer | Three 320 px or 390 px layout defects |

**Corrections to the brief.**

- r1's specify figure is not comparable. The r1 log cut the phases about three minutes late, so its "constitution 3.70M" holds the first part of specify. Recounted: constitution 1.56M, specify 5.99M.
- Reference files are a small part of specify's cost. What specify read from skills in r4 was about 60,000 characters, near 15,000 tokens; the inherited session was about 170,000 tokens more than a fresh one, on every turn. Loading fewer sections would save little; the cleared session is the large lever.
- No r4 review failed on themes, and 320 px defects were found by the author. Both stay in the self-check, because the brief asks for them, beside the kinds that did fail.

### Blast Radius

| Check | Recorded as | Result |
|---|---|---|
| **Already fixed?** | `git log --all --oneline -6 -- .claude/commands/akili-archive.md .claude/skills/kaizen/SKILL.md`; same for `judgment-day/SKILL.md` | No. The newest commits are older than round 2. No ticket exists |
| **Live path?** | `/akili-validate` Phase 8 → *Findings under `pre-approved`*; `/akili-archive` Step 1 → 4.3 → kaizen *Standardize*, apply-capable row (r4 ran on `main`, no pin) → menu; Step 2.5 → `judgment-day`; Step 2.2 → *Proportion* | On the path: the r4 transcripts show each |
| **Siblings on the same state** | `grep -c 'pre-approved' .claude/commands/*.md` | `/akili-test`, `/akili-resume` and `/akili-audit` are outside the brief and were not run in r4; unchanged |
| **Downstream consumers** | `grep -ln 'akili-archive\|kaizen/SKILL\|judgment-day/SKILL\|akili-constitution.md' test/*.js` | 29 test files; docs pages of each command and skill |

### Fix Strategy

`/akili-specify` in Bug Mode. The regression test is a contract test over the shipped rules: red on today's text, green after.

## 10. Approach Options

| Option | Trade-off |
|---|---|
| **A. Rules at the step that causes each cost (recommended)** | Small edits in existing sections, no new file |
| B. Run each phase in a subagent, so the context is always fresh | Largest saving without the user, but the approval gates and nested agents would need a new design |
| C. Drop judgment-day or one judge under `pre-approved` | Cheapest specify. It removes a review gate; in r4 the judges found 3 severe defects |

## 11. Recommended Approach

Option A.

## 12. Risks, Dependencies, And Open Questions

- **The saving in specify needs the user, or the benchmark operator, to run `/clear`.** A command cannot. A loop run in one session keeps today's cost.
- **An automatic lesson edit could be wrong.** Only this spec's own items, 1 to 3 lines, re-verified first, never one that weakens a rule, and in a local commit that can be reverted.
- **A self-check could be read as a review.** It never replaces the re-run or the Reviewer.

## 13. Success Criteria

- Each cause has a rule at the step that caused it, and a contract test that fails without it.
- The protections in *Non-Goals* are unchanged, shown by a test or a diff.
- `npm test`, `npm run verify:cli` and `npm run pack:dry-run` pass.
- For the rerun: 0 stops, under 53.34M tokens and 107.3 min, 14/14.

## 14. Next Step

```text
/akili-specify bugfix/full-loop-perf-round3
```
