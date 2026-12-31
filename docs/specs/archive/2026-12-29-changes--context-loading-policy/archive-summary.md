# Archive Summary: Context Loading Policy

**Delivered, not measured. One file says what each phase and role loads, and later UI tasks can skip two Impeccable files. A small UI spec can cost more than before; the benchmark has to show the result.**

## 1. Document Control

| Field | Value |
|---|---|
| Branch | `perf/full-loop-regression` (local only: not pushed, no PR) |
| Base | `7ab4d1b` |
| Approval Mode | `pre-approved` (JC, 2026-12-29) |

## 2. Original Spec Path

`docs/specs/changes/context-loading-policy/`

## 3. Archive Date

2026-12-29

## 4. Final Status

2 of 2 tasks. Validation **WARN**: 0 FAIL, 6 findings, 5 fixed.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1, FR-2 | `context-loading.md`, linked from `software-architect`, `docs/flow.md` and three commands |
| FR-3 | The craft and polish record, `impeccable-bridge` 2.4. It closes W-2 of `bugfix/full-loop-performance-regression` |
| FR-4 | The Reviewer rows |
| FR-5 | Rule 6; the owner files are unchanged |
| NFR-1 to NFR-3 | Caps, closed list, docs and CHANGELOG |

## 6. Test Evidence

4,219 of 4,219; 29 mutations caught; blind walkthrough 14 of 14.

## 7. Follow-Ups

| Item | Owner | When |
|---|---|---|
| Rerun the full-loop benchmark | JC | Before claiming any gain |
| F-1: let Step 0 skip the record's subsection when it reads the design file | JC | Next proposal |
| `akili-execute.md` has 11 bytes left under its cap | whoever edits next | Next edit |
| Advisories A-1 to A-3 | JC | With the next edit of those files |
| Kaizen items wait for the apply phase on `dev` | JC | Next apply pass |
