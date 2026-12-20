# Test Report: OpenSEO Integration

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/openseo-integration` |
| Date | 2026-12-20 |
| Branch / HEAD under test | `feat/openseo-integration` @ `7d633e3` (T1–T10 committed), plus `test/openseo-coverage.test.js` (added by this run) |
| Depth | Standard |
| Deliverable | software |
| AI Agent | no (no Agent Evals section) |
| Leader | Opus 5.5 (T1) |
| Tester | `opus`, one spawn. The Implementers that wrote the code ran on `sonnet`, so author ≠ tester |
| Out of reach | T11, the HITL live walk (P-8, P-9, P-10, and the runtime "agent misreads the bridge" class). It is deferred to the maintainer; this run made no live OpenSEO call and spent no credits |

## 2. Summary

**Overall: PASS.** `npm test` passes **3006 of 3006** (0 fail, 0 skipped). Every FR-1 to FR-12 scenario and every NFR has automated evidence or a recorded accepted gap. No product bug was found.

| Metric | Value |
|---|---|
| Suites run | 1 (contract / CLI integration, `node:test`) |
| Testers spawned | 1 (sequential; no parallel suites, since all tests share the repo tree) |
| Inline suites | none |
| Tests before this run | 2995 |
| Tests added | 11, in `test/openseo-coverage.test.js` (each shown red first) |
| Mutations run against existing gates | 5, all red as expected, all restored (`cmp` SAME) |
| Product bugs | 0 |
| Accepted gaps | 5 (section 9) |

Skills and effort: effort `high`. `systematic-debugging` was on standby; no failure needed it. No deviation from the task skill lists, since `/akili-test` has no Skill Map entry for this spec.

## 3. Backend Unit Tests

Not applicable as a separate suite. The spec ships no runtime module; the pure installer change (`VENDORED_ENTRIES` in `bin/akili.js`) is covered through the CLI in section 5.

## 4. Frontend Unit Tests

Not applicable. The spec has no UI. The `akili-panel` catalog rows are covered by the existing panel tests (section 7, FR-11).

## 5. Integration Tests

| File | What it proves | Tests |
|---|---|---|
| `test/install-openseo-foreign.test.js` (author, T4) | FR-10: a foreign copy of each of the four names survives `install` and `update` and is replaced only by `install --force`, on all 6 targets. `update` uses a stub `npm`/`pnpm`, so the real global package is never touched (POSIX only) | 19 |
| `test/openseo-bundle.test.js` (author, T1–T2) | FR-1, FR-2, FR-3 byte and provenance contract; NFR-4 `-text` lines | 12 |
| `test/openseo-bridge.test.js` (author, T5–T7) | FR-4 to FR-8 as a text contract on `.claude/commands/akili-seo.md`, one assertion per clause | ≈60 |
| `test/openseo-guide.test.js` (author, T8–T9) | FR-9 guide content and leak scan; FR-11 pages, rows, governance | 11 |
| `test/openseo-coverage.test.js` (**new**, this run) | The gaps below: FR-1 *Identifiers kept*, FR-12 *Entry*, NFR-2, NFR-3 `model:`, NFR-6 | 11 |

**Gate commands (Leader re-run, non-author):**

| Command | Result |
|---|---|
| `npm test` | `# tests 3006`, `# pass 3006`, `# fail 0` |
| `npm run verify:cli` | `Summary: 15 commands \| 45 skills \| 1 plugin \| 8 resources (akili-specs v2.49.0)` |
| `npm run pack:dry-run` | 16 file lines under the four skill folders |
| `git diff --check` | exit 0 |
| `node bin/akili.js doctor --tool all` (T10 run) | Lists the four on every target; exit 1 from home-directory install state that predates this change (the main checkout without this spec also exits 1) |

## 6. E2E Tests

Not applicable as automation. The end-to-end journey is an agent running `/akili-seo` with a connected OpenSEO MCP, and that is the T11 HITL walk (section 9).

## 7. Coverage & Traceability

Prefixes: B = `openseo-bundle`, F = `install-openseo-foreign`, BR = `openseo-bridge`, G = `openseo-guide`, C = `openseo-coverage` (new).

| Requirement | Scenario | Test Type | Test File or Command | Result | Gap or Notes |
|---|---|---|---|---|---|
| FR-1 | Locked bytes | contract | B::1, B::2 | PASS | Raw sha256, shipped and reversed-to-upstream |
| FR-1 | BUT no normalization; failure names the file | contract | B::3, B::1 messages | PASS | |
| FR-1 | Identifiers kept | contract | C::FR-1 THEN, C::FR-1 BUT | PASS | Was implicit in B::2; now counted exactly |
| FR-1 | Hand edit caught | contract | B::1, B::2 | PASS | Mutation: one byte of `seo-report/SKILL.md` went red |
| FR-2 | Attribution complete | contract | B::4, 5, 6, 10, 11 | PASS | B::10 checks the holder anywhere in `NOTICE`; a holder-row edit is caught by the B::1 hash lock (mutated) |
| FR-3 | No diff | contract + git | B::8; `git diff 0351233 -- .claude/skills/seo-audit/` | PASS | Empty against both `0351233` and `a271a4d` |
| FR-4 | Connected / Not connected / Present but unauthenticated | text contract | BR FR-4 (8 tests) | PASS | |
| FR-5 | Declined / Pre-approved / Analytics / consent gate | text contract | BR FR-5 (8 tests) | PASS | Mutation: the consent clauses were deleted and 2 asserts went red |
| FR-6 | Skill loaded by name / Bundle skill missing / No duplication | text contract | BR FR-6 (9 tests) | PASS | |
| FR-7 | Repo-actionable / Off-repo / Not run | text contract | BR FR-7 (9 tests) | PASS | |
| FR-8 | Error mid-chain | text contract | BR FR-8 Mid-chain (3), BR Error rows | PASS | |
| FR-8 | Absent MCP regression | text contract | BR prerequisites 1–7 byte-identical, C1, C2, state line | PASS | |
| FR-8 | Privacy | text contract | BR Privacy Checklist row | PASS (text) | Runtime behavior is T11 |
| FR-9 | Generic content | scan | G::1, G::2 (planted leaks in prose and code fences) | PASS | Residual: a bare client domain not written as a URL passes (DD-11, §8) |
| FR-9 | Twelve skills named / Linked | contract | G::3, G::4, G::8 | PASS | |
| FR-10 | Foreign copy, install / update / every target, every name | CLI subprocess | F (18 + self-check) | PASS | Mutation: `seo-report` removed from `VENDORED_ENTRIES`, 10 red (5 targets × install/update); Grok Bot green by design (its ownership record) |
| FR-11 | Inventory (counts, catalog, pages, rows) | contract | `docs-overview::(d)`, `install-akili-panel` (45), `install-cursor` (`SKILL_FILE_EXPECTED` +16), `akili-panel-flow`, G::8, G::9 | PASS | Mutation: `docs/cli.md:377` 45→41 went red |
| FR-11 | Governance rule / Wired, not an exception | contract | G::10, G::11 | PASS | G::11 pins the verbatim subsection against `a271a4d` |
| FR-12 | Entry | contract | C::FR-12 THEN, C::FR-12 AND | PASS | Was a gap; reads the entry by anchor, so it survives the release cut. Overstatement beyond file existence stays a Reviewer check (T10 PASS) |
| NFR-1 | No network; no `docs/specs/` or `/tmp` reads | self-check | B::9, BR NFR-1, G::7, F NFR-1, C NFR-1 | PASS | |
| NFR-2 | English only | heuristic | C::NFR-2 | PASS | Spanish characters and function words only |
| NFR-3 | No MCP config; no `model:` key | CLI + contract | F install (no MCP file in scratch HOME), C::NFR-3 (2) | PASS | `model:` was a gap |
| NFR-4 | Byte-exact on Windows | contract + CI | B::7, B::7b | PASS (local) | The CRLF checkout itself runs only on the Windows CI legs |
| NFR-5 | Green gates; install/doctor report the four | commands | section 5 | PASS | `doctor` exit 1 is pre-existing environment state (T10 entry) |
| NFR-6 | Command growth ≤ about 60 lines; no restated skill detail | contract | C::NFR-6 (2) | PASS | 391 → 438 lines (+47). Was a gap |

**New tests, red first (scratch copies via `AKILI_COVERAGE_ROOT`):**

| Test | Mutation | Red line |
|---|---|---|
| FR-1 Identifiers kept THEN | report tag rewritten | ``openseo-audit/SKILL.md: `skill: "seo-audit"` once`` |
| FR-1 Identifiers kept THEN | upstream URL rewritten | `upstream URL once` |
| FR-12 Entry THEN | pin cut short | `CHANGELOG OpenSEO entry lacks 90ec204eea64ac7ee6347f01ddd50f3c8edbd246` |
| FR-12 Entry THEN | count changed to 44 | `lacks now ships 45 skills` |
| FR-12 Entry AND | claim reworded | assertion failed (a message was added afterwards) |
| NFR-2 | Spanish line planted | `non-English text in shipped OpenSEO files` |
| NFR-3 `model:` | `model: opus` added | `akili-seo.md frontmatter carries a model: key` |
| NFR-3 MCP | OpenSEO URL added to the MCP example | `.mcp.json.example names the OpenSEO endpoint` |
| NFR-6 growth | +20 lines | `akili-seo.md grew by 67 lines (> 60)` |
| NFR-6 no restatement | a skill call restated | `Phase 2C restates the skill-owned call run_site_audit` |
| guard | missing anchor | the range helper fails instead of falling back to end of file |

## 8. Remediation

No failures to remediate.

Advisories on the author tests, recorded and not actioned (no defect today):
- `openseo-bridge` `stepBlock` and `openseo-guide` tests 10 and 11 fall back to the end of the file when an end anchor is missing (`Math.min()` of an empty list, or `indexOf` returning -1). An outer anchor catches it today. The new file's guard test shows the stricter pattern.
- `test/install-cursor.test.js:268`: the comment says "247 + 63" while the expression uses `246`.

## 9. Accepted Gaps

| Gap | Why not automated | Where it is covered |
|---|---|---|
| An agent misreads the bridge at runtime: spends credits without consent, loads core `seo-audit`, skips the state line | Command prose is executed by agents; §8 names this class as non-automatable | T11 HITL walk (connected MCP, MCP disabled, one held-out case), deferred to the maintainer. Text contract in BR |
| P-8 "free connection check" premise | Needs a live OpenSEO account | T11. If refuted, the guide, `akili-seo.md` 2C.1 and the CHANGELOG entry need the same correction |
| FR-6 *No duplication* and FR-8 *Privacy* at runtime | What an agent writes into a report cannot be asserted offline | T11; text contract in BR |
| KZ-002 overstatement beyond file existence (docs, CHANGELOG) | A judgment read | Reviewer quote-checks at T8, T9, T10 (all PASS) |
| Windows CRLF byte-exactness | Needs an `autocrlf=true` checkout | `windows-latest` CI legs (not run: local only, no push) |
