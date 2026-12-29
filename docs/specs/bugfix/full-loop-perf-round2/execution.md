# Execution: Full-loop performance, round 2

| Field | Value |
|---|---|
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Order | T1 → T2 → T3 |
| Implementer / Reviewer | Sonnet / Opus (author ≠ auditor); no named agent wrappers in this repo |
| Suite runner | Split runner in the session scratchpad; its count equals `node --test` (4,219 on the base) |

## T1: `/akili-specify`, bounded interaction rules

| Step | Result |
|---|---|
| Attempt 1 | Text applied, 9 clause tests |
| Red 1, base files | 9 of 9 fail: `missing heading: Bounded interaction` (7), `expected one line starting: - **Interaction cases**`, the same for `- **Bounded interaction.**` |
| Red 2, "never narrow" → "narrow" | 1d fails: `missing: After that gate, never narrow a clause to fit the design` |
| Evidence re-run, attempt 1 (Leader) | VERIFIED: task set 240/240, full suite 4,228/4,228 |
| Review, attempt 1 | **FAIL**, 1 issue: the Step 1.2 trigger test stayed green with the trigger inverted, and with the policy row's "at Step 1.2" removed |
| Attempt 2 | Test only. Needles cover verb, path, section and condition; the same weakness fixed in 1a, 1e, 2a and 2b |
| Red, attempt 2 | Trigger inverted: `missing: When the work has UI, read …`. Policy phrase removed: `missing: *Bounded interaction* at Step 1.2` |
| Evidence re-run, attempt 2 (Leader) | VERIFIED: 240/240 and 4,228/4,228; `git diff --check` clean |
| Review, attempt 2 | **PASS** |
| Bytes | `akili-specify.md` 62,288 (< 62,289); `context-loading.md` 7,479 (≤ 7,500) |
| Gate | `auto-approved (pre-approved mode)` |

**Recorded advisories** (none becomes a task):

- Two sentences are not pinned by a test: "The exact focus position and row order are not specified" and "Leave out longer chains of events".
- No example separates a keyboard-access obligation from a choice of focus target, so "accessibility clauses are never limited" can be read two ways.
- The docs page says "usable by keyboard" without "reachable", and omits the 10-check guide and the `none` line.
- The final checklist of `akili-specify.md` has no item for interaction cases; the cap leaves 1 byte.
- "Workers follow their persona and brief" only implies the old "Workers do not".

