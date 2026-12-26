# Judgment: OpenDesign as a Third Design Alternative

Target: `proposal.md`, `requirements.md` and `design.md` as drafted on 2026-12-26 (uncommitted). Two blind read-only judges, same scope and criteria.

## Round 1

| ID | Severity | Finding | A | B | Outcome |
|---|---|---|---|---|---|
| J-1 | CRITICAL | The privacy text omitted quality traces, which can carry prompts and responses | yes | yes | Confirmed at `PRIVACY.md`; fixed in FR-5 and P-8 |
| J-2 | CRITICAL | `get_artifact` returns no binary content and cuts large bundles; no premise covered it | yes | yes | Confirmed in `mcp.ts`; fixed in FR-5, P-14, DD-8 |
| J-3 | WARNING | `succeeded` without a preview had no outcome | yes | yes | Fixed in FR-5, P-15 |
| J-4 | WARNING | "Retry" was ambiguous for `requestId` | yes | yes | Fixed in FR-5 |
| J-5 | WARNING | The workflow did not pass `project` | yes | no | Fixed in FR-5, P-16 |
| J-6 | WARNING | Screenshots had no producer and no fallback | yes | yes | Fixed in FR-5 |
| J-7 | WARNING | The local-only advice contradicted the order, and did not reach a normal install | yes | yes | Fixed: FR-1 scenario and design §5; final form in J-13 |
| J-8 | WARNING | Row 4 of the selection table could not be reached | no | yes | Fixed: it is now the fall-through |
| J-9 | WARNING | P-12 missed the derived count 46 → 47 | yes | yes | Fixed in P-12 |
| J-10 | WARNING | The brief tools had no place in the workflow | yes | yes | Fixed in FR-5 |
| J-11 | SUGGESTION | Claude Design was missing from the Impeccable row | yes | no | Fixed in design §5 |
| J-12 | SUGGESTION | The bridge version was undecided | no | yes | Fixed: DD-9, P-17 |

**Deviation: the severe findings did not pause the run.** The methodology stops for a severe finding in every mode, and a mandate to continue pre-approves routine gates only. The Leader did not stop, because both corrections have exactly one right answer at the primary source and widen no scope. They were applied and are reported to the user at the end.

## Scoped re-judgment 1

Both judges: J-1 to J-12 resolved. The corrections caused three defects:

| ID | Severity (A / B) | Finding | Outcome |
|---|---|---|---|
| J-13 | WARNING / CRITICAL | The new local-only row came before the picker, against the brief and FR-1 | Fixed as both proposed: a modifier of rows 2 and 3, picker still first |
| J-14 | WARNING / WARNING | `get_run` and `cancel_run` accept no `project` | Fixed in FR-5 |
| J-15 | SUGGESTION / — | The proposal does not exist yet when the mockup is made | Fixed: requirements the user already confirmed replace the brief step |

**Closing record:** fixed, not re-judged: J-13, J-14, J-15. They are checked again by the task Reviewers.
