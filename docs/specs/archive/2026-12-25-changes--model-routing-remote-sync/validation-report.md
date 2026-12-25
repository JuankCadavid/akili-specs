# Validation Report — Model Routing Remote Sync

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/model-routing-remote-sync` |
| Date | 2026-12-25 |
| Validator | Claude Opus 5.6 (the Implementers ran on Sonnet) |
| Range | `47083dd..HEAD`, branch `feat/model-routing-remote-sync` |

## 2. Summary

**PASS, with 4 WARN and 0 FAIL.** All success criteria of the proposal are met on macOS. Ready to archive.

## 3. Task Completion

| Task | Attempts | Result |
|---|---|---|
| T1 Contract module and metadata | 2 | PASS |
| T2 Remote, cache and selection | 1 | PASS |
| T3 CLI wiring, flags and report | 2 | PASS |
| T4 Export and check script | 1 | PASS |
| T5 Contract, CLI and process docs | 2 | PASS |

Budget: 5 tasks, 597 lines in `bin/` and `scripts/` (stop at 781), 8 review rounds (stop at 14).

## 4. File Existence

Every path in design §4 exists. Beyond that list: `package.json` (named there as a script entry), one CI syntax-check line, `test/routing-remote-coverage.test.js`, and three helpers under `test/fixtures/routing/`. `bin/routing.js` and the lockfile are unchanged.

## 5. Build Integrity

| Check | Result |
|---|---|
| `node --check` on `bin/` and `scripts/` | PASS |
| Full suite, Node 22 / Node 18 | PASS / PASS on the second run (W-1) |
| `npm run verify:cli` | PASS |
| `npm run pack:dry-run` | PASS: the three new modules ship; `dist/` and the export script do not |
| `install --tool all --dry-run`, scratch home | PASS |
| `git diff --check` | PASS |

## 6. Requirement Coverage

FR-1 to FR-9 and NFR-1 to NFR-6: PASS, clause by clause in `test-report.md` §5. `AI Agent: no`, so there is no eval gate.

| Success criterion (proposal §13) | Evidence |
|---|---|
| 1 Newer remote: new host uses it, recorded host keeps its roster and is told | `routing-remote`, "newer remote" and "a recorded host keeps its roster" |
| 2 Failures keep the offline exit code and name the reason | `routing-remote-coverage`, 15 failure kinds |
| 3 An endless response stops at the deadline | `routing-remote`, drip and stuck DNS |
| 4 `--offline` makes no request and reads no cache | `routing-remote-coverage`, recorded access |
| 5 The export passes the CLI's validator | `export-model-routing` |
| 6 `npm test` and `verify:cli` pass | §5 |

## 7. Linting & Code Quality

No linter is configured. Advisory findings, none a violation:

- A remote body that grows past 256 KiB when written again is cached but never read back.
- A malformed packaged registry gives the export script a stack trace instead of a problem line; it still exits 1 and writes nothing.
- The `AGENTS.md` T6 line says `(packaged default)` even when the host came from a remote file, and `stale?` says "packaged roster". `bin/routing.js` was out of bounds.
- The new terminal test does not save its transcript to `AKILI_PTY_LOG_DIR`.
- One known-effects row names only "a newer registry"; a fallback to an older one can cause the same refusal.

## 8. Design Conformance

PASS. One amendment during execution: `url` is also `null` for a URL that is not HTTP(S) (design §5). Premise Ledger: 13 verified, P-12 (hosting) open. Figures agree across documents, except that tests came to about 2,500 lines against an estimate of 1,300.

## 9. Test Evidence Summary

See `test-report.md`: PASS, one open finding (F-1), four accepted gaps.

## 10. Agent Guide / Constitution Impact

`AGENTS.md` has the file-map lines for the new modules and script (T5). No child guide applies. No TRD exists.

## 11. Remediation

| ID | WARN | Owner and next step |
|---|---|---|
| W-1 | Two `akili update` tests hung once on Node 18; likely a runtime race, not proven | Watch the Node 18 CI legs; if it returns, open a bug for `akili update` |
| W-2 | Linux and Windows not run | CI on the pull request. The kill of the fetch child was never executed on Windows |
| W-3 | The public URL answers 404, so every default run falls back today | Maintainer: publish the exported file, then run `--check` and one routing run (P-12) |
| W-4 | No committed guard that tests stay on loopback | Accepted; checked by hand once |

## 12. Archive Readiness Recommendation

**Ready.** The WARN items are accepted as follow-ups. Gate: `auto-approved (pre-approved mode)`.
