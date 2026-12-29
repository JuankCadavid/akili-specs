# Design: Trim the context that each phase loads

**Rare parts move to references with a trigger, repeats keep one owner, prose is shortened under fixed cutting rules, and a ledger accounts for every changed line.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-loop-context` |
| Base | `6cad331` |
| Phase 2 gate | auto-approved (pre-approved mode), 2026-12-29; see `judgment.md` |
| Backend route / Shared message areas | none — project conventions / none — no UI |

## 2. Size plan

| Load | Base | Target | How |
|---|---|---|---|
| `akili-constitution.md` | 152,103 | 78,000 | Hook script to a file; 8C *Fallback*, 8E *Per tool* and 8F *When accepted* to references; prose |
| `akili-specify.md` | 62,288 | 45,500 | Rare parts to `specify-modes.md`; prose |
| `specify-premise-ledger.md` / `specify-verification.md` | 10,848 / 13,166 | 9,000 / 10,800 | Prose |
| `akili-execute.md` | 58,814 | 45,500 | Repeats; the parts named in section 4 to `execute-exceptions.md`; prose |
| `leader.md` | 38,456 | 26,000 | Cross-host dispatch and fleet to `leader-dispatch.md`; prose |
| `implementer.md` / `reviewer.md` | 14,549 / 13,416 | 11,700 / 10,700 | Prose |
| `impeccable-bridge/SKILL.md` | 34,171 | 25,500 | Install routes and the audit-only part to a reference; prose |
| `design-routing.md` | 20,629 | 16,500 | Prose |
| `akili-validate.md` / `akili-archive.md` | 23,236 / 23,222 | 18,000 / 17,500 | Repeats; prose |
| `kaizen/SKILL.md` | 32,488 | 19,500, plus 6,000 in `apply-mode.md` | *Apply Mode* and the log format to the reference; prose |

| Phase | Base | With these targets | Change |
|---|---|---|---|
| constitution | 270,819 | 191,916 | −29 % |
| specify | 170,177 | 136,375 | −20 % |
| execute | 522,341 | 412,074 | −21 % |
| validate | 140,978 | 111,812 | −21 % |
| archive (on the apply-capable branch, so *Apply Mode* is counted) | 59,139 | 46,429 | −21 % |

**A target is not a cap.** When the rules of section 3 leave a file above its target, the file stays there and the real figure is recorded. No obligation is compressed away to reach a number.

## 3. Cutting rules (all authors)

1. **Order.** First remove a repeat, then move a part the Route does not need, then shorten.
2. **Repeat.** One place owns a rule. The other keeps a short pointer with the block name, plus the one clause its reader needs at that moment. A hard stop, a "never" rule on data or publishing, and a gate's outcome stay stated where the agent acts, in one short sentence.
3. **Move.** Only a part with a condition that can be checked before reading it. Move the text as it is. The pointer has the form: *When `<trigger>`, read `<file>`, section `<name>`; if it cannot be read, `<stop or fallback>`.* The site keeps the decision that says whether the trigger fired. The fallback is the one the file already uses for its references; where it has none, section 4 states it. A part that a normal run also needs is not moved.
4. **Shorten.** Keep who, what, when, limits, numbers, exceptions, names of files, fields, commands and status words. Remove: a reason that does not change what the reader does; history and spec citations; a second wording of the same rule; an example when the rule is clear without it. Keep a reason, in one clause, when a reader without it would take the wrong branch.
5. **Never touch** a closed list, a table of outcomes, an output format or a quoted user-facing sentence except to move it whole.
6. **Order of steps and headings stays.** A cited block name stays, or its citations follow.
7. **Stale defaults.** In each file, search for `ask`, `offer`, `wait`, `menu`, `always`, `never`, `only`. Each hit that states a default is compared with the later exceptions (mainly `pre-approved`, LITE, wrappers present). The sentence gets the exception, or points to it. Hits and results go in the task's `execution.md` entry.
8. **Plain sentences.** No telegram style, no invented abbreviations. A shorter text that must be read twice is not a saving.

**Ledger.** Each task writes `ledger/<task>.json` in this folder. `node tools/line-ledger.js 6cad331 ledger/<task>.json` compares every base line with the current text: lines are counted, so losing one of two equal lines shows; a move to another file needs the exact pointer that names it; a changed line needs a row with the text that now carries its obligation, found in the named file; a removed line that commands or forbids something is accepted only as a repeat, with the surviving text. `--coverage` fails when a changed rule file that existed at the base is in no ledger's `files`; the Leader runs it before the Reviewers start and again on the final tree. The script cannot judge meaning, so the Reviewer reads **every row** every moved line and every added line with `--review`, which lists the rows that kept the fewest words first.

## 4. New and changed files

| File | Content | Read when |
|---|---|---|
| `software-architect/references/akili-tasks-gate.sh` | The hook script, byte-equal to the present block without its list indentation; `-text` in `.gitattributes` | Never read: `/akili-constitution` copies it and makes it executable. Source: beside the installed `software-architect` skill that this session uses, project install before user install, the lookup the bridge uses for its scripts. If the file is missing, do not write the hook, say so and name `akili update`; never retype it. An existing project copy is compared byte for byte (`cmp`), and a difference is reported as today, never overwritten |
| `software-architect/references/constitution-routing.md` | *Fallback* of Step 8C and *Per tool* of Step 8E, one section per host | `akili routing` is absent or refused as Step 8C says; or a wrapper is written or checked by hand |
| `software-architect/references/constitution-hooks.md` | *When accepted* of Step 8F: *Common*, then one section per host | The user accepted the hook. Read *Common* and the sections of the selected hosts. The host-data table stays under a heading that Step 8F names, because the script's messages cite "Step 8F host-data table" |
| `software-architect/references/leader-dispatch.md` | *Dispatching outside your own host* and *Coordinating a fleet of sessions* of `leader.md`. The idle-without-report protocol stays in `leader.md`, because it also covers native workers | A worker runs on another host or terminal, or more than one spec runs at the same time. If the file cannot be read: use native subagents only, start no fleet, and name `akili update` |
| `kaizen/references/apply-mode.md` | *Apply Mode* and *Kaizen Log Format* | On the apply-capable branch, or when the user asks to apply pending items |
| `impeccable-bridge/references/bridge-exceptions.md` | *Install routes* and *Suppressed in `/akili-audit design`*. Waivers, *First-visit pass*, consent and *Who does what* stay in the bridge | The user asks to install the skill or engine; the command is `/akili-audit design` |
| `execute-exceptions.md`, new sections | *Skip record* (the `REVIEW_SKIPPED` table), *Forward spec edits* of the log, and the parts of *Budget* the file already owns | A task closes without a Reviewer; a spec edit is made during execution; the triggers that *Budget* has today. The lens table, the budget comparison at finalize and the entry format stay in the command |
| `scripts/phase-load.js`, `test/phase-load.test.js` | FR-1; ceilings in the test: the achieved size of each phase plus 2 %. The script stops on a missing file or section; only the new files count as 0 at an older revision | — |

**DD-1. References live in skill folders.** They are already installed for every host. `SKILL_FILE_EXPECTED` counts them.

**DD-2. The hook script is a file.** The model stops reading it and stops writing it. `test/tasks-gate.test.js` reads the file instead of the block, with the same cases. The Codex and Cursor copies of today keep their rules.

**DD-3. Personas change through the normal path.** Section ids and markers stay. `scripts/release.js` updates `since=` and `digests.json` at the next release, and `akili doctor --agents --fix` updates projects. No task edits either by hand. A persona may name an installed reference only for a part whose reader has the skills folder: `leader.md` only.

**DD-4. The model checkpoint** becomes one short form in the phase commands: tier, "the registry in the root guide is a floor", one line to the user only when the registry's model is stronger, never blocks, and how to switch in one phrase (`/model` in Claude Code, Codex and the Cursor CLI; the model selector on other hosts). Corrected in execution: `docs/model-routing.md` is not installed in projects. It keeps the rule about a stale registry entry.

**DD-5. The existing closed lists stay closed.** `INTENDED_REWRITES` in `test/trim-commands.test.js` gets the new rewrites of the two commands from the ledger files through one JSON fixture with the same fields plus the current text, and the test checks that this text is present.

**DD-6. Ceilings per phase, not lower caps per file.** The two caps stay, so the headroom is real. The phase test stops growth that hides in references.

**DD-7. Not included:** a tool list for the Implementer wrapper (proposal, section 6).

**DD-8, added in execution (T6 measured execute at −5 % and specify at −16 %; same goal, FR-2a and 2c).** The bridge is loaded by role. (a) *Detector gate* and *First-visit pass* move to `references/evaluation-gate.md`; the evaluating phases (`/akili-validate`, `/akili-audit design`, the detector suite of `/akili-test`) always read it, the building phases do not. This keeps J-5: the trigger is the phase itself. (b) A UI Implementer does not load the bridge as a skill: it reads the sections that the bridge names for it, by path. In r4 both UI Implementers loaded all 34 KB at the start and kept it for every call. (c) The Reviewer's brief carries the *Build route* facts it judges by; the Leader has read them already.

**Base corrected in execution.** The Reviewer of T6 showed that the script charged `design-routing.md` to the old execute Leader and to validate, although no rule loaded it, and left out `backend-routing.md` for specify. Validation added `cognitive-doc-design` for constitution. The base is 1,141,771 bytes: 274,248 + 186,323 + 501,712 + 120,349 + 59,139. The tables of section 2 and P-5 keep the figures the judges saw (1,163,454). Achieved figures: `execution.md`.

## 5. Rules added for FR-5

**`/akili-test`**, in the report step:

> **Under `pre-approved`** (the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal), ask no closing question. Record failures and gaps in the report as they are, and offer no fix: a failure that the Testers could not settle goes to `/akili-validate`. Commit the tests and the report locally with the `[SPEC:<spec-path>]` prefix, only what this run changed, and never push. When a project rule or the user forbids commits on this branch, leave them uncommitted and say so. Then name the context reset (`/clear` in Claude Code) and `/akili-validate <spec-path>`. With an unavailable environment, try the documented start once, then the fallback route of the environment contract, then stop. These still stop: `PRODUCT_BUG`, a missing persona, an environment that does not start, no test infrastructure, no eval runner, no distinct Tester model, and the hard stops of `/akili-propose` Step 1. An engine that needs consent is not downloaded: record the suite as `Unevaluated`.

**`/akili-resume`**, where it asks "Ready to continue?":

> When exactly one spec is active, its `Approval Mode` is `pre-approved`, and it has no blocked task, open question, open FAIL or BLOCKED result or hard stop, and the state gives a single next command, end with the next command as a statement instead of a question. When the same request asked to go on, run it. In every other case, ask as shown.

**`/akili-audit`**, before the closing question:

> **When the request is pre-approved** (the user said so for this run; an audit has no `Approval Mode` row), ask no optional question. Use CodeGraph when `.codegraph/` exists; otherwise go on without it, start no index, and record `unavailable` when the CLI is missing or `not initialized (pre-approved, not asked)` when only the index is. The report's list of states and its checklist gain that value. Download nothing: record what an engine or a tool would have covered as `Unevaluated` or `not run`, with the state. End with the recommended route of each finding, and start none of them. The audit still changes only its report.

Older sentences of these commands that ask or offer in the same cases follow rule 7.

## 6. Premise Ledger

| ID | Class | Premise | Citation as run | Impact |
|---|---|---|---|---|
| P-1 | code | The hook script is one fenced block in Step 8F | `sed -n '1216,1766p' .claude/commands/akili-constitution.md \| grep -c '#!/bin/bash'` → `1` | High |
| P-2 | code | `test/tasks-gate.test.js` reads that block from the command | `grep -c 'akili-constitution.md' test/tasks-gate.test.js` → 1 or more; line 47 sets `CONSTITUTION_FILE` | High |
| P-3 | code | Persona digests are written by the release script, not by hand | `grep -c 'digests' scripts/release.js` → 1 or more | High |
| P-4 | code | Every file below a packaged skill folder is installed | `grep -n 'SKILL_FILE_COUNT' test/install-cursor.test.js` counts files recursively | High |
| P-5 | data | The Route loads 1,163,454 bytes at the base | `phase-load` on `6cad331`: 270,819 + 170,177 + 522,341 + 140,978 + 59,139 | High |
| P-6 | contract | `leader.md` is read whole at Step 0 of execute | `context-loading.md`, *Execute*, row "`leader.md`; worker personas" → "Whole" | Medium |

Blast-radius triggers: rules text that other agents execute → *Consumers* of every task: the tests that `grep -l` finds for its files.

## 7. Budget

| Row | Estimate |
|---|---|
| Tasks | 7 |
| Authored lines (new or rewritten rules and code) | 900 |
| Test lines | 450, plus fixture data |
| Prose lines | 80 |
| Copied lines (moved text, the hook script) | about 1,200 |
| Review rounds | 14 |
