# Judgment — design review, round one

**Not approved. The design needs one correction round. Status: stopped for the user before any fix.**

Target: `requirements.md` and `design.md` as first committed. Judge A ran on `sonnet` and Judge B on `opus`, blind to each other. Counts as reported: A had 4 severe, 5 warning, 1 info; B had 2 severe, 9 warning, 1 info.

| ID | Judges | Severity (A / B) | Finding | Proposed fix |
|---|---|---|---|---|
| JD-1 | both | severe / warning | `/akili-execute` skips the Budget Tripwire at `Lite` depth, so LITE has no size stop | A LITE budget is always checked; edit that sentence |
| JD-2 | both | severe / warning | A LITE bug has a proposal approval and a LITE approval. An existing non-bug proposal has no stated outcome | The diagnosis gate stays for a bug, so a bug has two approvals. An existing proposal may still go to LITE when the gate passes |
| JD-3 | A | severe / — | Older sentences in propose and quick send every logic bug to Lite | Point them at the route table |
| JD-4 | A | severe / — | `/akili-test` stops with no `.agents/tester.md`, so the fallback and the escalated path fail | Allow the installed persona there too, or require the constitution at that point |
| JD-5 | B | — / severe | `pre-deploy-gate.md` reads both ways for a localhost web app; a wrong reading blocks archive | Add local-only apps to its `no` rule |
| JD-6 | B | — / severe | `/akili-specify` Step 2.5 also says judgment-day always runs under `pre-approved` | Edit that sentence too |
| JD-7 | both | warning | The size limits are not benchmark-derived. App code was about 690, 558 and 1,759 lines, and 300 has no source | Call both limits judgment values |
| JD-8 | both | warning | P-6 cites a document and omits Grok Bot | Cite `bin/akili.js` |
| JD-9 | both | warning | The LITE close verdict has gaps and an overlap | Ordered FAIL, WARN, PASS table |
| JD-10 | both | warning | Two test files pin paragraphs the design edits | Name them in `Consumers` |
| JD-11 | A | warning | No format source when `general-setup/` is missing | The FR-3 list is the format |
| JD-12 | B | warning | What a typed command means as a route is undefined | A typed command alone does not name a heavier route |
| JD-13 | B | warning | Lens reviewers, the reversion challenge, a missing model registry and already-failing tests have no LITE rule | One rule each |
| JD-14 | A, B | info | "LITE" also names an architecture tier; the ledger lacks two columns | One sentence; add the columns |

## Round one: decision and fixes

JC, 2026-12-27: "Fix all, re-review", and a limit of about 800 lines for a new app. JD-1 to JD-14 are fixed in `requirements.md` and `design.md`. JC also added NFR-4 and NFR-5 (measured targets and the CHANGELOG draft), which the re-review reads as part of the delta.

## Round one re-judgment

Both judges: no severe finding open. Left over were JD-8 and JD-14, and new warnings on the performance comparison, a `FAIL` close, escalated budgets and stale text. All are single-answer corrections and were applied. They were not judged again, because none was severe.

`JUDGMENT: APPROVED`

Design gate: `auto-approved (pre-approved mode)`.

# Reopened design (FR-8) — round one

**Not approved. Stopped for the owner before any fix.** JC's answers, 2026-12-27: "Fix all, re-check (Recommended)" and "No new exposure (Recommended)". Judge A `sonnet`, Judge B `opus`, blind to each other. Premises P-11 to P-14 hold.

| ID | Judges | Severity (A / B) | Finding | Proposed fix |
|---|---|---|---|---|
| JD-15 | both | severe / severe | "Binds to the local host, or keeps inside the local repository, is local" lets a live app be recorded `no` and skip all 15 controls | Local signals count only when nothing in the request or repository shows a deployment; drop "keeps inside the local repository"; the last LITE Reviewer checks every `no` against the *Classify rule* |
| JD-16 | both | severe / warning | An assumed `yes` does not say whether L7 holds: LITE or Standard | An assumed `yes` does not show the software is live, so L7 fails and the Standard flow runs, without a question |
| JD-17 | both | warning | A live app that lacks a control: rework or Pivot | `/akili-specify` checks that each mechanism exists; a missing one fails L7 before approval. Found later, it is a Pivot and uses no attempt |
| JD-18 | both | warning | `REVIEW_WAIVED` is `WARN` in FR-5 and `FAIL` in FR-8, with no exit | For a live change FAIL wins; the tasks stay `[x]` and `/akili-test`, then `/akili-validate`, are owed |
| JD-19 | both | warning | "New exposure" is unclear for a response field, a client-side page, a new input source | A short example table: an added optional field is not an alteration; "route" means reachable on the server; a new untrusted input source is new exposure |
| JD-20 | both | warning | The Reviewer may judge stale or partial evidence | The checks run before every Reviewer spawn of the last task, on that attempt's final code; the Reviewer also gets the whole spec diff and the mechanisms |
| JD-21 | B | warning | The Leader proves controls on code it wrote itself | The checks are run by someone who did not write the code |
| JD-22 | A | warning | FR-8 starts only on a `yes` row | It applies whenever the gate applies, per the *Classify rule* |
| JD-23 | both | info | The exclusion of new exposure is the designer's, not confirmed by JC | Ask JC |
| JD-24 | A, B | info | Edit sites and ranges: *Traffic*, *Reuse*, "FR-1..FR-7"; the specify rule must cover a spec with no proposal | Correct them |

## Reopened design — re-judgment

Both judges: every finding closed, no severe item, no unsafe path. Both still said REJECT over the same warnings, each with one right answer, now applied: an existing local app read two ways; `docs/infrastructure.md` existing is not a sign of deployment; FR-5 and FR-8 disagreed on a waived review; the *Reuse* edit broke NFR-3.

## Reopened design — final confirmation

Judge B: APPROVE. Judge A: REJECT, one severe item. **Stopped for the owner.**

| ID | Severity | Finding | Proposed fix |
|---|---|---|---|
| JD-25 | severe (A), not seen by B | A live app behind a proxy binds `127.0.0.1`. When its repository holds no deploy files, the reworded "local" test records `no` and skips the 15 controls | A localhost bind found in the repository is not enough. An existing app is local only when the request says so, or an earlier spec recorded `no — local only`; otherwise it is unclear |

JC, 2026-12-27: "Need a clear statement (Recommended)". JD-25 fixed as proposed; scenarios 2g and 2h.

Judge A on the fix: APPROVE. Judge B had approved.

`JUDGMENT: APPROVED`

Reopened design and tasks gates: `auto-approved (pre-approved mode)`.
