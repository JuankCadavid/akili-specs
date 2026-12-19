# Archive Summary: interactive, grouped AKILI flow diagram

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/akili-flow-interactive` |
| Branch | `feat/akili-flow-diagram` (spec branch; `Integration Branch: dev` pinned) |
| Archive authorization | JC, 2026-12-07 8:13 AM (verbatim): "Sí, corre /akili-archive changes/akili-flow-interactive y para antes del push" |
| Push / PR / release | Not done; JC pushes |

## 2. Original Spec Path

`docs/specs/changes/akili-flow-interactive/`

## 3. Archive Date

2026-12-07 → `docs/specs/archive/2026-12-07-changes--akili-flow-interactive/`

## 4. Final Status

**Complete.** 11 of 11 tasks `[x]` (T1–T11, plus the owner-approved T8 polish commit). `/akili-test` PASS. `/akili-validate` WARN: 35 PASS, 8 WARN, 0 FAIL, 0 BLOCKED; every WARN is fixed or accepted by JC (see §9). `npm test`: 2786 tests, 2786 pass.

## 5. Requirements Delivered

| Requirement | Delivered |
|---|---|
| FR-1, FR-2 | `assets/flow/akili-flow.json` with schema, one node per command, every edge quote-checked against its source |
| FR-3 | Pure renderer: L0 tracks, L1 full map, L2 panel band below the map with the open-station ring and pointer mark |
| FR-4 | `scripts/build-flow.js` generates the static and animated SVGs and the Mermaid block; `--check` fails on drift |
| FR-5 | PNG maintainer hand step (`scripts/render-flow-png.js`) with a SHA-256 sidecar pin |
| FR-6 | README `<picture>` and `docs/flow.md` figure, alt text and Mermaid block |
| FR-7 | `<akili-flow>` web component: keyboard map, zoom levels, motion with auto-pause, themes, no-script fallback |
| FR-8 | `docs/flow-embed.md` embed contract, checked against the source both ways |
| NFR-1..7 | No dependency, Node 18 and 22, token contrast, no spec-folder citation, `-text` lines, size caps, leak-grep per commit |

## 6. Files Changed Summary

| Area | Files |
|---|---|
| Data and modules (shipped) | `assets/flow/akili-flow.json`, `akili-flow-schema.json`, `akili-flow.mjs`, `akili-flow-state.mjs`, `akili-flow-element.mjs`, `demo.html`, `akili-flow.png.json` |
| Generated figures | `assets/akili-flow.svg`, `assets/akili-flow-animated.svg` (80172 bytes), `assets/akili-flow.png` |
| Scripts (repo only, not packed) | `scripts/build-flow.js` (replaces `scripts/animate-flow.js`), `scripts/render-flow-png.js` |
| Docs | `docs/flow-embed.md` (new), `docs/flow.md`, `README.md`, `docs/release-checklist.md`, `CHANGELOG.md` `[Unreleased]` |
| Tests | `test/flow-data`, `flow-render`, `flow-state`, `flow-element`, `flow-embed-contract`, `flow-interactive-gaps` (new); figure and docs-overview tests updated |

Authored code + test lines ≈ 3,614 (limit 4,500). Review rounds 25 (limit 27).

## 7. Test Evidence Summary

`test-report.md`: PASS. Every FR/NFR scenario mapped to a test or a recorded accepted gap. Browser harness (uncommitted, logs in git-ignored `.flow-shots/`) in Chromium and WebKit at 1280 and 390: 56 PASS, 0 FAIL.

## 8. Validation Summary

`validation-report.md`: WARN (35 / 8 / 0 / 0). Build integrity all PASS: `npm test`, `verify:cli`, `pack:dry-run` (8 `assets/flow` files, scripts absent), `build-flow --check`, `git diff --check`, `package.json` unchanged.

## 9. Accepted Warnings Or Follow-Ups

| W-id | Outcome |
|---|---|
| W-1 design gate (Impeccable engine not run) | Accepted by JC: "Acepto la advertencia W-1, ya aprobé el estilo en la T8" |
| W-2 alt text and surrounding sentences | Confirmed by JC: "Sí, el texto alternativo y las frases de alrededor son correctos y no contradicen la figura" |
| W-3 plain wheel scrolls | design §8.4 line added (JC) |
| W-4 overlay groups | FR-4 reworded (JC) |
| W-5 Tab row | Fixed in `47a94fe` |
| W-6 spec references and counts | Fixed at archive (JC) |
| W-7 CHANGELOG route | Fixed in `47a94fe` |
| W-8 uncommitted reports | Committed in `47a94fe` |

**Follow-ups (not in this spec):** advisories carried in `validation-report.md` §7 (fetch status not checked before parse, a fast double `src` change can race, `=`/`_` also zoom); `test/nestjs-retirement-surface.test.js` scans git-ignored folders; release minor via `dev` → `master` (JC).

## 10. Historical Notes

- Amendment A-1 (Pivot, JC-approved) moved the L2 panel off the map; T2 passed on attempt 5 after two HALTs.
- Owner decisions shaped the keyboard map (rotate in place, `Shift+Enter` step-on), zoom thresholds, motion auto-pause, the panel band, the open-station ring and Shift+Tab entry through the motion button (T11). All are quoted verbatim in `execution.md`.

## 11. Diagrams

No `diagrams/` folder and no baseline diagram slot made stale. The figure this spec ships is the product itself (`assets/akili-flow.svg`, `docs/flow.md`).
