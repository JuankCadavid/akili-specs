# Execution log: Trim the context that each phase loads

| Field | Value |
|---|---|
| Mode | pre-approved; routine gates logged as `auto-approved (pre-approved mode)` |
| Implementers / Reviewers | `opus` / `sonnet` (author and auditor differ) |
| Wave 1 | T1 to T5 in parallel, one owner per file |

## T1 Constitution — PASS, attempt 2

- `akili-constitution.md` 152,103 → 80,585 bytes (target 78,000, missed: the rest is obligations). New: `constitution-routing.md`, `constitution-hooks.md`, `akili-tasks-gate.sh` (byte-equal to the old block without its indentation, checked with `cmp` by author and Reviewer).
- Attempt 1 `FAIL` (241 of 241 rows): the plan-gated model ids and the duty to flag stale registry entries had moved behind the Fallback trigger, which a successful `akili routing` run never fires. Both are back in the command, each with a test.
- Attempt 2 `PASS`. Ledger 248 rows, 0 problems.

## T2 Specify — PASS, attempt 2

- `akili-specify.md` 62,288 → 50,429 (target 45,500, missed; under the FR-2b limit of 54,000). `specify-premise-ledger.md` 9,377, `specify-verification.md` 10,257, `specify-modes.md` 11,580 (triggered sections).
- Attempt 1 `FAIL` (115 rows): the single-definition rule of the Premise Ledger was lost; "offer to drop a level" had no `pre-approved` outcome (FR-4).
- Attempt 2 `PASS`. The Leader then added the Reviewer's wording "as under **Fix only**" to Step 2.5.

## T3 Execute and Leader — PASS, attempt 1

- `akili-execute.md` 58,814 → about 49,500 (target 45,500, missed; under the limit of 50,800). `leader.md` 38,456 → about 21,300 (target 26,000). New: `leader-dispatch.md`.
- `PASS` (235 rows). Three advisories were one phrase each in the Reviewer's words, inside the task's files; the Leader applied them and updated the ledger and one pinned phrase.
- The LITE bug test now reads the rule in `specify-modes.md` *Bug Mode*, where T2 moved it, and also pins the pointer.

## T4 Bridge, validate, archive, kaizen — PASS, attempt 2

- Bridge 34,171 → about 31,300 bytes (target 25,500); `design-routing.md` 20,629 → 19,748 (16,500); `akili-validate.md` 23,236 → 20,695 (18,000); `akili-archive.md` 23,222 → 18,259 (17,500); `kaizen/SKILL.md` 32,488 → 19,421 (19,500), plus `apply-mode.md` 6,694. New: `bridge-exceptions.md`. Five targets missed: the rest is closed tables and obligations.
- Extra step inside the scope: the bridge now says which sections of `design-routing.md` each phase reads, so no phase reads the whole file. It saves more than tighter wording would.
- Attempt 1 `FAIL` (242 rows): the archive branch gate had lost "by comparing the checked-out branch", so a spec branch could read as writable; four rows of the new table lacked sections their phase needs.
- Attempt 2 `PASS`.

## T5 Personas and FR-5 — PASS, attempt 2

- `implementer.md` 14,549 → 13,251 (target 11,700); `reviewer.md` 13,416 → about 11,700 (10,700). `/akili-test`, `/akili-resume` and `/akili-audit` ask no optional question under `pre-approved`; none of them grew.
- Attempt 1 `FAIL` (82 rows): T5's own files were sound, but the bridge still named `/akili-validate` as "the one step" that skips the engine question. The Leader applied the Reviewer's text in the bridge, with two pins, and two advisories.

## DD-8 The bridge loaded by role (T4 continuation) — PASS, attempt 2

- Reason: T6 measured execute at only −5 %. The r4 transcripts show both UI Implementers loading the whole bridge as a skill. A UI Implementer now reads about 10 KB by path instead of about 42 KB. New: `evaluation-gate.md`.
- Attempt 1 `FAIL`: the brief did not name the *UI Implementer* section; *Privacy and consent* was read too late; three files stated different fallbacks; the consent default was stale. Attempt 2 `PASS`.

## T6 Measurement and shared tests, T7 Docs — PASS, attempt 2

- Attempt 1 `FAIL`: the base counted two reads that no rule made, which flattered the result. Corrected, validate had grown by 5 %, because the new table always sent it to sections it had never needed. The Leader and validate now read them on a trigger.
- Shared tests: 210 rewrite rows, each with its present text asserted in its file. Caps unchanged at 62,289 and 58,816.

## Result

| Phase | Bytes before | Bytes after | Change |
|---|---|---|---|
| constitution | 274,248 | 188,574 | −31.2 % |
| specify | 186,323 | 154,559 | −17.0 % |
| execute | 501,712 | 422,905 | −15.7 % |
| validate | 120,349 | 113,437 | −5.7 % |
| archive | 59,139 | 47,803 | −19.2 % |
| total | 1,141,771 | 927,278 | −18.8 % |

Headroom: `akili-specify.md` 50,429 bytes of 62,289; `akili-execute.md` 50,414 of 58,816. The goal of about 20 % is met for the whole and for constitution and archive, not fully for specify and execute, and **not for validate**: it needs the bridge and the evaluation gate, and what is left there are obligations. No rule was dropped to reach a figure.
Specify and execute miss about 20 %: what remains are obligations that FR-3 keeps. Validate still loads the whole bridge `SKILL.md`; splitting it by phase is a follow-up.

## Validation fixes

- FR-3a `FAIL`: the Leader ran *Step 0* without reading *Launcher form* and *Privacy and consent* (`IMPECCABLE_NO_UPDATE_CHECK=1`, `DO_NOT_TRACK=1`). Both sections are now named, with a test.
- FR-1b `FAIL`: `cognitive-doc-design` was not counted for constitution. Counted in both revisions; every figure above is the corrected one.

## Runtime events (no attempt consumed)

- Shared scratchpad: T2 ran T1's `build.py` once by mistake. T1 regenerated its files from its own inputs and checked them again. Every agent then used its own temporary folder.
- T4 started the full suite by a shell glob error while other agents worked and stopped it after about three minutes. No measurement was taken in that window.
- Design correction: DD-4 pointed to `docs/model-routing.md`, which is not installed in projects. Corrected in `design.md` and in every task.
- T5 stalled at 17:19 (no process, no new record for 18 minutes). It was stopped and resumed with its context; no file had changed.
- Another tool on the computer ran `npm test` in this worktree at 17:37. It changed no file. No measurement was taken then.
