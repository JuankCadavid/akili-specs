# Design — Size routing and a real LITE profile

**One reference file holds every rule. Five commands gain short pointers to it, placed where each already decides, and the pre-deploy gate names local-only apps. The panel, `/akili-resume` and `/akili-archive` need no edit, because LITE keeps today's file names.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Requirements | `requirements.md`, FR-1..FR-8, NFR-1..NFR-5 |
| Verified at | `8d74473` |
| Design gate | See `judgment.md` |
| Reopened | 2026-12-27 at `a68b0c7`, for FR-8 and the unclear-deployment rule: section 6 |

## 2. Shape

| File | Change | Serves |
|---|---|---|
| `.claude/skills/software-architect/references/size-routing.md` | New. Sections: *Routes*, *LITE gate*, *LITE profile* (documents, execution, close), *Escalation*, *Compatibility* | FR-1..FR-7 |
| `.claude/skills/software-architect/SKILL.md` | One row in the read table | NFR-1 |
| `.claude/commands/akili-quick.md` | *Automatic Escalation*: the logic bullet and the bug bullet point at the route table | FR-1, FR-6 |
| `.claude/commands/akili-propose.md` | Step 1: a *Route by size* paragraph after the type table. The two Bug Track lines that send logic to Lite (*Fix strategy* bullet and *Fix Strategy* template) point at the route table. *Next Step*: the LITE ending | FR-1, FR-2 |
| `.claude/commands/akili-specify.md` | A *LITE Profile* mode section beside Bug and Video Mode; the depth table's Lite row; both judgment-day sentences (*Approval Mode* and Step 2.5); one line at each of the three phase menus; one checklist line | FR-3, FR-6 |
| `.claude/commands/akili-execute.md` | A *LITE Profile* section before *Behavior*; the two "`.agents/` is missing" lines; the *Budget Tripwire* sentence that skips `Lite`; Step 5 | FR-4, FR-5, FR-6 |
| `.claude/commands/akili-test.md` | The lines that require `.agents/tester.md` accept the installed template for a spec with a `Profile` row | FR-4 |
| `.claude/skills/software-architect/references/pre-deploy-gate.md` | The `no` rule names local-only apps | FR-2 |
| `AGENTS.md` | *Trivial Fast-Track* names LITE; one *Size routing* bullet | FR-1 |
| Docs: `docs/flow.md`, `docs/overview.md`, `docs/commands/{README,akili-quick,akili-propose,akili-specify,akili-execute}.md`, `docs/skills/software-architect.md`, `README.md`, `CHANGELOG.md` | Describe the routes and LITE; correct sentences that say quick is the only light path | FR-1, NFR-2, NFR-5 |
| `test/size-routing.test.js` | New contract tests | all |
| `test/install-cursor.test.js` | `SKILL_FILE_EXPECTED` plus 1 | NFR-3 |

## 3. Decisions

| ID | Decision | Why | Rejected |
|---|---|---|---|
| DD-1 | The rules live in a `software-architect` reference, read by path | `pre-deploy-gate.md` and `stack-detection.md` already work this way on every host, with no skill activation | Rules in `/akili-propose`: the other commands cannot read a command file by a known path on every host |
| DD-2 | The quick gate does not change | Its benchmark result came from an override, and it has no review to catch an edge defect | Raising its line limit |
| DD-3 | LITE saves by doing fewer things: one or two tasks, one approval, no judgment-day, and no separate test and validate runs | Execution was 66% of tokens, over 6 tasks and 10 review rounds; validate was 13% | Only shortening documents |
| DD-4 | The Reviewer, the evidence re-run and the hard stops stay | They are what separates LITE from quick | Leader writes the code inline |
| DD-5 | LITE still writes `test-report.md` and `validation-report.md` | The panel, `/akili-resume` and `/akili-archive` read them, so none needs an edit | One combined file |
| DD-6 | A fixed edge sweep written as scenarios | The Reviewer gates on scenarios, so no persona changes. It covers the class quick missed | A new Reviewer lens |
| DD-7 | Leaving LITE during execution is a Pivot | The Pivot Protocol is already a hard stop, so the closed list stays as it is | A new hard stop |
| DD-8 | Author ≠ tester is not kept as a separate role in LITE: the Implementer writes the tests, and the Reviewer checks the test behind each scenario | A Tester spawn would bring back a phase. This is a real reduction in independence and the docs say so | Always spawn a Tester |
| DD-9 | The release guard is a test on released CHANGELOG sections | The placeholder must live in *Unreleased* until the rerun, and a release moves that text into a version section | A manual reminder |

**Reversion challenge (DD-3, DD-8): what does removing these break?** Judgment-day guards design premises: L8 admits no open architecture decision, so little is left to judge. A separate Tester guards against tests that agree with their author; the Reviewer's per-scenario test check covers part of that, not all. Accepted for the size and risk L1–L7 allow.

## 4. Premise Ledger

10 rows here and 4 in section 6. 0 `UNVERIFIED`.

Blast radius: triggered, because the design changes rules that other commands read. Consumers are P-2, P-3, P-7 and P-10.

| # | Class | Premise | Citation as run | Impact | If false | Verified at | Settled by |
|---|---|---|---|---|---|---|---|
| P-1 | behavior | The quick gate refuses logic and work over about 20 lines | `.claude/commands/akili-quick.md:39-44` | High | DD-2 | `8d74473` | cited |
| P-2 | behavior | The panel derives test and validate from the two report files | `.claude/skills/akili-panel/hooks/flow.mjs:379-380` | High | DD-5 | `8d74473` | cited |
| P-3 | behavior | `/akili-archive` accepts a spec whose two reports exist and hold no FAIL | `.claude/commands/akili-archive.md`, Step 1 | High | DD-5 | `8d74473` | cited |
| P-4 | behavior | The tasks hook needs `PASS` in `execution.md` before a new `[x]` | `.claude/commands/akili-constitution.md`, Step 8F script, `grep -q "PASS"` | Med | FR-4: the Reviewer `PASS` supplies it | `8d74473` | cited |
| P-5 | behavior | Two lines in `/akili-execute` stop when `.agents/` is missing | `.claude/commands/akili-execute.md:53` and `:447` | High | FR-4 edit sites | `8d74473` | cited |
| P-6 | data-env | Every target, Grok Bot included, gets the personas in `templates/` under its AKILI resource root | `bin/akili.js:162-233` (resource roots), `:2229-2232` (templates) | High | FR-4 fallback | `8d74473` | cited |
| P-8 | behavior | The tripwire skips `Lite` specs today | `grep -n "simply skips this check" .claude/commands/akili-execute.md` → 1 hit, line 303 | High | FR-4, FR-6 size stop | `8d74473` | cited |
| P-9 | behavior | The pre-deploy `no` rule names only a local-only CLI | `.claude/skills/software-architect/references/pre-deploy-gate.md:10` | High | FR-2 L7 | `8d74473` | cited |
| P-10 | consumer | Tests pin the *Approval Mode* paragraphs of specify and execute | `test/command-contracts.test.js:117-123`, `:335-343`; `test/streamline-gates-reviews.test.js:375-396` | Med | T3 `Consumers` | `8d74473` | cited |
| P-7 | consumer | One test pins the shipped skill file count | `grep -n "SKILL_FILE_EXPECTED =" test/install-cursor.test.js` → 1 hit, line 269 | Low | T1 scope | `8d74473` | cited |

## 5. Budget

| Row | Estimate |
|---|---|
| Tasks | 4 |
| Authored lines | 190 |
| Review rounds | 8 |
| Test lines | 250 |
| Prose lines | 90 |
| Copied lines | 0 |

## 6. Reopened Design: Live Software

| File | Change | Serves |
|---|---|---|
| `references/size-routing.md` | L7 row; unclear-deployment rule; one *Live software* section with the FR-8 rules; two conditions in the LITE verdict table | FR-2, FR-8 |
| `references/pre-deploy-gate.md` | *Verdict* and *Release step* also name the LITE close of `/akili-execute`; nothing else changes | FR-8, NFR-3 |
| `.claude/commands/akili-specify.md` | *Deployed Surface Mode* item 1 (unclear under `pre-approved`, with or without a proposal) and item 4 (release after the LITE close); *LITE Profile*: the mechanism check before approval | FR-2, FR-8 |
| `.claude/commands/akili-execute.md` | *LITE Profile*: read *Live software*; the gate checks run before every Reviewer of the last task | FR-8 |
| Docs, `AGENTS.md`, `CHANGELOG.md` | Where they describe LITE, its gate or the pre-deploy gate | FR-8 |
| `test/size-routing-live.test.js`, `test/size-routing-docs.test.js`, `test/size-routing-contract-gaps.test.js` | New contract tests; in the last file, the assertions on verdict rows 1 and 2 follow the amended FR-5 | FR-2, FR-8 |

| ID | Decision | Why | Rejected |
|---|---|---|---|
| DD-10 | LITE covers changes to live software, not new exposure | Confirmed by JC, 2026-12-27. New exposure is what the perimeter controls exist for, and it leaves architecture decisions open (L8) | Any deployed change, first deployments included |
| DD-11 | The Reviewer judges the 15 controls inside the last attempt; the Leader runs the checks | It keeps author ≠ auditor without another phase. A failed control gets the normal rework loop, before `[x]` | `/akili-test` and `/akili-validate` owed for every live change: that is most of the full loop again. The Implementer proving its own controls |
| DD-12 | Gate BLOCKED is a LITE `FAIL`, not `WARN` | `/akili-archive` accepts a gate only at PASS or WARN | A `WARN` that archive would then refuse |
| DD-13 | Unclear deployment is recorded as plain `yes`, with the assumption in another row | Readers treat an unrecognized row value as a defect | `yes — assumed` in the row |
| DD-14 | A control mechanism the live app lacks sends the change to the Standard flow | Adding it is a change to the app's protection, which needs its own design and review. JC chose this with DD-10 | Letting LITE add alerts or throttling on the side |

**Reversion challenge (DD-11): what does removing the separate Tester and Auditor from the gate break?** `/akili-test` gives a Tester who is not the Leader, and `/akili-validate` a second reading. LITE keeps one independent judge. Accepted because L4 excludes sign-in, permissions, secrets, payments and personal data, L7 excludes new exposure, and traffic still waits for `CLEARED`.

Added premises (14 rows in total, 0 `UNVERIFIED`):

| # | Class | Premise | Citation as run | Impact | If false | Verified at | Settled by |
|---|---|---|---|---|---|---|---|
| P-11 | behavior | `/akili-archive` accepts the gate when `validation-report.md` says PASS or WARN, and names no required author | `.claude/commands/akili-archive.md:97` | High | DD-11, DD-12 | `a68b0c7` | cited |
| P-12 | behavior | `pre-deploy-gate.md` names `/akili-validate` alone for the verdict and the release step | same file, *Verdict* first line and *Release step* | High | edit site | `a68b0c7` | cited |
| P-13 | behavior | *Deployed Surface Mode* item 1 asks one question in every approval mode | `.claude/commands/akili-specify.md:109` | High | FR-2 edit site | `a68b0c7` | cited |
| P-14 | data-env | The benchmark prompt binds to `127.0.0.1` and keeps work in the local repository | `~/Development/akili-bench/PROMPT.md`, items 1 and 5 | High | 2e, NFR-4 rerun | `a68b0c7` | cited |

Budget of the reopened work, counted from `a68b0c7`:

| Row | Estimate |
|---|---|
| Tasks | 2 |
| Authored lines | 60 |
| Review rounds | 4 |
| Test lines | 140 |
| Prose lines | 30 |
| Copied lines | 0 |
