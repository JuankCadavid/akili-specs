# Design Tools: Stitch, Claude Design, OpenDesign

Use the tool the user or the brief names. When none is named, the Impeccable skill source decides what comes first (see *Selection rule*). This file is the one home of that choice; other files point here.

## Selection rule

First match wins.

| # | Situation | Tool |
|---|---|---|
| 1 | The user or the brief names a tool | Use that tool. When it is unavailable, say so and offer its setup or the next option in the order (the HTML mockup after the last tool). Never switch tools silently |
| 2 | Impeccable skill source `vendored` or `user-installed` | Offer the direction picker first. Stitch and OpenDesign on request, Claude Design when the user names it |
| 3 | Skill source `missing` | Offer the three in this order: `stitch-design` (recommended default), Claude Design (fallback), `open-design` (third peer alternative). With no preference, use the first available one |

When no tool is available, sketch a self-contained HTML mockup under `docs/specs/<spec-path>/mockup/`.

When the user declines, the proposal records "no visual reference". A mockup is never mandatory.

This rule does not change the direction picker, its image-credit question, any matrix lead cell or the environment classification ladder (`design-routing.md`).

### Material that must stay local

This applies to rows 2 and 3, when the user says the material is confidential or must stay local, and no tool is named.

- Among the three design tools, recommend OpenDesign first.
- Say that the model provider still sees the prompts, and that OpenDesign's telemetry can carry them until sharing is turned off (the `open-design` workflow asks for this before it starts), then let the user choose.
- In row 2 the direction picker is still offered first, with OpenDesign named beside it as the local-first mockup tool. The picker's comp-led path uses image generation, so the material reaches the image provider; code-led does not use it.
- Never send this material to a hosted design tool because of the default order.
- When OpenDesign is unavailable, say so and offer its setup or the self-contained HTML mockup. Use a hosted tool only when the user explicitly chooses it; row 3's "first available" default does not apply.

## OpenDesign with Impeccable

They are complementary, not mutually exclusive. OpenDesign makes the navigable prototype, its design system (`DESIGN.md`, `tokens.css`) and the live preview before implementation. Impeccable adds an audit and fine-polish layer on the prototype HTML and on the real application frontend. This does not change the *Selection rule* or its order. Details: `open-design` → *Work with Impeccable*.

## Comparison

| | Stitch (`stitch-design`) | Claude Design (`claude-design`) | OpenDesign (`open-design`) |
|---|---|---|---|
| Best at | High-fidelity screens with HTML and screenshots; a `.stitch/DESIGN.md` source of truth | The fallback when Stitch MCP is unavailable; mockups exported as HTML and screenshots | Local-first work, sensitive client projects, reusable `DESIGN.md` contracts, editable HTML web and mobile prototypes, HTML decks, motion sketches |
| Where it runs | Hosted service | Hosted service | On the user's machine: desktop app or daemon |
| What leaves the machine | Prompts and design input go to the service | Prompts and design input go to the service | Projects stay on the machine; the model provider still sees the prompts. OpenDesign's telemetry is on by default and can carry prompts and responses: `open-design` → *Privacy and safety* |
| How to reach it | `stitch-design` skill and Stitch MCP | MCP server `claude-design`; setup in `/akili-propose` → *Mockup Fallback* | `open-design` skill and the OpenDesign MCP server |
| Output saved in | `docs/specs/<spec-path>/mockup/` (or `.stitch/designs`) | `docs/specs/<spec-path>/mockup/` | `docs/specs/<spec-path>/mockup/opendesign/` |

## Attribution

Original AKILI-SPECS reference by Juan Carlos Cadavid — jcadavid.com (MIT). Stitch, Claude Design and OpenDesign are independent products of their owners; this file contains none of their text.
