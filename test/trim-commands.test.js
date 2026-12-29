// @akili-spec changes/trim-commands-and-review-intensity
//
// FR-1 / FR-2 / NFR-1: text moved out of a command into a Reference is read at a
// stated moment, none of it is lost or duplicated, and the command stays small.
//
// The base commands are frozen byte copies in test/fixtures/trim-base/ (CI
// checkouts are shallow, so git history is not read).
//
// Falsifier hook: TRIM_COMMANDS_TEST_ROOT points the tests at a scratch copy of
// the repo files so a mutation can run without touching the tree.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.TRIM_COMMANDS_TEST_ROOT || path.join(__dirname, "..");
const REF_DIR = "software-architect/references/";
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");

// Base lines that were rewritten on purpose instead of moved. Closed list: each
// entry is { command, line, reason }, with `line` byte-exact from the base.
const INTENDED_REWRITES = [
  {
    command: "akili-specify",
    line: "**Model checkpoint:** This phase runs best on **T1 Architect** for requirements/design **and for the Phase 3 `tasks.md` decomposition** — breaking the design into executable tasks with correct boundaries and dependencies is reasoning, not cheap formatting; a bad decomposition poisons every downstream Implementer (re-check at Phase 3 only to switch to **T6 Multimodal** when visual design is in scope). If the project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) maps that tier to a model different from the current session model, check the direction first — the registry is a floor, not a ceiling: if the session model is the stronger one (e.g. a newer generation than a stale entry), pass silently and flag the registry entry for update instead of recommending a downgrade. Only when the registry model is stronger for this tier, tell the user in one line — e.g. *\"Phases 1–3 are T1 — the registry recommends `/model opus`; you are on haiku\"* — and offer to switch (`/model …` in Claude Code, the model selector in OpenCode) at the first approval pause. Never block on this; continuing on the current model is always allowed.",
    reason: "changes/context-loading-policy: rationale trimmed to pay for the policy pointer, rule kept",
  },
  {
    command: "akili-specify",
    line: "**Token Optimization (Prompt Caching):** To maximize prompt caching, always read the constitutional baseline documents FIRST and in the exact same order across all sessions before reading task-specific files.",
    reason: "changes/context-loading-policy: the line gains the policy pointer; the reading order is kept",
  },
  {
    command: "akili-execute",
    line: "**Token Optimization (Prompt Caching):** To maximize prompt caching, always read the constitutional baseline documents FIRST and in the exact same order across all sessions before reading task-specific files.",
    reason: "changes/context-loading-policy: the line gains the policy pointer; the reading order is kept",
  },
  {
    command: "akili-execute",
    line: "**Review intensity.** A task MAY close without a conformance Reviewer only when all four conditions hold, evaluated by the Leader against the **Implementer's actual report — never against the task's `Review` field or the plan**:",
    reason: "FR-3: the predicate gained a condition, so the intro states no count",
  },
  {
    command: "akili-execute",
    line: "| 3 | The task's `Consumers` field reads `none` |",
    reason: "FR-3: condition 3 also accepts test-only consumers that the re-run ran green",
  },
  {
    command: "akili-execute",
    line: "| 4 | No override below applies |",
    reason: "FR-3: the override condition is now number 5",
  },
  {
    command: "akili-execute",
    line: "- **Applicability.** This section governs only a task whose `tasks.md` carries a `Review` field; a `tasks.md` with no `Review` field predates this change and is out of scope for it entirely — every one of its tasks gets a conformance Reviewer, exactly as today, regardless of what the conditions above would find. That is a gate on the field's presence, not a use of its value — the introductory sentence's **never against the task's `Review` field or the plan** still governs how the predicate is evaluated once a task is in scope.",
    reason: "FR-3: the Review field table replaces the field-presence gate",
  },
  {
    command: "akili-execute",
    line: "- **Standing option.** The trial this predicate shipped with in AKILI-SPECS 2.27.0 is closed (*not exercised, no escaped defect*: no task in the AKILI-SPECS repository was ever skipped, so the verdict says nothing about how safe a skip is), and the predicate remains a standing option with its conditions and overrides unchanged.",
    reason: "FR-3: the conditions and overrides are no longer unchanged",
  },
  {
    command: "akili-execute",
    line: "- When a `skip-eligible` claim is **not earned**, the mismatch between plan and report is reported at the task's continue gate (Step 5) **even under `pre-approved` mode**.",
    reason: "FR-3: an unproved checklist task is not an unearned claim",
  },
  {
    command: "akili-execute",
    line: "| b | The task touches a closed enumeration, a shared contract, an exported symbol, a selector or DOM hook, an emitted event, a response shape, or a stored field |",
    reason: "FR-3: override (b) is narrowed",
  },
  {
    command: "akili-execute",
    line: "| c | The task produces **derived evidence** a later gate consumes — counts, aggregated claims, a walkthrough, a report |",
    reason: "FR-3: override (c) is narrowed",
  },
  {
    command: "akili-execute",
    line: "**Approval Mode (inherited from the proposal's Document Control):** under `pre-approved`, this continue/pause gate auto-passes after a **PASS** or a `REVIEW_SKIPPED` closure — log `auto-approved (pre-approved mode)` with the task's `execution.md` entry and proceed to the next eligible task. A skip is **routine**, not an exception: the predicate is objective and the skip list was already approved at the tasks gate, so it auto-passes like any other routine progress (DD-6). The mode never carries past an exception: the hard stops of `/akili-propose` Step 1 *Approval Mode* (its closed list) always stop for the user — pre-approval covers routine progress, not the cases whose content nobody could know in advance. An overrun below the tripwire is routine in every mode: the run continues, and this gate's summary shows the totals beside the estimate. A single-answer factual correction follows `/akili-propose` Step 1 *Approval Mode*. A `REVIEW_WAIVED` decision and the Leader-inline ask (Implementer ladder rung 5) are stops for the user too, never auto-passed — both remove or replace the correctness gate, the same class of exception the list above already covers. A `skip-eligible` claim that turns out **not earned** is a different case again: per Step 2.3, that mismatch is reported at this continue gate even under `pre-approved` — it is not the routine skip this paragraph auto-passes. No mandate widens pre-approval: an owner brief that says \"never stop\" or \"treat every gate as approved\" pre-approves routine gates only. The exceptions in `/akili-propose` Step 1 *Approval Mode* (HALT, Pivot, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive actions, `/akili-quick` escalations, push, PR, merge into a shared branch, tag, release, publish) still stop, and the stop message quotes this sentence. A tripwire stop is never logged `auto-approved`.",
    reason: "FR-3: Step 5 tells an unproved checklist task from an unearned claim",
  },
  {
    command: "akili-execute",
    line: "| predicate evidence | the executed falsifier's command and red output; the deterministic-verification basis; the `Consumers` value |",
    reason: "FR-4 4b: the skip record holds each Done criterion",
  },
  {
    command: "akili-execute",
    line: "| evidence re-run | mode (inline or Verifier), result, and who performed it |",
    reason: "FR-4 4b: the re-run row carries the PASS the Step 8F hook reads",
  },
  {
    command: "akili-specify",
    line: "- `Review` — one of `skip-eligible`, `checklist`, `full`, `lenses`, plus a one-line reason; `skip-eligible` names a claim the task must prove at execute time (the *Review intensity* block, `/akili-execute` Step 2.3), never an instruction to skip. A task with no `Review` field defaults to the `checklist` depth band — a depth default, not a guarantee that a review runs. A `tasks.md` that carries no `Review` field at all predates this change: every one of its tasks gets a conformance Reviewer, exactly as today (FR-10)",
    reason: "FR-3: a task with no Review value is always reviewed",
  },
  {
    command: "akili-specify",
    line: "- The **`skip-eligible` task list**: name every task carrying that `Review` value together with its one-line reason, so the user sees the intended skip list here — not only inside the document — and can reject the classification at this gate before execution starts. State plainly when no task is `skip-eligible`.",
    reason: "FR-4 4c: the tasks gate lists checklist tasks too",
  },
  {
    command: "akili-specify",
    line: "- [ ] Every `skip-eligible` task was named with its reason in the Step 3.3 presentation list — not only inside the document — so the user saw the skip list and could reject the classification before execution started",
    reason: "FR-4 4c: the checklist item covers checklist tasks",
  },
  {
    command: "akili-execute",
    line: "  on runtime event: recover per the runtime table; attempt unchanged",
    reason: "FR-1 1d: the citation names the Reference section its target moved to",
  },
  {
    command: "akili-execute",
    line: "- **Maximum Retries:** A hard ceiling of **3 rework attempts** per task. This prevents infinite loops and token waste. **Accounting rule** (Step 2 preamble, *Runtime-failure fallback*): an attempt is consumed by a Reviewer `FAIL` or an Implementer-reported verification failure, and by nothing else — a runtime event recovered per that table's ladder never touches this ceiling.",
    reason: "FR-1 1d: the citation names the Reference section its target moved to; bugfix/full-loop-perf-round2: rationale sentence trimmed, 3-attempt ceiling kept",
  },
  {
    command: "akili-execute",
    line: "- **Pivot Detection:** If either the Implementer or the Reviewer surfaces evidence that the spec itself is wrong or unviable (not merely the implementation), stop looping immediately and trigger the Pivot Protocol below — do not consume rework attempts on a broken spec. **A spec tension is the lightest Pivot evidence, not an advisory:** when a Reviewer shows two approved clauses the code cannot both satisfy (a requirement sentence against a design decision, or two requirement clauses), present it at the next gate as a one-line amendment proposal and record the user's answer in the spec document; the amendment carries the stale-task rule of the Pivot Protocol (step 3). Never \"carry it to the user at closure\" — in `changes/persona-upgrade` three carried tensions (FR-4 vs design §5.1, FR-4 vs FR-5, FR-10 vs DD-11) passed every Reviewer and surfaced as validation FAILs.",
    reason: "FR-1 1d: the citation names the Reference section its target moved to",
  },
  {
    command: "akili-execute",
    line: "  evidence re-run (non-author) -> VERIFIED | MISMATCH   # Review intensity, Step 2.3 — always, never waived",
    reason: "merge of changes/design-template-and-pre-review-checks: the re-run has a third result, NOT GREEN",
  },
  {
    command: "akili-execute",
    line: "  if MISMATCH:",
    reason: "merge of changes/design-template-and-pre-review-checks: the branch names its gate row",
  },
  {
    command: "akili-execute",
    line: "- the verification command to run before reporting completion (copied)",
    reason: "merge of changes/design-template-and-pre-review-checks: the brief asks for what a non-author re-run needs; bugfix/full-loop-perf-round2: the report is also asked for the skills applied",
  },
  {
    command: "akili-execute",
    line: "2. Spawns a conformance Reviewer with the following — unless **Review intensity** (above) is met and no override applies, in which case this step is skipped and the task proceeds directly to Step 3:",
    reason: "merge of changes/design-template-and-pre-review-checks: the gate is step 2, so the spawn is step 3",
  },
  {
    command: "akili-execute",
    line: "   - the Implementer's verification evidence (copied — transient worker output, it lives in no file)",
    reason: "merge of changes/design-template-and-pre-review-checks: the Reviewer also gets the re-run's result",
  },
  {
    command: "akili-execute",
    line: "- **Evidence Re-Run Never Waived:** the non-author re-run defined in *Review intensity* (Step 2.3) runs on every task, whatever the mode, category, or approval setting — a `MISMATCH` is an **implicit FAIL**, consuming a rework attempt exactly as an Implementer-reported verification failure does.",
    reason: "merge of changes/design-template-and-pre-review-checks: no Reviewer before the gate allows it",
  },
  {
    command: "akili-execute",
    line: "If `.agents/` is missing, run `/akili-constitution` first to scaffold it. Do not invent personas inline — the constitution is the source of truth.",
    reason: "merge of changes/quick-routing-and-lite-profile: a spec with a Profile row uses the installed templates",
  },
  {
    command: "akili-execute",
    line: "3. If no tasks are eligible, report completion or blocking state and stop.",
    reason: "merge of changes/quick-routing-and-lite-profile: a LITE spec may still owe its Close",
  },
  {
    command: "akili-execute",
    line: "**The evidence re-run — always, by a non-author.** For **every** task, whether or not a conformance Reviewer runs, the task's verification is re-executed by a context other than the one that authored the change, and the outputs compared against what the author reported. The re-run is **mechanical**: re-execute the commands and compare — it is not an audit of the diff against the spec, and it carries no authority to judge conformance. Two execution modes, both acceptable: **Leader-inline** (already classed as inline work under *Delegation Thresholds*), or a spawned **Verifier** when the command set crosses the inline threshold. The result is recorded per task as `VERIFIED` or `MISMATCH`, naming the command and both outputs on a mismatch. A `MISMATCH` is an **implicit FAIL**, consuming a rework attempt exactly as an Implementer-reported verification failure does today. **The re-run is never waived — by any category, predicate, mode, or approval setting.**",
    reason: "merge of changes/quick-routing-and-lite-profile: the last task of a LITE spec also runs the whole suite",
  },
  {
    command: "akili-execute",
    line: "- If `.agents/` is missing, stop and direct the user to run `/akili-constitution`.",
    reason: "merge of changes/quick-routing-and-lite-profile: a spec with a Profile row uses the installed templates",
  },
  {
    command: "akili-specify",
    line: "- Treat the proposal's **Bug Diagnosis** (confirmed root cause + reproduction) as the source of truth. If no proposal exists, first confirm the root cause with the `systematic-debugging` skill before writing the fix plan — do not specify a fix for a guessed cause.",
    reason: "merge of changes/quick-routing-and-lite-profile: a LITE bug takes the Bug Track",
  },
  {
    command: "akili-specify",
    line: "1. **Detect and record.** Write `AI Agent: yes` or `AI Agent: no` as a `requirements.md` Document Control row beside `Type`, on every spec, never leaving it absent. When the proposal leaves it unclear, ask one question and do not guess. An absent row means `no`; an unrecognized value is read as `no` and reported as unrecognized at the next gate.",
    reason: "merge of changes/quick-routing-and-lite-profile: the question holds in every mode",
  },
  {
    command: "akili-specify",
    line: "1. **Detect and record.** Write `Deployed Surface: yes` or `Deployed Surface: no — <reason>` as a `requirements.md` Document Control row beside `Type`, on every spec, never leaving it absent. Decide with the *When it applies* rules of `software-architect/references/pre-deploy-gate.md`, read by path. When the proposal leaves it unclear, ask one question and do not guess.",
    reason: "merge of changes/quick-routing-and-lite-profile: the unclear case with no proposal and under pre-approved",
  },
  {
    command: "akili-specify",
    line: "4. **`design.md`** records the mechanism per control, citing the *Pre-Deploy Baseline* of `docs/infrastructure.md` where it has one. It also records the release step: a deploy that opens production traffic, run after `/akili-validate` (*Traffic* in the reference).",
    reason: "merge of changes/quick-routing-and-lite-profile: the release step after a LITE close",
  },
  {
    command: "akili-specify",
    line: "Read `Approval Mode` from the proposal's Document Control (see `/akili-propose`). Under `pre-approved`, each phase's routine approval gate auto-passes and is **logged as `auto-approved (pre-approved mode)`** in the document produced by that phase — the gate is recorded, never silently skipped. The hard stops are the closed list in `/akili-propose` Step 1 *Approval Mode*, and they still stop for the user, as do severe judgment-day findings, a budget that will not fit the depth, and a discovery that invalidates the proposal. A single-answer factual correction follows the same section: it is applied with the *Correction Closure* sweep and logged, not paused. Judgment-day itself always runs — pre-approval skips *pauses*, not *review*. A design corrected with **Fix only** (Step 2.5) is never recorded as `JUDGMENT: APPROVED`: `judgment.md` closes with the annotation `fixed, not re-judged` and the fixed finding IDs, and severe findings still stop under `pre-approved`.",
    reason: "merge of changes/quick-routing-and-lite-profile: judgment-day does not run on a LITE spec",
  },
  {
    command: "akili-specify",
    line: "8. **Delegation Thresholds (scout research):** Beyond the constitutional docs above, apply the *Delegation Thresholds* from `.agents/leader.md` to source-code exploration in every Explore step of this command — if answering a design question requires reading **4+ full source files**, spawn a scout/Explore subagent with fresh context and consume its conclusions instead of reading the files inline. CodeGraph lookups (rule 7) do not count toward the threshold.",
    reason: "merge of changes/quick-routing-and-lite-profile: a LITE spec spawns no scout",
  },
  {
    command: "akili-specify",
    line: "Present a clear summary of the generated design on the screen (including the architecture, data models, API endpoints, and main design decisions) so the user can review what was done before deciding. Include the **budget** from Step 2.4 and the outcome of any **reversion challenge** from Step 2.3 — both are decisions the user is entitled to overrule. State the **Clause walk** count line: rows walked and rows fixed. Print the **Premise Ledger**'s count line as written, and every `UNVERIFIED` row in full — claim, Impact, and the *Settled by* owner — since a row that stays inside the document is a row the user cannot correct. When any open row carries `High` Impact, recommend **Review Design** and name the rows that drove the recommendation; the recommendation does not gate the menu, and **Continue** stays available because the user may hold knowledge the repository does not. Under `pre-approved` this adds no stop — judgment-day always runs in that mode, so the Premise Ledger is attacked either way.",
    reason: "merge of changes/quick-routing-and-lite-profile: judgment-day does not run on a LITE spec",
  },
  {
    command: "akili-specify",
    line: "- [ ] `requirements.md` names the **defect classes this spec can produce** and maps each to the command that catches it — with any class lacking an automated check either substituted (human check at a HITL pause, or a T6 visual review) or recorded as an accepted risk",
    reason: "merge of changes/quick-routing-and-lite-profile: one line per class is enough for a LITE spec",
  },
  {
    command: "akili-execute",
    line: "If `.agents/` exists, run `akili doctor --agents` before the first spawn (when the CLI is available; otherwise compare against the installed templates per `docs/cli.md` → *Persona Drift*). A persona reported `outdated`, `unmarked` or `missing` does not carry the current rules, and a rule stated only in the brief is not enforced: in `changes/persona-upgrade`, 7 of 26 Implementer spawns ran past the 60-call checkpoint bound — every self-count lower than the host's — because the deployed `implementer.md` predated the bound. Run `akili doctor --agents --fix` (or report the drift to the user) before spawning; do not paper over it in the brief.",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "**Delegation Thresholds:** the Leader's inline-vs-delegate boundary is quantified in `.agents/leader.md` → *Delegation Thresholds* (inline only for 1-file checks and puntual verifications; 4+ full-file reads → scout subagent; 2+ non-trivial file writes → Implementer; CodeGraph lookups don't count toward the read threshold). Apply it to your own research inside this command — e.g. investigating a Reviewer FAIL across many files is scout work, not Leader-inline work.",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "   (`docs/specs/general-setup/` is deliberately **not** in this list: those are the *format templates* `/akili-specify` writes specs from. By the time execute runs, the spec documents are already written and this command's own log format is defined below — the executor consumes specs, it never authors them.)",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "3. Read `docs/specs/$SPEC_PATH/execution.md` if it exists — **bounded, never cover to cover**: the Document Control block, the entry for any `[~]` task you may resume, and the most recent task entry. The log is append-only history that grows with every task; routine task selection does not need it, and reading it whole makes every run of a spec cost more than the one before. The full read belongs to `/akili-resume`, a HALT investigation, or a Pivot — the moments that are *about* the history.",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "   - `.agents/implementer.md` and `.agents/reviewer.md` — **only when the project has no Step 8E wrapper for that role.** A wrapper's entire body is the instruction to load its own persona, so a wrapper spawn reads it in the worker's context; the Leader reading it too pays the same tokens twice, and re-sending it in the brief pays them a third time as output. With wrappers present you orchestrate against the roles' **contracts** — the report shapes and `STATUS:` lines this command already defines — not against their persona text.",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "- the active task ID, title, and scope from `tasks.md` (copied — it is the work order)",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "- **pointers** to the relevant sections of `requirements.md` and `design.md` — path + section anchor, with the instruction to read the named scenarios **verbatim at the source**. The verbatim rule protects against paraphrase drift, and a pointer satisfies it exactly as a quote does: the worker still reads the untouched text, it just reads it as input instead of receiving it as your output",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "- **CodeGraph, when `.codegraph/` exists:** instruct the Implementer to resolve unfamiliar code through graph lookups — `codegraph_context` for the task area, `codegraph_impact` before touching a shared symbol — instead of exploratory full-file reads. A lookup answers \"what is this / who uses it\" for a fraction of the tokens of the file that contains it; a file it is about to edit follows the persona's *Bounded reads* rule instead of a full read for discovery. **Staleness rule — include it in the brief:** the graph reflects the last index, not this run's changes, and it cannot flag its own staleness. For files this spec has already touched (earlier task entries, the current diff), **the working tree wins** — read the file, don't trust the graph. Graph answers are reliable for the code this spec has not modified, which is exactly the exploration the lookups are for. If `.codegraph/` is absent, say nothing — the worker explores by file as before, and the graph's absence is already controlled where it belongs (`/akili-constitution` offers init; `/akili-audit` records the state; `/akili-archive` recommends the re-index)",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept; bugfix/full-loop-perf-round2: explanation of when graph answers are reliable trimmed, staleness rule kept",
  },
  {
    command: "akili-execute",
    line: "- **an exemplar file, when one exists** — the path of the existing file most similar to what this task produces, as a pattern anchor: *\"mimic `src/modules/orders/orders.service.ts` — structure, naming, error handling, test layout\"*. You choose it as Leader (CodeGraph or the module tree makes this a cheap lookup). A worked example steers a model more reliably than any list of conventions, and the pointer costs one line while replacing paragraphs of style prose; on conflict, the constitution and design spec still win over the exemplar. Skip it when nothing comparable exists — a forced, dissimilar exemplar teaches the wrong pattern",
    reason: "bugfix/full-loop-performance-regression: rationale trimmed for the byte cap, rule kept; bugfix/full-loop-perf-round2: \"You choose it as Leader\" sentence trimmed, rule kept",
  },
  {
    command: "akili-execute",
    line: "    verdict = SKIPPED   # gate never owed — write REVIEW_SKIPPED, not a Reviewer PASS",
    reason: "bugfix/full-loop-performance-regression: FR-2 2d, a skip now follows the skip run",
  },
  {
    command: "akili-execute",
    line: "   - **pointers** to the relevant sections of `requirements.md`, `design.md`, `trd.md`, and `docs/ux-ui/design.md` — the Reviewer keeps `Read`/`Grep`/`Glob` precisely so it can follow them",
    reason: "bugfix/full-loop-performance-regression: FR-4, pointers carry a line range that never limits the audit",
  },
  {
    command: "akili-specify",
    line: "7. **CodeGraph over full reads:** If `.codegraph/` exists, use `codegraph_search` and `codegraph_context` to inspect relevant code paths instead of reading full source files or using generic `grep`/`glob`. This drastically reduces input tokens.",
    reason: "bugfix/full-loop-perf-round2: rationale sentence trimmed to pay for the interaction rules, rule kept",
  },
  {
    command: "akili-specify",
    line: "- **New enumerated values walk their consumers.** When the design adds a value to an existing enumerated type (a status, a kind, a mode, a branch context), the surface table lists every existing step that consumes that type and states what the new value does there — a step written for the old value set is read literally against the new one, and naming only the steps you *add* is the KZ-004 fall-through class applied to a design instead of a scan (three of four Reviewer FAILs in `changes/kaizen-loop-closure`).",
    reason: "bugfix/full-loop-perf-round2: incident count trimmed to pay for the interaction rules, rule kept",
  },
  {
    command: "akili-specify",
    line: "- **Code Suppression:** DO NOT generate code snippets or implementation examples in `design.md`. Design decisions must remain conceptual to conserve output tokens. The actual code will be written during execution.",
    reason: "bugfix/full-loop-perf-round2: rationale sentence trimmed to pay for the interaction rules, rule kept",
  },
  {
    command: "akili-specify",
    line: "- **a task that edits rules text is bounded by what one review can read.** When a task's scope lists more than about eight edit sites, or sites in more than one rules document (a command, a persona, a template), split it per file: each Reviewer reads the changed text whole and stops at the first contradiction it meets, so sites past that point stay unread, and a five-round task costs more than two three-round tasks (`changes/subagent-context-budget` T3: 17 sites in two files, five rounds, three defects present from attempt 1)",
    reason: "bugfix/full-loop-perf-round2: rationale shortened to pay for the interaction rules, split rule kept",
  },
  {
    command: "akili-specify",
    line: "- **coverage closes at scenario and clause granularity, not requirement ID.** A requirement \"appearing in a task\" is the weakest possible claim: every scenario and every `BUT` / `AND IT MUST` clause of every requirement must be owned by a named task, and the decomposition is not complete until that mapping closes. The failure an ID-keyed table invites is specific: a spec shipped three scenario-level orphans that its requirement-ID traceability table read as covered — and twice, an apparent gap was \"cleared\" by citing a *different* requirement that was satisfied. **A gap may never be discharged by citing a different requirement**; a clearance must quote the exact clause it claims to cover",
    reason: "bugfix/full-loop-perf-round2: incident history shortened to pay for the interaction rules, coverage rule kept",
  },
  {
    command: "akili-execute",
    line: "- the skill set **you select for this task as Leader** — the selection judgment (task list and `## Skill Map` as overridable defaults, deviations recorded in `execution.md`) is canonical in `.agents/leader.md` → *Delegation Discipline*, which is already in your context. In the brief, instruct explicitly: *\"You MUST use the `skill` tool to load these skills: [names] BEFORE you begin writing code\"*",
    reason: "bugfix/full-loop-perf-round2: the line points a rework or continuation to Proportion",
  },
  {
    command: "akili-execute",
    line: "- **any forward pointers recorded in `execution.md` against this task — copied, and re-read at the moment you compose this brief.** Earlier tasks' Reviewers routinely defer a branch to a later task, and the Leader records it; the record creates the appearance of ownership without the mechanism of transfer. A pointer filed three tasks ago is not carried by having been filed — the brief carries it or nobody does",
    reason: "bugfix/full-loop-perf-round2: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "- the task's `Falsifier`, `Red run`, and `Consumers` fields, copied beside the verification command (hand-off from `changes/gate-falsifiability`): instruct the Implementer to run every suite `Consumers` names and to report the assertion the red failed on. When the task carries none of these fields, the brief says so instead of copying nothing silently: `no Falsifier / Red run / Consumers fields in this task`",
    reason: "bugfix/full-loop-perf-round2: a suite may be left to the gate, per Proportion",
  },
  {
    command: "akili-execute",
    line: "The Implementer must keep changes minimal and within task scope, follow the design spec exactly unless the spec is clearly incomplete or contradictory, and run the verification before reporting completion.",
    reason: "bugfix/full-loop-perf-round2: a rework or continuation runs the verification as Proportion says",
  },
  {
    command: "akili-execute",
    line: "   - the **git diff, delivered by size**: a diff of ≤ 300 lines stays inline — it is ephemeral working state, not a project file. Above 300 lines, the Leader writes the diff it extracted to a file in the session scratchpad, outside the working tree, and the brief names the path with the instruction to `Read` it; the wrapper-restricted Reviewer keeps `Read` (only `Bash` is withheld), so the file resolves. A **non-host** Reviewer keeps the inline diff at any size — the same standing exception Step 2.2 already names for non-host workers",
    reason: "bugfix/full-loop-perf-round2: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "- **Advisory Never Becomes A Task:** an advisory is **recorded and dies there**. You may not mint a new task in this spec from one, and you may not widen an existing task to absorb it. The rule above stops advisories from *gating*; this one stops them from *growing the spec* — the other direction, and the one that does the real damage. **A task not in the approved `tasks.md` is scope the user never approved**, and it arrives with none of the review the approved tasks got: no requirement backing it, no design decision, no budget line. Advisories are also the *least*-vetted findings in the run, so this path grows scope fastest from the weakest evidence. The only route from advisory to new work is out of this spec: record it, finish what was approved, and let the user decide whether it earns a proposal. When an advisory genuinely cannot wait, that is a **spec gap** — escalate via the Pivot Protocol and let the user reopen the spec, which re-runs the budget and the approval gate rather than bypassing both.",
    reason: "bugfix/full-loop-perf-round2: rationale trimmed for the byte cap, rule kept",
  },
  {
    command: "akili-execute",
    line: "**Context checkpoint (this gate is the safe boundary inside a spec):** a task just closed and its full state is in `execution.md` + `tasks.md` — between tasks is the one moment mid-spec where the conversation holds nothing irreplaceable. If your context is getting heavy, say so in one line with the honest options: **`/compact` now** (keeps the session, trims history — safe here, destructive mid-loop), or **park and reset** (`/clear`, then `/akili-resume` rebuilds from the audit trail). You cannot run either — recommend at this gate rather than letting the wind-down protocol fire mid-loop later, which is the expensive version of the same decision. This checkpoint fires even under `pre-approved` mode: it costs one line, not a pause.",
    reason: "bugfix/full-loop-perf-round2: rationale trimmed for the byte cap, rule kept; bugfix/full-loop-perf-round3: repeated clause removed, handoff after the last task added",
  },
];

// Clauses of the *Reference files* paragraph shared by every trimmed command;
// each entry adds its own re-entry and scope wording.
const REFERENCE_PARAGRAPH = [
  "**Reference files.**",
  "Read the named section when its trigger fires, or earlier when another step cites its rules.",
  "cannot be read, stop that path, name the file and `akili update`, and do not continue from memory.",
];

// One entry per trimmed command. A site is one place text moved out of: `name`
// is the line prefix that must remain, `end` closes the site's region, `rule`
// is the hard rule (or rules) that must stay inside it, and `pointer` is the
// trigger, Reference, section and moment that must stay there.
const COMMANDS = [
  {
    command: "akili-specify",
    maxBytes: 62289,
    paragraph: [
      "A session that enters at a later phase, or resumes a task, first reads every section whose trigger has already passed and that applies",
      "Any other file in that folder keeps the missing-file rule stated where it is cited.",
    ],
    refs: ["specify-modes.md", "specify-premise-ledger.md", "specify-verification.md"],
    sites: [
      {
        name: "### Video Mode",
        end: /^#{1,4} /,
        pointer: ["When `Deliverable: video`, read ", "specify-modes.md", "Video Mode", "before writing `requirements.md`"],
      },
      {
        name: "### AI Agent Mode",
        end: /^#{1,4} /,
        rule: "Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces",
        pointer: ["When `AI Agent: yes`, read ", "specify-modes.md", "AI Agent Mode", "before writing `requirements.md`"],
      },
      {
        name: "### Deployed Surface Mode",
        end: /^#{1,4} /,
        rule: "Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces",
        pointer: ["When `Deployed Surface: yes`, read ", "specify-modes.md", "Deployed Surface Mode", "before writing `requirements.md`"],
      },
      {
        name: "- **Premise Ledger.**",
        end: /^- /,
        rule: "the section is mandatory, and an absent one is never an empty state",
        pointer: ["Read ", "specify-premise-ledger.md", "Premise Ledger", "at the start of Phase 2, before Step 2.1"],
      },
      {
        name: "  **Falsifiability**",
        end: /^- /,
        rule: "every check names an input that makes it fail, run before it is claimed",
        pointer: ["Read ", "specify-verification.md", "Falsifiability", "at the start of Step 3.2"],
      },
      {
        name: "- **a presence-assertion is not a behavioral proof** (*Falsifiability*)",
        end: /^- /,
        rule: [
          "the task records what that assertion cannot prove and names the check that proves the behavior itself",
          "a property the harness cannot evaluate is an explicit gap",
        ],
      },
    ],
  },
  {
    command: "akili-execute",
    maxBytes: 58816,
    refs: ["execute-exceptions.md", "execute-hosts.md"],
    // Named in the paragraph, but not a Reference.
    otherFiles: ["execution.md"],
    paragraph: [
      "live in `software-architect/references/`",
      "A session that resumes a `[~]` task first reads each section whose trigger already fired for that task, as `execution.md` shows.",
      "One exception: when the dispatch section cannot be read, use the persona prompt.",
      "Any other file in that folder keeps the missing-file rule stated where it is cited.",
    ],
    sites: [
      {
        name: "- **Other hosts** (Antigravity, Codex, Cursor, Grok CLI)",
        end: /^$/,
        rule: "Spawn the named wrapper when the project has one for that role; otherwise use the persona prompt.",
        pointer: ["(Antigravity, Codex, Cursor, Grok CLI): before dispatching, read ", "execute-hosts.md", "Dispatch"],
      },
      { name: "**Runtime-failure fallback (per role):**", end: /^$/ },
      {
        name: "4. **Parallel Execution:**",
        end: /^#{1,4} /,
        rule: ["Run the first eligible task by document order.", "Default 2, never more than 4."],
        pointer: ["When several are completely independent, read ", "execute-exceptions.md", "Parallel", "before spawning more than one Implementer"],
      },
      {
        name: "- **Environment-dependent verification:**",
        end: /^- /,
        rule: "run its pre-check now, before spawning the Implementer",
        pointer: ["when the verification needs a running stack, read ", "execute-exceptions.md", "Environment"],
      },
      {
        name: "   - **execute-time spec edits:**",
        end: /^\*\*Review lens modes/,
        rule: [
          "Each edited section is a named conformance check in this brief and the next one",
          "an edit that changes an approved requirement's meaning is a Pivot",
        ],
        pointer: ["when the Leader made any since the previous PASS, read ", "execute-exceptions.md", "Edits"],
      },
      {
        name: "  - **Copied or generated files:**",
        end: /^ {0,2}- /,
        rule: "With no recorded source or generator command it counts as authored.",
        pointer: ["When a file was copied or generated, read ", "execute-exceptions.md", "Budget"],
      },
      {
        name: "**Accounting rule:**",
        end: /^\*\*Delegation Thresholds/,
        rule: ["The event consumes no attempt.", "The Leader never does the Reviewer's work, and a waiver needs the user."],
        pointer: ["On a runtime event, read ", "execute-exceptions.md", "Events"],
      },
      {
        name: "**Checkpoint report.**",
        end: /^When the Implementer/,
        rule: [
          "Do not re-run evidence or spawn a Reviewer on it; spawn a fresh Implementer.",
          "A task gets at most 2 checkpoints, and a third is a HALT.",
        ],
        pointer: ["When a report starts with `STATUS: CHECKPOINT`, read ", "execute-exceptions.md", "Checkpoint"],
      },
      {
        name: "**Pre-review gate.**",
        end: /^\*\*Checkpoint report/,
        rule: ["No Reviewer is spawned before the checks are green.", "Until its row allows it, spawn no Reviewer.", "Never repeat a valid red until it passes."],
        pointer: ["a run was spoiled or a Verifier died, read ", "execute-exceptions.md", "Gate"],
      },
      {
        name: "0. **Checks the report",
        end: /^1\. /,
        rule: ["- **Names a blocker** → `[~]` and escalate", "At most 2 continuations per task; one consumes no attempt."],
        pointer: ["When it names no blocker, read ", "execute-exceptions.md", "Continuation", "before acting on it"],
      },
      {
        name: "- **Budget Tripwire:**",
        end: /^- /,
        rule: ["**stop and escalate to the user**", "A task outside the approved `tasks.md` always stops the run."],
        pointer: [
          "When a total passes its estimate, a tripwire number is recorded, the budget has one undivided line number, the run stops on the budget, or the user approves an amendment, a pivot or a new estimate, read ",
          "execute-exceptions.md",
          "Budget",
        ],
      },
      {
        name: "5. **Constitution Impact Check:**",
        end: /^#{1,4} /,
        rule: "append its `## Constitution Impact: <Task ID>` block to `execution.md`",
        pointer: ["When the task created a new module/package, moved a module boundary, or changed a module's public surface, read ", "execute-exceptions.md", "Impact"],
      },
      {
        name: "- **Effort Ceiling:**",
        end: /^- /,
        rule: "Never use a Reviewer weaker than the Implementer or on the same model.",
        pointer: ["when a rework retry finds the Implementer already at `xhigh` on T2, read ", "execute-exceptions.md", "Ceiling"],
      },
      {
        name: "**Write the evidence before the checkbox",
        end: /^3\. /,
        rule: ["always write `execution.md` first", "Answer a hook block by writing the evidence, never by a workaround."],
        pointer: ["When a `[x]` write is blocked, read ", "execute-exceptions.md", "Order"],
      },
      {
        name: "### Step 4: HALT",
        end: /^#{1,4} /,
        rule: [
          "Mark the task `[~]`, record the HALT, ask the user, and do not advance.",
          "Never restore a path that no task entry accounts for.",
        ],
        pointer: ["On a HALT, read ", "execute-exceptions.md", "HALT", "before restoring anything"],
      },
      {
        name: "**Unattended Mode",
        end: /^\*\*Context checkpoint/,
        rule: ["Never use `/goal` under `gated`.", "Sessions on other hosts run attended."],
        pointer: ["When the user asks for an unattended run, on any host, Claude Code included, read ", "execute-hosts.md", "Unattended"],
      },
      {
        name: "**`## REVIEW_WAIVED",
        end: /^\*\*`## REVIEW_SKIPPED/,
        rule: ["written by the Leader, before `[x]`", "Write the record before `[x]`, and only with the user's approval."],
        pointer: ["When a waiver is needed, read ", "execute-exceptions.md", "Waiver"],
      },
      {
        name: "- **Pivot Protocol:**",
        end: /^---/,
        rule: ["On a pivot, stop and mark the task `[~]`; it consumes no attempt.", "Resume only after the user approves."],
        pointer: ["On a pivot or any user-approved spec amendment, read ", "execute-exceptions.md", "Pivot"],
      },
    ],
  },
];

const commandText = (entry) => read(".claude", "commands", `${entry.command}.md`);
const baseText = (entry) => read("test", "fixtures", "trim-base", `${entry.command}.md`);
const refPath = (name) => [".claude", "skills", "software-architect", "references", name];

// Non-blank lines of a text, each with the number of times it occurs.
function lineCounts(...texts) {
  const counts = new Map();
  for (const line of texts.join("\n").split("\n")) {
    if (line.trim()) counts.set(line, (counts.get(line) || 0) + 1);
  }
  return counts;
}

function siteRegion(text, site) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.startsWith(site.name));
  assert.notEqual(start, -1, `the command no longer holds the name "${site.name}"`);
  const stop = lines.findIndex((line, i) => i > start && site.end.test(line));
  return lines.slice(start, stop === -1 ? lines.length : stop).join("\n");
}

for (const entry of COMMANDS) {
  const { command } = entry;

  test(`${command}: every base line is in the command or a Reference (FR-2 2a)`, () => {
    const now = lineCounts(commandText(entry), ...entry.refs.map((ref) => read(...refPath(ref))));
    const rewritten = INTENDED_REWRITES.filter((r) => r.command === command);
    for (const r of rewritten) assert.ok(r.reason, `rewrite without a reason: ${r.line}`);
    const excused = new Set(rewritten.map((r) => r.line));
    const lost = [...lineCounts(baseText(entry))]
      .filter(([line, count]) => !excused.has(line) && (now.get(line) || 0) < count)
      .map(([line]) => line);
    assert.deepEqual(lost, [], "base lines lost in the move");
  });

  test(`${command}: no moved line is also left in the command (FR-2 2b)`, () => {
    const base = lineCounts(baseText(entry));
    const kept = lineCounts(commandText(entry));
    const moved = lineCounts(...entry.refs.map((ref) => read(...refPath(ref))));
    const twice = [...moved]
      .filter(([line, count]) => base.has(line) && count + (kept.get(line) || 0) > base.get(line))
      .map(([line]) => line);
    assert.deepEqual(twice, [], "lines present both in the command and in a Reference");
  });

  test(`${command}: every Reference path and section it names exists (FR-1 1b)`, () => {
    const text = commandText(entry);
    const paths = [...text.matchAll(new RegExp(`${REF_DIR}([\\w.-]+\\.md)`, "g"))].map((m) => m[1]);
    for (const ref of paths) {
      assert.ok(fs.existsSync(path.join(ROOT, ...refPath(ref))), `${command} names a missing Reference: ${ref}`);
    }
    // Outside the Reference files paragraph, a named file always has a section.
    const body = text.split("\n").filter((line) => !line.startsWith("**Reference files.**")).join("\n");
    for (const ref of entry.refs) {
      const pointers = [...body.matchAll(new RegExp(`\`${REF_DIR}${ref}\`, section \\*([^*]+)\\*`, "g"))];
      assert.ok(pointers.length > 0, `${command} does not point at ${ref} with a section`);
      assert.equal(pointers.length, body.split(ref).length - 1, `${command} names ${ref} without a section`);
      const headings = read(...refPath(ref)).split("\n");
      for (const [, section] of pointers) {
        assert.ok(headings.includes(`## ${section}`), `${ref} has no section "## ${section}"`);
      }
    }
  });

  test(`${command}: the Reference files paragraph precedes Step 0 (FR-1 1c)`, () => {
    const lines = commandText(entry).split("\n");
    const step0 = lines.findIndex((line) => line.startsWith("### Step 0"));
    const paragraph = lines.slice(0, step0).filter((line) => line.trim()).pop();
    for (const clause of [...REFERENCE_PARAGRAPH, ...entry.paragraph]) {
      assert.ok(paragraph.includes(clause), `Reference files paragraph lacks: ${clause}`);
    }
    // The stop rule covers the files this command moved text into, and no other.
    const other = new Set(entry.otherFiles || []);
    const scoped = new Set([...paragraph.matchAll(/`([\w.-]+\.md)`/g)].map((m) => m[1]).filter((n) => !other.has(n)));
    assert.deepEqual([...scoped].sort(), [...entry.refs].sort(), "Reference files paragraph names the wrong files");
  });

  test(`${command}: each pointer states its trigger (FR-1 1b)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      if (!site.pointer) continue;
      const [before, ref, section, moment] = site.pointer;
      const pointer = `${before}\`${REF_DIR}${ref}\`, section *${section}*${moment ? `, ${moment}` : ""}`;
      assert.ok(siteRegion(text, site).includes(pointer), `"${site.name}" lost its trigger: ${pointer}`);
    }
  });

  test(`${command}: each site keeps its name and its hard rule (FR-1 1b, 1d)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      const region = siteRegion(text, site);
      for (const rule of [].concat(site.rule || [])) {
        assert.ok(region.includes(rule), `"${site.name}" lost its hard rule: ${rule}`);
      }
    }
  });

  test(`${command}: at most ${entry.maxBytes} bytes (NFR-1)`, () => {
    const bytes = Buffer.byteLength(commandText(entry), "utf8");
    assert.ok(bytes <= entry.maxBytes, `${command}.md is ${bytes} bytes, over ${entry.maxBytes}`);
  });
}

// A line the LITE merge extended keeps every base sentence, apart from the ones
// listed here, whose replacement stands beside them.
const LITE_MERGE = "merge of changes/quick-routing-and-lite-profile";
const REPLACED_SENTENCES = {
  "When the proposal leaves it unclear, ask one question and do not guess.": "When the proposal leaves it unclear, or with no proposal the request",
  "It also records the release step: a deploy that opens production traffic, run after `/akili-validate` (*Traffic* in the reference).":
    "It also records the release step: a deploy that opens production traffic, run after `/akili-validate` (*Traffic* in the reference), or for a LITE spec after the LITE close",
};

test("LITE merge: each extended base line keeps its other sentences", () => {
  const extended = INTENDED_REWRITES.filter((r) => r.reason.startsWith(LITE_MERGE));
  assert.equal(extended.length, 12);
  for (const { command, line } of extended) {
    const entry = COMMANDS.find((c) => c.command === command);
    const lines = [commandText(entry), ...entry.refs.map((ref) => read(...refPath(ref)))].join("\n").split("\n");
    const sentences = line.split(/(?<=\.\**) /).map((s) => REPLACED_SENTENCES[s] || s);
    assert.ok(
      lines.some((now) => sentences.every((s) => now.includes(s))),
      `no line of ${command} keeps every sentence of: ${line.slice(0, 120)}`
    );
  }
});

// FR-3 / FR-4: one test per clause of the new predicate. Each clause is looked
// for only in the region of the command that owns it.
function region(command, from, to) {
  const lines = read(".claude", "commands", `${command}.md`).split("\n");
  const start = lines.findIndex((line) => line.startsWith(from));
  const stop = lines.findIndex((line, i) => i > start && line.startsWith(to));
  assert.ok(start >= 0 && stop > start, `no region from "${from}" to "${to}" in ${command}`);
  return lines.slice(start, stop).join("\n");
}

const REGIONS = {
  predicate: ["akili-execute", "**Review intensity.**", "**The evidence re-run"],
  rerun: ["akili-execute", "**The evidence re-run", "**Checkpoint report.**"],
  brief: ["akili-execute", "3. Spawns a conformance Reviewer", "**Review lens modes"],
  // The paragraph is one line.
  step5: ["akili-execute", "**Approval Mode (inherited", ""],
  record: ["akili-execute", "**`## REVIEW_SKIPPED", "A `REVIEW_SKIPPED` record"],
  field: ["akili-specify", "- `Review` — one of", "- done criteria"],
  gate: ["akili-specify", "#### Step 3.3", "Then explicitly ask"],
};

const CLAUSES = [
  ["FR-3 every condition must hold", "predicate", "only when every condition below holds, evaluated by the Leader against the **Implementer's actual report"],
  ["FR-3 condition 1", "predicate", "| 1 | The task's `Falsifier` was **executed against the post-change code and the gate observed red**"],
  ["FR-3 condition 2", "predicate", "| 2 | Every check in the task's Verification is **fully deterministic**"],
  ["FR-3 condition 3", "predicate", "\n| 3 | The task's `Consumers` field reads `none`, or names only test files that the evidence re-run ran green and that this task did not modify |\n"],
  ["FR-3 condition 4 (3d)", "predicate", "\n| 4 | Whoever performs the evidence re-run also confirmed every Done criterion by command, and the result is recorded per criterion. A task with no Done criteria, or with one that needs a reading, fails this condition |\n"],
  ["FR-3 condition 5", "predicate", "\n| 5 | No override below applies |\n"],
  ["FR-3 the field decides, the report proves", "predicate", "The task's `Review` field decides whether the predicate applies; the report, never the field, proves it"],
  ["FR-3 field skip-eligible", "predicate", "\n| `skip-eligible` | The plan expects the predicate to be proved. A claim that fails is reported at the continue gate |\n"],
  ["FR-3 field checklist (3a)", "predicate", "\n| `checklist` | A Reviewer runs unless the predicate is proved. An unproved one is routine and needs no report |\n"],
  ["FR-3 field full and lenses", "predicate", "\n| `full`, `lenses` | Always reviewed |\n"],
  ["FR-3 field absent", "predicate", "\n| absent on one task, or in the whole file | Always reviewed |\n"],
  ["FR-3 override b (3a, 3b, 3g)", "predicate", "\n| b | Fires when the task **changes** an enumeration, contract, exported symbol, selector, DOM hook or event that something outside the task already reads; or when it adds, changes or removes an API request or response, an emitted event, or a stored format or field, whoever reads it, even if nothing does yet; or a package export, CLI flag, exit code or configuration key that users or systems outside the project read. A test file that condition 3 covers is not an outside reader. A new internal symbol whose only readers are later tasks of this spec does not fire it |\n"],
  ["FR-3 override c", "predicate", "\n| c | Fires when the task produces derived evidence that a later gate relies on **without re-running it** |\n"],
  ["FR-3 overrides beat the field (3b)", "predicate", "A conformance Reviewer is spawned, whatever the predicate says, when **any** of these holds"],
  ["FR-3 no waiving on judgment (3e)", "predicate", "The Leader does not substitute its own judgment that a task \"looks simple\" for any condition"],
  ["FR-3 an unproved checklist is not an unearned claim", "predicate", "When a `skip-eligible` claim is **not earned** (an unproved `checklist` is not one)"],
  ["FR-3 Step 5 unproved checklist is routine", "step5", "that turns out **not earned** (unlike an unproved `checklist`, which is routine)"],
  ["FR-3 re-run on every task (3f)", "rerun", "For **every** task, whether or not a conformance Reviewer runs"],
  ["FR-3 re-run never waived (3f)", "rerun", "**The re-run is never waived — by any category, predicate, mode, or approval setting.**"],
  ["FR-4 4a skipped dependency in the brief", "brief", "\n   - **skipped dependencies**: each task this one depends on that closed as `REVIEW_SKIPPED`, named with its files\n"],
  ["FR-4 4b Done criteria in the record", "record", "the `Consumers` value; the result of each Done criterion |"],
  ["FR-4 4b verification PASS", "record", "| evidence re-run | `VERIFIED — verification PASS`, the mode (inline or Verifier), and who performed it |"],
  ["FR-3 specify field: who may skip", "field", "A `skip-eligible` or `checklist` task may close without a Reviewer only when it proves the predicate at execute time"],
  ["FR-3 specify field: the rest is reviewed", "field", "`full` and `lenses` are always reviewed, and so is a task with no `Review` field, including every task of a `tasks.md` that has none"],
  ["FR-4 4c tasks gate list", "gate", "The **`skip-eligible` and `checklist` task list**: these may close without a Reviewer."],
  ["FR-4 4c checklist item", "checklistItem", "- [ ] Every `skip-eligible` and `checklist` task was named with its reason in the Step 3.3 presentation list"],
];

for (const [name, where, text] of CLAUSES) {
  test(`${name} is in the shipped text`, () => {
    const hay = REGIONS[where] ? region(...REGIONS[where]) : read(".claude", "commands", "akili-specify.md");
    assert.ok(hay.includes(text), `missing clause (${name}): ${text.trim()}`);
  });
}

test("FR-3: overrides a, d, e, f and g are byte-identical to the base", () => {
  const entry = COMMANDS.find((c) => c.command === "akili-execute");
  const rows = (text) => text.split("\n").filter((line) => /^\| [adefg] \| /.test(line));
  const expected = rows(baseText(entry));
  assert.equal(expected.length, 5, "the base no longer yields the five override rows");
  assert.deepEqual(rows(commandText(entry)), expected);
});

test("akili-execute: the no-checkpoint-status report lines stay (base 250, 251, 257)", () => {
  const entry = COMMANDS.find((c) => c.command === "akili-execute");
  const base = baseText(entry).split("\n");
  const lines = commandText(entry).split("\n");
  for (const n of [250, 251, 257]) assert.ok(lines.includes(base[n - 1]), `base line ${n} is not in the command`);
});

// NFR-3 / NFR-5: the CHANGELOG entry. Each value is read from the newest section
// that states it, in document order, so the test survives a later spec and the
// release cut (AGENTS.md).
const changelogSections = () => read("CHANGELOG.md").split(/^(?=## \[)/m).filter((s) => s.startsWith("## ["));

function sectionStating(value) {
  const section = changelogSections().find((s) => s.includes(value));
  assert.ok(section, `no CHANGELOG section states "${value}"`);
  return section;
}

test("NFR-5 CHANGELOG: the baseline figures are stated", () => {
  for (const row of [
    "| Execute, tokens | 35.03M |",
    "| Execute, time | 68.1 min |",
    "| Low-risk tasks that got a Reviewer | 2 of 2 |",
    "| Full loop, tokens | 53.34M |",
    "| Full loop, time | 107.3 min |",
    "| Human stops | 5 |",
    "| Acceptance | 14/14 |",
    "| Defects found later in a skipped task | 0 |",
  ]) sectionStating(row);
});

test("NFR-3 CHANGELOG: the measured prompt sizes are stated", () => {
  sectionStating("from 73,520 to 58,649 bytes");
  sectionStating("from 77,862 to 60,317");
});

test("FR-1 CHANGELOG: moved /akili-specify text is called loaded later, not saved", () => {
  sectionStating("Most of the `/akili-specify` text that moved is still read later in a full run: it is loaded later, not saved.");
});

test("NFR-5 CHANGELOG: no released section holds a TBD placeholder", () => {
  const released = changelogSections().filter((s) => /^## \[\d+\.\d+\.\d+/.test(s));
  assert.ok(released.length > 0, "expected released sections");
  for (const section of released) {
    assert.ok(!section.includes("[TBD"), `${section.split("\n")[0]} holds a [TBD placeholder`);
  }
});

module.exports = { COMMANDS, INTENDED_REWRITES, lineCounts, siteRegion };
