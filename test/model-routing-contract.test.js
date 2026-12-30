"use strict";
// @akili-spec changes/model-routing-remote-sync
// The documents and `akili help` name what the code uses (FR-9). Names and
// limits are read from the modules, the module source or a real offline CLI
// run. This proves the names agree, not that the prose around them is right.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const SOURCE = require("../bin/registry-source");
const { MAX_BYTES } = require("../bin/registry-fetch");
const { validateRegistry, publishableProblems } = require("../bin/model-registry");
const { HOST_KEYS, renderRegistryTable } = require("../bin/routing");

const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");

// From the heading line to the next heading of the same or a higher level.
function section(file, heading) {
  const text = read(...file.split("/"));
  const start = text.indexOf(`\n${heading}\n`);
  assert.notEqual(start, -1, `${file}: no heading "${heading}"`);
  const rest = text.slice(start + heading.length + 2);
  const end = rest.search(new RegExp(`^#{1,${heading.indexOf(" ")}} `, "m"));
  return end === -1 ? rest : rest.slice(0, end);
}

// One offline run of the real CLI. It accepts both offline spellings and the
// URL flag, so a renamed flag fails here.
function offlineRun(t, args) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "akili-contract-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const env = { ...process.env, HOME: root, USERPROFILE: root };
  delete env[SOURCE.OFFLINE_ENV];
  const run = spawnSync(process.execPath, [path.join(ROOT, "bin", "akili.js"), ...args], { cwd: root, env, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout;
}

const ROUTE = ["routing", "--hosts", "claude", "--models", "claude=opus,sonnet,haiku", "--cli", "claude=claude",
  "--wrappers", "yes", "--yes", "--dry-run", "--json"];
const FLAGS = ["--registry-url", "--offline", "--no-remote"];
const sourceText = () => read("bin", "registry-source.js");
const found = (re) => [...new Set([...sourceText().matchAll(re)].map((m) => m[1]))].sort();
const remoteValues = () => found(/result\(\w+, \w+, "([a-z-]+)"/g);
const sourceValues = () => found(/source: "([a-z]+)"/g);

function reportFields(t) {
  const url = ["--registry-url", "http://127.0.0.1:1/x.json"];
  const [a, b] = ["--offline", "--no-remote"].map((flag) => JSON.parse(offlineRun(t, [...ROUTE, ...url, flag])).registry);
  assert.deepEqual(a, b);
  assert.equal(a.remote, "offline");
  return Object.keys(a);
}

const token = (name) => new RegExp(`(?<![\\w-])${name.replace(/[.]/g, "\\.")}(?![\\w-])`);
const names = (text, name, where) => assert.match(text, token(name), `${where} does not name ${name}`);
const quoted = (text, name, where) => assert.ok(text.includes(`\`${name}\``), `${where} does not name \`${name}\``);

const DOCS = {
  "docs/model-routing.md": () => section("docs/model-routing.md", "## Remote registry contract"),
  "docs/cli.md": () => section("docs/cli.md", "## Routing (`akili routing`)"),
};

for (const [file, contract] of Object.entries(DOCS)) {
  test(`${file} names the URL, flags, variables, cache file and limits the code uses`, () => {
    const text = contract();
    quoted(text, SOURCE.DEFAULT_URL, file);
    for (const name of [...FLAGS, SOURCE.URL_ENV, SOURCE.OFFLINE_ENV, SOURCE.CACHE_FILE]) names(text, name, file);
    names(text, `${SOURCE.DEADLINE_MS / 1000} s`, file);
    names(text, `${MAX_BYTES / 1024} KiB`, file);
  });

  test(`${file} names every registry report field and value`, (t) => {
    const text = contract();
    assert.deepEqual(remoteValues(), ["failed", "not-newer", "offline", "used"]);
    assert.deepEqual(sourceValues(), ["cache", "packaged", "remote"]);
    // The one table that starts at the `source` row's header: its rows are the report fields.
    const table = text.split("\n\n").find((block) => block.includes("\n| `source` |"));
    assert.ok(table, `${file} has no table of report fields`);
    const rows = table.slice(table.indexOf("|---|")).split("\n").filter((line) => line.startsWith("| `"));
    assert.deepEqual(rows.map((line) => line.split("`")[1]), reportFields(t), `${file} report field rows`);
    const row = (field) => rows.find((line) => line.startsWith(`| \`${field}\` |`));
    for (const value of remoteValues()) quoted(row("remote"), value, `${file} \`remote\` row`);
    for (const value of sourceValues()) quoted(row("source"), value, `${file} \`source\` row`);
  });
}

test("docs/cli.md options table has a row for each registry flag", () => {
  const rows = section("docs/cli.md", "## Options").split("\n").filter((line) => line.startsWith("| `--"));
  for (const flag of FLAGS) assert.ok(rows.some((r) => token(flag).test(r.split("|")[1])), `docs/cli.md options: no row for ${flag}`);
});

test("akili help names the URL, flags, variables, cache file and report", (t) => {
  const help = offlineRun(t, ["help"]);
  for (const name of [SOURCE.DEFAULT_URL, ...FLAGS, SOURCE.URL_ENV, SOURCE.OFFLINE_ENV, SOURCE.CACHE_FILE, "registry:"]) {
    assert.ok(help.includes(name), `akili help does not name ${name}`);
  }
});

test("Step 8C names the registry object, its fields and the source line", (t) => {
  const step = section(".claude/commands/akili-constitution.md", "### Step 8C: Scaffold Model Routing");
  for (const name of ["registry", "registry:", ...reportFields(t)]) quoted(step, name, "Step 8C");
});

// The excerpt shows one host; the other four have the same shape.
test("docs/model-routing.md excerpt is a valid, publishable document once the hosts are filled in", () => {
  const block = DOCS["docs/model-routing.md"]().match(/```json\n([\s\S]*?)\n```/);
  assert.ok(block, "no JSON excerpt in the contract section");
  const excerpt = JSON.parse(block[1]);
  assert.deepEqual(Object.keys(excerpt.hosts), ["claude"]);
  const hosts = Object.fromEntries(HOST_KEYS.map((key) => [key, excerpt.hosts.claude]));
  const full = { ...excerpt, hosts };
  assert.deepEqual(validateRegistry(full), []);
  assert.deepEqual(publishableProblems(full), []);
  const packaged = JSON.parse(read(".claude", "templates", "model-registry.json"));
  const known = (value, like, where) => {
    for (const key of Object.keys(value)) assert.ok(like.includes(key), `${where}.${key} is not a contract field`);
  };
  known(excerpt, Object.keys(packaged), "excerpt");
  known(excerpt.hosts.claude, Object.keys(packaged.hosts.claude), "hosts.claude");
});

// @akili-spec changes/antigravity-grok-cli (FR-11)
const CONSTITUTION = ".claude/commands/akili-constitution.md";
// Step 8C *Fallback* and Step 8E *Per tool* continue in this reference.
const ROUTING_REF = ".claude/skills/software-architect/references/constitution-routing.md";
const namesRef = (step) => assert.ok(step.includes("`software-architect/references/constitution-routing.md`"), "the step names its reference");

test("Step 8C Fallback table has the columns the CLI renders", () => {
  const packaged = JSON.parse(read(".claude", "templates", "model-registry.json"));
  const rendered = renderRegistryTable({}, packaged, {}).split("\n")[0];
  namesRef(section(CONSTITUTION, "#### Fallback (no `akili routing`)"));
  const fallback = section(ROUTING_REF, "## Fallback");
  const written = fallback.match(/`(\|? ?Tier \|[^`]*)`/);
  assert.ok(written, "Fallback names no registry table header");
  const columns = (header) => header.split("|").map((c) => c.trim()).filter(Boolean);
  assert.deepEqual(columns(written[1]), columns(rendered));
});

// @akili-spec changes/trim-loop-context (FR-3 3a): question 2 is asked before the reference is read.
test("Step 8C question 2 and the Fallback name the same plan-gated ids and substitutes", () => {
  const step = section(CONSTITUTION, "### Step 8C: Scaffold Model Routing");
  const gated = step.split("\n").find((l) => l.startsWith("| 2 |")).match(/\(plan-gated: ([\s\S]*?no Neon[^)]*)\)/);
  assert.ok(gated, "question 2 names no plan-gated ids");
  const ids = [...gated[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  for (const id of ["claude-opus-5-6", "gpt-6.2-sol", "gemini-helium", "grok-4.7", "--models codex=gpt-6.1-terra,gpt-6-luna", "gemini-helium-high", "gemini-4-hydrogen-high"]) {
    assert.ok(ids.includes(id), `question 2 lost ${id}`);
  }
  const paragraphs = section(ROUTING_REF, "## Fallback").split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " "));
  const limits = paragraphs.filter((p) => /plan-gated|Plus plan|Not every plan/.test(p)).join("\n");
  for (const id of ids) assert.ok(limits.includes(id), `the Fallback's plan limits do not name ${id}`);
});

test("Step 8C flags stale registry entries in Safe Update before the Fallback, so a CLI run does it too", () => {
  const step = section(CONSTITUTION, "### Step 8C: Scaffold Model Routing");
  const normal = step.slice(0, step.indexOf("#### Fallback (no `akili routing`)"));
  assert.match(normal, /\*\*Active AKILI-SPECS \(Safe Update\)\*\* mode[^\n]*\*\*flag stale entries\*\*[^\n]*`docs\/model-routing\.md`[^\n]*do not edit[^\n]*The user decides/);
});

test("Step 8E no longer says the Antigravity Leader and Reviewer go without a wrapper", () => {
  const command = section(CONSTITUTION, "### Step 8E: Bind Personas to Models (Tool-Native Agent Wrappers)");
  namesRef(command);
  const step = `${command}\n${section(ROUTING_REF, "## Per tool")}`.replace(/\s+/g, " ");
  assert.doesNotMatch(step, /Leader and Reviewer (\([^)]*\) )?are skipped/i);
  assert.doesNotMatch(step, /no AKILI entry appears/i);
});

test("Step 8B names the local and global Antigravity template paths", () => {
  const step = read(...CONSTITUTION.split("/"));
  for (const root of ["`./.gemini/config/akili/templates/", "`~/.gemini/config/akili/templates/"]) {
    assert.ok(step.includes(root), `no ${root} template path`);
  }
});

// Presence and absence only: these prove the wording, not the dispatch.
// The non-Claude host bullets of /akili-execute moved to a Reference it reads at dispatch.
const command = (name) =>
  name === "akili-execute"
    ? [read(".claude", "commands", `${name}.md`), read(".claude", "skills", "software-architect", "references", "execute-hosts.md")].join("\n")
    : read(".claude", "commands", `${name}.md`);
const bullet = (name, head) => command(name).split("\n").find((l) => l.startsWith(head)) || "";

for (const name of ["akili-execute", "akili-test"]) {
  test(`/${name} dispatches Antigravity and Grok CLI roles to named wrappers`, () => {
    assert.doesNotMatch(command(name), /no per-agent model binding/i);
    const agy = bullet(name, "- **Google Antigravity:**");
    assert.match(agy, /\.agents\/agents\/akili-[a-z<>]+\/agent\.md/);
    assert.match(agy, /Otherwise/);
    const grok = bullet(name, "- **Grok CLI:**");
    assert.match(grok, /\.grok\/agents\//);
    assert.match(grok, /Otherwise/);
    assert.match(grok, /\.claude\/agents.*prefer the persona prompt/i);
    assert.match(grok, /UNVERIFIED/);
  });
}

test("/akili-execute says the Antigravity Reviewer may be the only wrapper missing", () => {
  assert.match(bullet("akili-execute", "- **Google Antigravity:**"), /Reviewer may be the only one missing/);
});

test("/akili-audit accepts the FR-1 Antigravity values and flags the rest", () => {
  const drift = bullet("akili-audit", "* **Model Registry Drift:**");
  assert.match(drift, /\.grok\/agents\/akili-\*\.md/);
  assert.match(drift, /Leader on `inherit`/);
  assert.match(drift, /Reviewer[^.]*differs from the Implementer's/);
  assert.match(drift, /Reviewer on `inherit` or on the Implementer's value/);
  const gaps = bullet("akili-audit", "* **Antigravity wrapper gaps");
  assert.match(gaps, /missing Reviewer[^.]*not a gap/i);
  // Every Step 8E skip rule is named, with the answers-file values `akili routing` writes.
  for (const rule of [/`wrappers` is `no`/, /held host/, /`unsatisfiable`/, /<CONFIRM/, /no tier value/, /`cross-host: <host>`/,
    /equals? that of the Implementer file kept on disk/, /akili routing --force/, /In any other case it is a gap/]) {
    assert.match(gaps, rule);
  }
});
