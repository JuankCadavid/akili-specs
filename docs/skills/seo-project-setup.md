# `seo-project-setup`

> **Answer first.** One of four OpenSEO skills AKILI bundles (MIT, Ben Senescu), binding `conditional`. It populates the project's shared OpenSEO context and `/akili-seo` Phase 2C loads it only when no OpenSEO project matches the domain. It needs the OpenSEO MCP: see the [guide](../integrations/openseo.md).

## Purpose

Populates a project's shared OpenSEO context: site scope, goals, positioning, competitors, key pages and preferences, plus MCP checks and Search Console intake (the `SKILL.md` description).

## Use When

- `/akili-seo` Phase 2C step 2C.2 finds no OpenSEO project that matches the domain.
- You run it yourself against a connected OpenSEO MCP.

## Upstream and license

| Field | Value |
|---|---|
| Source | [every-app/open-seo](https://github.com/every-app/open-seo), plugin `openseo`, folder `skills/seo-project-setup` |
| License | MIT, Copyright (c) 2026 Ben Senescu |
| Pin | `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (plugin v1.0.38); the pin moves by hand, through a new AKILI spec |
| Category | *Adapted third-party with provenance*, see [governance](governance.md) |

AKILI-SPECS is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu.

## AKILI adaptations

Two, declared verbatim in `NOTICE` and `UPSTREAM.md`:

- **A2:** `license` and `metadata` lines appended to the frontmatter, including `binding: conditional`.
- **A3:** the first `seo-audit` on upstream line 159 now reads `openseo-audit`, the cross-reference to the renamed skill.

## Integration point: `/akili-seo` Phase 2C

Loaded at 2C.2, only when `list_projects` finds no match for the domain. Full flow: [OpenSEO guide](../integrations/openseo.md).
