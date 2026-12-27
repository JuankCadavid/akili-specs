# Requirements — Size routing and a real LITE profile

**One file decides the route by size. LITE is the default when its gate passes, and it keeps an independent Reviewer while dropping phases, gates and extra tasks.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Type | Change |
| Deliverable | software |
| AI Agent | no |
| Deployed Surface | no — an npm package of prompts, docs and tests |
| Depth | Standard |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-27)`, inherited from `proposal.md` |
| Requirements gate | `auto-approved (pre-approved mode)` |

## 2. Glossary

| Term | Meaning |
|---|---|
| Reference | `.claude/skills/software-architect/references/size-routing.md`, created by this spec |
| LITE gate | The criteria in FR-2 |
| LITE spec | A spec whose `requirements.md` Document Control has the row `Profile: LITE` |
| LITE close | The step that writes both reports at the end of `/akili-execute` (FR-5) |
| Standard flow | The behavior of every command before this spec |

## 3. Context And Scope

- The quick gate accepts only cosmetic or copy edits of about 20 lines (`.claude/commands/akili-quick.md`, *Triviality Gate*).
- `Lite` is today a documentation depth. It removes no phase (`.claude/commands/akili-specify.md`, depth table).
- The panel marks test and validate as done when `test-report.md` and `validation-report.md` exist (`.claude/skills/akili-panel/hooks/flow.mjs:379-380`). `/akili-resume` Step 0 and `/akili-archive` Step 1 look for the same files.
- `/akili-specify` runs judgment-day on every pre-approved spec (*Approval Mode (inherited)*: "Judgment-day itself always runs").

## 4. Functional Requirements

### FR-1: One ordered route table

The Reference SHALL hold the only route table. Rows are taken in order and the first match wins.

| Order | Condition | Route |
|---|---|---|
| 1 | The user names a route | A heavier route than the table gives is used as asked. A lighter one whose gate fails is a stop: name the failed criterion and let the user decide |
| 2 | Passes the `/akili-quick` *Triviality Gate* | `/akili-quick <name>` |
| 3 | Passes the LITE gate | LITE: `/akili-specify <spec-path>` with no proposal. A bug is diagnosed first with the `/akili-propose` *Bug Track* |
| 4 | Anything else | `/akili-propose`, then the Standard flow |

#### Scenarios

- **1a** GIVEN a one-word copy fix, WHEN it is routed, THEN the route is `/akili-quick`.
- **1b** GIVEN the benchmark Todo app request, WHEN it is routed, THEN it fails the quick gate, passes the LITE gate and goes to LITE.
- **1c** GIVEN a small change to sign-in, WHEN it is routed, THEN it goes to the Standard flow, BUT it must NOT go to LITE because it is short.
- **1d** GIVEN a LITE-size request and a user who asks for the full loop, THEN the full loop is used, with no argument.

### FR-2: LITE gate

A request passes only when **every** criterion holds.

| # | Criterion | Holds when |
|---|---|---|
| L1 | Small | About 300 authored lines or fewer changed in existing code, or about 800 or fewer for a new standalone app or tool. Authored lines are those of the `/akili-specify` Step 2.4 table: tests and prose are not counted |
| L2 | One unit | One package or app, and one task delivers it, two at most |
| L3 | No new dependency | No runtime dependency is added |
| L4 | No security surface | No sign-in, permissions, secrets, payments or personal data |
| L5 | No shared contract | No API, event, schema or exported symbol that code outside the change uses is altered. The API of a new app serving only itself is not shared |
| L6 | No existing data at risk | No stored data that already exists is migrated, rewritten or deleted |
| L7 | Plain software | `Deployed Surface: no`, `AI Agent: no`, `Deliverable: software` |
| L8 | Clear | The request states what the user will observe, and no architecture decision is open |

- **L7 and local apps:** an app that only runs on the developer's machine, with no deployment in the request, records `Deployed Surface: no — local only, no deployment requested`. Deploying it later is a separate spec that records `yes`.
- **Unclear criterion:** ask one question. If it stays unclear, or under `pre-approved` when the brief does not settle it, the criterion fails.
- The limits in L1 come from one benchmark run, and the Reference says so.

#### Scenarios

- **2a** GIVEN a request that meets L1–L8, THEN LITE is used without the user asking for it.
- **2b** GIVEN a 40-line change that renames a field other packages read, THEN it fails L5 and is not LITE.
- **2c** GIVEN an unclear criterion under `pre-approved`, THEN it counts as failed, BUT the run must NOT stop to ask.

### FR-3: LITE documents and approval

For a LITE spec, `/akili-specify` SHALL:

| Item | Rule |
|---|---|
| Marker | Write `Profile: LITE` in the `requirements.md` Document Control, beside `Type`, and a `LITE gate` row that says how each criterion is met |
| Approval Mode | With no proposal to inherit from, write the `Approval Mode` row in `requirements.md`: `pre-approved` only on the user's explicit mandate, quoted, else `gated`. Later commands read it there |
| Files | Write `requirements.md`, `design.md` and `tasks.md` in one pass, with today's names. Write no `proposal.md`, except for a bug |
| `requirements.md` | Document Control, a short intent, the requirements with a scenario each, and the edge sweep |
| `design.md` | The decisions that matter, the budget, and the Premise Ledger |
| `tasks.md` | One task, two at most, with every task field that `/akili-specify` Step 3.2 lists |
| Approval | One gate over the three files replaces the three phase gates, and makes their checks. Under `pre-approved` it is logged as `auto-approved (pre-approved mode)` |
| Not run | Judgment-day, scouts and design agents, and the mockup offer |
| Review field | Never `skip-eligible` |

**Edge sweep.** `requirements.md` SHALL turn each row below into a scenario or record `n/a — <reason>`: the same data changed from a second tab or client; an action repeated or double-clicked; a restart or reload; empty, missing and largest input; a failed write or request; untrusted text shown to a user.

A project without baseline docs or `docs/specs/general-setup/` does not stop a LITE spec, and `/akili-constitution` is not required for one.

#### Scenarios

- **3a** GIVEN a `gated` LITE spec, WHEN `/akili-specify` runs, THEN the user is asked to approve once, after `tasks.md` is written.
- **3b** GIVEN a `pre-approved` LITE spec, THEN judgment-day does not run, AND the skip is recorded in `design.md`.
- **3c** GIVEN the Todo app, THEN its spec holds a scenario for a second tab changing the same list.
- **3d** GIVEN a Lite-depth spec that fails the LITE gate, THEN it keeps short documents and the Standard flow, and has no `Profile: LITE` row.

### FR-4: LITE execution keeps independence

For a LITE spec, `/akili-execute` SHALL keep one Implementer and one Reviewer on a different model per attempt, the non-author evidence re-run, the 3-attempt ceiling, and every hard stop.

- It MUST NOT close a task with `REVIEW_SKIPPED`, and MUST NOT let the Leader write the code to save a spawn.
- The Reviewer's brief SHALL ask for the test, or the recorded manual check, that proves each scenario. A scenario with neither is a `FAIL` issue.
- With two tasks, there is no pause between them in any mode: the single approval covers both.
- When `.agents/` is missing, the personas are read from the `akili/templates/` folder installed for the active tool, and `.agents/` is not created. When neither exists, the command stops and names `/akili-constitution`.

#### Scenarios

- **4a** GIVEN a repository with no `.agents/` and AKILI installed, WHEN a LITE spec runs, THEN it runs with the installed personas.
- **4b** GIVEN a spec with no `Profile: LITE` row and no `.agents/`, THEN the command stops as before.
- **4c** GIVEN a scenario with no test and no manual check, THEN the Reviewer fails the task.

### FR-5: LITE close

The last task's evidence re-run SHALL also run the project's whole test suite and its build, type-check and lint commands where they exist. A failure is a `MISMATCH`, handled as today.

After that task is `[x]`, `/akili-execute` SHALL write, in the same run:

| File | Content |
|---|---|
| `test-report.md` | Commands with results, and one row per scenario: test or manual check, result |
| `validation-report.md` | Verdict, the Reviewer's model and its final verdict, open advisories, checks not run, and archive readiness |

- The verdict is `PASS` only when every scenario has evidence and the last Reviewer verdict is `PASS`. A `REVIEW_WAIVED` task gives `WARN`.
- For a UI task, the task closes with its `Design route:` evidence. The report lists the `/akili-validate` design review as not run.
- The next command is `/akili-archive`, whenever the user wants it. `/akili-test` and `/akili-validate` are not owed; a user may still run either, and it then runs in full.
- If the run ends before the reports exist, `/akili-test` and `/akili-validate` are the fallback.

#### Scenarios

- **5a** GIVEN a LITE spec whose last task passes, THEN both reports exist when `/akili-execute` ends, AND the user was asked nothing after the approval.
- **5b** GIVEN the suite fails in the last re-run, THEN the task does not reach `[x]`, AND no report claims `PASS`.

### FR-6: Escalation out of LITE

| When | Signal | Action |
|---|---|---|
| In `/akili-quick` | A quick criterion fails | Stop as today. Name LITE when the LITE gate passes, else `/akili-propose` |
| In `/akili-specify`, before approval | A LITE criterion fails, or a third task is needed | Drop the `Profile` row and continue in the Standard flow, with its three gates. Tell the user which criterion failed |
| In `/akili-execute` | A criterion L2–L8 stops holding | Pivot Protocol. After the user approves, the row becomes `Profile: Standard (escalated from LITE, <date>, <criterion>)`, and `/akili-test` and `/akili-validate` are owed |
| In `/akili-execute` | Size grows | The *Budget Tripwire* decides, not the L1 number |

A run MUST NOT lower a spec to LITE once it has started in the Standard flow, unless the user asks and the gate passes.

#### Scenarios

- **6a** GIVEN a LITE task that turns out to need a new package, THEN the run stops through the Pivot Protocol, also under `pre-approved`.
- **6b** GIVEN a quick request that needs one new condition in one function, THEN quick stops and names LITE.

### FR-7: Older specs are unchanged

An absent `Profile` row, or any value other than `LITE`, SHALL mean the Standard flow. If the Reference cannot be read, the command says so and uses the Standard flow.

- **7a** GIVEN a spec written before this change, THEN no command behaves differently on it.

## 5. Non-Functional Requirements

- **NFR-1 Single source.** Route order, criteria and limits appear only in the Reference. Commands and docs name them and do not restate the numbers.
- **NFR-2 No unmeasured claim.** No shipped text says how much LITE saves. Benchmark figures are given as one run, with the fact that the quick arm's gate was overridden.
- **NFR-3 Contained change.** Personas, `bin/`, the panel and the other commands are not edited.

## 6. Defect Classes And Gates

| Defect class | Gate |
|---|---|
| Content missing from the Reference or a pointer | `test/size-routing.test.js` |
| A surviving sentence that contradicts LITE | Reviewer reads each edited command; validation repeats it |
| An old contract broken | `npm test` |
| An agent routes a real request wrongly | A Tester routes held-out requests from the shipped text alone |
| LITE does not lower real cost | No gate here. Accepted risk, for benchmark Round 2 |

## 7. Requirement Index

FR-1 routes · FR-2 gate · FR-3 documents · FR-4 execution · FR-5 close · FR-6 escalation · FR-7 compatibility · NFR-1..3
