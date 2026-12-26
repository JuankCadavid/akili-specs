# Tasks: OpenDesign as a Third Design Alternative

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Budget (design §8) | 3 tasks · ~280 authored lines · ~330 test lines · ~130 prose lines · 6 review rounds |
| PR strategy | One PR into `dev`; opening it is the user's action |
| `skip-eligible` tasks | none — every task edits text that agents execute |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

Order: T1 → T2 → T3. Each commit leaves the suite green.

## 2. Tasks

### T1 — The `open-design` skill and its registration

- **Status:** [x] · **Size:** M · **Depends on:** none
- **Requirements:** FR-5 (every clause of its four scenarios), FR-6 (every clause), FR-7 (the `docs/skills/open-design.md` clause), NFR-1, NFR-2, NFR-3
- **Design:** §4; DD-3, DD-4, DD-5, DD-6, DD-7; P-1 to P-9, P-11, P-12
- **Scope:** `.claude/skills/open-design/` (`SKILL.md`, `references/setup.md`, `references/mcp-tools.md`); `SKILL_CATALOG`; `docs/cli.md` counts; `docs/overview.md`; `docs/skills/{README,governance,open-design}.md`; the count, catalog and fixture tests of P-11 and P-12; `test/open-design.test.js` (skill and registration groups).
- **Backend route:** n/a · **Design route:** n/a — no user interface is built
- **Verification:** `node --test test/open-design.test.js test/akili-panel-catalog.test.js test/akili-panel-flow.test.js test/akili-panel-cli-coverage.test.js test/install-akili-panel.test.js test/install-cursor.test.js test/akili-marketing-docs.test.js test/diagram-design.test.js test/openseo-coverage.test.js`; `npm run verify:cli`; `git diff --check`.
- **Falsifier:** remove one tool name from `mcp-tools.md`: the 22-tool test goes red. Delete the `flow.mjs` entry: the catalog test names `open-design`.
- **Red run:** `predicted — greenfield artifact (observed in T1)`; quote both observed reds in `execution.md`.
- **Disqualifier:** green text tests do not prove that a fact about OpenDesign is true. The Reviewer compares each fact with its Premise Ledger row and the saved upstream source.
- **Consumers:** the tests listed under Verification; `test/fixtures/doctor-codex-baseline.txt` and the tests that read it
- **Review:** `full` — agents execute this text, and it enters a closed enumeration
- **Done criteria:** verification passes with 0 failures; both reds quoted; `akili list` reports 46 skills; `.mcp.json.example` has no diff.
- **Skills:** `cognitive-doc-design`

### T2 — The shared reference and the routing text

- **Status:** [ ] · **Size:** S · **Depends on:** T1
- **Requirements:** FR-1 (every clause of its three scenarios), NFR-1, NFR-3
- **Design:** §4, §5; DD-1, DD-2; P-10, P-13
- **Scope:** `impeccable-bridge/references/design-tools.md` (new), `design-routing.md`, `impeccable-bridge/SKILL.md`; the `## Design Skills` list of `AGENTS.md`; `docs/skills/impeccable-bridge.md`, `docs/flow.md`; the set, card-count, bridge file-list and `SKILL_FILE_EXPECTED` updates; the FR-1 group of `test/open-design.test.js`.
- **Verification:** `node --test test/open-design.test.js test/design-skill-routing.test.js test/design-skill-routing-coverage.test.js test/impeccable-bridge.test.js test/modern-web-guidance.test.js test/web-platform-guidance-coverage.test.js test/design-eval-contract.test.js test/design-eval-contract-coverage.test.js test/design-eval-followup.test.js test/backend-skill-routing.test.js test/backend-skill-routing-coverage.test.js test/install-cursor.test.js`; `git diff --check`.
- **Falsifier:** swap Claude Design and `open-design` in the selection table: the order test goes red.
- **Red run:** `predicted — greenfield artifact (observed in T2)`; quote it in `execution.md`.
- **Disqualifier:** a green run in which an assertion on the order, a lead cell or the picker was edited is not evidence. Only the set and count literals may change in existing tests.
- **Consumers:** the tests listed under Verification
- **Review:** `full` — routing text that every UI spec reads
- **Done criteria:** verification passes; the red quoted; the eight matrix rows and the environment ladder show no diff.
- **Skills:** `cognitive-doc-design`

### T3 — The commands, their pages and the changelog

- **Status:** [ ] · **Size:** S · **Depends on:** T2
- **Requirements:** FR-2, FR-3, FR-4 (every clause), FR-7 (the command pages and `CHANGELOG.md`), NFR-1
- **Design:** §6; DD-2, DD-4
- **Scope:** `.claude/commands/akili-{propose,specify,validate,constitution}.md` at the ten sites of design §6; `docs/commands/akili-{propose,specify,validate}.md`; `CHANGELOG.md` `[Unreleased]`; the command group of `test/open-design.test.js`.
- **Verification:** `node --test test/open-design.test.js test/design-skill-routing.test.js test/design-skill-routing-coverage.test.js test/modern-web-guidance.test.js test/streamline-gates-reviews.test.js`; then the full `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`.
- **Falsifier:** remove `mockup/opendesign/` from `akili-validate.md`: the FR-4 test goes red.
- **Red run:** the FR-2, FR-3 and FR-4 tests run before the command edits; quote the red in `execution.md`.
- **Disqualifier:** a text match does not prove that a branch is reachable. The Reviewer walks each input (named tool, no tool named, tool unavailable, no `DESIGN.md` saved) through the edited text.
- **Consumers:** every test that reads the four commands: `git grep -lE "akili-(propose|specify|validate|constitution)" -- test`
- **Review:** `full` — four commands change
- **Done criteria:** the full suite passes with 0 failed and 0 skipped; the red quoted; released `CHANGELOG.md` sections show no diff; the added-line scan of NFR-1 is recorded.
- **Skills:** `cognitive-doc-design`
