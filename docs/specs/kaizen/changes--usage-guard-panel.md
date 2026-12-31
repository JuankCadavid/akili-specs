# Kaizen Entry — changes/usage-guard-panel

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/usage-guard-panel` |
| Date | 2026-12-19 |
| Branch | `JuankCadavid/usage-guard-panel` (spec branch; the `Integration Branch: dev` pin is set, so items await the apply phase on `dev`) |
| Archive Run | 1 |
| Approval Mode | gated |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 5 of 5, plus 4 T3 amendments | tasks.md |
| Reviewer FAIL rework attempts | 4 (T3 ×1, T4 ×1, T5 ×2); Amendment 3 was also reworked once, for JC's drop-order decision (not a Reviewer FAIL) | execution.md task entries |
| Checkpoints | 2 (T3 attempt 1, `calls` ×2) | execution.md — T3 attempt 1 |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 2 (`## Pivot Record: T5` → Amendment 2; `## Pivot Record: T3 Amendment 4`); Amendments 1 and 3 also JC-approved design changes | execution.md |
| Budget raises | 5 (~650 → ~900 → ~960 → ~1,050 / 10 rounds → ~1,200 / 12 rounds → round 13 plus test/validate margin) | tasks.md Budget row |
| Budget actuals | 1,211 LOC; 13 review rounds | execution.md — *Final totals* |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day | `APPROVED` after round 1; R-1 … R-6 fixed | judgment.md |
| Validation FAIL / WARN | 1 / 5 at first run (F-1 … F-6); 0 / 0 at re-validation | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 (no task skip-eligible) | tasks.md checklist |
| Escaped defects (§3) | 0 against skipped tasks. After a Reviewer PASS: F-1 (CHANGELOG) and F-2 (README), both T4 outputs gone stale after the pivots | validation-report.md F-1, F-2 |
| Implementer spawns past the 60-call bound | 4 (69, 62, 40+25 within, 130), personas reported current by `doctor --agents` | execution.md spawn lines; T3 Amendment 4 ADVISORY (5) |
| Drift attributable | none recorded | no newer `drift-*.md` |

## Lessons

- **KZ-changes--usage-guard-panel-1 — A pivot that changes shipped behaviour reopens every closed task whose output describes that behaviour, not only the code task.** (Methodology, Medium)
  - Root cause: the T5 pivot and Amendments 2–4 reopened T3 (code) each time, and each amendment's scope named `docs/plugins/akili-panel.md`. None reopened T4, whose outputs (`CHANGELOG.md:14`, the plugin `README.md`) still described two `week`/`5h` rows. The Pivot Protocol's amend step lists spec documents, not the summaries an earlier task already shipped. So the stale CHANGELOG passed every later Reviewer and surfaced only as validation F-1 (FAIL) and F-2 (WARN). The amendment 2 note even claimed «The plugin `README.md` is unchanged», which was false.
  - Evidence: execution.md — *Pivot Record: T5* (*Revised direction*: spec files amended, no T4 output listed); *T3 amendment 2* files-changed line; validation-report.md F-1 («No pivot record lists `CHANGELOG.md`, so the entry was never updated after Amendments 2–4»), F-2.
  - Standardization: → P1 (upstream)

## Noted, not a lesson

- **KZ-002 recurred.** F-1 (CHANGELOG two-row text), F-3 («50 when a window reads `100%`»: it needs both windows) and F-6 (stale Premise Ledger rows and LOC total) were each caught by quote-checking at validation → P2 (digest-update).
- **KZ-changes--akili-panel-polish-1 recurred, and the gate held.** T5's checklist Reviewer failed twice: items 7 and 8 rested on an agent-run session without JC's acceptance, and item 2 on a relay paraphrase. Both stopped `[x]` until JC's verbatim verdicts came. That cost 2 review rounds and tripped the round budget (round 13) → P3 (digest-update).
- **KZ-changes--persona-upgrade-1's fix is not enough on its own.** `doctor --agents --fix` reported no outdated persona, but Implementer spawns still ran to 69, 62 and 130 host-counted calls against the 60-call bound, with no checkpoint report on the 130 → P4 (digest-update).
- The test code ran well over the plan (the usage test file alone is 612 lines), which feeds KZ-bugfix--init-ctrlc-abort-2. The budget raises came mostly from the pivots, so no separate item.
- The plugin kit regenerates an untracked `.claude/skills/akili-panel/tsconfig.json` beside `.claude-plugin/types/`; `.gitignore:12` covers only `types/`. One occurrence (validation F-4). Feeds the recurrence check for "kit-generated files are gitignored with the folder they extend".
- Orca's Claude Code button loaded the older 1.1.4 copy from `~/.claude/skills`, which showed the old row at a T5 re-check. An environment fact; live checks use `--plugin-dir`.
- Process: read-only Bash `grep`/`ls` by the Leader (also in this archive run), Reviewers and Implementers against JC's Read-only instruction, each disclosed. Friction from an inspection allowlist without a Grep tool in the session.
- Factual sweep of root `AGENTS.md`/`CLAUDE.md`: no claim falsified ("today `akili-panel`, a Claude Code side pane" still holds). No `## Constitution Impact` notes, so no guide-sync item and no TRD/ADR item.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-execute` *Error Handling & Pivot Protocol*, revised-direction step: "List every closed task whose output describes the behaviour the pivot changes (CHANGELOG entry, README, user docs) and reopen it with the amendment, or quote-check the named lines in the same pass. A pivot record that amends only spec documents leaves shipped summaries stale until validation." |
| Severity | Medium |
| Status | superseded (2026-12-26: already delivered by changes/streamline-gates-reviews — `.claude/commands/akili-execute.md:455`, *Closed work made stale*: "Each listed task is reopened, or its named lines are added to the scope and Done criteria of the task that implements the change. An amendment that updates only spec documents does not close while a listed line is still stale.") |

### P2

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add `changes/usage-guard-panel` as a source. Recurrence note: "recurred (changes/usage-guard-panel: the CHANGELOG still described two rows after three layout amendments, validation F-1 FAIL; a width figure true only when both windows read 100%, F-3; Premise Ledger rows and the LOC total left stale, F-6)". Severity stays High. |
| Severity | High |
| Status | applied (2026-12-30) |

### P3

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--akili-panel-polish-1 |
| Edit | Add `changes/usage-guard-panel` as a source. Recurrence note: "recurred (changes/usage-guard-panel: the T5 checklist Reviewer failed twice. Items 7 and 8 came from a session an agent ran for the human, and item 2 from a relay's paraphrase. Neither is a verdict until the human's own words accept it. After a pivot, every re-checked item needs a fresh verbatim verdict; ask for each by number in the same pause)". Severity stays Medium. |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-changes--persona-upgrade-1 |
| Edit | Add `changes/usage-guard-panel` as a source. Recurrence note: "recurred with current personas (changes/usage-guard-panel: `doctor --agents --fix` clean, fallback sub-prompts. Implementer spawns still ran to 69, 62 and 130 host-counted calls against the 60-call bound, and the 130 sent no checkpoint report. A current persona does not enforce the bound; the Leader's host count is the only reliable signal)". Severity stays Medium. |
| Severity | Medium |
| Status | applied (2026-12-30) |
