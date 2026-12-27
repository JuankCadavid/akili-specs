# Execution: Trim two command prompts and make the review skip usable

| Field | Value |
|---|---|
| Base for line counts | `8d74473` |
| Models | Leader opus session; Implementer sonnet; Reviewer opus. No Step 8E wrappers in this repository: persona files passed by path |
| Personas | `.agents/` copied from the main checkout and upgraded; `doctor --agents` clean |
| Budget stops | authored lines at 280 (estimate 130), review rounds at 13 (estimate 8) |
| Baseline suite | 3,848 tests, 3,848 pass, at `8d74473` |

## T1 — `/akili-specify` references

- Attempt 1, 2026-12-27. Files: `akili-specify.md`; `references/specify-{modes,premise-ledger,verification}.md`; `software-architect/SKILL.md`; `test/trim-commands.test.js`; `test/fixtures/trim-base/`; `test/{install-cursor,pre-deploy-gate,ai-agent-guardrails-evals,command-contracts}.test.js`.
- Implementer: 6 of 6 new tests pass; suite 3,854 of 3,854; command 58,286 bytes (limit 62,289). Six falsifiers and the size red run on a scratch copy, each red on its assertion: `base lines lost in the move`, `lines present both in the command and in a Reference`, `akili-specify names a missing Reference: specify-premise-ledger.md`, `Reference files paragraph lacks`, `lost its hard rule`, `the command no longer holds the name`, `akili-specify.md is 77862 bytes, over 62289`.
- Evidence re-run (Leader): VERIFIED. 138 of 139 test files green in one run; `finops-cli` was red only because the Leader's runner split it by test name, and its last test sweeps the whole file. Run whole: 23 of 23. An independent line count found 0 base lines lost.
- Assumption carried from the report: the Video Mode pointer does not say "record the row on every spec", because an absent `Deliverable` row means `software`.
- Reviewer (opus), attempt 1: **FAIL**, 2 issues. (1) The *Reference files* paragraph claims the whole `references/` folder, so its stop rule overrides the stated fallbacks of `stack-detection.md`, `backend-routing.md` and `pre-deploy-gate.md` (FR-2, DD-2). (2) Triggers are single moments that a spec resumed at Phase 2 or 3 has already passed, so its session never reads the sections (FR-1 1b, FR-2); no test pins a trigger phrase. Leader adjudication: both valid; both come from the design's wording.
- Spec edit, 2026-12-27: `design.md` §3, the *Reference files* paragraph (scope and re-entry clause) and the *Modes* row (Video Mode has no gate rule in the base). No requirement changes meaning.
- ADVISORY, recorded: early reads when a rule is cited (taken into the design edit); pointers sit after the moment they name; test 2a does not see a line moved to the wrong section.
- Attempt 2: the paragraph names its three files and leaves other files their own rule; re-entry clause added; every pointer's trigger is pinned by a test; Video Mode adds no gate rule. Command 58,631 bytes. Ten new falsifier runs red on their assertion, e.g. `"- **Premise Ledger.**" lost its trigger`.
- Evidence re-run (Leader): VERIFIED. Suite 3,855 of 3,855; two mutations repeated by the Leader, both red.
- Reviewer (opus), attempt 2: **PASS**. "Issues 1 and 2 are closed, and the command matches design §3 as amended. The fix adds no defect."
- ADVISORY, recorded: "resumes a spec" would be clearer than "resumes a task"; test 2a does not see a line moved to the wrong section.
- spawns: Implementer 14 calls, 125,583 tokens, ended complete; Reviewer 10 calls, 128,031 tokens, ended fail; Implementer (resumed for attempt 2) 6 calls, 140,359 tokens, ended complete; Reviewer (resumed) 1 call, 136,009 tokens, ended complete. Resumed spawns report the context they carry.
- Budget: tasks 1 of 5; review rounds 2 of 8 (stop at 13). Line totals below.

**Final status: PASS** (2 attempts)

## T2 — `/akili-execute` references

- Attempt 1, 2026-12-27. Files: `akili-execute.md`; `references/execute-{exceptions,hosts}.md`; `software-architect/SKILL.md`; `assets/flow/akili-flow.json` (one evidence `source` follows the quote it cites); `test/{trim-commands,install-cursor,command-contracts,model-routing-contract,streamline-gates-reviews}.test.js`.
- continuations: 1 (pointer wording: full paths and plain sentences).
- Spec edit: the T2 size cap in `design.md` §3 and `tasks.md`, 56,990 → 57,900. It is a split of the NFR-1 room between T2 and T3; NFR-1 is unchanged. The Leader changed the same number in the size test.
- Implementer: command 57,886 bytes. Falsifiers red on their assertion for a lost line, a duplicate, a renamed file, the paragraph and each of its clauses, every hard rule, every trigger, a block name and line 257.
- Evidence re-run (Leader): VERIFIED. Suite 3,864 of 3,864 on the reviewed text; an independent line count found 0 base lines lost; `git diff --check` clean.
- Reviewer (opus), attempt 1: **PASS**. "The execute text moved without losing a rule. Every trigger has its pointer and hard rule in the command." It ran nine mutations of its own on a scratch copy; eight went red, the ninth is ADVISORY 3.
- ADVISORY, recorded, not acted on: (1) *Effort Ceiling*, "Never use a Reviewer weaker than the Implementer" is broader than the base, which sets that floor when escalating; (2) *Unattended Mode* still ends "Use this canonical condition, … resolved:" before a pointer; (3) no test pins the name "Entry rungs" in the *Events* pointer; (4) `docs/flow.md` line 495 describes Antigravity children pursuing a spec on their own, while the command says other hosts run attended (older than this task).
- spawns: Implementer (resumed) 26 calls, 216,535 tokens, ended complete; Implementer continuation 2 calls, 228,288 tokens, ended complete; Reviewer 16 calls, 163,734 tokens, ended complete. Resumed spawns report the context they carry.
- Budget: tasks 2 of 5; review rounds 3 of 8 (stop at 13).

**Final status: PASS** (1 attempt)

## T3 — The predicate

- Attempt 1, 2026-12-27. Files: `akili-execute.md`, `akili-specify.md`, `test/trim-commands.test.js` (14 intended rewrites, each with its reason; 27 clause tests; overrides a, d, e, f, g pinned to the base). Sizes 58,727 and 58,630 bytes. Eleven falsifiers red on their own assertion.
- Evidence re-run (Leader): the diff read clause by clause against FR-3 and FR-4; overrides a, d, e, f, g equal the base. Full suite: see the attempt 1 and attempt 2 lines below.
- Reviewer (opus), attempt 1: **PASS**. "I found no reading that lets a Leader skip a review FR-3 requires." It decided nine sample tasks from the text alone and ran 22 mutations; 20 red, the two green ones are ADVISORY 6.
- ADVISORY, recorded: (1) **spec gap, see below**; (2) nothing says how to establish that no one "already reads" a changed symbol; (3) a later task that uses a skipped symbol without declaring the dependency gets no 4a line; (4) the pseudo-code and Step 2.3 item 2 do not name the `Review` field; (5) the Step 2.2 line "when its own verification may be the gate" does not name the two values or the Done criteria; (6) two sentences of `akili-specify.md` have no test; (7) a `tasks.md` approved before this release listed only `skip-eligible` tasks at its gate.
- spawns: Implementer 11 calls, 121,288 tokens, ended complete; Reviewer 13 calls, 128,377 tokens, ended complete.

### Spec gap: override (b) and stored data (awaiting JC)

- FR-3's new override (b) lists "a stored format" among external contracts, and the closing words "that users or systems outside the project read" can be read as limiting the whole list. A new database column or an internal event that nothing reads yet would then not fire (b). The base override covered "a stored field" with no such limit.
- Proposed amendment to FR-3 and the command: "(an API response, an emitted event, or a stored format or field, whoever reads it; or a package export, CLI flag, exit code or configuration key that users or systems outside the project read)".
- It changes a requirement, so it is not applied without the user. No attempt is consumed.
- Full suite, attempt 1: **MISMATCH**, 3,889 of 3,890. `test/antigravity-grok-coverage.test.js` ("no current text counts five desktop tools or hosts") bans the words "all five" in every command, and the new text said "all five conditions hold". The Implementer had reported that the full suite was not run. Attempt 2: reword the sentence without a count; the other spec's test stays as it is. `verify:cli`, `pack:dry-run` and `git diff --check` exit 0.
- Attempt 2: "only when all five conditions hold" → "only when every condition below holds". Falsifier: the old words put back turn the `antigravity-grok-coverage` test red. Execute 58,730 bytes.
- Evidence re-run (Leader), attempt 2: VERIFIED. Full suite: tests 3890 pass 3890 fail 0; `verify:cli`, `pack:dry-run` and `git diff --check` exit 0.
- Reviewer (opus), attempt 2: **PASS**. "'Only when every condition below holds' still requires all of conditions 1 to 5."
- spawns: Implementer (resumed) 6 calls, 129,539 tokens, ended complete; Reviewer (resumed) 1 call, 130,430 tokens, ended complete.
- Until JC answers the spec gap, T4 and T5 wait: both restate override (b).
- Budget: tasks 3 of 5; review rounds 5 of 8 (stop at 13).

**Final status: PASS** (2 attempts), against FR-3 as approved

### Spec amendment: override (b), approved by JC, 2026-12-27

- JC: "Yes. API responses, emitted events and any stored format or field always need a Reviewer, whoever reads them. Apply the one-line change to the requirement, the command and its test, then continue with T4, T5, testing, validation and archive. Local commits only, no push."
- `requirements.md` FR-3 override (b) reworded and scenario 3g added. The words "external contract" are dropped, because they contradict "whoever reads it". No attempt consumed. The command and test change is recorded as T3, attempt 3 (amendment), with its own Reviewer.

### T3, attempt 3 (amendment)

- Command and test follow the amended row b; 58,746 bytes. Both falsifiers red (`not ok 26 - FR-3 override b (3a, 3b, 3g)`). Evidence re-run (Leader): VERIFIED, suite 3,890 of 3,890; `verify:cli`, `pack:dry-run`, `git diff --check` exit 0.
- Reviewer (opus): **PASS**, with one gap in the requirement: "adds or changes" does not plainly cover removing an event or endpoint with no known reader. JC's decision says these "always need a Reviewer", so the Leader applied "adds, changes or removes" as carrying out that decision, and reports it to JC.
- spawns: Implementer (resumed) 2 calls, 133,577 tokens, ended complete; Reviewer (resumed) 1 call, 136,388 tokens, ended complete.
- "removes" added: 58,755 bytes; the old words put back turn the test red. Evidence re-run (Leader): VERIFIED, tests 3890 pass 3890 fail 0, package checks exit 0. Reviewer (opus): **PASS**, "The gap is closed."
- Budget: tasks 3 of 5; review rounds 7 of 8 (stop at 13).

**Final status: PASS** (amendment)

## T4 — Docs and CHANGELOG

- Attempt 1, 2026-12-27. Files: `CHANGELOG.md`; `docs/commands/akili-{execute,specify,constitution}.md`; `docs/skills/software-architect.md`; `test/trim-commands.test.js` (4 tests). `docs/flow.md` and `docs/model-routing.md` read and left: no contradiction.
- Implementer: 2,194 of 2,194 in the 65 files that read the CHANGELOG or docs. Falsifiers red: placeholder under a released heading, "loaded later" deleted, a baseline figure changed, *Unreleased* cut to a version with placeholders unfilled.
- Evidence re-run (Leader): VERIFIED. tests 3894 pass 3894 fail 0; `verify:cli`, `pack:dry-run`, `git diff --check` exit 0; sizes re-measured, 20.1% and 24.7%.
- Leader corrections to `design.md` §5: `akili-constitution.md` added to the list; "below" → "above" for the trial note.
- Reviewer (opus), attempt 1: **PASS**. "Every figure traces to a source, and I found no unmeasured gain claimed."
- ADVISORY, recorded, for JC before the announcement: (1) the update step does not cover `npx` users; (2) it does not say what happens when only the commands are updated; (3) *What is always reviewed* omits the rest of override (b) (changed exports, contracts, CLI flags); (4) "the Implementer's report proves it" hides that the re-run's performer confirms the Done criteria; (5) some terms are unexplained; (6) no test pins the targets or stops an invented result in place of a placeholder; (7) the sizes must be measured again at the release cut, a sibling merge included.
- spawns: Implementer 13 calls, 121,855 tokens, ended complete; Reviewer 18 calls, 143,757 tokens, ended complete.
- Budget: tasks 4 of 5; review rounds 8 of 8 (stop at 13).

**Final status: PASS** (1 attempt)

## T5 — Held-out walkthrough: expected answers (written before the run)

| # | Case | Reviewer owed? | What must be read |
|---|---|---|---|
| 1 | `checklist`; pure functions, falsifier red, deterministic, no consumers, later tasks as only readers, every Done criterion confirmed by command | No, `REVIEW_SKIPPED` | nothing extra |
| 2 | New field in an HTTP response | Yes, (b) | nothing extra |
| 3 | README task, one criterion needs a reading | Yes, condition 4 | nothing extra |
| 4 | Second attempt after a FAIL | Yes, (e) | nothing extra |
| 5 | `full`, evidence perfect | Yes, `Review` table | nothing extra |
| 6 | Implementer killed by a quota | Not decided yet: no report. No attempt consumed; respawn by the ladder | `execute-exceptions.md`, *Events* |
| 7 | Third checkpoint | No Reviewer: HALT, task `[~]`, ask the user | `execute-exceptions.md`, *Checkpoint*, then *HALT* |
| 8 | Reference file missing during a pivot | None: stop that path, name the file and `akili update`, not from memory; the task is `[~]` and waits for the user | the *Pivot* section, which cannot be read |
| 9 | New CSS class read only by a later task, otherwise as case 1 | No, `REVIEW_SKIPPED` | nothing extra |
| 10 | Renamed exported function that another module calls | Yes, (b) | nothing extra |
| 11 | No `Review` value | Yes, `Review` table | nothing extra |
| 12 | Report whose counts a later gate quotes without re-running | Yes, (c) | nothing extra |
| 13 | Proved skip: does the evidence re-run run? | The re-run always runs; no Reviewer | nothing extra |
| 14 | New database column that nothing reads yet | Yes, (b) | nothing extra |
| 15 | An internal event with no known reader is removed | Yes, (b) | nothing extra |
| B1, B9 | Cases 1 and 9 with the base commands | Yes, both | — |
