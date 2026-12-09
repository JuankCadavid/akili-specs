"use strict";

// Builds every generated flow output from assets/flow/akili-flow.json:
// assets/akili-flow.svg (L1, light), assets/akili-flow-animated.svg (the same
// drawing plus an opacity-0 overlay animated by CSS) and the Mermaid block in
// docs/flow.md between its markers. Node built-ins only; the renderer is the
// packaged assets/flow/akili-flow.mjs, loaded by dynamic import (it is ESM).
//
// node scripts/build-flow.js            write the outputs
// node scripts/build-flow.js --check    exit 1 naming each stale file, write nothing
// --root=<dir> reads data, fonts and docs/flow.md from another tree (tests).

const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const PKG = path.join(__dirname, "..");
const START = "<!-- akili-flow:mermaid:start -->";
const END = "<!-- akili-flow:mermaid:end -->";
const FIGURE = /^!\[.*\]\(\.\.\/assets\/akili-flow-animated\.svg\)$/m;
const RELAY = [ // the loop relay, in order: the sequence edges, then the Kaizen hand-over and return
  "constitution-propose", "propose-specify", "specify-execute", "execute-test",
  "test-validate", "validate-archive", "archive-kaizen", "kaizen-propose",
];
const NODES = ["constitution", "propose", "specify", "execute", "test", "validate", "archive", "kaizen"];
const SLOT = 0.9; // seconds per relay edge
const PULSE = 7.4; // Bug Track pulse start, after the last trace has drawn

const num = (n) => String(Math.round(n * 10) / 10);
const need = (value, what) => {
  if (value === null || value === undefined) throw new Error("flow data: " + what);
  return value;
};
const tagOf = (svg, re, what) => need((re.exec(svg) || [])[0], what);
const attr = (tag, name) => (new RegExp("\\s" + name + '="([^"]*)"').exec(tag) || [])[1];

function overlay(svg, data, ink, bug) {
  const edgeD = (id) => need(attr(tagOf(svg, new RegExp('<path\\b[^>]*\\sdata-edge="' + id + '"[^>]*>'), "no edge " + id), "d"), "edge " + id + " has no route");
  const traces = RELAY.map((id, i) => `<path class="mo-t" d="${edgeD(id)}" pathLength="1" opacity="0" style="--d:${num(i * SLOT)}s"/>`);
  const bugs = data.edges.filter((e) => e.type === "bug");
  need(bugs.length || null, "no bug edge to pulse");
  const pulses = bugs.map((e) => `<path class="mo-b" d="${edgeD(e.id)}" opacity="0" style="--d:${PULSE}s"/>`);
  const glows = NODES.map((id, i) => {
    const node = need(data.nodes.find((n) => n.id === id), "no node " + id);
    const delay = `style="--d:${num(i === 0 ? 0 : (i - 1) * SLOT + 0.6)}s"`;
    if (node.kind === "milestone") {
      const c = tagOf(svg, new RegExp('<circle\\b[^>]*data-marker="' + id + '"[^>]*>'), "no marker " + id);
      return `<circle class="mo-n" cx="${attr(c, "cx")}" cy="${attr(c, "cy")}" r="${Number(attr(c, "r")) + 4}" opacity="0" ${delay}/>`;
    }
    const b = need(data.layout[1].nodes[id], "no box " + id);
    const pad = node.interchange ? 7 : 3; // outside the 1.5 px outline (and the interchange ring)
    return `<rect class="mo-n" x="${num(b.x - pad)}" y="${num(b.y - pad)}" width="${num(b.w + 2 * pad)}" height="${num(b.h + 2 * pad)}" rx="${pad + 4}" opacity="0" ${delay}/>`;
  });
  const css = `<style>
.mo-t,.mo-n,.mo-b{fill:none;stroke:${ink};animation-duration:9s;animation-delay:var(--d);animation-iteration-count:3;animation-fill-mode:none}
.mo-t{stroke-width:3;stroke-dasharray:1;stroke-dashoffset:1;stroke-linecap:butt;animation-name:mo-trace;animation-timing-function:linear}
.mo-n{stroke-width:2.5;animation-name:mo-glow;animation-timing-function:ease-in-out}
.mo-b{stroke:${bug};stroke-width:4;animation-name:mo-bug;animation-timing-function:ease-in-out}
@keyframes mo-trace{0%{stroke-dashoffset:1;opacity:.9}6.667%{stroke-dashoffset:0;opacity:.9}10%{stroke-dashoffset:0;opacity:0}100%{stroke-dashoffset:0;opacity:0}}
@keyframes mo-glow{0%{opacity:0}3.333%{opacity:.9}8.889%{opacity:0}100%{opacity:0}}
@keyframes mo-bug{0%{opacity:0}4.444%{opacity:.5}11.111%{opacity:0}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){.akili-motion,.akili-motion *{animation:none}}
</style>`;
  const G = '<g class="akili-motion" aria-hidden="true" pointer-events="none">';
  // Traces sit above the edges and below the stations; outlines above the stations and below the labels.
  const nodesAt = svg.indexOf("<g data-node=");
  const outlineAt = svg.lastIndexOf("<text", svg.indexOf("data-edge-label="));
  if (nodesAt < 0 || outlineAt < nodesAt) throw new Error("flow data: edge, node and label order");
  const end = svg.lastIndexOf("</svg>");
  return (
    svg.slice(0, nodesAt) + G + traces.concat(pulses).join("") + "</g>" +
    svg.slice(nodesAt, outlineAt) + G + glows.join("") + "</g>" +
    svg.slice(outlineAt, end) + css + svg.slice(end)
  );
}

async function build(root) {
  root = root || PKG;
  const r = await import(pathToFileURL(path.join(PKG, "assets/flow/akili-flow.mjs")).href);
  const data = JSON.parse(fs.readFileSync(path.join(root, "assets/flow/akili-flow.json"), "utf8"));
  const errors = r.validate(data);
  if (errors.length) throw new Error("flow data invalid: " + errors.slice(0, 3).join("; "));
  const fonts = fs.readFileSync(path.join(root, "assets/flow/akili-flow-fonts.css"), "utf8").replace(/\r\n/g, "\n");
  const svg = r.render(data, { level: 1, theme: "light", motion: "none", fonts });
  const outputs = {
    "assets/akili-flow.svg": svg,
    "assets/akili-flow-animated.svg": overlay(svg, data, r.TOKENS.light.ink, r.TOKENS.light.bug),
  };
  const flowPath = path.join(root, "docs/flow.md");
  if (fs.existsSync(flowPath)) {
    const text = fs.readFileSync(flowPath, "utf8");
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    const block = [START, "```mermaid", r.toMermaid(data).trim(), "```", END].join(eol);
    const a = text.indexOf(START);
    const b = text.indexOf(END);
    if (a >= 0 && b > a) outputs["docs/flow.md"] = text.slice(0, a) + block + text.slice(b + END.length);
    else {
      const fig = need(FIGURE.exec(text), "docs/flow.md has no figure line");
      const at = fig.index + fig[0].length;
      outputs["docs/flow.md"] = text.slice(0, at) + eol + eol + block + text.slice(at);
    }
  }
  return outputs;
}

module.exports = { build, START, END };

if (require.main === module) {
  const arg = process.argv.slice(2).find((a) => a.startsWith("--root="));
  const root = arg ? path.resolve(arg.slice(7)) : PKG;
  const check = process.argv.includes("--check");
  build(root).then((outputs) => {
    const stale = [];
    for (const [rel, text] of Object.entries(outputs)) {
      const file = path.join(root, rel);
      const have = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
      if (have === text) continue;
      stale.push(rel);
      if (!check) fs.writeFileSync(file, text);
    }
    if (check && stale.length) {
      console.error("build-flow: stale " + stale.join(", ") + " (run node scripts/build-flow.js)");
      process.exitCode = 1;
    } else console.log(stale.length ? "build-flow: wrote " + stale.join(", ") : "build-flow: up to date");
  }, (e) => {
    console.error("build-flow: " + e.message);
    process.exitCode = 1;
  });
}
