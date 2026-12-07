# Test Report: changes/akili-flow-interactive

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/akili-flow-interactive` |
| Date | 2026-12-07 |
| Branch / HEAD under test | `feat/akili-flow-diagram` @ `1470a1d` (T1–T11 done) |
| Leader | Opus 5.5 (session) |
| Tester | 1 delegated Tester, opus (Implementers were sonnet: author ≠ tester) |
| Status | **PASS** |

## 2. Summary

**All FR-1..FR-8 and NFR-1..NFR-7 scenarios have test evidence; 0 failures, 0 product bugs.**

| Item | Result |
|---|---|
| `npm test` (Node 22, Leader re-run) | **2786 tests, 2786 pass, 0 fail** |
| Flow subset on Node 18.20.8 (`test/flow-*.test.js`, `test/docs-overview*.test.js`) | 176 / 176 pass |
| Browser harness, Chromium headless shell + WebKit 26.5, 1280 and 390 | 14 checks per viewport: 56 PASS, 0 FAIL |
| Shift+Tab probe (T11) | exit 0 in both engines |
| Tester probe (fallback, speed, relay, hidden tab, dimming, pinch, live region, outline, `theme=auto`) | 10 / 10 PASS in each engine (1280) |
| New tests | `test/flow-interactive-gaps.test.js`, 76 lines, 6 tests (FR-5 hand step, NFR-4 whole-tree scan, NFR-5 `-text`) |

- **Delegation:** one suite set (unit/contract + browser evidence) given to one Tester; nothing inline. The Tester cited the author tests rather than rewriting them, and added tests only where a scenario clause had none.
- **Lookup note:** the Tester's first full run went red once, because it wrote a log under `.flow-shots/` while `nestjs-retirement-surface.test.js` scanned git-ignored folders. It moved the log to the scratchpad and the re-run was green. Advisory, outside this spec: that test walks ignored folders.
- **Browser evidence** comes from the uncommitted harnesses in the session scratchpad. Logs are in `.flow-shots/` (git-ignored): `test-harness.log`, `t11-harness.log`, `t8c-harness.log`.

## 3. Backend Unit Tests

n/a: the spec has no server code. The data model, renderer, state reducer and generators are tested under §4.

## 4. Frontend Unit Tests (node:test)

| File | Proves |
|---|---|
| `test/flow-data.test.js` | FR-1 nodes, graph integrity and schema; FR-2 quotes and route set; NFR-1/NFR-6 |
| `test/flow-render.test.js` | FR-3 L0/L1/L2, panel band, open-station ring, legend band; NFR-3 tokens |
| `test/flow-state.test.js` | FR-7 keyboard map, zoom thresholds, highlight, motion auto-pause |
| `test/flow-element.test.js` | FR-7 module size, imports, no literal colours, entry and cross-fade pins (backed by the harness) |
| `test/flow-embed-contract.test.js` | FR-8 doc and source match both ways |
| `test/flow-figure*.test.js`, `test/flow-png-sidecar.test.js` | FR-4 static and animated figures, FR-5 sidecar |
| `test/docs-overview.test.js` | FR-6 alt text (narrowed jargon skip) |
| `test/flow-interactive-gaps.test.js` (new) | FR-5 hand step documented, no browser in tests or CI; NFR-4; NFR-5 |

## 5. Integration Tests

The browser harness renders the real component from `assets/flow/demo.html` in two engines. Checks: (1) text overflow, clip and overlap; (2) static floors at 900 px; (3) keyboard walk; (4) ring contrast; (5) reduced motion and off-screen; (6) pause button and events; (8) panel band geometry; (10) 390 visibility; (11) open-station ring; (12) cross-fade; (13) Tab and Shift+Tab entry; (14) ring clearance.

## 6. E2E Tests

The harness above is the E2E for the one critical journey: an embedder loads the component, and a reader zooms, walks by keyboard and opens panels. There is no other user journey.

## 7. Coverage & Traceability

| Requirement | Scenario | Type | Test file or command | Result | Gap or notes |
|---|---|---|---|---|---|
| FR-1 | every command is a node; BUT no node for a missing file | unit | flow-data (FR-1, falsifiers a, f) | PASS | |
| FR-1 | graph integrity, schema; BUT broken edges | unit | flow-data (integrity, schema, falsifiers c, d); render `validate` | PASS | |
| FR-2 | quotes resolve; BUT one-char change fails | unit | flow-data (FR-2, falsifier b) | PASS | |
| FR-2 | confirmed route set | unit | flow-data (24 edges) | PASS | |
| FR-3 | L0, L1, L2 band, ring, legend; BUT no overlap | unit + browser | render; harness (1), (8), (10), (11), (14) | PASS | |
| FR-4 | staleness; BUT hand edit fails | unit | flow-figure, flow-figure-animated | PASS | |
| FR-4 | standalone, size cap, text floors, animated overlay rules | unit + browser | flow-figure*, render; harness (2) | PASS | |
| FR-5 | IHDR and hash pin; BUT no pixel compare | unit | flow-png-sidecar | PASS | |
| FR-5 | hand step documented; MUST NOT run a browser in tests or CI | unit | flow-interactive-gaps (new) + falsifier | PASS | was a gap |
| FR-6 | README `<picture>`, alt text, Mermaid after the figure | unit | flow-figure-animated-contract, flow-figure, docs-overview | PASS | |
| FR-6 | BUT no contradicting sentence | human | HITL | accepted gap | semantic judgment, per design §8 |
| FR-7 motion | 48 px/s, 90 ms relay, one pulse; toggle and events | browser + unit | tester probe P2; harness (3), (6); flow-state | PASS | |
| FR-7 motion | BUT not under reduced motion, off-screen or hidden tab | browser + unit | harness (5); tester probe P3; flow-state | PASS | hidden tab simulated |
| FR-7 grouping | highlight at 25 %, expand and collapse, track toggle, zoom | unit + browser | flow-state; harness (3); tester probe P4, P5 | PASS | real touch pinch not run |
| FR-7 keyboard | reading order, arrows, every station reachable; BUT no trap | unit + browser | flow-state; harness (3), (13); T11 probe | PASS | |
| FR-7 keyboard | focus ≥ 3:1; outline list; live announcements | browser | harness (4), (11); tester probe P6 | PASS | |
| FR-7 themes | `light`/`dark`/`auto`, custom properties, no-script fallback | unit + browser | flow-element; render; tester probe P1, P7 | PASS | |
| FR-8 | contract matches code both ways; BUT no website path | unit | flow-embed-contract | PASS | |
| NFR-1 | no dependency added | unit | flow-data | PASS | |
| NFR-2 | Node 18 and 22 | command | full suite on 22; flow subset on 18.20.8 | PASS | |
| NFR-3 | contrast from tokens | unit | render (TOKENS) | PASS | |
| NFR-4 | no citation of the spec folder | unit | flow-interactive-gaps (new) + falsifier; flow-data | PASS | the author test covered the data file only |
| NFR-5 | `-text` lines | unit | flow-interactive-gaps (new); flow-figure-animated-contract | PASS | `png.json` line was untested |
| NFR-6 | component ≤ 40 KB, JSON ≤ 60 KB | unit | flow-element; flow-data | PASS | |
| NFR-7 | leak-grep per staged diff | process | Leader commit step (0 hits every commit) | PASS | not a test-suite item |

## 8. Remediation

None needed: no failures and no product bugs.

## 9. Accepted Gaps

| Gap | Why | Substitute |
|---|---|---|
| FR-6 "no contradicting sentence" | semantic judgment | human check at the HITL pause (design §8) |
| Visual quality, "generic AI look" | not automatable | Impeccable critique plus JC's look (T8 HITL closed); shots `t8c-*.png` |
| Real touch pinch | no touch device | ctrl+wheel, which is how browsers deliver a trackpad pinch |
| Hidden tab | headless cannot hide a tab | `document.hidden` override plus `visibilitychange` |
| Tester probe at 390 | run at 1280 only | 390 rendering and keyboard are covered by `harness.js` |
| Browser harness not committed | FR-5: no browser in `npm test` or CI | logs in `.flow-shots/`, quoted in `execution.md` |
