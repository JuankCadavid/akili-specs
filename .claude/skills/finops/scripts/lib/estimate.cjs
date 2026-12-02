"use strict";

// The estimate engine (design.md section 7 `estimate.cjs`; FR-10; DD-6, DD-7, DD-9, DD-10, DD-19; NFR-2).
//
//   chooseSource(sources, { source, closestSource }) -> { ok: true, source } | { ok: false, reason, choices[] }   (DD-9)
//   plan({ source, assumptions, region }) -> { items[], needs[], operations[] }
//        items: what each resource/driver needs; quantities are exact rationals (money.cjs), never defaulted.
//        throws AssumptionsError on a combined token figure or an unreadable number.
//   compute({ plan, priceResult, assumptions, today, source }) -> the estimate document (JSON of design section 5)
//   build({ source, assumptions, region, today, resolvePrices }) -> compute(plan(...)) with prices from resolvePrices(needs)
//   skeleton({ source }) -> the assumptions.json template (every value { value: null, source: "declared" })
//
// Pure: no file, no AWS, no clock. Money is BigInt rationals; rounding happens once, at render (JSON: 10 fraction
// digits for money, 3 for quantities; Markdown rounds again in render.cjs).
// Per scenario: the quantity of ONE priceKey is summed across all lines first, tiers apply once to that total, and each
// line / operation gets the average rate (DD-7). Fixed = quantities that do not scale with volume (hours, storage,
// baseline); variable = per-operation quantities x the declared monthly volume.

const money = require("./money.cjs");
const rules = require("./rules.cjs");
const prices = require("./prices.cjs");

class AssumptionsError extends Error {
  constructor(message) {
    super(message);
    this.name = "AssumptionsError";
  }
}

const ZERO = money.ZERO;
const HOURS = money.parse("730");
const MILLION = money.parse("1000000");
const THOUSAND = money.parse("1000");
const BASIS =
  "List price: tiers the Price List publishes are applied as published, a $0 tier included; free-tier offers it does not publish, discounts, Savings Plans, credits and taxes are never included.";
const FORMULA = "Fully-loaded cost per operation = variable cost per operation + monthly fixed cost / the summed monthly volume of all declared operations in the scenario (n/a when that sum is zero).";
const NA = "n/a (no declared volume)";

const bytes = rules.byteCompare;
const byId = (a, b) => bytes(a.logicalId, b.logicalId) || bytes(String(a.driver), String(b.driver));

// ---------- reading declared values ----------

function numberText(raw) {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) throw new AssumptionsError("a declared number is not finite");
    if (/e/i.test(String(raw))) return Number.isInteger(raw) ? BigInt(raw).toString() : raw.toFixed(10);
    return String(raw);
  }
  return raw;
}

// { value, source } -> rational | null (null / absent = not declared). A bad number throws.
function declared(v) {
  if (v === undefined || v === null || typeof v !== "object" || v.value === null || v.value === undefined) return null;
  let q;
  try {
    q = money.parse(numberText(v.value));
  } catch (_) {
    throw new AssumptionsError("a declared number is not a plain non-negative decimal");
  }
  if (money.cmp(q, ZERO) < 0) throw new AssumptionsError("a declared number must not be negative");
  return q;
}

const list = (v) => (Array.isArray(v) ? v : []);
const pick = (props, ...names) => {
  for (const n of names) if (props && props[n] !== undefined) return props[n];
  return undefined;
};
const numLike = (v) => (typeof v === "number" || (typeof v === "string" && v !== "") ? v : undefined);

// ---------- source choice (DD-9) ----------

function chooseSource(sources, opts = {}) {
  const readable = list(sources).filter((s) => s && s.status === "read");
  const choices = readable.map((s) => s.path).sort(bytes);
  if (typeof opts.source === "string") {
    const hit = readable.find((s) => s.path === opts.source);
    return hit ? { ok: true, source: hit } : { ok: false, reason: "--source does not name a readable source", choices };
  }
  if (readable.length === 0) return { ok: false, reason: "no readable source", choices };
  if (readable.length === 1) return { ok: true, source: readable[0] };
  if (typeof opts.closestSource === "string") {
    const hit = readable.find((s) => s.path === opts.closestSource);
    if (hit) return { ok: true, source: hit };
  }
  return { ok: false, reason: "choose one source with --source", choices };
}

// ---------- price attributes (T4 hand-off b): inventory property names -> the names prices/rules expect ----------

// Aurora (DD-30): an instance cannot see its cluster's StorageType (DBClusterIdentifier is never kept, FR-11), so it reads the clusters of
// the same source with the same Engine: all Standard -> standard, all I/O-Optimized -> iopt, none visible or any mix -> not estimated.
const clusterRows = (source) => list(source && source.resources).filter((r) => r && r.ruleKey === "rds.aurora-cluster");
function instanceIo(engine, source) {
  const kinds = new Set();
  for (const c of clusterRows(source)) {
    if (pick(c.properties, "Engine", "engine") !== engine) continue;
    const k = rules.classifyAuroraStorage(pick(c.properties, "StorageType", "storage_type"));
    kinds.add(k.io || "unknown");
  }
  if (kinds.size === 0) return { ioReason: "unresolved: cluster storage type (no cluster of this engine in the source)" };
  if (kinds.size > 1 || kinds.has("unknown")) return { ioReason: "unresolved: cluster storage type (clusters differ or are unresolved)" };
  return { io: [...kinds][0] };
}
const hasServerlessInstance = (engine, source) =>
  list(source && source.resources).some((r) => r && r.ruleKey === "rds.instance" && pick(r.properties, "Engine", "engine") === engine && pick(r.properties, "DBInstanceClass", "instance_class") === "db.serverless");
const isServerlessV2 = (props) => Object.keys(props || {}).some((k) => k.startsWith("ServerlessV2ScalingConfiguration") || k === "serverlessv2_scaling_configuration");

function attrsFor(ruleKey, props, source) {
  switch (ruleKey) {
    case "lambda.function":
      return { Architectures: pick(props, "Architectures", "architectures") };
    case "rds.instance": {
      const multi = pick(props, "MultiAZ", "multi_az");
      const engine = pick(props, "Engine", "engine");
      return {
        instanceClass: pick(props, "DBInstanceClass", "instance_class"),
        engine,
        multiAZ: !(multi === undefined || multi === false), // anything unresolved is treated as Multi-AZ: no price, never a wrong one
        storageType: pick(props, "StorageType", "storage_type"),
        iops: pick(props, "Iops", "iops"),
        ...(rules.isAuroraEngine(engine) ? instanceIo(engine, source) : {}),
      };
    }
    case "rds.aurora-cluster": {
      const engine = pick(props, "Engine", "engine");
      return {
        engine,
        ...rules.classifyAuroraStorage(pick(props, "StorageType", "storage_type")),
        serverless: isServerlessV2(props),
        hasServerlessInstance: hasServerlessInstance(engine, source),
      };
    }
    case "cognito.userpool":
      return { UserPoolTier: pick(props, "UserPoolTier") };
    case "dynamodb.table":
      return { BillingMode: pick(props, "BillingMode", "billing_mode"), TableClass: pick(props, "TableClass", "table_class") };
    case "sqs.queue":
      return { FifoQueue: pick(props, "FifoQueue", "fifo_queue") };
    default:
      return {};
  }
}

// ---------- drivers ----------

const KIND = {
  "lambda.function|requests": "lambda",
  "lambda.function|duration-gb-seconds": "lambda",
  "apigw.http|requests": "api",
  "apigw.rest|requests": "api",
  "rds.instance|instance-hours": "hours",
  "rds.instance|storage-gb-month": "storage",
  "vpc.nat-gateway|hours": "hours",
  "vpc.endpoint-interface|hours": "endpoint",
  "secretsmanager.secret|secret-months": "secrets",
};
const ruleOf = (key) => rules.RULES.find((r) => r.ruleKey === key);

function envCounts(source, environment) {
  const pc = source && source.parameterCounts;
  if (!pc || typeof pc !== "object") return { none: true };
  const keys = Object.keys(pc).sort(bytes);
  if (keys.length === 0) return { none: true };
  if (keys.includes("default")) return { counts: pc.default, key: "default" };
  if (typeof environment === "string" && keys.includes(environment)) return { counts: pc[environment], key: environment };
  return { choose: keys };
}

// -> { fixed: rational|null, perOp: Map, missing: string|null, refs: string[] }
function quantity(item, ctx) {
  const { res, ruleKey, driver, kind } = item;
  const props = res.properties || {};
  const out = { fixed: null, perOp: new Map(), missing: null, refs: [] };
  const id = res.logicalId;

  if (kind === "hours") {
    out.fixed = HOURS;
    out.refs.push("rule: 730 hours/month");
  } else if (kind === "storage") {
    const v = numLike(pick(props, "AllocatedStorage", "allocated_storage"));
    try {
      out.fixed = v === undefined ? null : money.parse(String(v));
    } catch (_) {
      out.fixed = null;
    }
    if (out.fixed === null) out.missing = "missing: AllocatedStorage";
    else out.refs.push("inventory: AllocatedStorage");
  } else if (kind === "secrets") {
    const rep = pick(props, "ReplicaRegions");
    out.fixed = money.parse(String(1 + (Array.isArray(rep) ? rep.length : 0)));
    out.refs.push("inventory: ReplicaRegions");
  } else if (kind === "endpoint") {
    const subnets = pick(props, "SubnetIds", "subnet_ids");
    let count = null;
    if (Array.isArray(subnets)) {
      count = subnets.length;
      out.refs.push("inventory: SubnetIds");
    } else {
      const deps = list(res.parameterDeps);
      const env = envCounts(ctx.source, ctx.environment);
      if (deps.length === 0) out.missing = "missing: subnet count";
      else if (env.none) out.missing = `unresolved parameter: ${deps[0]}`;
      else if (env.choose) out.missing = `choose environment: ${env.choose.join(", ")}`;
      else if (typeof env.counts[deps[0]] === "number") {
        count = env.counts[deps[0]];
        out.refs.push(`parameterCounts[${env.key}].${deps[0]}`);
      } else out.missing = `unresolved parameter: ${deps[0]}`;
    }
    if (count !== null) out.fixed = money.mul(HOURS, money.parse(String(count)));
  } else if (kind === "lambda") {
    const missing = [];
    const mem = numLike(pick(props, "MemorySize", "memory_size"));
    let memRat = null;
    try {
      memRat = mem === undefined ? null : money.parse(String(mem));
    } catch (_) {
      memRat = null;
    }
    let refs = 0;
    let bad = false;
    for (const o of ctx.operations) {
      const entries = list(o.perOperation && o.perOperation.lambda).filter((e) => e && e.logicalId === id);
      if (entries.length === 0) continue;
      refs++;
      let total = ZERO;
      for (const e of entries) {
        const inv = declared(e.invocations);
        const dur = declared(e.durationMs);
        if (inv === null) {
          if (!missing.includes("invocations/month")) missing.push("invocations/month");
          bad = true;
        }
        if (dur === null) {
          if (!missing.includes("avg duration ms")) missing.push("avg duration ms");
          bad = true;
        }
        if (inv !== null && dur !== null && memRat !== null) {
          const q = driver === "requests" ? inv : money.mul(money.mul(inv, money.div(dur, THOUSAND)), money.div(memRat, money.parse("1024")));
          total = money.add(total, q);
        }
      }
      out.perOp.set(o.name, total);
      out.refs.push(`operations[${o.name}].perOperation.lambda[${id}]`);
    }
    if (refs === 0) {
      missing.push("invocations/month", "avg duration ms");
      bad = true;
    }
    if (memRat === null) {
      missing.push("MemorySize");
      bad = true;
    }
    if (bad) {
      out.missing = `missing: ${missing.join(", ")}`;
      out.perOp = new Map();
    }
  } else if (kind === "api") {
    let refs = 0;
    let bad = false;
    for (const o of ctx.operations) {
      const decl = o.perOperation && o.perOperation.apiRequests;
      if (decl === undefined) continue;
      refs++;
      const q = declared(decl);
      if (q === null) bad = true;
      else {
        out.perOp.set(o.name, q);
        out.refs.push(`operations[${o.name}].perOperation.apiRequests`);
      }
    }
    if (refs === 0 || bad) {
      out.missing = "missing: api requests/operation";
      out.perOp = new Map();
    }
  } else {
    // "other": a monthly baseline quantity and/or per-operation quantities, both declared
    const base = ctx.baseline && ctx.baseline[id] ? ctx.baseline[id][driver] : undefined;
    const baseQ = declared(base);
    let bad = base !== undefined && baseQ === null;
    if (baseQ !== null) {
      out.fixed = baseQ;
      out.refs.push(`baseline[${id}].${driver}`);
    }
    for (const o of ctx.operations) {
      for (const e of list(o.perOperation && o.perOperation.other)) {
        if (!e || e.logicalId !== id || e.driver !== driver) continue;
        const q = declared(e.quantity);
        if (q === null) {
          bad = true;
          continue;
        }
        out.perOp.set(o.name, money.add(out.perOp.get(o.name) || ZERO, q));
        out.refs.push(`operations[${o.name}].perOperation.other[${id}.${driver}]`);
      }
    }
    if (bad || (baseQ === null && out.perOp.size === 0)) {
      out.missing = `missing: ${driver}/month`;
      out.fixed = null;
      out.perOp = new Map();
    }
  }
  return out;
}

// ---------- plan ----------

function plan({ source, assumptions, region }) {
  const asm = assumptions || {};
  const operations = list(asm.operations).filter((o) => o && typeof o.name === "string");
  const ctx = { source, operations, baseline: asm.baseline || {}, environment: asm.environment };
  const items = [];
  const notCovered = [];

  for (const res of list(source && source.resources)) {
    if (res.ruleKey === null || res.costClass === "unknown") {
      notCovered.push({ logicalId: res.logicalId, ResourceType: res.ResourceType, ruleKey: null, driver: null, missing: "not in coverage" });
      continue;
    }
    const rule = ruleOf(res.ruleKey);
    if (!rule || !rule.price) continue; // free and negligible-internal rows carry no price column
    for (const driver of Object.keys(rule.price.drivers).sort(bytes)) {
      const attrs = attrsFor(res.ruleKey, res.properties || {}, source);
      if (!rules.driverApplies(res.ruleKey, driver, attrs)) continue;
      const item = { res, ruleKey: res.ruleKey, driver, kind: KIND[`${res.ruleKey}|${driver}`] || "other" };
      item.logicalId = res.logicalId;
      item.ResourceType = res.ResourceType;
      item.costClass = res.costClass;
      item.need = { ruleKey: res.ruleKey, driver, region, attrs };
      item.qty = quantity(item, ctx);
      items.push(item);
    }
  }

  // Bedrock tokens come from the operations (no resource): input and output are separate drivers (FR-10).
  const bed = new Map();
  for (const o of operations) {
    for (const e of list(o.perOperation && o.perOperation.bedrock)) {
      if (!e || typeof e !== "object") continue;
      if ("tokens" in e || "totalTokens" in e) throw new AssumptionsError("tokens must be split into input and output");
      const model = e.priceListModel || e.modelId;
      if (typeof model !== "string" || model === "") continue;
      const id = `bedrock:${model}${e.scope ? `:${e.scope}` : ""}`;
      for (const [driver, field, label] of [["input-tokens", "inputTokens", "input tokens/operation"], ["output-tokens", "outputTokens", "output tokens/operation"]]) {
        const key = `${id}|${driver}`;
        if (!bed.has(key)) {
          bed.set(key, {
            res: { logicalId: id, ResourceType: null, ruleKey: "bedrock.tokens", costClass: "variable" },
            ruleKey: "bedrock.tokens",
            driver,
            kind: "bedrock",
            logicalId: id,
            ResourceType: null,
            costClass: "variable",
            need: { ruleKey: "bedrock.tokens", driver, region, attrs: { priceListModel: e.priceListModel, modelId: e.modelId, scope: e.scope } },
            qty: { fixed: null, perOp: new Map(), missing: null, refs: [] },
          });
        }
        const item = bed.get(key);
        const tokens = declared(e[field]);
        if (tokens === null) item.qty.missing = `missing: ${label}`;
        else {
          item.qty.perOp.set(o.name, money.add(item.qty.perOp.get(o.name) || ZERO, money.div(tokens, MILLION)));
          item.qty.refs.push(`operations[${o.name}].perOperation.bedrock[${model}].${field}`);
        }
      }
    }
  }
  for (const item of bed.values()) {
    if (item.qty.missing) item.qty.perOp = new Map();
    items.push(item);
  }

  for (const item of items) item.priceKey = prices.prepare(item.need).priceKey;
  items.sort(byId);
  return { items, notCovered: notCovered.sort(byId), needs: items.map((i) => i.need), operations: operations.map((o) => o.name) };
}

// ---------- compute ----------

const m10 = (v) => money.render(v, 10);
const q3 = (v) => money.render(v, 3);

function firstTierPrice(tiers) {
  const sorted = tiers.slice().sort((a, b) => money.cmp(a.beginRange, b.beginRange));
  return money.parse(sorted[0].ListUnitPrice);
}

function compute({ plan: p, priceResult, assumptions, today, source }) {
  const asm = assumptions || {};
  const scenarios = list(asm.scenarios).filter((s) => s && typeof s.name === "string");
  const runs = scenarios.length > 0 ? scenarios : [{ name: "(no scenario declared)", operations: {} }];
  const opNames = [...new Set([...p.operations, ...runs.flatMap((s) => Object.keys(s.operations || {}))])].sort(bytes);

  // Which items can be priced and estimated at all; the rest are listed with the input they lack (never zero).
  const notEstimated = p.notCovered.map((n) => ({ ...n }));
  const live = [];
  for (const item of p.items) {
    const entry = priceResult.byKey.get(item.priceKey);
    const base = { logicalId: item.logicalId, ruleKey: item.ruleKey, driver: item.driver };
    if (!entry || entry.status !== "priced") notEstimated.push({ ...base, missing: entry ? entry.reason : prices.NOT_CACHED });
    else if (item.qty.missing) notEstimated.push({ ...base, missing: item.qty.missing });
    else live.push({ item, record: entry.record });
  }
  notEstimated.sort(byId);

  const out = runs.map((sc) => {
    const vol = new Map();
    for (const name of opNames) vol.set(name, declared((sc.operations || {})[name]));
    let sum = ZERO;
    for (const v of vol.values()) if (v !== null) sum = money.add(sum, v);
    // FR-10: a declared operation with no monthly volume here is listed, never read as a zero contribution.
    const volumeGaps = p.operations.filter((name) => vol.get(name) === null).map((name) => ({ logicalId: name, ruleKey: "operation", driver: "monthly-volume", missing: `missing: ${name} monthly volume` }));

    const rows = live.map(({ item, record }) => {
      let qVar = ZERO;
      for (const [o, q] of item.qty.perOp) if (vol.get(o) !== null && vol.get(o) !== undefined) qVar = money.add(qVar, money.mul(q, vol.get(o)));
      const qFix = item.qty.fixed || ZERO;
      return { item, record, qFix, qVar, q: money.add(qFix, qVar) };
    });

    // DD-7: one tier walk per priceKey over the summed quantity; average rate for every line.
    const byKey = new Map();
    for (const r of rows) {
      if (!byKey.has(r.item.priceKey)) byKey.set(r.item.priceKey, { total: ZERO, record: r.record });
      const g = byKey.get(r.item.priceKey);
      g.total = money.add(g.total, r.q);
    }
    for (const g of byKey.values()) g.rate = money.cmp(g.total, ZERO) > 0 ? money.div(money.applyTiers(g.total, g.record.tiers), g.total) : firstTierPrice(g.record.tiers);

    let fixed = ZERO;
    let variable = ZERO;
    const lines = rows.map((r) => {
      const rate = byKey.get(r.item.priceKey).rate;
      const fixedCost = money.mul(r.qFix, rate);
      const varCost = money.mul(r.qVar, rate);
      fixed = money.add(fixed, fixedCost);
      variable = money.add(variable, varCost);
      return {
        logicalId: r.item.logicalId,
        ResourceType: r.item.ResourceType,
        ruleKey: r.item.ruleKey,
        driver: r.item.driver,
        ServiceName: r.record.ServiceName,
        RegionId: r.record.RegionId,
        SkuId: r.record.SkuId,
        PricingUnit: r.record.PricingUnit,
        PricingQuantity: q3(r.q),
        ListUnitPrice: m10(rate),
        ListCost: m10(money.add(fixedCost, varCost)),
        ChargeCategory: "Usage",
        costClass: r.item.costClass,
        fixedCost: m10(fixedCost),
        variableCost: m10(varCost),
        assumptionRef: [...new Set(r.item.qty.refs)].sort(bytes).join("; "),
        priceRef: r.item.priceKey,
      };
    });

    const operations = opNames.map((name) => {
      let perOp = ZERO;
      for (const r of rows) {
        const q = r.item.qty.perOp.get(name);
        if (q) perOp = money.add(perOp, money.mul(q, byKey.get(r.item.priceKey).rate));
      }
      const v = vol.get(name);
      const loaded = v !== null && money.cmp(sum, ZERO) > 0 ? m10(money.add(perOp, money.div(fixed, sum))) : NA;
      return { name, volume: v === null ? null : q3(v), variablePerOp: m10(perOp), fullyLoadedPerOp: loaded };
    });

    return {
      name: sc.name,
      summedVolume: q3(sum),
      fixedMonthly: m10(fixed),
      variableMonthly: m10(variable),
      totalMonthly: m10(money.add(fixed, variable)),
      lines,
      operations,
      notEstimated: [...notEstimated, ...volumeGaps].sort(byId),
    };
  });

  const doc = {
    schemaVersion: 1,
    generatedAt: today,
    source: source ? source.path : null,
    currency: "USD",
    basis: BASIS,
    formula: FORMULA,
    pricesFetchedAt: priceResult.fetchedAt,
    priceNotes: priceResult.notes,
    scenarios: out,
  };
  if (asm.environment) doc.environment = asm.environment;
  if (priceResult.warnings.length > 0) doc.pricesWarning = priceResult.warnings[0];
  return doc;
}

function build({ source, assumptions, region, today, resolvePrices }) {
  const p = plan({ source, assumptions, region });
  return compute({ plan: p, priceResult: resolvePrices(p.needs), assumptions, today, source });
}

// ---------- skeleton (FR-12) ----------

const NULL = () => ({ value: null, source: "declared" });

function skeleton({ source }) {
  const p = plan({ source, assumptions: {}, region: "us-east-1" });
  const lambdas = [];
  let api = false;
  const baseline = {};
  for (const item of p.items) {
    if (item.kind === "lambda" && item.driver === "requests") lambdas.push({ logicalId: item.logicalId, invocations: NULL(), durationMs: NULL() });
    else if (item.kind === "api") api = true;
    else if (item.kind === "other") {
      if (!baseline[item.logicalId]) baseline[item.logicalId] = {};
      baseline[item.logicalId][item.driver] = NULL();
    }
  }
  const perOperation = { lambda: lambdas };
  if (api) perOperation.apiRequests = NULL();
  perOperation.bedrock = [];
  perOperation.other = [];
  return {
    schemaVersion: 1,
    note: "Edit this file: it is yours. Every value starts as { value: null, source: \"declared\" } and nothing is assumed for it; replace null with your monthly volume or per-operation figure (source stays declared, or measured when you have data). Bedrock entries list modelId, priceListModel, scope, inputTokens and outputTokens (never a combined figure); non-listed per-operation quantities go under perOperation.other as { logicalId, driver, quantity }. The command never overwrites this file.",
    currency: "USD",
    environment: null,
    scenarios: ["low", "high"].map((name) => ({ name, operations: { "operation-1": NULL() } })),
    operations: [{ name: "operation-1", perOperation }],
    baseline,
    declaredPrices: [],
  };
}

module.exports = { AssumptionsError, NA, FORMULA, BASIS, chooseSource, plan, compute, build, skeleton };
