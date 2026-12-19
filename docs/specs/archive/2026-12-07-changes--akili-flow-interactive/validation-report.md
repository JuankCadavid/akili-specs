# Validation Report — interactive, grouped AKILI flow diagram

> **Verdict: WARN. Ready to archive once the WARNs below are accepted or fixed.** 0 FAIL · 8 WARN · 35 PASS. All 11 tasks are `[x]` with evidence. Every build gate is green: `npm test` 2786/2786, `verify:cli`, `pack:dry-run`, `build-flow --check`, `git diff --check`, and an empty `package.json` diff. Every FR and NFR scenario has test or harness evidence. The WARNs are a design gate that cannot read PASS (the Impeccable engine was not run), one human alt-text check that JC's T8 verdict did not name, three small requirement or doc wording drifts, spec-doc bookkeeping, a CHANGELOG route list that leaves out resume, and two files that `/akili-test` wrote and nobody has committed yet.

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/akili-flow-interactive` |
| Date | 2026-12-07 |
| Branch / HEAD | `feat/akili-flow-diagram` @ `1470a1d`; uncommitted: `test-report.md`, `test/flow-interactive-gaps.test.js` |
| Auditor | T3 Auditor, Opus 5.5 (Implementers were sonnet; Reviewers and the Tester were opus in separate contexts) |
| Inputs | proposal, requirements, design, tasks, execution (Document Control, owner decisions, HITL verdicts, T8–T11, tripwire table), test-report |
| Constitutional baseline | `CLAUDE.md` → `AGENTS.md`. `docs/prd.md`, `docs/trd/trd.md` and `docs/ux-ui/` do not exist (design P-9), and neither does `docs/specs/general-setup/` |
| Model checkpoint | The session model is not the Implementer's model (sonnet), so the author ≠ auditor rule holds. The repo has no `## Model Routing` registry entry to compare against |
| Deliverable / AI Agent | software / no. No video gate and no eval gate apply |
| Owner decisions in force | 2026-12-07 (JC, verbatim): "Sí, el arco abierto de Kaizen vale como anillo propio" · "Cambia Shift+Tab para que pase primero por el botón de pausa" (T11) · "Sí, corre /akili-test y /akili-validate y para antes de /akili-archive" |

## 2. Summary

| Area | Result | Note |
|---|---|---|
| Task completion | PASS (11/11) | T11 was added with the owner's approval, so the task count is 11 against a tripwire of 12 |
| File existence | PASS | Every file in design §3 exists, `animate-flow.js` is deleted, and nothing else changed outside the spec |
| Build integrity | PASS (7/7) | Details in §5 |
| Requirement coverage | 12 PASS · 3 WARN | FR-4 (overlay wording), FR-6 (human check owed), FR-7 (plain-wheel zoom) |
| Design conformance | 4 PASS · 3 WARN | Design gate, Tab-leave wording, spec bookkeeping |
| Other | 2 WARN | CHANGELOG route list; uncommitted test files |
| **Totals** | **35 PASS · 8 WARN · 0 FAIL · 0 BLOCKED** | |

## 3. Task Completion

| Task | Status | Evidence in execution.md | Result |
|---|---|---|---|
| T1 data model | `[x]` attempt 2 | falsifiers a–f red, then green; Node 18 and 22 | PASS |
| T2 renderer | `[x]` attempt 5 (A-1 and the owner-authorized addendum) | two HALTs, each resolved by an owner decision; legibility gate tests | PASS |
| T3 generator | `[x]` attempt 2 | DD-8/DD-9 mapping; `--check` falsifier | PASS |
| T4 PNG hand step | `[x]` attempt 1 | sidecar falsifiers; P-10 settled | PASS |
| T5 GitHub embeds | `[x]` attempt 1 | baseline alt red; four surfaces byte-equal | PASS |
| T6 state reducer | `[x]` attempt 3 | state × action table; BFS reaches 21/21 | PASS |
| T7 component | `[x]` attempt 2 | auto-pause owner decision; size and import pins | PASS |
| T8 rendered evidence + HITL | `[x]` + polish | JC verbatim, checks 1–8 + direction; harness logs t8b/t8c | PASS |
| T9 embed contract | `[x]` attempt 1 | both-way contract test; three falsifier reds | PASS |
| T10 CHANGELOG + verification | `[x]` attempt 2 | quote-check FAIL fixed; count deliberately left out | PASS |
| T11 Shift+Tab via pause button | `[x]` attempt 1 | test red against the old `HEAD`; harness (13) PASS in Chromium and WebKit | PASS |

**Tripwire actuals (design §9):** ≈ 3,538 code and test lines against a limit of 4,500. Review rounds: 25 against 27. Tasks: 11 against 12. No task reached a third FAIL outside the owner-authorized T2 attempts. Nothing tripped.

## 4. File Existence

| Design §3 path | Present |
|---|---|
| `assets/flow/{akili-flow.json, akili-flow-schema.json, akili-flow.mjs, akili-flow-state.mjs, akili-flow-element.mjs, akili-flow-fonts.css, demo.html, akili-flow.png.json}` | yes (all 8) |
| `assets/akili-flow.svg`, `assets/akili-flow-animated.svg`, `assets/akili-flow.png` | regenerated |
| `scripts/build-flow.js`, `scripts/render-flow-png.js` | yes; `scripts/animate-flow.js` deleted |
| `docs/flow-embed.md`; `docs/flow.md` Mermaid markers (lines 9 and 90); `docs/release-checklist.md:24` hand step | yes |
| New tests `flow-data`, `flow-render`, `flow-state`, `flow-embed-contract` | yes |

**Result: PASS.** Three test files exist that design §3 does not list: `flow-element.test.js` (T7), `flow-png-sidecar.test.js` (T4) and `flow-interactive-gaps.test.js` (the `/akili-test` file, uncommitted, see W-8). The tasks name the first two, so this is advisory only.

## 5. Build Integrity

| Command | Result |
|---|---|
| `npm test` (Node 22) | **PASS: 2786 tests, 2786 pass, 0 fail** (about 96 s). This matches test-report.md |
| Flow subset on Node 18.20.8 (`test/flow-*.test.js test/docs-overview*.test.js`) | PASS: 176/176 (re-run independently) |
| `npm run verify:cli` | PASS: 15 commands, 39 skills, 1 plugin, 8 resources (v2.48.0) |
| `npm run pack:dry-run` | PASS: 520 files. All 8 `assets/flow/*` files are listed, and `scripts/build-flow.js` and `scripts/render-flow-png.js` are absent |
| `node scripts/build-flow.js --check` | PASS: "build-flow: up to date" |
| `git diff --check` | PASS (clean) |
| `git diff 9e935c8 -- package.json` | PASS (empty: no dependency added) |

Measured values: static SVG 77,318 B and animated SVG 80,172 B, both under the 153,600 B cap. Element module 26,281 B (cap 40 KB). Data JSON 31,010 B (cap 60 KB). The PNG is 1800 px wide, and the sidecar `svgSha256` (`9dae0ba7…`) equals the SHA-256 of the committed SVG.

## 6. Requirement Coverage

The primary evidence is test-report.md §7. I cross-checked it clause by clause against requirements.md and the test titles.

| Req | Clauses checked (THEN / AND / BUT / AND IT MUST) | Owner | Evidence | Result |
|---|---|---|---|---|
| FR-1 | one node per command file; reference page exists; no node for a missing file; fails on add/remove; integrity; in-test schema validator; three mutations red | T1 | `flow-data` tests 352–493, falsifiers a, c, d, f, unknown-key | PASS |
| FR-2 | quote found; allowed roots, no spec folder; one-character change red; no line numbers; exactly 24 edges / 25 quotes; skill folders exist | T1 | `flow-data` 372, 378, falsifiers b and roots | PASS |
| FR-3 | L0 frames and weighted aggregates; L1 everything; L2 panel band (amended), items inside, pointer mark, no line across the map; legend band at every level; no box outside its canvas or overlapping (data) | T1, T2, T8 | `flow-render` 98, 131, 137, 469, 521, 575, 616; `flow-data` 386; harness (8), (10), (11), (14) | PASS |
| FR-4 | staleness plus second-run identity; hand edit red; standalone (no script, SMIL, external refs, `@import`, `prefers-color-scheme`); role/title/desc = alt; names are whole `<text>`; ≤ 153,600 B, ≥ 5.5 / 8 px at 900 px; overlay of loop + Kaizen + one bug pulse, 3 cycles, reduced-motion `none`, flash bound | T3 | `flow-figure*` tests; harness (2) | **WARN (W-4)**: every clause is tested, but the "one aria-hidden CSS overlay" is two aria-hidden groups (`flow-figure-animated.test.js:94`) |
| FR-5 | IHDR width 1800 = sidecar; hash pin; no pixel compare; no browser in tests or CI; no dependency; checklist step | T4 | `flow-png-sidecar`; `flow-interactive-gaps` (new) | PASS |
| FR-6 | `<picture>` kept; alt names every required route; Mermaid after the figure line; BUT no sentence the new figure contradicts | T3, T5 | `flow-figure` 97–119; `docs-overview`; T5 Reviewer quote-check | **WARN (W-2)**: the BUT clause and requirements §8 "plausible but false alt text" call for a human check at the T8 HITL, and JC's verdict does not name it |
| FR-7 motion | 48 px/s, 90 ms relay, one pulse; button and Space toggle with `akili-flow:motion`; no motion under reduced motion, off-screen or on a hidden tab; no third-party runtime | T6–T8 | `flow-state` 267, 365, 395; `flow-element` 23–28; harness (5), (6); Tester probes P2, P3 | PASS |
| FR-7 grouping | 25 % dim highlight; click/Enter expands and emits `expand`; Esc collapses; track toggle; zoom by wheel, pinch, `+ - 0` emits `level` | T6–T8 | `flow-state` 134, 149, 292; harness (3); probes P4, P5 | **WARN (W-3)**: a plain wheel scrolls the page and only Ctrl+wheel zooms (`akili-flow-element.mjs:145`). `docs/flow-embed.md:129` documents this, but requirements.md:191 says "wheel" and design §8.4 does not record the deviation |
| FR-7 keyboard/SR | Tab in reading order; arrows follow edges; every action reachable; focus ≥ 3:1; hidden list; live region; no trap | T6–T8, T11 | `flow-state` 157, 204, 246; harness (3), (4), (13); probe P6; T11 falsifier | PASS |
| FR-7 themes | `light`/`dark`/`auto`; every color a custom property; no-script fallback | T7, T8 | `flow-element` 28; `flow-render` 187, 217; probes P1, P7 | PASS |
| FR-8 | doc covers load, attributes, methods, CSS, events, policy, fallback, a11y; contract both ways; no website path or URL | T9, T11 | `flow-embed-contract` 38–74 | PASS |
| NFR-1 | no dependency | all | empty `package.json` diff; `flow-data` 397 | PASS |
| NFR-2 | Node 18 and 22 | all | 2786 on Node 22; 176/176 on Node 18.20.8 (re-run) | PASS |
| NFR-3 | contrast from tokens | T2, T8 | `flow-render` 187 (independent table); focus ring 16.62:1 / 15.47:1 | PASS |
| NFR-4 | no citation of the spec folder | T10 | `flow-interactive-gaps` 59/64; my grep over assets, test, docs, README, scripts and bin found 0 hits for the full path | PASS |
| NFR-5 | `-text` lines | T3, T4 | `.gitattributes` lines 19, 20, 85; `flow-interactive-gaps` 72 | PASS |
| NFR-6 | component ≤ 40 KB, JSON ≤ 60 KB | T1, T7 | 26,281 B / 31,010 B | PASS |
| NFR-7 | leak-grep per commit | all | the Leader's commit guard (process item, not a test) | PASS |

test-report.md records no `PRODUCT_BUG` and no `FAIL`. Its accepted gaps (no real touch pinch, a simulated hidden tab, the browser harness left uncommitted on purpose under FR-5) each have a recorded substitute. I accept them, except the FR-6 human check, which became W-2.

## 7. Linting & Code Quality

The repo has no lint or type-check script. `git diff --check` and `build-flow --check` are its lint-grade gates, and both pass.

### 4R advisory sweep (`assets/flow/*.mjs`): advisory only, these drive no verdict

| Lens | Finding |
|---|---|
| Reliability | `#load` calls `(await fetch(src)).json()` without checking `res.ok` (`akili-flow-element.mjs:213`). A 404 page surfaces as a JSON parse error instead of "not found". Text is escaped (`esc`), so this is not a risk |
| Resilience | Changing `src` twice quickly starts two loads with no guard, so the slower response can overwrite the newer one (`#load`, lines 208–217). It is low-risk for a figure; a load token would fix it |
| Readability | The pure renderer and reducer modules are cleanly split, and the element listeners are removed in `disconnectedCallback` |
| Risk | Rendered text goes through `esc()` in both modules, and the element imports only its two siblings (pinned by test) |
| Traceability | Inherited test labels carry other specs' IDs. For example, `flow-figure-animated-contract.test.js:80` labels the "generator uses only built-ins" test FR-6, but in this spec that rule is NFR-1 |

### ADVISORY items carried forward from execution.md (unresolved)

| From | Item |
|---|---|
| T1 | The test cap is 61,440 B (60 KiB) against an SI 60 KB (the actual file is 31 KB, so this is moot today) · the line-number regex misses "lines 37", "L45" and a bare "L9" · two partial-proof quotes |
| T2 a5 | The module and the test share the 5.5 px/char label rule · the dim-group strip regex breaks on nested groups |
| T3 | The standalone test rejects only `http(s)` references, not relative ones · the NFR-2 "never ships the generator" pin names only `animate-flow.js` (pack:dry-run covers it) · the loop path is hard-coded in both the test and the data · two motion groups (now W-4) |
| T4 | `findPlaywright` swallows a broken-install error as "not found" · design §6 does not name `PLAYWRIGHT_CHROMIUM_PATH` |
| T6/T7 | A `play` blocked off-screen or on a hidden tab is dropped rather than kept as intent · Up at a track's first station does not end rotation · under reduced motion the first Space press stores "paused" intent, which persists · the live region does not announce the panel pause (deliberate) |
| T8 | The browser harness is not committed (FR-5 by design) · the Kaizen arc's sides cross the archive → Kaizen arrowhead (readable) |
| T9 | `=` and `_` also zoom, and the contract does not say so |
| /akili-test | `nestjs-retirement-surface.test.js` walks git-ignored folders (outside this spec) |

## 8. Design Conformance

### Design Review (impeccable-bridge)

| Item | Value |
|---|---|
| Skill source | `user-installed` (`~/.claude/skills/impeccable`; the vendored repo copy `.claude/skills/impeccable` also exists) |
| Engine | not probed and not consented in this run (none was run at T8 either) |
| Page mode | Experience (design §1). The first-visit pass applies only to Persuade and Operate screens, so it does not apply here |
| Scan matrix | Every detector row is **Unevaluated (engine not installed/consented)** at both viewports |
| Critique / audit | T8: the Implementer's critique used Impeccable guidance. P1s fixed: L0 routes across card text, and 3 px text at 390 px. P2s fixed: the finops panel over the Kaizen return, and weight labels. The remaining P3s were resolved by the panel band and the open-station ring. JC closed the T8 HITL on checks 1–8 and "the direction matches §11.2" |
| Waivers | none |
| **Design gate** | **WARN (W-1)**: with no engine, it cannot read PASS. The visual quality rests on the T8 critique and JC's verbatim verdict |

### Conformance checks

| Check | Result |
|---|---|
| Proposal alignment (scope, non-goals, success criteria §13) | PASS. Every success criterion has evidence. Nothing touches the website, the commands, the installer or release state. The polish and critique closed without P1, with the caveat recorded in W-1 |
| Owner decisions reflected in the docs (A-1, panel band, ring, cross-fade, zoom thresholds, auto-pause, keyboard mapping, Shift+Tab via the pause button) | PASS. Each decision is quoted verbatim in design §8.3–§8.5 and in `docs/flow-embed.md`, and the 2026-12-07 decisions are closed in execution.md |
| Cross-document figure check | PASS. See the table below |
| Tab-leave wording | **WARN (W-5)** |
| Spec bookkeeping | **WARN (W-6)** |

**Cross-document figure check** (each figure was re-derived from the data or the files, not copied from one document to another):

| Figure | Docs that assert it | Measured | Agrees |
|---|---|---|---|
| 8 tracks · 21 nodes (15 commands, Kaizen, 5 platform) | requirements answer, design §4/§5, tasks T1, design §8.5 "21 stations" | 8 · 21 (15/1/5); harness outline "tracks 8, nested 21" | yes |
| 16 expandable stations | design §8.3, tasks T2/T8, test-report | 16 nodes with `details[]` | yes |
| 24 edges / 25 evidence quotes | design §5.3/P-1, tasks T1, flow-data 378 | 24 / 25 (6 sequence, 2 feedback, 2 bug, 4 escalation, 4 remediation, 1 resume, 1 seed, 4 platform) | yes |
| L2 items "about 4 per command (~60)" | design §5.4 | 69 across 16 stations (≈ 4.3 each) | yes (stated as an estimate) |
| Canvas L1 1120 × 760, L0 1120 × 560; no `layout["2"]` | design §8.3, §4 | `layout` keys `0`, `1`; sizes match | yes |
| Static viewBox; L2 viewBox 1068 | execution T8 a2 | static `-16 -16 1152 848` (760 + margins + legend band); 1068 = 848 + 220 band | yes |
| 220 ms fade / cross-fade · 48 px/s · 90 ms relay · dim 0.25 · zoom 0.75 / ×1.25 / 0.25–4 | design §8.3–8.4, flow-embed.md 70, 71, 125, 133, 137 | element `MS=220`, `SPEED=48`, `RELAY=90` | yes |
| Size caps (153,600 B; 40 KB; 60 KB); animated SVG 80172 B | requirements FR-4/NFR-6, CHANGELOG Notes | 77,318 / 80,172 / 26,281 / 31,010 | yes |
| Test counts | test-report 2786 and 176; execution T11 2780 (+6 from the gaps file) | 2786 and 176 re-run | yes. The CHANGELOG has no count yet by design; the Leader adds **2786** |
| Text floor 8 px at 900 px; ring contrast | FR-4; execution T8 | harness min 8.20 px; 16.62:1 / 15.47:1 | yes |
| 1,936 text boxes per viewport | execution T8 | log: (51 + 917) × 2 themes = 1,936 | yes |
| Budget: tasks, lines, rounds | design §9, tasks DC, execution | 11 tasks · ≈ 3,538 lines · 25 rounds, all under the limits | yes (task-count wording is stale, see W-6) |

## 9. Test Evidence Summary

| Layer | Evidence |
|---|---|
| Unit / contract | 2786/2786 on Node 22. This includes the 6 new tests in the uncommitted `flow-interactive-gaps.test.js` |
| Node 18 | 176/176 for the flow subset |
| Browser (not in CI, by FR-5) | `.flow-shots/test-harness.log`: 56 PASS rows and 0 FAIL across Chromium and WebKit 26.5 at 1280 and 390; Tester probes 10/10 per engine; `t11-harness.log` check (13) PASS in both engines, with the falsifier rows red as quoted |
| Human | T8 HITL (JC, verbatim, checks 1–8 + direction); 2026-12-07 decisions on the Kaizen arc and Shift+Tab |

## 10. Agent Guide / Constitution Impact

execution.md has no `## Constitution Impact` notes, and no module was created with divergent conventions. **PASS.** One advisory for `/akili-archive`: `AGENTS.md` → *Repository Purpose* still describes the figure only as generated assets. One line naming `assets/flow/` (data, renderer, `<akili-flow>`), `node scripts/build-flow.js --check` and the PNG hand step would keep the guide current.

## 11. Remediation

| ID | Severity | Where | Finding | Remediation |
|---|---|---|---|---|
| W-1 | WARN | Design gate (§8) | The Impeccable engine was not probed or consented, so every detector row is Unevaluated and the gate cannot read PASS | Accept, since JC's T8 verdict covers the direction and checks 1–8. Or run the bridge's engine consent and detector on `assets/flow/demo.html` before archive |
| W-2 | WARN | requirements.md:168 (FR-6 BUT), requirements.md:241 (§8 alt-text row); execution.md:416–423 | The human check for "plausible but false alt text / no contradicting sentence" was assigned to the T8 HITL, and JC's verdict does not name it. The T5 Reviewer did quote-check every route | JC confirms the alt text and the surrounding README and `docs/flow.md` sentences at this validation pause, quoted verbatim into execution.md |
| W-3 | WARN | requirements.md:191 vs `assets/flow/akili-flow-element.mjs:145` | Only Ctrl+wheel (pinch) zooms, and a plain wheel scrolls the page. This is a sound choice, documented in `docs/flow-embed.md:129` but not in the spec | Record it as a deliberate deviation in design §8.4 (no scroll hijack), or amend the FR-7 wording to "Ctrl+wheel / pinch". Doc-only |
| W-4 | WARN | requirements.md:144 vs `test/flow-figure-animated.test.js:94` | FR-4 says "one aria-hidden CSS overlay", and the SVG has two aria-hidden overlay groups (T3 advisory, following the old figure's precedent) | Amend the FR-4 wording to "one aria-hidden overlay layer (two groups)", or record the acceptance. Doc-only |
| W-5 | WARN | `docs/flow-embed.md:118`; design.md:193 and :195 | These lines say "past the last track Tab leaves the component". In Chromium, Tab goes from the last track to the motion button and then out (T11 harness (13); `flow-embed.md:114` says so correctly), so the shipped contract contradicts itself | One-line fix in `flow-embed.md:118` and design §8.5: "past the last track, Tab reaches the motion button, then leaves (WebKit skips the button)". The T9 contract test is unaffected |
| W-6 | WARN | tasks.md:315; tasks.md:10–12 and §3; execution.md:9 and :14 | T11 cites "FR-4 (keyboard), NFR-2 (accessibility)" when keyboard is FR-7 and NFR-2 is the Node matrix · the header and coverage table still say 10 tasks, with no T11 row · the execution Document Control still reads "Scope of this run: T1–T5" and "checkpoint ≤ 2,050" | Correct these at `/akili-archive`, with a correction-closure grep for the superseded values |
| W-7 | WARN | CHANGELOG.md:11 (`[Unreleased]`) | The "new routes" sentence leaves out resume → spec loop, a new route that requirements §2, FR-6 and the alt text all name | When the Leader adds the final test count (**2786**), also add "resume back into the spec loop" to that sentence. Re-run the CHANGELOG tests afterwards |
| W-8 | WARN | working tree | `test-report.md` and `test/flow-interactive-gaps.test.js` (6 of the 2786 tests) are uncommitted, so `HEAD` alone runs 2780 | Commit both with the `[SPEC:changes/akili-flow-interactive]` prefix (leak-grep first) before archive |

No FAIL findings. Every WARN is a doc or bookkeeping fix, an owner acceptance, or a commit. None needs a code change.

## 12. Archive Readiness Recommendation

**Ready to archive once these are done:** commit the `/akili-test` outputs (W-8); the Leader adds the 2786 count and the resume route to the CHANGELOG (W-7); JC accepts or fixes W-1 to W-6. The fixes are doc-only, so they can go in the archive pass, with correction closure for W-5 and W-6.

```text
/akili-archive changes/akili-flow-interactive
```

The owner's instruction stands: stop before `/akili-archive`.
