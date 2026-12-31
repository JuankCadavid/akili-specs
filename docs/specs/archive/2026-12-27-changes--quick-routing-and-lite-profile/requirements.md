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
| Reopened | 2026-12-27, by JC's answers after validation: FR-2 L7 and the unclear rule, new FR-8, NFR-3. The waiver rules of FR-1, FR-2 and FR-6 are confirmed |

## 2. Glossary

| Term | Meaning |
|---|---|
| Reference | `.claude/skills/software-architect/references/size-routing.md`, created by this spec |
| LITE gate | The criteria in FR-2 |
| LITE spec | A spec whose `requirements.md` Document Control has the row `Profile: LITE` |
| LITE close | The last re-run, the two reports and the verdict at the end of `/akili-execute` (FR-5) |
| Standard flow | The behavior of every command before this spec |

## 3. Context And Scope

- The quick gate accepts only cosmetic or copy edits of about 20 lines (`.claude/commands/akili-quick.md`, *Triviality Gate*).
- `Lite` is today a documentation depth. It removes no phase (`.claude/commands/akili-specify.md`, depth table).
- The panel marks test and validate as done when `test-report.md` and `validation-report.md` exist (`.claude/skills/akili-panel/hooks/flow.mjs:379-380`). `/akili-resume` Step 0 and `/akili-archive` Step 1 look for the same files.
- `/akili-specify` runs judgment-day on every pre-approved spec. Two places say so: *Approval Mode (inherited)* and Step 2.5.
- `/akili-execute` skips the *Budget Tripwire* for a spec "with no recorded budget (written before this existed, or `Lite` depth)".
- `/akili-test` and `/akili-execute` stop when the project has no `.agents/` persona.

## 4. Functional Requirements

### FR-1: One ordered route table

The Reference SHALL hold the only route table, and SHALL say that the LITE profile is not the LITE architecture tier of `software-architect`. Rows are taken in order and the first match wins.

| Order | Condition | Route |
|---|---|---|
| 1 | The user names a route in words ("full loop", "Standard", "use quick") | A heavier route than the table gives is used as asked. A lighter one whose gate fails is a stop: name the failed criterion and let the user decide |
| 2 | Passes the `/akili-quick` *Triviality Gate* | `/akili-quick <name>` |
| 3 | Passes the LITE gate | LITE: `/akili-specify <spec-path>` with no proposal. A bug is diagnosed first with the `/akili-propose` *Bug Track* |
| 4 | Anything else | The Standard flow, from `/akili-propose`. When the user already typed `/akili-specify`, it continues there as today |

- Typing `/akili-propose`, `/akili-specify` or `/akili-quick` is an entry point, not a named route: each applies this table.
- An existing `proposal.md` does not rule LITE out. When the gate passes, it is the approved intent and LITE is used, unless it records that the user chose a heavier route.
- When the user keeps LITE although a criterion fails, the `LITE gate` row records that criterion as `waived by the user`, with the date. A waived criterion no longer triggers escalation. The baseline and the last whole-suite re-run still apply; only the two reports and the verdict of the LITE close are skipped, and baseline failures go in `execution.md`. `/akili-test` and `/akili-validate` are owed. A waiver never lifts the cap of two tasks.
- This table also replaces older size routing for bugs: a bug with logic is LITE only when the LITE gate passes, else it takes the Standard flow in Bug Mode.

#### Scenarios

- **1a** GIVEN a one-word copy fix, WHEN it is routed, THEN the route is `/akili-quick`.
- **1b** GIVEN the benchmark Todo app request, WHEN it is routed, THEN it fails the quick gate, passes the LITE gate and goes to LITE.
- **1c** GIVEN a small change to sign-in, WHEN it is routed, THEN it goes to the Standard flow, BUT it must NOT go to LITE because it is short.
- **1e** GIVEN a bug in sign-in logic, THEN it is diagnosed in `/akili-propose` and specified in the Standard flow, in Bug Mode.
- **1d** GIVEN a LITE-size request and a user who asks for the full loop, THEN the full loop is used, with no argument.

### FR-2: LITE gate

The gate passes when **every** criterion holds or is waived by the user (FR-1). "Fails the gate" and "passes the gate" have this meaning everywhere.

| # | Criterion | Holds when |
|---|---|---|
| L1 | Small | About 300 authored lines or fewer changed in existing code, or about 800 or fewer for a new standalone app or tool. Authored lines are those of the `/akili-specify` Step 2.4 table: tests and prose are not counted |
| L2 | One unit | One package or app, and one task delivers it, two at most |
| L3 | No new dependency | No runtime dependency is added |
| L4 | No security surface | No sign-in, permissions, secrets, payments or personal data |
| L5 | No shared contract | No API, event, schema or exported symbol that code outside the change uses is altered. The API of a new app serving only itself is not shared |
| L6 | No existing data at risk | No stored data that already exists is migrated, rewritten or deleted |
| L7 | Plain software, no new exposure | `AI Agent: no`, `Deliverable: software`, and either `Deployed Surface: no`, or `yes` when the software is already live and the change opens no new exposure (FR-8) |
| L8 | Clear | The request states what the user will observe, and no architecture decision is open |

- **L7 and local apps:** `software-architect/references/pre-deploy-gate.md` SHALL list, in its `no` rule, an app that only runs on the developer's machine when the request asks for no deployment. Such an app records `Deployed Surface: no — local only, no deployment requested`. Deploying it later is a separate spec that records `yes`.
- **What shows that an app is local:** one of these holds: the request says the app runs only on the user's machine; the request creates a new app and binds it to the local host; or an earlier spec of that app recorded `no — local only`. AND nothing in the request or the repository shows a deployment (deploy configuration, a deploy pipeline, a public hostname, or a deployed environment named in `docs/infrastructure.md`; that file existing shows nothing by itself). A localhost bind found in the code of an existing app proves nothing: a live app behind a proxy has one too. When something shows a deployment, record `yes`. With neither, the deployment is unclear. An instruction to the agent, such as "work only in this repository" or "do not push", says nothing about where the software runs. In a LITE spec the last Reviewer checks every `no` against the *Classify rule* of `pre-deploy-gate.md`, on the diff of the whole spec; when that review is waived, the Leader does it and records the result; a `no` the change contradicts is a `FAIL` issue and L7 no longer holds. *Amended after archive (JC, 2026-12-27):* with the last review waived, a wrong or unproved `no` is a hard `FAIL`, never a `WARN`, whoever finds it, and nobody can accept it away.
- **Unclear criterion:** ask one question. If it stays unclear, or under `pre-approved` when the brief does not settle it, the criterion fails.
- **Unclear deployment under `pre-approved`:** when neither the request nor the repository shows where the software runs, record `Deployed Surface: yes`, log the assumption in the `LITE gate` row (or, in the Standard flow, in the requirements gate row), and do not ask. `/akili-specify` *Deployed Surface Mode* item 1 SHALL say the same for every spec. An assumed `yes` does not show that the software is already live, so L7 fails and the Standard flow runs. The rule covers a spec with or without a proposal. A `gated` run still asks one question.
- Both limits in L1 are judgment values, and the Reference says so. The Todo app took about 560, 690 and 1,760 lines without tests in the quick, plain and full arms. Nothing in the benchmark supports the 300 figure. The user confirmed 800 on 2026-12-27.

#### Scenarios

- **2a** GIVEN a request that meets L1–L8, THEN LITE is used without the user asking for it.
- **2b** GIVEN a 40-line change that renames a field other packages read, THEN it fails L5 and is not LITE.
- **2c** GIVEN an unclear criterion under `pre-approved`, THEN it counts as failed, BUT the run must NOT stop to ask. *Exception confirmed by JC, 2026-12-27:* when it is unclear whether the software is an AI agent, the run stops and asks in every mode.
- **2d** GIVEN a `pre-approved` run where the deployment is unclear, THEN `Deployed Surface: yes` is recorded with the assumption, AND the Standard flow runs, BUT the run must NOT stop to ask.
- **2e** GIVEN the benchmark Todo prompt (a new app on host `127.0.0.1`, with no deployment shown), THEN it records `no — local only, no deployment requested` and stays LITE.
- **2f** GIVEN a fix in an app whose repository has a deploy pipeline, and a request that says "work only in this repository", THEN it does NOT record `no`.
- **2g** GIVEN a later fix to the local Todo app, whose earlier spec recorded `no — local only`, with no deployment shown, THEN it records `no` and may be LITE.
- **2h** GIVEN an existing app that binds `127.0.0.1`, with no deploy files, no earlier record and a request that does not say where it runs, THEN the deployment is unclear, BUT it must NOT record `no`.

### FR-3: LITE documents and approval

For a LITE spec, `/akili-specify` SHALL:

| Item | Rule |
|---|---|
| Marker | Write `Profile: LITE` in the `requirements.md` Document Control, beside `Type`, and a `LITE gate` row that says how each criterion is met |
| Approval Mode | With no proposal to inherit from, write the `Approval Mode` row in `requirements.md`: `pre-approved` only on the user's explicit mandate, quoted, else `gated`. Later commands read it there |
| Format | The rows below are the format when `docs/specs/general-setup/` is missing |
| Files | Write `requirements.md`, `design.md` and `tasks.md` in one pass, with today's names. Write no `proposal.md`; a bug has one from its diagnosis, and an existing one stays |
| `requirements.md` | Document Control, a short intent, the requirements with a scenario each, and the edge sweep |
| `design.md` | The decisions that matter, the budget, and the Premise Ledger |
| `tasks.md` | One task, two at most, with every task field that `/akili-specify` Step 3.2 lists |
| Approval | One gate over the three files replaces the three phase gates, and makes their checks. Under `pre-approved` it is logged as `auto-approved (pre-approved mode)` |
| Not run | Judgment-day, scouts and design agents, and the mockup offer. The Step 2.3 reversion challenge still applies as written |
| Review field | Never `skip-eligible` |

**Edge sweep.** `requirements.md` SHALL turn each row below into a scenario or record `n/a — <reason>`: the same data changed from a second tab or client; an action repeated or double-clicked; a restart or reload; empty, missing and largest input; a failed write or request; untrusted text shown to a user.

A project without baseline docs or `docs/specs/general-setup/` does not stop a LITE spec, and `/akili-constitution` is not required for one.

#### Scenarios

- **3a** GIVEN a `gated` LITE spec that is not a bug, WHEN `/akili-specify` runs, THEN the user is asked to approve once, after `tasks.md` is written. A bug also has the diagnosis approval of `/akili-propose` before it.
- **3b** GIVEN a `pre-approved` LITE spec, THEN judgment-day does not run, AND the skip is recorded in `design.md`.
- **3c** GIVEN the Todo app, THEN its spec holds a scenario for a second tab changing the same list.
- **3d** GIVEN a Lite-depth spec that fails the LITE gate, THEN it keeps short documents and the Standard flow, and has no `Profile: LITE` row.

### FR-4: LITE execution keeps independence

For a LITE spec, `/akili-execute` SHALL keep one Implementer and one Reviewer on a different model per attempt, the non-author evidence re-run, the 3-attempt ceiling, and every hard stop.

- One Reviewer runs per attempt, with the lens checklist. Parallel lens reviewers are not used at any effort.
- With no model registry or wrapper, the Reviewer takes any model the host offers that differs from the Implementer's. When there is none, the existing Reviewer ladder applies, up to the `REVIEW_WAIVED` stop.
- It MUST NOT close a task with `REVIEW_SKIPPED`, and MUST NOT let the Leader write the code to save a spawn.
- The Reviewer's brief SHALL ask for the test, or the recorded manual check, that proves each scenario. A scenario with neither is a `FAIL` issue.
- With two tasks, there is no pause between them in any mode: the single approval covers both.
- When `.agents/` is missing, the personas are read from the `akili/templates/` folder installed for the active tool, and `.agents/` is not created. When neither exists, the command stops and names `/akili-constitution`. `/akili-test` does the same. This holds for every spec with a `Profile` row, so also after an escalation.
- The *Budget Tripwire* checks the recorded budget of every spec with a `Profile` row, at every finalize.

#### Scenarios

- **4a** GIVEN a repository with no `.agents/` and AKILI installed, WHEN a LITE spec runs, THEN it runs with the installed personas.
- **4b** GIVEN a spec with no `Profile` row and no `.agents/`, THEN the command stops as before.
- **4c** GIVEN a scenario with no test and no manual check, THEN the Reviewer fails the task.

### FR-5: LITE close

The last task's evidence re-run SHALL also run the project's whole test suite and its build, type-check and lint commands where they exist. A failure is a `MISMATCH`, handled as today.

Whenever the repository already has such commands, the Leader runs those commands once before the first Implementer spawn and records the result. A failure already in that baseline is not a `MISMATCH`: it is listed in `validation-report.md`. A new failure is.

After that task is `[x]`, `/akili-execute` SHALL write, in the same run:

| File | Content |
|---|---|
| `test-report.md` | Commands with results, and one row per scenario: test or manual check, result |
| `validation-report.md` | Verdict, the Reviewer's model and its final verdict, open advisories, checks not run, and archive readiness |

- The verdict takes the first row that matches:

| Order | Condition | Verdict |
|---|---|---|
| 1 | A scenario has no evidence, or its test or check failed or was inconclusive; or the pre-deploy gate is FAIL or BLOCKED (FR-8); or the last review was waived and a `Deployed Surface: no` is wrong or unproved | `FAIL`, not archive-ready |
| 2 | Any task closed with a `REVIEW_WAIVED` record, a baseline failure remains, or the pre-deploy gate is WARN | `WARN` |
| 3 | Otherwise | `PASS` |

- A manual check is performed by the Leader or the user, never by the Implementer alone, and `execution.md` records who did it and what was seen.
- For a UI task, the task closes with its `Design route:` evidence. The report lists the `/akili-validate` design review as not run.
- On `PASS` or `WARN` the next command is `/akili-archive`, whenever the user wants it. On `FAIL` the task goes back to `[~]` and the run stops for the user, with the failing scenarios named. The waived last review of a live change is the exception: its tasks stay `[x]` and both commands are owed (FR-8). Otherwise `/akili-test` and `/akili-validate` are not owed; a user may still run either, and it then runs in full.
- If the run ends before the reports exist, `/akili-test` and `/akili-validate` are the fallback.

#### Scenarios

- **5a** GIVEN a LITE spec whose last task passes, THEN both reports exist when `/akili-execute` ends, AND the user was asked nothing after the approval.
- **5b** GIVEN the suite fails in the last re-run, THEN the task does not reach `[x]`, AND no report claims `PASS`.
- **5c** GIVEN a LITE spec whose last review was waived and whose `Deployed Surface: no` is wrong or unproved, THEN the verdict is `FAIL`, AND `/akili-validate` and `/akili-archive` give the same result when they find it, BUT it must NOT close as `WARN`, also when the user accepts the finding. *(Added after archive.)*

### FR-6: Escalation out of LITE

| When | Signal | Action |
|---|---|---|
| In `/akili-quick` | A quick criterion fails | Stop as today. Name LITE when the LITE gate passes, else `/akili-propose` |
| In `/akili-specify`, before approval | A LITE criterion that is not waived fails, or a third task is needed, waiver or not | Drop the `Profile` row and continue in the Standard flow, with its three gates. Tell the user which criterion failed |
| In `/akili-execute` | A criterion L2–L8 that is not waived stops holding, or a third task is needed, waiver or not | Pivot Protocol. After the user approves, the row becomes `Profile: Standard (escalated from LITE, <date>, <criterion>)`, and `/akili-test` and `/akili-validate` are owed |
| In `/akili-execute` | Size grows | The *Budget Tripwire* decides, not the L1 number |

A spec has started in the Standard flow once `requirements.md` exists without `Profile: LITE`. From then on a run MUST NOT lower it to LITE, unless the user asks and the gate passes.

#### Scenarios

- **6a** GIVEN a LITE task that turns out to need a new package, THEN the run stops through the Pivot Protocol, also under `pre-approved`.
- **6b** GIVEN a quick request that needs one new condition in one function, THEN quick stops and names LITE.

### FR-7: Older specs are unchanged

An absent `Profile` row, or any value other than `LITE`, SHALL mean the Standard flow; only the persona fallback and the *Budget Tripwire* rule of FR-4 read a non-LITE value. If the Reference cannot be read, the command says so and uses the Standard flow.

- **7a** GIVEN a spec written before this change, THEN no command behaves differently on it. A `pre-approved` spec that starts later no longer gets the deployment question. One exception: an older local-only app with a missing or contradicted `Deployed Surface` row now classifies as not deployed.

### FR-8: LITE for software that is already live (added by JC, 2026-12-27)

A change to software that the request or the repository shows is already live SHALL be LITE when L1 to L8 hold. JC confirmed on 2026-12-27 that **new exposure** fails L7. New exposure is a first deployment; a new entry point (route, method, webhook, hostname); a new source of untrusted input; or a change to authentication, CORS, security headers, throttling, alerts, or the deploy pipeline or its target. A route is one the server answers.

| Change to live software | L7 |
|---|---|
| A fix or new logic inside an existing function, page or worker | Holds |
| An optional field added to a response | Holds, and L5 holds: an added optional field alters no contract |
| A page or view that only the client renders, over existing routes | Holds |
| A new server route, also one behind sign-in | Fails |
| A worker that reads a new queue, a new upload, or a new request parameter | Fails |
| A control mechanism the app lacks today (alerts, throttling, headers, deploy guard) | Fails |

`/akili-specify` SHALL check before approval that a mechanism exists for each applicable control. A missing one fails L7, so the Standard flow adds it. One found missing during execution is a Pivot, and uses no rework attempt.

`pre-deploy-gate.md` stays the only home of the 15 controls, the evidence rules, the verdict and the traffic rule. All of them apply to a LITE spec whenever that gate applies, by its *Classify rule*, and not only when the row says `yes`:

| Step | Rule |
|---|---|
| Specify | *Deployed Surface Mode* items 2 to 6 apply in the one pass, and the single approval makes their checks. Controls may be grouped and prior `PASS` evidence reused only as the reference allows |
| Checks | Before every Reviewer spawn of the last task, on that attempt's final code, someone who did not write the code (the Leader, or a Verifier when the Leader wrote any of it) runs the negative checks that can run locally or in a non-production environment, and records one row or group per control in `execution.md`, all 15 IDs. They never deploy, probe production or a third party, or send load |
| Review | That Reviewer gets those rows, the reference, the mechanisms in `design.md` and the diff of the whole spec, and judges every control. A `FAIL`, a missing row, or a `PENDING` or `N/A` that breaks a rule is a `FAIL` issue |
| Close | `test-report.md` carries the *Pre-Deploy Gate* section, and `validation-report.md` the gate verdict, the row that decided it, and `CLEARED` or `NOT CLEARED for production traffic` |
| Verdict | Gate FAIL or BLOCKED joins row 1 of the FR-5 verdict table (`FAIL`), and gate WARN joins row 2 (`WARN`) |
| Waived review | When the last task closed with `REVIEW_WAIVED`, nobody independent judged the controls. For a live change this wins over the `WARN` of FR-5: the verdict is `FAIL`, the tasks stay `[x]`, and `/akili-test`, then `/akili-validate`, are owed |
| Release | A deploy that opens production traffic stays a release step after the close, never a task, and waits for `CLEARED`. With a waived criterion or a waived last review it follows `/akili-validate` instead. Neither pre-approval nor a LITE waiver changes this. After a `NOT CLEARED` deploy to a closed target, `/akili-validate` runs again as the reference says |

When a criterion is waived, the close writes no reports, so `/akili-test` and `/akili-validate` own the gate, in full.

#### Scenarios

- **8a** GIVEN a one-function fix in a live web app, with no new exposure, THEN it is LITE, AND all 15 controls have a row judged by the Reviewer.
- **8b** GIVEN a small change that adds a public route to a live service, THEN it fails L7 and takes the Standard flow.
- **8c** GIVEN the Todo app with a request to put it online, THEN it fails L7, because it is a first deployment.
- **8d** GIVEN a LITE spec whose alert check still needs the target environment, THEN the verdict is `WARN` and `NOT CLEARED for production traffic`, AND no production traffic opens.
- **8e** GIVEN a control with no row, THEN the task does not reach `[x]`, BUT it must NOT close as LITE without the gate.
- **8g** GIVEN a live app with no alerts, THEN `/akili-specify` finds the missing mechanism before approval and uses the Standard flow.
- **8h** GIVEN a live LITE change whose review was waived, THEN it is `FAIL` and not archive-ready until `/akili-test` and `/akili-validate` have run.
- **8f** GIVEN a `pre-approved` LITE run, THEN it still never deploys to production by itself.

## 5. Non-Functional Requirements

- **NFR-1 Single source.** Route order, criteria and limits appear only in the Reference. Commands and docs name them and do not restate the numbers.
- **NFR-2 No unmeasured claim.** Until the rerun of NFR-4, shipped text gives the measured change only as the placeholder `[TBD % after post-fix benchmark rerun]`. Targets are called targets. Benchmark figures are given as one run, with the fact that the quick arm's gate was overridden.
- **NFR-3 Contained change.** Personas, `bin/`, the panel, `/akili-validate`, `/akili-archive` and `/akili-resume` are not edited. `/akili-test` changes only where it looks for its persona. `pre-deploy-gate.md` changes only its `no` rule and the sentences that name `/akili-validate` as the only step that gives the verdict; its 15 controls, evidence rules, verdict table and traffic rule do not change.

- **NFR-4 Measured performance (added by JC, 2026-12-27).** A post-fix rerun of the same Todo prompt, taken by LITE, SHALL be compared with the full-loop arm of 2026-12-27:

| Metric | Baseline (full loop) | Target for LITE | Reduction |
|---|---|---|---|
| Wall time, request to archive | 107.3 min | 26.8 min or less | 75% or more |
| Tokens, same span | 53.34M | 13.3M or less | 75% or more |
| Human stops, same span | 5 | 1 or fewer | 80% or more |
| `/akili-execute` time, LITE close included | 68.1 min | 17.0 min or less | 75% or more |
| `/akili-execute` tokens, LITE close included | 35.03M | 8.7M or less | 75% or more |
| Acceptance | 14/14 | 14/14 | no loss |
| Escaped edge defects | 0 | 0 | no loss |

  - **Span.** 107.3 min is start to end of the full arm. It includes `/akili-constitution` (4.1 min on the clock, 3.70M tokens, 1 stop), which LITE does not need. The result is therefore also given without it: 103.2 min, 49.64M tokens, 4 stops. That run had no `/akili-propose` phase and did not run `/akili-test` (its archive summary records the accepted gap), so the baseline is lower than a complete loop would be.
  - **Rerun conditions.** The same starting repository with AKILI installed and no constitution, the same prompt, a `pre-approved` mandate for routine gates, and `/akili-archive` included. The full arm also ran `pre-approved` (its `execution.md` and `archive-summary.md` record it), so its 5 stops and the rerun's are counted under the same mode. The announcement says so.
  - "0 escaped edge defects" comes from JC's brief; the log does not record it.
  - The targets are goals accepted by JC on 2026-12-27, not predictions. Reduction is `(baseline - rerun) / baseline`, from the same collector (`collect_usage.mjs`).
  - The rerun happens after this spec ships its code and is not run here. A missed target is reported with its real number; the target is not edited to fit.
  - The comparison is LITE against the full loop on one small app. No text may say that the full loop itself became faster.

- **NFR-5 Announcement draft.** `CHANGELOG.md` *Unreleased* SHALL carry a performance entry with the baseline figures, the targets and one placeholder per measured metric. A released version section MUST NOT contain the placeholder.

## 6. Defect Classes And Gates

| Defect class | Gate |
|---|---|
| Content missing from the Reference or a pointer | `test/size-routing.test.js` |
| A surviving sentence that contradicts LITE | Reviewer reads each edited command; validation repeats it |
| An old contract broken | `npm test` |
| An agent routes a real request wrongly | A Tester routes held-out requests from the shipped text alone |
| LITE does not lower real cost | The NFR-4 rerun, after this spec. Until then the criterion is open and `/akili-validate` reports it as `WARN` |
| A release announces an unmeasured figure | `test/size-routing-docs.test.js` fails when a released CHANGELOG section holds the placeholder |

## 7. Requirement Index

FR-1 routes · FR-2 gate · FR-3 documents · FR-4 execution · FR-5 close · FR-6 escalation · FR-7 compatibility · FR-8 live software · NFR-1..5
