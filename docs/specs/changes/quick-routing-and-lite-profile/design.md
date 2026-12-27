# Design — Size routing and a real LITE profile

**One reference file holds every rule. Four commands gain short pointers to it, placed where each command already decides. Nothing else in the harness changes, because LITE keeps today's file names.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/quick-routing-and-lite-profile` |
| Requirements | `requirements.md`, FR-1..FR-7, NFR-1..NFR-3 |
| Verified at | `8d74473` |
| Design gate | See `judgment.md` |

## 2. Shape

| File | Change | Serves |
|---|---|---|
| `.claude/skills/software-architect/references/size-routing.md` | New. Sections: *Routes*, *LITE gate*, *LITE profile* (documents, execution, close), *Escalation*, *Compatibility* | FR-1..FR-7 |
| `.claude/skills/software-architect/SKILL.md` | One row in the read table | NFR-1 |
| `.claude/commands/akili-quick.md` | *Automatic Escalation*: the first bullet names LITE and the Reference | FR-6 |
| `.claude/commands/akili-propose.md` | Step 1: a *Route by size* paragraph after the type table. *Next Step*: the LITE ending | FR-1, FR-2 |
| `.claude/commands/akili-specify.md` | A *LITE Profile* mode section beside Bug and Video Mode; the depth table's Lite row; the judgment-day sentence in *Approval Mode*; one line at each of the three phase menus; one checklist line | FR-3, FR-6 |
| `.claude/commands/akili-execute.md` | A *LITE Profile* section before *Behavior*; the two "`.agents/` is missing" lines; Step 5 | FR-4, FR-5, FR-6 |
| `AGENTS.md` | *Trivial Fast-Track* names LITE; one *Size routing* bullet | FR-1 |
| Docs: `docs/flow.md`, `docs/overview.md`, `docs/commands/{README,akili-quick,akili-propose,akili-specify,akili-execute}.md`, `docs/skills/software-architect.md`, `README.md`, `CHANGELOG.md` | Describe the routes and LITE; correct sentences that say quick is the only light path | FR-1, NFR-2 |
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

**Reversion challenge (DD-3, DD-8): what does removing these break?** Judgment-day guards design premises: L8 admits no open architecture decision, so little is left to judge. A separate Tester guards against tests that agree with their author; the Reviewer's per-scenario test check covers part of that, not all. Accepted for the size and risk L1–L7 allow.

## 4. Premise Ledger

7 rows. 0 `UNVERIFIED`.

| # | Class | Premise | Citation as run | Impact | If false |
|---|---|---|---|---|---|
| P-1 | behavior | The quick gate refuses logic and work over about 20 lines | `.claude/commands/akili-quick.md:39-44` | High | DD-2 |
| P-2 | behavior | The panel derives test and validate from the two report files | `.claude/skills/akili-panel/hooks/flow.mjs:379-380` | High | DD-5 |
| P-3 | behavior | `/akili-archive` accepts a spec whose two reports exist and hold no FAIL | `.claude/commands/akili-archive.md`, Step 1 | High | DD-5 |
| P-4 | behavior | The tasks hook needs `PASS` in `execution.md` before a new `[x]` | `.claude/commands/akili-constitution.md`, Step 8F script, `grep -q "PASS"` | Med | FR-4: the Reviewer `PASS` supplies it |
| P-5 | behavior | Two lines in `/akili-execute` stop when `.agents/` is missing | `.claude/commands/akili-execute.md:53` and `:447` | High | FR-4 edit sites |
| P-6 | data-env | Every host installs the personas under an `akili/templates/` folder | `.claude/commands/akili-constitution.md:444-451` | High | FR-4 fallback |
| P-7 | consumer | One test pins the shipped skill file count | `grep -n "SKILL_FILE_EXPECTED =" test/install-cursor.test.js` → 1 hit, line 269 | Low | T1 scope |

## 5. Budget

| Row | Estimate |
|---|---|
| Tasks | 4 |
| Authored lines | 170 |
| Review rounds | 8 |
| Test lines | 220 |
| Prose lines | 90 |
| Copied lines | 0 |
