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
