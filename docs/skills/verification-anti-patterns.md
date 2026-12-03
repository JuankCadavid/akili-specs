# `verification-anti-patterns`

**Binding:** conditional · **Author:** Kenji Tanaka — CGIAR (Alliance of Bioversity International and CIAT) · **License:** MIT

## Purpose

A catalog of eight structural traps that make AI agents believe they verified a claim when the verification was incomplete. Each anti-pattern was discovered independently during AKILI-driven development, recurred across multiple specs, and caused HALTs, multi-round FAILs, or escaped defects.

The skill teaches agents **how to verify without self-deception** — a gap between `systematic-debugging` (how to find bugs), `tdd` (how to write tests), and `judgment-day` (how to review specs). None of those cover the structural mistakes agents make when confirming their own conclusions.

## Use When

- The Reviewer is checking an enumeration or absence claim
- The Tester is writing negative-path assertions (especially log-based)
- The Leader is running evidence re-runs or evaluating correction completeness
- `/akili-specify` is decomposing tasks across multiple PRs
- `/akili-specify` is estimating a test budget for a falsifier-backed suite
- Any agent is about to report "I checked and there are none"

## Anti-Patterns

| ID | Name | One-line check |
|---|---|---|
| AP-1 | Scoped Enumeration | Did I search repo-wide or only my known files? |
| AP-2 | Correction Without Harvest | Did I grep the old text across siblings? |
| AP-3 | Boundary Blindness | Does each PR work on its own after deploy? |
| AP-4 | Ratio Budget | Did I count requirement scenarios, Disqualifiers and Falsifiers, not code lines? |
| AP-5 | Shorthand Propagation | Does my restatement keep the condition? |
| AP-6 | Keyword-vs-Artifact Gap | Did I grep the fixed text for the AC's keywords? |
| AP-7 | Silence-as-Absence | Does my absence check cite the emitting source? |
| AP-8 | Moving-Target Citation | Am I citing a heading or a line number? |

## Recurrence Data

The contributor reports that the eight patterns were validated across 8+ specs over 6 months of AKILI-driven development on a ~300K LOC Java monolith. AP-1 and AP-2 each recurred in 5 specs; AP-4 recurred in all 6 specs that used a falsifier-backed case list (100% rate). Two patterns (AP-1, AP-2) each caused a full HALT.

## Best Paired Commands

- `/akili-specify` — AP-3 (PR shippability), AP-4 (test budget), AP-5 (shorthand rules), AP-6 (AC cross-check)
- `/akili-execute` — AP-1 (scoped enumeration), AP-2 (correction harvest), AP-8 (line-number citations)
- `/akili-test` — AP-7 (silence-as-absence)

## Source

- `../../.claude/skills/verification-anti-patterns/SKILL.md`
