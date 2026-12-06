# Execution: interactive, grouped AKILI flow diagram

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-flow-interactive` |
| Approved | Spec approval gate passed 2026-12-06 (JC, relayed: "option 2, Continue … work through T1..T5") at `25c1b73` |
| Scope of this run | T1–T5, then STOP at the post-T5 split checkpoint (design §9) |
| Approval Mode | gated (the relay authorizes T1→T5 continuation; any HALT, Pivot, tripwire, 3rd FAIL or real product/design decision stops the run) |
| Personas | `.agents/` copied from the main checkout (gitignored), `node bin/akili.js doctor --agents --fix --allow-branch` → "No persona drift blocking CI." (2026-12-06) |
| Spawning | No Step 8E wrappers (`.claude/agents/` absent): persona-seeded subagents. Implementer `sonnet` (T2), Reviewer `opus` (different model: author ≠ auditor) |
| Commit guard | `! git diff --cached \| grep -qiE '<maintainer pattern list>' && git commit …`. The pattern list is not written in committed files |
| Budget (design §9) | 10 tasks · ~1,650 code + ~1,450 test lines · 22 review rounds. Checkpoint after T5: T1–T5 ≤ 2,050 code + test lines and ≤ 14 rounds |

## Task Execution History

### T1: data model, schema and anti-drift tests — PASS (attempt 2)

#### Attempt 1 — 2026-12-06 — Reviewer FAIL

- **Files changed:** `assets/flow/akili-flow.json` (463 lines), `assets/flow/akili-flow-schema.json` (161), `test/flow-data.test.js` (498).
- **Implementer verification:** `node --test test/flow-data.test.js` → 17/17 (Node 22.23.4 and 18.20.8). `npm test` first reported 2706/1 fail: `test/diagram-design.test.js` "No Archify file ships" denylists `*.schema.json` in the pack list. **Leader decision (execute-time spec edit, meaning unchanged):** rename the schema to `assets/flow/akili-flow-schema.json` (repo convention: `review-schema.json`, `report-schema.json`), leaving the Archify guard untouched. Edited: `requirements.md` §3 Glossary and FR-1 graph integrity, `design.md` §2 and §3, `tasks.md` T1 scope, and `design.md` Premise Ledger row P-11 added (consumer missed at specify), count line updated. Correction closure: `grep -rn "\.schema\.json"` over the three spec docs → 0. `proposal.md` keeps the old name as approved history (intentionally kept). After the rename: `npm test` → 2707 pass, 0 fail.
- **Evidence re-run (Leader inline): VERIFIED.** 17/17 on Node 22 and on Node 18; `npm test` 2707/2707.
- **Falsifier reds (Implementer, verbatim):** (a) "no command node (or more than one) for file akili-finops.md: found 0" · (b) "edge execute-specify[0]: quote not found in .claude/commands/akili-execute.md" · (c) "edge constitution-propose: to nope is not an existing node or track" · (d) "node review belongs to more than one track (assurance, operate)" · (e) "L1: boxes audit and quick overlap" · (f) "…akili-zzz.md: found 0".
- **Reviewer (opus): STATUS: FAIL.** Issues, verbatim summary:
  1. The specify L2 item `skill: software-architect` quotes "If the feature is architecturally significant (a new module or service, a new integration or data flow", which stops before the skill's name. The quote does not prove the item (requirements §3 Glossary *Evidence quote*; design §5.4). Remediation: extend the quote through "load `software-architect`", and add a `detailErrors` rule that a `skill` item's quote contains its label, with a falsifier.
  2. `layout.2` holds only `expanded: "execute"`. FR-7 lets any node expand, and design §8.3 requires authored offsets, with DD-3 ruling out a layout engine. Remediation: key `layout.2` by every node with details, and run the box and 320×220 checks for each expansion.
- **Leader adjudication:** both issues are in T1 scope. Issue 2 was caused by the Leader's attempt-1 brief, which narrowed L2 to one command below design §8.3's obligation. Not a spec gap. Rework, with effort raised high → xhigh.
- **ADVISORY (recorded):** partial-proof quotes ("3 rework attempts, then HALT" quotes a heading without "3"; review "Summary comment" quotes "### Step 4: Output") · the line-number regex misses "lines 37" and "L45", and detail labels are not scanned · paths are not checked against boxes (the L0 `foundation~operate` path crosses the loop frame) · crowding risk at 900 px (24 px gaps; ~7 routes through a 160 px corridor; the L2 execute frame 24 px from the right column) · edge #14 "(trivial route)" is not carried as a label.
- **spawns:** implementer 33+2 calls, ~160k tokens, ended complete · reviewer 12 calls, ~115k tokens, ended complete.

#### Attempt 2 — 2026-12-06 — Reviewer PASS

- **Files changed:** `assets/flow/akili-flow.json` (666 lines, 47,413 B), `assets/flow/akili-flow-schema.json` (168), `test/flow-data.test.js` (547).
- **Changes:** the specify `software-architect` quote now runs through "load `software-architect`"; a rule that every `skill` quote contains its label; `layout.2` = `{width, height, expansions}` with 16 expansions (15 commands + kaizen), checked one by one; the line-number check widened ("lines N", `L45`, `#L9`, detail labels); [advisory-grade] stronger quotes for the execute HALT gate and the review summary-comment artifact.
- **Implementer verification:** 18/18 on Node 22 and on Node 18.20.8; `npm test` 2708/2708; `git diff --check` clean.
- **Evidence re-run (Leader inline): VERIFIED.** Same three results.
- **Falsifier reds (verbatim):** (i) "detail specify/golang-pro: the quote does not contain the skill name, so it does not prove the item" · (ii) "L2: no expansion layout for node propose" · (iii) "L2[audit]: boxes resume and audit overlap" · (a)–(f) still red.
- **Reviewer (opus): STATUS: PASS.** Both attempt-1 issues are fixed and their falsifiers are not vacuous. An independent script found 24 edges and 25 evidence entries matching design §5.3; 0 of 89 quotes missing; all 16 expansions complete, in canvas, overlap-free and 320×220; no dependency; no spec citation.
- **ADVISORY (recorded, not tasks):** the test cap is 61,440 B (60 KiB), which is lenient by 1,440 B against an SI reading of NFR-6's "60 KB" · polylines cross non-endpoint boxes in L1 and in every expansion (FR-3 BUT covers boxes only; consider edge clearance in T2 rendering) · the constitution, resume, validate and marketing frames touch the canvas edge (no margin for strokes or focus rings; revisit in T2/T8) · `\bL\d{2,}\b` skips a bare `L9`.
- **Implementer assumptions (carried):** L2 coordinates were generated once by an unshipped scratchpad placement and routing script, then frozen into the JSON. About 20 re-routed edges still cross a box. Frame bottom anchors are floored to the 8 px grid.
- **spawns:** implementer 21 calls, ~120k tokens, ended complete · reviewer 9 calls, ~94k tokens, ended complete.

**T1 summary:** requirements FR-1, FR-2, FR-3 BUT, NFR-1, NFR-2, NFR-6 (JSON). Decisions: schema renamed (P-11). 2 attempts, 2 review rounds.
**Running totals vs budget:** tasks 1/10 · code 0 + tests 547 = 547 authored lines (data 834 not counted) · review rounds 2 (T1 plan 2) · T1–T5 checkpoint so far: 547 / 2,050 lines, 2 / 14 rounds. No tripwire.
