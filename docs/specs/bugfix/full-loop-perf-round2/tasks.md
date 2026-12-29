# Tasks: Full-loop performance, round 2

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round2` |
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-29 |
| Order | T1 → T2 → T3, one at a time (they share one test file) |
| Estimate | 80 authored, 300 test and 45 prose lines; one PR |
| May close without a Reviewer | none: every task edits rules other agents execute (override a) |

**Regression test.** `test/full-loop-perf-round2.test.js` (`node:test`, header `// @akili-spec bugfix/full-loop-perf-round2`). One test per clause. Each reads the section or line that owns the rule, never the whole file, and asserts the verb and the negation.

**What it cannot prove.** That an agent follows the text or that the loop is faster. Only a benchmark rerun by JC shows that.

**Suite.** The full suite runs once at the end of each task: the split runner `node /private/tmp/claude-501/s/251758289844/scratchpad/suite.mjs` (count matched to `node --test`: 4,219), or `node --test`.

## T1: `/akili-specify` — bounded interaction rules

- [x] **Status:** done, attempt 2 · **Size:** S · **Depends on:** none
- **Requirements:** FR-1 (1a to 1e), FR-2 (2a, 2b), NFR-1, NFR-2
- **Design:** 3.1 to 3.3, DD-1, DD-2, DD-9, DD-10
- **Scope:** `.claude/commands/akili-specify.md`; `specify-verification.md`; `context-loading.md`; `docs/commands/akili-specify.md`; clause tests; the closed list in `test/trim-commands.test.js` and the section map in `test/trim-commands-gaps.test.js`
- **Verification:** `node --test test/full-loop-perf-round2.test.js test/trim-commands.test.js test/trim-commands-gaps.test.js test/context-loading-policy.test.js test/context-loading-policy-gaps.test.js test/full-loop-performance.test.js test/pre-review-gate.test.js`; `wc -c` on the command and the policy; full suite; `git diff --check`
- **Falsifier:** restore the base files: every T1 clause test fails. Change "never narrow a clause" to "narrow a clause": the 1d test fails
- **Red run:** predicted — greenfield artifact (observed in T1)
- **Disqualifier:** a clause test that passes against the base text
- **Consumers:** `test/trim-commands.test.js`, `test/trim-commands-gaps.test.js`, `test/context-loading-policy.test.js`
- **Review:** full — rules text (override a)
- **Done when:** each clause has a test; both reds are quoted; caps of NFR-1 hold; the suite passes
- **Skills:** `cognitive-doc-design`

## T2: `/akili-execute` — proportionate checks, one review round

- [x] **Status:** done, attempt 2 · **Size:** S · **Depends on:** T1
- **Requirements:** FR-2 (2b to 2e), FR-3 (3a to 3d), FR-5 (5a), NFR-1, NFR-2
- **Design:** 3.4 to 3.7, DD-1, DD-3 to DD-5, DD-9
- **Scope:** `.claude/commands/akili-execute.md`; `execute-exceptions.md`; `docs/commands/akili-execute.md`; clause tests; closed list and section map as in T1
- **Verification:** `node --test test/full-loop-perf-round2.test.js test/trim-commands.test.js test/trim-commands-gaps.test.js test/pre-review-gate.test.js test/full-loop-performance.test.js test/full-loop-performance-gaps.test.js test/streamline-gates-reviews.test.js test/size-routing.test.js`; `wc -c .claude/commands/akili-execute.md`; full suite; `git diff --check`
- **Falsifier:** restore the base files: every T2 clause test for new text fails (5a passes). Remove "breaks no clause and" from the `ADVISORY` rule: the 3c test fails
- **Red run:** predicted — greenfield artifact (observed in T2)
- **Disqualifier:** a clause test that passes against the base text, except 5a, which pins base wording
- **Consumers:** `test/trim-commands.test.js`, `test/trim-commands-gaps.test.js`, `test/pre-review-gate.test.js`
- **Review:** full — rules text (override a)
- **Done when:** each clause has a test; both reds are quoted; the cap holds; the suite passes
- **Skills:** `cognitive-doc-design`

## T3: `/akili-validate` and the engine question; the release note

- [x] **Status:** done, attempt 2 · **Size:** S · **Depends on:** T1, T2
- **Requirements:** FR-4 (4a to 4g), FR-5 (5b), NFR-3
- **Design:** 3.8, 3.9, DD-6 to DD-8
- **Scope:** `.claude/commands/akili-validate.md`; `impeccable-bridge/SKILL.md`; `docs/commands/akili-validate.md`; `docs/skills/impeccable-bridge.md`; one `CHANGELOG.md` entry under *Unreleased* for the whole spec; clause tests; the two version assertions
- **Verification:** `node --test test/full-loop-perf-round2.test.js test/impeccable-bridge.test.js test/modern-web-guidance.test.js test/design-eval-contract.test.js test/design-eval-contract-coverage.test.js test/streamline-gates-reviews.test.js test/pre-deploy-gate.test.js`; `git diff --exit-code 94cc950 -- .claude/skills/impeccable .claude/templates .claude/skills/software-architect/references/size-routing.md .claude/skills/software-architect/references/pre-deploy-gate.md`; full suite; `git diff --check`
- **Falsifier:** restore the base files: every T3 clause test for new text fails. Change "do not ask and download nothing" to "do not ask": the 4a test fails
- **Red run:** predicted — greenfield artifact (observed in T3)
- **Disqualifier:** a clause test that passes against the base text, or a CHANGELOG sentence that states a gain as measured
- **Consumers:** `test/impeccable-bridge.test.js`, `test/modern-web-guidance.test.js`
- **Review:** full — rules text (override a)
- **Done when:** each clause has a test; both reds are quoted; the diff command exits 0; the suite passes
- **Skills:** `cognitive-doc-design`

## Coverage

| Clause | Task |
|---|---|
| 1a, 1b with "must NOT use", 1c, 1d with "must NOT be narrowed", 1e | T1 |
| 2a | T1 |
| 2b with "BUT a closed set" | T1 (spec), T2 (roles) |
| 2c, 2d with "MUST still run", 2e | T2 |
| 3a, 3b with "must NOT be filed", 3c, 3d with "must NOT turn" | T2 |
| 4a, 4b, 4c, 4d, 4e with "MUST still stop", 4f with "must NOT be recorded", 4g | T3 |
| 5a | T2 |
| 5b | T3 |
| NFR-1, NFR-2 | T1, T2 |
| NFR-3 | T1 to T3 (docs), T3 (CHANGELOG) |
