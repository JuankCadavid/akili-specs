# Requirements: Full-loop performance, round 2

**A UI spec says which interaction cases it covers; its checks and its review follow that list; and a pre-approved validation asks nothing optional.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round2` |
| Type | Bug |
| Deliverable | software |
| AI Agent | no |
| Deployed Surface | no — an npm package of prompts, docs and tests |
| Depth | Standard |
| Approval Mode | `pre-approved (JC, 2026-12-29)`, inherited |
| Base commit | `94cc950` |
| Requirements gate | `auto-approved (pre-approved mode)`, 2026-12-29 |

LITE was not used: the change edits rules other agents execute in more than two rules documents, and the brief asks for the full flow.

## 2. Glossary

| Term | Meaning |
|---|---|
| Case | One user action, or one pair of overlapping events in a stated order |
| List | The closed table of cases in a spec's `design.md` |
| Floor | What a design promises for everything outside its list |
| Gate | The non-author evidence re-run and the pre-review gate of `/akili-execute` Step 2.3 |
| Rework | An Implementer attempt after a FAIL |

## 3. Context

Root causes and evidence: `proposal.md` section 9. Actors: the agent that writes a spec, the Leader, the Implementer, the Reviewer, and the session that runs `/akili-validate`.

## 4. Functional Requirements

### FR-1: Interaction rules have a limit

- **1a** WHEN a design has interaction or focus behavior, THEN `design.md` SHALL hold one closed list of cases, each with a concrete result and where focus goes. It covers every user action in scope and each pair of overlapping events the spec's actors can cause.
- **1b** A rule must NOT use "any", "never", "always", "nearest" or "every order" without the closed list it covers.
- **1c** The design SHALL state a floor for everything outside the list: no data or typed text lost, nothing false shown, every control reachable and usable by keyboard, no security or access rule broken.
- **1d** Each interaction or focus clause of `requirements.md` SHALL name the cases it covers when it is written, so the requirements gate shows the limit. After that gate a clause must NOT be narrowed to fit the design: the list is extended or the user is asked, in every mode. A clause on security, access, privacy, data integrity or accessibility must NOT be limited this way.
- **1e** UI with no interaction says so in one line. A design with no UI writes nothing. A LITE spec writes no table: its scenarios are the list. The shared message area rule stays.

### FR-2: UI checks are proportionate

- **2a** A UI task's Verification SHALL name the core flows and listed cases it builds, each checked once: state logic in a unit test, the rest in one short browser script. About 10 browser checks is normal, and more needs a reason in the task. Where no browser automation can run, the check is a manual step.
- **2b** No role may generate combinations of states, orders or focus positions, use random runs, or add a probe beside the task's checks. This binds the Leader too, BUT a falsifier or check over a closed set the spec names still runs on every member, and reproducing one reported finding or testing an assumption for the gate is allowed.
- **2c** On a rework or a continuation, the Implementer SHALL leave an earlier task's browser suite to the gate, unless a finding is about what it covers or it is attempt 3. The report says so, and that is not a missing result.
- **2d** The gate MUST still run the task's whole Verification on every attempt, that suite included, once. A failure there is a `MISMATCH`.
- **2e** On a rework or a continuation, of any task, the brief SHALL load again no skill that the previous report names as applied; everything else in the brief stays. When a finding needs a rule, the brief names the file and section. A UI change still owes the craft floor and the `polish` pass. A checkpoint respawn is not covered.

### FR-3: A Reviewer reports everything in one round

- **3a** Every Reviewer's brief SHALL ask for every issue it can find in this round.
- **3b** For a UI task, a breach of a clause, a listed case, the floor, a token, an accessibility rule, or a security or data rule is a FAIL. It must NOT be filed as `ADVISORY`, however rare.
- **3c** For a UI task, polish that breaks no clause or token, and a chain of events outside the list that breaks no clause and keeps the floor, is `ADVISORY`.
- **3d** A design with no list is judged by its clauses as written. The Leader must NOT turn a FAIL into an `ADVISORY`.

### FR-4: A pre-approved validation does not ask about optional work

- **4a** GIVEN `pre-approved` and an engine state of `consent needed`, WHEN `/akili-validate` reaches the design review, THEN it does not ask, downloads nothing, records `declined (pre-approved, not asked)` and goes on. The detector rows read `Unevaluated` and the design gate is `WARN`, never `PASS`.
- **4b** That record is not an answer from the user: another step may still ask, and no step downloads without an explicit yes.
- **4c** GIVEN `pre-approved` and a FAIL finding, THEN it is fixed without asking by an Implementer, with a non-author re-run, a Reviewer on a different model and at most 3 attempts, counted apart from the task's own.
- **4d** GIVEN `pre-approved` and a WARN finding, THEN it is recorded with its consequence and follow-up, counts as accepted by default, and is neither fixed nor asked about, unless the mandate asks for it or it is a single-answer factual correction.
- **4e** A hard stop, a `PRODUCT_BUG`, a BLOCKED result, or a FAIL whose fix changes a requirement, a design decision or the scope MUST still stop. A check that needs a person still asks.
- **4f** A default acceptance lifts no gate, and a FAIL must NOT be recorded as a WARN to avoid its fix.
- **4g** Under `gated`, or with no `Approval Mode` row, validation asks as today.

### FR-5: Protections stay

- **5a** The five skip conditions, overrides (a) to (g), the never-waived re-run, the 3-attempt ceiling and `author ≠ auditor` MUST keep their wording.
- **5b** `size-routing.md`, `pre-deploy-gate.md`, the personas and the vendored Impeccable files must NOT change.

## 5. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | `akili-specify.md` stays under 62,289 bytes, `akili-execute.md` under 58,816, `context-loading.md` at or under 7,500 |
| NFR-2 | No rule is lost: every base line is present, moved, or on the closed list of intended rewrites with its reason |
| NFR-3 | Docs pages and `CHANGELOG.md` say what changed and claim no measured gain |

## 6. Defect Classes And Gates

| Class | Gate |
|---|---|
| A rule is missing, inverted or in the wrong section | Clause tests in `test/full-loop-perf-round2.test.js`, seen red on the base text |
| A protection is lost | Existing predicate tests; `git diff --exit-code 94cc950 -- <files of 5b>` |
| Two texts disagree | judgment-day and the Reviewer; no command catches it |
| Agents do not follow the text, or the loop is not faster | **Accepted gap.** Only a benchmark rerun shows it, and JC owns that |

## 7. Requirement ID Index

FR-1 to FR-5, NFR-1 to NFR-3.
