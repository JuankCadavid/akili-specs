# Archive Summary: Trim two command prompts and make the review skip usable

**Delivered, not measured. Both commands are at least 20% smaller, and a low-risk task that proves itself can close without a Reviewer. Measured on 2026-12-27 after the archive: no saving. Execute used 65.1% more tokens and 68.1% more time than the baseline, and no task was skipped (figures and caveats in `CHANGELOG.md`).**

## 1. Document Control

| Field | Value |
|---|---|
| Branch | `feat/trim-commands-review-intensity` (local only: not pushed, no PR) |
| Base | `8d74473` |
| Approval Mode | `pre-approved` (JC, 2026-12-27) |

## 2. Original Spec Path

`docs/specs/changes/trim-commands-and-review-intensity/`

## 3. Archive Date

2026-12-27

## 4. Final Status

5 of 5 tasks. Validation **WARN**: 0 FAIL, 3 WARN, each assigned below.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1, FR-2 | Five Reference files read at a stated moment; no rule lost |
| FR-3, FR-4 | New *Review intensity* predicate; skips stay visible |
| NFR-1 | `/akili-execute` 73,520 → 58,792 bytes; `/akili-specify` 77,862 → 58,671 |
| NFR-5 | CHANGELOG entry with baseline, targets and placeholders |
| NFR-4 | **Open** |

## 6. Files Changed

Two commands, five new References and one `SKILL.md`, `CHANGELOG.md`, four docs pages, `assets/flow/akili-flow.json`, two new test files, six repointed ones and two frozen fixtures.

## 7. Test Evidence

3,910 of 3,910. One product bug (four citations without a target) found and fixed. Held-out walkthrough 15 of 15.

## 8. Validation Summary

See `validation-report.md`.

## 9. Follow-Ups

| Item | Owner | When |
|---|---|---|
| W-1, W-3: a task that edits the test pinning it can skip review; API requests are not named in override (b). One Lite proposal, with the other rule advisories | JC approved the wording on 2026-12-27; applied in `quick/review-predicate-w1-w3`. The other rule advisories stay open | Done |
| W-2: rerun the full loop and fill the placeholders. A test fails if a release keeps them | JC | Before a release |
| CHANGELOG wording for `npx` and commands-only updates; measure the sizes again | JC | Before the announcement |
| Merge with `feat/loop-performance-routing` and `feat/design-template-pre-review-checks`. The second one freezes the *Review intensity* text this spec changes, and `akili-execute.md` has 24 bytes left | whoever merges second | At merge |
| Kaizen items wait for the apply phase on `dev` | JC | Next apply pass |

## 10. Historical Notes

JC made three decisions during the run: the 20% size limit and the 2% target; the always-review rule for stored data, events and API responses; the fix of the moved citations. The command prompt is about 4% of the execute tokens, so the expected saving is small.

## 11. Diagrams

None.
