"use strict";

// Contract between docs/flow-embed.md and the <akili-flow> element source:
// the names the doc lists must equal the names the source defines, in BOTH
// directions. The doc side is parsed from its tables (first column, in
// backticks, under a section heading); the source side from observedAttributes,
// the class's public members, the DETAIL event map and the --akili-flow-* names.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
const DOC = fs.readFileSync(path.join(ROOT, "docs", "flow-embed.md"), "utf8").replace(/\r\n/g, "\n");
const SRC = fs.readFileSync(path.join(ROOT, "assets", "flow", "akili-flow-element.mjs"), "utf8").replace(/\r\n/g, "\n");

// First-column cells (the text inside backticks) of the table(s) under `## <heading>`.
function cells(heading) {
  const m = DOC.match(new RegExp("^## " + heading + "\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))", "m"));
  assert.ok(m, `docs/flow-embed.md has no "## ${heading}" section`);
  return m[1].split("\n").filter((l) => l.startsWith("| `")).map((l) => l.split("|")[1].trim().replace(/^`|`$/g, ""));
}
const sorted = (a) => [...new Set(a)].sort();
const same = (doc, src, what) => {
  assert.deepEqual(sorted(doc).filter((x) => !src.includes(x)), [], `${what}: in the doc but not in the element source`);
  assert.deepEqual(sorted(src).filter((x) => !doc.includes(x)), [], `${what}: in the element source but not in the doc`);
};

// Public class members: methods and accessors, not private (#x) and not lifecycle hooks.
const LIFECYCLE = ["constructor", "connectedCallback", "disconnectedCallback", "attributeChangedCallback"];
const members = [...SRC.matchAll(/^  (get |set )?([A-Za-z]\w*)\([^)]*\) \{/gm)].filter((m) => !LIFECYCLE.includes(m[2]));
const sourceMethods = members.filter((m) => !m[1]).map((m) => m[2] + "()");
const sourceProps = members.filter((m) => m[1]).map((m) => m[2]);
const detail = SRC.match(/const DETAIL = \{([\s\S]*?)\n\};/)[1];
const sourceEvents = [...detail.matchAll(/"(akili-flow:\w+)":/g)].map((m) => m[1]);

test("attribute names equal observedAttributes, both ways", () => {
  const src = JSON.parse(SRC.match(/observedAttributes = (\[[^\]]*\])/)[1]);
  same(cells("Attributes"), src, "attributes");
});

test("method and property names equal the element's public members, both ways", () => {
  const docNames = cells("Properties and methods");
  same(docNames.filter((n) => n.endsWith(")")).map((n) => n.replace(/\(.*\)/, "()")), sourceMethods, "methods");
  same(docNames.filter((n) => !n.endsWith(")")), sourceProps, "properties");
});

test("event names and payload fields equal the DETAIL map, both ways", () => {
  same(cells("Events"), sourceEvents, "events");
  for (const m of detail.matchAll(/"(akili-flow:\w+)": \(e\) => \(\{ (\w+):/g)) {
    const row = DOC.split("\n").find((l) => l.startsWith("| `" + m[1] + "`"));
    assert.ok(row && row.includes("`{ " + m[2]), `${m[1]}: the doc row does not show payload field ${m[2]}`);
  }
});

test("CSS custom property names equal the element's --akili-flow-* names, both ways", () => {
  const norm = (n) => n.replace(/^(--akili-flow-track-).*/, "$1<id>");
  const src = [...SRC.matchAll(/--akili-flow-[a-z-]+/g)].map((m) => norm(m[0]));
  same(cells("CSS custom properties").map(norm), src, "custom properties");
});

test("track ids and defaults in the doc equal TOKENS", async () => {
  const { TOKENS } = await import(pathToFileURL(path.join(ROOT, "assets", "flow", "akili-flow.mjs")).href);
  const section = DOC.match(/^## CSS custom properties\n([\s\S]*?)^## /m)[1];
  for (const theme of ["light", "dark"]) {
    for (const [id, hex] of Object.entries(TOKENS[theme].track)) {
      assert.ok(new RegExp("`" + id + "` " + hex.replace("#", "#?") + "\\b", "i").test(section), `${theme} track ${id} ${hex}: not in the doc`);
    }
    for (const k of ["ground", "ink", "dots", "bug"]) assert.ok(section.toUpperCase().includes(TOKENS[theme][k].toUpperCase()), `${theme} ${k} ${TOKENS[theme][k]}: not in the doc`);
  }
});

test("the doc names no website repository path or URL", () => {
  assert.doesNotMatch(DOC, /https?:\/\//i, "an absolute URL is in the doc");
  assert.doesNotMatch(DOC, /\bwebsite\b|\bwww\./i, "the doc mentions a website repository");
});
