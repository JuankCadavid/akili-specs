## Model Routing

**Criteria first, model second:** each phase declares what it needs, the tier names that need, and only the registry below names models. Principles: match the dominant demand; ARCHITECT = BUILDER; **author ≠ auditor**; reserve deep reasoning for propose, specify, verify, **and the orchestrating Leader**; fast & cheap for archive and formatting only — **`tasks.md` decomposition is T1, not cheap formatting**.

### Capability tiers

| Tier | Definition |
|---|---|
| **T1 Architect** | Deep reasoning for architecture, trade-offs, intent, **task decomposition**, and **live orchestration judgment** (decomposition in flight, runtime skill selection, FAIL adjudication, pivot). |
| **T2 Coder** | Maximum coding throughput and instruction-following for writing and editing code and tests. |
| **T3 Auditor** | Independent critical review — conformance, bug-finding, drift; must differ from the author model. |
| **T4 Context-Ingest** | Large-context absorption of legacy codebases and baseline docs — window size over depth. |
| **T5 Fast-Cheap** | Cheap, fast structured formatting and summarization. |
| **T6 Multimodal** | Visual / UI-UX reasoning over images, screenshots, and design references. |

### Phase → tier mapping

| Phase / Role | Tier(s) |
|---|---|
| `/akili-constitution` | T4 + T1 |
| `/akili-propose` | T1 |
| `/akili-quick` | T2 |
| `/akili-specify` → requirements.md / design.md / tasks.md | T1 |
| `/akili-specify` → UX/UI design | T6 |
| `/akili-execute` → **Leader** (writes no code; selects skills, adjudicates FAILs, decides pivots) | T1 |
| `/akili-execute` → **Implementer** | T2 |
| `/akili-execute` → **Reviewer** | T3 |
| `/akili-execute` → **Verifier** (evidence re-run) | T5 |
| `/akili-test` → **Leader** (orchestration; writes no tests) | T1 |
| `/akili-test` → **Tester(s)** (test authoring) | T2 |
| `/akili-validate` | T3 |
| `/akili-audit` | T4 + T3 |
| `/akili-archive`, `/akili-resume` | T5 |
| `/akili-seo` | T3 + T5 |

**The Reviewer model MUST differ from the Implementer model** (author ≠ auditor): T2 and T3 resolve to different concrete models; if they collapse, escalate the Reviewer one tier. Prefer a Tester model different from the Implementer's (author ≠ tester).

### Model registry

Updated: {{updated}}

**Alias-first rule:** the Claude Code column uses floating aliases (`opus`, `sonnet`, `haiku`), so it survives model churn with zero edits. Pin a dated model ID only when you deliberately want to freeze a version, and record why next to the pin. OpenCode slugs are concrete (no alias mechanism); a roster that is unknown takes a `<CONFIRM SLUG>` placeholder rather than a guess.

{{registryTable}}

{{pinReasons}}

**Antigravity** names the family and effort ID: Gemini Neon for T1, T3 and T6, Gemini Helium for the volume tiers, with Gemini Carbon, Gemini Hydrogen and Claude Sonnet as fallbacks; confirm with `agy models`. Dial → ID map:

{{antigravityDialMap}}

**Antigravity wrappers** name a tier value (`inherit`, `flash` or `pro`), not a model id. The Leader's wrapper says `inherit`: it follows the session, so start the session on the T1 model. The Implementer and Tester take the tier value of the T2 pick, and the Reviewer that of the T3 pick. When the T3 pick has no tier value, the Reviewer runs on `flash` (Gemini Hydrogen), or on `pro` (Gemini Helium) when the Implementer is on `flash`. `UNVERIFIED` on agy 1.6.4: that `pro` runs Gemini Helium and `flash` Gemini Hydrogen.

**Codex** names a tier family (Astra, Sol, Terra, Luna); the exact slug for the wrapper's `model =` is confirmed against the project's own `/model` roster **and account plan** — Astra and Sol are plan-gated. Where they are gated, keep author ≠ auditor with Reviewer `gpt-6.1-terra` ≠ Implementer `gpt-6-luna`.

**Cursor**'s docs are now on the Grok Build site. The roster is multi-vendor: Grok and Composer, plus Claude, GPT and Gemini models that need a Premium plan or above. Confirm the exact ID with `grok models`; an effort parameter maps the dial as `low`→`[effort=low]`, `medium`→`[effort=medium]`, `high`/`xhigh`/`max`→`[effort=high]` `<CONFIRM>`; a model that shows no effort parameter in its `/model` picker takes no bracket. Its wrappers live in `.cursor/agents/`, which the `grok` CLI does not read.

**Grok CLI** reads its wrappers from `.grok/agents/`; confirm the exact ID with `grok models`. The Reviewer's wrapper lists read-only tools (`read_file`, `grep`, `list_dir`), and no effort rung is bound. A `[subagents.models]` pin wins over the wrapper's `model:`, and grok's guide says that with its *Subagent model inheritance* setting on and only xAI models in the picker, "subagents then always inherit the parent's model". `UNVERIFIED`: that grok runs a subagent on the model its wrapper names, that a `[subagents.models]` pin wins over that model, and that grok enforces the `tools:` list; so check the model a Reviewer run reports, and treat the Reviewer as read-only by instruction.

**Every host column stays, including hosts this session is not running in** — the registry belongs to the project, not to the session that wrote it. An unknown roster is a `<CONFIRM SLUG>` placeholder, never a dropped column.

{{authorAuditorNotes}}

**CLI invocation per host** (confirmed with the user, never probed; unconfirmed values stay `<CONFIRM>`):

{{cliInvocationRow}}

**Cross-host dispatch:** {{crossHostLine}} The line records the routing preference only, never the dispatcher. Reach across hosts before degrading within one, but only for a real capability gap — a cross-host spawn costs a fresh context, which a one-tier difference does not repay.

To change models, re-run `akili routing` — it regenerates only this fenced section — or remove the fence and edit the table by hand. Never pin a dated model name where a floating alias exists. Never add `model:` to command frontmatter; enforced bindings live only in the Step 8E agent wrappers.

{{regenerateHint}}

**Rate limits are per-generation, not per-family:** a new top-tier generation draws on its own quota, so moving T1/T3 onto it neither frees nor inherits headroom. **A frontier escalation pin** (the `fable` alias on T1/T3) is never a default, and is re-justified whenever the `opus` alias advances a generation: try `opus` at `xhigh`/`max` first, and record the reason. Use `claude-fable-5-2` only to freeze a version.

### Effort dial

Effort is the second, **per-task** routing dimension, orthogonal to the tier: the tier picks the model, effort picks how hard it thinks on *this* task. The `/akili-execute` and `/akili-test` Leaders read this subsection to set each worker's effort.

| Signal | Effort |
|---|---|
| Trivial / mechanical (copy, rename, style) | `low` |
| Standard task, clear scope | `medium` |
| Complex (algorithm, concurrency, security, ambiguity) | `xhigh` |
| Correctness-critical (can't be wrong, hard to revert) | `max` |

| Role / Phase | Default effort |
|---|---|
| T1 `/akili-propose` / `/akili-specify` / **Leader** | `high` |
| T2 **Implementer / Tester** | `medium` — flex by task |
| T3 **Reviewer** / `/akili-validate` | `high` |
| T5 `/akili-archive` / setup steps | `low` |

- **Rework:** bump effort one level on every retry.
- **Tier ↔ effort:** never `max` a cheaper tier — escalate the tier instead.
- **Re-baseline:** effort defaults are per-generation — sweep them (`medium`/`high`/`xhigh` on a real spec) whenever the model generation changes; the tier mapping survives churn, these defaults do not. A task that arrives under-specified (a `[~]` resume or a post-Pivot retry) starts one level higher.
- **Effort is not a verbosity dial:** lowering effort does not reliably shorten output — fix long reports in the brief (`caveman` / `cognitive-doc-design`), never by dropping effort.
