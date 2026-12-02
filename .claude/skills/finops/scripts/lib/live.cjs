"use strict";

// Live read and drift (design.md section 7, DD-12, DD-24; FR-5, FR-8).
//
//   readStack(client, { profile, region, name }) -> one stack, by exact name, through describe-stacks and
//     list-stack-resources only (get-template is never used). Never throws on an AWS failure: the result
//     is data (`status`, `line`, `fix`).
//   readStacks(client, { profile, region, names }) -> { stacks[], lines[] }; one stack failing does not stop
//     the others, an expired credential stops AWS work (FR-5).
//   drift(sourceResources, liveResources) -> { inIacNotLive[], liveNotInIac[], typeMismatch[] } by logical ID and type.
//   analyze(sources, stacks) -> { drift[] (one per source x ok stack), closestByStack[], closestSource } - per stack, the
//     fewest differences, a fact about the diff; closestSource only when exactly one stack was read (DD-28).
//
// Every string that reaches output passes redact.scrub; physical IDs never get this far (aws.cjs drops them).
// Maps keyed by target- or AWS-supplied strings are Map objects, never ordinary `{}` objects.

const redact = require("./redact.cjs");
const rules = require("./rules.cjs");

const IAM_REF = "the read-only policy in the skill's references/iam-readonly.md";
const NOT_RUN = "not run";

const safe = (s) => redact.scrub(String(s));

function line(status, name, profile, region, extra) {
  if (status === "not-found") return `not found: ${safe(name)} in ${safe(profile)}/${safe(region)}`;
  if (status === "denied") return `${NOT_RUN} — denied: ${extra}`;
  if (status === "expired-credentials") return `${NOT_RUN} — expired or invalid credentials`;
  return `${NOT_RUN} — ${status}`;
}

function failed(name, region, profile, res, op) {
  const status = res.code;
  const out = { name: safe(name), region: safe(region), status };
  const verify = `aws cloudformation describe-stacks --stack-name ${safe(name)} --region ${safe(region)} --profile ${safe(profile)}`;
  if (status === "denied") {
    out.action = res.action || op;
    out.line = line("denied", name, profile, region, out.action);
    out.fix = [`grant ${out.action} to the profile; see ${IAM_REF}`];
  } else if (status === "expired-credentials") {
    out.line = line(status, name, profile, region);
    out.fix = [`aws sso login --profile ${safe(profile)}`, "or aws configure (static keys)"];
  } else if (status === "not-found") {
    out.line = line(status, name, profile, region);
    out.fix = [`check the stack name and the region; the user runs: ${verify}`, "or pass the right --region"];
  } else {
    out.line = line(status === "no-cli" ? "AWS CLI missing" : status, name, profile, region);
    out.fix = status === "no-cli" ? ["install the AWS CLI v2; see the preflight fix"] : [`retry; then verify the read as the user: ${verify}`];
  }
  return out;
}

function readStack(client, { profile, region, name }) {
  const described = client.network("cloudformation", "describe-stacks", { profile, region, flags: { "stack-name": name } });
  if (!described.ok) return failed(name, region, profile, described, "cloudformation:DescribeStacks");
  const stacks = Array.isArray(described.data && described.data.Stacks) ? described.data.Stacks : [];
  const first = stacks[0];
  if (!first || first.StackStatus === "DELETE_COMPLETE") return failed(name, region, profile, { code: "not-found" });

  const listed = client.network("cloudformation", "list-stack-resources", { profile, region, flags: { "stack-name": name } });
  if (!listed.ok) return failed(name, region, profile, listed, "cloudformation:ListStackResources");
  const summaries = Array.isArray(listed.data && listed.data.StackResourceSummaries) ? listed.data.StackResourceSummaries : [];
  const resources = [];
  for (const s of summaries) {
    if (!s || typeof s.LogicalResourceId !== "string" || typeof s.ResourceType !== "string") continue;
    if (s.ResourceStatus === "DELETE_COMPLETE") continue;
    resources.push({ logicalId: safe(s.LogicalResourceId), ResourceType: safe(s.ResourceType) });
  }
  resources.sort((a, b) => rules.byteCompare(a.logicalId, b.logicalId) || rules.byteCompare(a.ResourceType, b.ResourceType));
  return { name: safe(name), region: safe(region), status: "ok", stackStatus: safe(first.StackStatus || ""), resources };
}

function readStacks(client, { profile, region, names }) {
  const stacks = [];
  const lines = [];
  let stopped = false;
  for (const name of names) {
    if (stopped) {
      const skipped = { name: safe(name), region: safe(region), status: "expired-credentials", line: line("expired-credentials", name, profile, region) };
      stacks.push(skipped);
      lines.push(skipped.line);
      continue;
    }
    const stack = readStack(client, { profile, region, name });
    stacks.push(stack);
    if (stack.status !== "ok") lines.push(stack.line);
    if (stack.status === "expired-credentials") stopped = true;
  }
  return { stacks, lines };
}

// ---------- drift ----------

const RANK = ["fixed", "mixed", "variable", "unknown", "free", "negligible-internal"];
// A live listing carries no properties, so the cost class of a live-only resource is the costliest the type can have:
// probe the type with each property value a rule selector reads (a VPC endpoint may be Interface, an HTTP API ...).
const PROBE_PROPS = [{}, { VpcEndpointType: "Interface" }, { ProtocolType: "HTTP" }];

function liveCost(type) {
  let best = "negligible-internal";
  for (const props of PROBE_PROPS) {
    const cls = rules.lookup("cfn", type, props, {}).costClass;
    if (RANK.indexOf(cls) < RANK.indexOf(best)) best = cls;
  }
  return { costClass: best, costRelevant: best !== "free" && best !== "negligible-internal" };
}

function byId(a, b) {
  return rules.byteCompare(a.logicalId, b.logicalId);
}

function drift(sourceResources, liveResources) {
  const iac = new Map();
  for (const r of sourceResources) {
    if (!iac.has(r.logicalId)) iac.set(r.logicalId, new Set());
    iac.get(r.logicalId).add(r.ResourceType);
  }
  const live = new Map();
  for (const r of liveResources) {
    if (!live.has(r.logicalId)) live.set(r.logicalId, new Set());
    live.get(r.logicalId).add(r.ResourceType);
  }
  const inIacNotLive = [];
  const liveNotInIac = [];
  const typeMismatch = [];
  for (const [id, types] of iac) {
    const there = live.get(id);
    if (!there) {
      for (const t of types) inIacNotLive.push({ logicalId: id, ResourceType: t });
    } else if (![...types].some((t) => there.has(t))) {
      typeMismatch.push({ logicalId: id, iacType: [...types].sort()[0], liveType: [...there].sort()[0] });
    }
  }
  for (const [id, types] of live) {
    if (iac.has(id)) continue;
    for (const t of types) liveNotInIac.push({ logicalId: id, ResourceType: t, ...liveCost(t) });
  }
  inIacNotLive.sort(byId);
  liveNotInIac.sort(byId);
  typeMismatch.sort(byId);
  return { inIacNotLive, liveNotInIac, typeMismatch };
}

// DD-28: every read source is diffed against every `ok` stack on its own (never the union of the stacks). Each stack
// names its closest source (fewest differences; ties by byte order of the path). The top-level `closestSource` is the
// one stack's closest source, and null when several stacks were read.
function analyze(sources, stacks) {
  const okStacks = stacks.filter((s) => s.status === "ok");
  const readSources = sources.filter((s) => s.status === "read");
  const out = [];
  for (const source of readSources) {
    for (const stack of okStacks) {
      const d = drift(source.resources || [], stack.resources || []);
      out.push({
        source: source.path,
        stack: stack.name,
        ...d,
        differences: d.inIacNotLive.length + d.liveNotInIac.length + d.typeMismatch.length,
      });
    }
  }
  const closestByStack = [];
  for (const stack of okStacks) {
    let best = null;
    for (const entry of out) {
      if (entry.stack !== stack.name) continue;
      if (best === null || entry.differences < best.differences || (entry.differences === best.differences && rules.byteCompare(entry.source, best.source) < 0)) best = entry;
    }
    if (best) closestByStack.push({ stack: stack.name, source: best.source });
  }
  return { drift: out, closestByStack, closestSource: okStacks.length === 1 && closestByStack.length === 1 ? closestByStack[0].source : null };
}

module.exports = { IAM_REF, readStack, readStacks, drift, analyze, liveCost };
