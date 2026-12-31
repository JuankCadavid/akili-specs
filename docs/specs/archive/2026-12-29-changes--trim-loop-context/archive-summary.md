# Archive Summary: Trim the context that each phase loads

**Delivered, not measured in a run. The five phases load 18.8 % less AKILI rule text (1,141,771 → 927,278 bytes), with every changed line accounted for and no gate changed. Validate gained only 5.7 %.**

## 1. Document Control

| Field | Value |
|---|---|
| Branch | `perf/full-loop-regression` (local only: not pushed, no PR) |
| Base | `6cad331` |
| Approval Mode | `pre-approved` (JC, 2026-12-29) |

## 2. Original Spec Path

`docs/specs/changes/trim-loop-context/`

## 3. Archive Date

2026-12-29

## 4. Final Status

7 of 7 tasks and DD-8. Six work items needed a second attempt, none a third. Validation **PASS** with 1 accepted WARN (FR-2a: specify, execute and validate stay under about 20 %).

## 5. Before and after

| Phase | Bytes before | Bytes after | Change | Tokens before (est.) | Tokens after (est.) |
|---|---|---|---|---|---|
| constitution | 274,248 | 188,574 | −31.2 % | 68,562 | 47,144 |
| specify | 186,323 | 154,559 | −17.0 % | 46,581 | 38,640 |
| execute | 501,712 | 422,905 | −15.7 % | 125,428 | 105,726 |
| validate | 120,349 | 113,437 | −5.7 % | 30,087 | 28,359 |
| archive | 59,139 | 47,803 | −19.2 % | 14,785 | 11,951 |
| total | 1,141,771 | 927,278 | −18.8 % | 285,443 | 231,820 |

Repeat it with `node scripts/phase-load.js [git-ref]`. Headroom: `akili-specify.md` 50,429 of 62,289 bytes; `akili-execute.md` 50,414 of 58,816.

## 6. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | `scripts/phase-load.js` measures a revision; a test holds each phase at its achieved size plus 2 % |
| FR-2 | Smaller commands and personas; rare parts in reference files; the design bridge loaded by role |
| FR-3 | A line ledger for 26 rule files, every row judged by a Reviewer |
| FR-4 | Sentences that stated an old default corrected |
| FR-5 | `/akili-test`, `/akili-resume` and `/akili-audit` ask no optional question under `pre-approved` |

## 7. Open for JC

- **Benchmark r5** has not run. Rule text was about 11 % of the tokens of r4, so this change alone can save about 2 % of a run.
- **Implementer tool list.** The Implementer wrapper has no `tools:` line, so each Implementer starts with about 40,000 tokens of tool and skill lists. Restricting it could save about 9 % of a run, but removes Figma, CodeGraph and browser tools from Implementers (proposal section 6).
- Follow-up: load the rest of the bridge by phase in `/akili-validate`.
- Personas in projects need `akili doctor --agents --fix` after the release.
