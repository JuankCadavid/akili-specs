"use strict";

// Terraform `show -json` output -> inventory rows (design.md DD-18, FR-7).
//
// A plan carries `planned_values`, a state carries `values`; both hold a `root_module`
// with `resources` and nested `child_modules`. Data sources (`mode: data`) are not
// billed and are skipped. The Terraform type maps to a ruleKey only for covered types
// (rules.cjs); everything else is `costClass: unknown`. Allowlisted properties are
// scrubbed (rules.projectProps), so a literal subnet list keeps its length but not its IDs.

const redact = require("./redact.cjs");
const rules = require("./rules.cjs");

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const has = (o, k) => isObject(o) && Object.prototype.hasOwnProperty.call(o, k);

function looksLikePlanOrState(doc) {
  return isObject(doc) && typeof doc.format_version === "string" && (isObject(doc.planned_values) || isObject(doc.values));
}

function walk(mod, rows, depth) {
  if (!isObject(mod) || depth > 70) return true;
  if (Array.isArray(mod.resources)) {
    for (const res of mod.resources) {
      if (!isObject(res) || typeof res.type !== "string") return false;
      if (res.mode === "data") continue;
      const address = typeof res.address === "string" ? res.address : `${res.type}.${typeof res.name === "string" ? res.name : "unnamed"}`;
      const values = isObject(res.values) ? res.values : Object.create(null);
      const info = rules.lookup("tf", res.type, values, {});
      rows.push({
        logicalId: redact.scrub(address),
        ResourceType: redact.scrub(res.type),
        ruleKey: info.ruleKey,
        costClass: info.costClass,
        properties: rules.projectProps(values, info.allow),
        parameterDeps: [],
      });
    }
  }
  if (Array.isArray(mod.child_modules)) {
    for (const child of mod.child_modules) if (!walk(child, rows, depth + 1)) return false;
  }
  return true;
}

// extract(doc) -> { resources } | { malformed: true }
function extract(doc) {
  const root = has(doc, "planned_values") && isObject(doc.planned_values) ? doc.planned_values : doc.values;
  const rows = [];
  if (isObject(root) && !walk(root.root_module, rows, 0)) return { malformed: true };
  rows.sort((a, b) => rules.byteCompare(a.logicalId, b.logicalId));
  return { resources: rows };
}

module.exports = { looksLikePlanOrState, extract };
