# Requirements: Full-loop performance regression

**The Standard flow stops repeating work that adds no evidence, and every check that protects the result stays.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Type | Bug |
| Deliverable | software |
| AI Agent | no |
| Deployed Surface | no — an npm package of prompts, docs and tests |
| Depth | Standard |
| Approval Mode | `pre-approved (JC, 2026-12-29)`, inherited |
| Base commit | `9bb181c` |
| Requirements gate | `auto-approved (pre-approved mode)` |

LITE was not used: the change edits rules other agents execute, in more than two rules documents.

## 2. Glossary

| Term | Meaning |
|---|---|
| Skip | A task closed with a `## REVIEW_SKIPPED` record |
| Predicate | The conditions and overrides of *Review intensity*, `/akili-execute` Step 2.3 |
| Re-run | The non-author evidence re-run of Step 2.3 |
| Established system | A UI spec state defined by FR-3 |
| Variant | A mutation run as a falsifier that the task does not name |

## 3. Context

Root causes and their evidence are in `proposal.md` section 9. Actors: the agent that writes `tasks.md`, the Leader, the Implementer and the Reviewer.

## 4. Functional Requirements

### FR-1: Coupled work stays with its slice

`/akili-specify` Phase 3 SHALL keep setup, entry-point, page-shell and harness work in the task of the first slice that needs it.

- **1a** GIVEN work that only one slice needs first, WHEN tasks are written, THEN it is part of that slice's task.
- **1b** A joined task MUST keep every requirement, clause, verification field and check of its parts, AND IT MUST take the strictest `Review` value among them, an absent value counting as `full`. It must NOT be used to avoid a review.
- **1c** The work stays apart when two slices that can run in parallel need it, when the joined task no longer fits one focused session, or when an existing split rule applies (rules documents, one screen or component family).
- **1d** GIVEN such work left as its own task, THEN its Scope says why.

### FR-2: Each piece of evidence runs once

- **2a** `/akili-specify` SHALL ask for one falsifier per non-trivial invariant, and no list of variants.
- **2b** `/akili-specify` must NOT ask for a suite to pass several times in a row, except for a concurrency or flakiness defect, or a measured value whose spread decides the result. The task then states the count and the reason.
- **2c** The Implementer's brief SHALL ask for each named falsifier once on the finished code, with no variants, and for each suite once after the last change, with each red quoted. A later change makes both stale, so they run again; otherwise only a repeat the task asks for allows another run.
- **2d** The re-run SHALL run each deterministic Verification command and each `Consumers` suite once, or as often as the task asks, BUT it must NOT repeat a falsifier. The one exception is the skip run: once before a `REVIEW_SKIPPED` close, with the red recorded. Not red is a `MISMATCH`; a run that cannot happen owes a Reviewer.
- **2e** GIVEN a task that names a falsifier and a report with no red seen on the final code, THEN it is an owed item, as any missing result.
- **2f** A falsifier over a closed set still runs on every member.

### FR-3: A later UI task loads only what its new surface needs

- **3a** GIVEN the tokens and component rules are in `docs/ux-ui/design.md` and `DESIGN.md`, an earlier UI task of the spec is closed with the craft floor and `polish` logged, and the page mode, platform and direction are the same, and the route names one or two playbooks, WHEN a later UI task runs, THEN its Implementer loads one or two Impeccable reference files, the ones its `Design route:` names. The craft floor and `polish` files are read as well, unless a design file records their checks and the brief names that section.
- **3b** The first UI task, and any task where a condition of 3a fails, loads the full set as today.
- **3c** The later task MUST still apply the recorded tokens and craft rules, end with the `polish` pass at its limit, and run every check in its Verification.
- **3d** The vendored Impeccable files must NOT change.

### FR-4: The Reviewer starts from a complete brief

- **4a** The Reviewer's brief SHALL be in the spawn message: requirement IDs, changed files, verification summary with each falsifier's quoted red as a named check, and each section by path, heading and current line range. It must NOT be a path to a brief file. This holds for each lens Reviewer.
- **4b** A diff above 300 lines may still go to a file.
- **4c** Line ranges say where to start. They must NOT limit what the Reviewer may audit.

### FR-5: A mechanical task can prove its skip

- **5a** A task marked `skip-eligible` SHALL write its Disqualifier and every Done criterion as a command and its result. A `checklist` task does so where a command can settle them.
- **5b** GIVEN a doubt that no command settles, THEN it stays in the task and the task is `checklist` or `full`. It must NOT be reworded to fit.
- **5c** GIVEN a Disqualifier for which the task itself writes the command and the result that means it holds, WHEN the predicate is evaluated, THEN it is not a judgment, and the re-run records the result. The Leader must NOT supply that command. A Disqualifier or Done criterion that no command settles still fails condition 2 or 4.

### FR-6: Protections stay

- **6a** The five conditions, overrides (a) to (g) and the never-waived re-run MUST keep the wording of the base commit.
- **6b** `size-routing.md`, `pre-deploy-gate.md` and the personas must NOT change.
- **6c** The 3-attempt ceiling, `author ≠ auditor` and the hard stops MUST stay.

## 5. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | `akili-specify.md` stays at or under 62,289 bytes and `akili-execute.md` at or under 58,816 |
| NFR-2 | No rule is lost: a base line is present, moved to a Reference, or on the closed list of intended rewrites with its reason |
| NFR-3 | Docs pages and `CHANGELOG.md` say what changed and claim no measured gain |

## 6. Defect Classes And Gates

| Class | Gate |
|---|---|
| A rule is missing, inverted or in the wrong section | Clause tests in `test/full-loop-performance.test.js`, seen red on the base text |
| A protection is lost | Existing tests over the predicate, `git diff --exit-code 9bb181c -- <files of 6b>` |
| Two texts disagree | Independent Reviewer; no command catches it |
| Agents do not follow the text, or the loop is not faster | **Accepted gap.** Only a benchmark rerun shows it, and JC owns that |

## 7. Requirement ID Index

FR-1 to FR-6, NFR-1 to NFR-3.
