# Validation Report — OpenDesign as a Third Design Alternative

**Verdict: PASS.** Nothing is left unresolved. The first pass was `WARN` with seven findings; six were fixed and re-checked, one was withdrawn in part.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Date | 2026-12-26 |
| Validator | An independent, read-only agent on `opus`; the code under validation was written on `sonnet` |
| Range | `5ba88e3` to the final tree |

## 2. Summary

| Check | Result |
|---|---|
| Task completion | PASS, 3 of 3 |
| File existence | PASS |
| Build integrity | PASS |
| Requirement coverage | PASS, FR-1 to FR-7 and NFR-1 to NFR-3 |
| Design conformance | PASS |

## 3. Task Completion

T1, T2 and T3 are `[x]`. Each has a Reviewer `PASS`, quoted reds and a non-author evidence re-run in `execution.md`. No review was waived or skipped.

## 4. File Existence

Every file of design §4 exists. `.mcp.json.example`, the vendored `impeccable` skill, `stitch-design`, `bin/` and `package.json` show no diff.

## 5. Build Integrity

| Command | Result |
|---|---|
| Full suite, the 132 files that `npm test` runs | 3518 pass, 0 fail, 0 skipped |
| `npm run verify:cli` | 15 commands, 46 skills, 1 plugin |
| `npm run pack:dry-run`, `git diff --check` | exit 0 |

The repository has no lint or type-check command.

## 6. Requirement Coverage

| Requirement | Evidence | Result |
|---|---|---|
| FR-1 | `design-tools.md` → *Selection rule*, *Material that must stay local*, *Comparison* | PASS |
| FR-2 | `akili-propose.md` → *Mockup Fallback*, *Visual Reference* | PASS |
| FR-3 | `akili-specify.md` → Step 0 item 3, *Design Impact*, preferred UI/UX skill rule | PASS |
| FR-4 | `akili-validate.md` → Phase 0 item 2 | PASS |
| FR-5 | `open-design/SKILL.md`, `references/mcp-tools.md`, `references/setup.md` | PASS |
| FR-6 | `flow.mjs`, inventories, install and doctor tests | PASS |
| FR-7 | `CHANGELOG.md` `[Unreleased]`, `docs/commands/`, `docs/skills/open-design.md` | PASS |
| NFR-1 to NFR-3 | Hygiene scan; `SKILL.md` is 119 lines; CRLF and Node 18 runs | PASS |

## 7. Linting & Code Quality

Advisory notes, not violations:

- `setup.md` says to copy the app's `args` as shown, but does not repeat it for `env`.
- One note in `mcp-tools.md` on the default project is broader than `delete_project` and the run tools, which take explicit ids.
- The *Fallback* section of the bridge, and its docs page, name only `stitch-design` for mockups. This is no contradiction: it is still first in the order.

## 8. Design Conformance

| # | Severity | Finding of the first pass | Outcome |
|---|---|---|---|
| V-1 | MEDIUM | Confidential material reached `start_run` with no safeguard step | Fixed: workflow step 1, with the outcome of a refusal |
| V-2 | MEDIUM | The test totals did not reconcile (9 missing) | Explained: 9 files with no test, which `node --test` counts as passes |
| V-3 | LOW | The picker had no caveat for confidential material | Fixed: comp-led uses an image provider, code-led does not |
| V-4 | LOW | No source was named for the `designSystem` id | Fixed |
| V-5 | LOW | Validate could re-flag a settled difference | Fixed |
| V-6 | LOW | "Don't share" was placed at the wrong prompt | Fixed in the skill, FR-5 and the test |
| V-7 | LOW | The mandate quotation; the pause that was missed | Quotation correct, finding withdrawn; the missed pause is recorded as a deviation in `judgment.md` |

Figures checked across the documents: 46 skills, 22 tools, 17 agent slugs, 3 tasks, 17 premises, 10 edit sites. Seven premises were spot-checked and hold.

**Deviations from the brief, all recorded:** skills and plugins are listed separately because `start_run` takes them separately (DD-3); the output rule names the app's own deck exports as a separate step (DD-5); quality traces are named beside analytics (P-8); a safeguard step comes before the brief step (V-1).

## 9. Test Evidence Summary

`test-report.md`: PASS, 97 tests for this spec, eleven mutations caught. Accepted gap: no live OpenDesign generation was run.

## 10. Agent Guide / Constitution Impact

No `## Constitution Impact` note: no module or boundary changed. `AGENTS.md` → *Design Skills* lists `open-design`.

## 11. Remediation

None open.

## 12. Archive Readiness Recommendation

Ready for `/akili-archive changes/open-design-alternative`. Gate: `auto-approved (pre-approved mode)`.
