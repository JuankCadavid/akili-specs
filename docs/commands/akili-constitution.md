# `/akili-constitution`

Establish or strengthen the project-wide AKILI foundation and scaffold the multi-agent harness.

## Usage

```text
/akili-constitution
```

## Use When

- Starting a new repository.
- Existing project docs are missing, stale, or inconsistent.
- A major product pivot changed the project's baseline assumptions.
- Agents need stable `CLAUDE.md` and `AGENTS.md` guidance.
- The project does not yet have a `.agents/` directory powering `/akili-execute`.

## Behavior

The command classifies the repository into one of three modes and adjusts its behavior accordingly.

| Mode | Meaning | Constitution Behavior | `.agents/` Behavior |
|---|---|---|---|
| Brand-new (Seed Setup) | No code, no AKILI-SPECS docs | Draft baseline from user intent, chosen stack, assumptions, open questions | Copy default Leader / Implementer / Reviewer personas verbatim |
| Legacy (Discovery Setup) | Real code exists, no AKILI-SPECS baseline | Inspect repository reality (CodeGraph preferred) before drafting; synthesize from evidence | Copy defaults then customize with detected stack, design tokens, lint and test commands |
| Active AKILI-SPECS (Safe Update) | AKILI-SPECS baseline already present, custom `.agents/` may exist | Upgrade weak sections, fill missing files non-destructively | Replace each owned section per its drift state (see [CLI Reference](../cli.md)) via `akili doctor --agents --fix`; never append, and the project block is never touched |

For Legacy and Active-AKILI-SPECS modes, if `.codegraph/` exists CodeGraph is used for semantic exploration; if it is missing and the CLI is available, the agent asks before initializing it.

**Pre-Deploy Baseline:** for a project that deploys, Step 6C adds a `## Pre-Deploy Baseline` section to `docs/infrastructure.md` with the project's mechanism per gate area (`software-architect` → `references/pre-deploy-gate.md`), which specs cite. An unknown entry reads `not decided`. It names the out-of-git source of the expected target environment and account, which `/akili-execute` checks before a deploy. `docs/infrastructure.md` holds no secret, credential or cloud account identifier. The baseline is a plan, never evidence: each spec proves its own controls, and records its `Deployed Surface` row at `/akili-specify`. A project that deploys nothing records one line saying so.

## Outputs

Creates or enhances:

- `docs/prd.md`
- `docs/ux-ui/design.md` (Step 4 also records the craft-floor and `polish` checks in it. The constitution writes the record and does not compare it: the first UI task and its Reviewer compare it with both files, and later UI tasks then read the record's section instead of the two files)
- `docs/trd/trd.md`
- `docs/specs/general-setup/requirements.md`
- `docs/specs/general-setup/design.md` (Step 7 item 2: architecture, data model, API, frontend, and decision-record structure, including the **Premise Ledger** section named in `/akili-specify` Step 2.2's *Premise Ledger* block, whose row shape and absent-values the template inherits from that block rather than redefining. Its frontend section also says that, when more than one source can write to one message area, it states how overlapping results combine, what clears them, and what is never dropped; `/akili-specify` Step 2.2 *Overlapping results in one message area* defines the rule)
- `docs/specs/general-setup/task.md` (Step 7 item 3: task format, dependency graph format, testing expectations, and execution conventions, including the four Verification fields — `Falsifier`, `Red run`, `Disqualifier`, `Consumers` — named in `/akili-specify` Step 3.2's Falsifiability block, with the absent-value rule: `n/a (no test gate)` / `none (no shared symbol changed)`, never blank; and the `Review` field — `skip-eligible` / `checklist` / `full` / `lenses` — also named there: for a `skip-eligible` or `checklist` task `/akili-execute` Step 2.3 proves the predicate against the Implementer's report before it closes `REVIEW_SKIPPED` rather than under a Reviewer `PASS` or a `REVIEW_WAIVED` record; `full`, `lenses` and an absent value are always reviewed)
- `docs/specs/general-setup/family.md` (a fourth template, Step 7: the manifest schema — Document Control plus an ordered child table — that `/akili-propose` and `/akili-specify` write only when a proposal is actually split into a spec family; its absence means the spec is flat, with no added obligations)
- `docs/specs/kaizen/` (scaffolded with a one-line `README.md`: one kaizen entry file per spec, written by the `kaizen` skill's Record phase)
- `docs/specs/audits/` (scaffolded with a one-line `README.md`: one drift report per `/akili-audit` run (`drift-*`) and one redacted index per `/akili-security` run (`security-*`))
- `CLAUDE.md`
- `AGENTS.md`
- `.agents/leader.md`
- `.agents/implementer.md`
- `.agents/reviewer.md`
- `.agents/tester.md`

Projects created before the TRD naming may still have `docs/system-design/design.md` (UX/UI blueprint) and `docs/detailed-design/detailed-design.md` (technical blueprint). The constitution treats those as the existing UX/UI Design document and TRD, and in Active-AKILI-SPECS mode offers to migrate them to `docs/ux-ui/design.md` and `docs/trd/trd.md`.

Both scaffold READMEs are scaffolding, never content: a README never counts as a kaizen entry file or as an audit report for any reader, so a "most recent drift report" read that finds only the README concludes the directory holds none, and a pending-item count over `docs/specs/kaizen/` skips it.

The root guides also carry a `## Module Guides` index: modules whose conventions diverge from the root get a thin child `CLAUDE.md`/`AGENTS.md`, and every child guide must be referenced from that index. `/akili-execute` records new-module impact notes and `/akili-archive` syncs the guides and recommends a CodeGraph re-index.

## Branch Pin & Shared-File Write Discipline

The constitution summary written into the root `CLAUDE.md`/`AGENTS.md` carries three rules that bind every command:

- **`Default Branch: <name>`** — detected once at constitution time (`git symbolic-ref refs/remotes/origin/HEAD --short` with its `origin/` prefix stripped, or the user's answer when that ref is unset) and confirmed with the user before it is written. This pin is the primary source every AKILI command's branch test compares the checked-out branch against: commands read it from the root guides they already load, so no command duplicates a resolution procedure. When the pin is absent (legacy projects), the `kaizen` skill's **Branch Context** rule owns the fallback resolution and its safe default.
- **The optional `Integration Branch: <name>` pin** — written immediately after `Default Branch: <name>` for projects that route spec branches through one shared integration branch before it reaches the default branch. Detection is **a question to the user, never inferred from git or branch-name heuristics**: set it when spec branches merge into the named branch and that branch reaches the default branch on a release cadence; leave it unset for a trunk-based flow, saying so in one line. Confirmation shows the exact assertion the pin makes — this branch is the team's single integration point, applies run here serially, and its merges to the default branch carry applied standardizations forward — and the pin takes exactly one name, distinct from the default branch. When it exists, the `kaizen` skill's **apply-capable predicate** resolves to this branch alone, and the default branch records pending items instead of applying, the same non-writing behavior a spec branch already has. **Safe Update** adds the pin only when it is absent and never rewrites an existing one; when it does add the pin it also rewrites the adjacent write-discipline sentence below to apply-capable wording and notes that already-deployed `.agents/*` personas keep the old phrasing until `akili doctor --agents --fix` runs — the next `/akili-audit` reports that as persona drift.
- **The shared-file write discipline** — on a spec branch, lifecycle side-effect writes (kaizen standardizations, `/akili-archive` guide and TRD syncs, `/akili-audit` outputs) never edit shared guides, `.agents/` personas, packaged templates, or the TRD. Each would-be edit is recorded as a pending item and applied on the apply-capable branch — the default branch, or the pinned integration branch when one exists, never both. The packaged `leader.md` and `implementer.md` personas carry the same guardrail, with its exemption for files an approved `tasks.md` names as the spec's own deliverable — those are the spec's product, protected by the normal review flow, not a side effect. An inline-drafted persona must carry the guardrail *and* the exemption; dropping the exemption is not a shorter rule but a wrong one.

## Multi-Agent Harness Scaffolding

`.agents/` is the source of truth for the multi-agent harness: the loop that `/akili-execute` runs (Leader → Implementer → Reviewer) and the Leader → Tester(s) harness that `/akili-test` runs. The constitution seeds it from the packaged defaults shipped by the installer:

- Claude Code: `~/.claude/akili/templates/{leader,implementer,reviewer,tester}.md`
- OpenCode: `~/.config/opencode/akili/templates/{leader,implementer,reviewer,tester}.md`
- Antigravity: `~/.gemini/config/akili/templates/{leader,implementer,reviewer,tester}.md`
- Codex: `./.codex/akili/templates/{leader,implementer,reviewer,tester}.md` (local) / `~/.codex/akili/templates/{leader,implementer,reviewer,tester}.md` (global)
- Grok CLI: `./.grok/akili/templates/{leader,implementer,reviewer,tester}.md` (local) / `$GROK_HOME/akili/templates/` if set, else `~/.grok/akili/templates/` (global)
- Cursor: `./.cursor/akili/templates/{leader,implementer,reviewer,tester}.md` (local) / `$CURSOR_CONFIG_DIR/akili/templates/{leader,implementer,reviewer,tester}.md` if set, else `~/.cursor/akili/templates/{leader,implementer,reviewer,tester}.md` (global)

If packaged templates are not available, the constitution drafts equivalent personas inline using the structure documented in `/akili-execute` (rework loop, PASS/FAIL output contract, AKILI commit standard, Pivot Protocol).

The `.agents/` directory is tool-agnostic: pure Markdown + YAML frontmatter, resolved relative to the active workspace, and used by Claude Code, OpenCode, Google Antigravity (`invoke_subagent`), Codex (which requests the named role by name), Grok CLI (`.grok/agents/`), and Cursor (`.cursor/agents/` subagents — see *Model Binding Scaffolding* below).

`.agents/` carries four non-colliding tenants:

| Path | Tenant | Written by |
|---|---|---|
| `.agents/<role>.md` | AKILI personas (all hosts) | `/akili-constitution` Step 7 |
| `.agents/agents/akili-<role>/agent.md` | Antigravity wrappers | Step 8E |
| `.agents/skills/<name>/SKILL.md` | Codex, Cursor, Grok CLI and Antigravity repo-scope skills | `akili install --tool codex\|cursor\|grok\|antigravity --local` |
| `.agents/model-routing.json` | Model-routing answers (all hosts) — what a later `akili routing` run re-reads | `akili routing` (Step 8C); the inline fallback writes none |

Codex scans `.agents/skills` in every directory from the working directory up to the repository root, plus the user-scope `$HOME/.agents/skills` (`Last verified: 2026-09-16` — <https://learn.chatgpt.com/docs/build-skills>). **Confirmed live 2026-09-17 (codex-cli 0.154.0):** asked to enumerate every non-`akili-` skill it can see, Codex did not surface `.agents/<role>.md` (or an `akili-<role>` name) as a skill — the tenant is collision-free. Cursor shares this same tenant and adds no tenant of its own: `akili install --tool cursor --local` writes repo-scope skills under the identical `.agents/skills/<name>/SKILL.md` path.

## Model Routing Scaffolding

Step 8C asks the routing questions in chat — hosts, each host's models (tier placements for unknown ids, reasons for dated ones), CLI invocations, then Step 8E's wrapper question — and runs one non-interactive `akili routing … --yes --json`, which writes the section, the wrappers, and `.agents/model-routing.json`; Step 9 reports from its JSON result. The agent never sends the user to the interactive wizard. Before composing that command, Step 8C probes `akili help`: when the binary is absent, or older than `routing` (its help lists no `routing`; such a binary rejects the composed command with `ERROR: Unknown option '--project'`, and a bare `akili routing` with `ERROR: Unknown command: routing`), Step 8C follows its **inline fallback** (`software-architect` → `references/constitution-routing.md`, *Fallback*) and writes the same fenced section by hand (`<!-- akili:section id=model-routing … -->`); if that file cannot be read, it writes no section and names `akili update`; a later `akili routing` run then needs `--force` to regenerate it. On a project already routed, the re-run recognizes a fence nobody edited, and **holds** a host whose recorded roster has retired models until the user agrees to run the `--models` command it prints; existing wrapper files change only with `--force`. See [CLI Reference](../cli.md#routing-akili-routing).

The section lives in the project's root `AGENTS.md` only (a kept `CLAUDE.md` carries it through its `@AGENTS.md` import): a capability-tier registry that maps each AKILI-SPECS phase to a model **per tool** (Claude Code, OpenCode, Antigravity, Codex, Cursor, and Grok CLI — all six are CLI install targets, so all six always get a column, `<CONFIRM SLUG>` placeholders and all), following the **alias-first rule** (floating aliases like `opus`/`sonnet`/`haiku` wherever they exist, so the registry survives model generations without edits). The section also records each host's CLI invocation, since the product name is not reliably the binary — Antigravity's is `agy`, Codex's is `codex` (commands are invoked as skills, `$akili-<name>`, not a slash command), and Cursor's is `agent` or `grok`, both of which start Grok (grok 2.0.25, 2026-12-23) — commands are invoked as skills, manually triggered with `/akili-<name>` ("Skills can also be manually invoked by typing / in Agent chat", <https://cursor.com/docs/context/skills>, `Last verified: 2026-10-01`). No `model:` frontmatter is added to commands and the installer is unchanged. The registry enforces **author ≠ auditor** (the Reviewer runs on a different model than the Implementer) and, in Active-AKILI-SPECS mode, is non-destructive: an existing customized registry is preserved, gaps are filled, and stale entries are flagged against the packaged default without touching user pins. The Codex column names families (Sol for T1, T3 and T4, Luna for T2 and T5, Terra for T6; Astra where the plan allows), and the exact slug is confirmed against the user's own `/model` roster **and account plan** — Sol and Astra are plan-gated. On an account that rejects Sol, keep author ≠ auditor with Reviewer `gpt-6.1-terra` ≠ Implementer `gpt-6-luna` (`akili routing --models codex=gpt-6.1-terra,gpt-6-luna --yes`). The Antigravity column names the family and effort ID rather than an alias — **Gemini Neon** for T1, T3 and T6, **Gemini Helium** for the volume tiers — confirmed against the user's own roster with `agy models`; on a plan with only Helium and Hydrogen, T1 is Helium and T3 is Hydrogen. The Cursor column names concrete IDs — `grok-4.7` for T1 and T4, `composer-2.5` for T2 and T5, `claude-opus-5-6` for T3, `gemini-helium` for T6 — confirmed with `grok models` (the product's docs and CLI are now Grok Build; the host key stays `cursor`). Its Plus plan has only Grok and Composer models, so there T3 is `grok-4.7`. `/model` inside the IDE is `UNVERIFIED — confirm at source before relying on it`; where an effort parameter applies, the dial maps onto a `[effort=low|medium|high]` bracket on the model value. The Grok CLI picks equal the Cursor column's, confirmed with `grok models`; only the T4 fallback differs (`claude-opus-5-6`, because `grok models` does not list `claude-sonnet-5-6`). Its invocation is `grok`. See [Model Routing](../model-routing.md) for the tiers and the default registry.

## Model Binding Scaffolding (Tool-Native Agent Wrappers)

Step 8E (with the user's approval) binds the `.agents/` personas to the registry's models via **tool-native agent definitions**: `.claude/agents/akili-{leader,implementer,reviewer,tester}.md` in Claude Code (alias-based `model:` frontmatter), the equivalent agent config in OpenCode (provider slugs — default leader/reviewer `opencode-go/glm-5.3`, implementer/tester `opencode-go/deepseek-v4.1-flash`; Leader and Reviewer sharing the T1/T3 slug does not break author ≠ auditor, which is enforced between Implementer and Reviewer), `.agents/agents/akili-<role>/agent.md` in Antigravity (`model: inherit|flash|pro`, plus `subagent: true` and `tools`; the Leader is `inherit`, Implementer and Tester take the T2 pick's value, and the Reviewer the T3 pick's value or else one that differs from the Implementer's; the host fixes the effort, not the tier's rung), `.grok/agents/akili-{leader,implementer,reviewer,tester}.md` in Grok CLI (the Reviewer alone has `tools: read_file, grep, list_dir`), `.codex/agents/akili-{leader,implementer,reviewer,tester}.toml` in Codex, and `.cursor/agents/akili-{leader,implementer,reviewer,tester}.md` in Cursor. Every wrapper is thin — it references the `.agents/<role>.md` persona instead of duplicating it — and makes model routing **enforced** for the `/akili-execute` and `/akili-test` fan-out, including a structural author ≠ auditor guarantee where a Reviewer wrapper is written (it pins a different model than the Implementer wrapper); on Antigravity's packaged roster that is Leader `inherit` (start the session on the T1 model), Implementer and Tester `pro`, Reviewer `flash`; which model each value runs is `UNVERIFIED`. The same `akili routing` run generates them when the user opts in; the per-host shapes in `software-architect` → `references/constitution-routing.md`, *Per tool*, are the contract it implements and the fallback when it is unavailable. In Active-AKILI-SPECS mode existing wrappers are never overwritten.

**Codex specifics:** the TOML wrapper carries `name`, `description`, a `developer_instructions` string that *references* `.agents/<role>.md` (never inlines it), `model` from the registry's Codex column, and `model_reasoning_effort` (Leader/Reviewer `high`, Implementer/Tester `medium`; the AKILI dial maps `max`→`max`, with `ultra` above it unmapped — history, 2026-09-17, codex-cli 0.154.0: `-c model_reasoning_effort=<v>` accepted all six rungs on `gpt-5.6-luna`). The Reviewer wrapper alone also sets `sandbox_mode = "read-only"` — Codex has no documented per-agent tool allowlist — but do not count on it: the vendor page now lists `sandbox_mode` among settings that "don't override the parent configuration when placed in a custom agent file" (<https://learn.chatgpt.com/docs/agent-configuration/subagents>, read 2026-12-23), so report this Reviewer as read-only by instruction. The write denied on 2026-09-17 came from a whole session run with that sandbox, not from an agent file. Codex subagent spawning is model-driven, not a cited tool contract: the Leader requests the named role (e.g. "request `akili-reviewer` with this diff") and Codex itself spawns, routes, and returns the consolidated result. **Observed live 2026-09-17 (codex-cli 0.154.0), undocumented API:** the Leader's rollout shows it calling a `spawn_agent` tool (`agent_type` = the wrapper's `name`); the subagent's report returns to the Leader, inspectable with `/subagents`. Pin: <https://learn.chatgpt.com/docs/agent-configuration/subagents>, `Last verified: 2026-09-16`. A scaffolded `.codex/hooks.json` entry needs the user to trust it via `/hooks` (or `--dangerously-bypass-hook-trust` for `codex exec`) before it is active, and commits under Codex's default sandbox (`.git/` is protected) need an approval.

**Cursor specifics:** the `grok` CLI does not read `.cursor/agents/` (`grok inspect`, grok 2.0.25, 2026-12-23), so in that CLI neither `model` nor `readonly` of a Cursor wrapper applies (select the Grok CLI host instead); the wrappers serve the apps that do read the folder. The Markdown wrapper carries `name`, `description`, `model` (the registry's Cursor column value, a concrete ID, optionally with an `[effort=<rung>]` bracket parameter), and — **Reviewer only** — `readonly: true`, the write-axis half of author ≠ auditor ("restricted write permissions (no file edits, no state-changing shell commands)", <https://cursor.com/docs/context/subagents>, `Last verified: 2026-10-01`); every other wrapper omits the field. The body references `.agents/<role>.md` and never inlines it. A subagent launched at depth 2 (by the Leader) cannot itself launch further subagents at depth 3 (same page) — a limit the AKILI personas never require. `.cursor/agents/` takes precedence over same-named `.claude/agents/` or `.codex/agents/` wrappers in a dual-host project (in an app that reads it), so no renaming is needed when more than one host's wrappers are present.

## Guardrail Hook Scaffolding (Step 8F, opt-in)

Step 8F offers a `PreToolUse` hook that blocks flipping a `docs/specs/*/tasks.md` task to `[x]` unless the same spec's `execution.md` already carries PASS evidence. It is **enforced** on Claude Code (`.claude/settings.json` + `.claude/hooks/akili-tasks-gate.sh`) and on Codex (`.codex/hooks.json` + `.codex/hooks/akili-tasks-gate.sh`, or the existing Claude Code copy if the project already has one — one script, two host entries); it remains **instructional only** (prose, not enforcement) on OpenCode and Antigravity, and **enforced on the Cursor CLI** (observed live 2026-10-01; the Cursor IDE is unverified). On Codex, the gate parses the `apply_patch` payload's `*** Update/Add/Delete File:` headers rather than a `file_path` field, and denies **fail-closed** — a `tasks.md` write it cannot parse is blocked, never passed through with a silent `exit 0`. **Confirmed live 2026-09-17 (codex-cli 0.154.0):** `apply_patch` carries no `file_path` field; the header carries an **absolute** path; the raw payload's top-level fields are `session_id, turn_id, transcript_path, cwd, hook_event_name, model, permission_mode, tool_name, tool_input, tool_use_id`; and denial is honored via stderr + exit 2 (the `permissionDecision` JSON form was not needed). The script is a packaged file, `software-architect` → `references/akili-tasks-gate.sh`: the step copies it, makes it executable and never retypes it. If the file is missing, no hook is written and the step names `akili update`. The per-host steps are in `references/constitution-hooks.md`. Settings/hooks files are read first; the step aborts without writing on invalid JSON, and never overwrites an existing entry. An existing script is compared with the packaged one byte for byte (`cmp`); a difference is reported, and neither the script nor a hooks entry is overwritten. **Hook trust:** a scaffolded `.codex/hooks.json` entry is inert until the user trusts it via `/hooks` (or passes `--dangerously-bypass-hook-trust` to `codex exec`).

**On Cursor,** the project's `.claude/settings.json` `PreToolUse` entry is imported by default — Cursor's third-party-hooks import maps `PreToolUse` to `preToolUse` and `Edit` to `Write`, and the import is on by default (<https://cursor.com/docs/reference/third-party-hooks>, `Last verified: 2026-10-01`) — so the step writes that entry first, the same as every other host, then asks the user one question — whether that setting is on, off, or unknown — and merges a native `.cursor/hooks.json` entry with `failClosed: true` only when the answer is off or unknown (two entries would run the gate script twice). A native Cursor file is more likely than either other host's to already hold a foreign entry, so the merge is read-first, abort-on-invalid-JSON, append-without-clobbering, and idempotent on re-run, exactly as for `.claude/settings.json` and `.codex/hooks.json`. The gate reads the Cursor `Write` payload's file path from `.tool_input.file_path` (the script's own text — Cursor's hooks reference page documents no `Write` payload shape, <https://cursor.com/docs/agent/hooks>, `Last verified: 2026-10-01`); observed live 2026-10-01 (Cursor CLI): the new-content field name is `.tool_input.content`, carrying the whole post-edit file. The allow path is **entry-dependent**: on the **imported** entry an empty-stdout `exit 0` passed (fail-open semantics); on a **native entry with `failClosed: true`**, the same empty stdout is a hook *failure*, not an allow, and blocked the with-PASS write ("…returned no output") — so the script now emits `{"permission":"allow"}` on every allow terminal when the payload carries a Cursor-only marker (`cursor_version`), re-observed **allowed** on the native entry after the change, with the without-PASS write still denied unaffected — so enforcement is **enforced on the Cursor CLI** (observed live 2026-10-01) — **the Cursor IDE is unverified**.

**On the Grok CLI,** the step writes the `.claude/settings.json` entry and the script, and no `.cursor/hooks.json`: grok runs the project's Claude `PreToolUse` hooks, in a trusted folder only (`/hooks-trust`). It is **not yet observed live**. An edit to `tasks.md` through grok's optional `hashline_edit` tool is always denied, and so is any call whose path or text the script cannot read. On Windows, grok may run a bare `bash` command in WSL or not at all; grok's setting `GROK_SHELL=bash` runs it under Git Bash. The hook on Grok for Windows is `UNVERIFIED`. See [Hooks in Grok](../cli.md#hooks-in-grok) for the Cursor hook load errors.

**Refreshing an old script.** Step 8F never overwrites an existing `akili-tasks-gate.sh`, and a script written before this version either blocks Grok's edits to `tasks.md` or lets them through unchecked. An older script also lets an unchecked `[x]` through on Claude Code, Cursor and Codex when the path to `tasks.md` is written another way (`/./`, `//`, `\`, other letter case, relative to a folder inside the project), and checks only the last `tasks.md` of a patch. Delete the script and run Step 8F again.

**For Codex projects only:** Step 9 also checks that the combined `AGENTS.md` (constitution summary + `## Model Routing` + `## Skill Map`) stays under Codex's project-doc read limit, naming `project_doc_max_bytes` in `config.toml` as the key to raise if it doesn't.

## Skill Map Scaffolding

Step 8D adds or upgrades a `## Skill Map` section in the project's root `AGENTS.md` and `CLAUDE.md`: a table of the **stack-bound skills** that apply to this project's detected or declared stack (see [Skill Governance](../skills/governance.md)). Stack skills are never hardcoded into command text — `/akili-specify` derives each task's required skills from this map, and the `/akili-execute` Leader passes them to the Implementer/Tester via dynamic skill loading. In Active-AKILI-SPECS mode an existing customized map is preserved. For projects with a user interface only, Step 8D also generates a `### Design routing` block under the map, resolved from the project's scan evidence per the routing matrix (`impeccable-bridge` → `references/design-routing.md`). For projects with server-side code, Step 8D also generates a `### Backend routing` block under the map: the stack, its support skill from the Skill Map (or `none — project conventions`), and one line naming the backend routing matrix (`software-architect` → `references/backend-routing.md`); the block holds no matrix rows.

Skills the constitution itself draws on:

- `brainstorming` (Step 0 — project mode and intent)
- `product-manager-toolkit` (Steps 2–3 — interview script and PRD)
- `cognitive-doc-design` (all baseline documents)
- `impeccable-bridge` (Step 4 — UX/UI design; leads through Impeccable, with `ui-ux-pro-max` + `frontend-design` as the fallback when the skill source is `missing`)
- `diagram-design` (Steps 3–5 — fills the PRD, UX/UI design and TRD diagram slots whose condition holds, as inline Mermaid; the TRD's C4 Context and C4 Container are always filled; an Archify interactive view is optional)
- Stack skills matching the repo (Step 5 TRD and the Skill Map): `nestjs-feature`, `nestjs`, `nestjs-auth`, `nestjs-data`, `nestjs-production`, `nestjs-testing`, `golang-pro`, `java-springboot`, `api-design-principles`, `error-handling-patterns`, `aws-serverless`, `shadcn-ui`, `tailwind-design-system`, `vercel-react-best-practices`, `react-doctor`, `angular-developer`
- `ai-agent-development` (Step 5 TRD, `conditional` — loaded only when the product includes an AI agent; not a Skill Map candidate)

## Next Step

The closing report names the host's context reset (`/clear` in Claude Code) to run before the next command. It is one line, never a pause: a session asked to run the next phase too goes on.

After approving the baseline and confirming `.agents/` is in place, start a change:

```text
/akili-propose <change-name-or-spec-path>
```

For a small, obvious change, you may start with:

```text
/akili-specify <spec-path>
```
