"use strict";

// @akili-spec changes/openseo-integration (/akili-test coverage additions)
//
// Closes the gaps the author tests leave open: FR-1 Identifiers kept (explicit
// occurrence counts), FR-12 (the CHANGELOG entry), NFR-2 (English-only
// heuristic over the new shipped text), NFR-3 (no `model:` key in the
// command frontmatter; no OpenSEO MCP config in the installer or its shipped
// example) and NFR-6 (the command growth bound). Every expected value is a
// literal copied from the approved requirements at HEAD 7d633e3; the baseline
// line count of `.claude/commands/akili-seo.md` (391) is from commit a271a4d.
// AKILI_COVERAGE_ROOT points the suite at a scratch copy so each assertion can
// be shown red against a mutation; it defaults to the repository root.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.AKILI_COVERAGE_ROOT || path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

// The pin the bundle shipped with; its released CHANGELOG entry keeps it. The
// current pin is locked in openseo-bundle.test.js.
const PIN = "90ec204eea64ac7ee6347f01ddd50f3c8edbd246";
const FOUR = ["seo-project-setup", "openseo-audit", "seo-report", "ai-visibility-audit"];
const count = (text, re) => (text.match(re) || []).length;
// A bare `seo-audit` token: not part of `openseo-audit` or any longer name.
const BARE_CORE = /(?<![\w-])seo-audit(?![\w-])/g;

// Bounds a range by two anchors; fails when either is missing (never falls
// back to the end of the text).
function between(text, from, to, label) {
  const a = text.indexOf(from);
  assert.ok(a >= 0, `${label}: start anchor "${from}" not found`);
  const b = text.indexOf(to, a + from.length);
  assert.ok(b >= 0, `${label}: end anchor "${to}" not found`);
  return text.slice(a, b);
}

// ---- FR-1 Identifiers kept ----
test("FR-1 Identifiers kept THEN: the report tag and the upstream skill URL are present unchanged, once each", () => {
  const t = read(".claude/skills/openseo-audit/SKILL.md");
  assert.equal(count(t, /skill: "seo-audit"/g), 1, 'openseo-audit/SKILL.md: `skill: "seo-audit"` once');
  assert.equal(count(t, /https:\/\/openseo\.so\/docs\/skills\/seo-audit(?![\w-])/g), 1, "openseo-audit/SKILL.md: upstream URL once");
});
test("FR-1 Identifiers kept BUT: no other seo-audit occurrence is rewritten (A1 is the only openseo-audit; A3 the only one in seo-project-setup)", () => {
  const audit = read(".claude/skills/openseo-audit/SKILL.md");
  assert.equal(count(audit, /openseo-audit/g), 1, "openseo-audit/SKILL.md: only the A1 name line says openseo-audit");
  assert.ok(audit.includes("\nname: openseo-audit\n"), "openseo-audit/SKILL.md: A1 name line");
  assert.equal(count(audit, BARE_CORE), 2, "openseo-audit/SKILL.md: the two upstream seo-audit identifiers stay");
  const setup = read(".claude/skills/seo-project-setup/SKILL.md");
  assert.equal(count(setup, /openseo-audit/g), 1, "seo-project-setup/SKILL.md: only the A3 pointer says openseo-audit");
  assert.equal(count(setup, BARE_CORE), 0, "seo-project-setup/SKILL.md: no bare seo-audit left after A3");
  for (const n of ["seo-report", "ai-visibility-audit"]) {
    const s = read(`.claude/skills/${n}/SKILL.md`);
    assert.equal(count(s, /openseo-audit/g), 0, `${n}/SKILL.md gained an openseo-audit rewrite`);
  }
});

// ---- FR-12 CHANGELOG attribution ----
// Newest section that states the value, in document order ([Unreleased] first),
// so the check survives the release cut.
function openseoEntry() {
  const cl = read("CHANGELOG.md");
  const start = "- **Four OpenSEO skills are bundled";
  const a = cl.indexOf(start);
  assert.ok(a >= 0, `CHANGELOG.md: start anchor "${start}" not found`);
  const rest = cl.slice(a + start.length);
  const ends = [rest.search(/\n- \*\*/), rest.search(/\n## /), rest.search(/\n### /)].filter((v) => v >= 0);
  assert.ok(ends.length > 0, "CHANGELOG.md: end anchor of the OpenSEO entry not found");
  return start + rest.slice(0, Math.min(...ends));
}
test("FR-12 Entry THEN: one entry names source, license, holder, version, pin, the four skills, rename, bridge, guide and 45", () => {
  const e = openseoEntry();
  const need = [
    "every-app/open-seo",
    "MIT",
    "Copyright (c) 2026 Ben Senescu",
    "v1.0.38",
    PIN,
    ...FOUR.map((n) => `\`${n}\``),
    "Upstream's `seo-audit` ships as `openseo-audit`",
    "`/akili-seo`",
    "Phase 2C",
    "docs/integrations/openseo.md",
    "now ships 45 skills",
  ];
  for (const s of need) assert.ok(e.includes(s), `CHANGELOG OpenSEO entry lacks ${s}`);
  assert.equal(count(read("CHANGELOG.md"), /- \*\*Four OpenSEO skills are bundled/g), 1, "exactly one OpenSEO entry");
});
test("FR-12 Entry AND (KZ-002, checkable part): the entry's file claims are true of the tree", () => {
  const e = openseoEntry();
  assert.ok(e.includes("Core `seo-audit` is untouched"), "entry lacks the core seo-audit untouched claim");
  assert.ok(e.includes("The installer writes no MCP config"), "entry lacks the no-MCP-config claim");
  for (const rel of ["test/openseo-bundle.test.js", "test/install-openseo-foreign.test.js", "docs/integrations/openseo.md"]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `the entry names ${rel}, which does not exist`);
  }
  for (const n of FOUR) {
    for (const f of ["SKILL.md", "LICENSE", "NOTICE", "UPSTREAM.md"]) {
      assert.ok(fs.existsSync(path.join(ROOT, ".claude", "skills", n, f)), `entry claims ${n}/${f}`);
    }
  }
});

// ---- NFR-2 English only (heuristic) ----
const SPANISH_CHARS = /[áéíóúÁÉÍÓÚñÑ¿¡]/;
const SPANISH_WORDS = /\b(para|que|los|las|una|del|pero|también|porque|cuando|está|están|puede|sobre|desde)\b/i;
function englishTargets() {
  const files = [
    "docs/integrations/openseo.md",
    "docs/commands/akili-seo.md",
    ...FOUR.map((n) => `docs/skills/${n}.md`),
  ];
  for (const n of FOUR) for (const f of ["SKILL.md", "NOTICE", "UPSTREAM.md"]) files.push(`.claude/skills/${n}/${f}`);
  return files.map((rel) => [rel, read(rel)]);
}
test("NFR-2: the new shipped text holds no Spanish characters or function words", () => {
  const cmd = read(".claude/commands/akili-seo.md");
  const parts = [
    ...englishTargets(),
    [".claude/commands/akili-seo.md Phase 2C", between(cmd, "### Phase 2C: OpenSEO bridge (optional)", "\n### Phase 3", "Phase 2C")],
    [".claude/commands/akili-seo.md step 6-7", between(cmd, "\n6. Detect the OpenSEO MCP", "\n---", "Phase 0 steps 6-7")],
    ["CHANGELOG.md OpenSEO entry", openseoEntry()],
  ];
  const bad = [];
  for (const [label, text] of parts) {
    text.split("\n").forEach((line, i) => {
      if (SPANISH_CHARS.test(line) || SPANISH_WORDS.test(line)) bad.push(`${label}:${i + 1}: ${line.trim().slice(0, 80)}`);
    });
  }
  assert.deepEqual(bad, [], "non-English text in shipped OpenSEO files");
});

// ---- NFR-3 ----
test("NFR-3: the /akili-seo command frontmatter carries no model: key", () => {
  const cmd = read(".claude/commands/akili-seo.md");
  const fm = cmd.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(fm, "akili-seo.md has a frontmatter block");
  assert.doesNotMatch(fm[1], /^\s*model\s*:/m, "akili-seo.md frontmatter carries a model: key");
});
test("NFR-3: neither the installer nor its shipped MCP example carries an OpenSEO MCP server", () => {
  for (const rel of ["bin/akili.js", "bin/install-compare.js", "bin/persona.js", "bin/routing.js", "bin/skill-map.js", ".mcp.json.example"]) {
    if (!fs.existsSync(path.join(ROOT, rel))) continue;
    const t = read(rel);
    assert.ok(!/openseo\.so/i.test(t), `${rel} names the OpenSEO endpoint`);
  }
  assert.ok(!/openseo/i.test(read(".mcp.json.example")), ".mcp.json.example gained an OpenSEO server");
});

// ---- NFR-6 growth bound ----
const BASELINE_LINES = 391; // `git show a271a4d:.claude/commands/akili-seo.md | wc -l`
const MAX_GROWTH = 60;
test("NFR-6: /akili-seo grows by at most about 60 lines over the a271a4d baseline", () => {
  const lines = read(".claude/commands/akili-seo.md").split("\n").length - 1;
  assert.ok(lines > BASELINE_LINES, `akili-seo.md has ${lines} lines; the bridge edit should add some`);
  assert.ok(lines - BASELINE_LINES <= MAX_GROWTH, `akili-seo.md grew by ${lines - BASELINE_LINES} lines (> ${MAX_GROWTH})`);
});
test("NFR-6: the command does not restate the skills' tool calls (detail lives in the bundled skills)", () => {
  const cmd = read(".claude/commands/akili-seo.md");
  const p2c = between(cmd, "### Phase 2C: OpenSEO bridge (optional)", "\n### Phase 3", "Phase 2C");
  for (const t of ["run_site_audit", "get_project_context", "get_report_format", "save_report("]) {
    assert.ok(!p2c.includes(t), `Phase 2C restates the skill-owned call ${t}`);
  }
});

// ---- helper guard and NFR-1 self-check ----
test("guard: an anchor that does not exist fails the range helper (never falls back to the end)", () => {
  assert.throws(() => between("abc", "zzz-not-present", "c", "guard"), /start anchor/);
  assert.throws(() => between("abc", "a", "zzz-not-present", "guard"), /end anchor/);
});
test("NFR-1: this test makes no network or subprocess call and reads no spec-tree or temp path", () => {
  const src = fs.readFileSync(__filename, "utf8");
  const specTree = ["docs", "specs"].join("/");
  const tmp = ["", "tmp"].join("/");
  assert.ok(!src.includes(specTree), "source names the spec tree");
  assert.ok(!src.includes(`"${tmp}`) && !src.includes(`'${tmp}`) && !src.includes("`" + tmp), "source names the temp dir");
  assert.ok(!src.includes("tmp" + "dir"), "source touches a temp dir");
  const req = (m) => new RegExp(`require\\(\\s*["'](node:)?${m}["']\\s*\\)|from\\s+["'](node:)?${m}["']`);
  for (const m of ["ht" + "tp", "ht" + "tps", "n" + "et", "d" + "ns", "child" + "_process"]) {
    assert.ok(!req(m).test(src), `source loads the ${m} module`);
  }
  assert.ok(!new RegExp("\\b" + "fe" + "tch\\s*\\(").test(src), "source calls the global fetch");
});
