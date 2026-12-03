"use strict";

// @akili-spec changes/akili-finops (T5)
//
// Seam: lib/estimate.cjs (source choice DD-9, scenarios x operations, per-priceKey aggregation before tiers DD-7,
// fixed/variable split, the DD-10 allocation, `not estimated` with the missing input named, summed-token
// rejection, environment selection DD-19, the assumptions skeleton) over REAL price records: lib/prices.cjs
// resolves the trimmed Price List fixtures of T4 through the real aws.cjs client with an injected runner. No AWS.
// Requirements: FR-10 (all four scenarios), FR-9, FR-12 (assumptions skeleton), DD-7, DD-9, DD-10, DD-19.
//
// EXPECTED VALUES ARE HAND-COMPUTED LITERALS, worked in the comment above each test from the fixture prices:
//   db.t3.micro InstanceUsage 0.0180000000 USD/Hrs; RDS GP2 storage 0.1150000000 USD/GB-Mo;
//   Lambda x86_64 Request 0.0000002 USD; Lambda x86_64 GB-Second tiers 0..6e9 @ 0.0000166667, 6e9..15e9 @ 0.0000150000;
//   Interface endpoint 0.0100000000 USD/Hrs; Bedrock Sonnet 5.5 global input 2.0, output 10.0 USD per 1M tokens.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const LIB = path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib");
const FIX = path.join(__dirname, "fixtures", "finops", "prices");
const aws = require(path.join(LIB, "aws.cjs"));
const prices = require(path.join(LIB, "prices.cjs"));
const estimate = require(path.join(LIB, "estimate.cjs"));

const TODAY = "2026-12-01";
const REGION = "us-east-1";
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(FIX, `${name}.json`), "utf8"));
const encode = (fx) => ({ FormatVersion: fx.FormatVersion, PriceList: fx.PriceList.map((e) => JSON.stringify(e)) });

// A client whose get-products answers come from the T4 fixtures, chosen by service code and the filters sent.
function client() {
  const runner = (call) => {
    const a = call.args;
    const code = a[a.indexOf("--service-code") + 1];
    const filters = JSON.parse(a[a.indexOf("--filters") + 1]);
    const f = (field) => (filters.find((x) => x.Field === field) || {}).Value;
    let name;
    if (code === "AWSLambda") name = "lambda";
    else if (code === "AmazonRDS") name = f("productFamily") === "Database Storage" ? "rds-gp2-storage" : "rds-t3-micro";
    else if (code === "AWSQueueService") name = "sqs";
    else if (code === "AmazonVPC") name = "vpc-endpoint";
    else if (code === "AmazonBedrockFoundationModels") name = f("inferenceType") === "Input tokens" ? "bedrock-sonnet-5-5-input" : "bedrock-sonnet-5-5-output";
    else throw new Error(`no fixture for ${code}`);
    return { status: 0, stdout: JSON.stringify(encode(fixture(name))), stderr: "" };
  };
  return aws.createClient({ runner, bin: path.join(path.parse(process.cwd()).root, "fake-dir", "aws"), env: { PATH: "/usr/bin" }, tmpdir: "/neutral-tmp", platform: "linux" });
}

const d = (value) => ({ value, source: "declared" });
const res = (logicalId, ruleKey, ResourceType, properties = {}, parameterDeps = []) => ({ logicalId, ResourceType, ruleKey, costClass: "mixed", properties, parameterDeps });
const RDS = res("Database", "rds.instance", "AWS::RDS::DBInstance", { DBInstanceClass: "db.t3.micro", Engine: "postgres", MultiAZ: false, AllocatedStorage: "20", StorageType: "gp2" });
const fn = (id, mem = 1024) => res(id, "lambda.function", "AWS::Lambda::Function", { MemorySize: mem });
const source = (resources, extra = {}) => ({ path: "template.json", kind: "cfn-json", status: "read", resources, ...extra });
const lambdaOp = (name, entries) => ({ name, perOperation: { lambda: entries.map(([logicalId, invocations, durationMs]) => ({ logicalId, invocations: d(invocations), durationMs: d(durationMs) })) } });
const assumptions = (over) => ({ schemaVersion: 1, currency: "USD", scenarios: [], operations: [], baseline: {}, declaredPrices: [], ...over });

// build() with the real price resolver, mode refresh against the fixtures.
function run(src, asm) {
  return estimate.build({
    source: src,
    assumptions: asm,
    region: REGION,
    today: TODAY,
    resolvePrices: (needs) => prices.resolve({ client: client(), profile: "synthetic-profile", needs, mode: "refresh", today: TODAY }),
  });
}

const scen = (doc, name) => doc.scenarios.find((s) => s.name === name);
const op = (sc, name) => sc.operations.find((o) => o.name === name);
const line = (sc, logicalId, driver) => sc.lines.find((l) => l.logicalId === logicalId && l.driver === driver);

// ---------- FR-10 Fixed cost independent of volume + DD-10 (two operations) ----------
//
// Fixed monthly: RDS instance 730 h x 0.0180000000 = 13.14; storage 20 GB x 0.1150000000 = 2.30; fixedMonthly = 15.44.
// Operation A: Fn x1 invocation of 1000 ms at 1024 MB = 1 GB-s -> 0.0000002 + 1 x 0.0000166667 = 0.0000168667 per op.
// Operation B: Fn x2 invocations of 500 ms at 1024 MB = 1 GB-s -> 2 x 0.0000002 + 0.0000166667 = 0.0000170667 per op.
// low  scenario: A 60, B 40 (summed 100):    fully-loaded A = 0.0000168667 + 15.44/100   = 0.1544168667
//                                            fully-loaded B = 0.0000170667 + 0.1544      = 0.1544170667
//                                            variable = 60 x 0.0000168667 + 40 x 0.0000170667 = 0.00169467
// high scenario: A 6000, B 4000 (summed 10,000): fully-loaded A = 0.0000168667 + 0.001544 = 0.0015608667
//                                            fully-loaded B = 0.0015610667; variable = 0.169467
const FIXED_SOURCE = source([RDS, fn("Fn")]);
const TWO_OPS = assumptions({
  operations: [lambdaOp("A", [["Fn", 1, 1000]]), lambdaOp("B", [["Fn", 2, 500]])],
  scenarios: [
    { name: "low", operations: { A: d(60), B: d(40) } },
    { name: "high", operations: { A: d(6000), B: d(4000) } },
  ],
});

test("fixed monthly is identical at both volumes", () => {
  const doc = run(FIXED_SOURCE, TWO_OPS);
  assert.equal(scen(doc, "low").fixedMonthly, "15.4400000000");
  assert.equal(scen(doc, "high").fixedMonthly, "15.4400000000");
});

test("the RDS lines are identical in cost at both volumes", () => {
  const doc = run(FIXED_SOURCE, TWO_OPS);
  for (const name of ["low", "high"]) {
    assert.equal(line(scen(doc, name), "Database", "instance-hours").ListCost, "13.1400000000");
    assert.equal(line(scen(doc, name), "Database", "storage-gb-month").ListCost, "2.3000000000");
  }
});

test("fully-loaded per operation = variable + fixed / the summed volume of ALL operations (DD-10)", () => {
  const doc = run(FIXED_SOURCE, TWO_OPS);
  assert.equal(op(scen(doc, "low"), "A").fullyLoadedPerOp, "0.1544168667");
  assert.equal(op(scen(doc, "low"), "B").fullyLoadedPerOp, "0.1544170667");
  assert.equal(op(scen(doc, "high"), "A").fullyLoadedPerOp, "0.0015608667");
  assert.equal(op(scen(doc, "high"), "B").fullyLoadedPerOp, "0.0015610667");
});

test("fully-loaded differs between the volumes by exactly the fixed share (15.44/100 - 15.44/10000 = 0.152856)", () => {
  const doc = run(FIXED_SOURCE, TWO_OPS);
  // 0.1544168667 - 0.0015608667 = 0.152856
  assert.equal(op(scen(doc, "low"), "A").fullyLoadedPerOp, "0.1544168667");
  assert.equal(op(scen(doc, "high"), "A").fullyLoadedPerOp, "0.0015608667");
});

test("variable per operation and variable monthly at the declared volumes", () => {
  const doc = run(FIXED_SOURCE, TWO_OPS);
  assert.equal(op(scen(doc, "low"), "A").variablePerOp, "0.0000168667");
  assert.equal(op(scen(doc, "low"), "B").variablePerOp, "0.0000170667");
  assert.equal(scen(doc, "low").variableMonthly, "0.0016946700");
  assert.equal(scen(doc, "high").variableMonthly, "0.1694670000");
  assert.equal(scen(doc, "high").totalMonthly, "15.6094670000");
});

test("zero summed volume: fully-loaded reads n/a (no declared volume), never Infinity or a throw", () => {
  const asm = assumptions({ operations: [lambdaOp("A", [["Fn", 1, 1000]])], scenarios: [{ name: "none", operations: { A: d(0) } }] });
  const doc = run(FIXED_SOURCE, asm);
  assert.equal(op(scen(doc, "none"), "A").fullyLoadedPerOp, "n/a (no declared volume)");
  assert.equal(scen(doc, "none").fixedMonthly, "15.4400000000");
});

// ---------- FR-10 Missing assumption: an operation without a volume in a scenario ----------
//
// Operation A is declared; scenario "full" gives it 100, scenario "gap" gives it nothing. In "gap" the operation is
// listed not estimated with the missing input named (never a $0 contribution); in "full" it is not listed.
// An explicit 0 is a declared volume, not a missing one.
test("an operation with no monthly volume in a scenario is listed not estimated, named, and only in that scenario", () => {
  const asm = assumptions({
    operations: [lambdaOp("A", [["Fn", 1, 1000]])],
    scenarios: [{ name: "full", operations: { A: d(100) } }, { name: "gap", operations: {} }, { name: "zero", operations: { A: d(0) } }],
  });
  const doc = run(FIXED_SOURCE, asm);
  const hit = (sc) => sc.notEstimated.filter((n) => n.logicalId === "A");
  assert.deepEqual(hit(scen(doc, "full")), []);
  assert.deepEqual(hit(scen(doc, "zero")), []);
  assert.equal(hit(scen(doc, "gap")).length, 1);
  assert.equal(hit(scen(doc, "gap"))[0].missing, "missing: A monthly volume");
  assert.equal(scen(doc, "gap").variableMonthly, "0.0000000000");
});

// ---------- DD-7: tiers applied once to the per-priceKey aggregate ----------
//
// Two Lambdas, 1024 MB, one operation "bulk" at volume 1, each 4,000,000,000 invocations of 1000 ms = 4e9 GB-s each.
// Aggregate duration quantity 8e9 GB-s: 6e9 x 0.0000166667 = 100000.2 ; 2e9 x 0.0000150000 = 30000 -> 130000.2.
// (Separately each line would cost 4e9 x 0.0000166667 = 66666.8; 133333.6 together: the wrong answer.)
// Each line gets half: 65000.1. Requests (one tier, 0.0000002): 8e9 x 0.0000002 = 1600 -> 800 per line.
// Variable monthly = 130000.2 + 1600 = 131600.2.
test("two Lambdas share one tier walk: each duration line is 65000.1, not 66666.8", () => {
  const asm = assumptions({
    operations: [lambdaOp("bulk", [["Fn1", 4000000000, 1000], ["Fn2", 4000000000, 1000]])],
    scenarios: [{ name: "boundary", operations: { bulk: d(1) } }],
  });
  const doc = run(source([fn("Fn1"), fn("Fn2")]), asm);
  const sc = scen(doc, "boundary");
  assert.equal(line(sc, "Fn1", "duration-gb-seconds").ListCost, "65000.1000000000");
  assert.equal(line(sc, "Fn2", "duration-gb-seconds").ListCost, "65000.1000000000");
  assert.equal(line(sc, "Fn1", "requests").ListCost, "800.0000000000");
  assert.equal(sc.variableMonthly, "131600.2000000000");
});

// ---------- FR-10 Missing assumption ----------
test("Lambda with no declared invocations reads not estimated with the missing inputs named", () => {
  const doc = run(source([fn("Fn")]), assumptions({ scenarios: [{ name: "s", operations: {} }] }));
  const sc = scen(doc, "s");
  const entries = sc.notEstimated.filter((n) => n.logicalId === "Fn");
  assert.ok(entries.length > 0);
  for (const e of entries) assert.equal(e.missing, "missing: invocations/month, avg duration ms");
});

test("and no default volume is assumed: no Lambda line and no Lambda cost", () => {
  const doc = run(source([fn("Fn")]), assumptions({ scenarios: [{ name: "s", operations: {} }] }));
  const sc = scen(doc, "s");
  assert.equal(sc.lines.filter((l) => l.logicalId === "Fn").length, 0);
  assert.equal(sc.variableMonthly, "0.0000000000");
});

// ---------- FR-10 Summed tokens only ----------
test("a combined token figure is rejected with 'tokens must be split into input and output'", () => {
  const asm = assumptions({
    operations: [{ name: "ask", perOperation: { bedrock: [{ modelId: "global.anthropic.claude-sonnet-5-5", priceListModel: "Claude Sonnet 5.5", scope: "global", tokens: d(1000) }] } }],
    scenarios: [{ name: "s", operations: { ask: d(1) } }],
  });
  assert.throws(() => run(source([]), asm), (e) => e instanceof estimate.AssumptionsError && e.message === "tokens must be split into input and output");
});

// Bedrock input and output priced separately, global scope: input 2000 tokens = 0.002 x 2.0 = 0.004;
// output 500 tokens = 0.0005 x 10.0 = 0.005; variable per operation = 0.009.
test("Bedrock input and output tokens are priced separately", () => {
  const asm = assumptions({
    operations: [{ name: "ask", perOperation: { bedrock: [{ modelId: "global.anthropic.claude-sonnet-5-5", priceListModel: "Claude Sonnet 5.5", scope: "global", inputTokens: d(2000), outputTokens: d(500) }] } }],
    scenarios: [{ name: "s", operations: { ask: d(1) } }],
  });
  const doc = run(source([]), asm);
  const sc = scen(doc, "s");
  assert.equal(sc.lines.find((l) => l.driver === "input-tokens").ListCost, "0.0040000000");
  assert.equal(sc.lines.find((l) => l.driver === "output-tokens").ListCost, "0.0050000000");
  assert.equal(op(sc, "ask").variablePerOp, "0.0090000000");
});

// ---------- JC decision (B): CloudFront and RDS Multi-AZ are not estimated, never zero ----------
test("RDS Multi-AZ is listed not estimated with its reason and priced at nothing", () => {
  const multi = res("Database", "rds.instance", "AWS::RDS::DBInstance", { ...RDS.properties, MultiAZ: true });
  const doc = run(source([multi]), assumptions({ scenarios: [{ name: "s", operations: {} }] }));
  const sc = scen(doc, "s");
  assert.ok(sc.notEstimated.some((n) => n.logicalId === "Database" && n.driver === "instance-hours" && n.missing === "no price source in Phase 1: Multi-AZ"));
  assert.equal(sc.fixedMonthly, "0.0000000000");
});

test("CloudFront is listed not estimated, never zero", () => {
  const cf = res("Cdn", "cloudfront.distribution", "AWS::CloudFront::Distribution", {});
  const doc = run(source([cf]), assumptions({ scenarios: [{ name: "s", operations: {} }] }));
  const sc = scen(doc, "s");
  const entry = sc.notEstimated.find((n) => n.logicalId === "Cdn" && n.driver === "https-requests");
  assert.equal(entry.missing, "no price source in Phase 1 (CloudFront is priced by edge location, not regionCode)");
  assert.equal(sc.lines.filter((l) => l.logicalId === "Cdn").length, 0);
});

test("a resource type outside the coverage is listed not estimated (not in coverage)", () => {
  const odd = { logicalId: "Odd", ResourceType: "AWS::Foo::Bar", ruleKey: null, costClass: "unknown", properties: {}, parameterDeps: [] };
  const sc = scen(run(source([odd]), assumptions({ scenarios: [{ name: "s", operations: {} }] })), "s");
  assert.ok(sc.notEstimated.some((n) => n.logicalId === "Odd" && n.missing === "not in coverage"));
});

// ---------- DD-19: environment selection ----------
// Interface endpoint hours: 730 x 3 subnets (env prod) x 0.0100000000 = 21.90.
const ENDPOINT = res("Endpoint", "vpc.endpoint-interface", "AWS::EC2::VPCEndpoint", { VpcEndpointType: "Interface", ServiceName: "com.amazonaws.us-east-1.synthetic", SubnetIds: { Ref: "Subnets" } }, ["Subnets"]);
const ENV_SOURCE = source([ENDPOINT], { parameterCounts: { dev: { Subnets: 2 }, prod: { Subnets: 3 } } });

test("env-keyed parameter counts without an environment: not estimated (choose environment: dev, prod)", () => {
  const sc = scen(run(ENV_SOURCE, assumptions({ scenarios: [{ name: "s", operations: {} }] })), "s");
  assert.ok(sc.notEstimated.some((n) => n.logicalId === "Endpoint" && n.driver === "hours" && n.missing === "choose environment: dev, prod"));
});

test("environment prod selects the prod subnet count (3): 21.90 fixed", () => {
  const sc = scen(run(ENV_SOURCE, assumptions({ environment: "prod", scenarios: [{ name: "s", operations: {} }] })), "s");
  assert.equal(line(sc, "Endpoint", "hours").PricingQuantity, "2190.000");
  assert.equal(sc.fixedMonthly, "21.9000000000");
});

// ---------- FOCUS columns, list price only (FR-12) ----------
test("lines use FOCUS names and never BilledCost or EffectiveCost", () => {
  const doc = run(FIXED_SOURCE, TWO_OPS);
  const l = line(scen(doc, "low"), "Database", "instance-hours");
  for (const col of ["ServiceName", "RegionId", "SkuId", "PricingUnit", "PricingQuantity", "ListUnitPrice", "ListCost", "ChargeCategory"]) assert.ok(col in l, col);
  assert.equal(l.ChargeCategory, "Usage");
  assert.equal(l.PricingQuantity, "730.000");
  assert.equal(l.ListUnitPrice, "0.0180000000");
  assert.ok(!/BilledCost|EffectiveCost/.test(JSON.stringify(doc)));
});

test("every line cites its assumption and its price", () => {
  const l = line(scen(run(FIXED_SOURCE, TWO_OPS), "low"), "Fn", "requests");
  assert.equal(l.priceRef, "lambda.function|requests|us-east-1|x86_64");
  assert.ok(typeof l.assumptionRef === "string" && l.assumptionRef.includes("operations[A]") && l.assumptionRef.includes("operations[B]"));
});

// ---------- DD-9 source choice ----------
const S1 = { path: "a.json", status: "read" };
const S2 = { path: "b.json", status: "read" };
const SN = { path: "c.json", status: "not-read" };

test("source choice: --source wins, else the only readable source, else the closest, else ask", () => {
  assert.deepEqual(estimate.chooseSource([S1, S2], { source: "b.json" }), { ok: true, source: S2 });
  assert.deepEqual(estimate.chooseSource([S1, SN], {}), { ok: true, source: S1 });
  assert.deepEqual(estimate.chooseSource([S1, S2], { closestSource: "b.json" }), { ok: true, source: S2 });
  const ask = estimate.chooseSource([S1, S2], {});
  assert.equal(ask.ok, false);
  assert.deepEqual(ask.choices, ["a.json", "b.json"]);
  assert.equal(estimate.chooseSource([S1, S2], { source: "nope.json" }).ok, false);
  assert.equal(estimate.chooseSource([SN], {}).ok, false);
});

// ---------- skeleton (FR-12) ----------
test("the assumptions skeleton carries every needed field as {value: null, source: declared} and a note to edit it", () => {
  const sk = estimate.skeleton({ source: source([fn("Fn"), RDS, res("Q", "sqs.queue", "AWS::SQS::Queue", {})]) });
  assert.match(sk.note, /edit this file/i);
  const leaves = [];
  (function walk(v, p) {
    if (v && typeof v === "object" && "source" in v && "value" in v) leaves.push([p, v]);
    else if (v && typeof v === "object") for (const k of Object.keys(v)) walk(v[k], `${p}.${k}`);
  })({ operations: sk.operations, scenarios: sk.scenarios, baseline: sk.baseline }, "");
  assert.ok(leaves.length >= 5, `leaves: ${leaves.length}`);
  for (const [p, v] of leaves) assert.deepEqual(v, { value: null, source: "declared" }, p);
  assert.ok(sk.operations[0].perOperation.lambda.some((x) => x.logicalId === "Fn"));
  assert.ok("Q" in sk.baseline);
});
