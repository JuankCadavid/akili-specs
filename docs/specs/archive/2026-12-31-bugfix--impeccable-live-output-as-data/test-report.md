# Test Report: Impeccable live output is data

`npm test`: 4,469 tests, 4,469 pass, 0 fail, 0 skipped (baseline 4,439). `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`: pass. macOS only; the Windows CI legs have not run.

| Scenario | Evidence | Result |
|---|---|---|
| 1a, 1b, 1c | `test/impeccable-vendor.test.js`: placement and six obligation tests. They check the text, not an agent's behavior | Pass |
| 1d | `test/impeccable-bridge.test.js`: obligations and disclosure | Pass |
| 1e | Reviewer read `live.md`, `generate.md` and `live-setup.md` whole: no documented step is blocked. No live session was run | Pass |
| 2a | `impeccable-vendor`: declaration, page and governance tests | Pass |
| 2b | `impeccable-vendor`: checksums, and the bridge's *Verify* followed on the shipped folder and on altered copies | Pass |
| 2c, 2d | `test/sync-impeccable.test.js`: insertion, second run, committed folder equals generated, seven stops | Pass |
| 2e, 4a | Diff read by the Reviewer: pin and version unchanged, entries under *Unreleased* | Pass |
| 3a | Reviewer read the three pages against the observed facts | Pass |
