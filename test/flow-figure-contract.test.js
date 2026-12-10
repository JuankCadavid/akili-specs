"use strict";

// @akili-spec changes/flow-diagram-review (/akili-test: requirement contract)
// @akili-spec changes/akili-flow-interactive (T3: the figure pins read the data model)
//
// Clauses the author tests in test/flow-figure.test.js do not prove:
// no unpackaged command drawn, review beside security (one track, one colour,
// a CI cue, both Bug Track edges), the growth track and its seed link, the
// marketing sublabel, the font floor, size caps (PNG width: flow-png-sidecar), the FR-3
// anytime sentence, FR-4 alt wording, FR-5 release notes.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const SVG = read("assets/akili-flow.svg");
const ANIMATED = read("assets/akili-flow-animated.svg");
const DATA = JSON.parse(read("assets/flow/akili-flow.json"));
const COMMANDS = fs.readdirSync(path.join(ROOT, ".claude/commands"))
  .filter((f) => /^akili-.+\.md$/.test(f)).map((f) => "/" + f.replace(/\.md$/, ""));

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
// Station groups hold no nested group: first text is the name, the rest the wrapped sublabel.
const nodes = [...SVG.matchAll(/<g data-node="([^"]+)" data-track="([^"]+)" data-kind="([^"]+)"[^>]*>([\s\S]*?)<\/g>/g)].map((m) => {
  const texts = [...m[4].matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)].map((t) => ({ size: +/font-size="([\d.]+)"/.exec(t[1])[1], text: decode(t[2]) }));
  return { id: m[1], track: m[2], kind: m[3], label: texts[0].text, size: texts[0].size, sub: texts.slice(1).map((t) => t.text).join(" "), stroke: /<rect[^>]*stroke="([^"]+)"/.exec(m[4]) };
});
const node = (id) => nodes.find((n) => n.id === id) || assert.fail(`no node ${id}`);
const edgeTag = (id) => (SVG.match(new RegExp(`<path data-edge="${id}"[^>]*>`)) || assert.fail(`no edge ${id}`))[0];
const edgeLabel = (id) => (SVG.match(new RegExp(`<text[^>]*data-edge-label="${id}"[^>]*>([^<]*)</text>`)) || [])[1];
const drawn = [...SVG.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => decode(m[1].replace(/<[^>]*>/g, "")).trim());

function section(text, heading) {
  const start = text.indexOf(heading);
  assert.ok(start >= 0, `missing ${heading}`);
  const next = text.indexOf("\n## ", start + heading.length);
  return text.slice(start, next < 0 ? undefined : next);
}

// RETIRED: the three-lane pin ("01 / Once per project" ...) described the Archify layout; the
// figure is now eight tracks, so the same intent (nothing unpackaged is drawn) reads the data.
test("FR-1 BUT: every drawn station is a data node on its data track, and no drawn /akili-* name is unpackaged", () => {
  assert.deepEqual(DATA.tracks.map((t) => t.id), ["foundation", "loop", "kaizen", "operate", "assurance", "growth", "cost", "platform"]);
  assert.deepEqual(nodes.map((n) => [n.id, n.track]), DATA.nodes.map((n) => [n.id, n.track]));
  const names = drawn.flatMap((t) => t.match(/\/akili-[a-z-]+/g) || []);
  assert.deepEqual(names.filter((n) => !COMMANDS.includes(n)), []);
  assert.deepEqual(nodes.filter((n) => n.kind === "command").map((n) => n.label).sort(), COMMANDS.slice().sort());
});

// RETIRED: the Archify data-node-kind equality (one colour family) is replaced by the shared track.
test("FR-1 AND: /akili-review shares the assurance track and its colour with /akili-security, with a CI cue", () => {
  const review = node("review");
  const security = node("security");
  assert.equal(review.track, "assurance");
  assert.equal(security.track, "assurance");
  assert.equal(review.stroke[1], security.stroke[1]);
  assert.match(review.sub, /\bCI\b/);
});

test("FR-1 AND: both /akili-security and /akili-review have a dashed bug edge into /akili-propose, at least one labelled", () => {
  for (const id of ["security-propose", "review-propose"]) {
    const t = edgeTag(id);
    assert.match(t, /data-type="bug"/, id);
    assert.match(t, /stroke-dasharray=/, `${id} is not dashed`);
  }
  assert.ok([edgeLabel("security-propose"), edgeLabel("review-propose")].some((l) => l === "confirmed finding → Bug Track"), "no Bug Track label on either edge");
});

// @akili-spec changes/growth-angles (FR-8): the growth track and its link, kept on the new track model
test("FR-8: the growth track holds exactly /akili-seo and /akili-marketing, in the data and in the drawing", () => {
  assert.deepEqual(DATA.nodes.filter((n) => n.track === "growth").map((n) => n.label).sort(), ["/akili-marketing", "/akili-seo"]);
  assert.deepEqual(nodes.filter((n) => n.track === "growth").map((n) => n.label).sort(), ["/akili-marketing", "/akili-seo"]);
});

test("FR-8: the constitution to marketing seed edge is dashed and labelled", () => {
  const e = DATA.edges.find((x) => x.from === "constitution" && x.to === "marketing") || assert.fail("no seed edge");
  assert.equal(e.type, "seed");
  assert.match(edgeTag(e.id), /stroke-dasharray=/);
  assert.ok((edgeLabel(e.id) || "").trim().length > 0, "seed edge has no label");
});

test("FR-1 AND: /akili-marketing says it drafts and never publishes", () => {
  assert.match(node("marketing").sub, /draft/i);
  assert.match(node("marketing").sub, /never published/);
});

test("FR-1 AND IT MUST: font floor at 900 px in both SVGs (all text >= 5.5, node labels >= 8)", () => {
  for (const svg of [SVG, ANIMATED]) {
    const width = +svg.match(/viewBox="-?[\d.]+ -?[\d.]+ ([\d.]+) /)[1];
    const sizes = [...svg.matchAll(/<text\b[^>]*font-size="([\d.]+)"/g)].map((m) => +m[1]);
    assert.ok(Math.min(...sizes) * 900 / width >= 5.5, `min font ${Math.min(...sizes)} at width ${width}`);
    assert.ok(Math.min(...nodes.map((n) => n.size)) * 900 / width >= 8, `min label font at width ${width}`);
  }
  assert.ok(nodes.length >= COMMANDS.length);
});

// The PNG width (1800 px) is pinned in test/flow-png-sidecar.test.js.
test("FR-2 AND IT MUST: the PNG fits its size cap and both SVGs fit the 153,600 B cap", () => {
  const png = fs.readFileSync(path.join(ROOT, "assets/akili-flow.png"));
  assert.ok(png.length <= 409600, `PNG ${png.length} B`);
  for (const f of ["assets/akili-flow.svg", "assets/akili-flow-animated.svg"]) assert.ok(fs.statSync(path.join(ROOT, f)).size <= 153600, `${f} over 153,600 B`);
});

test("FR-3: the anytime sentence keeps its prefix and names both Bug Track sources, review from a local run", () => {
  const line = read("docs/flow.md").split("\n").find((l) => l.startsWith("Eight anytime commands run outside this loop")) || assert.fail("no anytime sentence");
  assert.match(line, /Confirmed `\/akili-security` findings, and confirmed critical `\/akili-review` findings from a local run, re-enter the loop through `\/akili-propose` on the Bug Track\./);
  const alt = read("docs/flow.md").match(/^!\[(.*)\]\(\.\.\/assets\/akili-flow-animated\.svg\)$/m)[1];
  for (const c of ["security", "review", "resume", "audit", "quick", "seo", "marketing", "finops"]) assert.ok(alt.includes(`/akili-${c}`), `alt lacks /akili-${c}`);
  assert.match(alt, /\/akili-review findings from a local run, enter the Bug Track/);
  assert.match(alt, /\/akili-seo and \/akili-marketing form the growth track, linked to \/akili-constitution: the PRD seeds the brand voice and angles, and they return as cited defaults\./);
});

test("FR-4: the README figure alt is the figure description: seven-step loop, eight anytime commands, CI review, growth track", () => {
  // T5: the old hand-written alt ("eight commands run any time", "security audit") is replaced by data.description.
  const img = read("README.md").match(/<img alt="([^"]*)"\s+src="[^"]*akili-flow-animated\.svg"/) || assert.fail("no figure img");
  for (const c of ["security", "review", "resume", "audit", "quick", "seo", "marketing", "finops"]) assert.ok(img[1].includes(`/akili-${c}`), `README alt lacks /akili-${c}`);
  assert.match(img[1], /\/akili-review \(local or in CI\)/);
  assert.match(img[1], /growth track/);
});

test("FR-5: [Unreleased] records the refresh as a patch; 2.37.0 and its release notes drop the figure debt", () => {
  // Stays true after the release script moves [Unreleased] into a dated 2.37.1 section.
  const log = read("CHANGELOG.md");
  const released = log.split("\n").find((l) => /^## \[2\.37\.1\] - \d{4}-\d{2}-\d{2}$/.test(l));
  const u = section(log, released || "## [Unreleased]");
  assert.doesNotMatch(u, /No unreleased changes yet\./);
  for (const s of ["`/akili-review`", "`/akili-marketing`", "Release class: patch", "`master`", "`releases/v2.37.0.md`", "`test/flow-figure.test.js`"])
    assert.ok(u.includes(s), `[Unreleased] lacks ${s}`);
  assert.doesNotMatch(u, /GitHub Release/, "[Unreleased] mentions the GitHub Release body");
  assert.doesNotMatch(section(log, "## [2.37.0]"), /Known debt: the lifecycle figure/);
  assert.doesNotMatch(read("releases/v2.37.0.md"), /Known debt: the lifecycle figure/);
});
