# Design: Document the Live Methodology MCP Endpoint

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-mcp-endpoint` |
| Depth | Lite (re-checked in §7: matches) |
| Architecturally significant | No. No code path changes |
| Stack skills | `none — project conventions` |

## 2. Executive Summary

One new `## Methodology MCP endpoint` section after *Remote registry contract*, one corrected row, one example entry, and one test that ties them together. Data model, API, backend, frontend and shared contracts: n/a, nothing is implemented here.

## 3. Premise Ledger

Premises: 10 verified, 0 `UNVERIFIED` (High 0, Low 0).
Blast-radius triggers: `consumer` (the key set of `.mcp.json.example` and the text of the contract table change).

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The endpoint is stateless MCP, `akili-methodology-mcp` 1.0.0. Its default protocol is `2025-03-26`; it echoes `2024-11-05`, `2025-06-18` and `2025-11-25` when asked | data-env | `POST` `initialize` once per version: HTTP 200, `application/json`, no session header, that `serverInfo`, the same version back; asking for `1999-01-01` returns `2025-03-26` | live, 2026-12-25 | FR-1 text (High) | — |
| P-2 | `GET` gives 405 and `OPTIONS` 204, with CORS `*` and `noindex` | data-env | `curl -D-` for each method: `allow: POST, OPTIONS`, `access-control-allow-origin: *`, `x-robots-tag: noindex` | live, 2026-12-25 | FR-1 text (Low) | — |
| P-3 | Three tools and one resource, with the parameters in FR-1 | data-env | `tools/list`: 3 tools, `recommend_model` requires `host` and `tier`; `resources/list`: 1 resource | live, 2026-12-25 | FR-1 text (High) | — |
| P-4 | Host keys are the registry's (`claude`), and an unknown host or tier is a tool error that lists the valid ones | data-env | `tools/call` with `claude-code`, and with tier `T9`: `isError: true`, `availableHosts`, `availableTiers` | live, 2026-12-25 | The example call (Low) | — |
| P-5 | The registry JSON is live and valid | data-env | `curl`: HTTP 200; `node scripts/export-model-routing.js --check <file>`: `OK … publishable, revision 1` | live, 2026-12-25 | FR-2 (High) | — |
| P-6 | A new `##` heading after *Trust* leaves the contract tests on the right section | other | `test/routing-remote-coverage.test.js` and `test/model-routing-contract.test.js` slice from `## Remote registry contract` to the next `## ` | `166f4fe` | DD-1 (Low) | — |
| P-7 | No test pins the full key set of `.mcp.json.example`; the pinned parts are the existing entries, the `//` phrases and the absence of `openseo` | consumer | `grep -n "mcp.json.example" -r test scripts bin .claude/commands .claude/skills docs/cli.md docs/commands README.md CONTRIBUTING.md`: `finops-docs`, `finops-suite-b-gaps` and `openseo-coverage` read its content; the rest check its presence or path | `166f4fe` | DD-2 (Low) | — |
| P-8 | No test or command quotes the "Not yet" row | consumer | `grep -n "Not yet\|Hosted today" -r test docs/cli.md docs/overview.md .claude/commands`: 0 hits | `166f4fe` | FR-2 scope (Low) | — || P-9 | A real client connects with an HTTP server entry | data-env | Claude Code 2.1.358 (Claude Code), throwaway `CLAUDE_CONFIG_DIR`: `claude mcp add --scope user --transport http akili-methodology <url>`, then `claude mcp list` | live, 2026-12-25 | FR-3 (High) | — |
| P-10 | `docs/cli.md` describes the example file in two places, and already calls the JSON URL live | consumer | `grep -n "mcp.json.example\|(live)" docs/cli.md` | `166f4fe` | FR-3 scope (Low) | — |

## 4. Files

| Path | Change |
|---|---|
| `docs/model-routing.md` | The new section; the `Hosted today?` row |
| `.mcp.json.example` | The entry and one sentence in `//` |
| `docs/cli.md` | The two descriptions of `.mcp.json.example`: the `/akili-seo` setup paragraph and the *Packaged Resources* row |
| `CHANGELOG.md` | `[Unreleased]` |
| `test/mcp-endpoint-docs.test.js` | New |

## 5. Section content (FR-1)

Lead sentence, facts table (URL, server, transport, methods, browser access, authentication), tools table, resource line, connection example, the relation to `akili routing`, and one sentence saying that this is not the hosted AKILI MCP service that `README.md` lists as not live yet. It points to *Consumer duties* and *Trust* by name and repeats neither.

## 6. Design Decisions

- **DD-1: a separate section.** The contract stays about the file; the endpoint is one consumer of it. Rejected: a subsection of the contract (P-6 would hold, but the rules would read as endpoint behavior).
- **DD-2: the documented JSON and the example entry are the same object,** and the test compares them, so they cannot drift apart.
- **DD-3: no live request in the test suite.** The suite must pass offline; the section carries a last-verified date.
- **DD-4: the release class is minor or patch at the owner's choice.** Nothing here releases.

No decision reverts shipped behavior, so there is no reversion challenge.

## 7. Budget

1 task · ~45 authored lines of documentation and configuration · ~60 test lines · 2 review rounds.
