# Requirements: Document the Live Methodology MCP Endpoint

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-mcp-endpoint` |
| Depth | Lite |
| Type | Change |
| Deliverable | software (documentation and example configuration) |
| AI Agent | no |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-25)`, mandate quoted in `proposal.md` |
| Baseline | `npm test` at `166f4fe`: 3412 tests, 3412 pass |
| Format source | No `docs/specs/general-setup/` here; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-25 |

## 2. Executive Summary

A reader can connect an MCP client to `https://akili.com.co/methodology/mcp` and knows exactly what it serves. Nothing else in the methodology changes.

## 3. Glossary

| Term | Meaning |
|---|---|
| Endpoint | The read-only MCP server `akili-methodology-mcp` at the URL above |
| Registry JSON | `https://akili.com.co/methodology/model-routing.json`, the file behind the endpoint |

## 4. System Context & Scope

Scope and non-goals: `proposal.md` §5 and §6. Stakeholders: MCP client users and registry consumers.

## 5. Functional Requirements

### FR-1: The endpoint is documented

`docs/model-routing.md` SHALL document the live endpoint in a section of its own.

- GIVEN a reader with an MCP client
- WHEN they open the section
- THEN it states the URL, the transport (stateless Streamable HTTP, JSON-RPC 2.0), the protocol versions (`2025-03-26` by default; `2024-11-05`, `2025-06-18` and `2025-11-25` when the client asks for one of them), the server name and version, and that it is read-only
- AND it states the HTTP behavior: `POST` and `OPTIONS`; `GET` gives 405 with `Allow: POST, OPTIONS`; CORS `*`; `X-Robots-Tag: noindex`
- AND it lists `get_model_routing` (`host` optional), `recommend_model` (`host` and `tier` required) and `get_registry_metadata` (no parameters) with what each returns, including `source` with `url`, `revision` and `updatedAt`
- AND it lists the resource `akili://methodology/model-routing.json` as `application/json`
- AND it gives a client connection example whose JSON is the same entry as in `.mcp.json.example`
- BUT it must NOT describe the endpoint as planned, or claim that `akili routing` uses it

### FR-2: The hosted row is true

- GIVEN the *Remote registry contract* table
- WHEN a reader checks `Hosted today?`
- THEN it says the JSON is live
- BUT it must NOT change any contract rule
- AND IT MUST leave *Consumer duties* byte-identical

### FR-3: The example file carries the endpoint

- GIVEN `.mcp.json.example`
- WHEN a user copies the `akili-methodology` entry
- THEN it is `"type": "http"` with the endpoint URL, and nothing else
- AND the `//` note names the entry, and `docs/cli.md` describes the file truthfully
- AND IT MUST stay valid JSON with every existing entry unchanged
- BUT it must NOT contain a secret, a token or an account ID

### FR-4: The change is recorded

`CHANGELOG.md` `[Unreleased]` SHALL state the endpoint documentation, the example entry and the corrected row. Released sections MUST stay unchanged.

## 6. Non-Functional Requirements

- **NFR-1:** all shipped text is in English and follows `cognitive-doc-design`.

## 7. Defect classes and gates

| Defect class | Gate |
|---|---|
| The section, the example file and the documented JSON disagree | `test/mcp-endpoint-docs.test.js` |
| A stale "Not yet" or a damaged contract | The same test; `test/model-routing-contract.test.js`; `git diff` of *Consumer duties* and of the released `CHANGELOG.md` sections |
| Documented behavior differs from production | No offline test. Substitute: live requests at execution, quoted in `execution.md`. Later drift is an accepted risk, dated in the text |

## 8. Requirement ID Index

FR-1, FR-2, FR-3, FR-4, NFR-1
