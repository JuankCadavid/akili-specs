"use strict";

// @akili-spec changes/akili-flow-interactive (T4: the PNG freshness pin, FR-5 / DD-10)
//
// The PNG is a hand-rendered artifact. Rasterizing is not deterministic across
// machines, so nothing here compares pixels or launches a browser: the sidecar
// proves which SVG the PNG was made from (SHA-256 of the raw committed bytes,
// never CRLF-normalized) and the PNG header proves its width.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SVG = path.join(ROOT, "assets/akili-flow.svg");
const PNG = path.join(ROOT, "assets/akili-flow.png");
const SIDECAR = path.join(ROOT, "assets/flow/akili-flow.png.json");

const sidecar = () => JSON.parse(fs.readFileSync(SIDECAR, "utf8"));

test("FR-5: the PNG is 1800 px wide and the sidecar records the same width", () => {
  const png = fs.readFileSync(PNG);
  assert.equal(png.toString("latin1", 12, 16), "IHDR");
  assert.equal(png.readUInt32BE(16), 1800);
  assert.equal(sidecar().width, png.readUInt32BE(16));
});

test("FR-5: the sidecar svgSha256 is the SHA-256 of the raw committed SVG", () => {
  const hash = crypto.createHash("sha256").update(fs.readFileSync(SVG)).digest("hex");
  assert.equal(sidecar().svgSha256, hash, "assets/akili-flow.png is stale: run node scripts/render-flow-png.js");
});

test("FR-5: the sidecar is exactly { svgSha256, width } in that order, LF, one trailing newline", () => {
  const raw = fs.readFileSync(SIDECAR, "utf8");
  assert.deepEqual(Object.keys(JSON.parse(raw)), ["svgSha256", "width"]);
  assert.ok(raw.endsWith("}\n") && !raw.endsWith("\n\n") && !raw.includes("\r"));
});
