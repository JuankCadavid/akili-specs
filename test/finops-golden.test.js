"use strict";

// @akili-spec changes/akili-finops (T5)
//
// Seam: scripts/finops.cjs `estimate` (and `inventory`) end to end, in-process, against a synthetic target, a
// hand-written assumptions.json and a prices.json built from the T4 price fixtures, in `cached` mode (DD-21): no AWS
// call can happen and the injected runner proves it. The written files are compared byte for byte with the goldens in
// test/fixtures/finops/golden/expected/.
// Requirements: FR-10 (determinism, FOCUS list-price columns), FR-12 (file set, re-run rules, skeleton), FR-13 (tagging
// plan), FR-3 (Accounts record), FR-11 (redaction sweep); NFR-2; DD-11, DD-17, DD-21, DD-25.
//
// DISQUALIFIER (task): goldens regenerated from the code under test prove only stability. The hand-computed literals
// asserted below (and in test/finops-estimate.test.js) are the independent check; the goldens were reviewed once
// against them:
//   fixed  = RDS 730 x 0.0180000000 (13.14) + storage 20 x 0.1150000000 (2.30) + NAT 730 x 0.0450000000 (32.85) = 48.29
//   per op = Lambda 0.0000002 + 1 x 0.8 s x 1 GB x 0.0000166667 (0.00001333336) + SQS 3 x 0.0000004 (0.0000012) = 0.00001473336
//   low  (1000 ops):    variable 0.01473336;  fully-loaded 0.00001473336 + 48.29/1000   = 0.04830473336
//   high (100000 ops):  variable 1.473336;    fully-loaded 0.00001473336 + 48.29/100000 (0.0004829) = 0.00049763336

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const SKILL = path.join(ROOT, ".claude", "skills", "finops", "scripts");
const finops = require(path.join(SKILL, "finops.cjs"));
const redact = require(path.join(SKILL, "lib", "redact.cjs"));
const GOLDEN = path.join(__dirname, "fixtures", "finops", "golden");
const EXPECTED = path.join(GOLDEN, "expected");
const DATE = "2026-12-01";

const FILES = ["README.md", "accounts.json", "cost-model.md", `estimates/${DATE}.json`, `estimates/${DATE}.md`, "inventory.json", "inventory.md", "tagging-plan.md"];

function tmp(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "finops-golden-")));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// Runs the CLI in-process. The runner records every AWS call: cached mode must make none.
function cli(args, { date = DATE } = {}) {
  const chunks = [];
  const calls = [];
  const code = finops.main(args, {
    write: (x) => chunks.push(x),
    env: { PATH: "" },
    now: () => new Date(`${date}T10:00:00Z`),
    runner: (call) => {
      calls.push(call.args);
      return { status: 1, stdout: "", stderr: "" };
    },
  });
  const text = chunks.join("");
  const nl = text.indexOf("\n");
  return { code, dateLine: text.slice(0, nl), json: JSON.parse(text.slice(nl + 1)), calls };
}

// An out dir seeded with the user-owned inputs (assumptions.json, prices.json).
function seeded(t) {
  const out = path.join(tmp(t), "out");
  fs.mkdirSync(out);
  for (const f of ["assumptions.json", "prices.json"]) fs.copyFileSync(path.join(GOLDEN, "input", f), path.join(out, f));
  return out;
}

const ARGS = (out) => ["estimate", "--target", path.join(GOLDEN, "target"), "--out", out, "--profile", "synthetic-profile", "--region", "us-east-1", "--ownership", "akili", "--prices", "cached"];

function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listFiles(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join("/")]));
}

// ---------- goldens ----------

test("the written files are byte-identical to the goldens (cached mode, no AWS call)", (t) => {
  const out = seeded(t);
  const r = cli(ARGS(out));
  assert.equal(r.code, 0);
  assert.deepEqual(r.calls, []);
  for (const f of FILES) {
    const golden = path.join(EXPECTED, f);
    assert.ok(fs.existsSync(golden), `golden missing: ${f}`);
    assert.equal(fs.readFileSync(path.join(out, f), "utf8"), fs.readFileSync(golden, "utf8"), f);
  }
});

test("the output directory holds exactly the FR-12 file set (inputs + generated)", (t) => {
  const out = seeded(t);
  cli(ARGS(out));
  // readdir order is host-dependent (NTFS lists case-insensitively): compare as sets, code-unit sorted on both sides.
  assert.deepEqual(listFiles(out).sort(), [...FILES, "assumptions.json", "prices.json"].sort());
});

test("stdout: the date line first, then one JSON document with the per-scenario summary", (t) => {
  const out = seeded(t);
  const r = cli(ARGS(out));
  assert.equal(r.dateLine, `Date (UTC): ${DATE}`);
  assert.equal(r.json.skeletonCreated, false);
  assert.equal(r.json.pricesFetchedAt, DATE);
  assert.equal(r.json.pricesMode, "cached");
  assert.equal(r.json.notEstimatedCount, 3);
  assert.deepEqual(r.json.scenarios.map((s) => [s.name, s.notEstimatedCount]), [["low", 3], ["high", 3]]);
  assert.deepEqual(r.json.written, [...FILES].sort());
});

// ---------- hand-computed literals, independent of the goldens (the Disqualifier) ----------

test("hand-computed: fixed 48.29, variable 0.01473336 / 1.473336, fully-loaded per the amended formula", (t) => {
  const out = seeded(t);
  cli(ARGS(out));
  const doc = JSON.parse(fs.readFileSync(path.join(out, "estimates", `${DATE}.json`), "utf8"));
  const [low, high] = ["low", "high"].map((n) => doc.scenarios.find((s) => s.name === n));
  assert.equal(low.fixedMonthly, "48.2900000000");
  assert.equal(high.fixedMonthly, "48.2900000000");
  assert.equal(low.variableMonthly, "0.0147333600");
  assert.equal(high.variableMonthly, "1.4733360000");
  assert.equal(low.operations[0].fullyLoadedPerOp, "0.0483047334");
  assert.equal(high.operations[0].fullyLoadedPerOp, "0.0004976334");
});

test("not estimated lists CloudFront (both drivers) and the NAT data volume, never zero", (t) => {
  const out = seeded(t);
  cli(ARGS(out));
  const doc = JSON.parse(fs.readFileSync(path.join(out, "estimates", `${DATE}.json`), "utf8"));
  assert.deepEqual(
    doc.scenarios[0].notEstimated.map((n) => `${n.logicalId}/${n.driver}`),
    ["Cdn/data-transfer-out-gb", "Cdn/https-requests", "Nat/data-processed-gb"],
  );
  assert.equal(doc.scenarios[0].lines.filter((l) => l.logicalId === "Cdn").length, 0);
});

// ---------- FR-12 Existing assumptions: missing fields are listed in the README (any scenario) ----------
//
// Only the second scenario ("high") lacks the checkout volume: low has 3 not estimated (Cdn x2, Nat), high has those 3
// plus "checkout monthly volume". The README names the scenario-specific entry with its scenario and the stdout
// count is the union (4) with a per-scenario count.
test("a volume missing only in the second scenario is named in the README and counted on stdout", (t) => {
  const out = seeded(t);
  const file = path.join(out, "assumptions.json");
  const asm = JSON.parse(fs.readFileSync(file, "utf8"));
  asm.scenarios[1].operations = {};
  fs.writeFileSync(file, JSON.stringify(asm, null, 2));
  const r = cli(ARGS(out));
  assert.equal(r.code, 0);
  const readme = fs.readFileSync(path.join(out, "README.md"), "utf8");
  assert.match(readme, /^- checkout \/ monthly-volume: not estimated \(missing: checkout monthly volume\) \(scenario: high\)$/m);
  assert.match(readme, /^- Nat \/ data-processed-gb: not estimated \(missing: data-processed-gb\/month\)$/m);
  assert.equal(r.json.notEstimatedCount, 4);
  assert.deepEqual(r.json.scenarios.map((s) => [s.name, s.notEstimatedCount]), [["low", 3], ["high", 4]]);
});

// ---------- FR-10 Determinism ----------
//
// FR-10 / NFR-2: byte-identical "except one timestamp line". Two runs on two different days, same inputs: every
// written file differs on at most one line (no global date replace). estimates/<date>.* are compared with their
// counterpart under the other date.

test("run twice on two days: every file differs on at most one line (the timestamp line)", (t) => {
  const a = seeded(t);
  const b = seeded(t);
  cli(ARGS(a), { date: "2026-12-01" });
  cli(ARGS(b), { date: "2026-12-02" });
  const counterpart = (f) => f.replace("2026-12-01", "2026-12-02");
  assert.deepEqual(listFiles(b).sort(), listFiles(a).map(counterpart).sort());
  let timestamped = 0;
  for (const f of listFiles(a)) {
    const x = fs.readFileSync(path.join(a, f), "utf8").split("\n");
    const y = fs.readFileSync(path.join(b, counterpart(f)), "utf8").split("\n");
    assert.equal(x.length, y.length, `${f}: line count`);
    const differing = x.map((line, i) => (line === y[i] ? null : [line, y[i]])).filter(Boolean);
    assert.ok(differing.length <= 1, `${f}: ${differing.length} lines differ: ${JSON.stringify(differing)}`);
    timestamped += differing.length;
  }
  assert.ok(timestamped > 0, "the run date is recorded somewhere");
});

// ---------- FR-11, FR-12: the sweep, the columns ----------

test("redaction sweep: no golden carries a redaction class; no BilledCost or EffectiveCost anywhere", () => {
  for (const f of listFiles(GOLDEN)) {
    const text = fs.readFileSync(path.join(GOLDEN, f), "utf8");
    assert.deepEqual(redact.scan(text), [], f);
    assert.ok(!/BilledCost|EffectiveCost/.test(text), f);
  }
});

test("the estimate JSON carries the FOCUS list-price columns on every line", () => {
  const doc = JSON.parse(fs.readFileSync(path.join(EXPECTED, `estimates/${DATE}.json`), "utf8"));
  for (const line of doc.scenarios[0].lines) for (const col of ["ServiceName", "RegionId", "PricingUnit", "PricingQuantity", "ListUnitPrice", "ListCost", "ChargeCategory"]) assert.ok(col in line, col);
  const md = fs.readFileSync(path.join(EXPECTED, `estimates/${DATE}.md`), "utf8");
  for (const col of ["ServiceName", "PricingQuantity", "ListUnitPrice", "ListCost", "ChargeCategory"]) assert.ok(md.includes(col), col);
  assert.match(md, /Prices fetched: 2026-12-01/);
  assert.match(md, /List price:/);
});

// ---------- FR-12 re-run rules, skeleton ----------

test("assumptions.json absent: a skeleton is created, every value null/declared, and never overwritten on a re-run", (t) => {
  const out = path.join(tmp(t), "out");
  fs.mkdirSync(out);
  fs.copyFileSync(path.join(GOLDEN, "input", "prices.json"), path.join(out, "prices.json"));
  const r = cli(ARGS(out));
  assert.equal(r.code, 0);
  assert.equal(r.json.skeletonCreated, true);
  const sk = JSON.parse(fs.readFileSync(path.join(out, "assumptions.json"), "utf8"));
  assert.match(sk.note, /edit this file/i);
  const edited = { ...sk, environment: "kept" };
  fs.writeFileSync(path.join(out, "assumptions.json"), JSON.stringify(edited, null, 2));
  const again = cli(ARGS(out));
  assert.equal(again.json.skeletonCreated, false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, "assumptions.json"), "utf8")).environment, "kept");
});

test("a re-run adds a dated estimate and keeps the earlier one", (t) => {
  const out = seeded(t);
  cli(ARGS(out), { date: "2026-12-01" });
  cli(ARGS(out), { date: "2026-12-02" });
  assert.ok(fs.existsSync(path.join(out, "estimates", "2026-12-01.json")));
  assert.ok(fs.existsSync(path.join(out, "estimates", "2026-12-02.json")));
});

// ---------- FR-3 Accounts record (estimate and inventory) ----------

test("Accounts: a row per profile without account number, ARN or user name; rendered in README; ownership changes only on --ownership", (t) => {
  const out = seeded(t);
  cli(ARGS(out));
  const acc = JSON.parse(fs.readFileSync(path.join(out, "accounts.json"), "utf8"));
  assert.deepEqual(acc.accounts, [{ label: "synthetic-profile", profile: "synthetic-profile", region: "us-east-1", ownership: "akili", modes: ["estimate"] }]);
  assert.match(fs.readFileSync(path.join(out, "README.md"), "utf8"), /\| synthetic-profile \| synthetic-profile \| us-east-1 \| akili \| estimate \|/);
  const noFlag = ARGS(out).filter((x, i, a) => x !== "--ownership" && a[i - 1] !== "--ownership");
  cli(noFlag);
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, "accounts.json"), "utf8")).accounts[0].ownership, "akili");
  const swapped = ARGS(out).map((x) => (x === "akili" ? "client" : x));
  cli(swapped);
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, "accounts.json"), "utf8")).accounts[0].ownership, "client");
});

test("inventory with a profile also records the Accounts row and merges the mode", (t) => {
  const out = seeded(t);
  const r = cli(["inventory", "--target", path.join(GOLDEN, "target"), "--out", out, "--profile", "synthetic-profile", "--region", "us-east-1", "--ownership", "akili"]);
  assert.equal(r.code, 0);
  assert.ok(r.json.written.includes("accounts.json"));
  cli(ARGS(out));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, "accounts.json"), "utf8")).accounts[0].modes, ["estimate", "inventory"]);
});

test("a new profile without --ownership: the run completes, no row is guessed", (t) => {
  const out = seeded(t);
  const args = ARGS(out).filter((x, i, a) => x !== "--ownership" && a[i - 1] !== "--ownership");
  const r = cli(args);
  assert.equal(r.code, 0);
  assert.equal(fs.existsSync(path.join(out, "accounts.json")), false);
  assert.match(r.json.accounts, /--ownership/);
});

// ---------- FR-13 tagging plan ----------

test("tagging plan: DD-25 values marked proposed, the three future changes each needing the owner's approval, nothing applied", () => {
  const md = fs.readFileSync(path.join(EXPECTED, "tagging-plan.md"), "utf8");
  for (const tag of ["akili:project", "akili:env", "akili:module"]) assert.ok(md.includes(tag), tag);
  assert.match(md, /\| template \| target \| <set by owner> \| proposed \|/);
  assert.match(md, /1\. IaC edits/);
  assert.match(md, /2\. Cost allocation tag activation/);
  assert.match(md, /3\. Backfill/);
  assert.match(md, /separate future change and needs the owner's explicit approval/);
  assert.match(md, /edited no IaC, called no tagging API and activated no cost allocation tag/);
});

// ---------- AGENTS.md rule: byte-compared goldens are -text ----------

test("git reports text: unset for every golden file (AGENTS.md -text rule; the windows legs check out with autocrlf)", () => {
  const files = listFiles(GOLDEN).map((f) => `test/fixtures/finops/golden/${f}`);
  const r = spawnSync("git", ["check-attr", "text", "--", ...files], { cwd: ROOT, encoding: "utf8" });
  if (r.error || r.status !== 0) return; // no git: nothing to read
  const rows = r.stdout.trim().split("\n");
  assert.equal(rows.length, files.length);
  for (const row of rows) assert.match(row, /: text: unset$/, row);
});
