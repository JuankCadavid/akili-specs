# Archive Summary — changes/garak-llm-security

**Outcome: delivered and validated (PASS).** `/akili-security` can now offer an optional, gated garak check of an LLM endpoint the user controls. garak is never required, and it has never been run: the recipe was verified by reading v0.18.0 source.

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/garak-llm-security` |
| Type / Deliverable / AI Agent | Change / software / no |
| Approval Mode | pre-approved for routine gates (session user, 2026-12-21) |
| Branch | `feat/garak-llm-security` (local, unpushed) |
| Base → final commit | `d237b8f` → `699ba8b` |

## 2. Original Spec Path

`docs/specs/changes/garak-llm-security/`

## 3. Archive Date

2026-12-21

## 4. Final Status

| Phase | Result |
|---|---|
| Specify | Judgment: 11 findings, fixed, not re-judged |
| Execute | 5 of 5 tasks PASS. T1, T2 and T3 needed one rework each. 0 HALT, 0 Pivot |
| Test | First pass found test gaps; closed in T5. 0 product bugs |
| Validate | PASS. Five low or cosmetic findings, all corrected |

The budget tripwire fired once, after `/akili-test`. The user raised it from about 800 to about 845 lines; the final count is 840.

## 5. Requirements Delivered

FR-1 to FR-10 and NFR-1 to NFR-5. Traceability is in `test-report.md` section 3 and `validation-report.md` section 6.

## 6. Files Changed Summary

| Area | Files |
|---|---|
| Command | `.claude/commands/akili-security.md` (Step 3.5) |
| Skill | `LLM-RUNTIME-ASSESSMENT.md` (new), `SKILL.md` (integration section) |
| Docs | `docs/commands/akili-security.md`, `docs/skills/security-audit.md`, `docs/flow.md`, `docs/overview.md`, `CHANGELOG.md` |
| Tests | `test/akili-security-garak.test.js` (new, 32 tests), `test/security-audit-skill.test.js`, `test/install-cursor.test.js` |

## 7. Test Evidence Summary

Full suite: 3038 pass, 0 fail. `verify:cli`, `pack:dry-run` and `git diff --check` exit 0.

## 8. Validation Summary

An independent auditor rated every requirement PASS except FR-6, WARN for two inaccurate explanations. Both were corrected with wording the auditor supplied.

## 9. Accepted Warnings Or Follow-Ups

None is a task. The user decides whether any earns a proposal.

- Run a small live check against an owned test endpoint before relying on the recipe.
- Show evaluated against expected prompts: 1 of 16 outputs counts as complete today.
- Say that Azure rejects model names missing from garak's built-in lists.
- Define what happens when a **Print** run is reported after the index is written.
- Run `garak --version` and `--list_probes` with the isolation variables and from outside the target.
- Add the `PIN` literal in `test/akili-security-command.test.js` to re-sync step 4 (older than this spec).
- Mention `llm-observed` routing in `docs/flow.md` and `docs/overview.md`.
- The command is at its 230-line limit, so the next addition needs a cut or a new limit.
- Release: push, PR into `dev` and a minor release are the user's.

## 10. Historical Notes

- The user declined installing garak because of its large dependencies.
- The false statement that garak copies options into its report began in the proposal and passed every review until validation.

## 11. Diagrams

None. The design has no diagram slot.
