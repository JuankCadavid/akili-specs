# Execution: interactive, grouped AKILI flow diagram

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-flow-interactive` |
| Approved | Spec approval gate passed 2026-12-06 (JC, relayed: "option 2, Continue … work through T1..T5") at `25c1b73` |
| Scope of this run | T1–T5, then STOP at the post-T5 split checkpoint (design §9). Widened by owner decisions: T6–T10 (2026-12-06), T8 polish (2026-12-06), T11, `/akili-test`, `/akili-validate` and `/akili-archive` (2026-12-07) |
| Approval Mode | gated (the relay authorizes T1→T5 continuation; any HALT, Pivot, tripwire, 3rd FAIL or real product/design decision stops the run) |
| Personas | `.agents/` copied from the main checkout (gitignored), `node bin/akili.js doctor --agents --fix --allow-branch` → "No persona drift blocking CI." (2026-12-06) |
| Spawning | No Step 8E wrappers (`.claude/agents/` absent): persona-seeded subagents. Implementer `sonnet` (T2), Reviewer `opus` (different model: author ≠ auditor) |
| Commit guard | `! git diff --cached \| grep -qiE '<maintainer pattern list>' && git commit …`. The pattern list is not written in committed files |
| Budget (design §9) | 10 tasks · ~1,650 code + ~1,450 test lines · 22 review rounds (planned; tripwire 12 tasks, 4,500 lines, 27 rounds). Checkpoint after T5: T1–T5 ≤ 2,700 code + test lines (raised from 2,050 by owner decision 2026-12-06) and ≤ 14 rounds. Actual: 11 tasks, ≈ 3,614 lines, 25 rounds |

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

### T2: pure renderer and Mermaid emitter — PASS (attempt 5, after HALTs and Amendment A-1)

#### Attempt 1 — 2026-12-06 — Reviewer FAIL

- **Files changed:** `assets/flow/akili-flow.mjs` (533), `assets/flow/akili-flow-fonts.css` (112 lines, 47,588 B, extracted), `test/flow-render.test.js` (390).
- **Implementer verification:** flow-render 18/18 on Node 22.23.4 and 18.20.8; `npm test` 2726/2726; static L1 render with fonts 76,196 B.
- **Evidence re-run (Leader inline): VERIFIED.** Same results.
- **Falsifier reds (verbatim excerpts):** (a) "not ok 9 - each of the 8 edge types has a unique stroke pattern and width, as designed … bug dash '6 4' !== '2 4'" · (b) "light loop #9CA3AF on #F7F5F0 is 2.33:1, needs 4.4:1" · (c) "not ok 1 - L0 draws one frame per track and a weighted aggregate edge per connected pair" · (d) "not ok 11 - renders are deterministic, LF only, with no volatile ids".
- **Design-route evidence (Implementer):** playbook build; ENV-1 (impeccable vendored); mode Experience; code-led against proposal §11.2; renders of L0, L1, L2 and dark checked in headless Chrome; polish (full) covered layer order, legend heads, outer margin, text-fit guard; finish review not run (AKILI execute); MWG not run.
- **Execute-time spec correction (Leader, factual, Low):** P-5 refuted. `grep -c "@font-face" assets/akili-flow.svg` → 1; only the latin subset is embedded (the comment table lists six). DD-7, P-5, design §3 fonts row and tasks T2 scope now say "latin only". Forward sweep: `grep -rn "latin-ext\|latin + latin" design.md requirements.md tasks.md` → only the corrected P-5 row. `proposal.md` R-4 kept as history.
- **Reviewer (opus): STATUS: FAIL.** Issues, verbatim summary:
  1. `TOKENS` adds `panel` and `sub` colors that design §8.2 does not list, exported to the component and contract, and absent from the independent expected table (the disqualifier's tautology). Remediation: use `ground` for fills and `ink` for sublabels, or amend §8.2.
  2. §8.2 says resume is a "thin solid fan", but it is drawn as one 1.25 px polyline with a ring, which the bug label halo hides in L1. Remediation: draw the fan, and assert each type's end mark.
  3. The design-route evidence line is missing (the Leader's brief did not carry it). Remediation: record the playbook line.
- **ADVISORY (verbatim summary):** the L2 4 px tolerance applies to every edge, and 8 of 16 expansions have a 4 px tuck, so prefer gap 0 · L1 data defects: `kaizen-propose` hidden under its own label (undoes §11.2 "Brand amber appears in only one place, the Kaizen return, so the eye lands on 'the next spec starts smarter'"); `constitution-propose` runs under the Kaizen pill; the "Pivot" label is covered by the bug label; `propose-quick` shares x=680 with the bug edge under specify/execute; platform hairlines cross; L0 `foundation~operate` strikes through "/akili-propose" · Kaizen is drawn as a 128×48 pill, but §11.2 says "a filled station marker … not a box" · the seed edge is drawn in ink, while §11.2 pairs Growth (seed) with forest · the globals scan misses `navigator`, `self`, `crypto`, `performance`, dynamic `import(` · no L1 track frames and CSS motion inside the reduced-motion gate: acceptable.
- **Leader adjudication:**
  - Issue 3 is resolved by recording the line above. The Implementer reported it, but the Leader's Reviewer brief omitted it.
  - Issues 1 and 2 are in scope: rework.
  - Three advisories state violations of approved design text (proposal §11.2, which design §8.1 adopts verbatim): the Kaizen return hidden, Kaizen drawn as a box, and seed not forest. Per KZ-changes--gate-falsifiability-2, a missing obligation is not an advisory, so they are promoted to conformance items.
  - The fixes need T1 data corrections (label anchors; the `constitution-propose` and `propose-quick` routes; the "Pivot" label; snapping the 4 px L2 tucks so the test needs no tolerance). These correct T1's delivered output so it meets design §8.1/§8.3; no requirement changes and no new task is minted. T1's suite must stay green.
  - The globals-scan widening is included as [advisory-grade].
  - Platform hairline crossings and the L0 `foundation~operate` strike-through are recorded as advisory only.
  - Effort raised high → xhigh.
- **spawns:** implementer 39 calls, ~173k tokens, ended complete · reviewer 19 calls, ~135k tokens, ended complete.

#### Attempt 2 — 2026-12-06 — Reviewer FAIL

- **Files changed:** `assets/flow/akili-flow.mjs` (549), `test/flow-render.test.js` (516), `assets/flow/akili-flow.json` (+19/−19, waypoints and label anchors only; 47,379 B).
- **Changes:** `panel`/`sub` removed (ground/ink), with an exact key-set test · resume drawn as a three-spoke fan, and the end mark asserted per type · the Kaizen return is the only amber edge, 88 px long, label above it · Kaizen drawn as a filled disc (r 8) with the label beside it · the seed edge in growth color · `constitution-propose` now runs along the top · bug label moved clear of "Pivot" · `propose-quick`/`quick-propose` moved to the x=760 corridor · 9 tucked edges re-routed onto side outlines (frames 320×220 put every bottom edge at 4 mod 8, off the 8 px waypoint grid), gap-0 test over all 16 expansions · globals scan widened [advisory-grade].
- **Implementer verification:** flow-render + flow-data 42/42 on Node 22.23.4 and 18.20.8; `npm test` 2732/2732.
- **Evidence re-run (Leader inline): VERIFIED.** Same results.
- **Falsifier reds (verbatim excerpts):** (i) "light token keys" · (ii) "resume-track-loop (resume) end marks … expected 'fan' actual 'ring'" · (iii) "light seed expected '#2F7D4F' actual '#14161A'" · (iv) "the label sits on the return's segment 1" · (v) "kaizen: archive-kaizen ends at [168,328], not on the frame outline {x:160,y:112,w:320,h:220}" · (a)–(d) still red.
- **Design-route evidence:** playbook build; ENV-1; mode Experience; motion none; MWG not invoked; craft floor via impeccable-bridge; polish by eye on L0, L1, L2 (execute in light and dark; specify, constitution, kaizen, propose, archive, audit, review, test in light); no engine or detector run.
- **Reviewer (opus): STATUS: FAIL.** All attempt-1 items hold at L1, and the T1 data edits touch only `layout`. Issues, verbatim summary:
  1. At L2 the Kaizen return is invisible or covered by its label in the `kaizen` expansion (`kaizen-propose` runs along propose's bottom outline, under the box, label centered on it) and in the `constitution` expansion (label on the return's vertical segment). Violates proposal §11.2 (binding via design §8.1). The beside-not-on test covers L1 only. Remediation: re-route, move labels, and extend the test to all 16 expansions.
  2. In the `archive` expansion, the seed label "PRD ↔ brand voice · angles" covers the frame's fourth item "diagram-design". Violates FR-3 THEN ("L2 draws the expanded command's items inside its frame"). Remediation: an expansion override for `constitution-marketing`, and a test that no edge-label rectangle intersects any expanded frame's item rows, for every expansion.
- **ADVISORY (recorded):** bug lines under specify/execute at x=680 · in the execute expansion, "Pivot" on specify's bottom edge and the bug label far from its edges · in the kaizen expansion, the security line appears to end at test and `archive-kaizen` runs under validate · in the constitution expansion, the seed route doubles back across the return · at L1, the Kaizen label touches propose's outer ring · the resume fan ends in empty space at [720,304] · `ci-review` hugs x=1120 · unused `level` parameter in `nodeSvg` · the Implementer's archive L2 render in `t2b/` was stale.
- **Leader adjudication:** both issues are in scope (the same §11.2 and FR-3 obligations at L2). Attempt 3 is the last before HALT. Effort ceiling: held xhigh (T2 Implementer already at xhigh; no distinct stronger auditor configured beyond the current opus Reviewer) — fresh worker with the full Attempt History. The attempt-3 brief requires class-wide tests over all 16 expansions so no instance survives.
- **spawns:** implementer 46 calls, ~247k tokens, ended complete · reviewer 16 calls, ~117k tokens, ended complete.

#### Attempt 3 — 2026-12-06 — Reviewer FAIL (third)

- **Files changed:** `assets/flow/akili-flow.mjs` (548), `test/flow-render.test.js` (603), `assets/flow/akili-flow.json` (layout overrides only, 47,426 B).
- **Changes:** class-wide test A (Kaizen return on L1 and all 16 expansions: ≥ 24 px clear stretch, ends on propose's outline pointing in, label not on the line) and test B (no edge-label rect on an expanded frame's text rows, no edge through the frame interior; 16 expansions). Instances fixed in the kaizen, constitution, propose, specify, test, validate and archive expansions. `nodeSvg` lost its unused parameter.
- **Implementer verification:** flow-render + flow-data 43/43 on Node 22.23.4 and 18.20.8; `npm test` 2733/2733; `git diff --check` clean.
- **Evidence re-run (Leader inline): VERIFIED.** Same results.
- **Falsifier reds (verbatim):** "kaizen: the Kaizen return has no visible stretch of 24 px (longest 7.5 px clear of every box)" · "constitution: the label of the Kaizen return sits on the line ({"id":"kaizen-propose","x0":252,"x1":388,"y0":280,"y1":295})" · "archive: label of constitution-marketing covers the frame's item diagram-design" · "archive: edge constitution-marketing runs through the frame's interior".
- **Reviewer (opus): STATUS: FAIL.** The attempt-2 cases are fixed, and tests A/B are class-wide and not vacuous. Two defects remain that the tests do not catch, found by pixel-probing renders (`vis.mjs` in the session scratchpad `rv-t2c/`). Verbatim summary:
  1. In the `constitution` and `propose` expansions, the Kaizen return does not visibly reach propose (arrowhead 0/110 px visible, 32/110 in the other 15 views). In `constitution` the route climbs along the constitution frame's right border (x=320, overpainted) and its last 24 px and arrowhead coincide with `constitution-propose`'s (identical polygon `319 141 328 136 319 131`, painted later). In `propose` it merges with `constitution-propose` from x=288. Violates proposal §11.2 (binding via design §8.1): "Kaizen is its return arc"; "Brand amber appears in only one place, the Kaizen return…". Remediation: own approach into propose, final segment ≥ 12 px, and test A extended (no sample within 1.5 px of any box outline; last 24 px share no point with another edge; arrowhead polygon unique).
  2. In the `resume`, `audit` and `quick` expansions, the top-right legend (reaching y≈136 at L2) is painted over expanded frames and stations: `resume`'s own name, sublabel and items are unreadable, and the resume/audit station names are covered. Violates FR-3 ("L2 draws the expanded command's items inside its frame"; "L1 draws every node") and design §8.3 (legend as its own top-right region). Remediation: re-author those offsets or reserve a legend region, plus a test that the legend bbox intersects no node box or frame over L1 and all 16.
- **ADVISORY (recorded):** in the kaizen expansion the bug label overlaps the frame border and blank interior (test B checks text rows only) · in the quick expansion the bug label floats away from its line · in the constitution expansion the seed start stub reads as pointing at propose · the propose expansion is crowded around specify · corridor hugging · the kaizen vertical at x=520 crosses the bug label halo.
- **spawns:** implementer 54 calls, ~226k tokens, ended complete · reviewer 29 calls, ~131k tokens, ended complete.

## HALT: T2

- **Cause:** three Reviewer FAILs (rework ceiling). The run stops for the user (relay rule: "stop immediately if … a task gets a 3rd FAIL").
- **FAIL reports:** attempt 1, 2 and 3 above (verbatim summaries; the full reports are in the session transcript).
- **Implementer summaries:** attempt 1 built the renderer (18 tests); attempt 2 fixed tokens, resume fan, Kaizen marker, seed colour, L1 legibility and gap-0 (42 tests); attempt 3 added class-wide L2 tests A/B and fixed 10 instances (43 tests).
- **Final verification output:** flow-render + flow-data 43/43 (Node 22.23.4 and 18.20.8); `npm test` 2733/2733, 0 fail. The code is green. The open defects are visual and were found only in rendered pixels.
- **Leader hypothesis (root cause):** the FAILs are not renderer logic. They come from hand-authored layout data: 16 per-expansion layouts on an 8 px grid that cannot reach a 220 px frame's bottom edge. Each rendered-legibility rule (§11.2's Kaizen-return clause, the legend region) was encoded as a test only after a Reviewer found a pixel case, so every attempt closed the cited cases and the next probe found the next ones. Design §8.3's per-command L2 re-layout (16 authored expansions) is the scaling cause. Rendered-legibility evidence was planned for T8 (rendered measurement), but §11.2's binding text made it a T2 conformance gate. Spec-level tension: design §8.3 L2 (re-layout per expansion) vs §11.2 legibility at every level, with no rendered gate before T8.
- **Rollback, by tree state:** **deferred, not run.** The tree holds the halted task's changes (new `assets/flow/akili-flow.mjs`, `assets/flow/akili-flow-fonts.css`, `test/flow-render.test.js`; modified committed `assets/flow/akili-flow.json`) plus the Leader's spec records (`execution.md`, `tasks.md`, and the P-5/DD-7 correction in `design.md`). Step 4's restore would delete three attempts of green code (≈1,150 lines). That is a destructive action, which always stops for the user, so the Leader leaves the tree untouched and asks. Backup copy and patch: session scratchpad `t2-halt-backup/` (not durable). No path is unattributed.
- **Running totals vs budget:** tasks 1 done of 10 (T2 halted) · code + tests 547 (T1) + 548 + 603 (T2) = 1,698 authored lines (T1–T5 plan 1,700, checkpoint 2,050; whole-spec tripwire 3,800) · review rounds 5 (T1 2, T2 3) of the checkpoint's 14 · test lines run ahead of plan (T2 tests 603 vs ~350 planned). With T3–T5 still planned at ~600 code + test lines, the post-T5 checkpoint (2,050) would very likely trip.

## Pivot: Amendment A-1, 2026-12-06 (drafted, then APPROVED by JC)

- **Trigger:** HALT on T2 (above). JC chose option 2: "cambia el diseño con la leyenda aparte y el panel superpuesto, conserva el código de la T2 y haz un último intento".
- **Tree:** the T2 attempt-3 code stays in the working tree, uncommitted (rollback not run, per JC). No rework has started.
- **Amendment drafted (working tree only, not committed, not self-approved):**
  - design: answer-first note; Document Control row; §4 (no `layout["2"]`), §6 (`expanded` = one id; band in every render), §8.2, §8.3 (legend band, overlay panel, legibility gate), §9 *Amendment A-1 accounting*, DD-13 (legend band), DD-14 (overlay panel; reversion of the L2 part of DD-3 and §8.3, with the challenge answered), P-12 (the 4 mod 8 frame-bottom finding), §13 two risks.
  - requirements: Document Control row; glossary (L2, legend band); FR-3 AND (L2 overlay panel; legend band) and BUT (data coordinates for L0/L1, panel on the render output); §8 rendered-legibility row; §9 index row for FR-3.
  - tasks: Document Control status and A-1 row; coverage rows for FR-3 and the legibility gate; T2 A-1 scope, falsifiers (e)–(i) and Done; A-1 notes in T3, T4, T6, T7, T8 (check 8 added, HITL verdict 1–8).
- **Correction closure sweep:** `grep -n "320 × 220\|pushes neighbors\|top-right\|expansions\|inside its frame\|attached to the frame\|1–7" requirements.md design.md tasks.md` → only struck-through text, the A-1 rows themselves and P-12 (historical). T1's scope text (historical, `[x]`) is unchanged; its data and tests change under T2's A-1 scope.
- **Budget:** actuals 1,698 code + test lines, 5 rounds, 1 task done. T2 attempt 4 ≈ −150 / +165 lines → ≈ 1,715, 6 rounds. Post-T5 checkpoint projected to trip on lines (≈ 2,315 > 2,050); rounds 12 ≤ 14 if no extra round. Whole spec: ≈ 3,715 at plan, ≈ 4,300 at the observed test rate (> 3,800); rounds 23 ≤ 27; tasks 10 ≤ 12. Thresholds unchanged.
- **Attempt rule:** T2 attempt 4 is the single extra attempt JC authorized; a FAIL on it is a HALT.
- **Status:** waiting for JC's approval of A-1 and answers to the open design questions. No commit.
- **Approval (2026-12-06, JC, relayed):** A-1 APPROVED with attempt 4 of T2. Widget answers: legend band **below** the drawing; panel in the **corner farthest from the command**; **dim everything except the command, its edges and its neighbours** (the recommended option each). JC's words: "Apruebo el cambio de diseño y el último intento de la T2, con la tabla de fuentes recortada a latin". The DRAFT wording is removed from design, requirements and tasks. Attempt 4 is the last: a FAIL is a HALT, no attempt 5.
- **Leak-grep false positive (decision):** the fonts CSS comment table is cut to the latin row only (the other five rows described subsets that are not embedded, DD-7), in T2 attempt 4. No guard or script changes.

### T2 attempt 4 (final, A-1) — 2026-12-06 — Reviewer FAIL → HALT

- **Files changed:** `assets/flow/akili-flow.mjs` (595), `test/flow-render.test.js` (776), `test/flow-data.test.js` (518, −29: L2 checks removed with reasons, `layout["2"]` falsifier added), `assets/flow/akili-flow-schema.json` (148, −20), `assets/flow/akili-flow.json` (31,038 B; `layout["2"]` removed, `kaizen-propose` label x 256 → 240), `assets/flow/akili-flow-fonts.css` (107; comment table cut to the latin row).
- **Implementer verification:** flow-render + flow-data 43/43 on Node 22.23.4 and 18.20.8; `npm test` 2733/2733; `git diff --check` clean; 12-digit grep 0 on all changed files.
- **Evidence re-run (Leader inline): VERIFIED.** Same results.
- **Falsifier reds (verbatim excerpts):** (e) "L2 resume: legend sample sequence (110.8,20.8..113.3,23.3) is not inside its strip y 760..816, x 0..1120" · (f) "constitution: the panel is at top-left (16,16), the rule picks bottom-right (784,576)" · (g) "constitution: item row "software-architect" (806.0,919.0..944.8,932.8) is not inside the panel" · (h) "$.layout: unknown key "2"" · (i) "L1: the Kaizen arrowhead (395 95 400 104 405 95) is the same polygon as the arrowhead of constitution-propose" · (a)–(d) still red.
- **Design-route evidence:** playbook build; ENV-1; mode Experience; polish by eye on L0, L1, L1 dark, L2 execute dark and all 16 L2 light (contact sheets); one label nudge.
- **Reviewer (opus): STATUS: FAIL.** A-1 largely conforms: view counts asserted (18 band views, 16 panels, 16 dim sets), the corner rule and tie order are right, the dim set is exact, schema/data/fonts clean, 43/43 on both Nodes, renders byte-identical. Verbatim summary:
  - **Spec gap (escalate, not counted against the Implementer):** in `security` and `review` the approved corner rule places the panel top-left, covering the left 16 px of **propose** (track tab, ring) — a lit neighbour, not dimmed context, contrary to design §8.3 "they are dimmed context at L2, not content" and requirements §8. No other lit node, edge or label covered in any of the 16 views.
  - **Issue 1:** in `L2 kaizen` the leader starts on the invisible 128×48 authored box, ≈ 60 px from the drawn disc, so the panel looks tied to nothing. Violates FR-3 (A-1) "tied to the node's L1 box by a leader" read with §8.1/§11.2 "a filled station marker … not a box". Remediation: use the disc's bounding square for milestones; assert the leader starts on the circle.
  - **Issue 2:** the L0 band test does not collect weight labels or frame texts, so "or label" is unasserted at L0 (the render itself complies). Remediation: add them to the L0 collection.
- **ADVISORY (recorded):** L0 aggregate edges strike frame text · L1 `audit-*` lines along specify's bottom outline, hidden under bug lines; three arrowheads share (480,136) · long diagonal leaders · translucent dimmed boxes · `track:X` edges not lit when the expanded node is a member of X (settle in FR-7/T6) · `panelRect` fallback to top-right untested.
- **Leader probe (box-only, edges not checked):** a corner that covers no lit node box exists in both views: `security` → top-right or bottom-left clear; `review` → top-right or bottom-left clear.
- **spawns:** implementer 46 calls, ~211k tokens, ended complete · reviewer 22 calls, ~163k tokens, ended complete.

## HALT: T2 (second), 2026-12-06

- **Cause:** the single owner-authorized extra attempt failed review. Per the owner's rule, no attempt 5 is started.
- **Tree:** unchanged and uncommitted (attempt-4 code, amended spec docs). Nothing committed: the amendment commit was conditional on a PASS.
- **Root cause of the remaining failure:** one rule gap in the approved A-1 corner rule (it avoids only the expanded node, not its lit neighbours) plus two small, local defects (Kaizen leader anchor, an L0 test collection).
- **Budget:** 1,889 authored code + test lines (T1 tests 518 after −29; T2 code 595, tests 776) · 6 review rounds · 1 task done. No tripwire has tripped. Post-T5 checkpoint projection: 1,889 + 600 = ≈ 2,489 > 2,050 lines (would trip); rounds 6 + 6 = 12 ≤ 14.

## A-1 addendum and attempt 5 authorization, 2026-12-06

- **JC decision (relayed):** option 1, attempt 5 explicitly authorized. Words: "Autorizo el intento 5 de la T2 con la regla del panel ajustada para no tapar vecinos encendidos" · "El panel debe evitar las estaciones, flechas y etiquetas encendidas".
- **Addendum to DD-14 (recorded in design §8.3 and §9, requirements FR-3, tasks T2):** the panel skips any corner where it would overlap the expanded command or any lit station, lit edge or lit edge label. Also in scope: Kaizen leader on the drawn dot; L0 band test covers weight labels and frame texts; tests for the new rule across all 16 views.
- **Attempt rule:** attempt 5 is the last. A FAIL is a HALT; no attempt 6.
- **Read-only pre-check (Leader, before implementation):** probe `scratchpad/a1b/corners.js` over the L1 layout data (lit set = FR-7 highlight set, `track:` endpoints expanded to members; stations = authored boxes; edges = waypoint polylines inflated by 6 px for stroke and end marks; edge labels = 5.5 px per character + 4 px, 15 px tall). Valid corners per view:

| View | Valid corners |
|---|---|
| constitution | top-right, bottom-right |
| propose | top-right, bottom-right, bottom-left |
| specify | top-right, bottom-right, bottom-left |
| execute, test, validate | all four |
| archive, kaizen, audit, quick, marketing | top-right, bottom-right, bottom-left |
| resume | bottom-right, bottom-left |
| security | top-right, bottom-left |
| review | top-right, bottom-left |
| seo | top-right, bottom-right, top-left |
| finops | top-right, top-left, bottom-left |

  Every view has at least two valid corners, so implementation proceeds and no fallback rule is introduced.

### T2 attempt 5 (last, A-1 addendum) — 2026-12-06 — Reviewer PASS

- **Files changed:** `assets/flow/akili-flow.mjs` (661, +66 vs attempt 4), `test/flow-render.test.js` (848, +72); unchanged since attempt 4: `test/flow-data.test.js` (518), `assets/flow/akili-flow-schema.json` (148), `assets/flow/akili-flow.json` (409 lines), `assets/flow/akili-flow-fonts.css` (107).
- **Changes:** corner rule skips corners that overlap the expanded node or any lit station (box + 4 px ring), lit edge (polyline + 6 px) or lit edge label; no fallback (a view with no valid corner throws, naming the view; none does) · Kaizen leader starts on the drawn dot · L0 band test collects weight labels and frame texts · panel tests over all 16 views with an independent expected-corner computation and ≥ 2 valid corners asserted per view.
- **Chosen corners:** constitution BR · propose BR · specify BL · execute BL · test TR · validate BR · archive BR · kaizen BR · resume BL · audit BL · quick BL · security BL · review BL · seo TR · marketing TR · finops TL. Each is in the Leader's pre-check valid set.
- **Implementer verification:** flow-render + flow-data 43/43 on Node 22.23.4 and 18.20.8; `npm test` 2733/2733; `git diff --check` clean; 12-digit grep 0 on all six files.
- **Evidence re-run (Leader inline): VERIFIED.** Same results.
- **Falsifier reds (verbatim excerpts):** (j) "security: the panel is at top-left (16,16), the rule picks bottom-left (16,576); valid corners: top-right, bottom-left" and "security: the panel covers the lit station propose" (review red too) · (k) "kaizen: the leader starts 60.4 px from the drawn dot (centre 224,136, r 8)" · (l) "L0: weight label 2 reaches y 1179, into the band strip below y 560" (Reviewer re-ran with one label moved: "weight label 2 reaches y 577") · (a)–(i) still red.
- **Design-route evidence:** playbook build; ENV-1; mode Experience; motion none; MWG not used; polish by eye on L0, L1, L1 dark, L2 execute dark and all 16 L2 light (contact sheets); detector not run.
- **Reviewer (opus): STATUS: PASS.** Pixel probe of all 16 L2 views with dimmed layers, panel and grid hidden: 0 lit ink pixels inside every chosen panel rect (closest lit ink 11.5 px, propose view). Valid sets equal the Leader's pre-check; the chosen corner is the farthest valid one in all 16. Kaizen leader starts 8.000 px from the disc centre. Falsifiers (j), (k), (l) re-run by the Reviewer. No issues.
- **ADVISORY (recorded, not tasks):** the module and the test size labels with the same 5.5 px/char rule (could drift together if fonts change; a raster check in T3 would be the independent check) · design §8.3 "farthest" leaves the distance measure implicit (both use the rectangle gap) · long leaders cross lit lines (e.g. the security leader over the lit bug edge) · the dim-group strip regex in the test would break on nested groups (fails loudly).
- **spawns:** implementer 35 calls, ~157k tokens, ended complete · reviewer 22 calls, ~104k tokens, ended complete.
- **Running totals vs budget:** tasks done 2 of 10 · authored code + tests 2,027 (T1 tests 518 after the A-1 removal; T2 code 661, tests 848) vs T1–T5 checkpoint 2,050 (plan 1,700) and whole-spec tripwire 3,800 · review rounds 7 (T1 2, T2 5) vs checkpoint 14 and tripwire 27 · T2 took 5 attempts (3 + 2 owner-authorized). No tripwire has tripped; the checkpoint is measured at the end of T5.

## Owner decisions, 2026-12-06 (after T2 PASS)

- (a) "Sí, sigue con la T3": start T3.
- (b) "Sube el límite de líneas del punto de control y sigue sin dividir": the post-T5 checkpoint line limit is raised from 2,050 to **2,700**, with no split. JC gave no number; the owner-side coordinator set 2,700. The checkpoint round limit stays 14. The whole-spec tripwire is unchanged: 3,800 lines, 27 rounds, 12 tasks, a 3rd FAIL on any task. Recorded in design §9 (split-checkpoint row) and tasks.md Document Control.
- (c) "Sí, agrega la frase sobre la distancia dentro de la T3": design §8.3 now says distance is the gap between the panel rect and the expanded node's box. It matches the T2 code and tests (the T2 Reviewer's advisory), so no code change.
- **Stop before T3 (coordinator stop rule: "a projection showing the 3,800-line whole-spec limit will trip").** Actuals 2,027 code + test lines. The design §9 plan for T3–T10 is 2,000 lines (T3 430, T4 110, T5 60, T6 520, T7 710, T8 80, T9 90, T10 0). Projection at plan: 4,027 > 3,800. If T3–T5 end exactly at the 2,700 checkpoint: 4,100. At the observed test overrun (T1 1.7×, T2 2.4× plan) it is higher. T3 is not started; these spec edits are uncommitted and wait for the owner's answer.
- **Owner decision 2026-12-06 (JC, option 1):** "Sigue con la T3 a la T5 y decidimos el límite total en el punto de control con números reales". The coordinator's stop rule on a *projected* whole-spec trip is removed. The whole-spec line budget is decided at the T5 checkpoint with real numbers; the 3,800-line tripwire still applies if it is actually reached. T3 starts.

### T3: generator, static and animated SVG, retire `animate-flow.js`, update figure tests

#### Attempt 1 — 2026-12-06 — Reviewer FAIL

- **Files changed:** `scripts/build-flow.js` (new, 129), `scripts/animate-flow.js` (deleted), `test/flow-figure.test.js` (+38), `test/flow-figure-contract.test.js` (−7), `test/flow-figure-animated.test.js` (−17), `test/flow-figure-animated-contract.test.js` (+3), `docs/flow.md` (markers, Mermaid block, figure alt), `CHANGELOG.md` (one `[Unreleased]` bullet), `assets/flow/akili-flow.json` (`description` only), both SVGs regenerated (77,261 B / 80,115 B, 1152×848 with the legend band).
- **Leader adjudications during the attempt (consumer and boundary calls):** (1) the old FR-3 alt pins, T1's `descriptionErrors` and FR-4's desc = alt can only all hold with one text, so the alt **wording** moved from T5 to T3: `data.description` = the previous alt + one sentence of routes written from design §5.3; the `docs/flow.md` alt equals it. T5 keeps the README alt sync, the docs-overview pins and the quote-check. (2) CHANGELOG `[Unreleased]` states the regenerated animated size (repo convention); released sections untouched.
- **Evidence re-run (Leader inline): VERIFIED.** `node scripts/build-flow.js --check` → "build-flow: up to date", exit 0 · `npm test` 2735/2735 (Node 22.23.4) · four figure files + flow-data + flow-render 93/93 (Node 18.20.8) · `git diff --check` clean · `package.json` unchanged.
- **Falsifier reds (verbatim):** (a) "build-flow: stale assets/akili-flow.svg (run node scripts/build-flow.js)", exit 1; "not ok 43 - staleness: both SVGs equal the generator output byte for byte, and a second run is identical" · (b) "not ok 50 - standalone and identity: …" · (c) "not ok 23 - overlay: three iterations, never infinite, no fill-mode carry-over" · (d) "not ok 21 - overlay: reduced-motion block stops every overlay animation" · (e) "not ok 33 - FR-1 AND: /akili-review shares the assurance track and its colour with /akili-security, with a CI cue".
- **Red run (retired assertions vs the new SVG):** three lanes "actual [] / expected ['01 / Once per project', …]" · review kind "'no node /akili-review'" · dashed bug "actual [] / expected ['review','security']" · font floor "Cannot read properties of null" · animated staleness "missing hook: path data-edge-id="e1"" · overlay count "expected: 18, actual: 17".
- **DD-9 mapping (retired → kept intent → new assertion):** three lanes → no unpackaged command → "FR-1 BUT: every drawn station is a data node on its data track…" · `data-node-kind`/`data-node-context` → review beside security with a CI cue → "FR-1 AND: /akili-review shares the assurance track…" · dashed edges → both bug edges dashed, one labelled → "FR-1 AND: both /akili-security and /akili-review have a dashed bug edge…" · growth frame and g1 → growth holds seo + marketing, link dashed and labelled → the two "FR-8:" tests · marketing sublabel → "FR-1 AND: /akili-marketing says it drafts and never publishes" · font floor → "FR-1 AND IT MUST: font floor at 900 px…" · staleness → two "staleness:" tests + CLI `--check` · keyframe subsequence → "subsequence: … the animated file is exactly the static file" · 10 traces + 8 outlines → "overlay: 8 traces, one pulse on every bug edge and 8 outlines…" · g1 id → "overlay: no element reuses the route of the constitution to marketing seed edge" · anytime rects → "overlay: outlines surround exactly the eight loop stations…" · colours → "overlay: loop traces and glows use the ink; the Bug Track pulse uses its edges' red" · hook failure → "data failure" + relay-edge test · built-ins → "FR-6 AND IT MUST: the generator requires only Node built-ins…" · standalone + size → `flow-figure.test.js`.
- **Independent raster check (Implementer, `rsvg-convert` at 900 and 1800 px, per-text ink boxes):** 64 texts; 0 label/label and 0 label/station-text ink overlaps; 0 texts outside their station box (min slack 8.0 units). Sublabels use a fallback sans in rsvg, so their widths are approximate.
- **Reviewer (opus): STATUS: FAIL.** Verified: raw-byte staleness, `--check`, size, canvas, font floor (10.5 → 8.2 px, labels 12 → 9.4 px at 900 px), `.gitattributes`, NFR-4, CHANGELOG, every route in the new description sentence against §5.3 (no false route), and the overlay timing by seeking animations in headless Chrome (18 animations, 9 s × 3, Bug Track pulses at 7.4 s peaking 0.5 at 7.8 s, 0 animations under reduced motion, flash bound held). Issue (verbatim summary): no test checks **which** edges the overlay draws; mutation `RELAY` `"constitution-propose"` → `"audit-propose"` keeps all four figure files green (50/50). Violates FR-4 *animated figure* BUT "it must NOT animate anything outside the loop, Kaizen and Bug Track edges" and T3 Scope 3 "overlay isolation". Remediation: assert the `mo-t` `d` values equal, in order, the static `data-edge` `d` of the 8 relay edges, and the `mo-b` `d` set equals exactly the `type === "bug"` edges; show it red with that mutation; add the row to the DD-9 mapping.
- **ADVISORY (recorded):** description wording "Growth: /akili-seo stands alone, as does /akili-finops (cost)" files finops under Growth (any rewording must stay in sync across data, alt and pins) · the standalone test rejects only `http(s)` references, not relative ones · the NFR-2 "never ships the generator" test still names only `animate-flow.js` · two `akili-motion` groups vs FR-4 "one `aria-hidden` CSS overlay" (layering; old figure precedent).
- **Leader adjudication:** issue in scope; rework. Effort high → xhigh. Advisories not added.
- **spawns:** implementer ~187k tokens across the attempt and 3 adjudication messages, ended complete · reviewer 20 calls, ~125k tokens, ended complete.

#### Attempt 2 — 2026-12-06 — Reviewer PASS

- **Files changed:** `test/flow-figure-animated.test.js` only (+14; now 250 lines). Generator and SVGs byte-identical to attempt 1.
- **Change:** new test "overlay: traces follow, in order, the static routes of the loop path edges; pulses are exactly the bug edges". The expected relay edges come from the data (one sequence or feedback edge per hop of the loop path), not from the generator's `RELAY`. Bug pulses are compared as a sorted set against every `type === "bug"` edge.
- **Evidence re-run (Leader inline): VERIFIED.** `--check` "build-flow: up to date" · `npm test` 2736/2736 (Node 22.23.4) · four figure files 51/51 (Node 18.20.8) · `git diff --check` clean.
- **Falsifier reds (verbatim):** `RELAY` "constitution-propose" → "audit-propose": "not ok 17 - overlay: traces follow, in order, the static routes of the loop path edges; pulses are exactly the bug edges" (with "+ 'M880 264L692 264Q680 264 680 252L680 148Q680 136 668 136L480 136'," / "- 'M192 40L388 40Q400 40 400 52L400 104',") · one bug pulse on `audit-propose`: same test red.
- **Reviewer (opus): STATUS: PASS.** Re-ran the attempt-1 mutation with the CHANGELOG count updated: 50 pass, 1 fail (only the new test). An extra relay edge turns 4 tests red; a tampered SVG trips `--check` and the staleness and standalone tests. Not a tautology. No issues.
- **ADVISORY (recorded):** the loop path is hard-coded in the test as the independent oracle; a change of loop stations changes test and data together.
- **spawns:** implementer (same worker, rework message) 2 calls, ended complete · reviewer 5 calls, ~69k tokens, ended complete.
- **Running totals vs budget:** tasks done 3 of 10 · authored code + tests 2,187 (T1 518; T2 661 + 848; T3 129 + 31 net test lines: +38 −7 −3 +3) vs checkpoint 2,700 and whole-spec tripwire 3,800 · review rounds 9 (T1 2, T2 5, T3 2) vs checkpoint 14 and tripwire 27.

## Owner decision 2026-12-06: leak-grep on added lines only

- **JC (relayed):** "El control de filtraciones revisa solo las líneas agregadas, desde ahora" and "Sí, busca [the fifth pattern] solo como palabra completa".
- **New guard (the commit command, no repo script):** run on the **added** lines of the staged diff only (`git diff --cached -U0`, lines starting with `+`, excluding the `+++` headers), case-insensitive, with the maintainer's pattern list of private project names, one of them now matched as a whole word only, and runs of 12 or more digits. A hit on an added line is a STOP: report it, never bypass.
- **Why:** the T3 commit was blocked by 8 hits (4 lines, each in both old SVGs), all on **deleted** lines of the old Archify SVGs: the 12-digit run inside a font-subset sha256 in the old comment table, the word "associated" (twice) in the old embedded license text, and a 14-digit float in the old markup. None of that text is in the new generated files. The coordinator tested the new form: "associated" passes, the whole-word pattern is caught, 12+ digit runs are caught; the T3 staged diff has 0 added-line hits.

### T4: PNG hand step and sidecar pin

#### Attempt 1 — 2026-12-06 — Reviewer PASS

- **P-10 settled (first step):** `node -e "require.resolve('playwright-core')"` from the repo → MODULE_NOT_FOUND · `npm root -g` has no top-level `playwright-core` · it exists only at `@playwright/cli/node_modules/playwright-core` (1.62.0-alpha), reachable through `PLAYWRIGHT_CORE_PATH` and the script's own global lookup · default `chromium.launch()` fails: "Executable doesn't exist at …chromium_headless_shell-1232…" (installed: 1228, 1234, 1248, 1255) · launching with `executablePath` = the installed 1255 headless shell works. The script therefore accepts an optional `PLAYWRIGHT_CHROMIUM_PATH` (documented in the script and the checklist). Design P-10 updated.
- **Files changed:** `scripts/render-flow-png.js` (new, 61; not shipped), `test/flow-png-sidecar.test.js` (new, 39, 3 tests), `assets/flow/akili-flow.png.json` (new sidecar, `width` 1800), `assets/akili-flow.png` (regenerated by hand: 1800 × 1325, 206,113 B; was 167,447), `test/flow-figure-contract.test.js` (IHDR and width assertions moved to the sidecar suite; size cap kept; net −1), `docs/release-checklist.md` (+1 maintainer step), `.gitattributes` (sidecar `-text`; the PNG is binary and never byte-compared).
- **PNG looked at:** `assets/akili-flow.png` (current SVG with the legend band; viewed by the Implementer and the Reviewer).
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2739/2739 (Node 22.23.4) · sidecar + figure-contract 14/14 (Node 18.20.8) · `build-flow --check` up to date · `git diff --check` clean · `package.json` unchanged · `sips` → 1800 × 1325.
- **Falsifier reds (verbatim):** SVG label changed without re-rendering → "not ok 2 - FR-5: the sidecar svgSha256 is the SHA-256 of the raw committed SVG" · sidecar width 1799 → "not ok 1 - FR-5: the PNG is 1800 px wide and the sidecar records the same width". Red run: ENOENT before the sidecar existed (predicted, greenfield).
- **Reviewer (opus): STATUS: PASS.** Verified IHDR read (big-endian at offset 16 after the tag check), raw-byte hash, no PNG byte/pixel compare, no browser in tests, exit 2 with guidance (run on a copy with no resolvable Playwright), checklist step, NFR-1/4/5, packaging. `PLAYWRIGHT_CHROMIUM_PATH` judged within FR-5 ("a Playwright found on the machine") and design §6. No issues.
- **ADVISORY (recorded):** `file://` URL built by string join breaks on Windows (`url.pathToFileURL` would fix it; maintainer hand step only) · `findPlaywright` swallows the error of a broken install as "not found" · design §6 could name the new variable at the next amendment.
- **spawns:** implementer 18 calls, ~90k tokens, ended complete · reviewer 7 calls, ~79k tokens, ended complete.
- **Running totals vs budget:** tasks done 4 of 10 · authored code + tests 2,286 (T1 518; T2 1,509; T3 160; T4 99: script 61, tests 39, −1) vs checkpoint 2,700 and tripwire 3,800 · review rounds 10 (T1 2, T2 5, T3 2, T4 1) vs checkpoint 14 and tripwire 27.

### T5: GitHub embeds (README, flow.md, alt text)

#### Attempt 1 — 2026-12-06 — Reviewer PASS

- **Files changed:** `README.md` (the `<img alt>` line only), `assets/flow/akili-flow.json` (`description`: one sentence reworded so finops sits under the cost track), `docs/flow.md` (figure alt synced), `CHANGELOG.md` (`[Unreleased]` animated size 80115 → 80172), both SVGs (`<desc>`), `assets/flow/akili-flow.png.json` (hash; PNG re-rendered, bytes unchanged since `<desc>` is not drawn), `test/flow-figure.test.js` (+25), `test/flow-figure-contract.test.js` (FR-4 README-alt pins replaced, net 0), `test/docs-overview-contract.test.js` (net 0), `test/docs-overview.test.js` (+2).
- **Pin changes (deliberate, consumer updates forced by FR-6):** docs-overview FR-4's rule that the alt must not contain "Kaizen" or "Bug Track" now requires both; the docs-overview jargon rule's explained-term loop skips the README `<img alt>` line (the alt equals the figure description by contract; the banned-term loop still checks it). This spec's FR-6 supersedes the archived docs-overview FR-4 "shorter alt" clause and its FR-10 alt clause.
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2741/2741 (Node 22.23.4) · six related files 73/73 (Node 18.20.8) · `build-flow --check` up to date · `git diff --check` clean.
- **Falsifier reds (verbatim):** baseline `9e935c8` README → "not ok 1 - desc: the README <img alt> equals the SVG <desc> and names the Pivot, resume, escalation and remediation routes" with "README <img alt> differs from the SVG <desc>", "README alt does not mention "Pivot"", "… "resume"", "… "escalat"", "… "remediation"", "… "Bug Track"", "… "Kaizen"" · one-word change → the same test, single error "README <img alt> differs from the SVG <desc>".
- **Reviewer (opus): STATUS: PASS.** KZ-002 quote-check: every route and qualifier traced to a design §5.3 row (or the dropped-candidates table) and to command text; the four surfaces (README alt, flow.md alt, both `<desc>`) equal byte for byte; README `<picture>` changed on the alt line only; no contradicted sentence in README, flow.md or overview.md; the pin changes are deliberate and no narrower fix existed. No issues.
- **ADVISORY (recorded):** the jargon skip regex also matches the two README badge `<img>` lines (no listed term today; narrow it to the figure line) · "Growth exception:" also introduces finops (accurate, reads oddly; for the human check at T8).
- **spawns:** implementer 23 calls, ~98k tokens, ended complete · reviewer 16 calls, ~98k tokens, ended complete.

## Checkpoint after T5 (2026-12-06)

| Measure | Actual | Limit | Status |
|---|---|---|---|
| Authored code + test lines (T1–T5) | **2,313** (T1 518 · T2 1,509: 661 code + 848 tests · T3 160 · T4 99 · T5 27) | 2,700 (owner decision; plan 1,700) | under (387 to spare) |
| Review rounds (T1–T5) | **11** (T1 2 · T2 5 · T3 2 · T4 1 · T5 1) | 14 (plan 11) | under |
| Tasks | 5 of 10 done; no task added | 12 | under |
| FAILs per task | T2: 4 (two HALTs, owner-authorized attempts 4 and 5); others ≤ 1 | 3rd FAIL = stop | tripped twice at T2, both resolved by owner decision |

**Reprojection T6–T10 (code + test lines; design §9 plan → projections):**

| Task | Plan | × 1.36 (T1–T5 actual / plan) | High case (code × 1.5, tests × 2.4, as T2) |
|---|---|---|---|
| T6 state reducer | 520 | ≈ 710 | ≈ 1,050 |
| T7 web component | 710 | ≈ 965 | ≈ 1,120 |
| T8 rendered evidence fixes | 80 | ≈ 110 | ≈ 120 |
| T9 contract test | 90 | ≈ 120 | ≈ 215 |
| T10 | 0 | 0 | 0 |
| **T6–T10** | **1,400** | **≈ 1,905** | **≈ 2,505** |
| **Whole spec** | **≈ 3,713** | **≈ 4,220** | **≈ 4,820** |

Rounds: 11 + plan 11 (T6 2, T7 3, T8 2, T9 2, T10 2) = 22 against 27 (T1–T5 used exactly their plan of 11). Tasks: 10 against 12. Only the 3,800-line limit is projected to trip (central case ≈ 4,220). The whole-spec line limit is JC's call at this checkpoint. T6 is not started.

## Owner decision 2026-12-06: whole-spec line limit 4,500

- **JC (relayed):** "Sube el límite total del spec a 4.500 líneas y arranca la T6". The whole-spec code + test line limit is now **4,500** (was 3,800). Unchanged: 27 review rounds, 12 tasks, a 3rd FAIL on any task. Recorded in design §9 (tripwire table) and the tasks.md header.
- **Owner-approved advisory fixes (scope grows through approval):** narrow the docs-overview jargon-test skip so the README badge `<img>` lines are judged again (folded into T10, verification) and build the PNG script's file URL with `url.pathToFileURL` for Windows (folded into T8, which already runs the rendered-evidence tooling). Both small; their lines count against the budget.
- T6 starts. Running totals at start: 2,313 lines, 11 rounds, 5 of 10 tasks.

### T6: interaction state reducer

#### Attempt 1 — 2026-12-06 — Reviewer FAIL (stopped for an owner decision)

- **Files changed:** `assets/flow/akili-flow-state.mjs` (new, 133), `test/flow-state.test.js` (new, 250), `assets/flow/akili-flow.mjs` (`export` added to `highlightSet` only; the reducer imports it, so `highlighted()` and the L2 dimming share one function).
- **Evidence re-run (Leader inline): VERIFIED.** flow-state 10/10 (Node 22.23.4 and 18.20.8) · `npm test` 2751/2751 · `build-flow --check` up to date · `git diff --check` clean.
- **Falsifier reds (verbatim):** (a) Tab wraps → "+ { id: 'foundation', kind: 'track' }  - null" · (b) `play` over reduced motion → "+ [ { playing: false, type: 'motion' } ]  - []" · (c) arrow with no edge moves focus → "+ id: 'foundation', kind: 'track'  - id: 'seo', kind: 'node'".
- **Reviewer (opus): STATUS: FAIL.** Keyboard BFS over Tab, Shift+Tab and the four arrows from the initial state on the real data reaches only 16 of 21 nodes: `quick`, `marketing`, `routing`, `panel` and `harness` can never get focus (a track enters only its first node; arrows follow only the first out-edge or in-edge; `harness` has no edges). Violates FR-7 *keyboard and screen readers*: "arrow keys move along the edges of the focused node, and every action above is reachable". Remediation: a key that walks a track's members, arrows that cycle through all of a node's out-edges or in-edges, a keyboard-only reachability test over every node, and the mapping recorded in design §8.5.
- **OWNER DECISION NEEDED (Reviewer):** which keys reach nodes that edge-following cannot (edgeless platform nodes such as `harness`, and siblings within a track). FR-7 says only "arrow keys move along the edges" and "every action is reachable"; the key mapping is not in the spec and becomes part of the embed contract (T9).
- **ADVISORY (recorded):** the zoom constants (0.75 / 1.25 / 0.25 / 4) and the global `toggleTrack` satisfy FR-7 and design §6 but should be written into design §6/§8.4 · a `play` blocked while off-screen or on a hidden tab is dropped rather than kept as intent (reduced motion keeps it) · the test's `inSource()` mirrors the module's first-edge rule · assumptions 2, 5, 6, 7, 9 are consistent with the spec; event order `collapse, level, expand, select, motion, leave` works for T7/T9.
- **Leader adjudication:** the reachability failure is in scope and must be fixed; the key mapping is a real UX decision for the owner, so the run stops before attempt 2. Attempts used on T6: 1 of 3.
- **spawns:** implementer 15 calls, ~103k tokens, ended complete · reviewer 7 calls, ~87k tokens, ended complete.
- **Running totals:** 2,313 committed lines + T6 in tree (133 + 250 = 383) = 2,696 vs 4,500 · review rounds 12 vs 27 · tasks 5 of 10 done.

## Owner decision 2026-12-06: keyboard mapping and zoom thresholds

- **JC (relayed):** "Opción 1: arriba y abajo recorren el carril, izquierda y derecha siguen las conexiones rotando entre todas" and "Sí, escribe los umbrales del zoom en el diseño".
- **Recorded in design §8.5:** `Up`/`Down` move between the stations of the focused track; `Right`/`Left` follow out-/in-edges, cycling through all of them; edgeless stations are reached by `Up`/`Down`; `Tab`/`Shift+Tab` unchanged (tracks, then leave). FR-7 said only that arrows follow edges, so this mapping is a design addition, and it is now part of the T9 embed contract.
- **Recorded in design §6/§8.4:** below 0.75× = L0 (track-only), 1.25× per step, clamped 0.25×–4×, `0` resets, L2 only by activation.
- T6 attempt 2 starts (attempt 2 of 3).

#### Attempt 2 — 2026-12-06 — Reviewer FAIL (stopped for an owner decision before attempt 3)

- **Files changed:** `assets/flow/akili-flow-state.mjs` (143), `test/flow-state.test.js` (297).
- **Changes:** the design §8.5 mapping (Up/Down walk the track; Right/Left cycle through all out-/in-edges, position kept in `state.cycle` per station and direction, reset on focus/blur/Tab/Up/Down) · keyboard-walk test (BFS over Tab, Shift+Tab, Up, Down, Left, Right; all 21 stations, `harness` included) · a `play` blocked off-screen or on a hidden tab keeps the reader's intent (advisory folded in); reduced motion still refuses · Space toggles on intent.
- **Evidence re-run (Leader inline): VERIFIED.** flow-state 13/13 (Node 22.23.4 and 18.20.8) · `npm test` 2754/2754 · `build-flow --check` up to date · `git diff --check` clean.
- **Reds vs the attempt-1 reducer (verbatim):** walk "unreached stations … + 'quick', 'marketing', 'routing', 'panel', 'harness'" · Up/Down "+ id: 'skills'  - id: 'harness'" · cycling "+ id: 'specify'  - id: 'quick'". Falsifiers on the new code: (a), (b), (c), first-edge-only and no-Up/Down all red.
- **Reviewer (opus): STATUS: FAIL.** All 21 stations reachable (own BFS); cycling reaches every target; Disqualifier table intact; zoom matches §8.4; pure. Issue (verbatim summary): `resume` and `panel` each have one out-edge, to `track:loop`, but `arrow()` drops non-station ends, so Right on them stays put, contrary to design §8.5 "Right follows the focused station's out-edges … cycling through all of them … a station with no edge in that direction stays put". A track is already a valid focus target. Remediation: map `track:X` ends to `{kind:'track', id:X}` in the cycle list; assert `resume`/`panel` + Right focus `track("loop")`.
- **OWNER DECISION NEEDED (Reviewer):** "cycling on repeated presses" has two readings. Implemented: the first Right moves focus to the first target, a second Right follows **that** station's edges, and the origin's next target comes up only after returning with Left. Alternative (sibling cycling): repeated Right keeps rotating through the **origin's** targets.
- **ADVISORY (recorded):** header comment still calls the zoom numbers an assumption and omits `cycle` from the state list · Space while blocked changes intent but emits no `akili-flow:motion`; T7's button should show intent.
- **Leader adjudication:** issue 1 in scope for attempt 3 (the last before HALT). The cycling reading changes the reducer's core keyboard behavior and the T9 contract, so the run stops for JC before attempt 3 so it can do both in one pass. Effort xhigh (ceiling).
- **spawns:** implementer (same worker, rework message) 21 calls, ended complete · reviewer 8 calls, ~86k tokens, ended complete.
- **Running totals:** 2,313 committed + T6 in tree 440 (143 + 297) = 2,753 vs 4,500 · review rounds 13 vs 27 · tasks 5 of 10.

## Owner decision 2026-12-06: rotate in place, step-on key

- **JC (relayed), option 2:** "la derecha rota en el sitio entre todas las conexiones; Claude elige una tecla para avanzar que no choque con las demás y la deja escrita".
- **Recorded in design §8.5:** `Right`/`Left` rotate in place through the anchor's out-edge targets / in-edge sources (data order, wrapping); `track:X` ends are targets (focus moves to the track); **step-on key `Shift+Enter`** (Leader's choice, per JC: no existing binding uses it; reads as "commit" next to `Enter`) makes the focused target the new anchor; `Up`/`Down`/`Tab`/`Shift+Tab`/pointer focus/blur also end the rotation. T7 lists every key in `aria-keyshortcuts` and the visible hint; T9 documents it in the embed contract.
- **T6 attempt 3 is the last:** a FAIL is a HALT, no attempt 4. In scope: rotate-in-place, `Shift+Enter`, the `track:X` target fix, the keyboard walk over the new keys (all 21), rotation-order and step-on tests, and the small header-comment advisory. The "Space while blocked must show in the button" advisory goes to T7.

#### Attempt 3 (last) — 2026-12-06 — Reviewer PASS

- **Files changed:** `assets/flow/akili-flow-state.mjs` (156), `test/flow-state.test.js` (325), `assets/flow/akili-flow.mjs` (`export` on `highlightSet` only).
- **Changes:** rotate in place (state `anchor` + `rot`; `cycle` removed) · `track:X` ends are targets · `Shift+Enter` step-on (never expands, no events) · Up/Down/Tab/Shift+Tab/focus/blur end rotation · header names the zoom numbers as the owner decision (design §8.4).
- **Evidence re-run (Leader inline): VERIFIED.** flow-state 15/15 (Node 22.23.4 and 18.20.8) · `npm test` 2756/2756 · `build-flow --check` up to date · `git diff --check` clean.
- **Reds vs the attempt-2 reducer (verbatim):** rotation "+ id: 'specify'  - id: 'quick'" · track end "+ id: 'resume', kind: 'node'  - id: 'loop', kind: 'track'" · step-on red. Falsifiers on the new code: (a) "not ok 6 - Tab visits the tracks in track order, then leaves: focus is never trapped", "+ {id:'foundation',kind:'track'}  - null" · (b) not ok 1 and 13 · (c) "not ok 7", "+ id: 'loop', kind: 'track'  - id: 'seo', kind: 'node'" · Right following the target's edges → not ok 9 ("+ id: 'specify'  - id: 'constitution'") and 10 · Shift+Enter ignored → not ok 10 · track ends dropped → not ok 11.
- **Reviewer (opus): STATUS: PASS.** Own probe from the data's edge order: 42 station × direction cases, 0 mismatches, anchor stable; track targets; stays-put; Shift+Enter semantics; BFS over exactly the seven keys reaches 21/21 stations (76 states); Enter on a rotated target expands that target; zoom, motion and Tab unchanged; Disqualifier table intact; pure. No issues; no owner decision needed.
- **ADVISORY (recorded):** T7 must map Enter → `activate(focus.id)` and test it on a rotated target and on a track · Up at a track's first station does not move, so it does not end rotation (one-line test would pin it) · Shift+Enter is a convenience, not needed for reachability (wording for T9).
- **spawns:** implementer (same worker, rework message) 17 calls, ended complete · reviewer 10 calls, ~90k tokens, ended complete.
- **Running totals vs budget:** tasks done 6 of 10 · authored code + tests 2,794 (T1–T5 2,313; T6 481) vs 4,500 · review rounds 14 (T6 3) vs 27.

### T7: `<akili-flow>` web component, styles and demo

#### Attempt 1 — 2026-12-06 — Reviewer FAIL (stopped for an owner decision before attempt 2)

- **Files changed:** `assets/flow/akili-flow-element.mjs` (new, 441 lines, 22,407 bytes ≤ 40 KB), `assets/flow/demo.html` (new, 37), `test/flow-element.test.js` (new, 58).
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2763/2763 · flow-element 7/7 on Node 18.20.8 · `build-flow --check` up to date · `git diff --check` clean · `package.json` unchanged. Leader viewed the smoke screenshot: the L2 panel and the keyboard hint render legibly.
- **Falsifier reds (verbatim):** third-party import → "not ok 2 - imports only the renderer and the state module / + 'https://cdn.example.com/x.js'" and "not ok 3 … actual: true" (the first regex missed a bare `import "url"`; fixed before the red) · padding → "not ok 1 - module is at most 40 KB unminified / module is 41997 bytes". Red run: greenfield.
- **Reviewer (opus): STATUS: FAIL.** Wiring otherwise sound (render + reduce/events only, all five events with §11.3 shapes, recolour map complete across L0/L1/16 L2 views, escaping, Enter/Shift+Enter per T6, Tab leave, button shows intent). Issues:
  1. Focus ring missing after almost every keyboard move: `#decorate` runs before `#refocus`, so `:focus-visible` is false and no ring is drawn (smoke: absent after Tab, arrows, Enter, Esc). Violates FR-7 "focus is visible with ≥ 3:1 contrast", design §8.2. Fix: redraw after refocus.
  2. Zooming to L0 by keyboard drops focus out of the component (focus stays on a node that L0 does not draw; the next `0` is lost). Violates FR-7 "every action … reachable", §8.5. Fix: in the reducer (DD-5), a node focus maps to its track when the level becomes 0, plus a reducer test (a T6-file change within this rework).
  3. The visible hint omits `Shift+Tab`. Violates §8.5 *Discoverability*. Fix: add it and pin it in the test.
- **ADVISORY (recorded):** orphaned WAAPI animations after each L1 → L2 → L1 cycle (stop motion before the swap) · `autoplay` is not observed after first render · assumption 2 (`role="group"` instead of `role="img"` inside the component, so the station buttons stay exposed) to be recorded as a deviation and documented in T9 · assumption 3 (`--akili-flow-track-foundation` has no effect, token = ink) to be documented in T9. Assumptions 1, 4, 5, 7, 8, 9 within spec.
- **OWNER DECISION NEEDED (Reviewer):** motion at L0 and while an L2 panel is open. Neither FR-7 nor §8.4 limits motion by level, and proposal §11.2 says the figure "loops … until paused". The build stops it there while `playing` stays true, so the button reads "Pause motion" and no `akili-flow:motion` fires.
- **Leader adjudication:** issues 1–3 in scope for attempt 2 (issue 2's reducer change included). The motion question is a product decision: stopped for JC. Attempts used on T7: 1 of 3.
- **spawns:** implementer 34 calls, ~180k tokens, ended complete · reviewer 10 calls, ~101k tokens, ended complete.
- **Running totals:** 2,794 committed + T7 in tree 536 = 3,330 vs 4,500 · review rounds 15 vs 27 · tasks 6 of 10.

#### Owner decision 2026-12-06: motion auto-pause

- **JC (relayed), option 2:** "pausa sola con zoom lejano y con panel abierto, avísalo en el botón y reanuda al volver al mapa".
- **Recorded in design §8.4:** motion auto-pauses at L0 (below 0.75×) and while a station panel is open; `playing` false, an `akili-flow:motion` event fires, the button names the reason ("Paused while zoomed out", "Paused while a panel is open"); motion resumes on return to the full map unless the reader paused it; reduced motion still wins. Embed-contract wording at T9.
- **T7 attempt 2 scope (2 attempts remain; a 3rd FAIL is a HALT):** focus-ring redraw after refocus · L0 focus mapping in the T6 reducer (station → its track) with a reducer test · `Shift+Tab` in the visible hint, pinned in the test · Enter on a rotated target and on a track, tested · the auto-pause above with tests (reason on the button, event, resume, reader pause kept, reduced motion wins) · advisories: stop leftover animations after L1 → L2 → L1, re-read `autoplay` on change. Screenshots go to the git-ignored `.flow-shots/` folder, never committed.

#### Attempt 2 — 2026-12-06 — Reviewer PASS

- **Files changed:** `assets/flow/akili-flow-element.mjs` (460 lines, 23,392 bytes), `assets/flow/demo.html`, `test/flow-element.test.js` (69), `assets/flow/akili-flow-state.mjs` (175), `test/flow-state.test.js` (397).
- **Changes:** ring redrawn after refocus · reducer maps a station focus to its track when the level becomes 0 (zoom, `-`, `toggleTrack`) · `Shift+Tab` in the visible hint · Enter: station → `activate` (rotated target included), track → `toggleTrack`, tested · `#stopMotion()` before the swap · `autoplay` observed · motion auto-pause in the reducer (`playing` needs level 1 and no panel; `motionReason` → reduced, paused, zoomed-out, panel, hidden) with button labels "Paused while zoomed out" and "Paused while a panel is open". Changed table rows: play/Space with a panel open now keep the intent, `playing:false`, no event (design §8.4).
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2769/2769 · flow-state + flow-element 28/28 on Node 22.23.4 and 18.20.8 · `build-flow --check` up to date · `git diff --check` clean.
- **Falsifier reds (verbatim):** redraw removed → "not ok 9 - Enter on a station is activate, on a track toggleTrack; the ring is redrawn after a refocus" (first regex too loose, tightened; the smoke also catches it) · remap dropped → "not ok 16 - zoom out: a station focus moves to its track; the next key is still received", "+ id: 'propose', kind: 'node' / - id: 'loop', kind: 'track'" · motion kept at L2 → "not ok 18 - motion auto-pause: level 0 and an open panel pause with a reason and an event; return resumes" and "not ok 1 - state x action table…".
- **Smoke (headless Chrome, own port; port 4010 untouched):** ring after every key; `- -` moves focus to the loop track, `0` emits `level{1}`; animations 23 → 0 → 23 across L0 and L2 round trips; console clean. Screenshots (git-ignored): `.flow-shots/light-l1-ring.png`, `light-l2.png`, `light-l0.png`, `dark.png`.
- **Reviewer (opus): STATUS: PASS.** All three attempt-1 issues fixed (own smoke, normal and reduced motion); §8.4 auto-pause conforms term by term (event on pause and resume, reader pause kept across L0 and L2 round trips, reduced motion wins at every level, off-screen/hidden unchanged); changed rows follow §8.4; no T6 regression; events only from `events(prev,next)`. No owner decision needed.
- **Carried to T8 (Reviewer classification of a Leader observation):** at L0, aggregated route lines are drawn across the station list inside the track cards (crossing `/akili-propose` and `/akili-security` in `.flow-shots/light-l0.png`). T2 renderer output, not a T7 defect. The §8.3 legibility gate checks node names and sublabels at L1 only, so no automated rule names it: T8 adds an L0 row to the gate or records it as a critique finding, then fixes it in its polish pass.
- **ADVISORY (recorded):** under reduced motion the first Space press sets intent to paused, so motion stays paused if reduced motion is later turned off (T6 reducer behaviour) · the live region announces the zoom pause but not the panel pause (deliberate, commented) · the `#refocus` source-text regex is brittle; the smoke and T8 are the real proof · T9: Space or play with a panel open changes only the intent, no event until the panel closes · earlier: `role="group"` deviation and the foundation colour token, both for T9.
- **spawns:** implementer (same worker, rework message) 30 calls, ~216k tokens, ended complete · reviewer 11 calls, ~107k tokens, ended complete.
- **Running totals vs budget:** tasks done 7 of 10 · authored code + tests 3,451 (committed 2,794 + T7 657) vs 4,500 · review rounds 16 (T7 2) vs 27.

### T8: rendered evidence, design critique and polish, HITL

#### Attempt 1 — 2026-12-06 — Reviewer FAIL (stopped for owner decisions before attempt 2)

- **Files changed:** `assets/flow/akili-flow.mjs` (L0 routes under opaque cards; L0 weight labels on the open part of each route; the Kaizen return always blocks a panel corner), `assets/flow/akili-flow-element.mjs` (stage `svg{min-width:900px}`), `scripts/render-flow-png.js` (`url.pathToFileURL`, owner-approved advisory), `test/flow-render.test.js` (L0 test, red on the old renderer; corner oracle includes the Kaizen return). Diff +54 −12. L1 output unchanged (`build-flow --check` 0), so no figure, PNG or CHANGELOG size change.
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2770/2770 · `build-flow --check` up to date · `git diff --check` clean. No other build ran during the harness (Leader-confirmed: no other agent was active).
- **Harness (Chromium headless shell, fonts confirmed, 1280×800 and 390×844; log `.flow-shots/t8-harness.log`, git-ignored):** (1) 0 of 1,936 text boxes overflow, min node text 8.20 px · (2) static SVG at 900 px min 8.20 px · (3) keyboard walk incl. Tab leave, Up/Down, rotate, Shift+Enter, Enter/Esc, + − 0, Space · (4) ring 16.62:1 light, 15.47:1 dark · (5) reduced motion (Playwright `emulateMedia`, equivalent to the flag the task names) 0 animations, live switch 23 → 0 → 23, off-screen 0 · (6) button toggle and events · (7) 12 screenshots · (8) 0 legend intrusions, 0 panels over lit stations or the Kaizen return in 36 views per viewport; dimmed station names covered (allowed by the A-1 addendum) · new L0 row: 0 route points over card text.
- **Falsifier reds (verbatim):** reduced-motion listener removed → "switch to reduce live => 23 … => FAIL" · ring `#D6D3CC` → "1.37:1 (floor 3:1) => FAIL" · old L0 renderer → 97 (1280) and 47 (390) route points over card text "=> FAIL".
- **Critique (Implementer; Impeccable guidance read, launcher and detector not run, engine state not recorded):** P1 L0 routes across card text (fixed) · P1 390 px figure at ~3 px text (fixed by the 900 px stage min width) · P2 finops panel over the Kaizen return (fixed) · P2 L0 weight labels inside cards (fixed) · P3 authored L0 lines behind cards (open) · P3 L2 leader line crosses lit `/akili-test` (open).
- **Reviewer (opus): STATUS: FAIL.**
  1. WebKit launches here (WebKit 26.5) but was not run. Reviewer's WebKit run: checks 1, 4, 5, 6, 8 and the L0 row pass; **check 3 red at both viewports: Tab never leaves the component** (cycles through the 8 tracks). A plain WebKit page lets Tab leave a shadow root, so it is not a harness artifact. Violates tasks T8 Scope "and WebKit when it launches", FR-7 "must NOT trap focus", design §8.5.
  2. At 390×844, opening each of the 16 stations by keyboard leaves **0 % of the panel visible** in the scrolled stage (panel at the far corner, stage scroll follows focus to the station). The 390 L2 screenshots set `expanded` at scroll 0, which hides it. Open P1 created by T8's own min-width change. Violates T8 Done "critique has no open P1", design §13 A-1 risk row.
- **ADVISORY (recorded):** record the `emulateMedia` substitution (done above) and no concurrent build (done above) · record the Impeccable engine state at the design step · P3 leader line over lit `/akili-test` breaks no rule.
- **OWNER DECISION NEEDED (Reviewer):** (a) "the Kaizen return always blocks a panel" is in T8 check 8 and requirements §8 but not in design §8.3/DD-14, and it moved the finops panel; §8.3 needs one approved line (and re-confirm "≥ 2 valid corners"). (b) Check 8 "cover no station name" read as lit stations only (A-1 addendum and amended FR-3), narrower than the literal T8 text. (c) Mobile behaviour: a horizontally scrolling stage that holds the 8.2 px floor, or fit to width.
- **Leader adjudication:** issue 1 is in scope for attempt 2 (`systematic-debugging` on the WebKit Tab path, full WebKit harness run). Issue 2 depends on decision (c). Stopped for JC. Attempts used on T8: 1 of 3.
- **spawns:** implementer 47 calls, ~176k tokens, ended complete · reviewer 29 calls, ~121k tokens, ended complete.
- **Running totals:** 3,451 committed + T8 in tree ~66 = ~3,517 vs 4,500 · review rounds 17 vs 27 · tasks 7 of 10.

#### Owner decisions 2026-12-06 (T8) and the feasibility check — STOP before attempt 2

- **JC (relayed):** (a) "Sí, escribe en el diseño que los paneles nunca tapan la flecha de Kaizen" · (b) "No, el panel tampoco debe tapar nombres de estaciones atenuadas" (panels cover no station name, lit or dimmed; not the Leader's recommended reading) · (c) "En el celular mantén el desplazamiento lateral y lleva el panel a la vista al abrirlo".
- **Recorded:** design §8.3 overlay-panel paragraph and the legibility-gate panel row (a, b); design §8.3 new *Narrow viewports* paragraph (c); tasks.md T8 check 8 now covers every station name, lit or dimmed, and the Kaizen return.
- **Feasibility check (JC's step 2, read-only, before any implementation):** probe `scratchpad/t8/feas.js` mirrors the renderer's corner rule (four corners inset 16 px, 320 px wide, height 68 + 20 × items; lit stations incl. the interchange ring; lit edges widened 6 px; lit edge labels; the expanded node itself) plus (a) the Kaizen return and (b) every station's name text box. **Result: 16 of 16 views have no valid corner.** Every view's four corners are blocked by station names: top-right by `/akili-resume` (overlap 0–40 px, by item count), bottom-right by `/akili-finops` (39–79 px) and the CI review station (28 px), bottom-left by `/akili-seo` (39–79 px) and the Skills and Agent personas stations (28 px), top-left by the constitution/propose/Kaizen names and the Kaizen return itself.
- **Levers measured:** panel width (320, 280, 240, 200 px) changes nothing (the blockers are vertical) · item rows of 16 px instead of 20 leave 5 views infeasible (constitution, specify, execute, resume, security) · free placement inside the canvas on an 8 px grid (any position, not only corners) is feasible in all 16 views at 320 px (valid positions per view: from 34 for `/akili-execute` to 1,060 for `/akili-finops`).
- **Leader adjudication:** with JC's rule (b) the approved corner rule has no valid corner anywhere, and the renderer throws by design (no fallback). Changing where the panel may sit is a design decision, so the run stops for JC before T8 attempt 2. No code was changed after the decisions; the T8 attempt-1 diff stays uncommitted in the tree.

#### Owner decision 2026-12-06: panel band (amends A-1 and DD-14)

- **JC (relayed), option 2:** "Pon el panel en su propia franja debajo del mapa, encima de la leyenda".
- **Recorded:** design §8.3 L2 row and new *Panel band* paragraph (replaces the corner rule; the stale "at least two valid corners, no fallback" text is struck), the legibility-gate panel row, *Narrow viewports* (scroll the panel band into view), new *Open and close transition* note (band added at once at a fixed height, panel fades 220 ms, cross-fade between panels, no fade under reduced motion), DD-14 amendment, §13 risk rows; requirements Document Control A-1 row and FR-3 L2 clause; design Document Control A-1 row; tasks.md FR-3 coverage row and T8 check 8.
- **Link between station and panel (JC: no leader that crosses station names; use the existing highlight or focus plus a non-covering cue):** no leader line. The station keeps its FR-7 highlight and expanded state, the panel header repeats its name with the track color tab, and an 8 px pointer mark on the band's top rule sits under the node's center x. Within JC's stated options, so no further stop.
- **Leader choices inside the rule (recorded for the Reviewer):** fixed band height across the 16 views (tallest panel + 16 px above and below) so switching panels never resizes the figure; panel x centered under the node, clamped 16 px inside the canvas width.
- **Consequences for T8 attempt 2:** the renderer drops the corner rule, `litBlockers`, `nearest` and the leader; the corner oracle and leader tests in `test/flow-render.test.js` become band tests; L1 output is unchanged (the band exists at L2 only), so the static and animated figures, PNG and CHANGELOG size stay as they are; the element scrolls the panel into view at narrow widths.

#### Attempt 2 — 2026-12-06 — Reviewer PASS (HITL with JC pending)

- **Note on attempt 1:** its entry above describes the corner rule that the panel band has since replaced; kept as history.
- **Files changed (vs HEAD, cumulative for T8):** `assets/flow/akili-flow.mjs` (601 lines; corner rule, `nearest`, `drawnBox`, `segmentCrosses`, `litBlockers`, `panelRect` and the leader removed; panel band with fixed height 220 units, panel centered under the node and clamped 16 px, 8 px pointer mark; attempt-1 L0 fixes kept), `assets/flow/akili-flow-element.mjs` (463; stage min width 900; WebKit Tab fix; 220 ms opacity fade; scroll the panel into view on open, instant under reduced motion), `scripts/render-flow-png.js` (62; `url.pathToFileURL`), `test/flow-render.test.js` (797; one band test replaces the corner and leader tests; legend and margin tests follow the taller L2). Diff +126 −233. L1 output byte-identical: static and animated figures, PNG, sidecar and CHANGELOG size unchanged.
- **WebKit Tab trap, root cause (`systematic-debugging`):** on Tab past the last track the reducer clears focus, and `#decorate` reset the roving tabindex to the first track during keydown, before WebKit's default Tab move, so focus wrapped. Fix: while `leave` is set, `#decorate` leaves the tabindex alone. Guarded by the WebKit harness only (jsdom cannot reproduce WebKit's default Tab move; the reducer's `leave` logic is unit-tested); falsifier (c) below is the evidence.
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2770/2770 · `build-flow --check` up to date · `git diff --check` clean. No other build ran during the harness.
- **Harness (`.flow-shots/t8b-harness.log`, git-ignored): Chromium headless shell and WebKit 26.5, 1280×800 and 390×844, fonts confirmed (JetBrains Mono loaded), same numbers in both browsers.** (1) 0 overflow or clip in 1,936 text boxes per viewport; min node text 10.46 px (1280), 8.20 px (390) · (2) static SVG at 900 px min 8.20 px · (3) 8 Tab stops then Tab leaves; Up/Down, Right rotation, Shift+Enter, Enter/Esc, + − 0, Space · (4) ring 16.62:1 light, 15.47:1 dark · (5) reduced motion (Playwright emulation in both browsers) 0 animations at load, live switch 23 → 0, off-screen 0 · (6) pause button 23 ↔ 0 with `motion` events · (7) screenshots written · (8) over 36 views: 0 canvas px covered, 0 stations met (lit or dimmed), 0 Kaizen hits, 0 rows outside the panel, 0 leader lines, 0 pointer faults, one band height · L0 row: 0 route points over card text · (10, new) 390: each of the 16 opened by keyboard leaves its panel 100 % visible in the stage and the viewport.
- **Falsifier reds (verbatim, from the log):** (a) reduced-motion listener removed → "switch to reduce live => 23 … => FAIL" · (b) ring `#D6D3CC` → "1.37:1 … => FAIL" · (c) WebKit guard removed → "14 track stops; FAIL", "Tab leaves component: NO" · (d) panel 40 px up → "panel px inside canvas=32; panel meets a station=64 => FAIL" and Node "not ok 15 - panel band …" · (e) scroll-into-view removed → 390 "min=26% … => FAIL".
- **Impeccable:** skill source user-installed; engine not probed and not consented (launcher and detector not run; craft floor and polish guidance read). Critique on the new L2: no P1 or P2 open; P3 pointer can sit under another station; P3 no leader (by design).
- **Reviewer (opus): STATUS: PASS.** Own WebKit and Chromium probes at both viewports: no Tab trap (Tab and Shift+Tab leave past either end); all 16 panels 100 % visible at 390 with normal and reduced motion; panel band conforms term by term (one viewBox height 1068 for all 16, clamp, pointer at the node's center x, no leader, legend below, 0 canvas px covered); fonts confirmed; falsifiers fail on the property itself. No issues.
- **ADVISORY (recorded):** switching panels runs fade-out then fade-in (~440 ms, panel briefly gone) where §8.3 says cross-fade · Shift+Tab back into the component lands on the first track, so the tracks cannot be walked backward from below (not a trap; pre-existing) · the harness is not committed (falsifier c quoted above).
- **OWNER DECISION NEEDED (Reviewer), open for JC:** with `/akili-execute` expanded, the pointer sits at the node's center x (672), which is also the right edge of the lit Model routing station on the bottom row, so the panel reads as belonging to Model routing (`t8b-1280-light-l2.png`; in dark mode the mark touches its corner). The rule as written produces it: the expanded state has no visual of its own. Options: A) a visible expanded state on the node (e.g. the 2 px ink ring) · B) a dashed tick from the node down to the canvas edge (reopens "no line crosses the map") · C) accept as is (the panel header names the command).
- **spawns:** implementer (same worker, rework message) 33 calls, ~246k tokens, ended complete · reviewer 20 calls, ~127k tokens, ended complete.
- **Running totals vs budget:** authored code + tests 3,451 committed + T8 net −107 (126 added, 233 removed) = 3,344 vs 4,500 · review rounds 18 (T8 2) vs 27 · tasks 7 of 10 done, T8 `[~]` awaiting JC's per-check verdicts (checks 1–8 and the §11.2 direction).

#### HITL verdict — 2026-12-06 — JC (verbatim)

| Item | JC's words |
|---|---|
| Checks 1–8 | "Apruebo las revisiones 1, 2, 3, 4, 5, 6, 7 y 8 de la T8" |
| Direction (§11.2) | "Sí, el estilo coincide con la dirección del diseño (§11.2)" |
| Pointer ambiguity (option A) | "Dale a la estación abierta su propio anillo visible" |
| Panel-switch gap and Shift+Tab entry | "Sí, arregla el parpadeo al cambiar de panel y la entrada con Shift+Tab" |

- Every numbered check (1–8) and the direction are closed by name. T8 is `[x]`.
- **Owner-approved polish (a separate T8 polish commit, same Leader → Implementer → Reviewer loop):** (1) the open station gets its own visible ring, in the focus-ring style, ≥ 3:1 in both themes, check 8 still met; (2) switching panels truly cross-fades (the two fades overlap, 220 ms); (3) Shift+Tab into the component lands on the last track. Each with a test.

#### T8 polish — 2026-12-06 — attempt 1 Reviewer FAIL, attempt 2 Reviewer PASS

- **Spec text added (owner decisions above):** design §8.3 *Panel band* (the open station's own visible ring), *Open and close transition* (true cross-fade), §8.5 (Shift+Tab entry lands on the last track).
- **Files changed:** `assets/flow/akili-flow.mjs` (2 px ink `data-expanded-ring` at L2 only: a rectangle around a station, an open arc of radius 11 around the Kaizen dot), `assets/flow/akili-flow-element.mjs` (cross-fade by cloning the outgoing panel under the incoming one, both fading 220 ms; Shift+Tab entry from outside and from the pause button lands on the last track; the direction flag is cleared after use), `test/flow-render.test.js` (ring test: one ring per L2 view, none at L0/L1, ≥ 3:1, ≥ 2 px clear of every station, edge label and node name or sublabel), `test/flow-state.test.js` (entry direction), `test/flow-element.test.js` (source pins for cross-fade, entry and the leave guard). Diff +110 −4. L1 output byte-identical.
- **Attempt 1 — Reviewer (opus): FAIL.** In the Kaizen view the ring overlapped the Kaizen return label "next spec starts smarter" by 4 px (Chromium and WebKit); the Node test compared the ring with station rectangles only. Violated design §8.3 legibility table (Kaizen return label; edge labels), since the ring is new L2-only geometry. Advisory: the Shift+Tab direction flag lingered. Owner question raised: in Chromium, Shift+Tab entry skips the pause button and lands on the last track (Tab visits the button after the last track); kept as the approved §8.5 text says, carried to JC as an open question.
- **Attempt 2 — fix:** test first, red against the old ring: "light kaizen: the ring is within 2 px of the edge label kaizen-propose" (and dark); then the open arc (the label sits 1 px above the dot, so no closed circle clears it). Direction flag cleared by the first focus move, keyup, pointerdown and other keys.
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2773/2773 · `build-flow --check` up to date · `git diff --check` clean. Leader viewed `.flow-shots/t8c-1280-light-l2.png` (ring marks `/akili-execute`, distinct from lit neighbours) and `.flow-shots/t8c-1280-light-l2-kaizen.png` (arc clear of the label).
- **Harness (`.flow-shots/t8c-harness.log`, Chromium and WebKit 26.5, 1280 and 390; the uncommitted harness checks 12–14 are the behavioural evidence for the source-pin tests):** checks 1–10 and the L0 row as before · (11) ring present and ≥ 15.47:1 in all 32 L2 views · (12) cross-fade: summed panel opacity never below 1.00, 0 empty-band frames, 1 panel after · (13) Shift+Tab from after the component and from the pause button → `platform`; Tab from before → `foundation`; a later scripted `.focus()` → `foundation` · (14) ring ≥ 4.00 px clear of every edge label and node text.
- **Falsifier reds (verbatim):** ring removed → "not ok 16 - open station ring: … light constitution: 0 rings" · sequential fades → "(12) … min summed panel opacity 0.00 (floor 0.9) => FAIL" · entry to the first track → "not ok 6 - Tab visits the tracks in track order, then leaves…" · pause-button handler removed → "Shift+Tab from the pause button lands on track:foundation => FAIL" · old Kaizen ring → "min clearance -4.01 px (floor 2) … 0/kaizen: -4.0 px from 'kaizen-propose' => FAIL".
- **Reviewer (opus) attempt 2: STATUS: PASS.** Own harness copy: 52 checks, 0 fail across both browsers and viewports; own probe over 16 views: ring clear of everything, closest 4.0 px; widening the arc to 50° turns the new test red, so it is not vacuous; no regressions (keyboard walk, contrast, auto-pause, 390 visibility, cross-fade, clone cleanup).
- **ADVISORY (recorded):** the element source pins are backed by uncommitted harness checks 12–13 (recorded here) · the arc's sides cross the archive → Kaizen arrowhead and the start of the Kaizen → propose line (readable; not a label overlap).
- **For JC to confirm (open questions, not blocking):** (1) the Kaizen open arc counts as "its own visible ring" (alternative: move the Kaizen label so a closed ring fits, which changes L1 and the figures); (2) Chromium Shift+Tab entry skips the pause button (A: keep, literal §8.5; B: enter on the button first, mirror of Tab).
- **spawns:** implementer (same worker, three rework messages) ~64 calls · reviewers 21 + 23 calls, ~108k + ~102k tokens, ended complete.
- **Running totals vs budget:** authored code + tests 3,344 committed + polish 106 net = 3,450 vs 4,500 · review rounds 21 vs 27 · tasks 8 of 10 done.

### T9: embed contract document and contract test

#### Attempt 1 — 2026-12-06 — Reviewer PASS

- **Files changed:** `docs/flow-embed.md` (new, ~155 lines), `test/flow-embed-contract.test.js` (new, 77), `docs/flow.md` (+2: a link to the new page below the generated Mermaid block, worded without the string the figure-line test counts).
- **Consumers:** `docs/flow.md` links the page. `docs/overview.md`: no row, because it maps the methodology (commands, skills, mechanisms, targets), and the embed contract serves an external embedder; its pinning tests stay untouched and green.
- **Contract contents (owner decisions documented):** the full key table (Tab/Shift+Tab with leave and backward entry to the last track, Up/Down, rotate in place, Shift+Enter as a convenience, Enter/Esc, + − 0, Space), motion auto-pause with the button labels, zoom thresholds, panel band with the open-station ring and pointer, narrow viewports, the 220 ms fade and cross-fade, `role="group"` plus the hidden list mirror, `--akili-flow-track-<id>` per track and the foundation-equals-ink limit, intent-only Space or play while paused, `aria-keyshortcuts` with Plus/Minus, `autoplay` observed, the design §11 `schemaVersion` policy, the `<noscript>` fallback, a minimal example.
- **Test:** names parsed from the doc's tables per section and from the element source (`observedAttributes`, public members, the `DETAIL` event map, every `--akili-flow-*` name), asserted both ways for attributes, methods, properties, events and CSS properties; payload fields, track ids and light/dark defaults against `TOKENS`; no URL, `www.` or website reference in the doc.
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2779/2779 · the new test 6/6 on Node 18.20.8 · `git diff --check` clean.
- **Falsifier reds (verbatim):** `akili-flow:level` renamed in the element → "not ok 3 - event names and payload fields equal the DETAIL map, both ways", "events: in the doc but not in the element source", "+ 'akili-flow:level'" · documented `ghost` attribute → "not ok 1 - attribute names equal observedAttributes, both ways", "+ 'ghost'" · `akili-flow:motion` row removed from the doc → "not ok 3", "events: in the element source but not in the doc". Red run: greenfield.
- **Reviewer (opus): STATUS: PASS.** KZ-002 quote-check of every behavioural claim against the three modules (thresholds, 220 ms, labels word for word, auto-pause order, keys, accessibility, tokens, foundation limit); the `schemaVersion` policy table repeats design §11; `npm pack --dry-run` lists the four flow files under `assets`; the example works; no website reference; both-way checks are not vacuous (an empty table or a non-matching source regex fails).
- **Advisories folded in by the Leader (one-line doc wording, owner-approved scope):** attributes lead line ("Initial values are read when the data first renders; later changes are observed") · "not when the reader has reduced motion set" after "motion playing" · `schemaVersion` is a semver string starting at `1.0.0` (verified in the data file) · the `/vendor/akili-flow/` folder also holds a copy of `assets/akili-flow.svg` for the `<noscript>` image. `npm test` re-run after: 2779/2779. Recorded, not changed: `=`/`_` also zoom; the payload test checks the first field (every payload has one).
- **spawns:** implementer 20 calls, ~110k tokens, ended complete · reviewer 8 calls, ~95k tokens, ended complete.
- **Running totals vs budget:** authored code + tests 3,450 + T9 test 77 = 3,527 vs 4,500 (the ~155 doc lines are documentation, outside the code + test count) · review rounds 22 vs 27 · tasks 9 of 10 done.

### T10: CHANGELOG and full verification

#### Attempt 1 — 2026-12-06 — Reviewer FAIL

- **Files changed:** `CHANGELOG.md` `[Unreleased]` (new `### Added` and `### Changed`; the pinned 80172-byte `### Notes` bullet untouched, `wc -c assets/akili-flow-animated.svg` = 80172), `test/docs-overview.test.js` (+2 −1: test (g) skips only a line starting `<img alt="` with an `akili-flow` src on it or the next line, owner-approved advisory).
- **Test (g) evidence:** a temporary "Kaizen npm version" badge alt → "unexplained term "Kaizen" at README.md:19" (badges judged again; README restored) · falsifier, skip nothing → red on the figure alt "unexplained term "Kaizen" at README.md:58" (restored).
- **Verification (Implementer, re-run by the Leader where marked):** `npm test` 2779/2779 (Leader) · `npm run verify:cli` ok (15 commands, 39 skills, 1 plugin, 8 resources) · `npm run pack:dry-run`: 8 files under `assets/flow/`, no `build-flow` or `render-flow` script, 520 files · `git diff --check` clean (Leader) · `git diff 9e935c8 -- package.json` empty (Leader) · `build-flow --check` up to date (Leader) · docs-overview test 13/13 on Node 18.20.8.
- **NFR-4 grep** (`grep -rn "changes/akili-flow-interactive" assets test docs/*.md README.md`): 6 hits, all `@akili-spec changes/akili-flow-interactive` traceability tags in test files. **Leader adjudication, confirmed by the Reviewer:** NFR-4 forbids citing `docs/specs/changes/akili-flow-interactive/`; the tags name the spec ID, not the folder path, so archiving breaks nothing (precedent `docs/specs/kaizen/changes--akili-review.md`, cf. KZ-changes--archify-diagrams-1; 85 test files use the convention). The full-path grep over assets, test, docs, README, scripts and bin: 0 hits.
- **Reviewer (opus): STATUS: FAIL** (quote-check, KZ-002): (1) the PRD/brand-voice seed constitution ↔ marketing was listed as a new route, but the old figure (`9e935c8`) already drew it · (2) "the README figure and `docs/flow.md` show the new figure only after dev merges to master" is false for `docs/flow.md` (relative SVG and inline Mermaid render on any branch) · (3) "Tests: 2779 pass." stated before `/akili-test`, against T10 Scope "Re-count tests after `/akili-test` before stating any number".

#### Attempt 2 — 2026-12-06 — Reviewer PASS

- **Fixes:** seed removed from the route list; the branch sentence limited to the README figure, plus "`docs/flow.md` shows it on any branch"; the count line removed. **T10 actual: `npm test` 2779/2779** (recorded here, not in the CHANGELOG; the final count goes into the CHANGELOG after `/akili-test` and a fresh `npm test`).
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2779/2779 · `git diff --check` clean · no count left in the CHANGELOG.
- **Reviewer (opus): STATUS: PASS.** The old figure had exactly 11 edges; every route still named is new; README loads from `master`, `docs/flow.md` by relative path; every named path exists; packaging claim matches `package.json` `files`; no dependency; the CHANGELOG tests still read the 80172-byte Notes bullet. No issues.
- **spawns:** implementer 12 + 2 calls, ~80k + ~82k tokens, ended complete · reviewers 9 + 7 calls, ~86k + ~69k tokens, ended complete.

#### Tripwire actuals vs design §9 (end of `/akili-execute`)

| Tripwire | Limit | Actual |
|---|---|---|
| Authored code + test lines (excluding data JSON, fonts and generated outputs) | 4,500 (raised from 3,800 by owner decision 2026-12-06) | ≈ 3,528 (T1–T5 2,313 · T6 481 · T7 657 · T8 −107 net · T8 polish 106 · T9 test 77 · T10 test +1); docs (`docs/flow-embed.md` ~155, CHANGELOG) outside the count |
| Review rounds | 27 | 24 |
| Tasks | 12 | 10 (plus the owner-approved T8 polish commit) |
| 3rd FAIL on one task | HALT | none (T2 used owner-authorized attempts 4–5 earlier; T6 passed on attempt 3; T7, T8, T8 polish and T10 on attempt 2; T9 on attempt 1) |

- **Open questions for JC (non-blocking, recorded in the T8 polish entry):** the Kaizen open arc as "its own visible ring"; Chromium Shift+Tab entry skipping the pause button.
- **Next:** `/akili-test`, `/akili-validate`, then `/akili-archive` (not run here, per the owner's instruction).

## HITL verdict 2026-12-07 JC (verbatim)

| Item | JC's words |
|---|---|
| Kaizen open arc as the open station's ring | "Sí, el arco abierto de Kaizen vale como anillo propio" |
| Shift+Tab entry (option B) | "Cambia Shift+Tab para que pase primero por el botón de pausa" |
| Next steps | "Sí, corre /akili-test y /akili-validate y para antes de /akili-archive" |

- Open question (1) closed: the Kaizen arc stands, no L1 change.
- Open question (2) closed as option B: one small fix task, T11 (owner-approved, recorded in `tasks.md`), through the Leader → Implementer → Reviewer loop. Then `/akili-test`, `/akili-validate`, a fresh `npm test`, and the final count in the CHANGELOG. Stop before `/akili-archive`.

### T11: Shift+Tab entry passes the pause button first

#### Attempt 1 — 2026-12-07 — Reviewer PASS

- **Files changed:** `assets/flow/akili-flow-element.mjs` (+5 −2: the `#focusin` backward-entry redirect skips a target that is the motion button), `test/flow-element.test.js` (+8 −1: pin updated, new test), `docs/flow-embed.md` (Shift+Tab row and Accessibility section), design §8.5 (JC verbatim, 2026-12-07). `test/flow-state.test.js` unchanged (reducer untouched).
- **Evidence re-run (Leader inline): VERIFIED.** `npm test` 2780/2780 · `git diff --check` clean.
- **Harness (`.flow-shots/t11-harness.log`, Node 22: Playwright refuses Node 18):** (13) Chromium 1280 and 390: forward foundation … platform > button > OUT, backward button > platform > … > foundation > OUT => PASS · WebKit 1280 and 390: Tab from before → foundation, Shift+Tab from after → platform, no trap => PASS.
- **Falsifier reds (verbatim):** old redirect restored → "not ok 11 - backward entry stops on the pause button first: the focusin redirect to the last track skips a button target (owner decision 2026-12-07)" and "[chromium] (13) 1280: … backward track:platform > track:cost > … > track:foundation > OUT … => FAIL".
- **Reviewer (opus): STATUS: PASS.** Own probe (Chromium and WebKit, 1280 and 390, reduced motion off and on): backward order is the exact reverse of forward in Chromium; WebKit lands on platform, no trap; no stale direction flag after scripted focus or pointer click; under reduced motion the disabled button is skipped and entry lands on platform. The new test is red against `HEAD`. No issues.
- **spawns:** implementer 18 calls, ~84k tokens, ended complete · reviewer 11 calls, ~88k tokens, ended complete.
- **Running totals vs budget:** code + tests ≈ 3,528 + 10 net = ≈ 3,538 vs 4,500 · review rounds 25 vs 27 · tasks 11 of 12.

## `/akili-test` and `/akili-validate` — 2026-12-07

- **`/akili-test`: PASS** (`test-report.md`). One Tester (opus; Implementers were sonnet). New `test/flow-interactive-gaps.test.js` (76 lines, 6 tests: FR-5 hand step, NFR-4 whole-tree scan, NFR-5 `-text`). `npm test` 2786/2786 (Leader re-run). Harness in Chromium and WebKit at 1280 and 390: 56 PASS, 0 FAIL. Accepted gaps recorded in the report.
- **`/akili-validate`: WARN** (`validation-report.md`): 35 PASS, 8 WARN, 0 FAIL, 0 BLOCKED. Auditor opus. Build integrity all PASS (`npm test` 2786/2786, `verify:cli`, `pack:dry-run`, `build-flow --check`, `git diff --check`, `package.json` unchanged).
- **Fixed by the Leader (factual corrections, single answer):** W-5, `docs/flow-embed.md` `Tab` row and design §8.5 / accessibility line now say `Tab` reaches the motion button after the last track, then leaves (WebKit skips the button) · W-7, CHANGELOG route list adds "resume to the spec loop" (verified: the old figure at `9e935c8` has no edge from `resume`) · W-8, the test report and the new test file are committed with this entry.
- **CHANGELOG final count (T10 scope):** fresh `npm test` after `/akili-validate` → 2786 tests, 2786 pass, 0 fail; the `[Unreleased]` line states 2786. Leader quote-check: the count equals the fresh run; the route claim matches the data and the old figure.
- **Open for JC (not fixed here):** W-1 design gate WARN (Impeccable engine not run; JC's T8 verdict covers the look) · W-2 the human check for misleading alt text and contradicting sentences is not named in JC's T8 verdict · W-3 plain wheel scrolls, only Ctrl+wheel zooms (documented in the embed contract, not in FR-7/§8.4) · W-4 FR-4 says one animation overlay, the SVG has two groups · W-6 `tasks.md`/`execution.md` header bookkeeping (T11 cites FR-4/NFR-2, should be FR-7; task counts), for `/akili-archive`.
- **Running totals vs budget:** code + tests ≈ 3,538 + 76 = ≈ 3,614 vs 4,500 · review rounds 25 vs 27 · tasks 11 of 12.

## HITL verdict 2026-12-07 validate warnings, JC (verbatim)

| W-id | JC's words | Action |
|---|---|---|
| W-1 | "Acepto la advertencia W-1, ya aprobé el estilo en la T8" | Accepted; no change |
| W-2 | "Sí, el texto alternativo y las frases de alrededor son correctos y no contradicen la figura" | Closed. JC was shown the full alt text from `README.md` line 58 and `docs/flow.md` line 7 |
| W-3 | "Escribe en el diseño §8.4 que la rueda sola desplaza la página a propósito" | design.md §8.4: one line added (plain wheel scrolls the page on purpose, no scroll hijack; zoom is Ctrl+wheel or pinch) |
| W-4 | "Ajusta el requisito a una capa oculta con dos grupos" | requirements.md FR-4: "one hidden (`aria-hidden`) CSS overlay layer with two groups" |
| W-6 | "Sí, corrige las referencias y conteos del spec durante /akili-archive" | Deferred to `/akili-archive`; no change now |

## Archive authorization 2026-12-07, JC (verbatim)

- "Sí, corre /akili-archive changes/akili-flow-interactive y para antes del push" (8:13 AM).
- W-6, per JC's earlier "Sí, corrige las referencias y conteos del spec durante /akili-archive": T11 now cites FR-7; `tasks.md` Budget row, task graph and coverage table name 11 tasks and T11; `requirements.md` NFR index row reads T1–T11; this file's Document Control scope and checkpoint values updated (2,700, raised from 2,050). Historical log lines (for example "5 of 10 tasks" at T6 start, and the A-1 row "No task added or removed (10)") stay as they were true when written.
