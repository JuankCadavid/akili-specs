# Judgment: Context Loading Policy

| Field | Value |
|---|---|
| Judges | A: Opus. B: Sonnet. Blind, read-only, same scope |
| Target | The four spec documents at `4571199` and the drafted rule text |

## Round 1

| Finding | A | B | Fix |
|---|---|---|---|
| With a ready engine the two files are still read, against FR-3d | F1 | J3 | The commands are recorded too |
| The record's content list drops checks of both files | F2 | J4 | Full list |
| `pre-deploy-gate.md` tied to the row it decides | F3 | J2 | Own row, every spec |
| No command reads the *Impeccable* section | F8 | J1 | Pointers name it |
| Nothing makes the first UI task write and compare the record | F7, F10 | J5 | Scope, Done criteria, `Review: full`, a `Compared:` line |
| LITE rows missing or with the wrong owner | F4 | J10 | Three rows |
| "Current" could not be decided for a modified or unversioned copy | F6 | J8 | Exact `Source:` value, counts |
| Execute had no pre-deploy row | F5 | — | Row added |
| "Holds, but no current record" had no row | — | J6 | Row added |
| Re-reading after compaction was allowed, not required | F9 | — | Required |
| Direction row and persona lookups incomplete | — | J7, J9 | Completed |

## Round 2

**JUDGMENT: APPROVED**, 2026-12-29. A: all resolved, nothing new. B: all resolved, one new severe finding: a rewritten record could keep its old `Compared:` line. It has one right answer, so it was corrected ("Any write or rewrite removes the `Compared:` line") and not judged again; T1's Reviewer checks it.
