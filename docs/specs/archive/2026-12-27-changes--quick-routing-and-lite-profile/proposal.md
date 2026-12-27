# Proposal — Size routing and a real LITE profile

**Small work gets a default lighter than the full loop: `/akili-quick` for trivial edits, a new LITE profile for small logic changes and small zero-dependency apps, and the full loop for everything else.** One reference file owns the rule; the commands point at it.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Slug | `quick-routing-and-lite-profile` — given as the first token |
| Type | Change |
| Deliverable | software |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)`. Mandate as quoted in the brief: "Si por favor inicia !!!!", with "auto-approve routine gates and drive to tested, validated local commits" |
| Hard rules from the brief | Local commits only: no push, PR, merge, tag, release, npm publish or `akili update`. No `screencapture`. Repo text in English |
| Requirement source | The brief and `~/Development/akili-bench/progress.jsonl` |
| Source questions | skipped — supplied by the brief (pre-approved mode) |
| Depends on | none |

## 2. Intent

A small change should cost about what it is worth. Today a request that is too big for `/akili-quick` lands in the full loop, whatever its size.

## 3. Problem / Current Behavior

Round 1 of the benchmark built one small zero-dependency Todo app three ways. It is one run per arm.

| Arm | Wall time | Tokens | Human stops | Acceptance |
|---|---|---|---|---|
| Plain Claude | 2.8 min | 0.55M | 0 | 14/14 |
| `/akili-quick` | 2.1 min | 0.47M | 0 | 14/14 |
| Full loop | 107.3 min | 53.34M | 5 | 14/14 |

Source: `~/Development/akili-bench/progress.jsonl`. The brief adds that the full loop let 0 edge defects escape, while the other two arms missed one cross-tab case.

| # | Finding | Evidence |
|---|---|---|
| P1 | **The quick arm is not proof that quick covers small apps.** Its gate was overridden for the run; by the written rule the app fails it (logic, far over 20 lines) | `arm-quick-r1/docs/specs/quick/quick-log.md`: "triviality gate overridden with explicit user approval for a benchmark run"; `.claude/commands/akili-quick.md` *Triviality Gate* |
| P2 | **There is no lighter loop between quick and full.** `Lite` changes how long the documents are; it removes no phase, gate or report | `.claude/commands/akili-specify.md` depth table: the Lite row names documentation style only; the three phase menus apply at every depth |
| P3 | **Execution is the main cost**, not the documents: 35.03M of 53.34M tokens (66%), over 6 tasks and 10 review rounds | `progress.jsonl`, `execute` row |
| P4 | `/akili-propose` routes by type (Bug, Change, Trivial), so a small Change takes the same track as a large one | `.claude/commands/akili-propose.md` Step 1 table |

## 4. Proposed Outcome

- One ordered route table: quick, then LITE, then the full loop. First match wins.
- LITE is the default when its gate passes. The user can always ask for more rigor.
- A LITE spec has one approval, one or two tasks, an independent Reviewer on another model, and closes inside `/akili-execute` with its test and validation reports written.
- Clear signals move a change up a route, before and during execution.

## 5. Scope

- A reference file that owns the routes, the LITE gate, the LITE profile and the escalation signals.
- Pointers in `/akili-quick`, `/akili-propose`, `/akili-specify` and `/akili-execute`.
- After the design review, with the user's approval on 2026-12-27: `/akili-test` finds the installed persona, and the pre-deploy gate's `no` rule names local-only apps.
- Reopened by JC on 2026-12-27: LITE covers small changes to live software, and unclear deployment is treated as deployed under `pre-approved` (FR-8, FR-2).
- `AGENTS.md`, the docs pages, README, CHANGELOG and contract tests.

## 6. Non-Goals

- Widening the `/akili-quick` gate. It stays copy-only and cosmetic.
- Cutting the cost of the Standard and Full loop.
- Removing the independent Reviewer, the non-author evidence re-run or any hard stop.
- Changing personas, the CLI, the side panel, the tasks hook, or `/akili-validate`, `/akili-archive` and `/akili-resume`.
- Running benchmark Round 2.

## 7. Affected Users, Systems, And Specs

Users of the four commands on every host. The new file ships with the `software-architect` skill, so the installed skill file count changes. Specs with no `Profile` row behave as today.

## 8. Visual Reference

- Source: None. Commands, docs and tests only.

## 9. Requirement Delta Preview

- **ADDED:** route table; LITE gate; LITE profile; LITE close; escalation out of LITE; LITE for live software.
- **MODIFIED:** quick's first escalation target; propose's routing; specify's gates and judgment-day under LITE; execute's behavior without `.agents/` and after the last LITE task; what is recorded when the deployment is unclear.
- **REMOVED:** none.

## 10. Approach Options

| Option | For | Against |
|---|---|---|
| A. Widen the quick gate to small apps | Cheapest to run | No independent review, and quick missed the cross-tab case |
| **B. Add a LITE profile between quick and full (recommended)** | Keeps author ≠ auditor; cuts tasks, gates and phases | One more route to explain |
| C. Make the full loop cheaper everywhere | Helps all specs | Much larger; touches personas and every gate |

## 11. Recommended Approach

Option B, with the same spec file names as today. The panel, `/akili-resume`, `/akili-archive` and the tasks hook read those names, so none of them needs a change.

## 12. Risks, Dependencies, And Open Questions

| Risk | Handling |
|---|---|
| Risky work slips into LITE | The gate excludes security, shared contracts, stored-data changes, new exposure on live software, AI agents and video |
| Fewer checks let an edge defect escape | A fixed edge sweep turns each edge case into a scenario the Reviewer gates on |
| The size limits are judgment values | Stated as such; the user confirmed 800 lines |
| LITE's real cost is unmeasured | The CHANGELOG draft holds placeholders until the rerun, and a test stops a release that still has one |

## 13. Success Criteria

- The benchmark Todo app routes to LITE, and a copy edit still routes to quick.
- A LITE spec on a gated run asks for one approval between the request and the finished work; a bug also has its diagnosis approval.
- Specs without the marker behave exactly as before, with the local-app and unclear-deployment exceptions in `requirements.md`.
- A post-fix rerun of the Todo app meets the targets in `requirements.md` NFR-4: at least 75% less time and tokens and 80% fewer human stops than the full-loop baseline, with no loss of quality (added by JC, 2026-12-27).

## 14. Next Step

```text
/akili-specify changes/quick-routing-and-lite-profile
```

Proposal gate: `auto-approved (pre-approved mode)`.
