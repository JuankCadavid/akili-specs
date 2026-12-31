"use strict";

// @akili-spec changes/open-design-alternative — Tester gap coverage (/akili-test).
// What test/open-design.test.js does not prove: the real install, doctor and list behavior for the
// new files, agreement between the files that mention OpenDesign, negative clauses, and the CRLF
// checkout. Expected values are literals copied from requirements.md at f4f709e.
//
// Every CLI spawn pins the home variables to a scratch directory, never the user's own.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const SPEC = "@akili-spec changes/open-design-alternative";
const ROOT = path.join(__dirname, "..");
const at = (rel) => path.join(ROOT, ...rel.split("/"));
const read = (rel) => fs.readFileSync(at(rel), "utf8").replace(/\r\n/g, "\n");

const SKILL = ".claude/skills/open-design/SKILL.md";
const MCP_TOOLS = ".claude/skills/open-design/references/mcp-tools.md";
const SETUP = ".claude/skills/open-design/references/setup.md";
const DESIGN_TOOLS = ".claude/skills/impeccable-bridge/references/design-tools.md";
const ROUTING = ".claude/skills/impeccable-bridge/references/design-routing.md";
const PROPOSE = ".claude/commands/akili-propose.md";
const SPECIFY_MODES = ".claude/skills/software-architect/references/specify-modes.md";
const PROPOSE_DOC = "docs/commands/akili-propose.md";
const NEW_FILES = [SKILL, MCP_TOOLS, SETUP, DESIGN_TOOLS, "docs/skills/open-design.md"];

function only(text, start) {
  const found = text.split("\n").filter((l) => l.startsWith(start));
  assert.equal(found.length, 1, `expected one line starting "${start}", got ${found.length}`);
  return found[0];
}
// Text from one marker up to the next; both must exist.
function between(text, from, to) {
  const a = text.indexOf(from);
  assert.notEqual(a, -1, `missing marker: ${from}`);
  const b = text.indexOf(to, a + from.length);
  assert.notEqual(b, -1, `missing marker: ${to}`);
  return text.slice(a, b);
}
const headings = (text) => text.split("\n").filter((l) => /^#{1,6} /.test(l)).map((l) => l.replace(/^#+ /, ""));

function walk(rel, out = []) {
  for (const e of fs.readdirSync(at(rel), { withFileTypes: true })) {
    const child = `${rel}/${e.name}`;
    if (child === "docs/specs") continue;
    if (e.isDirectory()) walk(child, out);
    else if (e.isFile() && e.name.endsWith(".md")) out.push(child);
  }
  return out;
}
const shipped = () => [...walk(".claude/commands"), ...walk(".claude/skills"), ...walk("docs"), "AGENTS.md", "README.md", "CHANGELOG.md"];

// ------------------------------------------------ FR-6: install, doctor, list

const PAYLOAD = [
  ["open-design", "SKILL.md"],
  ["open-design", "references", "mcp-tools.md"],
  ["open-design", "references", "setup.md"],
  ["impeccable-bridge", "references", "design-tools.md"],
];
// Claude, OpenCode, the three Antigravity roots, the Codex + Cursor shared root, Grok Bot.
const ROOTS = [
  ".claude/skills", ".config/opencode/skills",
  ".gemini/skills", ".gemini/config/skills", ".gemini/antigravity-cli/skills",
  ".agents/skills", "grok/workflows",
];

function akili(home, ...args) {
  const r = spawnSync(process.execPath, [at("bin/akili.js"), ...args], {
    encoding: "utf8",
    cwd: home,
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      CODEX_HOME: path.join(home, ".codex"),
      CURSOR_CONFIG_DIR: path.join(home, ".cursor"),
      GROK_HOME: path.join(home, ".grok"),
      AKILI_GROKBOT_TARGET: path.join(home, "grok", "workflows"),
      AKILI_OFFLINE: "1",
    },
  });
  // eslint-disable-next-line no-control-regex
  return { status: r.status, out: `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, "").replace(/\r\n/g, "\n") };
}
// The doctor or install lines about the open-design skill, trimmed.
const skillLines = (out) => out.split("\n").map((l) => l.trim()).filter((l) => /(^|[\\/ ])open-design( \(.*\))?$/.test(l));

test(`${SPEC} FR-6 install, doctor and list handle the new files`, async (t) => {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-open-design-")));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  for (const tool of ["all", "grokbot"]) {
    const r = akili(home, "install", "--tool", tool);
    assert.equal(r.status, 0, `install --tool ${tool}: ${r.out.slice(-2000)}`);
  }
  const claudeSkill = path.join(home, ".claude", "skills", "open-design", "SKILL.md");
  const packaged = fs.readFileSync(at(SKILL));

  await t.test("FR-6 the three skill files and design-tools.md reach every skills root byte for byte", () => {
    for (const root of ROOTS) {
      for (const file of PAYLOAD) {
        const target = path.join(home, ...root.split("/"), ...file);
        assert.ok(fs.existsSync(target), `${root}: ${file.join("/")} installed`);
        assert.ok(fs.readFileSync(target).equals(fs.readFileSync(path.join(at(".claude/skills"), ...file))), `${root}: ${file.join("/")} byte-identical`);
      }
      const dir = path.join(home, ...root.split("/"), "open-design");
      assert.deepEqual(fs.readdirSync(dir).sort(), ["SKILL.md", "references"], `${root}: nothing extra`);
    }
  });

  await t.test("FR-2 the OpenDesign option survives the command conversion of each tool", () => {
    for (const rel of [".claude/commands/akili-propose.md", ".config/opencode/commands/akili-propose.md", ".gemini/skills/akili-propose/SKILL.md", ".agents/skills/akili-propose/SKILL.md", "grok/workflows/akili-propose/SKILL.md"]) {
      const text = fs.readFileSync(path.join(home, ...rel.split("/")), "utf8").replace(/\r\n/g, "\n");
      assert.match(only(text, "- **OpenDesign** (`open-design`)"), /mockup\/opendesign\/`/, rel);
      assert.match(only(text, "- Source: [Figma"), /Generated mockup \(open-design\)/, rel);
    }
  });

  await t.test("FR-6 doctor reports open-design OK for every tool", () => {
    const r = akili(home, "doctor", "--tool", "all");
    assert.equal(r.status, 0, r.out.slice(-2000));
    assert.deepEqual(skillLines(r.out), Array(6).fill("OK open-design"));
    const g = akili(home, "doctor", "--tool", "grokbot");
    assert.deepEqual(skillLines(g.out), ["OK open-design"]);
  });

  await t.test("FR-6 an edited SKILL.md is kept and reported as different; --force restores it", () => {
    const mine = Buffer.concat([packaged, Buffer.from("\nmy own note\n")]);
    fs.writeFileSync(claudeSkill, mine);

    assert.deepEqual(skillLines(akili(home, "doctor", "--tool", "claude").out), ["DIFFERS open-design (SKILL.md)"]);

    const kept = akili(home, "install", "--tool", "claude");
    assert.equal(kept.status, 0);
    const line = skillLines(kept.out);
    assert.equal(line.length, 1);
    assert.match(line[0], /^skip existing .*open-design \(differs: SKILL\.md\)$/);
    assert.ok(fs.readFileSync(claudeSkill).equals(mine), "the user's edit is untouched");

    const forced = akili(home, "install", "--tool", "claude", "--force");
    assert.equal(forced.status, 0);
    assert.match(skillLines(forced.out)[0], /^overwrite .*open-design$/);
    assert.ok(fs.readFileSync(claudeSkill).equals(packaged), "--force restores the packaged bytes");
  });

  await t.test("FR-6 a deleted SKILL.md is MISSING, fails doctor, and --fix restores it", () => {
    fs.rmSync(claudeSkill);
    const r = akili(home, "doctor", "--tool", "claude");
    assert.notEqual(r.status, 0, "doctor exits non-zero");
    assert.deepEqual(skillLines(r.out), ["MISSING open-design"]);
    akili(home, "doctor", "--tool", "claude", "--fix");
    assert.ok(fs.existsSync(claudeSkill) && fs.readFileSync(claudeSkill).equals(packaged), "--fix restores it");
  });

  await t.test("FR-6 an older impeccable-bridge folder without design-tools.md is reported, and --force adds it", () => {
    const target = path.join(home, ".agents", "skills", "impeccable-bridge", "references", "design-tools.md");
    fs.rmSync(target);
    const kept = akili(home, "install", "--tool", "codex");
    assert.match(kept.out, /skip existing .*impeccable-bridge \(differs: references\/design-tools\.md\)/);
    assert.ok(!fs.existsSync(target), "skip policy adds nothing");
    akili(home, "install", "--tool", "codex", "--force");
    assert.ok(fs.readFileSync(target).equals(fs.readFileSync(at(DESIGN_TOOLS))));
  });

  await t.test("FR-6 list names open-design and totals 46 skills", () => {
    const r = akili(home, "list");
    assert.equal(r.status, 0);
    assert.deepEqual(skillLines(r.out), ["open-design"]);
    // The live count, so the next packaged skill does not break this test; 46 is pinned for this spec in docs/cli.md.
    const dirs = fs.readdirSync(at(".claude/skills")).filter((d) => fs.existsSync(path.join(at(".claude/skills"), d, "SKILL.md")));
    assert.ok(dirs.length >= 46, `packaged skills: ${dirs.length}`);
    assert.match(r.out, new RegExp(`\\| ${dirs.length} skills \\|`));
  });
});

// --------------------------------------------------- agreement between files

test(`${SPEC} FR-1 / FR-2 the fallback order is the same in every file that states it`, () => {
  const order = (text) => {
    const found = [["stitch", /stitch/i], ["claude", /claude.design/i], ["opendesign", /open-?design/i], ["html", /HTML (sketch|mockup)/i]]
      .map(([name, re]) => [name, text.search(re)]);
    assert.ok(found.every(([, i]) => i >= 0), `all four options in: ${text}`);
    return found.sort((a, b) => a[1] - b[1]).map(([name]) => name);
  };
  const doc = read(PROPOSE_DOC);
  const stated = {
    [DESIGN_TOOLS]: between(read(DESIGN_TOOLS), "| 3 | Skill source `missing`", "When the user declines"),
    [ROUTING]: only(read(ROUTING), "- **Skill source `missing`:**"),
    [`${PROPOSE} (bullet)`]: only(read(PROPOSE), "- **Impeccable skill source `missing`:**"),
    [`${PROPOSE} (steps)`]: between(read(PROPOSE), "  - Offer to generate the mockup with the `stitch-design` skill", "A generated mockup counts as")
      .split("\n").filter((l) => /^( {2}- Offer to generate|- If Stitch MCP|- \*\*OpenDesign|- If none of the three)/.test(l))
      .map((l) => l.replace(/^ {2}- Offer to generate the mockup with the `stitch-design` skill.*/, "stitch").replace(/^- If Stitch MCP is unavailable, fall back to the \*\*Claude Design.*/, "claude design").replace(/^- \*\*OpenDesign.*/, "opendesign")).join("\n"),
    [`${PROPOSE_DOC} (order)`]: between(doc, "when the skill source is `missing` it keeps the", " order (routing"),
    [`${PROPOSE_DOC} (steps)`]: between(doc, "When Stitch MCP is unavailable", "A tool named by the user"),
  };
  for (const [where, text] of Object.entries(stated)) assert.deepEqual(order(text), ["stitch", "claude", "opendesign", "html"], where);
});

test(`${SPEC} FR-2 / FR-3 / FR-4 the save path has one spelling everywhere`, () => {
  const seen = {};
  for (const file of shipped()) {
    for (const [token] of read(file).matchAll(/[^\s`|,;()[\]]*mockups?\/open[-_ ]?design[^\s`|,;()[\]]*/gi)) (seen[file] ??= []).push(token);
  }
  for (const [file, tokens] of Object.entries(seen)) {
    for (const token of tokens) assert.match(token, /^(docs\/specs\/(<spec-path>|<spec>|\$SPEC_PATH)\/)?mockup\/opendesign\/(DESIGN\.md)?$/, file);
  }
  for (const file of [PROPOSE, SPECIFY_MODES, ".claude/commands/akili-validate.md", SKILL, DESIGN_TOOLS, PROPOSE_DOC, "docs/commands/akili-specify.md", "docs/commands/akili-validate.md"]) {
    assert.ok(seen[file]?.some((x) => x.startsWith("docs/specs/")), `${file} states the full path`);
  }
});

test(`${SPEC} FR-1 every pointer in the new files reaches a file and heading that exist`, () => {
  const skillPath = (name, rest) => `.claude/skills/${name}/${rest}`;
  const own = (file) => file.match(/^\.claude\/skills\/([^/]+)\//)?.[1];
  const misses = [];
  let checked = 0;
  const file = (from, target) => {
    checked += 1;
    if (!fs.existsSync(at(target))) misses.push(`${from}: file ${target}`);
  };
  const heading = (from, target, name) => {
    checked += 1;
    if (!headings(read(target)).some((h) => h === name || h.startsWith(`${name} (`))) misses.push(`${from}: heading "${name}" in ${target}`);
  };
  for (const from of NEW_FILES) {
    const text = read(from);
    for (const [, name, ref] of text.matchAll(/`([\w-]+)` → `(references\/[\w-]+\.md)`/g)) file(from, skillPath(name, ref));
    if (own(from)) for (const [, ref] of text.matchAll(/(?<!→ )`(references\/[\w-]+\.md)`/g)) file(from, skillPath(own(from), ref));
    for (const [, name] of text.matchAll(/`(design-[\w-]+\.md)`/g)) file(from, skillPath("impeccable-bridge", `references/${name}`));
    for (const [, name, h] of text.matchAll(/`([a-z][\w-]+)` → \*([^*]+)\*/g)) heading(from, skillPath(name, "SKILL.md"), h);
    for (const [, name, h] of text.matchAll(/`\/(akili-[\w-]+)` → \*([^*]+)\*/g)) heading(from, `.claude/commands/${name}.md`, h);
    for (const [, h] of text.matchAll(/\(see \*?([A-Z][^)*]+)\*?\)/g)) heading(from, from, h);
    for (const [, rel] of text.matchAll(/`(\.\.\/[^`]+)`/g)) file(from, path.posix.join(path.posix.dirname(from), rel));
  }
  // The routing matrix card points into the new skill.
  const card = only(read(ROUTING), "| `open-design` |").match(/`open-design\/SKILL\.md` → \*([^*]+)\*/);
  assert.ok(card, "the matrix card names its section");
  heading(ROUTING, SKILL, card[1]);
  assert.deepEqual(misses, []);
  assert.ok(checked >= 14, `the scan found its pointers: ${checked}`);
});

test(`${SPEC} FR-1 the comparison and the selection rule live in one file only`, () => {
  const isCopy = (line) => line.startsWith("|") && [/stitch/i, /claude.design/i, /open-?design/i].every((re) => re.test(line));
  const holders = shipped().filter((f) => f !== "CHANGELOG.md" && read(f).split("\n").some(isCopy));
  assert.deepEqual(holders, [DESIGN_TOOLS], "files with a table row that weighs the three tools");
  assert.deepEqual(shipped().filter((f) => /third peer alternative/.test(read(f))), [DESIGN_TOOLS]);
});

test(`${SPEC} FR-1 AND: the comparison fills every cell for the three tools`, () => {
  const rows = between(read(DESIGN_TOOLS), "## Comparison", "## Attribution").split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| |"));
  assert.equal(rows.length, 5);
  for (const r of rows) {
    const cells = r.split("|").slice(1, -1).map((c) => c.trim());
    assert.equal(cells.length, 4, r);
    assert.ok(cells.every((c) => c.length > 3), `empty cell: ${r}`);
  }
  const best = rows.find((r) => r.startsWith("| Best at |")).split("|").slice(2, -1).map((c) => c.trim());
  assert.equal(new Set(best).size, 3, "each tool has its own strengths");
});

test(`${SPEC} FR-5 the workflow, the tool table and the setup commands agree`, () => {
  const known = [...between(read(MCP_TOOLS), "## Tools", "Notes:").matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)].map((m) => m[1]);
  assert.equal(known.length, 22);
  const used = new Set([SKILL, SETUP, DESIGN_TOOLS].flatMap((f) => [...read(f).matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)].map((m) => m[1])));
  assert.ok(used.size >= 10, `tools named in the guide: ${used.size}`);
  assert.deepEqual([...used].filter((n) => !known.includes(n)), [], "tools the server does not have");

  const slugs = [...only(read(SETUP), "`claude`, ").matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const installs = [...read(SETUP).matchAll(/`od mcp install ([a-z-]+)`/g)].map((m) => m[1]);
  assert.deepEqual(installs, ["claude", "cursor", "antigravity", "codex"]);
  assert.deepEqual(installs.filter((s) => !slugs.includes(s)), [], "install commands with an unknown slug");
});

// ---------------------------------------------------------- negative clauses

test(`${SPEC} FR-1 BUT: OpenDesign leads no cell of the routing matrix`, () => {
  const rows = between(read(ROUTING), "\n## Matrix", "**Supporting line**").split("\n").filter((l) => l.startsWith("| **"));
  assert.equal(rows.length, 8, "eight activities");
  rows.forEach((r) => assert.doesNotMatch(r, /open-?design/i));
});

test(`${SPEC} FR-1 BUT: with Impeccable present no file offers OpenDesign or Stitch as a default`, () => {
  const lines = [
    only(read(DESIGN_TOOLS), "| 2 |"),
    only(read(ROUTING), "- **Skill source `vendored` or `user-installed`:**"),
    only(read(PROPOSE), "- **Impeccable skill source `vendored` or `user-installed`**"),
  ];
  for (const l of lines) {
    assert.ok(l.search(/direction picker/) < l.search(/OpenDesign/), "the picker comes before OpenDesign");
    assert.match(l, /on request/);
    assert.doesNotMatch(l, /recommended default|third (option|peer)/);
  }
});

test(`${SPEC} FR-3 BUT: the UI/UX skill rule gains exactly one OpenDesign line`, () => {
  const bullets = between(read(".claude/commands/akili-specify.md"), "Preferred UI/UX skill rule:", "#### Step 3.3").split("\n").filter((l) => l.startsWith("- "));
  const added = bullets.filter((l) => /open-?design/i.test(l));
  assert.equal(added.length, 1);
  assert.doesNotMatch(added[0], /\b(replaces?|instead of|skip|overrides?|authority)\b/i, "the added line changes no other rule");
});

const workflowSteps = () => between(read(SKILL), "## Workflow", "**Project id.**").split("\n").filter((l) => /^\| \d/.test(l));

test(`${SPEC} FR-5 the safeguard for sensitive material comes before the brief, project and run calls`, () => {
  const steps = workflowSteps();
  const guard = steps.findIndex((s) => /sensitive or confidential material/.test(s) && /sharing is off/.test(s) && /approve what goes into the brief and the prompt/.test(s));
  assert.notEqual(guard, -1, "a step asks for sharing off and for approval of the content");
  for (const call of ["collect_brief", "create_project", "start_run"]) {
    const first = steps.findIndex((s) => s.includes(`\`${call}\``));
    assert.notEqual(first, -1, `a step calls ${call}`);
    assert.ok(guard < first, `the safeguard (row ${guard + 1}) comes before ${call} (row ${first + 1})`);
  }
});

test(`${SPEC} FR-5 BUT: no workflow step deletes, cancels or writes files`, () => {
  const steps = workflowSteps();
  // Pinned by name: a step added, lost, renamed or moved must be a deliberate change here too.
  assert.deepEqual(steps.map((s) => s.split("|")[1].trim()), ["1. Safeguard", "2. Brief", "3. Project", "4. Generate", "5. Wait", "6. Review", "7. Pull"]);
  steps.forEach((s) => assert.doesNotMatch(s, /delete_|cancel_run|write_file/));
  // Every other mention of a destructive tool outside the tool table carries the user's request.
  for (const f of [SKILL, MCP_TOOLS]) {
    const lines = read(f).split("\n").filter((l) => /delete_(project|file)/.test(l) && !l.startsWith("|"));
    assert.ok(lines.length > 0, `${f} states the rule`);
    lines.forEach((l) => assert.match(l, /(unless|only when) the user asks/, f));
  }
});

test(`${SPEC} FR-5 privacy: every file that says data stays local also names the provider and the telemetry`, () => {
  const claims = NEW_FILES.filter((f) => /stay on the( user's)? machine/.test(read(f)));
  assert.deepEqual(claims.sort(), [DESIGN_TOOLS, SKILL, "docs/skills/open-design.md"].sort());
  for (const f of claims) {
    assert.match(read(f), /the model provider still sees the prompts/i, f);
    assert.match(read(f), /on by default/, f);
    assert.doesNotMatch(read(f), /nothing leaves|never leaves|fully private|100% local|no telemetry/i, f);
  }
});

test(`${SPEC} FR-5 setup BUT: the sample entry is valid JSON made only of placeholders`, () => {
  const blocks = [...read(SETUP).matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 1);
  const entry = blocks[0].mcpServers["open-design"];
  const placeholder = "<absolute path from the app>";
  assert.deepEqual(entry, { command: placeholder, args: [placeholder, "mcp"], env: { OD_DATA_DIR: placeholder } });
});

// ------------------------------------------------------------- NFR-1 to NFR-3

test(`${SPEC} NFR-1 the new files and every OpenDesign line are English, generic and free of private detail`, () => {
  const text = [
    ...NEW_FILES.map((f) => [f, read(f)]),
    ...shipped().filter((f) => !NEW_FILES.includes(f)).map((f) => [f, read(f).split("\n").filter((l) => /open-?design/i.test(l)).join("\n")]),
  ].filter(([, body]) => body);
  assert.ok(text.length > NEW_FILES.length + 8, `files scanned: ${text.length}`);
  const banned = {
    email: /[\w.+-]+@[\w-]+\.[a-z]{2,}/i,
    "account id": /\b\d{12}\b/,
    "private address": /\b(10|127|192\.168|172\.(1[6-9]|2\d|3[01]))(\.\d{1,3}){2,3}\b|localhost/i,
    "internal domain": /\b[\w-]+\.(internal|corp|intranet|local)\b/i,
    "AWS profile": /--profile|AWS_PROFILE/,
    "named requester": /\b(requested|asked|reported) by [A-Z]/,
    "non-English letter": /[áéíóúñü¿¡]/i,
  };
  for (const [f, body] of text) for (const [name, re] of Object.entries(banned)) assert.doesNotMatch(body, re, `${name} in ${f}`);
  const urls = NEW_FILES.flatMap((f) => [...read(f).matchAll(/https?:\/\/[^\s)"'`;]+/g)].map((m) => m[0]));
  assert.deepEqual([...new Set(urls)], ["https://github.com/nexu-io/open-design"], "only the upstream project is linked");
});

test(`${SPEC} NFR-2 setup and tool detail sit in references/, not in SKILL.md`, () => {
  const s = read(SKILL);
  assert.ok(s.split("\n").length < 200);
  for (const detail of ["od mcp install", "mcpServers", "OD_DATA_DIR", "/usr/bin/od", "`od://focus/active`", "example-web-prototype"]) {
    assert.ok(!s.includes(detail), `SKILL.md repeats ${detail}`);
    assert.ok(`${read(SETUP)}${read(MCP_TOOLS)}`.includes(detail), `references/ holds ${detail}`);
  }
});

test(`${SPEC} NFR-3 the contract suite passes on a CRLF checkout`, (t) => {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), "akili-open-design-crlf-"));
  t.after(() => fs.rmSync(copy, { recursive: true, force: true }));
  // What test/open-design.test.js reads; a new input there must be added here.
  const inputs = [
    ...NEW_FILES, SPECIFY_MODES, ...walk(".claude/commands"), ...walk(".claude/skills/impeccable-bridge"), ...walk("docs/commands"),
    ".claude/skills/akili-panel/hooks/flow.mjs", ".mcp.json.example", "AGENTS.md", "CHANGELOG.md", "docs/cli.md", "docs/flow.md", "docs/overview.md",
    "docs/skills/README.md", "docs/skills/governance.md", "docs/skills/impeccable-bridge.md", "test/open-design.test.js",
  ];
  for (const rel of new Set(inputs)) {
    const target = path.join(copy, ...rel.split("/"));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, read(rel).replace(/\n/g, "\r\n"));
  }
  assert.ok(fs.readFileSync(path.join(copy, ...SKILL.split("/")), "utf8").includes("\r\n"), "the copy is CRLF");
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // a nested run reports by its own exit code
  const r = spawnSync(process.execPath, [path.join(copy, "test", "open-design.test.js")], { cwd: copy, env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout.split("\n").filter((l) => /not ok|✖|missing|ENOENT/.test(l)).slice(0, 20).join("\n") || r.stderr.slice(-1000));
  assert.match(r.stdout, /(#|ℹ) pass [1-9]\d+/, "the nested suite ran");
});
