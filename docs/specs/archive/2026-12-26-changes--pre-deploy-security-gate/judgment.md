# Judgment: Pre-Deploy Security and Observability Gate

**Result:** `fixed, not re-judged` — J-1 to J-6. Two blind read-only judges (Sonnet; the author is Opus), one round, 2026-12-26, target commit `ca77bae`.

Severe findings normally stop for the user. The brief delegates the design ("choose the cleanest architectural fit yourself") and asks for an unattended run, and every fix tightens the gate inside the approved scope, so they were applied and are reported at the end of the run.

| ID | Judges | Severity | Finding | Outcome |
|---|---|---|---|---|
| J-1 | A and B | severe, confirmed | The baseline, which is only a plan, or any old report counted as evidence (DD-5) | Fixed: FR-1, DD-5 |
| J-2 | A and B | severe, confirmed | A missing row failed closed only in `/akili-validate`, after the deploy; the legacy outcome was wrong | Fixed: FR-4, FR-5, FR-6, §6 Row, DD-2 |
| J-3 | A and B | severe (A), warning (B) | "Before production traffic" had no meaning for a live service; no way to clear an archived spec | Fixed: FR-4, FR-7, §6 Traffic, P-8 |
| J-4 | A and B | severe, confirmed | `PENDING` could hide a missing mechanism, and was forbidden where only the target has the answer | Fixed: FR-1, §5, DD-3 |
| J-5 | A and B | severe, confirmed | Another owner's or tenant's data was not covered. A: no route inventory. B: origin bypass, HTTPS only | Fixed: FR-2, G1.3, G2.1, G3.1 |
| J-6 | A and B | severe by rule, low impact | P-7 said 26 files; the command returns 21 | Fixed: P-7 |
| J-7 | B | severe, one judge | An invented state such as `PARTIAL` fell through to `CLEARED` | Fixed: a plain error in the table; FR-1, §6 rows 2 and 4 |
| J-8 | A | warning | A missing reference file turned the gate off | Fixed: FR-1, §6 row 2 |
| J-9 | B | warning | A `BLOCKED` gate could be archived | Fixed: FR-7 |
| J-10 | B | warning | The expected target had no place to live | Fixed: FR-4, FR-8 |
| J-11 | A and B | warning | Lite and Bug specs had no defined shape | Fixed: FR-3, DD-9 |
| J-12 | A | warning | Public data stores, leaking error responses, alerts that reach nobody; IPs in edge logs | Fixed: G1.3, G4.1, G5.1, G5.2 |

Confirmed premises: P-1 to P-6. P-8 was added after the review and checked by the author only.
