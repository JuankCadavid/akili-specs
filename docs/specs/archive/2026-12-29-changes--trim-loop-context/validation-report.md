# Validation Report — Trim the context that each phase loads

**Current verdict: see section 14 (re-validation).** First-round verdict: FAIL. Two small defects, each with one right fix (FR-1b and FR-3a). Everything else passes, with one WARN (FR-2a). Not ready to archive until both are fixed and re-checked.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-loop-context` |
| Base / work | `6cad331` / `f73c50d` (tree clean before this report) |
| Validator | Independent session, wrote none of the work |
| Approval Mode | pre-approved. No UI, no deployment, `AI Agent: no` |
| Design review, eval gate, pre-deploy gate | Not applicable |

## 2. Summary

- No gate, hard stop, attempt limit, reviewer, evidence or approval rule was found lost in the text comparison.
- One rule is no longer loaded by one reader in time: the telemetry and update-check prefix for the execute Leader's engine call.
- The measuring script leaves out one unconditional load in the constitution phase.
- Full suite 4330 of 4330. Install and update work.

## 3. Task Completion

| Task | Result | Note |
|---|---|---|
| T1, T2, T4, T5 | PASS | Marked `[x]`; ledgers at 0 problems |
| T3 | WARN | The DD-8 Leader brief (FR-3a below) |
| T6 | FAIL | Route list incomplete (FR-1b) |
| T7 | PASS | CHANGELOG table matches the script output |

## 4. File Existence

All new files of design section 4 exist. No file was deleted. Every reference path and section named with a `section *X*` pointer resolves (own script; the only unresolved names belong to untouched skill folders outside `software-architect`, `impeccable-bridge` and `kaizen`).

## 5. Build Integrity

| Command | Result |
|---|---|
| `node --test --test-concurrency=6` | 4330 pass, 0 fail |
| `npm run verify:cli` | exit 0 |
| `npm run pack:dry-run` | exit 0 |
| `git diff --check 6cad331 HEAD` | exit 0 |

## 6. Requirement Coverage

| Clause | Verdict | Evidence |
|---|---|---|
| FR-1a | PASS | `phase-load.js` run at `6cad331` and on the tree: bytes, tokens, per file, load count |
| FR-1b | **FAIL** | `akili-constitution.md` line 163 has the PRD written "following `cognitive-doc-design`". The script counts that same wording for validate and archive, but not for constitution (3,429 bytes) |
| FR-1c | PASS | `test/phase-load.test.js`: ceiling = achieved × 1.02 |
| FR-2a | WARN | specify −17.0 %, execute −16.1 %, validate −5.7 % against "about 20 %". Real figures are recorded. A reason is given for validate, only "nearly" for specify and execute. The validate reason is not fully shown: it still loads the whole bridge `SKILL.md` (27,286 bytes) |
| FR-2b | PASS | 50,429 ≤ 54,000; 50,374 ≤ 50,800; caps 62,289 and 58,816 unchanged |
| FR-2c | PASS | Own extraction of the base block, list indent of 3 removed, equals `akili-tasks-gate.sh`; installed copies `cmp` equal and executable |
| FR-2d | PASS | Each new pointer has trigger, file, section and fallback, directly or through the *Reference files* rule of specify and execute |
| FR-3a | **FAIL** | Loss L-1 below |
| FR-3b | PASS | Five ledgers: 248, 101, 238, 251, 83 rows, 0 problems; coverage 26 files, 0 uncovered. That a Reviewer judged every row rests on `execution.md` only |
| FR-3c (BUT not weaker) | PASS | No gate, hard stop, limit, threshold, override, reviewer or evidence rule found weaker. L-1 is a privacy prefix, counted under FR-3a |
| FR-3d | PASS | Cited block names resolve, including "Step 8F host-data table" |
| FR-3e (and BUT) | PASS | Removed test names are renames or merged copies; assertion counts did not fall except `tasks-gate` (the extraction asserts, replaced by source-file asserts). The mandate sentence is now required once in execute, not twice: the second copy was a repeat |
| FR-4a | PASS | Default words searched in the four full-route commands, test, resume, audit; hits carry or point to their exception |
| FR-5a (and BUT) | PASS | `akili-test.md` line 185 names every stop of the clause; line 66 keeps the Tester model stop |
| FR-5b | PASS | `akili-resume.md` line 71, all conditions and "ask as shown" otherwise |
| FR-5c | PASS | `akili-audit.md` lines 41 and 129. Observation O-1 |
| FR-5d | PASS | Download, push and hard stops keep their own approval in the three rules |
| NFR-1 | PASS | `git diff --exit-code` on the four paths: 0 |
| NFR-2 | PASS | See walk of install below |
| NFR-3 | PASS | CHANGELOG has the before and after table, says no run has measured a gain, names the `doctor --agents --fix` path |

## 7. Losses found

Method: every sentence of the base rule files holding a limit, number, stop, approval, "never", "must", "only" and similar was extracted (2,605). The 718 not present word for word were read beside their closest present sentence. About 90 other changed sentences were sampled at random (fixed seed) across the files. The ledger tool was not used for this.

### L-1 (FAIL)

| | Text |
|---|---|
| Base and present, `impeccable-bridge/SKILL.md` *Privacy and consent* | "Prefix every launcher run an AKILI step makes or directs, including Impeccable's Setup `context` call, with `IMPECCABLE_NO_UPDATE_CHECK=1`, unconditionally" (and `DO_NOT_TRACK=1` unless opted in) |
| Present, `akili-execute.md` line 194 | The Leader reads "*Step 0* with *Engine state* and *Routing sections per phase*, and run *Step 0* once" |

The Leader now runs Step 0, which can run `<launcher> engine-probe` (the download) after consent. Neither Step 0 nor the listed sections state the prefix. `context-loading.md` does not add it. At the base the worker that ran Step 0 had the whole bridge loaded.

### Not counted as losses

- O-2: the `**Falsifier:**` sentences of brief clauses (a) to (d) in execute were removed. Each restated its clause.
- The persona preambles changed outside owned sections, so `doctor --agents --fix` leaves old preambles in projects. The old text carries the same duties.

## 8. Walks

### Pre-approved Standard run with UI

| Phase | Reads | Exists | Contradiction |
|---|---|---|---|
| constitution | command; brainstorming; toolkit; bridge and routing row; architect; diagram; `stack-detection.md`; `backend-routing.md`; `constitution-hooks.md` *Common*, *Claude Code*; script copied | Yes | None. `cognitive-doc-design` not measured (FR-1b) |
| specify | command; `context-loading.md`; `size-routing.md`; `pre-deploy-gate.md` *When it applies*; premise ledger; verification; bridge; judgment-day | Yes | None |
| execute | command; `context-loading.md`; `leader.md`; `execute-exceptions.md` *Proportion*, *Skip record*, *Forward spec edits*; bridge *Step 0* and routing; personas; Implementer reads bridge by path (*UI Implementer*) | Yes | L-1 at the Leader's Step 0. Implementer persona, `leader.md` and bridge agree on "read by path" |
| test | command; bridge; `evaluation-gate.md`; `pre-approved` rule | Yes | None |
| validate | command; bridge; `evaluation-gate.md`; *Findings under `pre-approved`* | Yes | None |
| archive | command Step 1.1; `kaizen` `SKILL.md`; on the apply-capable branch `apply-mode.md` | Yes | None. The backlog offer points to Step 1.1 |

### Gated LITE bug fix

| Step | Reads | Exists | Contradiction |
|---|---|---|---|
| propose (unchanged) | *Bug Track*, diagnosis approval | Yes | None |
| specify | `size-routing.md` *Routes*, *LITE gate*, *Specify cases*; `specify-modes.md` *Bug Mode* | Yes | None; regression test still mandatory (command line 59, checklist line 497) |
| execute | *LITE Profile* sections of `size-routing.md`; personas, template fallback | Yes | None |
| validate, archive | waived-review rule; HITL lesson menu; `apply-mode.md` only on the apply-capable branch | Yes | None |

### Install and update

| Check | Result |
|---|---|
| `install --tool all` in an empty HOME, then `doctor` | 0 MISSING, 0 DIFFERS |
| Seven new files | Present in Claude, OpenCode, Antigravity (3 roots) and the shared `.agents/skills` of Codex, Cursor and Grok CLI |
| `--tool grokbot` | All seven present; doctor clean |
| Install of `6cad331`, then new `doctor` | Changed files reported `DIFFERS` |
| Then new `update --tool all` | Overwritten, new files present, doctor clean |
| Old personas, `doctor --agents --fix` | Owned sections equal to the new templates |

## 9. Linting and Code Quality

No linter is defined. Advisory only:

- O-1: `design-evaluation.md` step E7 still says "Offer routes"; the command's pre-approved rule wins but E7 does not point to it.

## 10. Design Conformance and Test Evidence

The work follows design sections 4 and 5 and DD-8. No `test-report.md` exists; the suite run above is the evidence. The class "an agent follows the shorter text differently" has no automated check (accepted risk in `requirements.md`).

No `## Constitution Impact` notes.

## 11. Remediation

| ID | Fix |
|---|---|
| L-1 | `akili-execute.md` line 194: replace "*Step 0* with *Engine state* and *Routing sections per phase*" with "*Step 0* with *Engine state*, *Launcher form*, *Privacy and consent* and *Routing sections per phase*". In `scripts/phase-load.js` (execute, bridge entry) add `"Launcher form", "Privacy and consent"` to the section list and update the quoted sentence |
| FR-1b | In `scripts/phase-load.js`, constitution list, add `file(S("cognitive-doc-design"), 1, [C("constitution"), "Write the document following `cognitive-doc-design`"]),` |
| Figures after both | constitution 274,248 → 188,574 (−31.2 %); execute 501,712 → 422,905 (−15.7 %); total 1,141,771 → 927,278 (−18.8 %). Update `ACHIEVED` and the base total in `test/phase-load.test.js`, the CHANGELOG table, `execution.md` and the base figure in `design.md`. `akili-execute.md` becomes 50,414 bytes |
| FR-2a (WARN) | Add to `execution.md` under *Result*: "specify and execute miss about 20 %: what remains are obligations that FR-3 keeps; validate still loads the whole bridge `SKILL.md`, and splitting it by phase is a follow-up." |
| O-1 (optional) | In E7 add "(pre-approved: record the route, offer nothing)" |

The head figures above were measured on a temporary copy with both fixes. The base total is derived as 1,138,342 + 3,429. The suite was also run on that copy: 4323 pass, 5 fail in tests that need a git repository (the copy has none); re-run in the worktree after the fix.

## 12. Commands Run

`git diff --stat 6cad331 HEAD`; full suite on the tree; `verify:cli`; `pack:dry-run`; `git diff --check`; `phase-load.js` at base and tree; `line-ledger.js` for T1 to T5 and `--coverage`; NFR-1 diff; own sentence-comparison, pointer and hook-script scripts; `install`, `doctor`, `update`, `doctor --agents --fix` in temporary folders.

## 13. Open Items and Archive Readiness

- Fix L-1 and FR-1b, then repeat the ledger check, `phase-load`, and the suite.
- `accepted by default (pre-approved mode)`: FR-2a WARN.
- Still owed outside this spec: JC's next benchmark; no token gain is claimed.

**Recommendation: do not archive yet.**

## 14. Re-validation (uncommitted fixes, delta only)

**Verdict: PASS with one WARN.** Ready to archive once the suite running in the tree is green.

| Row | Before | Now | Evidence |
|---|---|---|---|
| FR-1b | FAIL | PASS | `cognitive-doc-design` counted; base 1,141,771, tree 927,278 |
| FR-3a (L-1) | FAIL | PASS | `akili-execute.md` line 194, the only launcher mention in the command, names *Launcher form* and *Privacy and consent* before *Step 0* runs; Route and pin updated |
| FR-2a | WARN | PASS | Real figures and the reason are recorded in `execution.md` |
| FR-2b | PASS | PASS | `akili-execute.md` 50,414 of the 50,800 limit |
| T3, T6 | WARN, FAIL | PASS | Follow from the rows above |
| Figures | n/a | WARN | Script output, CHANGELOG, `execution.md` table, `design.md` DD-8 and the tests agree. `execution.md` line 60 still says `akili-execute.md` 50,374 |

**Fix for the WARN:** in `execution.md` line 60, replace "`akili-execute.md` 50,374 of 58,816" with "`akili-execute.md` 50,414 of 58,816".

The older figures in `proposal.md` and in sections 2 and P-5 of `design.md` are the ones the judges saw, as DD-8 states.

Checks: `phase-load.js` at tree and base; `test/phase-load.test.js` and `test/impeccable-bridge.test.js`, 28 of 28 pass. The full suite was not started by this re-validation and its result is not included here.
