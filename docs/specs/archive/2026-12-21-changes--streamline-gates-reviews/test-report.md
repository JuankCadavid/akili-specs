# Test Report: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/streamline-gates-reviews` |
| Date | 2026-12-21 |
| Branch / HEAD under test | `feat/streamline-gates-reviews` @ `a5fc9ce` (T1 to T5), plus 11 tests added by this run |
| Base | `dc045ea` |
| Depth | Standard |
| Deliverable | software |
| AI Agent | no (no Agent Evals section) |
| Leader | Opus 5.5 (T1) |
| Tester | `opus`, one spawn. The Implementer ran on `sonnet` with no recorded escalation, so author ≠ tester |

## 2. Summary

**Overall: PASS.** `npm test` passes 3114 of 3114. Every FR clause has automated evidence, a recorded manual check, or both. No product bug was found.

The author's tests had real gaps: 29 of 75 deliberate rule changes left every test green. Eleven new tests close them, and all 75 now turn red.

| Metric | Value |
|---|---|
| Suites run | 1 (contract tests over the shipped rules text, `node:test`) |
| Testers spawned | 1; no inline suite |
| Tests before this run | 3103 |
| Tests added | 11, in `test/streamline-gates-reviews.test.js` (97 → 108 in that file) |
| Mutations | 75: 46 already caught, 29 caught only by the new tests, 0 surviving |
| Product bugs | 0 |
| Accepted gaps | 3 (section 9) |

Effort `high`; Tester skill `tdd`. The Tester's report held no lookup note.

## 3. Backend Unit Tests

Not applicable. The spec changes no runtime code.

## 4. Frontend Unit Tests

Not applicable. The spec has no UI.

## 5. Integration Tests

| File | What it proves | Tests |
|---|---|---|
| `test/streamline-gates-reviews.test.js` (author) | Each FR clause, inside the section or bullet that defines it; worked examples computed from the parsed factor and floors | 97 |
| `test/streamline-gates-reviews.test.js` (**new**, this run) | The verbs and conditions the author's fragments started after: the run *stops*, the mandate is *explicit*, the correction does *not* pause | 11 |
| `test/command-contracts.test.js` | The mandate sentence and the surrounding command contracts | 52 |

**Gate commands (Leader re-run, after the Tester finished):**

| Command | Result |
|---|---|
| `npm test` | tests 3114, pass 3114, fail 0, skipped 0 |
| `npm run verify:cli` | exit 0: 15 commands, 45 skills, 1 plugin, 8 resources |
| `npm run pack:dry-run` | exit 0 |
| `git diff --check` | exit 0 |
| `node bin/akili.js doctor --agents` | exit 0, "No persona drift blocking CI" |
| Both contract files on the `dc045ea` text | 103 of 160 fail, with no `ENOENT` or `TypeError` |
| All 75 mutations, re-run by the Leader with its own runner | 0 survive; unmutated copy 160 of 160 green |

### Mutations only the new tests catch

| New test covers | Rule changes that used to pass unnoticed |
|---|---|
| FR-4 explicit mandate | "stated or inferred" in the command; the same in the checklist and the docs page |
| FR-4 hard stops stop the run | "do not always stop", and its equivalents in `/akili-specify`, the docs page and `docs/flow.md` |
| FR-4 publishing | An added sentence exempting a push or PR |
| FR-4 merge row | Merge phase starting *before* approval |
| FR-5 no pause, source needed | Pausing for the user; "the agent judges a fact wrong"; applying it even when a requirement changes |
| FR-2 threshold stops the run | "the run continues when", "is informational when", "continue on the assumption", Step 2.4 row "Never", two docs inversions |
| FR-2 task signal | The design's estimate replacing the approved list |
| FR-1 / FR-2 measure | "added and deleted lines" |
| FR-2 precedence, no budget | An agent-written number also winning; a missing budget stopping the run |
| FR-6 stale tasks | Reopening made optional; docs saying none is reopened; amendments excluded |
| FR-9 CHANGELOG | Publishing "runs freely"; a smaller overrun also stopping |

## 6. E2E Tests

Not applicable as automation. The end-to-end journey is an agent running a spec under these rules (section 9, gap 1).

## 7. Coverage & Traceability

Test files: S = `streamline-gates-reviews`, CC = `command-contracts`. "+" marks a clause strengthened by a new test.

| Requirement | Scenario | Test Type | Test File or Command | Result | Gap or Notes |
|---|---|---|---|---|---|
| FR-1 | Statement, row classes | Contract | S "Step 2.4: the budget is…", "each class is defined…", "one row each…" | PASS | |
| FR-1 | Copied files: THEN, BUT | Contract | S "Copied files THEN/BUT" | PASS | |
| FR-1 | Tests and prose: THEN, AND IT MUST, AND | Contract | S "Tests and prose THEN/AND IT MUST", "…AND" | PASS | |
| FR-1 | Unclear file: THEN, AND | Contract | S "Unclear file THEN", two "Unclear file AND" tests, "Measure" | PASS + | |
| FR-2 | Small overrun: THEN, AND, AND, BUT | Contract | S "Small overrun", "FR-2 Step 5" | PASS | |
| FR-2 | Scope explosion: THEN, AND IT MUST, AND | Contract, computed | S worked examples, held-out estimates, "Scope explosion", "first line" | PASS + | 600 → 901, 10 → 16 |
| FR-2 | Small estimate | Contract, computed | S worked examples | PASS | 349 / 350 lines, 6 / 7 rounds |
| FR-2 | Task outside the approved list | Contract | S "Tasks signal" | PASS + | |
| FR-2 | Budget changes and older budgets | Contract | S "Budget changes" | PASS + | |
| FR-3 | Definition, several reviewers, non-rounds | Contract | S "FR-3" tests | PASS | |
| FR-4 | Mandate mid-run: THEN, BUT, AND IT MUST | Contract | S "Mandate given mid-run", "Review Checklist" | PASS + | |
| FR-4 | Hard stop: THEN, AND | Contract | S "Hard stop", Step 5 and specify citations; CC mandate | PASS + | |
| FR-4 | Publishing on request: THEN, BUT | Contract | S "Publishing on request" | PASS + | |
| FR-5 | THEN, BUT, AND IT MUST, AND | Contract | S "Wrong count, path or quote" | PASS + | |
| FR-6 | Statement, THEN, AND, BUT | Contract | S "FR-6" tests | PASS + | |
| FR-7 | Writing the task: THEN, AND | Contract | S "Writing the task" | PASS | |
| FR-7 | Reviewing the task: THEN, BUT, AND | Contract | S "Reviewing the task" | PASS | |
| FR-8 | THEN, AND, AND, BUT | Contract | S "Clause walk" | PASS | |
| FR-9 | One definition, no old rule, docs in step | Contract | S "FR-9" and docs tests; CC identical copies | PASS + | Gap 2 |
| FR-9 | Coordinator approval, Step 3.3 lines | Contract | S "coordinator clause", "Step 3.3" | PASS | |
| FR-9 | `.agents/` current and not committed | Manual command | `doctor --agents`; `git ls-files .agents` → 0 | PASS | Local state, not testable in CI |
| NFR-1 | Gates pass | Command | Section 5 | PASS | |
| NFR-2 | Tests seen failing first | Command | 103 of 160 fail on `dc045ea`; each new test red under a mutation | PASS | The 8 author tests that pass on the old text guard wording meant to stay |
| NFR-3 | Digests, `since=`, Kaizen unchanged | Command | `git diff dc045ea` on those paths → empty | PASS | |
| NFR-4 | English text | Manual read | Tester read the changed text | PASS | Gap 3 |

## 8. Remediation

None required.

Observations for later, not violations:

- `leader.md` ("Exceptions always surface to the user") and the escalation row in `docs/flow.md` name only HALT, Pivot and the tripwire. They do not contradict the closed list, but they are shorter than it.
- "Test rows never stop the run" has one exception: an older undivided budget compares authored and test lines together, as FR-2 requires. Neither sentence points to the other.

## 9. Accepted Gaps

| # | Gap | Why it stands |
|---|---|---|
| 1 | An agent may misread a rule that is present and correct | Accepted in `requirements.md` §7 *Defect classes*. Future Kaizen entries record budget stops and will show it |
| 2 | A contradiction added later in fresh wording is caught automatically only in the publishing and precedence rules | Elsewhere it needs a reader. The Tester read the changed rules together and found none |
| 3 | NFR-4 has no automated check | A read is enough for a change this size |
