# Design: Model Routing Rebaseline, December 2026

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Depth | Standard (re-checked in §12: matches) |
| Verified at | `6fa086b` unless a row says otherwise |
| Architecturally significant | No |
| Stack skills | `none — project conventions` |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-23, after `JUDGMENT: APPROVED` (`judgment.md`) |

## 2. Executive Summary

1. **Fence identity.** The answers file gains `sectionDigest`. With one, it alone decides whether the fence is untouched. Without one, the old body is also accepted if it equals the rendering of a frozen snapshot of the previous package.
2. **Data.** The registry, its doc table and the dial map move to §5.2.
3. **Upgrade safety.** A host whose roster holds retired packaged ids keeps its recorded routing until the user chooses again (FR-11). A Reviewer is checked against the Implementer file on disk (FR-12).
4. **Prose.** Template, docs and rules follow.

## 3. Architecture Overview

| Component | After |
|---|---|
| `bin/routing.js` `buildPlan` | Passes the recorded digest, or `[current re-render, previous rendering]`, to the fence replacer; writes `sectionDigest`; holds a host with retired ids; checks the Reviewer against the kept Implementer; adds a stale pass over the merged roster |
| `bin/routing.js` `replaceFencedSection` | Accepts a string or an array for `expectedBody`, and `opts.digest` |
| `bin/routing.js` `canonicalAnswers` | Also excludes `sectionDigest` |
| `bin/routing.js` `sectionContext` | Dial map from the registry. A caller-supplied dial text replaces it: `buildPlan` passes the frozen literal when it renders the previous body. The rest of the rendering code stays unchanged, because the legacy rendering uses it too |
| `bin/akili.js` `takeSnapshot` | Also reads the two legacy files, so `routing.js` stays file-free |

## 4. Extended Directory Structure

| Path | Change |
|---|---|
| `.claude/templates/legacy/model-routing.section.v2.34-2.50.md`, `model-registry.v2.34-2.50.json` | New: byte copies from `6fa086b` |
| `test/fixtures/routing-legacy-2.50/{claude,all-hosts}/` | New: `AGENTS.md` and answers file written by the real CLI at `6fa086b` |
| `.gitattributes` | `-text` for `.claude/templates/legacy/**` |

## 5. Data Model

### 5.1 `sectionDigest`

| Aspect | Decision |
|---|---|
| Form | `"sha256:<64 lowercase hex>"`; anything else counts as absent |
| Written over | The normalized body now in `AGENTS.md`, on `created`, `appended`, `replaced`, `adopted`, `overwritten`, `unchanged` |
| Kept or omitted | On `refused …` and `skipped …`: the previous valid value, else no field. When the fence is `refused …`, an answers file exists and it has no valid digest, nothing else is written either: the answers row and every wrapper row read `skipped (fence refused)`, and a report says to resolve the fence first, or, for a hand edit, pass `--force` (`--force` does not repair a malformed fence). Without an answers file, or with a valid digest, a refused fence behaves as today |
| Compared over | The old lines joined with LF, with no trailing trim, so added blank lines change it |
| Schema | Extends the closed field list of the archived configurator spec's FR-6. It is state about the fence, not a list of run results |

### 5.2 Registry

Tier order is requirements FR-3. `models[]` per host:

| Host | Entries |
|---|---|
| `opencode` | the ids of FR-3 |
| `antigravity` | Neon high, xhigh · Helium high, medium, low, xhigh (`wrapperModel: pro`) · Hydrogen high, medium, low, xhigh (`wrapperModel: flash`) · Carbon high · `claude-sonnet-5-5-high`. Each has `family`; labels as `agy models` prints them |
| `codex` | `gpt-6.3-astra` (plan-gated), `gpt-6.2-sol` (plan-gated), `gpt-6.1-terra`, `gpt-6-luna` (rungs `low` to `max`) |
| `cursor` | `grok-4.7`, `composer-2.5`, `claude-opus-5-6`, `claude-sonnet-5-6`, `gpt-6.2-sol`, `gemini-helium`; the last four plan-gated; `effortRungs: null` |

- `pin`: `cursor` becomes `https://docs.grok.com/build/agents-window/subagents`; `antigravity` becomes `https://antigravity.google/docs/models`; `claude` becomes `https://code.claude.com/docs/en/model-config`; the other two stay.
- `cliSuggestion` for `cursor` stays `agent …`: that binary name still works and is now Grok (P-14).
- `family` on every Codex entry (Astra, Sol, Terra, Luna) and every Cursor entry (Grok, Composer, Claude Opus, Claude Sonnet, GPT Sol, Gemini Helium).
- **Doc cells.** Codex cells keep family words, as today. Cursor cells carry backticked ids. The drift test's guard "a family token in every Codex and Cursor cell" becomes: every Codex cell yields a family token, every Cursor cell a family token or an id. The first drift test already fails an id that is not in `models[]`.
- **Notes** must be true whichever packaged id becomes the tier's primary, because the derivation appends them to any packaged pick. The Claude column's notes are not changed by this spec. Codex T1 and T3, `Astra where the plan allows`; Codex T6, `prefer cross-host dispatch`; Cursor T3, `*(≠ T2; third-party models need Premium or above)*`; Antigravity T6, `` `<CONFIRM ID>` vision ``. The OpenCode allowances (`$200/mo on Go`) stay in the doc table, beside the model they describe.
- **Placeholders left:** one, Antigravity T6. Its third `tierPreference` slot exists for the drift test. Codex T4/T6, OpenCode T4 and all of Cursor lose theirs (P-6, P-7, P-9).

### 5.3 Previous rendering

The snapshot covers v2.34.0 to v2.50.0 (P-2). An older project whose fence it cannot reproduce still refuses, as today.

### 5.4 Held host (FR-11)

| Aspect | Decision |
|---|---|
| Condition | Selected host; its roster for this run has a `source: "packaged"` id absent from `models[]`; the previous answers hold all six tiers for it |
| Kept | Mapping, author ≠ auditor value and decisions, as recorded |
| Wrappers | One row per role, `skipped (retired models; host held)`. With `wrappers: no` the existing token wins |
| `--force`, `--t3-cross-host`, `--cli` | `--force` does not lift the hold. A cross-host flag on a held host is reported as not applied. The CLI answer is stored as usual |
| Report | `<Label>: held — its roster has retired models; move with: akili routing --models <host>=<packaged ids>[,<user id>@T…] --yes (add --force to replace existing wrapper files)`. User entries come after the packaged ids, because the last entry for an id wins, and keep their tiers; a recorded pin reason adds its `--pin-reason`, shell-quoted so the line stays runnable. FR-10 lines name the ids |
| Wizard, roster question | Retired packaged ids are listed as `<id> (retired)` and stay pre-checked; new packaged ids are listed unchecked. Enter keeps the retired ids, so the host is held. Moving means unchecking them and checking new ones |
| Wizard, later steps | One pure helper decides "held" for `buildPlan` and the wizard. The confirm table shows the recorded mapping marked `held`; the adjust step answers that the host is held; the author ≠ auditor question skips it |

### 5.5 Reviewer check (FR-12)

The Implementer value compared is the declared `model` of the existing file when that file is kept, else the planned one. A match gives the existing `skipped (author ≠ auditor unsatisfiable)` token and a report naming the kept file and `--force`.

## 6. API Design

No new flag or exit code. Two new skip tokens: `skipped (fence refused)` and `skipped (retired models; host held)`. Both start with `skipped`, the prefix every reader matches on.

## 7. Dial map text

Header `| Dial | low | medium | high | xhigh / max |`, each rung backticked. Last cell for the packaged registry: `` `-xhigh` for Gemini Neon, Gemini Helium, Gemini Hydrogen; `-high` for every other family ``. Families appear in `models[]` order. The other columns name rungs, not what is packaged: Neon is packaged only as `-high` and `-xhigh`, Carbon only as `-high`, and the doc says so (corrected at validation: `agy models` lists their lower rungs too). With none: `` `-high` (no family serves `-xhigh`) ``.

## 8. Frontend / UX

n/a.

## 9. Contracts and sweep

| Site | Task |
|---|---|
| `docs/model-routing.md`: table and pin lines | T3 |
| `docs/model-routing.md`: all other prose | T4 |
| `.claude/commands/akili-constitution.md` Steps 8C and 8E | T5 |
| `docs/commands/akili-constitution.md`, `docs/cli.md`, `AGENTS.md` | T6 |
| `CHANGELOG.md` | T7 |

Kept on purpose: released CHANGELOG sections, `releases/`, `docs/specs/`, `.claude/templates/legacy/`, the Argon sentence, dated historical measurements (GPT-5.6 Sol effort curve, codex-cli 0.154.0 observations), `/akili-specify`'s `antigravity-argon-registry` citation.

## 10. Design Decisions

| DD | Decision | Rejected, and why |
|---|---|---|
| DD-1 | Identify the fence by a digest of what was written | Digest in the marker: `persona.js` shares that grammar. `--force` as the upgrade path: teaches users to override the guard |
| DD-2 | A valid digest is the only authority | Also accepting the re-render: a branch no requirement needs |
| DD-3 | Legacy fallback from verbatim frozen files; fixtures from the real old CLI | Fixtures rendered in the test: circular |
| DD-4 | Antigravity T1/T3 Neon, T2/T4/T5 Helium | Hydrogen for volume: Helium is newer, available on every plan and the default on Free. Carbon on T3: Neon differs from the author already, and Carbon follows as fallback |
| DD-5 | T6 stays on Neon | Google's API pages list image input for Neon and Helium; Antigravity's own page is silent, so `<CONFIRM ID>` stays. Low volume favors quality |
| DD-6 | Helium binds `pro`, Hydrogen `flash` | Both `flash` (the absorbed spec's reading): the recorded run shows otherwise (P-5) |
| DD-7 | OpenCode picks follow the registry's rule, volume at the model's own limit, now computed as allowance ÷ list price | Keep DeepSeek V4 Pro on T1/T3: $15 allowance at $0.66 input against $200 at $1.40. GLM also gives a second vendor against the DeepSeek author |
| DD-8 | T6 on OpenCode is `kimi-k3.1-pro` | `deepseek-v4.1-flash`: accepts images too, but T6 is low volume and rewards the stronger model |
| DD-9 | Codex Sol on T1/T3/T4, Luna on T2/T5, Terra on T6. Sol stays marked plan-gated, and the doc gives the Terra and Luna command | Terra on T1/T3: which plans include it is unverified (P-8), while the page lists Sol for Plus, Pro, Business, Enterprise and Edu. The September login that rejected `gpt-5.6-sol` was an older generation. Astra as default: Plus limits its options. JC can override |
| DD-10 | Cursor keeps its key and label; ids come from `grok models` | A `grok` host key: JC deferred it |
| DD-11 | **Reverts** the retired ids as packaged picks | §11 |
| DD-12 | `fable` stays out of `models[]` | Adding it: it would be offered beside the defaults, and the doc says never a default. `fable@T1+T3` already works |
| DD-13 | Hold a host with retired ids and print the command | Moving it to the new packaged roster automatically: it would choose models the account may not have, and change a committed team file without a choice. Deriving from what is left: degrades it to placeholders (both judges, executed) |
| DD-14 | Helium is the last T1 candidate and Hydrogen the last T3 candidate on Antigravity | Leaving them out: a Free or Plus roster would derive `unsatisfiable` |

## 11. Reversion Challenge

| Reverted | What breaks | Addressed by |
|---|---|---|
| Retired ids | A plain re-run would drop them from derivation: placeholders, author ≠ auditor NOT satisfied, exit 0 | FR-11 holds the host; FR-10 names each id; the report prints the command |
| Re-render comparison once a digest exists | An older `AGENTS.md` restored from git is refused | Accepted: refusal shows the diff, `--force` resolves it |

## 12. Budget

| Measure | Estimate |
|---|---|
| Tasks | 7 |
| Authored lines | ~400 (code ~180, registry ~80, rules text and template ~140) |
| Review rounds | 13 (T1 to T5 2 each, T6 2, T7 1) |
| Reported only | tests ~650, prose ~300, copied ~270 plus generated fixtures |

## 13. Premise Ledger

**Count:** 16 rows. 14 verified, 2 `UNVERIFIED` (High 0, Low 2).
**Blast-radius triggers:** `live-path` (names `akili routing`), `consumer` (answers field, exported functions, registry members), `shared-state` (answers file).

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | `buildPlan` compares the old body with a re-render using the current template | location | `bin/routing.js:775`, `:431-436` | `6fa086b` | DD-1 unnecessary (High) | — |
| P-2 | The rendering code, template and registry are unchanged from v2.34.0 to `6fa086b` | data-env | `git diff --stat v2.34.0 6fa086b -- bin/routing.js .claude/templates/model-routing.section.md .claude/templates/model-registry.json` → empty | `6fa086b` | Snapshot window shrinks (High) | — |
| P-3 | The installer copies only named files from `.claude/templates/`, and the package ships the folder | location | `grep -n "AGENT_TEMPLATES" bin/akili.js`; `package.json` `files` includes `.claude/templates` | `6fa086b` | Legacy files get installed or not shipped (High) | — |
| P-4 | Antigravity serves every id of §5.2 and no Argon or 3.8 Flash id | data-env | `agy models`, agy 1.6.3, 2026-12-23T23:38Z | — (runtime) | FR-3 changes (High) | — |
| P-5 | On this account `flash` ran `gemini-4-hydrogen-tiered-high` and `pro` ran `gemini-helium-tiered-xhigh` | data-env | Two subagents (`model: flash`, `model: pro`) under `agy -p`, 1.6.3, 2026-12-23. The model names are in each conversation's `transcript.jsonl`. The vendor page does not state the binding, so it can change | — (runtime) | DD-6 changes (High) | — |
| P-6 | Every OpenCode id of FR-3 is served; T6 ids accept images; T4 ids have a 1M window; allowances are as noted | data-env | `curl https://opencode.ai/inference/go/v1/models`, fields `go.monthly_usage.go`, `cost`, `limit.context`, `modalities.input`, 2026-12-23 | — (runtime) | DD-7, DD-8 change (High) | — |
| P-7 | Codex slugs, Sol's 500,000-token default window and Terra's "visual understanding" | data-env | <https://learn.chatgpt.com/docs/models>, read 2026-12-23. No `codex` binary here, so no live roster | — | DD-9 changes (High) | — |
| P-8 | Which Codex plans include Terra | data-env | `UNVERIFIED — confirm at source before relying on it` | — | The gated-plan sentence changes (Low) | JC, on a Codex account; the doc keeps "confirm on `/model`" |
| P-9 | Every Cursor id of §5.2 is served | data-env | `grok models`, grok 2.0.25, signed in with cursor.com, 2026-12-23 | — (runtime) | FR-3 changes (High) | — |
| P-10 | `akili routing` reaches the fence replacer only through `buildPlan` | live-path | `bin/akili.js` `runRouting` → `takeSnapshot` → `routing.buildPlan` → `replaceFencedSection`; `grep -n "replaceFencedSection(" bin/*.js` → definition and one call | `6fa086b` | A write path skips the digest (High) | — |
| P-11 | Readers of the answers file ignore unknown fields | shared-state | Readers: `bin/akili.js` `readRoutingAnswers` (`JSON.parse` only), `bin/routing.js` `checkPreviousRoster` and `perHost` (named fields). `grep -rn "model-routing.json" bin scripts .claude/skills/akili-panel` | `6fa086b` | A downgrade errors (Low) | — |
| P-12 | Consumers of packaged ids and the dial text | consumer | `grep -rnE 'gpt-5\.6\|GPT-5\.6\|deepseek\|mimo\|fable-5\|3\.8[ -][Ff]lash\|[Aa]rgon\|Gemini 3\.1\|omposer' bin scripts .claude AGENTS.md README.md CONTRIBUTING.md docs test` minus `docs/specs/` → the §9 sites plus `test/routing.test.js`, `test/registry-drift.test.js`. Other hits are unrelated: `composer.json`, third-party skill text, a citation in `/akili-specify` | `6fa086b` | A missed consumer (Low) | — |
| P-13 | The `grok` CLI does not list agents in `.cursor/agents/` | data-env | `grok inspect --json` in a scratch repository with one probe in each folder → only the `.grok/agents/` one, 2.0.25, 2026-12-23 | — (runtime) | F-2 sentence is wrong (Low) | — |
| P-14 | `agent` still starts the CLI, and that CLI is Grok | data-env | `agent --version` and `grok --version` → both `grok 2.0.25 … [unified]`, 2026-12-23 | — (runtime) | `cliSuggestion` changes (Low) | — |
| P-15 | The apps that read `.cursor/agents/` accept the P-9 slugs in `model:` | data-env | `UNVERIFIED — confirm at source before relying on it` | — | A wrapper needs another slug (Low: the doc says to confirm, and the wizard accepts any id) | JC, in the editor's Agents Window |
| P-16 | The Grok Build Plus plan has only Grok and Composer models; third-party models need Premium or above | data-env | <https://docs.grok.com/build/agents-window/models-and-pricing>, read 2026-12-23: "Plus includes Grok Build's own models only" | — | The Cursor T3 note, FR-4 *Cursor plan without third-party models* and the template sentence change (Low) | — |

## 14. Verification Plan

FR-1/FR-2/FR-11/FR-12: unit tests plus a CLI run over the fixtures. FR-3 to FR-6: tests over every host. FR-7/FR-8: grep and reading. Full suite before each review.
