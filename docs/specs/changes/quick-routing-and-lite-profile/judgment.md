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
