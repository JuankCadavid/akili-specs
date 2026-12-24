# Execution: Model Routing Rebaseline, December 2026

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Base | `6fa086b`; baseline suite 3146 tests, 3146 pass |
| Budget | 7 tasks · ~400 authored lines · 13 review rounds |
| Models | Leader `opus` (session); Implementer `opus`; Reviewer `sonnet`. No Step 8E wrappers in this worktree, so each worker loads its persona from `.agents/`. Author ≠ auditor holds |
| Personas | `doctor --agents --fix --allow-branch` run 2026-12-23; result "No persona drift blocking CI" |
| Suite runner | The full suite runs as four parallel parts; its 3146 test names equal those of plain `npm test` |

## 2. Task Execution History

### T1 — Fence digest and legacy fallback: PASS (2026-12-23)

- **Attempts:** 1. **Files changed:** `bin/routing.js`, `bin/akili.js`, `.gitattributes`, `.claude/templates/legacy/` (2 copies), `test/fixtures/routing-legacy-2.50/` (4 files), `test/routing.test.js`, `test/routing-io.test.js`.
- **Red before code:** FR-1 regression: expected `'replaced'`, actual `'refused (hand-edited fence; --force to regenerate)'`. FR-2 upgrade, both fixtures: the same. Refused legacy run: expected `'skipped (fence refused)'` ×5, actual `'created'` ×3 and others.
- **Falsifiers (scratch copies):** digest ignored → 4 fail. Legacy rendering dropped → 6 fail. Trailing newlines trimmed before hashing → 1 fail (blank-line test: expected `refused …`, actual `replaced`).
- **Evidence re-run (Leader, inline):** `VERIFIED`. Full suite 3166 tests, 3166 pass, 0 fail (3146 + 20). Both legacy files byte-identical to `6fa086b`; `pack:dry-run` lists 2; `install --tool all --dry-run` lists 0; `git diff --check` clean.
- **Reviewer (`sonnet`):** PASS. Every FR-1 and FR-2 clause in scope mapped to code and to a test; the `claude` fixture reproduced with the real old CLI.
- **ADVISORY:** (risk) a package ≤ 2.50.0 run on a newer answers file drops the digest and rewrites the fence. (reliability) no test guards NFR-4. (readability) the dial text exists twice until T3.
- **spawns:** implementer, not reported by host, ended complete; reviewer, not reported by host, ended complete.
- **Requirements covered:** FR-1; FR-2 except its placeholder clause; NFR-1, NFR-2, NFR-4.
- **Decisions made:** spec edit, `design.md` §5.1 and `requirements.md` FR-2: `--force` is offered only for a hand edit, because it does not repair a malformed fence.
- **Budget note:** 1 of 7 tasks, 1 of 13 rounds, ~82 authored lines of ~400.
- **Gate:** `auto-approved (pre-approved mode)`.

### T2 — Upgrade safety: held host, Reviewer check, stale pass: PASS (2026-12-23)

- **Attempts:** 1. **Files changed:** `bin/routing.js`, `test/routing.test.js`, `test/routing-io.test.js`, `test/fixtures/routing-next-hosts.json` (new).
- **Red before code:** held Antigravity T1: expected `gemini-4-argon-high`, actual `<CONFIRM SLUG>`; Codex: expected `gpt-5.6-terra`, actual `<CONFIRM SLUG>`; OpenCode T1: expected `deepseek-v4-pro`, actual `glm-5.3`. FR-12: expected `skipped (author ≠ auditor unsatisfiable)`, actual `created`. Wizard, Enter throughout: expected 15 questions, actual 16. The printed-command and CLI tests were written with the code, so only the falsifiers prove them.
- **Falsifiers (scratch copies):** 12 mutations, all red, the hold removed once per host (7, 7 and 9 fail), planned Implementer only (2), user ids reported (3), retired ids unchecked (2), user entries dropped (3), reason unquoted (3).
- **Evidence re-run (Leader, inline):** `VERIFIED`. Full suite 3182 tests, 3182 pass, 0 fail (3166 + 16); `git diff --check` clean.
- **Reviewer (`sonnet`):** PASS. The printed command moved a held Codex host with a quoted, multi-symbol pin reason in a real shell.
- **ADVISORY:** (reliability) the printed command has no `--hosts`, so it fails after a run that chose an unrecorded host and wrote nothing. (resilience) single-quoted reasons are POSIX only. (risk) two author = auditor cases are outside FR-12: a kept Implementer with no `model:` line, and a kept Reviewer equal to a newly written Implementer.
- **Issues encountered:** an answers file with no digest and an incomplete mapping throws while the fence is re-rendered. It predates this spec and is a follow-up.
- **spawns:** implementer, not reported by host, ended complete; reviewer, not reported by host, ended complete.
- **Requirements covered:** FR-10, FR-11, FR-12, FR-2 placeholder clause.
- **Decisions made:** `--antigravity-tools` and `--opencode-agent-dir` on a held host are also reported as not applied.
- **Budget note:** 2 of 7 tasks, 2 of 13 rounds, ~165 authored lines of ~400.
- **Gate:** `auto-approved (pre-approved mode)`.

### T3 — Registry, table, template, dial map: PASS (2026-12-23)

- **Attempts:** 2.
- **Files changed:** `.claude/templates/model-registry.json`, `.claude/templates/model-routing.section.md`, `bin/routing.js`, `docs/model-routing.md` (table and pin paragraph), `test/routing.test.js`, `test/routing-io.test.js`, `test/registry-drift.test.js`; `test/fixtures/routing-next-hosts.json` removed (created by T2, no users left).
- **Red run:** the final tests over HEAD's registry, template, `routing.js` and doc: 153 pass, 49 fail, 48 of them assertions (for example FR-3 date: expected `2026-12-23`, actual `2026-09`; FR-4 Free/Plus: expected `gemini-helium-high`, actual `<CONFIRM SLUG>`; FR-2 real CLI: expected `replaced`, actual `unchanged`). The 49th was a TypeError in an existing test with new ids, not counted as a red. The relaxed drift guard was not seen red by the Implementer; the Reviewer saw it.
- **Falsifiers (scratch copies):** one id changed in the JSON only, drift red (`gpt-6.1-tera`); Hydrogen `wrapperModel: "pro"`, Free/Plus red (`unsatisfiable`, expected `ok`); Carbon `xhigh` added, dial red (Carbon joins the list); `LEGACY_DIAL_MAP` not passed, 18 red.
- **Evidence re-run (Leader, inline), attempts 1 and 2:** `VERIFIED`. 3192 tests, 3192 pass, 0 fail both times; `git diff --check` clean. A separate id check found all 12 Antigravity, 6 Cursor and 8 OpenCode ids in the rosters captured 2026-12-23, with matching Antigravity labels. The four Codex ids rest on the vendor page only (P-7): `codex` is not installed here.
- **Reviewer (`sonnet`), attempt 1:** FAIL, one issue. The pin paragraph said the Plus plan has only Grok and Composer models and credited two sources that do not say it; the ledger had no row for it. The claim is true: <https://docs.grok.com/build/agents-window/models-and-pricing>. **Attempt 2:** PASS, issue closed, nothing new.
- **Decisions made:** two spec edits, no change to a requirement. Design §5.2 *Notes*: a note must be true for any packaged primary, so the OpenCode allowances left the registry notes and the Cursor T3 note was reworded; found by the Implementer (an OpenCode roster without GLM showed `$200/mo` beside a $15 model) and fixed inside attempt 1. Design §13: row P-16 added, then its *If false* cell reworded after the Reviewer's advisory.
- **ADVISORY / residual:** the Claude T4 note `(long context)` reads oddly on a haiku-only roster; it predates this spec and the Claude column is unchanged by design.
- **spawns:** implementer, not reported by host, ended complete (two passes, then attempt 2 by message); reviewer, not reported by host, ended fail, then complete.
- **Requirements covered:** FR-3 to FR-7, FR-11 on the real registry, FR-2 *Routed by v2.50.0*.
- **Budget note:** 3 of 7 tasks, 4 of 13 rounds, ~270 authored lines of ~400.
- **Gate:** `auto-approved (pre-approved mode)`.

### T4 — `docs/model-routing.md` prose: PASS (2026-12-23)

- **Attempts:** 2. **Files changed:** `docs/model-routing.md` only (+207 / -258); the registry table and the Pins paragraph are identical to T3's.
- **Falsifier:** `gemini-helium-medium` changed to `gemini-3.8-flash-medium` in a scratch copy: the sweep lists that one line.
- **Evidence re-run (Leader, inline), attempts 1 and 2:** `VERIFIED`. 3192 tests, 3192 pass, 0 fail both times; the three consumer test files 39/39; `git diff --check` clean. A second sweep with the Leader's own patterns: every remaining old name is dated history, the Argon paragraph, the current `fable` text, or a true statement about hand edits.
- **Reviewer (`sonnet`), attempt 1:** FAIL, four issues. (1) "An upgrade never changes your models on its own" is false: a plain re-run derives the tiers of a host with no retired models again, and OpenCode T1 and T3 moved from `deepseek-v4-pro` to `glm-5.3`. (2) `--hosts codex` drops the other recorded hosts. (3) The 64,000 `max_tokens` quote is about compaction summaries. (4) "previous (4.8) generation" is stale. **Attempt 2:** PASS, all closed; (2) executed on the claude fixture.
- **Issues encountered:** issue 3 was the Leader's error: the brief carried the quote without its context. The page was read again and gives 128,000 for agentic coding.
- **Decisions made:** the refusal-classifier sentence gained its source (Opus 5.6 guide). "`opus` carries the tightest plan rate limits" predates this spec, has no source here, and is unchanged. The effort curve is labelled "recorded here on 2026-07-24", the date of the commit that added it. Mythos 5 and `gpt-5.3-codex-spark` were removed as unsourced.
- **ADVISORY:** the Kimi bullet picks "the stronger model" beside "no benchmark score enters it" (DD-8's own reason). A pick that moves between two ids with the same `pro` or `flash` value reports no drift. The runbook's `--models <host>=<id>@T<n>` replaces the host's whole roster (predates this spec).
- **spawns:** implementer, not reported by host, ended complete; reviewer, not reported by host, ended fail, then complete.
- **Requirements covered:** FR-8 for this file.
- **Budget note:** 4 of 7 tasks, 6 of 13 rounds, ~262 authored lines of ~400. Prose is reported only (design §12): ~207 lines of ~300. T3's note counted some prose as authored; this figure is measured from the diff.
- **Gate:** `auto-approved (pre-approved mode)`.

### T5 — `/akili-constitution` Steps 8C and 8E: PASS (2026-12-23)

- **Attempts:** 2. **Files changed:** `.claude/commands/akili-constitution.md` (+125 / -94: Steps 8C and 8E, the Step 9 lines and one checklist line that repeated them); `docs/model-routing.md` (+4 / -3, see *Decisions*).
- **Examples:** the five fenced wrapper examples in Step 8E are byte-identical to the files the real CLI writes on the packaged roster; on the old text three of the five differed. The OpenCode prose ids match too.
- **Token states, run with the real CLI:** an untouched v2.50 fixture `replaced`, exit 0, three hosts held; the same with a hand edit `refused (hand-edited fence…)`, exit 1, every other row `skipped (fence refused)`, answers file byte-identical; a fence with a digest and a hand edit is refused while wrappers and answers are written; malformed fence refused with or without `--force`; `skipped (retired models; host held)` on wrapper rows only.
- **Falsifier:** `gemini-3.8-flash-high` put back in a scratch copy: the sweep lists that one line.
- **Evidence re-run (Leader, inline), attempts 1 and 2:** `VERIFIED`. 3192 tests, 3192 pass, 0 fail both times; `git diff --check` clean. The Leader also ran the untouched and the hand-edited states: same tokens, exits 0 and 1, answers file unchanged in the second.
- **Reviewer (`sonnet`), attempt 1:** FAIL, one issue: the text never said that `--models <host>=…` replaces the host's whole roster, and two passages led an agent to pass only the changed id. Executed, `--models claude=fable@T1+T3` left four placeholders and author ≠ auditor `unsatisfiable`. **Attempt 2:** PASS; the new wording followed literally kept every host `ok`.
- **Decisions made:** the same trap in the runbook of `docs/model-routing.md` (a T4 advisory) was corrected here as a factual fix with one answer, and reviewed with this task. Five statements were dropped on purpose and judged by the Reviewer: the `cursor-agent` symlink note, "no floating alias besides `auto`", the IDE `/model` note, the 2026-09-17 plan-gating observation, and the `sandbox_mode` denial paragraph.
- **ADVISORY:** when nearly all of a held host's models are retired, the printed move command is the right starting list, and the paragraph does not say so.
- **spawns:** implementer, not reported by host, ended complete (attempt 2 by message); reviewer, not reported by host, ended fail, then complete.
- **Requirements covered:** FR-8 for this file; FR-1, FR-6, FR-10, FR-11, FR-12 documented.
- **Budget note:** 5 of 7 tasks, 8 of 13 rounds, ~387 authored lines of ~400 (command text counts as authored). T6's `AGENTS.md` lines will pass the estimate slightly; that is logged, not a stop (*Budget Tripwire*, *Below the tripwire*).
- **Gate:** `auto-approved (pre-approved mode)`.

### T6 — `docs/commands/akili-constitution.md`, `docs/cli.md`, `AGENTS.md`: PASS (2026-12-23)

- **Attempts:** 1. **Files changed:** `docs/cli.md` (+61 / -21), `docs/commands/akili-constitution.md` (+5 / -5), `AGENTS.md` (+3 / -3).
- **Falsifier:** one `gemini-3.8-flash-high` pick restored in a scratch copy: the sweep lists it.
- **Executed:** every behaviour sentence in *Routing (`akili routing`)* of `docs/cli.md`, on fixture copies, and the older-package case with the CLI from `git archive 6fa086b`. Not executed: a fence from before v2.34.0 (no fixture) and the cmd.exe quoting note (no Windows here).
- **Evidence re-run (Leader, inline):** `VERIFIED`. 3192 tests, 3192 pass, 0 fail; `git diff --check` clean.
- **Reviewer (`sonnet`):** PASS. Refusals, held hosts, `stale?`, the older-package paragraph and the examples executed again with the same results.
- **Issues encountered:** (1) the Leader's brief said that after an older package drops the digest, the next run recognizes the fence. Executed, that holds only when the fence was written in the same month; the doc states both cases. (2) An answers file with no digest and one tier missing from a recorded mapping ends in a `TypeError`; 6fa086b crashes the same way. Follow-up, not fixed here.
- **Decisions made:** after the PASS the Leader added "(read 2026-12-23)" to the Codex row of the wrappers table, because its neighbour date (2026-09-16) made the claim look older (Reviewer advisory 1). One date, no change of meaning; T7's full gate covers it.
- **ADVISORY:** the docs page gives the Terra and Luna command without the guide's `--hosts` and `--force` notes; `docs/cli.md` does not say that the wizard asks no repair question for a held host; one row of the states table reads awkwardly.
- **spawns:** implementer, not reported by host, ended complete; reviewer, not reported by host, ended complete.
- **Requirements covered:** FR-8 for these files; FR-10 documented.
- **Budget note:** 6 of 7 tasks, 9 of 13 rounds, ~390 authored lines of ~400; prose ~280 of ~300 reported.
- **Gate:** `auto-approved (pre-approved mode)`.

### T7 — CHANGELOG and full gate: PASS (2026-12-23)

- **Attempts:** 2. **Files changed:** `CHANGELOG.md` (+17, additions only, under `[Unreleased]`).
- **Evidence re-run (Leader, inline):** `VERIFIED`. Attempt 1: 3192 tests, 3192 pass; `verify:cli` 0; `pack:dry-run` 0 with both legacy files listed; `install --tool all --dry-run` into a scratch home 0, no legacy file in its output; `git diff --check` clean; `doctor --tool all` exits 1 on this machine because the global install is an older version (14 missing, 61 differ), and the Implementer's run against a fresh scratch install exits 0. Attempt 2: 3192 of 3192, released sections byte-identical.
- **Reviewer (`sonnet`), attempt 1:** FAIL, two overclaims (KZ-002): the fence fix does not cover sections written before v2.34.0, and a re-run alone does not move a host that is not held. **Attempt 2:** PASS; the Implementer narrowed five more sentences on the reread.
- **Decisions made:** NFR-1 reworded, meaning kept: no network read is *added* to `akili routing`. The CLI's own update check runs before most commands in a terminal, so "no network read" was never literally true.
- **spawns:** implementer, not reported by host, ended complete (attempt 2 by message); reviewer, not reported by host, ended fail, then complete.
- **Requirements covered:** FR-9, NFR-1 to NFR-4.
- **Budget note:** 7 of 7 tasks, 11 of 13 rounds, ~390 authored lines of ~400.
- **Gate:** `auto-approved (pre-approved mode)`.

## Summary

7 of 7 tasks PASS: 3 on the first attempt (T1, T2, T6), 4 on the second (T3, T4, T5, T7). No HALT, Pivot, waiver, skip or tripwire. Suite: 3146 tests at `6fa086b`, 3192 now, 0 fail.

**Follow-ups, outside this spec:**
- `codex` `sandbox_mode` in an agent file does not override the parent (F-1); the `grok` CLI does not read `.cursor/agents/` (F-2).
- An answers file with no digest and one tier missing from a recorded mapping ends in a `TypeError`; 6fa086b does too.
- A kept Implementer wrapper with no `model:` line, and a kept Reviewer equal to a newly written Implementer, are outside FR-12.
- The printed move command has no `--hosts`, so it fails after a dry run that chose a host the answers file does not record.
- P-8 (which Codex plans include Terra) and P-15 (whether the editor accepts the `grok models` ids in a wrapper) stay `UNVERIFIED`.

## Validation corrections (2026-12-23)

`/akili-validate` returned FAIL on two sentences of `docs/model-routing.md`, code and data clean. The Leader re-read each source, then corrected the text. Every fix is a single-answer fact: no requirement, decision, task or risk changes.

| Finding | Correction | Source re-read |
|---|---|---|
| F-1 | Fable 5.2 default effort is `medium` in Claude Code, `high` on the API; price and context cite the models overview | code.claude.com model-config; platform.claude.com models overview |
| F-2 | Neon and Carbon have lower rungs that are not packaged; `design.md` §7 corrected too | `agy models` |
| W-1 | The DeepSeek 2x multiplier cites the Go models list | opencode.ai/inference/go/v1/models |
| W-2 | Paid Go models share one allowance | opencode.ai/docs/go |
| W-3 | Fable 5.2 and Opus 5.6 both need 30-day retention unless the organization qualifies | platform.claude.com data retention |

**More follow-ups, outside this spec:**
- Grok Build runs "a compatible model" when a subagent's model is not available; the task card shows which one ran. On Plus this can replace the packaged Reviewer.
- Its docs give `composer-2.5[fast=false]` for the standard variant and do not say which variant the bare id bills as.
- GPT-6.1 Terra needs Codex CLI 0.159.0 or later.
