"use strict";

// @akili-spec changes/akili-finops (T4, offline part)
//
// Seam: lib/prices.cjs (cache policy, filters as one JSON argv element, double JSON.parse, dedupe, exactly-one
// selection, tiers, Bedrock scopes and naming families, age warning, declared prices) over the rules.cjs price
// column, driven through the real lib/aws.cjs client with an injected runner (DD-1). No test reaches AWS.
// Requirements: FR-9, FR-10 (list price, tiers as published), NFR-3; DD-7, DD-8, DD-21.
//
// Fixtures under test/fixtures/finops/prices/ are trimmed literals of the 2026-12-01 get-products responses
// (P-21 verified; each carries `_provenance` naming its call number, or "synthetic — <why>"). A fixture stores its
// PriceList elements decoded; encode() turns each into a JSON string, as the Price List API returns them.
// Expected values below are typed-in literals copied from those files, never taken from a selector's own output.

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
const need = (ruleKey, driver, attrs) => ({ ruleKey, driver, region: "us-east-1", attrs });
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
  const { client } = always("sqs");
  const e = one(client, SQS);
  assert.equal(e.status, "priced");
  assert.equal(e.origin, "fetched");
  assert.deepEqual(e.record, {
    priceKey: "sqs.queue|requests|us-east-1|standard",
    ruleKey: "sqs.queue",
    driver: "requests",
    ServiceName: "AWSQueueService",
    SkuId: "8RN6B8U4MERHRXP3",
    duplicateSkus: 1,
    usageType: "Requests-RBP",
    PricingUnit: "Requests",
    tiers: [
      { beginRange: "0.000", endRange: "100000000000.000", ListUnitPrice: "0.0000004000" },
      { beginRange: "100000000000.000", endRange: "200000000000.000", ListUnitPrice: "0.0000003000" },
      { beginRange: "200000000000.000", endRange: "Inf", ListUnitPrice: "0.0000002400" },
    ],
    RegionId: "us-east-1",
    filters: [{ Type: "TERM_MATCH", Field: "regionCode", Value: "us-east-1" }],
    fetchedAt: "2026-12-01",
    publicationDate: "2026-11-25T15:01:23Z",
  });
});

test("two distinct SKUs on one usage type: not estimated (ambiguous price: 2 matches)", () => {
  const { client } = always("two-distinct-sqs");
  assert.equal(one(client, SQS).line, "not estimated (ambiguous price: 2 matches)");
});

// DD-7 dedupe runs on the 10 real USE1-RegionalNatGateway-Hours SKUs of call 12 (Transit Gateway / Cloud WAN operations, identical
// usage type, unit and price). The NAT rule no longer selects that usage type, so the prepared spec is pointed at it here.
function dedupeNat(reverse = false) {
  const prepared = prices.prepare(NAT);
  prepared.usage = /^USE1-RegionalNatGateway-Hours$/;
  const list = encode(fixture("nat-hours")).PriceList;
  return prices.select(prepared, reverse ? list.slice().reverse() : list, TODAY);
}

test("dedupe: ten identical SKUs collapse to one price", () => {
  const out = dedupeNat();
  assert.ok(out.record, JSON.stringify(out));
  assert.equal(out.record.tiers.length, 1);
  assert.equal(out.record.tiers[0].ListUnitPrice, "0.0450000000");
});

test("dedupe: the record keeps the lowest SkuId, not the first listed", () => {
  assert.equal(dedupeNat(true).record.SkuId, "8N9XU5B545ZWESS9");
});

test("dedupe: duplicateSkus counts every merged SKU (10)", () => {
  assert.equal(dedupeNat().record.duplicateSkus, 10);
});

test("NAT hours select the standard NatGateway-Hours SKU (operation NatGateway), one SKU", () => {
  const e = one(always("nat-gateway").client, NAT);
  assert.equal(e.status, "priced");
  assert.equal(e.record.usageType, "NatGateway-Hours");
  assert.equal(e.record.SkuId, "M2YSHUBETB3JX4M4");
  assert.equal(e.record.duplicateSkus, 1);
  assert.equal(priceOf(e), "0.0450000000");
});

test("NAT data processed selects NatGateway-Bytes; NatGateway-Prvd-* and the Regional* SKUs are never selected", () => {
  const { client } = always("nat-gateway");
  const bytes = one(client, { ...NAT, driver: "data-processed-gb" });
  assert.equal(bytes.record.usageType, "NatGateway-Bytes");
  assert.equal(bytes.record.SkuId, "59S5R83GFPUAGVR5");
  assert.equal(priceOf(bytes), "0.0450000000");
  assert.equal(one(client, NAT).record.usageType, "NatGateway-Hours");
});

test("RDS: the InstanceUsage SKU wins over the UnusedBox SKU listed first", () => {
  const { client } = always("rds-t3-micro");
  const e = one(client, RDS);
  assert.equal(e.record.usageType, "InstanceUsage:db.t3.micro");
  assert.equal(e.record.SkuId, "TGN7QDJF2AGFU9XA");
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

test("tiers are sorted by beginRange (Lambda duration, x86_64: published out of order)", () => {
  const e = one(always("lambda").client, need("lambda.function", "duration-gb-seconds"));
  assert.deepEqual(
    e.record.tiers.map((t) => [t.beginRange, t.ListUnitPrice]),
    [["0.000", "0.0000166667"], ["6000000000.000", "0.0000150000"], ["15000000000.000", "0.0000133334"]],
  );
});

// ---------- argv ----------

test("get-products is called with the filters as ONE JSON argv element, explicit profile, us-east-1", () => {
  const { client, calls } = always("sqs");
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
  const { client, calls } = always("nat-gateway");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), today: TODAY });
  assert.equal(r.mode, "cached");
  assert.equal(calls.length, 0);
  assert.equal(r.entries[0].origin, "cached");
});

test("default mode without a cache is refresh", () => {
  const { client, calls } = always("nat-gateway");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], today: TODAY });
  assert.equal(r.mode, "refresh");
  assert.equal(calls.length, 1);
});

test("--prices cached makes no pricing call", () => {
  const { client, calls } = always("nat-gateway");
  prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), mode: "cached", today: TODAY });
  assert.equal(calls.length, 0);
});

test("--prices cached: a key missing from the cache is not estimated with the refresh hint", () => {
  const { client } = always("nat-gateway");
  const e = one(client, SQS, { cache: cache30(), mode: "cached" });
  assert.equal(e.line, "not estimated (no cached price — re-run with --prices refresh)");
});

test("--prices refresh with a cache fetches and returns the file to write", () => {
  const { client, calls } = always("nat-gateway");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache31(), mode: "refresh", today: TODAY });
  assert.equal(calls.length, 1);
  assert.equal(r.file.schemaVersion, 1);
  assert.equal(r.file.generatedAt, TODAY);
  assert.equal(r.file.prices[0].fetchedAt, TODAY);
});

test("cached mode never returns a file to write", () => {
  const { client } = always("nat-gateway");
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
  const { client } = always("nat-gateway");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache31(), today: TODAY });
  assert.deepEqual(r.warnings, ["prices fetched 2026-10-31 are more than 30 days before today 2026-12-01 — re-run with --prices refresh"]);
});

test("a 30-day-old cache does not warn", () => {
  const { client } = always("nat-gateway");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), today: TODAY });
  assert.deepEqual(r.warnings, []);
});

test("every run reports the price fetch date", () => {
  const { client } = always("nat-gateway");
  const r = prices.resolve({ client, profile: PROFILE, needs: [NAT], cache: cache30(), today: TODAY });
  assert.equal(r.fetchedAt, "2026-11-01");
});

test("a fresh fetch does not warn", () => {
  const { client } = always("nat-gateway");
  assert.deepEqual(prices.resolve({ client, profile: PROFILE, needs: [NAT], today: TODAY }).warnings, []);
});

test("determinism: the same inputs resolve to the same result", () => {
  const needs = [NAT, SQS, RDS];
  const serve = (filters) => (filters.some((f) => f.Value === "NAT Gateway") ? fixture("nat-gateway") : filters.some((f) => f.Field === "instanceType") ? fixture("rds-t3-micro") : fixture("sqs"));
  const run = () => JSON.stringify(prices.resolve({ client: clientServing(serve).client, profile: PROFILE, needs, today: TODAY }).file);
  assert.equal(run(), run());
});

test("the cache file keeps priced entries sorted by priceKey", () => {
  const serve = (filters) => (filters.some((f) => f.Value === "NAT Gateway") ? fixture("nat-gateway") : fixture("sqs"));
  const r = prices.resolve({ client: clientServing(serve).client, profile: PROFILE, needs: [SQS, NAT], today: TODAY });
  assert.deepEqual(
    r.file.prices.map((p) => p.priceKey),
    ["sqs.queue|requests|us-east-1|standard", "vpc.nat-gateway|hours|us-east-1"].sort(),
  );
});

test("one fetch per distinct priceKey", () => {
  const { client, calls } = always("nat-gateway");
  prices.resolve({ client, profile: PROFILE, needs: [NAT, NAT], today: TODAY });
  assert.equal(calls.length, 1);
});

// ---------- P-21 selectors, one block per service (real fixtures, negative cases included) ----------

const priceFor = (fix, n) => one(always(fix).client, n);
const tiersOf = (e) => e.record.tiers.map((t) => [t.beginRange, t.endRange, t.ListUnitPrice]);

test("apigw.http selects USE1-ApiGatewayHttpRequest (not the REST request SKU)", () => {
  const e = priceFor("apigw", need("apigw.http", "requests"));
  assert.equal(e.record.usageType, "USE1-ApiGatewayHttpRequest");
  assert.equal(e.record.SkuId, "FC2TWT2UEPTBKVBX");
  assert.deepEqual(tiersOf(e), [["0.000", "300000000.000", "0.0000010000"], ["300000000.000", "Inf", "0.0000009000"]]);
});

test("apigw.rest selects USE1-ApiGatewayRequest (not the HTTP request SKU)", () => {
  const e = priceFor("apigw", need("apigw.rest", "requests"));
  assert.equal(e.record.usageType, "USE1-ApiGatewayRequest");
  assert.equal(e.record.tiers[0].ListUnitPrice, "0.0000035000");
});

test("secretsmanager: secrets 0.40 and API requests under USE1-AWSSecretsManagerAPIRequest (no dash)", () => {
  const { client } = always("secretsmanager");
  const secrets = one(client, need("secretsmanager.secret", "secret-months"));
  const api = one(client, need("secretsmanager.secret", "api-calls"));
  assert.equal(secrets.record.usageType, "USE1-AWSSecretsManager-Secrets");
  assert.equal(priceOf(secrets), "0.4000000000");
  assert.equal(api.record.usageType, "USE1-AWSSecretsManagerAPIRequest");
  assert.equal(priceOf(api), "0.0000050000");
});

test("sqs: a standard queue reads Requests-RBP, a FIFO queue reads Requests-FIFO-RBP, Requests-Fair-RBP is never read", () => {
  const { client } = always("sqs");
  const std = one(client, need("sqs.queue", "requests"));
  const noFifo = one(client, need("sqs.queue", "requests", { FifoQueue: false }));
  const fifo = one(client, need("sqs.queue", "requests", { FifoQueue: true }));
  assert.equal(std.record.usageType, "Requests-RBP");
  assert.equal(noFifo.record.usageType, "Requests-RBP");
  assert.equal(fifo.record.usageType, "Requests-FIFO-RBP");
  assert.equal(fifo.record.SkuId, "624ZQ7K46KHFAD9Y");
  assert.deepEqual(tiersOf(fifo), [["0.000", "100000000000.000", "0.0000005000"], ["100000000000.000", "200000000000.000", "0.0000004000"], ["200000000000.000", "Inf", "0.0000003500"]]);
  assert.notEqual(std.record.usageType, "Requests-Fair-RBP");
});

test("sqs: a FifoQueue that is not a boolean is not estimated, no pricing call", () => {
  const { client, calls } = always("sqs");
  const e = one(client, need("sqs.queue", "requests", { FifoQueue: "yes" }));
  assert.equal(e.line, "not estimated (unsupported FifoQueue value)");
  assert.equal(calls.length, 0);
});

test("cognito: LITE, ESSENTIALS and PLUS read their own tier SKU; the legacy CognitoUserPoolsMAU is never read", () => {
  const { client } = always("cognito");
  const lite = one(client, need("cognito.userpool", "mau", { UserPoolTier: "LITE" }));
  const ess = one(client, need("cognito.userpool", "mau", { UserPoolTier: "ESSENTIALS" }));
  const plus = one(client, need("cognito.userpool", "mau", { UserPoolTier: "PLUS" }));
  assert.equal(lite.record.usageType, "USE1-CognitoLiteMAU");
  assert.equal(lite.record.tiers.length, 4);
  assert.equal(lite.record.tiers[0].ListUnitPrice, "0.0055000000");
  assert.equal(ess.record.usageType, "USE1-CognitoEssentialsMAU");
  assert.equal(priceOf(ess), "0.0150000000");
  assert.equal(plus.record.usageType, "USE1-CognitoPlusMAU");
  assert.equal(priceOf(plus), "0.0200000000");
  for (const e of [lite, ess, plus]) assert.notEqual(e.record.usageType, "USE1-CognitoUserPoolsMAU");
});

test("cognito: an absent or unknown UserPoolTier is not estimated, never defaulted, no pricing call", () => {
  const { client, calls } = always("cognito");
  assert.equal(one(client, need("cognito.userpool", "mau")).line, "not estimated (missing: UserPoolTier)");
  assert.equal(one(client, need("cognito.userpool", "mau", { UserPoolTier: "ENTERPRISE" })).line, "not estimated (missing: UserPoolTier)");
  assert.equal(calls.length, 0);
});

test("lambda: x86_64 (and an absent Architectures) read Request and Lambda-GB-Second", () => {
  const { client } = always("lambda");
  const absent = one(client, need("lambda.function", "requests"));
  const x86 = one(client, need("lambda.function", "duration-gb-seconds", { Architectures: ["x86_64"] }));
  assert.equal(absent.record.usageType, "Request");
  assert.equal(absent.record.SkuId, "GU2ZS9HVP6QTQ7KE");
  assert.equal(priceOf(absent), "0.0000002000");
  assert.equal(x86.record.usageType, "Lambda-GB-Second");
  assert.equal(x86.record.SkuId, "TG3M4CAGBA3NYQBH");
});

test("lambda: arm64 reads Request-ARM and the cheaper Lambda-GB-Second-ARM tiers, never the x86 rate", () => {
  const { client } = always("lambda");
  const req = one(client, need("lambda.function", "requests", { Architectures: ["arm64"] }));
  const dur = one(client, need("lambda.function", "duration-gb-seconds", { Architectures: ["arm64"] }));
  assert.equal(req.record.usageType, "Request-ARM");
  assert.equal(req.record.SkuId, "K7BX6567RJ67A2KE");
  assert.equal(dur.record.usageType, "Lambda-GB-Second-ARM");
  assert.deepEqual(tiersOf(dur), [["0.000", "7500000000.000", "0.0000133334"], ["7500000000.000", "18750000000.000", "0.0000120001"], ["18750000000.000", "Inf", "0.0000106667"]]);
});

test("lambda: look-alike SKUs (Edge, Provisioned, Web, Managed Instances) are never selected; another architecture is not estimated", () => {
  const { client, calls } = always("lambda");
  const e = one(client, need("lambda.function", "requests", { Architectures: ["riscv"] }));
  assert.equal(e.line, "not estimated (unsupported architecture: riscv)");
  assert.equal(one(client, need("lambda.function", "requests", { Architectures: ["x86_64", "arm64"] })).status, "not-estimated");
  assert.equal(calls.length, 0);
});

test("cloudfront: both drivers are not estimated with the stated reason, and no pricing call is ever issued", () => {
  const { client, calls } = always("cloudfront");
  const reason = "not estimated (no price source in Phase 1 (CloudFront is priced by edge location, not regionCode))";
  assert.equal(one(client, need("cloudfront.distribution", "https-requests")).line, reason);
  assert.equal(one(client, need("cloudfront.distribution", "data-transfer-out-gb")).line, reason);
  assert.equal(calls.filter((argv) => argv[0] === "pricing").length, 0);
  assert.equal(calls.length, 0);
});

test("dynamodb on-demand: standard write, read and storage SKUs, the $0 first-25-GB tier kept as published", () => {
  const { client } = always("dynamodb");
  const a = { BillingMode: "PAY_PER_REQUEST" };
  const w = one(client, need("dynamodb.table", "write-requests", a));
  const r = one(client, need("dynamodb.table", "read-requests", a));
  const st = one(client, need("dynamodb.table", "storage-gb-month", a));
  assert.equal(w.record.usageType, "WriteRequestUnits");
  assert.equal(priceOf(w), "0.0000006250");
  assert.equal(r.record.usageType, "ReadRequestUnits");
  assert.equal(priceOf(r), "0.0000001250");
  assert.equal(st.record.usageType, "TimedStorage-ByteHrs");
  assert.deepEqual(tiersOf(st), [["0.000", "25.000", "0.0000000000"], ["25.000", "Inf", "0.2500000000"]]);
});

test("dynamodb STANDARD_INFREQUENT_ACCESS reads the IA- on-demand SKUs, not the standard ones", () => {
  const { client } = always("dynamodb");
  const a = { BillingMode: "PAY_PER_REQUEST", TableClass: "STANDARD_INFREQUENT_ACCESS" };
  const w = one(client, need("dynamodb.table", "write-requests", a));
  const r = one(client, need("dynamodb.table", "read-requests", a));
  const st = one(client, need("dynamodb.table", "storage-gb-month", a));
  assert.equal(w.record.usageType, "IA-WriteRequestUnits");
  assert.equal(priceOf(w), "0.0000007800");
  assert.equal(r.record.usageType, "IA-ReadRequestUnits");
  assert.equal(priceOf(r), "0.0000001550");
  assert.equal(st.record.usageType, "IA-TimedStorage-ByteHrs");
  assert.equal(priceOf(st), "0.1000000000");
});

test("dynamodb: PROVISIONED, an absent billing mode and an unknown table class are not estimated, no pricing call", () => {
  const { client, calls } = always("dynamodb");
  assert.equal(one(client, need("dynamodb.table", "write-requests", { BillingMode: "PROVISIONED" })).line, "not estimated (unsupported billing mode: on-demand only)");
  assert.equal(one(client, need("dynamodb.table", "write-requests", {})).line, "not estimated (missing: BillingMode)");
  assert.equal(one(client, need("dynamodb.table", "write-requests", { BillingMode: "PAY_PER_REQUEST", TableClass: "GLACIER" })).line, "not estimated (unsupported table class)");
  assert.equal(calls.length, 0);
});

test("s3: Standard storage tiers, PUT (Tier1) and GET (Tier2) request prices", () => {
  const st = priceFor("s3-storage", need("s3.bucket", "storage-gb-month"));
  assert.equal(st.record.usageType, "TimedStorage-ByteHrs");
  assert.deepEqual(tiersOf(st), [["0.000", "51200.000", "0.0230000000"], ["51200.000", "512000.000", "0.0220000000"], ["512000.000", "Inf", "0.0210000000"]]);
  assert.equal(priceOf(priceFor("s3-requests", need("s3.bucket", "put-requests"))), "0.0000050000");
  assert.equal(priceOf(priceFor("s3-requests", need("s3.bucket", "get-requests"))), "0.0000004000");
});

test("rds storage: 3 identical GP2 SKUs collapse to one price (0.115), lowest SkuId kept", () => {
  const e = priceFor("rds-gp2-storage", need("rds.instance", "storage-gb-month", { instanceClass: "db.t3.micro", engine: "postgres", storageType: "gp2" }));
  assert.equal(e.record.usageType, "RDS:GP2-Storage");
  assert.equal(e.record.duplicateSkus, 3);
  assert.equal(e.record.SkuId, "JKPKB3K6CRPNEDB2");
  assert.equal(priceOf(e), "0.1150000000");
});

test("rds: Multi-AZ, gp3 and io1 have no verified price source and are not estimated, no pricing call", () => {
  const { client, calls } = always("rds-t3-micro");
  assert.equal(one(client, need("rds.instance", "instance-hours", { instanceClass: "db.t3.micro", engine: "postgres", multiAZ: true })).line, "not estimated (no price source in Phase 1: Multi-AZ)");
  assert.equal(one(client, need("rds.instance", "storage-gb-month", { storageType: "gp3" })).line, "not estimated (unsupported storage type: gp3)");
  assert.equal(calls.length, 0);
});

test("rds storage: an absent storage type is not estimated (missing: StorageType), never assumed gp2, no pricing call", () => {
  const { client, calls } = always("rds-gp2-storage");
  assert.equal(one(client, need("rds.instance", "storage-gb-month", { instanceClass: "db.t3.micro", engine: "postgres" })).line, "not estimated (missing: StorageType)");
  assert.equal(one(client, need("rds.instance", "storage-gb-month", { storageType: "" })).line, "not estimated (missing: StorageType)");
  assert.equal(calls.length, 0);
});

test("rds storage: Iops without a storage type, or with a non-gp2 type, is not estimated, never priced at gp2", () => {
  const { client, calls } = always("rds-gp2-storage");
  assert.equal(one(client, need("rds.instance", "storage-gb-month", { iops: 3000 })).line, "not estimated (unsupported storage type: Iops set without StorageType)");
  assert.equal(one(client, need("rds.instance", "storage-gb-month", { Iops: 3000 })).line, "not estimated (unsupported storage type: Iops set without StorageType)");
  assert.equal(one(client, need("rds.instance", "storage-gb-month", { storageType: "io1", iops: 3000 })).line, "not estimated (unsupported storage type: io1)");
  assert.equal(calls.length, 0);
});

test("two RDS needs failing for different reasons each keep their own reason (FR-10 per resource)", () => {
  const { client, calls } = always("rds-t3-micro");
  const oracle = { ...RDS, attrs: { instanceClass: "db.t3.micro", engine: "oracle-ee" } };
  const multi = { ...RDS, attrs: { instanceClass: "db.t3.micro", engine: "postgres", multiAZ: true } };
  const r = prices.resolve({ client, profile: PROFILE, needs: [oracle, multi], today: TODAY, mode: "refresh" });
  assert.equal(r.entries.length, 2);
  assert.equal(r.byKey.get(prices.prepare(oracle).priceKey).line, "not estimated (unsupported engine: oracle-ee)");
  assert.equal(r.byKey.get(prices.prepare(multi).priceKey).line, "not estimated (no price source in Phase 1: Multi-AZ)");
  assert.equal(calls.length, 0);
});

test("vpc interface endpoint: hours 0.01 and the published bytes tiers", () => {
  const { client } = always("vpc-endpoint");
  const h = one(client, need("vpc.endpoint-interface", "hours"));
  const b = one(client, need("vpc.endpoint-interface", "data-processed-gb"));
  assert.equal(h.record.usageType, "USE1-VpcEndpoint-Hours");
  assert.equal(priceOf(h), "0.0100000000");
  assert.equal(b.record.usageType, "USE1-VpcEndpoint-Bytes");
  assert.deepEqual(tiersOf(b), [["0.000", "1048576.000", "0.0100000000"], ["1048576.000", "5242880.000", "0.0060000000"], ["5242880.000", "Inf", "0.0040000000"]]);
});

test("no selector in the price column is still marked P-21 pending", () => {
  const src = fs.readFileSync(path.join(LIB, "rules.cjs"), "utf8");
  assert.equal(/P-21 pending/.test(src), false);
});

// ---------- rules.cjs price column ----------

test("every FR-9 coverage ruleKey has price drivers with a service code; unpriced rules keep null", () => {
  const covered = [
    "lambda.function", "apigw.http", "apigw.rest", "rds.instance", "rds.aurora-cluster", "s3.bucket", "cloudfront.distribution", "cognito.userpool",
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
