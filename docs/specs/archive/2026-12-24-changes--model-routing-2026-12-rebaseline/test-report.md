# Test Report — Model Routing Rebaseline (December 2026)

**Overall: PASS.** 3205 tests, 3205 pass, 0 fail, 0 skipped. No product bug. Every scenario of FR-1 to FR-7 and FR-10 to FR-12 has a test that fails when its clause breaks; FR-8's prose and FR-9 are gated by reading.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Date | 2026-12-23 |
| Code under test | `941e31a` |
| Approval | `auto-approved (pre-approved mode)` |

## 2. Summary

| Item | Value |
|---|---|
| Suites | 1 (unit and CLI integration, `node:test`) |
| Testers | 1, on `sonnet`; every Implementer ran on `opus` (author ≠ tester) |
| New file | `test/routing-rebaseline-coverage.test.js`, 13 tests |
| Tests: base `6fa086b` → after execute → now | 3146 → 3192 → 3205 |
| Leader re-run | full suite 3205 pass, exit 0; `npm run verify:cli` exit 0 |
| Tester runs | new file 13 of 13 on Node 22.23.4 and 18.20.8; `pack:dry-run` exit 0, new test not packed; `git diff --check` clean |

## 3. Backend Unit Tests

`test/routing.test.js`, `test/registry-drift.test.js` and the unit part of the new file. PASS.

## 4. Frontend Unit Tests

None: the change has no frontend.

## 5. Integration Tests

`test/routing-io.test.js`, `test/routing-pty.test.js` and the CLI part of the new file run `bin/akili.js` on temporary projects. PASS.

## 6. E2E Tests

None beyond the CLI runs above.

## 7. Coverage & Traceability

R = `routing.test.js`, IO = `routing-io.test.js`, D = `registry-drift.test.js`, N = the new file.

| Requirement | Clause | Test | Result |
|---|---|---|---|
| FR-1 | Untouched fence replaced after package text changed | R, IO `FR-1 regression` (red at `6fa086b`) | PASS |
| FR-1 | Hand edit refused with the diff; `--force` overwrites; blank-line edit refused | R `FR-1: a hand edit…`, `…blank lines` | PASS |
| FR-1 | Invalid digest counts as absent, protects an edit, is not carried | R; N, two tests | PASS |
| FR-1 | LF fence checked out with CRLF | N `FR-1 / NFR-2` | PASS |
| FR-1 | Idempotent; only a written body is recorded | R `FR-1 idempotent`, `…refused or skipped fence` | PASS |
| FR-2 | v2.50.0 fence recognized, LF and CRLF, no new placeholder | R, IO `FR-2` | PASS |
| FR-2 | Legacy hand edit refused, nothing written | R, IO `FR-2: legacy and hand-edited` | PASS |
| FR-3 | Tier table per host, `ok` verdict, ids, dates, no retired id | R, D | PASS |
| FR-3 | Packaged notes (design §5.2) | N `design §5.2 notes` | PASS |
| FR-4 | Bound values, plan-gated rosters, same value unsatisfiable | R `FR-4…` | PASS |
| FR-5 | `-xhigh` per family; doc row equals the written row | R `FR-5…`; N | PASS |
| FR-6 | Antigravity and Cursor wrappers | R `FR-6`, `renderWrapper…` | PASS |
| FR-7 | Families, `fable`, placeholders | R, D; N for Codex and Cursor | PASS |
| FR-8 | Doc table equals the JSON | D | PASS |
| FR-8 | Documented commands parse and give `ok` | N `FR-8: every…` | PASS |
| FR-8 | Upgrade of a host with no retired model | N `FR-8 upgrade` | PASS |
| FR-10 | Once per id, unselected hosts, user ids never, reaches stdout | R `FR-10`; N, two tests | PASS |
| FR-11 | Held column, verdict and wrappers, `--force` included | R, IO `FR-11` | PASS |
| FR-11 | Printed command runs as printed; then `no changes` | R, IO; N (POSIX shell) | PASS |
| FR-11 | Wizard keeps, marks and moves | R `FR-11 wizard`, three tests | PASS |
| FR-12 | Reviewer skipped, file and `--force` named | R `FR-12`, two tests | PASS |
| NFR-1 | No dependency; upgrade run opens no connection | N `NFR-1` | PASS |
| NFR-2 | CRLF; Node 18 and 22 on macOS | R, IO, N | PASS here |
| NFR-4 | Legacy files packed, never installed on six targets | N, two tests | PASS |

**Mutation evidence:** 14 mutations on a scratch copy, one at a time, each turned a new test red: digest checks (4), user-id filter, `stale?` output, Codex family list, notes, doc fallback, doc dial row, hold rule, network call, packing, install.

## 8. Remediation

None.

## 9. Accepted Gaps

| Gap | Reason | Covered by |
|---|---|---|
| FR-8 vendor facts, FR-9 CHANGELOG text | A phrase check proves presence, not truth | Reviewer quote-check, `/akili-validate` |
| Vendors still serve the packaged ids | CI cannot see an account's roster | Checked against `agy`, `grok` and `opencode` rosters on 2026-12-23; the four Codex ids rest on the vendor page |
| Linux and Windows | Run on macOS only | CI, when the branch is pushed |
| Wizard on a real terminal for FR-11 | Covered through the scripted prompt seam | R `FR-11 wizard` |
| The CLI's own update check | Not changed by this spec | — |
