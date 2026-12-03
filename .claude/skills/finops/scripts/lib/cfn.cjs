"use strict";

// CloudFormation / SAM / CDK-synth / Serverless-packaged templates -> inventory rows
// (design.md section 7, DD-3, DD-5, DD-19, FR-7).
//
// extract(doc, ctx) takes a parsed tree (null-prototype maps, from JSON or yaml.cjs):
//   ctx.paramDocs() -> [{ doc }] parameter files next to the template, path-sorted (read lazily)
// and returns { resources, parameterCounts?, unresolvedParameters? } or { malformed: true }
// when a resource has no usable `Type` (the whole file is then `not read`: never a partial list).
//
// A row carries logical ID, type, rule, cost class, allowlisted (scrubbed) properties and
// the names of the template parameters those properties reference. Parameter values never
// reach the output: only a count per environment (DD-19, FR-7 "Parameter-dependent multiplier").

const redact = require("./redact.cjs");
const rules = require("./rules.cjs");

const SAM_TRANSFORM = "AWS::Serverless-2016-10-31";
const MAX_WALK = 70;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const has = (o, k) => isObject(o) && Object.prototype.hasOwnProperty.call(o, k);

function isSam(doc) {
  const t = has(doc, "Transform") ? doc.Transform : undefined;
  return t === SAM_TRANSFORM || (Array.isArray(t) && t.includes(SAM_TRANSFORM));
}

// A CloudFormation-shaped document: a `Resources` map in which some entry has a `Type` containing `::`.
function looksLikeTemplate(doc) {
  if (!has(doc, "Resources") || !isObject(doc.Resources)) return false;
  const entries = Object.keys(doc.Resources).map((k) => doc.Resources[k]);
  if (entries.some((e) => isObject(e) && typeof e.Type === "string" && e.Type.includes("::"))) return true;
  return entries.length === 0 && (has(doc, "AWSTemplateFormatVersion") || has(doc, "Transform"));
}

// ---------- parameter dependencies and counts (DD-19) ----------

function collectRefs(value, declared, found, depth) {
  if (depth > MAX_WALK) return;
  if (Array.isArray(value)) {
    for (const v of value) collectRefs(v, declared, found, depth + 1);
  } else if (isObject(value)) {
    for (const key of Object.keys(value)) {
      const v = value[key];
      if (key === "Ref" && typeof v === "string" && declared.has(v)) found.add(v);
      if (key === "Fn::Sub") {
        const text = Array.isArray(v) ? v[0] : v;
        if (typeof text === "string") for (const m of text.matchAll(/\$\{([A-Za-z0-9]+)\}/g)) if (declared.has(m[1])) found.add(m[1]);
      }
      collectRefs(v, declared, found, depth + 1);
    }
  }
}

const flatValid = (o) => isObject(o) && Object.keys(o).every((k) => !isObject(o[k]));

// [[env, value], ...] for `name` in one parameter document; [] when the shape is unusable or does not name it.
function valuesFor(doc, name) {
  const fromList = (list) => {
    if (!list.every((i) => isObject(i) && typeof i.ParameterKey === "string")) return [];
    const item = list.find((i) => i.ParameterKey === name);
    return item ? [["default", item.ParameterValue]] : [];
  };
  const fromFlat = (o) => (flatValid(o) && has(o, name) ? [["default", o[name]]] : []);
  if (Array.isArray(doc)) return fromList(doc);
  if (!isObject(doc)) return [];
  if (has(doc, "Parameters") && (Array.isArray(doc.Parameters) || isObject(doc.Parameters))) {
    return Array.isArray(doc.Parameters) ? fromList(doc.Parameters) : fromFlat(doc.Parameters);
  }
  const keys = Object.keys(doc);
  if (keys.length > 0 && keys.every((k) => isObject(doc[k]))) {
    return keys.filter((env) => has(doc[env], name)).map((env) => [env, doc[env][name]]);
  }
  return fromFlat(doc);
}

// An array counts its items; a string counts its comma-separated items, empty ones dropped. Nothing else counts.
function countOf(value) {
  if (Array.isArray(value)) return value.length;
  if (typeof value === "string") return value.split(",").map((s) => s.trim()).filter((s) => s !== "").length;
  return null;
}

function resolveParameters(names, paramDocs) {
  const byEnv = new Map();
  const unresolved = [];
  for (const name of names) {
    let any = false;
    for (const { doc } of paramDocs) {
      for (const [env, value] of valuesFor(doc, name)) {
        const n = countOf(value);
        if (n === null) continue;
        const key = redact.scrub(env);
        if (!byEnv.has(key)) byEnv.set(key, new Map());
        if (!byEnv.get(key).has(name)) byEnv.get(key).set(name, n);
        any = true;
      }
      if (any) break;
    }
    if (!any) unresolved.push(name);
  }
  let counts;
  if (byEnv.size > 0) {
    counts = Object.create(null);
    for (const env of [...byEnv.keys()].sort(rules.byteCompare)) {
      counts[env] = Object.create(null);
      for (const name of [...byEnv.get(env).keys()].sort(rules.byteCompare)) counts[env][name] = byEnv.get(env).get(name);
    }
  }
  return { counts, unresolved };
}

// ---------- rows ----------

function makeRow(logicalId, type, ruleInfo, properties, deps, extra) {
  const row = {
    logicalId: redact.scrub(logicalId),
    ResourceType: redact.scrub(type),
    ruleKey: ruleInfo.ruleKey,
    costClass: ruleInfo.costClass,
    properties,
    parameterDeps: deps,
  };
  return Object.assign(row, extra);
}

function extract(doc, ctx) {
  const sam = isSam(doc);
  const declared = new Set(isObject(doc.Parameters) ? Object.keys(doc.Parameters) : []);
  const globalsFn = sam && isObject(doc.Globals) && isObject(doc.Globals.Function) ? doc.Globals.Function : null;
  const rows = [];
  const allDeps = new Set();
  const implicit = { rest: [], http: [] };

  const project = (type, raw, cdkPath) => {
    const info = rules.lookup("cfn", type, raw, { cdkPath });
    const properties = rules.projectProps(raw, info.allow);
    const found = new Set();
    collectRefs(properties, declared, found, 0);
    const deps = [...found].sort(rules.byteCompare);
    for (const d of deps) allDeps.add(d);
    return { info, properties, deps };
  };

  for (const logicalId of Object.keys(doc.Resources)) {
    const entry = doc.Resources[logicalId];
    if (!isObject(entry) || typeof entry.Type !== "string") return { malformed: true };
    const type = entry.Type;
    let raw = isObject(entry.Properties) ? entry.Properties : Object.create(null);
    if (sam && type === "AWS::Serverless::Function") {
      if (globalsFn) raw = Object.assign(Object.create(null), globalsFn, raw);
      collectImplicitApis(logicalId, raw, implicit);
    }
    const cdkPath = isObject(entry.Metadata) ? entry.Metadata["aws:cdk:path"] : undefined;
    const { info, properties, deps } = project(type, raw, cdkPath);
    rows.push(makeRow(logicalId, type, info, properties, deps, typeof entry.Condition === "string" ? { conditional: true } : null));
  }

  if (sam) {
    const taken = new Set(Object.keys(doc.Resources));
    const derive = (id, type, raw, from) => {
      if (from.length === 0 || taken.has(id)) return;
      const { info, properties, deps } = project(type, raw, undefined);
      const sorted = [...new Set(from.map((f) => redact.scrub(f)))].sort(rules.byteCompare);
      rows.push(makeRow(id, type, info, properties, deps, { derived: { from: sorted, rule: "sam-implicit-api" } }));
    };
    derive("ServerlessRestApi", "AWS::ApiGateway::RestApi", Object.create(null), implicit.rest);
    const httpProps = Object.create(null);
    httpProps.ProtocolType = "HTTP";
    derive("ServerlessHttpApi", "AWS::ApiGatewayV2::Api", httpProps, implicit.http);
  }

  rows.sort((a, b) => rules.byteCompare(a.logicalId, b.logicalId));
  const out = { resources: rows };
  if (allDeps.size > 0) {
    const { counts, unresolved } = resolveParameters([...allDeps].sort(rules.byteCompare), ctx.paramDocs());
    if (counts) out.parameterCounts = counts;
    if (unresolved.length > 0) out.unresolvedParameters = unresolved;
  }
  return out;
}

// SAM: an `Api` event without RestApiId (or `HttpApi` without ApiId) creates the implicit ServerlessRestApi (ServerlessHttpApi).
function collectImplicitApis(fnId, props, implicit) {
  if (!isObject(props.Events)) return;
  for (const name of Object.keys(props.Events)) {
    const ev = props.Events[name];
    if (!isObject(ev) || typeof ev.Type !== "string") continue;
    const evProps = isObject(ev.Properties) ? ev.Properties : {};
    if (ev.Type === "Api" && !has(evProps, "RestApiId")) implicit.rest.push(fnId);
    if (ev.Type === "HttpApi" && !has(evProps, "ApiId")) implicit.http.push(fnId);
  }
}

module.exports = { isSam, looksLikeTemplate, resolveParameters, extract };
