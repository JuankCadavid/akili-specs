// @akili-spec changes/model-routing-mcp-endpoint
"use strict";

// The endpoint section, the example entry, the hosted row, docs/cli.md and the
// CHANGELOG entry must agree. No network: production behavior is checked by hand.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const URL_ = "https://akili.com.co/methodology/mcp";
const ENTRY = { type: "http", url: URL_ };
const example = JSON.parse(read(".mcp.json.example"));
const doc = read("docs/model-routing.md");

const section = () => {
  const start = doc.indexOf("\n## Methodology MCP endpoint\n");
  assert.ok(start >= 0, "docs/model-routing.md has no '## Methodology MCP endpoint' section");
  const end = doc.indexOf("\n## ", start + 4);
  return doc.slice(start, end < 0 ? undefined : end);
};

test(".mcp.json.example carries exactly the akili-methodology entry and keeps the others", () => {
  assert.deepEqual(example.mcpServers["akili-methodology"], ENTRY);
  for (const name of ["gsc", "aws-pricing", "billing-cost-management"]) {
    assert.ok(example.mcpServers[name], `${name} entry is gone`);
  }
});

test("the documented JSON is the example entry", () => {
  const blocks = [...section().matchAll(/```json\n([\s\S]*?)```/g)];
  assert.equal(blocks.length, 1, "expected one JSON block in the section");
  assert.deepEqual(JSON.parse(blocks[0][1]), {
    mcpServers: { "akili-methodology": example.mcpServers["akili-methodology"] },
  });
});

test("the section states every FR-1 fact", () => {
  const s = section();
  const facts = [
    URL_, "akili-methodology-mcp", "1.0.0", "Streamable HTTP", "stateless", "JSON-RPC 2.0",
    "`2025-03-26`", "`2024-11-05`", "`2025-06-18`", "`2025-11-25`", "read-only",
    "`POST`", "`OPTIONS`", "`GET`", "405", "Allow: POST, OPTIONS",
    "Access-Control-Allow-Origin: *", "X-Robots-Tag: noindex",
    "akili://methodology/model-routing.json", "application/json", "last verified 2026-12-25",
  ];
  for (const fact of facts) assert.ok(s.includes(fact), `section does not state: ${fact}`);
  const row = (tool) => s.split("\n").find((l) => l.startsWith(`| \`${tool}\``));
  assert.match(row("get_model_routing") || "", /`host` \(optional\)/);
  assert.match(row("recommend_model") || "", /`host` and `tier` \(required/);
  for (const field of ["recommended", "preference", "fallback", "notes", "lastVerified"]) {
    assert.ok((row("recommend_model") || "").includes(`\`${field}\``), `recommend_model row lacks ${field}`);
  }
  assert.match(row("get_registry_metadata") || "", /\| none \|/);
  for (const field of ["version", "revision", "updatedAt", "hosts", "tiers"]) {
    assert.ok((row("get_registry_metadata") || "").includes(`\`${field}\``), `metadata row lacks ${field}`);
  }
  assert.match(s, /`source`[^\n]*`url`, `revision`[^\n]*`updatedAt`/);
  assert.match(s, /`akili routing` does not use/);
});

test("the hosted row says the registry is live", () => {
  const row = doc.split("\n").find((l) => l.startsWith("| Hosted today? |"));
  assert.ok(row, "no 'Hosted today?' row");
  assert.match(row, /^\| Hosted today\? \| Yes, live\./);
  assert.doesNotMatch(row, /Not yet/);
  assert.match(row, /falls back to a newer cache or the packaged registry and says so/);
});

test("the example note and docs/cli.md name akili-methodology", () => {
  assert.match(example["//"], /`akili-methodology`/);
  const lines = read("docs/cli.md").split("\n");
  for (const start of ["Dependencies bundled with this repo:", "| `.mcp.json.example` |"]) {
    const line = lines.find((l) => l.startsWith(start));
    assert.ok(line, `docs/cli.md has no line starting: ${start}`);
    for (const name of ["gsc", "aws-pricing", "billing-cost-management", "akili-methodology"]) {
      assert.ok(line.includes(name), `docs/cli.md '${start}' does not name ${name}`);
    }
  }
});

test("the CHANGELOG records the endpoint, the entry and the corrected row", () => {
  const newest = read("CHANGELOG.md").split("\n## [").slice(1).find((s) => s.includes(URL_));
  assert.ok(newest, "no CHANGELOG section states the endpoint URL");
  for (const fact of ["akili-methodology", ".mcp.json.example", "Hosted today?", "DIFFERS"]) {
    assert.ok(newest.includes(fact), `CHANGELOG entry does not state: ${fact}`);
  }
});

// ---- Added in /akili-test: clauses the author tests did not prove ----

test("FR-1 BUT: the section never presents the endpoint as planned", () => {
  // The README sentence is about another service, so it is left out here.
  const s = section().split("\n").filter((l) => !l.includes("`README.md`")).join("\n");
  assert.doesNotMatch(s, /planned|upcoming|coming soon|not yet|not live/i);
  assert.match(s, /It is live, public and\s+read-only/);
});

test("FR-1: the section states the status codes, caching, authentication and error behavior", () => {
  const s = section();
  assert.match(s, /`OPTIONS` \(204\)/);
  assert.match(s, /`Cache-Control: no-store`/);
  assert.match(s, /^\| Authentication \| None \|$/m);
  assert.match(s, /unknown host or tier returns `isError: true`/);
});

test("FR-3 AND IT MUST: the existing example entries are unchanged and the file holds no secret", () => {
  const { "akili-methodology": _, ...others } = example.mcpServers;
  const aws = { AWS_PROFILE: "<finops-readonly-profile>", AWS_REGION: "us-east-1", FASTMCP_LOG_LEVEL: "ERROR" };
  assert.deepEqual(others, {
    gsc: { command: "npx", args: ["-y", "@mikusnuz/gsc-mcp"], env: { GSC_SERVICE_ACCOUNT_KEY_PATH: "/absolute/path/to/service-account.json" } },
    "aws-pricing": { command: "uvx", args: ["awslabs.aws-pricing-mcp-server@latest"], env: aws },
    "billing-cost-management": { command: "uvx", args: ["awslabs.billing-cost-management-mcp-server@latest"], env: aws },
  });
  assert.doesNotMatch(read(".mcp.json.example"), /\b\d{12}\b|arn:aws|AKIA[0-9A-Z]{16}|Bearer |PRIVATE KEY/);
});
