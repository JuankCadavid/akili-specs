# Constitution Routing

Read by `/akili-constitution`, by path, without activating `software-architect`: section *Fallback* when `akili routing` cannot write the registry (Step 8C), section *Per tool* when a wrapper is written or checked by hand, or its host has something to verify or tell the user (Step 8E).

In this file, "Step 8C", "Step 8E", the every-host table and rules 1 to 4 are those of the command.

## Fallback

Run this only on the two fallback branches of Step 8C's result table, after the ``unknown host `grok` `` exception, or to fill the gaps of an unfenced section the user keeps. Reuse the answers already collected, then
write by hand:

- the section, inside the same fence — `<!-- akili:section id=model-routing since=<version> -->`
  and `<!-- /akili:section -->`, each marker on its own line; `<version>` is `v` plus the installed
  AKILI version, one token with no spaces;
- the Step 8E wrappers, when the user opted in;
- no answers file.

Tell the user: a later `akili routing` run finds this fence without an answers file, treats it as
hand-edited, and needs `--force` to regenerate it.

The canonical reference is the packaged `docs/model-routing.md` (criteria-first philosophy, the six
capability tiers, the phase→tier mapping, and the model registry). Mirror its content into the
project guides so the project does not depend on the package's `docs/` after install.

**The scaffolded `## Model Routing` section must contain:**

1. A one-line statement of the criteria-first philosophy and the guiding principles
   (match the dominant demand; ARCHITECT = BUILDER; **author ≠ auditor**; reserve deep-reasoning for
   propose/specify/verify **and the orchestrating Leader**; fast & cheap for archive/formatting only
   — **`tasks.md` decomposition is T1, not cheap formatting**).
2. The six capability tiers (T1 Architect, T2 Coder, T3 Auditor, T4 Context-Ingest, T5 Fast-Cheap,
   T6 Multimodal) with one-line definitions — T1 covers architecture reasoning, **task decomposition**,
   **and live orchestration judgment** (decomposition in flight, runtime skill selection, FAIL
   adjudication, pivot).
3. The phase→tier mapping for the real AKILI phases, with the `/akili-execute` triad split into
   Leader (T1, orchestration judgment — writes no code but selects skills, adjudicates FAILs, and
   decides pivots), Implementer (T2), and Reviewer (T3), and an explicit note that the Reviewer model
   must differ from the Implementer model. `/akili-test` is likewise split into its Leader (T1,
   orchestration) and Tester(s) (T2, test authoring), with a note to prefer a Tester model different
   from the Implementer (author ≠ tester).
4. The editable model registry table with columns `Tier | Claude Code | OpenCode | Antigravity | Codex | Cursor | Grok CLI | Fallback`
   (the `docs/model-routing.md` header order), plus
   an `Updated: <YYYY-MM>` stamp. **Alias-first rule:** the Claude Code column uses floating aliases
   (`opus`, `sonnet`, `haiku`) — they always resolve to the latest generation, so the registry
   survives model churn with zero edits; pin a dated model ID only when the user deliberately wants
   to freeze a version, and record why. Fill the OpenCode column from the user's confirmed roster
   (slugs are concrete — no alias mechanism); if it is unknown, leave clearly-marked
   `<CONFIRM SLUG>` placeholders rather than guessing. Fill the **Antigravity** column the same way —
   name the family and effort ID rather than an alias: **Gemini Neon** for T1, T3 and T6 (T6 keeps
   `<CONFIRM ID>` for vision), **Gemini Helium** for the volume tiers T2, T4 and T5. Confirm the exact ID
   with the user by running `agy models`, mapping the AKILI effort dial onto the ID suffix (`low`→`-low`,
   `medium`→`-medium`, `high`→`-high`, `xhigh`/`max`→`-xhigh` for Neon, Helium and Hydrogen, `-high` for
   every other family), and placeholdering what cannot be confirmed with `<CONFIRM ID>`. Not every plan
   has Neon: on one with only Helium and Hydrogen, T1 is `gemini-helium-high` and T3 `gemini-4-hydrogen-high`.

   Resolve the **Codex** column the same way: the registry names a tier family (Sol for T1, T3 and T4,
   Luna for T2 and T5, Terra for T6; Astra where the plan allows), and the exact slug for the Step 8E
   `model =` field (`gpt-6.2-sol`, `gpt-6-luna`, `gpt-6.1-terra`, `gpt-6.3-astra`) is confirmed against the
   user's own `/model` roster **and account plan** — Sol and Astra are plan-gated. On an account that
   rejects Sol, keep author ≠ auditor with Reviewer `gpt-6.1-terra` ≠ Implementer `gpt-6-luna`; on the CLI,
   `akili routing --models codex=gpt-6.1-terra,gpt-6-luna --yes`.

   Resolve the **Cursor** column the same way, with concrete IDs: `grok-4.7` for T1 and T4, `composer-2.5`
   for T2 and T5, `claude-opus-5-6` for T3, `gemini-helium` for T6. The product's docs and CLI are now Grok
   Build, and its roster is multi-vendor: the Plus plan has only Grok and Composer models, so there T3 is
   `grok-4.7`. Confirm each ID with `grok models`; what cannot be confirmed takes a `<CONFIRM SLUG>`
   placeholder. When the model's `/model` picker shows an effort parameter, map the AKILI dial onto it
   (`low`→`[effort=low]`, `medium`→`[effort=medium]`, `high`/`xhigh`/`max`→`[effort=high]` `<CONFIRM>` for
   the highest rung the chosen model exposes); a model that shows none takes no bracket.

   Resolve the **Grok CLI** column with the IDs of the packaged registry: `grok-4.7` for T1 and T4,
   `composer-2.5` for T2 and T5, `claude-opus-5-6` for T3 (then `gpt-6.2-sol`), `gemini-helium` for T6. `claude-opus-5-6`,
   `gpt-6.2-sol` and `gemini-helium` are plan-gated: without them T3 and T6 are `grok-4.7`. Confirm each ID
   with `grok models`; what cannot be confirmed takes a `<CONFIRM SLUG>` placeholder. No effort bracket:
   no rung is bound on this host.

   **Emit every host column, always — including the hosts you are not currently running in.** The
   registry belongs to the *project*, not to the session that scaffolded it: the repository outlives
   any one tool, and the same repo is routinely opened in a different host later (or by a different
   teammate, or by a planning layer that delegates to whichever agent it prefers). A registry
   scaffolded from OpenCode that omits the Claude Code column leaves the next Claude Code session
   with nothing to read, and silently breaks the Step 8E wrappers and every command's model
   checkpoint. **An unknown roster is a `<CONFIRM SLUG>` placeholder, never a dropped column.**
   The supported hosts are **Claude Code, OpenCode, Antigravity, Codex, Cursor, and Grok CLI** — all six are
   install targets of the packaged CLI, so all six get a column.

   **The CLI invocation for every host column.** A registry naming *which* host to reach without
   naming *how* forces every future session to guess a binary, and the product name is not
   reliably the command — Antigravity's CLI is **`agy`**, not `antigravity`; Codex's CLI is
   **`codex`**, and inside it AKILI commands are invoked as skills with **`$akili-<name>`**, not a
   `/akili-<name>` slash command (`Last verified: 2026-09-16` —
   https://learn.chatgpt.com/docs/build-skills: "type `$` to mention a skill"). Cursor's CLI is
   **`agent`** or **`grok`** — both start Grok (grok 2.0.25, 2026-12-23); the command is not `cursor` — and inside it
   AKILI commands are invoked as skills with a **`/akili-<name>`** slash command, unlike Codex's `$` form
   (<https://cursor.com/docs/context/skills>, read 2026-10-01). Grok CLI's invocation is **`grok`**, with
   commands as **`/akili-<name>`**. Guessing the binary does not fail loudly:
   it yields a confident "this host is unreachable"
   that then shapes the plan.
   **Ask the user for each invocation rather than probing the filesystem** — binaries vary with
   install method, live outside the repo, and an absent one may simply not be installed *here*
   while the column stays valid for a teammate. Record confirmed values; placeholder the rest.

   **A `Cross-host dispatch` line.** State which host owns which capability when they differ —
   most commonly *"T6 Multimodal → Antigravity (Gemini vision)"*, since that is the one tier where
   another host beats the session's own column. Record the **routing preference only, never the
   dispatcher**: whether the user has an agent orchestrator installed is a property of their
   machine, not of the project, and naming a specific tool here would date the registry and couple
   the project to it. The rule the line encodes: *reach across hosts before degrading within one,
   but only for a real capability gap — a cross-host spawn costs a fresh context, which a
   one-tier difference does not repay.* This is what gives every command's model checkpoint its
   third option (dispatch the phase) alongside switch-model and continue-as-is.
5. The instruction: *"To change models, re-run `akili routing` — it regenerates only this fenced
   section — or remove the fence and edit the table by hand. Never pin a dated model name where a
   floating alias exists. Never add `model:` to command frontmatter; enforced bindings live only in
   the Step 8E agent wrappers."*
6. A compact **Effort dial** subsection (mirroring the packaged `docs/model-routing.md` → *Effort
   dial*): effort is the second, **per-task** routing dimension, orthogonal to the tier — the tier
   picks the model, effort picks how hard it thinks on *this* task. Include: (a) the effort-by-signal
   table (trivial/mechanical → `low`; standard scope → `medium`; complex — algorithm, concurrency,
   security, ambiguity → `xhigh`; correctness-critical → `max`); (b) default effort by role (T1
   propose/specify/Leader `high`; T2 Implementer/Tester `medium`, flex by task; T3 Reviewer `high`;
   T5 archive `low`); (c) the rework rule (*bump effort one level on every retry*); (d) the
   tier↔effort rule (*never `max` a cheaper tier — escalate the tier instead*); (e) the
   **re-baseline rule** (*effort defaults are per-generation and must be swept — `medium`/`high`/`xhigh`
   on a real spec — whenever the underlying model generation changes; the tier mapping survives model
   churn, these defaults do not, and a task that arrives under-specified — a `[~]` resume or a
   post-Pivot retry — starts one level higher*); and (f) **effort is not a verbosity dial** (*lowering
   effort does not reliably shorten output — fix long reports in the brief via `caveman` /
   `cognitive-doc-design`, never by dropping effort*). The `/akili-execute` and `/akili-test` Leaders
   read this subsection to set each worker's effort.

**Mode-specific policy (mirror Step 8B):**

- **Brand-new (Seed Setup):** insert the full `## Model Routing` section using the packaged defaults.
- **Legacy (Discovery Setup):** insert the section and, where detected, annotate the registry with
  the project's actual tooling (e.g. note if the team already standardizes on a specific model).
- **Active AKILI-SPECS (Safe Update):** **do not overwrite** an existing customized registry. If the section
  is missing, add it; if it exists, only fill gaps (missing tiers, **a missing host column**, missing
  author ≠ auditor note) without changing the user's pinned models. A registry carrying only the host
  it was scaffolded from is the common case here — restore the missing column with packaged defaults
  or `<CONFIRM SLUG>` placeholders, and leave every existing value untouched. Additionally, **flag stale entries**: compare the
  project registry against the packaged default in `docs/model-routing.md` and list (do not edit)
  entries that name models the tool no longer offers or dated pins that an alias would now cover —
  the user decides whether to refresh them.

## Per tool

  `description` is one fixed line per role, the same on every host; the body sentence names that role's
  persona file:

  | Role | `description` |
  |---|---|
  | Leader | AKILI Leader — orchestrates the spec run, selects skills, adjudicates FAILs, and writes no code. |
  | Implementer | AKILI Implementer — executes one spec task with strict scope and verification. |
  | Reviewer | AKILI Reviewer — independent audit of the Implementer's diff against the spec. |
  | Tester | AKILI Tester — authors and runs one test suite and reports PASS, FAIL, or PRODUCT_BUG. |

### Claude Code

- **Claude Code:** create project-level `.claude/agents/akili-leader.md`, `akili-implementer.md`,
  `akili-reviewer.md`, and `akili-tester.md`. Each wrapper is thin:

  ```markdown
  ---
  name: akili-implementer
  description: AKILI Implementer — executes one spec task with strict scope and verification.
  model: sonnet
  ---
  Read `.agents/implementer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  Models come from the registry's Claude Code column as **aliases**, from the mapping: leader T1
  (orchestration judgment), implementer T2, reviewer T3, tester T2 (e.g. `opus` / `sonnet` /
  `opus` / `sonnet` on the packaged roster). Never copy the persona body into the wrapper —
  `.agents/` stays the single source of truth.

  **The Reviewer wrapper additionally carries a `tools` allowlist — it is the one wrapper that
  gets one.** `.agents/reviewer.md` opens by declaring the role read-only, but an instruction is
  something the model *complies with*, and a diff that looks one edit away from passing is exactly
  the moment compliance is most tempting. `author ≠ auditor` is already structural on the model
  axis (a different model than the Implementer); this makes it structural on the **write** axis too,
  so an auditor that starts fixing what it is auditing is stopped by configuration rather than by
  discipline:

  ```markdown
  ---
  name: akili-reviewer
  description: AKILI Reviewer — independent audit of the Implementer's diff against the spec.
  model: opus
  tools: Read, Grep, Glob
  ---
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  Those three are what the role actually consumes. **No `Bash`** — the Leader extracts the git diff
  and passes it in (`/akili-execute` Step 2.3), so the Reviewer never runs a command. **No
  `Write`/`Edit`** — that is the whole point. `Read`/`Grep`/`Glob` stay because the persona permits
  reading a full source file *"unless absolutely necessary to verify the diff"*, and removing that
  escape hatch would force a FAIL whenever the diff alone is genuinely ambiguous. Restrict the
  Reviewer and **nowhere else**: the Leader orchestrates, the Implementer writes and verifies, and
  the Tester authors and runs suites — all three need broad access, and an allowlist on them buys
  nothing and breaks the role.

### OpenCode

- **OpenCode:** create the equivalent project agent definitions (`.opencode/agent/akili-*.md` or
  the `agent` block of `opencode.json`, matching the user's OpenCode version; `akili routing` writes
  only the directory form, so the `opencode.json` form is always written by hand) with `model:` set
  to the registry's OpenCode slugs, from the mapping: leader T1 (orchestration judgment), reviewer
  T3, implementer T2, tester T2 (e.g. leader and reviewer `opencode-go/glm-5.4`, implementer
  `opencode-go/deepseek-v4.1-flash` on the packaged roster). **Leader and Reviewer share the T1/T3
  model** — that is not a break of `author ≠ auditor`, which is enforced between Implementer
  (`deepseek-v4.1-flash`) and Reviewer (`glm-5.4`), the two roles the guarantee actually
  governs. Prefer a Tester on a **different model than the Implementer** (author ≠ tester — e.g.
  `opencode-go/glm-5.3-flash`); where the mapping gives both the T2 pick, note it per rule 1.

  Apply the same **read-only restriction to the Reviewer wrapper only**, for the reason given in the
  Claude Code bullet. OpenCode's mechanism for this has changed across versions — it has been both a
  `tools` map and a `permission` block — so **confirm the field name and shape against the user's
  installed version before writing it**, exactly as you already do for the agent-definition location
  itself. If it cannot be confirmed, **omit the restriction** rather than guessing, and record in the
  Step 9 summary that the OpenCode Reviewer is read-only by instruction rather than by
  configuration. A wrapper that fails to load is worse than one that relies on the persona.

### Google Antigravity

- **Google Antigravity:** create up to four wrappers, `.agents/agents/akili-<role>/agent.md` —
  `akili-leader/`, `akili-implementer/`, `akili-reviewer/`, `akili-tester/` (the flat form
  `.agents/agents/<name>.md` is equivalent). `model:` is a tier value (`inherit`, `flash` or `pro`), never
  a model ID. A registry model has the tier value of its `wrapperModel`: Gemini Helium is `pro`, Gemini
  Hydrogen is `flash`; Neon, Carbon, Claude and a user-added ID have none. The table applies to the roles
  the every-host table above leaves.

  | Role | Its tier's pick | `model:` |
  |---|---|---|
  | Leader (T1) | any model ID | `inherit` — it follows the session |
  | Implementer, Tester (T2) | has a tier value | that value |
  | Implementer, Tester (T2) | has none | no wrapper; report it |
  | Reviewer (T3) | has a tier value | that value; never borrow (an equal value made the host `unsatisfiable`; a kept Implementer file is rule 1) |
  | Reviewer (T3) | has none, and the roster holds a model whose value differs from the Implementer's | **borrow** the value of the first such model |
  | Reviewer (T3) | has none, and no roster model differs | no wrapper; say to add a Gemini Hydrogen model when the Implementer is on `pro`, a Gemini Helium model when it is on `flash` |

  - **Roster:** the models the user confirmed for this host. **Search order:** the user's own T3 placements,
    then the registry's T3 preference (packaged: `gemini-4-neon-high`, `claude-sonnet-5-5-high`,
    `gemini-4-carbon-high`, `gemini-4-hydrogen-high`), both limited to the roster; then the rest of the
    roster in its own order.
  - **Implementer value** is that of the T2 pick. When it has none, the Reviewer borrows the first tier
    value in the search order; when the whole roster has none, say to add a Hydrogen or Helium model.
  - **Packaged roster:** all four are written — Leader `inherit`, Implementer and Tester `pro`, Reviewer
    `flash`, borrowed from `gemini-4-hydrogen-high`.
  - **Tell the user** to start the session on the T1 pick (`gemini-4-neon-high` on the packaged roster),
    and name the roster model the Reviewer borrowed from. `UNVERIFIED` on agy 1.6.4: that `pro` runs
    Gemini Helium and `flash` Gemini Hydrogen.

  **The nesting is required** — Antigravity discovers agents under `.agents/agents/`, so a persona
  left at `.agents/<role>.md` is invisible to it. Same thin wrapper, richer frontmatter:

  ```markdown
  ---
  name: akili-implementer
  description: AKILI Implementer — executes one spec task with strict scope and verification.
  model: pro
  subagent: true
  mainAgent: false
  ---
  Read `.agents/implementer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  | Field | Why AKILI sets it |
  |---|---|
  | `model` | `inherit` \| `flash` \| `pro`, from the table above. The host fixes the effort for `flash` and `pro`; the tier's rung does not reach the wrapper |
  | `subagent: true` | **Required** for the Leader to reach it via `invoke_subagent`. Without it the wrapper exists and is never invocable |
  | `mainAgent: false` | Keeps Implementer/Reviewer/Tester out of the primary-agent picker — they are only ever dispatched. The Leader has `mainAgent: true` |
  | `tools` | When a Reviewer wrapper is written, its read-only role stops being an instruction and becomes a **restriction** |

  **Only the Reviewer is restricted, as on every host; what differs here is the failure mode.** Apply `tools`
  to the Reviewer and nowhere else — every other wrapper needs broad tool access — but note that on
  this host a mistake is far more expensive than on the other hosts. The vendor documents that an
  unmapped or misspelled tool name **hangs the subagent process**, so a wrong guess fails silently
  rather than erroring. **Confirm every name against the installed binary, not against the vendor's
  documentation** — the published example has been observed naming a tool absent from the shipped
  CLI, so copying it verbatim is itself a way to hang the Reviewer. When the names cannot be
  confirmed, **omit `tools` entirely** and record in the summary that the Reviewer is read-only by
  instruction rather than by restriction. A hung Reviewer is worse than an unenforced one.

  **Verifying the wrappers — `agy agents` gives a false negative.** That subcommand enumerates only
  **global** agents (`~/.gemini/config/agents/`); it takes no workspace flag and never reports
  project-level ones, so an empty listing says nothing about wrappers written under `.agents/agents/`.
  Verify in-session instead: open the CLI in the project and run **`/agents`**. Tell the user what a
  correct result looks like: of the AKILI wrappers, `/agents` lists only `akili-leader`. That picker selects
  the *primary* agent, and Implementer / Reviewer / Tester carry `mainAgent: false` precisely so they stay
  out of it. The failure signal is the Implementer, Reviewer or Tester listed as a main agent: the roles
  meant to be dispatch-only are selectable.

### OpenAI Codex

- **OpenAI Codex:** create project-level `.codex/agents/akili-leader.toml`, `akili-implementer.toml`,
  `akili-reviewer.toml`, and `akili-tester.toml`. TOML uses `key = value`, never YAML colons:

  ```toml
  name = "akili-reviewer"
  description = "AKILI Reviewer — independent audit of the Implementer's diff against the spec."
  developer_instructions = """
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  """
  model = "gpt-6.2-sol"
  model_reasoning_effort = "high"
  sandbox_mode = "read-only"
  ```

  | Field | Value rule |
  |---|---|
  | `name` | `akili-<role>` |
  | `description` | One line: when the Leader should request this role |
  | `developer_instructions` | **References** `.agents/<role>.md` ("read and follow it verbatim before acting") — never inlines the persona; `.agents/` stays the single source of truth, as on every other host |
  | `model` | Registry's Codex column for the role's tier; Reviewer's model MUST differ from the Implementer's (rule 1 below) |
  | `model_reasoning_effort` | Effort dial default per role: Leader `high`, Reviewer `high`, Implementer `medium`, Tester `medium` — overridable per task by the brief, same as every other host |
  | `sandbox_mode` | **Reviewer only:** `"read-only"`. Write it, but **do not count on it**: the vendor page now lists it among settings that "don't override the parent configuration when placed in a custom agent file" (<https://learn.chatgpt.com/docs/agent-configuration/subagents>, read 2026-12-23). Report this Reviewer as read-only by instruction (rule 2 below). Leader/Implementer/Tester omit the key |
  | `mcp_servers` | Omitted (inherit) |

  Field list: the same page, `Last verified: 2026-09-16`. It stated the three required fields (`name`,
  `description`, `developer_instructions`) and listed `model`,
  `model_reasoning_effort`, `sandbox_mode`, and `mcp_servers` among the "other
  supported `config.toml` keys"; it named no per-agent tool allowlist.

  Effort mapping — AKILI dial → `model_reasoning_effort`: `low`→`low`, `medium`→`medium`,
  `high`→`high`, `xhigh`→`xhigh`, `max`→`max`. History, 2026-09-17 (codex-cli 0.154.0):
  `-c model_reasoning_effort=<v>` accepted all six rungs — `low`, `medium`, `high`, `xhigh`, `max`,
  `ultra` — on `gpt-5.6-luna`; `ultra` exists above `max` with no AKILI dial rung mapped to it.
  Server-side clamping beyond what the CLI accepts is not observable from the CLI. There was no
  standalone `/reasoning` command (third independent fetch,
  <https://learn.chatgpt.com/docs/cli/slash-commands>, `Last verified: 2026-09-17`).

  **Codex spawn is model-driven; an observed mechanism, not a cited contract.** The Leader requests
  the named role in the brief (*"request `akili-reviewer` with this diff"*); the subagents page
  documents no tool name, so DD-7's "model-driven, no tool contract to cite" framing stands.
  **Observed live 2026-09-17 (codex-cli 0.154.0):** the Leader's own rollout shows it calling a
  `spawn_agent` tool (`namespace: "collaboration"`, `agent_type` set to the wrapper's `name`,
  `fork_turns: "all"`) once per requested role; the subagent's final report returns to the Leader,
  and the spawned thread is inspectable with `/subagents`. This is undocumented, observed API — not
  a contract the constitution text cites as guaranteed — so it is recorded as a dated pin, not a
  spec.

Codex scans `.agents/skills` in every directory from the working directory up to the repository
root, plus the user-scope `$HOME/.agents/skills` (`Last verified: 2026-09-16` —
<https://learn.chatgpt.com/docs/build-skills>). **Confirmed live 2026-09-17 (codex-cli 0.154.0):**
asked to enumerate every non-`akili-` skill it can see, Codex did not surface `.agents/<role>.md`
(or an `akili-<role>` name) as a skill: the four-tenant table (`.agents/` holds four tenants, in Step 8E of the command) is collision-free.

### Cursor

- **Cursor:** create project-level `.cursor/agents/akili-leader.md`, `akili-implementer.md`,
  `akili-reviewer.md`, and `akili-tester.md` — Markdown with YAML frontmatter, the same thin-wrapper
  shape as Claude Code. **The `grok` CLI does not read this folder** (`grok inspect`, grok 2.0.25,
  2026-12-23): it reads `.grok/agents/`, the Grok CLI bullet below. In that CLI (`agent` starts it too)
  neither `model` nor `readonly` below applies; select the Grok CLI host to bind the roles there.
  The wrappers serve the apps that do read `.cursor/agents/`:

  ```markdown
  ---
  name: akili-reviewer
  description: AKILI Reviewer — independent audit of the Implementer's diff against the spec.
  model: claude-opus-5-6
  readonly: true
  ---
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  | Field | Value rule |
  |---|---|
  | `name` | `akili-<role>` |
  | `description` | One line: when the Leader should delegate to this role |
  | `model` | The registry's Cursor column for the role's tier — a concrete ID (whether the editor's Agents Window accepts the `grok models` IDs is unconfirmed; check its picker), with a bracket `[effort=<rung>]` only for a confirmed rung (below); the Reviewer's model MUST differ from the Implementer's (rule 1 below) |
  | `readonly` | **Reviewer only:** `true` — "restricted write permissions (no file edits, no state-changing shell commands)" (<https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01`); the write-axis half of author ≠ auditor (rule 2 below). Every other wrapper omits the field |
  | `is_background` | Omitted (defaults to `false`) — the Leader waits on the returned report |
  | body | **References** `.agents/<role>.md` — never inlines the persona; `.agents/` stays the single source of truth, as on every other host |

  **Effort mapping** — AKILI dial → the `model` bracket parameter: `low`→`[effort=low]`,
  `medium`→`[effort=medium]`, `high`/`xhigh`/`max`→`[effort=high]` `<CONFIRM>` (the highest rung
  the chosen model exposes on the live picker — never claim a rung beyond what is confirmed there).
  A model whose picker shows no effort parameter takes no bracket; no packaged Cursor ID has a confirmed
  rung, so `akili routing` writes none.

  **Depth limit.** "The main agent and its direct subagents can launch subagents, but a subagent
  launched by another subagent can't launch further ones" (<https://cursor.com/docs/context/subagents>,
  `Last verified: 2026-10-01`). Consequence: a Leader that is itself a spawned subagent still reaches
  Implementer/Reviewer/Tester at depth 2; those workers cannot spawn further at depth 3, which the
  AKILI personas never require.

  **Precedence over `.claude/agents/`.** "Project subagents take precedence when names conflict.
  When multiple locations contain subagents with the same name, `.cursor/` takes precedence over
  `.claude/` or `.codex/`" (same page) — so a dual-host project keeps both wrapper sets without
  renaming; the Cursor set wins in an app that reads it. What Cursor does with the Claude Code
  alias `model: opus` in a `.claude/agents/` wrapper, in a project that has **no** `.cursor/agents/`
  set at all, is `UNVERIFIED — confirm at source before relying on it`.

  **`readonly` and verification commands.** The restriction covers "file edits" and
  "state-changing shell commands"; the Reviewer needs neither — the Leader passes the diff and the
  evidence (`/akili-execute` Step 2.3), exactly as the Claude Code bullet already states. History,
  2026-10-01 (Cursor CLI): a `readonly: true` subagent ran in Cursor's *ask mode* — it created
  no file and could not run even `ls` ("cannot run non read-only tools"); read-only inspection
  tools still worked. The Reviewer needs no command (the Leader passes diff and evidence), so the
  stricter restriction costs nothing.

  Pin: <https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01` (field table,
  `readonly` quote, precedence quote, depth-limit quote); those pages now redirect to Grok Build.

Cursor adds no row of its own to the four-tenant table (`.agents/` holds four tenants, in Step 8E of the command): it reads this `.agents/skills/` tenant plus `.claude/skills`,
`.claude/agents`, and `.codex/agents` through its documented compatibility roots, and keeps its
own wrappers under `.cursor/agents/` (<https://cursor.com/docs/context/skills>,
`Last verified: 2026-10-01`: "For compatibility, Cursor also loads skills from Claude and Codex
directories").

### Grok CLI

- **Grok CLI:** create project-level `.grok/agents/akili-leader.md`, `akili-implementer.md`,
  `akili-reviewer.md`, and `akili-tester.md` — the Claude Code wrapper shape: `name`, `description` (the
  role lines above), `model`, then the persona sentence. `model` is the registry's Grok
  CLI column for the role's tier: Leader T1, Implementer T2, Reviewer T3, Tester T2 (packaged:
  `grok-4.7`, `composer-2.5`, `claude-opus-5-6`, `composer-2.5`). No effort bracket. Only the Reviewer has a
  `tools` line; no other role gets one:

  ```markdown
  ---
  name: akili-reviewer
  description: AKILI Reviewer — independent audit of the Implementer's diff against the spec.
  model: claude-opus-5-6
  tools: read_file, grep, list_dir
  ---
  Read `.agents/reviewer.md` in the project root and adopt it fully as your persona and
  operating contract before doing anything else.
  ```

  A `[subagents.models]` pin wins over the wrapper's `model:`, and grok's guide says that with its
  *Subagent model inheritance* setting on and only xAI models in the picker, "subagents then always inherit
  the parent's model". `UNVERIFIED`: that grok runs a subagent on the model its wrapper names, that a
  `[subagents.models]` pin wins over that model, that grok enforces the `tools` list, and what grok does with
  a Claude alias from a `.claude/agents/` wrapper it also sees. So tell the user to check the model a
  Reviewer run reports and to treat the Reviewer as read-only by instruction. Tell the user too that the
  Reviewer can reach MCP tools through `CallDynamicTool` (grok 2.0.31), external MCP servers
  included: its read-only scope covers project files only, not a full sandbox. Recommend running reviews with
  no write-capable connectors or MCP servers active.
