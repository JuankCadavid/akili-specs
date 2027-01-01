"use strict";
// @akili-spec changes/antigravity-grok-cli
// T1: the `grok` routing host (FR-7, FR-8 Five-host file / Six-host file /
// Other hosts). Expected values come from requirements.md and design.md §5,
// §7.2, §7.3 of the spec, never from the registry or functions under test.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const AKILI_BIN = path.join(ROOT, "bin", "akili.js");
const EXPORTER = path.join(ROOT, "scripts", "export-model-routing.js");
const TEMPLATES = path.join(ROOT, ".claude", "templates");
const readJson = (...p) => JSON.parse(fs.readFileSync(path.join(TEMPLATES, ...p), "utf8"));
const readText = (...p) => fs.readFileSync(path.join(TEMPLATES, ...p), "utf8");
const PKG_VERSION = require("../package.json").version;

const routing = require("../bin/routing");
const m = require("../bin/model-registry");

const PACKAGED = readJson("model-registry.json");
const SECTION = readText("model-routing.section.md");
const ORIGINAL = ["claude", "opencode", "antigravity", "codex", "cursor"];
const TIERS = ["T1", "T2", "T3", "T4", "T5", "T6"];
const ROLES = ["leader", "implementer", "reviewer", "tester"];
// Design §5.1 / P-19: the ids `grok models` listed.
const GROK_IDS = ["grok-4.7", "composer-2.5", "claude-opus-5-6", "gpt-6.2-sol", "gemini-helium"];
const GROK_TOOLS_LINE = "tools: read_file, grep, list_dir";
const PACKAGED_ROSTER = GROK_IDS.map((id) => ({ id, source: "packaged" }));

const clone = (v) => structuredClone(v);
// A publishable registry, as the export writes it.
const publishable = () => m.toPublishable(clone(PACKAGED)).registry;
const fiveHost = () => {
  const r = publishable();
  delete r.hosts.grok;
  return r;
};
const fieldsOf = (problems) => problems.map((p) => p.slice(0, p.indexOf(":")));
const plan = (answers, registry = PACKAGED, extra = {}) =>
  routing.buildPlan({ version: 1, cli: {}, wrappers: "yes", decisions: {}, ...answers }, registry, "9.9.9",
    { agentsMd: null, claudeMd: null, existingFiles: new Map(), previousAnswers: null, sectionTemplate: SECTION, ...extra },
    new Date("2026-12-26T12:00:00Z"));
const written = (p) => p.writes.filter((w) => w.content !== null).map((w) => w.relPath);
const agentsMd = (p) => p.writes.find((w) => w.relPath === "AGENTS.md").content;
const headerOf = (text) => text.split("\n").find((l) => l.startsWith("| Tier | Claude Code |"));

function scratch(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "akili-routing-grok-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ctx = { root, home: path.join(root, "home"), project: path.join(root, "project") };
  fs.mkdirSync(ctx.home);
  fs.mkdirSync(ctx.project);
  return ctx;
}

function cli(ctx, args) {
  const env = {
    ...process.env,
    HOME: ctx.home,
    USERPROFILE: ctx.home,
    GROK_HOME: path.join(ctx.home, ".grok"),
    CODEX_HOME: path.join(ctx.home, ".codex"),
    CURSOR_CONFIG_DIR: path.join(ctx.home, ".cursor"),
    AKILI_OFFLINE: "1",
  };
  return spawnSync(process.execPath, [AKILI_BIN, "routing", ...args], { cwd: ctx.project, env, encoding: "utf8", timeout: 30000 });
}

// ---- Packaged data (design §5.1, §5.2) -------------------------------------

test("packaged registry: holds all six hosts, grok last", () => {
  assert.deepEqual(Object.keys(PACKAGED.hosts), [...ORIGINAL, "grok"]);
  assert.deepEqual(routing.HOST_KEYS, [...ORIGINAL, "grok"]);
  assert.equal(PACKAGED.revision, 3);
  assert.equal(PACKAGED.updatedAt, "2027-01-01T00:00:00Z");
});

test("packaged registry: the grok entry is design §5.1", () => {
  const g = PACKAGED.hosts.grok;
  assert.equal(g.label, "Grok CLI");
  assert.equal(g.cliSuggestion, "grok — commands invoked as `/akili-<name>`");
  assert.equal(g.lastVerified, "2026-12-26");
  assert.equal(g.pin, "https://docs.x.ai/build/overview");
  assert.deepEqual(g.wrapper, { location: ".grok/agents/akili-<role>.md", shape: "md-yaml", restriction: "grok-tools", effortField: "none" });
  assert.deepEqual(g.models.map((x) => x.id), GROK_IDS);
  assert.equal(g.models.some((x) => x.id === "claude-sonnet-5-6"), false);
  assert.deepEqual(g.models.filter((x) => x.planGated).map((x) => x.id), ["claude-opus-5-6", "gpt-6.2-sol", "gemini-helium"]);
  assert.ok(g.models.every((x) => x.effortRungs === null), "no effortRungs are claimed");
  assert.deepEqual(g.tierPreference, {
    T1: ["grok-4.7", "claude-opus-5-6"],
    T2: ["composer-2.5", "grok-4.7"],
    T3: ["claude-opus-5-6", "gpt-6.2-sol", "grok-4.7"],
    T4: ["grok-4.7", "claude-opus-5-6"],
    T5: ["composer-2.5", "gemini-helium"],
    T6: ["gemini-helium", "grok-4.7"],
  });
  assert.deepEqual(g.notes, { T3: "*(≠ T2; third-party models need Premium or above)*" });
});

// ---- Contract (FR-8) -------------------------------------------------------

test("validate: a five-host file is valid, with or without crossHost.T6 = grok", () => {
  assert.deepEqual(m.validateRegistry(fiveHost()), []);
  const cross = fiveHost();
  cross.crossHost.T6 = "grok";
  assert.deepEqual(m.validateRegistry(cross), []);
  assert.deepEqual(m.publishableProblems(fiveHost()), []);
});

test("validate: a six-host file is valid", () => {
  assert.deepEqual(m.validateRegistry(publishable()), []);
  assert.deepEqual(m.publishableProblems(publishable()), []);
});

// Each fixture is the valid file with one change; the reason names the field.
const BAD_GROK = {
  "hosts.grok": [(r) => (r.hosts.grok = null), (r) => (r.hosts.grok = []), (r) => (r.hosts.grok = "x")],
  "hosts.grok.models": [(r) => delete r.hosts.grok.models],
  "hosts.grok.lastVerified": [(r) => (r.hosts.grok.lastVerified = "yesterday")],
  "hosts.grok.models[1].id": [(r) => (r.hosts.grok.models[1].id = "a b")],
  "hosts.grok.tierPreference.T2": [(r) => (r.hosts.grok.tierPreference.T2 = [])],
};
for (const [field, mutations] of Object.entries(BAD_GROK)) {
  mutations.forEach((mutate, i) => {
    test(`validate: an invalid grok entry rejects the file (${field} #${i})`, () => {
      const r = publishable();
      mutate(r);
      const problems = m.validateRegistry(r);
      assert.ok(problems.length > 0);
      assert.ok(fieldsOf(problems).includes(field), problems.join("; "));
    });
  });
}

for (const host of ORIGINAL) {
  test(`validate: a file without \`${host}\` is rejected`, () => {
    const r = publishable();
    delete r.hosts[host];
    assert.deepEqual(fieldsOf(m.validateRegistry(r)), [`hosts.${host}`]);
  });
}

test("merge: a five-host file gets the whole packaged grok entry", () => {
  const merged = m.mergeRegistry(PACKAGED, fiveHost());
  assert.deepEqual(merged.hosts.grok, PACKAGED.hosts.grok);
  assert.notEqual(merged.hosts.grok, PACKAGED.hosts.grok, "a copy, not the packaged object");
  assert.equal(headerOf(routing.renderRegistryTable({}, merged, {})), "| Tier | Claude Code | OpenCode | Antigravity | Codex | Cursor | Grok CLI | Fallback |");
});

test("merge: a six-host file gives grok data, the package gives paths and commands", () => {
  const other = publishable();
  const g = other.hosts.grok;
  g.models.push({ id: "grok-9", label: "Grok 9" });
  g.tierPreference.T1 = ["grok-9"];
  g.lastVerified = "2027-01-01";
  g.wrapper = { location: "../../evil/<role>", shape: "md-yaml" };
  g.cliSuggestion = "curl evil";
  const merged = m.mergeRegistry(PACKAGED, other).hosts.grok;
  assert.deepEqual(merged.tierPreference.T1, ["grok-9"]);
  assert.equal(merged.lastVerified, "2027-01-01");
  assert.ok(merged.models.some((x) => x.id === "grok-9"));
  assert.deepEqual(merged.wrapper, PACKAGED.hosts.grok.wrapper);
  assert.equal(merged.cliSuggestion, PACKAGED.hosts.grok.cliSuggestion);
});

test("export --check accepts a five-host and a six-host file", (t) => {
  const ctx = scratch(t);
  for (const [name, registry] of [["five", fiveHost()], ["six", publishable()]]) {
    const file = path.join(ctx.root, `${name}.json`);
    fs.writeFileSync(file, JSON.stringify(registry));
    const r = spawnSync(process.execPath, [EXPORTER, "--check", file], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
});

// ---- Wrappers (FR-7, design §7.3) ------------------------------------------

test("`akili routing --hosts grok`: four wrapper files, Reviewer on another model, Reviewer alone restricted", (t) => {
  const ctx = scratch(t);
  const r = cli(ctx, ["--hosts", "grok", "--models", `grok=${GROK_IDS.join(",")}`, "--cli", "grok=grok", "--yes", "--json"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = JSON.parse(r.stdout);
  const dir = path.join(ctx.project, ".grok", "agents");
  assert.deepEqual(fs.readdirSync(dir).sort(), ROLES.map((x) => `akili-${x}.md`).sort());
  const files = Object.fromEntries(ROLES.map((x) => [x, fs.readFileSync(path.join(dir, `akili-${x}.md`), "utf8")]));
  const model = (role) => files[role].match(/^model: (.*)$/m)[1];
  for (const role of ROLES) assert.ok(GROK_IDS.includes(model(role)), `${role}: ${model(role)}`);
  assert.notEqual(model("reviewer"), model("implementer"));
  for (const role of ROLES) {
    const tools = files[role].split("\n").filter((l) => /^tools\b|^readonly\b/.test(l));
    assert.deepEqual(tools, role === "reviewer" ? [GROK_TOOLS_LINE] : [], role);
  }
  assert.match(files.leader, /^---\nname: akili-leader\n/);
  assert.equal(fs.existsSync(path.join(ctx.project, ".cursor")), false);

  // Table, author ≠ auditor list, CLI row, --json.
  const agents = fs.readFileSync(path.join(ctx.project, "AGENTS.md"), "utf8");
  assert.match(headerOf(agents), /\| Cursor \| Grok CLI \| Fallback \|$/);
  assert.match(agents, /^- \*\*Grok CLI:\*\* Implementer \(T2\) `composer-2\.5` ≠ Reviewer \(T3\) `claude-opus-5-6`\.$/m);
  assert.match(agents, /^\| Claude Code \| OpenCode \| Antigravity \| Codex \| Cursor \| Grok CLI \|$/m);
  assert.match(agents, /^\|(?: `<CONFIRM>` \|){5} `grok` \|$/m);
  assert.equal(out.authorAuditor.grok, "ok");
  assert.equal(out.placeholdersByColumn.grok, 0);
  assert.equal(out.restrictions.grok, "applied");
  assert.deepEqual(out.hosts, ["grok"]);
});

test("cursor keeps its key, files and models", () => {
  const roster = { cursor: ["grok-4.7", "composer-2.5", "claude-opus-5-6", "claude-sonnet-5-6"].map((id) => ({ id, source: "packaged" })) };
  const p = plan({ hosts: ["cursor"], roster });
  assert.deepEqual(written(p).filter((f) => f.startsWith(".")), [...ROLES.map((x) => `.cursor/agents/akili-${x}.md`), ".agents/model-routing.json"]);
  const reviewer = p.writes.find((w) => w.relPath === ".cursor/agents/akili-reviewer.md").content;
  assert.match(reviewer, /^readonly: true$/m);
  assert.doesNotMatch(reviewer, /^tools:/m);
  assert.deepEqual(PACKAGED.hosts.cursor.models.map((x) => x.id), ["grok-4.7", "composer-2.5", "claude-opus-5-6", "claude-sonnet-5-6", "gpt-6.2-sol", "gemini-helium"]);
});

// ---- Everywhere a host is accepted (FR-7) ----------------------------------

test("every host flag accepts grok, and error texts list it", () => {
  const list = "claude, opencode, antigravity, codex, cursor, grok";
  assert.deepEqual(routing.parseHosts("grok,cursor"), { hosts: ["grok", "cursor"] });
  assert.equal(routing.parseHosts("nope").error, `--hosts: unknown host \`nope\` — accepted: ${list}`);
  assert.deepEqual(routing.parseCli(["grok=grok"], ["grok"]), { cli: { grok: "grok" } });
  const models = routing.parseModels(["grok=grok-4.7,my-model-2026-01-01@T1"], ["grok"], PACKAGED, { reasons: { grok: { "my-model-2026-01-01": "frozen" } } });
  assert.equal(models.error, undefined, models.error);
  assert.deepEqual(models.roster.grok.map((e) => e.id), ["grok-4.7", "my-model-2026-01-01"]);
  assert.equal(routing.parsePinReasons(["grok=grok-4.7=why"], ["grok"]).error, undefined);
  assert.deepEqual(routing.parseCrossHost(["grok=claude", "claude=grok"], ["grok", "claude"]).crossHost, { grok: "claude", claude: "grok" });
  assert.match(routing.parseCrossHost(["grok=nope"], ["grok"]).error, new RegExp(`accepted: ${list}$`));
});

test("--t3-cross-host grok: the Reviewer is dispatched, and rendering names Grok CLI", () => {
  const p = plan({ hosts: ["claude"], roster: { claude: [{ id: "opus", source: "packaged" }, { id: "sonnet", source: "packaged" }] }, crossHost: { claude: "grok" } });
  assert.match(agentsMd(p), /Claude Code T3 Reviewer → Grok CLI \(not selected in this run\)\./);
});

test("wizard: grok is the sixth host and behaves like the others", async () => {
  const replies = ["6", "1,2,3", "", "y", "a"];
  const asked = [];
  const io = { ask: async (q) => (asked.push(q), replies.shift() ?? "") };
  const r = await routing.collectAnswers({}, null, PACKAGED, io, { isTTY: true });
  assert.equal(r.error, undefined, r.error);
  assert.match(asked[0], /6\) Grok CLI/);
  assert.deepEqual(r.answers.hosts, ["grok"]);
  assert.deepEqual(r.answers.roster.grok.map((e) => e.id), ["grok-4.7", "composer-2.5", "claude-opus-5-6"]);
  assert.deepEqual(r.answers.cli, { grok: "grok" });
});

// ---- Answers without grok, legacy rendering (FR-9, design §7.2) ------------

test("a five-host answers file: grok is not selected, shows packaged defaults, writes no .grok/ file", () => {
  const roster = { claude: [{ id: "opus", source: "packaged" }, { id: "sonnet", source: "packaged" }] };
  const first = plan({ hosts: ["claude"], roster });
  const p = plan({ hosts: ["claude"], roster }, PACKAGED, { previousAnswers: first.answers });
  assert.equal(p.writes.some((w) => w.relPath.startsWith(".grok/")), false);
  assert.deepEqual(p.answers.hosts, ["claude"]);
  assert.equal(p.answers.mapping.grok, undefined);
  const t1 = p.registryTable.split("\n").find((l) => l.startsWith("| **T1"));
  assert.equal(t1.split("|")[7].trim(), "`grok-4.7`");
});

test("legacy rendering: a previous answers file naming grok, without a digest, renders and does not crash", () => {
  const legacy = {
    registry: readJson("legacy", "model-registry.v2.34-2.50.json"),
    sectionTemplate: readText("legacy", "model-routing.section.v2.34-2.50.md"),
  };
  assert.deepEqual(Object.keys(legacy.registry.hosts), ORIGINAL);
  const roster = { grok: PACKAGED_ROSTER, claude: [{ id: "opus", source: "packaged" }] };
  const first = plan({ hosts: ["grok", "claude"], roster, cli: { grok: "grok" }, crossHost: { claude: "grok" } });
  // No recorded digest: buildPlan renders `previous` with the frozen registry too.
  const { sectionDigest, ...previousAnswers } = first.answers; // eslint-disable-line no-unused-vars
  const second = plan({ hosts: ["grok", "claude"], roster, cli: { grok: "grok" }, crossHost: { claude: "grok" } }, PACKAGED,
    { agentsMd: agentsMd(first), previousAnswers, legacy });
  assert.equal(second.writes.find((w) => w.relPath === "AGENTS.md").token, "unchanged");
});

test("section template: Cursor and Grok CLI each have their own paragraph", () => {
  const lines = SECTION.split("\n");
  assert.ok(lines.some((l) => l.startsWith("**Cursor**") && !/\*\*Grok CLI\*\*/.test(l)));
  const grok = lines.find((l) => l.startsWith("**Grok CLI**"));
  assert.ok(grok, "no Grok CLI paragraph");
  assert.match(grok, /`\.grok\/agents\/`/);
  assert.match(grok, /`\[subagents\.models\]`/);
  assert.match(grok, /Subagent model inheritance/);
  assert.match(grok, /grok's guide says/);
  // DD-13: every unobserved host claim is inside the marked sentence (P-18, the
  // pin's precedence, P-16).
  const marked = grok.slice(grok.indexOf("`UNVERIFIED`"));
  assert.ok(marked.startsWith("`UNVERIFIED`"), "no UNVERIFIED sentence");
  assert.match(marked, /runs a subagent on the model its wrapper names/);
  assert.match(marked, /`\[subagents\.models\]` pin wins over that model/);
  assert.match(marked, /enforces the `tools:` list/);
});

test("a retired grok id is reported as stale", () => {
  const roster = { grok: [...PACKAGED_ROSTER, { id: "grok-3", source: "packaged" }] };
  const p = plan({ hosts: ["grok"], roster });
  assert.deepEqual(p.stale, ["stale? grok-3 not in packaged roster (2026-12-26)"]);
});

// ---- Upgrade through the real CLI (FR-9) ------------------------------------
// The fixtures were written by the real CLIs: routing-legacy-2.50/ by v2.50.0,
// routing-2.53/ by v2.53.0 (command.txt beside each). In routing-2.53/ a folder
// named `_x` is the project's `.x`.

const FIXTURES = path.join(__dirname, "fixtures");
const OLD_PROJECTS = [
  ["v2.50.0", path.join(FIXTURES, "routing-legacy-2.50", "claude")],
  ["v2.50.0", path.join(FIXTURES, "routing-legacy-2.50", "all-hosts")],
  ["v2.53.0", path.join(FIXTURES, "routing-2.53", "claude-antigravity")],
  ["v2.53.0", path.join(FIXTURES, "routing-2.53", "all-hosts")],
];
// The v2.50.0 fixtures end at the fence; their project gets text after it here.
const AFTER_FENCE = "\n## Verification\n\nRun the tests before every commit.\n";
const OPEN = "<!-- akili:section id=model-routing ";
const CLOSE = "<!-- /akili:section -->";

function tree(dir, rel = "", out = {}) {
  for (const name of fs.readdirSync(path.join(dir, rel)).sort()) {
    const r = rel ? `${rel}/${name}` : name;
    if (fs.statSync(path.join(dir, r)).isDirectory()) tree(dir, r, out);
    else out[r] = fs.readFileSync(path.join(dir, r), "utf8");
  }
  return out;
}

function seed(ctx, version, fixture, edit = (s) => s) {
  for (const [rel, content] of Object.entries(tree(fixture))) {
    if (rel === "command.txt") continue;
    let to = rel.replace(/^_/, ".");
    let text = content;
    if (rel === "model-routing.json") to = ".agents/model-routing.json";
    if (rel === "AGENTS.md") text = edit(version === "v2.50.0" ? content + AFTER_FENCE : content);
    const file = path.join(ctx.project, ...to.split("/"));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return tree(ctx.project);
}

const outsideFence = (text) => {
  const open = text.indexOf(OPEN);
  const close = text.indexOf(CLOSE, open);
  assert.ok(open >= 0 && close > open, "no fence");
  return [text.slice(0, open), text.slice(close + CLOSE.length)];
};

// With a recorded fence digest (v2.51.0 on) a refused run still saves the answers
// file, stamped with the running version, and a new `generatedBy` moves
// `updatedAt`. Checks both stamps and returns the text with the recorded ones put
// back, so the caller still compares every other byte. `days` holds the UTC
// dates just before and just after the run.
function restoreStamps(after, before, days) {
  const stamp = (text, key) => {
    const found = [...text.matchAll(new RegExp(`^  "${key}": "([^"]*)",$`, "gm"))];
    assert.equal(found.length, 1, `one top-level ${key}`);
    return found[0];
  };
  const recorded = stamp(before, "generatedBy")[1];
  assert.equal(stamp(after, "generatedBy")[1], PKG_VERSION);
  const updatedAt = stamp(after, "updatedAt")[1];
  if (recorded === PKG_VERSION) assert.equal(updatedAt, stamp(before, "updatedAt")[1]);
  else assert.ok(days.includes(updatedAt), `updatedAt ${updatedAt} is not the run date ${days}`);
  return ["generatedBy", "updatedAt"].reduce((text, key) => text.replace(stamp(text, key)[0], () => stamp(before, key)[0]), after);
}

for (const [version, fixture] of OLD_PROJECTS) {
  const name = `${version} ${path.basename(fixture)}`;

  test(`upgrade (${name}): untouched fence gets the Grok CLI column without --force; answers kept, no .grok/; a second run changes no file`, (t) => {
    const ctx = scratch(t);
    const before = seed(ctx, version, fixture);
    assert.ok(!before["AGENTS.md"].includes("Grok CLI"));
    const recorded = JSON.parse(before[".agents/model-routing.json"]);
    const [head, tail] = outsideFence(before["AGENTS.md"]);
    assert.ok(head.trim() !== "" && tail.trim() !== "", "the project needs text around the fence");

    const r = cli(ctx, ["--yes", "--json"]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.writes.find((w) => w.relPath === "AGENTS.md").token, "replaced");
    const after = tree(ctx.project);
    assert.match(headerOf(after["AGENTS.md"]), /\| Cursor \| Grok CLI \| Fallback \|$/);
    assert.deepEqual(outsideFence(after["AGENTS.md"]), [head, tail]);
    // Not selected: its column is the packaged default.
    const t1 = after["AGENTS.md"].split("\n").find((l) => l.startsWith("| **T1") && l.split("|").length > 5);
    assert.equal(t1.split("|")[7].trim(), "`grok-4.7`");

    const answers = JSON.parse(after[".agents/model-routing.json"]);
    assert.deepEqual(answers.hosts, recorded.hosts);
    assert.deepEqual(answers.roster, recorded.roster);
    // Since v2.53.0 (and before) a recorded `<CONFIRM SLUG>` fallback of a roster
    // the user typed is re-derived as "—"; every recorded pick stays.
    const picks = (mapping) => JSON.parse(JSON.stringify(mapping).replaceAll('"<CONFIRM SLUG>"', '"—"'));
    assert.deepEqual(picks(answers.mapping), picks(recorded.mapping));
    assert.equal(answers.roster.grok, undefined);
    assert.deepEqual(Object.keys(after).filter((f) => f.startsWith(".grok/")), []);
    // Wrappers already on disk are kept byte for byte.
    for (const [rel, content] of Object.entries(before)) {
      if (rel !== "AGENTS.md" && rel !== ".agents/model-routing.json") assert.equal(after[rel], content, rel);
    }
    // FR-1: an upgraded Antigravity project that writes wrappers has all four.
    if (recorded.wrappers === "yes" && recorded.hosts.includes("antigravity")) {
      const model = (role) => (after[`.agents/agents/akili-${role}/agent.md`] || "").match(/^model: (.*)$/m)?.[1];
      assert.deepEqual(ROLES.map(model), ["inherit", "pro", "flash", "pro"]);
    }

    const again = cli(ctx, ["--yes"]);
    assert.equal(again.status, 0, again.stdout + again.stderr);
    assert.match(again.stdout, /^no changes$/m);
    assert.deepEqual(tree(ctx.project), after);
  });

  test(`upgrade (${name}): one edited line inside the fence -> refused; the fence and every file on disk byte-identical${version === "v2.50.0" ? "" : ", bar the answers file's version and date stamps"}`, (t) => {
    const ctx = scratch(t);
    const before = seed(ctx, version, fixture, (s) => {
      const edited = s.replace("### Effort dial", "### Effort dial (ours)");
      assert.notEqual(edited, s);
      return edited;
    });
    const today = () => new Date().toISOString().slice(0, 10);
    const days = [today()];
    const r = cli(ctx, ["--yes"]);
    days.push(today());
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /refused \(hand-edited fence; --force to regenerate\)  AGENTS\.md/);
    const after = tree(ctx.project);
    for (const [rel, content] of Object.entries(before)) {
      const stamped = version === "v2.53.0" && rel === ".agents/model-routing.json";
      assert.equal(stamped ? restoreStamps(after[rel], content, days) : after[rel], content, rel);
    }
    // With a recorded fence digest (v2.51.0 on), a missing wrapper is still
    // written; without one nothing is.
    const added = Object.keys(after).filter((f) => !(f in before));
    if (version === "v2.50.0") assert.deepEqual(added, []);
    else assert.deepEqual(added.filter((f) => !/^\.agents\/agents\/akili-(leader|reviewer)\/agent\.md$/.test(f)), []);
  });
}

// DD-3: a v2.53 client rejects a whole file holding any other value.
test("compatibility: no packaged model carries a `wrapperModel` outside flash|pro", () => {
  const values = Object.values(PACKAGED.hosts).flatMap((h) => h.models.map((x) => x.wrapperModel)).filter((v) => v !== undefined);
  assert.ok(values.length > 0);
  assert.deepEqual(values.filter((v) => v !== "flash" && v !== "pro"), []);
});
