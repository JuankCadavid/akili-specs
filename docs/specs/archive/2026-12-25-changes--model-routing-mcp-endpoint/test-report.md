# Test Report: Document the Live Methodology MCP Endpoint

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/model-routing-mcp-endpoint` |
| Date | 2026-12-25 |
| Status | **PASS**, no product bug |
| Tester | The Leader inline (Lite, one suite), on Opus; the Implementer ran on Sonnet (author ≠ tester) |

## 2. Summary

| Run | Result |
|---|---|
| Full suite, Node 22 on macOS, three shards at the same time | 3421 of 3421 pass, 0 skipped (baseline 3412) |
| `test/mcp-endpoint-docs.test.js` | 9 of 9: 6 from the Implementer, 3 added here |
| Live comparison with production | 18 of 18 checks |

## 3. Unit tests

The three added tests cover the "not planned" clause, the status, caching, authentication and error facts, and the unchanged entries with no secret. Seven mutations in a scratch copy each turned one red. No frontend, integration or E2E suite applies.

## 4. Coverage & Traceability

| Requirement | Clause | Evidence | Result |
|---|---|---|---|
| FR-1 | URL, server, transport, protocol versions, HTTP behavior, tools, resource | "states every FR-1 fact", "status codes, caching, authentication"; live checks | PASS |
| FR-1 | Connection example equals the example entry | "the documented JSON is the example entry"; Claude Code connected (P-9) | PASS |
| FR-1 | BUT not planned, not used by `akili routing` | "never presents the endpoint as planned"; "states every FR-1 fact" | PASS |
| FR-2 | Hosted row | "the hosted row says the registry is live" | PASS |
| FR-2 | Rules and *Consumer duties* unchanged | Comparison with `166f4fe`; `test/model-routing-contract.test.js` | PASS |
| FR-3 | Exact entry; others unchanged; no secret | "carries exactly", "existing example entries are unchanged" | PASS |
| FR-3 | The note and `docs/cli.md` | "name akili-methodology" | PASS |
| FR-4 | Entry recorded; released sections unchanged | "the CHANGELOG records"; comparison with `166f4fe` | PASS |
| NFR-1 | English, plain structure | Read by the Reviewer | PASS |

## 5. Remediation

None.

## 6. Accepted Gaps

The suite makes no network request, so it cannot see the endpoint change after 2026-12-25. The section carries that date.
