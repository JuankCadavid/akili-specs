# Judgment: Model Routing Rebaseline, December 2026

| Field | Value |
|---|---|
| Target | `proposal.md`, `requirements.md`, `design.md` at `65f762b` |
| Date | 2026-12-23 |
| Judges | Two blind, read-only, on `sonnet`; the design was written on `opus` |
| Confirmed severe (both judges) | 1: J-1 = B-1 |
| Suspect severe (one judge) | 1: B-2, checked in the code and correct |
| Result | **`JUDGMENT: APPROVED`** by both on `e18c421`, after two fix rounds |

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

## Round 2 (on `a22b0ce`): NOT APPROVED by both

| ID | Finding | Outcome |
|---|---|---|
| R2-1, R-1 (severe, both) | On a terminal, Enter drops the retired ids, so the host is not held | Fixed: retired ids stay pre-checked; new FR-11 scenario, owned by T2 |
| R2-2, R-1 | The confirm table, adjust step and author ≠ auditor question ignore the hold | Fixed: §5.4, one shared helper |
| R2-3 | The printed command does not mention existing wrappers | Fixed: FR-11, §5.4 |
| R2-4, R-4 | A refused legacy run still writes wrappers | Fixed: FR-2, §5.1; nothing is written |
| R-2 | The printed command drops the user's own ids | Fixed: FR-11, §5.4 |
| R-3 | T1's upgrade test could not fail while package text was unchanged | Fixed: T1 uses changed text; T3 re-runs on the real package |
| R-5 | T5 does not own the new tokens | Fixed |

## Final check (on `e18c421`): APPROVED by both

Two suggestions, both applied: shell-quote the pin reason and list user ids last in the printed command (§5.4); T1's upgrade test changes only the template (T1 Verification).
