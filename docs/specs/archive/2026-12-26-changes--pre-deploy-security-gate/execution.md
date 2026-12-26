# Execution: Pre-Deploy Security and Observability Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/pre-deploy-security-gate` |
| Leader | Claude Opus 5.6 (session model, T1) |
| Implementer / Reviewer | Sonnet / Opus, general-purpose agents that read the `.agents/` personas (no Step 8E wrappers in this repository) |
| Personas | `doctor --agents --fix --allow-branch` before the first spawn: no blocking drift |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-26)` |

## 2. Task Execution History

### T1 — Define the gate and wire the six commands · PASS (attempt 2) · 2026-12-26

- **Files:** `software-architect/references/pre-deploy-gate.md` (new), `software-architect/SKILL.md`, `akili-{constitution,specify,execute,test,validate,archive}.md`, `test/pre-deploy-gate.test.js` (new), `test/install-cursor.test.js`, `test/ai-agent-guardrails-evals.test.js`.
- **Requirements:** FR-1 to FR-8, NFR-1, NFR-2.
- **Red run:** 43 of 43 red before the text, first `ENOENT ... references/pre-deploy-gate.md`.
- **Clarification during attempt 1 (single answer, spec updated first):** the Implementer reported that a deploy which opens traffic waited for a verdict that comes only after every task is closed. It is now a release step in `design.md`, after validation, never a task. A surface with no safe target cannot reach `CLEARED`, and the gate has no waiver.
- **Attempt 1 — Reviewer FAIL, 4 issues:** (1) a `PENDING` control had no way to become `CLEARED`; (2) the secrets ban covered one section of `docs/infrastructure.md`, not the file; (3) a missing reference with an absent row had no outcome in `/akili-validate`; (4) 21 of 23 mutations stayed green, among them inverted rules.
- **Attempt 2 — Reviewer PASS:** all four fixed; 25 of 26 mutations red.
- **Falsifiers:** all five of the task observed red in scratch copies, plus the 11 inversions the Reviewer listed.
- **Evidence re-run by the Leader:** `VERIFIED`. Full suite 3465 of 3465 on attempt 1; on attempt 2 the three focused files, 116 of 116, and one spot mutation red. The Implementer's shards: 3476 of 3476.
- **Disqualifier walks (Reviewer):** new webhook API, in-place change to a live public read-only API, static site, worker, Lite bug fix, legacy spec, library: each has one defined outcome.
- **ADVISORY:** the G3.2 evidence cell contradicted the wildcard rule the Leader had just added: corrected in the design, the reference and the test. Open, recorded: no test pins "redacted evidence" in `/akili-test` Phase 4.
- **spawns:** implementer 22 calls over 3 turns, 163,406 tokens, ended complete; reviewer 13 calls over 2 turns, 152,431 tokens, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`.

### T2 — Document the gate · PASS (attempt 2) · 2026-12-26

- **Files:** `docs/commands/akili-{constitution,specify,execute,test,validate,archive}.md`, `docs/skills/software-architect.md`, `docs/flow.md`, `docs/overview.md`, `CHANGELOG.md`, `test/pre-deploy-gate.test.js`.
- **Requirements:** FR-9, NFR-1.
- **Red run:** 10 of 10 new FR-9 assertions red before the text (`# pass 56 # fail 10`).
- **Attempt 1 — Reviewer FAIL, 1 issue:** `docs/flow.md` said CORS is for "named origins only or off" and left out the wildcard exception of G3.2.
- **Attempt 2 — Reviewer PASS:** the Leader applied the Reviewer's wording as given, with one assertion. The `CHANGELOG.md` *Changed* line now also covers an absent gate and specs validated before this version.
- **Evidence re-run by the Leader:** `VERIFIED`, in `test-report.md` §2.
- **T1 advisory closed here:** "redacted evidence" in `/akili-test` is now pinned.
- **ADVISORY:** none open.
- **spawns:** implementer 9 calls, ended complete; reviewer 7 calls over 2 turns, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`.

## 3. Summary

2 of 2 tasks done, 4 review rounds against 3 (`budget note:` one rework per task, below the stop threshold). Lines: 159 authored against ~170, 49 prose against ~80, 644 test against ~300; test lines never stop a run.
