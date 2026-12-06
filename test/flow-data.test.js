"use strict";

// Data-model gate for the AKILI flow figure (assets/flow/akili-flow.json).
//
// One data file is the only input of every flow figure. This suite pins it to
// the repository: every command file is a node, the edge set is the confirmed
// route set, every edge and level-2 item quotes the text that states it, and
// the authored layouts of the three levels fit their canvas without overlap.
//
// Every rule is a pure function of the data, so the falsifier tests at the
// end run the same rule on a mutated in-memory copy and assert it reports a
// failure. Node built-ins only, no dependency.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA_REL = "assets/flow/akili-flow.json";
const SCHEMA_REL = "assets/flow/akili-flow-schema.json";
const readRaw = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const read = (rel) => readRaw(rel).replace(/\r\n/g, "\n");
const DATA = JSON.parse(readRaw(DATA_REL));
const SCHEMA = JSON.parse(readRaw(SCHEMA_REL));
const COMMAND_FILES = fs.readdirSync(path.join(ROOT, ".claude/commands"))
  .filter((f) => /^akili-.+\.md$/.test(f)).sort();

const clone = (v) => JSON.parse(JSON.stringify(v));
const norm = (s) => String(s).replace(/\s+/g, " ").trim();
const EDGE_TYPES = ["sequence", "feedback", "bug", "escalation", "remediation", "seed", "resume", "platform"];
const SPEC_ROOT = "docs/" + "specs/";
const ALLOWED_ROOTS = [".claude/commands/", ".claude/skills/", "docs/", "assets/"];

// ---------------------------------------------------------------- validator
// A small JSON Schema validator for exactly the keywords the schema file uses.
// A keyword it does not know throws, so nothing in the schema is skipped.

const ANNOTATIONS = new Set(["$schema", "$id", "title", "description", "$defs"]);
const KEYWORDS = new Set(["$ref", "type", "enum", "const", "pattern", "minLength", "maxLength", "minimum",
  "multipleOf", "minItems", "maxItems", "required", "properties", "additionalProperties", "items"]);

function typeOf(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (Number.isInteger(v)) return "integer";
  return typeof v;
}

function validate(schema, value, root, at = "$") {
  const errs = [];
  for (const key of Object.keys(schema)) {
    if (!ANNOTATIONS.has(key) && !KEYWORDS.has(key)) throw new Error(`schema keyword not supported by the test validator: ${key}`);
  }
  if (schema.$ref !== undefined) {
    const target = schema.$ref.replace(/^#\//, "").split("/").reduce((o, k) => (o === undefined ? o : o[k]), root);
    if (target === undefined) throw new Error(`unresolved $ref ${schema.$ref}`);
    return validate(target, value, root, at);
  }
  const t = typeOf(value);
  if (schema.type !== undefined) {
    const ok = schema.type === t || (schema.type === "number" && t === "integer");
    if (!ok) return [`${at}: expected ${schema.type}, got ${t}`];
  }
  if (schema.enum !== undefined && !schema.enum.some((e) => e === value)) errs.push(`${at}: ${JSON.stringify(value)} is not one of ${JSON.stringify(schema.enum)}`);
  if (schema.const !== undefined && schema.const !== value) errs.push(`${at}: expected const ${JSON.stringify(schema.const)}`);
  if (t === "string") {
    if (schema.pattern !== undefined && !new RegExp(schema.pattern).test(value)) errs.push(`${at}: "${value}" does not match ${schema.pattern}`);
    if (schema.minLength !== undefined && value.length < schema.minLength) errs.push(`${at}: shorter than ${schema.minLength}`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errs.push(`${at}: longer than ${schema.maxLength}`);
  }
  if (t === "integer" || t === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) errs.push(`${at}: ${value} is below ${schema.minimum}`);
    if (schema.multipleOf !== undefined && value % schema.multipleOf !== 0) errs.push(`${at}: ${value} is not a multiple of ${schema.multipleOf}`);
  }
  if (t === "array") {
    if (schema.minItems !== undefined && value.length < schema.minItems) errs.push(`${at}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errs.push(`${at}: more than ${schema.maxItems} items`);
    if (schema.items !== undefined) value.forEach((item, i) => errs.push(...validate(schema.items, item, root, `${at}[${i}]`)));
  }
  if (t === "object") {
    for (const req of schema.required || []) if (!(req in value)) errs.push(`${at}: missing required key "${req}"`);
    const props = schema.properties || {};
    for (const key of Object.keys(value)) {
      if (key in props) errs.push(...validate(props[key], value[key], root, `${at}.${key}`));
      else if (schema.additionalProperties === false) errs.push(`${at}: unknown key "${key}"`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
        errs.push(...validate(schema.additionalProperties, value[key], root, `${at}.${key}`));
      } else errs.push(`${at}: unknown key "${key}" (the schema must close this object)`);
    }
  }
  return errs;
}

// -------------------------------------------------------------------- rules
// Each rule returns a list of failure strings; an empty list is a pass.

function schemaErrors(data) {
  return validate(SCHEMA, data, SCHEMA);
}

function commandNodeErrors(data, files) {
  const errs = [];
  const stems = files.map((f) => f.replace(/\.md$/, ""));
  const commandNodes = data.nodes.filter((n) => n.kind === "command");
  for (const stem of stems) {
    const hits = commandNodes.filter((n) => n.command === stem);
    if (hits.length !== 1) errs.push(`no command node (or more than one) for file ${stem}.md: found ${hits.length}`);
  }
  for (const n of commandNodes) {
    if (!stems.includes(n.command)) errs.push(`command node ${n.id} names ${n.command}, which has no file in .claude/commands/`);
    if (n.id !== String(n.command).replace(/^akili-/, "")) errs.push(`command node ${n.id}: id is not the command stem without akili-`);
    if (n.doc !== `docs/commands/${n.command}.md`) errs.push(`command node ${n.id}: doc is ${n.doc}, expected docs/commands/${n.command}.md`);
    else if (!fs.existsSync(path.join(ROOT, n.doc))) errs.push(`command node ${n.id}: reference page ${n.doc} does not exist`);
  }
  for (const n of data.nodes) {
    if (n.kind !== "command" && "command" in n) errs.push(`node ${n.id} is not a command node but carries a command field`);
    if (n.doc && !fs.existsSync(path.join(ROOT, n.doc))) errs.push(`node ${n.id}: reference page ${n.doc} does not exist`);
  }
  return errs;
}

function integrityErrors(data) {
  const errs = [];
  const dupes = (items, kind, key) => {
    const byId = new Map();
    for (const it of items) byId.set(it.id, [...(byId.get(it.id) || []), it]);
    for (const [id, group] of byId) {
      if (group.length < 2) continue;
      const where = group.map((g) => g[key]).filter((v) => v !== undefined);
      if (key && new Set(where).size > 1) errs.push(`${kind} ${id} belongs to more than one ${key} (${where.join(", ")})`);
      else errs.push(`${kind} id ${id} is not unique`);
    }
  };
  dupes(data.tracks, "track", null);
  dupes(data.nodes, "node", "track");
  dupes(data.edges, "edge", null);
  const trackIds = new Set(data.tracks.map((t) => t.id));
  const nodeIds = new Set(data.nodes.map((n) => n.id));
  for (const n of data.nodes) if (!trackIds.has(n.track)) errs.push(`node ${n.id} is in track ${n.track}, which does not exist`);
  const endpoint = (id) => (id.startsWith("track:") ? trackIds.has(id.slice(6)) : nodeIds.has(id));
  for (const e of data.edges) {
    if (!endpoint(e.from)) errs.push(`edge ${e.id}: from ${e.from} is not an existing node or track`);
    if (!endpoint(e.to)) errs.push(`edge ${e.id}: to ${e.to} is not an existing node or track`);
    if (!EDGE_TYPES.includes(e.type)) errs.push(`edge ${e.id}: type ${e.type} is not one of the eight`);
    if (!Array.isArray(e.evidence) || e.evidence.length < 1) errs.push(`edge ${e.id}: no evidence entry`);
    if (e.bidirectional && (e.evidence || []).length < 2) errs.push(`edge ${e.id}: a bidirectional edge needs one evidence entry per direction`);
  }
  const touched = new Set(data.edges.flatMap((e) => [e.from, e.to]));
  for (const n of data.nodes) {
    if (n.standalone) {
      if (!n.standaloneReason) errs.push(`node ${n.id} is standalone without a standaloneReason`);
      if (touched.has(n.id)) errs.push(`node ${n.id} is standalone but has an edge`);
    } else if (n.kind !== "platform" && !touched.has(n.id)) errs.push(`node ${n.id} has no edge and is not standalone`);
  }
  return errs;
}

function lineNumberErrors(strings) {
  const errs = [];
  for (const s of strings) {
    if (/\.[a-z]{1,4}:\d+/i.test(s) || /\blines?\s+\d+/i.test(s) || /#L\d+/.test(s) || /\bL\d{2,}\b/.test(s)) errs.push(`line-number pointer in "${s.slice(0, 60)}"`);
  }
  return errs;
}

function allEvidence(data) {
  const out = [];
  for (const e of data.edges) e.evidence.forEach((ev, i) => out.push({ where: `edge ${e.id}[${i}]`, ...ev }));
  for (const n of data.nodes) (n.details || []).forEach((d, i) => out.push({ where: `detail ${n.id}[${i}] (${d.label})`, node: n, ...d.evidence }));
  return out;
}

function quoteErrors(data) {
  const errs = [];
  for (const ev of allEvidence(data)) {
    const { where, source, quote } = ev;
    if (!ALLOWED_ROOTS.some((r) => source.startsWith(r)) || source.startsWith(SPEC_ROOT) || source.includes("..")) {
      errs.push(`${where}: source ${source} is outside the allowed roots`);
      continue;
    }
    const abs = path.join(ROOT, source);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      errs.push(`${where}: source file ${source} does not exist`);
      continue;
    }
    const text = read(source);
    const q = norm(quote);
    const isHeading = /^#{1,6} /.test(q) && text.split("\n").some((line) => norm(line) === q);
    if (!isHeading && q.length < 20) {
      errs.push(`${where}: quote "${q}" is shorter than 20 characters and is not a whole heading line`);
      continue;
    }
    if (!norm(text).includes(q)) errs.push(`${where}: quote not found in ${source}: "${q.slice(0, 70)}"`);
    if (ev.node && ev.node.kind === "command" && source !== `.claude/commands/${ev.node.command}.md`) {
      errs.push(`${where}: a command detail must quote its own command file, not ${source}`);
    }
  }
  errs.push(...lineNumberErrors(allEvidence(data).flatMap((ev) => [ev.source, ev.quote])));
  return errs;
}

function detailErrors(data) {
  const errs = [];
  for (const n of data.nodes) {
    if (n.kind === "platform") {
      if (n.details) errs.push(`platform node ${n.id} carries details`);
      continue;
    }
    if (!n.details || n.details.length < 3) errs.push(`node ${n.id}: fewer than 3 level-2 items`);
    for (const d of n.details || []) {
      if (d.type === "skill" && !fs.existsSync(path.join(ROOT, ".claude/skills", d.label, "SKILL.md"))) {
        errs.push(`detail ${n.id}/${d.label}: no skill folder .claude/skills/${d.label}/`);
      }
      if (d.type === "skill" && !norm(d.evidence.quote).toLowerCase().includes(d.label.toLowerCase())) {
        errs.push(`detail ${n.id}/${d.label}: the quote does not contain the skill name, so it does not prove the item`);
      }
    }
  }
  return errs;
}

// The confirmed route set, written out independently of the data file.
const EXPECTED_EDGES = [
  ["constitution", "propose", "sequence"], ["propose", "specify", "sequence"], ["specify", "execute", "sequence"],
  ["execute", "test", "sequence"], ["test", "validate", "sequence"], ["validate", "archive", "sequence"],
  ["archive", "kaizen", "feedback"], ["kaizen", "propose", "feedback"],
  ["security", "propose", "bug"], ["review", "propose", "bug"],
  ["review", "security", "escalation"], ["quick", "specify", "escalation"], ["quick", "propose", "escalation"], ["propose", "quick", "escalation"],
  ["audit", "propose", "remediation"], ["audit", "quick", "remediation"], ["audit", "constitution", "remediation"], ["execute", "specify", "remediation"],
  ["resume", "track:loop", "resume"], ["constitution", "marketing", "seed"],
  ["ci", "review", "platform"], ["routing", "execute", "platform"], ["routing", "test", "platform"], ["panel", "track:loop", "platform"],
].map((e) => e.join(">")).sort();

const EXPECTED_LABELS = {
  "kaizen>propose": "next spec starts smarter",
  "security>propose": "confirmed finding → Bug Track",
  "execute>specify": "Pivot",
  "constitution>marketing": "PRD ↔ brand voice · angles",
};

function routeSetErrors(data) {
  const errs = [];
  const got = data.edges.map((e) => [e.from, e.to, e.type].join(">")).sort();
  for (const e of EXPECTED_EDGES) if (!got.includes(e)) errs.push(`confirmed route missing: ${e}`);
  for (const g of got) if (!EXPECTED_EDGES.includes(g)) errs.push(`route not in the confirmed set: ${g}`);
  const evidenceCount = data.edges.reduce((a, e) => a + e.evidence.length, 0);
  if (evidenceCount !== 25) errs.push(`expected 25 evidence entries, found ${evidenceCount}`);
  for (const e of data.edges) {
    const key = `${e.from}>${e.to}`;
    if (EXPECTED_LABELS[key] !== undefined && e.label !== EXPECTED_LABELS[key]) errs.push(`edge ${e.id}: label is ${JSON.stringify(e.label)}, expected ${JSON.stringify(EXPECTED_LABELS[key])}`);
    if (EXPECTED_LABELS[key] === undefined && e.label !== undefined) errs.push(`edge ${e.id}: unexpected label ${JSON.stringify(e.label)}`);
    if (Boolean(e.bidirectional) !== (key === "constitution>marketing")) errs.push(`edge ${e.id}: bidirectional flag is wrong`);
  }
  const standalone = data.nodes.filter((n) => n.standalone).map((n) => n.id).sort();
  if (standalone.join() !== "finops,seo") errs.push(`standalone nodes are [${standalone}], expected [finops,seo]`);
  return errs;
}

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function boxErrors(label, boxes, canvas) {
  const errs = [];
  const ids = Object.keys(boxes);
  for (const id of ids) {
    const b = boxes[id];
    if (b.x < 0 || b.y < 0 || b.x + b.w > canvas.width || b.y + b.h > canvas.height) {
      errs.push(`${label}: box ${id} (${b.x},${b.y},${b.w},${b.h}) is outside the ${canvas.width}x${canvas.height} canvas`);
    }
  }
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      if (overlaps(boxes[ids[i]], boxes[ids[j]])) errs.push(`${label}: boxes ${ids[i]} and ${ids[j]} overlap`);
    }
  }
  return errs;
}

function pathErrors(label, paths, canvas, expectedKeys) {
  const errs = [];
  const got = Object.keys(paths).sort();
  if (got.join() !== [...expectedKeys].sort().join()) errs.push(`${label}: edge paths [${got}] do not match the expected keys [${[...expectedKeys].sort()}]`);
  for (const [k, p] of Object.entries(paths)) {
    for (const [x, y] of p.points) {
      if (x < 0 || y < 0 || x > canvas.width || y > canvas.height) errs.push(`${label}: path ${k} leaves the canvas at (${x},${y})`);
    }
  }
  return errs;
}

function layoutErrors(data) {
  const errs = [];
  const L = data.layout;
  const nodeIds = data.nodes.map((n) => n.id);
  const trackIds = data.tracks.map((t) => t.id);
  const trackOf = Object.fromEntries(data.nodes.map((n) => [n.id, n.track]));
  const pairKeys = new Set();
  for (const e of data.edges) {
    const a = trackOf[e.from];
    const b = e.to.startsWith("track:") ? e.to.slice(6) : trackOf[e.to];
    if (a !== b) pairKeys.add([a, b].sort().join("~"));
  }

  if (Object.keys(L[0].tracks).sort().join() !== [...trackIds].sort().join()) errs.push("L0: frames do not match the tracks");
  for (const t of data.tracks) {
    if (JSON.stringify(t.level0) !== JSON.stringify(L[0].tracks[t.id])) errs.push(`L0: track ${t.id} level0 box differs from layout 0`);
  }
  errs.push(...boxErrors("L0", L[0].tracks, L[0]));
  errs.push(...pathErrors("L0", L[0].edges, L[0], [...pairKeys]));

  const edgeIds = data.edges.map((e) => e.id);
  const L1 = L[1];
  if (Object.keys(L1.nodes).sort().join() !== [...nodeIds].sort().join()) errs.push("L1: node boxes do not match the nodes");
  errs.push(...boxErrors("L1", L1.nodes, L1));
  errs.push(...pathErrors("L1", L1.edges, L1, edgeIds));

  // L2: one expansion per node that has details; each is an override map over L1.
  const expandable = data.nodes.filter((n) => n.details && n.details.length).map((n) => n.id);
  const exps = L[2].expansions;
  for (const id of expandable) if (!exps[id]) errs.push(`L2: no expansion layout for node ${id}`);
  for (const id of Object.keys(exps)) {
    if (!expandable.includes(id)) { errs.push(`L2[${id}]: expansion for a node without details or that does not exist`); continue; }
    const ex = exps[id];
    const label = `L2[${id}]`;
    const frame = ex.nodes[id];
    if (!frame) { errs.push(`${label}: the expanded frame is missing from its own nodes`); continue; }
    if (frame.w !== 320 || frame.h !== 220) errs.push(`${label}: expanded frame is ${frame.w}x${frame.h}, expected 320x220`);
    if (!overlaps(frame, L1.nodes[id])) errs.push(`${label}: the frame does not grow from the node's level-1 box`);
    for (const k of Object.keys(ex.nodes)) if (!L1.nodes[k]) errs.push(`${label}: moved box ${k} is not a node`);
    for (const k of Object.keys(ex.edges)) if (!edgeIds.includes(k)) errs.push(`${label}: path override ${k} is not an edge`);
    errs.push(...boxErrors(label, { ...L1.nodes, ...ex.nodes }, L[2]));
    errs.push(...pathErrors(label, { ...L1.edges, ...ex.edges }, L[2], edgeIds));
  }
  return errs;
}

function descriptionErrors(data) {
  const errs = [];
  const d = data.description;
  const need = [
    ...data.nodes.filter((n) => n.kind === "command").map((n) => n.label),
    "Bug Track", "Kaizen", "Pivot", "escalat", "remediation", "Growth", "Platform", "stands alone",
  ];
  for (const term of need) if (!d.includes(term)) errs.push(`description does not mention "${term}"`);
  if (data.title !== "AKILI-SPECS methodology lifecycle") errs.push(`title is ${JSON.stringify(data.title)}`);
  if (data.schemaVersion !== "1.0.0") errs.push(`schemaVersion is ${data.schemaVersion}`);
  return errs;
}

function schemaClosedErrors(schema) {
  const errs = [];
  const walk = (s, at) => {
    if (!s || typeof s !== "object") return;
    if (s.type === "object" && s.properties && s.additionalProperties === undefined) errs.push(`${at}: object schema is not closed (no additionalProperties)`);
    for (const [k, v] of Object.entries(s)) {
      if (k === "properties" || k === "$defs") Object.entries(v).forEach(([n, sub]) => walk(sub, `${at}/${k}/${n}`));
      else if (k === "items" || k === "additionalProperties") walk(v, `${at}/${k}`);
    }
  };
  walk(schema, "#");
  return errs;
}

const expectClean = (errs) => assert.equal(errs.length, 0, `\n${errs.join("\n")}`);

// ----------------------------------------------------------- FR-1, FR-2, FR-3

test("FR-1 every command is a node: one command node per .claude/commands/akili-*.md, with an existing reference page", () => {
  expectClean(commandNodeErrors(DATA, COMMAND_FILES));
  assert.equal(DATA.nodes.filter((n) => n.kind === "command").length, 15);
  assert.equal(DATA.nodes.filter((n) => n.kind === "milestone").length, 1);
  assert.equal(DATA.nodes.filter((n) => n.kind === "platform").length, 5);
  assert.equal(DATA.nodes.length, 21);
  assert.equal(DATA.tracks.length, 8);
  assert.equal(DATA.edges.length, 24);
});

test("FR-1 graph integrity: unique ids, one track per node, existing endpoints, the eight edge types", () => {
  expectClean(integrityErrors(DATA));
});

test("FR-1 the file validates against akili-flow-schema.json, and the schema closes every object", () => {
  expectClean(schemaClosedErrors(SCHEMA));
  expectClean(schemaErrors(DATA));
  assert.equal(SCHEMA.$schema, "https://json-schema.org/draft/2020-12/schema");
});

test("FR-2 quotes resolve: every quote is verbatim in an allowed source, with no line numbers", () => {
  expectClean(quoteErrors(DATA));
  expectClean(lineNumberErrors([DATA.description, ...DATA.nodes.flatMap((n) => [n.label, n.sublabel, n.doc]), ...DATA.edges.map((e) => e.label || ""),
    ...DATA.nodes.flatMap((n) => (n.details || []).map((x) => x.label))]));
});

test("FR-2 the confirmed route set: exactly the 24 edges and 25 evidence entries, and level-2 skill folders exist", () => {
  expectClean(routeSetErrors(DATA));
  expectClean(detailErrors(DATA));
  const kinds = new Set(DATA.nodes.flatMap((n) => (n.details || []).map((d) => d.type)));
  assert.deepEqual([...kinds].sort(), ["artifact", "gate", "role", "skill"]);
  assert.ok(DATA.nodes.flatMap((n) => n.details || []).length >= 56, "about 4 level-2 items per command");
});

test("FR-3 BUT: every box sits inside its level canvas, and no two boxes of one level overlap", () => {
  expectClean(layoutErrors(DATA));
  const expandable = DATA.nodes.filter((n) => n.details && n.details.length).map((n) => n.id);
  assert.equal(expandable.length, 16, "15 commands and the kaizen milestone expand");
  assert.deepEqual(Object.keys(DATA.layout[2].expansions).sort(), expandable.sort());
});

test("FR-3 the description is a complete alt text", () => {
  expectClean(descriptionErrors(DATA));
});

test("NFR-1/NFR-6 the data file stays within 60 KB and ships no dependency", () => {
  assert.ok(fs.statSync(path.join(ROOT, DATA_REL)).size <= 60 * 1024, "akili-flow.json is over 60 KB");
  const pkg = JSON.parse(readRaw("package.json"));
  assert.equal(Object.keys(pkg.dependencies || {}).length, 0);
  assert.equal(Object.keys(pkg.devDependencies || {}).length, 0);
});

test("NFR-2/NFR-4 the data and this test cite no spec folder", () => {
  const needle = "akili-flow-" + "interactive";
  assert.ok(!readRaw(DATA_REL).includes(needle), "the data file cites the spec folder");
  assert.ok(!readRaw("test/flow-data.test.js").includes(needle), "this test cites the spec folder");
  const header = readRaw("test/flow-data.test.js").split("\n").slice(0, 14).join("\n");
  assert.ok(!header.includes(SPEC_ROOT), "the header cites a spec path");
});

// ---------------------------------------------------------------- falsifiers
// Each mutates an in-memory copy and asserts the rule above reports it.

const reports = (errs, pattern) => {
  assert.ok(errs.length > 0, "the rule reported nothing on the mutated copy");
  assert.ok(errs.some((e) => pattern.test(e)), `no report matches ${pattern}; got:\n${errs.join("\n")}`);
};

test("falsifier (a): deleting a command node is reported", () => {
  const d = clone(DATA);
  d.nodes = d.nodes.filter((n) => n.id !== "finops");
  reports(commandNodeErrors(d, COMMAND_FILES), /finops\.md/);
});

test("falsifier (b): changing one character of a quote is reported, and so is a shortened quote", () => {
  const d = clone(DATA);
  const edge = d.edges.find((e) => e.id === "execute-specify");
  edge.evidence[0].quote = edge.evidence[0].quote.replace("map out", "map our");
  reports(quoteErrors(d), /edge execute-specify\[0\]: quote not found/);
  const shortened = clone(DATA);
  shortened.edges.find((e) => e.id === "audit-quick").evidence[0].quote = "a small fix";
  reports(quoteErrors(shortened), /shorter than 20 characters/);
});

test("falsifier (c): an edge to a node that does not exist is reported", () => {
  const d = clone(DATA);
  d.edges[0].to = "nope";
  reports(integrityErrors(d), /nope is not an existing node or track/);
});

test("falsifier (d): a node in two tracks is reported", () => {
  const d = clone(DATA);
  d.nodes.push({ ...clone(d.nodes.find((n) => n.id === "review")), track: "operate" });
  reports(integrityErrors(d), /review belongs to more than one track/);
});

test("falsifier (e): two overlapping boxes on one level are reported", () => {
  const d = clone(DATA);
  d.layout[1].nodes.audit = { ...d.layout[1].nodes.quick };
  reports(layoutErrors(d), /L1: boxes audit and quick overlap/);
  const out = clone(DATA);
  out.layout[1].nodes.finops.x = 1096;
  reports(layoutErrors(out), /L1: box finops .* is outside/);
});

test("falsifier: a missing expansion, an overlap inside one, a wrong frame size and an out-of-canvas move are reported", () => {
  const missing = clone(DATA);
  delete missing.layout[2].expansions.propose;
  reports(layoutErrors(missing), /L2: no expansion layout for node propose/);
  const pushed = Object.keys(DATA.layout[2].expansions.audit.nodes).find((k) => k !== "audit");
  const overlap = clone(DATA);
  overlap.layout[2].expansions.audit.nodes[pushed] = { ...overlap.layout[2].expansions.audit.nodes.audit };
  reports(layoutErrors(overlap), new RegExp(`L2\\[audit\\]: boxes (audit and ${pushed}|${pushed} and audit) overlap`));
  const size = clone(DATA);
  size.layout[2].expansions.quick.nodes.quick.h = 64;
  reports(layoutErrors(size), /L2\[quick\]: expanded frame is 320x64, expected 320x220/);
  const out = clone(DATA);
  out.layout[2].expansions.review.nodes.review.x = 1000;
  reports(layoutErrors(out), /L2\[review\]: box review .* is outside/);
  const extra = clone(DATA);
  extra.layout[2].expansions.ci = { nodes: {}, edges: {} };
  reports(layoutErrors(extra), /L2\[ci\]: expansion for a node without details/);
});

test("falsifier (f): a command file without a node is reported", () => {
  reports(commandNodeErrors(DATA, [...COMMAND_FILES, "akili-zzz.md"]), /akili-zzz\.md/);
  reports(commandNodeErrors(DATA, COMMAND_FILES.filter((f) => f !== "akili-seo.md")), /akili-seo, which has no file/);
});

test("falsifier: the validator rejects unknown keys, bad enums and missing keys instead of skipping them", () => {
  const unknown = clone(DATA);
  unknown.nodes[0].surprise = 1;
  reports(schemaErrors(unknown), /unknown key "surprise"/);
  const rootKey = clone(DATA);
  rootKey.extra = true;
  reports(schemaErrors(rootKey), /unknown key "extra"/);
  const nestedKey = clone(DATA);
  nestedKey.layout[1].nodes.propose.z = 8;
  reports(schemaErrors(nestedKey), /unknown key "z"/);
  const badType = clone(DATA);
  badType.edges[0].type = "teleport";
  reports(schemaErrors(badType), /"teleport" is not one of/);
  const missing = clone(DATA);
  delete missing.edges[0].evidence;
  reports(schemaErrors(missing), /missing required key "evidence"/);
  const offGrid = clone(DATA);
  offGrid.layout[1].nodes.propose.x = 322;
  reports(schemaErrors(offGrid), /not a multiple of 8/);
  assert.throws(() => validate({ type: "object", oneOf: [] }, {}, {}), /not supported/);
  const open = clone(SCHEMA);
  delete open.$defs.node.additionalProperties;
  reports(schemaClosedErrors(open), /not closed/);
});

test("falsifier: a quote outside the allowed roots, a line number, a missing skill folder and a missing edge are reported", () => {
  const spec = clone(DATA);
  spec.edges[0].evidence[0].source = SPEC_ROOT + "changes/x/design.md";
  reports(quoteErrors(spec), /outside the allowed roots/);
  const pointer = clone(DATA);
  pointer.edges[0].evidence[0].quote += " (see flow.md:338)";
  reports(quoteErrors(pointer), /line-number pointer/);
  const skill = clone(DATA);
  skill.nodes.find((n) => n.id === "execute").details.find((x) => x.type === "skill").label = "no-such-skill";
  reports(detailErrors(skill), /no skill folder/);
  const relabel = clone(DATA);
  relabel.nodes.find((n) => n.id === "specify").details.find((x) => x.type === "skill").label = "golang-pro";
  assert.ok(fs.existsSync(path.join(ROOT, ".claude/skills/golang-pro/SKILL.md")), "the falsifier needs a real skill folder");
  reports(detailErrors(relabel), /specify\/golang-pro: the quote does not contain the skill name/);
  const lines = ["see lines 37", "see line 37", "at L45", "x.md:12", "x.md#L9"];
  for (const l of lines) reports(lineNumberErrors([l]), /line-number pointer/);
  const labelPtr = clone(DATA);
  labelPtr.nodes.find((n) => n.id === "execute").details[0].label += " L45";
  reports(lineNumberErrors(labelPtr.nodes.flatMap((n) => (n.details || []).map((x) => x.label))), /line-number pointer/);
  const routes = clone(DATA);
  routes.edges = routes.edges.filter((e) => e.id !== "audit-constitution");
  reports(routeSetErrors(routes), /confirmed route missing: audit>constitution>remediation/);
  const extra = clone(DATA);
  extra.edges.push({ ...clone(extra.edges[0]), id: "validate-specify", from: "validate", to: "specify", type: "remediation" });
  reports(routeSetErrors(extra), /route not in the confirmed set: validate>specify>remediation/);
});
