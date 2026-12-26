# Judgment: Document the Live Methodology MCP Endpoint

**Result:** `fixed, not re-judged` — J-1. Two blind read-only judges (Sonnet; the author is Opus), one round, 2026-12-25, target commit `6d046a3`.

| ID | Judges | Severity | Finding | Outcome |
|---|---|---|---|---|
| J-1 | A and B | severe, confirmed | `2025-03-26` is the default protocol, not the only one: the server echoes three other versions | Fixed in FR-1 and P-1 after the author's own re-run gave the same result. A single-answer factual correction, applied without a pause |
| J-2 | A | warning | `docs/cli.md` describes the example file in a second place | Fixed: design §4, P-10 |
| J-3 | A and B | warning | No evidence that a real MCP client connects | Fixed: P-9 |
| J-4 | A and B | warning | Exact entry, CHANGELOG note and released sections had no falsifier or check | Fixed: T1 falsifiers and Done criteria |
| J-5 | B | warning | `docs/cli.md` already called the JSON live, so the proposal's first line was too broad | Fixed: proposal, P-10 |
| J-6 | B | suggestion | The documented JSON must equal the example entry, but no FR said so | Fixed: FR-1 |
| J-7 | B | suggestion | `export:model-routing` cannot fail because of this change | Kept: the brief asks for it |
| J-8 | A | suggestion | The README "not live yet" row may confuse a reader | Not changed: the brief excludes it. The new section says the two services differ |

Confirmed premises: P-1 (except the protocol) to P-8.
