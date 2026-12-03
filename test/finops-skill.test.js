"use strict";

// @akili-spec changes/akili-finops (T6)
//
// Seam: the shipped skill text under .claude/skills/finops (SKILL.md, references/) against rules.cjs, the one
// coverage definition (design DD-5). Presence checks prove the text exists, not that it is correct: the fixes in
// setup.md and the IAM list are read by the Reviewer against FR-2 and FR-4.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SKILL = path.join(__dirname, "..", ".claude", "skills", "finops");
const rules = require(path.join(SKILL, "scripts", "lib", "rules.cjs"));
// CRLF-normalised: the skill text is not -text, so a Windows checkout (core.autocrlf=true) reads it with CRLF.
const read = (rel) => (fs.existsSync(path.join(SKILL, rel)) ? fs.readFileSync(path.join(SKILL, rel), "utf8").replace(/\r\n/g, "\n") : "");
const REFS = ["setup", "iam-readonly", "mcp", "iac-sources", "cost-model", "coverage", "focus-columns", "tagging"];

// First-column keys of a Markdown table: `| \`<key>\` |` with a key of the given shape.
const keysOf = (text, shape) => [...text.matchAll(new RegExp(`^\\| \`(${shape})\` \\|`, "gm"))].map((m) => m[1]);
const only = (a, b) => [...new Set(a)].filter((x) => !b.includes(x)).sort();

test("coverage.md lists exactly the ruleKeys of rules.cjs", () => {
  const doc = keysOf(read("references/coverage.md"), "[a-z0-9]+(?:[.-][a-z0-9]+)*");
  const code = rules.RULES.map((r) => r.ruleKey);
  assert.deepEqual(only(code, doc), [], "ruleKeys in rules.cjs missing from coverage.md");
  assert.deepEqual(only(doc, code), [], "ruleKeys in coverage.md unknown to rules.cjs");
  assert.equal(doc.length, new Set(doc).size, "a ruleKey is listed twice in coverage.md");
});

test("coverage.md lists exactly the priced drivers of rules.cjs", () => {
  const doc = keysOf(read("references/coverage.md"), "[a-z0-9.-]+:[a-z0-9-]+");
  const code = rules.RULES.flatMap((r) => (r.price ? Object.keys(r.price.drivers).map((d) => `${r.ruleKey}:${d}`) : []));
  assert.deepEqual(only(code, doc), [], "ruleKey:driver pairs in rules.cjs missing from coverage.md");
  assert.deepEqual(only(doc, code), [], "ruleKey:driver pairs in coverage.md unknown to rules.cjs");
});

test("SKILL.md frontmatter declares name, license, author, binding core and a real version", () => {
  const fm = read("SKILL.md").match(/^---\n([\s\S]*?)\n---/);
  assert.ok(fm, "SKILL.md has no frontmatter");
  assert.match(fm[1], /^name: finops$/m);
  assert.match(fm[1], /^license: MIT$/m);
  assert.match(fm[1], /^ {2}author: .*Juan Carlos Cadavid/m);
  assert.match(fm[1], /^ {2}binding: core$/m);
  assert.match(fm[1], /^ {2}version: "\d+\.\d+\.\d+"$/m);
});

test("SKILL.md points at every reference file, and each exists", () => {
  const skill = read("SKILL.md");
  for (const ref of REFS) {
    assert.ok(skill.includes(`references/${ref}.md`), `SKILL.md does not point at references/${ref}.md`);
    assert.ok(read(`references/${ref}.md`).length > 0, `references/${ref}.md is missing or empty`);
  }
});

test("iam-readonly.md names every FR-14 action and marks GetTemplate granted but unused", () => {
  const iam = read("references/iam-readonly.md");
  for (const a of ["sts:GetCallerIdentity", "pricing:DescribeServices", "pricing:GetAttributeValues", "pricing:GetProducts", "cloudformation:DescribeStacks", "cloudformation:ListStackResources", "cloudformation:GetTemplate"]) {
    assert.ok(iam.includes(a), `iam-readonly.md lacks ${a}`);
  }
  assert.match(iam, /GetTemplate[^\n]*(never calls|unused)/i);
  assert.match(iam, /^\| `pricing:GetAttributeValues` \| nothing in Phase 1 \|[^\n]*unused/m, "no script calls GetAttributeValues: its row must say granted but unused");
});

test("setup.md row 8 carries the .mcp.json.example pointer", () => {
  assert.match(read("references/setup.md"), /^\| 8 \|[^\n]*`\.mcp\.json\.example`/m);
});

test("mcp.md carries the three FR-14 warnings", () => {
  const mcp = read("references/mcp.md");
  assert.match(mcp, /awslabs\.aws-serverless-mcp-server[^\n]*--allow-write[^\n]*--allow-sensitive-data-access/);
  assert.match(mcp, /cost-explorer-mcp-server[^\n]*cdk-mcp-server[^\n]*deprecated/i);
  assert.match(mcp, /community FinOps MCP[^\n]*not (a )?dependenc/i);
});

test("no shipped finops text cites the spec folder", () => {
  for (const f of ["SKILL.md", ...REFS.map((r) => `references/${r}.md`)]) assert.ok(!/docs\/specs\//.test(read(f)), `${f} cites docs/specs/`);
});
