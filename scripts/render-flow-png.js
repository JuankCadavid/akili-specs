#!/usr/bin/env node
"use strict";

// Release-time hand step (not shipped): render assets/akili-flow.svg to
// assets/akili-flow.png at 1800 px wide and pin the SVG it came from in
// assets/flow/akili-flow.png.json. Node built-ins only; playwright-core is
// found on the machine at runtime and is never a package dependency.
//
//   node scripts/render-flow-png.js
//   PLAYWRIGHT_CORE_PATH=<dir of playwright-core> node scripts/render-flow-png.js
//   PLAYWRIGHT_CHROMIUM_PATH=<browser binary> ...   (when the installed browser revision differs)
//
// Exit 2 when playwright-core cannot be found. Check the PNG by eye afterwards.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const SVG = path.join(ROOT, "assets/akili-flow.svg");
const PNG = path.join(ROOT, "assets/akili-flow.png");
const SIDECAR = path.join(ROOT, "assets/flow/akili-flow.png.json");
const WIDTH = 1800;

function findPlaywright() {
  const tries = [() => require.resolve("playwright-core", { paths: [ROOT] }), () => process.env.PLAYWRIGHT_CORE_PATH];
  for (const base of ["", "@playwright/cli/node_modules/"]) {
    tries.push(() => path.join(execFileSync("npm", ["root", "-g"], { encoding: "utf8", shell: process.platform === "win32" }).trim(), base + "playwright-core"));
  }
  for (const t of tries) {
    try {
      const p = t();
      if (p) return require(p);
    } catch (_) { /* try the next place */ }
  }
  return null;
}

async function main() {
  const pw = findPlaywright();
  if (!pw) {
    console.error("playwright-core not found. Install Playwright (npm i -g playwright) or set PLAYWRIGHT_CORE_PATH to the playwright-core folder, then re-run.");
    process.exit(2);
  }
  const bytes = fs.readFileSync(SVG);
  const [w, h] = ["width", "height"].map((a) => Number(new RegExp(`<svg[^>]*\\s${a}="(\\d+)"`).exec(bytes.toString("utf8"))[1]));
  const browser = await pw.chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {});
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: WIDTH / w });
    await page.goto(pathToFileURL(SVG).href);
    fs.writeFileSync(PNG, await page.screenshot({ type: "png" }));
  } finally {
    await browser.close();
  }
  const sidecar = { svgSha256: crypto.createHash("sha256").update(bytes).digest("hex"), width: WIDTH };
  fs.writeFileSync(SIDECAR, JSON.stringify(sidecar, null, 2) + "\n");
  console.log(`wrote ${path.relative(ROOT, PNG)} (${WIDTH} px wide) and ${path.relative(ROOT, SIDECAR)}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
