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

### T2: The policy, its links and the release note — PASS

- **Attempts:** 2. Implementer Sonnet, Reviewer Opus.
- **Files:** `context-loading.md` (new) and `SKILL.md` of `software-architect`; the *Token Optimization* line in three commands; one clause in `design-routing.md`; `docs/flow.md`; `docs/skills/software-architect.md`; `CHANGELOG.md`; tests, closed list, packaged file count
- **Requirements:** 1a to 1e, 2a, 2b, 4a, 4b, 5a, NFR-1 to NFR-3
- **Attempt 1:** falsifier (base files, policy removed): 12 pass (10 are T1's, 2 hold base facts), 16 fail, "expected one line starting: | What each phase and role loads". Leader re-run: 4,206 pass.
- **Reviewer, attempt 1:** `STATUS: FAIL`, one issue: the *Execute* pre-deploy rows named the wrong owner section and left out LITE reads.
- **Attempt 2:** rows corrected, catch-all rows added, owner tests now check that the owner's text holds the rule, LITE rows L1 to L8 asserted.
- **Red, attempt 2:** against the previous two rules files, 9 of 32 fail, "Execute: no row `pre-deploy-gate.md` / `size-routing.md`, *Live software* and *Close*".
- **Leader re-run, attempt 2:** 4,210 pass, 0 fail; `verify:cli` OK; the policy is in the package; sizes 58,805 / 62,220 / 7,496 bytes; protected files unchanged against `7ab4d1b`; `git diff --check` clean
- **pre-review gate:** VERIFIED, both attempts. **checkpoints:** 0
- **Reviewer, attempt 2:** `STATUS: PASS`
- **Blind walkthrough** (on attempt 1's text, answers written first): 14 of 14. It found one undecided point, whether the task that writes the record may also compare it; the record now says so.

| ID | Advisory, recorded and not worked in |
|---|---|
| A-2 | The shortened `/akili-validate` line is not on the `trim-commands` closed list, which tracks only specify and execute. No rule was lost. |
| A-3 | The CHANGELOG test requires the "No gain has been measured" sentence but would not catch a gain claimed elsewhere in the entry. Closed in part by the gaps file, for a list of words. |

## 3. Budget

| Row | Estimate | Actual |
|---|---|---|
| Tasks | 2 | 2 |
| Authored lines | 110 | 105 |
| Review rounds | 4 | 4 |
| Test lines | 300 | 554, 109 of them from the test phase |
| Prose lines | 30 | 32 |

`budget note:` test lines passed the estimate. No stop threshold applies to that row. The later additions cover Reviewer and mutation findings.
