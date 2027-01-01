# Capability-Tier Model Routing

AKILI is model-agnostic: no command, skill, or persona hardcodes a model. This document is the
**human-facing guidance** for choosing which model runs which AKILI-SPECS phase, so each phase runs on a
model matched to its dominant computational demand rather than one model doing everything.

Routing operates at two levels:

- **Enforced (subagents):** `/akili-constitution` Step 8E can bind the Implementer / Reviewer /
  Tester / Leader personas to models via **tool-native agent definitions** (see
  [Enforced routing](#enforced-routing-tool-native-agent-bindings)). This is where most tokens are
  spent and where author ≠ auditor becomes structural instead of aspirational.
- **Guided (main loop):** the session model can only be switched by you (Claude Code `/model`,
  OpenCode model selector). Commands emit a one-line **model checkpoint** when the phase's tier
  points to a different model than the current session, so the switch happens at the right moment.

Grok Bot has no routing wrappers: `akili routing` does not target it (see the CLI's [Grok Bot](cli.md#grok-bot---tool-grokbot) section).

Nothing here is injected into command frontmatter or the installer — see
[Cross-Tool Safety](#cross-tool-safety).

## Philosophy: criteria first, model second

Each AKILI-SPECS phase declares **what it needs** (deep reasoning, coding throughput, independent
judgment, large context, speed/cost, or vision) before anyone picks a model. The model is derived
from the need, not the reverse. The registry lists a principal model plus a fallback per tier.

### Guiding principles

- **Match the dominant demand.** Route by the single most important demand of the phase, not by
  "use the smartest model everywhere."
- **ARCHITECT = BUILDER.** The model family that reasons about the design should also implement it
  (`/akili-propose` and the `/akili-execute` Implementer share the workhorse family). Less information
  is lost between design and code.
- **author ≠ auditor.** The Reviewer / validator MUST run on a **different model** than the
  Implementer. An independent auditor catches what the author rationalized away.
- **Reserve deep-reasoning for propose, specify, verify & orchestrate.** The most expensive reasoning
  models earn their cost on architecture (`/akili-propose`), the spec artifacts including **task
  decomposition** (`/akili-specify` → requirements / design / `tasks.md`), final audit
  (`/akili-validate`, Reviewer), and **live orchestration** (the `/akili-execute` / `/akili-test`
  Leader — skill selection, FAIL adjudication, pivot) — not on bookkeeping. The Leader and the task
  decomposer qualify because they *decide* (how to break the work down, who does what), even though
  they write no production code; both are low-volume, so the deep model there is cheap insurance.
- **Fast & cheap for formatting & archive.** Summarizing closed work (`/akili-archive`) and pure
  setup/formatting steps are format-following jobs — speed and cost dominate; raw intelligence adds
  little. **Note:** partitioning a spec into `tasks.md` is *not* one of these — it is decomposition
  judgment (T1), not formatting.

## Capability tiers

Six tiers cover the genuinely distinct demands across the AKILI-SPECS pipeline without proliferating one
tier per phase (which would defeat the abstraction and churn on every model release).

| Tier | Definition |
|---|---|
| **T1 Architect** | Deep reasoning for architecture, trade-offs, and intent — "think hard before code." Also covers **live orchestration judgment**: task decomposition in flight, runtime skill selection for each worker, Reviewer-FAIL adjudication, result synthesis, and escalation/pivot calls. |
| **T2 Coder** | Maximum coding throughput and instruction-following for writing and editing code and tests. |
| **T3 Auditor** | Independent critical review — conformance, bug-finding, drift; must differ from the author model. |
| **T4 Context-Ingest** | Large-context absorption of legacy codebases and baseline docs — window size over depth. |
| **T5 Fast-Cheap** | Cheap, fast structured formatting and summarization where reasoning depth is not the bottleneck. |
| **T6 Multimodal** | Visual / UI-UX design reasoning over images, screenshots, and design references. |

## Phase → tier mapping

The `/akili-execute` triad is split because each role has a different demand — and because
author ≠ auditor makes the Implementer/Reviewer split a **correctness constraint**, not a
preference. The **Leader runs on the deep-reasoning tier (T1), not a cheap one**: it writes no code,
but it makes the highest-leverage calls in the run — how to decompose, **which skill each Implementer
loads**, whether a Reviewer FAIL means rework or escalation, and when to pivot. Those are low-volume,
high-leverage decisions (the master builder directing the site, choosing each worker's tool), so a
frontier model there is cheap insurance, not waste — a weak orchestrator with strong workers
poisons the whole run. `/akili-test` is split the same way: a T1 Leader orchestrates and selects
each Tester's skills while T2 Testers author the suites, and a Tester ideally runs on a different
model than the Implementer (author ≠ tester).

| Phase / Role | Tier(s) | Why |
|---|---|---|
| `/akili-constitution` | T4 + T1 | Ingest legacy code (long context), then reason to synthesize the baseline. |
| `/akili-propose` | T1 | Architecture and trade-offs — reserve the deep reasoner. |
| `/akili-quick` | T2 | A small, direct edit + light verification — no deep reasoning needed. |
| `/akili-specify` → requirements.md / design.md | T1 | Heavy reasoning + technical writing. |
| `/akili-specify` → tasks.md | T1 | **Task decomposition is where the design becomes executable** — bad boundaries, missing dependencies, or a vague scope poison every downstream Implementer (the master builder's blueprint: if the plan is wrong, no worker saves it). Reasoning, not formatting. |
| `/akili-specify` → UX/UI design | T6 | Only when visual design is in scope. |
| `/akili-execute` → **Leader** | T1 | Orchestration judgment — decomposition in flight, **runtime skill selection for each Implementer**, FAIL adjudication, synthesis, pivot. Writes no code, but this is reasoning, not dispatch. |
| `/akili-execute` → **Implementer** | T2 | Maximum coding. Shares the workhorse family with propose (ARCHITECT = BUILDER). |
| `/akili-execute` → **Reviewer** | T3 | Independent audit. **MUST resolve to a different model than the Implementer.** Conditional per-task on Review intensity (Step 2.3) — see below. |
| `/akili-execute` → **Verifier** (evidence re-run) | T5 | Mechanical re-execution of the task's verification commands, comparing outputs to what the Implementer reported — no judgment, so it routes to the cheapest tier even though, unlike the Reviewer, it runs on **every** task. |
| `/akili-test` → **Leader** | T1 | Orchestration judgment — partitions suites, **selects each Tester's skills**, adjudicates results; writes no tests. |
| `/akili-test` → **Tester(s)** | T2 | Test authoring + verification per suite. Prefer a different model than the Implementer (author ≠ tester). |
| `/akili-validate` | T3 | Deep conformance audit. |
| `/akili-audit` | T4 + T3 | Drift detection over large context, judged critically. |
| `/akili-archive` | T5 | Cheap, fast summarization of closed work. (Kaizen Learn sub-step: T3 optional.) |
| `/akili-resume` | T5 | File scanning + dashboard summarization — reasoning depth is not the bottleneck. |
| `/akili-seo` | T3 + T5 | Audit findings (T3) plus setup/formatting steps (T5). |

**author ≠ auditor enforcement.** In the registry, T2 (Coder) and T3 (Auditor) must resolve to
**different concrete models**. If they ever collapse to the same model, escalate the Reviewer one
tier (to the deeper reasoner) to preserve independence.

## Model registry

This is the single editable source of truth. Phases reference **tiers**; only this table names
models. When the packaged defaults change, edit this table together with
`.claude/templates/model-registry.json` (the roster `akili routing` reads — a drift test fails when
the two disagree); a project changes its own models by re-running `akili routing`, or by removing
the fence and editing its table by hand. *Registry updated: 2027-01.*

Any change to the packaged registry also needs a new `revision` and `updatedAt` in that file: a test
(`test/model-registry.test.js`) fails on a content change until the values it pins are updated. Unless
offline, a run can use a newer registry than the packaged one, from a
[remote file](#remote-registry-contract) or its cache.

> **Worked example — the Opus 5 release required zero edits to this table.** When Anthropic shipped
> Claude Opus 5, the `opus` alias moved to it on its own; T1/T3 followed automatically. That is the
> alias-first rule paying off (first row of the *Replacing a model* runbook: **do nothing**). The
> same held for Opus 5.5 and again for Opus 5.6, which `opus` resolves to as of 2026-12-23
> (<https://code.claude.com/docs/en/model-config>). What a new generation *does* require is
> re-reading the **Effort dial** and the behavioural notes below — the tier mapping survives model
> churn, but the per-task effort defaults and the prompt-level guardrails do not.

**Alias-first rule: never pin a dated model name where a floating alias exists.** Claude Code's
`opus` / `sonnet` / `haiku` aliases always resolve to the latest version of each family — when
Anthropic ships a new generation, an alias-based registry needs **zero edits**. Pin a dated ID only
when you deliberately need to freeze a version, and record why next to the pin. OpenCode slugs are
concrete (no alias mechanism), which is why they carry the Fallback column and the drift check
below.

| Tier | Claude Code | OpenCode Go (monthly allowance on Go) | Antigravity (family · effort ID) | Codex | Cursor (model ID) | Grok CLI (model ID) | Fallback |
|---|---|---|---|---|---|---|---|
| **T1 Architect** | `opus` *(alias — always latest)* | `opencode-go/glm-5.4` ($15/mo) | Gemini Neon (High) — `gemini-4-neon-high` | Sol; Astra where the plan allows | `grok-4.7` | `grok-4.7` | `sonnet` (Claude Code) · `opencode-go/glm-5.3` (OpenCode) · `gemini-4-carbon-high` (Antigravity) · `gpt-6.1-terra` (Codex) · `claude-opus-5-6` (Cursor) · `claude-opus-5-6` (Grok CLI) |
| **T2 Coder** | `sonnet` | `opencode-go/deepseek-v4.1-flash` ($100/mo) | Gemini Helium (Medium) — `gemini-helium-medium` | Luna | `composer-2.5` | `composer-2.5` | `haiku` (Claude Code) · `opencode-go/glm-5.3-flash` (OpenCode) · `gemini-4-hydrogen-medium` (Antigravity) · `gpt-6.1-terra` (Codex) · `grok-4.7` (Cursor) · `grok-4.7` (Grok CLI) |
| **T3 Auditor** *(≠ T2)* | `opus` *(must differ from T2)* | `opencode-go/glm-5.4` ($15/mo) | Gemini Neon (High) — `gemini-4-neon-high` | Sol; Astra where the plan allows | `claude-opus-5-6` *(≠ T2; third-party models need Premium or above)* | `claude-opus-5-6` *(≠ T2; third-party models need Premium or above)* | `sonnet` (Claude Code) · `opencode-go/glm-5.3` (OpenCode) · `claude-sonnet-5-5-high` (Antigravity) · `gpt-6.1-terra` (Codex) · `gpt-6.2-sol` (Cursor) · `gpt-6.2-sol` (Grok CLI) |
| **T4 Context-Ingest** | `sonnet` (long context) | `opencode-go/deepseek-v4.1-flash` ($100/mo) | Gemini Helium (High) — `gemini-helium-high` | Sol | `grok-4.7` | `grok-4.7` | `opus` (Claude Code) · `opencode-go/mimo-v2.6-flash` (OpenCode) · `gemini-4-hydrogen-high` (Antigravity) · `gpt-6.1-terra` (Codex) · `claude-sonnet-5-6` (Cursor) · `claude-opus-5-6` (Grok CLI) |
| **T5 Fast-Cheap** | `haiku` | `opencode-go/hy4-flash` ($100/mo) | Gemini Helium (Low) — `gemini-helium-low` | Luna | `composer-2.5` | `composer-2.5` | `sonnet` (Claude Code) · `opencode-go/qwen3.8-flash` (OpenCode) · `gemini-4-hydrogen-low` (Antigravity) · `gemini-helium` (Cursor) · `gemini-helium` (Grok CLI) |
| **T6 Multimodal** | `sonnet` (vision) | `opencode-go/kimi-k3.1-pro` ($60/mo) | Gemini Neon (High) — `gemini-4-neon-high` `<CONFIRM ID>` vision | Terra — prefer cross-host dispatch | `gemini-helium` | `gemini-helium` | `opus` (Claude Code) · `opencode-go/glm-5.3-flash` (OpenCode) · `gemini-helium-high` (Antigravity) · `gpt-6.2-sol` (Codex) · `grok-4.7` (Cursor) · `grok-4.7` (Grok CLI) |

**The dollar figure in an OpenCode cell is what the Go plan covers in a month if you use only that
model.** Paid models share one allowance, so the figures do not add up. T4's two models have a 1M
context window, and T6's two accept images. **Pins:** Claude Code aliases ←
<https://code.claude.com/docs/en/model-config> (**Last verified: 2026-12-23**); OpenCode ids and
allowances ← <https://opencode.ai/docs/go> and <https://opencode.ai/inference/go/v1/models>
(**Last verified: 2027-01-01**); Antigravity IDs ← `agy models` (**Last verified: 2026-12-23**);
Codex families ← <https://learn.chatgpt.com/docs/models> (**Last verified: 2026-12-23**), with the
plan-gating paragraph below; Cursor IDs ← `grok models` (grok 2.0.25, signed in with cursor.com) and
<https://docs.grok.com/build/agents-window/subagents>, plan limits ←
<https://docs.grok.com/build/agents-window/models-and-pricing> (**Last verified: 2026-12-23**) — a
multi-vendor roster: the Plus plan has only Grok and Composer models, and third-party ones need
Premium or above. Grok CLI ids ← `grok models` (grok 2.0.25, **Last verified: 2026-12-26**). The Grok
CLI picks equal the Cursor column's; only the T4 fallback differs (`claude-opus-5-6`, because
`grok models` does not list `claude-sonnet-5-6`).

**The dollar figures are not request counts.** At most 20 % of the allowance can be spent in 5 hours
and 50 % in a week (<https://opencode.ai/docs/go>), and DeepSeek models carry a 2x multiplier in peak
hours (<https://opencode.ai/inference/go/v1/models>). **Last verified: 2026-12-23** for both.

**The Antigravity column names concrete effort-IDs, confirmed against the live roster.** Its picker
moves faster than this document, so every ID above is re-read from `agy models` rather than assumed
from a UI label — the same treatment any concrete, alias-free identifier gets under the alias-first
rule above. Confirm the family + effort mapping at `/akili-constitution` Step 8C with the same
command. T6's vision path carries `<CONFIRM ID>` because the roster does not label a model
vision-specific — see *Cross-host dispatch* for confirming the vision path per project rather than
assuming this column is automatically the strongest for it.

**The Codex column names families, not slugs — same rule, a different reason.** Codex ships versioned
names (`gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`) rather than a floating alias
like `opus`, so the table names the family and the project confirms the slug on its own `/model`
roster at `/akili-constitution` Step 8C. The slugs come from the vendor page
(<https://learn.chatgpt.com/docs/models>, **Last verified: 2026-12-23**), not from a live roster.
GPT-5.6 Sol and Terra left the picker on 2026-12-02.

**Plan gating: Sol and Astra depend on the account.** The page lists Sol for Plus, Pro, Business,
Enterprise and Edu; which plans include Terra is unconfirmed, so check `/model`. If the account
rejects Sol, route to Terra (T1, T3, T4, T6) and Luna (T2, T5), which keeps author ≠ auditor:

```bash
akili routing --models codex=gpt-6.1-terra,gpt-6-luna --yes
```

If the project does not route Codex yet, add `--hosts` with every recorded host plus `codex` (for
example `--hosts claude,codex`): a host left out is no longer managed by later runs. The same holds
for any `--models` command here. Add `--force` to replace existing wrapper files.

*History, 2026-09-17 (codex-cli 0.154.0, ChatGPT-account login):* `gpt-5.6-terra` and
`gpt-5.6-luna` were accepted, `gpt-6-astra` and `gpt-5.6-sol` were rejected.

### Why these models

**Claude Code.** The top-family alias (`opus`) carries the tightest plan rate limits, so it is
**reserved for T1 (propose, specify reasoning, and the `/akili-execute` / `/akili-test` Leader) and
T3 (validate, review)** — the phases that most reward deep reasoning. The Leader sits here despite
writing no code: it *delegates*, so its opus token volume is small, but its calls (skill selection,
FAIL adjudication, pivot) gate the whole run — low volume, high leverage. **`sonnet` is the
workhorse** for coding (T2), large-context ingestion (T4), and vision (T6). **`haiku`** handles
fast/cheap formatting and summarization (T5) — `/akili-archive` and pure setup steps, **not** the
live orchestrator and **not** task decomposition. This concentrates the scarce top-tier budget on
architecture, task decomposition, orchestration judgment, and audit — the low-volume, high-leverage
decisions — while the high-volume execution (Implementers, Testers) stays on the `sonnet` workhorse. Because these are aliases, the mapping survives model generations
unchanged (e.g. when the top family moves from one generation to the next, `opus` follows it).
A frontier model above Opus is available through the `fable` alias for T1/T3 — see
**Frontier escalation tier** below.

**Rate limits are per-generation, not per-family.** A new Opus generation draws on its **own**
quota rather than inheriting the previous generation's pool — Opus 5, for instance, did not share
the combined Opus 4.x bucket when it shipped. So moving T1/T3 onto a newer Opus neither frees headroom on the old
pool nor inherits it: check the new generation's limits before shifting volume onto it. The
"reserve the top tier for T1/T3" rule holds regardless — it is about *where the budget earns its
cost*, not about which pool the budget comes from.

**OpenCode Go.** The pick is volume at each model's own limit: monthly allowance ÷ list price. No
benchmark score enters it. T1 and T3 are the exception, explained in their bullet. Ids, allowances,
context windows and image input were read on 2027-01-01 from the two OpenCode pins above; confirm them
against your own OpenCode configuration.

- **GLM 5.4 → T1 Architect, T3 Auditor.** The newer GLM flagship, picked for its generation and not
  for volume. Per 1M tokens it costs the same as GLM 5.3: $1.40 input, $4.40 output, $0.26 cache read.
  The included usage is **not** the same: on the Go plan the model list reports a monthly allowance of
  $15 for GLM 5.4 and $200 for GLM 5.3, so GLM 5.4 reaches its limit about 13 times sooner. It also
  puts the auditor on a different vendor from the DeepSeek author.
- **GLM 5.3 is the first T1 and T3 fallback, then DeepSeek V4 Pro** ($15 allowance at $0.66 input).
  When volume matters more, leave `opencode-go/glm-5.4` out of the host's `--models` list: GLM 5.3
  then leads both tiers.
- **DeepSeek V4.1 Flash → T2 Coder, T4 Context-Ingest.** $100 allowance, 1M context window.
- **Hy4 Flash → T5 Fast-Cheap.** $100 allowance.
- **Kimi K3.1 Pro → T6 Multimodal.** $60 allowance, accepts images. V4.1 Flash accepts them too, but
  T6 is low volume and rewards the stronger model.
- **Fallbacks for T2, T4, T5 and T6 come from another vendor** than the default, so one vendor's
  outage has an escape.

**Antigravity.** **Gemini Neon** takes T1, T3 and T6, and **Gemini Helium** takes the volume tiers T2,
T4 and T5 (`agy models`, agy 1.6.3, **Last verified: 2026-12-23**). Carbon, Hydrogen and Claude Sonnet
5.5 are the fallbacks. T6 keeps `<CONFIRM ID>` because Antigravity's own page does not say which
models take images.

| Models | Antigravity plans (<https://antigravity.google/docs/models>, **Last verified: 2026-12-23**) |
|---|---|
| Helium, Hydrogen | All plans |
| Neon, Carbon | Paid Pro and device trials, Ultra, Enterprise |
| Claude Sonnet 5.5 | Non-trial paid Pro, Ultra, Enterprise |
| Argon | Enterprise only |

On a plan with only Helium and Hydrogen, list only those ids in `--models`: T1 becomes Helium, T3
becomes Hydrogen, and author ≠ auditor holds.

**A wrapper names `flash` or `pro`, never a model id, and the host fixes the effort.** A subagent's
`model` accepts only `inherit`, `flash` and `pro`. In a live probe on 2026-12-23, `pro` ran
`gemini-helium-tiered-xhigh` and `flash` ran `gemini-4-hydrogen-tiered-high`, so Helium ids bind `pro`
and Hydrogen ids bind `flash`; the tier's own rung (Medium for T2) does not reach the wrapper. The
vendor page does not state this binding, so it can change. Neon, Carbon and Claude ids have no wrapper
value (on 2026-10-18 `agy plugin validate` rejected all 16 candidate values it was given).

**The wrapper value follows one rule per role.** The wrapper's value can differ from the table's model:
the table names what the tier wants, the wrapper names what the host accepts.

| Role | `model:` value |
|---|---|
| Leader | `inherit`, for every T1 pick. It follows the session, so start the session on the T1 model |
| Implementer, Tester | The tier value of the T2 pick; none (Neon, Carbon, Claude, unknown id) skips the role with a reason |
| Reviewer | The T3 pick's tier value. When it has none, the first value in the roster that differs from the Implementer's, looking at the T3 candidates and then the rest. None: skipped, and the report says which family (Hydrogen or Helium) to add |

A Reviewer never takes the Implementer's value or `inherit`. On the packaged roster that gives Leader
`inherit`, Implementer and Tester `pro`, Reviewer `flash`, although the table shows Neon for T1 and T3.
Which model `pro` and `flash` run on agy 1.6.4 is `UNVERIFIED` (the 2026-12-23 probe above was on
1.6.3).

**Argon is no longer a pick; use Carbon.** Antigravity's page lists it for Enterprise only, and
Google's model page says "`gemini-4-argon` is deprecated and is no longer available to select in
Google AI Studio." Since 2026-12-15, API requests to it from existing projects route to
`gemini-4-carbon`, and new projects cannot call it (<https://aistudio.google.com/docs/models>,
**Last verified: 2026-12-23**).

**Codex.** **Sol → T1, T3, T4** (its default window is 500,000 tokens), **Luna → T2, T5**, **Terra →
T6**, because the page credits it with "visual understanding". Sources and plan limits are in the two
Codex paragraphs above. Author ≠ auditor holds by role (Sol ≠ Luna) inside one vendor; if that reads
as too thin, send the Reviewer to another host. For real UI/UX design work prefer *Cross-host
dispatch* to Claude Code (`sonnet`, vision) or Antigravity (Gemini Neon, `<CONFIRM ID>`).

**Cursor (now Grok Build).** The product's docs and CLI are now Grok Build; AKILI's host key and
column stay `cursor`. The roster spans vendors, so **author ≠ auditor can cross vendors inside a
single host**: Composer writes, Claude Opus audits, Grok takes T1 and T4. The Plus plan has only Grok
and Composer models; on it, route `--models cursor=grok-4.7,composer-2.5`, which puts the Reviewer on
Grok. The IDs come from `grok models` (grok 2.0.25, **Last verified: 2026-12-23**). Whether the
editor's Agents Window accepts the same IDs in a wrapper's `model:` is unconfirmed, so check its picker.

### Frontier escalation tier (opt-in, never a default)

Claude **Fable 5.2** sits above Opus. Claude Code's `fable` alias resolves to it, with default effort
`medium` there (<https://code.claude.com/docs/en/model-config>) and `high` on the API. It costs
**$8 / $40** per 1M in/out, 2x the $4 / $20 of Opus 5.6, and has a 1M context window
(<https://platform.claude.com/docs/en/about-claude/models/overview>). **Last verified: 2026-12-23**
for both. It is **never a
default** and **never in T2** (the high-volume fan-out): it only earns its cost where token volume is
low and the decision gates the whole run, which is T1 (Architect + the execute/test Leader) and T3.

**Each Opus generation raises the bar for escalating.** Treat escalation as a decision to
**re-justify on every generation**, not a standing configuration: try the current `opus` at `xhigh` or
`max` first — this trial **is** the measured-gain case *Opus specifics* asks for, not an exception to
it — and escalate only if a concrete spec demonstrably fails there.

| Slot | Default (alias) | Frontier escalation | Fallback |
|---|---|---|---|
| **T1 Architect / Leader** | `opus` | `fable` *(record the reason)* | `opus` |
| **T3 Auditor** | `opus` *(≠ T2)* | `fable`, or a different-lab slug | `opus` / `sonnet` |

- **Turn it on** with `akili routing --models claude=opus,sonnet,haiku,fable@T1+T3 --yes`.
- **Pin `claude-fable-5-2` only to freeze that version**, and record why. A pin brings back the
  maintenance the alias spares you.
- **Keep the fallback to `opus`.** Under zero data retention, check first: Fable 5.2 and Opus 5.6
  both require 30-day retention unless the organization qualifies
  (<https://platform.claude.com/docs/en/manage-claude/api-and-data-retention>, **Last verified:
  2026-12-23**). Two notes recorded for Fable 5, not re-read for 5.2: turns can take
  minutes, and over-prescribed `.agents/*` personas can *reduce* its output quality.

**Refusal classifiers are no longer a Fable-only concern.** Current-generation Opus ships elevated
bio/cyber safeguards of its own and can decline a request outright (`stop_reason: "refusal"`, [Opus 5.6
guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6),
read 2026-12-23), so a security-adjacent spec may
stall the Implementer or Reviewer on **either** tier. Plan for it at the methodology level rather
than treating it as an escalation-only risk: when a spec is security-adjacent, say so in the task
brief, and treat a declined task as a **Pivot Protocol** case (record it in `execution.md` and
escalate to the user) — never as a Reviewer `FAIL` to be reworked, since rework cannot fix a refusal.

**Cross-family author ≠ auditor.** A *different-lab* auditor pairs well with a Claude author: keep the
Implementer on `sonnet` and dispatch the Reviewer to a GLM, Kimi or DeepSeek OpenCode slug (or
vice-versa). Different training lineages mean different blind spots, making the independent review
genuinely stronger than same-family-different-size.

## Effort dial (second dimension — tune within a tier)

The registry picks the **tier** (which model). **Effort** is the orthogonal dial for *how hard that
model thinks on a given task*. The tier is per-phase/role and stable; effort is **per-task and
dynamic** — the same T2 `sonnet` should run a trivial rename at `low` and a concurrency fix at
`xhigh`. Whoever spawns the worker sets it: in `/akili-execute` and `/akili-test` that is the
**Leader**, alongside its skill selection (same master-builder judgment — which tier, which skill,
how hard it thinks).

**Antigravity carries effort in the ID, not in a separate setting.** The dial maps onto the suffix,
and `akili routing` writes this same map into each project:

| Dial | low | medium | high | xhigh / max |
|---|---|---|---|---|
| Antigravity suffix | `-low` | `-medium` | `-high` | `-xhigh` for Gemini Neon, Gemini Helium, Gemini Hydrogen; `-high` for every other family |

The columns name rungs, not what is packaged: Neon is packaged only as `-high` and `-xhigh`, and
Carbon only as `-high`; `agy models` lists their lower rungs too. The dial applies to a model you select yourself, not to a `flash` or `pro` wrapper,
whose effort the host fixes. Confirm the exact ID with `agy models` at Step 8C.

**Cursor binds effort as a bracket on the model ID** (`[effort=<rung>]`) in the Step 8E wrapper: `low`
and `medium` map to themselves, and `high` / `xhigh` / `max` map to `[effort=high]` `<CONFIRM>`. A
model whose picker shows no effort parameter takes no bracket. No packaged Cursor ID has a confirmed
rung, so `akili routing` writes no bracket for them. The syntax was read on 2026-10-01 at
<https://cursor.com/docs/context/subagents>; those pages now redirect to Grok Build.

**Why it matters — the intelligence↔cost curve is steeply diminishing at the top.** Historical
measurement, recorded here on 2026-07-24 (GPT-5.6 Sol, Artificial Analysis Intelligence Index):

| Effort | Intelligence | Cost/task | vs. `max` |
|---|---|---|---|
| `max` | 59 | $1.04 | — |
| `xhigh` | 58 | $0.68 | −1 pt, −35% cost |
| `high` | 56 | $0.45 | −3 pts, −57% cost |
| `medium` | 54 | $0.31 | **−5 pts (−8%), −70% cost** |

There, `medium`/`high` captured ~90–95% of the intelligence at ~30–45% of the cost; `max`/`xhigh` paid
a large premium for a few points. Reserve `xhigh`/`max` for genuinely hard work.

**Effort policy — by task signal:**

| Signal | Effort |
|---|---|
| Trivial / mechanical (copy, rename, style) | `low` |
| Standard task, clear scope | `medium` |
| Complex (algorithm, concurrency, security, ambiguity) | `xhigh` |
| Correctness-critical (can't be wrong, hard to revert) | `max` |

**Default effort by role** (starting point before flexing):

| Role / Phase | Default effort |
|---|---|
| T1 `/akili-propose` / `/akili-specify` (incl. `tasks.md` decomposition) / **Leader** | `high` (`xhigh` if architecturally significant) |
| T2 **Implementer / Tester** | `medium` — flex by task |
| T3 **Reviewer** / `/akili-validate` | `high` (auditor thoroughness) |
| T5 `/akili-archive` / setup steps | `low` |

Where a model family deviates from these defaults, see *Sonnet specifics* / *Opus specifics* below.

**Re-baseline these defaults on every model generation — the tier mapping survives model churn, the
effort defaults do not.** The table above is calibrated for AKILI's shape: tasks arrive *already
decomposed and spec-bounded* from `/akili-specify`, which is exactly the case where a mid-range
effort holds up. Vendor guidance for a frontier model is written for the opposite case — one
open-ended agentic request with no spec. For Claude Opus 5.6 that starting point is **`medium`**, its
default ([Prompting Claude Opus
5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6),
read 2026-12-23). Whether AKILI's own T1/T3 `high` default still earns its cost **awaits the sweep**
below. The reconciliation:

- **Sweep, don't assume.** On a new generation, run the same spec at `medium`, `high`, and `xhigh`
  and keep the cheapest level whose Reviewer outcome holds. Effort defaults inherited from a
  previous generation are a guess, not a measurement.
- **Newer generations get more out of the low end, not less.** Each Opus generation has made
  `low`/`medium` stronger relative to its own ceiling — so the sweep usually confirms the T2
  `medium` default rather than pushing it up. Raise the Implementer to `xhigh` for the task
  signals in the policy table above, not by default.
- **Where a task arrives under-specified** — a `[~]` resume with thin `execution.md` context, or a
  Pivot Protocol retry — thin context is itself the condition that costs the most from
  under-thinking, on any generation. Start it at `high`/`xhigh`.

**Effort is not a verbosity dial.** On current-generation models, lowering effort does **not**
reliably shorten user-facing output — it changes how much the model *thinks*, not how much it
*writes*. If an Implementer's report or a Leader's narration is too long, fix it in the brief
(`caveman` for transient agent output, `cognitive-doc-design` for artifacts), never by dropping
effort — that buys verbose output *and* shallower reasoning. The same applies in reverse: raising
effort to get a more thorough **document** is the wrong lever; ask for the depth explicitly.

**Escalate effort on rework.** In the `/akili-execute` rework loop, a Reviewer `FAIL` bumps effort
one level on the retry (attempt 1 `medium` → attempt 2 `high` → attempt 3 `xhigh`) — cheap (only
when it already failed) and it targets the usual cause (under-thinking, not missing instructions).

**Tier ↔ effort interaction — don't `max` a cheaper tier.** Maxing a lower tier erodes its cost
advantage. Historical illustration from the **4.8 generation** — kept because the numbers
were measured, not because that ladder is current: Sonnet 5 at `max` (53 intel / $1.53) approached
Opus 4.8 at `max` (56 intel / $1.80) — near-Opus price for below-Opus intelligence. The rule the
figures demonstrate is stable across generations: if
you find yourself wanting a cheaper tier at `max`, escalate the **tier** (to `opus` at
`high`/`medium`) instead of the effort.

**Sonnet specifics.** Sonnet respects effort strictly, especially at the low end — at `low`/`medium`
it scopes work to exactly what was asked. If you see shallow reasoning on a hard problem, **raise
the effort, don't prompt around it**. `high` is the default sweet spot; give `max_tokens` headroom
at `xhigh`/`max` (thinking consumes the budget — too tight truncates with `stop_reason: max_tokens`).

**Opus specifics.** Start Opus 5.6 at **`medium`**. Effort names are **not portable across
generations**: "A level doesn't produce the same amount of thinking as it does on Claude Opus 5.5, so
test several on your own tasks, including `low`." The guide does not say when to use `xhigh` or `max`;
AKILI reserves them for a task where the gain has been **measured** — the *Frontier escalation tier*
trial above is exactly that measurement. On output room it says: "For agentic coding, set
`max_tokens` to 128,000 and stream the response." Thinking counts toward that limit.
Source: the Opus 5.6 guide linked above, read 2026-12-23. The Opus 5.5 guide,
fetched 2026-09-29, added that to get less thinking you **lower the effort level first**, before
prompting for it.

**AKILI-measured: none yet (2026-09-29)** — update this line once the first AKILI sweep (*Sweep,
don't assume*, above) confirms or revises the `medium` starting point on a real spec.

Two consequences carry over unchanged from the previous generation, and neither depends on the old
higher starting point: (1) the **rework bump** (above) is the cheapest place to spend effort, since
it only fires after a failure; and (2) `max` is for the correctness-critical and latency-insensitive
case only — it can overthink a routine task and is where diminishing returns bite hardest.

## Time signals (harness capability, optional)

Some harnesses can append a line such as `elapsed 340s / 1200s` to every message returned to the
model, so the model can see how much of its time budget remains without asking. This is a
**harness capability, not a prompt instruction** — nothing in a system prompt or persona can produce
this line; only the harness that owns the turn loop can inject it, because only the harness knows
elapsed wall-clock time and any external budget.

- **Format.** `elapsed <n>s / <budget>s` (or an equivalent the harness already emits), appended to
  the content the model sees on its next turn — never asked of the model to compute or restate.
- **Advisory, not a hard stop.** The signal tells the model a budget exists; it does not enforce
  one. A harness that needs a hard stop still needs its own timeout — the signal alone cannot cut a
  turn off.
- **Exclude the Reviewer.** Do not attach a time signal to a Reviewer's turn: under time pressure a
  model searches and verifies less, which is exactly the failure mode the Reviewer exists to catch.
  A time-pressured auditor is a weaker auditor.
- **Fallback for a harness that can show elapsed time but not a budget.** If the harness can report
  elapsed time but has no budget to predict, it should say so plainly (e.g. `elapsed 340s, no budget
  set`) rather than fabricate a total — a fabricated budget is worse than none.

**No AKILI persona or command emits or consumes this line.** It is documented here for a maintainer
wiring a custom harness, not for the packaged personas, which name nothing about it.

Source: [Prompting Claude Opus
5.5](https://platform.claude.com/docs/es/build-with-claude/prompt-engineering/prompting-claude-opus-5-5),
fetched 2026-09-29.

## Review intensity (third dimension)

`/akili-execute` Step 2.3 adds a **third routing dimension** beside tier (which model) and effort
(how hard it thinks): whether a conformance Reviewer is owed for a given task at all. The
predicate and its overrides are defined once, in that step — this document only routes what runs
when it does, and describes the outcome without restating the predicate.

- **The Implementer still defaults to T2**, whether or not its task turns out to earn a skip;
  review intensity changes whether a Reviewer follows, never which tier writes the code. Any
  escalation above T2 is recorded in `execution.md` with a one-line reason, the same shape skill
  deviations already use (`leader.md` → *Delegation Discipline*).
- **A conformance Reviewer, when one runs, still resolves to `≠ T2`** — review intensity decides
  *whether* the Reviewer is owed, never which model audits when it is. Where none runs, the
  existing `REVIEW_WAIVED` bookkeeping does not apply either: the task closes under a
  `REVIEW_SKIPPED` record instead, a gate the predicate proved was never owed rather than one that
  was owed and lost.
- **The evidence re-run maps to T5 Fast-Cheap** (row above) precisely because it is mechanical
  re-execution and comparison, never a judgment call — whether performed inline by the Leader or
  by a spawned Verifier, and whatever review intensity decides for the Reviewer.

## Enforced routing (tool-native agent bindings)

The `/akili-execute` and `/akili-test` fan-out (Implementer, Reviewer, Testers) is where most
tokens are spent — and a generic subagent **inherits the session model**, which silently breaks
author ≠ auditor when the whole session runs on one model. Every supported host supports a `model`
field on **agent definitions** (never on commands), so `/akili-constitution` Step 8E binds the
personas there:

| Tool | Native agent location | Model value |
|---|---|---|
| Claude Code | `.claude/agents/akili-{leader,implementer,reviewer,tester}.md` (project-level) | Alias from the registry (`model: sonnet`, `model: opus`, `model: haiku`) |
| OpenCode | Project agent config (`.opencode/agent/*.md` or the `agent` block of `opencode.json`, per your OpenCode version) | Provider slug from the registry (`model: opencode-go/deepseek-v4.1-flash`) |
| Antigravity | `.agents/agents/akili-{leader,implementer,reviewer,tester}/agent.md` (project-level; flat `.agents/agents/<name>.md` is equivalent) | A tier value, never an ID: Leader `inherit`; the others `pro` (Helium) or `flash` (Hydrogen), by the per-role rule in *Why these models* above |
| Grok CLI | `.grok/agents/akili-{leader,implementer,reviewer,tester}.md` (project-level) | `model:` the registry's Grok CLI id; the Reviewer alone adds `tools: read_file, grep, list_dir`; no effort rung |
| Codex | `.codex/agents/akili-{leader,implementer,reviewer,tester}.toml` (project-level) | `model =` from the registry's Codex column, plus `model_reasoning_effort =` — see below |
| Cursor | `.cursor/agents/akili-{leader,implementer,reviewer,tester}.md` (project-level; the `grok` CLI does not read this folder — see below) | `model:` a concrete ID from the registry's Cursor column, with `[effort=…]` only for a confirmed rung; the Reviewer wrapper alone adds `readonly: true` — see below |

**Antigravity binds more than the model — and the nesting is not optional.** Two corrections to
what this document previously stated. First, agents are discovered under **`.agents/agents/`**, so a
persona left at `.agents/<role>.md` is invisible to it; that path is the whole reason the personas
appear to be ignored. Second, this host was recorded here as having no per-agent model binding —
it does, alongside three fields the other hosts have no equivalent for:

| Field | Effect |
|---|---|
| `subagent: true` | **Required** for the Leader to reach the wrapper via `invoke_subagent`. Omit it and the wrapper exists but can never be dispatched |
| `mainAgent: false` | Keeps Implementer / Reviewer / Tester out of the primary-agent picker — they are dispatch targets only |
| `tools: [...]` | A per-agent tool allow-list |

`tools` is the consequential one: it turns the Reviewer's **read-only role from an instruction into
a restriction**, so `author ≠ auditor` gains a second structural guarantee — the auditor not only
runs on a different model, it *cannot write*. Use it on the Reviewer alone, and only with tool names
confirmed against the user's version: the vendor documents that an unmapped or misspelled name
**hangs the subagent process**, which fails silently instead of erroring. When the names cannot be
confirmed, omit `tools` and keep the Reviewer read-only by instruction — a hung Reviewer is worse
than an unenforced one.

Each wrapper is thin: frontmatter (`name`, `description`, `model`) plus a body that instructs the
agent to read and fully adopt the corresponding `.agents/<role>.md` persona. The persona files in
`.agents/` remain the tool-agnostic source of truth; the wrappers only add the model binding.
`/akili-execute` and `/akili-test` prefer these named agents when they exist and fall back to
generic subagents seeded with the persona content when they don't.

**author ≠ auditor becomes structural:** `akili-reviewer` is pinned to a different model than
`akili-implementer` in the wrapper files themselves — no human discipline required. `akili routing`
compares the Reviewer with the Implementer file that will be on disk after the run, including one kept
because `--force` was not given; if the two models match, it skips the Reviewer and names that file.

**Codex binds effort as a native wrapper field, not a runtime instruction.**
`.codex/agents/akili-<role>.toml` carries `model_reasoning_effort` alongside `model` — the second
dial lives inside the same file, unlike Claude Code and OpenCode where effort is set per call. Map
the AKILI effort dial onto the field directly:

| AKILI dial | `model_reasoning_effort` |
|---|---|
| `low` | `low` |
| `medium` | `medium` |
| `high` | `high` |
| `xhigh` | `xhigh` |
| `max` | `max` |

*History, 2026-09-17 (codex-cli 0.154.0):* `-c model_reasoning_effort=<v>` accepted all six rungs —
`low`, `medium`, `high`, `xhigh`, `max`, `ultra` — on `gpt-5.6-luna`. AKILI maps no rung to `ultra`.
There was no standalone `/reasoning` command: `/model` "choose[s] the active model (and reasoning
effort, when available)" in one prompt (<https://learn.chatgpt.com/docs/cli/slash-commands>, read
2026-09-17).

**Do not count on `sandbox_mode` to make the Codex Reviewer read-only.** `akili routing` still writes
`sandbox_mode = "read-only"` in the Reviewer wrapper, but the vendor page now lists it among settings
that "don't override the parent configuration when placed in a custom agent file"
(<https://learn.chatgpt.com/docs/agent-configuration/subagents>, read 2026-12-23). Treat that Reviewer
as read-only by instruction. The denied write observed on 2026-09-17 (codex-cli 0.154.0) came from a
whole session run with that sandbox, not from an agent file.

**Grok CLI wrappers carry caveats.** `akili routing` writes `.grok/agents/`, which grok prefers over a
same-named `.claude/agents/` file (`grok inspect`, grok 2.0.25). A `[subagents.models]` pin wins over the
wrapper's `model:`, and grok's guide says that with *Subagent model inheritance* on and only xAI models in
the picker, "subagents then always inherit the parent's model"; the packaged roster includes other
vendors' models. `UNVERIFIED`: that grok runs a subagent on the model its wrapper names, that a pin wins
over it, that grok enforces the `tools:` list, and what grok does with a Claude alias in a
`.claude/agents/` wrapper it also sees. Check the model a Reviewer run reports, and treat the Reviewer as
read-only by instruction. Observed on 2026-12-31 (grok 2.0.31): the Reviewer can reach MCP tools through
`CallDynamicTool`, external MCP servers included. Its read-only scope covers project files only; it is not a
fully read-only sandbox. Run reviews with no write-capable connectors or MCP servers active.

**Cursor binds the Reviewer's guarantee through a `readonly` field, but only where the wrapper is
read.** The `grok` CLI reads `.grok/agents/`, not `.cursor/agents/` (`grok inspect`, grok 2.0.25,
2026-12-23). In that CLI neither the model binding nor `readonly` of a Cursor wrapper applies; select
the Grok CLI host to bind the roles there. For the apps that do read the folder, the subagents
page as read on 2026-10-01 (<https://cursor.com/docs/context/subagents>) said that `readonly: true`
means "restricted write permissions (no file edits, no state-changing shell commands)", that
`.cursor/` wins a name clash with `.claude/agents/` and `.codex/agents/`, and that "the main
agent and its direct subagents can launch subagents, but a subagent launched by another subagent
can't launch further ones" — the one-level ceiling the Leader's spawn step assumes.
**`UNVERIFIED — confirm at source before relying on it`:** what Cursor does with a Claude Code alias
(`model: opus`) in a `.claude/agents/` wrapper when no `.cursor/agents/` set exists for the project.

## Cross-host dispatch

Everything above assumes **one active host per session**: you are in Claude Code, so you read the
Claude Code column. That assumption is no longer universal. Agent orchestrators (Orca and its kind)
let a coordinator in one host launch a worker in **another** host, hand it a task, wait for a
structured completion message, and review the result — without the human leaving the coordinator.

> **The host column is a property of the *dispatch*, not of the session.**
> A coordinator reads **its own** column for its own reasoning, and the **worker's** column when
> deciding where to send the work. The columns are not alternatives chosen at install time; they
> are doors that are all open at once.

**This reorders the fallback rule.** The `Fallback` column was written for a closed host: *if the
right model is not available here, degrade to a lesser one here*. When a dispatcher is present,
that ordering inverts:

> **Reach across hosts before degrading within one.** The right model behind one extra spawn
> usually beats a weaker model in the current session.

**The dead end this resolves.** **T6** said *"prefer external Gemini / Claude vision"* — advice with
no way to act on it, because the closed-host assumption left no route out. The preference now
becomes one: dispatch the visual phase to a host whose column carries a real vision model, and keep
the current session as coordinator.

> **Not every gap was a real one.** Antigravity was recorded here as unable to bind a model per
> agent, which made it look like a case only cross-host dispatch could rescue. It was simply
> documented wrong — the host has native per-agent binding (see *Enforced routing* above). Before
> reaching for a cross-host spawn to work around a host's stated limitation, confirm the limitation
> still holds: the spawn is not free, and this registry has been wrong about one before.

**Record the invocation, not just the model.** A registry that says *which* host to reach and not
*how* to reach it is an incomplete instruction: the agent has to guess a binary name, and the
product name is not reliably the command.

| Host | CLI invocation |
|---|---|
| Claude Code | `claude` |
| OpenCode | `opencode` |
| Antigravity | **`agy`** — not `antigravity`, not `ag` |
| Codex | `codex` — invocation is `$akili-<name>` (skills, not slash commands) |
| Grok CLI | `grok` — commands are skills typed `/akili-<name>` (grok's skills guide; `UNVERIFIED` by AKILI) |
| Cursor (Grok Build) | `agent` or `grok` — both start grok 2.0.25 (2026-12-23); **not** `cursor`. Commands are skills invoked `/akili-<name>` (<https://cursor.com/docs/context/skills>, read 2026-10-01). The installer's doctor probes `cursor-agent` |

Antigravity is the case that proves the rule: sessions have repeatedly concluded the CLI *does not
exist* after searching for the product name, and then had to walk it back. The failure is
expensive and silent-ish — it does not error, it produces a confident wrong conclusion ("this host
is not reachable") that then propagates into the plan. **Confirm each invocation with the user
rather than inferring it**, since binaries vary with install method and live outside the repo, and
record the confirmed value in the project's `## Model Routing`. One line there is cheaper than
every future session rediscovering it, which is the actual observed cost.

**A host is not the same thing as a dispatch target, and the brief differs.** Everything above
concerns **hosts** — the runtimes AKILI is installed into, which have the commands, the `.agents/`
personas and the Step 8E wrappers. An orchestrator can usually address far more runtimes than that:
a coordinator may be able to reach a dozen agent CLIs, only a few of which are hosts. Both are
legitimate workers; they require different briefs.

| | **Host** (AKILI installed) | **Dispatch target** (AKILI absent) |
|---|---|---|
| Brief | *"Read `.agents/implementer.md` and adopt it"* — a reference resolves | **Self-contained.** A path reference resolves to nothing; the worker never sees it and cannot say so |
| Carries | The whole persona, plus the spec on disk | Only what you inline: scope bounds, the verification command, **the disqualifier that makes the evidence invalid**, and the shape of the report you expect back |
| Registry | Gets a column | Gets no column — it runs no AKILI phase |

The **disqualifier** is the clause most often dropped in this translation and the most expensive to
drop: a worker that cannot read the spec has no other way to learn when its own measurement stops
being evidence, so a brief without it is precisely the gate that invites passing.

Reach for a non-host target when the capability gap justifies the heavier brief — these runtimes are
often specialists, which is the whole reason to want them. Accept that the brief costs more to write
and stays narrower than a persona; scope the task accordingly rather than expecting AKILI-shaped
judgment from a worker that has never read the constitution.

**Breadth of reach is not licence for breadth of fan-out.** Being able to address many runtimes does
not make many-at-once correct — the Delegation Ceiling binds identically. What extra runtimes buy is
**independence** (`author ≠ auditor` across model families) and **capability** (a tier your own host
serves badly), never a fleet racing one task.

**Addressability is narrower than the runtime list, and the gap fails silently.** An orchestrator's
group aliases typically cover a subset of the runtimes it can launch, and a group with no members
accepts a dispatch and delivers it nowhere. Confirm the address exists — or dispatch to a concrete
worker handle, which is what lifecycle messages require anyway.

**When it is worth it.** A cross-host spawn costs a fresh context and a round trip, so it is
justified by a **real capability gap** — vision, a specific frontier model, a domain where another
family is clearly stronger — not by a marginal tier difference. Below that bar the spawn costs more
than it buys; stay in the current host and use the Fallback column as written.

**What it does *not* change.** The tier definitions, `author ≠ auditor`, and the Delegation Ceiling
all apply unchanged to a cross-host worker — a worker in another host is still a subagent, still
bound by the *one subagent beats several* rule, and still owed a precise brief on the first spawn.
If anything `author ≠ auditor` gets easier: a worker in a different host is running different
weights by construction, which is stronger independence than a fresh context on the same model.

**Recording it.** Dispatcher availability is a property of the developer's environment, not of the
project, so the registry records the *routing preference* (which host owns which capability) and
never the tool. `/akili-constitution` Step 8C scaffolds this as a line in the project's
`## Model Routing`; commands inherit it through the model checkpoint below, which already reads
that section.

## Model checkpoints (main loop)

The session model cannot be switched programmatically, but the agent knows which model it is
running on. Every AKILI command performs a one-line **model checkpoint** during setup: read the
project's `## Model Routing` registry, compare the phase's tier to the current session model, and
if they differ, tell the user in one line (e.g. *"This phase is T1 — the registry recommends
`/model opus`; you are on haiku"*) and offer the switch in the phase's first HITL pause. The user
can always continue on the current model; the checkpoint never blocks.

**The registry is a floor, not a ceiling — check the direction before speaking.** "Different"
has two cases and only one deserves a recommendation. When the registry's model is **stronger**
for the tier than the session model, recommend the switch — that is the checkpoint working. When
the **session model is the stronger one** (most often: a newer generation running against a
registry entry that predates it), the checkpoint **passes silently and the finding is a stale
registry, not a wrong session model** — flag the entry for update at the next pause; never
recommend a downgrade. A registry pinned to a dated model (against the alias-first rule) makes
this failure mode systematic: every session on a newer model gets told to step down by a document
whose only defect is its age. The alias-first rule prevents it; the direction rule contains it
when a pin slipped through anyway.

**The checkpoint has three outcomes, not two.** Switch the session model, continue as-is, or —
when the project's registry records a cross-host routing preference for this capability and a
dispatcher is available — **dispatch the phase to the host that has the right model** and keep the
current session as coordinator. Offer the third only where it applies: it is the answer to a real
capability gap (a vision phase on a text-only session model), never to a one-tier difference.

## Surviving model churn

Models change constantly; the design absorbs that at three layers:

1. **Tiers are the stable layer.** Phases map to T1–T6 and never change when models do.
2. **Aliases are the default.** The Claude column uses floating aliases that track the latest
   generation automatically (see the alias-first rule above).
3. **Drift is detected, not discovered.** `/akili-audit` includes a **Model Registry Drift** check
   (registry entries naming models the tool no longer offers, or a project registry older than the
   packaged default), and `/akili-constitution` in Safe Update mode flags stale entries against the
   packaged default without overwriting user pins. Each AKILI release refreshes this document's
   default registry.

## Replacing a model (developer runbook)

You started the project on 2026's models; it is now 2027 and better ones exist. What you do depends
on **what kind of entry** you put in the registry. Tiers never change — you only ever touch the
model column.

| Your registry entry | What to do when a newer model ships |
|---|---|
| **Floating alias** (`opus` / `sonnet` / `haiku`, Claude Code) | **Nothing.** The alias auto-resolves to the latest generation of that family — this is exactly what alias-first buys you. Zero edits. |
| **Concrete slug** (OpenCode `opencode-go/...`, an Antigravity, Codex, Cursor or Grok CLI id, or a pin such as `claude-fable-5-2`) | **Change it** — no alias mechanism absorbs the change. Follow the 3 steps below. |
| **You want to re-map a tier** (promote a new model into T1/T2/T3, e.g. GLM-5.3-Flash → T2) | Re-place the model on the tier (`<id>@T<n>` in the host's full `--models` list) — same 3 steps. Treat it as a *promotion to evaluate*, not an auto-swap (does it fit the tier? does it keep author ≠ auditor?). |

**The 3 steps (concrete-slug or re-map case):**

1. **Re-run `akili routing`** with the new model list — `--models <host>=<id>[@T<n>],…`, plus
   `--pin-reason <host>=<id>=<text>` for a dated pin. The list **replaces the host's whole roster**, so
   name every model to keep, with its placement, not only the new one. One run rewrites the fenced `## Model Routing`
   section in your **project's** root `AGENTS.md` (not this packaged default; see below) — slugs,
   `Updated: <YYYY-MM>` stamp, and pin-reason footnote — from the same answers it saves to
   `.agents/model-routing.json`. Do not edit inside the fence: the next run refuses it as
   `refused (hand-edited fence; --force to regenerate)`.
2. **Wrappers follow from the same run** — with `--wrappers yes`, that run also regenerates the
   Step 8E wrappers (`.claude/agents/akili-*.md`, `.opencode/agent/*.md`, …), so their `model:`
   matches the new registry. An existing wrapper is replaced only with `--force`; otherwise it prints
   `— model drift: file says X, mapping says Y`. **Hand path:** to own the table instead, remove the
   fence markers, edit the table yourself, and reconcile each wrapper's `model:` by hand.
3. **Run `/akili-audit`** — its **Model Registry Drift** check confirms the registry, the wrappers,
   and the answers file (`.agents/model-routing.json`) agree, and flags any slug the tool no longer
   offers.

**Which file do I edit — the package default or the project copy?**

- `docs/model-routing.md` (this file) is the **default new projects inherit**. Editing it does *not*
  change projects already scaffolded.
- The fenced `## Model Routing` section in each project's root `AGENTS.md` is **what actually governs
  that project**, and `akili routing` is its writer.

### Upgrading an existing project

**Re-run `akili routing --yes`, then run the `--models` command it prints for each held host.**

| What you have | What the re-run does |
|---|---|
| A fence nobody edited | Recognizes it, by the digest saved in `.agents/model-routing.json` or, for a file written by v2.34.0 to v2.50.0, by the previous rendering. Reports `replaced`, exit 0 |
| A hand-edited fence, or one from before v2.34.0 that no longer matches | Refuses with the diff, exit 1. Undo the edit, or pass `--force` to overwrite it |
| A host with retired models (recorded ids the registry in use no longer lists, not ones you added) | Prints `stale? <id> …` for each, and **holds** the host: its recorded column and its wrapper files stay as they are |
| A host with no retired models | Keeps your recorded roster, but derives its tiers again with the preferences of the registry in use: a pick can move to another model in that roster. Kept wrapper files then report `model drift` |

- **New models arrive only through `--models`** (or the wizard's roster question, where you uncheck
  the retired ids and check new ones). The printed command lists the host's whole roster in the registry in
  use and keeps the ids you added, so drop from it any model your plan lacks.
- **Existing wrapper files change only with `--force`**, which also overwrites a hand-edited fence.

## Remote registry contract

`akili routing` can read its model data from one public JSON file. This section is the whole contract:
a web host, a publisher or an MCP server author needs nothing else.

| Fact | Value |
|---|---|
| Canonical URL | `https://akili.com.co/methodology/model-routing.json` |
| Hosted today? | Yes, live. When a fetch fails, a default run falls back to a newer cache or the packaged registry and says so |
| Format | One UTF-8 JSON object, no byte order mark, not compressed |
| Schema | The schema of the packaged `.claude/templates/model-registry.json` |
| Size | At most 256 KiB (262,144 bytes) |

### Example

The excerpt shows one host. A file must hold `claude`, `opencode`, `antigravity`, `codex` and `cursor`,
each with the same fields; `grok` is optional. A file without it is valid and the `grok` entry comes from
the installed package. The packaged registry and the export hold all six.

```json
{
  "version": 1,
  "revision": 1,
  "updatedAt": "2026-12-25T00:00:00Z",
  "crossHost": { "T6": "claude" },
  "hosts": {
    "claude": {
      "label": "Claude Code",
      "cliSuggestion": "claude",
      "pin": "https://code.claude.com/docs/en/model-config",
      "wrapper": {
        "location": ".claude/agents/akili-<role>.md",
        "shape": "md-yaml",
        "restriction": "tools",
        "effortField": "none"
      },
      "lastVerified": "2026-12-23",
      "models": [
        { "id": "opus", "label": "Opus", "alias": true, "dated": false, "effortRungs": null },
        { "id": "sonnet", "label": "Sonnet", "alias": true, "dated": false, "effortRungs": null },
        { "id": "haiku", "label": "Haiku", "alias": true, "dated": false, "effortRungs": null }
      ],
      "tierPreference": {
        "T1": ["opus", "sonnet"],
        "T2": ["sonnet", "haiku"],
        "T3": ["opus", "sonnet"],
        "T4": ["sonnet", "opus"],
        "T5": ["haiku", "sonnet"],
        "T6": ["sonnet", "opus"]
      },
      "notes": { "T6": "(vision)" }
    }
  }
}
```

### Character sets

| Name | Exact rule |
|---|---|
| Model id | 1 to 100 characters. The first is an ASCII letter; the rest are ASCII letters, digits and `. _ / : -` |
| YAML word | `true`, `false`, `null`, `yes`, `no`, `on`, `off`, `y`, `n`, in any letter case. An id must not be one |
| Plain text | At most 100 characters from ASCII letters, digits, space and `. , ; ( ) * ' + % - – — ≠`. So no line breaks, backticks, pipes or angle brackets, and no `:` or `/`, which rules out a URL with a scheme or a path |

### Fields

The CLI rejects a file as a whole when it breaks a rule below. The rows marked *published files* are the
exception: only the publisher check applies them. An optional field, when present, must follow its rule.

| Field | Type | Required | Rule |
|---|---|---|---|
| `version` | number | yes | Exactly `1` (the string `"1"` is rejected) |
| `revision` | integer | yes | 1 to 999999999 |
| `updatedAt` | string | yes | ISO 8601 UTC, `YYYY-MM-DDTHH:MM:SS` then an optional fraction of 1 to 3 digits, then `Z`. Seconds are required, offsets such as `+00:00` are not accepted, and the date must exist |
| `crossHost.T6` | string | yes | One of the six host keys: the host named for T6 (multimodal) dispatch. `grok` is accepted even when the file has no `grok` entry |
| `hosts` | object | yes | Holds the five host keys above |
| `hosts.grok` | object | no | Same rules as any host. Present but invalid, `null` included, rejects the whole file with the reason |
| `hosts.<host>.lastVerified` | string | yes | A real date, `YYYY-MM-DD` |
| `hosts.<host>.models` | array | yes | At least one model object |
| `models[].id` | string | yes | A model id, not a YAML word, unique within its host |
| `models[].label` | string | yes | Non-empty plain text |
| `models[].family` | string | no | Non-empty plain text |
| `models[].alias` | boolean | no | `true` or `false`: the id is a floating alias. Informative; the CLI does not act on it |
| `models[].dated` | boolean | no | `true` or `false`: choosing the id (`--models` or the wizard) needs a recorded pin reason |
| `models[].planGated` | boolean | no | `true` or `false`: the wizard marks the model as plan-gated |
| `models[].effortRungs` | `null` or array | no | A list of the confirmed rungs among `low`, `medium`, `high`, `xhigh`, `max`, or `null` for none confirmed (a Cursor wrapper then gets no effort bracket) |
| `models[].wrapperModel` | string | no | `flash` or `pro`: the value an Antigravity wrapper binds instead of the id (none, no wrapper), also used to keep T3 apart from T2 |
| `hosts.<host>.tierPreference` | object | yes | `T1` to `T6`, all present. Each is a non-empty list of ids of that host, without repeats, best first |
| `hosts.<host>.notes` | object | no | The values of `T1` to `T6` are plain text (an empty string is allowed) |
| `hosts.<host>.label` | string | published files | Non-empty. Ignored by the CLI |
| `hosts.<host>.cliSuggestion` | string | published files | Non-empty. Ignored by the CLI |
| `hosts.<host>.pin` | string | published files | Non-empty. Ignored by the CLI |
| `hosts.<host>.wrapper` | object | published files | Any object. Ignored by the CLI |

"Published files" means the publisher check requires the field and the CLI does not.

### What the CLI takes from the file

| From the remote or cached file (model data) | Always from the installed package (mechanics) |
|---|---|
| `revision`, `updatedAt`, `crossHost.T6`, and per host `lastVerified`, `models`, `tierPreference`, `notes` | Per host `label`, `cliSuggestion`, `pin`, `wrapper` |

The mechanics decide file paths and suggested commands, so a remote file never supplies them. Because
the CLI ignores them, a changed wrapper in the file does not by itself block model updates for older
CLIs. A host with no `notes` in
the file has no notes; the packaged ones are not merged in.

### Which registry wins

1. The higher `revision`.
2. On a tie, the later `updatedAt`, compared as an instant.
3. On a full tie, the packaged registry, then the remote file, then the cache.

The candidates are the packaged registry, a valid remote file and a valid cache saved from the same URL.
In offline mode the packaged registry is the only one.

### Versioning

| Change | What it needs |
|---|---|
| A new field, host or tier | `version` stays `1`, and the file still needs a higher `revision`. Older CLIs ignore unknown fields, hosts and tiers |
| New model data (models, preferences, notes, dates) | A higher `revision` and a new `updatedAt` |
| A breaking change: a removed or renamed field, or a new value in a closed set (`effortRungs`, `wrapperModel`, the character sets) | A new `version`. Older CLIs reject it and fall back |

Ignored fields are still covered by the placeholder rule and, when publishing, by the pricing rule.

### Transport rules

| Topic | Rule |
|---|---|
| Scheme | HTTPS. No user name or password in any URL |
| Loopback exception | Plain HTTP is allowed to `localhost`, `127.0.0.1` and `[::1]` only when the first URL is also one of these. `https://localhost` may therefore redirect to loopback HTTP |
| Status | `200` |
| Redirects | At most 3 (`301`, `302`, `303`, `307`, `308`); each target follows the same rules |
| Body | At most 256 KiB |
| Time | 4 s in total: process start, name lookup, connection, redirects and body |
| Request | One `GET`, plus one for each redirect followed. The CLI sets two headers, `Accept: application/json` and `User-Agent: akili-specs/<version>`; Node adds its standard connection headers |
| Data sent | No project, user or answers data |
| `Content-Type` | Not checked |
| Proxy | No proxy support. Where only a proxy reaches the network, the run falls back |

### How the CLI uses it

| Topic | Behavior |
|---|---|
| Another URL | `--registry-url <url>`, else the `AKILI_MODEL_REGISTRY_URL` variable when not empty, else the canonical URL |
| No network | `--offline` or `--no-remote` (the same switch), or `AKILI_OFFLINE` set to anything but empty, `0` or `false`. Packaged registry only; no request and no registry cache |
| Failure | A remote failure is not an error: the run goes on with a newer cache or the packaged registry. An input that only the remote registry knows, such as a `--models` id without tiers, then fails |
| Report | One `registry:` line, or the `registry` object with `--json` (see [CLI Reference](cli.md#which-registry-a-run-uses)) |

The `registry` object of `akili routing --json`:

| Field | Value |
|---|---|
| `source` | `remote`, `cache` or `packaged` |
| `revision` | Of the registry in use |
| `updatedAt` | Of the registry in use |
| `url` | Origin and path only; `null` offline, or when the URL cannot be parsed or is not HTTP(S) |
| `remote` | `used`, `not-newer`, `failed` or `offline` |
| `reason` | `null` when `used`, else a short phrase |

The cache is one file per user, `~/.akili-specs-model-registry.json`:

```text
{ "urlSha256": "<SHA-256 of the requested URL>", "fetchedAt": "<ISO 8601>", "registry": { … } }
```

- It belongs to one URL. A valid file fetched from another URL replaces it.
- It holds a good remote file, and is validated on every read like a remote body.
- A valid remote file is written when there is no usable cache for its URL, or the cache is not newer
  than the file.
- A newer cache is kept, and is used when it is also newer than the packaged registry.
- The URL is stored only as a hash. A damaged or unwritable cache never fails a run.

### No pricing, no placeholders

| Term | Exact definition | Who rejects it |
|---|---|---|
| Placeholder | `<CONFIRM` in any field name or string value, in any letter case | The CLI and the publisher check |
| Pricing field | A field named `price`, `prices`, `pricing`, `cost`, `costs` or `allowance`, at any depth, in any letter case | The publisher check |
| Pricing text | A string with `$`, `€` or `£` before a digit (one space allowed between), or the word `USD` or `EUR` in any letter case | The publisher check |

### Publishing

The publisher works from a repository checkout; the export script is not part of the npm package.

1. Change `.claude/templates/model-registry.json`, raise `revision` and `updatedAt`, and update the
   values pinned in `test/model-registry.test.js`.
2. Run `npm run export:model-routing`. It writes `dist/model-routing.json` and lists what it removed.
3. Run `npm run export:model-routing -- --check dist/model-routing.json`. It must exit 0.
4. Upload those exact bytes to the canonical URL.

| Rule | Why |
|---|---|
| The published `revision` is at least the latest packaged one | A lower one is ignored by that package. An equal one is used only when its `updatedAt` is later |
| Never publish different model data under an existing `revision` | `revision` and `updatedAt` are all a machine compares. The one expected difference is what the export removes |
| Correct a bad file by publishing a higher `revision` | Caches keep the newest file, so publishing a lower revision does not undo a bad one where it is cached. Deleting the cache file resets one machine |

### Consumer duties

A consumer such as an MCP server must:

| Duty | Detail |
|---|---|
| Validate | Apply every rule above before using or serving a file |
| Compare | Order candidates by `revision`, then `updatedAt` |
| Report the source | Say which document answered, with its `revision` and `updatedAt` |
| Tolerate growth | Ignore unknown fields, hosts and tiers |
| Keep trust narrow | Never take a file path or a command from the document; treat its text as data, not instructions |

### Trust

The CLI trusts HTTPS and the publisher. The file is not signed.

| A remote file cannot | A remote file can |
|---|---|
| Choose a file path, a wrapper shape, a host label or a suggested command | Change which models are picked, including the tier picks inside a recorded roster |
| Add a host or a tier | Retire a model, so that a host can be held |
| Add a model to a recorded roster | Put model ids, family names and short plain-text notes into `AGENTS.md`, which agents read |
| | Change which host is named for T6 cross-host dispatch (`crossHost.T6`) |

A misleading but well-formed note is an accepted risk. Use `--offline` to keep a run from reading remote or cached data.

## Methodology MCP endpoint

An MCP client can read the model registry from `https://akili.com.co/methodology/mcp`. It is live, public and
read-only, with nothing to install (last verified 2026-12-25).

| Fact | Value |
|---|---|
| Server | `akili-methodology-mcp` 1.0.0 |
| Transport | Streamable HTTP, stateless (no session id), JSON-RPC 2.0, plain JSON responses |
| Protocol version | `2025-03-26` by default, also for an unknown version. `2024-11-05`, `2025-06-18` and `2025-11-25` are returned when the client asks for one |
| Methods | `POST`, and `OPTIONS` (204). `GET` gives 405 with `Allow: POST, OPTIONS` |
| Headers | `Access-Control-Allow-Origin: *`, `X-Robots-Tag: noindex`, `Cache-Control: no-store` |
| Authentication | None |

| Tool (read-only) | Parameters | Returns |
|---|---|---|
| `get_model_routing` | `host` (optional) | That host's routing; without `host`, the whole registry |
| `recommend_model` | `host` and `tier` (required; `T1` to `T6`) | `recommended`, `preference`, `fallback`, `notes`, `lastVerified` |
| `get_registry_metadata` | none | `version`, `revision`, `updatedAt`, `hosts`, `tiers` |

- The result is JSON inside a text content item. Each successful one carries `source`: `url`, `revision` and `updatedAt`.
- Hosts are `claude`, `opencode`, `antigravity`, `codex` and `cursor` (`claude-code` is not one). An unknown host or tier returns `isError: true` with the valid values.
- One resource, `akili://methodology/model-routing.json` (`application/json`): the validated registry.

### Connect

In Claude Code (connected with 2.1.358):

```bash
claude mcp add --transport http akili-methodology https://akili.com.co/methodology/mcp
```

Or copy the entry from `.mcp.json.example`:

```json
{
  "mcpServers": {
    "akili-methodology": {
      "type": "http",
      "url": "https://akili.com.co/methodology/mcp"
    }
  }
}
```

For other hosts, add the same HTTP server in the host's MCP settings. AKILI documents no per-host syntax,
because it has not verified one.

One call without a client:

```bash
curl -s https://akili.com.co/methodology/mcp -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"recommend_model","arguments":{"host":"claude","tier":"T2"}}}'
```

- `akili routing` does not use this endpoint. It reads the [registry JSON file](#remote-registry-contract).
- This is not the hosted AKILI MCP service that `README.md` lists as not live yet.
- What a consumer of the file must do, and what it can trust, are in *Consumer duties* and *Trust* above.

## How to apply per tool

- **First, every host:** run `akili routing` once per project (re-run when your plan or roster
  changes). It asks which hosts you use and which models each one offers, derives the six tiers, and
  writes the fenced `## Model Routing` section into `AGENTS.md`, the Step 8E agent wrappers (when you
  opt in), and `.agents/model-routing.json` — `/akili-constitution` Step 8C runs it for you
  non-interactively. See [CLI Reference → Routing](cli.md#routing-akili-routing). The per-host
  switches below are what you still do by hand in the main loop.
- **Claude Code:** switch with `/model` before running a phase — e.g. `/model opus` for
  `/akili-propose`, `/akili-validate`, and the `/akili-execute` / `/akili-test` **Leader session**
  (you orchestrate on the deep reasoner; the triad's Implementer/Tester subagents route to `sonnet`
  via their Step 8E wrappers), plus the full `/akili-specify` run (including `tasks.md` decomposition);
  `/model haiku` only for `/akili-archive` and pure setup/formatting steps — or simply respond to each
  command's model checkpoint. With Step 8E bindings in place, the execute/test triad
  routes itself (Implementer on `sonnet`, Reviewer on `opus`, Leader = your session).
- **OpenCode:** select the `opencode-go/...` model for each phase per the registry, or use the
  Step 8E agent bindings. Run the **Leader session on the T1 slug** (`opencode-go/glm-5.4`), and keep
  the Reviewer/validator on that same T3 slug — different from the Implementer
  (`opencode-go/deepseek-v4.1-flash`).
- **Codex:** `/model` sets the model and the reasoning effort in one prompt (read 2026-09-17, see
  *Enforced routing*). Pick **Sol** at `high` for `/akili-propose`, `/akili-validate`, and the
  `/akili-execute` / `/akili-test` **Leader session**, or **Terra** where the account rejects Sol.
  With Step 8E wrappers in place, the triad routes itself from `.codex/agents/akili-*.toml`
  (Implementer on **Luna**, Reviewer on **Sol**, each with its own `model_reasoning_effort`) — the
  Leader session is the one seat you still set by hand.
- **Grok CLI:** start the **Leader session** on the T1 id (`/model` in grok is `UNVERIFIED` by AKILI).
  With Step 8E wrappers, the triad routes from `.grok/agents/` (see the caveats under *Enforced routing*).
- **Antigravity:** start the session on the T1 model, since the Leader wrapper is `inherit`.
- **Cursor (Grok Build):** switch with `/model` in the CLI ("You can select a model for the CLI using
  the /model slash command.", <https://cursor.com/docs/cli/reference/configuration>, read 2026-10-01)
  or with the IDE's model picker; `/model` inside the IDE is
  `UNVERIFIED — confirm at source before relying on it`. Step 8E wrappers under `.cursor/agents/`
  route the triad only in apps that read that folder, which the `grok` CLI does not (see *Enforced
  routing*).

## Cross-tool safety

- **No `model:` frontmatter on commands.** Command prompts stay `description:`-only. A single
  frontmatter value cannot serve both tools anyway (Claude Code expects `opus`/`sonnet`/`haiku`;
  OpenCode expects `provider/model`), so model choice stays out of the prompts. Model bindings live
  exclusively in **agent definitions**, which are per-tool, per-project files generated with the
  user's approval in Step 8E.
- **No installer changes.** Nothing here is force-injected. `akili routing` (run by
  `/akili-constitution` Step 8C, or by you) writes a fenced project copy of this registry into the
  root `AGENTS.md`, never into `CLAUDE.md` — identical handling across Claude Code, OpenCode, Google
  Antigravity, Codex, Cursor, and Grok CLI. The one writer of models is `akili routing`: it writes them only at
  the user's request, into agent wrappers and the project registry, never into commands — `install`
  and `update` still inject nothing.
- **Per-project override.** To pin different models, re-run `akili routing`, or remove the fence and
  edit the registry in your project's `AGENTS.md` by hand — a hand edit inside the fence is refused
  on the next run. This package's copy is only the default.
- **The registry is host-complete, always.** It belongs to the **project**, not to the session that
  scaffolded it. Keep a column for every supported host even when you only use one today: the repo
  outlives any single tool, gets opened in a different host later, and gets handed to teammates who
  use something else. A registry scaffolded from one tool that *drops* the other columns leaves the
  next session in that host with nothing to read and silently breaks its Step 8E wrappers and every
  model checkpoint. An unknown roster is a `<CONFIRM SLUG>` placeholder, never a deleted column;
  `/akili-audit` flags a missing host column as high impact.
- **Planning layers that delegate do not get a column.** Tools that orchestrate *other* agents —
  a planner or task workspace that hands work to Claude Code, OpenCode, or similar — sit **above**
  this registry rather than beside it. They choose which host executes; that host's column then
  applies unchanged, because AKILI's artifacts (`.agents/`, the baseline docs, the specs) are plain
  Markdown the delegated agent reads from the repo. Add a column only for a host that *runs the
  agent itself*. One caveat worth verifying per tool: if the layer's own planning phase does not
  read `AGENTS.md` / `CLAUDE.md`, your project context reaches the work only once the delegated
  agent starts — plan accordingly, or drive planning from a host that reads them.
