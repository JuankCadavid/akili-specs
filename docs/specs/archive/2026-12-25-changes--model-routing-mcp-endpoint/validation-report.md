# Validation Report — Document the Live Methodology MCP Endpoint

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/model-routing-mcp-endpoint` |
| Date | 2026-12-25 |
| Validator | Claude Opus 5.6 |
| Range | `166f4fe..HEAD`, branch `docs/model-routing-mcp-endpoint` |

## 2. Summary

**PASS, with 1 WARN and 0 FAIL.** Ready to archive.

## 3. Task Completion

T1: PASS on attempt 1, independent Reviewer on a different model.

## 4. File Existence

The five files of design §4, and no others outside `docs/specs/`.

## 5. Build Integrity

| Check | Result |
|---|---|
| Full suite | 3421 of 3421 |
| `npm run verify:cli` | PASS |
| `npm run export:model-routing`, then `-- --check dist/model-routing.json` | PASS |
| The same check on the downloaded live JSON | PASS, revision 1 |
| `npm run pack:dry-run`, `install --tool all --dry-run`, CI layout regression script | PASS |
| `git diff --check` | PASS |

## 6. Requirement Coverage

FR-1 to FR-4 and NFR-1: PASS, clause by clause in `test-report.md` §4. `AI Agent: no`, so there is no eval gate.

## 7. Linting & Code Quality

No linter is configured. Advisory, not a violation: `recommend_model` also returns `crossHost` for `T6`, which the table does not list; the CHANGELOG does not say that `akili update` run through `npx` only prints guidance.

## 8. Design Conformance

PASS. The proposal's scope and non-goals hold: the `README.md` row, the contract rules and the CLI are unchanged.

## 9. Test Evidence Summary

See `test-report.md`.

## 10. Agent Guide / Constitution Impact

None. No module or rule changed.

## 11. Remediation

- **W-1 (accepted):** the endpoint is deployed from another repository, so a change there can make this section stale. It carries a "last verified" date; no test can catch the drift offline.

## 12. Archive Readiness Recommendation

Archive. Gate: `auto-approved (pre-approved mode)`.
