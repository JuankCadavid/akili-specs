# Design: Full-loop performance regression

**Five small rules at the steps that caused the extra work. Detail goes to Reference files; the commands keep the hard rule.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-performance-regression` |
| Requirements | `requirements.md`, 2026-12-29 |
| Base commit | `9bb181c` |
| Design gate | `auto-approved (pre-approved mode)`, 2026-12-29, after judgment-day; see `judgment.md` |

## 2. Overview And Surfaces

No runtime code, data model or API changes. The rule text below was applied to scratch copies and measured before this gate.

| File | Edit | Requirement |
|---|---|---|
| `.claude/commands/akili-specify.md` | Bundling rule and skip-claim line in Step 3.2; the walkthrough bullet moves out | FR-1, FR-5 |
| `software-architect/references/specify-verification.md` | *Falsifiability* item 9; the moved walkthrough bullet; new section *Bundling* | FR-1, FR-2 |
| `.claude/commands/akili-execute.md`; `execute-exceptions.md` *Gate* row 3 | Step 2.2 *one run each*; Step 2.3 *Command-settled fields*, *Covers*, whole-brief and pointer lines; rationale trimmed for space | FR-2, FR-4, FR-5 |
| `impeccable-bridge/references/design-routing.md`, `impeccable-bridge/SKILL.md` | *Established system* in *Build route*; two rows that point to it; version 2.3 | FR-3 |
| `docs/commands/akili-{specify,execute}.md`, `docs/flow.md`, `docs/skills/impeccable-bridge.md`, `CHANGELOG.md` | Summaries of the above | NFR-3 |
| `test/full-loop-performance.test.js`; `test/trim-commands.test.js`, `test/trim-commands-gaps.test.js`; the two version assertions (`impeccable-bridge`, `modern-web-guidance`) | New clause tests; closed-list entries; version | All |

Every other surface stays untouched, FR-6b's files included.

## 3. Rule Text

The shipped files hold the text; this section holds what each place must say.

| # | Place | Must say |
|---|---|---|
| 3.1 | `/akili-specify` Step 3.2 | **bundle coupled work**, with *Bundling* read before joining or splitting; the skip-claim line under the `Review` field (5a, 5b) |
| 3.2 | `specify-verification.md` | *Falsifiability* item 9, **One run each** (2a, 2b, 2f); *Bundling*: Join, Keep apart, Nothing is lost with the order of `Review` values, Say why |
| 3.3a | `/akili-execute` Step 2.2 | **one run each**: named falsifiers and suites once on the finished code, red quoted, stale after a later change (2c) |
| 3.3b | Step 2.3 *Review intensity* | **Command-settled fields**: only a command the task itself writes counts; the Leader never supplies one (5c) |
| 3.3c | Step 2.3 *Pre-review gate* | *Covers* means commands and manual steps, each once. **Falsifier**: not repeated, a missing or older red is owed, and the skip run with its three outcomes (2d, 2e) |
| 3.3d | Step 2.3 spawn step | **the whole brief, in the spawn message**, falsifier reds as a named check; pointers with line ranges that never limit the audit (4a to 4c) |
| 3.3e | `execute-exceptions.md` *Gate* row 3 | A missing red of a named falsifier is owed |
| 3.4 | `design-routing.md` *Build route* → *Established system* | Four conditions, all required, else the full set. `SKILL.md` and the mode guide are not read again. `craft-floor.md` and `polish.md` are skipped only when the brief names the design section that records their checks (3a to 3c) |

## 4. Design Decisions

| ID | Decision | Why, and what was rejected |
|---|---|---|
| DD-1 | The Leader stops repeating falsifiers, except before a skip | Decided by the brief. The re-run of every command stays. The quoted red goes to the Reviewer as a named check, because the persona item covers the `Red run` field and skips a task without one. With no Reviewer, the Leader runs it. Rejected: never repeating it; repeating it on every task |
| DD-2 | A missing quoted red is an owed item | Without it, DD-1 would let an unrun falsifier pass. It reuses gate row 3 |
| DD-3 | The pre-existing predicate is not edited; a bullet explains one term | FR-6a. Rejected: rewording condition 2 |
| DD-4 | The strictest `Review` value wins in a joined task | Joining must never lower a review |
| DD-5 | *Established system* drops a file only when its content is recorded elsewhere | Each Implementer is a new worker and has read nothing. The brief's own condition is that tokens and craft floor are established in the design files. Until a project records them, the saving is `SKILL.md`, the mode guide and the repeated Step 0 check |
| DD-6 | Commands stay under the old caps | Trims remove rationale, never a rule, and each goes on the closed list. Rejected: raising the caps |
| DD-7 | Line ranges are taken at spawn time | They go stale; the heading stays as the anchor |

**Reversion challenge (Step 2.3).** DD-1 removes a check the Leader performed in r2, and DD-5 removes repeated loads. What breaks? A false red claim could pass until the Reviewer reads it. Covered: the named check in the Reviewer brief, DD-2, and the skip run. For DD-5: a later surface could miss a craft rule. Covered: the named design section or the file itself, the `polish` pass, the browser checks, the Reviewer and the `/akili-validate` design gate.

**Consumers of the changed terms.** LITE cites the re-run, the gate and the Reviewer brief of Step 2.3 and never uses the skip (`size-routing.md`, *Execute steps*). It inherits 3.3, and its own additions to the brief still apply.

## 5. Premise Ledger

Verified at `9bb181c`. 8 rows, 1 `UNVERIFIED`.

| ID | Class | Claim | Citation as run | Impact |
|---|---|---|---|---|
| P-1 | data-env | r2 repeated variants and suites; r1's UI tasks also loaded Impeccable's core files | r2 `execution.md` T5 to T7 (`22 of 22`, `29 of 29`); r1 T4 and T5 transcripts (`craft-floor.md`, `polish.md`) | High |
| P-2 | live-path | Step 2.3 *Covers* says "whole Verification", and `Falsifier` sits inside Verification | `akili-execute.md` *Covers*; `akili-specify.md` Step 3.2 "verification fields — Falsifier, …" | High |
| P-3 | existence | A Reviewer audits a task's `Red run` and traces the mutation, and skips the item when the field is absent or `n/a` | `reviewer.md` *Red Run & Mutation Trace* | High |
| P-4 | existence | A report that lacks a result is an owed item | `execute-exceptions.md` *Gate* row 3 | Medium |
| P-5 | data-env | Before the edit the commands are 58,804 and 62,180 bytes; drafted, 58,814 and 62,256 | `wc -c`; the draft script | High |
| P-6 | consumer | Tests that trip on the draft: `trim-commands` (base lines), `trim-commands-gaps` (Reference sections) and two version assertions | Related tests run on a copy: 1,535 run, 6 failures; the other 2 need a git checkout | Medium |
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

**Clause walk:** the 8 rows of section 3 and 7 decisions compared with their clauses; 5 fixed after judgment-day round 1.
