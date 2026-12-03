"use strict";

// Price retrieval and the price cache (design.md section 7, DD-7, DD-8, DD-21; FR-9; NFR-3).
//
//   resolve({ client, profile, needs, cache, mode, today, declaredPrices }) -> result
//     needs[]: { ruleKey, driver, region, attrs }   (attrs per the rules.cjs price spec; Bedrock: priceListModel,
//                                                    modelId, scope)
//     cache:   the parsed prices.json, or null
//     mode:    "cached" | "refresh" | undefined (undefined = cached when a cache exists, else refresh; DD-21)
//     today:   UTC date "YYYY-MM-DD" (the caller's clock; FR-2)
//   result:   { mode, modeNote, entries[], byKey, warnings[], notes[], calls, fetchedAt, file }
//     entry:  { priceKey, status: "priced", origin: "fetched" | "cached" | "declared", record }
//           | { priceKey, status: "not-estimated", reason, line }
//     file:   the prices.json to write (schemaVersion 1) after a refresh that fetched something, else null
//
// All AWS access goes through the client of aws.cjs (the only child_process user). `cached` makes no pricing
// call. Money is the Price List's decimal text normalized to 10 fraction digits through money.cjs; no Number
// ever carries a price.

const money = require("./money.cjs");
const rules = require("./rules.cjs");

const STALE_DAYS = 30;
const DAY_MS = 86400000;
const NOT_CACHED = "no cached price — re-run with --prices refresh";

const line = (reason) => `not estimated (${reason})`;
const notEstimated = (priceKey, reason) => ({ priceKey, status: "not-estimated", reason, line: line(reason) });

// ---------- age (FR-9 "Old prices") ----------

function dayNumber(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date));
  if (!m) throw new RangeError("a date is YYYY-MM-DD");
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / DAY_MS;
}

// More than 30 days before today warns; exactly 30 days does not.
function ageWarning(fetchedAt, today) {
  if (dayNumber(today) - dayNumber(fetchedAt) <= STALE_DAYS) return null;
  return `prices fetched ${String(fetchedAt).slice(0, 10)} are more than ${STALE_DAYS} days before today ${String(today).slice(0, 10)} — re-run with --prices refresh`;
}

// ---------- Bedrock scope (DD-8) ----------

// Inference profile ids read `<prefix>.<provider>.<model>`; a plain model id `<provider>.<model>` has no prefix.
// A declared scope wins. An ARN, or a prefix other than global./us./eu./apac., is not guessed.
function deriveScope(modelId, declared) {
  if (declared === "global" || declared === "regional") return { scope: declared, note: `scope ${declared}: declared` };
  if (typeof modelId !== "string" || modelId === "") return { reason: "missing: scope" };
  if (modelId.startsWith("arn:")) return { reason: "unknown inference prefix" };
  const segments = modelId.split(".");
  if (segments.length < 3) return { scope: "regional", note: `scope regional: no inference prefix in the model id` };
  const prefix = segments[0];
  if (prefix === "global") return { scope: "global", note: "scope global: prefix global." };
  if (prefix === "us" || prefix === "eu" || prefix === "apac") {
    return { scope: "regional", note: `scope regional: prefix ${prefix}. is billed at the source Region's rate (P-16)` };
  }
  return { reason: "unknown inference prefix" };
}

// ---------- one need -> spec, attrs, key, filters ----------

function prepare(need) {
  const spec = rules.priceSpec(need.ruleKey, need.driver);
  if (!spec) throw new TypeError(`no price rule for ${need.ruleKey} / ${need.driver}`);
  const attrs = Object.assign({}, need.attrs || {});
  const prepared = { need, spec, attrs, early: null, note: null, filters: null, usage: null };
  if (need.ruleKey === "bedrock.tokens") {
    if (!attrs.priceListModel) prepared.early = "missing: priceListModel";
    else {
      const d = deriveScope(attrs.modelId, attrs.scope);
      if (d.reason) prepared.early = d.reason;
      else {
        attrs.scope = d.scope;
        prepared.note = d.note;
      }
    }
  }
  let parts = [];
  try {
    parts = spec.parts(attrs);
    if (!prepared.early) {
      prepared.filters = spec.filters(need.region, attrs).map(([Field, Value]) => ({ Type: "TERM_MATCH", Field, Value }));
      prepared.usage = spec.usage(attrs);
    }
  } catch (e) {
    if (!(e instanceof rules.Unpriceable)) throw e;
    prepared.early = prepared.early || e.reason;
  }
  // An early failure is keyed by its reason too: two resources failing for different reasons stay two entries.
  prepared.priceKey = [need.ruleKey, need.driver, need.region, ...parts, ...(prepared.early ? [`!${prepared.early}`] : [])].join("|");
  return prepared;
}

// ---------- response parsing, dedupe, exactly-one (DD-7) ----------

function candidatesOf(element) {
  const obj = typeof element === "string" ? JSON.parse(element) : element; // every PriceList element is itself a JSON string
  const sku = obj.product.sku;
  const usageType = obj.product.attributes.usagetype;
  if (typeof sku !== "string" || typeof usageType !== "string") throw new TypeError("sku and usagetype are required");
  const out = [];
  const onDemand = (obj.terms && obj.terms.OnDemand) || {};
  for (const termKey of Object.keys(onDemand).sort()) {
    const dims = Object.keys(onDemand[termKey].priceDimensions).map((k) => onDemand[termKey].priceDimensions[k]);
    const tiers = dims
      .map((d) => ({
        beginRange: money.render(money.parse(String(d.beginRange)), 3),
        endRange: d.endRange === "Inf" ? "Inf" : money.render(money.parse(String(d.endRange)), 3),
        ListUnitPrice: money.render(money.parse(String(d.pricePerUnit.USD)), 10),
        unit: String(d.unit),
      }))
      .sort((a, b) => money.cmp(a.beginRange, b.beginRange));
    if (tiers.length === 0 || tiers.some((t) => t.unit !== tiers[0].unit)) throw new TypeError("one unit per SKU is required");
    out.push({
      sku,
      usageType,
      unit: tiers[0].unit,
      tiers: tiers.map(({ beginRange, endRange, ListUnitPrice }) => ({ beginRange, endRange, ListUnitPrice })),
      publicationDate: typeof obj.publicationDate === "string" ? obj.publicationDate : null,
    });
  }
  return out;
}

// -> { record } | { reason } | { empty: true }   (throws on an unreadable response)
function select(prepared, priceList, today) {
  if (priceList.length === 0) return { empty: true };
  const { spec, usage } = prepared;
  const all = [];
  for (const element of priceList) all.push(...candidatesOf(element));
  const eligible = all.filter((c) => !(spec.excluded && spec.excluded(c.usageType)));
  const matched = eligible.filter((c) => usage.test(c.usageType));
  if (matched.length === 0) {
    if (spec.recognized && eligible.some((c) => !spec.recognized(c.usageType))) return { reason: "unrecognized usage type" };
    return { reason: "no price match" };
  }
  // DD-7 dedupe: SKUs identical in (usageType, unit, sorted tiers) are one price; keep the lowest SkuId.
  const groups = new Map();
  for (const c of matched) {
    const k = JSON.stringify([c.usageType, c.unit, c.tiers]);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  }
  if (groups.size > 1) return { reason: `ambiguous price: ${groups.size} matches` };
  const set = [...groups.values()][0].sort((a, b) => rules.byteCompare(a.sku, b.sku));
  const best = set[0];
  return {
    record: {
      priceKey: prepared.priceKey,
      ruleKey: prepared.need.ruleKey,
      driver: prepared.need.driver,
      ServiceName: spec.serviceCode,
      SkuId: best.sku,
      duplicateSkus: set.length, // SKUs collapsed into this price (1 = none)
      usageType: best.usageType,
      PricingUnit: best.unit,
      tiers: best.tiers,
      RegionId: prepared.need.region,
      filters: prepared.filters,
      fetchedAt: today,
      publicationDate: best.publicationDate,
    },
  };
}

// ---------- declared prices (FR-9 "Model not in the Price List") ----------
//
// declaredPrices[]: { priceListModel, driver, unit, price: { value, source: "declared", note? }, reference: { url, date } }

function declaredRecord(prepared, declaredPrices) {
  const hit = (declaredPrices || []).find((d) => d && d.priceListModel === prepared.attrs.priceListModel && d.driver === prepared.need.driver);
  if (!hit || !hit.price || hit.price.source !== "declared" || typeof hit.unit !== "string" || hit.unit === "") return null;
  if (!hit.reference || typeof hit.reference.url !== "string" || hit.reference.url === "" || typeof hit.reference.date !== "string" || hit.reference.date === "") return null;
  let price;
  try {
    price = money.render(money.parse(String(hit.price.value)), 10);
  } catch (_) {
    return null;
  }
  return {
    priceKey: prepared.priceKey,
    ruleKey: prepared.need.ruleKey,
    driver: prepared.need.driver,
    ServiceName: prepared.spec.serviceCode,
    SkuId: null,
    duplicateSkus: 0,
    usageType: null,
    PricingUnit: hit.unit,
    tiers: [{ beginRange: "0.000", endRange: "Inf", ListUnitPrice: price }],
    RegionId: prepared.need.region,
    filters: [],
    fetchedAt: null,
    publicationDate: null,
    source: "declared",
    reference: { url: hit.reference.url, date: hit.reference.date },
  };
}

// ---------- resolve ----------

const UNAVAILABLE = new Set(["denied", "expired-credentials", "no-cli"]);

function cacheRecord(cache, priceKey) {
  if (!cache) return null;
  for (const list of [cache.prices, cache.declared]) {
    const hit = Array.isArray(list) ? list.find((r) => r && r.priceKey === priceKey) : undefined;
    if (hit) return hit;
  }
  return null;
}

function resolve({ client, profile, needs, cache = null, mode, today, declaredPrices = [] }) {
  if (mode !== undefined && mode !== "cached" && mode !== "refresh") throw new RangeError("--prices takes cached or refresh");
  dayNumber(today);
  const effective = mode || (cache ? "cached" : "refresh");
  const modeNote = mode ? null : cache ? "prices.json exists: --prices cached" : "no prices.json: --prices refresh";

  const preparedByKey = new Map();
  for (const need of needs) {
    const p = prepare(need);
    if (!preparedByKey.has(p.priceKey)) preparedByKey.set(p.priceKey, p);
  }

  const notes = new Set();
  const entries = [];
  let calls = 0;
  let unavailable = null;

  for (const prepared of preparedByKey.values()) {
    const key = prepared.priceKey;
    if (prepared.early) {
      entries.push(notEstimated(key, prepared.early));
      continue;
    }
    if (prepared.note) notes.add(`${prepared.attrs.priceListModel}: ${prepared.note}`);
    const cached = cacheRecord(cache, key);
    const fromCache = () => ({ priceKey: key, status: "priced", origin: cached.source === "declared" ? "declared" : "cached", record: cached });

    if (effective === "cached") {
      entries.push(cached ? fromCache() : notEstimated(key, NOT_CACHED));
      continue;
    }

    let failure = unavailable;
    if (!failure) {
      calls++;
      const res = client.network("pricing", "get-products", {
        profile,
        flags: { "service-code": prepared.spec.serviceCode, filters: JSON.stringify(prepared.filters), "format-version": "aws_v1" },
      });
      if (res.ok) {
        let picked;
        try {
          picked = select(prepared, Array.isArray(res.data.PriceList) ? res.data.PriceList : [], today);
        } catch (_) {
          picked = null;
        }
        if (picked === null) failure = { reason: "price list unreadable" };
        else if (picked.record) entries.push({ priceKey: key, status: "priced", origin: "fetched", record: picked.record });
        else if (picked.empty) {
          const declared = prepared.need.ruleKey === "bedrock.tokens" ? declaredRecord(prepared, declaredPrices) : null;
          if (declared) entries.push({ priceKey: key, status: "priced", origin: "declared", record: declared });
          else entries.push(notEstimated(key, prepared.need.ruleKey === "bedrock.tokens" ? "no price source" : "no price match"));
        } else entries.push(notEstimated(key, picked.reason));
      } else {
        failure = res;
        if (UNAVAILABLE.has(res.code)) unavailable = res;
      }
    }
    if (failure) {
      if (cached) {
        notes.add(`pricing unavailable (${failure.reason || failure.code}): cached prices used`);
        entries.push(fromCache());
      } else entries.push(notEstimated(key, `price list unavailable (${failure.reason || failure.code})`));
    }
  }

  entries.sort((a, b) => rules.byteCompare(a.priceKey, b.priceKey));
  const byKey = new Map(entries.map((e) => [e.priceKey, e]));

  const dates = entries.filter((e) => e.status === "priced" && e.record.fetchedAt).map((e) => e.record.fetchedAt.slice(0, 10)).sort();
  const fetchedAt = dates.length ? dates[0] : null;
  const warnings = [];
  const warning = fetchedAt ? ageWarning(fetchedAt, today) : null;
  if (warning) warnings.push(warning);

  let file = null;
  if (effective === "refresh" && entries.some((e) => e.status === "priced" && e.origin !== "cached")) {
    const priced = entries.filter((e) => e.status === "priced");
    file = {
      schemaVersion: 1,
      generatedAt: today,
      prices: priced.filter((e) => e.origin !== "declared").map((e) => e.record),
      declared: priced.filter((e) => e.origin === "declared").map((e) => e.record),
    };
  }

  return { mode: effective, modeNote, entries, byKey, warnings, notes: [...notes].sort(), calls, fetchedAt, file };
}

module.exports = { STALE_DAYS, NOT_CACHED, ageWarning, deriveScope, prepare, select, resolve };
