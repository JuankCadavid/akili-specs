"use strict";

// @akili-spec changes/akili-finops (T14)
//
// yaml.cjs flow collections must parse in linear time (FR-7, DD-29). The
// quadratic path is the MULTI-LINE join in flowValue, so both inputs below are
// one flow collection spread over ~1 MB of continuation lines. Each parse runs
// in a child process under a hard kill timeout, so a regression fails the test
// instead of hanging the suite. Data is generated here (synthetic, NFR-5).

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("child_process");
const path = require("path");

const YAML = path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib", "yaml.cjs");
const BOUND_MS = 5000; // generous: linear parse takes tens of ms
const KILL_MS = 60000;

function timedParse(text) {
  const script = `
    const yaml = require(${JSON.stringify(YAML)});
    const text = require("fs").readFileSync(0, "utf8");
    const t0 = process.hrtime.bigint();
    const res = yaml.parse(text);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const root = res.tree && res.tree.P;
    const n = Array.isArray(root) ? root.length : root ? Object.keys(root).length : -1;
    process.stdout.write(JSON.stringify({ ms, n, notRead: res.notRead || null }));
  `;
  const r = spawnSync(process.execPath, ["-e", script], { input: text, encoding: "utf8", timeout: KILL_MS, maxBuffer: 1 << 20 });
  if (r.error) return { killed: true, ms: KILL_MS, error: String(r.error.code || r.error) };
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

const mapText = (items) => {
  const lines = ["P: {"];
  for (let i = 0; i < items; i++) lines.push(`    a${i}: "v${i}",`);
  lines.push("  }");
  return lines.join("\n") + "\n";
};
const seqText = (items) => {
  const lines = ["P: ["];
  for (let i = 0; i < items; i++) lines.push(`    "v${i}", w${i},`);
  lines.push("  ]");
  return lines.join("\n") + "\n";
};

test("yaml perf: a ~1 MB multi-line flow mapping parses under the bound", () => {
  const text = mapText(50000);
  assert.ok(text.length > 900000, "input is about 1 MB");
  const out = timedParse(text);
  assert.ok(!out.killed, `parse did not finish within ${KILL_MS} ms`);
  assert.equal(out.n, 50000);
  assert.ok(out.ms < BOUND_MS, `took ${Math.round(out.ms)} ms, bound ${BOUND_MS} ms`);
});

test("yaml perf: a ~1 MB multi-line flow sequence parses under the bound", () => {
  const text = seqText(50000);
  assert.ok(text.length > 900000, "input is about 1 MB");
  const out = timedParse(text);
  assert.ok(!out.killed, `parse did not finish within ${KILL_MS} ms`);
  assert.equal(out.n, 100000);
  assert.ok(out.ms < BOUND_MS, `took ${Math.round(out.ms)} ms, bound ${BOUND_MS} ms`);
});

test("yaml perf: a quoted scalar spanning many lines inside a flow collection still joins (parity)", () => {
  const out = timedParse(`P: {\n  k: "a\n  b\n  c",\n  j: 'x\n  y'\n}\n`);
  assert.equal(out.notRead, null);
  assert.equal(out.n, 2);
});
