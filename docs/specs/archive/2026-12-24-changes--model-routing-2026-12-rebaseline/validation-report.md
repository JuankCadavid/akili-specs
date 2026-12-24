# Validation Report — Model Routing Rebaseline (December 2026)

**Verdict: PASS with warnings. Archive-ready.** The first pass returned FAIL on two sentences of `docs/model-routing.md` (F-1, F-2). Both are corrected and were re-checked against their sources, as were W-1 to W-3.

| Result | Open | Resolved at re-check |
|---|---|---|
| FAIL | 0 | 2 |
| WARN | 2 (W-4, W-5) | 3 (W-1 to W-3) |
| BLOCKED | 0 | 0 |

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Date | 2026-12-23 |
| Audited | `git diff 6fa086b HEAD`, HEAD `8e4819e`; re-check of the uncommitted corrections to `docs/model-routing.md`, `design.md` §7 and `execution.md` |
| Auditor | Independent; did not implement, review or test this work |
| Deliverable / AI Agent / UI | software / no / none |
| PRD, TRD, UX/UI design, `general-setup/` | Not present in this repository: n/a |

## 2. Summary

| Area | Result |
|---|---|
| Tasks T1 to T7 | PASS |
| Files | PASS |
| Build and gates | PASS |
| Requirements FR-1 to FR-7, FR-9 to FR-12, NFR-1, NFR-3, NFR-4 | PASS |
| FR-8 (docs) | PASS (FAIL at the first pass, corrected) |
| NFR-2 (Linux, Windows) | WARN, not run |
| End-to-end upgrade from the v2.50.0 CLI, five hosts | PASS |
| Proposal and owner constraints | PASS |

## 3. Task Completion

| Task | Status | Execution evidence | Result |
|---|---|---|---|
| T1 fence digest and legacy fallback | `[x]` | Red quoted, 3 falsifiers, re-run, review | PASS |
| T2 held host, Reviewer check, stale | `[x]` | Red quoted, 12 mutations, re-run, review | PASS |
| T3 registry, table, template, dial | `[x]` | 2 attempts, review | PASS |
| T4 routing guide prose | `[x]` | 2 attempts, review; *Validation corrections* | PASS (F-1, F-2 resolved) |
| T5 `/akili-constitution` 8C and 8E | `[x]` | 2 attempts, review | PASS |
| T6 docs page, CLI docs, `AGENTS.md` | `[x]` | 1 attempt, review | PASS |
| T7 CHANGELOG and gate | `[x]` | 2 attempts, review | PASS |

## 4. File Existence

| Check | Result |
|---|---|
| Two legacy snapshots, two legacy fixtures (`claude`, `all-hosts`), `.gitattributes` `-text` rule | Present |
| `test/fixtures/routing-next-hosts.json` (T2) | Removed in T3, as recorded |
| Files outside the design's lists | Only `test/routing-rebaseline-coverage.test.js` (added by `/akili-test`), `docs/cli.md`-class sites named in design §9, and the spec folder |
| Archived specs or other specs changed | None |

## 5. Build Integrity

| Command | Result |
|---|---|
| Full suite (parallel runner) | 3205 pass, 0 fail, 0 skipped, exit 0 |
| `npm test` | 3205 pass, 0 fail |
| `node --test test/routing-rebaseline-coverage.test.js` | 13 of 13 |
| `npm run verify:cli` | exit 0 |
| `npm run pack:dry-run` | Both legacy files packed; 553 files |
| `git diff --check 6fa086b HEAD` | exit 0 |
| `install --tool all` then `doctor --tool all`, scratch `HOME` | exit 0 and 0; no legacy file installed |

## 6. Requirement Coverage

Test names per clause are in `test-report.md` §7; that matrix was reused. Every scenario and clause is owned by a named task (`tasks.md` §4 and §5).

### Clause walk

| Clause | Evidence at HEAD | Owner | Result |
|---|---|---|---|
| FR-1 record the digest; matching body is untouched | `sectionDigest(oldBody) === opts.digest` | T1 | PASS |
| FR-1 BUT not accept a hand edit because package text changed | With a digest it "is then the only authority"; no re-render fallback | T1 | PASS |
| FR-1 AND blank-line edit; invalid digest is absent | Hash over the untrimmed body; `/^sha256:[0-9a-f]{64}$/` | T1 | PASS |
| FR-1 AND not move `updatedAt` for the digest alone | `const { updatedAt, sectionDigest, ...rest } = answers` | T1 | PASS |
| FR-1 BUT not record a body that is not in the file | `const nextDigest = inFile ? sectionDigest(…) : digest` | T1 | PASS |
| FR-2 legacy recognition, CRLF | Executed: fences from the v2.34.0 and v2.50.0 CLIs, CRLF with a preamble, report `replaced`, then `no changes` | T1 | PASS |
| FR-2 AND no new placeholder, no `ok` to `unsatisfiable` | Executed: all five hosts stay `ok`; held columns equal the recorded ones | T2 | PASS |
| FR-2 legacy and hand-edited: nothing written, report | `holdAll`; "nothing was written — resolve the fence first", `--force` only for a hand edit | T1 | PASS |
| FR-3 tier table, Claude column, dates, retired ids, five keys | A fresh run over the packaged rosters equals the table on all five hosts, `ok` on all, `stale: []` | T3 | PASS |
| FR-3 AND Reviewer differs from Implementer | Generated wrappers differ on Claude, OpenCode, Codex, Cursor; no Antigravity Reviewer | T3 | PASS |
| FR-4 bound values, four scenarios | `wrapperModel` `pro` on Helium, `flash` on Hydrogen, none elsewhere; tests `FR-4…` | T3 | PASS |
| FR-5 dial from the registry, BUT no family without `xhigh` | `dialMap(registry)` filters ids ending `-xhigh` | T3 | PASS |
| FR-6 wrappers; BUT only `inherit`, `flash`, `pro` | Implementer and Tester `model: pro`; Leader and Reviewer skipped naming `gemini-4-neon-high`; Cursor four, `readonly: true` on Reviewer, no bracket | T3 | PASS |
| FR-7 families, `fable`, same placeholders | Placeholder set of the template is identical to `6fa086b` | T3 | PASS |
| FR-8 | See §6.1 | T4 to T6 | PASS |
| FR-9 | See §6.2 | T7 | PASS |
| FR-10 once, unselected hosts, BUT not user ids | `retiredIds(roster[h], …).concat(mapped)` over every host, de-duplicated | T2 | PASS |
| FR-11 plain re-run: keep, one line, runnable command, BUT not user-only | Executed: three hosts held, each printed command ran as printed and moved its host; final run `no changes` | T2 | PASS |
| FR-11 AND user ids, tiers and reasons kept | `moveCommand`; tests with a shell | T2 | PASS |
| FR-11 wizard: Enter keeps, marked held, no repair question, unchecking moves | `(retired)` option pre-checked; `held — retired models;`; `adjustable` excludes held; tests `FR-11 wizard` (scripted prompt, no real terminal) | T2 | PASS |
| FR-11 no recorded mapping derives as today | `heldRouting` returns null unless all six tiers are recorded | T2 | PASS |
| FR-12 compare the file on disk; report names file and `--force` | `const implModel = kept ? declaredModel(onDisk) : …` | T2 | PASS |

### 6.1 FR-8 prose

Vendor facts were re-read on 2026-12-23: `agy models` (agy 1.6.3), `grok models` (2.0.25), `opencode models opencode-go`, the Go model list API, and the public pages the docs cite.

| Fact group | Checked against | Result |
|---|---|---|
| Antigravity ids and labels; plan table; Argon Enterprise-only and deprecated, routed to Carbon | `agy models`; Antigravity and Google model pages | PASS |
| Neon and Carbon: packaged rungs, lower rungs listed by `agy models` | `agy models` | PASS (F-2 resolved) |
| Cursor ids; Plus plan limits; `.cursor/agents/` vs `.grok/agents/` | `grok models`; Grok Build docs | PASS |
| OpenCode ids, prices, allowances, context, image input | Go model list API | PASS (W-1, W-2 resolved) |
| Codex slugs, Sol plans and window, Terra, retirement, `sandbox_mode` | Vendor pages (`codex` not installed) | PASS |
| `opus` resolves to Opus 5.6; `fable` gives Fable 5.2; $8/$40; 1M | Claude Code model page; Claude pricing and models pages | PASS |
| Fable 5.2 default effort `medium` in Claude Code, `high` on the API | Claude Code model page; models overview | PASS (F-1 resolved) |
| Retention note for Fable 5.2 and Opus 5.6 | Data retention page | PASS (W-3 resolved) |
| Opus 5.6 effort, `max_tokens`, refusal quotes | Opus 5.6 guide | PASS |
| Earlier-dated observations (Codex 2026-09-17, Cursor 2026-10-01, effort curve) | Each keeps its own date or is labelled history | PASS |

The required FR-8 statements are all present: upgrade through `--models` and `--force`; `flash`/`pro` run the host's effort; Sol plan-gated with the Terra and Luna command; a source and date per host; `fable` with the pin only for freezing; Argon both facts; Grok Build with the `cursor` key; F-1 and F-2 limits; held hosts.

### 6.2 FR-9 CHANGELOG

| Required item | Clause | Matches HEAD |
|---|---|---|
| Fence fix | "no longer takes an untouched section written by v2.34.0 or later for a hand edit" | Yes, executed |
| Roster per host | The five pick bullets | Yes, equal to the JSON |
| Dial rung | "`-xhigh` for Gemini Neon, Helium and Hydrogen" | Yes |
| `stale?` | "once for each retired packaged model still in the recorded rosters" | Yes |
| Held host | "keeps its recorded column … and its wrapper files" | Yes, executed |
| Reviewer check | "checked against the Implementer file that stays on disk" | Yes |
| Answers field | "now records `sectionDigest`" | Yes |
| Upgrade step | "run `akili routing --yes` … then … `--models`" | Yes, executed |

Released sections are unchanged (the diff only adds lines under `[Unreleased]`).

## 7. Linting & Code Quality

No lint or type command exists in this repository; `verify:cli` and the suite are the checks. No new dependency (only Node's `crypto`), no network call added.

4R notes, **advisory**:

| Lens | Note |
|---|---|
| Risk | Grok Build docs say `composer-2.5[]` (empty brackets) selects the standard variant instead of the fast one, so the bare `composer-2.5` AKILI writes may run Composer Fast, at about six times the price |
| Risk | The same docs say a subagent model the plan does not include falls back to a compatible model. On a Plus plan the packaged Reviewer `claude-opus-5-6` could be substituted without notice |
| Reliability | The Codex page says GPT-6.1 Terra needs Codex CLI 0.159.0 or later; the Terra and Luna command does not mention it |
| Reliability | The Codex page says GPT-5.6 left the picker "for most users"; the guide drops those three words |
| Readability | A generated Codex cell reads `gpt-6.2-sol` Astra where the plan allows, with no separator |
| Evidence | The public subagents page now shows `composer-2.5` and `claude-opus-5` as `model:` values, which narrows P-15 |

Carried from `execution.md`, unchanged and breaking no clause:

- The printed move command has no `--hosts`.
- Single-quoted pin reasons are POSIX only.
- A kept Implementer with no `model:` line, and a kept Reviewer equal to a new Implementer, are outside FR-12.
- An answers file with no digest and an incomplete mapping ends in a `TypeError` (also at `6fa086b`).
- F-1 and F-2 of the proposal (Codex `sandbox_mode`; `grok` CLI agent folder).
- A package of 2.50.0 or earlier drops the digest; no test guards NFR-4 inside execute (the test phase added one).

## 8. Design Conformance

| Check | Result |
|---|---|
| DD-1 to DD-14 against the code and registry | Conform |
| Figures across requirements, design, proposal, JSON, docs, CHANGELOG | Agree: 12 Antigravity, 8 OpenCode, 6 Cursor, 4 Codex ids; dates; 16 ledger rows; 13 estimated and 11 used review rounds |
| Report claims | 3146, 3192, 3205 and 13 tests, and `941e31a`, are consistent. Mutation and Node 18 claims were not re-run |
| Design §7, Neon and Carbon rungs | Corrected at validation; it was the origin of F-2 |
| No network read; no new host key; no column removed; no `model:` in command frontmatter; branch not pushed | Held |
| Design Review (UI) | n/a |

### End-to-end upgrade (executed in scratch)

| Step | Result |
|---|---|
| v2.50.0 CLI (`git archive`) routes all five hosts with wrappers | exit 0 |
| HEAD `routing --yes` | `replaced`, exit 0; OpenCode, Antigravity, Codex held; 11 `stale?` lines |
| Each printed command, as printed | Each moves its host; kept wrappers report `model drift` |
| Same commands with `--force` | Wrappers overwritten; Antigravity `pro` |
| Re-run | `no changes` |

## 9. Test Evidence Summary

`test-report.md`: PASS, one suite, no `PRODUCT_BUG`, `GAP` or deferred entry. Its counts were reproduced. Accepted gaps there (vendor facts, Linux and Windows, real-terminal wizard) are covered here by §6.1, W-4 and the scripted-prompt tests.

## 10. Agent Guide / Constitution Impact

No `## Constitution Impact` note and no module created or moved. Root `AGENTS.md` was updated by T6. PASS.

## 11. Remediation

### Resolved

The first three columns are the findings as first reported.

| ID | File and text (as found) | Why | Resolution |
|---|---|---|---|
| F-1 | `docs/model-routing.md`, *Frontier escalation tier*: "Claude Code's `fable` alias resolves to it, at **$8 / $40** … with a 1M context window and default effort `high` (<https://code.claude.com/docs/en/model-config>, **Last verified: 2026-12-23**)" | The cited page lists Fable 5.2 under default effort `medium`. `high` is the Claude API default. The page also carries no price. These figures are in no ledger row, against `tasks.md` §3 ("a fact that is not there is not written") | **Resolved.** Now `medium` in Claude Code (model-config) and `high` on the API; $8 / $40, $4 / $20 and 1M cite the models overview. All match the re-read pages |
| F-2 | `docs/model-routing.md`, *Effort dial*: "The columns name rungs, not availability: Neon has only `-high` and `-xhigh`, and Carbon is packaged only as `-high`." | `agy models` also lists `gemini-4-neon-medium` and `-low` (and Carbon medium and low). A reader would think Neon cannot run at `medium` | **Resolved** in the guide and `design.md` §7: Neon packaged only as `-high` and `-xhigh`, Carbon as `-high`, lower rungs named. Matches `agy models` |
| W-1 | `docs/model-routing.md`: "DeepSeek models carry a 2x multiplier in peak hours (<https://opencode.ai/docs/go>…)" | True, but the cited page has no peak or multiplier text; the model list API does | **Resolved.** The multiplier cites the Go model list; the 20 % and 50 % limits cite the plan page |
| W-2 | Same file: "the plan page sets it per model, not per plan, so there is no single cap to assume" | The page says paid models on Go **share one allowance**, and the figures differ by plan (Go, Go Plus). A reader could add the per-model dollars together | **Resolved.** One shared allowance; each figure is what the plan covers if that model is used alone |
| W-3 | Same file: "Fable requires 30-day retention, so it does not fit a zero-data-retention project", with "Keep the fallback to `opus`" | Opus 5.6 is also a Covered Model requiring retention, and both have an eligibility exception | **Resolved.** Both models need 30-day retention unless the organization qualifies, as the retention page says |

### Open WARN

| ID | Item | Risk | Fix |
|---|---|---|---|
| W-4 | NFR-2 | Linux and Windows not run; the branch is not pushed | Check the six CI legs on the PR |
| W-5 | Design P-8, P-15; four Codex ids | Unverified: Terra's plans, the editor's acceptance of the ids, and any live Codex roster | Confirm on a Codex account and in the Agents Window |

### Re-check

| Check | Result |
|---|---|
| Superseded values in shipped files and spec documents | None left; remaining hits are dated history, other subjects, or this report |
| `node --test test/registry-drift.test.js test/routing-rebaseline-coverage.test.js` | 20 pass, 0 fail |
| `git diff --check` | exit 0 |
| Full suite after the corrections | Run by the Leader, not by this audit |
| Advisories of §7 | Grok substitution, the Composer variant and the Codex CLI version are recorded as follow-ups in `execution.md` |

## 12. Archive Readiness Recommendation

**Ready**, provided the Leader's full-suite run on the corrected text is green and the corrections are committed. W-4 and W-5 are accepted follow-ups or are settled on the PR.

```text
/akili-archive changes/model-routing-2026-12-rebaseline
```
