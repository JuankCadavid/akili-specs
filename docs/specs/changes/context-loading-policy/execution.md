# Execution: Context Loading Policy

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/context-loading-policy` |
| Base | `7ab4d1b` |
| Baseline suite | 4,178 tests, 0 failures |
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Models | Leader Opus, Implementer Sonnet, Reviewer Opus |

## 2. Task Execution History

### T1: The craft and polish record — PASS

- **Attempts:** 2. Implementer Sonnet, Reviewer Opus.
- **Files:** `design-routing.md`; bridge `SKILL.md`; `akili-constitution.md` Step 4; `docs/skills/impeccable-bridge.md`; `docs/commands/akili-constitution.md`; `test/context-loading-policy.test.js` (new); pins in three test files
- **Requirements:** 3a to 3e, 5a
- **Attempt 1:** eight named test files pass. Falsifier (base files): 3 pass (3e, 5a, the vendored-parts guard, which keep base wording), 7 fail, "missing heading: Craft and polish record". Leader re-run: 4,188 pass (4,178 plus 10 new).
- **Reviewer, attempt 1:** `STATUS: FAIL`, three issues: a record usable before its Reviewer passed; items of both files left out; copied token values that go stale.
- **Attempt 2:** the committed `Compared:` line, the value named and not copied, a longer list. The first copy used a stale draft; it was replaced and checked byte for byte. The Implementer then found four more missing items, so an item is now defined as every instruction sentence and the lists no longer limit it.
- **Reds, attempt 2:** against attempt 1's text, 4 of 10 fail (3c twice, 3d, docs). The item-definition needle was seen red against the intermediate text of attempt 2.
- **Leader re-run, attempt 2:** 4,188 pass, 0 fail; protected files unchanged against `7ab4d1b`; `git diff --check` clean
- **pre-review gate:** VERIFIED, both attempts. **checkpoints:** 0
- **Reviewer, attempt 2:** `STATUS: PASS`
- **Correction logged:** DD-6 now states the user-installed limit. Source: the Reviewer's advisory.

| ID | Advisory, recorded and not worked in |
|---|---|
| A-1 | With parallel tasks in one tree, a broad `git add` could commit another task's unreviewed `Compared:` line |
