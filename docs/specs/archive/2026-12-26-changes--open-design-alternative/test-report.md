# Test Report: OpenDesign as a Third Design Alternative

**Overall status: PASS.** The full suite gives 3518 tests, 3518 pass, 0 fail, 0 skipped, on the final tree. No product defect was found.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Date | 2026-12-26 |
| Deliverable / AI Agent | software / no |
| Code under test | The final tree, validation remediation included |

## 2. Summary

| Item | Value |
|---|---|
| Suites | 1 (integration and contract coverage) |
| Testers | 1, not parallel |
| Models | Implementers `sonnet`; Tester `opus` (author ≠ tester) |
| Authors' tests, cited | 73 in `test/open-design.test.js` |
| New tests | 24 in `test/open-design-coverage.test.js` |
| Runtimes | Node 22.23.4 (full suite) and Node 18.20.8 (both OpenDesign files) |

| Command | Result |
|---|---|
| `npm test`, before the validation remediation | 3511 pass, 0 fail, 0 skipped |
| The same 132 files in parallel jobs, final tree | 3518 pass, 0 fail, 0 skipped |
| `npm run verify:cli` | 15 commands, 46 skills, 1 plugin |
| `npm run pack:dry-run`, `git diff --check` | exit 0 |

**The totals reconcile.** The baseline was 3421 tests. The first test round added 67 and 23, which gives 3511; the validation remediation added 6 and 1, which gives 3518. The totals in `execution.md` for T1 to T3 (3438 to 3479) are each 9 below the `npm test` figure: that parallel run took `test/*.test.js` only, and `node --test` also runs 9 files that hold no test (7 helpers and 2 TypeScript fixtures) and counts each as one pass. The final parallel run includes them.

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

**The tests can fail.** Eleven mutations were run and restored, and each gave a red: tool order swapped, save path misspelled, heading renamed, second comparison table, matrix lead changed, `write_file` in the workflow, broken JSON sample, install comparison always "identical", private address added, CRLF handling removed, safeguard step moved below the run.

## 8. Remediation

Testing found no defect. Validation found gaps in the text; they are fixed and tested. See `validation-report.md` and the remediation entry in `execution.md`.

## 9. Accepted Gaps

| Gap | Why | Who can close it |
|---|---|---|
| No live OpenDesign generation was run end to end | A run uses the user's app and model account; the tests prove the instructions, not an agent's behavior | A live walk of `/akili-propose` with OpenDesign |
| Facts are pinned to 0.27.4 | They were compared with the upstream sources at that tag, not with a later version | The skill says that the live schemas and lists win |
| The hygiene scan finds patterns, not an unknown private name | No list of private names may be written into the repository | Reading the diff |
| Windows | Run on macOS only; CRLF was simulated | The Windows CI jobs, when a pull request is opened |
