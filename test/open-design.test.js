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
  const order = ["| 2. Project | `create_project` with `name` and `designSystem`", "| 3. Generate | `start_run` with `project`, `prompt`, `skill` or `plugin`, and `requestId`", "| 4. Wait | `get_run`", "| 5. Review | `previewUrl`", "| 6. Pull | `get_artifact`"].map((n) => s.indexOf(n));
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
  const r = row(section(skill(), "Workflow"), "| 1. Brief");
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
    '"Don\'t share" at the first prompt, or Settings → Privacy',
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
  has(row(section(skill(), "Workflow"), "| 4. Wait"), "`queued` and `running` mean keep polling");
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
