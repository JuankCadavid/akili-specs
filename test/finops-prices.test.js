"use strict";

// @akili-spec changes/akili-finops (T4, offline part)
//
// Seam: lib/prices.cjs (cache policy, filters as one JSON argv element, double JSON.parse, dedupe, exactly-one
// selection, tiers, Bedrock scopes and naming families, age warning, declared prices) over the rules.cjs price
// column, driven through the real lib/aws.cjs client with an injected runner (DD-1). No test reaches AWS.
// Requirements: FR-9, FR-10 (list price, tiers as published), NFR-3; DD-7, DD-8, DD-21.
//
// Fixtures under test/fixtures/finops/prices/ are literal and PROVISIONAL (each carries `_provenance`): the
// selectors are P-21 pending until the T4 first-step get-products responses reconcile them. A fixture stores its
// PriceList elements decoded; encode() turns each into a JSON string, as the Price List API returns them.
// Expected values below are typed-in literals, never taken from a selector's own output.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const LIB = path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib");
const FIX = path.join(__dirname, "fixtures", "finops", "prices");
const aws = require(path.join(LIB, "aws.cjs"));
const prices = require(path.join(LIB, "prices.cjs"));
const rules = require(path.join(LIB, "rules.cjs"));

const TODAY = "2026-12-01";
const PROFILE = "synthetic-profile";
const FAKE_BIN = path.join(path.parse(process.cwd()).root, "fake-dir", "aws");

const fixture = (name) => JSON.parse(fs.readFileSync(path.join(FIX, `${name}.json`), "utf8"));
const encode = (fx) => ({ FormatVersion: fx.FormatVersion, PriceList: fx.PriceList.map((e) => JSON.stringify(e)) });

// A client over a recording runner. `serve(filters, argv)` returns the fixture (or a failure object) per call.
function clientServing(serve) {
  const calls = [];
  const runner = (call) => {
    calls.push(call.args);
    const filters = JSON.parse(call.args[call.args.indexOf("--filters") + 1]);
    const out = serve(filters, call.args);
    if (out && out.stderr !== undefined) return { status: 254, stdout: "", stderr: out.stderr };
    return { status: 0, stdout: JSON.stringify(encode(out)), stderr: "" };
  };
  const client = aws.createClient({ runner, bin: FAKE_BIN, env: { PATH: "/usr/bin" }, tmpdir: "/neutral-tmp", platform: "linux" });
  return { client, calls };
}
const always = (name) => clientServing(() => fixture(name));

const NAT = { ruleKey: "vpc.nat-gateway", driver: "hours", region: "us-east-1" };
const SQS = { ruleKey: "sqs.queue", driver: "requests", region: "us-east-1" };
const RDS = { ruleKey: "rds.instance", driver: "instance-hours", region: "us-east-1", attrs: { instanceClass: "db.t3.micro", engine: "postgres" } };
const bedrock = (priceListModel, modelId, driver = "input-tokens", scope) => ({
  ruleKey: "bedrock.tokens",
  driver,
  region: "us-east-1",
  attrs: { priceListModel, modelId, scope },
});

function one(client, need, extra = {}) {
  const r = prices.resolve({ client, profile: PROFILE, needs: [need], today: TODAY, mode: "refresh", ...extra });
  assert.equal(r.entries.length, 1);
  return r.entries[0];
}
const priceOf = (entry) => entry.record.tiers[0].ListUnitPrice;

// ---------- exactly-one, dedupe (DD-7) ----------

test("zero matches: not estimated (no price match)", () => {
  const { client } = always("none");
  const e = one(client, SQS);
  assert.equal(e.status, "not-estimated");
  assert.equal(e.line, "not estimated (no price match)");
});

test("one match: a price record with the design section 5 fields", () => {
  const { client } = always("one-sqs");
  const e = one(client, SQS);
  assert.equal(e.status, "priced");
  assert.equal(e.origin, "fetched");
  assert.deepEqual(e.record, {
    priceKey: "sqs.queue|requests|us-east-1|standard",
    ruleKey: "sqs.queue",
    driver: "requests",
    ServiceName: "AWSQueueService",
    SkuId: "SYNTHSQS01",
    duplicateSkus: 1,
    usageType: "USE1-Requests-Tier1",
    PricingUnit: "Requests",
    tiers: [{ beginRange: "0.000", endRange: "Inf", ListUnitPrice: "0.0000004000" }],
    RegionId: "us-east-1",
    filters: [{ Type: "TERM_MATCH", Field: "regionCode", Value: "us-east-1" }],
    fetchedAt: "2026-12-01",
    publicationDate: "2026-11-27T00:38:42Z",
  });
});

test("two distinct SKUs on one usage type: not estimated (ambiguous price: 2 matches)", () => {
  const { client } = always("two-distinct-sqs");
  assert.equal(one(client, SQS).line, "not estimated (ambiguous price: 2 matches)");
});

test("ten identical NAT SKUs collapse to one price", () => {
  const { client } = always("nat-hours");
  const e = one(client, NAT);
  assert.equal(e.status, "priced");
  assert.equal(priceOf(e), "0.0450000000");
});

test("the deduped NAT record keeps the lowest SkuId, not the first listed", () => {
  const { client } = always("nat-hours");
  assert.equal(one(client, NAT).record.SkuId, "SYNTHNAT01");
});

test("the deduped NAT record counts the SKUs it collapsed", () => {
  const { client } = always("nat-hours");
  assert.equal(one(client, NAT).record.duplicateSkus, 10);
});

test("NAT hours select USE1-RegionalNatGateway-Hours, not the single-SKU usage types", () => {
  const { client } = always("nat-hours");
  assert.equal(one(client, NAT).record.usageType, "USE1-RegionalNatGateway-Hours");
});

test("RDS: the InstanceUsage SKU wins over the UnusedBox SKU listed first", () => {
  const { client } = always("rds-t3-micro");
  const e = one(client, RDS);
  assert.equal(e.record.usageType, "InstanceUsage:db.t3.micro");
  assert.equal(e.record.SkuId, "SYNTHRDS02");
  assert.equal(priceOf(e), "0.0180000000");
});

test("RDS filters carry class, engine and deployment option", () => {
  const { client, calls } = always("rds-t3-micro");
  one(client, RDS);
  const filters = JSON.parse(calls[0][calls[0].indexOf("--filters") + 1]);
  assert.deepEqual(
    filters.map((f) => [f.Field, f.Value]),
    [["regionCode", "us-east-1"], ["instanceType", "db.t3.micro"], ["databaseEngine", "PostgreSQL"], ["deploymentOption", "Single-AZ"]],
  );
});

test("tiers are sorted by beginRange", () => {
  const { client } = always("lambda-duration-tiers");
  const e = one(client, { ruleKey: "lambda.function", driver: "duration-gb-seconds", region: "us-east-1" });
  assert.deepEqual(
    e.record.tiers.map((t) => t.beginRange),
    ["0.000", "6000000000.000", "15000000000.000"],
  );
});

// ---------- argv ----------

test("get-products is called with the filters as ONE JSON argv element, explicit profile, us-east-1", () => {
  const { client, calls } = always("one-sqs");
  one(client, SQS);
  assert.equal(calls.length, 1);
  const argv = calls[0];
  assert.deepEqual(argv.slice(0, 2), ["pricing", "get-products"]);
  assert.equal(argv[argv.indexOf("--service-code") + 1], "AWSQueueService");
  assert.equal(argv[argv.indexOf("--filters") + 1], '[{"Type":"TERM_MATCH","Field":"regionCode","Value":"us-east-1"}]');
  assert.equal(argv[argv.indexOf("--profile") + 1], PROFILE);
  assert.equal(argv[argv.indexOf("--region") + 1], "us-east-1");
});

// ---------- Bedrock (DD-8, P-6, P-16) ----------

const SONNET46 = "Claude Sonnet 4.6";
const SONNET55 = "Claude Sonnet 5.5";
const bedrockServe = () =>
  clientServing((filters) => {
    const model = filters.find((f) => f.Field === "model").Value;
    const type = filters.find((f) => f.Field === "inferenceType").Value;
    const dir = type === "Input tokens" ? "input" : "output";
    return fixture(`bedrock-${model === SONNET46 ? "sonnet-4-6" : "sonnet-5-5"}-${dir}`);
  });

test("Sonnet 4.6: a global. model id reads the Global SKU (3.00)", () => {
  const e = one(bedrockServe().client, bedrock(SONNET46, "global.anthropic.claude-sonnet-4-6"));
  assert.equal(priceOf(e), "3.0000000000");
});

test("Sonnet 4.6: a us. model id reads the regional SKU (3.30), not the Global SKU", () => {
  const e = one(bedrockServe().client, bedrock(SONNET46, "us.anthropic.claude-sonnet-4-6"));
  assert.equal(priceOf(e), "3.3000000000");
});

test("Sonnet 4.6: eu. and apac. read the regional SKU", () => {
  const { client } = bedrockServe();
  assert.equal(priceOf(one(client, bedrock(SONNET46, "eu.anthropic.claude-sonnet-4-6"))), "3.3000000000");
  assert.equal(priceOf(one(client, bedrock(SONNET46, "apac.anthropic.claude-sonnet-4-6"))), "3.3000000000");
});

test("Sonnet 4.6: a model id with no prefix reads the regional SKU", () => {
  const e = one(bedrockServe().client, bedrock(SONNET46, "anthropic.claude-sonnet-4-6"));
  assert.equal(priceOf(e), "3.3000000000");
});

test("Sonnet 4.6 input record names the family-A usage type", () => {
  const e = one(bedrockServe().client, bedrock(SONNET46, "us.anthropic.claude-sonnet-4-6"));
  assert.equal(e.record.usageType, "USE1-MP:USE1_InputTokenCount-Units");
});

test("Sonnet 4.6 output: global and regional read their own SKU", () => {
  const { client } = bedrockServe();
  assert.equal(priceOf(one(client, bedrock(SONNET46, "global.anthropic.claude-sonnet-4-6", "output-tokens"))), "15.0000000000");
  assert.equal(priceOf(one(client, bedrock(SONNET46, "us.anthropic.claude-sonnet-4-6", "output-tokens"))), "16.5000000000");
});

test("Sonnet 5.5 (family B): global 2.00 and regional 2.20", () => {
  const { client } = bedrockServe();
  const g = one(client, bedrock(SONNET55, "global.anthropic.claude-sonnet-5-5"));
  const r = one(client, bedrock(SONNET55, "us.anthropic.claude-sonnet-5-5"));
  assert.equal(priceOf(g), "2.0000000000");
  assert.equal(priceOf(r), "2.2000000000");
  assert.equal(g.record.usageType, "USE1-MP:USE1_input_tokens_global_standard-Units");
  assert.equal(r.record.usageType, "USE1-MP:USE1_input_tokens_standard-Units");
});

test("Sonnet 5.5 output (family B)", () => {
  const e = one(bedrockServe().client, bedrock(SONNET55, "us.anthropic.claude-sonnet-5-5", "output-tokens"));
  assert.equal(priceOf(e), "11.0000000000");
});

test("Bedrock filters follow DD-8: service code, region, model, feature, inferenceType", () => {
  const { client, calls } = bedrockServe();
  one(client, bedrock(SONNET46, "us.anthropic.claude-sonnet-4-6"));
  const argv = calls[0];
  assert.equal(argv[argv.indexOf("--service-code") + 1], "AmazonBedrockFoundationModels");
  assert.deepEqual(
    JSON.parse(argv[argv.indexOf("--filters") + 1]).map((f) => [f.Field, f.Value]),
    [["regionCode", "us-east-1"], ["model", "Claude Sonnet 4.6"], ["feature", "On-demand Inference"], ["inferenceType", "Input tokens"]],
  );
});

test("jp. prefix with no declared scope: not estimated (unknown inference prefix), no pricing call", () => {
  const { client, calls } = bedrockServe();
  const e = one(client, bedrock(SONNET46, "jp.anthropic.claude-sonnet-4-6"));
  assert.equal(e.line, "not estimated (unknown inference prefix)");
  assert.equal(calls.length, 0);
});

test("jp. prefix with a declared scope is priced", () => {
  const e = one(bedrockServe().client, bedrock(SONNET46, "jp.anthropic.claude-sonnet-4-6", "input-tokens", "global"));
  assert.equal(priceOf(e), "3.0000000000");
});

test("the run states the scope derivation", () => {
  const { client } = bedrockServe();
  const r = prices.resolve({ client, profile: PROFILE, needs: [bedrock(SONNET46, "us.anthropic.claude-sonnet-4-6")], today: TODAY, mode: "refresh" });
  assert.deepEqual(r.notes, ["Claude Sonnet 4.6: scope regional: prefix us. is billed at the source Region's rate (P-16)"]);
});

test("usage types in neither naming family: not estimated (unrecognized usage type)", () => {
  const { client } = always("bedrock-unrecognized");
  assert.equal(one(client, bedrock("Claude Future 9", "us.anthropic.claude-future-9")).line, "not estimated (unrecognized usage type)");
});

test("prompt-cache usage types never price a token line", () => {
  const { client } = always("bedrock-cache-only");
  assert.equal(one(client, bedrock(SONNET46, "us.anthropic.claude-sonnet-4-6")).line, "not estimated (no price match)");
});

const DECLARED = {
  priceListModel: "Claude Future 9",
  driver: "input-tokens",
  unit: "1M tokens",
  price: { value: "4.0000000000", source: "declared" },
  reference: { url: "https://example.com/pricing", date: "2026-11-30" },
};

test("model not in the Price List, declared with a reference: labelled declared", () => {
  const { client } = always("none");
  const e = one(client, bedrock("Claude Future 9", "us.anthropic.claude-future-9"), { declaredPrices: [DECLARED] });
  assert.equal(e.origin, "declared");
  assert.equal(e.record.source, "declared");
  assert.equal(priceOf(e), "4.0000000000");
  assert.deepEqual(e.record.reference, { url: "https://example.com/pricing", date: "2026-11-30" });
});

test("model not in the Price List, nothing declared: not estimated (no price source)", () => {
  const { client } = always("none");
  assert.equal(one(client, bedrock("Claude Future 9", "us.anthropic.claude-future-9")).line, "not estimated (no price source)");
});

test("a declared price without a reference is not a source", () => {
  const { client } = always("none");
  const bad = { ...DECLARED, reference: { url: "", date: "2026-11-30" } };
  assert.equal(one(client, bedrock("Claude Future 9", "us.anthropic.claude-future-9"), { declaredPrices: [bad] }).line, "not estimated (no price source)");
});

test("a declared price is not used when the Price List has the model", () => {
  const { client } = bedrockServe();
  const d = { ...DECLARED, priceListModel: SONNET46 };
  const e = one(client, bedrock(SONNET46, "us.anthropic.claude-sonnet-4-6"), { declaredPrices: [d] });
  assert.equal(e.origin, "fetched");
});

// ---------- cache policy (DD-21) and age (FR-9) ----------

const cache31 = () => fixture("cache-31-days");
const cache30 = () => fixture("cache-30-days");

test("default mode with a cache is cached: no pricing call", () => {
  const { client, calls } = always("nat-hours");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), today: TODAY });
  assert.equal(r.mode, "cached");
  assert.equal(calls.length, 0);
  assert.equal(r.entries[0].origin, "cached");
});

test("default mode without a cache is refresh", () => {
  const { client, calls } = always("nat-hours");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], today: TODAY });
  assert.equal(r.mode, "refresh");
  assert.equal(calls.length, 1);
});

test("--prices cached makes no pricing call", () => {
  const { client, calls } = always("nat-hours");
  prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), mode: "cached", today: TODAY });
  assert.equal(calls.length, 0);
});

test("--prices cached: a key missing from the cache is not estimated with the refresh hint", () => {
  const { client } = always("nat-hours");
  const e = one(client, SQS, { cache: cache30(), mode: "cached" });
  assert.equal(e.line, "not estimated (no cached price — re-run with --prices refresh)");
});

test("--prices refresh with a cache fetches and returns the file to write", () => {
  const { client, calls } = always("nat-hours");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache31(), mode: "refresh", today: TODAY });
  assert.equal(calls.length, 1);
  assert.equal(r.file.schemaVersion, 1);
  assert.equal(r.file.generatedAt, TODAY);
  assert.equal(r.file.prices[0].fetchedAt, TODAY);
});

test("cached mode never returns a file to write", () => {
  const { client } = always("nat-hours");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), mode: "cached", today: TODAY });
  assert.equal(r.file, null);
});

test("pricing denied with a cache: cached prices used, and the result says so", () => {
  const { client } = clientServing(() => ({ stderr: "An error occurred (AccessDeniedException) when calling the GetProducts operation: User is not authorized" }));
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), mode: "refresh", today: TODAY });
  assert.equal(r.entries[0].origin, "cached");
  assert.deepEqual(r.notes, ["pricing unavailable (denied (pricing:GetProducts)): cached prices used"]);
});

test("pricing denied without a cache: not estimated, named", () => {
  const { client } = clientServing(() => ({ stderr: "An error occurred (AccessDeniedException) when calling the GetProducts operation: User is not authorized" }));
  const e = one(client, NAT);
  assert.equal(e.line, "not estimated (price list unavailable (denied (pricing:GetProducts)))");
});

test("AWS CLI missing with a cache: cached prices used, and the result says so", () => {
  const client = aws.createClient({ runner: () => assert.fail("no runner call"), bin: null, env: { PATH: "/usr/bin" }, tmpdir: "/neutral-tmp", platform: "linux" });
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), mode: "refresh", today: TODAY });
  assert.equal(r.entries[0].origin, "cached");
  assert.deepEqual(r.notes, ["pricing unavailable (no-cli): cached prices used"]);
});

test("a 31-day-old cache warns with both dates", () => {
  const { client } = always("nat-hours");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache31(), today: TODAY });
  assert.deepEqual(r.warnings, ["prices fetched 2026-10-31 are more than 30 days before today 2026-12-01 — re-run with --prices refresh"]);
});

test("a 30-day-old cache does not warn", () => {
  const { client } = always("nat-hours");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), today: TODAY });
  assert.deepEqual(r.warnings, []);
});

test("every run reports the price fetch date", () => {
  const { client } = always("nat-hours");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), today: TODAY });
  assert.equal(r.fetchedAt, "2026-11-01");
});

test("a fresh fetch does not warn", () => {
  const { client } = always("nat-hours");
  assert.deepEqual(prices.resolve({ client, profile: PROFILE, needs: [NAT], today: TODAY }).warnings, []);
});

test("determinism: the same inputs resolve to the same result", () => {
  const needs = [NAT, SQS, RDS];
  const serve = (filters) => (filters.some((f) => f.Value === "NAT Gateway") ? fixture("nat-hours") : filters.some((f) => f.Field === "instanceType") ? fixture("rds-t3-micro") : fixture("one-sqs"));
  const run = () => JSON.stringify(prices.resolve({ client: clientServing(serve).client, profile: PROFILE, needs, today: TODAY }).file);
  assert.equal(run(), run());
});

test("the cache file keeps priced entries sorted by priceKey", () => {
  const serve = (filters) => (filters.some((f) => f.Value === "NAT Gateway") ? fixture("nat-hours") : fixture("one-sqs"));
  const r = prices.resolve({ client: clientServing(serve).client, profile: PROFILE, needs: [SQS, NAT], today: TODAY });
  assert.deepEqual(
    r.file.prices.map((p) => p.priceKey),
    ["sqs.queue|requests|us-east-1|standard", "vpc.nat-gateway|hours|us-east-1"].sort(),
  );
});

test("one fetch per distinct priceKey", () => {
  const { client, calls } = always("nat-hours");
  prices.resolve({ client, profile: PROFILE, needs: [NAT, NAT], today: TODAY });
  assert.equal(calls.length, 1);
});

// ---------- rules.cjs price column ----------

test("every FR-9 coverage ruleKey has price drivers with a service code; unpriced rules keep null", () => {
  const covered = [
    "lambda.function", "apigw.http", "apigw.rest", "rds.instance", "s3.bucket", "cloudfront.distribution", "cognito.userpool",
    "secretsmanager.secret", "dynamodb.table", "sqs.queue", "vpc.nat-gateway", "vpc.endpoint-interface", "bedrock.tokens",
  ];
  for (const key of covered) {
    const rule = rules.RULES.find((r) => r.ruleKey === key);
    const specs = Object.values(rule.price.drivers);
    assert.ok(specs.length >= 1, key);
    for (const spec of specs) assert.equal(typeof spec.serviceCode, "string", key);
  }
  for (const rule of rules.RULES.filter((r) => !covered.includes(r.ruleKey))) assert.equal(rule.price, null, rule.ruleKey);
});

test("cited service codes: SQS under AWSQueueService, NAT under AmazonEC2, RDS under AmazonRDS, Bedrock under AmazonBedrockFoundationModels", () => {
  assert.equal(rules.priceSpec("sqs.queue", "requests").serviceCode, "AWSQueueService");
  assert.equal(rules.priceSpec("vpc.nat-gateway", "hours").serviceCode, "AmazonEC2");
  assert.equal(rules.priceSpec("rds.instance", "instance-hours").serviceCode, "AmazonRDS");
  assert.equal(rules.priceSpec("bedrock.tokens", "input-tokens").serviceCode, "AmazonBedrockFoundationModels");
});

test("an unsupported RDS engine is not estimated, naming the engine", () => {
  const { client, calls } = always("rds-t3-micro");
  const e = one(client, { ...RDS, attrs: { instanceClass: "db.t3.micro", engine: "oracle-ee" } });
  assert.equal(e.line, "not estimated (unsupported engine: oracle-ee)");
  assert.equal(calls.length, 0);
});

test("an invalid --prices mode is refused", () => {
  const { client } = always("none");
  assert.throws(() => prices.resolve({ client, profile: PROFILE, needs: [SQS], today: TODAY, mode: "sometimes" }), /--prices takes cached or refresh/);
});
