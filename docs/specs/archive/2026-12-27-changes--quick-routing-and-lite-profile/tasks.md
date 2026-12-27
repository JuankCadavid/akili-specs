# Tasks — Size routing and a real LITE profile

**Six tasks, in order. T5 and T6 were added when JC reopened the spec on 2026-12-27. Each edits rules text, so each gets a Reviewer on another model.**

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Budget | 4 tasks, 190 authored lines, 8 review rounds, 250 test lines, 90 prose lines. Reopened work, from `a68b0c7`: 2 tasks, 60 authored lines, 4 review rounds, 140 test lines, 30 prose lines |
| Tasks gate | `auto-approved (pre-approved mode)` |
| Verification for every task | `node --test test/size-routing.test.js`, then the suites in `Consumers`; full `npm test` in the evidence re-run |

## T1 — Reference file and local-only rule

- **Status:** [x]
- **Size:** M · **Depends on:** none · **Covers:** FR-1 to FR-7, NFR-1, NFR-2 · **Design:** section 2, DD-1 to DD-8
- **Scope:** create `references/size-routing.md` with every rule, table and limit of FR-1 to FR-7; add its row to `software-architect/SKILL.md`; name local-only apps in the `no` rule of `pre-deploy-gate.md`; raise `SKILL_FILE_EXPECTED` by 1; start `test/size-routing.test.js`.
- **Falsifier:** remove criterion L5 from the Reference; its test goes red.
- **Red run:** predicted — greenfield artifact (observed in T1)
- **Disqualifier:** a test that searches the whole file instead of the named section.
- **Consumers:** `test/install-cursor.test.js`, `test/pre-deploy-gate.test.js`, `test/stack-detection.test.js`
- **Review:** full — it is the single source every command reads
- **Skills:** `cognitive-doc-design`
- **Done when:** each FR sentence and table row has its counterpart in the Reference, and the red run is quoted.

## T2 — Routing in quick and propose

- **Status:** [x]
- **Size:** S · **Depends on:** T1 · **Covers:** FR-1 (1a to 1e), FR-6 (6b), NFR-1 · **Design:** section 2
- **Scope:** `/akili-quick` *Automatic Escalation* (logic and bug bullets); `/akili-propose` Step 1 *Route by size*, both Bug Track lines that send logic to Lite, and *Next Step*. The quick gate criteria do not change.
- **Falsifier:** restore the old bug bullet in quick; its test goes red.
- **Red run:** predicted — greenfield artifact (observed in T2)
- **Disqualifier:** a pointer that restates a limit from the Reference counts as a failure, not as coverage.
- **Consumers:** `test/command-contracts.test.js`, `test/streamline-gates-reviews.test.js`, `test/video-production.test.js`, `test/modern-web-guidance.test.js`
- **Review:** checklist — two short pointer edits
- **Skills:** `cognitive-doc-design`
- **Done when:** no sentence in either file sends work to Lite without the route table.

## T3 — LITE in specify, execute and test

- **Status:** [x]
- **Size:** M · **Depends on:** T1 · **Covers:** FR-3, FR-4, FR-5, FR-6 (6a), FR-7 · **Design:** section 2, DD-3 to DD-8
- **Tests:** in `test/size-routing-profile.test.js`, because T2 runs at the same time in `test/size-routing.test.js`.
- **Scope:** the edit sites that design section 2 lists for `akili-specify.md`, `akili-execute.md` and `akili-test.md`. Sentences that tests pin stay word for word.
- **Falsifier:** restore "or `Lite` depth) simply skips this check" in execute; its test goes red.
- **Red run:** predicted — greenfield artifact (observed in T3)
- **Disqualifier:** a presence check does not prove that an agent follows the text; the routing walk in `/akili-test` covers that.
- **Consumers:** `test/command-contracts.test.js`, `test/streamline-gates-reviews.test.js`, `test/pre-deploy-gate.test.js`, `test/tasks-gate.test.js`
- **Review:** full — it changes gates
- **Skills:** `cognitive-doc-design`
- **Done when:** the Reviewer finds no surviving sentence in the three files that contradicts the LITE profile.

## T4 — Guides, docs and the performance CHANGELOG draft

- **Status:** [x]
- **Size:** M · **Depends on:** T2, T3 · **Covers:** FR-1, NFR-2, NFR-4, NFR-5 · **Design:** section 2, DD-9
- **Scope:** `AGENTS.md`, the docs pages in design section 2, `README.md`, and `CHANGELOG.md` *Unreleased*. The CHANGELOG entry presents the change as a performance change: the NFR-4 baseline, the targets, and `[TBD % after post-fix benchmark rerun]` per measured metric, plus the span and mode notes. A test fails when a released version section holds the placeholder.
- **Falsifier:** move the placeholder into the 2.53.0 section of a scratch copy; the guard goes red.
- **Red run:** predicted — greenfield artifact (observed in T4)
- **Disqualifier:** a target written as a result is a failure.
- **Consumers:** `test/docs-overview.test.js`, `test/docs-overview-contract.test.js`, `test/branching-flow.test.js`
- **Review:** checklist — prose with one guard
- **Skills:** `cognitive-doc-design`
- **Done when:** every NFR-4 figure matches the requirements, and no text says the full loop became faster.

## T5 — LITE for live software

- **Status:** [x]
- **Size:** M · **Depends on:** T3 · **Covers:** FR-2 (L7, unclear deployment, 2c to 2h), FR-5 (verdict table), FR-8 (8a to 8h), NFR-1, NFR-3 · **Design:** section 6, DD-10 to DD-14
- **Scope:** the four rules files in design section 6 and their tests. New tests go in `test/size-routing-live.test.js`. The assertions on verdict rows 1 and 2 in `test/size-routing-contract-gaps.test.js` follow the amended FR-5; no other existing assertion is loosened.
- **Falsifier:** in a scratch copy, remove the rule that a Reviewer judges the control rows, and the rule that BLOCKED is `FAIL`; each goes red.
- **Red run:** predicted — greenfield artifact
- **Disqualifier:** a control, an evidence rule or a verdict row copied out of `pre-deploy-gate.md` counts as a failure.
- **Consumers:** `test/size-routing*.test.js`, `test/pre-deploy-gate.test.js`, `test/command-contracts.test.js`, `test/streamline-gates-reviews.test.js`, `test/tasks-gate.test.js`, `test/flow-data.test.js`
- **Review:** full — it moves a security gate
- **Skills:** `cognitive-doc-design`
- **Done when:** no path lets a LITE spec with `Deployed Surface: yes` close, archive or open traffic without the 15 controls judged by someone other than the Implementer.

## T6 — Docs and CHANGELOG for live software

- **Status:** [x]
- **Size:** S · **Depends on:** T5 · **Covers:** FR-8, NFR-1, NFR-2 · **Design:** section 6
- **Scope:** `AGENTS.md`, `docs/flow.md`, `docs/overview.md`, the `docs/commands/` and `docs/skills/` pages that describe LITE or the pre-deploy gate, and `CHANGELOG.md` *Unreleased*.
- **Falsifier:** in a scratch copy, make the docs say LITE skips the pre-deploy gate; a test goes red.
- **Red run:** predicted — greenfield artifact
- **Disqualifier:** a sentence that is true only for `Deployed Surface: no` and does not say so.
- **Consumers:** `test/docs-overview.test.js`, `test/docs-overview-contract.test.js`, `test/branching-flow.test.js`, `test/size-routing-docs.test.js`
- **Review:** checklist — prose with one guard
- **Skills:** `cognitive-doc-design`
- **Done when:** a reader learns that LITE covers live software, what still sends it to the full loop, and that the security and monitoring controls stay.
