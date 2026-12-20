# Test Report — changes/video-production-qa

**Overall: PASS.** `npm test` passes 2892 of 2892, with 0 failures. The `video-production` contract suite passes 92 of 92: the 85 tests present at the end of `/akili-execute` (33 existing + 52 new) plus 7 hardened tests added here. No product bugs were found. Four requirements cannot be proved by an automated test; they are listed under *Accepted Gaps* and are handed to `/akili-validate`.

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/video-production-qa` |
| Date | 2026-12-20 |
| Deliverable | software (methodology text). There is no render evidence suite |
| AI Agent | no. There is no agent eval suite |
| Approval Mode | pre-approved (Juan Carlos, 2026-12-20) |
| Branch / base | `JuankCadavid/video-production-qa` / `a1cddc3` |
| Tester model | Opus. The Implementers ran on Sonnet, so author ≠ tester |

## 2. Summary

| Measure | Value |
|---|---|
| Suites planned | 1: the text-contract suite (`node:test`). The spec ships skill text, so no backend, frontend, integration or E2E suite applies |
| Testers spawned | 1, delegated (Standard depth, one substantial suite) |
| Author TDD coverage cited | 46 clause tests plus 6 guards (52 new) from T1/T2, red at `bac8728` and green at the end of execute. They are cited, not rewritten. The clause-to-test map is in `execution.md` under T2 |
| Tests added by the Tester | 7, in `test/video-production.test.js` (+108 lines). Each one passes on the shipped text and fails on a mutated scratch copy, through the `VIDEO_PRODUCTION_TEST_ROOT` hook |
| Product bugs | 0 |
| Skills (Leader selection) | `tdd`, `video-production` |
| Lookup notes | none |

**Commands run.** The Leader re-ran each command in a quiet tree, and the results matched the Tester's:

| Command | Result |
|---|---|
| `node --test test/video-production.test.js` | 92 tests, 92 pass, 0 fail |
| `npm test` | 2892 tests, 2892 pass, 0 fail, 0 skipped |
| `git diff --check` | clean |
| `npm run verify:cli`, `npm run pack:dry-run` | green at T11 (`execution.md`). This run changed only a test file, which is not packaged |

## 3. Text-Contract Suite

These are the hardened tests. Each one closes a hole that an author test left open: on the same mutation, the old test stayed green.

| New test | Clause it proves | Mutation that turns it red | Author test on that mutation |
|---|---|---|---|
| FR-1 Local CLI route (Tester) | "BUT it must NOT carry `-g` or any global flag" | `` `npm install --save-exact hyperframes@<version> -g` `` | green. Its regex misses `-g` before a closing backtick |
| NFR-3 (Tester) | Every HyperFrames and `ffmpeg-skill` figure carries the marker | "about 283MB (`UNVERIFIED`)", a figure with no space and a shortened marker | DD-4 green |
| FR-13 Excluded tools (Tester) | "BUT it must NOT describe any of them as a route, an option or a fallback" | doc page "Remotion is an optional fallback engine…"; or an extra sentence on the excluded line | both FR-13 tests green |
| FR-5 Evidence, not approval (Tester) | "BUT it must NOT treat a QA pass as approval" | "A clean QA result approves the video for delivery." | author BUT test green |
| FR-2 Global install evidence (Tester) | the global route cites the `Location` line of `skills check` | citation removed | green |
| FR-2 First render (Tester) | "BUT it must NOT present a download size as fixed or current" | "a fixed 204 MB on macOS arm64" | green |
| FR-14 (Tester) | each pointer is mirrored by one line in `docs/commands/` | propose mirror line removed | green |

## 4. Coverage & Traceability

| Requirement | Scenario / clause | Test type | Covered by | Result |
|---|---|---|---|---|
| FR-1 | Local CLI route THEN, AND | text contract | author tests | pass |
| FR-1 | Local CLI route BUT (no global flag) | text contract | author test + FR-1 (Tester) | pass |
| FR-1 | Optional skills THEN, BUT, AND IT MUST | text contract | author tests | pass |
| FR-2 | First render, skill refresh, output flag, sanitize | text contract | author tests + 2 Tester tests | pass |
| FR-3 | Render recorded THEN, BUT | text contract | author tests | pass |
| FR-4 | Hosted transcription, Approved voice | text contract | author tests | pass |
| FR-4 | Placement | text contract | NFR-2 / DD-8 guard, HeyGen guard | pass |
| FR-5 | Off-profile master, Read-only, Tool gotchas | text contract | author tests | pass |
| FR-5 | Evidence, not approval BUT | text contract | author test + FR-5 (Tester) | pass |
| FR-6 – FR-12 | all scenarios and clauses | text contract | author tests (T2 map) | pass |
| FR-13 | Engine line, excluded tools BUT | text contract | author tests (skill files) + FR-13 (Tester) on doc pages, sentence by sentence | pass |
| FR-14 | pointers and mirrors | text contract | author pointer tests + FR-14 (Tester) | pass |
| FR-14 | Summary surfaces match the shipped text (KZ-002) | manual | T11 quote-check table plus Reviewer audit | gap: to validate |
| NFR-2 | no brand data | text contract | DD-8, FR-8 Generic examples | pass |
| NFR-3 | UNVERIFIED markers | text contract | DD-4 + NFR-3 (Tester) | pass |
| NFR-4, NFR-8 | caps; no spec reads | text contract | author guards (8 files, 37,176 B ≤ 40,000) | pass |
| NFR-6 | software specs unaffected | text contract | NFR-1 / P-22 tests, full `npm test` | pass |
| NFR-7 | tool-agnostic wording | text contract | host-table test; T10 Reviewer path check | pass |
| NFR-9 | four verification commands | command | `npm test`, `git diff --check` here; `verify:cli`, `pack:dry-run` at T11 | pass |
| NFR-1 | own words | manual | Reviewer own-words audits at T3, T4, T7, T8 and T11 | gap: to validate |
| NFR-5 | nothing runs on this Mac | process | `execution.md` (no hyperframes, ffmpeg or npx run) | gap: process evidence |
| NFR-10 | English only | manual | Reviewer audits | gap: to validate |

## 5. Remediation

None needed: no test fails and no product bug was found.

## 6. Accepted Gaps

| Gap | Why it is not automated | Where it is settled |
|---|---|---|
| FR-14 summary surfaces (KZ-002) | Checking each CHANGELOG, catalog and doc claim against the shipped line needs someone to read both and compare. A regex would only pin today's wording | `/akili-validate`, which uses the T11 quote-check table (`/private/tmp/claude-501/s/862396462970/scratchpad/t11-quotecheck.md`) and the T11 Reviewer PASS |
| NFR-1 own words | No test can prove text was not translated. The source documents are outside the repository and are not shipped | `/akili-validate`, which uses the per-task Reviewer own-words audits in `execution.md` |
| NFR-5 nothing runs on this Mac | This describes how the work was carried out, not a property of the text | `execution.md` records no hyperframes, ffmpeg or npx run, and no install |
| NFR-10 English only | A language check would need a new dependency, which is out of scope | `/akili-validate` read |
