"use strict";

// @akili-spec changes/akili-finops T8 (FR-14, FR-15): MCP example entries,
// the two doc pages and the AGENTS.md bullet. Parsing the example proves
// syntax only, not that the servers launch (launching is out of scope).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const example = JSON.parse(read(".mcp.json.example"));
const servers = example.mcpServers;
const PACKAGES = {
  "aws-pricing": "awslabs.aws-pricing-mcp-server",
  "billing-cost-management": "awslabs.billing-cost-management-mcp-server",
};

for (const [name, pkg] of Object.entries(PACKAGES)) {
  test(`.mcp.json.example has ${name} launched with uvx`, () => {
    assert.equal(servers[name].command, "uvx");
    assert.deepEqual(servers[name].args, [`${pkg}@latest`]);
  });
  test(`${name} env carries only the AWS_PROFILE placeholder`, () => {
    assert.equal(servers[name].env.AWS_PROFILE, "<finops-readonly-profile>");
    assert.doesNotMatch(JSON.stringify(servers[name]), /\b\d{12}\b|arn:aws/);
  });
}

test("the gsc entry is kept", () => {
  assert.equal(servers.gsc.command, "npx");
});

test("the top-level note covers /akili-seo and /akili-finops", () => {
  assert.match(example["//"], /\/akili-seo/);
  assert.match(example["//"], /\/akili-finops/);
});

test("the top-level note carries the three FinOps MCP warnings (FR-14)", () => {
  const note = example["//"];
  assert.match(note, /awslabs\.aws-serverless-mcp-server/);
  assert.match(note, /--allow-write --allow-sensitive-data-access/);
  assert.match(note, /cost-explorer-mcp-server/);
  assert.match(note, /cdk-mcp-server/);
  assert.match(note, /deprecated/);
  assert.match(note, /[Cc]ommunity FinOps MCP/);
});

test("both doc pages exist", () => {
  assert.ok(fs.existsSync(path.join(ROOT, "docs/commands/akili-finops.md")));
  assert.ok(fs.existsSync(path.join(ROOT, "docs/skills/finops.md")));
});

test("the command page states the three MCP warnings and DIFFERS", () => {
  const t = read("docs/commands/akili-finops.md");
  assert.match(t, /awslabs\.aws-serverless-mcp-server/);
  assert.match(t, /--allow-write --allow-sensitive-data-access/);
  assert.match(t, /cost-explorer-mcp-server/);
  assert.match(t, /cdk-mcp-server/);
  assert.match(t, /[Cc]ommunity FinOps MCP/);
  assert.match(t, /DIFFERS/);
});

test("the skill page declares attribution, binding core and size justified", () => {
  const t = read("docs/skills/finops.md");
  assert.match(t, /Juan Carlos Cadavid/);
  assert.match(t, /\*\*Binding `core`\*\*/);
  assert.match(t, /Size justified|\| 4 \| Size/);
});

test("AGENTS.md Skill Usage has a bullet naming finops and /akili-finops", () => {
  const bullet = read("AGENTS.md").split("\n").find((l) => /^- Use `finops`/.test(l));
  assert.ok(bullet, "no `finops` bullet");
  assert.match(bullet, /\/akili-finops/);
});
