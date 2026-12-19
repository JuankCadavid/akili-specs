# Proposal: Interactive, Grouped AKILI Flow Diagram

> **Answer first.** Replace the hand-edited Archify export with **one JSON data model** (`nodes`, `edges`, `groups`, three zoom levels). Everything else is generated from it. A zero-dependency **renderer module** turns the data into SVG. In Node it writes the static figure, the animated figure and a Mermaid fallback for GitHub. In a browser it powers a framework-free **`<akili-flow>` web component**: animated flow along the edges, three levels of grouping, hover and focus highlighting, keyboard access and a pause control. The AKILI website can import that component later through a documented embed contract (`docs/flow-embed.md`). New tests tie the data to `.claude/commands/`, so the figure cannot drift from the commands again. **Release class: minor** (new shipped asset and contract, no CLI change). Proposal only: nothing is specified or built until JC approves.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-flow-interactive` |
| Type | Change |
| Deliverable | software (a documentation figure plus an embeddable web component) |
| Stack (detected) | Node.js (`package.json`) → no packaged skill (no framework key in `dependencies` or `devDependencies`) |
| Approval Mode | gated |
| Requirement source | JC's brief, relayed in session 2026-12-03 (no Jira ticket) |
| Visual source | None supplied. The design direction is written in §11.2 for approval in place of a mockup. A self-contained HTML sketch can be produced at `/akili-specify` (§12, Q-1) |
| Branch / base | `feat/akili-flow-diagram` at `2fcfd76` (v2.48.0 release merge; includes `/akili-finops`) |
| Constraints (JC standing rules) | Local commits only: no push, PR, tag, release or publish. Do not touch the website or `~/.claude`. Grep every diff for customer names and 12-digit numbers before committing |
| Depends on | none |
| Parallel-safe | yes (touches figure assets, docs and tests only; no `bin/` code) |
| Brief correction | The brief names `dotfiles/commands`. That folder does not exist. The command source is `.claude/commands/` (15 files, listed as run: `ls .claude/commands`) |

## 2. Intent

The lifecycle figure should show the AKILI that exists today: every command, every route between commands, and the tracks they form. It should be readable at three depths: tracks, commands, and the steps inside a command. It should move in a way that explains the flow rather than decorates it. And it must work in two places from one source: the GitHub README and docs, where no script runs, and the AKILI website, where it can be interactive.

## 3. Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| P-1 | The figure is a hand-edited Archify export (148,563 B) with 16 nodes and 11 edges: e1–e8 for the loop, s1/s2 for Bug Track, g1 for growth | `grep -o 'data-edge-id=…' assets/akili-flow.svg` → e1–e8, g1, s1, s2; `wc -c assets/*` |
| P-2 | Routes the commands describe are not drawn. Command files cross-reference each other along routes the figure lacks: quick → propose/specify (escalation), propose → quick (trivial route), audit → propose/quick/constitution (remediation), validate → specify (FAIL), test → execute (product bug), execute → propose/specify (Pivot), archive → audit, resume → every loop phase, review → security | `grep -o '/akili-[a-z]*' .claude/commands/<cmd>.md \| sort \| uniq -c` per command, run 2026-12-03. Which of these are real flow edges and which are only mentions: `UNVERIFIED — confirm at source before relying on it` (owner: `/akili-specify` Premise Ledger) |
| P-3 | `/akili-finops`, `/akili-resume`, `/akili-audit` and `/akili-quick` are drawn without any edge. The platform layer (skills, model routing, `akili-panel`, CI review) does not appear at all | node and edge lists above; `docs/overview.md` §*How AKILI works under the hood* |
| P-4 | There is no grouping beyond three lanes ("01 / Once per project", "02 / Per-spec loop", "03 / Anytime"), and no way to see what a command does inside (gates, artifacts, skills) | `test/flow-figure-contract.test.js` FR-1 BUT asserts exactly these three lanes |
| P-5 | The only check against drift is that each command name is drawn as text. Nothing checks edges, groups or levels | `test/flow-figure.test.js` first test |
| P-6 | Each new command means hand-editing an Archify SVG and rerunning `scripts/animate-flow.js` | `scripts/animate-flow.js` header comment; archive `2026-10-27-changes--flow-diagram-animated/proposal.md` R-5 |
| P-7 | Archify's colors come from its generic `classic` preset, unrelated to the AKILI brand (fox mark: `#0F172A`, `#38BDF8`, `#F59E0B`) | `data-preset="classic"` in the SVG root; `grep fill= assets/jc-fox-mark.svg` |

## 4. Proposed Outcome

- A reader on GitHub sees an updated, animated figure. It shows all 15 commands plus Kaizen, every confirmed route, track colors and a legend. Readers with reduced motion get a static PNG, and a Mermaid version renders natively in `docs/flow.md`.
- A visitor to the website (built later by another agent) sees an interactive diagram with three zoom levels, collapsible tracks, animated flow along edges, hover and focus highlighting, keyboard navigation and a pause control.
- A maintainer who adds a command edits one JSON file and runs one generator. The tests fail until the new command has a node, a group and its edges.

## 5. Scope

| In | Detail |
|---|---|
| Data model | `assets/flow/akili-flow.json` with a JSON Schema (`akili-flow.schema.json`), version field, nodes, edges, groups, levels, and per-level layout coordinates |
| Renderer | `assets/flow/akili-flow.mjs`: one pure ES module, `render(data, options) → SVG string`, with no DOM and no dependencies. It runs in Node and in browsers |
| Web component | `assets/flow/akili-flow-element.mjs`: `<akili-flow>`, a custom element with Shadow DOM, built on the renderer, plus the interaction and motion layer |
| Static outputs (generated) | `assets/akili-flow.svg` (level 1, light theme), `assets/akili-flow-animated.svg` (CSS-only motion, as today), `assets/akili-flow.png` (fallback raster), a Mermaid block in `docs/flow.md` |
| Generator | `scripts/build-flow.js` replaces or absorbs `scripts/animate-flow.js`. It is deterministic, and a staleness test regenerates and compares bytes |
| Docs | `docs/flow-embed.md`: the embed contract for the website agent. Plus updated alt text and figure lines in `docs/flow.md` and `README.md`, and a CHANGELOG `Unreleased` note |
| Tests | New tests for the data model and anti-drift (§13). Existing figure tests are updated deliberately where they pin Archify specifics |

## 6. Non-Goals

- Touching the AKILI website or any website repo. Only the contract doc and the shipped module are handed over.
- Any change to commands, skills, `bin/`, the installer or `akili-panel` behavior.
- A runtime framework dependency (React, GSAP, Mermaid runtime) in the shipped component.
- Automatic graph layout. Coordinates are authored in the data per level, the way a transit map is drawn (§11.2).
- An MP4 or GIF, publishing, a release or a push.

## 7. Affected Users, Systems, And Specs

| Area | Impact |
|---|---|
| `assets/akili-flow*.svg`, `assets/akili-flow.png` | Regenerated from data (same paths, so the README URLs hold) |
| `scripts/animate-flow.js` | Absorbed into `scripts/build-flow.js`, or kept as its CSS-overlay stage (decided at design) |
| `README.md` (`<picture>` at line 55), `docs/flow.md` (figure line 7) | New alt text; Mermaid fallback added to `docs/flow.md` |
| Tests pinning the current figure | `flow-figure.test.js`, `flow-figure-contract.test.js`, `flow-figure-animated*.test.js`, `docs-overview*.test.js`, `growth-track.test.js`. They assert the three lane labels, Archify `data-node-*` attributes and alt-text sentences |
| Hand-written catalogs | `.claude/skills/akili-panel/hooks/flow.mjs` (`PHASES`, `SKILL_CATALOG`) is a possible consumer, read-only here (KZ-changes--archify-diagrams-2) |
| `package.json` `files` | `assets` already ships, so the new `assets/flow/` ships in the npm package (`grep '"files"' -A15 package.json`) |
| `.gitattributes` | Every byte-compared generated asset gets a `-text` line (AGENTS.md rule) |
| Prior specs | archived `changes--flow-diagram-review`, `changes--flow-diagram-animated`, `changes--growth-angles` (their requirements become the baseline to keep or deliberately supersede) |

## 8. Visual Reference

- Source: None. The direction is written out in §11.2. An optional self-contained HTML sketch can be made at specify (Q-1).
- Location: would be `docs/specs/changes/akili-flow-interactive/mockup/` if made.
- Notes: Impeccable leads the direction and the closing `polish` pass at execute (`impeccable-bridge`). `gsap-animation` was considered and not used for the runtime (§10). `frontend-design` is the fallback if no Impeccable skill is found.

## 9. Requirement Delta Preview

### ADDED Requirements

- One data model is the single source of truth for every flow figure. Each `/akili-*` file in `.claude/commands/` is exactly one command node. Every edge endpoint exists. Every node belongs to exactly one track group. Every level references existing nodes only.
- Edges are typed: `sequence` (loop), `feedback` (Kaizen), `bug` (Bug Track entry), `escalation` (quick → propose/specify), `remediation` (audit, validate FAIL, Pivot), `seed` (constitution ↔ growth), `resume`, `platform`. Each type has one visual treatment.
- Three levels: **L0 tracks** (collapsed groups with aggregate edges), **L1 commands** (the default and the static figure), **L2 inside a command** (HITL gates, artifacts written, skills loaded, harness roles). Every L2 item is checked against its command file or skill folder.
- An interactive web component with animated edge flow, pause/play, `prefers-reduced-motion` honored, hover or focus highlighting of a node's in and out edges, expand and collapse per track, keyboard operation, and light and dark themes through CSS custom properties.
- A documented embed contract: attributes, properties, CSS variables, events, data version, and the static fallback.
- A Mermaid rendering of L1 in `docs/flow.md`.

### MODIFIED Requirements

- The static and animated figures are generated from the data model, not hand-edited. They gain the missing routes (P-2, once confirmed), the platform layer as a thin band, and a legend.
- Lanes become track groups. The pinned label set "01 / 02 / 03" is replaced deliberately, and its tests are updated in the same task.
- The palette moves from Archify `classic` to the AKILI track palette (§11.2).

### REMOVED Requirements

- The Archify origin and its embedded preset CSS (48 unused `@keyframes` were already stripped by the animated build). Whether the embedded JetBrains Mono subset stays is decided at design (R-4).

## 10. Approach Options

| | A. Data model + hand-rolled SVG renderer + web component **(recommended)** | B. Same data model, GSAP-driven interaction | C. Mermaid as source of truth |
|---|---|---|---|
| How | A pure `render()` module shared by the Node generator and the browser element. Motion is CSS `stroke-dashoffset` plus a few SVG "pulses" on Web Animations, with nothing third-party | The JSON and the static pipeline from A, but the web component uses GSAP plus MotionPathPlugin for particles and timelines | `.mmd` is the truth. GitHub renders it natively. The website runs mermaid.js and adds interaction on top |
| GitHub | Generated SVG, animated SVG and PNG; Mermaid emitted as an extra | Same as A | Native Mermaid, but no animation in `<img>` and a weaker layout |
| Website | One ES module of about 25–35 KB (estimate), no dependencies, Shadow DOM, themable | Needs GSAP loaded, a third-party runtime and license in the contract | Needs the mermaid runtime (large); semantic zoom and collapse are fought against Mermaid's layout |
| Grouping / levels | Full control: authored per-level coordinates | Full control | Subgraphs only; no semantic zoom |
| Drift control | Data tests plus byte-staleness of every output | Same | Strong for text; no level or edge-type model |
| Risk | Most authored code; layout is hand-tuned | Adds a dependency to a framework-free package; motion gains are small for this figure | Looks generic, which the brief rules out |

## 11. Recommended Approach

**Option A.** It is the smallest safe path that meets every requirement. One renderer feeds both GitHub and the website, so they cannot disagree. The package stays dependency-free (Node built-ins only, as `scripts/animate-flow.js` is today). Motion stays CSS and Web Animations, which the browser can switch off for `prefers-reduced-motion` and pause. GSAP's strengths (complex timelines, physics) are not needed for flow along a dozen paths.

### 11.1 Grouping model

| Level | Shows | Nodes | Edges |
|---|---|---|---|
| **L0 Tracks** | The method at a glance | 7 track groups: **Foundation** (constitution), **Spec loop** (propose → archive), **Kaizen**, **Bug Track** (an entry route, not a box: drawn as a route into propose), **Operate** (resume, audit, quick), **Assurance** (security, review), **Growth** (seo, marketing), **Cost** (finops). A **Platform** band runs under all of them (skills, model routing, akili-panel, CI review) | Aggregated: one edge per track pair, weight shown by stroke width |
| **L1 Commands** (default; the static figure) | Every command and route | 15 commands + Kaizen, grouped in their tracks | Every confirmed typed edge (§9), labelled where the label carries meaning ("confirmed finding → Bug Track", "next spec starts smarter") |
| **L2 Inside a command** | What a step does | Per expanded command: HITL gates, artifacts written, skills loaded, harness roles (for example execute: Leader → Implementer → Reviewer, 3-attempt ceiling) | Internal only; the command's L1 edges stay attached to its frame |

Rules: a track expands or collapses on its own (expanded tracks show L1, collapsed show L0). Zoom crosses levels at fixed thresholds (semantic zoom), and buttons and keys do the same without a pointer. Nothing is generated by a layout engine. Each level's coordinates are authored on an 8 px grid.

### 11.2 Design direction (for approval)

**Visual language: a transit map of the method.** AKILI already speaks in tracks: the Bug Track, the growth track, the per-spec loop. The figure takes that literally:

- **Tracks are lines, commands are stations.** Lines run at 0°, 45° and 90° with 12 px rounded joints (octilinear, like a metro map). The spec loop is a closed **circle line**, and Kaizen is its return arc.
- **Stations:** command nodes are rounded rectangles. A track-colored "line tab" sits on the left edge. The command name is set in JetBrains Mono, which the current figure already embeds. A one-line sublabel uses the system UI sans. Kaizen is a filled station marker on the circle line, not a box.
- **Interchanges:** propose, where the loop, Kaizen, Bug Track, escalation and remediation all arrive, is drawn as a double-ring interchange. Readers see at once that it is the single entry point for change work.
- **Ground:** warm paper `#F7F5F0` with an ink `#14161A` and a faint 24 px dot grid (`#E4E0D6`). The dark theme uses `#0E1116`. No gradients, glass, glow or drop shadows: the generic-AI tells are out.

**Palette: one semantic color per track.** Contrast is measured against the ground (WCAG relative luminance, computed 2026-12-03). Every value is ≥ 4.4:1 in light and ≥ 7:1 in dark, so the colors work for 3:1 graphics and for large text.

| Track / edge type | Light | Ratio | Dark | Ratio |
|---|---|---|---|---|
| Spec loop (`sequence`) | `#1F5FAD` cobalt | 5.84 | `#7FB2F0` | 8.58 |
| Kaizen (`feedback`, dashed return arc) | `#93590C` ochre | 5.24 | `#E8B04B` | 9.67 |
| Bug Track (`bug`, dashed) | `#C23B22` vermilion | 4.89 | `#FF7A5C` | 7.38 |
| Operate (`escalation`, `remediation`, `resume`) | `#4B5D73` slate | 6.19 | `#A9B8CB` | 9.37 |
| Assurance (security, review) | `#7A3E9D` plum | 6.42 | `#C79BE6` | 8.34 |
| Growth (`seed`) | `#2F7D4F` forest | 4.63 | `#79C99A` | 9.58 |
| Cost (finops) | `#0F6F7C` petrol | 5.38 | `#5CC8D4` | 9.61 |
| Platform band | `#5F6673` graphite | 5.30 | `#9AA1AC` | 7.27 |

Color never carries meaning alone. Every edge type also has a line style (solid, dashed, dotted, double) and is named in the legend, so the figure works in grayscale and for color-blind readers. Brand amber appears in only one place, the Kaizen return, so the eye lands on "the next spec starts smarter".

**Motion principles**

| Principle | Value |
|---|---|
| Purpose | Motion shows direction and order. It is never ambient decoration |
| Flow on edges | Dash-offset flow at a constant **48 px/s**, so short and long edges read at the same speed. The loop runs as one relay: each edge starts when the previous one arrives, with a **90 ms** stagger |
| Easing | `linear` for travel, so nothing appears to accelerate along a line. `cubic-bezier(0.2, 0, 0, 1)` (fast out, soft land) for station highlights and expand/collapse, at **220 ms** |
| Emphasis | The Bug Track sends one vermilion pulse into propose per loop cycle. It is the only "event" motion |
| Budget | Only edges in view animate. At most one pulse at a time. The animation stops after 3 cycles in the static SVG (as today) and loops in the component until paused |
| Reduced motion | `prefers-reduced-motion: reduce` gives no flow and no pulses, with direction shown by arrowheads; expand/collapse is instant. The static SVG keeps its existing media query, and README keeps serving the PNG to these readers |
| Control | A visible pause/play button (also `Space` when the diagram has focus), an `autoplay` attribute, and an automatic pause when the diagram is off-screen (IntersectionObserver) or the tab is hidden |

**Interaction model**

| Input | Result |
|---|---|
| Hover or focus a station | Its in and out edges and neighbors highlight; everything else dims to 25 %. A tooltip shows the sublabel and the link to `docs/commands/<cmd>.md` |
| Click / `Enter` on a station | Expands to L2 inside its frame. `Esc` collapses |
| Click / `Enter` on a track label | Collapses or expands that track (L0 ↔ L1) |
| Zoom (wheel or pinch), `+` / `-` / `0` | Semantic zoom across L0, L1 and L2 at fixed thresholds; `0` resets |
| `Tab` / arrow keys | `Tab` moves through tracks in reading order. Arrow keys follow edges from the focused station, the way a train follows its line |
| Screen readers | The SVG is `role="img"` with a full description. A visually hidden, structured list mirrors the graph (tracks → commands → routes). Live-region announcements cover expand and collapse |

### 11.3 Embed contract (outline; specified in full at design, lives in `docs/flow-embed.md`)

| Surface | Contract |
|---|---|
| Load | `<script type="module" src=".../akili-flow-element.mjs">` then `<akili-flow src=".../akili-flow.json">`; or `import { render } from ".../akili-flow.mjs"` for a static SVG string (SSR) |
| Attributes | `src`, `level` (`0`\|`1`\|`2`), `theme` (`light`\|`dark`\|`auto`), `autoplay`, `expanded` (comma-separated track ids), `focus-node` |
| Properties / methods | `data` (object instead of `src`), `play()`, `pause()`, `expand(id)`, `collapse(id)`, `focusNode(id)` |
| CSS custom properties | `--akili-flow-bg`, `--akili-flow-ink`, `--akili-flow-track-<id>`, `--akili-flow-font-mono`, `--akili-flow-font-sans`, `--akili-flow-speed` |
| Events | `akili-flow:select` `{ nodeId }`, `akili-flow:expand` / `collapse` `{ groupId }`, `akili-flow:level` `{ level }`, `akili-flow:motion` `{ playing }` |
| Data | `schemaVersion` (semver). The website pins a version; breaking schema changes bump the major |
| Fallback | `<noscript>`/no-JS: the generated static SVG at the same level |

## 12. Risks, Dependencies, And Open Questions

| ID | Risk / question | Mitigation or ask |
|---|---|---|
| R-1 | **Size.** Data, renderer, component, generator, docs and tests come to about 3,300 lines by estimate. Tests run at about 3× the code (KZ-bugfix--init-ctrlc-abort-2) | Budget tripwire set at specify. If it is too large, split into a two-child family: (1) data model + generated static figures + anti-drift tests, (2) web component + embed contract. Child 2 depends on 1 |
| R-2 | **Edge truth.** The P-2 candidates come from mentions, not a verified flow | Each edge is confirmed at specify in the Premise Ledger, with the command section that routes it. Mentions that are not routes are dropped |
| R-3 | **Existing tests pin Archify specifics** (three lane labels, `data-node-kind` colour family, alt sentences, JetBrains Mono, title) | Consumer sweep at specify on member names, counts and removed phrases, plus the hand-written catalog in `akili-panel/hooks/flow.mjs` (KZ-changes--archify-diagrams-2). Each pin is kept, rewritten or retired, with a reason |
| R-4 | **Font.** The embedded JetBrains Mono subset (OFL) is about 60 KB of the SVG | Keep it in the static SVGs (GitHub `<img>` cannot load web fonts). The component takes fonts from CSS variables |
| R-5 | **PNG without dependencies.** Node built-ins cannot rasterize an SVG | Q-2 |
| R-6 | **GitHub serves `master` URLs.** The new figure appears only after dev → master, and on npm only after a release | Not a defect. Stated in the CHANGELOG note (same as the 2.37.2 precedent) |
| R-7 | **Claims in summaries go stale** (alt text, CHANGELOG counts) | Quote-check every summary clause against HEAD after each phase that adds tests (KZ-002) |
| R-8 | **Shipped files citing this spec path** | Tests and docs cite no `docs/specs/changes/akili-flow-interactive/` path (KZ-changes--archify-diagrams-1) |
| Q-1 | Do you want a self-contained HTML sketch of the direction before requirements, or is §11.2 enough to approve? | JC |
| Q-2 | PNG: regenerate with a headless browser as a maintainer step (Playwright, not a package dependency), with the test pinning only width and freshness, or drop the PNG and serve the static SVG to reduced-motion readers? | JC (recommend headless maintainer step) |
| Q-3 | Should the website consume the component from the npm package (`akili-specs/assets/flow/…` through a CDN) or by copying the files? | JC / website agent; the contract supports both |
| Q-4 | One spec or the two-child family from R-1? | JC (recommend one spec with a tripwire; split only if the budget trips) |

## 13. Success Criteria

- Each of the 15 `.claude/commands/akili-*.md` files is exactly one node. Every edge endpoint exists, every node is in exactly one track group, every level references existing nodes, and every L2 skill exists under `.claude/skills/`. All of this is asserted by `node --test`.
- `node scripts/build-flow.js` regenerates every output byte for byte; a staleness test fails on any hand edit.
- The static SVG has no `<script>` and no external URL (the current FR checks hold). The animated SVG still respects `prefers-reduced-motion`.
- The component works with only `<script type="module">`. Keyboard-only use covers expand, collapse, zoom, pause and edge-following. Reduced motion disables all flow.
- `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` all pass. The existing figure tests are green or were deliberately updated in the same task.
- An Impeccable `polish` pass and a design critique of the component close without P1 findings.
- `docs/flow-embed.md` is complete enough for the website agent to embed without reading the source.

## 14. Next Step

After approval:

```text
/akili-specify changes/akili-flow-interactive
```
