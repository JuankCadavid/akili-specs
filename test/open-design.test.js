const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// @akili-spec changes/open-design-alternative
const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/open-design-alternative";
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");
const skillFile = (...p) => read(".claude", "skills", "open-design", ...p);
const skill = () => skillFile("SKILL.md");
const tools = () => skillFile("references", "mcp-tools.md");
const setup = () => skillFile("references", "setup.md");
const has = (text, needle) => assert.ok(text.includes(needle), `missing: ${needle}`);
const hasAll = (text, needles) => needles.forEach((n) => has(text, n));

// Text under one heading, up to the next heading of the same or a higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => /^#+ /.test(l) && l.replace(/^#+ /, "") === heading);
  assert.notEqual(start, -1, `missing heading: ${heading}`);
  const level = lines[start].match(/^#+/)[0].length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => new RegExp(`^#{1,${level}} `).test(l));
  return rest.slice(0, end === -1 ? rest.length : end).join("\n");
}
const row = (text, start) => {
  const line = text.split("\n").find((l) => l.startsWith(start));
  assert.ok(line, `missing row: ${start}`);
  return line;
};
const ticked = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

const TOOL_GROUPS = {
  Brief: ["collect_brief", "confirm_brief"],
  Projects: ["list_projects", "get_active_context", "get_project", "create_project", "delete_project"],
  Files: ["list_files", "get_file", "get_artifact", "search_files", "create_artifact", "write_file", "delete_file"],
  Discovery: ["list_skills", "list_plugins", "list_agents"],
  Generation: ["start_run", "get_run", "cancel_run"],
  Cloud: ["start_vela_login", "get_vela_login_status"],
};
const SLUGS = ["claude", "codex", "reasonix", "raven", "cursor", "copilot", "openclaw", "antigravity", "pi", "vibe", "hermes", "cline", "kimi", "kiro", "trae", "opencode", "claude-desktop"];

// ------------------------------------------- FR-5: Availability and workflow

test(`${SPEC} FR-5 availability: list_projects, app or daemon running`, () => {
  const s = section(skill(), "Availability");
  has(s, "Call `list_projects` first");
  has(s, "the desktop app or the daemon is not running");
});

test(`${SPEC} FR-5 workflow: the steps run in order and each terminal status has an action`, () => {
  const s = section(skill(), "Workflow");
  const order = ["| 3. Project | `create_project` with `name` and `designSystem`", "| 4. Generate | `start_run` with `project`, `prompt`, `skill` or `plugin`, and `requestId`", "| 5. Wait | `get_run`", "| 6. Review | `previewUrl`", "| 7. Pull | `get_artifact`"].map((n) => s.indexOf(n));
  assert.ok(order.every((at, i) => at !== -1 && (i === 0 || at > order[i - 1])), `workflow order: ${order}`);
  has(s, "`succeeded`, `failed` or `canceled`");
  const t = section(skill(), "Terminal states");
  has(row(t, "| `succeeded` with `previewUrl`"), "`get_artifact`");
  has(row(t, "| `failed` |"), "Report the error");
  has(row(t, "| `canceled`"), "Report it");
});

test(`${SPEC} FR-5 workflow: the project id is passed; get_run and cancel_run take the runId`, () => {
  const s = section(skill(), "Workflow");
  has(s, "Pass the id from `create_project` in `start_run`, `get_artifact` and every file tool");
  has(s, "the default is whatever project is open in the app");
  has(s, "`get_run` and `cancel_run` take the `runId`");
});

test(`${SPEC} FR-5 workflow: brief step and its replacement`, () => {
  const r = row(section(skill(), "Workflow"), "| 2. Brief");
  hasAll(r, ["`collect_brief`, then `confirm_brief`", "For a new artifact", "Requirements the user already confirmed (in the session, the brief or the proposal) replace this step"]);
});

test(`${SPEC} FR-5 workflow: one requestId per confirmed generation`, () => {
  hasAll(section(skill(), "Workflow"), ["One UUID per confirmed generation", "Reuse it unchanged", "after a lost response or a timeout", "for a resumed Cloud run", "A changed prompt or a new generation gets a new one"]);
});

test(`${SPEC} FR-5 workflow: succeeded without previewUrl has its own outcome`, () => {
  hasAll(row(section(skill(), "Terminal states"), "| `succeeded` without `previewUrl`"), ["Relay `agentMessage`", "start a new run with the answer"]);
});

test(`${SPEC} FR-5 workflow: polling interval and expected duration`, () => {
  hasAll(section(skill(), "Workflow"), ["Poll every 30–60 seconds", "5–30 minutes"]);
});

test(`${SPEC} FR-5 save: what is saved and where`, () => {
  hasAll(section(skill(), "Save the mockup"), ["`docs/specs/<spec-path>/mockup/opendesign/`", "The entry HTML", "The files it references", "The `DESIGN.md` used", "desktop screenshot", "mobile screenshot"]);
});

test(`${SPEC} FR-5 save: binary and truncated bundles are detected, completed and listed`, () => {
  hasAll(section(skill(), "Save the mockup"), ["`binary: true`", "`truncated: true`", "from the project folder", "fetch them from the preview", "List what could not be saved"]);
});

test(`${SPEC} FR-5 save: screenshot source and the recorded gap`, () => {
  hasAll(section(skill(), "Save the mockup"), ["from the host's browser tool, or from the user", "record the gap", "do not report the mockup as reviewed"]);
});

test(`${SPEC} FR-5 workflow BUT: a slow run is not replaced with write_file`, () => {
  has(section(skill(), "Workflow"), "Do NOT cancel a slow run to replace it with `write_file`");
});

// --------------------------------------------------- FR-5: Reference content

test(`${SPEC} FR-5 reference: exactly the 22 tools in six groups`, () => {
  const s = section(tools(), "Tools");
  for (const [group, names] of Object.entries(TOOL_GROUPS)) {
    assert.deepEqual(ticked(row(s, `| ${group} |`)), names, group);
  }
  const table = s.split("\n").filter((l) => l.startsWith("|")).join("\n");
  assert.deepEqual(ticked(table), Object.values(TOOL_GROUPS).flat());
  assert.equal(new Set(ticked(table)).size, 22);
});

test(`${SPEC} FR-5 reference: the three resources`, () => {
  hasAll(section(tools(), "Resources"), ["`od://design-systems/<id>/DESIGN.md`", "`od://skills/<id>/SKILL.md`", "`od://focus/active`"]);
});

test(`${SPEC} FR-5 reference: examples say how each id is passed; live lists are the authority`, () => {
  const s = section(tools(), "Skills and plugins");
  assert.deepEqual(ticked(row(s, "| `skill` |")).slice(1), ["design-md", "plan-design-review", "impeccable-design-polish", "slides", "video-hyperframes"]);
  assert.deepEqual(ticked(row(s, "| `plugin` |")).slice(1), ["example-web-prototype", "example-mobile-app", "example-saas-landing", "example-dashboard", "example-critique", "od-react-export", "od-nextjs-export", "od-vue-export"]);
  has(s, "`list_skills` and `list_plugins` are the authority");
});

test(`${SPEC} FR-5 reference: HTML/SVG output, no native files, ambiguous words clarified`, () => {
  hasAll(section(skill(), "Output"), ["A run produces HTML/SVG", "no native `.pptx`, `.docx` or `.pdf`", '"PPT", "deck" or "PDF", ask which deliverable']);
});

// --------------------------------------------------- FR-5: Privacy and safety

test(`${SPEC} FR-5 privacy: local app, Cloud on approval, no sensitive data without approval`, () => {
  hasAll(section(skill(), "Privacy and safety"), ["Use the local app", "OpenDesign Cloud only with the user's approval", "no sensitive client data in briefs or prompts without approval"]);
});

test(`${SPEC} FR-5 privacy: PRIVACY.md is reported truthfully`, () => {
  hasAll(section(skill(), "Privacy and safety"), [
    "Projects and BYOK keys stay on the user's machine",
    "product analytics **and quality traces** are on by default",
    "With content sharing on, traces carry prompts, responses and tool data to OpenDesign's telemetry",
    '"Don\'t share" in the first-run privacy banner, or Settings → Privacy',
    "Safety and reliability telemetry can remain",
    "The model provider still sees the prompts",
  ]);
});

test(`${SPEC} FR-5 safety: exported code is a starting point, desktop and mobile review first`, () => {
  hasAll(section(skill(), "Privacy and safety"), ["Exported React, Next.js or Vue code is a starting point", "Review the prototype on desktop and mobile before it becomes approved visual context"]);
});

test(`${SPEC} FR-5 safety BUT: no delete unless the user asks`, () => {
  has(section(skill(), "Privacy and safety"), "Do NOT call `delete_project` or `delete_file` unless the user asks");
});

// -------------------------------------------------------------- FR-5: Setup

test(`${SPEC} FR-5 setup: the named agents, known paths, and the 17 slugs`, () => {
  const per = section(setup(), "Per agent");
  hasAll(per, ["| Claude Code |", "| Cursor |", "| Antigravity |", "| Codex CLI |", "| Generic stdio client |", "`~/.cursor/mcp.json`", "`~/.gemini/antigravity/mcp_config.json`"]);
  const slugs = section(setup(), "Agent slugs");
  const list = slugs.split("\n").find((l) => l.startsWith("`claude`"));
  assert.ok(list, "slug list line");
  assert.deepEqual(ticked(list), SLUGS);
  has(slugs, "17 slugs");
});

test(`${SPEC} FR-5 setup: macOS shadowing, Settings snippet, environment variables`, () => {
  hasAll(section(setup(), "Choose the route"), ["`/usr/bin/od`", "can shadow the OpenDesign `od`", "Desktop installs should use the Settings → MCP server snippet"]);
  const env = section(setup(), "Environment variables");
  has(row(env, "| `OD_DATA_DIR` |"), "data folder");
  has(row(env, "| `ELECTRON_RUN_AS_NODE=1` |"), "serves as Node");
});

test(`${SPEC} FR-5 setup: connector location and the closing check`, () => {
  has(setup(), "The connector runs on the machine where the daemon runs");
  const check = section(setup(), "Check the connection");
  assert.ok(check.indexOf("`list_projects`") !== -1 && check.indexOf("`list_projects`") < check.indexOf("`od://design-systems/<id>/DESIGN.md`"));
});

test(`${SPEC} FR-5 setup BUT: no machine-specific path or secret`, () => {
  for (const text of [skill(), tools(), setup()]) {
    assert.doesNotMatch(text, /\/Users\/|\/home\/[a-z]|[A-Z]:\\|\/Applications\//);
    assert.doesNotMatch(text, /sk-[A-Za-z0-9]{8}|AKIA[0-9A-Z]{12}|(api[_-]?key|token|secret)\s*[:=]\s*["'][^<"']+["']/i);
  }
});

// -------------------------------------------------------- FR-6: registration

test(`${SPEC} FR-6 skill frontmatter and size`, () => {
  const s = skill();
  const front = s.split("\n---\n")[0];
  hasAll(front, ["name: open-design", "license: MIT", "author: Juan Carlos Cadavid — jcadavid.com", "binding: conditional", 'version: "1.0"']);
  assert.ok(s.split("\n").length < 200, "NFR-2: under 200 lines");
});

test(`${SPEC} FR-6 catalog, inventories and counts name open-design`, () => {
  has(read(".claude", "skills", "akili-panel", "hooks", "flow.mjs"), "{ name: 'open-design', binding: 'conditional' },");
  const cli = read("docs", "cli.md");
  assert.equal([...cli.matchAll(/46 packaged skills/g)].length, 4);
  has(row(read("docs", "overview.md"), "| [`open-design`](skills/open-design.md)"), "conditional");
  has(row(read("docs", "skills", "README.md"), "| [`open-design`](open-design.md)"), "conditional");
  has(row(read("docs", "skills", "governance.md"), "| `conditional` | `ui-ux-pro-max`"), "`open-design`");
  has(read("docs", "skills", "open-design.md"), "`conditional`");
});

test(`${SPEC} FR-6 BUT: .mcp.json.example has no OpenDesign entry`, () => {
  assert.doesNotMatch(read(".mcp.json.example"), /open[-_ ]?design/i);
});

// ------------------------------------------------------- review rework (T1)

test(`${SPEC} design §4: when to choose OpenDesign, with order left to the shared reference`, () => {
  const s = section(skill(), "When to choose it");
  hasAll(s, ["Local-first work", "Sensitive client projects", "Reusable `DESIGN.md` contracts", "Editable HTML web and mobile prototypes", "HTML decks", "Motion sketches", "`impeccable-bridge` → `references/design-tools.md`"]);
});

test(`${SPEC} FR-5 setup: why OD_DATA_DIR is set`, () => {
  hasAll(row(section(setup(), "Environment variables"), "| `OD_DATA_DIR` |"), ["`<cwd>/.od`", "read-only in the packaged app", "`EPERM`"]);
});

test(`${SPEC} FR-5 workflow: queued and running mean keep polling`, () => {
  has(row(section(skill(), "Workflow"), "| 5. Wait"), "`queued` and `running` mean keep polling");
});

test(`${SPEC} FR-5 output: the two choices are named`, () => {
  has(section(skill(), "Output"), "navigable HTML, or a binary export done separately");
});

test(`${SPEC} FR-5 safety: exported code is not approved production code`, () => {
  has(section(skill(), "Privacy and safety"), "a starting point, not approved production code");
});

test(`${SPEC} FR-5 setup: /usr/bin/od is the system octal-dump utility`, () => {
  has(section(setup(), "Choose the route"), "`/usr/bin/od` is a system octal-dump utility");
});

test(`${SPEC} FR-5 save: skipped files count as missing`, () => {
  has(section(skill(), "Save the mockup"), "a non-zero `skippedFileCount`");
});

test(`${SPEC} FR-5 setup: the four install commands and the generic client's manual copy`, () => {
  const per = section(setup(), "Per agent");
  hasAll(per, ["| Claude Code | `od mcp install claude` |", "| Cursor | `od mcp install cursor` |", "| Antigravity | `od mcp install antigravity` |", "| Codex CLI | `od mcp install codex` |"]);
  has(row(per, "| Generic stdio client |"), "Copy `command`, `args` and `env` by hand from Settings → MCP server");
});

test(`${SPEC} FR-5 workflow: a recharge pause resumes the same run after confirmation`, () => {
  hasAll(row(section(skill(), "Terminal states"), '| `failed` with `failureAction: "recharge"`'), ["`rechargeUrl`", "After the user confirms", "same `requestId`", "same payload", "`resume: true`"]);
});

test(`${SPEC} FR-5 save: the saved entry is opened without the daemon`, () => {
  has(section(skill(), "Save the mockup"), "Open the saved entry without the daemon");
});

// ---------------------------------------- FR-1: one shared reference (T2)

const bridgeFile = (...p) => read(".claude", "skills", "impeccable-bridge", ...p);
const designTools = () => bridgeFile("references", "design-tools.md");
const routing = () => bridgeFile("references", "design-routing.md");
const rule = () => section(designTools(), "Selection rule");
const local = () => section(designTools(), "Material that must stay local");
const ordered = (text, needles, label) => {
  const at = needles.map((n) => text.indexOf(n));
  assert.ok(at.every((a, i) => a !== -1 && (i === 0 || a > at[i - 1])), `${label}: ${needles.join(" < ")} at ${at}`);
};

test(`${SPEC} FR-1 no tool named: stitch-design, Claude Design, open-design, then the HTML mockup`, () => {
  const s = rule();
  ordered(row(s, "| 3 |"), ["`stitch-design` (recommended default)", "Claude Design (fallback)", "`open-design` (third peer alternative)"], "selection order");
  has(row(s, "| 3 |"), "Skill source `missing`");
  has(s, "When no tool is available, sketch a self-contained HTML mockup under `docs/specs/<spec-path>/mockup/`");
  ordered(s, ["| 1 |", "| 2 |", "| 3 |", "self-contained HTML mockup"], "first match wins, then the fall-through");
});

test(`${SPEC} FR-1 no tool named: says what each tool is best at`, () => {
  const s = section(designTools(), "Comparison");
  has(s, "| | Stitch (`stitch-design`) | Claude Design (`claude-design`) | OpenDesign (`open-design`) |");
  const best = row(s, "| Best at |").split("|").map((c) => c.trim()).filter(Boolean);
  assert.equal(best.length, 4, "label and three tools");
  hasAll(best[3], ["Local-first work", "sensitive client projects", "reusable `DESIGN.md` contracts", "editable HTML web and mobile prototypes", "HTML decks", "motion sketches"]);
});

test(`${SPEC} design §4: the comparison says where each runs, how to reach it and where output is saved`, () => {
  const s = section(designTools(), "Comparison");
  hasAll(row(s, "| Where it runs |"), ["Hosted service", "On the user's machine"]);
  hasAll(row(s, "| What leaves the machine |"), ["the model provider still sees the prompts", "telemetry is on by default and can carry prompts and responses", "`open-design` → *Privacy and safety*"]);
  has(row(s, "| How to reach it |"), "MCP server `claude-design`");
  hasAll(row(s, "| Output saved in |"), ["`docs/specs/<spec-path>/mockup/`", "`docs/specs/<spec-path>/mockup/opendesign/`"]);
});

test(`${SPEC} FR-1 tool named: that tool is used`, () => {
  has(row(rule(), "| 1 |"), "The user or the brief names a tool | Use that tool");
});

test(`${SPEC} FR-1 tool named: unavailable is said, with setup or the next tool`, () => {
  has(row(rule(), "| 1 |"), "When it is unavailable, say so and offer its setup or the next option in the order (the HTML mockup after the last tool)");
});

test(`${SPEC} FR-1 tool named BUT: never a silent switch`, () => {
  has(row(rule(), "| 1 |"), "Never switch tools silently");
});

test(`${SPEC} FR-1 local material: OpenDesign recommended first, provider caveat, user chooses`, () => {
  hasAll(local(), ["confidential or must stay local, and no tool is named", "Among the three design tools, recommend OpenDesign first", "the model provider still sees the prompts", "let the user choose"]);
});

test(`${SPEC} FR-1 local material: the picker stays first, OpenDesign named beside it`, () => {
  has(local(), "the direction picker is still offered first, with OpenDesign named beside it as the local-first mockup tool");
});

test(`${SPEC} FR-1 local material BUT: the default order sends nothing to a hosted tool`, () => {
  has(local(), "Never send this material to a hosted design tool because of the default order");
});

test(`${SPEC} FR-1 local material: OpenDesign unavailable has its own outcome`, () => {
  hasAll(local(), ["When OpenDesign is unavailable, say so and offer its setup or the self-contained HTML mockup", "Use a hosted tool only when the user explicitly chooses it", "row 3's \"first available\" default does not apply"]);
});

test(`${SPEC} FR-1 Impeccable present: picker first, the others on request`, () => {
  ordered(row(rule(), "| 2 |"), ["`vendored` or `user-installed`", "direction picker first", "Stitch and OpenDesign on request", "Claude Design when the user names it"], "row 2");
});

test(`${SPEC} FR-1 Impeccable present BUT: picker, credit question, lead cells and ladder unchanged`, () => {
  has(rule(), "This rule does not change the direction picker, its image-credit question, any matrix lead cell or the environment classification ladder");
  const m = routing();
  has(section(m, "Mockup route"), "offer Impeccable's direction picker first (comp-led needs the image-credit yes; code-led does not)");
  has(row(m, "| **mockup** |"), "| **mockup** | `impeccable` direction picker | `impeccable` direction picker anchored on the incumbent | `impeccable` direction picker | `stitch-design` |");
  has(section(m, "Environment classification"), "| 1 | The bridge's Step 0 skill source is `missing` | ENV-0 |");
});

test(`${SPEC} FR-1 decline and attribution`, () => {
  has(rule(), 'When the user declines, the proposal records "no visual reference"');
  has(section(designTools(), "Attribution"), "Juan Carlos Cadavid");
});

test(`${SPEC} design §4: the matrix names open-design and points at the shared reference`, () => {
  const m = routing();
  has(row(m, "**Supporting line**"), "`open-design` when the user asks for OpenDesign or `design-tools.md` selects it");
  has(row(m, "| `open-design` |"), "`open-design/SKILL.md` → *When to choose it*");
  const route = section(m, "Mockup route");
  const present = row(route, "- **Skill source `vendored` or `user-installed`:**");
  hasAll(present, ["Stitch and OpenDesign as available on request", "`open-design`"]);
  ordered(row(route, "- **Skill source `missing`:**"), ["`stitch-design`", "Claude Design", "`open-design`", "self-contained HTML sketch"], "matrix missing order");
  has(route, "`design-tools.md`");
});

test(`${SPEC} design §4: the bridge gives open-design a role and treats its DESIGN.md as input`, () => {
  const b = bridgeFile("SKILL.md");
  has(row(section(b, "Roles"), "| `open-design` (packaged)"), "`references/design-tools.md`");
  const input = row(section(b, "Design source of truth"), "| `.stitch/DESIGN.md`");
  hasAll(input, ["`docs/specs/<spec>/mockup/opendesign/DESIGN.md`", "Mockup input for one spec, never an authority"]);
});

test(`${SPEC} design §4: AGENTS.md and the docs name open-design`, () => {
  has(section(read("AGENTS.md"), "Design Skills"), "\n- `open-design` — ");
  hasAll(section(read("docs", "skills", "impeccable-bridge.md"), "Design Source of Truth"), ["`docs/specs/<spec-path>/mockup/opendesign/DESIGN.md`", "`references/design-tools.md`"]);
  has(read("docs", "flow.md"), "`stitch-design` / `open-design` / `gsap-animation`");
});

// ------------------------------------------- FR-2, FR-3, FR-4, FR-7: commands

const command = (n) => read(".claude", "commands", `${n}.md`);
const commandDoc = (n) => read("docs", "commands", `${n}.md`);
// Text from a marker up to the next marker.
function slice(text, from, to) {
  const a = text.indexOf(from);
  assert.notEqual(a, -1, `missing marker: ${from}`);
  const b = text.indexOf(to, a + from.length);
  assert.notEqual(b, -1, `missing marker: ${to}`);
  return text.slice(a, b);
}
const fallback = () => slice(command("akili-propose"), "#### Mockup Fallback (No Visual Input)", "Use `brainstorming`");
const visualReference = () => slice(command("akili-propose"), "### Visual Reference\n", "For `Deliverable: video`");
const specifyContext = () => slice(command("akili-specify"), "3. Read `docs/specs/$SPEC_PATH/proposal.md`", "4. Read nearby or dependent specs");
const specifyBullet = () => {
  has(specifyContext(), "OpenDesign), read `software-architect/references/specify-modes.md`, section *Visual Reference*");
  const modes = read(".claude", "skills", "software-architect", "references", "specify-modes.md");
  return row(section(modes, "Visual Reference"), "- A Visual Reference under `docs/specs/$SPEC_PATH/mockup/opendesign/`");
};
const skillRule = () => slice(command("akili-specify"), "Preferred UI/UX skill rule:", "#### Step 3.3");

test(`${SPEC} FR-2 GIVEN no visual input: the fallback offers OpenDesign in the FR-1 order`, () => {
  const f = fallback();
  has(f, "the user provides **no** Figma link, image, or existing design");
  ordered(row(f, "- **Impeccable skill source `missing`:**"), ["`stitch-design`", "Claude Design", "`open-design`", "self-contained HTML sketch"], "missing order");
  ordered(row(f, "- **Impeccable skill source `vendored` or `user-installed`**"), ["direction picker first", "Stitch and OpenDesign as available on request"], "picker first");
  has(row(f, "- **Impeccable skill source `vendored` or `user-installed`**"), "generate with `stitch-design` or `open-design` only when the user asks");
  has(row(f, "- If none of the three is available"), "self-contained HTML mockup");
});

test(`${SPEC} FR-2 the open-design bullet loads the skill, saves the mockup and handles a missing server`, () => {
  const bullet = row(fallback(), "- **OpenDesign** (`open-design`)");
  hasAll(bullet, ["load the `open-design` skill", "`docs/specs/$SPEC_PATH/mockup/opendesign/`", "record the paths in the Visual Reference", "`references/setup.md`"]);
});

test(`${SPEC} FR-2 AND: the command points at the shared reference, for a named tool and local material too`, () => {
  hasAll(row(fallback(), "- The full route"), ["`references/design-tools.md`", "names a tool", "must stay local", "decides instead of the order and every fallback in this section, including the Stitch → Claude Design one"]);
});

test(`${SPEC} FR-2 AND: Visual Reference Source and Location accept OpenDesign`, () => {
  has(row(visualReference(), "- Source:"), "Generated mockup (open-design)");
  has(row(visualReference(), "- Location:"), "docs/specs/<spec-path>/mockup/opendesign/");
});

test(`${SPEC} FR-2 BUT: a mockup is not mandatory`, () => {
  has(fallback(), "**opt-in and recommended** — never mandatory");
  has(fallback(), "Do not block the proposal on a mockup.");
});

test(`${SPEC} design §6: the Design routing block names OpenDesign on request`, () => {
  has(row(command("akili-constitution"), "   mockup route ("), "direction picker first; Stitch or OpenDesign on request");
});

test(`${SPEC} FR-3 THEN: specify reads the saved files without the daemon`, () => {
  hasAll(specifyBullet(), ["read the saved HTML, assets and screenshots directly", "no OpenDesign app or daemon is needed"]);
});

test(`${SPEC} FR-3 AND: tokens come from the saved DESIGN.md, else the HTML and CSS`, () => {
  ordered(specifyBullet(), ["design tokens from the `DESIGN.md` saved there", "compare", "`docs/ux-ui/design.md`"], "tokens");
  has(specifyBullet(), "With no saved `DESIGN.md`, derive them from the HTML and CSS and compare them the same way");
  has(row(command("akili-specify"), "- **Design Impact:** IF the proposal includes any visual design context (Figma, an agent-generated mockup, or a `.stitch/DESIGN.md` reference), break down"), "the `DESIGN.md` saved with an OpenDesign mockup");
});

test(`${SPEC} FR-3 AND: docs/ux-ui/design.md stays the authority`, () => {
  hasAll(specifyBullet(), ["stays the authority", "record each difference for the design gate", "never merge it silently"]);
});

test(`${SPEC} FR-3 BUT: the UI/UX skill rule keeps its lines and gains one`, () => {
  const rule = skillRule();
  hasAll(rule, [
    "its skills list `impeccable-bridge` plus the project's `## Skill Map` stack skills",
    "add `ui-ux-pro-max` only when the task needs catalog options",
    "the lead is `frontend-design`",
    "`stitch-design` remains the mockup fallback",
  ]);
  hasAll(row(rule, "- an OpenDesign mockup"), ["`DESIGN.md`", "respected", "when present"]);
});

test(`${SPEC} FR-4 validate recognizes mockup/opendesign/ for UI conformance`, () => {
  const line = row(command("akili-validate"), "   - `docs/specs/$SPEC_PATH/proposal.md` if present.");
  hasAll(line, ["**Visual Reference**", "`docs/specs/$SPEC_PATH/mockup/opendesign/`", "UI conformance"]);
});

// ------------------------------------------------- FR-7: documentation

test(`${SPEC} FR-7 docs/commands describe the changed steps`, () => {
  const propose = section(commandDoc("akili-propose"), "Visual Input & Mockup Fallback");
  hasAll(propose, ["`open-design`", "`docs/specs/<spec-path>/mockup/opendesign/`", "`references/design-tools.md`"]);
  hasAll(commandDoc("akili-specify"), [
    "`docs/specs/<spec-path>/mockup/opendesign/`",
    "without the daemon",
    "Design tokens come from the `DESIGN.md` saved there, or from the HTML and CSS when there is none",
    "`docs/ux-ui/design.md` stays the authority: differences go to the design gate",
  ]);
  has(commandDoc("akili-validate"), "`docs/specs/<spec-path>/mockup/opendesign/`");
});

test(`${SPEC} FR-7 the open-design skill page exists`, () => {
  has(read("docs", "skills", "open-design.md"), "OpenDesign");
});

const releases = () => read("CHANGELOG.md").split("\n## [").slice(1);

test(`${SPEC} FR-7 CHANGELOG states the skill, the reference and the command changes`, () => {
  // Selected by the entry's own title, so a later entry naming `open-design` does not take its place.
  const entry = releases().find((s) => s.includes("OpenDesign as a third design alternative"));
  assert.ok(entry, "no CHANGELOG section holds the OpenDesign entry");
  hasAll(row(entry, "- **Shared design-tools reference.**"), ["`akili install --force`", "`akili update`"]);
  hasAll(entry, ["Apache-2.0", "not bundled", "not affiliated", "46 skills", "design-tools.md", "/akili-propose", "/akili-specify", "/akili-validate", "/akili-constitution", "install --force"]);
});

test(`${SPEC} FR-7 BUT: released sections up to 2.52.0 do not mention OpenDesign`, () => {
  const older = releases().filter((s) => {
    const v = /^(\d+)\.(\d+)\.(\d+)/.exec(s);
    return v && (+v[1] - 2 || +v[2] - 52 || +v[3]) <= 0;
  });
  assert.ok(older.length > 10, "released sections found");
  older.forEach((s) => assert.doesNotMatch(s, /open-?design/i, s.split("\n")[0]));
});

// ---------------------------------------------------- validation remediation

test(`${SPEC} FR-5 workflow: confidential material is gated before the brief`, () => {
  const s = section(skill(), "Workflow");
  hasAll(row(s, "| 1. "), ["sensitive or confidential material", "before any brief or prompt", "confirm that sharing is off (Settings → Privacy)", "approve what goes into the brief and the prompt", "Choosing OpenDesign is not by itself that approval"]);
  assert.ok(s.indexOf("| 1. ") < s.indexOf("`collect_brief`"), "gate precedes collect_brief");
});

test(`${SPEC} FR-1 local material: telemetry is said and the workflow asks first`, () => {
  has(local(), "OpenDesign's telemetry can carry them until sharing is turned off (the `open-design` workflow asks for this before it starts), then let the user choose");
});

test(`${SPEC} FR-1 local material: the comp-led path reaches the image provider`, () => {
  has(row(local(), "- In row 2"), "comp-led path uses image generation, so the material reaches the image provider; code-led does not use it");
});

test(`${SPEC} FR-5 workflow: where the designSystem id comes from`, () => {
  hasAll(row(section(skill(), "Workflow"), "| 3. Project"), ["`od://design-systems/` resources", "no design system there holds them", "put the tokens from `docs/ux-ui/design.md` in the prompt"]);
});

test(`${SPEC} FR-4 validate: a difference settled at the design gate is not a finding`, () => {
  has(row(command("akili-validate"), "   - `docs/specs/$SPEC_PATH/proposal.md` if present."), "A difference between the mockup and `docs/ux-ui/design.md` that was settled at the design gate is not a finding.");
});

test(`${SPEC} FR-5 workflow: refusing the safeguard has its own outcome`, () => {
  has(row(section(skill(), "Workflow"), "| 1. "), "If the user refuses either one, do not start: offer the self-contained HTML mockup.");
});

// ------------------------------------------- follow-up: Impeccable pairing, draft design systems

test(`${SPEC} follow-up: OpenDesign and Impeccable are documented as complementary`, () => {
  const s = section(skill(), "Work with Impeccable");
  hasAll(s, ["complementary, not mutually exclusive", "does not change the selection rule"]);
  hasAll(row(s, "| OpenDesign |"), ["navigable prototype", "`DESIGN.md`", "`tokens.css`", "live preview", "Before implementation"]);
  hasAll(row(s, "| Impeccable |"), ["visual hierarchy", "contrast", "spacing", "accessibility", "microcopy", "prototype HTML", "real application frontend"]);
  const ref = section(designTools(), "OpenDesign with Impeccable");
  hasAll(ref, ["complementary, not mutually exclusive", "prototype HTML", "real application frontend", "does not change the *Selection rule*", "`open-design` → *Work with Impeccable*"]);
  has(read("docs", "skills", "open-design.md"), "complementary, not mutually exclusive");
});

test(`${SPEC} follow-up: a draft design system has a fallback`, () => {
  const w = section(skill(), "Workflow");
  has(row(w, "| 3. Project"), "A draft cannot be linked: see *Draft design system*");
  const d = row(w, "**Draft design system.**");
  hasAll(d, ["0.27.4", "`DESIGN_SYSTEM_NOT_PUBLISHED`", "Until it is published", "without `designSystem`", "`DESIGN.md` and `tokens.css` directly inside the project"]);
  assert.ok(d.indexOf("Until it is published") < d.indexOf("directly inside the project"));
});
