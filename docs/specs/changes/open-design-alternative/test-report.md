# Test Report: OpenDesign as a Third Design Alternative

**Overall status: PASS.** The full suite gives 3502 tests, 3502 pass, 0 fail, 0 skipped. No product defect was found.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Date | 2026-12-26 |
| Deliverable / AI Agent | software / no |
| Code under test | `1e6c608` plus `test/open-design-coverage.test.js` |

## 2. Summary

| Item | Value |
|---|---|
| Suites | 1 (integration and contract coverage) |
| Testers | 1, not parallel |
| Models | Implementers `sonnet`; Tester `opus` (author ≠ tester) |
| Authors' tests, cited | 67 in `test/open-design.test.js` |
| New tests | 23 in `test/open-design-coverage.test.js` |
| Runtimes | Node 22.23.4 and Node 18.20.8, 90 of 90 on each |

| Command | Result |
|---|---|
| Full suite: every file under `test/` with `node --test`, in 9 parallel jobs; the two slowest files split by test name into disjoint parts | 123 of 123 files; 3502 pass, 0 fail, 0 skipped |
| `npm run verify:cli` | 15 commands, 46 skills, 1 plugin |
| `npm run pack:dry-run`, `git diff --check` | exit 0 |

The parallel run covers the same files as `npm test`. The baseline before the change was 3421 tests.

## 3. Backend Unit Tests

None. The change adds no runtime code; the one code edit is a catalog entry in `flow.mjs`, which the panel catalog tests cover.

## 4. Frontend Unit Tests

None. The change builds no user interface.

## 5. Integration Tests

| Area | What the new tests prove |
|---|---|
| Install | The three skill files and `design-tools.md` reach every skills root, byte for byte |
| User edits | An edited `SKILL.md` is kept and reported as different; `--force` restores it |
| Older bridge folder | A folder without `design-tools.md` is reported, and `--force` adds it |
| Doctor and list | `open-design` is OK on every tool; a deleted file is `MISSING` and `--fix` restores it; the total is 46 |
| Consistency | One tool order and one save path across files; every pointer reaches a real file and heading; one copy of the selection rule |

## 6. E2E Tests

None automated. See *Accepted Gaps*.

## 7. Coverage & Traceability

A = `test/open-design.test.js`. C = `test/open-design-coverage.test.js`. Every row is `PASS`.

| Requirement | Scenario | Tests |
|---|---|---|
| FR-1 | No tool named | A order and best-at tests; C same order in every file; C comparison cells |
| FR-1 | Held once | C one file holds the comparison and rule; C pointers resolve |
| FR-1 | Tool named, with BUT | A tool-named tests: setup or next option, never a silent switch |
| FR-1 | Material must stay local, with BUT | A local-material tests, the unavailable case included |
| FR-1 | Impeccable present, with BUT | A picker-first tests; C no matrix lead; C no default offer |
| FR-2 | Option, `Source` and `Location`, never mandatory | A FR-2 tests, the "instead of the order" clause included; C the option survives each tool's command conversion |
| FR-3 | Files, tokens, authority; BUT the skill rule is not weakened | A FR-3 tests; C exactly one added line |
| FR-4 | UI conformance source | A FR-4 test; C one save path |
| FR-5 | Availability and workflow, with BUT | A workflow and save tests; C no step deletes, cancels or writes |
| FR-5 | Reference content | A 22 tools, resources, ids; C workflow, table and setup agree |
| FR-5 | Privacy and safety, with BUT | A privacy tests; C provider and telemetry named wherever local data is claimed |
| FR-5 | Setup, with BUT | A setup tests; C the sample is valid JSON made only of placeholders |
| FR-6 | Registration | A FR-6 tests; C install, doctor, list; `.mcp.json.example` has no diff |
| FR-7 | Pages and changelog | A FR-7 tests; released sections have no diff |
| NFR-1 | Generic text | C scan of the new files and every OpenDesign line |
| NFR-2 | Size | A frontmatter and size; C detail sits in `references/` |
| NFR-3 | CRLF, Node 18 | C contract suite on a CRLF copy; the run on Node 18 |

**The tests can fail.** Ten mutations were run and restored, and each gave a red: tool order swapped, save path misspelled, heading renamed, second comparison table, matrix lead changed, `write_file` in the workflow, broken JSON sample, install comparison always "identical", private address added, CRLF handling removed.

## 8. Remediation

None needed.

## 9. Accepted Gaps

| Gap | Why | Who can close it |
|---|---|---|
| No live OpenDesign generation was run end to end | A run uses the user's app and model account; the tests prove the instructions, not an agent's behavior | A live walk of `/akili-propose` with OpenDesign |
| Facts are pinned to 0.27.4 | They were compared with the upstream sources at that tag, not with a later version | The skill says that the live schemas and lists win |
| The hygiene scan finds patterns, not an unknown private name | No list of private names may be written into the repository | Reading the diff |
| Windows | Run on macOS only; CRLF was simulated | The Windows CI jobs, when a pull request is opened |
