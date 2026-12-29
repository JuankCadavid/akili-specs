# Execution: Full-loop performance regression

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Base | `9bb181c`, the commit before the first task |
| Baseline suite | 4,129 tests, 0 failures, at `2a66e1a` |
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Models | Leader Opus, Implementer Sonnet, Reviewer Opus |
| Personas | `.agents/` copied from the main checkout and updated with `doctor --agents --fix` |

## 2. Task Execution History

### T1: `/akili-execute` — PASS

- **Attempts:** 1. Implementer Sonnet, Reviewer Opus.
- **Files:** `akili-execute.md`; `execute-exceptions.md`; `docs/commands/akili-execute.md`; `docs/flow.md`; `test/full-loop-performance.test.js` (new); `test/trim-commands.test.js`
- **Requirements:** 2c, 2d, 2e, 4a to 4c, 5c, 6a, 6c, NFR-1, NFR-2
- **Implementer evidence:** the six named test files pass. Falsifier 1 (base files): `pass 2`, `fail 15`, "missing: Run each command once, or as often as the task asks"; the two passes are 6a and 6c. Falsifier 2 ("limits the audit"): 4c fails. Its first try at falsifier 1 placed no base file because of a shell error; the figures are from the corrected run.
- **Leader re-run:** full suite 4,146 pass, 0 fail (4,129 plus 17 new); 58,814 bytes; `git diff --check` clean; protected files unchanged against `9bb181c`; both rules files byte-equal to the judged text
- **pre-review gate:** VERIFIED
- **spawns:** Implementer 1, Reviewer 1. **checkpoints:** 0
- **Reviewer:** `STATUS: PASS`, no blocking finding
- **Correction logged:** T1's Falsifier and Disqualifier now except 6a and 6c, which keep base wording. Source: the Reviewer's first advisory. No scope change.

Advisories, recorded and not worked in:

| ID | Where | Note |
|---|---|---|
| A-1 | *Command-settled fields* | "such a Done criterion" can be read as "without a command the task wrote". Errs toward an extra review |
| A-2 | Step 2 loop | The row 3 branch does not name the missing falsifier red; the *Falsifier* bullet and *Gate* row 3 do |
| A-3 | *Gate* row 3 | No "or older", and no outcome when the author says a falsifier could not run |
| A-4 | `docs/flow.md`, `docs/commands/akili-execute.md` | Two shortenings: "or as often as the task asks", "or older" |
| A-5 | Test file | Two docs lines have no needle |
