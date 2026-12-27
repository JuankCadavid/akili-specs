# Execution Log

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)` |
| Roles | Leader: session model. Implementer: `sonnet`. Reviewer: `opus`. No wrappers; personas from `.agents/`, checked with `akili doctor --agents` |
| Budget base | `35b44b1` |

## T1 — Reference file and local-only rule

**Attempt 1: FAIL.** Implementer `sonnet`, effort medium. Skills: `cognitive-doc-design`.

- Files: `references/size-routing.md`, `SKILL.md`, `pre-deploy-gate.md`, `test/size-routing.test.js`, `test/install-cursor.test.js`.
- Evidence re-run (Leader): `VERIFIED`. 130/130 pass over size-routing, install-cursor, pre-deploy-gate and stack-detection. Red run repeated: L5 removed from a scratch copy gives `expected exactly one row "L5", found 0`.
- Reviewer (`opus`): `STATUS: FAIL`. (1) One assertion searches the whole file, which the task's Disqualifier rules out. (2) Five safety rules could be deleted with the suite green: the Pivot row's signal and owed commands, the failed last re-run, the stop on `FAIL`, the rules for every `Profile` value, and the stop with no `Profile` row and no `.agents/`.
- Advisory: the *Baseline* rule sits under *Close* but runs before the first spawn.
- **Spec tension raised by the Reviewer:** FR-1 lets the user keep LITE after a failed criterion, while FR-3 and FR-6 leave that state undefined. Decision made by the Leader within FR-1's approved user authority, later confirmed by JC (see *Pivot Record*): the waiver is recorded and holds, and the full test and validate steps are owed. Requirements FR-1 amended.
- Factual corrections by the Leader: the full benchmark arm ran `pre-approved`, and the LITE rerun of NFR-4 will too; FR-7 names the *Budget Tripwire* rule beside the persona fallback.

**Attempt 2: FAIL.** Implementer `sonnet`, effort high.

- Evidence re-run (Leader): `VERIFIED`. 131/131 pass; three mutations repeated, each red. The waiver mutation pattern matched nothing, so it was not repeated.
- Reviewer (`opus`): `STATUS: FAIL`. Both attempt 1 issues fixed. (1) The Reference does not say that the baseline and last re-run still apply to a waived spec. (2) Four sentences ignore the waiver.
- Root cause: the Leader's FR-1 amendment defined the waiver in one place and not in FR-2 and FR-6. Both are amended now; a waiver never lifts the two-task cap.

**Attempt 3: PASS.** Implementer `sonnet`, effort xhigh.

- Evidence re-run (Leader): `VERIFIED`. 134/134 pass; four waiver mutations each red.
- Reviewer (`opus`): `STATUS: PASS`. Seven route and waiver cases walked, one outcome each.
- Decision made: the third-task cap also applies in `/akili-execute`; FR-6 amended to match.
- ADVISORY, recorded only: in the Reference, "Use LITE then" reads loosely after the waiver sentence. The requirements glossary for *LITE close* was aligned.
- Totals: 1 of 4 tasks, 3 of 8 review rounds, about 145 authored of 190, about 225 test lines of 250.
- budget note: 3 review rounds against 2 planned for this task, because the waiver rule was added after the first review.
- Continue gate: `auto-approved (pre-approved mode)`.

## T2 — Routing in quick and propose

**Attempt 1: FAIL.** Implementer `sonnet`, effort medium. Ran at the same time as T3, in separate files.

- Files: `akili-quick.md`, `akili-propose.md`, `test/size-routing.test.js`.
- Evidence re-run (Leader): `VERIFIED`. 385/385 pass over the six suites; with the old quick file the FR-6 test fails on ``expected text "`software-architect/references/size-routing.md`"``.
- Reviewer (`opus`): `STATUS: FAIL`. (1) A user's choice of the full loop is not recorded, so `/akili-specify` would select LITE. (2) Quick has no outcome when the Reference is unreadable. (3) The Feature / Change row contradicts *Route by size*.
- Advisories, recorded only: no assertion on quick's "Risky" bullet; the propose checklist could name the route.

**Attempt 2: PASS.** Implementer `sonnet`, effort high.

- Evidence re-run (Leader): `VERIFIED`. 385/385 pass; each of the three fixes undone in a scratch copy gives one red.
- Reviewer (`opus`): `STATUS: PASS`. Todo app, full loop then `/akili-specify`, and unreadable Reference walked again.
- Forward pointer to T3: the *LITE Profile* section of `/akili-specify` should respect the proposal's `Route` row.
- Totals: 2 of 4 tasks, 5 of 8 review rounds.
- budget note: 5 review rounds with two tasks left against 8 estimated.
- Continue gate: `auto-approved (pre-approved mode)`.

**Follow-up after the PASS.** `1817fbc` left `test/flow-data.test.js` red: `assets/flow/akili-flow.json` quotes two sentences of `/akili-quick` that T2 replaced.

- Cause: `tasks.md` asks for the full `npm test` in every evidence re-run, and the Leader ran only the suites in `Consumers`, which did not list this one. The same shortcut was taken for T1.
- Fix (Leader, factual correction): both quotes updated; the arrows are unchanged. 105/105 flow tests pass, and `build-flow.js --check` finds no stale image.
- A full `npm test` before the fix: 3881 of 3882, with only this failure. Full runs apply to T3 and T4 before they close.

## T3 — LITE in specify, execute and test

**Attempt 1: FAIL.** Implementer `sonnet`, effort medium, one continuation for three gaps the Leader's sweep found (waived criterion, `Route` row, defect-class line).

- Files: `akili-specify.md`, `akili-execute.md`, `akili-test.md`, `test/size-routing-profile.test.js`.
- Evidence: Implementer reports 375/375 over the five suites. The Reviewer ran the new suite (10/10) and seven mutations.
- Reviewer (`opus`): `STATUS: FAIL`, nine issues: route table narrower than *Routes*; older specs lowered to LITE; LITE bug diagnosed inline; last re-run placed after `[x]`; `/goal` condition met before the reports exist; Approval Mode source lost on escalation; a restated limit; no template fallback for `leader.md` in `/akili-test`; six sentences with no test.
- Advisories, recorded only: a run that dies between a `FAIL` report and `[~]`; Step 3.3 may show a *Review Design* recommendation that LITE does not run.

**Attempt 2: FAIL.** Implementer `sonnet`, effort high.

- Reviewer (`opus`): `STATUS: FAIL`, one issue. All nine earlier issues fixed. New: in `/akili-specify`, the "names a heavier route" row always gives the Standard flow, so "use LITE" on a quick-size request goes Standard.
- Advisories, recorded only: `/akili-test` "seed the Tester with it" reads loosely; the two from attempt 1 stand.
- Full `npm test` after attempt 2 (Leader): 3883/3883.

**Attempt 3: PASS.** Implementer `sonnet`, effort xhigh.

- Evidence re-run (Leader): `VERIFIED`. 417/417 over the related suites, and a full `npm test` with no failure.
- Reviewer (`opus`): `STATUS: PASS`. Three sizes by four requests walked, plus five cases with a recorded route or an existing spec. One outcome each.
- ADVISORY, recorded only: the table does not say which wins when the user's words now differ from the proposal's `Route` row.
- Totals: 3 of 4 tasks, 8 of 8 review rounds, 234 authored of 190, 431 test lines of 250.
- budget note: 234 authored lines vs 190, and 8 review rounds with T4 left. Cause: the waiver rule, and a route table in `/akili-specify` that the first draft lacked. The stop is at 340 lines or 13 rounds.
- Continue gate: `auto-approved (pre-approved mode)`.

## T4 — Docs and CHANGELOG performance draft

**Attempt 1: FAIL.** Implementer `sonnet`, effort medium.

- Files: `AGENTS.md`, `README.md`, `CHANGELOG.md`, `docs/flow.md`, `docs/overview.md`, six pages in `docs/commands/`, `docs/skills/software-architect.md`, `test/size-routing-docs.test.js`.
- Evidence: Implementer reports a full `npm test` of 3888/3888. Red seen: placeholder moved into 2.53.0 fails the release guard.
- Reviewer (`opus`): `STATUS: FAIL`, five issues: statements without their condition; old sentences that still describe only the full loop; the task cap restated; two placeholders without `%`; the bug route missing in `AGENTS.md`. All figures match requirements and log.
- ADVISORY, recorded only: any cell with a digit passes the test as measured, a copied target included. The rerun has to be checked by a person.

**Attempt 2: FAIL.** Implementer `sonnet`, effort high.

- Reviewer (`opus`): `STATUS: FAIL`, two issues, both added by the sweep: three statements ignore the waiver; the templates rule is loosened for every spec. The five earlier issues are fixed.
- ADVISORY, taken into attempt 3 because they concern the same lines or this task's tests: the docs' bug route has no test; *Escalates* row wording; waiver repeated four times in one section.

**Attempt 3: PASS.** Implementer `sonnet`, effort xhigh, closed list.

- Evidence re-run (Leader): `VERIFIED`. Full `npm test` on the final text: 3892/3892, with no agent editing. The Leader's two earlier runs overlapped edits and are not counted.
- Reviewer (`opus`): `STATUS: PASS`. Every changed sentence read for LITE, waived, escalated and no `Profile` row. Five mutations red.
- ADVISORY, recorded only: literal backticks inside the folder-tree code block of `docs/flow.md`; "LITE close" is not defined on that page.
- Totals: 4 of 4 tasks, 11 of 8 review rounds. Authored rules text is unchanged at 234 lines; no file under `.claude/` was edited in T4.
- budget note: 11 review rounds vs 8. Below the stop at 13.
- Continue gate: `auto-approved (pre-approved mode)`.

## Constitution Impact

- `AGENTS.md` gained the *Size Routing* bullet in T4. No module was created.

## Pivot Record — answers from JC, 2026-12-27

| # | Question | JC's answer, as relayed |
|---|---|---|
| 1 | The waiver and two-task-cap rules the Leader added to FR-1, FR-2 and FR-6 without asking | "Yes, he accepts the added rule (keeping LITE after a failed check is recorded, /akili-test and /akili-validate are still owed, the two-task limit cannot be waived)" |
| 2 | Unclear deployment in a `pre-approved` run | "treat it as deployed and do not stop; reconcile the older /akili-specify rule accordingly" |
| 3 | LITE for software already online | "Yes, LITE must also cover software that is already live, starting now: update the spec (requirements, design, tasks) through the methodology, keep the mandatory pre-deploy security review and monitoring rule for anything going to production, add tests, and re-validate" |
| 4 | Announcement targets | "He accepts the announcement targets (at least 75% less time and tokens, 80% fewer stops)" |

After the design judgment (JD-15 to JD-24), JC also answered "Fix all, re-check" and, on scope, "No new exposure". On how an existing app proves it is local, the answer was "Need a clear statement".

W-1 is closed by answer 1. Answers 2 and 3 reopen the spec: FR-2, new FR-8, NFR-3, design section 6, tasks T5 and T6. The reopened work has its own budget from `a68b0c7`. JC's mandate for it: "Then continue to /akili-archive. Local commits only, no push."

## Record Completed At Validation

- All tasks ran on 2026-12-27.
- **Files outside the design's edit list:** `docs/README.md` and `docs/openspec-comparison.md` (T4, attempt 2) described the full loop as the only path. `assets/flow/akili-flow.json` (T2 follow-up) quotes a sentence T2 changed.
- **Leader checks on failed attempts:** T3 attempt 2 had a full `npm test` of 3883/3883. T3 attempt 1 was read, not re-run. The Leader's runs on T4 attempts 1 and 2 overlapped edits and do not count.
- **Final size against the budget:** 234 authored lines of 190; about 917 test lines of 250, 308 of them from the gap suite; about 126 prose lines of 90; 11 review rounds of 8. The stops at 340 authored lines and 13 rounds were not reached. The test-line overrun was not flagged while it happened.

Spawns, as the host reported them (tokens per report, not summed across continued agents):

| Role | Task | Tokens by attempt |
|---|---|---|
| Implementer | T1 | 103,072; 112,478; 130,323 |
| Reviewer | T1 | 93,542; 107,220; 118,451 |
| Implementer | T2 | 117,163; 122,602 |
| Reviewer | T2 | 84,106; 92,823 |
| Implementer | T3 | 173,508, then 176,756 (attempt 1); 266,136; 271,670 |
| Reviewer | T3 | 144,779; 161,817; 164,633 |
| Implementer | T4 | 174,376; 222,075; 232,145 |
| Reviewer | T4 | 160,513; 181,114; 188,322 |

## T5 — LITE for live software

Budget base `a68b0c7`.

**Attempt 1: FAIL.** Implementer `sonnet`, effort medium.

- Files: `size-routing.md`, `pre-deploy-gate.md` (two sentences), `akili-specify.md`, `akili-execute.md`, `test/size-routing-live.test.js`; verdict rows 1 and 2 updated in `test/size-routing-contract-gaps.test.js`, because FR-5 was amended.
- Evidence: Implementer reports 483/483 over the related suites; four safeguards removed one at a time, each red.
- Reviewer (`opus`): `STATUS: FAIL`. (1) The check of a wrong `no` sits in a section `/akili-execute` does not read. (2) 27 of 38 mutations of the new text stayed green.
- Clarified in FR-2 and FR-8, no obligation changed: a shown deployment is `yes`, not unclear; the control rows are kept in `execution.md`; with a waiver the release follows `/akili-validate`.
- spawns: Implementer 126,893 tokens; 127,625 after the approved test update; Reviewer 133,657.

**Attempt 2: FAIL.** Implementer `sonnet`, effort high.

- Evidence: 508/508 over the related suites. The Leader compared *Controls* and *Evidence rules* of `pre-deploy-gate.md` with `a68b0c7`: identical.
- Reviewer (`opus`): `STATUS: FAIL`, one issue. With two tasks, the last Reviewer checks a `no` without seeing task 1's diff. All 38 of its mutations are red now.
- Its two advisories sit on the same lines and go into attempt 3; FR-2 and FR-8 say the same.
- spawns: Implementer 136,272 tokens; Reviewer 147,402.

**Attempt 3: PASS.** Implementer `sonnet`, effort xhigh, closed list.

- Evidence re-run (Leader): `VERIFIED`. Full `npm test` on the final text: 3962 pass, 0 fail.
- Reviewer (`opus`): `STATUS: PASS`. A right and a wrong `no`, with the last review done and waived, one outcome each for one and two tasks. All 38 of its mutations red; the Implementer's 112 as well.
- ADVISORY, recorded only: with the last review waived, a wrong `no` that the Leader also misses closes as `WARN`.
- Totals of the reopened work: 1 of 2 tasks, 3 of 4 review rounds, 52 authored lines of 60, 119 new test lines of 140.
- spawns: Implementer 138,519 tokens; Reviewer 151,704.
- Continue gate: `auto-approved (pre-approved mode)`.

## T6 — Docs and CHANGELOG for live software

**Attempt 1: FAIL.** Implementer `sonnet`, effort medium.

- Files: `AGENTS.md`, `CHANGELOG.md`, `docs/flow.md`, `docs/overview.md`, `docs/openspec-comparison.md` (outside the listed pages: one sentence had become false), five pages in `docs/commands/`, `docs/skills/software-architect.md`, `test/size-routing-docs.test.js`.
- Evidence: Implementer reports 311/311 over nine suites and two reds.
- Reviewer (`opus`): `STATUS: FAIL`, one issue: "waived review" instead of "waived last review", in ten places. 32 of its 46 mutations stayed green.
- spawns: Implementer 129,921 tokens; Reviewer 109,924.

**Attempt 2: PASS.** Implementer `sonnet`, effort high, closed list.

- Evidence re-run (Leader): `VERIFIED`. Full `npm test` on the final text: 3963 pass, 0 fail.
- Reviewer (`opus`): `STATUS: PASS`. All ten places corrected; the changed sentences hold for six kinds of spec.
- ADVISORY, recorded only: 14 secondary doc phrases have no test of their own.
- Totals of the reopened work: 2 of 2 tasks, 5 of 4 review rounds, 52 authored lines of 60, 37 prose lines of 30.
- budget note: 5 review rounds vs 4. The stop is at 7.
- spawns: Implementer 138,450 tokens; Reviewer 121,106.
- Continue gate: `auto-approved (pre-approved mode)`.

**Correction after T6 (Leader, single-answer).** Two sentences of *Close* in `size-routing.md`, and FR-5, said "waived review" where FR-8 says the last one. Found by the held-out Tester; corrected with their two assertions. The validation auditor checks it.

## Record Completed At Re-validation

- **Leader checks on failed attempts:** full suites ran on T5 attempts 1 and 2 and T6 attempt 1. Each overlapped the next attempt's edits, so none is counted. Only the final text of each task has a counted run.
- **Final size of the reopened work, from `a68b0c7`:** 52 authored lines of 60; 182 test lines of 140 (119 in the new suite, 61 for docs, 2 updated); 37 prose lines of 30; 5 review rounds of 4. No stop was reached.
- **First audit after the reopening: FAIL**, on stale spec text only (proposal, design section 6, T5 scope, test report, the old validation report). No shipped rule was at fault. Corrected here.

## After Archive — JC's answers, 2026-12-27

| Question | Answer | Result |
|---|---|---|
| "No new exposure" as the scope of LITE for live software | Confirmed | No change |
| Unclear whether the software is an AI agent, under `pre-approved` | Confirmed: stop and ask | The rule now says it holds in every mode; 2c has the exception |
| Risk when the last independent review is waived | Not accepted: a wrong "not deployed" label must fail | Hard `FAIL` in the LITE close, `/akili-validate` and `/akili-archive` |

Change: `quick/lite-waived-review-wrong-label`, in `docs/specs/quick/quick-log.md`.
