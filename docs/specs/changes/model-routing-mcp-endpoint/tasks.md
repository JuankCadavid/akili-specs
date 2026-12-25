# Tasks: Document the Live Methodology MCP Endpoint

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-mcp-endpoint` |
| Budget (design §7) | 1 task · ~45 authored lines · ~60 test lines · 2 review rounds |
| PR strategy | One PR into `dev`; opening it is the owner's action |
| `skip-eligible` tasks | none |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-25 |

## 2. Tasks

### T1 — Document the endpoint and add the example entry

- **Status:** [ ] · **Size:** S · **Depends on:** none
- **Requirements:** FR-1, FR-2, FR-3, FR-4 (every clause), NFR-1
- **Design:** §4, §5; DD-1, DD-2, DD-3; P-1 to P-10
- **Scope:** the five files in design §4, and no others.
- **Tests:** `test/mcp-endpoint-docs.test.js`, written first.
- **Verification:** `node --test test/mcp-endpoint-docs.test.js test/finops-docs.test.js test/finops-suite-b-gaps.test.js test/openseo-coverage.test.js test/model-routing-contract.test.js test/routing-remote-coverage.test.js`; then `npm test`, `npm run verify:cli`, `npm run export:model-routing` and its `-- --check dist/model-routing.json`, `npm run pack:dry-run`, `git diff --check`.
- **Falsifier:** change the URL in `.mcp.json.example` only: the agreement test goes red. Restore "Not yet": the hosted-row test goes red. Add a key to the entry: the exact-entry test goes red. Remove the `[Unreleased]` note: the CHANGELOG test goes red.
- **Red run:** `predicted — greenfield artifact (observed in T1)`; quote the observed red in `execution.md`.
- **Disqualifier:** a green suite does not prove that the text matches production. Compare each documented fact with a live response from the same day.
- **Consumers:** `test/finops-docs.test.js`, `test/finops-suite-b-gaps.test.js`, `test/openseo-coverage.test.js` (example file); `test/model-routing-contract.test.js`, `test/routing-remote-coverage.test.js` (contract section)
- **Review:** `checklist` — short text, but a public contract
- **Done criteria:** all verification passes with 0 failures; all four falsifiers observed red; *Consumer duties* and every released `CHANGELOG.md` section show no diff.
- **Skills:** `cognitive-doc-design`
