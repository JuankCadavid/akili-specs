# Validation Report — OpenSEO Integration

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/openseo-integration` |
| Date | 2026-12-20 |
| Branch / HEAD | `feat/openseo-integration` @ `18f2942`, plus this report and the two spec fixes in section 11 |
| Base | `a271a4d` (design commit) |
| Auditor | Opus 5.5 (Leader), plus one independent opus auditor subagent. The Implementers ran on `sonnet` (author ≠ auditor) |
| Scope | T1–T10 and `/akili-test`. T11 (HITL live walk) is deferred to the maintainer; no live OpenSEO call was made and no credits were spent |

## 2. Summary

**Verdict: PASS with WARNs. There are no FAIL findings.** The spec is ready to archive once T11 is formally recorded as a deferred maintainer check (section 12).

| Result | Count | Notes |
|---|---|---|
| PASS | Tasks T1–T10; FR-1 to FR-12 (text and CLI); NFR-1 to NFR-6; DD-1 to DD-14; all 4 execute-time amendments | |
| WARN | 7 | C10, C11, D7, F3 (fixed), F4 (fixed), K2, K3 |
| FAIL | 0 | |
| BLOCKED | 0 | The runtime half of FR-4 to FR-8 is **open, not blocked**: it waits on T11 by design |

Two WARNs were fixed during validation, both as spec documentation fixes (F3, F4). The rest are follow-up or pending-archive items (section 11).

## 3. Task Completion

| Task | Status | `execution.md` entry | Result |
|---|---|---|---|
| T1 Bundle with provenance | `[x]` | PASS, 2 attempts | PASS |
| T2 Hash lock test | `[x]` | PASS, 2 attempts | PASS |
| T3 Counts, catalog, fixtures | `[x]` | PASS | PASS |
| T4 Foreign copies | `[x]` | PASS, 2 attempts | PASS |
| T5 `/akili-seo` Phase 0 | `[x]` | PASS | PASS |
| T6 Phase 2C | `[x]` | PASS, 2 attempts | PASS |
| T7 Phases 3–5 | `[x]` | PASS, 2 attempts | PASS |
| T8 Guide | `[x]` | PASS, 2 attempts | PASS |
| T9 Pages, rows, governance | `[x]` | PASS, 2 attempts | PASS |
| T10 CHANGELOG and gate | `[x]` | PASS | PASS |
| T11 HITL live walk | `[ ]` | DEFERRED entry (Juan Carlos, 2026-12-20) | Deferred: recorded as a maintainer check after archive |

Each closed task has a Reviewer `PASS` on a model other than the Implementer's, plus a `VERIFIED` non-author evidence re-run.

## 4. File Existence

| ID | Finding | Result |
|---|---|---|
| E1 | All files in design §4 are present: the 16 bundle files, `akili-seo.md`, `bin/akili.js`, the guide, the 4 skill pages, the README, governance, overview, `cli.md`, the commands doc, `flow.mjs`, `.gitattributes` and `CHANGELOG.md` (44 files changed) | PASS |
| E2 | Files outside §4: `test/openseo-guide.test.js` (DD-11), `test/openseo-coverage.test.js` (`/akili-test`), and the count-consumer tests and fixture (P-12 to P-14) | PASS |
| E3 | Core `seo-audit`, `assets/flow/` and `.mcp.json.example` are unchanged | PASS |

## 5. Build Integrity

| Command | Result |
|---|---|
| `npm test` | `# tests 3006`, `# pass 3006`, `# fail 0` at `18f2942` |
| `npm run verify:cli` | `15 commands \| 45 skills \| 1 plugin \| 8 resources` |
| `npm run pack:dry-run` | exit 0; 16 file lines under the four folders |
| `git diff --check` | exit 0 |
| `install --tool all --dry-run` (scratch HOME) | exit 0, 0 files written (T10 Reviewer) |
| `doctor --tool all` | Names the four on every target; exit 1 from home-directory state that predates this change (D7) |
| Auditor re-run of the 5 OpenSEO test files | 114 / 114 pass |

## 6. Requirement Coverage

Every clause in the tasks.md coverage table (FR-1 to FR-12, NFR-1 to NFR-6) has an owning task, text or code at HEAD, and a test. The auditor spot-checked 9 mappings by reading the assertion itself.

| ID | Clause | Result | Evidence |
|---|---|---|---|
| C1 | FR-1 BUT no normalization | PASS | `openseo-bundle.test.js:148-154` |
| C2 | FR-3 BUT no OpenSEO reference | PASS | `openseo-bundle.test.js:261-270` |
| C3 | FR-4 Connected BUT no call before consent | PASS | `akili-seo.md:106`; bridge:49-52 |
| C4 | FR-5 Pre-approved THEN/BUT | PASS | `akili-seo.md:107`; bridge:99-104 |
| C5 | FR-6 BUT no `openseo-audit` in the GSC phases | PASS | `akili-seo.md:316`; bridge:240 |
| C6 | FR-7 Off-repo BUT never in the prompt | PASS | `akili-seo.md:367`; bridge:327-331 |
| C7 | FR-8 BUT prerequisites 1–7, C1 and C2 unchanged | PASS | bridge:143-166 (hard-coded baseline hash) |
| C8 | FR-10 bytes unchanged; `--force` only; 6 targets × 4 names | PASS | `install-openseo-foreign.test.js:103-150` |
| C9 | NFR-6 command growth +47 (391 → 438) | PASS | `openseo-coverage.test.js:152-156` |
| C10 | FR-8 *Absent MCP* says "only difference is the state line". With no MCP the report still gains section 14 (carrying that line) and renumbers 15/16, and the test checks presence, not that nothing else changed | WARN | `akili-seo.md:347-351`. Section 14 is DD-8 by design; accepted |
| C11 | FR-7: section 14 numbers "each Phase 2C move" as `OS-<n>`, including off-repo moves. Phase 4 takes "each High `OS-<n>`", and only the separate "never in the prompt" sentence keeps off-repo items out | WARN | `akili-seo.md:347,364,367`. Follow-up |
| C12 | Runtime half of FR-4 to FR-8 (P-8, P-9, P-10; agent misreads the bridge) | Open | T11 |

No eval gate: `AI Agent: no`.

## 7. Linting & Code Quality

The repo has no linter. `git diff --check` is clean, and `npm test` carries the content gates.

**4R advisory findings** (advisory only; spec violations alone drive PASS/WARN/FAIL):

| Lens | Finding |
|---|---|
| Readability | The 2C missing-skill / `stopped at` paragraph sits under the 2C.4 heading. The CHANGELOG leaves out A3. `NOTICE` says "vendored" where the category is "adapted". `docs/commands/akili-seo.md:74` lists the skills out of run order |
| Reliability | No step records `OpenSEO: run`, although it is in the closed set. The fallback "a state outside that set is `not determined`" drops the `<reason>`. The `stepBlock` helper and guide tests 10–11 fall back to the end of the file when an anchor is missing |
| Resilience | A stop at 2C.4 skips 2C.5, so 2C.3's moves go unclassified. A missing `seo-report` is ambiguous between skipped and stopped |
| Risk | Presence detection ("OpenSEO's own names together") stays ambiguous until P-10 is checked. FR-10 `update` cases are POSIX-only. Windows CRLF has not run (CI only) |

**Unresolved `ADVISORY` items carried from `execution.md`** (deduplicated):
- T2: assertion-9 gaps; `| License | MIT` prefix match.
- T5: silence under pre-approval; scope of the prerequisite-8 heading assertion.
- T6: 2C.5 skipped on stop; the scope lead-in; `seo-report` missing.
- T7: `OS-<n>` scope; `run` never recorded; reasonless `not determined`; "GSC" vs "Phase 2 or 2B" wording.
- T8: no bundles heading; bare client domain residual; Grok Bot with an invalid ownership record.
- T9: command-page order; looseness in test 10; README:7 "the one skill" (pre-existing).
- T10: A3 left out; "what each host… report" is loose; the P-8 "free" claim.
- `/akili-test`: an anchor fallback in the author tests; the `install-cursor.test.js:268` comment "247" vs `246` (pre-existing).

## 8. Design Conformance

| ID | Finding | Result |
|---|---|---|
| D1 | DD-1 to DD-14 match the code: `VENDORED_ENTRIES` 7 → 11; catalog +4 `conditional`; generic presence detection; 2C after 2B; sections 14/15/16; `flow.json` untouched; one CHANGELOG entry | PASS |
| D2 | T5 amendment (separate never-stop sentence; the `:62` sentence byte-identical): enforces FR-8's BUT, meaning unchanged | PASS |
| D3 | T6 amendment (the AI visibility audit only on top of the OpenSEO audit): consistent with FR-6 | PASS |
| D4 | T7 amendment (auth expiry → `stopped at`): FR-8's own wording | PASS |
| D5 | T9 amendment (DD-1 "rules 1 and 2"): verbatim rules not weakened (test 11 pins the `a271a4d` bytes) | PASS |
| D6 | Proposal non-goals hold: no OpenSEO-only mode; 4 of 12 skills; no MCP config; no core `seo-audit` edit; no `model:` key; no live calls in tests | PASS |
| D7 | Success criterion 1 (doctor "reports them OK"): doctor names the four, but exits 1 on pre-existing home state, so this is only partly shown. Criterion 5 is T11 | WARN |

**Cross-document figure check:**

| ID | Finding | Result |
|---|---|---|
| F1 | 45 skills agrees across `docs/cli.md` (327/339/360/377), `CHANGELOG.md` and `verify:cli`. 41 appears only as a baseline (requirements C5, the `migration-safety` bullet) | PASS |
| F2 | `SKILL_FILE_EXPECTED` +16, panel conditional 12 → 16, `VENDORED_ENTRIES` 7 → 11, tests 2995 + 11 = 3006 all agree | PASS |
| F3 | The budget read "about 2,150" in design.md:8 and :195 and tasks.md:24, after the user raised it to about 2,600. Measured: 2,618 insertions over `a271a4d` (excluding `docs/specs/`). It stayed within about 2,600 through T10 (about 2,439); the 182-line coverage test from `/akili-test` took it about 18 lines over. This is a rounding-level overrun from test work outside the execute budget | WARN, **fixed** (section 11) |
| F4 | The requirements.md §9 index read "set at Phase 3" for every ID; tasks.md held the real index | WARN, **fixed** (section 11) |

## 9. Test Evidence Summary

Taken from `test-report.md` (overall PASS, 3006 / 3006, no `PRODUCT_BUG`):
- Five mutations against existing gates all went red and were restored.
- 11 new tests (FR-1 *Identifiers kept*, FR-12, NFR-2, NFR-3 `model:`, NFR-6), each shown red first.
- Accepted gaps: runtime agent behavior (T11), P-8, runtime privacy and no-duplication, KZ-002 overstatement beyond file existence (Reviewer-checked at T8–T10), and Windows CRLF (CI).

The report is current: its HEAD (`7d633e3` + the coverage test) equals `18f2942`.

## 10. Agent Guide / Constitution Impact

| ID | Finding | Result |
|---|---|---|
| K1 | No `## Constitution Impact` block in `execution.md`; no module was created or reshaped | PASS |
| K2 | Root `AGENTS.md` *Skill Usage* (the `seo-audit` / `/akili-seo` line) and *Skill Governance* do not mention the OpenSEO bundle or the *adapted third-party with provenance* category. Still accurate, but incomplete | WARN: pending `/akili-archive` guide sync |
| K3 | The guide's "The free check" and the CHANGELOG's "a free connection check" state P-8 as fact while it is still UNVERIFIED. The command itself makes no such claim | WARN: settled by T11 |

## 11. Remediation

| # | Item | Class | State |
|---|---|---|---|
| 1 | F3: write the approved about 2,600 budget and the measured 2,618 into design.md:8 and :195 and tasks.md:24 | fix-now (spec) | **Done** in this validation. Correction closure: `grep "2,150"` over the spec folder leaves only the three annotated sites and `execution.md` history |
| 2 | F4: fill the requirements.md §9 index from tasks.md's Requirement ID Index | fix-now (spec) | **Done**. `grep -c "set at Phase 3" requirements.md` → `0` |
| 3 | C11 and the T7 advisories: number only repo-actionable moves as `OS-<n>`; record `OpenSEO: run`; keep `<reason>` in the fallback; run 2C.5 on a stop; define `seo-report` missing | follow-up proposal | Open |
| 4 | K3 and P-10: confirm or correct the "free check" (P-8) in the guide and CHANGELOG, and the "together" presence wording. If T11 refutes either, it is a Pivot for the guide, the CHANGELOG and `akili-seo.md` step 6 / 2C.1 | gated on T11 | Open |
| 5 | K2: mention the bundle and the new category in `AGENTS.md` *Skill Usage* and *Skill Governance* | pending archive | Open |
| 6 | Small doc and test polish: A3 in the CHANGELOG, command-page order, anchor fallbacks, README:7, the `install-cursor` comment | follow-up | Open |
| 7 | C10 (section 14 present without MCP), D7 (doctor exit 1 from home state), Windows CRLF left to CI | accepted | — |

## 12. Archive Readiness Recommendation

**Ready to archive**, with one condition: record T11 as an explicitly deferred maintainer check, since it is the only gate for:
- runtime consent behavior;
- P-8 (`whoami` is free), P-9 (OAuth prompt) and P-10 (presence detection);
- runtime privacy and no-duplication.

**Condition met:** Juan Carlos deferred T11 on 2026-12-20, and the deferral is recorded in `execution.md` (T11 DEFERRED entry). The remediation items marked follow-up go into a new proposal, not into this spec.

```text
/akili-archive changes/openseo-integration
```
