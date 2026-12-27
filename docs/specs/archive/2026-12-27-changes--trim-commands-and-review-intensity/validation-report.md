# Validation Report — Trim two command prompts and make the review skip usable

**WARN: 0 FAIL, 0 BLOCKED, 3 WARN. Ready to archive. Two warnings (W-1, W-3) should be settled before a release, and one (W-2) waits for the benchmark rerun.**

## 1. Document Control

| Field | Value |
|---|---|
| Date | 2026-12-27 |
| Validated at | `58545e9`, against base `8d74473` |
| Auditor | A fresh opus agent that wrote none of the spec or the text; the Implementers ran on sonnet |

## 2. Summary

| Phase | Result |
|---|---|
| Tasks | PASS |
| Files | PASS |
| Build | PASS |
| Requirement coverage | WARN (W-2) |
| Quality | WARN (W-1, W-3) |
| Design conformance | PASS |

## 3. Task Completion

T1 to T5 are `[x]`, each with evidence and a final Reviewer PASS.

## 4. File Existence

All files of `design.md` §3 and §5 are present. Unplanned files are explained in `execution.md`: `akili-flow.json` (T2), `docs/commands/akili-constitution.md` (T4), `test/trim-commands-gaps.test.js` (test stage).

## 5. Build Integrity

Suite 3,910 of 3,910; `verify:cli`, `pack:dry-run` and `git diff --check` exit 0.

## 6. Requirement Coverage

| Requirement | Result | Evidence |
|---|---|---|
| FR-1, FR-2 | PASS | 15 execute lines and 3 specify lines of the base are gone, all of them intended rewrites or citation edits |
| FR-3, FR-4 | PASS | One test per clause; T5, 15 of 15 |
| NFR-1 | PASS | 58,792 and 58,671 bytes: 20.0% and 24.6% smaller |
| NFR-2, NFR-3, NFR-5 | PASS | No change in `bin/` or `.claude/templates/`; no result claimed |
| NFR-4 | WARN | Not measured |

## 7. Code Quality

**Findings**

| ID | Level | Finding | Fix | Disposition |
|---|---|---|---|---|
| W-1 | WARN | Condition 3 accepts test-file consumers that the re-run ran green. It does not require that the task left those tests alone, so a task can weaken the test that pins it and then close without a Reviewer. The base required `Consumers: none`. Not reported to JC before this report | Condition 3 gains "and that this task did not modify". `akili-execute.md` has 24 bytes left, so another line must shrink | Follow-up, due before a release. It changes FR-3, so it needs JC's approval |
| W-2 | WARN | NFR-4 has no result | Rerun the full loop | Follow-up, JC. A combined rerun cannot credit this spec alone |
| W-3 | WARN | Override (b) names "an API response", not a request. A new required field or stricter validation is caught only as a contract "something outside the task already reads" | "an API request or response" | With W-1 |

**Safer than before:** `full`, `lenses` and unmarked tasks can no longer skip, and condition 4 is new.

**4R advisories, carried forward (advisory only)**

| Group | Items |
|---|---|
| Rule, for the W-1 follow-up | No method to show that nothing "already reads" a symbol; an undeclared dependent gets no 4a line; "internal symbol" undefined; the pseudo-code and Step 2.3 item 2 omit the `Review` field |
| CHANGELOG, before the announcement | `npx` users and commands-only updates missing from the update step; the rest of override (b) missing from *What is always reviewed*; who confirms the Done criteria; unexplained terms; sizes to measure again at the release cut |
| Tests | Four new execute wordings, "Entry rungs" and the exact file sizes are not pinned; the structure tests are strict |
| Wording | *Effort Ceiling* broader than the base; `docs/flow.md` line 495 on Antigravity; "resumes a task" |

## 8. Design Conformance

Conforms. Figures agree across the documents. The sweep for superseded values found them only as history.

## 9. Test Evidence Summary

See `test-report.md`: one product bug found and fixed.

## 10. Agent Guide / Constitution Impact

None. The `AGENTS.md` lines on the predicate and the references are still true.

## 11. Remediation

Info items fixed on 2026-12-27: resolved markers and final totals in `execution.md`, the contracts sentence in `design.md` §4.

## 12. Archive Readiness Recommendation

**Ready.** W-1 and W-3 go to one follow-up proposal; W-2 to the rerun. JC directed test, validation and archive on 2026-12-27; the three warnings are assigned, not accepted on JC's behalf.
