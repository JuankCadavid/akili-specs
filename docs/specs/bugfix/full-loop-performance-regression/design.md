# Design: Full-loop performance regression

**Five small rules at the steps that caused the extra work. Detail goes to Reference files; the commands keep the hard rule.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Requirements | `requirements.md`, 2026-12-29 |
| Base commit | `9bb181c` |
| Design gate | pending judgment-day |

## 2. Overview And Surfaces

No runtime code, data model or API changes. The rule text below was applied to scratch copies and measured before this gate.

| File | Edit | Requirement |
|---|---|---|
| `.claude/commands/akili-specify.md` | Bundling rule and skip-claim line in Step 3.2; the walkthrough bullet moves out | FR-1, FR-5 |
| `software-architect/references/specify-verification.md` | *Falsifiability* item 9; the moved walkthrough bullet; new section *Bundling* | FR-1, FR-2 |
| `.claude/commands/akili-execute.md` | Step 2.2 *one run each*; Step 2.3 *Command-settled fields*, *Covers*, whole-brief and pointer lines; rationale trimmed for space | FR-2, FR-4, FR-5 |
| `impeccable-bridge/references/design-routing.md`, `impeccable-bridge/SKILL.md` | *Established system* in *Build route*; two rows that point to it; version 2.3 | FR-3 |
| `docs/commands/akili-{specify,execute}.md`, `docs/flow.md`, `docs/skills/impeccable-bridge.md`, `CHANGELOG.md` | Summaries of the above | NFR-3 |
| `test/full-loop-performance.test.js`; `test/trim-commands.test.js`, `test/trim-commands-gaps.test.js`; the two version assertions (`impeccable-bridge`, `modern-web-guidance`) | New clause tests; closed-list entries; version | All |

Every other surface stays untouched, FR-6b's files included.

## 3. Rule Text

The exact text is what ships. Section names below are where it lands.

### 3.1 `/akili-specify` Step 3.2

Under the *one focused session* rule:

> - **bundle coupled work.** Setup, entry-point, page-shell or harness work goes in the task of the first slice that needs it. Before giving it a task of its own, read `software-architect/references/specify-verification.md`, section *Bundling*

Under the `Review` field:

> - A `skip-eligible` task states its Disqualifier and every Done criterion as a command with a pass/fail result. A doubt no command settles stays, and the task is `checklist` or `full`

### 3.2 `specify-verification.md`

*Falsifiability*, item 9:

> **One run each** — name one falsifier per non-trivial invariant, and no list of variants. The Implementer runs each once on the finished code and quotes the red. Never ask for a suite to pass several times in a row, except for a concurrency or flakiness defect, or a measured value whose spread decides the result; the task then states the count and the reason. An enumeration-wide falsifier (item 7) still runs on every member (evidence cited).

*Bundling*, four bullets: **Join**, **Keep apart**, **Nothing is lost** (strictest `Review` value, never to avoid a review), **Say why**, then the evidence.

### 3.3 `/akili-execute`

| Place | Text |
|---|---|
| 2.2, after the verification-fields bullet | **one run each:** each named `Falsifier` once, on the finished code, no other variants; each suite once after the last change; again only after a further change, or when the task asks for repeats |
| 2.3 *Review intensity* bullets | **Command-settled fields.** A `Disqualifier` that a named command settles is not a judgment: the re-run runs that command and records the result. One that no command settles still fails condition 2, and such a Done criterion still fails condition 4 |
| 2.3 *Covers*, appended | Run each command once, or as often as the task asks. Do not repeat the `Falsifier`: check that the report quotes its red, and a missing one is an owed item. The one exception is a task about to close without a Reviewer: run its `Falsifier` again, once, first |
| 2.3 step 3, first item | **the whole brief, in the spawn message**, for each lens Reviewer too: requirement IDs, changed files, verification summary and the items below. Never a path to a brief file; only the diff may go to a file |
| 2.3 step 3, pointers | …each with its path, heading and current line range. A range says where to start and never limits the audit |

### 3.4 `design-routing.md` → *Build route* → *Established system*

Three conditions, all required: the authority and an agreeing `DESIGN.md` define the tokens; an earlier UI task of the spec is closed with the craft floor and `polish` logged; mode, platform and direction are the same. Then the Implementer loads the one or two playbooks its route names, and reuses the phase's Step 0 record. Tokens, craft rules, the `polish` pass, platform guidance and every check stay owed. A failed condition or an open design question sends it back to the missing file.

## 4. Design Decisions

| ID | Decision | Why, and what was rejected |
|---|---|---|
| DD-1 | The Leader stops repeating falsifiers, except before a skip | A Reviewer already audits the quoted red (persona *Red Run & Mutation Trace*). With no Reviewer nobody else would, so a skip needs the Leader's own run. Rejected: never repeating it |
| DD-2 | A missing quoted red is an owed item | Without it, DD-1 would let an unrun falsifier pass. It reuses gate row 3 |
| DD-3 | The pre-existing predicate is not edited; a bullet explains one term | FR-6a. Rejected: rewording condition 2 |
| DD-4 | The strictest `Review` value wins in a joined task | Joining must never lower a review |
| DD-5 | *Established system* needs a closed task with a logged result, not only design files | Design files alone do not show that the craft floor was applied to this surface |
| DD-6 | Commands stay under the old caps | Trims remove rationale, never a rule, and each goes on the closed list. Rejected: raising the caps |
| DD-7 | Line ranges are taken at spawn time | They go stale; the heading stays as the anchor |

**Reversion challenge (Step 2.3).** DD-1 removes a check the Leader performed in r2, and DD-5 removes repeated loads. What breaks? A false red claim could pass until the Reviewer reads it. Covered: the Reviewer's *Red Run & Mutation Trace* item, DD-2, and the Leader's own run before a skip. For DD-5: a later surface could miss a craft rule. Covered: the same tokens, the `polish` pass, the browser checks, the Reviewer and the `/akili-validate` design gate.

**Consumers of the changed terms.** LITE cites the re-run, the gate and the Reviewer brief of Step 2.3 and never uses the skip (`size-routing.md`, *Execute steps*). It inherits 3.3, and its own additions to the brief still apply.

## 5. Premise Ledger

Verified at `9bb181c`. 8 rows, 1 `UNVERIFIED`.

| ID | Class | Claim | Citation as run | Impact |
|---|---|---|---|---|
| P-1 | data-env | r2 repeated variants and suites; r1's UI tasks also loaded Impeccable's core files | r2 `execution.md` T5 to T7 (`22 of 22`, `29 of 29`); r1 T4 and T5 transcripts (`craft-floor.md`, `polish.md`) | High |
| P-2 | live-path | Step 2.3 *Covers* says "whole Verification", and `Falsifier` sits inside Verification | `akili-execute.md` *Covers*; `akili-specify.md` Step 3.2 "verification fields — Falsifier, …" | High |
| P-3 | existence | A Reviewer audits the quoted red | `reviewer.md` *Red Run & Mutation Trace* | High |
| P-4 | existence | A report that lacks a result is an owed item | `execute-exceptions.md` *Gate* row 3 | Medium |
| P-5 | data-env | Before the edit the commands are 58,804 and 62,180 bytes; drafted, 58,770 and 62,202 | `wc -c`; the draft script | High |
| P-6 | consumer | Tests that trip on the draft: `trim-commands` (base lines), `trim-commands-gaps` (Reference sections) and two version assertions | Related tests run on a copy: 1,523 run, 6 failures; the other 2 need a git checkout | Medium |
| P-7 | existence | `polish` and the craft floor are pinned as steps 5 and 7 | `modern-web-guidance.test.js` *matrix (DD-16)* | Medium |
| P-8 | other | The rules make the full loop faster | `UNVERIFIED — confirm at source before relying on it`. Settled by: JC, benchmark rerun | High |

Blast-radius triggers: rules text read by other agents (`consumer`, P-6).

## 6. Risks

| Risk | Answer |
|---|---|
| T1 of the benchmark may still get a Reviewer | It adds `PORT` and `DATA_FILE`, so override (b) fires whatever its fields say. That is intended |
| A race passes one run | Repeats stay allowed when the task says why |
| An agent reads a line range as a limit | 4c is explicit and tested |

Rollback: revert the commits. No data or install step is affected.

## 7. Budget

| Row | Estimate |
|---|---|
| Tasks | 3 |
| Authored lines | 60 |
| Review rounds | 6 |
| Test lines | 200 |
| Prose lines | 40 |
| Copied lines | 0 |

**Clause walk:** 5 rows of 3.3, 2 of 3.1, 3 of 3.4 and 7 decisions compared with their clauses; 0 fixed.
