# Judgment: Known errors, round 4

Judges: A and B, both `sonnet`, blind; the author ran on `opus`. Target: the spec at `5f8f335`. Premise Ledger: 12 of 12 citations reproduced by both. Round 1: both found severe defects.

| ID | Severity | Judge | Finding | Fix |
|---|---|---|---|---|
| J-1 | severe | both | In a patch with several files, a newly recognized last header would replace the check of an earlier one: a patch denied today would pass | Today's pass stays first and unchanged; then each gated file is judged with its own evidence. This also closes the older last-file-only gap |
| J-2 | severe | both | The Grok Bot recovery text loses its root flags, so after `--local` it names a forced install on the global folder | Built with `grokbotCommand`; FR-1a, P-13 |
| J-3 | severe (B), warning (A) | both | The tree state of a HALT is read before the question, so a late "clean" could delete new files | Read again just before a restore; ask again when it changed |
| J-4 | severe (B), warning (A) | both | The `implementer.md` edits turn five persona tests red | Fixtures added to T4; P-14 |
| J-5 | severe (B), warning (A) | both | The dangling-root check inside `ensureDirectory` would also stop on an entry folder | The check runs once per root, before any write, and never on an entry |
| J-6 | severe | B | Apply Mode asks before it applies other specs' items | JC's brief asks for exactly that; quoted in DD-10 |
| J-7 | warning | both | Sweep misses: *Spawn budget*, Falsifiability item 1, `docs/commands/akili-specify.md` | Added |
| J-8 | warning | A | Step 0.3 and the state table would still pin a skipped engine | "counts" everywhere |
| J-9 | warning | both | A failed download also exits 127 | Named |
| J-10 | warning | B | A claimed-saving rule in *Rules Text* is not read by other specs | Moved to the Premise Ledger rules, as (g) |
| J-11 | warning | both | Kaizen counts, P-5, `.agents/leader.md` with no way to close | Corrected; closed as superseded |
| J-12 | warning | B | HALT exits with no outcome; raw relative paths; Antigravity's other folders | Stated |
| J-13 | suggestion | both | `*** Move to:`, inner `/./`, `--dry-run` of `doctor`, the Grok Bot exemption | Stated; `Move to` is a non-goal |

Each severe finding had one right answer that the approved requirements already ask for, and none changed scope or risk, so they were fixed and logged without a stop (JC's standing rule for single-answer fixes).

`fixed, not re-judged: J-1 to J-6`. The Reviewers of T1, T2 and T4 replay J-1 to J-5 on the shipped code.
