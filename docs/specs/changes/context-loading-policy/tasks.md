# Tasks: Context Loading Policy

| Field | Value |
|---|---|
| Approval Mode | `pre-approved (JC, 2026-12-29)`; Phase 3 gate auto-approved |
| Order | T1 → T2 (they share one test file) |
| May close without a Reviewer | none: both edit rules other agents execute (override a) |

The regression file is `test/context-loading-policy.test.js` (`// @akili-spec changes/context-loading-policy`), one test per clause, each reading only the owning section. No text test can show that agents follow the policy or that the loop is faster.

## T1: The craft and polish record

- [ ] **Status:** pending · **Size:** S · **Depends on:** none
- **Requirements:** FR-3 (3a to 3e), FR-5
- **Design:** S4, S5, S6; DD-4, DD-5, DD-6, DD-8
- **Scope:** `design-routing.md`, bridge `SKILL.md`, `akili-constitution.md` Step 4; `docs/skills/impeccable-bridge.md`, `docs/commands/akili-constitution.md`; clause tests; pins that change (`full-loop-performance*`, two version assertions)
- **Verification:** `node --test test/context-loading-policy.test.js test/full-loop-performance.test.js test/full-loop-performance-gaps.test.js test/impeccable-bridge.test.js test/modern-web-guidance.test.js test/open-design-coverage.test.js test/design-skill-routing.test.js test/design-skill-routing-coverage.test.js`; full suite; `git diff --check`
- **Falsifier:** restore the three base rules files: every T1 clause test for new text fails (3e and 5a may keep base wording)
- **Red run:** predicted — greenfield artifact (observed in T1)
- **Disqualifier:** a test for new text that passes against the base
- **Consumers:** the test files above
- **Review:** full — rules text (override a)
- **Done when:** each clause has a test, the red is quoted, the suite passes
- **Skills:** `cognitive-doc-design`

## T2: The policy, its links and the release note

- [ ] **Status:** pending · **Size:** S · **Depends on:** T1
- **Requirements:** FR-1, FR-2, FR-4, FR-5, NFR-1 to NFR-3
- **Design:** S1, S2, S3, S7, S8; DD-1 to DD-3, DD-7
- **Scope:** `context-loading.md` (new), `software-architect/SKILL.md`, the three commands; `docs/flow.md`, `docs/skills/software-architect.md`, `CHANGELOG.md`; clause tests; the closed list in `trim-commands.test.js`; the count in `install-cursor.test.js`
- **Verification:** `node --test test/context-loading-policy.test.js test/trim-commands.test.js test/trim-commands-gaps.test.js test/install-cursor.test.js test/pre-review-gate.test.js test/size-routing.test.js`; `wc -c` on both commands and the policy; `git diff --exit-code 7ab4d1b -- .claude/templates .claude/skills/impeccable .claude/skills/software-architect/references/size-routing.md .claude/skills/software-architect/references/pre-deploy-gate.md`; full suite; `git diff --check`
- **Falsifier:** restore the base commands and `SKILL.md` and remove the policy: every T2 clause test for new text fails (the cap and protection tests keep base facts and pass)
- **Red run:** predicted — greenfield artifact (observed in T2)
- **Disqualifier:** a test for new text that passes against the base, or a CHANGELOG sentence that states a gain as measured
- **Consumers:** the test files above
- **Review:** full — rules text (override a)
- **Done when:** each clause has a test, the red is quoted, the sizes hold, the suite passes
- **Skills:** `cognitive-doc-design`
