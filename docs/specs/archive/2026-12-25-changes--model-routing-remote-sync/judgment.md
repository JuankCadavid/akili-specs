# Judgment: Model Routing Remote Sync

**Target:** `requirements.md` and `design.md` at `94f2be2`. Two blind read-only judges on Sonnet; the author is Opus.

## Round 1

Confirmed severe 3 · suspect 0 · contradictions 0 · info 15

| Finding | Judges | Severity | Resolution |
|---|---|---|---|
| J-1 A newer registry does not reach a host with a recorded roster; the spec claimed it did | A-1, B-1 | severe | Claim narrowed; new scenario, report and DD-12; P-13 |
| J-2 After an offline or failed run, a remote-only id reads as retired and the printed command downgrades | A-2, B-2 | severe | Routing was already held; new scenario, report and DD-13; P-14 |
| J-3 P-6 citation did not return `docs/cli.md` | A-3, B-3 | severe | Second citation added |
| P-3 overstated | A-4, B-10 | info | Reworded |
| "Pricing" undefined | A-5, B-5 | info | Defined in FR-8 |
| `revision` unbounded | A-6, B-8 | info | Capped |
| Unused responses and DNS lookup can hold the process | A-7, B-6 | info | Design §6, FR-5 scenario |
| Step 8C and ids retired by a newer remote | A-8 | info | Design §9 |
| Invisible characters; free text in notes | A-9, B-4 | info | Allow-list; risk stated in full |
| Redirect from public HTTPS to loopback | A-10, B-7 | info | Forbidden |
| Token in cached URL | A-11 | info | Hash stored |
| YAML words as ids | A-12 | info | Rejected |
| `fetch` warning not reproduced on 18.20.8 | B-9 | info | DD-2 rewritten |
| Test budget against the lesson | B-11 | info | Raised |
| Optional types and extra note keys ambiguous | B-12 | info | Listed |
| Usage error waits for the network; `--dry-run` wording | B-13 | info | Delay accepted; wording in the sweep |
| Same revision, different content | B-14 | info | Publisher steps |

**Gate before the fixes:** not paused. Each severe finding had one answer once the brief's compatibility rule was applied, and the owner's mandate limits stops to risky ambiguity. Recorded here and in the final report so the owner can overrule it.

## Round 1 re-judgment (delta `94f2be2..0c92c97`)

J-1, J-2, J-3: resolved, both judges. Defects caused by the delta:

| Finding | Judges | Severity | Resolution (fix round 2, the last) |
|---|---|---|---|
| R-1 `process.exit` waits for a blocked DNS worker, so the new FR-5 clause could not hold | A D-1, reproduced on two Node versions | severe, one judge; accepted because it was executed | Fetch in a child process that is killed (DD-3) |
| R-2 The "new" notice repeats after the id was added; its wording invites a partial `--models` | A D-2, B D-1 | warning | Compares this run's roster; reworded |
| R-3 The "older registry" report misses a stale cache | A D-3 | warning | Trigger widened; custom-URL limit documented |
| R-4 No design for the stderr line on a usage error | A D-4, B D-2 | warning | Design §6 |
| R-5 Glossary, P-6 count | A D-5, B D-3, B D-4 | suggestion | Corrected |

## Final scoped re-judgment (delta `0c92c97..e35bfd5`)

R-1 to R-5: resolved, both judges. The kill design was executed on Node 18, 20 and 22 (macOS; not on Windows). No severe defect. Warnings and suggestions on `tasks.md` ownership, the T3 red run, the parent's read cap, an orphaned child and two listings were applied as text corrections.

**JUDGMENT: APPROVED ✅**
