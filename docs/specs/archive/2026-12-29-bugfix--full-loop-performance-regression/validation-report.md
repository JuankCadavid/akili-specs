# Validation Report — Full-loop performance regression

**WARN: 0 FAIL, 0 BLOCKED, 5 WARN. Three are fixed. W-2 is for JC to accept or follow up. Ready to archive.**

## 1. Document Control

| Field | Value |
|---|---|
| Date | 2026-12-29 |
| Validated at | `e5f890a` against `9bb181c`; the W-1 fix came after and was reviewed on its own |
| Auditor | A fresh Opus agent that wrote none of the text |

## 2. Summary

| Phase | Result |
|---|---|
| Tasks | WARN (W-3, W-4), fixed |
| Files, build, design | PASS |
| Requirement coverage | WARN (W-1 fixed, W-2 open) |
| Quality | WARN (W-5) |

## 3. Task Completion

T1 to T3 are `[x]`, each with evidence and a final Reviewer PASS. T1 was reopened once for W-1.

## 4. File Existence

Every file of `design.md` section 2 is changed, plus the Tester's test file.

## 5. Build Integrity

Suite 4,178 of 4,178. `akili-execute.md` 58,815 of 58,816 bytes; `akili-specify.md` 62,272 of 62,289.

## 6. Requirement Coverage

Every clause has shipped text and a test or a diff check.

| JC's ask | Result |
|---|---|
| Task bundling | Delivered |
| One falsifier run, suites once, one Leader re-run | Delivered |
| Later UI tasks load one or two references | **Partly**: W-2 |
| Whole Reviewer brief in the message | Delivered |
| Skip claims a command can settle | Delivered |

**Must keep: PASS.** The five skip conditions, overrides (a) to (g), the never-waived re-run, the LITE exclusion, the 3-attempt ceiling and the deploy target check are identical to the base. `size-routing.md`, `pre-deploy-gate.md`, the personas and vendored Impeccable have an empty diff.

## 7. Code Quality

| ID | Finding | Disposition |
|---|---|---|
| W-1 | The skip run did not say to undo the falsifier's change | Fixed, tested, reviewed |
| W-2 | `craft-floor.md` and `polish.md` are skipped only when a design file records their checks, and no AKILI step records them today. A later UI task normally reads one or two playbooks plus those two files | Open, JC. A new worker has never read them, so skipping them without a record would drop craft checks |
| W-3 | T3's Disqualifier held as written, because 6b keeps base wording | Fixed |
| W-4 | Budget rows and spawn figures missing from the log | Fixed |
| W-5 | The Implementer persona lets a checkpointed task carry an older red; the command now asks for a red on the final code | None now. The command wins; the worst case is one continuation |

Advisories A-1 to A-17 are in `execution.md`.

## 8. Design Conformance

Conforms.

## 9. Test Evidence Summary

See `test-report.md`.

## 10. Agent Guide / Constitution Impact

None. The `AGENTS.md` lines on the harness and the routes are still true.

## 11. Remediation

W-1, W-3 and W-4 are done.

## 12. Archive Readiness Recommendation

**Ready.** W-2 and the benchmark rerun go to JC as follow-ups.
