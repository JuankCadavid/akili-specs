# Design: OpenDesign as a Third Design Alternative

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Depth | Standard (re-checked in §8: matches) |
| Architecturally significant | No. Prompt text, one skill and its registration |
| Stack skills | `none — project conventions` |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-26, after `judgment.md` |

## 2. Executive Summary

The choice between tools lives in one new reference of `impeccable-bridge`; the tool detail lives in a new `open-design` skill; the commands point at both. Data model, API, backend and frontend sections: n/a, nothing executable changes.

## 3. Premise Ledger

Premises: 17 verified, 0 `UNVERIFIED` (High 0, Low 0).
Blast-radius triggers: `consumer` (the packaged skill set gains a member; bridge and command prose is reworded).

Upstream rows were read at tag `open-design-v0.27.4` with `gh api repos/nexu-io/open-design/contents/<path>?ref=open-design-v0.27.4`; live rows come from the MCP server of a local 0.27.x install.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | `od mcp` exposes exactly 22 tools | data-env | `grep -nE "^\s+name: '[a-z_]+'" apps/daemon/src/mcp.ts`: 22 names, equal to the live tool list | tag, live | FR-5 tool table (High) | — |
| P-2 | `od mcp install` accepts 17 slugs | data-env | `AGENT_SLUGS` in `apps/daemon/src/mcp-agent-install.ts` | tag | FR-5 setup (High) | — |
| P-3 | Cursor is written to `~/.cursor/mcp.json` and Antigravity to `~/.gemini/antigravity/mcp_config.json` | data-env | `configPath` of `case 'cursor'` and `case 'antigravity'`, same file | tag | FR-5 setup (High) | — |
| P-4 | The app's snippet sets `OD_DATA_DIR`, and `ELECTRON_RUN_AS_NODE=1` when Electron serves as Node; without the first, `od mcp` falls back to `<cwd>/.od` and fails with `EPERM` in a packaged app | data-env | `env` block and its comment in `apps/daemon/src/mcp-install-info.ts` | tag | FR-5 setup (High) | — |
| P-5 | Runs take 5–30 minutes, polls go every 30–60 s, cancelling to use `write_file` is the named failure mode, and no `.pptx`, `.docx` or `.pdf` is produced | data-env | Server instructions, "Generation patience" and "Ambiguous-format requests", `apps/daemon/src/mcp.ts` | tag | FR-5 workflow (High) | — |
| P-6 | `start_run` takes `skill` and `plugin` separately; `requestId` is a UUID or ULID, and a different payload with the same id is rejected | data-env | Live `start_run` schema | live | DD-3 (High) | — |
| P-7 | `design-md`, `plan-design-review`, `impeccable-design-polish`, `slides` and `video-hyperframes` are skills. The templates are plugins with an `example-` prefix (`example-web-prototype`, `example-mobile-app`, `example-saas-landing`, `example-dashboard`, `example-critique`), and `od-react-export`, `od-nextjs-export`, `od-vue-export` are plugins | data-env | `grep '"id": "<name>"'` over live `list_skills` and `list_plugins` | live | DD-3 (High) | — |
| P-8 | Product analytics and quality traces are on by default. With the *Conversation and tool content* control on, traces hold prompts, responses, tool inputs and outputs. "Don't share" or Settings → Privacy turns both off; safety and reliability telemetry stays on | data-env | `PRIVACY.md`: the two telemetry classes, "Product analytics are opt-out", "What is collected", "How telemetry is sent" | tag | FR-5 privacy (High) | — |
| P-9 | The desktop app has its own deck exports (PDF by browser print, PPTX by an agent-driven skill), outside the MCP flow | data-env | `README.md`: "Every deck exports to HTML … PDF … PPTX (agent-driven skill)" | tag | FR-5 output wording (Low) | — |
| P-10 | The order and picker rule are pinned by tests that read the `missing` bullets of the command and of *Mockup route* | consumer | `test/design-skill-routing-coverage.test.js` FR-8; `test/design-skill-routing.test.js` FR-2..FR-10 | `5ba88e3` | DD-2 (High) | — |
| P-11 | Readers that enumerate the skill set | consumer | `git grep -ln "stitch-design" -- . ':!docs/specs' ':!releases' ':!CHANGELOG.md'`: 21 files; of these the enumerations are `flow.mjs`, `test/akili-panel-flow.test.js`, `test/design-skill-routing.test.js`, `test/fixtures/doctor-codex-baseline.txt`, `AGENTS.md`, `docs/overview.md`, `docs/skills/README.md`, `docs/skills/governance.md` | `5ba88e3` | FR-6 scope (High) | — |
| P-12 | Readers of the count 45 or of the file count | consumer | `git grep -nE "\b45\b" -- test docs bin AGENTS.md README.md .claude ':!docs/specs' \| grep -i skill`, minus data files: `docs/cli.md` and 7 tests (`akili-marketing-docs`, `akili-panel-cli-coverage`, `akili-panel-flow`, `diagram-design`, `install-akili-panel`, `install-cursor`, `openseo-coverage`). `akili-panel-cli-coverage` also pins the derived count `46 skills \| 1 plugin` (the set plus one synthetic skill), which becomes 47. `openseo-coverage` pins a released entry and does not change; `akili-panel-flow` also pins `conditional (16)`; `install-cursor` pins the file sum | `5ba88e3` | FR-6 scope (High) | — |
| P-13 | The bridge folder's file list is pinned | consumer | `test/impeccable-bridge.test.js` FR-1/FR-2: `deepStrictEqual` over four files | `5ba88e3` | DD-1 (High) | — |
| P-14 | `get_artifact` returns `content: null, binary: true` for a non-text file, `get_file` refuses it, and a bundle over 1,500,000 text bytes or 200 files is cut with `truncated: true` | data-env | The `isTextualMime` branches of the file readers in `apps/daemon/src/mcp.ts`; live `get_artifact` schema | tag, live | FR-5 save step, DD-8 (High) | — |
| P-15 | A run can succeed with no files; `previewUrl` is then absent and `agentMessage` usually holds a question | data-env | Terminal branch of `get_run`, "Run finished but produced no files", `apps/daemon/src/mcp.ts` | tag | FR-5 terminal states (High) | — |
| P-16 | `start_run` and `get_artifact` fall back to the project open in the app when `project` is omitted | data-env | Live schemas of both tools | live | FR-5 workflow (High) | — |
| P-17 | The bridge version `2.2` is pinned | consumer | `grep -n '2\\.2' test/*.js`: `test/impeccable-bridge.test.js`, `test/modern-web-guidance.test.js` | `5ba88e3` | DD-9 (Low) | — |

## 4. Files

| Path | Change |
|---|---|
| `.claude/skills/open-design/SKILL.md` | New: when to choose, availability, workflow, output, privacy, AKILI integration |
| `.claude/skills/open-design/references/setup.md` | New: per-agent setup, slugs, macOS caveat, connection check |
| `.claude/skills/open-design/references/mcp-tools.md` | New: 22 tools, resources, skills and plugins |
| `.claude/skills/impeccable-bridge/references/design-tools.md` | New: comparison and selection rule |
| `.claude/skills/impeccable-bridge/references/design-routing.md` | Supporting line, one card, *Mockup route* |
| `.claude/skills/impeccable-bridge/SKILL.md` | Roles row; mockup row of the source-of-truth table |
| `.claude/commands/akili-{propose,specify,validate,constitution}.md` | §6 |
| `.claude/skills/akili-panel/hooks/flow.mjs` | `SKILL_CATALOG` entry |
| `docs/cli.md`, `docs/overview.md`, `docs/flow.md`, `docs/commands/akili-{propose,specify,validate}.md`, `docs/skills/{README,governance,impeccable-bridge,open-design}.md`, `AGENTS.md`, `CHANGELOG.md` | Inventory, counts, prose |
| `test/open-design.test.js` | New |
| The tests and fixture of P-11 to P-13 | Set and count updates only |

## 5. Selection rule (FR-1)

First match wins:

| # | Situation | Tool |
|---|---|---|
| 1 | The user or the brief names a tool | That tool. Unavailable: say so, offer its setup or the next option in the order (the HTML mockup after the last tool); never switch silently |
| 2 | Impeccable skill source `vendored` or `user-installed` | The direction picker first. Stitch and OpenDesign on request, Claude Design when named |
| 3 | Skill source `missing` | Offer the three in the order `stitch-design`, Claude Design, `open-design`; the first available one when the user has no preference |

**Modifier for rows 2 and 3: the material is confidential or must stay local.** Among the three design tools, recommend OpenDesign first, say that the model provider still sees the prompts, and let the user choose. In row 2 the picker still comes first and OpenDesign is named beside it; the text says that the comp-led path sends the material to an image provider and the code-led path does not. OpenDesign's telemetry can carry prompts until sharing is off. The default order never sends such material to a hosted design tool. When OpenDesign is unavailable, say so and offer its setup or the self-contained HTML mockup; a hosted tool is used only when the user explicitly chooses it, and row 3's "first available" default does not apply. *(Amended 2026-12-26. During T2: the outcome when OpenDesign is unavailable, which FR-1's BUT clause already requires. During validation: the telemetry and comp-led sentences.)*

When the chosen row ends with no tool available, the fall-through is the self-contained HTML mockup under `mockup/`. When the user declines, the proposal records "no visual reference".

## 6. Command edits

| Command | Site | Edit |
|---|---|---|
| propose | Mockup Fallback, both skill-source bullets | Add OpenDesign on request, and third in the order |
| propose | After the Claude Design bullet | New bullet: when to use `open-design`, where to save |
| propose | "If neither Stitch nor Claude Design" | "If none of the three" |
| propose | Route bullet | Point at `design-tools.md` |
| propose | Visual Reference | `Source` and `Location` values |
| specify | Step 0 item 3 | New bullet for `mockup/opendesign/` (FR-3) |
| specify | Phase 2 *Design Impact* | Tokens: the saved `DESIGN.md` joins the sources |
| specify | Preferred UI/UX skill rule | One added line |
| validate | Visual Reference sentence | The location joins the list |
| constitution | Step 8D *mockup route* field | "Stitch or OpenDesign on request" |

## 7. Design Decisions

- **DD-1: the comparison sits in `impeccable-bridge/references/`.** That skill already owns design routing. Rejected: inside `design-routing.md`, which every UI task loads; inside `open-design`, where one peer would own the choice among peers.
- **DD-2: the order is extended, not edited.** The existing strings `stitch-design`, Claude Design and "self-contained HTML sketch" stay in place in both pinned bullets, with `open-design` between the last two (P-10).
- **DD-3: examples say how each id is passed.** The brief lists skills and templates together; `start_run` separates them (P-6, P-7), so the skill gives two lists and tells the agent to confirm the id with `list_skills` or `list_plugins`.
- **DD-4: the `DESIGN.md` used is saved with the mockup.** Specify then works without a running daemon, and the token comparison is reproducible. `docs/ux-ui/design.md` stays the authority, as the bridge already rules.
- **DD-5: output wording.** "A run produces HTML/SVG, not a native `.pptx`, `.docx` or `.pdf`"; the app's own deck exports are named as a separate step (P-5, P-9). This keeps the brief's rule and does not contradict upstream.
- **DD-6: no `.mcp.json.example` entry.** The working snippet has absolute paths of one machine (P-4).
- **DD-7: `conditional` binding, author AKILI.** The text is original; OpenDesign is credited as the tool, not as the source of the text. No upstream file is copied.
- **DD-8: saving is checked, not assumed.** After `get_artifact` the agent looks for `binary` and `truncated`, completes the copy from the project folder or the preview, and opens the saved entry without the daemon (P-14).
- **DD-9: the bridge version stays `2.2`.** One Roles row and one table row change no rule of the bridge (P-17).

No decision reverts shipped behavior, so there is no reversion challenge.

## 8. Budget

| Row | Estimate |
|---|---|
| Tasks | 3 |
| Authored lines | 280 |
| Review rounds | 6 |
| Test lines | 330 |
| Prose lines | 130 |
| Copied lines | 0 |

Clause walk: 14 rows of §5 and §6 walked against FR-1 to FR-4; 2 fixed after `judgment.md` (the local-only case, and the unreachable last row).
