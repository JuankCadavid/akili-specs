# Size Routing

Route every request with the table under *Routes*, first match wins. LITE is the default when its gate passes: it keeps an independent Reviewer and drops phases, gates and extra tasks. This file is the only home of the route order, the criteria and the limits. It is read by path, without activating `software-architect`.

The **LITE profile** is not the **LITE architecture tier** of `software-architect`: the profile sizes the process, the tier sizes the stack.

| Command | Reads this file |
|---|---|
| `/akili-propose` | Step 1, to route the request by size; again when it names the next step |
| `/akili-specify` | Before drafting: the routes and its cases, the gate, documents and approval, live software, escalation |
| `/akili-execute` | Before the first task of a spec with a `Profile` row: the gate's L7 bullets, execution, its steps, close, live software, escalation, compatibility |
| `/akili-test` | When the spec has a `Profile` row and `.agents/tester.md` is missing |
| `/akili-quick` | When a quick criterion fails, to name the next route |
| `/akili-validate`, `/akili-archive` | When the last review of a LITE spec was waived and it records `Deployed Surface: no`: the gate's L7 bullets and close |

| Term | Meaning |
|---|---|
| LITE gate | The criteria L1 to L8 |
| LITE spec | A spec whose `requirements.md` Document Control has the row `Profile: LITE` |
| LITE close | The end of `/akili-execute` for a LITE spec: the last re-run, the two reports and the verdict (*Close*) |
| Standard flow | Each command's behavior apart from the LITE rules here |

## Routes

| Order | Condition | Route |
|---|---|---|
| 1 | The user names a route in words ("full loop", "Standard", "use quick") | A heavier route than the table gives is used as asked, without argument. A lighter one whose gate fails is a stop: name the failed criterion and let the user decide |
| 2 | Passes the `/akili-quick` *Triviality Gate* | `/akili-quick <name>` |
| 3 | Passes the LITE gate | LITE: `/akili-specify <spec-path>` with no proposal. A bug is diagnosed first with the `/akili-propose` *Bug Track* |
| 4 | Anything else | The Standard flow, from `/akili-propose`. When the user already typed `/akili-specify`, continue there in the Standard flow |

- Typing `/akili-propose`, `/akili-specify` or `/akili-quick` is an entry point, not a named route: each applies this table.
- An existing `proposal.md` does not rule LITE out. When the gate passes, it is the approved intent and LITE is used, unless it records that the user chose a heavier route.
- When the user keeps LITE although a criterion fails, the `LITE gate` row records that criterion as `waived by the user`, with the date. A waived criterion no longer triggers escalation. The baseline and the last whole-suite re-run still apply; only the two reports and the verdict of the LITE close are skipped, and baseline failures go in `execution.md`. `/akili-test` and `/akili-validate` are owed. A waiver never lifts the cap of two tasks, and never drops the pre-deploy gate (*Live software*).
- This table decides the size of bugs too, over any other size rule: a bug with logic is LITE only when the LITE gate passes, else it takes the Standard flow in Bug Mode.

### Specify cases

`/akili-specify` takes the first row that matches. Routes are those of the table above.

| Case | Action |
|---|---|
| `requirements.md` already exists without `Profile: LITE` | The spec has started in the Standard flow. Never add the row or lower it to LITE, unless the user asks and the gate passes. If they ask and the gate fails, take the LITE-or-quick stop row below |
| Route 1: the user names LITE or quick, now or in the proposal's `Route` row, and that route's gate fails | Stop, name the failed criterion and let the user decide. If they keep LITE, it is a waiver as *Routes* defines |
| Route 1: the user names Standard, the full loop or LITE, now or in the proposal's `Route` row | Use the named route, without argument. Standard or full loop: Standard flow. LITE: take the Route 3 row, even for a quick-size request |
| Route 2: a quick-size request | Name `/akili-quick <name>` and stop, unless the user wants a spec. Then take the rows below |
| Route 3: the gate passes | LITE is the default: write the `Profile: LITE` row and follow *Documents and approval* |
| Route 4: the gate fails | Standard flow, with no `Profile: LITE` row |

## LITE gate

The gate passes when every criterion holds or is waived by the user. "Passes the gate" and "fails the gate" mean this everywhere in this file. Only the user can waive a criterion (*Routes*). Use LITE then without waiting for the user to ask. A short change that fails a criterion (sign-in, for one) is not LITE unless the user waives it.

| # | Criterion | Holds when |
|---|---|---|
| L1 | Small | About 300 authored lines or fewer changed in existing code, or about 800 or fewer for a new standalone app or tool. Authored lines are those of the `/akili-specify` Step 2.4 table: tests and prose are not counted |
| L2 | One unit | One package or app, and one task delivers it, two at most |
| L3 | No new dependency | No runtime dependency is added |
| L4 | No security surface | No sign-in, permissions, secrets, payments or personal data |
| L5 | No shared contract | No API, event, schema or exported symbol that code outside the change uses is altered. The API of a new app serving only itself is not shared |
| L6 | No existing data at risk | No stored data that already exists is migrated, rewritten or deleted |
| L7 | Plain software, no new exposure | `AI Agent: no`, `Deliverable: software`, and either `Deployed Surface: no`, or `yes` when the software is already live and the change opens no new exposure (*Live software*) |
| L8 | Clear | The request states what the user will observe, and no architecture decision is open |

- **L1 limits:** both are judgment values, not measured thresholds.
- **L7, local apps:** an app that only runs on the developer's machine, when the request asks for no deployment, records `Deployed Surface: no — local only, no deployment requested`. Deploying it later is a separate spec that records `yes`.
- **L7, what shows that an app is local:** one of these holds: the request says the app runs only on the user's machine; the request creates a new app and binds it to the local host; or an earlier spec of that app recorded `no — local only`. AND nothing in the request or the repository shows a deployment (deploy configuration, a deploy pipeline, a public hostname, or a deployed environment named in `docs/infrastructure.md`; that file existing shows nothing by itself). A localhost bind found in the code of an existing app proves nothing: a live app behind a proxy has one too. When something shows a deployment, record `yes`. With neither, the deployment is unclear. An instruction to the agent, such as "work only in this repository" or "do not push", says nothing about where the software runs.
- **L7, checking a `no`:** the last Reviewer of every LITE spec checks it (*Execution*).
- **Unclear criterion:** ask one question. If it stays unclear, the criterion fails. Under `pre-approved`, when the brief does not settle it, the criterion fails and the run does not stop to ask. The next bullet is the exception.
- **Unclear AI agent:** when it is unclear whether the software is an AI agent, stop and ask one question in every mode, `pre-approved` included, and wait for the answer. Never assume a value (*AI Agent Mode* of `/akili-specify`).
- **Unclear deployment under `pre-approved`:** when neither the request nor the repository shows where the software runs, record `Deployed Surface: yes`, log the assumption in the `LITE gate` row (or, in the Standard flow, in the requirements gate row), and do not ask. An assumed `yes` does not show that the software is already live, so L7 fails and the Standard flow runs. This covers a spec with or without a proposal. A `gated` run still asks one question.

## LITE profile

### Documents and approval

For a LITE spec, `/akili-specify` does this:

| Item | Rule |
|---|---|
| Marker | Write `Profile: LITE` in the `requirements.md` Document Control, beside `Type`, and a `LITE gate` row that says how each criterion is met, or that the user waived it |
| Approval Mode | With no proposal to inherit from, write the `Approval Mode` row in `requirements.md`: `pre-approved` only on the user's explicit mandate, quoted, else `gated`. Later commands read it there |
| Format | The rows below are the format when `docs/specs/general-setup/` is missing |
| Files | Write `requirements.md`, `design.md` and `tasks.md` in one pass, under those names. Write no `proposal.md`; a bug has one from its diagnosis, and an existing one stays |
| `requirements.md` | Document Control, a short intent, the requirements with a scenario each, the edge sweep, and one line per defect class naming the command that catches it |
| `design.md` | The decisions that matter, the budget, and the Premise Ledger |
| `tasks.md` | One task, two at most, with every task field that `/akili-specify` Step 3.2 lists |
| Approval | One gate over the three files replaces the three phase gates, and makes their checks. Under `pre-approved` it is logged as `auto-approved (pre-approved mode)`. A bug also keeps the diagnosis approval of `/akili-propose` before it |
| Not run | Judgment-day, scouts and design agents, and the mockup offer. Record the judgment-day skip in `design.md`. The Step 2.3 reversion challenge still applies as written |
| Review field | Never `skip-eligible`. A `checklist` task gets a Reviewer too (*Execute steps*), so the single gate lists no task as one that may close without a Reviewer |

**Edge sweep.** `requirements.md` turns each row into a scenario or records `n/a — <reason>`:

| Case |
|---|
| The same data changed from a second tab or client |
| An action repeated or double-clicked |
| A restart or reload |
| Empty, missing and largest input |
| A failed write or request |
| Untrusted text shown to a user |

- A project without baseline docs or `docs/specs/general-setup/` does not stop a LITE spec, and `/akili-constitution` is not required for one.
- A Lite-depth spec that fails the LITE gate keeps short documents and the Standard flow, and has no `Profile: LITE` row.

### Execution

For a LITE spec, `/akili-execute` keeps one Implementer and one Reviewer on a different model per attempt, the non-author evidence re-run, the 3-attempt ceiling, and every hard stop. The *Baseline* rule under *Close* runs before the first spawn.

- One Reviewer runs per attempt, with the lens checklist. Parallel lens reviewers are not used at any effort.
- With no model registry or wrapper, the Reviewer takes any model the host offers that differs from the Implementer's. When there is none, the existing Reviewer ladder applies, up to the `REVIEW_WAIVED` stop.
- Never close a task with `REVIEW_SKIPPED`, and never let the Leader write the code to save a spawn.
- The Reviewer's brief asks for the test, or the recorded manual check, that proves each scenario. A scenario with neither is a `FAIL` issue.
- With two tasks, there is no pause between them in any mode: the single approval covers both.
- In every LITE spec, whether or not the pre-deploy gate applies, the last Reviewer's brief asks it to check a `Deployed Surface: no` against the *Classify rule* of `pre-deploy-gate.md`, against the diff of the whole spec, which the Leader puts in that brief. When that last review is waived, the Leader makes the check under *Waived last review of a `no`* (*Close*). A `no` the change contradicts is a `FAIL` issue either way, and L7 no longer holds.
- When the pre-deploy gate applies, *Live software* adds checks before the last task's review, and that Reviewer also judges the controls.

These two rules hold for every spec with a `Profile` row, whatever its value, so also after an escalation:

- **Missing `.agents/`:** do not stop. Wherever the command reads an `.agents/` persona, read the file of the same name in the `akili/templates/` folder installed for the active tool, and seed it in the brief even where a wrapper exists; do not create `.agents/`. When neither exists, stop and name `/akili-constitution`. `/akili-test` does the same.
- **Budget Tripwire:** check the recorded budget at every finalize, also at `Lite` depth.

### Execute steps

What a LITE spec changes in the steps of `/akili-execute`:

| Step | Rule |
|---|---|
| Step 1, no eligible task | With no waived criterion, every task `[x]` and a report of the *Close* still missing, run the *Close* first. With a waived criterion and every task `[x]`, name `/akili-test` instead |
| Step 1, parallel execution | LITE tasks do not run in parallel. The last task is the last in `tasks.md` order |
| Step 2.3, *Review intensity* | The predicate is never used, whatever the `Review` value: every attempt gets a Reviewer, and no task closes with `REVIEW_SKIPPED` |
| Step 2.3, evidence re-run and *Pre-review gate* | On the last task they also cover the *Last re-run*, and the gate checks of *Live software* when the pre-deploy gate applies. These are the only checks added to those the task names. A failure the *Baseline* did not record is a `MISMATCH`, so the task does not reach `[x]`; one it did record is not. The results come from the non-author run: that the Implementer's report lacks them is not an owed item. A `PENDING` that `pre-deploy-gate.md` allows is not `NOT GREEN`; it goes to the Reviewer. A control mechanism found missing is a Pivot, not a `MISMATCH` (*Live software*). No Reviewer is spawned before the gate allows it |
| Step 2.3, lens modes | The lens checklist at every effort and on every surface |
| Step 3 | After the last task is `[x]`, write the reports and the verdict (*Close*) |
| Step 5 | The continue gate does not apply between the tasks or before the *Close*, in any mode: the single approval covers both tasks, and the *Close* asks nothing. A HALT, a Pivot, the other hard stops and a `FAIL` verdict still stop for the user. After a `PASS` or `WARN` verdict, name `/akili-archive` as the next command. With a waived criterion there is no verdict: name `/akili-test`, then `/akili-validate`, as next |
| Step 5, Approval Mode | With no proposal, read the row from `requirements.md`. It still applies after an escalation |

### Close

On a spec with a waived criterion (*Routes*), *Baseline* and *Last re-run* still apply. Only the two reports and the verdict are skipped; baseline failures are recorded in `execution.md`. The pre-deploy gate then belongs to `/akili-test` and `/akili-validate` (*Live software*).

**Baseline.** Whenever the repository already has a test suite, build, type-check or lint commands, the Leader runs them once before the first Implementer spawn and records the result.

**Last re-run.** The last task's evidence re-run also runs the project's whole test suite and its build, type-check and lint commands where they exist. A failure is a `MISMATCH`, handled as any other: the task does not reach `[x]`, and no report claims `PASS`. A failure already in the baseline is not a `MISMATCH`: list it in `validation-report.md`, or in `execution.md` under a waiver. A new failure is.

After that task is `[x]`, when no criterion is waived, `/akili-execute` writes both files in the same run, without asking the user:

| File | Content |
|---|---|
| `test-report.md` | Commands with results, and one row per scenario: test or manual check, result |
| `validation-report.md` | Verdict, the Reviewer's model and its final verdict, open advisories, checks not run, and archive readiness |

When the pre-deploy gate applies, both files also carry what the *Close* row of *Live software* lists.

The verdict takes the first row that matches:

| Order | Condition | Verdict |
|---|---|---|
| 1 | A scenario has no evidence, or its test or check failed or was inconclusive; or the pre-deploy gate is FAIL or BLOCKED (*Live software*); or the last review was waived and a `Deployed Surface: no` is wrong or unproved (below) | `FAIL`, not archive-ready |
| 2 | Any task closed with a `REVIEW_WAIVED` record, a baseline failure remains, or the pre-deploy gate is WARN (*Live software*) | `WARN` |
| 3 | Otherwise | `PASS` |

**Waived last review of a `no`.** When the last task closed with `REVIEW_WAIVED` and the spec records `Deployed Surface: no`, the Leader checks that row before the verdict: against the *Classify rule* of `pre-deploy-gate.md`, the signs of a deployment listed under *LITE gate* (L7), and the diff of the whole spec. `execution.md` records what was read for each sign.

- **Wrong:** a `no` that the change, the request or the repository contradicts is a hard `FAIL`, never a `WARN`, whoever finds it and whenever: the Leader, `/akili-validate` or `/akili-archive`. A `WARN` already written becomes `FAIL`.
- **Unproved:** a check that is missing or settles nothing counts as wrong until it is made and settles the row.
- **Nothing lifts it:** not the review waiver, a waived criterion, pre-approval, or a user who accepts the finding. With a waived criterion there are no reports, so the `FAIL` goes in `execution.md` and the run stops.
- **Way out of a wrong one:** the last task goes back to `[~]`, also when the software is live, and the Pivot Protocol corrects the row to `yes`. `/akili-test`, then `/akili-validate`, are then owed, also when L7 was waived.
- **Right and proved:** the `WARN` of row 2 stands.

- A manual check is performed by the Leader or the user, never by the Implementer alone, and `execution.md` records who did it and what was seen.
- For a UI task, the task closes with its `Design route:` evidence. The report lists the `/akili-validate` design review as not run.
- On `PASS` or `WARN` the next command is `/akili-archive`, whenever the user wants it.
- On `FAIL` the task goes back to `[~]` and the run stops for the user, with the failing scenarios named. The waived last review of a live change is the exception: its tasks stay `[x]` and both commands are owed (*Live software*), except with a wrong `no` (*Way out of a wrong one*).
- Unless a criterion is waived, or the last review of a live change was waived (*Live software*), `/akili-test` and `/akili-validate` are not owed; the user may still run either, and it then runs in full.
- If the run ends before the reports exist, `/akili-test` and `/akili-validate` are the fallback.

### Live software

A change to software that the request or the repository shows is already live is LITE when L1 to L8 hold. **New exposure** fails L7: a first deployment; a new entry point (route, method, webhook, hostname); a new source of untrusted input; or a change to authentication, CORS, security headers, throttling, alerts, or the deploy pipeline or its target. A route is one the server answers.

| Change to live software | L7 |
|---|---|
| A fix or new logic inside an existing function, page or worker | Holds |
| An optional field added to a response | Holds, and L5 holds: an added optional field alters no contract |
| A page or view that only the client renders, over existing routes | Holds |
| A new server route, also one behind sign-in | Fails |
| A worker that reads a new queue, a new upload, or a new request parameter | Fails |
| A control mechanism the app lacks today (alerts, throttling, headers, deploy guard) | Fails |

`/akili-specify` checks before approval that a mechanism exists for each applicable control. A missing one fails L7, so the Standard flow adds it. One found missing during execution is a Pivot, and uses no rework attempt.

`pre-deploy-gate.md` is the only home of the 15 controls, the evidence rules, the verdict and the traffic rule. All of them apply to a LITE spec whenever that gate applies, by its *Classify rule*, and not only when the row says `yes`:

| Step | Rule |
|---|---|
| Specify | *Deployed Surface Mode* items 2 to 6 of `/akili-specify` apply in the one pass, and the single approval makes their checks. Controls may be grouped and prior `PASS` evidence reused only as `pre-deploy-gate.md` allows |
| Checks | Before every Reviewer spawn of the last task, on that attempt's final code, someone who did not write the code (the Leader, or a Verifier when the Leader wrote any of it) runs the negative checks that can run locally or in a non-production environment, and records in `execution.md` one row or group per control, all 15 IDs. They never deploy, probe production or a third party, or send load |
| Review | That Reviewer gets those rows, `pre-deploy-gate.md`, the mechanisms in `design.md` and the diff of the whole spec, and judges every control. A `FAIL`, a missing row, or a `PENDING` or `N/A` that breaks a rule is a `FAIL` issue |
| Close | `test-report.md` carries the *Pre-Deploy Gate* section, and `validation-report.md` the gate verdict, the row that decided it, and `CLEARED` or `NOT CLEARED for production traffic` |
| Verdict | Gate FAIL or BLOCKED joins row 1 of the verdict table (`FAIL`), and gate WARN joins row 2 (`WARN`) |
| Waived review | When the last task closed with `REVIEW_WAIVED`, nobody independent judged the controls. For a live change this wins over the `WARN` of the verdict table: the verdict is `FAIL`, the tasks stay `[x]`, and `/akili-test`, then `/akili-validate`, are owed. A wrong `no` follows *Way out of a wrong one* (*Close*) instead |
| Release | A deploy that opens production traffic stays a release step after the close, never a task, and waits for `CLEARED`. With a waived criterion or a waived last review, it follows `/akili-validate`, not the LITE close. Neither pre-approval nor a LITE waiver changes this. After a `NOT CLEARED` deploy to a closed target, `/akili-validate` runs again as `pre-deploy-gate.md` says |

When a criterion is waived, the close writes no reports, so `/akili-test` and `/akili-validate` own the gate, in full.

## Escalation

| When | Signal | Action |
|---|---|---|
| In `/akili-quick` | A quick criterion fails | Stop. Name LITE when the LITE gate passes, else `/akili-propose` |
| In `/akili-specify`, before approval | A LITE criterion that is not waived fails, or a third task is needed, waiver or not | Drop the `Profile` row and continue in the Standard flow, with its three gates. Tell the user which criterion failed |
| In `/akili-execute` | A criterion L2 to L8 that is not waived stops holding, or a third task is needed, waiver or not | Pivot Protocol, also under `pre-approved`. After the user approves, the row becomes `Profile: Standard (escalated from LITE, <date>, <criterion>)`, and `/akili-test` and `/akili-validate` are owed |
| In `/akili-execute` | Size grows | The *Budget Tripwire* decides, not the L1 number |

A spec has started in the Standard flow once `requirements.md` exists without `Profile: LITE`. From then on, never lower it to LITE, unless the user asks and the gate passes.

## Compatibility

- An absent `Profile` row, or any value other than `LITE`, means the Standard flow. The only rules that still apply to a non-`LITE` value are the two under *Execution* for every spec with a `Profile` row.
- A spec with no `Profile` row and no `.agents/` stops the command.
- If this file cannot be read, say so and use the Standard flow.
