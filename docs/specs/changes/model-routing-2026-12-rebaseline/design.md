# Design: Model Routing Rebaseline, December 2026

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Depth | Standard (re-checked in §12: matches) |
| Verified at | `6fa086b` unless a row says otherwise |
| Architecturally significant | No |
| Stack skills | `none — project conventions` |
| Phase 2 gate | see `judgment.md`; `auto-approved (pre-approved mode)` after its fixes |

## 2. Executive Summary

1. **Fence identity.** The answers file gains `sectionDigest`. With one, it alone decides whether the fence is untouched. Without one, the old body is also accepted if it equals the rendering of a frozen snapshot of the previous package.
2. **Data.** The registry, its doc table and the dial map move to §5.2.
3. **Prose.** Template, docs and rules follow.

## 3. Architecture Overview

| Component | After |
|---|---|
| `bin/routing.js` `buildPlan` | Passes the recorded digest, or `[current re-render, previous rendering]`, to the fence replacer; writes `sectionDigest`; extends the stale loop |
| `bin/routing.js` `replaceFencedSection` | Accepts a string or an array for `expectedBody`, and `opts.digest` |
| `bin/routing.js` `canonicalAnswers` | Also excludes `sectionDigest` |
| `bin/routing.js` `sectionContext` | Dial map from the registry, or the frozen literal for the previous rendering |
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
| Kept or omitted | On `refused …` and `skipped …`: the previous valid value, else no field |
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
- `cliSuggestion` for `cursor`: `grok — commands invoked as /akili-<name>` (with the existing backticks).
- **Notes** carry the reason a cell needs: OpenCode, the monthly allowance on Go (`($200/mo)`); Codex T1 and T3, `Astra where the plan allows`; Codex T6, `prefer cross-host dispatch`; Cursor T3, `*(≠ T2 — different vendor; third-party models need Premium or above)*`; Antigravity T6, `` `<CONFIRM ID>` vision ``.
- **Placeholders left:** one, Antigravity T6. Its third `tierPreference` slot exists for the drift test. Codex T4/T6, OpenCode T4 and all of Cursor lose theirs (P-6, P-7, P-9).

### 5.3 Previous rendering

The snapshot covers v2.34.0 to v2.50.0 (P-2). An older project whose fence it cannot reproduce still refuses, as today.

## 6. API Design

No new flag, token or exit code.

## 7. Dial map text

Header `| Dial | low | medium | high | xhigh / max |`, each rung backticked. Last cell for the packaged registry: `` `-xhigh` for Gemini Neon, Gemini Helium, Gemini Hydrogen; `-high` for every other family ``. Families appear in `models[]` order. With none: `` `-high` (no family serves `-xhigh`) ``.

## 8. Frontend / UX

n/a.

## 9. Contracts and sweep

| Site | Task |
|---|---|
| `docs/model-routing.md`: table and pin lines | T2 |
| `docs/model-routing.md`: all other prose | T3 |
| `.claude/commands/akili-constitution.md` Steps 8C and 8E | T4 |
| `docs/commands/akili-constitution.md`, `docs/cli.md`, `AGENTS.md` | T4 |
| `CHANGELOG.md` | T5 |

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
| DD-9 | Codex Sol on T1/T3/T4, Luna on T2/T5, Terra on T6 | Astra as default: Plus limits its options. Sol on T2: collapses author and auditor |
| DD-10 | Cursor keeps its key and label; ids come from `grok models` | A `grok` host key: JC deferred it |
| DD-11 | **Reverts** the retired ids as packaged picks | §11 |
| DD-12 | `fable` stays out of `models[]` | Adding it: it would be offered beside the defaults, and the doc says never a default. `fable@T1+T3` already works |

## 11. Reversion Challenge

| Reverted | What breaks | Addressed by |
|---|---|---|
| Retired ids | A plain re-run drops them from derivation, so tiers become placeholders and author ≠ auditor may read NOT satisfied | FR-10 names each retired id; FR-8 gives the commands |
| Re-render comparison once a digest exists | An older `AGENTS.md` restored from git is refused | Accepted: refusal shows the diff, `--force` resolves it |

## 12. Budget

| Measure | Estimate |
|---|---|
| Tasks | 5 |
| Authored lines | ~330 (code ~110, registry ~80, rules text and template ~140) |
| Review rounds | 9 (T1 2, T2 2, T3 2, T4 2, T5 1) |
| Reported only | tests ~450, prose ~300, copied ~270 plus generated fixtures |

## 13. Premise Ledger

**Count:** 13 rows. 12 verified, 1 `UNVERIFIED` (High 0, Low 1).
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
| P-12 | Consumers of packaged ids and the dial text | consumer | `grep -rnE 'gpt-5\.6\|GPT-5\.6\|deepseek\|mimo\|fable-5\|3\.8[ -][Ff]lash\|[Aa]rgon\|Gemini 3\.1\|omposer' bin scripts .claude AGENTS.md README.md CONTRIBUTING.md docs test` minus `docs/specs/` → the §9 sites plus `test/routing.test.js`, `test/registry-drift.test.js` | `6fa086b` | A missed consumer (Low) | — |
| P-13 | The `grok` CLI does not list agents in `.cursor/agents/` | data-env | `grok inspect --json` in a scratch repository with one probe in each folder → only the `.grok/agents/` one, 2.0.25, 2026-12-23 | — (runtime) | F-2 sentence is wrong (Low) | — |

## 14. Verification Plan

FR-1/FR-2: unit tests plus a CLI run over the fixtures. FR-3 to FR-6: tests over every host. FR-7/FR-8: grep and reading. Full suite before each review.
