# Tasks: interactive, grouped AKILI flow diagram

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-flow-interactive` |
| Depth | Standard |
| Status | Approved 2026-12-06 (JC, option 2 Continue). **Amendment A-1: APPROVED 2026-12-06 (JC)** (T2 HALT, option 2; design DD-13, DD-14, §9 *Amendment A-1 accounting*) |
| Budget (design §9) | **10 tasks · ~1,650 code + ~1,450 test + ~1,060 data/docs lines · 22 review rounds** (planned). Actual: **11 tasks** (T11 added by owner decision 2026-12-07), ≈ 3,614 code + test lines, 25 review rounds |
| Tripwire (design §9) | Stop and escalate if: more than 12 tasks · more than 4,500 authored code + test lines (raised from 3,800 by owner decision 2026-12-06) · more than 27 review rounds, or a 3rd FAIL on one task · **checkpoint after T5**: T1–T5 above 2,700 authored code + test lines (raised from 2,050 by owner decision 2026-12-06, no split; figure set by the coordinator, JC gave no number) or 14 rounds (plan 11) → stop and report before T6 |
| A-1 effect on tasks | No task added or removed (10). T2 absorbs the change and gets one final attempt (attempt 4); a FAIL on it is a HALT. T3, T4, T6, T7 and T8 scopes gain A-1 notes below. Thresholds unchanged; the post-T5 checkpoint is projected to trip on lines (design §9) |
| Commit prefix | `[SPEC:changes/akili-flow-interactive]`. Local commits only: no push, PR, merge, tag, release or publish. Each staged diff passes a leak-grep per the maintainer's pattern list (private project names and 12-digit numbers) before commit |
| Baselines (as run at `9e935c8`) | `npm test` → 2690 pass, 0 fail (Node 22.23.4) · `ls assets/flow` → no such directory · `grep -c "akili-flow:mermaid" docs/flow.md` → 0 · README figure `alt` matching `Pivot\|resume` → 0 · `grep -c "render-flow-png\|akili-flow.png" docs/release-checklist.md` → 0 · edge quotes: 25 of 25 found (design P-1) |
| Node matrix (local) | Each task runs its new tests on Node 22.23.4 and Node 18.20.8 (`~/.nvm/versions/node/v18.20.8/bin/node --test <files>`); nothing is pushed, so CI does not run |

## 2. Task Graph

```
T1 data ──► T2 renderer ──► T3 generator + static outputs ──► T4 PNG ──► T5 GitHub embeds ──┐   (child-1 boundary: split checkpoint)
                 └──────────► T6 state reducer ──► T7 element ──► T8 rendered evidence + HITL ─► T9 embed contract ─► T10 CHANGELOG + verification
                                                                                       T5 ───────────────────────────────────┘
```

One AKILI session, sequential: T1 → T2 → T3 → T4 → T5 → (checkpoint) → T6 → T7 → T8 → T9 → T10 → T11 (owner decision 2026-12-07, after T8 polish and T9).

## 3. Coverage (clause level)

| Clause | Owner |
|---|---|
| FR-1 *every command is a node*: THEN one node per file · AND doc page exists · BUT no node for a missing file · AND IT MUST fail on add/remove | T1 |
| FR-1 *graph integrity*: THEN one track, endpoints, type enum, unique ids · AND schema validates with an in-test validator · BUT the three mutations are red | T1 |
| FR-2 *quotes resolve*: THEN found · AND allowed source roots, no spec folder · BUT one-character mutation red · AND IT MUST no line numbers | T1 |
| FR-2 *confirmed route set*: THEN exactly design §5.3 · AND skill items name existing folders | T1 |
| FR-3 THEN L0 frames + weighted aggregates · AND L1 everything · AND (A-1, amended 2026-12-06) L2 panel in its own band below the map, items inside, a pointer mark under the node, nothing of the map covered (T8 attempt 2 changes the renderer) · AND (A-1) legend band clear of the drawing | T2 |
| FR-3 BUT inside the canvas, no overlap (data coordinates) | T1 (L0 and L1 authored boxes); T2 (A-1: L2 panel on the render output, and removal of `layout["2"]` and its T1 checks) |
| Rendered-legibility gate (A-1, requirements §8) | T2 (geometry on the render output), T8 (by eye, in a browser) |
| FR-4 *staleness* THEN + BUT | T3 |
| FR-4 *standalone* THEN, AND role/title/desc, AND text elements, AND IT MUST size and font floor | T3 (desc = alt equality also re-run in T5) |
| FR-4 *animated* THEN overlay · AND 3 cycles + reduced-motion · BUT scope + flash bound | T3 |
| FR-5 THEN width · AND sidecar hash · BUT no pixel compare · AND IT MUST no browser in tests, no dependency · AND checklist step | T4 |
| FR-6 THEN picture kept · AND alt contents · AND Mermaid block · BUT no contradicted sentence | T5 (Mermaid generation in T3) |
| FR-7 *motion* THEN speed, relay, one pulse · AND pause/play + Space + event · BUT reduced motion, off-screen, hidden tab · AND IT MUST no third-party runtime | T6 (rules), T7 (wiring), T8 (live) |
| FR-7 *grouping/highlighting* (four WHEN/THEN pairs) | T6 (rules), T7 (wiring), T8 (live) |
| FR-7 *keyboard/SR* THEN Tab/arrows/all actions · AND focus ≥ 3:1 · AND hidden list + live region · BUT no focus trap | T6, T7, T8, T11 (Shift+Tab entry through the motion button) |
| FR-7 *themes/fallback* THEN theme + CSS custom properties · AND no-script fallback | T7, T8 |
| FR-8 THEN doc contents · scenario THEN both directions · BUT no website path | T9 |
| NFR-1 | T1–T9 (each task greps `package.json` diff), T10 |
| NFR-2 | every task (Node 18 + 22 local run) |
| NFR-3 | T2 (token test), T8 (focus ring rendered) |
| NFR-4 | T10 (grep), every test file header |
| NFR-5 | T3, T4 (`.gitattributes`) |
| NFR-6 | T7 (element size), T1 (JSON size) |
| NFR-7 | every commit |

## 4. Tasks

### T1: data model, schema and anti-drift tests

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M (~750 data/schema lines, ~300 test LOC) |
| Depends on | none |
| Requirements | FR-1 (all), FR-2 (all), FR-3 BUT (geometry), NFR-1, NFR-2, NFR-6 (JSON) |
| Design refs | §4, §5.1–5.4, §8.3, DD-1, DD-2, DD-3, P-1, P-2 |
| Consumers | none (new files only) |
| Review | `full`: a new contract with ~85 hand-authored quotes and coordinates; a Reviewer must re-run every quote |
| Skills | `tdd`, `diagram-design` |

**Scope.**
1. `assets/flow/akili-flow-schema.json` (draft 2020-12, conceptual fields of design §4).
2. `assets/flow/akili-flow.json`: the 8 tracks, 21 nodes, 24 edges with 25 evidence entries **verbatim from design §5.3**, about 4 L2 items per command with quotes, `standalone` with a reason for seo and finops, `description` (alt text draft), and authored layouts for L0, L1, L2 on the 8 px grid per design §8.3.
3. `test/flow-data.test.js` (header cites no spec folder): FR-1 and FR-2 assertions plus geometry (inside the canvas, no overlap per level), size ≤ 60 KB, and a small in-test schema validator.

**Verification.** `node --test test/flow-data.test.js` on Node 22 and 18; `npm test`.
- **Falsifier:** on in-memory copies: (a) delete node `finops` → "every command is a node" red; (b) change one character of edge #18's quote → "quotes resolve" red; (c) set an edge `to: "nope"` → integrity red; (d) put `review` in two tracks → red; (e) move `audit`'s L1 box onto `quick`'s → overlap red; (f) add a fake `.claude/commands/akili-zzz.md` in a temp copy of the command list → red.
- **Red run:** `predicted — greenfield artifact (observed in T1)`. T1 quotes each falsifier's red verbatim in `execution.md`.
- **Disqualifier:** a quote test that matches by `includes` on un-normalized text and passes only because of a shorter substring (the quote must be ≥ 20 characters, or the whole heading). A validator that skips unknown keys silently is not a validator.
- **Consumers:** none.

**Done.** All falsifiers observed red, then green on the real data; the 25 evidence entries equal design §5.3 one for one; every L2 `skill` item names an existing `.claude/skills/<name>/`; Node 18 and 22 green.

### T2: pure renderer and Mermaid emitter

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 5, 2026-12-06, after two HALTs and the A-1 amendment and addendum; see execution.md) |
| Size | M (~450 LOC, ~350 test LOC). A-1 actuals and delta: 548 code + 603 test lines so far; attempt 4 ≈ −150 / +165 (design §9) |
| Depends on | T1 |
| Requirements | FR-3 (THEN/AND), FR-4 (string-level parts), NFR-1, NFR-2, NFR-3 |
| Design refs | §6 `akili-flow.mjs`, §8.2, §8.3 (A-1: legend band, overlay panel, legibility gate), DD-4, DD-6, DD-7, DD-13, DD-14, P-5, P-7, P-12 |
| Consumers | none (new module). A-1: `assets/flow/akili-flow.json`, `assets/flow/akili-flow-schema.json` and `test/flow-data.test.js` (T1 output: `layout["2"]` and its checks removed) |
| Review | `full`: core logic shared by both targets |
| Skills | `tdd`, `diagram-design`, `impeccable-bridge` |

**Scope.** `assets/flow/akili-flow.mjs`: `render`, `toMermaid`, `validate`, `aggregate`, `TOKENS`, exactly per design §6. Edge styles per §8.2 (each type unique in stroke pattern and width). A legend in every render. Deterministic output (fixed number formatting, no randomness, LF). `assets/flow/akili-flow-fonts.css` extracted once from the current SVG's latin `@font-face` rule with the OFL notice (DD-7). `test/flow-render.test.js`: levels, aggregates (weights), L2 attachment, Mermaid parses as `flowchart` with every L1 node and edge, token contrast (NFR-3, computed in the test with the WCAG formula), determinism, no DOM globals used.

Design route: load impeccable-bridge → design-routing.md; playbook build; ENV-1; mode Experience; polish full; motion none; platform mwg, pin default.

**A-1 scope (attempt 4, final; keeps the attempt-3 code in the tree).**
1. Data and schema: remove `layout["2"]` from `akili-flow.json` and its definition and `required` entry from `akili-flow-schema.json`; `schemaVersion` stays `1.0.0` (never released). In `test/flow-data.test.js`, remove the L2 layout checks and their falsifier with a one-line reason each (DD-14); every other T1 check stays.
2. Renderer: drop the expansion-override path; at level 2 draw the L1 drawing, dim it except the FR-7 highlight set of the expanded node, and draw one overlay panel per design §8.3 (size, corner rule, leader). Draw the legend in the legend band at every level (DD-13).
3. Tests: replace the per-expansion tests (gap-0, test B, the expansion loop of test A) with the design §8.3 *Legibility gate*: the L1 rules, the band rules at L0, L1 and all 16 L2 renders, the panel rules for all 16. Keep every attempt 1–3 test that still applies.
4. Advisory-grade: the attempt-3 ADVISORY items are not in scope.

**A-1 addendum scope (attempt 5, last).** (1) Corner rule: a corner is valid only if the panel overlaps neither the expanded node nor any lit station, lit edge or lit edge label; of the valid corners, the farthest from the node, same tie order. (2) Kaizen leader starts on the drawn dot. (3) L0 band test also collects the weight labels and the frame texts. (4) Tests for the new rule across all 16 views (lit station/edge/label clearance, and the chosen corner equals the rule). Falsifiers: (j) restore the attempt-4 rule → red for `security` and `review` (propose covered); (k) start the Kaizen leader on the authored box → red; (l) move one L0 weight label into the band → red.
- **Falsifier:** (a) give the `bug` and `feedback` types the same dash pattern → "unique edge styles" red; (b) set a light token to `#9CA3AF` → contrast red; (c) drop the weight from `aggregate` → L0 weight test red; (d) emit `Math.random()` into an id → determinism red. **A-1 additions:** (e) draw the legend at its old in-canvas place → band test red at L2 for `resume`; (f) force the panel to the corner that holds the expanded node → panel test red, naming the node; (g) give one panel row a y past the panel bottom → item-row test red; (h) re-add a `layout["2"]` key → schema test red; (i) route the L1 Kaizen return along `constitution-propose`'s last segment → Kaizen arrowhead test red.
- **Red run:** `predicted — greenfield artifact (observed in T2)`.
- **Disqualifier:** a snapshot test that pins the whole SVG string proves nothing about structure; structural assertions parse the output (element counts, attributes). A contrast test that reads colors from the module it checks without an independent expected table is tautological. The expected table is design §5.1.
- **Consumers:** none.

**Done.** Falsifiers red, then green. Design-route evidence: one line naming the playbook run. Node 18 and 22 green. A-1: the L0, L1 and 16 L2 renders (light) plus L1 dark looked at and listed in `execution.md`; `layout["2"]` gone; `npm test` green.

### T3: generator, static and animated SVG, retire `animate-flow.js`, update figure tests

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 2, 2026-12-06; the alt wording moved here from T5, see execution.md) |
| Size | M–L (~180 LOC, ~250 test LOC plus deliberate edits to 4 test files) |
| Depends on | T2 |
| Requirements | FR-4 (all), FR-6 (Mermaid block generated), NFR-4, NFR-5 |
| Design refs | §6 `build-flow.js`, §8.4, DD-8, DD-9, DD-11, P-3, P-4 |
| Consumers | `test/flow-figure.test.js`, `test/flow-figure-contract.test.js`, `test/flow-figure-animated.test.js`, `test/flow-figure-animated-contract.test.js` (design P-3); `.gitattributes` |
| Review | `full`: a reversion (DD-8, DD-9) and rewritten pins |
| Skills | `tdd`, `diagram-design` |

**Scope.**
1. `scripts/build-flow.js` with `--check`; writes `assets/akili-flow.svg`, `assets/akili-flow-animated.svg` (overlay: loop relay, Kaizen return, one Bug Track pulse; 3 cycles; existing flash-bound and reduced-motion rules), and the `docs/flow.md` span between the DD-11 markers (inserting the markers after the figure line).
2. Delete `scripts/animate-flow.js`.
3. Rewrite the four flow-figure test files per DD-8/DD-9: keep every intent listed there (staleness, subsequence → "animated = static + overlay", identity, standalone, size cap ≤ 153,600 B, font floor, overlay isolation, reduced motion, 3 cycles, flash bound, order, Growth FR-8, review/security share `assurance` with a CI cue, no unpackaged command drawn). Retire the three-lane pin and the Archify `data-node-kind` pins, with a one-line reason comment per retired assertion.
4. `.gitattributes`: keep both SVG `-text` lines.
5. A-1: the static and animated SVGs carry the legend band, so their height grows; the size cap (≤ 153,600 B) and the 900 px font floor are re-checked on the new files. The overlay keeps its loop, Kaizen and Bug Track scope (the band is never animated).

**Verification.** `node scripts/build-flow.js --check` exits 0; `npm test`; the four files on Node 18.
- **Falsifier:** (a) hand-edit one byte of `assets/akili-flow.svg` → staleness red and `--check` exits 1 naming the file; (b) add `<script>` to the renderer output → standalone red; (c) set the overlay iteration count to `infinite` → red; (d) remove the reduced-motion rule → red; (e) remove `review` from the `assurance` track in a temp data copy → the review/security pin red.
- **Red run:** for the rewritten pins, observe at baseline that each retired assertion **does** go red against the newly generated SVG (proving it was Archify-specific), quoting the failure; for the new generator, `predicted — greenfield artifact (observed in T3)`.
- **Disqualifier:** a retired assertion with no kept intent mapped to a new assertion is a dropped clause, not a retirement. The DD-9 mapping is listed in `execution.md` row by row. A staleness test that regenerates with the same normalization on both sides of the comparison cannot fail; compare raw bytes.
- **Consumers:** the four files above, plus `docs/flow.md` (markers) and `.gitattributes`.

**Done.** Every intent in DD-8/DD-9 has a named new assertion; the falsifiers are observed red; `npm test` green on 22; the four files green on 18; `git status` shows `scripts/animate-flow.js` deleted.

### T4: PNG hand step and sidecar pin

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 1, 2026-12-06) |
| Size | S (~70 LOC, ~40 test LOC, ~20 doc lines) |
| Depends on | T3 |
| Requirements | FR-5 (all), NFR-1 |
| Design refs | §6 `render-flow-png.js`, DD-10, P-10 |
| Consumers | `test/flow-figure-contract.test.js` (its PNG width and size-cap test moves to the sidecar suite or keeps its width clause), `docs/release-checklist.md` |
| Review | `checklist`: a small script plus a doc step; the risk is the dependency and CI boundary |
| Skills | `cognitive-doc-design` |

**Scope.** First step: settle P-10 (does `playwright-core` resolve from the global install; otherwise `PLAYWRIGHT_CORE_PATH`), and record the result. `scripts/render-flow-png.js` renders the static SVG at 1800 px wide in Chromium and writes `assets/akili-flow.png` plus `assets/flow/akili-flow.png.json`; exits 2 with guidance when Playwright is missing. Run it once by hand now so the branch is consistent. Add the sidecar test (IHDR width, sidecar width, `svgSha256` = SHA-256 of the committed SVG, no browser launched). Add the maintainer step to `docs/release-checklist.md`: when, the command, and the rule that the result is checked by eye.

A-1: the PNG width stays 1800 px; its height follows the band (not pinned).

**Verification.** `npm test`; `git diff package.json` empty.
- **Falsifier:** regenerate the SVG with one changed label without re-rendering the PNG → sidecar hash red; corrupt the sidecar width → red.
- **Red run:** `predicted — greenfield artifact (observed in T4)`.
- **Disqualifier:** a test that launches a browser, or a sidecar hash computed over CRLF-normalized text (the SVG is `-text` and hashed raw).
- **Consumers:** as listed.

**Done.** PNG regenerated and looked at (screenshot path in `execution.md`); falsifiers red; checklist step present; no new dependency.

### T5: GitHub embeds (README, flow.md, alt text)

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 1, 2026-12-06; checkpoint recorded in execution.md) |
| Size | S (~40 doc lines, ~60 test LOC) |
| Depends on | T3, T4 |
| Requirements | FR-6 (all), FR-4 AND (desc = alt) |
| Design refs | §8.1, DD-11, P-8 |
| Consumers | `test/docs-overview.test.js`, `test/docs-overview-contract.test.js`, `test/flow-figure.test.js` (desc = alt), `test/flow-figure-contract.test.js` (FR-3/FR-4 sentence pins) |
| Review | `full`: public copy whose dominant defect is a plausible but false sentence |
| Skills | `cognitive-doc-design`, `diagram-design` |

**Scope.** New alt text in the data's `description` (so the SVG `<desc>`, the `docs/flow.md` line-7 alt and the README `<img alt>` all equal it), naming every anytime command, both Bug Track sources, the growth track and its constitution link, Kaizen's return, and the new routes (quick/audit escalation and remediation, the Pivot, resume). Keep the README `<picture>` structure and URLs. Re-read the surrounding sentences in `README.md` and `docs/flow.md` and fix any the new figure contradicts. Update the pins listed in Consumers deliberately.

**Verification.** `npm test`; `node scripts/build-flow.js --check`.
- **Falsifier:** at baseline, README alt matching `Pivot|resume` → 0 (observed, §1). The new test asserting those words goes red on the baseline README. Also, an alt that differs from `<desc>` by one word → red.
- **Red run:** the new alt-content assertion run against the `9e935c8` README goes red. Quote it in `execution.md`.
- **Disqualifier:** an alt test that checks only presence of words passes a sentence that states a false route. The Reviewer quote-checks each route the alt names against design §5.3 (KZ-002).
- **Consumers:** as listed.

**Done.** Alt text equal across the three surfaces; each named route exists in §5.3; pins green. **Split checkpoint:** record T1–T5 actual authored lines and rounds against the design §9 tripwire before T6 starts.

### T6: interaction state reducer

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 3, 2026-12-06, after two owner decisions on the keyboard mapping; see execution.md) |
| Size | M (~220 LOC, ~300 test LOC) |
| Depends on | T2 |
| Requirements | FR-7 (rules for motion, grouping, highlighting, keyboard, focus non-trap) |
| Design refs | §6 `akili-flow-state.mjs`, §8.4, §8.5, DD-5 |
| Consumers | none |
| Review | `full`: every state × action pair is behavior |
| Skills | `tdd` |

**Scope.** `assets/flow/akili-flow-state.mjs` per design §6. `test/flow-state.test.js` enumerates every state and action (KZ-004): hover/focus highlight sets and the 25 % dim; activate → L2 plus an `expand` event; Esc; track toggle; zoom thresholds → level plus a `level` event; Tab order = track order, and Tab past the last track returns `leave` (no trap); arrow keys follow edges of the focused node and stay put when there is none; Space toggles play; `visibility(false)` and `reducedMotion(true)` force `playing: false` and block `play` while active. A-1: one panel at a time; activating another node moves the panel to it (one `collapse` then one `expand` event); `Esc` closes it.

**Verification.** `node --test test/flow-state.test.js` on 22 and 18.
- **Falsifier:** (a) make Tab wrap to the first track → no-trap red; (b) let `play` win over `reducedMotion` → red; (c) arrow on a node with no out-edge moves focus → red.
- **Red run:** `predicted — greenfield artifact (observed in T6)`.
- **Disqualifier:** tests that only feed actions from the initial state miss transitions; the test table must include each action from at least the `L1-idle`, `focused`, `expanded` and `reduced-motion` states.
- **Consumers:** none.

**Done.** The state × action table is in the test; falsifiers red; Node 18 and 22 green.

### T7: `<akili-flow>` web component, styles and demo

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 2, 2026-12-06; see execution.md) |
| Size | L (~650 LOC incl. CSS, ~60 test LOC) |
| Depends on | T6, T3 |
| Requirements | FR-7 (wiring: motion, events, themes, fallback, a11y DOM), NFR-1, NFR-6 |
| Design refs | §6 element, §8.1–8.5, DD-5, DD-12 |
| Consumers | none (new module) |
| Review | `full`: UI code, motion, a11y |
| Skills | `impeccable-bridge`, `frontend-design` (DFII check only, ENV-1 per design route), `cognitive-doc-design` (button labels) |

**Scope.** `assets/flow/akili-flow-element.mjs`: Shadow DOM; renders through `render()`; delegates all decisions to the reducer; dash-offset flow on in-view edges with duration = length ÷ `--akili-flow-speed`; WAAPI pulses and expand/collapse (A-1: the panel fades and scales in and out, 220 ms; no frame growth, nothing else moves); IntersectionObserver, `visibilitychange`, `matchMedia('(prefers-reduced-motion: reduce)')`; the pause/play button; the hidden list mirror; the live region; attributes, properties, methods, events and CSS custom properties per design §6; `theme="auto"` via `prefers-color-scheme` (component only; the static SVGs stay theme-free). `assets/flow/demo.html`: a no-build embed with the static SVG as `<noscript>` fallback. A Node test asserts the module size ≤ 40 KB and that it imports only `./akili-flow.mjs` and `./akili-flow-state.mjs`.

Design route: load impeccable-bridge → design-routing.md; playbook build; ENV-1; mode Experience; polish full; motion animate → CSS/WAAPI; platform mwg, pin default.

**Verification.** `npm test`; the T8 browser run is this task's behavioral gate.
- **Falsifier:** add an `import` of a third-party URL → import test red; a 41 KB module → size red.
- **Red run:** `predicted — greenfield artifact (observed in T7)`.
- **Disqualifier:** the Node tests prove presence and size only. They cannot prove motion, focus or rendering; those clauses stay open until T8 (written here as an explicit gap, so T7's PASS does not close FR-7).
- **Consumers:** none.

**Done.** Module and demo exist; Node tests green on 18 and 22; FR-7 live clauses handed to T8 by name.

### T8: rendered evidence, design critique and polish, HITL

| Field | Value |
|---|---|
| Status | `[x]` (attempt 2 Reviewer PASS 2026-12-06; HITL closed 2026-12-06, JC verbatim: checks 1–8 "Apruebo las revisiones 1, 2, 3, 4, 5, 6, 7 y 8 de la T8"; direction "Sí, el estilo coincide con la dirección del diseño (§11.2)"; follow-ups approved: "Dale a la estación abierta su propio anillo visible" and "Sí, arregla el parpadeo al cambiar de panel y la entrada con Shift+Tab", done as a T8 polish commit) |
| Size | M (~80 LOC of fixes; harness in the session scratchpad, not committed) |
| Depends on | T7, T5 |
| Requirements | FR-7 live clauses, FR-3 rendered, NFR-3 (focus ring), the rendered defect classes in requirements §8 |
| Design refs | §8, §13, P-10 |
| Consumers | none |
| Review | `full` plus a **HITL pause** (JC) and a T6 multimodal look at the screenshots |
| Skills | `impeccable-bridge` (critique, `polish`), `impeccable` |

**Scope.** In Chromium (and WebKit when it launches) via Playwright, on `demo.html` at 1280 × 800 and 390 × 844 with fonts confirmed loaded: (1) no text box overflows its station and no label clips (bounding rects); (2) the static SVG at 900 px meets the font floor; (3) the keyboard walk covers Tab to every track, arrows along edges, Enter/Esc, +/−/0 and Space, and Tab leaves the component; (4) the focus ring measures ≥ 3:1 against the ground; (5) `--force-prefers-reduced-motion` gives zero running animations (`document.getAnimations()` inside the shadow root) and so does scrolling out of view; (6) the pause button toggles and emits events; (7) dark and light screenshots of L0, L1 and L2; (8) A-1: the legend band and every one of the 16 panels cover no station name, **lit or dimmed** (owner decision 2026-12-06), no item row and never the Kaizen return, lit or dimmed; with the panel band (owner decision 2026-12-06) this means: each panel lies wholly in its band below the canvas and above the legend (0 px of the canvas covered), the band height is equal across the 16 views, the pointer mark sits under the expanded node's center x, and no leader line exists, at both viewports (bounding rects). Then Impeccable critique and a full `polish` pass, with fixes. Then the **HITL pause**: JC sees the screenshots and a GIF, and gives a verdict per numbered check, 1–8 plus "the direction matches §11.2" (KZ-changes--akili-panel-polish-1: only checks the verbatim answer names are closed).

**Verification.** The scratchpad harness run log quoted in `execution.md`.
- **Falsifier:** remove the reduced-motion listener in a local copy → check 5 red (animations > 0); set the focus ring to `#D6D3CC` → check 4 red.
- **Red run:** `predicted — greenfield artifact (observed in T8)`; both falsifier reds quoted.
- **Disqualifier:** a measurement taken without confirmed fonts, at a single viewport, or while another agent is running a build (AGENTS.md *Concurrency*) is not evidence. A HITL "looks fine" that names no check closes none.
- **Consumers:** none.

**Done.** Checks 1–8 pass with numbers quoted; critique has no open P1; JC's verdict recorded per check.

### T9: embed contract document and contract test

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 1, 2026-12-06; see execution.md) |
| Size | S–M (~200 doc lines, ~90 test LOC) |
| Depends on | T7 |
| Requirements | FR-8 (all) |
| Design refs | §6, §11, DD-12 |
| Consumers | `docs/flow.md` (a link to the new page), `docs/overview.md` (optional row; decided in the task, with a reason) |
| Review | `full`: a cross-repository contract |
| Skills | `cognitive-doc-design` |

**Scope.** `docs/flow-embed.md`: answer first; load (npm path `akili-specs/assets/flow/…` and copied files); attributes; properties and methods; CSS custom properties with defaults; events with payload shapes; `schemaVersion` policy (design §11); fallback; accessibility and motion behavior; a minimal example. `test/flow-embed-contract.test.js`: the names in the doc equal the names in the element source in both directions; the doc has no website repository path or URL.

**Verification.** `npm test`.
- **Falsifier:** rename the `akili-flow:level` event in the element → contract red; add a documented attribute that the element does not read → red.
- **Red run:** `predicted — greenfield artifact (observed in T9)`.
- **Disqualifier:** a name match that greps the doc for the element's names only proves one direction. Both directions are required.
- **Consumers:** as listed.

**Done.** Contract test both ways; falsifiers red; doc reviewed against KZ-002 (each claim quote-checked against the element source).

### T10: CHANGELOG and full verification

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 2, 2026-12-06; see execution.md) |
| Size | S (~30 lines) |
| Depends on | T1–T9 |
| Requirements | NFR-1..7, release-class note (minor) |
| Design refs | §9, §11 |
| Consumers | `CHANGELOG.md` `[Unreleased]` |
| Review | `checklist`: summary text, quote-checked |
| Skills | `cognitive-doc-design` |

**Scope.** A `[Unreleased]` entry: the data-driven figure, the new routes, the component and contract, the PNG hand step, `animate-flow.js` replaced, minor class, and that GitHub shows it after dev → master. Re-count tests after `/akili-test` before stating any number (KZ-002). Run `npm test`, `npm run verify:cli`, `npm run pack:dry-run` (confirm `assets/flow/*` listed and `scripts/build-flow.js` and `scripts/render-flow-png.js` absent), `git diff --check`, `git diff 9e935c8 -- package.json` (no dependency), the NFR-4 grep (`grep -rn "changes/akili-flow-interactive" assets test docs/*.md README.md`) and the leak grep.

**Verification.** All commands above, outputs quoted.
- **Falsifier:** a CHANGELOG count that differs from the final `npm test` count → caught by the quote-check.
- **Red run:** n/a: documentation and verification only.
- **Disqualifier:** a count copied from an earlier phase, not re-run.
- **Consumers:** `CHANGELOG.md`.

**Done.** All green; tripwire actuals recorded against design §9.

### T11: Shift+Tab entry passes the pause button first (owner decision 2026-12-07)

| Field | Value |
|---|---|
| Status | `[x]` (PASS on attempt 1, 2026-12-07; see execution.md) |
| Size | S (~40 lines) |
| Depends on | T8 polish, T9 |
| Requirements | FR-7 (keyboard and screen readers: Tab order, no focus trap) |
| Design refs | §8.5 |
| Consumers | `assets/flow/akili-flow-element.mjs`, `docs/flow-embed.md`, `test/flow-element.test.js`, `test/flow-state.test.js`, `test/flow-embed-contract.test.js` |
| Review | `full` |
| Skills | `systematic-debugging`, `tdd` |

**Owner decision (JC, verbatim, 2026-12-07):** "Cambia Shift+Tab para que pase primero por el botón de pausa". Scope added by owner approval, not from an advisory.

**Scope.** Entering the component backward with `Shift+Tab` from below lands on the motion (pause) button first, then the next `Shift+Tab` lands on the last track, so in Chromium the backward order is the exact reverse of the forward order. In WebKit, which skips buttons when tabbing, backward entry still lands on a sensible stop (the last track) and nothing traps focus. Update design §8.5 and `docs/flow-embed.md` (key table and Accessibility section); the T9 contract test stays green.

**Verification.** `npm test`; harness at 1280 and 390 in Chromium and WebKit (shots git-ignored).
- **Falsifier:** the old entry (backward entry straight to the last track) → a red test or harness check.
- **Disqualifier:** a source-pin test with no behavioural evidence.
- **Consumers:** as listed.

**Done.** Reviewer PASS; backward order equals reversed forward order in Chromium; WebKit leaves and re-enters without a trap.

## 5. Skip-eligible tasks

None. Every task is `full` or `checklist`.

## 6. Estimates and PR strategy

About 4,150 authored lines (3,100 code + tests, 1,060 data and docs) plus generated outputs. Above the ~400 LOC guidance, so if JC later opens PRs, use two (matching the split boundary): **PR 1** T1–T5 (data, renderer, static figures, GitHub embeds; review the data quotes first). **PR 2** T6–T10 (state, component, evidence, contract). No PR is opened in this spec (local commits only).
