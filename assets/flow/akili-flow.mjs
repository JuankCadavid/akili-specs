// AKILI flow renderer: a pure function from the flow data model to an SVG
// string (render), a Mermaid flowchart (toMermaid), a list of integrity
// errors (validate) and the track-level routes (aggregate).
//
// No DOM, no I/O, no dependency, no clock, no randomness: the same input
// always gives the same bytes, so a build can compare outputs to what is
// committed and a browser can draw the same figure a Node script wrote.
// The font rules arrive as text through the `fonts` option.

// ------------------------------------------------------------------- tokens

const COMMON = { dim: 0.25, ringWidth: 2, ringGap: 2 };

export const TOKENS = {
  light: {
    ...COMMON,
    ground: "#F7F5F0",
    ink: "#14161A",
    dots: "#E4E0D6",
    bug: "#C23B22",
    track: {
      foundation: "#14161A",
      loop: "#1F5FAD",
      kaizen: "#93590C",
      operate: "#4B5D73",
      assurance: "#7A3E9D",
      growth: "#2F7D4F",
      cost: "#0F6F7C",
      platform: "#5F6673",
    },
  },
  dark: {
    ...COMMON,
    ground: "#0E1116",
    ink: "#ECE8DF",
    dots: "#1C2129",
    bug: "#FF7A5C",
    track: {
      foundation: "#ECE8DF",
      loop: "#7FB2F0",
      kaizen: "#E8B04B",
      operate: "#A9B8CB",
      assurance: "#C79BE6",
      growth: "#79C99A",
      cost: "#5CC8D4",
      platform: "#9AA1AC",
    },
  },
};

// Stroke pattern and width per edge type. `head` is the end mark at the
// target: a filled arrow, an open arrow, a fan of three thin spokes (a route
// into a whole track), or nothing.
const EDGE_STYLES = {
  sequence: { width: 2.5, dash: "", cap: "butt", head: "arrow" },
  feedback: { width: 2.5, dash: "6 4", cap: "butt", head: "arrow" },
  bug: { width: 2.5, dash: "2 4", cap: "round", head: "arrow" },
  escalation: { width: 2, dash: "1 4", cap: "round", head: "arrow" },
  remediation: { width: 1.5, dash: "", cap: "butt", head: "open" },
  seed: { width: 2, dash: "8 4", cap: "butt", head: "arrow" },
  resume: { width: 1.25, dash: "", cap: "butt", head: "fan" },
  platform: { width: 1, dash: "", cap: "butt", head: "none" },
};
const EDGE_ORDER = ["platform", "resume", "seed", "escalation", "remediation", "feedback", "bug", "sequence"];
const KINDS = ["command", "milestone", "platform"];
const DETAIL_ORDER = ["role", "gate", "artifact", "skill"];
const FLOW_SPEED = 48; // px per second for the css motion
const PAD = 16; // outer margin around the canvas, in px
const JOINT = 12; // radius of rounded octilinear joints
const MARKER = 8; // radius of a milestone's filled station marker
const BAND = 56; // height of the legend band below the canvas, in px
const PANEL_W = 320; // width of the L2 overlay panel
const PANEL_INSET = 16; // distance of the panel from the canvas corner
const PANEL_HEAD = 74; // panel top to the first item baseline
const PANEL_ROW = 20; // one item row
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

// ------------------------------------------------------------------ helpers

const num = (n) => {
  const s = (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, "");
  return s === "-0" || s === "" ? "0" : s;
};
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function wrap(text, maxChars) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    if (line && (line + " " + w).length > maxChars) {
      lines.push(line);
      line = w;
    } else {
      line = line ? line + " " + w : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const trackIdOf = (data, endpoint) => {
  if (String(endpoint).startsWith("track:")) return String(endpoint).slice(6);
  const node = data.nodes.find((n) => n.id === endpoint);
  return node ? node.track : null;
};

// ---------------------------------------------------------------- aggregate

// L0 routes: every edge whose two ends sit in different tracks, folded into
// one entry per unordered track pair. `weight` is how many edges it stands for.
export function aggregate(data) {
  const pairs = new Map();
  for (const e of data.edges) {
    const a = trackIdOf(data, e.from);
    const b = trackIdOf(data, e.to);
    if (a === null || b === null || a === b) continue;
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const key = lo + "~" + hi;
    if (!pairs.has(key)) pairs.set(key, { key, a: lo, b: hi, weight: 0, types: [], edges: [] });
    const p = pairs.get(key);
    p.weight += 1;
    p.edges.push(e.id);
    if (!p.types.includes(e.type)) p.types.push(e.type);
  }
  return [...pairs.values()].sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
}

// ----------------------------------------------------------------- validate

export function validate(data) {
  const errs = [];
  if (!isObject(data)) return ["data: not an object"];
  for (const k of ["schemaVersion", "title", "description"]) {
    if (typeof data[k] !== "string" || !data[k]) errs.push(`data: ${k} is missing`);
  }
  for (const k of ["tracks", "nodes", "edges"]) {
    if (!Array.isArray(data[k])) errs.push(`data: ${k} is not a list`);
  }
  if (!isObject(data.layout)) errs.push("data: layout is missing");
  if (errs.length) return errs;

  const trackIds = new Set();
  for (const t of data.tracks) {
    if (trackIds.has(t.id)) errs.push(`duplicate track id ${t.id}`);
    trackIds.add(t.id);
    if (!(t.id in TOKENS.light.track)) errs.push(`track ${t.id}: no color token`);
  }
  const nodeIds = new Set();
  for (const n of data.nodes) {
    if (nodeIds.has(n.id)) errs.push(`duplicate node id ${n.id}`);
    nodeIds.add(n.id);
    if (!KINDS.includes(n.kind)) errs.push(`node ${n.id}: unknown kind ${n.kind}`);
    if (!trackIds.has(n.track)) errs.push(`node ${n.id}: unknown track ${n.track}`);
    if (typeof n.label !== "string" || !n.label) errs.push(`node ${n.id}: label is missing`);
  }
  const edgeIds = new Set();
  const endpointOk = (v) => nodeIds.has(v) || (String(v).startsWith("track:") && trackIds.has(String(v).slice(6)));
  for (const e of data.edges) {
    if (edgeIds.has(e.id)) errs.push(`duplicate edge id ${e.id}`);
    edgeIds.add(e.id);
    if (!(e.type in EDGE_STYLES)) errs.push(`edge ${e.id}: unknown type ${e.type}`);
    for (const end of [e.from, e.to]) if (!endpointOk(end)) errs.push(`edge ${e.id}: unknown endpoint ${end}`);
  }

  const L = data.layout;
  for (const level of ["0", "1"]) {
    const l = L[level];
    if (!isObject(l) || !(l.width > 0) || !(l.height > 0)) errs.push(`layout ${level}: canvas size is missing`);
  }
  if (isObject(L[0])) {
    for (const t of data.tracks) if (!isObject(L[0].tracks) || !L[0].tracks[t.id]) errs.push(`layout 0: no frame for track ${t.id}`);
  }
  if (isObject(L[1])) {
    for (const n of data.nodes) if (!isObject(L[1].nodes) || !L[1].nodes[n.id]) errs.push(`layout 1: no box for node ${n.id}`);
    for (const e of data.edges) if (!isObject(L[1].edges) || !L[1].edges[e.id]) errs.push(`layout 1: no route for edge ${e.id}`);
  }
  return errs;
}

// ------------------------------------------------------------------ mermaid

const MERMAID_ARROW = {
  sequence: ["-->", "<-->"],
  feedback: ["-.->", "<-.->"],
  bug: ["==>", "<==>"],
  escalation: ["-.->", "<-.->"],
  remediation: ["-->", "<-->"],
  seed: ["-.->", "<-.->"],
  resume: ["-->", "<-->"],
  platform: ["---", "---"],
};
const mmText = (s) => String(s).replace(/"/g, "#quot;");
const mmId = (end) => (String(end).startsWith("track:") ? "t_" + String(end).slice(6) : "n_" + end);

// L1 as a Mermaid flowchart: one subgraph per track, one node per node, one
// link per edge. The link style names its type when the edge has no label.
export function toMermaid(data) {
  const out = ["flowchart LR"];
  const tracks = data.tracks.slice().sort((a, b) => a.order - b.order);
  for (const t of tracks) {
    out.push(`  subgraph t_${t.id}["${mmText(t.label)}"]`);
    for (const n of data.nodes.filter((x) => x.track === t.id)) {
      const sub = n.sublabel ? "<br/>" + mmText(n.sublabel) : "";
      out.push(`    n_${n.id}["${mmText(n.label)}${sub}"]`);
    }
    out.push("  end");
  }
  for (const e of data.edges) {
    const arrows = MERMAID_ARROW[e.type] || MERMAID_ARROW.sequence;
    const arrow = e.bidirectional ? arrows[1] : arrows[0];
    const label = e.label ? e.label : e.type === "sequence" ? "" : e.type;
    const tag = label ? `|${mmText(label).replace(/\|/g, "/")}|` : "";
    out.push(`  ${mmId(e.from)} ${arrow}${tag} ${mmId(e.to)}`);
  }
  for (const t of tracks) {
    out.push(`  classDef k_${t.id} stroke:${TOKENS.light.track[t.id]},stroke-width:2px`);
  }
  for (const t of tracks) {
    const ids = data.nodes.filter((x) => x.track === t.id).map((n) => "n_" + n.id);
    if (ids.length) out.push(`  class ${ids.join(",")} k_${t.id}`);
  }
  return out.join("\n") + "\n";
}

// ------------------------------------------------------------------- render

function routePath(points) {
  const pts = [];
  for (const p of points) {
    const last = pts[pts.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) pts.push(p);
  }
  if (pts.length < 2) return { d: "", pts };
  let d = `M${num(pts[0][0])} ${num(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    const inLen = Math.hypot(cx - px, cy - py);
    const outLen = Math.hypot(nx - cx, ny - cy);
    const r = Math.min(JOINT, inLen / 2, outLen / 2);
    const bx = cx - ((cx - px) / inLen) * r;
    const by = cy - ((cy - py) / inLen) * r;
    const ax = cx + ((nx - cx) / outLen) * r;
    const ay = cy + ((ny - cy) / outLen) * r;
    d += `L${num(bx)} ${num(by)}Q${num(cx)} ${num(cy)} ${num(ax)} ${num(ay)}`;
  }
  const end = pts[pts.length - 1];
  d += `L${num(end[0])} ${num(end[1])}`;
  return { d, pts };
}

// An end mark at `tip`, pointing away from `from`. `forId` ties the mark to its
// edge so a reader (or a test) can tell which mark belongs to which route.
function endMark(kind, tip, from, color, width, forId) {
  const dx = tip[0] - from[0];
  const dy = tip[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tag = ` data-end="${kind}"` + (forId ? ` data-for="${esc(forId)}"` : "");
  if (kind === "fan") {
    // Three spokes leave the tip and spread forward, the reverse of an arrowhead.
    let d = "";
    for (const a of [-0.5, 0, 0.5]) {
      const c = Math.cos(a);
      const s = Math.sin(a);
      const vx = ux * c - uy * s;
      const vy = ux * s + uy * c;
      d += `M${num(tip[0])} ${num(tip[1])}L${num(tip[0] + vx * 14)} ${num(tip[1] + vy * 14)}`;
    }
    return `<path${tag} d="${d}" fill="none" stroke="${color}" stroke-width="${num(width)}" stroke-linecap="round"/>`;
  }
  const size = 9;
  const half = 5;
  const bx = tip[0] - ux * size;
  const by = tip[1] - uy * size;
  const lx = bx - uy * half;
  const ly = by + ux * half;
  const rx = bx + uy * half;
  const ry = by - ux * half;
  const pts = `${num(lx)} ${num(ly)} ${num(tip[0])} ${num(tip[1])} ${num(rx)} ${num(ry)}`;
  if (kind === "open") {
    return `<polyline${tag} points="${pts}" fill="none" stroke="${color}" stroke-width="${num(Math.max(width, 1.5))}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  return `<polygon${tag} points="${pts}" fill="${color}"/>`;
}

function edgeSvg(def, points, color, attrs) {
  const style = EDGE_STYLES[def.type] || EDGE_STYLES.sequence;
  const { d, pts } = routePath(points);
  if (!d) return "";
  const dash = style.dash ? ` stroke-dasharray="${style.dash}"` : "";
  let out =
    `<path${attrs} d="${d}" fill="none" stroke="${color}" stroke-width="${num(style.width)}"` +
    `${dash} stroke-linecap="${style.cap}" stroke-linejoin="round"/>`;
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  if (style.head !== "none") out += endMark(style.head, last, prev, color, style.width, def.id);
  if (def.bidirectional && style.head === "arrow") out += endMark("arrow", pts[0], pts[1], color, style.width, def.id);
  return out;
}

function textEl(x, y, size, family, fill, weight, content, extra) {
  const w = weight ? ` font-weight="${weight}"` : "";
  return `<text x="${num(x)}" y="${num(y)}" font-size="${num(size)}" font-family="${family}" fill="${fill}"${w}${extra || ""}>${esc(content)}</text>`;
}

function haloText(x, y, size, tokens, content, extra) {
  return textEl(x, y, size, SANS, tokens.ink, 500, content,
    ` text-anchor="middle" stroke="${tokens.ground}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"${extra || ""}`);
}

function glyph(type, cx, cy, color) {
  if (type === "role") return `<circle cx="${num(cx)}" cy="${num(cy)}" r="4" fill="${color}"/>`;
  if (type === "gate") return `<polygon points="${num(cx)} ${num(cy - 5)} ${num(cx + 5)} ${num(cy)} ${num(cx)} ${num(cy + 5)} ${num(cx - 5)} ${num(cy)}" fill="${color}"/>`;
  if (type === "artifact") return `<rect x="${num(cx - 4)}" y="${num(cy - 4)}" width="8" height="8" fill="none" stroke="${color}" stroke-width="1.5"/>`;
  return `<polygon points="${num(cx)} ${num(cy - 5)} ${num(cx + 5)} ${num(cy + 4)} ${num(cx - 5)} ${num(cy + 4)}" fill="${color}"/>`;
}

function tabPath(x, y, h, r, w) {
  return `M${num(x + r)} ${num(y)}H${num(x + w)}V${num(y + h)}H${num(x + r)}Q${num(x)} ${num(y + h)} ${num(x)} ${num(y + h - r)}V${num(y + r)}Q${num(x)} ${num(y)} ${num(x + r)} ${num(y)}Z`;
}

function nodeSvg(node, box, tokens, expanded) {
  const color = tokens.track[node.track];
  const { x, y, w, h } = box;
  const attrs = ` data-node="${esc(node.id)}" data-track="${esc(node.track)}" data-kind="${esc(node.kind)}"` +
    (node.interchange ? ' data-interchange="true"' : "") + (node.standalone ? ' data-standalone="true"' : "") +
    (expanded ? ' data-expanded="true"' : "");
  let out = `<g${attrs}>`;
  if (node.kind === "milestone") {
    // A milestone is a filled marker on its line, not a box: the disc sits at
    // the middle of its authored box and the text stands to its left.
    const cx = x + w / 2;
    const cy = y + h / 2;
    const ex = cx - MARKER - 8;
    out += `<circle data-marker="${esc(node.id)}" cx="${num(cx)}" cy="${num(cy)}" r="${MARKER}" fill="${color}"/>`;
    out += textEl(ex, cy + 8, 12, MONO, tokens.ink, 600, node.label, ' text-anchor="end"');
    wrap(node.sublabel || "", 14).forEach((line, i) => {
      out += textEl(ex, cy + 21 + 13 * i, 10.5, SANS, tokens.ink, 400, line, ' text-anchor="end" data-sub="true"');
    });
    return out + "</g>";
  }
  out += `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="4" fill="${tokens.ground}" stroke="${color}" stroke-width="${node.kind === "platform" ? 1 : 1.5}"/>`;
  out += `<path d="${tabPath(x, y, h, 4, 8)}" fill="${color}"/>`;
  if (node.interchange) {
    out += `<rect x="${num(x - 4)}" y="${num(y - 4)}" width="${num(w + 8)}" height="${num(h + 8)}" rx="8" fill="none" stroke="${tokens.ink}" stroke-width="1.5"/>`;
  }
  const tx = x + 16;
  const avail = w - (tx - x) - 6;
  const sub = node.sublabel ? wrap(node.sublabel, Math.max(8, Math.floor(avail / 5.7))) : [];
  const blockH = 15 + 13 * sub.length;
  const top = y + (h - blockH) / 2;
  out += textEl(tx, top + 12, 12, MONO, tokens.ink, 600, node.label);
  sub.forEach((line, i) => {
    out += textEl(tx, top + 15 + 10 + 13 * i, 10.5, SANS, tokens.ink, 400, line, ' data-sub="true"');
  });
  return out + "</g>";
}

// The legend lives in a band of its own below the canvas (DD-13): a 1 px rule
// at the canvas bottom, then the samples. Nothing of the diagram is drawn in it.
function legendSvg(level, tokens, W, H) {
  const y0 = H + 22;
  let out = `<g data-legend="">`;
  out += `<path data-legend-rule="" d="M0 ${H}H${W}" fill="none" stroke="${tokens.dots}" stroke-width="1"/>`;
  out += textEl(32, y0, 11, SANS, tokens.ink, 700, "Legend", ' data-legend=""');
  if (level === 0) {
    [["1 route", 2.5], ["5+ routes", 6]].forEach(([label, width], i) => {
      const lx = 112 + i * 150;
      out += `<path data-legend-type="routes" d="M${lx} ${y0}H${lx + 32}" fill="none" stroke="${tokens.ink}" stroke-width="${num(width)}"/>`;
      out += textEl(lx + 40, y0 + 4, 10.5, SANS, tokens.ink, 400, label, ' data-legend=""');
    });
    return out + "</g>";
  }
  Object.keys(EDGE_STYLES).forEach((type, i) => {
    const lx = 112 + (i % 4) * 150;
    const y = y0 + Math.floor(i / 4) * 20;
    const s = EDGE_STYLES[type];
    const color = type === "bug" ? tokens.bug : tokens.ink;
    const dash = s.dash ? ` stroke-dasharray="${s.dash}"` : "";
    const tip = s.head === "fan" ? lx + 12 : lx + 26; // a fan opens past its tip, so it starts earlier
    out += `<path data-legend-type="${type}" d="M${lx} ${y}H${tip}" fill="none" stroke="${color}" stroke-width="${num(s.width)}"${dash} stroke-linecap="${s.cap}"/>`;
    if (s.head !== "none") out += endMark(s.head, [tip, y], [tip - 10, y], color, s.width);
    out += textEl(lx + 34, y + 4, 10.5, SANS, tokens.ink, 400, type, ' data-legend=""');
  });
  if (level === 2) {
    DETAIL_ORDER.forEach((type, i) => {
      const lx = 760 + i * 90;
      out += glyph(type, lx + 5, y0, tokens.ink);
      out += textEl(lx + 16, y0 + 4, 10.5, SANS, tokens.ink, 400, type, ' data-legend=""');
    });
  }
  return out + "</g>";
}

const detailItems = (node) => {
  const items = [];
  for (const type of DETAIL_ORDER) for (const d of node.details || []) if (d.type === type) items.push(d);
  return items;
};

// Nearest points of two disjoint rectangles (the leader's two ends).
function nearest(a, b) {
  const pick = (a0, a1, b0, b1) => {
    if (a1 < b0) return [a1, b0];
    if (b1 < a0) return [a0, b1];
    const m = (Math.max(a0, b0) + Math.min(a1, b1)) / 2;
    return [m, m];
  };
  const [ax, bx] = pick(a.x, a.x + a.w, b.x, b.x + b.w);
  const [ay, by] = pick(a.y, a.y + a.h, b.y, b.y + b.h);
  return { a: [ax, ay], b: [bx, by], dist: Math.hypot(ax - bx, ay - by) };
}

// The drawn box of a node: a milestone is its disc, not the authored box.
function drawnBox(node, box) {
  if (node.kind !== "milestone") return box;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  return { x: cx - MARKER, y: cy - MARKER, w: 2 * MARKER, h: 2 * MARKER };
}

// Does the segment a-b cross the open interior of rect r (x0,y0,x1,y1)?
function segmentCrosses(a, b, r) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [[-dx, a[0] - r.x0], [dx, r.x1 - a[0]], [-dy, a[1] - r.y0], [dy, r.y1 - a[1]]]) {
    if (p === 0) {
      if (q <= 0) return false;
    } else if (p < 0) {
      t0 = Math.max(t0, q / p);
    } else {
      t1 = Math.min(t1, q / p);
    }
  }
  return t0 < t1;
}

// What the panel must not cover: every lit station (authored box, plus the
// interchange ring), lit edge (its polyline widened by 6 px for stroke and end
// mark) and lit edge label (its rendered text rectangle).
function litBlockers(data, L, lit) {
  const rects = [];
  const lines = [];
  for (const node of data.nodes) {
    const b = L.nodes[node.id];
    if (!b || !lit.nodes.has(node.id)) continue;
    const g = node.interchange ? 4 : 0;
    rects.push({ x0: b.x - g, y0: b.y - g, x1: b.x + b.w + g, y1: b.y + b.h + g });
  }
  for (const e of data.edges) {
    const route = L.edges[e.id];
    if (!route || !lit.edges.has(e.id)) continue;
    lines.push(route.points);
    if (e.label && route.label) {
      const half = (String(e.label).length * 5.5 + 4) / 2;
      rects.push({ x0: route.label.x - half, y0: route.label.y - 8, x1: route.label.x + half, y1: route.label.y + 7 });
    }
  }
  return (r) =>
    rects.some((q) => r.x0 < q.x1 && q.x0 < r.x1 && r.y0 < q.y1 && q.y0 < r.y1) ||
    lines.some((pts) => {
      const grown = { x0: r.x0 - 6, y0: r.y0 - 6, x1: r.x1 + 6, y1: r.y1 + 6 };
      return pts.some((p, i) => i > 0 && segmentCrosses(pts[i - 1], p, grown));
    });
}

// The overlay panel's rectangle: of the four canvas corners (inset 16 px), the
// valid ones are those whose panel meets neither the node nor anything lit; the
// valid corner farthest from the node wins, ties top-right, bottom-right,
// top-left, bottom-left. No valid corner is an error, never a fallback.
function panelRect(id, box, hits, count, W, H) {
  const h = PANEL_HEAD + PANEL_ROW * (count - 1) + 14;
  const corners = [
    { corner: "top-right", x: W - PANEL_INSET - PANEL_W, y: PANEL_INSET },
    { corner: "bottom-right", x: W - PANEL_INSET - PANEL_W, y: H - PANEL_INSET - h },
    { corner: "top-left", x: PANEL_INSET, y: PANEL_INSET },
    { corner: "bottom-left", x: PANEL_INSET, y: H - PANEL_INSET - h },
  ].map((c) => ({ ...c, w: PANEL_W, h }));
  let best = null;
  for (const c of corners) {
    const meets = c.x < box.x + box.w && box.x < c.x + c.w && c.y < box.y + box.h && box.y < c.y + c.h;
    if (meets || hits({ x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h })) continue;
    const dist = nearest(box, c).dist;
    if (!best || dist > best.dist) best = { ...c, dist };
  }
  if (!best) throw new Error(`panel: no corner of view "${id}" clears the node and everything lit`);
  return best;
}

function panelSvg(node, box, hits, W, H, tokens) {
  const color = tokens.track[node.track];
  const items = detailItems(node);
  const nb = drawnBox(node, box);
  const p = panelRect(node.id, nb, hits, items.length, W, H);
  let n = nearest(nb, p);
  if (node.kind === "milestone") {
    // The leader leaves the drawn dot itself, along the line to the panel's nearest point.
    const cx = nb.x + MARKER;
    const cy = nb.y + MARKER;
    const tx = Math.min(Math.max(cx, p.x), p.x + p.w);
    const ty = Math.min(Math.max(cy, p.y), p.y + p.h);
    const len = Math.hypot(tx - cx, ty - cy);
    n = { a: [cx + ((tx - cx) / len) * MARKER, cy + ((ty - cy) / len) * MARKER], b: [tx, ty] };
  }
  let out = `<g data-panel="${esc(node.id)}" data-corner="${p.corner}">`;
  out += `<path data-leader="${esc(node.id)}" d="M${num(n.a[0])} ${num(n.a[1])}L${num(n.b[0])} ${num(n.b[1])}" fill="none" stroke="${tokens.ink}" stroke-width="1"/>`;
  out += `<rect data-panel-box="${esc(node.id)}" x="${num(p.x)}" y="${num(p.y)}" width="${num(p.w)}" height="${num(p.h)}" rx="6" fill="${tokens.ground}" stroke="${tokens.ink}" stroke-width="1"/>`;
  out += `<path d="${tabPath(p.x, p.y, p.h, 6, 8)}" fill="${color}"/>`;
  out += textEl(p.x + 20, p.y + 26, 13, MONO, tokens.ink, 700, node.label);
  if (node.sublabel) out += textEl(p.x + 20, p.y + 44, 10.5, SANS, tokens.ink, 400, node.sublabel, ' data-sub="true"');
  out += `<path d="M${num(p.x + 20)} ${num(p.y + 54)}H${num(p.x + p.w - 14)}" stroke="${tokens.dots}" stroke-width="1" fill="none"/>`;
  items.forEach((item, i) => {
    const ry = p.y + PANEL_HEAD + PANEL_ROW * i;
    out += glyph(item.type, p.x + 28, ry - 4, color);
    out += textEl(p.x + 42, ry, 11, SANS, tokens.ink, 400, item.label, ` data-item="${esc(item.type)}"`);
  });
  return out + "</g>";
}

// FR-7 highlight set of one node: the node, its edges, and the nodes at their
// other ends (a track endpoint stands for every node of that track).
export function highlightSet(data, id) {
  const nodes = new Set([id]);
  const edges = new Set();
  for (const e of data.edges) {
    if (e.from !== id && e.to !== id) continue;
    edges.add(e.id);
    const other = e.from === id ? e.to : e.from;
    if (String(other).startsWith("track:")) {
      for (const n of data.nodes) if (n.track === String(other).slice(6)) nodes.add(n.id);
    } else nodes.add(other);
  }
  return { nodes, edges };
}

function motionCss() {
  let css = "@media (prefers-reduced-motion: no-preference){";
  for (const type of EDGE_ORDER) {
    const s = EDGE_STYLES[type];
    if (!s.dash) continue;
    const period = s.dash.split(" ").reduce((a, b) => a + Number(b), 0);
    css += `@keyframes akili-flow-${type}{to{stroke-dashoffset:${num(-period)}}}`;
    css += `.e-${type}{animation:akili-flow-${type} ${num(period / FLOW_SPEED)}s linear infinite}`;
  }
  return css + "}";
}

export function render(data, options) {
  const opts = options || {};
  const level = opts.level === 0 || opts.level === 2 ? opts.level : 1;
  const theme = opts.theme === "dark" ? "dark" : "light";
  const motion = opts.motion === "css" ? "css" : "none";
  const tokens = TOKENS[theme];
  // One panel at a time: `expanded` is one node id (a list contributes its first id).
  const expandedId = level === 2 ? [].concat(opts.expanded || []).find((id) => typeof id === "string") : undefined;
  const expandedNode = expandedId === undefined ? undefined : data.nodes.find((n) => n.id === expandedId && detailItems(n).length);
  const L = data.layout[level === 2 ? 1 : level];
  const W = L.width;
  const H = L.height;
  const trackColor = (id) => tokens.track[id];
  const lit = expandedNode ? highlightSet(data, expandedNode.id) : null;
  const dimAttr = ` opacity="${num(tokens.dim)}"`;

  let body = "";
  // Ground and dot grid (one dashed path per row, rounded caps make the dots).
  // The dots stop at the canvas bottom: the legend band below has none.
  let rows = "";
  for (let y = -24; y <= H; y += 24) rows += `M-24 ${y}H${W + 24}`;
  body += `<rect x="${-PAD}" y="${-PAD}" width="${W + 2 * PAD}" height="${H + BAND + 2 * PAD}" fill="${tokens.ground}"/>`;
  body += `<path d="${rows}" fill="none" stroke="${tokens.dots}" stroke-width="2" stroke-linecap="round" stroke-dasharray="0 24"/>`;

  if (level === 0) {
    let frameText = "";
    for (const t of data.tracks.slice().sort((a, b) => a.order - b.order)) {
      const b = L.tracks[t.id];
      const color = trackColor(t.id);
      const members = data.nodes.filter((n) => n.track === t.id);
      body += `<g data-track="${esc(t.id)}">`;
      body += `<rect data-frame="${esc(t.id)}" x="${num(b.x)}" y="${num(b.y)}" width="${num(b.w)}" height="${num(b.h)}" rx="8" fill="${tokens.ground}" stroke="${color}" stroke-width="2"/>`;
      body += `<path d="${tabPath(b.x, b.y, b.h, 8, 10)}" fill="${color}"/>`;
      body += "</g>";
      frameText += `<g data-track-text="${esc(t.id)}">`;
      frameText += textEl(b.x + 24, b.y + 26, 14, SANS, tokens.ink, 700, t.label);
      const vertical = 40 + members.length * 16 <= b.h;
      if (vertical) {
        members.forEach((n, i) => {
          frameText += textEl(b.x + 24, b.y + 48 + i * 16, 11, MONO, tokens.ink, 400, n.label);
        });
      } else {
        let cx = b.x + 24;
        for (const n of members) {
          frameText += textEl(cx, b.y + 48, 11, MONO, tokens.ink, 400, n.label);
          cx += n.label.length * 6.6 + 18;
        }
      }
      frameText += "</g>";
    }
    const edges = aggregate(data);
    let labels = "";
    for (const a of edges) {
      const route = L.edges && L.edges[a.key];
      if (!route) continue;
      const width = Math.min(6, 1.5 + a.weight);
      const { d } = routePath(route.points);
      body += `<path data-edge="${esc(a.key)}" data-weight="${a.weight}" d="${d}" fill="none" stroke="${tokens.ink}" stroke-width="${num(width)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (route.label) labels += haloText(route.label.x, route.label.y + 4, 10.5, tokens, String(a.weight), ' data-weight-label="true"');
    }
    body += frameText + labels;
  } else {
    // L2 is the L1 drawing, dimmed except the expanded node's highlight set,
    // plus the overlay panel (DD-14); no coordinate is authored for it.
    const sorted = data.edges.map((e, i) => ({ e, i }))
      .sort((p, q) => EDGE_ORDER.indexOf(p.e.type) - EDGE_ORDER.indexOf(q.e.type) || p.i - q.i);
    let labels = "";
    for (const { e } of sorted) {
      const route = L.edges[e.id];
      if (!route) continue;
      const dim = lit && !lit.edges.has(e.id);
      const color = e.type === "bug" ? tokens.bug : e.type === "seed" ? tokens.track.growth : trackColor(trackIdOf(data, e.from));
      const cls = motion === "css" ? ` class="e-${e.type}"` : "";
      const drawn = edgeSvg(e, route.points, color, ` data-edge="${esc(e.id)}" data-type="${esc(e.type)}"${cls}`);
      body += dim ? `<g data-dim="edge"${dimAttr}>${drawn}</g>` : drawn;
      if (e.label && route.label) {
        labels += haloText(route.label.x, route.label.y + 4, 10.5, tokens, e.label, ` data-edge-label="${esc(e.id)}"${dim ? dimAttr : ""}`);
      }
    }
    for (const node of data.nodes) {
      const box = L.nodes[node.id];
      if (!box) continue;
      const dim = lit && !lit.nodes.has(node.id);
      const g = nodeSvg(node, box, tokens, node.id === (expandedNode && expandedNode.id));
      body += dim ? g.replace("<g ", `<g data-dim="node"${dimAttr} `) : g;
    }
    body += labels;
    if (expandedNode) body += panelSvg(expandedNode, L.nodes[expandedNode.id], litBlockers(data, L, lit), W, H, tokens);
  }
  body += legendSvg(level, tokens, W, H);

  const style = (opts.fonts ? String(opts.fonts) + "\n" : "") +
    (motion === "css" ? motionCss() : "");
  const vw = W + 2 * PAD;
  const vh = H + BAND + 2 * PAD;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-PAD} ${-PAD} ${vw} ${vh}" width="${vw}" height="${vh}" ` +
    `role="img" lang="en" aria-labelledby="akili-flow-title akili-flow-desc" data-level="${level}" data-theme="${theme}">` +
    `<title id="akili-flow-title">${esc(data.title)}</title>` +
    `<desc id="akili-flow-desc">${esc(data.description)}</desc>` +
    `<style>${style}</style>` +
    body +
    `</svg>\n`
  );
}
