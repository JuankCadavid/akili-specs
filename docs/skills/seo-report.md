# `seo-report`

> **Answer first.** The OpenSEO skill that writes and saves a report as one self-contained HTML page. MIT, Ben Senescu, binding `conditional`. `/akili-seo` Phase 2C does not load it by name: `openseo-audit` saves its report through it. It needs the OpenSEO MCP: see the [guide](../integrations/openseo.md).

## Purpose

Writes and saves an OpenSEO report as one self-contained HTML page (the `SKILL.md` description).

## Use When

- A skill has finished its research, as the upstream description says.
- You ask for a report, a check-in or a summary, or name a report template.

## Upstream and license

| Field | Value |
|---|---|
| Source | [every-app/open-seo](https://github.com/every-app/open-seo), plugin `openseo`, folder `skills/seo-report` |
| License | MIT, Copyright (c) 2026 Ben Senescu |
| Pin | `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (plugin v1.0.38); the pin moves by hand, through a new AKILI spec |
| Category | *Adapted third-party with provenance*, see [governance](governance.md) |

AKILI-SPECS is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu.

## AKILI adaptations

One, declared verbatim in `NOTICE` and `UPSTREAM.md`:

- **A2:** `license` and `metadata` lines appended to the frontmatter, including `binding: conditional`.

## Integration point: `/akili-seo` Phase 2C

Reached at 2C.3, through [`openseo-audit`](openseo-audit.md), which saves its report through this skill. Full flow: [OpenSEO guide](../integrations/openseo.md).
