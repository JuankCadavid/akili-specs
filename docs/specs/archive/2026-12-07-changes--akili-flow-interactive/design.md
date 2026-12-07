# Design: interactive, grouped AKILI flow diagram

> **Answer first.** The design has five layers: data → pure renderer → (Node generator | browser component) → outputs. `assets/flow/akili-flow.json` holds 8 tracks, 21 nodes (15 commands, Kaizen, 5 platform) and 24 typed edges. Each edge carries one or more evidence quotes from the text that proves it (25 quotes, all resolved at `9e935c8`). Layout coordinates are authored per level on an 8 px grid, transit-map style. `akili-flow.mjs` turns data into an SVG string or Mermaid text and touches no DOM. `scripts/build-flow.js` writes the static SVG, the animated SVG (CSS overlay, ported from `animate-flow.js`) and the Mermaid block. A pure state module (`akili-flow-state.mjs`) owns the interaction rules. The `<akili-flow>` element is a thin Shadow-DOM shell over the state module and the renderer, with CSS and Web Animations motion. The PNG is a hand step with a SHA sidecar. **Budget: 10 tasks · ~4,150 authored lines (~1,650 code, ~1,450 tests, ~1,060 data/docs) · ~22 review rounds. Tripwire in §9.**

> **Amendment A-1 (APPROVED by JC 2026-12-06; T2 HALT, option 2).** Two layout rules change. (1) The legend leaves the diagram canvas and gets its own **legend band** below it (DD-13). (2) An expanded command is drawn as an **overlay panel** on top of the unchanged L1 layout, not as 16 hand-laid L2 views (DD-14). `layout["2"]` is removed from the data model, so L2 has no authored coordinates: the panel is placed by a rule in the renderer. Sections changed: §4, §6, §8.2, §8.3, §9, §10 (DD-13, DD-14), §12 (P-12), §13.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-flow-interactive` |
| Depth | Standard (checked in §9) |
| Approval Mode | gated |
| Inputs | `proposal.md` (§11.2 approved), `requirements.md`, repository at `9e935c8` |
| Skills | `diagram-design` (figure conventions, Mermaid fallback), `impeccable-bridge` → `impeccable` (direction already approved; critique and `polish` at T8), `cognitive-doc-design` (embed contract), `tdd` (renderer, state module). `gsap-animation`: not loaded. The motion is CSS/WAAPI (*Motion* route), and the project does not use GSAP |
| Stack | `none — project conventions` (Node.js `package.json`, no framework key; `software-architect` → `stack-detection.md`) |
| Design route | ENV-1 (impeccable vendored at `.claude/skills/impeccable`; no `docs/ux-ui/design.md`, no token layer or component library in the repo → *Environment classification* row 4). Page mode **Experience** (the interaction is the content) → polish `full`. Motion `animate → CSS/WAAPI`. Platform `mwg, pin default` |
| Status | Approved 2026-12-06 (JC, option 2 Continue, at `25c1b73`). judgment-day not run (offered at the gate) |
| Amendment A-1 | **APPROVED 2026-12-06 (JC: legend band below the drawing; ~~panel in the corner farthest from the command~~ panel in its own band below the map, above the legend (amended by owner decision 2026-12-06, JC: "Pon el panel en su propia franja debajo del mapa, encima de la leyenda"); dim all except the command, its edges and its neighbours; "Apruebo el cambio de diseño y el último intento de la T2, con la tabla de fuentes recortada a latin").** Raised by the T2 HALT (three Reviewer FAILs, all rendered-legibility defects in the per-expansion L2 layouts and the in-canvas legend). JC chose option 2: "cambia el diseño con la leyenda aparte y el panel superpuesto, conserva el código de la T2 y haz un último intento". JC's three widget answers took the recommended option each |

## 2. Architecture Overview

```mermaid
flowchart LR
  J["assets/flow/akili-flow.json<br/>+ akili-flow-schema.json"] --> R["assets/flow/akili-flow.mjs<br/>render() · toMermaid() · pure"]
  R --> G["scripts/build-flow.js<br/>(not shipped)"]
  G --> S["assets/akili-flow.svg"]
  G --> A["assets/akili-flow-animated.svg"]
  G --> M["docs/flow.md Mermaid block"]
  S --> P["scripts/render-flow-png.js<br/>(hand step, release time)"] --> PNG["assets/akili-flow.png<br/>+ assets/flow/akili-flow.png.json"]
  J --> E["assets/flow/akili-flow-element.mjs<br/>&lt;akili-flow&gt;"]
  R --> E
  ST["assets/flow/akili-flow-state.mjs<br/>pure reducer"] --> E
  E -. contract .-> D["docs/flow-embed.md → website agent"]
```

## 3. Extended Directory Structure

| Path | Status | Shipped (npm) |
|---|---|---|
| `assets/flow/akili-flow.json` | new | yes |
| `assets/flow/akili-flow-schema.json` | new | yes |
| `assets/flow/akili-flow.mjs` | new: renderer | yes |
| `assets/flow/akili-flow-state.mjs` | new: interaction reducer | yes |
| `assets/flow/akili-flow-element.mjs` | new: web component | yes |
| `assets/flow/akili-flow-fonts.css` | new: the JetBrains Mono latin WOFF2 subset with the OFL notice, extracted once from the current SVG | yes |
| `assets/flow/demo.html` | new: a minimal embed example (also the T8 harness page) | yes |
| `assets/flow/akili-flow.png.json` | new: PNG sidecar | yes |
| `assets/akili-flow.svg`, `assets/akili-flow-animated.svg` | regenerated | yes |
| `assets/akili-flow.png` | regenerated by hand (T4) | yes |
| `scripts/build-flow.js` | new; replaces `scripts/animate-flow.js` (deleted) | no |
| `scripts/render-flow-png.js` | new: hand step | no |
| `docs/flow-embed.md` | new | yes |
| `test/flow-data.test.js`, `flow-render.test.js`, `flow-state.test.js`, `flow-embed-contract.test.js` | new | no |
| the six existing figure test files | updated deliberately (§10 DD-9) | no |

## 4. Data Model

Conceptual fields. The schema file is the normative form.

| Entity | Fields |
|---|---|
| root | `schemaVersion` (semver, starts `1.0.0`), `title`, `description` (= figure alt text), `tracks[]`, `nodes[]`, `edges[]`, `layout` |
| track | `id`, `label`, `order`, `color` (token name `track-<id>`), `level0` box |
| node | `id`, `kind` (`command`/`milestone`/`platform`), `label` (e.g. `/akili-propose`), `command` (file stem, command nodes only), `sublabel`, `track`, `doc` (reference page), `interchange` (bool), `standalone` (bool + `standaloneReason`, for a command with no route), `details[]` |
| detail (L2) | `type` (`gate`/`artifact`/`skill`/`role`), `label`, `evidence` (one `{source, quote}`) |
| edge | `id`, `from`, `to` (node id or `track:<id>`), `type`, `label` (optional), `bidirectional` (optional), `evidence[]` (≥ 1 `{source, quote}`; a bidirectional edge carries one per direction) |
| layout | per level `0`/`1` only: canvas `width`/`height`, node boxes `{x,y,w,h}`, edge waypoints (octilinear polyline points, 8 px grid), label anchors. **A-1:** no `2` key. L2 has no authored coordinates: the overlay panel's size and place come from a rule in the renderer (§8.3), computed from the L1 box of the expanded node and its `details[]` count |

Rules the tests enforce: FR-1, FR-2, FR-3 (unique ids, single track, endpoint existence, the type enum, quotes, no line numbers, no overlap, inside canvas). **A-1:** geometry rules on the data cover L0 and L1. The L2 panel and the legend band are checked on the render output (§8.3, *Legibility gate*).

## 5. Content

### 5.1 Tracks

| id | Label | Members | Color (light / dark) |
|---|---|---|---|
| `foundation` | Foundation | constitution | `#14161A` ink / `#ECE8DF` |
| `loop` | Spec loop | propose, specify, execute, test, validate, archive | `#1F5FAD` / `#7FB2F0` |
| `kaizen` | Kaizen | kaizen | `#93590C` / `#E8B04B` |
| `operate` | Operate | resume, audit, quick | `#4B5D73` / `#A9B8CB` |
| `assurance` | Assurance | security, review | `#7A3E9D` / `#C79BE6` |
| `growth` | Growth | seo, marketing | `#2F7D4F` / `#79C99A` |
| `cost` | Cost | finops | `#0F6F7C` / `#5CC8D4` |
| `platform` | Platform | skills, routing, panel, ci, harness | `#5F6673` / `#9AA1AC` |

Bug Track is an edge type (vermilion `#C23B22` / `#FF7A5C`), not a track (proposal §11.1). Foundation uses ink, so it reads as "the baseline", not as a colored track.

### 5.2 Platform nodes

`skills` (packaged skills, a band label with no edges), `routing` (`akili routing`, model tiers), `panel` (akili-panel side pane), `ci` (CI review templates), `harness` (`.agents/` personas, a band label with no edges).

### 5.3 Confirmed edges (24 drawn, 25 evidence quotes; verified by script at `9e935c8`, see P-1)

| # | From → To | Type | Source | Quote (abridged in this table; verbatim in the data) |
|---|---|---|---|---|
| 1 | constitution → propose | sequence | `docs/flow.md` | "For a new repository, stale documentation, or a major product pivot, start at `/akili-constitution`." |
| 2–5 | propose → specify, specify → execute, execute → test, test → validate | sequence | `akili-resume.md` | "- PROPOSE → `/akili-specify <spec-path>`" · "- SPECIFY → `/akili-execute …`" · "- TEST → `/akili-test …`" · "- VALIDATE → `/akili-validate …`" |
| 6 | validate → archive | sequence | `akili-validate.md` | "…whether the spec can be archived with `/akili-archive $SPEC_PATH`." |
| 7 | archive → kaizen | feedback | `akili-archive.md` | "### Step 4: Kaizen Retrospective" |
| 8 | kaizen → propose | feedback, label "next spec starts smarter" | `akili-propose.md` | "Also read `docs/specs/kaizen-log.md` if it exists — ONLY the `## Active Lessons` table" |
| 9 | security → propose | bug, label "confirmed finding → Bug Track" | `akili-security.md` | "/akili-propose bugfix/security-" |
| 10 | review → propose | bug | `akili-review.md` | "/akili-propose bugfix/review-" |
| 11 | review → security | escalation | `akili-review.md` | "the summary recommends `/akili-security <paths> --profile quick`" |
| 12 | quick → specify | escalation | `akili-quick.md` | "Small but with logic, or a real bugfix → `/akili-specify <spec-path>` in **Lite** depth." |
| 13 | quick → propose | escalation | `akili-quick.md` | "Non-trivial, risky, cross-cutting, or uncertain scope → `/akili-propose <change-name>` first." |
| 14 | propose → quick | escalation (trivial route) | `akili-propose.md` | "Recommend `/akili-quick <name>` instead of a full proposal." |
| 15 | audit → propose | remediation | `akili-audit.md` | "anything larger, or a group of related P1/P2 findings → `/akili-propose`" |
| 16 | audit → quick | remediation | `akili-audit.md` | "a small, low-risk fix → `/akili-quick`" |
| 17 | audit → constitution | remediation | `akili-audit.md` | "Run `/akili-constitution` to enhance baseline" |
| 18 | execute → specify | remediation, label "Pivot" | `akili-execute.md` | "Modify the spec's `requirements.md`, `design.md`, and/or `tasks.md` to map out the updated plan" |
| 19 | resume → `track:loop` | resume | `akili-resume.md` | "- EXECUTE → `/akili-execute <spec-path>` (continue next task)" |
| 20 | constitution ↔ marketing | seed, bidirectional, label "PRD ↔ brand voice · angles" | `akili-marketing.md` | "**PRD read.** When `docs/prd.md` exists" |
| 20b | (second evidence entry of #20: marketing → constitution) | — | `akili-constitution.md` | "**Marketing seeds (optional):**" |
| 21 | ci → review | platform | `docs/ci/README.md` | "Run `/akili-review` on every pull request" |
| 22 | routing → execute | platform | `akili-execute.md` | "if the project has tool-native AKILI agent wrappers" |
| 23 | routing → test | platform | `akili-test.md` | "if the project has a tool-native `akili-tester` agent wrapper" |
| 24 | panel → `track:loop` | platform | `.claude/skills/akili-panel/hooks/flow.mjs` | "export const PHASES = Object.freeze([…])" |

**Candidates dropped (mentions, not routes)**, each checked in the command text at `9e935c8`:

| Candidate | Why dropped |
|---|---|
| validate → specify | The only hit is the correction-closure rule that points to `/akili-specify` → *Correction Closure*. Validate fixes in place or keeps the report; it names no route back |
| test → execute | Hits cite `/akili-execute` as the producer of TDD evidence. `PRODUCT_BUG` is carried to `/akili-validate` as a FAIL (`docs/flow.md` *Handling Bugs*), not routed to execute |
| archive → audit | The hit sits inside the factual-claims sweep, which describes what audit flags. Not a route |
| resume → constitution | Resume suggests `/akili-constitution` only when `docs/specs/` does not exist, an error path rather than a route. It becomes a level-2 item of resume, not an edge |
| seo, finops (any edge) | No command routes to or from them; `akili-finops.md` names no other command. Both are `standalone: true` with a reason |

### 5.4 Level-2 items

About 4 per command (~60 in total), each a `gate`, `artifact`, `skill` or `role` with a verbatim quote from its command file (skills: the folder must exist). Examples: execute → roles Leader, Implementer, Reviewer; gate "3 rework attempts, then HALT"; artifact `execution.md`; skill `caveman`. finops → gate "Profile confirmation"; artifacts under `docs/finops/`; skill `finops`. Authored in T1 and tied to their quotes by test, so none can be invented.

## 6. API Design (module surfaces)

| Module | Surface |
|---|---|
| `akili-flow.mjs` | `render(data, { level, expanded, theme, motion: 'none'\|'css', fonts })` → SVG string (**A-1:** `expanded` is one node id; at level 2 the output is the L1 drawing plus one overlay panel, and every render adds the legend band below the canvas) · `toMermaid(data)` → Mermaid text (L1) · `validate(data)` → list of errors (used by tests and the element) · `aggregate(data)` → L0 edges with weights · `TOKENS` (theme palettes) |
| `akili-flow-state.mjs` | `initialState(data, options)` · `reduce(state, action)` → state. Actions: `hover`, `focus`, `blur`, `activate`, `escape`, `key` (Tab/arrows/+/−/0/Space), `zoom(scale)` (thresholds in §8.4), `toggleTrack`, `visibility(inView, tabVisible)`, `reducedMotion(bool)`, `play`, `pause` · `highlighted(state)` → sets of lit node/edge ids · `events(prev, next)` → events to dispatch |
| `akili-flow-element.mjs` | Custom element `akili-flow`. Attributes `src`, `level`, `theme`, `autoplay`, `expanded`, `focus-node`. Properties `data`. Methods `play()`, `pause()`, `expand(id)`, `collapse(id)`, `focusNode(id)`. Events `akili-flow:select`, `:expand`, `:collapse`, `:level`, `:motion`. CSS custom properties per proposal §11.3 |
| `scripts/build-flow.js` | `node scripts/build-flow.js` writes all generated outputs; `--check` exits 1 and names the stale file without writing |
| `scripts/render-flow-png.js` | Resolves `playwright-core` from the machine (global or `PLAYWRIGHT_CORE_PATH`), renders the static SVG at 1800 px, writes the PNG and its sidecar; exits 2 with install guidance when Playwright is not found |

## 7. Backend Module Design

n/a: no server. The generator is a build script (Node built-ins only, NFR-1).

## 8. Frontend / UX

### 8.1 Direction

Proposal §11.2, approved 2026-12-04, unchanged: a transit map of the method; octilinear lines with 12 px joints; command stations with a track-colored left tab; JetBrains Mono names with system-sans sublabels; propose as a double-ring interchange; a warm paper ground with an 8 px grid and 24 px dots; no gradients, glow or shadows.

### 8.2 Tokens

The §5.1 track colors, plus: ground `#F7F5F0` / `#0E1116`, ink `#14161A` / `#ECE8DF`, dots `#E4E0D6` / `#1C2129`, dim opacity 0.25, focus ring 2 px ink with a 2 px ground gap, bug `#C23B22` / `#FF7A5C`. Edge styles: sequence solid 2.5 px · feedback dashed 6/4 · bug dashed 2/4 with a round cap · escalation dotted 1/4 · remediation solid 1.5 px with an open arrowhead · seed dashed 8/4 · resume thin solid fan · platform 1 px hairline. Each style is unique, so color is never the only cue (legend in every render, in the legend band, §8.3).

### 8.3 Layout per level (authored)

| Level | Canvas | Composition |
|---|---|---|
| L1 | 1120 × 760 | The circle line (loop) sits center-left, with propose at 12 o'clock as the interchange. Kaizen sits on the return arc between archive and propose. Foundation is top-left, feeding propose. Operate and Assurance form a column on the right, their escalation and bug lines entering propose from the right. Growth is bottom-left, under foundation, with its seed line. Cost sits alone bottom-right. The Platform band runs along the bottom with hairlines up. ~~The legend is top-right~~ **A-1:** the legend is in the legend band, outside the canvas |
| L0 | 1120 × 560 | One frame per track in the same relative positions; aggregate edges with width 1.5 + 1 px per edge, capped at 6 px |
| L2 | **A-1 (amended 2026-12-06):** the L1 canvas and the L1 geometry, unchanged, plus one panel in a band of its own below the canvas | ~~the expanded command's frame grows to 320 × 220 and pushes neighbors along authored offsets~~. The panel lists the node's items by type (role, gate, artifact, skill) with type glyphs, under the node's name. It is an opaque card on the ground color with a 1 px ink border, in the panel band (below). ~~tied to the node's L1 box by a 1 px ink leader line~~ The rest of the drawing dims to the §8.2 dim opacity, except the expanded node, its edges and its neighbors (the FR-7 highlight set) |

**Legend band (A-1, DD-13).** A strip of its own below the canvas of every level, full canvas width, separated from the canvas by a 1 px dots-color rule. The SVG `viewBox` grows by the band height; the canvas coordinates of L0 and L1 do not change. It holds the 8 edge types (sample + name, in one or two rows) and, at L2, the 4 item-type glyphs. Nothing of the diagram is drawn inside the band, and the band draws nothing inside the canvas.

**Panel band (A-1 and DD-14 as amended by the owner decision of 2026-12-06, JC: "Pon el panel en su propia franja debajo del mapa, encima de la leyenda").** One panel at a time, and only at L2. It sits in a band of its own **below the map canvas and above the legend band**, separated from the canvas by a 1 px dots-color rule; it never overlaps the map. The band has one fixed height at every L2 view (the tallest panel of the 16 plus 16 px above and below), so moving from one panel to another never changes the figure's height; the SVG `viewBox` grows by the band at L2 only, and the canvas coordinates do not change. Panel size: fixed width 320 px, height from the item count (header + one row per item). Panel x: centered under the expanded node's box, clamped so the panel stays 16 px inside the canvas width; panel y: 16 px below the band's top rule. **Link to the station (no leader line):** a line from the station to the band would cross the map, so there is none. The station is identified by the existing FR-7 highlight (the node lit, the rest dimmed) and its expanded state, drawn as its own visible ring around the open station in the focus-ring style, ≥ 3:1 against the ground in both themes, distinct from neighbours that are only lit (owner decision 2026-12-06, JC: "Dale a la estación abierta su propio anillo visible"), the panel header repeats the node's name with its track color tab, and a small filled pointer mark (8 px) on the band's top rule sits under the node's center x (clamped to the panel's span). The mark is drawn inside the band, so it covers nothing of the map. **Owner decisions 2026-12-06 (T8), now true by construction:** (a) a panel never covers the Kaizen return (JC: "Sí, escribe en el diseño que los paneles nunca tapan la flecha de Kaizen"); (b) a panel never covers the name of any station, lit or dimmed (JC: "No, el panel tampoco debe tapar nombres de estaciones atenuadas"). ~~Corner rule (four canvas corners, inset 16 px, farthest valid corner, ties TR, BR, TL, BL; distance as the box gap; leader from the node's box or the Kaizen disc), and its "at least two valid corners, no fallback" note~~: retired, because with (b) no view had a valid corner (feasibility check, execution.md).

**Legibility gate (A-1).** The rendered-legibility rules are tested on the render output, not on hand-laid data:

| Rule | Where it is checked |
|---|---|
| Kaizen return visible (≥ 24 px clear of every box outline and interior), ends into propose, its label not on its line, its arrowhead not shared with another edge's | L1 (the L2 base is the same geometry, so L1 covers it) |
| No edge label on another edge label, or on a node's name or sublabel | L1 |
| Legend band: inside its strip, below the canvas; intersects no node box, frame, edge or label | every level (L0, L1, L2 for all 16 expandable nodes) |
| Panel band (amended 2026-12-06): the panel lies wholly inside its band, below the canvas and above the legend band, so it intersects nothing of the canvas (no station, name, edge, label or Kaizen return); the band height is the same for all 16 views; every item row fully inside the panel; the pointer mark sits on the band's top rule under the expanded node's center x (clamped to the panel's span); no leader line exists | L2 for all 16 expandable nodes |

**Narrow viewports (owner decision 2026-12-06, JC: "En el celular mantén el desplazamiento lateral y lleva el panel a la vista al abrirlo").** Below 900 px of available width the drawing keeps a 900 px minimum width and the stage scrolls sideways inside the component (the page itself never overflows), so station text stays at or above the font floor. When a panel opens, the stage scrolls the panel (in its band below the map) into view (nearest edge; instant under reduced motion).

**Open and close transition (amended 2026-12-06).** Opening a panel adds the panel band, so the figure grows by the band's fixed height at once (no height animation, to keep the map still); the panel itself fades in over 220 ms (`cubic-bezier(0.2,0,0,1)`), and fades out on close before the band is removed. Switching from one panel to another keeps the band and cross-fades the panel: the outgoing and incoming panels fade at the same time over 220 ms, so no frame shows an empty band (owner decision 2026-12-06, JC: "Sí, arregla el parpadeo al cambiar de panel y la entrada con Shift+Tab"). Under reduced motion there is no fade.

### 8.4 Motion

Proposal §11.2's table is the spec. In the static animated SVG: the loop relay plus the Kaizen return plus one Bug Track pulse, 3 cycles, then rest (the existing flash-bound rules are kept). In the component: dash-offset flow on in-view edges at `--akili-flow-speed` (48 px/s; duration = path length ÷ speed), Web Animations for pulses and expand/collapse (220 ms, `cubic-bezier(0.2,0,0,1)`), paused by IntersectionObserver, `visibilitychange` and the reduced-motion media query.

**Zoom thresholds (owner decision 2026-12-06, JC: "Sí, escribe los umbrales del zoom en el diseño").** Below 0.75× the component shows the track-only view (L0); at 0.75× and above, L1. Each zoom step (`+`, `-`, wheel or pinch step) multiplies or divides the scale by 1.25, clamped to 0.25×–4×. L2 is reached only by activating a station, never by zoom. `0` resets to 1×. `toggleTrack` switches the whole diagram between L0 and L1 (the renderer's level is global, §6).

**Wheel (owner decision 2026-12-07, JC: "Escribe en el diseño §8.4 que la rueda sola desplaza la página a propósito").** A plain mouse wheel scrolls the page on purpose (no scroll hijack); zoom is `Ctrl`+wheel or a pinch.

**Motion auto-pause (owner decision 2026-12-06, JC: "pausa sola con zoom lejano y con panel abierto, avísalo en el botón y reanuda al volver al mapa").** Motion pauses by itself at the track-only view (L0, below 0.75×) and while a station panel is open (L2). It is a pause, not a hidden stop: `playing` becomes false, an `akili-flow:motion` event fires, and the button says why ("Paused while zoomed out", "Paused while a panel is open"). On return to the full map (L1, panel closed) motion resumes, unless the reader paused it themselves; the reader's own pause is kept. Reduced motion still wins over everything: no motion, whatever the level. Off-screen and hidden-tab pauses are unchanged. The embed contract (T9) documents this.

### 8.5 Accessibility

`role="img"` plus a `<desc>` on the SVG. Inside the Shadow DOM: a focusable `role="group"` per track, `role="button"` with `aria-expanded` per node, a visually hidden `<ul>` mirror, an `aria-live="polite"` region. Focus is never trapped: after the last track `Tab` reaches the motion button, then leaves the component (WebKit skips the button).

**Keyboard mapping (owner decision 2026-12-06, JC: "Opción 1: arriba y abajo recorren el carril, izquierda y derecha siguen las conexiones rotando entre todas").** `Tab` / `Shift+Tab` move between tracks in reading order, with the motion button after the last track, and leave the component past either end. Entering with `Tab` lands on the first track; entering backward with `Shift+Tab` lands on the **motion (pause) button** first, then on the **last** track, so the tracks can be walked backward from below and the backward order is the exact reverse of the forward one (owner decision 2026-12-07, JC: "Cambia Shift+Tab para que pase primero por el botón de pausa"; supersedes the 2026-12-06 entry on the last track). WebKit, which skips buttons when tabbing, lands on the last track. On a focused track or station, `Up` / `Down` move between the stations of that track (track member order), so a station with no edge (e.g. the agent-personas station) is reached this way. **Rotate in place (owner decision 2026-12-06, JC: "la derecha rota en el sitio entre todas las conexiones; Claude elige una tecla para avanzar que no choque con las demás y la deja escrita").** The station where rotation starts is the **anchor**. `Right` moves focus to the anchor's out-edge targets in data order, one per press, and wraps (A, B, C, A …); `Left` does the same over its in-edge sources. The anchor does not change while rotating. An edge end that is a whole track (`track:X`, e.g. `resume` and `panel` → the spec loop) is a target like any other: focus moves to that track. A station with no edge in that direction stays put. **Step on: `Shift+Enter`** makes the focused target the new anchor, so rotation restarts there. It was chosen because no other binding uses it (`Tab`, `Shift+Tab`, the arrows, `Enter` expand, `Space` motion, `Esc` collapse, `+` / `-` / `0` zoom), and it reads as "commit to this station" next to `Enter`. Any other move (`Up`, `Down`, `Tab`, `Shift+Tab`, pointer focus, blur) also ends the rotation: the station it lands on is the next anchor. `Enter` expands the focused station (L2 panel), `Esc` collapses, `+` / `-` / `0` zoom, `Space` toggles motion. Every one of the 21 stations is reachable from the initial state with these keys alone. **Discoverability:** the component (T7) lists every key, `Shift+Enter` included, in `aria-keyshortcuts` on the stations and in its visible keyboard hint; the embed contract (T9) documents the same list. This mapping is part of the embed contract.

## 9. Budget and Tripwire (Step 2.4)

| Task | Code | Tests | Data/docs | Review rounds |
|---|---|---|---|---|
| T1 data model | — | 300 | 750 (JSON + schema) | 2 |
| T2 renderer + Mermaid | 450 | 350 | — | 3 |
| T3 generator, static outputs, retire animate-flow, existing test updates | 180 | 250 (+ updates) | — | 3 |
| T4 PNG hand step + sidecar | 70 | 40 | 20 | 1 |
| T5 README / flow.md embeds | — | 60 | 40 | 2 |
| T6 state reducer | 220 | 300 | — | 2 |
| T7 web component + CSS + demo | 650 | 60 | — | 3 |
| T8 rendered evidence, critique, polish, HITL | 80 (fixes) | — (scratchpad harness) | 20 | 2 |
| T9 embed contract doc + contract test | — | 90 | 200 | 2 |
| T10 CHANGELOG + full verification | — | — | 30 | 2 |
| **Total** | **~1,650** | **~1,450** | **~1,060** | **22** |

The data/docs column includes JSON data and the docs, and excludes the extracted font CSS (generated bytes). The test estimate already applies the ×3 rule (KZ-bugfix--init-ctrlc-abort-2).

**Tripwire (any one trips → stop, escalate to JC, propose the two-child split):**

| Signal | Threshold |
|---|---|
| Tasks | more than 12 (2 amendments of slack) |
| Authored lines (code + tests, excluding data JSON, fonts and generated outputs) | more than **4,500** (owner decision 2026-12-06, JC: "Sube el límite total del spec a 4.500 líneas y arranca la T6"; was 3,800 = budget 3,100 + ~20 %) |
| Review rounds | more than 27 in total, or a 3rd FAIL on any one task |
| Split checkpoint | At the end of T5, if T1–T5 actuals exceed **2,700** authored code + test lines or 14 rounds (plan 11), stop before T6 and report. **Owner decision 2026-12-06 (JC):** "Sube el límite de líneas del punto de control y sigue sin dividir": limit raised from 2,050 (plan 1,700 + ~20 %) and **no split**. JC gave no number; the 2,700 figure was set by the owner-side coordinator. The round limit stays 14; the whole-spec rows above are unchanged |

The depth check: 10 tasks, ~4,150 lines, new code plus a shipped contract. That is Standard at its upper edge, matching JC's one-spec-with-tripwire decision. No change of depth.

**Amendment A-1 accounting (approved 2026-12-06).** The thresholds above are unchanged; changing them is JC's call, not the amendment's.

| Item | Value |
|---|---|
| Actuals so far | 1,698 authored code + test lines (T1 tests 547; T2 code 548, tests 603) · 5 review rounds (T1 2, T2 3) · 1 task done |
| T2 final attempt removes | ≈ 150 lines: the expansion-override code in the renderer (≈ 40), the L2 per-expansion tests in `flow-render.test.js` (gap-0, test B, the expansion loop of test A: ≈ 60), the L2 layout checks and their falsifier in `flow-data.test.js` (≈ 50). Also `layout["2"]` in the data (≈ 13 KB, not counted: data) and its schema definition |
| T2 final attempt adds | ≈ 165 lines: panel placement and drawing (≈ 70), legend band (≈ 15), panel and band legibility tests over L0, L1 and all 16 panels (≈ 80) |
| Projected after T2 | ≈ 1,715 lines (± 50) · 6 rounds |
| Post-T5 checkpoint (2,050 lines / 14 rounds) | **Lines: projected to trip.** T3–T5 plan 600 lines → ≈ 2,315. Rounds: 6 + 3 + 1 + 2 = 12, so it holds only if T3–T5 take no extra round. A trip means the already-approved response: child 1 closes at T5, T6–T9 move to child 2 |
| Whole spec (3,800 lines / 27 rounds / 12 tasks) | Lines: ≈ 2,315 + T6–T10 plan 1,400 = ≈ 3,715 at plan, but tests have run ≈ 1.75 × plan so far (T1 547 vs 300, T2 603 vs 350); at that rate ≈ 4,300, which trips. Rounds: 12 + 11 = 23, holds. Tasks: 10, holds (A-1 adds no task; it folds into T2) |
| Attempt rule for T2 | Attempts 1–3 are spent. JC authorized **one** more attempt (attempt 4) under A-1; it failed review (HALT). **A-1 addendum:** JC explicitly authorized attempt 5 ("Autorizo el intento 5 de la T2 con la regla del panel ajustada para no tapar vecinos encendidos" · "El panel debe evitar las estaciones, flechas y etiquetas encendidas"). Attempt 5 is the last: a FAIL is a HALT, and there is no attempt 6 |

## 10. Design Decisions

| DD | Decision | Why / rejected | Shaped by |
|---|---|---|---|
| DD-1 | The data model is the single source of truth; every output is generated | Two hand-kept sources drift (P-5 of the proposal). Rejected: keeping Archify as the source | proposal §10 A |
| DD-2 | Evidence quotes, not line numbers | A line pointer goes stale in the diff that adds it | KZ-005 |
| DD-3 | Authored coordinates, no layout engine | Transit-map legibility needs hand placement. Auto-layout needs a dependency. Overlap is checked by test | NFR-1 |
| DD-4 | Renderer is pure (string out) and shared by Node and browser | One code path for GitHub and the website, with byte-exact staleness | — |
| DD-5 | Interaction logic lives in a pure reducer; the element is a shell | `node:test` has no DOM, and a reducer is fully testable without jsdom (precedent: the routing keyboard-select reducer). The DOM shell is checked in a real browser at T8 | KZ-004 (enumerate every state/action pair in tests) |
| DD-6 | ESM `.mjs` modules, loaded from CommonJS tests by dynamic `import()` | Browsers need ESM. Node 18 and 22 both load it (P-7) | NFR-2 |
| DD-7 | Static SVGs embed the JetBrains Mono **latin** subset, the only `@font-face` the current SVG carries (corrected at T2, see P-5) | GitHub `<img>` cannot fetch fonts. The labels set in it are ASCII command names; anything outside latin falls back to the system stack | R-4, P-5 |
| DD-8 | **Reversion:** `scripts/animate-flow.js` is deleted and its overlay rules move into `build-flow.js`, which reads the data and not Archify hooks | *Challenge ("what does removing this break?"):* the animated-figure tests require `animate-flow.js` (hook-failure, CLI-exit, staleness tests) and `flow-figure-animated-contract` NFR-2 asserts the generator is not shipped. **Answer:** those tests are rewritten in T3 to target `build-flow.js` with equivalent clauses (staleness, overlay isolation, 3 cycles, flash bound, reduced-motion, hook failure becomes data-validation failure). Nothing outside tests imports it (`grep -rn animate-flow --include=*.js --include=*.json --include=*.md .` → `scripts/`, tests, CHANGELOG history only) | P-4 |
| DD-9 | **Reversion:** the three-lane pin ("01 / Once per project", "02 / Per-spec loop", "03 / Anytime") and the Archify `data-node-kind` colour-family pins are retired; the replacement asserts the track model | *Challenge:* what intent did they hold? FR-1 BUT of `flow-diagram-review` (no unpackaged command drawn; review beside security in one colour family with a CI cue). **Answer:** both intents are kept and rewritten against the data (no node for a non-existent command; review and security share the `assurance` track; review's sublabel keeps "CI"). Growth FR-8 (the group holds exactly seo + marketing; the constitution ↔ marketing link is dashed and labelled) is kept as is on the new track | P-3 |
| DD-10 | The PNG freshness pin is a SHA-256 sidecar, not pixels | Rasterizing is not deterministic across machines; the sidecar proves which SVG the PNG was made from | Q-2 |
| DD-11 | The Mermaid block sits between `<!-- akili-flow:mermaid:start -->` and `:end` markers in `docs/flow.md` | The generator replaces only that span; the staleness test reads only that span | — |
| DD-12 | The component ships in `assets/flow/` inside the npm package, and the contract also covers copied files | Q-3 left open for the website agent. Both work from the same files | Q-3 |
| DD-13 | **A-1 (approved).** The legend sits in its own band below the canvas at every level | At L2 the in-canvas legend covered the `resume`, `audit` and `quick` stations (T2 attempt 3 FAIL, issue 2). A band below keeps the canvas width, so the 900 px font floor (FR-4) keeps its scale; only the height grows. Rejected: a band on the right (widens the `viewBox`, shrinks text at 900 px); keeping it in the canvas and reserving a corner (every layout must then keep that corner free) | T2 HALT |
| DD-14 | **A-1 (approved), reversion of the L2 part of DD-3 and §8.3.** An expanded command is an overlay panel on the unchanged L1 drawing; `layout["2"]` is removed | *Challenge ("what does removing this break?"):* the 16 hand-laid expansions (`layout["2"].expansions`, T1) and their tests in `flow-data.test.js` and `flow-render.test.js`; FR-3's "L2 … its L1 edges stay attached to the frame". **Answer:** the expansion data and its tests are deleted in T2 with a one-line reason each; FR-3 is amended so L1 edges stay at their L1 geometry, attached to the node box, and the panel is tied by a leader. Cause: each expansion is a new layout that needs its own legibility proof, the 320 × 220 frame put every frame bottom at 4 mod 8 (off the waypoint grid, P-12), and three attempts each closed the cited views while the next probe found new ones. One computed panel has one rule to test. Rejected: an auto-layout engine (NFR-1, DD-3); keeping 16 layouts with stricter tests (attempt 3's approach). **Amended 2026-12-06 (owner decision, JC: "Pon el panel en su propia franja debajo del mapa, encima de la leyenda"):** the panel moves from a canvas corner to its own band below the canvas, with no leader line (§8.3 *Panel band*). Cause: with "no station name covered, lit or dimmed" (T8 decision b), none of the 16 views had a valid corner; free placement inside the map worked but could fail again whenever a station is added; a band never overlaps the map, so it cannot fail | T2 HALT, P-12, T8 feasibility check |

## 11. Shared Contracts or Package Extensions

`docs/flow-embed.md` (FR-8) is the only cross-repository contract. `schemaVersion` policy: patch = data content, minor = an additive field, major = a removed or renamed field or a changed meaning. Package: new files under `assets/flow/` ship automatically (P-6); `npm run pack:dry-run` confirms them in T10.

## 12. Premise Ledger

Count: 12 verified · 0 UNVERIFIED (P-10 settled at T4). P-11 added at execute (T1). P-12 added by amendment A-1 (draft).
Blast-radius triggers: `consumer` fires (the design changes the figure files, their DOM hooks, an exported script, and the lane labels pinned by tests), so P-3 and P-4 are consumer rows. `live-path` and `shared-state`: none apply — no user action dispatches through runtime code; the figure is a static asset and a self-contained new component.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The 24 edges in §5.3 are routes stated in the cited text, and each of their 25 evidence quotes occurs in its file | existence | Node script over the 25 (from, to, type, source, quote) evidence rows, whitespace-normalized `split(quote).length-1 ≥ 1` → "edges 25 missing 0" (session 2026-12-06) | `9e935c8` | Edge set changes; T1 data changes (High) | — |
| P-2 | The dropped candidates in §5.3 are mentions, not routes | existence | `grep -n "/akili-specify\|/akili-archive\|/akili-audit\|/akili-constitution" .claude/commands/akili-validate.md` → lines 37, 96, 172, 178, 206, 219 (no route back); `grep -n "/akili-execute\|/akili-validate" …/akili-test.md` → 57, 71, 72, 199; `grep -n "akili-audit" …/akili-archive.md` → 141; `grep -n "constitution\|/akili-\|trd" …/akili-finops.md` → line 18 only (usage) | `9e935c8` | Extra edges in T1 (Low) | — |
| P-3 | The figure is pinned by exactly six test files: `flow-figure.test.js`, `flow-figure-contract.test.js`, `flow-figure-animated.test.js`, `flow-figure-animated-contract.test.js`, `docs-overview.test.js`, `docs-overview-contract.test.js` | consumer | `grep -ln "akili-flow\|flow\.svg\|flow-animated" test/*.js` → those 6; member-name and removed-phrase keys: `grep -rln "akili-flow\|animate-flow\|Once per project\|Per-spec loop" test scripts bin .claude docs/*.md docs/commands docs/skills docs/ci docs/plugins README.md CHANGELOG.md .gitattributes package.json .github` → the 6 tests, `scripts/animate-flow.js`, `docs/flow.md`, `README.md`, `.gitattributes`, `CHANGELOG.md` | `9e935c8` | An unlisted pin breaks at T3/T5 (Low) | T3/T5 copy the list into `Consumers` |
| P-4 | Nothing outside `scripts/` and tests uses `animate-flow.js`; the hand-written catalog in `akili-panel/hooks/flow.mjs` lists phases and skills, not figure nodes, so it does not change | consumer | Same grep as P-3 (no `bin/`, `.claude/`, `package.json` hit for `animate-flow`); `grep -n "PHASES\|SKILL_CATALOG" .claude/skills/akili-panel/hooks/flow.mjs` → PHASES at line 14 (read as edge #24's quote, never edited) | `9e935c8` | DD-8 breaks a consumer (Low) | — |
| P-5 | The current static SVG embeds JetBrains Mono as **one** WOFF2 `@font-face` (latin, 31,340 B) under the OFL. Its comment table lists six subsets, but only latin is embedded | data-env | `grep -c "@font-face" assets/akili-flow.svg` → 1 (re-run at T2, 2026-12-06). Specify-time row read the comment table (`head -c 3000`) as six embedded subsets: **refuted at T2**, corrected in place (factual correction, single answer, Low impact) | `8a4eee2` | DD-7 ships latin only (Low) | — |
| P-6 | `package.json` `files` ships `assets` and `docs`, and excludes `scripts/` except two files | data-env | `grep -n '"files"' -A15 package.json` → `assets`, `docs`, `!docs/specs`, `scripts/gsc_verify.py`, `scripts/parse_tests.js` | `9e935c8` | DD-12 needs a `files` edit (Low) | — |
| P-7 | Node 18 and 22 load an `.mjs` module from a CommonJS `node:test` file with `await import()` | data-env | Probe `a.test.js` importing `r.mjs`: Node 18.20.8 → "# pass 1 / # fail 0"; Node 22.23.4 → same (scratchpad, 2026-12-04). CI matrix `node: [18, 22]` (`.github/workflows/ci.yml:31`) | `9e935c8` | DD-6 changes (High) | — |
| P-8 | The README figure is a `<picture>` with the animated SVG as `<img>`, the PNG for reduced motion and as the click-through, on `master` raw URLs | location | `grep -n "akili-flow" README.md` → lines 55, 57, 59 | `9e935c8` | T5 scope changes (Low) | — |
| P-9 | The impeccable skill is vendored at `.claude/skills/impeccable`, and the repo has no `docs/ux-ui/design.md` | existence | `ls -d .claude/skills/impeccable` → exists; `ls docs/ux-ui` → no such directory | `9e935c8` | The ENV class changes (Low) | — |
| P-10 | Playwright with Chromium is available on the maintainer machine for T4 and T8 (global `@playwright/cli@0.1.17`; browsers `chromium-1255`, `webkit-2327`) | other | `npm ls -g --depth=0 \| grep playwright`; `ls ~/Library/Caches/ms-playwright` (2026-12-04). **Settled at T4 (2026-12-06):** `require.resolve('playwright-core')` from the repo → MODULE_NOT_FOUND; it resolves only inside the global `@playwright/cli/node_modules/playwright-core` (1.62.0-alpha), reached by the script's global lookup or `PLAYWRIGHT_CORE_PATH`. Its default Chromium (headless shell revision 1232) is not installed (1228, 1234, 1248, 1255 are), so the hand step sets the optional `PLAYWRIGHT_CHROMIUM_PATH` to an installed headless shell | T4 | Resolved: verified with a different path than assumed (Low) | T4 (settled) |
| P-11 | `test/diagram-design.test.js` pins the npm pack file list against an Archify-artifact denylist that includes any `*.schema.json` path, so a shipped schema must not use that suffix | consumer | `grep -n "archifyArtifact" test/diagram-design.test.js` → the regex `/archify\.mjs\|renderers\/\|\.schema\.json\|brand-marks\|THIRD_PARTY/i`; found at T1 when `npm test` went red on `assets/flow/akili-flow.schema.json` (execute-time amendment 2026-12-06) | `25c1b73` | The schema file is renamed `akili-flow-schema.json` (repo convention: `review-schema.json`, `report-schema.json`); the guard stays unchanged (Low) | — |
| P-12 | With 320 × 220 L2 frames on an 8 px waypoint grid, no waypoint can end on a frame's bottom edge (frame `y` is a multiple of 8, so `y + 220` is 4 mod 8) | other | Arithmetic: 220 mod 8 = 4; found by the T2 attempt-2 Implementer re-routing the 9 tucked edges onto side outlines (execution.md, T2 attempt 2) | `8a4eee2` | Moot under DD-14: no L2 frames remain (Low) | — |

## 13. Risks

| Risk | Mitigation |
|---|---|
| L1 gets crowded at 21 nodes and 24 edges | Authored layout, a legend, platform edges as hairlines, aggregate fans for `track:` endpoints; T8 checks it rendered at 900 px (the README width) |
| Summary text goes stale (alt text, CHANGELOG counts) | Alt text equals the SVG `<desc>` by test; CHANGELOG figures quote-checked after `/akili-test` (KZ-002) |
| A requirement clause is dropped in shipping | Reviewers walk FR term by term; first briefs carry the per-token sweep (KZ-changes--gate-falsifiability-2) |
| Browser-only behavior passes unit tests but fails live | T8 is a real-browser gate with a HITL pause, not optional |
| A-1: the overlay panel hides stations a reader wants to see while it is open | ~~The panel never covers the expanded node; the covered area is dimmed context~~ **Amended 2026-12-06:** the panel sits in its own band below the map and covers nothing of it; `Esc` closes it (FR-7). T8 looks at all 16 panels rendered |
| Panel band: the figure grows taller while a panel is open, and the panel sits away from its station | The band height is fixed across all 16 views (no jump between panels); the station stays highlighted and the pointer mark sits under it; at narrow widths the stage scrolls the panel into view (§8.3). T8 checks both viewports |
| A-1: the legend band makes the static figure taller, so the README image is taller at 900 px | Width and the font floor are unchanged; T3 re-checks the size cap and T4 the PNG width (height follows) |
