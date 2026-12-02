"use strict";

// Markdown and JSON rendering (design.md section 7 `render.cjs`; FR-3, FR-10, FR-12, FR-13; DD-11, DD-25).
//
// Everything here is a pure function of data the scripts computed: no file, no AWS, no clock, no free text from the
// model. Money text in the JSON is re-rounded here by the one rule of the skill (money.render, half-up): monthly to
// cents, per operation to 6 decimals. FOCUS column names are used verbatim; BilledCost and EffectiveCost never appear.

const path = require("path");
const money = require("./money.cjs");
const redact = require("./redact.cjs");
const rules = require("./rules.cjs");
const estimate = require("./estimate.cjs");

const bytes = rules.byteCompare;
const LF = "\n";

const json = (doc) => JSON.stringify(doc, null, 2) + LF;
const cell = (v) => String(v === null || v === undefined ? "" : v).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const table = (head, rows) => [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join(LF);
const cents = (text) => money.render(money.parse(text), 2);
const micro = (text) => (/^\d/.test(text) ? money.render(money.parse(text), 6) : text);
const usd = (text) => `USD ${cents(text)}`;
const diffText = (d) => { const n = d ? d.differences : 0; return `${n} ${n === 1 ? "difference" : "differences"}`; };
const ne = (n) => `not estimated (${n.missing})`;

// ---------- Accounts table (FR-3, DD-17) ----------

function accountsTable(accounts) {
  const rows = (accounts && Array.isArray(accounts.accounts) ? accounts.accounts : []).map((a) => [a.label, a.profile, a.region, a.ownership, (a.modes || []).join(", ")]);
  if (rows.length === 0) return "_No account recorded: runs without `--profile` record none._";
  return table(["Label", "Profile", "Region", "Ownership", "Modes run"], rows);
}

// ---------- inventory.md ----------

function inventoryMd({ today, sources, live }) {
  const out = [`# Inventory`, "", `Generated (UTC): ${today}`, ""];
  out.push(table(["Source", "Kind", "Status", "Reason"], sources.map((s) => [s.path, s.kind, s.status, s.reason || ""])));
  if (live && live.status === "run") {
    // DD-28: one closest-source line per stack, and that stack's live-only resources against it, as a fact about the diff.
    out.push("", "## Live drift", "");
    for (const c of live.closestByStack || []) {
      const d = (live.drift || []).find((x) => x.stack === c.stack && x.source === c.source);
      out.push(`- Stack ${c.stack}: closest source ${c.source} (${diffText(d)})`);
      for (const x of d ? d.liveNotInIac.filter((r) => r.costRelevant) : []) out.push(`  - live only, cost-relevant: ${x.logicalId} (${x.ResourceType})`);
    }
  }
  for (const s of sources.filter((x) => x.status === "read")) {
    out.push("", `## ${s.path}`, "");
    out.push(table(["logicalId", "ResourceType", "ruleKey", "costClass"], (s.resources || []).map((r) => [r.logicalId, r.ResourceType, r.ruleKey || "", r.costClass])));
  }
  return out.join(LF) + LF;
}

// ---------- cost-model.md ----------

function costModelMd() {
  return (
    [
      "# Cost model",
      "",
      "Every figure comes from `scripts/finops.cjs`; nothing here is written by the model.",
      "",
      "## Basis",
      "",
      `- ${estimate.BASIS}`,
      "- Prices come from the AWS Price List (`prices.json`); the price date is in every estimate header. Older than 30 days: the header warns.",
      "- Money is exact decimal arithmetic; it is rounded once, half-up, when shown: monthly to cents, per operation to 6 decimals.",
      "- A month is 730 hours.",
      "",
      "## Cost classes",
      "",
      "- Fixed: does not change with volume (instance hours, provisioned storage, NAT gateway hours, endpoint hours, declared baseline quantities).",
      "- Variable: scales with the declared monthly volume of an operation (Lambda requests and GB-seconds, API requests, tokens).",
      "- A resource, driver or input without a price or an assumption is listed `not estimated` with the missing input named. It is never counted as zero.",
      "",
      "## Formulas",
      "",
      "- Lambda requests = invocations per operation x operation volume. Lambda GB-seconds = invocations x average duration (ms) / 1000 x memory (MB) / 1024.",
      "- Bedrock input and output tokens are priced separately, per 1M tokens, at the model's scope (global or regional). Prompt-cache tokens are out of Phase 1.",
      "- Tiers: the monthly quantity of one price is summed across every line first, the tiers are applied once to that total, and each line and operation receives the average rate.",
      `- Variable cost per operation = sum over lines of (quantity per operation x average rate).`,
      `- ${estimate.FORMULA}`,
      "",
      "## Not estimated in Phase 1",
      "",
      "- CloudFront (priced by edge location, not Region).",
      "- RDS Multi-AZ, and RDS storage other than an explicit gp2.",
      "- Any resource type outside the coverage table.",
      "",
    ].join(LF)
  );
}

// ---------- estimates/<date>.md ----------

function estimateMd(doc) {
  const out = [`# Estimate`, "", `Generated (UTC): ${doc.generatedAt}`, "", `Source: ${doc.source}`];
  if (doc.environment) out.push(`Environment: ${doc.environment}`);
  out.push(`Currency: ${doc.currency}`, `Prices fetched: ${doc.pricesFetchedAt || "no price used"}`);
  if (doc.pricesWarning) out.push(`WARNING: ${doc.pricesWarning}`);
  out.push("", doc.basis, "", doc.formula);
  for (const note of doc.priceNotes || []) out.push("", `Note: ${note}`);
  for (const sc of doc.scenarios) {
    out.push("", `## Scenario ${sc.name}`, "");
    out.push(table(["Monthly", "USD"], [["Fixed", cents(sc.fixedMonthly)], ["Variable", cents(sc.variableMonthly)], ["Total", cents(sc.totalMonthly)]]));
    out.push("", `Summed monthly volume: ${sc.summedVolume}`, "");
    out.push(table(["Operation", "Volume/month", "Variable per op (USD)", "Fully-loaded per op (USD)"], sc.operations.map((o) => [o.name, o.volume === null ? `not estimated (missing: ${o.name} monthly volume)` : o.volume, micro(o.variablePerOp), micro(o.fullyLoadedPerOp)])));
    out.push("", "### Lines", "");
    out.push(
      table(
        ["ResourceType", "logicalId", "ServiceName", "RegionId", "SkuId", "PricingUnit", "PricingQuantity", "ListUnitPrice", "ListCost", "ChargeCategory", "Assumption", "Price"],
        sc.lines.map((l) => [l.ResourceType || "", l.logicalId, l.ServiceName, l.RegionId, l.SkuId || "", l.PricingUnit, l.PricingQuantity, l.ListUnitPrice, cents(l.ListCost), l.ChargeCategory, l.assumptionRef, l.priceRef]),
      ),
    );
    out.push("", "### Not estimated", "");
    if (sc.notEstimated.length === 0) out.push("None.");
    else for (const n of sc.notEstimated) out.push(`- ${n.logicalId}${n.driver ? ` / ${n.driver}` : ""}: ${ne(n)}`);
  }
  return out.join(LF) + LF;
}

// ---------- tagging-plan.md (FR-13, DD-25) ----------

const ENV_TOKENS = ["dev", "test", "qa", "staging", "prod", "production"];
const OWNER = "<set by owner>";
const kebab = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const safeValue = (v) => (v && redact.scan(v).length === 0 ? v : OWNER);

function projectName({ packageName, targetName }) {
  const raw = typeof packageName === "string" && packageName !== "" ? packageName.replace(/^@[^/]+\//, "") : targetName;
  return safeValue(kebab(raw || ""));
}

// -> [{ module, env, project }] one per live stack, else one per readable source (DD-25).
function proposals({ packageName, targetName, sources, liveStacks, environment }) {
  const project = projectName({ packageName, targetName });
  const envOf = (name) => {
    const tok = String(name || "").toLowerCase().split("-").find((t) => ENV_TOKENS.includes(t));
    if (tok) return tok;
    const fromParam = typeof environment === "string" ? kebab(environment) : "";
    return ENV_TOKENS.includes(fromParam) ? fromParam : OWNER;
  };
  if (liveStacks && liveStacks.length > 0) return liveStacks.map((n) => ({ project, env: safeValue(envOf(n)), module: safeValue(kebab(n)) }));
  return sources
    .filter((s) => s.status === "read")
    .map((s) => ({ project, env: safeValue(envOf("")), module: safeValue(kebab(path.basename(s.path, path.extname(s.path)))) }));
}

function taggingPlanMd(input) {
  const rows = proposals(input).map((p) => [p.module, p.project, p.env, "proposed"]);
  return (
    [
      "# Tagging plan",
      "",
      "Documentation only. This run edited no IaC, called no tagging API and activated no cost allocation tag.",
      "",
      "## Convention",
      "",
      "- `akili:project`: the project the resource belongs to.",
      "- `akili:env`: the environment (dev, test, qa, staging, prod).",
      "- `akili:module`: the stack or module that owns the resource.",
      "",
      "## Proposed values",
      "",
      table(["akili:module", "akili:project", "akili:env", "State"], rows),
      "",
      `A value of ${OWNER} means the inputs did not settle it; the owner chooses.`,
      "",
      "## What applying this would change",
      "",
      "Each item is a separate future change and needs the owner's explicit approval before anyone makes it.",
      "",
      "1. IaC edits: add the three tags to the stacks or resources in the sources above.",
      "2. Cost allocation tag activation: activate `akili:project`, `akili:env` and `akili:module` as cost allocation tags in the billing account.",
      "3. Backfill: tag the resources that already exist and are not redeployed.",
      "",
    ].join(LF)
  );
}

// ---------- README.md ----------

// Union of every scenario's not-estimated entries, deduped by (logicalId, driver, missing). An entry absent from some
// scenario carries the scenario names it applies to. Order: first appearance.
function missingInputs(scenarios) {
  const byKey = new Map();
  for (const sc of scenarios) {
    for (const n of sc.notEstimated) {
      const key = JSON.stringify([n.logicalId, n.driver || "", n.missing]);
      if (!byKey.has(key)) byKey.set(key, { entry: n, scenarios: [] });
      byKey.get(key).scenarios.push(sc.name);
    }
  }
  return [...byKey.values()].map(({ entry, scenarios: names }) => ({ ...entry, scenarios: names.length === scenarios.length ? null : names }));
}

function readmeMd({ today, sources, accounts, doc, skeletonCreated, live }) {
  const out = ["# FinOps", "", `Generated (UTC): ${today}`, "", "## Summary", ""];
  if (doc) {
    out.push(`- Estimate source: ${doc.source}`, `- Prices fetched: ${doc.pricesFetchedAt || "no price used"}`);
    if (doc.pricesWarning) out.push(`- WARNING: ${doc.pricesWarning}`);
    for (const sc of doc.scenarios) out.push(`- Scenario ${sc.name}: fixed ${usd(sc.fixedMonthly)}, variable ${usd(sc.variableMonthly)}, total ${usd(sc.totalMonthly)} per month; ${sc.notEstimated.length} not estimated`);
  } else out.push("- Inventory only: no estimate in this run.");
  if (live && live.status === "run") {
    // DD-28: one closest-source line per stack; the live-only lists are in inventory.md.
    for (const c of live.closestByStack || []) {
      const d = (live.drift || []).find((x) => x.stack === c.stack && x.source === c.source);
      out.push(`- Stack ${c.stack}: closest source ${c.source} (${diffText(d)}); live-only resources: inventory.md, Live drift`);
    }
  }
  out.push("", "## Accounts", "", accountsTable(accounts), "", "## Sources", "");
  out.push(table(["Source", "Kind", "Status"], sources.map((s) => [s.path, s.kind, s.status])));
  const skipped = sources.filter((s) => s.status !== "read");
  out.push("", "## Skipped items", "");
  if (skipped.length === 0) out.push("None.");
  else for (const s of skipped) out.push(`- ${s.path}: ${s.reason || "not read"}`);
  if (doc) {
    const missing = missingInputs(doc.scenarios);
    out.push("", "## Missing inputs", "");
    if (missing.length === 0) out.push("None.");
    else for (const n of missing) out.push(`- ${n.logicalId}${n.driver ? ` / ${n.driver}` : ""}: ${ne(n)}${n.scenarios ? ` (scenario: ${n.scenarios.join(", ")})` : ""}`);
  }
  out.push("", "## Next steps", "");
  if (skeletonCreated) out.push(`- Edit \`assumptions.json\`: every value starts as null and nothing is assumed for it.`);
  out.push("- Re-run the estimate after changing assumptions; prior dated estimates are kept.", "- Review `tagging-plan.md`: nothing in it has been applied.");
  return out.join(LF) + LF;
}

module.exports = { json, accountsTable, inventoryMd, costModelMd, estimateMd, taggingPlanMd, readmeMd, missingInputs, proposals };
