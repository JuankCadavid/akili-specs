# Judgment: Trim the context that each phase loads

Judges: A `sonnet`, B `opus`, blind. Premise Ledger: 6 of 6 reproduced by both. Round 1: both `NOT APPROVED`.

| ID | Severity | Judge | Finding | Fix |
|---|---|---|---|---|
| J-1 | CRITICAL (A), WARNING (B) | both | The ledger script accepts wrong rows, lost duplicates and moves nobody points to | Lines counted, pointer required, cut of a command only as a repeat with its text, coverage over changed files, every row judged by the Reviewer. Both attacks replayed: rejected |
| J-2 | CRITICAL (B), WARNING (A) | both | The Route leaves out skills that the rules load | Route rebuilt from the load instructions of the five commands; base is now 1,163,454 bytes and the targets were recomputed |
| J-3 | CRITICAL | A | *Apply Mode* runs on the apply-capable branch, so archive saves less | Counted on the Route; stricter targets for archive and `kaizen` |
| J-4 | CRITICAL | B | The idle-without-report protocol would move behind a trigger that native workers never fire | It stays in `leader.md` |
| J-5 | WARNING | both | First-visit pass and waivers are on the validate route | They stay in the bridge |
| J-6 | WARNING | A | Moves to `execute-exceptions.md` had no section or trigger | Named; what an ordinary task needs stays in the command |
| J-7 | WARNING | both | No source path or drift check for the hook script; its messages cite a table | Lookup and `cmp` stated; the table keeps a place that Step 8F names |
| J-8 | WARNING | B | The measuring script counts a missing file as 0 | It stops |
| J-9 | WARNING | A | `/akili-resume` could run archive after a FAIL | One next command and no open FAIL required |
| J-10 | WARNING | B | `/akili-test` left two stops out; `/akili-audit` had no true state for a missing index | Added |
| J-11 | WARNING | B | `leader.md` names no fallback for a missing reference | Stated in section 4 |
| J-12 | SUGGESTION | both | Wrong percentage for specify; ceilings too loose; audit "downloads nothing" | Corrected; ceilings are the achieved size plus 2 % |

Severe findings had one right answer each and changed no goal, so they were fixed and logged without a stop (JC's standing rule for single-answer fixes).

## Re-judgment, round 1 (fix delta only)

| ID | Severity | Judge | Finding | Fix |
|---|---|---|---|---|
| J-13 | CRITICAL | A | `--coverage` accepted a file named only as a target, whose base lines nobody checks | A file that existed at the base must be in a `files` list; the attack is now rejected |
| J-14 | SUGGESTION | A | `--review` hid moved lines; nobody was named to run `--coverage` | Moved lines are printed under their pointer; the Leader runs it before the reviews and at the end |
| J-15 | WARNING | B | The `/akili-test` rule dropped the fallback route for the environment | Restored |

Judge B: `JUDGMENT: APPROVED`. B raised J-13 too, as a warning. J-13 to J-15 were fixed after the round; judge A checks J-13 once more (round 2).
