# Proposal: Document the Live Methodology MCP Endpoint

**Answer first:** the read-only AKILI methodology MCP endpoint and the registry JSON behind it are live, but this repository does not document the endpoint, and the registry contract still says the JSON is not hosted. Document the endpoint in `docs/model-routing.md`, add a ready-to-copy entry to `.mcp.json.example`, and correct the stale "Not yet" row.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-mcp-endpoint` |
| Type | Change |
| Deliverable | software (documentation and example configuration) |
| Stack (detected) | Node.js CLI (`package.json`) — no packaged skill |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-25)`. Mandate: "Routine methodology gates are pre-approved: proceed through them without stopping to ask." |
| Requirement source | The owner's brief, 2026-12-25. Source questions skipped — supplied by the brief (pre-approved mode); documentation only, no visual source |
| Route | `/akili-quick` rejected: four shipped files and a test, more than 20 lines, new user documentation |
| Base | `origin/dev` @ `166f4fe` (v2.52.0) |
| Depends on | none (`changes/model-routing-remote-sync` is archived and released) |
| Parallel-safe | yes |
| Out of bounds | push, PR, merge, tag, release, publish, `akili update`, any change to the global Claude Code install or its model |

## 2. Intent

A reader with an MCP client should be able to connect to the endpoint and know what it answers, without reading its source.

## 3. Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| 1 | The contract says the JSON is not hosted | `docs/model-routing.md`, *Remote registry contract*, row `Hosted today?`: "Not yet." The URL returns HTTP 200 and passes `node scripts/export-model-routing.js --check` (run 2026-12-25) |
| 2 | No document names the MCP endpoint | `grep -rnil "methodology/mcp" . --exclude-dir=node_modules --exclude-dir=.git`: 0 hits at `166f4fe` |
| 3 | `.mcp.json.example` has only stdio servers | Its keys: `gsc`, `aws-pricing`, `billing-cost-management` |

## 4. Proposed Outcome

One section gives the URL, transport, tools, resource and connection steps. The example file carries the same entry. The hosted row is true.

## 5. Scope

- `docs/model-routing.md`: new endpoint section; the `Hosted today?` row.
- `.mcp.json.example`: `akili-methodology` entry and a sentence in the `//` note.
- `docs/cli.md`: the two places that describe `.mcp.json.example`.
- `CHANGELOG.md`, and one test that keeps the documents and the example in agreement.

## 6. Non-Goals

- No server, AWS or deploy code (`AGENTS.md`: the service lives in a separate repository).
- No change to the contract rules or to *Consumer duties*.
- No change to the `README.md` "hosted AKILI MCP service, not live yet" row: it is a different service.
- No CLI behavior change; `akili routing` keeps reading the JSON, not the MCP endpoint.

## 7. Affected Users, Systems, And Specs

MCP client users; readers of the registry contract. Existing installs see `.mcp.json.example` as `DIFFERS` until they reinstall with `--force`, as for any changed resource.

## 8. Visual Reference

- Source: None. Documentation only.

## 9. Requirement Delta Preview

- **ADDED:** documentation of the endpoint; an example entry for it.
- **MODIFIED:** the hosted row, from "Not yet" to live.
- **REMOVED:** none.

## 10. Approach Options

| Option | Trade-off |
|---|---|
| A. New `##` section beside the contract (chosen) | The contract stays byte-identical except for one row, and its tests still read the right section |
| B. A subsection inside the contract | Mixes one consumer's behavior into rules that apply to all |
| C. A page under `docs/integrations/` | A second place to keep in step; the brief names `docs/model-routing.md` |

## 11. Recommended Approach

Option A.

## 12. Risks, Dependencies, And Open Questions

- The endpoint is deployed elsewhere, so this text can go stale. The section carries a "last verified" date.
- No open questions.

## 13. Success Criteria

The three documents agree with the live endpoint, all tests pass, and *Consumer duties* is unchanged.

## 14. Next Step

`/akili-specify changes/model-routing-mcp-endpoint` (Lite). Gate: `auto-approved (pre-approved mode)`, 2026-12-25.
