# Validation Report — Design Template and Pre-Review Checks

**Verdict: PASS with warnings. No FAIL.** The shipped text meets every requirement that can be checked today. The measured effect on time and tokens (FR-6) is **pending**: it needs the benchmark rerun, owned by Juan Carlos, before the release.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/design-template-and-pre-review-checks` |
| Date | 2026-12-27 |
| Auditor | An independent subagent on `opus`; the Implementers ran on `sonnet` |
| Audited | `64bce1d..38bec65`, plus the record fixes in section 11. T6 came after the audit and had its own full review |

## 2. Summary

| Area | Result |
|---|---|
| Tasks | 6 of 6 done |
| Tests | 3933 pass, 0 fail |
| FR-1 to FR-5, NFR-1 to NFR-3 | PASS |
| FR-6, before the rerun | PASS |
| FR-6, after the rerun, and its criteria table | **PENDING** |
| Warnings | None open. W-1 is fixed by T6; W-2 (T3's rollback was not run) stays as a recorded deviation |

## 3. Task Completion

| Task | Result | Note |
|---|---|---|
| T1, T2, T4, T5, T6 | PASS | Reviewer PASS and evidence recorded |
| T3 | WARN | Closed on a 4th attempt the user authorized after a HALT. The rollback of Step 4 was not run (W-2) |

## 4. File Existence

PASS. Every surface in design §4 changed as listed. No persona, `digests.json`, `bin/` file or existing test changed.

## 5. Build Integrity

PASS. Full suite 2216 + 1717, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` succeed.

## 6. Requirement Coverage

| Requirement | Result | Evidence |
|---|---|---|
| FR-1, FR-2 | PASS | `/akili-specify` Steps 2.2 and 3.2 and its checklist; `/akili-constitution` Step 7 item 2; walk cases 1 to 4 |
| FR-3 | PASS | The gate's six rows, limits, order, brief and log line; walk case 5; row 3 as amended by T6 |
| FR-4 | PASS | *Review intensity*, its overrides and the re-run paragraph are identical to the text before T2 |
| FR-5 | PASS | Docs pages and CHANGELOG match the commands; no forbidden claim |
| FR-6, before the rerun | PASS | Five placeholders, no estimate, baselines equal to `progress.jsonl`, release guard tested |
| FR-6, after the rerun | **PENDING** | No post-fix benchmark has run |
| NFR-1 to NFR-3 | PASS | Read of the diff; 175 of 186 clause mutants killed; existing tests unedited |

No AI agent and no deployed surface: neither the eval gate nor the pre-deploy gate applies.

## 7. Linting & Code Quality (advisory)

- The sentence that opens Step 2 does not list the `NOT GREEN` exit, and "until the gate is green" does not fit row 5.
- The re-run paragraph, unchanged under FR-4, still names only `VERIFIED` and `MISMATCH`.
- No planned check is tied to "what is never dropped", and no owner is named when a later task adds a second source to an area.
- Older than this spec: `akili-execute.md` lines 69 and 329 say nothing else uses an attempt, while line 331 says a `MISMATCH` does; `docs/cli.md:536` says `update` does not overwrite without `--force`, but it does.

## 8. Design Conformance

PASS. Scope, non-goals and the measurable success criteria of the proposal hold. The proposal foresaw one docs page; four changed, as design §4 planned.

## 9. Test Evidence Summary

See `test-report.md`: 85 contract tests for this spec, 11 surviving mutants, each accepted with a reason.

## 10. Agent Guide / Constitution Impact

None. No module was created or reshaped.

## 11. Remediation

| # | Finding | State |
|---|---|---|
| W-1 | Gate row 3 ("lacks a check's result") comes before row 4 ("cannot run"). A report that says a check could not run, and so gives no result, can be sent back to the Implementer instead of making the Leader test why. No attempt is lost and no Reviewer starts. The approved requirement has the same wording | **Fixed by T6**, approved by Juan Carlos on 2026-12-27. Remedy: add "and does not say the check could not run" to row 3 in the requirement, the command and its docs page |
| W-2 | `execution.md` had no `## HALT: T3` block, and the rollback was not run | Block added with the six reports; the rollback is recorded as a deviation |
| W-3 | No `spawns:` line for T3, T4 and T5 | Added with the host's values |
| W-4 | T4 claimed both FR-6 scenarios | Limited to *Before the rerun* and the release guard, in `tasks.md` and `execution.md` |
| W-5 | `requirements.md` named the wrong task for the walk | Corrected |

## 12. Archive Readiness Recommendation

Ready to archive. FR-6 goes into the archive as pending. A release cut before the rerun must remove the CHANGELOG's Benchmark paragraph; a test fails if a placeholder is released.

Next command: `/akili-archive changes/design-template-and-pre-review-checks`
