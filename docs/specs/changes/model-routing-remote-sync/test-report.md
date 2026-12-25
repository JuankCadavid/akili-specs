# Test Report: Model Routing Remote Sync

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/model-routing-remote-sync` |
| Date | 2026-12-25 |
| Status | **PASS**, no product bug |
| Tester | One, Opus; the Implementers ran on Sonnet (author ≠ tester) |

## 2. Summary

| Run (macOS) | Result |
|---|---|
| Full suite, Node 22.23.4, six shards | 3412 of 3412 pass (baseline 3205) |
| Full suite, Node 18.20.8, six shards | Run 1: two tests of `akili update` hung (F-1). Run 2: 3410 of 3410 pass |
| New coverage file alone | 21 of 21 on both Node versions |
| Live default run against the public URL, scratch home, `--dry-run` | `HTTP 404`, packaged registry used, exit 0, nothing written |

The Leader re-ran every row except the coverage file alone. No lookup notes.

## 3. Unit tests

`test/model-registry.test.js` (contract), `test/registry-source.test.js` (fetch, cache, selection), `test/export-model-routing.test.js` (export script), `test/model-routing-contract.test.js` (documents against code).

## 4. Integration tests

`test/routing-remote.test.js` (the real CLI against loopback servers, a real terminal included) and `test/routing-remote-coverage.test.js`: 19 tests added by the Tester for clauses the author tests did not prove. No frontend, browser or E2E suite applies.

## 5. Coverage & Traceability

| Requirement | Author tests | Added by the Tester | Result |
|---|---|---|---|
| FR-1 Contract metadata | model-registry | v2.51.0 content hash compared (manual) | PASS |
| FR-2 Validation | model-registry, registry-source, routing-remote | Character sets over all ASCII; rules on every host and note tier | PASS |
| FR-3 Mechanics stay packaged | routing-remote, terminal case included | All five hosts, from the remote and from the cache | PASS |
| FR-4 Resolution and freshness | registry-source, routing-remote | Ties at the CLI, remote below packaged, two new models from a cache, older cache | PASS |
| FR-5 Safe fallback | registry-source, routing-remote | 15 failure kinds at the CLI, each compared with an offline run; HTTPS success, untrusted certificate, downgrade; read-only home | PASS |
| FR-6 Offline | routing-remote | No socket, no process and no cache file access, recorded | PASS |
| FR-7 Report | routing-remote, registry-source | Every existing JSON field compared with an offline run | PASS |
| FR-8 Export | export-model-routing, model-registry | All pricing fields and forms; every problem printed | PASS |
| FR-9 Documentation | model-routing-contract | One rule row per contract field; CHANGELOG statement | PASS |
| NFR-1 Deadline | registry-source, routing-remote | Slow redirects share one deadline | PASS |
| NFR-2 Runtime | Node 18 run | No dependency added | PASS |
| NFR-3 Privacy | registry-source | The CLI's whole request inspected | PASS |
| NFR-4 Compatibility | Full suite; the only change to existing tests is one `AKILI_OFFLINE` line in three files | — | PASS |
| NFR-5 Loopback only | — | Recorded once, manually | PASS, no committed guard |
| NFR-6 Pure `routing.js` | `test/routing.test.js` | — | PASS |

Each new test was seen red on an assertion under a mutation (32 mutations, all red).

## 6. Findings

| ID | Finding | Status |
|---|---|---|
| F-1 | In the first Node 18 run, `akili update --tool claude --local` hung in `test/retired-skills.test.js` and `test/install-openseo-foreign.test.js`. In each, the CLI was waiting in a synchronous launch whose child had already exited (a zombie process) | Open, not caused by code this spec changes as far as the evidence shows: `update` neither fetches the registry nor changed. Not reproduced: 30 of 30 stress runs and one full run on this branch, and the same on the base. **Likely** a race in Node 18; not proven |

## 7. Accepted Gaps

- Windows and Linux were not run; CI has to confirm them. The read-only home, HTTPS and terminal tests skip with a reason where a tool is missing.
- No committed guard for NFR-5.
- Documentation tests prove names, rows and headings, not every sentence; the Reviewer read the prose against the code.
- The public URL is not hosted, so the first real `remote` run is a check for after publication.
