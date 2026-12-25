#!/usr/bin/env node
// @akili-spec changes/model-routing-remote-sync
// Writes the publishable model registry from the packaged one (FR-8), or checks
// an existing file with --check. Reads and writes local files only.

const fs = require("fs");
const path = require("path");
const { parseArgs } = require("util");
const { toPublishable, publishableProblems } = require("../bin/model-registry");

const ROOT = path.resolve(__dirname, "..");
const PACKAGED_PATH = path.join(ROOT, ".claude", "templates", "model-registry.json");
const DEFAULT_OUT = path.join(ROOT, "dist", "model-routing.json");
const USAGE = "Usage: export-model-routing.js [--out <file> | --check <file>]";

function fail(problems) {
  for (const problem of problems) console.error(problem);
  process.exitCode = 1;
}

// { value } or { problem }.
function readJson(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    return { problem: `${file}: cannot be read (${error.code})` };
  }
  try {
    return { value: JSON.parse(text) };
  } catch {
    return { problem: `${file}: is not valid JSON` };
  }
}

function check(file) {
  const { value, problem } = readJson(file);
  if (problem) return fail([problem]);
  // Never toPublishable here: it expects the packaged registry, not any input.
  const problems = publishableProblems(value);
  if (problems.length) return fail(problems);
  console.log(`OK ${file}: publishable, revision ${value.revision}, updatedAt ${value.updatedAt}`);
}

function exportRegistry(out) {
  const { value, problem } = readJson(PACKAGED_PATH);
  if (problem) return fail([problem]);
  const { registry, removed } = toPublishable(value);
  const problems = publishableProblems(registry);
  if (problems.length) return fail(problems);
  try {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(registry, null, 2) + "\n");
  } catch (error) {
    return fail([`${out}: cannot be written (${error.code})`]);
  }
  console.log(`Wrote ${out}`);
  console.log(`revision ${registry.revision}, updatedAt ${registry.updatedAt}`);
  for (const item of removed) console.log(item);
}

function main() {
  let values;
  try {
    ({ values } = parseArgs({ options: { out: { type: "string" }, check: { type: "string" } }, strict: true, allowPositionals: false }));
  } catch (error) {
    return fail([error.message, USAGE]);
  }
  if (values.out !== undefined && values.check !== undefined) return fail(["--out and --check cannot be used together", USAGE]);
  if (values.check !== undefined) return check(values.check);
  exportRegistry(path.resolve(values.out ?? DEFAULT_OUT));
}

main();
