"use strict";

// @akili-spec changes/akili-finops (T15, offline part)
//
// Seam: rules.cjs (engines, rds.aurora-cluster, the Aurora price column) -> cfn.extract / terraform.extract ->
// estimate.build -> prices.resolve over the real aws.cjs client with an injected runner. No test reaches AWS.
// Requirements: FR-9 (Aurora coverage, exactly-one), FR-10 (no default volume, list price), FR-11 (no cluster
// identifier in any output); DD-5, DD-7, DD-30.
//
// Fixtures test/fixtures/finops/prices/aurora-*.json are SYNTHETIC (P-24 pending). Expected values are hand-computed
// literals from them: instance 0.26 (standard) / 0.338 (I/O-Optimized) USD/Hrs x 730 h; storage 0.10 / 0.225 USD/GB-Mo;
// I/O 0.0000002 USD/IO; ACU 0.12 / 0.16 USD/ACU-Hr.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const LIB = path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib");
const FIX = path.join(__dirname, "fixtures", "finops", "prices");
const aws = require(path.join(LIB, "aws.cjs"));
const cfn = require(path.join(LIB, "cfn.cjs"));
const terraform = require(path.join(LIB, "terraform.cjs"));
const estimate = require(path.join(LIB, "estimate.cjs"));
const prices = require(path.join(LIB, "prices.cjs"));
const rules = require(path.join(LIB, "rules.cjs"));

const TODAY = "2026-12-01";
const REGION = "us-east-1";
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(FIX, `${name}.json`), "utf8"));
const encode = (fx) => ({ FormatVersion: fx.FormatVersion, PriceList: fx.PriceList.map((e) => JSON.stringify(e)) });
const FAMILY_FIXTURE = { "Database Instance": "aurora-instance", "Database Storage": "aurora-storage", "System Operation": "aurora-io", ServerlessV2: "aurora-acu" };

// A client answering each get-products call from the fixture for its productFamily; `calls` records every filter set.
function clientFor(override = {}) {
  const calls = [];
  const runner = (call) => {
    const a = call.args;
    const filters = JSON.parse(a[a.indexOf("--filters") + 1]);
    calls.push({ serviceCode: a[a.indexOf("--service-code") + 1], filters: filters.map((f) => [f.Field, f.Value]) });
    const family = (filters.find((f) => f.Field === "productFamily") || {}).Value;
    const name = override[family] || FAMILY_FIXTURE[family];
    if (!name) return { status: 0, stdout: JSON.stringify({ FormatVersion: "aws_v1", PriceList: [] }), stderr: "" };
    return { status: 0, stdout: JSON.stringify(encode(fixture(name))), stderr: "" };
  };
  const client = aws.createClient({ runner, bin: path.join(path.parse(process.cwd()).root, "fake-dir", "aws"), env: { PATH: "/usr/bin" }, tmpdir: "/neutral-tmp", platform: "linux" });
  return { client, calls };
}

const d = (value) => ({ value, source: "declared" });
const ctx = { paramDocs: () => [] };
const rowsOf = (resources) => {
  const out = cfn.extract({ Resources: resources }, ctx);
  assert.ok(out.resources, "template read");
  return out.resources;
};
const sourceOf = (resources) => ({ path: "t.json", kind: "cfn-json", status: "read", resources: rowsOf(resources) });
const cluster = (props = {}) => ({ Type: "AWS::RDS::DBCluster", Properties: { Engine: "aurora-postgresql", ...props } });
const instance = (props = {}) => ({ Type: "AWS::RDS::DBInstance", Properties: { DBInstanceClass: "db.r6g.large", Engine: "aurora-postgresql", DBClusterIdentifier: { Ref: "Cluster" }, ...props } });

function run(src, baseline = {}, override) {
  const { client, calls } = clientFor(override);
  const doc = estimate.build({
    source: src,
    assumptions: { schemaVersion: 1, currency: "USD", scenarios: [], operations: [], baseline, declaredPrices: [] },
    region: REGION,
    today: TODAY,
    resolvePrices: (needs) => prices.resolve({ client, profile: "synthetic-profile", needs, mode: "refresh", today: TODAY }),
  });
  return { sc: doc.scenarios[0], calls };
}
const line = (sc, id, driver) => sc.lines.find((l) => l.logicalId === id && l.driver === driver);
const missing = (sc, id, driver) => (sc.notEstimated.find((n) => n.logicalId === id && n.driver === driver) || {}).missing;
const cost = (sc, id, driver) => Number(line(sc, id, driver).ListCost);

// ---------- the red this task starts from: Aurora is not covered yet ----------

test("an Aurora PostgreSQL instance and its cluster are in coverage (was: unsupported engine / not in coverage)", () => {
  const src = sourceOf({ Cluster: cluster(), Writer: instance() });
  const { sc } = run(src, {});
  assert.notEqual(missing(sc, "Writer", "instance-hours"), "unsupported engine: aurora-postgresql");
  assert.equal(sc.notEstimated.some((n) => n.logicalId === "Cluster" && n.missing === "not in coverage"), false);
  assert.equal(src.resources.find((r) => r.logicalId === "Cluster").ruleKey, "rds.aurora-cluster");
});

// ---------- each driver priced from the synthetic Price List ----------

test("Aurora PostgreSQL instance-hours: 730 h x 0.26 = 189.80 on a standard cluster", () => {
  const { sc } = run(sourceOf({ Cluster: cluster(), Writer: instance() }), {});
  assert.equal(cost(sc, "Writer", "instance-hours"), 189.8);
  assert.equal(line(sc, "Writer", "instance-hours").PricingUnit, "Hrs");
});

test("Aurora instance in an I/O-Optimized cluster uses the I/O-Optimized instance usage type: 730 x 0.338 = 246.74", () => {
  const { sc } = run(sourceOf({ Cluster: cluster({ StorageType: "aurora-iopt1" }), Writer: instance() }), {});
  assert.equal(cost(sc, "Writer", "instance-hours"), 246.74);
});

test("an Aurora instance carries no storage line and no Multi-AZ refusal, and no missing-StorageType not-estimated", () => {
  const { sc } = run(sourceOf({ Cluster: cluster(), Writer: instance({ MultiAZ: true }) }), {});
  assert.ok(line(sc, "Writer", "instance-hours"));
  assert.equal(line(sc, "Writer", "storage-gb-month"), undefined);
  assert.equal(missing(sc, "Writer", "storage-gb-month"), undefined);
  assert.equal(missing(sc, "Writer", "instance-hours"), undefined);
});

test("cluster storage-gb-month: 100 GB x 0.10 = 10.00 standard, x 0.225 = 22.50 I/O-Optimized", () => {
  const std = run(sourceOf({ Cluster: cluster() }), { Cluster: { "storage-gb-month": d(100), "io-requests": d(1) } });
  assert.equal(cost(std.sc, "Cluster", "storage-gb-month"), 10);
  const iop = run(sourceOf({ Cluster: cluster({ StorageType: "aurora-iopt1" }) }), { Cluster: { "storage-gb-month": d(100) } });
  assert.equal(cost(iop.sc, "Cluster", "storage-gb-month"), 22.5);
});

test("cluster io-requests (Aurora Standard): 5,000,000 x 0.0000002 = 1.00", () => {
  const { sc } = run(sourceOf({ Cluster: cluster() }), { Cluster: { "storage-gb-month": d(100), "io-requests": d(5000000) } });
  assert.equal(cost(sc, "Cluster", "io-requests"), 1);
});

test("an I/O-Optimized cluster has no io-requests line, priced or not estimated", () => {
  const { sc } = run(sourceOf({ Cluster: cluster({ StorageType: "aurora-iopt1" }) }), { Cluster: { "storage-gb-month": d(100) } });
  assert.equal(line(sc, "Cluster", "io-requests"), undefined);
  assert.equal(missing(sc, "Cluster", "io-requests"), undefined);
});

test("db.serverless: no instance-hours, acu-hours instead: 1000 ACU-h x 0.12 = 120.00 (160.00 I/O-Optimized)", () => {
  const std = run(sourceOf({ Cluster: cluster({ Engine: "aurora-mysql" }), W: instance({ DBInstanceClass: "db.serverless", Engine: "aurora-mysql" }) }), { W: { "acu-hours": d(1000) } });
  assert.equal(line(std.sc, "W", "instance-hours"), undefined);
  assert.equal(missing(std.sc, "W", "instance-hours"), undefined);
  assert.equal(cost(std.sc, "W", "acu-hours"), 120);
  const iop = run(sourceOf({ Cluster: cluster({ Engine: "aurora-mysql", StorageType: "aurora-iopt1" }), W: instance({ DBInstanceClass: "db.serverless", Engine: "aurora-mysql" }) }), { W: { "acu-hours": d(1000) } });
  assert.equal(cost(iop.sc, "W", "acu-hours"), 160);
});

test("a provisioned Aurora instance has no acu-hours line", () => {
  const { sc } = run(sourceOf({ Cluster: cluster(), Writer: instance() }), {});
  assert.equal(line(sc, "Writer", "acu-hours"), undefined);
  assert.equal(missing(sc, "Writer", "acu-hours"), undefined);
});

test("ACU has one owner: the cluster prices acu-hours only when no db.serverless instance exists", () => {
  const sls = { ServerlessV2ScalingConfiguration: { MinCapacity: 0.5, MaxCapacity: 4 } };
  const withInst = run(sourceOf({ Cluster: cluster(sls), W: instance({ DBInstanceClass: "db.serverless" }) }), { Cluster: { "storage-gb-month": d(1), "acu-hours": d(10) }, W: { "acu-hours": d(1000) } });
  assert.equal(line(withInst.sc, "Cluster", "acu-hours"), undefined);
  assert.equal(missing(withInst.sc, "Cluster", "acu-hours"), undefined);
  assert.equal(cost(withInst.sc, "W", "acu-hours"), 120);
  const alone = run(sourceOf({ Cluster: cluster(sls) }), { Cluster: { "storage-gb-month": d(1), "io-requests": d(1), "acu-hours": d(1000) } });
  assert.equal(cost(alone.sc, "Cluster", "acu-hours"), 120);
  const noSls = run(sourceOf({ Cluster: cluster() }), { Cluster: { "storage-gb-month": d(1), "io-requests": d(1) } });
  assert.equal(line(noSls.sc, "Cluster", "acu-hours"), undefined);
});

// ---------- missing volume is named, never zero (FR-10) ----------

test("no declared volume: storage, io, acu are not estimated naming the driver, never a zero line", () => {
  const src = sourceOf({ Cluster: cluster({ ServerlessV2ScalingConfiguration: { MinCapacity: 1, MaxCapacity: 2 } }) });
  const { sc } = run(src, {});
  for (const dr of ["storage-gb-month", "io-requests", "acu-hours"]) {
    assert.equal(missing(sc, "Cluster", dr), `missing: ${dr}/month`);
    assert.equal(line(sc, "Cluster", dr), undefined);
  }
});

// ---------- engines ----------

test("the legacy aurora engine stays unsupported; a non-Aurora engine on an Aurora-only path is unchanged", () => {
  const { sc } = run(sourceOf({ Legacy: instance({ Engine: "aurora" }), Pg: instance({ Engine: "postgres", DBInstanceClass: "db.t3.micro", MultiAZ: false }) }), {});
  assert.equal(missing(sc, "Legacy", "instance-hours"), "unsupported engine: aurora");
});

test("an Aurora engine on a cluster that is neither aurora-postgresql nor aurora-mysql is not estimated naming it", () => {
  const { sc } = run(sourceOf({ Cluster: cluster({ Engine: "aurora" }) }), { Cluster: { "storage-gb-month": d(1), "io-requests": d(1) } });
  assert.equal(missing(sc, "Cluster", "storage-gb-month"), "unsupported engine: aurora");
});

test("instances in clusters of mixed storage types are not estimated rather than guessed", () => {
  const src = sourceOf({ A: cluster(), B: cluster({ StorageType: "aurora-iopt1" }), W: instance() });
  const { sc } = run(src, {});
  assert.match(missing(sc, "W", "instance-hours"), /^unresolved: cluster storage type/);
});

test("an Aurora instance with no cluster of its engine in the source is not estimated, never assumed Standard", () => {
  const { sc } = run(sourceOf({ W: instance() }), {});
  assert.match(missing(sc, "W", "instance-hours"), /^unresolved: cluster storage type \(no cluster/);
});

// ---------- exactly-one (DD-7) ----------

test("two storage SKUs that differ after dedupe: ambiguous price: 2 matches, never the first", () => {
  const { sc } = run(sourceOf({ Cluster: cluster() }), { Cluster: { "storage-gb-month": d(100), "io-requests": d(1) } }, { "Database Storage": "aurora-storage-ambiguous" });
  assert.equal(missing(sc, "Cluster", "storage-gb-month"), "ambiguous price: 2 matches");
  assert.equal(line(sc, "Cluster", "storage-gb-month"), undefined);
});

// ---------- the requests prepare makes (shape P-24 assumes, one place per selector) ----------

test("prepare: the distinct (serviceCode, filters) sets for a us-east-1 inventory of provisioned + serverless Aurora", () => {
  const src = sourceOf({
    PgCluster: cluster(),
    PgWriter: instance(),
    MyCluster: cluster({ Engine: "aurora-mysql", StorageType: "aurora-iopt1" }),
    MyAcu: instance({ DBInstanceClass: "db.serverless", Engine: "aurora-mysql" }),
  });
  const { calls } = run(src, {});
  const seen = [...new Set(calls.map((c) => JSON.stringify(c)))].sort();
  const byJson = (x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1);
  assert.deepEqual(seen.map((s) => JSON.parse(s)).sort(byJson), [
    { serviceCode: "AmazonRDS", filters: [["regionCode", "us-east-1"], ["productFamily", "Database Instance"], ["instanceType", "db.r6g.large"], ["databaseEngine", "Aurora PostgreSQL"]] },
    { serviceCode: "AmazonRDS", filters: [["regionCode", "us-east-1"], ["productFamily", "Database Storage"], ["databaseEngine", "Aurora MySQL"]] },
    { serviceCode: "AmazonRDS", filters: [["regionCode", "us-east-1"], ["productFamily", "Database Storage"], ["databaseEngine", "Aurora PostgreSQL"]] },
    { serviceCode: "AmazonRDS", filters: [["regionCode", "us-east-1"], ["productFamily", "ServerlessV2"], ["databaseEngine", "Aurora MySQL"]] },
    { serviceCode: "AmazonRDS", filters: [["regionCode", "us-east-1"], ["productFamily", "System Operation"], ["databaseEngine", "Aurora PostgreSQL"]] },
  ].sort(byJson));
});

// ---------- FR-11: no cluster identifier leaves the inventory ----------

test("a physical-looking DBClusterIdentifier on an instance or cluster is never in the inventory rows", () => {
  const phys = "prod-aurora-orders-cluster-7";
  const rows = rowsOf({
    Cluster: cluster({ DBClusterIdentifier: phys, MasterUsername: "orders_admin", DatabaseName: "ordersdb" }),
    Writer: instance({ DBClusterIdentifier: phys, DBInstanceIdentifier: "prod-writer-1" }),
  });
  const text = JSON.stringify(rows);
  for (const secret of [phys, "orders_admin", "ordersdb", "prod-writer-1"]) assert.equal(text.includes(secret), false, secret);
  assert.deepEqual(Object.keys(rows.find((r) => r.logicalId === "Cluster").properties), ["Engine"]);
});

test("Terraform: aws_rds_cluster is rds.aurora-cluster and keeps only engine, storage_type and the serverless block", () => {
  const out = terraform.extract({
    format_version: "1.0",
    values: { root_module: { resources: [{ address: "aws_rds_cluster.main", type: "aws_rds_cluster", mode: "managed", values: { engine: "aurora-mysql", storage_type: "aurora-iopt1", cluster_identifier: "prod-secret-id", serverlessv2_scaling_configuration: [{ min_capacity: 1, max_capacity: 8 }] } }] } },
  });
  const row = out.resources[0];
  assert.equal(row.ruleKey, "rds.aurora-cluster");
  assert.equal(row.costClass, "variable");
  assert.deepEqual(Object.keys(row.properties).sort(), ["engine", "serverlessv2_scaling_configuration", "storage_type"]);
  assert.equal(JSON.stringify(row).includes("prod-secret-id"), false);
});

test("rules: rds.aurora-cluster covers the CFN and TF types and its drivers carry the pending-P-24 marker", () => {
  const rule = rules.RULES.find((r) => r.ruleKey === "rds.aurora-cluster");
  assert.deepEqual(rule.cfn, ["AWS::RDS::DBCluster"]);
  assert.deepEqual(rule.tf, ["aws_rds_cluster"]);
  assert.deepEqual(Object.keys(rule.price.drivers).sort(), ["acu-hours", "io-requests", "storage-gb-month"]);
  const src = fs.readFileSync(path.join(LIB, "rules.cjs"), "utf8");
  assert.match(src, /P-24 pending: synthetic until the JC-approved calls/);
});
