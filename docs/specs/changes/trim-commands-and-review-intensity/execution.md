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
