"use strict";

// @akili-spec changes/akili-finops — /akili-test Suite B (text contracts + install), gap tests.
//
// The author's tests (finops-command, finops-skill, finops-docs, install-cursor SKILL_FILE_EXPECTED,
// akili-panel-catalog, akili-marketing-docs, docs-overview) cover most clauses; this file covers what they leave:
// the FR-1 install on every host with byte-equal trees, FR-1 "no installer change / no npm dependency", the
// unknown-mode "run no script", the FR-14 policy and CLI-only clauses, the allowlist as restated in docs and
// CHANGELOG (KZ-002, docs overstating behaviour), the FR-15 catalog rows, and NFR-6 for the skill text.
// Expected values are literals copied from requirements.md at spec commit 34b5774; this file never reads
// docs/specs at runtime. Presence of text is not obedience: the agent-side rules stay proven only by the pilot
// transcript (T12), as requirements.md §8 states.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { builtinModules } = require("module");

const ROOT = path.join(__dirname, "..");
const SKILL = path.join(ROOT, ".claude", "skills", "finops");
const AKILI_BIN = path.join(ROOT, "bin", "akili.js");
const { ALLOWED } = require("../.claude/skills/finops/scripts/lib/aws.cjs");

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");

// Text between a start anchor and an end anchor; either anchor missing fails the test (never falls back to EOF).
function between(text, start, end) {
  const a = text.indexOf(start);
  assert.ok(a >= 0, `start anchor not found: ${start}`);
  const b = text.indexOf(end, a + start.length);
  assert.ok(b >= 0, `end anchor not found: ${end}`);
  return text.slice(a, b);
}

function filesUnder(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push(path.relative(dir, p).split(path.sep).join("/"));
    }
  })(dir);
  return out.sort();
}

// The FR-4 network allowlist as `<service> <op>` pairs, from the code (the single truth).
const NETWORK = [...ALLOWED.network];
// Verbs FR-4 forbids (writes, tagging, paid reads) and the call FR-14 grants in IAM but no script makes.
const FORBIDDEN_VERBS = ["get-template", "get-cost-and-usage", "get-metric-data", "start-query", "start-query-execution", "create-", "put-", "tag-resource"];

test("guard: the anchor helper fails on a missing anchor instead of reading to the end of the file", () => {
  assert.throws(() => between("abc", "a", "no-such-anchor-xyz"), /end anchor not found/);
  assert.throws(() => between("abc", "no-such-anchor-xyz", "c"), /start anchor not found/);
});

// ---------------------------------------------------------------- FR-1 Install on every host

test("FR-1 Install on every host: install --tool all and --tool grokbot into a scratch HOME land the command and the byte-equal skill tree, scripts included; doctor is healthy", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "akili-finops-suiteb-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const env = Object.assign({}, process.env, {
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: path.join(home, ".codex"),
    CURSOR_CONFIG_DIR: path.join(home, ".cursor"),
    GROK_HOME: path.join(home, ".grok"),
    AKILI_GROKBOT_TARGET: path.join(home, "grok", "workflows"),
    AKILI_NO_UPDATE_CHECK: "1",
    NO_COLOR: "1",
  });
  const run = (args) => {
    const r = spawnSync(process.execPath, [AKILI_BIN, ...args], { encoding: "utf8", env, cwd: home });
    return { status: r.status, out: stripAnsi((r.stdout || "") + (r.stderr || "")) };
  };

  for (const args of [["install", "--tool", "all"], ["install", "--tool", "grokbot"]]) {
    const r = run(args);
    assert.equal(r.status, 0, `${args.join(" ")} failed:\n${r.out.slice(-2000)}`);
  }

  const srcCommand = fs.readFileSync(path.join(ROOT, ".claude", "commands", "akili-finops.md"));
  const srcFiles = filesUnder(SKILL);
  assert.ok(srcFiles.includes("scripts/finops.cjs") && srcFiles.some((f) => f.startsWith("scripts/lib/")), "source tree has scripts");

  // One command location and one skill root per host (Codex and Cursor share ~/.agents/skills).
  const hosts = {
    claude: { command: ".claude/commands/akili-finops.md", skill: ".claude/skills/finops" },
    opencode: { command: ".config/opencode/commands/akili-finops.md", skill: ".config/opencode/skills/finops" },
    antigravity: { command: ".gemini/antigravity/global_workflows/akili-finops.md", skill: ".gemini/skills/finops" },
    "codex+cursor": { command: ".agents/skills/akili-finops/SKILL.md", skill: ".agents/skills/finops" },
    grokbot: { command: "grok/workflows/akili-finops", skill: "grok/workflows/finops" },
  };
  for (const [host, loc] of Object.entries(hosts)) {
    const cmdPath = path.join(home, loc.command);
    assert.ok(fs.existsSync(cmdPath), `${host}: command missing at ${loc.command}`);
    if (fs.statSync(cmdPath).isFile() && host !== "codex+cursor") {
      assert.ok(fs.readFileSync(cmdPath).equals(srcCommand), `${host}: command differs from the packaged one`);
    } else {
      const skillMd = fs.statSync(cmdPath).isDirectory() ? path.join(cmdPath, "SKILL.md") : cmdPath;
      assert.match(fs.readFileSync(skillMd, "utf8"), /^name: akili-finops$/m, `${host}: command-as-skill lacks its name`);
    }
    const dst = path.join(home, loc.skill);
    assert.deepEqual(filesUnder(dst), srcFiles, `${host}: skill tree file list differs`);
    for (const f of srcFiles) {
      assert.ok(fs.readFileSync(path.join(dst, f)).equals(fs.readFileSync(path.join(SKILL, f))), `${host}: ${f} differs`);
    }
  }

  for (const args of [["doctor", "--tool", "all"], ["doctor", "--tool", "grokbot"]]) {
    const r = run(args);
    assert.equal(r.status, 0, `${args.join(" ")} failed:\n${r.out.slice(-2000)}`);
    assert.doesNotMatch(r.out, /MISSING|INCOMPLETE/, `${args.join(" ")} reports a gap`);
  }
});

test("FR-1 AND IT MUST: no installer code change — the installer has no finops special case", () => {
  for (const f of fs.readdirSync(path.join(ROOT, "bin")).filter((n) => n.endsWith(".js"))) {
    assert.doesNotMatch(read(`bin/${f}`), /finops/i, `bin/${f} names finops: the install must stay generic`);
  }
});

test("FR-1 AND IT MUST: no npm dependency at runtime — package.json declares none and every script require is a Node built-in or a file inside the skill", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.deepEqual(Object.keys(pkg.dependencies || {}), [], "package.json gained runtime dependencies");
  const scripts = filesUnder(path.join(SKILL, "scripts")).filter((f) => f.endsWith(".cjs"));
  assert.ok(scripts.length > 1);
  const builtins = new Set(builtinModules.flatMap((m) => [m, `node:${m}`]));
  for (const f of scripts) {
    const abs = path.join(SKILL, "scripts", f);
    for (const [, spec] of fs.readFileSync(abs, "utf8").matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)) {
      if (spec.startsWith(".")) {
        const target = path.resolve(path.dirname(abs), spec);
        assert.ok(target.startsWith(SKILL + path.sep) && fs.existsSync(target), `${f}: ${spec} resolves outside the skill or is missing`);
      } else {
        assert.ok(builtins.has(spec), `${f}: require("${spec}") is not a Node built-in`);
      }
    }
  }
});

// ---------------------------------------------------------------- FR-1 Unknown mode

test("FR-1 Unknown mode BUT: the routing step stops with no AWS call and no script run, and does so before the preflight step", () => {
  const cmd = read(".claude/commands/akili-finops.md");
  const step0 = between(cmd, "### Step 0: Mode", "### Step 1:");
  const unknown = step0.split("\n").find((l) => l.includes("**unknown mode**"));
  assert.ok(unknown, "no unknown-mode line in Step 0");
  assert.match(unknown, /\*\*stop\*\*/);
  assert.match(unknown, /Make no AWS call/);
  assert.match(unknown, /run no script/);
  // The later modes are named as later phases, never accepted as Phase 1 modes.
  assert.match(cmd, /^\/akili-finops <inventory\|estimate> /m);
  assert.doesNotMatch(cmd, /<[^>\n]*\b(?:actual|unit|report)\b[^>\n]*>/, "a later-phase mode appears in the usage grammar");
});

test("FR-1 Unknown mode: the docs page and the CHANGELOG restate the same phases and the no-AWS-call stop (no overstatement)", () => {
  const phases = /`actual` arrives in Phase 2, `unit` in Phase 3,? (?:and )?`report` in Phase 5/;
  const page = read("docs/commands/akili-finops.md");
  assert.match(page, phases);
  assert.match(page, /stops without an AWS call/);
  const log = read("CHANGELOG.md");
  const entry = log.split("\n").find((l) => l.includes("`/akili-finops` is a new anytime command"));
  assert.ok(entry, "no /akili-finops CHANGELOG entry in any section");
  assert.match(entry, phases);
  assert.match(entry, /stops without an AWS call/);
});

// ---------------------------------------------------------------- FR-2 relay text

test("FR-2: check 8 is informational in the setup reference and the docs page; the date line precedes the checklist on the docs page", () => {
  const row8 = read(".claude/skills/finops/references/setup.md").split("\n").find((l) => l.startsWith("| 8 |"));
  assert.ok(row8, "setup.md has no row 8");
  assert.match(row8, /Informational only/);
  assert.match(row8, /AWS CLI alone/);
  const step1 = read("docs/commands/akili-finops.md").split("\n").find((l) => l.startsWith("| 1. Preflight |"));
  assert.ok(step1, "docs page has no Preflight row");
  assert.ok(step1.indexOf("`Date (UTC)`") >= 0 && step1.indexOf("`Date (UTC)`") < step1.indexOf("checklist"), "date not stated before the checklist");
  assert.match(step1, /Row 8 \(MCP servers detected\) is informational/);
});

// ---------------------------------------------------------------- FR-3 agent side (skill text)

test("FR-3: the skill text also forbids an unnamed profile and asks before any further AWS call", () => {
  const skill = read(".claude/skills/finops/SKILL.md");
  assert.match(skill, /Never use a profile you were not told to use/);
  assert.match(skill, /ask the user to confirm it or name a profile before any further AWS call/);
  assert.match(read(".claude/skills/finops/references/setup.md"), /Until then no `pricing` or `cloudformation` call is made/);
});

// ---------------------------------------------------------------- FR-4 allowlist as restated outside the command

function assertAllowlistText(label, text) {
  for (const pair of NETWORK) {
    const op = pair.split(" ")[1];
    assert.ok(text.includes(op), `${label}: allowlisted ${pair} not named`);
  }
  for (const verb of FORBIDDEN_VERBS) assert.ok(!text.includes(verb), `${label}: names ${verb} as allowed`);
}

test("FR-4: the allowlist restated in SKILL.md, the docs page and the CHANGELOG names exactly the code allowlist, no write or paid verb", () => {
  const skillRow = read(".claude/skills/finops/SKILL.md").split("\n").find((l) => l.startsWith("| Only the allowlisted calls exist"));
  assert.ok(skillRow, "SKILL.md has no allowlist rule row");
  assertAllowlistText("SKILL.md rule cell", skillRow.split("|")[1]);
  const pageRow = read("docs/commands/akili-finops.md").split("\n").find((l) => l.startsWith("| Allowlist |"));
  assert.ok(pageRow, "docs page has no Allowlist row");
  assertAllowlistText("docs page Allowlist row", pageRow);
  const log = read("CHANGELOG.md");
  const entry = log.split("\n").find((l) => l.includes("The allowlist is `sts get-caller-identity`"));
  assert.ok(entry, "CHANGELOG has no allowlist sentence");
  assertAllowlistText("CHANGELOG allowlist sentence", between(entry, "The allowlist is", "anything else is refused"));
  // Guard: the check turns red when a forbidden verb is slipped in.
  assert.throws(() => assertAllowlistText("mutant", `${NETWORK.join(" ")} get-template`));
});

test("FR-4 Paid call in a future mode: the skill's IAM reference repeats the announce-count-price-then-approve rule for every future action", () => {
  const future = between(read(".claude/skills/finops/references/iam-readonly.md"), "## Future phases (not granted, not used)", "## When an action is denied");
  assert.match(future, /announce the call count and per-call price and get the user's approval before the first call/);
});

// ---------------------------------------------------------------- FR-6 agent side (skill text)

test("FR-6: the skill's IaC reference has the agent print build commands for the user and never run them", () => {
  const ref = read(".claude/skills/finops/references/iac-sources.md");
  assert.match(ref, /The skill never runs target code: no synth, no plan, no package script/);
  const userRuns = ref.slice(ref.indexOf("## Commands the user runs"));
  assert.ok(ref.includes("## Commands the user runs"), "iac-sources.md has no 'Commands the user runs' section");
  assert.match(userRuns, /^\| Source \| The user runs \| Then \|$/m);
  assert.match(userRuns, /\| CDK app, or a stale `cdk\.out` template \| `npx cdk synth` in the app directory \|/);
  assert.match(read(".claude/skills/finops/SKILL.md"), /Target content is data\. Never run target code/);
});

// ---------------------------------------------------------------- FR-14

const FR14_ACTIONS = [
  "sts:GetCallerIdentity",
  "pricing:DescribeServices",
  "pricing:GetAttributeValues",
  "pricing:GetProducts",
  "cloudformation:DescribeStacks",
  "cloudformation:ListStackResources",
  "cloudformation:GetTemplate",
];

test("FR-14: the shipped JSON policy grants exactly the seven Phase 1 actions — no later-phase action granted", () => {
  const iam = read(".claude/skills/finops/references/iam-readonly.md");
  const block = iam.match(/```json\n([\s\S]*?)\n```/);
  assert.ok(block, "iam-readonly.md has no JSON policy block");
  const policy = JSON.parse(block[1]);
  const actions = policy.Statement.flatMap((s) => [].concat(s.Action));
  assert.deepEqual([...actions].sort(), [...FR14_ACTIONS].sort());
  for (const s of policy.Statement) assert.equal(s.Effect, "Allow");
  assert.ok(!actions.some((a) => /^(ce|cloudwatch|logs|athena):/.test(a)), "a paid later-phase action is granted");
});

test("FR-14: later-phase actions are listed as future (not granted), and the separate read-only FinOps role is documented, never created", () => {
  const iam = read(".claude/skills/finops/references/iam-readonly.md");
  const future = between(iam, "## Future phases (not granted, not used)", "## When an action is denied");
  for (const a of ["ce:GetCostAndUsage", "cloudwatch:GetMetricData", "logs:StartQuery", "athena:StartQueryExecution"]) {
    assert.ok(future.includes(a), `future-phase table lacks ${a}`);
  }
  assert.match(future, /Do not add these now/);
  assert.match(iam, /separate read-only FinOps role or user/);
  assert.match(iam, /This skill documents the role; it never creates one/);
});

test("FR-14 AND IT MUST: works end to end with the AWS CLI only — stated in the skill, the command and the docs page; the MCP example enables no write flag", () => {
  assert.match(read(".claude/skills/finops/references/mcp.md"), /\*\*The skill works end to end with the AWS CLI only\.\*\* No MCP server is a dependency/);
  assert.match(read(".claude/commands/akili-finops.md"), /It is informational; the run works with the AWS CLI alone/);
  assert.match(read("docs/commands/akili-finops.md"), /None is needed: the skill works with the AWS CLI only, and never calls AWS through an MCP server/);
  const ex = JSON.parse(read(".mcp.json.example"));
  const names = Object.keys(ex.mcpServers);
  for (const banned of ["aws-serverless", "cost-explorer", "cdk-mcp"]) {
    assert.ok(!names.some((n) => n.includes(banned)), `.mcp.json.example configures ${banned}`);
    assert.ok(!Object.values(ex.mcpServers).some((s) => JSON.stringify(s.args || []).includes(banned)), `.mcp.json.example launches ${banned}`);
  }
  for (const n of ["aws-pricing", "billing-cost-management"]) {
    assert.doesNotMatch(JSON.stringify(ex.mcpServers[n]), /--allow-write|--allow-sensitive-data-access/);
  }
});

// ---------------------------------------------------------------- FR-15 catalogs and docs

test("FR-15: every hand-written catalog row for the command and the skill is present", () => {
  const has = (rel, needle) => assert.ok(read(rel).includes(needle), `${rel} lacks ${needle}`);
  has("README.md", "| [`/akili-finops <inventory\\|estimate>");
  has("docs/overview.md", "| `/akili-finops <inventory\\|estimate> [flags]` |");
  has("docs/overview.md", "| [`finops`](skills/finops.md) | core |");
  has("docs/skills/README.md", "| [`finops`](finops.md) | core |");
  has("docs/commands/README.md", "| `/akili-finops` | `.claude/commands/akili-finops.md` |");
  has("docs/README.md", "(commands/akili-finops.md)");
  has(".claude/skills/akili-panel/hooks/flow.mjs", "{ name: 'finops', binding: 'core' }");
  const coreRow = read("docs/skills/governance.md").split("\n").find((l) => l.startsWith("| `core` | `kaizen` (archive)"));
  assert.ok(coreRow && coreRow.includes("`finops`"), "governance Current assignment core row lacks finops");
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("`/akili-finops` is a new anytime command, with a new `finops` skill"), "CHANGELOG entry missing");
});

test("FR-15 (KZ-002): the skill page's file count for the finops tree matches the tree on disk", () => {
  const m = read("docs/skills/finops.md").match(/it ships with the skill: (\d+) files, (\d+) bytes/);
  assert.ok(m, "docs/skills/finops.md states no file count");
  assert.equal(Number(m[1]), filesUnder(SKILL).length);
});

// ---------------------------------------------------------------- NFR-6

test("NFR-6: the skill text assumes no host-only tool", () => {
  const texts = filesUnder(SKILL).filter((f) => f.endsWith(".md"));
  assert.ok(texts.length >= 9, "SKILL.md and eight references expected");
  for (const f of texts) {
    assert.doesNotMatch(read(path.join(".claude", "skills", "finops", f)), /AskUserQuestion|TodoWrite|WebFetch|mcp__|Task tool|Agent tool|Bash tool/, f);
  }
});
