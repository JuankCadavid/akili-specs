"use strict";

// Renderer gate for the AKILI flow figure (assets/flow/akili-flow.mjs).
//
// The renderer is a pure function of the data model: a string out, no DOM, no
// I/O, no dependency. These tests parse what it returns (element counts,
// attributes, geometry) instead of comparing a whole-SVG snapshot, and they
// compute the contrast rules from an expected palette written out below, never
// from the module under test alone. Node built-ins only.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
const MODULE_PATH = path.join(ROOT, "assets/flow/akili-flow.mjs");
const FONTS_PATH = path.join(ROOT, "assets/flow/akili-flow-fonts.css");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/flow/akili-flow.json"), "utf8"));
const FONTS = fs.readFileSync(FONTS_PATH, "utf8");
const clone = (v) => JSON.parse(JSON.stringify(v));

let M;
test.before(async () => {
  M = await import(pathToFileURL(MODULE_PATH).href);
});

// ------------------------------------------------------------ expected tables
// Copied from the approved design (tracks and tokens, edge styles), not read
// from the module.

const EXPECTED_TOKENS = {
  light: {
    ground: "#F7F5F0", ink: "#14161A", dots: "#E4E0D6", bug: "#C23B22",
    foundation: "#14161A", loop: "#1F5FAD", kaizen: "#93590C", operate: "#4B5D73",
    assurance: "#7A3E9D", growth: "#2F7D4F", cost: "#0F6F7C", platform: "#5F6673",
  },
  dark: {
    ground: "#0E1116", ink: "#ECE8DF", dots: "#1C2129", bug: "#FF7A5C",
    foundation: "#ECE8DF", loop: "#7FB2F0", kaizen: "#E8B04B", operate: "#A9B8CB",
    assurance: "#C79BE6", growth: "#79C99A", cost: "#5CC8D4", platform: "#9AA1AC",
  },
};
const TRACK_IDS = ["foundation", "loop", "kaizen", "operate", "assurance", "growth", "cost", "platform"];
// Stroke pattern and width per edge type (design 8.2). "" means solid.
const EXPECTED_EDGE_STYLE = {
  sequence: { dash: "", width: 2.5 },
  feedback: { dash: "6 4", width: 2.5 },
  bug: { dash: "2 4", width: 2.5, cap: "round" },
  escalation: { dash: "1 4", width: 2, cap: "round" },
  remediation: { dash: "", width: 1.5 },
  seed: { dash: "8 4", width: 2 },
  resume: { dash: "", width: 1.25 },
  platform: { dash: "", width: 1 },
};
const EDGE_TYPES = Object.keys(EXPECTED_EDGE_STYLE);
// End mark at the target (design 8.2): a filled arrow, an open arrowhead
// (remediation), a fan (resume, a route into a whole track), nothing (platform).
const EXPECTED_END = {
  sequence: "arrow", feedback: "arrow", bug: "arrow", escalation: "arrow", seed: "arrow",
  remediation: "open", resume: "fan", platform: null,
};
// Cross-track route counts per unordered track pair, counted by hand from the
// confirmed route table (16 cross-track edges, 8 inside one track).
const EXPECTED_WEIGHTS = {
  "assurance~loop": 2, "assurance~platform": 1, "foundation~growth": 1, "foundation~loop": 1,
  "foundation~operate": 1, "kaizen~loop": 2, "loop~operate": 5, "loop~platform": 3,
};

// ------------------------------------------------------------------- helpers

const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const attrsOf = (tag) => {
  const out = {};
  for (const m of tag.matchAll(/\s([\w:-]+)="([^"]*)"/g)) out[m[1]] = unesc(m[2]);
  return out;
};
const tagsOf = (svg, name) => [...svg.matchAll(new RegExp("<" + name + "\\b[^>]*>", "g"))].map((m) => ({ ...attrsOf(m[0]), _at: m.index }));
const textsOf = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ ...attrsOf("<text" + m[1] + ">"), text: unesc(m[2]), _at: m.index }));
const numbers = (d) => (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const viewBox = (svg) => numbers(/viewBox="([^"]*)"/.exec(svg)[1]);
const render = (opts) => M.render(DATA, { theme: "light", motion: "none", ...opts });
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const trackOf = (id) => DATA.nodes.find((n) => n.id === id).track;
const edgePaths = (svg) => tagsOf(svg, "path").filter((t) => t["data-edge"]);

// -------------------------------------------------------------------- levels

test("L0 draws one frame per track and a weighted aggregate edge per connected pair", () => {
  const svg = render({ level: 0 });
  const frames = tagsOf(svg, "rect").filter((t) => t["data-frame"]);
  assert.deepEqual(frames.map((f) => f["data-frame"]).sort(), TRACK_IDS.slice().sort());
  for (const f of frames) {
    const box = DATA.layout[0].tracks[f["data-frame"]];
    assert.deepEqual([+f.x, +f.y, +f.width, +f.height], [box.x, box.y, box.w, box.h], f["data-frame"]);
  }
  const edges = edgePaths(svg);
  assert.deepEqual(edges.map((e) => e["data-edge"]).sort(), Object.keys(EXPECTED_WEIGHTS).sort());
  for (const e of edges) {
    const w = EXPECTED_WEIGHTS[e["data-edge"]];
    assert.equal(+e["stroke-width"], Math.min(6, 1.5 + w), `${e["data-edge"]} stroke width for weight ${w}`);
  }
  assert.equal(tagsOf(svg, "g").filter((t) => t["data-node"]).length, 0, "L0 draws no node station");
});

test("aggregate returns every connected track pair with its route count", () => {
  const agg = M.aggregate(DATA);
  assert.deepEqual(Object.fromEntries(agg.map((a) => [a.key, a.weight])), EXPECTED_WEIGHTS);
  assert.equal(agg.reduce((n, a) => n + a.weight, 0), 16);
});

test("L1 draws every node and every edge on its authored geometry", () => {
  const svg = render({ level: 1 });
  const nodes = tagsOf(svg, "g").filter((t) => t["data-node"]);
  assert.deepEqual(nodes.map((n) => n["data-node"]).sort(), DATA.nodes.map((n) => n.id).sort());
  const edges = edgePaths(svg);
  assert.deepEqual(edges.map((e) => e["data-edge"]).sort(), DATA.edges.map((e) => e.id).sort());
  for (const e of edges) {
    const def = DATA.edges.find((x) => x.id === e["data-edge"]);
    assert.equal(e["data-type"], def.type);
    const first = DATA.layout[1].edges[def.id].points[0];
    assert.deepEqual(numbers(e.d).slice(0, 2), first, `${def.id} starts at its first waypoint`);
  }
  const texts = textsOf(svg).map((t) => t.text);
  for (const n of DATA.nodes) assert.ok(texts.includes(n.label), `label ${n.label} is the whole text of one <text>`);
});

test("L1 draws edges beneath the station boxes", () => {
  const svg = render({ level: 1 });
  const lastEdge = Math.max(...edgePaths(svg).map((e) => e._at));
  const firstNode = Math.min(...tagsOf(svg, "g").filter((t) => t["data-node"]).map((n) => n._at));
  assert.ok(lastEdge < firstNode);
});

// ------------------------------------------------------------------- mermaid

test("toMermaid emits a flowchart with every L1 node and every edge", () => {
  const text = M.toMermaid(DATA);
  const lines = text.split("\n");
  assert.equal(lines[0], "flowchart LR");
  assert.ok(!text.includes("\r"));
  const nodeLines = lines.filter((l) => /^\s+n_[a-z0-9_]+\["/.test(l));
  assert.equal(nodeLines.length, DATA.nodes.length);
  for (const n of DATA.nodes) {
    const line = nodeLines.find((l) => l.trim().startsWith(`n_${n.id}["`));
    assert.ok(line, `node ${n.id}`);
    assert.ok(line.includes(n.label), `label of ${n.id}`);
  }
  const edgeLines = lines.filter((l) => /^\s+\S+ (<?-->|<?-\.->|<?==>|---)(\|[^|]*\|)? \S+$/.test(l));
  assert.equal(edgeLines.length, DATA.edges.length);
  const idOf = (end) => (end.startsWith("track:") ? "t_" + end.slice(6) : "n_" + end);
  for (const e of DATA.edges) {
    assert.ok(edgeLines.some((l) => l.trim().startsWith(idOf(e.from) + " ") && l.trim().endsWith(" " + idOf(e.to))), `edge ${e.id}`);
  }
  const subgraphs = lines.filter((l) => /^\s+subgraph t_/.test(l));
  assert.equal(subgraphs.length, DATA.tracks.length);
  assert.equal(lines.filter((l) => l.trim() === "end").length, DATA.tracks.length);
});

// ------------------------------------------------------------ tokens/contrast

test("TOKENS carry the approved palette and meet the contrast rules (NFR-3)", () => {
  for (const theme of ["light", "dark"]) {
    const t = M.TOKENS[theme];
    const want = EXPECTED_TOKENS[theme];
    // The design lists the colors (8.2): track colors, ground, ink, dots, bug, plus the dim opacity and the focus ring.
    assert.deepEqual(Object.keys(t).sort(), ["bug", "dim", "dots", "ground", "ink", "ringGap", "ringWidth", "track"], `${theme} token keys`);
    assert.deepEqual(Object.keys(t.track).sort(), TRACK_IDS.slice().sort(), `${theme} track colors`);
    const floor = theme === "light" ? 4.4 : 7;
    for (const id of TRACK_IDS) {
      const c = contrast(t.track[id], t.ground);
      assert.ok(c >= floor, `${theme} ${id} ${t.track[id]} on ${t.ground} is ${c.toFixed(2)}:1, needs ${floor}:1`);
    }
    assert.ok(contrast(t.bug, t.ground) >= floor, `${theme} bug color`);
    assert.ok(contrast(t.ink, t.ground) >= 4.5, `${theme} ink on ground`);
    assert.equal(t.dim, 0.25);
    assert.deepEqual([t.ringWidth, t.ringGap], [2, 2], `${theme} focus ring`);
    // Then the palette equals the approved table, so a passing contrast cannot come from a drifted color.
    assert.equal(t.ground, want.ground, `${theme} ground`);
    assert.equal(t.ink, want.ink);
    assert.equal(t.dots, want.dots);
    assert.equal(t.bug, want.bug);
    for (const id of TRACK_IDS) assert.equal(t.track[id], want[id], `${theme} track ${id}`);
  }
  // The independent table itself meets the rules, so a wrong table cannot hide.
  for (const id of TRACK_IDS) {
    assert.ok(contrast(EXPECTED_TOKENS.light[id], EXPECTED_TOKENS.light.ground) >= 4.4);
    assert.ok(contrast(EXPECTED_TOKENS.dark[id], EXPECTED_TOKENS.dark.ground) >= 7);
  }
});

test("a render uses the theme's ground and never the other theme's", () => {
  const light = render({ level: 1, theme: "light" });
  const dark = render({ level: 1, theme: "dark" });
  assert.ok(light.includes(EXPECTED_TOKENS.light.ground) && !light.includes(EXPECTED_TOKENS.dark.ground));
  assert.ok(dark.includes(EXPECTED_TOKENS.dark.ground) && !dark.includes(EXPECTED_TOKENS.light.ground));
  assert.match(light, /data-theme="light"/);
  assert.match(dark, /data-theme="dark"/);
});

// --------------------------------------------------------------- edge styles

test("each of the 8 edge types has a unique stroke pattern and width, as designed", () => {
  const svg = render({ level: 1 });
  const seen = new Map();
  for (const type of EDGE_TYPES) {
    const paths = edgePaths(svg).filter((e) => e["data-type"] === type);
    assert.ok(paths.length > 0, `a ${type} edge is drawn`);
    const keys = new Set(paths.map((p) => `${p["stroke-dasharray"] || ""}|${p["stroke-width"]}`));
    assert.equal(keys.size, 1, `${type} edges share one style`);
    const p = paths[0];
    const want = EXPECTED_EDGE_STYLE[type];
    assert.equal(p["stroke-dasharray"] || "", want.dash, `${type} dash`);
    assert.equal(+p["stroke-width"], want.width, `${type} width`);
    if (want.cap) assert.equal(p["stroke-linecap"], want.cap, `${type} cap`);
    const key = [...keys][0];
    assert.ok(!seen.has(key), `${type} shares its stroke pattern and width with ${seen.get(key)}`);
    seen.set(key, type);
  }
  assert.equal(seen.size, 8);
});

test("each edge type has its own end mark: arrow, open arrowhead, fan or none (color is never the only cue)", () => {
  const svg = render({ level: 1 });
  const marks = tagsOf(svg, "path").concat(tagsOf(svg, "polygon"), tagsOf(svg, "polyline")).filter((t) => t["data-for"]);
  for (const def of DATA.edges) {
    const mine = marks.filter((m) => m["data-for"] === def.id);
    const want = EXPECTED_END[def.type];
    const expectedCount = want === null ? 0 : def.bidirectional ? 2 : 1;
    assert.deepEqual(mine.map((m) => m["data-end"]), Array(expectedCount).fill(want), `${def.id} (${def.type}) end marks`);
  }
  // The fan is three thin spokes from one point, so it differs from the open arrowhead (two wings that meet).
  const fan = marks.find((m) => m["data-end"] === "fan");
  assert.equal((fan.d.match(/M/g) || []).length, 3, "three spokes");
  assert.equal(+fan["stroke-width"], 1.25);
  assert.ok(!fan.fill || fan.fill === "none");
  // Legend: the sample of every type shows the same mark as the edges.
  for (const type of EDGE_TYPES) {
    const legendMarks = tagsOf(svg, "path").concat(tagsOf(svg, "polygon"), tagsOf(svg, "polyline")).filter((t) => t["data-end"] && !t["data-for"]);
    assert.ok(EXPECTED_END[type] === null || legendMarks.some((m) => m["data-end"] === EXPECTED_END[type]), `legend shows the ${type} mark`);
  }
});

// --------------------------------------------------------------- semantic color

test("seed edges are drawn in the growth color, the bug edges in the bug color", () => {
  for (const theme of ["light", "dark"]) {
    const want = EXPECTED_TOKENS[theme];
    const svg = render({ level: 1, theme });
    const stroke = (id) => edgePaths(svg).find((e) => e["data-edge"] === id).stroke;
    assert.equal(stroke("constitution-marketing"), want.growth, `${theme} seed`);
    for (const def of DATA.edges.filter((e) => e.type === "bug")) assert.equal(stroke(def.id), want.bug, `${theme} ${def.id}`);
    assert.equal(stroke("propose-specify"), want.loop, `${theme} loop sequence`);
  }
});

// ---- geometry of a render, parsed from its output (the Legibility gate, design 8.3) ----

const STEP = 0.5;
const BAND = 56; // design 8.3: height of the legend band below the canvas
const PANEL_W = 320; // design 8.3: panel width
const INSET = 16; // design 8.3: panel inset from its canvas corner
const walk = (pts, fn) => {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(len / STEP));
    for (let k = 0; k <= n; k++) fn([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n], i, len);
  }
};
const insideClosed = (p, b) => p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h;
const distinct = (pts) => pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
const pairs = (d) => { const n = numbers(d); const out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]); return out; };
const rectsMeet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const asRect = (b) => ({ x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h });
const distToSegment = (p, a, b) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = dx === 0 && dy === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};
// Label rectangle as the renderer sizes it: 10.5 px sans at 5.5 px per character, the halo adds 2 px a side, the text box runs from 12 px above the baseline to 3 below.
const labelRect = (t) => {
  const half = (t.text.length * 5.5 + 4) / 2;
  return { x0: +t.x - half, x1: +t.x + half, y0: +t.y - 12, y1: +t.y + 3 };
};
// Any other text is measured at 0.6 em per character, the widest the fonts draw.
const textRect = (t) => {
  const w = t.text.length * 0.6 * +t["font-size"];
  const x0 = t["text-anchor"] === "end" ? +t.x - w : t["text-anchor"] === "middle" ? +t.x - w / 2 : +t.x;
  return { x0, x1: x0 + w, y0: +t.y - +t["font-size"], y1: +t.y + 0.25 * +t["font-size"] };
};
const groupOf = (svg, open) => {
  const i = svg.indexOf(open);
  assert.ok(i >= 0, `${open} is drawn`);
  return svg.slice(i, svg.indexOf("</g>", i));
};

// What a render drew, as geometry: station boxes (and rings), every node text, every edge polyline, every edge label.
const geometryOf = (svg) => {
  const boxes = {};
  const outlines = [];
  const nodeTexts = [];
  for (const m of svg.matchAll(/<g [^>]*?data-node="([^"]+)"[^>]*>[\s\S]*?<\/g>/g)) {
    const id = m[1];
    const rects = tagsOf(m[0], "rect");
    const disc = tagsOf(m[0], "circle")[0];
    boxes[id] = disc
      ? { x: +disc.cx - +disc.r, y: +disc.cy - +disc.r, w: 2 * +disc.r, h: 2 * +disc.r }
      : { x: +rects[0].x, y: +rects[0].y, w: +rects[0].width, h: +rects[0].height };
    for (const r of rects) outlines.push({ id, x: +r.x, y: +r.y, w: +r.width, h: +r.height });
    if (disc) outlines.push({ id, ...boxes[id] });
    for (const t of textsOf(m[0])) nodeTexts.push({ id, ...textRect(t) });
  }
  const edges = {};
  for (const e of edgePaths(svg)) edges[e["data-edge"]] = distinct(pairs(e.d));
  const labels = textsOf(svg).filter((t) => t["data-edge-label"]).map((t) => ({ id: t["data-edge-label"], ...labelRect(t) }));
  return { boxes, outlines, nodeTexts, edges, labels };
};

const nearOutline = (p, o, tol) => {
  const inX = p[0] >= o.x - tol && p[0] <= o.x + o.w + tol;
  const inY = p[1] >= o.y - tol && p[1] <= o.y + o.h + tol;
  const d = Math.min(Math.abs(p[0] - o.x), Math.abs(p[0] - o.x - o.w), Math.abs(p[1] - o.y), Math.abs(p[1] - o.y - o.h));
  return inX && inY && d <= tol;
};

// The Kaizen return, checked on a render's own output. Returns the list of problems.
const kaizenReturnProblems = (svg, name) => {
  const bad = [];
  const g = geometryOf(svg);
  const pts = g.edges["kaizen-propose"];
  const boxes = g.boxes;
  // (1) at least one stretch of 24 px or more that lies on no box outline or interior.
  let best = 0;
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    walk([pts[i - 1], pts[i]], (p) => {
      if (Object.values(boxes).some((b) => insideClosed(p, b))) run = 0;
      else { run += STEP; best = Math.max(best, run); }
    });
  }
  if (best < 24) bad.push(`${name}: the Kaizen return has no visible stretch of 24 px (longest ${best} px clear of every box)`);
  // (2) it ends ON propose's outline, the final segment perpendicular to it and coming from outside.
  const P = boxes.propose;
  const end = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const intoSide =
    (prev[1] === end[1] && end[1] > P.y && end[1] < P.y + P.h &&
      ((end[0] === P.x && prev[0] < end[0]) || (end[0] === P.x + P.w && prev[0] > end[0]))) ||
    (prev[0] === end[0] && end[0] > P.x && end[0] < P.x + P.w &&
      ((end[1] === P.y && prev[1] < end[1]) || (end[1] === P.y + P.h && prev[1] > end[1])));
  if (!intoSide) bad.push(`${name}: the Kaizen return ends at ${JSON.stringify(end)} from ${JSON.stringify(prev)}, not pointing into propose's outline ${JSON.stringify(P)}`);
  // (3) its label rectangle touches no segment of the return (the line is 2.5 px wide).
  const label = g.labels.find((l) => l.id === "kaizen-propose");
  if (!label) bad.push(`${name}: the return carries no label`);
  else {
    let hit = false;
    walk(pts, (p) => { if (p[0] >= label.x0 - 1.25 && p[0] <= label.x1 + 1.25 && p[1] >= label.y0 - 1.25 && p[1] <= label.y1 + 1.25) hit = true; });
    if (hit) bad.push(`${name}: the label of the Kaizen return sits on the line (${JSON.stringify(label)})`);
  }
  // (4) it never runs along a box outline: no run of samples within 1.5 px of one outline is longer than a perpendicular crossing (3 px).
  for (const o of g.outlines) {
    let longest = 0;
    let cur = 0;
    walk(pts, (p) => { if (nearOutline(p, o, 1.5)) { cur += STEP; longest = Math.max(longest, cur); } else cur = 0; });
    if (longest > 3.5) bad.push(`${name}: the Kaizen return runs ${longest} px along the outline of ${o.id}`);
  }
  // (5) its last 24 px share no point with another edge's path.
  const tail = [];
  let left = 24;
  for (let i = pts.length - 1; i > 0 && left > 0; i--) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const use = Math.min(len, left);
    const f = use / len;
    tail.push(pts[i], [pts[i][0] + (pts[i - 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i - 1][1] - pts[i][1]) * f]);
    left -= use;
  }
  for (const [id, other] of Object.entries(g.edges)) {
    if (id === "kaizen-propose") continue;
    let near = false;
    walk(tail.slice().reverse(), (p) => {
      for (let i = 1; i < other.length; i++) if (distToSegment(p, other[i - 1], other[i]) < 2) near = true;
    });
    if (near) bad.push(`${name}: the last 24 px of the Kaizen return share a point with edge ${id}`);
  }
  // (6) its arrowhead polygon equals no other edge's.
  const heads = tagsOf(svg, "polygon").filter((t) => t["data-for"]);
  const mine = heads.find((h) => h["data-for"] === "kaizen-propose");
  for (const h of heads) {
    if (h !== mine && h.points === mine.points) bad.push(`${name}: the Kaizen arrowhead (${mine.points}) is the same polygon as the arrowhead of ${h["data-for"]}`);
  }
  // (7) its final segment is at least 12 px.
  const last = Math.hypot(end[0] - prev[0], end[1] - prev[1]);
  if (last < 12) bad.push(`${name}: the final segment of the Kaizen return is ${last} px, under 12`);
  return bad;
};

test("L1 legibility gate: the Kaizen return is the one amber edge, visible, clear of every outline, its own arrowhead, ends into propose, its label beside it", () => {
  const svg = render({ level: 1 });
  const amber = edgePaths(svg).filter((e) => e.stroke === EXPECTED_TOKENS.light.kaizen).map((e) => e["data-edge"]);
  assert.deepEqual(amber, ["kaizen-propose"], "brand amber appears on one edge only");
  assert.equal(Object.keys(geometryOf(svg).edges).length, DATA.edges.length, "every edge was measured");
  assert.deepEqual(kaizenReturnProblems(svg, "L1"), []);
  const text = textsOf(svg).find((t) => t["data-edge-label"] === "kaizen-propose");
  assert.equal(text.text, "next spec starts smarter");
});

test("L1 legibility gate: no edge label sits on another label or on a station's name or sublabel", () => {
  const g = geometryOf(render({ level: 1 }));
  assert.equal(g.labels.length, DATA.edges.filter((e) => e.label).length, "every authored label is drawn");
  assert.ok(g.nodeTexts.length >= 2 * DATA.nodes.length - 6, "node texts were measured");
  const bad = [];
  for (let i = 0; i < g.labels.length; i++) {
    for (let j = i + 1; j < g.labels.length; j++) if (rectsMeet(g.labels[i], g.labels[j])) bad.push(`labels of ${g.labels[i].id} and ${g.labels[j].id} overlap`);
    for (const t of g.nodeTexts) if (rectsMeet(g.labels[i], t)) bad.push(`label of ${g.labels[i].id} covers text of ${t.id}`);
  }
  assert.deepEqual(bad, []);
});

// ---------------------------------------------------- legend band (every level)

const EXPANDABLE = DATA.nodes.filter((n) => n.details && n.details.length).map((n) => n.id);
const bboxOfLegend = (svg) => {
  const g = groupOf(svg, '<g data-legend="">');
  const boxes = [];
  for (const t of tagsOf(g, "path")) {
    if (t["data-legend-rule"] !== undefined) continue;
    const ps = pairs(t.d);
    const half = +t["stroke-width"] / 2;
    boxes.push({ what: "sample " + (t["data-legend-type"] || t["data-end"] || "mark"), x0: Math.min(...ps.map((p) => p[0])) - half, x1: Math.max(...ps.map((p) => p[0])) + half, y0: Math.min(...ps.map((p) => p[1])) - half, y1: Math.max(...ps.map((p) => p[1])) + half });
  }
  for (const t of tagsOf(g, "polygon").concat(tagsOf(g, "polyline"))) {
    const ps = pairs(t.points);
    boxes.push({ what: "mark", x0: Math.min(...ps.map((p) => p[0])), x1: Math.max(...ps.map((p) => p[0])), y0: Math.min(...ps.map((p) => p[1])), y1: Math.max(...ps.map((p) => p[1])) });
  }
  for (const t of tagsOf(g, "rect")) boxes.push({ what: "glyph", x0: +t.x, x1: +t.x + +t.width, y0: +t.y, y1: +t.y + +t.height });
  for (const t of tagsOf(g, "circle")) boxes.push({ what: "glyph", x0: +t.cx - +t.r, x1: +t.cx + +t.r, y0: +t.cy - +t.r, y1: +t.cy + +t.r });
  for (const t of textsOf(g)) boxes.push({ what: `text ${t.text}`, ...textRect(t) });
  return boxes;
};

test("legend band: at L0, L1 and all 16 L2 renders it lies inside its strip below the canvas and meets no node box, frame, edge or label", () => {
  const views = [{ level: 0 }, { level: 1 }, ...EXPANDABLE.map((id) => ({ level: 2, expanded: id }))];
  assert.equal(views.length, 18);
  const bad = [];
  for (const v of views) {
    const name = v.level === 2 ? `L2 ${v.expanded}` : `L${v.level}`;
    const svg = render(v);
    const H = DATA.layout[v.level === 2 ? 1 : v.level].height;
    const W = DATA.layout[v.level === 2 ? 1 : v.level].width;
    const [vx, vy, vw, vh] = viewBox(svg);
    if (vh !== H + BAND + 2 * 16 || vw !== W + 2 * 16) bad.push(`${name}: viewBox ${vw}x${vh}, expected ${W + 32}x${H + BAND + 32} (the canvas plus a ${BAND} px band)`);
    const rule = tagsOf(svg, "path").find((t) => t["data-legend-rule"] !== undefined);
    if (!rule || rule.stroke !== EXPECTED_TOKENS.light.dots || +rule["stroke-width"] !== 1 || !rule.d.startsWith(`M0 ${H}`)) bad.push(`${name}: no 1 px dots-color rule at the canvas bottom (y=${H})`);
    const legend = bboxOfLegend(svg);
    if (legend.length < (v.level === 0 ? 5 : 20)) bad.push(`${name}: the legend drew only ${legend.length} elements`);
    for (const b of legend) {
      if (b.y0 <= H || b.y1 > H + BAND || b.x0 < 0 || b.x1 > W) bad.push(`${name}: legend ${b.what} (${b.x0.toFixed(1)},${b.y0.toFixed(1)}..${b.x1.toFixed(1)},${b.y1.toFixed(1)}) is not inside its strip y ${H}..${H + BAND}, x 0..${W}`);
    }
    // Nothing of the diagram reaches the strip, and the legend meets none of it.
    const canvas = [];
    if (v.level === 0) {
      for (const f of tagsOf(svg, "rect").filter((t) => t["data-frame"])) canvas.push({ what: `frame ${f["data-frame"]}`, ...asRect({ x: +f.x, y: +f.y, w: +f.width, h: +f.height }) });
      for (const e of edgePaths(svg)) { const ps = pairs(e.d); canvas.push({ what: `edge ${e["data-edge"]}`, x0: Math.min(...ps.map((p) => p[0])), x1: Math.max(...ps.map((p) => p[0])), y0: Math.min(...ps.map((p) => p[1])), y1: Math.max(...ps.map((p) => p[1])) }); }
      const weights = textsOf(svg).filter((t) => t["data-weight-label"]);
      if (weights.length === 0 || weights.length !== Object.values(DATA.layout[0].edges).filter((r) => r.label).length) bad.push(`${name}: ${weights.length} weight labels collected, expected ${Object.values(DATA.layout[0].edges).filter((r) => r.label).length}`);
      for (const t of weights) canvas.push({ what: `weight label ${t.text}`, ...labelRect(t) });
      const frameTexts = [...svg.matchAll(/<g data-track-text="[^"]+">([\s\S]*?)<\/g>/g)].flatMap((m) => textsOf(m[1]));
      if (frameTexts.length < DATA.tracks.length) bad.push(`${name}: only ${frameTexts.length} frame texts collected`);
      for (const t of frameTexts) canvas.push({ what: `frame text ${t.text}`, ...textRect(t) });
    } else {
      const g = geometryOf(svg);
      for (const [id, b] of Object.entries(g.boxes)) canvas.push({ what: `node ${id}`, ...asRect(b) });
      for (const [id, ps] of Object.entries(g.edges)) canvas.push({ what: `edge ${id}`, x0: Math.min(...ps.map((p) => p[0])), x1: Math.max(...ps.map((p) => p[0])), y0: Math.min(...ps.map((p) => p[1])), y1: Math.max(...ps.map((p) => p[1])) });
      for (const l of g.labels) canvas.push({ what: `label ${l.id}`, ...l });
      for (const p of tagsOf(svg, "rect").filter((t) => t["data-panel-box"])) canvas.push({ what: `panel ${p["data-panel-box"]}`, ...asRect({ x: +p.x, y: +p.y, w: +p.width, h: +p.height }) });
    }
    for (const c of canvas) {
      if (c.y1 > H) bad.push(`${name}: ${c.what} reaches y ${c.y1}, into the band strip below y ${H}`);
      for (const b of legend) if (rectsMeet(c, b)) bad.push(`${name}: legend ${b.what} meets ${c.what}`);
    }
  }
  assert.deepEqual(bad, []);
});

// ------------------------------------------------------------ overlay panel (L2)

// The corner rule, written from design 8.3 (A-1 addendum) independently of the renderer, from the data alone: the lit set is the node, the edges that touch it and the nodes at their other ends (a track: endpoint stands for every member). A corner is valid only if its panel meets neither the node's drawn box (the disc, for a milestone) nor any lit station (authored box, plus the 4 px interchange ring), lit edge (polyline widened by 6 px) or lit edge label (5.5 px a character plus 4, from 8 px above the label point to 7 below). Of the valid corners the farthest from the node wins; ties go top-right, bottom-right, top-left, bottom-left.
const litSetOf = (id) => {
  const nodes = new Set([id]);
  const edges = new Set();
  for (const e of DATA.edges) {
    if (e.from !== id && e.to !== id) continue;
    edges.add(e.id);
    const other = e.from === id ? e.to : e.from;
    if (String(other).startsWith("track:")) DATA.nodes.filter((n) => n.track === String(other).slice(6)).forEach((n) => nodes.add(n.id));
    else nodes.add(other);
  }
  return { nodes, edges };
};
const discBox = (b) => ({ x: b.x + b.w / 2 - 8, y: b.y + b.h / 2 - 8, w: 16, h: 16 });
const strictlyInside = (p, r) => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1;
const grow = (r, g) => ({ x0: r.x0 - g, y0: r.y0 - g, x1: r.x1 + g, y1: r.y1 + g });
const corners = (count, W, H) => {
  const h = 74 + 20 * (count - 1) + 14;
  return [
    ["top-right", W - INSET - PANEL_W, INSET], ["bottom-right", W - INSET - PANEL_W, H - INSET - h],
    ["top-left", INSET, INSET], ["bottom-left", INSET, H - INSET - h],
  ].map(([name, x, y]) => ({ name, x, y, w: PANEL_W, h }));
};
// Everything a panel must clear for one view, as rectangles and polylines.
const litObstacles = (id) => {
  const L1 = DATA.layout[1];
  const lit = litSetOf(id);
  const rects = [];
  const lines = [];
  for (const n of DATA.nodes) {
    if (!lit.nodes.has(n.id)) continue;
    const b = L1.nodes[n.id];
    rects.push(grow(asRect(b), n.interchange ? 4 : 0));
  }
  for (const e of DATA.edges) {
    if (!lit.edges.has(e.id)) continue;
    lines.push(L1.edges[e.id].points);
    const lb = L1.edges[e.id].label;
    if (e.label && lb) { const half = (e.label.length * 5.5 + 4) / 2; rects.push({ x0: lb.x - half, x1: lb.x + half, y0: lb.y - 8, y1: lb.y + 7 }); }
  }
  return { rects, lines, nodeCount: lit.nodes.size, edgeCount: lit.edges.size };
};
const meetsLit = (r, obs) => obs.rects.some((q) => rectsMeet(r, q)) ||
  obs.lines.some((pts) => { let hit = false; walk(pts, (p) => { if (strictlyInside(p, grow(r, 6))) hit = true; }); return hit; });
const expectedCorner = (id, count) => {
  const L1 = DATA.layout[1];
  const node = DATA.nodes.find((n) => n.id === id);
  const box = node.kind === "milestone" ? discBox(L1.nodes[id]) : L1.nodes[id];
  const obs = litObstacles(id);
  const valid = [];
  for (const c of corners(count, L1.width, L1.height)) {
    const r = asRect(c);
    if (rectsMeet(r, asRect(box)) || meetsLit(r, obs)) continue;
    const gapX = Math.max(0, box.x - (c.x + PANEL_W), c.x - (box.x + box.w));
    const gapY = Math.max(0, box.y - (c.y + c.h), c.y - (box.y + box.h));
    valid.push({ ...c, gap: Math.hypot(gapX, gapY) });
  }
  let best = null;
  for (const c of valid) if (!best || c.gap > best.gap) best = c;
  return { best, valid, box, obs };
};
const onClosedBoundary = (p, r) => p[0] >= r.x - 1e-6 && p[0] <= r.x + r.w + 1e-6 && p[1] >= r.y - 1e-6 && p[1] <= r.y + r.h + 1e-6 &&
  Math.min(p[0] - r.x, r.x + r.w - p[0], p[1] - r.y, r.y + r.h - p[1]) <= 1e-6;

test("overlay panel: for all 16 expandable nodes it sits in the canvas, off the node's box, holds every item row, is tied by a leader, in the corner the rule picks", () => {
  assert.equal(EXPANDABLE.length, 16);
  const L1 = DATA.layout[1];
  const bad = [];
  let views = 0;
  let withEdges = 0;
  for (const id of EXPANDABLE) {
    const node = DATA.nodes.find((n) => n.id === id);
    const svg = render({ level: 2, expanded: id });
    const panels = tagsOf(svg, "g").filter((t) => t["data-panel"] !== undefined);
    if (panels.length !== 1) { bad.push(`${id}: ${panels.length} panels drawn, expected one`); continue; }
    const group = groupOf(svg, `<g data-panel="${id}"`);
    const pb = tagsOf(group, "rect").find((t) => t["data-panel-box"]);
    const P = { x: +pb.x, y: +pb.y, w: +pb.width, h: +pb.height };
    const { best: want, valid, box, obs } = expectedCorner(id, node.details.length);
    if (valid.length < 2) bad.push(`${id}: only ${valid.length} valid corner(s), the leader's check found at least 2`);
    if (obs.nodeCount < 1) bad.push(`${id}: the lit set holds no station`);
    if (obs.edgeCount) withEdges += 1;
    views += 1;
    if (P.x < 0 || P.y < 0 || P.x + P.w > L1.width || P.y + P.h > L1.height) bad.push(`${id}: the panel ${JSON.stringify(P)} leaves the ${L1.width}x${L1.height} canvas`);
    if (P.w !== PANEL_W || P.h !== want.h) bad.push(`${id}: the panel is ${P.w}x${P.h}, expected ${PANEL_W}x${want.h} for ${node.details.length} items`);
    if (rectsMeet(asRect(P), asRect(box))) bad.push(`${id}: the panel ${JSON.stringify(P)} meets the node's drawn box ${JSON.stringify(box)}`);
    if (panels[0]["data-corner"] !== want.name || P.x !== want.x || P.y !== want.y) bad.push(`${id}: the panel is at ${panels[0]["data-corner"]} (${P.x},${P.y}), the rule picks ${want.name} (${want.x},${want.y}); valid corners: ${valid.map((c) => c.name).join(", ")}`);
    // Measured from the render: the panel clears every lit station, lit edge and lit edge label that the render drew undimmed.
    const undimmed = svg.replace(/<g data-dim="edge"[^>]*>[\s\S]*?<\/g>/g, "").replace(/<g data-dim="node"[\s\S]*?<\/g>/g, "");
    const drawn = geometryOf(undimmed);
    const litLabels = textsOf(undimmed).filter((t) => t["data-edge-label"] && t.opacity === undefined).map((t) => ({ id: t["data-edge-label"], ...labelRect(t) }));
    if (Object.keys(drawn.boxes).length !== obs.nodeCount || Object.keys(drawn.edges).length !== obs.edgeCount) bad.push(`${id}: the render drew ${Object.keys(drawn.boxes).length} lit stations and ${Object.keys(drawn.edges).length} lit edges, the data lights ${obs.nodeCount} and ${obs.edgeCount}`);
    const pr = asRect(P);
    for (const o of drawn.outlines) if (rectsMeet(pr, asRect(o))) bad.push(`${id}: the panel covers the lit station ${o.id}`);
    for (const t of drawn.nodeTexts) if (rectsMeet(pr, t)) bad.push(`${id}: the panel covers the text of the lit station ${t.id}`);
    for (const l of litLabels) if (rectsMeet(pr, l)) bad.push(`${id}: the panel covers the lit edge label ${l.id}`);
    for (const [eid, pts] of Object.entries(drawn.edges)) walk(pts, (p) => { if (strictlyInside(p, grow(pr, 6))) bad.push(`${id}: the panel covers the lit edge ${eid} at ${p}`); });
    if (pb.fill !== EXPECTED_TOKENS.light.ground || pb.stroke !== EXPECTED_TOKENS.light.ink || +pb["stroke-width"] !== 1) bad.push(`${id}: the panel is not an opaque ground card with a 1 px ink border`);
    // Item rows: every detail once, in type order, each row (glyph to text end, baseline-11 to baseline+3) inside the panel.
    const items = textsOf(group).filter((t) => t["data-item"]);
    const order = ["role", "gate", "artifact", "skill"];
    const expectItems = order.flatMap((type) => node.details.filter((d) => d.type === type));
    if (JSON.stringify(items.map((t) => t.text)) !== JSON.stringify(expectItems.map((d) => d.label))) bad.push(`${id}: the panel rows ${JSON.stringify(items.map((t) => t.text))} are not the details in type order`);
    for (const t of items) {
      const r = textRect(t);
      const row = { x0: Math.min(r.x0, +t.x - 20), x1: r.x1, y0: r.y0, y1: r.y1 };
      if (row.x0 < P.x || row.x1 > P.x + P.w || row.y0 < P.y || row.y1 > P.y + P.h) bad.push(`${id}: item row "${t.text}" (${row.x0.toFixed(1)},${row.y0.toFixed(1)}..${row.x1.toFixed(1)},${row.y1.toFixed(1)}) is not inside the panel ${JSON.stringify(P)}`);
    }
    // Leader: a 1 px ink line touching the node box and the panel.
    const leader = tagsOf(group, "path").find((t) => t["data-leader"]);
    const lp = pairs(leader.d);
    if (leader.stroke !== EXPECTED_TOKENS.light.ink || +leader["stroke-width"] !== 1 || lp.length !== 2) bad.push(`${id}: the leader is not a 1 px ink line`);
    else {
      if (node.kind !== "milestone" && !onClosedBoundary(lp[0], box)) bad.push(`${id}: the leader starts at ${JSON.stringify(lp[0])}, not on the node's drawn box ${JSON.stringify(box)}`);
      if (node.kind === "milestone") {
        const disc = tagsOf(svg, "circle").find((t) => t["data-marker"] === id);
        const off = Math.abs(Math.hypot(lp[0][0] - +disc.cx, lp[0][1] - +disc.cy) - +disc.r);
        if (off > 0.5) bad.push(`${id}: the leader starts ${off.toFixed(1)} px from the drawn dot (centre ${disc.cx},${disc.cy}, r ${disc.r})`);
      }
      if (!onClosedBoundary(lp[1], P)) bad.push(`${id}: the leader ends at ${JSON.stringify(lp[1])}, not on the panel ${JSON.stringify(P)}`);
    }
  }
  assert.equal(views, 16, "every expandable view was checked");
  assert.ok(withEdges >= 12, `${withEdges} of the 16 views light at least one edge`);
  assert.deepEqual(bad, []);
});

test("L2 dims everything except the expanded node, its edges and its neighbours; the L1 drawing is otherwise unchanged", () => {
  const dim = 0.25; // design 8.2
  const l1 = render({ level: 1 });
  assert.ok(!/opacity=/.test(l1) && !/opacity=/.test(render({ level: 0 })), "L0 and L1 dim nothing");
  const bad = [];
  let checked = 0;
  for (const id of EXPANDABLE) {
    const svg = render({ level: 2, expanded: id });
    // The highlight set, derived from the data's own edge list.
    const nodes = new Set([id]);
    const edges = new Set();
    for (const e of DATA.edges) {
      if (e.from !== id && e.to !== id) continue;
      edges.add(e.id);
      for (const end of [e.from, e.to]) {
        if (end.startsWith("track:")) DATA.nodes.filter((n) => n.track === end.slice(6)).forEach((n) => nodes.add(n.id));
        else nodes.add(end);
      }
    }
    const nodeTags = [...svg.matchAll(/<g data-dim="node"[^>]*>|<g data-node="[^"]+"[^>]*>/g)].map((m) => attrsOf(m[0]));
    assert.equal(nodeTags.length, DATA.nodes.length);
    for (const t of nodeTags) {
      const want = !nodes.has(t["data-node"]);
      if ((t.opacity !== undefined) !== want || (want && +t.opacity !== dim)) bad.push(`${id}: node ${t["data-node"]} opacity ${t.opacity}, expected ${want ? dim : "none"}`);
    }
    const dimmedEdges = new Set();
    for (const m of svg.matchAll(/<g data-dim="edge"([^>]*)>([\s\S]*?)<\/g>/g)) {
      if (+attrsOf("<g" + m[1] + ">").opacity !== dim) bad.push(`${id}: a dimmed edge group is not at opacity ${dim}`);
      for (const e of edgePaths(m[2])) dimmedEdges.add(e["data-edge"]);
    }
    for (const e of DATA.edges) if (dimmedEdges.has(e.id) === edges.has(e.id)) bad.push(`${id}: edge ${e.id} is ${dimmedEdges.has(e.id) ? "dimmed" : "lit"}, expected ${edges.has(e.id) ? "lit" : "dimmed"}`);
    for (const t of textsOf(svg).filter((x) => x["data-edge-label"])) {
      if ((t.opacity !== undefined) !== !edges.has(t["data-edge-label"])) bad.push(`${id}: label of ${t["data-edge-label"]} dim state does not follow its edge`);
    }
    // Geometry stays L1's: every edge starts at its L1 first waypoint, every box at its L1 box.
    for (const e of edgePaths(svg)) if (JSON.stringify(numbers(e.d).slice(0, 2)) !== JSON.stringify(DATA.layout[1].edges[e["data-edge"]].points[0])) bad.push(`${id}: edge ${e["data-edge"]} left its L1 geometry`);
    assert.deepEqual(kaizenReturnProblems(svg, `L2 ${id}`).filter((p) => /arrowhead|final segment|ends at/.test(p)), [], "the L2 base is the L1 geometry");
    assert.equal(tagsOf(svg, "g").filter((t) => t["data-expanded"] === "true").map((t) => t["data-node"]).join(), id);
    checked += 1;
  }
  assert.equal(checked, 16);
  assert.deepEqual(bad, []);
  // One panel at a time, and a node without items opens none and dims nothing.
  assert.equal(tagsOf(render({ level: 2, expanded: ["execute", "audit"] }), "g").filter((t) => t["data-panel"] !== undefined).length, 1);
  assert.ok(!/data-panel=|opacity=/.test(render({ level: 2, expanded: "skills" })));
});

test("Kaizen is a filled station marker with its name beside it, not a box", () => {
  const svg = render({ level: 1 });
  const g = /<g data-node="kaizen"[^>]*>[\s\S]*?<\/g>/.exec(svg)[0];
  assert.ok(!/<rect\b/.test(g), "no box");
  const disc = tagsOf(g, "circle")[0];
  assert.equal(disc.fill, EXPECTED_TOKENS.light.kaizen);
  assert.equal(+disc.r, 8);
  const box = DATA.layout[1].nodes.kaizen;
  assert.deepEqual([+disc.cx, +disc.cy], [box.x + box.w / 2, box.y + box.h / 2], "the disc sits at the middle of its authored box");
  const name = textsOf(g).find((t) => t.text === "Kaizen");
  assert.ok(name && name["text-anchor"] === "end" && +name.x < +disc.cx - 8, "the name stands to the left of the disc");
  // The disc and its edges meet: the return leaves its right side, the retrospective arrives at its bottom.
  const ret = DATA.layout[1].edges["kaizen-propose"].points[0];
  const arrive = DATA.layout[1].edges["archive-kaizen"].points.slice(-1)[0];
  assert.deepEqual(ret, [box.x + box.w / 2 + 8, box.y + box.h / 2]);
  assert.deepEqual(arrive, [box.x + box.w / 2, box.y + box.h / 2 + 8]);
});

// ------------------------------------------------------------------- legibility

test("L1 legibility: no escalation corner hides inside a station, and nothing but the Kaizen pair runs through the Kaizen marker", () => {
  const inside = (p, b) => p[0] > b.x && p[0] < b.x + b.w && p[1] > b.y && p[1] < b.y + b.h;
  for (const id of ["propose-quick", "quick-propose", "constitution-propose"]) {
    for (const p of DATA.layout[1].edges[id].points.slice(1, -1)) {
      for (const [nid, b] of Object.entries(DATA.layout[1].nodes)) assert.ok(!inside(p, b), `${id} has a corner at ${JSON.stringify(p)} hidden under ${nid}`);
    }
  }
  // No edge other than the Kaizen pair runs through the Kaizen marker's authored box.
  const k = DATA.layout[1].nodes.kaizen;
  for (const def of DATA.edges.filter((e) => e.from !== "kaizen" && e.to !== "kaizen")) {
    const pts = DATA.layout[1].edges[def.id].points;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const hit = Math.min(ax, bx) < k.x + k.w && Math.max(ax, bx) > k.x && Math.min(ay, by) < k.y + k.h && Math.max(ay, by) > k.y;
      assert.ok(!hit, `${def.id} runs through the Kaizen marker`);
    }
  }
});

// -------------------------------------------------------------------- legend

test("every render carries a legend, and L1/L2 name all 8 edge types", () => {
  for (const level of [0, 1, 2]) for (const theme of ["light", "dark"]) {
    const svg = render({ level, theme, expanded: level === 2 ? ["propose"] : [] });
    const legend = tagsOf(svg, "g").filter((t) => t["data-legend"] !== undefined);
    assert.equal(legend.length, 1, `L${level} ${theme} legend group`);
    const texts = textsOf(svg).filter((t) => t["data-legend"] !== undefined).map((t) => t.text);
    assert.ok(texts.includes("Legend"));
    if (level > 0) {
      for (const type of EDGE_TYPES) {
        assert.ok(texts.includes(type), `L${level} legend names ${type}`);
        assert.equal(tagsOf(svg, "path").filter((p) => p["data-legend-type"] === type).length, 1, `one ${type} sample`);
      }
    } else {
      assert.ok(tagsOf(svg, "path").some((p) => p["data-legend-type"] === "routes"));
    }
    // The four item-type glyphs are named in the band at L2 only.
    for (const type of ["role", "gate", "artifact", "skill"]) assert.equal(texts.includes(type), level === 2, `L${level} legend ${type} glyph name`);
  }
});

// -------------------------------------------------------------- determinism

test("renders are deterministic, LF only, with no volatile ids", () => {
  for (const level of [0, 1, 2]) for (const theme of ["light", "dark"]) for (const motion of ["none", "css"]) {
    const opts = { level, theme, motion, fonts: FONTS, expanded: level === 2 ? ["execute"] : [] };
    const a = M.render(DATA, opts);
    const b = M.render(DATA, opts);
    assert.equal(a, b, `L${level} ${theme} ${motion}`);
    assert.ok(!a.includes("\r"));
    assert.ok(!/NaN|undefined|-0(?![.\d])/.test(a.replace(/url\(data:[^)]*\)/, "")), "no stray number artifacts");
  }
  assert.equal(M.toMermaid(DATA), M.toMermaid(DATA));
  assert.ok(!/\d\.\d{3,}/.test(render({ level: 1 }).replace(/url\(data:[^)]*\)/, "")), "numbers are fixed at two decimals");
});

test("render never mutates its input", () => {
  const before = JSON.stringify(DATA);
  render({ level: 2, expanded: ["execute"] });
  M.aggregate(DATA);
  M.toMermaid(DATA);
  assert.equal(JSON.stringify(DATA), before);
});

// -------------------------------------------------------------- standalone

test("the SVG is standalone: role, title, desc, no script, no animation element, no external reference", () => {
  for (const motion of ["none", "css"]) {
    const svg = render({ level: 1, motion, fonts: FONTS });
    assert.match(svg, /^<svg\b/);
    assert.match(svg, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.equal(attrsOf(/<svg\b[^>]*>/.exec(svg)[0]).role, "img");
    const title = /<title\b[^>]*>([^<]*)<\/title>/.exec(svg);
    const desc = /<desc\b[^>]*>([^<]*)<\/desc>/.exec(svg);
    assert.equal(unesc(title[1]), DATA.title);
    assert.equal(unesc(desc[1]), DATA.description);
    assert.ok(!/<script/i.test(svg));
    assert.ok(!/<(animate|set|animateTransform|animateMotion)\b/.test(svg), "no SMIL element");
    assert.ok(!/\b(href|src)\s*=/.test(svg), "no href or src");
    assert.ok(!/@import/.test(svg));
    assert.ok(!/prefers-color-scheme/.test(svg));
    assert.ok(!/<(image|foreignObject|use)\b/.test(svg));
    for (const m of svg.matchAll(/url\(([^)]{0,12})/g)) assert.ok(m[1].startsWith("data:"), "only the embedded font uses url(");
  }
  const plain = render({ level: 1 });
  assert.ok(!/url\(/.test(plain));
});

test("static size and text floors hold at 900 px display width", () => {
  const svg = render({ level: 1, fonts: FONTS });
  assert.ok(Buffer.byteLength(svg) <= 153600, `${Buffer.byteLength(svg)} B`);
  const scale = 900 / viewBox(svg)[2];
  const texts = textsOf(svg);
  for (const t of texts) assert.ok(+t["font-size"] * scale >= 5.5, `${t.text} at ${(+t["font-size"] * scale).toFixed(1)} px`);
  for (const n of DATA.nodes) {
    const t = texts.find((x) => x.text === n.label);
    assert.ok(+t["font-size"] * scale >= 8, `${n.label} label at ${(+t["font-size"] * scale).toFixed(1)} px`);
    const box = DATA.layout[1].nodes[n.id];
    assert.ok(n.label.length * 0.6 * +t["font-size"] <= box.w - 22, `${n.label} fits its box`);
  }
});

test("a render keeps an outer margin so strokes at the canvas edge are not clipped, and every level adds the legend band below the canvas", () => {
  for (const level of [0, 1, 2]) {
    const svg = render({ level, expanded: level === 2 ? "execute" : undefined });
    const [vx, vy, vw, vh] = viewBox(svg);
    const L = DATA.layout[level === 2 ? 1 : level];
    assert.ok(vx <= -8 && vy <= -8, `L${level} origin ${vx},${vy}`);
    assert.ok(vx + vw >= L.width + 8 && vy + vh >= L.height + BAND + 8, `L${level} far edge`);
    assert.equal(vh, L.height + BAND + 32, `L${level} the viewBox grows by the band height only`);
    const boxes = level === 0 ? Object.values(L.tracks) : Object.values(L.nodes);
    for (const b of boxes) assert.ok(b.x - vx >= 8 && b.y - vy >= 8 && vx + vw - (b.x + b.w) >= 8 && vy + vh - BAND - (b.y + b.h) >= 8);
  }
});

test("motion css adds a reduced-motion-gated marching dash, motion none adds none", () => {
  const none = render({ level: 1, motion: "none" });
  const css = render({ level: 1, motion: "css" });
  assert.ok(!/@keyframes|animation/.test(none));
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(css, /@keyframes/);
});

// ----------------------------------------------------------------- validate

test("validate accepts the data model and reports each broken integrity rule", () => {
  assert.deepEqual(M.validate(DATA), []);
  const reports = (mutate, re) => {
    const d = clone(DATA);
    mutate(d);
    const errs = M.validate(d);
    assert.ok(errs.some((e) => re.test(e)), `${re}: ${JSON.stringify(errs)}`);
  };
  reports((d) => { d.nodes[1].id = d.nodes[0].id; }, /duplicate node id/);
  reports((d) => { d.edges[0].to = "nowhere"; }, /edge constitution-propose: unknown endpoint nowhere/);
  reports((d) => { d.edges[0].type = "teleport"; }, /edge constitution-propose: unknown type teleport/);
  reports((d) => { d.nodes[0].track = "ghost"; }, /node constitution: unknown track ghost/);
  reports((d) => { d.edges[1].id = d.edges[0].id; }, /duplicate edge id/);
  reports((d) => { delete d.layout[1].nodes.propose; }, /layout 1: no box for node propose/);
  reports((d) => { delete d.layout[1].edges["propose-specify"]; }, /layout 1: no route for edge propose-specify/);
  reports((d) => { delete d.layout[0].tracks.loop; }, /layout 0: no frame for track loop/);
  assert.ok(M.validate(null).length > 0);
});

// ------------------------------------------------------------ module source

test("the module source references no DOM or Node globals", () => {
  const src = fs.readFileSync(MODULE_PATH, "utf8");
  for (const word of ["document", "window", "navigator", "self", "crypto", "performance", "require", "process", "fs", "module", "globalThis", "Buffer", "Date", "Math.random", "setTimeout", "fetch"]) {
    assert.ok(!new RegExp("(^|[^\\w$.])" + word.replace(".", "\\.") + "(?![\\w$])").test(src), `module source mentions ${word}`);
  }
  assert.ok(!/^\s*import\s/m.test(src), "no imports");
  assert.ok(!/\bimport\s*\(/.test(src), "no dynamic import");
  assert.ok(!src.includes("\r"));
});
