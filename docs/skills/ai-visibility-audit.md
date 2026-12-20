# `ai-visibility-audit`

> **Answer first.** The OpenSEO skill that audits how a brand shows up in AI answers about its market. MIT, Ben Senescu, binding `conditional`. `/akili-seo` Phase 2C loads it only when you chose it at Phase 0, on top of the OpenSEO audit. It needs the OpenSEO MCP: see the [guide](../integrations/openseo.md).

## Purpose

Audits how a brand shows up in AI answers about its market and delivers a short report on the few changes most likely to get it mentioned or cited, such as a third-party page to get onto, an owned page to improve, or an access problem to fix (the `SKILL.md` description).

## Use When

- You ask for an AI visibility audit or a GEO or AEO audit.
- You ask why AI recommends competitors instead of you, or how to show up in ChatGPT, Gemini or Google AI answers.
- `/akili-seo` Phase 2C step 2C.4, only when you also chose the AI visibility audit.

## Upstream and license

| Field | Value |
|---|---|
| Source | [every-app/open-seo](https://github.com/every-app/open-seo), plugin `openseo`, folder `skills/ai-visibility-audit` |
| License | MIT, Copyright (c) 2026 Ben Senescu |
| Pin | `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (plugin v1.0.38); the pin moves by hand, through a new AKILI spec |
| Category | *Adapted third-party with provenance*, see [governance](governance.md) |

AKILI-SPECS is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu.

## AKILI adaptations

Two, declared verbatim in `NOTICE` and `UPSTREAM.md`:

- **A2:** `license` and `metadata` lines appended to the frontmatter, including `binding: conditional`.
- **A4:** the description now starts with `Requires the OpenSEO MCP.`

## Integration point: `/akili-seo` Phase 2C

Loaded at 2C.4; otherwise that step is skipped. Full flow: [OpenSEO guide](../integrations/openseo.md).
