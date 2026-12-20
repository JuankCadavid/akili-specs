# `openseo-audit`

> **Answer first.** The upstream OpenSEO `seo-audit` skill, renamed so it never collides with AKILI's core [`seo-audit`](seo-audit.md). MIT, Ben Senescu, binding `conditional`. `/akili-seo` Phase 2C loads it by this name. It needs the OpenSEO MCP: see the [guide](../integrations/openseo.md).

## Purpose

Audits a website, investigates its real search opportunities, and delivers a short data-backed report on the few changes most likely to grow organic traffic that converts (the `SKILL.md` description, after AKILI's prefix).

## Use When

- `/akili-seo` Phase 2C step 2C.3, after you consented to the OpenSEO audit.
- You run it yourself against a connected OpenSEO MCP.
- Never in `/akili-seo` Phases 1 to 2B, and never as a stand-in for core `seo-audit`.

## Upstream and license

| Field | Value |
|---|---|
| Source | [every-app/open-seo](https://github.com/every-app/open-seo), plugin `openseo`, folder `skills/seo-audit` |
| License | MIT, Copyright (c) 2026 Ben Senescu |
| Pin | `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (plugin v1.0.38); the pin moves by hand, through a new AKILI spec |
| Category | *Adapted third-party with provenance*, see [governance](governance.md) |

AKILI-SPECS is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu.

## AKILI adaptations

Three, declared verbatim in `NOTICE` and `UPSTREAM.md`:

- **A1:** `name: seo-audit` becomes `name: openseo-audit`. The `skill: "seo-audit"` save tag and the upstream docs URL are kept, because they identify the upstream skill to the OpenSEO service.
- **A2:** `license` and `metadata` lines appended to the frontmatter, including `binding: conditional`.
- **A4:** the description now starts with `Requires the OpenSEO MCP.`

## Integration point: `/akili-seo` Phase 2C

Loaded at 2C.3; it saves its report through [`seo-report`](seo-report.md). Full flow: [OpenSEO guide](../integrations/openseo.md).
