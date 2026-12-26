# Archive Summary: Document the Live Methodology MCP Endpoint

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/model-routing-mcp-endpoint` |
| Branch | `docs/model-routing-mcp-endpoint` (local only: not pushed, no PR) |
| Base | `166f4fe` |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-25)` |

## 2. Original Spec Path

`docs/specs/changes/model-routing-mcp-endpoint/`

## 3. Archive Date

2026-12-25

## 4. Final Status

**Delivered.** One task. Validation: PASS with 1 WARN, 0 FAIL.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | *Methodology MCP endpoint* section in `docs/model-routing.md` |
| FR-2 | The `Hosted today?` row says the registry JSON is live |
| FR-3 | `akili-methodology` entry in `.mcp.json.example`; `docs/cli.md` describes the file truthfully |
| FR-4 | `CHANGELOG.md` `[Unreleased]` |

## 6. Files Changed

`docs/model-routing.md`, `docs/cli.md`, `.mcp.json.example`, `CHANGELOG.md`, `test/mcp-endpoint-docs.test.js`.

## 7. Test Evidence

3421 of 3421 tests; 18 of 18 live checks.

## 8. Validation Summary

PASS. W-1 (possible later drift from production) is accepted.

## 9. Accepted Warnings Or Follow-Ups

- Two wording advisories in `validation-report.md` §7.
- Push, PR into `dev` and release are the owner's actions.

## 10. Historical Notes

The brief gave `2025-03-26` as the protocol. The design review found that it is the default, and that the server also accepts three other versions; the text says both.

## 11. Diagrams

None.
