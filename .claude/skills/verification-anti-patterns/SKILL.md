---
name: verification-anti-patterns
description: "Trigger: prove absence, scoped enumeration, harvest a correction, PR shippability, test-budget estimate, shorthand restatement, AC keyword vs verbatim artifact, negative-path log assertion, or a citation into an append-only log. A catalog of eight structural traps that make AI agents believe they verified a claim when the verification was incomplete — scoped enumerations, unchecked corrections, boundary blindness, ratio budgets, shorthand propagation, keyword-vs-artifact gaps, silence-as-absence, and moving-target citations."
license: MIT
metadata:
  author: "Kenji Tanaka — CGIAR (Alliance of Bioversity International and CIAT)"
  binding: conditional
  version: "1.0"
  inspired-by:
    - "8 AKILI-driven specs in the MARLO project (2026-06 to 2026-12)"
    - "9 kaizen entries documenting verification failures across partner-request, auth-flow, email-defects, PDF engine, and password-login-switch specs"
---

# Verification Anti-Patterns

An agent that says "I checked" is not the same as an agent whose check was structurally complete. This skill catalogs eight traps where an AI agent's verification looks correct but is structurally incomplete — the agent confirms what it already believes instead of discovering what it doesn't know.

The contributor reports that every anti-pattern here was found independently in production use, recurred across multiple specs, and caused either a HALT, multiple FAIL rounds, or escaped defects. They are language-agnostic and project-agnostic.

## The One Rule

> A verification that only examines what the verifier already knows about is a confirmation, not a verification.

Before reporting a check as complete, ask: **"Did I discover anything I didn't already expect to find?"** If the answer is no, the check confirmed a belief — it did not verify a claim.

## Anti-Pattern Catalog

### AP-1: Scoped Enumeration

**Trap:** An enumeration ("list all callers of X", "find every file that uses Y") searches only files and symbols the agent has already seen. The grep returns empty for the unknown set, which the agent reads as "none exist."

**Why it fails:** The agent's working set is a tiny fraction of the codebase. A grep scoped to known files cannot discover what nobody named yet.

**The fix:** This extends the Reviewer's KZ-004 enumeration check (enumerate a step's inputs × outcomes, fall-through included, rather than grepping only for already-known text). Every enumeration that proves absence must also include an **independent source-discovery step**:
1. Run the grep **repo-wide** (or at least project-wide), not scoped to a file list.
2. Subtract already-known hits from the results.
3. If the remainder is non-empty, those are the discoveries the scoped search would have missed.

A scoped enumeration is acceptable only when the scope is **structurally closed** (e.g., an enum's cases, a sealed interface's implementors). An open scope (all callers, all usages, all files matching a pattern) requires the repo-wide step.

**Recurrence:** 5 specs. Caused 1 HALT, 3+ FAIL rounds. In one case, "there is no third route" missed three routes; in another, a caller sweep missed 3 callers of a method.

---

### AP-2: Correction Without Harvest

**Trap:** A correction note in a spec or review ("this cell previously read X, now reads Y") declares a defect — the old value X — but nobody searches for other occurrences of X in sibling documents, related tasks, or the codebase.

**Why it fails:** A correction note is a self-declared index of a defect class. The old text X is the defect's textual signature. If it appeared once, it may appear in every file that was written from the same source or copied from the same template.

**The fix — the Harvest Sweep:** this extends `/akili-specify`'s Premise Ledger `consumer` trigger and the Step 3.2 *Consumer Sweep*, which already search sibling documents for removed or reworded phrases. The harvest adds a spec-family and repo-wide grep of the quoted former text.
1. For every correction note that quotes its former text, extract the quoted text.
2. Grep that text across the entire spec family (requirements, design, tasks, related specs) and the codebase.
3. Every hit outside the correction note itself is a **surviving sibling** — the same defect in another location.
4. Report surviving siblings; do not leave them as optional suggestions.

**Recurrence:** 5 specs. Caused 1 HALT (6 consecutive review rounds on the same defect class). The pattern is mechanical: the grep is instant, but nobody runs it.

---

### AP-3: Boundary Blindness

**Trap:** When a spec spans multiple PRs, each task is verified in isolation. No check ensures that the **boundary between PRs** is functional — a contract change in PR 1 whose consumer lives in PR 2 means PR 1 breaks the deployed system.

**Why it fails:** Task-level verification proves each piece works. It says nothing about the seam between independently deployed pieces.

**The fix — the PR Shippability Predicate:**

At task-decomposition time (not at execution time), every PR boundary must pass three checks:

1. **Contract continuity:** a PR that changes a contract (API shape, DB schema, event payload, shared type) includes enough of its consumers to keep the system functional. If the consumer lives in a later PR, add a **bridge task** (adapter, feature flag, backward-compatible default) between them.
2. **Migration ordering:** a migration PR must not depend on code from a later PR to run. The inverse is equally broken.
3. **Rollback independence:** reverting any single PR must not require reverting another to recover.

If any boundary fails, the recommended action is to restructure the tasks before approval.

**Recurrence:** 2 specs. In one, a backend API shape change deployed without its frontend consumer broke the endpoint for all users between PRs.

---

### AP-4: Ratio Budget

**Trap:** The budget for test LOC is estimated as a flat ratio of production code (e.g., "1:1 test-to-code ratio, so 300 LOC of code ≈ 300 LOC of tests"). This systematically underestimates falsifier-backed test suites.

**Why it fails:** Falsifier-backed suites produce N behavior cases (requirement scenarios, Disqualifiers and Falsifiers). Each case costs ~25–30 LOC (setup, action, assertion, teardown, red-run proof). The test LOC scales with the **number of behavior cases**, not with the production LOC. `/akili-specify` Step 2.4 budgets tasks, authored lines and review rounds; it does not use a test-to-code ratio.

**The fix:** Estimate test LOC from those behavior cases, not from a production-code ratio:
1. Count the requirement scenarios, Disqualifiers and Falsifiers the spec requires (one per requirement clause, one per Disqualifier, one per boundary).
2. Price each at 25–30 LOC.
3. Add a 20% margin for shared fixtures and helpers.
4. Use this as the test-LOC budget. Keep it consistent with the Step 2.4 budget of tasks, authored lines and review rounds.

A flat test-to-code ratio is not the AKILI default.

**Recurrence:** 6 specs — **every single one overran the ratio-based estimate.** Overruns ranged from 2× to 7×. The budget tripwire fired as a false alarm in every case, desensitizing the team to real overruns.

---

### AP-5: Shorthand Propagation

**Trap:** A decision record restates a conditional rule as shorthand ("X is refused under condition Y" becomes "X is refused"). The condition drops off. The shorthand propagates through spec documents, amendment notes, and code comments, and the qualified rule becomes an absolute one.

**Why it fails:** Each restatement looks correct in isolation — it is a summary, not a lie. But the missing condition changes the rule's meaning. Downstream consumers of the shorthand enforce the absolute version, which is wrong.

**The fix:** A decision record that restates a conditional rule must either:
1. **Quote the full condition**, or
2. **Cite the rule table by section** (e.g., "per DD-8 §Conditions").

Never restate a qualified rule without its qualifying clause. The summary is the most dangerous form of a rule — it is the one people remember.

**Recurrence:** 3 specs. In one, a shorthand DD-8 caused a cascade of 7 → 4 → 2 surviving siblings across 3 FAIL rounds before the condition was restored.

---

### AP-6: Keyword-vs-Artifact Gap

**Trap:** An acceptance criterion asserts that a text "contains keyword K" or "mentions concept C." The same spec fixes that text verbatim (an email template, a UI string, an error message). Nobody greps the verbatim text for K before approval. The AC and the artifact contradict each other, and the contradiction survives specify and even adversarial review.

**Why it fails:** The AC is verified against the *requirement's intent*, not against the *artifact's content*. The artifact is verified against the *template*, not against the *AC's keywords*. The cross-check between AC keywords and artifact content never happens.

**The fix:** When an AC asserts that a text contains or lacks a word, and the same spec fixes that text verbatim:
1. Grep the verbatim text for each asserted keyword.
2. A mismatch is a **spec contradiction** — resolve it before approval.
3. This check runs at approval time (Step 1.3 or Step 3.3), not at execution time.

**Recurrence:** 1 spec, 2 occurrences. Both survived a full judgment-day round, proving the check is structurally absent from adversarial review.

---

### AP-7: Silence-as-Absence

**Trap:** A test asserts that something does NOT appear in logs (no error, no warning, no deprecation). The test passes. But the reason is not that the error didn't happen — the logger has no registered target, or the log statement was refactored to emit a different message, or the code path was never reached.

**Why it fails:** Silence proves nothing about behavior. It only proves the capture mechanism was empty. An assertion about absence must prove the **emitting statement was reachable and chose not to emit**, not that nothing was captured.

**The fix:** A negative-path log assertion must cite the **exact source location** of the log statement it expects to remain silent:

```
// Asserts that PartnerManager.java:142
//   LOG.error("Failed to save: {}", ...)
// is NOT reached during a valid save.
assertThat(capturedLogs).noneMatch(e -> e.contains("Failed to save"));
```

Without the source citation, treat the assertion as a **Disqualifier** — the Tester should fix it before reporting PASS.

Common false-green causes:
- The logger has no registered appender (the error happens but is discarded).
- The log statement was refactored and now emits a different message.
- The code path that logs was never reached (the test didn't exercise the scenario).

**Recurrence:** 2 specs. In one, a test suite reported all-green because the logger class had no registered target — the errors were happening and being silently discarded.

---

### AP-8: Moving-Target Citation

**Trap:** An append-only document (`execution.md`, a growing test report, a log file) cites itself by line number. Every subsequent append shifts all line numbers below the insertion point. Citations written in round N are invalid by round N+1.

**Why it fails:** Line numbers are positional, not semantic. An append-only document's line numbers are unstable by definition.

**The fix:** Cite append-only documents by **section heading**, **round identifier**, or **unique anchor** — never by line number.

- `execution.md` → cite by task ID and round (e.g., "T05 round 2 Reviewer finding 1")
- Test reports → cite by test name, not by line
- Log files → cite by timestamp and message prefix

**Recurrence:** Structural — applies to every AKILI execution that grows past ~500 lines. Explicitly surfaced in 1 spec (rounds 4 and 5 failed partly on stale line citations).

---

## Quick Reference

| ID | Name | One-line check |
|---|---|---|
| AP-1 | Scoped Enumeration | Did I search repo-wide or only my known files? |
| AP-2 | Correction Without Harvest | Did I grep the old text across siblings? |
| AP-3 | Boundary Blindness | Does each PR work on its own after deploy? |
| AP-4 | Ratio Budget | Did I count requirement scenarios, Disqualifiers and Falsifiers, not code lines? |
| AP-5 | Shorthand Propagation | Does my restatement keep the condition? |
| AP-6 | Keyword-vs-Artifact Gap | Did I grep the fixed text for the AC's keywords? |
| AP-7 | Silence-as-Absence | Does my absence check cite the emitting source? |
| AP-8 | Moving-Target Citation | Am I citing a heading or a line number? |

## AKILI-SPECS Integration

| AKILI moment | Anti-patterns to check |
|---|---|
| `/akili-specify` Step 2.2 (Design decisions) | AP-5: every DD restatement keeps its condition |
| `/akili-specify` Step 2.4 (Budget) | AP-4: price test LOC from requirement scenarios, Disqualifiers and Falsifiers |
| `/akili-specify` Step 3.3 (Task approval) | AP-3: PR boundaries pass the shippability predicate; AP-6: AC keywords match verbatim artifacts |
| `/akili-execute` Step 2.3 (Reviewer) | AP-1: enumerations include repo-wide discovery; AP-2: correction notes trigger a harvest sweep |
| `/akili-execute` Execution log | AP-8: cite by section/round, not line number |
| `/akili-test` (Tester assertions) | AP-7: negative log assertions cite the emitting source |
| Leader evidence re-run | AP-1: re-run enumerations repo-wide, not scoped to the Implementer's file set |

## Authorship

Verification Anti-Patterns skill by **Kenji Tanaka** — Alliance of Bioversity International and CIAT (CGIAR), MIT licensed. Contributed to AKILI-SPECS from production experience on the [MARLO](https://github.com/CCAFS/MARLO) project.
