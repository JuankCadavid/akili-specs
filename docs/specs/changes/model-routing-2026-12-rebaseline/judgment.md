# Judgment: Model Routing Rebaseline, December 2026

| Field | Value |
|---|---|
| Target | `proposal.md`, `requirements.md`, `design.md` at `65f762b` |
| Date | 2026-12-23 |
| Judges | Two blind, read-only, on `sonnet`; the design was written on `opus` |
| Confirmed severe (both judges) | 1: J-1 = B-1 |
| Suspect severe (one judge) | 1: B-2, checked in the code and correct |
| Result | Round 1 below; round 2 at the end |

**Why the run did not stop for J-1/B-1.** A severe finding normally stops a pre-approved run. JC's mandate for this run is to "stop only for an important or risky decision only the owner can make". The fix chosen writes nothing worse than what the project has, is reversible, and leaves the choice of models to the user, so no owner decision was needed. It is recorded as DD-13 and listed in the final report.

## Round 1

| ID | Finding | Outcome |
|---|---|---|
| J-1, B-1 (severe) | A plain re-run after the upgrade writes placeholders over a working Codex or Antigravity routing, exit 0 | Fixed: FR-11, §5.4, DD-13, T2 before the registry change |
| B-2 (severe) | A new Reviewer `flash` can be written beside a kept Implementer `flash` | Fixed: FR-12, §5.5 |
| J-2, B-3 | New Cursor cells fail the drift test's family guard | Fixed: §5.2 states families, cell form and the guard's new rule |
| J-3, B-7 | FR-10 cannot come from the mapping loop | Fixed: a pass over the merged roster (§3) |
| J-4 | A refused legacy run rewrites the answers file, so undoing the edit still refuses | Fixed: FR-2, §5.1 |
| J-5, B-6 | Cursor slugs proven on `grok models`, wrappers read by another app | Fixed: `cliSuggestion` unchanged (P-14), P-15 `UNVERIFIED`, stated in the doc |
| J-6 | Tests that will break are not named | Fixed: T3 Consumers |
| J-7 | A Free or Plus roster is unsatisfiable without user placements | Fixed: DD-14, FR-4 |
| J-8 | `pro` runs the host's effort, not the tier's rung | Fixed: FR-8 |
| J-9 | How the legacy rendering gets its dial text | Fixed: §3 |
| B-4 | New models reach existing wrappers only with `--force`; not said | Fixed: FR-8, proposal §2 |
| B-5 | Sol is plan-gated | Kept with the reason in DD-9; FR-8 gives the alternative. Open for JC |
| B-8 | Fixture tests do not check the upgraded content | Fixed: FR-2 clause |
| B-9 | Dial columns imply rungs some families lack | Fixed in the doc sentence (§7); the table names rungs, as before |
| B-10 | P-12 hit list incomplete | Fixed: other hits described |
