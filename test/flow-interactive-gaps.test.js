"use strict";

// @akili-spec changes/akili-flow-interactive (Tester gap fill: FR-5 hand step, NFR-4, NFR-5)
//
// Scenario clauses the author suites do not assert: the PNG is a documented
// maintainer step that no test or CI job runs (FR-5), no shipped file, test or
// script cites this spec's folder (NFR-4), and every file this spec compares
// byte for byte is declared -text (NFR-5). Expected values are inlined.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const PKG = JSON.parse(read("package.json"));
const BROWSER_RUNNER = /\b(?:require|import)\s*\(?\s*["'][^"']*(?:playwright|puppeteer|render-flow-png)[^"']*["']|from\s+["'][^"']*(?:playwright|puppeteer)[^"']*["']/;

test("FR-5 AND: docs/release-checklist.md documents the hand step node scripts/render-flow-png.js with a Playwright found on the machine", () => {
  const step = read("docs/release-checklist.md").split("\n").find((l) => l.includes("node scripts/render-flow-png.js"));
  assert.ok(step, "release checklist has no render-flow-png step");
  assert.match(step, /Playwright/);
  assert.match(step, /assets\/flow\/akili-flow\.png\.json/, "the step names the sidecar to commit");
});

test("FR-5 AND IT MUST NOT: no test file, npm script or CI workflow runs a browser or the PNG renderer, and the package does not ship it", () => {
  const tests = fs.readdirSync(path.join(ROOT, "test")).filter((f) => /\.(c|m)?js$/.test(f) && f !== path.basename(__filename));
  const runners = tests.filter((f) => BROWSER_RUNNER.test(read(`test/${f}`)));
  assert.deepEqual(runners, [], "a test loads a browser driver or the PNG renderer");
  for (const [name, cmd] of Object.entries(PKG.scripts)) assert.doesNotMatch(cmd, /render-flow-png|playwright|puppeteer/, `npm script ${name}`);
  for (const wf of fs.readdirSync(path.join(ROOT, ".github/workflows")))
    assert.doesNotMatch(read(`.github/workflows/${wf}`), /render-flow-png|playwright|puppeteer/i, wf);
  assert.ok(!PKG.files.some((f) => f === "scripts" || f.startsWith("scripts/render-flow")), "the PNG renderer is shipped");
  assert.ok(fs.existsSync(path.join(ROOT, "scripts/render-flow-png.js")), "the documented renderer is missing");
});

test("FR-5 falsifier: the browser-runner pattern catches a require, an import and a dynamic import", () => {
  for (const s of ['require("playwright-core")', "import { chromium } from 'playwright'", 'await import("../scripts/render-flow-png.js")'])
    assert.ok(BROWSER_RUNNER.test(s), s);
  assert.equal(BROWSER_RUNNER.test('const skill = "playwright-cli";'), false, "a plain string must not count");
});

const NEEDLE = "docs/specs/" + "changes/akili-flow-" + "interactive";

function citations(roots, base = ROOT) {
  const hits = [];
  const walk = (rel) => {
    const abs = path.join(base, rel);
    if (!fs.existsSync(abs) || rel === "docs/specs" || rel.includes("node_modules")) return;
    if (fs.statSync(abs).isDirectory()) return fs.readdirSync(abs).forEach((f) => walk(path.posix.join(rel, f)));
    if (/\.(png|jpe?g|gif|ico|woff2?|ttf|zip|tgz)$/i.test(rel)) return;
    if (fs.readFileSync(abs, "utf8").includes(NEEDLE)) hits.push(rel);
  };
  roots.forEach(walk);
  return hits;
}

test("NFR-4: no shipped file, test, script or .gitattributes cites this spec's folder", () => {
  const shipped = PKG.files.filter((f) => !f.startsWith("!"));
  assert.deepEqual(citations([...shipped, "test", "scripts", ".gitattributes"]), []);
});

test("NFR-4 falsifier: the scan reports a planted citation", (t) => {
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "nfr4-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, "docs"));
  fs.writeFileSync(path.join(dir, "docs/x.md"), `see ${NEEDLE}/design.md\n`);
  assert.deepEqual(citations(["docs"], dir), ["docs/x.md"]);
});

test("NFR-5: every file this spec compares byte for byte has a -text line in .gitattributes", () => {
  const attrs = read(".gitattributes").split("\n").map((l) => l.trim().split(/\s+/));
  for (const f of ["assets/akili-flow.svg", "assets/akili-flow-animated.svg", "assets/flow/akili-flow.png.json"])
    assert.ok(attrs.some(([p, ...a]) => p === f && a.includes("-text")), `${f} lacks -text`);
});
