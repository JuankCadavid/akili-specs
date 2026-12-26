"use strict";
// @akili-spec changes/model-routing-remote-sync FR-8
// Drives scripts/export-model-routing.js as a process. No network.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { validateRegistry } = require("../bin/model-registry");

const ROOT = path.resolve(__dirname, "..");
const SCRIPT = path.join(ROOT, "scripts", "export-model-routing.js");
const PACKAGED = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude", "templates", "model-registry.json"), "utf8"));

const run = (args, script = SCRIPT) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
const lines = (text) => text.split("\n").filter(Boolean);

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "akili-export-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// A copy of the script, bin/ and the templates, with an edited packaged registry.
function packageWith(t, edit) {
  const pkg = tempDir(t);
  for (const rel of ["bin", path.join(".claude", "templates"), path.join("scripts", "export-model-routing.js")]) {
    fs.cpSync(path.join(ROOT, rel), path.join(pkg, rel), { recursive: true });
  }
  const file = path.join(pkg, ".claude", "templates", "model-registry.json");
  const registry = structuredClone(PACKAGED);
  edit(registry);
  fs.writeFileSync(file, JSON.stringify(registry, null, 2) + "\n");
  return { pkg, script: path.join(pkg, "scripts", "export-model-routing.js") };
}

function exported(t) {
  const out = path.join(tempDir(t), "nested", "model-routing.json");
  const result = run(["--out", out]);
  assert.equal(result.status, 0, result.stderr);
  return { out, result, text: fs.readFileSync(out, "utf8") };
}

test("Export: a valid file with the mechanics, the same revision and updatedAt, no placeholder, removals listed", (t) => {
  const { out, result, text } = exported(t);
  const registry = JSON.parse(text);
  assert.deepEqual(validateRegistry(registry), []);
  assert.equal(registry.revision, PACKAGED.revision);
  assert.equal(registry.updatedAt, PACKAGED.updatedAt);
  for (const [key, host] of Object.entries(PACKAGED.hosts)) {
    for (const field of ["label", "cliSuggestion", "pin", "wrapper"]) {
      assert.deepEqual(registry.hosts[key][field], host[field], `${key}.${field}`);
    }
  }
  assert.doesNotMatch(text, /<CONFIRM/i);
  assert.equal(text, JSON.stringify(registry, null, 2) + "\n");
  assert.ok(result.stdout.includes(out), result.stdout);
  assert.ok(result.stdout.includes(`revision ${PACKAGED.revision}`), result.stdout);
  assert.ok(result.stdout.includes(PACKAGED.updatedAt), result.stdout);
  assert.match(result.stdout, /tierPreference\.T6: removed an unresolved placeholder candidate/);
  assert.match(result.stdout, /notes\.T6: removed a note with a placeholder or pricing/);
});

// changes/antigravity-grok-cli FR-8 *Publishing*.
test("Export: the file holds six hosts, grok included, at a revision above 1", (t) => {
  const registry = JSON.parse(exported(t).text);
  assert.deepEqual(Object.keys(registry.hosts), ["claude", "opencode", "antigravity", "codex", "cursor", "grok"]);
  assert.ok(registry.revision > 1, String(registry.revision));
});

test("Export: byte-identical when run again on the same input", (t) => {
  assert.equal(exported(t).text, exported(t).text);
});

test("Export: with no --out it writes dist/model-routing.json under the repository root", (t) => {
  const { pkg, script } = packageWith(t, () => {});
  const result = spawnSync(process.execPath, [script], { encoding: "utf8", cwd: tempDir(t) });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(fs.existsSync(path.join(pkg, "dist", "model-routing.json")));
});

test("Export cannot be valid: an emptied tier exits 1, prints the problem and writes nothing", (t) => {
  const { pkg, script } = packageWith(t, (r) => { r.hosts.codex.tierPreference.T1 = ["<CONFIRM ID>"]; });
  const result = run([], script);
  assert.equal(result.status, 1, result.stdout);
  assert.deepEqual(lines(result.stderr), ["hosts.codex.tierPreference.T1: must be a non-empty list"]);
  assert.equal(fs.existsSync(path.join(pkg, "dist")), false);

  const out = path.join(pkg, "kept.json");
  fs.writeFileSync(out, "previous\n");
  assert.equal(run(["--out", out], script).status, 1);
  assert.equal(fs.readFileSync(out, "utf8"), "previous\n");
});

test("Export: a packaged registry that is not JSON is one problem line, exit 1, nothing written", (t) => {
  const { pkg, script } = packageWith(t, () => {});
  fs.writeFileSync(path.join(pkg, ".claude", "templates", "model-registry.json"), "{");
  const result = run([], script);
  assert.equal(result.status, 1, result.stdout);
  assert.equal(lines(result.stderr).length, 1, result.stderr);
  assert.match(result.stderr, /is not valid JSON/);
  assert.equal(fs.existsSync(path.join(pkg, "dist")), false);
});

test("Check: a publishable file exits 0 with one line", (t) => {
  const { out } = exported(t);
  const result = run(["--check", out]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(lines(result.stdout).length, 1, result.stdout);
  assert.match(result.stdout, /^OK /);
  assert.equal(result.stderr, "");
});

// Each row breaks exactly one thing in a publishable file.
const BROKEN = [
  ["a placeholder", (r) => { r.extra = "<CONFIRM ID>"; }, "placeholder: the document holds an unresolved <CONFIRM marker"],
  ["pricing text", (r) => { r.hosts.claude.notes.T1 = "5 USD per run"; }, "hosts.claude.notes.T1: pricing is not published"],
  ["a pricing field", (r) => { r.hosts.claude.models[0].price = 3; }, "hosts.claude.models[0].price: pricing is not published"],
  ["a schema error", (r) => { r.revision = 0; }, "revision: must be an integer from 1 to 999999999"],
  ["a missing mechanic", (r) => { delete r.hosts.claude.pin; }, "hosts.claude.pin: is required in a published file"],
  ["a note that cannot be turned into text", (r) => { r.hosts.claude.notes.T1 = { toString: 1 }; }, "hosts.claude.notes.T1: must be plain text"],
];
for (const [name, edit, problem] of BROKEN) {
  test(`Check: ${name} exits 1 and prints the problem`, (t) => {
    const { out, text } = exported(t);
    const registry = JSON.parse(text);
    edit(registry);
    fs.writeFileSync(out, JSON.stringify(registry));
    const result = run(["--check", out]);
    assert.equal(result.status, 1, result.stdout);
    assert.deepEqual(lines(result.stderr), [problem]);
    assert.equal(result.stdout, "");
  });
}

test("Check: an unreadable file and invalid JSON are one problem line, not a stack trace", (t) => {
  const dir = tempDir(t);
  const bad = path.join(dir, "bad.json");
  fs.writeFileSync(bad, "{");
  for (const [file, problem] of [[path.join(dir, "absent.json"), /cannot be read \(ENOENT\)/], [bad, /is not valid JSON/]]) {
    const result = run(["--check", file]);
    assert.equal(result.status, 1, result.stdout);
    assert.equal(lines(result.stderr).length, 1, result.stderr);
    assert.match(result.stderr, problem);
  }
});

test("Arguments are strict: unknown flag, positional, missing value and --out with --check are usage errors", (t) => {
  const { pkg, script } = packageWith(t, () => {});
  for (const args of [["--nope"], ["file.json"], ["--out"], ["--check"], ["--out", "a.json", "--check", "b.json"]]) {
    const result = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", cwd: pkg });
    assert.equal(result.status, 1, `${args.join(" ")}: ${result.stdout}`);
    assert.match(result.stderr, /^Usage: /m, args.join(" "));
    assert.doesNotMatch(result.stderr, /\n\s+at /, args.join(" "));
  }
  assert.equal(fs.existsSync(path.join(pkg, "dist")), false);
  assert.equal(fs.existsSync(path.join(pkg, "a.json")), false);
});

test("The npm script, the ignored dist/ and the CI syntax line are wired", () => {
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
  assert.equal(JSON.parse(read("package.json")).scripts["export:model-routing"], "node scripts/export-model-routing.js");
  assert.match(read(".gitignore"), /^dist\/\r?$/m);
  assert.match(read(path.join(".github", "workflows", "ci.yml")), /node --check scripts\/export-model-routing\.js/);
});
