# Embedding the AKILI flow diagram

`<akili-flow>` is a dependency-free web component that draws the AKILI flow (tracks, stations, routes) and lets a reader zoom, move by keyboard and open a station's panel. Load one module, point it at the data file, done. This page is the contract an embedding site codes against. Names below are checked against the component source by `test/flow-embed-contract.test.js`.

## Quick path

1. Load the module (it registers the element):

   ```html
   <script type="module" src="/vendor/akili-flow/akili-flow-element.mjs"></script>
   ```

2. Place the element and point `src` at the data file:

   ```html
   <akili-flow src="/vendor/akili-flow/akili-flow.json" autoplay>
     <noscript><img src="/vendor/akili-flow/akili-flow.svg" alt="AKILI flow diagram"></noscript>
   </akili-flow>
   ```

3. Expect the full map at level 1, motion playing (it was asked for with `autoplay`; not when the reader has reduced motion set), and every station reachable by keyboard.

The `/vendor/akili-flow/` folder holds the four module and data files plus a copy of `assets/akili-flow.svg` for the `<noscript>` image.

## Load

| Way | Path |
|---|---|
| npm | `akili-specs/assets/flow/akili-flow-element.mjs`, `akili-flow.mjs`, `akili-flow-state.mjs` and the data `akili-flow.json` |
| Copy | Copy the same four files into one folder. The element imports its two siblings by relative path, so keep them together |
| Fonts | Set `--akili-flow-font-mono` and `--akili-flow-font-sans` (below); the defaults fall back to system fonts |
| Static figure | `assets/akili-flow.svg` (the `<noscript>` image) |

`src` is fetched with `fetch`, so serve the JSON from the same origin or with CORS. To skip the fetch, set the `data` property to the parsed object.

## Attributes

Initial values are read when the data first renders; later changes are observed. The element observes exactly these.

| Attribute | Values | Effect |
|---|---|---|
| `src` | URL | Loads the data file; changing it reloads |
| `level` | `0` or anything else | `0` shows the track-only view; any other value shows the full map (level 1) |
| `theme` | `light`, `dark`, `auto` | Colour scheme; anything but `light`/`dark` follows `prefers-color-scheme` |
| `autoplay` | present or absent | Present: the reader's motion intent is "play". Observed after first render: adding it plays, removing it pauses |
| `expanded` | station id | Opens that station's panel; removing the attribute closes it |
| `focus-node` | station id | Moves keyboard focus to that station |

## Properties and methods

| Name | Kind | Effect |
|---|---|---|
| `data` | property (get/set) | The parsed data object; setting it validates and renders it. Invalid data shows an error message instead of the map |
| `play()` | method | Sets the reader's intent to play |
| `pause()` | method | Sets the reader's intent to paused |
| `expand(id)` | method | Opens the station's panel (returns to level 1 first if zoomed out) |
| `collapse(id)` | method | Closes the open panel; with an `id`, only if that station is the open one |
| `focusNode(id)` | method | Focuses the station (returns to level 1 first if zoomed out) |

## CSS custom properties

Set them on the element or any ancestor. Colours follow the theme; the light value is shown, the dark one is in the table below it.

| Property | Default | Controls |
|---|---|---|
| `--akili-flow-bg` | `#F7F5F0` | Background |
| `--akili-flow-ink` | `#14161A` | Text, lines, focus ring |
| `--akili-flow-dots` | `#E4E0D6` | Rules and key borders |
| `--akili-flow-bug` | `#C23B22` | Bug Track routes and pulse |
| `--akili-flow-dim` | `0.25` | Opacity of what is not highlighted |
| `--akili-flow-speed` | `48` | Motion speed, px per second (a bare number) |
| `--akili-flow-font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | Monospace text |
| `--akili-flow-font-sans` | `system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` | Body text |
| `--akili-flow-track-<id>` | per track, below | One track's colour |

Track ids and light defaults: `foundation` #14161A, `loop` #1F5FAD, `kaizen` #93590C, `operate` #4B5D73, `assurance` #7A3E9D, `growth` #2F7D4F, `cost` #0F6F7C, `platform` #5F6673.

Dark defaults: bg #0E1116, ink #ECE8DF, dots #1C2129, bug #FF7A5C; tracks `foundation` #ECE8DF, `loop` #7FB2F0, `kaizen` #E8B04B, `operate` #A9B8CB, `assurance` #C79BE6, `growth` #79C99A, `cost` #5CC8D4, `platform` #9AA1AC.

**Known limit:** `--akili-flow-track-foundation` has no visible effect. The foundation colour equals the ink colour, and ink wins; set `--akili-flow-ink` instead.

## Events

Each is a `CustomEvent` that bubbles and is composed, so a listener on the host or an ancestor receives it.

| Event | Payload (`detail`) | Fires when |
|---|---|---|
| `akili-flow:select` | `{ nodeId }` | Focus lands on a different station |
| `akili-flow:expand` | `{ groupId }` | A station's panel opens (`groupId` is the station id) |
| `akili-flow:collapse` | `{ groupId }` | The open panel closes |
| `akili-flow:level` | `{ level }` | The view changes between `0` and `1` |
| `akili-flow:motion` | `{ playing }` | Motion actually starts or stops (boolean) |

Space or play while a panel is open or the view is zoomed out changes only the reader's intent. No `akili-flow:motion` fires until motion actually starts.

## Data and `schemaVersion`

The data file's root carries `schemaVersion`, `title`, `description`, `tracks`, `nodes`, `edges` and `layout`. `schemaVersion` is a semver string (it starts at `1.0.0`). The element checks only that it is a non-empty string; it does not compare versions. Policy for the version string:

| Change | Bump |
|---|---|
| Data content only | patch |
| An additive field | minor |
| A removed or renamed field, or a changed meaning | major |

Pin the module and the data file from the same `akili-specs` release.

## Fallback

Put a static image in `<noscript>` inside the element (see the quick path). Without JavaScript the reader gets the static SVG. If the data cannot be loaded or fails validation, the element shows a one-line message in place of the map.

## Accessibility and keyboard

Inside the component the map is exposed as `role="group"`, not the static figure's `role="img"`, so the stations stay reachable. Each station is a `role="button"` with a label, `aria-expanded` and `aria-keyshortcuts`; those use the names `Plus` and `Minus` for the zoom keys. A visually hidden list mirrors the map (tracks, stations, routes), and a polite live region announces panel and motion changes. A keyboard hint line sits under the map. Tab order is the tracks, then the motion button; Shift+Tab is its exact reverse, so entering from below stops on the motion button before the last track (WebKit skips buttons and lands on the last track).

| Key | Does |
|---|---|
| `Tab` | Next track; past the last track it moves to the motion button, then leaves the component (WebKit skips the button). Entering from before the component lands on the first track |
| `Shift+Tab` | Previous track; entering backward from after the component lands on the motion button first, then on the last track, so the tracks can be walked backward (WebKit skips buttons: there it lands on the last track). From the motion button it returns to the last track |
| `ArrowUp` / `ArrowDown` | Previous / next station in the focused track (Down on a track enters its first station) |
| `ArrowRight` / `ArrowLeft` | Follow routes out of / into the anchor station, one target per press, rotating in place and wrapping |
| `Shift+Enter` | Step on: make the rotated-to station the new anchor. A convenience only: every station is reachable without it, through Up and Down |
| `Enter` | Open the focused station's panel; on a track, toggle the track-only view |
| `Escape` | Close the panel |
| `+` / `-` | Zoom in / out by a factor of 1.25 (range 0.25 to 4) |
| `0` | Reset zoom to 1 |
| `Space` | Toggle motion |

Ctrl with the wheel (a pinch) zooms the same way; a plain wheel scrolls the page. Keys combined with Alt, Ctrl or Meta are left to the browser.

## Zoom and levels

Below 0.75x the diagram shows the track-only view (level 0); at 0.75x and above, the full map (level 1). Opening a panel never changes the level reported by `akili-flow:level`: the panel is drawn at an internal level 2.

## Panel

A panel opens in a band of its own below the map and never overlaps it. The open station is ringed and a pointer mark on the band's top rule sits under it. The panel fades in over 220 ms and fades out on close; switching panels cross-fades over the same 220 ms. Under reduced motion there is no fade.

## Narrow viewports

The drawing keeps a 900 px minimum width and the stage scrolls sideways inside the component, so the page itself never overflows and text stays legible. Opening a panel scrolls it into view.

## Motion

Motion is a dash travelling each route at `--akili-flow-speed`. It runs only while the reader wants it and nothing forbids it. It pauses by itself in these cases, and the motion button names the reason:

| Reason | Button text |
|---|---|
| Reduced motion is set (wins over everything; the button is disabled) | Motion off (reduced motion) |
| The reader paused | Play motion |
| Zoomed out below 0.75x | Paused while zoomed out |
| A panel is open | Paused while a panel is open |
| Off screen or tab hidden | Will play when visible |

When the reason goes away, motion resumes unless the reader paused it. `akili-flow:motion` fires on each real start and stop.
