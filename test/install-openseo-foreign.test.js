"use strict";

// @akili-spec changes/openseo-integration T4
//
// FR-10: on every target, an existing folder named like one of the four bundled
// OpenSEO skills is AKILI's only when it holds UPSTREAM.md; otherwise it is
// foreign -- skipped whole by `install` and by `update`, replaced only by
// `install --force`. Grok Bot reaches the same outcome through its ownership
// record (P-2). NFR-3: nothing here writes an MCP config file. Every test
// drives the real CLI as a subprocess with HOME and cwd pinned to a scratch
// directory; each fixture holds unique bytes that differ from AKILI's copy.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const AKILI_BIN = path.join(__dirname, "..", "bin", "akili.js");
const SOURCE_SKILLS = path.join(__dirname, "..", ".claude", "skills");
const NAMES = ["seo-project-setup", "openseo-audit", "seo-report", "ai-visibility-audit"];

// Local skills roots each tool writes under `--local` with HOME = scratch.
const TARGETS = {
  claude: [".claude/skills"],
  opencode: [".config/opencode/skills"],
  antigravity: [".gemini/skills", ".gemini/config/skills", ".gemini/antigravity-cli/skills"],
  codex: [".agents/skills"],
  cursor: [".agents/skills"],
  grokbot: [".grokbot/workflows"],
};

function stripAnsi(text) {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function mkHome(t) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-openseo-foreign-")));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}

// `update` asks the package manager how akili-specs is installed and then runs
// `install -g akili-specs@latest` (network plus a global write). A stub `npm`
// and `pnpm` first on PATH answer "installed" and make the install a no-op, so
// the reinstall really runs (no vacuous pass on a runner without a global
// install) and nothing outside the scratch HOME is touched. A shell stub needs
// POSIX, so the `update` cases are skipped on Windows. `child_process` is
// allowed here: this is a CLI subprocess test, and the stub is the only
// network surface (NFR-1).
const posixOnly = { skip: process.platform === "win32" ? "update needs a POSIX npm stub" : false };

function stubDir(home) {
  const dir = path.join(home, ".npm-stub");
  fs.mkdirSync(dir, { recursive: true });
  const script = '#!/bin/sh\ncase "$1" in\n  list) echo "akili-specs@9.9.9" ;;\n  root) echo "/nonexistent-akili-root" ;;\n  *) exit 0 ;;\nesac\n';
  for (const pm of ["npm", "pnpm"]) fs.writeFileSync(path.join(dir, pm), script, { mode: 0o755 });
  return dir;
}

function run(home, args) {
  const env = Object.assign({}, process.env, { HOME: home, USERPROFILE: home });
  if (args[0] === "update") env.PATH = stubDir(home) + path.delimiter + (process.env.PATH || "");
  const r = spawnSync(process.execPath, [AKILI_BIN, ...args], { cwd: home, encoding: "utf8", env });
  return { status: r.status, out: stripAnsi((r.stdout || "") + (r.stderr || "")) };
}

function listFiles(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else out.push(full);
    }
  })(dir);
  return out;
}

function foreignBytes(tool, name, rel) {
  return `foreign ${name} on ${tool} at ${rel}: developer-only bytes\n`;
}

// Plants <root>/<name>/SKILL.md (no UPSTREAM.md) for every name; returns [{file, bytes, name}].
function seed(home, tool) {
  const planted = [];
  for (const rel of TARGETS[tool]) {
    for (const name of NAMES) {
      const dir = path.join(home, ...rel.split("/"), name);
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, "SKILL.md");
      const bytes = foreignBytes(tool, name, rel);
      fs.writeFileSync(file, bytes);
      planted.push({ dir, file, bytes, name });
    }
  }
  return planted;
}

for (const tool of Object.keys(TARGETS)) {
  test(`@akili-spec changes/openseo-integration FR-10 (${tool}, install): foreign copies of the four names are skipped, bytes unchanged`, (t) => {
    const home = mkHome(t);
    const planted = seed(home, tool);

    const r = run(home, ["install", "--tool", tool, "--local"]);

    assert.equal(r.status, 0, r.out);
    for (const p of planted) {
      assert.equal(fs.readFileSync(p.file, "utf8"), p.bytes, `${p.name}: bytes unchanged`);
      assert.deepEqual(fs.readdirSync(p.dir), ["SKILL.md"], `${p.name}: nothing merged into the folder`);
      assert.equal(fs.existsSync(path.join(p.dir, "UPSTREAM.md")), false, `${p.name}: no UPSTREAM.md`);
      assert.match(r.out, new RegExp(`skip foreign .*[\\\\/]${p.name}\\b`), `${p.name}: reported as foreign`);
    }
    // NFR-3: no MCP config anywhere in the scratch HOME.
    // (Shipped docs such as mcp.md and .mcp.json.example are not configs.)
    const mcp = listFiles(home).filter((f) => /^\.?mcp([._-]?config)?\.(json|toml|ya?ml)$/i.test(path.basename(f)));
    assert.deepEqual(mcp, [], "NFR-3: no MCP config file written");
  });

  test(`@akili-spec changes/openseo-integration FR-10 (${tool}, update): foreign copies are still skipped, bytes unchanged`, posixOnly, (t) => {
    const home = mkHome(t);
    const planted = seed(home, tool);

    const r = run(home, ["update", "--tool", tool, "--local"]);

    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /Detected installation type: global/, "the stub made update see a global install");
    assert.match(r.out, /Reinstalling files with --force/, "the reinstall really ran");
    for (const p of planted) {
      assert.match(r.out, new RegExp(`skip foreign .*[\\\\/]${p.name}\\b`), `${p.name}: reported as foreign by update`);
      assert.equal(fs.readFileSync(p.file, "utf8"), p.bytes, `${p.name}: update left the bytes unchanged`);
      assert.equal(fs.existsSync(path.join(p.dir, "UPSTREAM.md")), false, `${p.name}: no UPSTREAM.md after update`);
    }
  });

  test(`@akili-spec changes/openseo-integration FR-10 (${tool}, install --force): foreign copies are replaced by AKILI's copy`, (t) => {
    const home = mkHome(t);
    const planted = seed(home, tool);

    const r = run(home, ["install", "--tool", tool, "--local", "--force"]);

    assert.equal(r.status, 0, r.out);
    for (const p of planted) {
      const source = fs.readFileSync(path.join(SOURCE_SKILLS, p.name, "SKILL.md"), "utf8");
      assert.equal(fs.readFileSync(p.file, "utf8"), source, `${p.name}: SKILL.md is AKILI's`);
      assert.equal(fs.existsSync(path.join(p.dir, "UPSTREAM.md")), true, `${p.name}: UPSTREAM.md present`);
    }
  });
}

test("@akili-spec changes/openseo-integration NFR-1: the test source makes no network call and reads no spec files", () => {
  const src = fs.readFileSync(__filename, "utf8");
  assert.doesNotMatch(src, /require\(["'](?:node:)?(?:https?|net|dns)["']\)/, "loads no network module");
  assert.doesNotMatch(src, /\bfetch\(/, "calls no fetch");
  assert.doesNotMatch(src, /docs[\\/]specs/, "reads nothing under the specs folder");
});
