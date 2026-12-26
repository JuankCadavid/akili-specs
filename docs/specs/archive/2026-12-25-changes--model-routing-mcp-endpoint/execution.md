# Execution: Document the Live Methodology MCP Endpoint

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-mcp-endpoint` |
| Leader | Claude Opus 5.6 (session model, T1) |
| Implementer / Reviewer | Sonnet / Opus, general-purpose agents that read the `.agents/` personas (no Step 8E wrappers in this repository) |
| Personas | `doctor --agents --fix --allow-branch` before the first spawn: no blocking drift |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-25)` |

## 2. Task Execution History

### T1 — Document the endpoint and add the example entry · PASS (attempt 1) · 2026-12-25

- **Files:** `docs/model-routing.md`, `.mcp.json.example`, `docs/cli.md`, `CHANGELOG.md`, `test/mcp-endpoint-docs.test.js` (new).
- **Requirements:** FR-1 to FR-4, NFR-1.
- **Red run, before the change:** 6 of 6 red on assertions, for example `docs/model-routing.md has no '## Methodology MCP endpoint' section` and `no CHANGELOG section states the endpoint URL`.
- **Falsifiers, run by the Implementer on the finished change:**

| Mutation | Red |
|---|---|
| URL changed in the example only | Entry and agreement tests: `.../mcp2` against `.../mcp` |
| "Not yet" restored | `did not match /^\| Hosted today\? \| Yes, live\./` |
| Extra key in the entry | Entry and agreement tests: `headers: {}` in the diff |
| `[Unreleased]` note removed | `no CHANGELOG section states the endpoint URL` |

- **Evidence re-run by the Leader:** `VERIFIED`. Named files 74 of 74; full suite 3418 of 3418 (baseline 3412 plus 6). `verify:cli`, `export:model-routing` and its `-- --check dist/model-routing.json`, `pack:dry-run`, `install --tool all --dry-run`, the CI layout regression script and `git diff --check`: exit 0.
- **Disqualifier (text against production):** 18 live checks pass, among them all 30 host and tier pairs of `recommend_model` against the live JSON, and the resource equal to that JSON.
- **Unchanged text:** *Consumer duties* and every released `CHANGELOG.md` section are identical to `166f4fe`.
- **Reviewer:** **PASS**. It repeated the live checks and confirmed the `DIFFERS` claim in `bin/akili.js`.
- **ADVISORY, recorded:** some stated facts (204, `no-store`, authentication, `isError`) and the "not planned" clause had no test; the older entries were checked only for presence; `recommend_model` also returns `crossHost` for `T6`; the CHANGELOG does not say that `akili update` through `npx` only prints guidance.
- **Decisions:** the documented JSON is wrapped in `mcpServers` so that it can be pasted; the test compares the entry inside it.
- **Issues:** `npm run export:model-routing -- --check` needs a file argument, so the check ran on the exported file and on the downloaded live JSON.
- **spawns:** implementer 12 calls, 94,653 tokens, ended complete; reviewer 6 calls, 92,008 tokens, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`.

## 3. Summary

1 of 1 task done, 1 review round (budget 2). About 75 authored lines of documentation and configuration against an estimate of 45, below the stop threshold (`budget note:` the connection and `curl` examples).
