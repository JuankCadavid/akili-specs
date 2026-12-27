# Size Routing

Route every request with the table under *Routes*, first match wins. LITE is the default when its gate passes: it keeps an independent Reviewer and drops phases, gates and extra tasks. This file is the only home of the route order, the criteria and the limits. It is read by path, without activating `software-architect`.

The **LITE profile** is not the **LITE architecture tier** of `software-architect`: the profile sizes the process, the tier sizes the stack.

| Command | Reads this file |
|---|---|
| `/akili-propose` | Step 1, to route the request by size; again when it names the next step |
| `/akili-specify` | Before drafting: the gate, documents and approval, escalation |
| `/akili-execute` | Before the first task of a spec with a `Profile` row: execution, close, escalation |
| `/akili-test` | When the spec has a `Profile` row and `.agents/tester.md` is missing |
| `/akili-quick` | When a quick criterion fails, to name the next route |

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
- When the user keeps LITE although a criterion fails, the `LITE gate` row records that criterion as `waived by the user`, with the date. A waived criterion no longer triggers escalation. The baseline and the last whole-suite re-run still apply; only the two reports and the verdict of the LITE close are skipped, and baseline failures go in `execution.md`. `/akili-test` and `/akili-validate` are owed. A waiver never lifts the cap of two tasks.
- This table decides the size of bugs too, over any other size rule: a bug with logic is LITE only when the LITE gate passes, else it takes the Standard flow in Bug Mode.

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
| L7 | Plain software | `Deployed Surface: no`, `AI Agent: no`, `Deliverable: software` |
| L8 | Clear | The request states what the user will observe, and no architecture decision is open |

- **L1 limits:** both are judgment values, not measured thresholds.
- **L7, local apps:** an app that only runs on the developer's machine, when the request asks for no deployment, records `Deployed Surface: no — local only, no deployment requested`. Deploying it later is a separate spec that records `yes`.
- **Unclear criterion:** ask one question. If it stays unclear, the criterion fails. Under `pre-approved`, when the brief does not settle it, the criterion fails and the run does not stop to ask.

## LITE profile

### Documents and approval

For a LITE spec, `/akili-specify` does this:

| Item | Rule |
|---|---|
| Marker | Write `Profile: LITE` in the `requirements.md` Document Control, beside `Type`, and a `LITE gate` row that says how each criterion is met, or that the user waived it |
| Approval Mode | With no proposal to inherit from, write the `Approval Mode` row in `requirements.md`: `pre-approved` only on the user's explicit mandate, quoted, else `gated`. Later commands read it there |
| Format | The rows below are the format when `docs/specs/general-setup/` is missing |
| Files | Write `requirements.md`, `design.md` and `tasks.md` in one pass, under those names. Write no `proposal.md`; a bug has one from its diagnosis, and an existing one stays |
| `requirements.md` | Document Control, a short intent, the requirements with a scenario each, and the edge sweep |
| `design.md` | The decisions that matter, the budget, and the Premise Ledger |
| `tasks.md` | One task, two at most, with every task field that `/akili-specify` Step 3.2 lists |
| Approval | One gate over the three files replaces the three phase gates, and makes their checks. Under `pre-approved` it is logged as `auto-approved (pre-approved mode)`. A bug also keeps the diagnosis approval of `/akili-propose` before it |
| Not run | Judgment-day, scouts and design agents, and the mockup offer. Record the judgment-day skip in `design.md`. The Step 2.3 reversion challenge still applies as written |
| Review field | Never `skip-eligible` |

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

These two rules hold for every spec with a `Profile` row, whatever its value, so also after an escalation:

- **Missing `.agents/`:** read the personas from the `akili/templates/` folder installed for the active tool, and do not create `.agents/`. When neither exists, stop and name `/akili-constitution`. `/akili-test` does the same.
- **Budget Tripwire:** check the recorded budget at every finalize.

### Close

On a spec with a waived criterion (*Routes*), *Baseline* and *Last re-run* still apply. Only the two reports and the verdict are skipped; baseline failures are recorded in `execution.md`.

**Baseline.** Whenever the repository already has a test suite, build, type-check or lint commands, the Leader runs them once before the first Implementer spawn and records the result.

**Last re-run.** The last task's evidence re-run also runs the project's whole test suite and its build, type-check and lint commands where they exist. A failure is a `MISMATCH`, handled as any other: the task does not reach `[x]`, and no report claims `PASS`. A failure already in the baseline is not a `MISMATCH`: list it in `validation-report.md`, or in `execution.md` under a waiver. A new failure is.

After that task is `[x]`, when no criterion is waived, `/akili-execute` writes both files in the same run, without asking the user:

| File | Content |
|---|---|
| `test-report.md` | Commands with results, and one row per scenario: test or manual check, result |
| `validation-report.md` | Verdict, the Reviewer's model and its final verdict, open advisories, checks not run, and archive readiness |

The verdict takes the first row that matches:

| Order | Condition | Verdict |
|---|---|---|
| 1 | A scenario has no evidence, or its test or check failed or was inconclusive | `FAIL`, not archive-ready |
| 2 | Any task closed with a `REVIEW_WAIVED` record, or a baseline failure remains | `WARN` |
| 3 | Otherwise | `PASS` |

- A manual check is performed by the Leader or the user, never by the Implementer alone, and `execution.md` records who did it and what was seen.
- For a UI task, the task closes with its `Design route:` evidence. The report lists the `/akili-validate` design review as not run.
- On `PASS` or `WARN` the next command is `/akili-archive`, whenever the user wants it.
- On `FAIL` the task goes back to `[~]` and the run stops for the user, with the failing scenarios named.
- Unless a criterion is waived, `/akili-test` and `/akili-validate` are not owed; the user may still run either, and it then runs in full.
- If the run ends before the reports exist, `/akili-test` and `/akili-validate` are the fallback.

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
