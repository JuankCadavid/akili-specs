"use strict";

// @akili-spec changes/openseo-integration
//
// T8 -- the generic OpenSEO guide (FR-9, DD-10, DD-11, NFR-1, NFR-2). The scan
// covers the WHOLE file, code blocks included: a key in a config sample is the
// likeliest leak. AKILI_GUIDE_FILE points the test at a scratch copy so the
// falsifiers can run against a mutated page; it defaults to the shipped guide.
// The test reads only that one shipped file.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const GUIDE = process.env.AKILI_GUIDE_FILE || path.join(__dirname, "..", "docs", "integrations", "openseo.md");
const text = () => fs.readFileSync(GUIDE, "utf8");

const HOST_ALLOW = new Set(["openseo.so", "app.openseo.so", "github.com", "example.com"]);

// DD-11: every violation the scan can name, over the whole text.
function scan(src) {
  const bad = [];
  for (const m of src.matchAll(/https?:\/\/([^\s/)\]>"'`]+)/gi)) {
    const host = m[1].replace(/:\d+$/, "").toLowerCase();
    if (!HOST_ALLOW.has(host)) bad.push(`URL host not allowed: ${host}`);
  }
  for (const m of src.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g)) bad.push(`email address: ${m[0]}`);
  for (const m of src.matchAll(/\b(AKIA|ASIA)[A-Z0-9]{8,}/g)) bad.push(`AWS key: ${m[0]}`);
  for (const m of src.matchAll(/(?<!\d)\d{12}(?!\d)/g)) bad.push(`12-digit run: ${m[0]}`);
  if (src.includes("/Users/")) bad.push("/Users/ path");
  if (/\/home\/[^/\s]+/.test(src)) bad.push("/home/<name>/ path");
  if (/[A-Za-z]:\\Users\\/.test(src)) bad.push("C:\\Users\\ path");
  return bad;
}

const TWELVE = [
  "ai-prompt-research",
  "ai-visibility-audit",
  "competitive-landscape",
  "competitor-analysis",
  "keyword-clustering",
  "keyword-research",
  "link-prospecting",
  "local-seo",
  "seo-audit",
  "seo-coach",
  "seo-project-setup",
  "seo-report",
];
const BUNDLED = ["ai-visibility-audit", "seo-audit", "seo-project-setup", "seo-report"];

function tableRows(src) {
  return src
    .split(/\r?\n/)
    .filter((l) => /^\| \d+ \| `/.test(l))
    .map((l) => l.split("|").map((c) => c.trim()));
}

test("1. the DD-11 scan finds nothing in the guide (code blocks included)", () => {
  assert.deepEqual(scan(text()), []);
});

test("2. the scan goes red on each planted leak", () => {
  const base = text();
  const red = (extra) => scan(base + "\n```\n" + extra + "\n```\n");
  assert.ok(red("contact: someone@client-domain.com").some((v) => v.startsWith("email")));
  assert.ok(red("see https://client-site.co").some((v) => v.startsWith("URL host")));
  assert.ok(red("key AKIAABCDEFGHIJKLMNOP").some((v) => v.startsWith("AWS key")));
  assert.ok(red("account 123456789012").some((v) => v.startsWith("12-digit")));
  assert.ok(red("/Users/someone/x").includes("/Users/ path"));
  assert.ok(red("/home/someone/x").includes("/home/<name>/ path"));
  assert.ok(red("C:\\Users\\someone").includes("C:\\Users\\ path"));
});

test("3. the 12 upstream skills are named, exactly 4 marked bundled", () => {
  const rows = tableRows(text());
  assert.deepEqual(rows.map((r) => r[2].replace(/`/g, "")).sort(), [...TWELVE].sort(), "skill table names");
  const bundled = rows.filter((r) => /^\*\*yes/.test(r[3])).map((r) => r[2].replace(/`/g, ""));
  assert.deepEqual(bundled.sort(), BUNDLED, "bundled marks");
  assert.equal(rows.filter((r) => /^no$/.test(r[3])).length, 8, "eight are not bundled");
});

test("4. the rename sentence is present", () => {
  assert.ok(text().includes("upstream `seo-audit` is renamed `openseo-audit` in AKILI"));
});

test("5. the Claude Code line is the only host-specific syntax", () => {
  const t = text();
  assert.equal(t.split("claude mcp add --transport http openseo https://app.openseo.so/mcp").length - 1, 1);
  const withoutLine = t.replace("claude mcp add --transport http openseo https://app.openseo.so/mcp", "");
  for (const re of [/claude mcp/i, /codex mcp/i, /opencode\.json/i, /\.cursor\//i, /\.mcp\.json/i, /\.toml\b/i, /--scope/]) {
    assert.ok(!re.test(withoutLine), `host syntax ${re}`);
  }
  assert.ok(t.includes("Add the same HTTP server in that host's MCP settings"));
});

test("6. the guide keeps its required sections and facts", () => {
  const t = text();
  for (const s of ["## Connect", "## The free check", "## Credits and data", "## The 12 skills", "## Install the other 8", "## Collisions and `--force`", "## How `/akili-seo` uses it"]) {
    assert.ok(t.includes(s), `missing ${s}`);
  }
  assert.ok(t.includes("is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu"));
  assert.ok(t.includes("Use OpenSEO to check my connection and list my projects."));
  assert.ok(t.includes("https://github.com/every-app/open-seo#self-hosting"));
  assert.ok(t.includes("90ec204eea64ac7ee6347f01ddd50f3c8edbd246"));
});

test("7. this test reads nothing under the spec tree or the system temp dir", () => {
  const src = fs.readFileSync(__filename, "utf8");
  const specTree = ["docs", "specs"].join("/");
  const tmp = ["", "tmp"].join("/");
  assert.ok(!src.includes(specTree), "source names the spec tree");
  assert.ok(!src.includes(`"${tmp}`) && !src.includes(`'${tmp}`) && !src.includes("`" + tmp), "source names the temp dir");
  const req = (m) => new RegExp(`require\\(\\s*["'](node:)?${m}["']\\s*\\)|from\\s+["'](node:)?${m}["']`);
  for (const m of ["ht" + "tp", "ht" + "tps", "n" + "et", "d" + "ns", "child" + "_process"]) {
    assert.ok(!req(m).test(src), `source loads the ${m} module`);
  }
  assert.ok(!new RegExp("\\b" + "fe" + "tch\\s*\\(").test(src), "source calls the global fetch");
});
