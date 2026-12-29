# Tasks: Full-loop performance regression

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Approval Mode | `pre-approved (JC, 2026-12-29)` |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-29 |
| Order | T1 → T2 → T3, one at a time (they share one test file) |
| Estimate | 60 authored, 200 test and 40 prose lines; one PR |
| May close without a Reviewer | none: every task edits rules other agents execute (override a) |

**Regression test.** `test/full-loop-performance.test.js` (`node:test`, header `// @akili-spec bugfix/full-loop-performance-regression`). One test per clause. Each reads the section or line that owns the rule, never the whole file, and its assertion includes the verb and the negation.

**What it cannot prove.** That an agent follows the text or that the loop is faster. A benchmark rerun by JC is the only check of that.

**Suite.** The full suite runs once at the end of each task, by the Leader's re-run too: `node /private/tmp/claude-501/s/324595838865/scratchpad/suite.mjs`, or `node --test`.

## T1: `/akili-execute` — one run per check, a complete brief, settled fields

- [x] **Status:** done · **Size:** S · **Depends on:** none
- **Requirements:** FR-2 (2c, 2d, 2e), FR-4, FR-5 (5c), FR-6, NFR-1, NFR-2
- **Design:** 3.3a to 3.3e, DD-1 to DD-3, DD-6, DD-7
- **Scope:** `.claude/commands/akili-execute.md`; `software-architect/references/execute-exceptions.md`, *Gate* row 3; `docs/commands/akili-execute.md` and `docs/flow.md` where they summarize the re-run, the brief and the skip; clause tests; the closed list in `test/trim-commands.test.js`
- **Verification:** `node --test test/full-loop-performance.test.js test/trim-commands.test.js test/trim-commands-gaps.test.js test/pre-review-gate.test.js test/streamline-gates-reviews.test.js test/size-routing.test.js`; `wc -c .claude/commands/akili-execute.md`; full suite; `git diff --check`
- **Falsifier:** restore the base command: every T1 clause test for new text fails (6a and 6c pass). Change "never limits the audit" to "limits the audit": the 4c test fails
- **Red run:** predicted — greenfield artifact (observed in T1): the new file's T1 tests fail on their assertions against the base command
- **Disqualifier:** a clause test that passes against the base text, except 6a and 6c, which keep base wording and must pass on it
- **Consumers:** `test/trim-commands.test.js`, `test/trim-commands-gaps.test.js`, `test/pre-review-gate.test.js`
- **Review:** full — rules text (override a)
- **Done when:** each clause above has a test; both falsifiers are quoted red; the command is at or under 58,816 bytes; the suite passes
- **Skills:** `cognitive-doc-design`

## T2: `/akili-specify` — bundling, one falsifier, honest skip claims

- [x] **Status:** done · **Size:** S · **Depends on:** T1
- **Requirements:** FR-1, FR-2 (2a, 2b, 2f), FR-5 (5a, 5b), NFR-1, NFR-2
- **Design:** 3.1, 3.2, DD-4, DD-6
- **Scope:** `.claude/commands/akili-specify.md` and `software-architect/references/specify-verification.md`; `docs/commands/akili-specify.md`; clause tests; the section map in `test/trim-commands-gaps.test.js`
- **Verification:** `node --test test/full-loop-performance.test.js test/trim-commands.test.js test/trim-commands-gaps.test.js test/streamline-gates-reviews.test.js`; `wc -c .claude/commands/akili-specify.md`; full suite; `git diff --check`
- **Falsifier:** restore both base files: every T2 clause test fails. Change "strictest" to "lightest" in *Bundling*: the 1b test fails
- **Red run:** predicted — greenfield artifact (observed in T2): the T2 tests fail on their assertions against the base files
- **Disqualifier:** a clause test that passes against the base text
- **Consumers:** `test/trim-commands.test.js`, `test/trim-commands-gaps.test.js`
- **Review:** full — rules text (override a)
- **Done when:** each clause above has a test; both falsifiers are quoted red; the command is at or under 62,289 bytes; the suite passes
- **Skills:** `cognitive-doc-design`

## T3: `impeccable-bridge` — *Established system*, and the release note

- [x] **Status:** done · **Size:** S · **Depends on:** T1, T2
- **Requirements:** FR-3, FR-6 (6b), NFR-3
- **Design:** 3.4, DD-5
- **Scope:** `impeccable-bridge/references/design-routing.md` and `impeccable-bridge/SKILL.md`; `docs/skills/impeccable-bridge.md`; one `CHANGELOG.md` entry under *Unreleased* for the whole spec; clause tests; the two version assertions
- **Verification:** `node --test test/full-loop-performance.test.js test/impeccable-bridge.test.js test/impeccable-vendor.test.js test/modern-web-guidance.test.js test/design-skill-routing.test.js test/design-skill-routing-coverage.test.js test/web-platform-guidance-coverage.test.js`; `git diff --exit-code 9bb181c -- .claude/skills/impeccable .claude/templates .claude/skills/software-architect/references/size-routing.md .claude/skills/software-architect/references/pre-deploy-gate.md`; full suite; `git diff --check`
- **Falsifier:** restore both base files: every T3 clause test for new text fails (6b passes). Change "when every condition holds" to "when any condition holds": the 3b test fails
- **Red run:** predicted — greenfield artifact (observed in T3): the T3 tests fail on their assertions against the base files
- **Disqualifier:** a clause test that passes against the base text, except 6b, which keeps base wording, or a CHANGELOG sentence that states a gain as measured
- **Consumers:** `test/impeccable-bridge.test.js`, `test/modern-web-guidance.test.js`
- **Review:** full — rules text (override a)
- **Done when:** each clause above has a test; both falsifiers are quoted red; the diff command exits 0; the suite passes
- **Skills:** `cognitive-doc-design`

## Coverage

| Clause | Task |
|---|---|
| 1a, 1b with "must NOT be used to avoid a review", 1c, 1d | T2 |
| 2a, 2b with "must NOT ask", 2f | T2 |
| 2c, 2d with "must NOT repeat", 2e | T1 |
| 3a, 3b, 3c, 3d with "must NOT change" | T3 |
| 4a with "must NOT be a path", 4b, 4c with "must NOT limit" | T1 |
| 5a, 5b with "must NOT be reworded" | T2 |
| 5c | T1 |
| 6a, 6c | T1 |
| 6b | T3 |
| NFR-1, NFR-2 | T1, T2 |
| NFR-3 | T1 to T3 (docs), T3 (CHANGELOG) |
