"use strict";

// @akili-spec changes/openseo-integration
//
// T8 -- the generic OpenSEO guide (FR-9, DD-10, DD-11, NFR-1, NFR-2). The scan
// covers the WHOLE file, code blocks included: a key in a config sample is the
// likeliest leak. AKILI_GUIDE_FILE points the test at a scratch copy so the
// falsifiers can run against a mutated page; it defaults to the shipped guide.
// Tests 1-7 read only that one shipped file; tests 8-11 (T9) read shipped docs.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const GUIDE = process.env.AKILI_GUIDE_FILE || path.join(__dirname, "..", "docs", "integrations", "openseo.md");
const text = () => fs.readFileSync(GUIDE, "utf8");

const HOST_ALLOW = new Set(["openseo.so", "app.openseo.so", "github.com", "example.com"]);

// DD-11: every violation the scan can name, over the whole text.
function scan(src) {
  const bad = [];
  for (const m of src.matchAll(/https?:\/\/([^\s/)\]>"'`]+)/gi)) {
    const host = m[1].replace(/:\d+$/, "").toLowerCase();
    if (!HOST_ALLOW.has(host)) bad.push(`URL host not allowed: ${host}`);
  }
  for (const m of src.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g)) bad.push(`email address: ${m[0]}`);
  for (const m of src.matchAll(/\b(AKIA|ASIA)[A-Z0-9]{8,}/g)) bad.push(`AWS key: ${m[0]}`);
  for (const m of src.matchAll(/(?<!\d)\d{12}(?!\d)/g)) bad.push(`12-digit run: ${m[0]}`);
  if (src.includes("/Users/")) bad.push("/Users/ path");
  if (/\/home\/[^/\s]+/.test(src)) bad.push("/home/<name>/ path");
  if (/[A-Za-z]:\\Users\\/.test(src)) bad.push("C:\\Users\\ path");
  return bad;
}

const TWELVE = [
  "ai-prompt-research",
  "ai-visibility-audit",
  "competitive-landscape",
  "competitor-analysis",
  "keyword-clustering",
  "keyword-research",
  "link-prospecting",
  "local-seo",
  "seo-audit",
  "seo-coach",
  "seo-project-setup",
  "seo-report",
];
const BUNDLED = ["ai-visibility-audit", "seo-audit", "seo-project-setup", "seo-report"];

function tableRows(src) {
  return src
    .split(/\r?\n/)
    .filter((l) => /^\| \d+ \| `/.test(l))
    .map((l) => l.split("|").map((c) => c.trim()));
}

test("1. the DD-11 scan finds nothing in the guide (code blocks included)", () => {
  assert.deepEqual(scan(text()), []);
});

test("2. the scan goes red on each planted leak", () => {
  const base = text();
  const red = (extra) => scan(base + "\n```\n" + extra + "\n```\n");
  assert.ok(red("contact: someone@client-domain.com").some((v) => v.startsWith("email")));
  assert.ok(red("see https://client-site.co").some((v) => v.startsWith("URL host")));
  assert.ok(red("key AKIAABCDEFGHIJKLMNOP").some((v) => v.startsWith("AWS key")));
  assert.ok(red("account 123456789012").some((v) => v.startsWith("12-digit")));
  assert.ok(red("/Users/someone/x").includes("/Users/ path"));
  assert.ok(red("/home/someone/x").includes("/home/<name>/ path"));
  assert.ok(red("C:\\Users\\someone").includes("C:\\Users\\ path"));
});

test("3. the 12 upstream skills are named, exactly 4 marked bundled", () => {
  const rows = tableRows(text());
  assert.deepEqual(rows.map((r) => r[2].replace(/`/g, "")).sort(), [...TWELVE].sort(), "skill table names");
  const bundled = rows.filter((r) => /^\*\*yes/.test(r[3])).map((r) => r[2].replace(/`/g, ""));
  assert.deepEqual(bundled.sort(), BUNDLED, "bundled marks");
  assert.equal(rows.filter((r) => /^no$/.test(r[3])).length, 8, "eight are not bundled");
});

test("4. the rename sentence is present", () => {
  assert.ok(text().includes("upstream `seo-audit` is renamed `openseo-audit` in AKILI"));
});

test("5. the Claude Code line is the only host-specific syntax", () => {
  const t = text();
  assert.equal(t.split("claude mcp add --transport http openseo https://app.openseo.so/mcp").length - 1, 1);
  const withoutLine = t.replace("claude mcp add --transport http openseo https://app.openseo.so/mcp", "");
  for (const re of [/claude mcp/i, /codex mcp/i, /opencode\.json/i, /\.cursor\//i, /\.mcp\.json/i, /\.toml\b/i, /--scope/]) {
    assert.ok(!re.test(withoutLine), `host syntax ${re}`);
  }
  assert.ok(t.includes("Add the same HTTP server in that host's MCP settings"));
});

test("6. the guide keeps its required sections and facts", () => {
  const t = text();
  for (const s of ["## Connect", "## The free check", "## Credits and data", "## The 12 skills", "## Install the other 8", "## Collisions and `--force`", "## How `/akili-seo` uses it"]) {
    assert.ok(t.includes(s), `missing ${s}`);
  }
  assert.ok(t.includes("is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu"));
  assert.ok(t.includes("Use OpenSEO to check my connection and list my projects."));
  assert.ok(t.includes("https://github.com/every-app/open-seo#self-hosting"));
  assert.ok(t.includes("90ec204eea64ac7ee6347f01ddd50f3c8edbd246"));
});

test("7. this test reads nothing under the spec tree or the system temp dir", () => {
  const src = fs.readFileSync(__filename, "utf8");
  const specTree = ["docs", "specs"].join("/");
  const tmp = ["", "tmp"].join("/");
  assert.ok(!src.includes(specTree), "source names the spec tree");
  assert.ok(!src.includes(`"${tmp}`) && !src.includes(`'${tmp}`) && !src.includes("`" + tmp), "source names the temp dir");
  const req = (m) => new RegExp(`require\\(\\s*["'](node:)?${m}["']\\s*\\)|from\\s+["'](node:)?${m}["']`);
  for (const m of ["ht" + "tp", "ht" + "tps", "n" + "et", "d" + "ns", "child" + "_process"]) {
    assert.ok(!req(m).test(src), `source loads the ${m} module`);
  }
  assert.ok(!new RegExp("\\b" + "fe" + "tch\\s*\\(").test(src), "source calls the global fetch");
});

// ---------------------------------------------------------------------------
// T9 -- skill pages, inventory rows, governance (FR-9 Linked, FR-11). These
// tests read shipped docs only. AKILI_GOVERNANCE_FILE points the governance
// checks at a scratch copy so the falsifiers can run against a mutation.

const ROOT = path.join(__dirname, "..");
const readDoc = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const GOV = () =>
  fs.readFileSync(process.env.AKILI_GOVERNANCE_FILE || path.join(ROOT, "docs", "skills", "governance.md"), "utf8").replace(/\r\n/g, "\n");
const FOUR = ["seo-project-setup", "openseo-audit", "seo-report", "ai-visibility-audit"];

test("8. each skill page exists, has the DD-12 sections and links the guide", () => {
  for (const n of FOUR) {
    const t = readDoc(`docs/skills/${n}.md`);
    for (const h of ["## Purpose", "## Use When", "## Upstream and license", "## AKILI adaptations", "## Integration point: `/akili-seo` Phase 2C"]) {
      assert.ok(t.includes(h), `${n}.md missing ${h}`);
    }
    assert.ok(t.includes("](../integrations/openseo.md)"), `${n}.md does not link the guide`);
  }
  assert.ok(readDoc("docs/commands/akili-seo.md").includes("## OpenSEO bridge (optional)"));
  assert.ok(readDoc("docs/commands/akili-seo.md").includes("](../integrations/openseo.md)"));
  assert.ok(readDoc("docs/overview.md").includes("](integrations/openseo.md)"), "overview does not link the guide");
  assert.ok(readDoc("docs/skills/README.md").includes("](../integrations/openseo.md)"), "skills README does not link the guide");
});

test("9. README and overview rows: four conditional rows with the author and Phase 2C", () => {
  const readme = readDoc("docs/skills/README.md").split("\n");
  const overview = readDoc("docs/overview.md").split("\n");
  for (const n of FOUR) {
    const r = readme.filter((l) => l.startsWith(`| [\`${n}\`](${n}.md) |`));
    assert.equal(r.length, 1, `README rows for ${n}`);
    assert.ok(r[0].includes("| conditional |") && r[0].includes("Ben Senescu — OpenSEO (MIT)") && r[0].includes("`/akili-seo` Phase 2C"), `README row ${n}`);
    const o = overview.filter((l) => l.startsWith(`| [\`${n}\`](skills/${n}.md) |`));
    assert.equal(o.length, 1, `overview rows for ${n}`);
    assert.ok(o[0].includes("| conditional |"), `overview row ${n}`);
  }
  assert.ok(overview.some((l) => l.startsWith("| OpenSEO bridge (`/akili-seo`) |")), "mechanism row");
  assert.ok(overview.some((l) => l.startsWith("| Phase 2C |")), "glossary entry");
});

test("10. governance defines the category, lists the bundle and wires the four", () => {
  const g = GOV();
  const a = g.indexOf("### Adapted third-party with provenance");
  assert.ok(a > g.indexOf("### Vendored third-party (verbatim)"), "category after the verbatim one");
  const sub = g.slice(a, g.indexOf("\n### ", a + 5));
  for (const n of FOUR) assert.ok(sub.includes(`\`${n}\``), `category lists ${n}`);
  assert.ok(sub.includes("**Rules 1 and 2 allow a closed, numbered list of text changes**"), "exception covers rules 1 and 2");
  assert.ok(/closed, numbered list of text changes/.test(sub) && sub.includes("`NOTICE`") && sub.includes("`UPSTREAM.md`"));
  const row = g.split("\n").find((l) => l.startsWith("| `conditional` |") && l.includes("`impeccable`"));
  for (const n of FOUR) {
    const m = row.match(new RegExp("`" + n + "` \\(([^)]*)\\)"));
    assert.ok(m, `conditional row lists ${n} with a parenthetical`);
    assert.ok(m[1].includes("`/akili-seo` Phase 2C"), `${n} names Phase 2C`);
    assert.ok(!/not yet wired/i.test(m[1]), `${n} carries "not yet wired"`);
  }
});

// Baseline of the verbatim subsection at the commit before T9, hard-coded (NFR-1).
const VERBATIM_BASELINE = "### Vendored third-party (verbatim)\n\nA second, narrower category for a skill AKILI ships **unmodified from its upstream**, because AKILI's design steps need every install to carry the same instructions. It is not the loophole in the environment-provided rule above: that rule stays as written for `orchestration`, `playwright-cli`, `hyperframes` and `archify`, and none of them may be copied on the strength of this category.\n\nA skill belongs here only when all four rules hold:\n\n1. **Unmodified upstream build.** The folder is a copy of the upstream's own build, byte-identical to it.\n2. **Frontmatter-only modification, declared.** The one permitted change is the AKILI governance block (`metadata`: author, source, adapted-by, adapted-for, binding) in the vendored `SKILL.md`, and `NOTICE` states it.\n3. **Three provenance files beside the skill.** `LICENSE` (upstream's, preserved), `NOTICE` (upstream's notices plus the modification statement, and that AKILI is not affiliated with the upstream project), and `UPSTREAM.md` (source, commit, versions, vendoring date, per-file checksums).\n4. **A hash-locked test, and a pin that moves only through the script.** `npm test` fails, naming the file, when any vendored byte differs from `UPSTREAM.md`; hand edits are caught, not trusted. The pin moves only through its sync script (`scripts/sync-impeccable.js`, `scripts/sync-nestjs-skills.js`; maintainer-only, from a local upstream checkout, no network); the pin check at release is in [`release-checklist.md`](../release-checklist.md).\n\nThe official NestJS set is six sibling folders from one upstream, accepted against acceptance checklist item 4 (*Size justified*), which prefers one skill with `references/`: fusing the six into one skill would change upstream bytes and break rule 1 (unmodified upstream build).\n\nAdapted skills (`adapted-by`, body edited) are not in this category; they follow the acceptance checklist below. A vendored skill still declares a `metadata.binding` and still needs its `docs/skills/<name>.md` page and README row.\n\n**Current members:**\n\n- `impeccable` (Paul Bakaus, Apache-2.0, `pbakaus/impeccable`). Its page is [`impeccable.md`](impeccable.md); the AKILI rules around it (skill source, engine gate, detector gate, fallback) live in `impeccable-bridge`, never in the vendored folder.\n- The official NestJS set, six folders pinned together at `@nestjs/skills` v0.1.1 (Kamil Mysliwiec, MIT, `nestjs/agent-skills`): `nestjs`, `nestjs-feature`, `nestjs-auth`, `nestjs-data`, `nestjs-testing`, `nestjs-production`. Each has its own `UPSTREAM.md` and `docs/skills/<name>.md` page; `nestjs-feature` leads `implement` on NestJS (see `backend-routing.md`).\n\n**Supersession.** Impeccable moved here from *Environment-provided skills*. This supersedes `changes/impeccable-design` NFR-1 (its no-vendoring rule, as applied to Impeccable) and the paragraph that recorded it in this file. Reports and specs written under the earlier rule describe the state at their time and are not rewritten.\n";

test("11. the vendored-verbatim subsection is unchanged", () => {
  const g = GOV();
  const a = g.indexOf("### Vendored third-party (verbatim)");
  assert.equal(g.slice(a, g.indexOf("\n### ", a + 5)), VERBATIM_BASELINE);
});
