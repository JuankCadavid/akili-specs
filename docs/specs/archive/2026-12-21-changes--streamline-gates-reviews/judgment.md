# Judgment: Streamline Gates and Reviews

| Field | Value |
|---|---|
| Target | `proposal.md`, `requirements.md`, `design.md` at `ef815cf` |
| Date | 2026-12-21 |
| Judges | Two blind, read-only, on `sonnet`; the design was written on `opus` |
| Rounds | 1; no re-judgment |
| Confirmed severe (both judges) | 0 |
| Suspect severe (one judge) | 2: B-S1, B-S2. Judge A reported the same gaps as warnings (A-W6; A-W1 and A-W5) |
| Contradictions | 0 |
| Result | **`fixed, not re-judged`**: B-S1, B-S2 and the warnings below |

No severe finding was confirmed by both judges, so the run did not stop. The architect checked both suspects at their source, found them correct, and fixed them in the direction that keeps the existing stop.

## Findings

| ID | Finding | Outcome |
|---|---|---|
| B-S1, A-W6 | A single-answer correction and a severe `judgment-day` finding can be the same thing, with no rule for which wins | Fixed: the `judgment-day` stop wins (FR-5, §9.1) |
| B-S2, A-W1, A-W5 | The line measure counted tests, docs and `docs/specs/`; no file classes, no base commit | Fixed: glossary classes, "unclear means authored", recorded base commit (FR-1, §9.2, §9.3) |
| A-W2 | "New estimate for remaining tasks" could trip again at once | Fixed: a new total for the whole spec |
| A-W3 | An agent-written number could pass as the user's | Fixed: needs who and when |
| A-W4, B-W6 | A log-only overrun could end an unattended run | Fixed: `budget note:`, never a tripwire block; totals shown in Step 5 |
| A-W7, B-W2 | The coordinator persona never sees the merge stop | Fixed: one clause in `leader.md` (DD-8) |
| A-W8 | Step 5 holds a partial fourth copy of the list | Fixed: becomes a citation |
| A-W9 | The existing test reads only the first line of the tripwire bullet | Fixed: stated in §9.2 |
| B-W1 | FR-4 scenarios 2 and 3 conflict | Fixed: general mandate versus a request naming the action |
| B-W3 | The task signal changed with no record | Fixed: DD-9 |
| B-W4, A-S2 | Replay table: two entries missing, "upper bound" wrong, test-heavy specs undercounted | Fixed in `proposal.md` |
| B-W5 | A spec-tension amendment would not reach the stale-task rule | Fixed: *Pivot Detection* names it. `/akili-validate` corrections already use *Correction Closure* and are left as they are |
| B-W6, A-S1 | Step 3.3 and "~50 LOC" use an undefined line measure | Fixed (§9.3) |
| B-W7 | Clause walk undercounted; `/akili-quick` missing from the mandate sentence | Fixed |
| B-W8 | Documents disagree on `akili-test.md` | Fixed |
| A-S4 | FR-7 says the template states the rule; the design only pointed to it | Fixed |
| A-S3, B ledger notes | P-6 escaping; missing rows | Fixed: P-6 note, P-13, P-14 |
| A, B reversion challenge | Small specs can grow several times over; test and prose rows have no cap | **Accepted risk** (DD-10) |

## Premise Ledger

Both judges confirmed P-1 to P-6 and P-8 to P-11. P-7 was `not re-run` by either, because it needs a scratch edit; the architect ran it. P-12 stays `UNVERIFIED`: both judges reproduced every worked example, but that does not prove how a future agent will read the rule. P-13 and P-14 were added after the review.
