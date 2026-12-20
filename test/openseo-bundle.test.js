"use strict";

// @akili-spec changes/openseo-integration
//
// T2 -- hash lock and provenance for the four bundled OpenSEO skills
// (FR-1, FR-2, FR-3, NFR-1, NFR-4; design section 5, DD-2). Every hash is
// hard-coded here and computed over RAW bytes (Buffers, no line-ending
// normalization). The A-rows are reversed by exact single-occurrence
// replacement, never a global replace, so the result can be compared with the
// upstream hash. The test reads only shipped files under .claude/skills/.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const SKILLS = path.join(__dirname, "..", ".claude", "skills");
const PIN = "90ec204eea64ac7ee6347f01ddd50f3c8edbd246";
const LICENSE_SHA = "c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06";

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const raw = (rel) => fs.readFileSync(path.join(SKILLS, rel));

// Per folder: upstream SKILL.md hash (design section 5) and the shipped
// hashes recorded at T1. Adaptations name the A-rows that the reversal undoes.
const BUNDLE = {
  "seo-project-setup": {
    adaptations: ["A2", "A3"],
    upstream: "88b3e255c15c40ee49f5367d1dd41767ae3d54129d811e3151ae67eb8d62ca94",
    shipped: {
      "SKILL.md": "c9812051ca330222bda9ad6b94a040e93dd9d5f4cdfb283a49cadb699bced6f1",
      LICENSE: LICENSE_SHA,
      NOTICE: "fb2e66852a136e7de0b16448e1f1d8a093910308e43c993178f3a54fde5cd3d2",
    },
  },
  "openseo-audit": {
    adaptations: ["A1", "A2", "A4"],
    upstream: "a1c18062ebb489332817d2ae1af497429d24591bbe448043acc369f5f99081db",
    shipped: {
      "SKILL.md": "25021351531604a098b22082d2ac5ed8ee700fb35a2a2a4fa915b9d047c734a6",
      LICENSE: LICENSE_SHA,
      NOTICE: "6d9298e1d1c57748522da3fee4bfd90162379f8ceba5b0fff93c555cda14daa8",
    },
  },
  "seo-report": {
    adaptations: ["A2"],
    upstream: "084583fd91f0642b847972760d2c47d9110c606ab454785374ff36453afd7cc3",
    shipped: {
      "SKILL.md": "974f778104b17f8eea83ea424615a694cccac7e6e6d012be57b8fb73f4c896f2",
      LICENSE: LICENSE_SHA,
      NOTICE: "06a9e98d117d10d966052ab3cea79b15127de7ea6c4eca11d7ab83a3042d68b7",
    },
  },
  "ai-visibility-audit": {
    adaptations: ["A2", "A4"],
    upstream: "03d18e44077e0072bc0768385c59b704a71e37c4704ec9eee01bd53dc3233651",
    shipped: {
      "SKILL.md": "22c5149cfea0c60e33a91cc75526cedaf3f520f7caa29ef5eff065b128c27232",
      LICENSE: LICENSE_SHA,
      NOTICE: "6455e9d4217fb9df7cb2daf13d22da7b3b5d2379b954fced7acb56325cc8a005",
    },
  },
};

// Core seo-audit tree baseline, hashed from a271a4d (FR-3 No diff).
const CORE_BASELINE = {
  "SKILL.md": "ff5d25bd2d0b139c63c053ddb4a426b02974adea2709080e1892f56803260285",
  "evals/evals.json": "a26168ed4dad57f7a2e991e2247ba1dca10b75d52c213faa02e9d7abceff03c1",
  "references/ai-writing-detection.md": "f1e273f56ce7e2215ff218bf903680ddcec0fd026ab90c3ebfb3439ed0edfaa4",
  "references/analytics.md": "925f6ac615d8b7bcc3de1296c1c3b8e747275b137a6fceb45023a61944deed9e",
  "references/geo.md": "f0499fce0b149b646e0f11e325b77bef744f9f324c8191585a535e9dda2163bf",
  "references/international-seo.md": "d2fc76f40eccc422ae0f1d7e5b770095e89a045f38e1d0370811203da57996ff",
};

// A2: the exact block appended before the closing `---` (design section 5).
const A2_BLOCK = Buffer.from(
  [
    "license: MIT",
    "metadata:",
    '  author: "Ben Senescu (OpenSEO)"',
    `  source: "https://github.com/every-app/open-seo (${PIN}, plugin v1.0.38)"`,
    '  adapted-by: "Juan Carlos Cadavid — jcadavid.com"',
    '  adapted-for: "AKILI-SPECS (adapted; see NOTICE and UPSTREAM.md)"',
    "  binding: conditional",
    '  version: "1.0.38"',
    "",
  ].join("\n"),
  "utf8",
);

// Exact one-occurrence replacement on bytes: asserts the occurrence exists
// and is unique, then swaps it. Never a global replace.
function replaceOnce(buf, from, to, label) {
  const f = Buffer.from(from, "utf8");
  const first = buf.indexOf(f);
  assert.notEqual(first, -1, `${label}: occurrence not found`);
  assert.equal(buf.indexOf(f, first + 1), -1, `${label}: occurrence is not unique`);
  return Buffer.concat([buf.subarray(0, first), Buffer.from(to, "utf8"), buf.subarray(first + f.length)]);
}

function reverse(folder) {
  let buf = raw(`${folder}/SKILL.md`);
  const { adaptations } = BUNDLE[folder];
  assert.ok(adaptations.includes("A2"), `${folder}: every SKILL.md carries A2`);
  buf = replaceOnce(buf, A2_BLOCK.toString("utf8"), "", `${folder} A2`);
  if (adaptations.includes("A1")) {
    buf = replaceOnce(buf, "name: openseo-audit\n", "name: seo-audit\n", `${folder} A1`);
  }
  if (adaptations.includes("A3")) {
    // The first `openseo-audit` on the (shipped) line; it is the only one.
    buf = replaceOnce(buf, "`openseo-audit`", "`seo-audit`", `${folder} A3`);
  }
  if (adaptations.includes("A4")) {
    const [from, to] =
      folder === "openseo-audit"
        ? ['description: "Requires the OpenSEO MCP. Audit a website', 'description: "Audit a website']
        : ["description: Requires the OpenSEO MCP. Audit how a brand", "description: Audit how a brand"];
    buf = replaceOnce(buf, from, to, `${folder} A4`);
  }
  return buf;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const FOLDERS = Object.keys(BUNDLE);
const hasLine = (text, line) => text.split(/\r?\n/).includes(line);

test("1. each shipped file matches its locked sha256 (raw bytes)", () => {
  for (const folder of FOLDERS) {
    for (const [file, want] of Object.entries(BUNDLE[folder].shipped)) {
      assert.equal(sha256(raw(`${folder}/${file}`)), want, `${folder}/${file} differs from its shipped hash`);
    }
  }
});

test("2. reversing the A-rows of each SKILL.md yields the upstream hash", () => {
  for (const folder of FOLDERS) {
    assert.equal(sha256(reverse(folder)), BUNDLE[folder].upstream, `${folder}/SKILL.md reversed != upstream`);
  }
});

test("3. the test reads Buffers: no line-ending normalization", () => {
  assert.ok(Buffer.isBuffer(raw("seo-report/SKILL.md")));
  assert.ok(!/utf-?8|latin1|ascii/i.test(raw.toString()), "raw() is called with no encoding");
  for (const folder of FOLDERS) {
    assert.ok(!raw(`${folder}/SKILL.md`).includes(0x0d), `${folder}/SKILL.md holds no CR`);
  }
});

test("4. frontmatter provenance fields", () => {
  for (const folder of FOLDERS) {
    const text = raw(`${folder}/SKILL.md`).toString("utf8");
    const fm = text.split("\n---\n")[0];
    assert.match(fm, /^---\nname: /, `${folder}: frontmatter opens`);
    assert.ok(fm.includes(`\nname: ${folder}\n`), `${folder}: name matches folder`);
    assert.ok(fm.includes("\nlicense: MIT\n"), `${folder}: license MIT`);
    assert.ok(fm.includes('\n  author: "Ben Senescu (OpenSEO)"\n'), `${folder}: author`);
    assert.ok(
      fm.includes(`\n  source: "https://github.com/every-app/open-seo (${PIN}, plugin v1.0.38)"\n`),
      `${folder}: source carries the full SHA and v1.0.38`,
    );
    assert.ok(fm.includes('\n  adapted-by: "Juan Carlos Cadavid — jcadavid.com"\n'), `${folder}: adapted-by`);
    assert.ok(fm.includes("\n  binding: conditional\n"), `${folder}: binding conditional`);
  }
});

test("5. each NOTICE lists exactly its folder's A-IDs", () => {
  for (const folder of FOLDERS) {
    const notice = raw(`${folder}/NOTICE`).toString("utf8");
    const ids = [...notice.matchAll(/^### (A\d+)\s*$/gm)].map((m) => m[1]);
    assert.deepEqual(ids, BUNDLE[folder].adaptations, `${folder}/NOTICE A-IDs`);
  }
});

test("6. UPSTREAM.md lists the same hashes as the test", () => {
  for (const folder of FOLDERS) {
    const text = raw(`${folder}/UPSTREAM.md`).toString("utf8");
    const block = (name) => {
      const m = text.match(new RegExp(`^${name}\\n\\n\`\`\`text\\n([\\s\\S]*?)\`\`\``, "m"));
      assert.ok(m, `${folder}/UPSTREAM.md has a ${name} block`);
      return Object.fromEntries(
        m[1]
          .trim()
          .split(/\r?\n/)
          .map((l) => l.split(/\s{2}/).reverse()),
      );
    };
    assert.deepEqual(
      block("upstream"),
      { "SKILL.md": BUNDLE[folder].upstream, LICENSE: LICENSE_SHA },
      `${folder}/UPSTREAM.md upstream block`,
    );
    assert.deepEqual(block("shipped"), BUNDLE[folder].shipped, `${folder}/UPSTREAM.md shipped block`);
    assert.ok(text.includes(`| Commit | ${PIN} |`), `${folder}/UPSTREAM.md commit`);
  }
});

test("7. .gitattributes declares each bundled tree byte-exact", () => {
  const ga = fs.readFileSync(path.join(__dirname, "..", ".gitattributes"), "utf8");
  for (const folder of FOLDERS) {
    assert.ok(hasLine(ga, `.claude/skills/${folder}/** -text`), `.gitattributes lacks ${folder}/** -text`);
  }
});

test("7b. hasLine tolerates CRLF content (Windows autocrlf checkout)", () => {
  assert.ok(hasLine("a -text\r\nb/** -text\r\n", "b/** -text"));
  assert.ok(!hasLine("a -text\r\nbb/** -text\r\n", "b/** -text"));
});

// FR-2 file table: NOTICE and UPSTREAM.md content, checked from the
// requirement text (not from the T1 hashes).
const NOTICE_ROWS = {
  A1: "`name: seo-audit` → `name: openseo-audit`",
  A3: "`` `seo-audit` `` on upstream line 159 (line 167 of the shipped `SKILL.md`) → `` `openseo-audit` ``",
  "A4:openseo-audit": '`description: "Audit a website` → `description: "Requires the OpenSEO MCP. Audit a website`',
  "A4:ai-visibility-audit":
    "`description: Audit how a brand` → `description: Requires the OpenSEO MCP. Audit how a brand`",
};

test("10. NOTICE carries holder, license, pin, A-rows verbatim and non-affiliation", () => {
  for (const folder of FOLDERS) {
    const n = raw(`${folder}/NOTICE`).toString("utf8").replace(/\r\n/g, "\n");
    const at = (what) => `${folder}/NOTICE lacks ${what}`;
    assert.ok(n.includes("Ben Senescu"), at("copyright holder Ben Senescu"));
    assert.ok(n.includes("| License | MIT"), at("license MIT"));
    assert.ok(n.includes(`| Pinned commit | \`${PIN}\` |`), at("pinned commit"));
    assert.ok(n.includes("| Repo tag | `v0.1.36` |"), at("repo tag"));
    assert.ok(n.includes("| Plugin version | `1.0.38` |"), at("plugin version"));
    assert.ok(n.includes("https://github.com/every-app/open-seo"), at("source URL"));
    assert.ok(n.includes(A2_BLOCK.toString("utf8")), at("the A2 lines verbatim"));
    for (const id of BUNDLE[folder].adaptations) {
      if (id === "A2") continue;
      const key = id === "A4" ? `A4:${folder}` : id;
      assert.ok(n.includes(NOTICE_ROWS[key]), at(`the ${key} from-to row verbatim`));
    }
    assert.ok(
      n.includes("is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu"),
      at("the non-affiliation statement"),
    );
  }
});

test("11. UPSTREAM.md has non-empty Source, Tag, Plugin version and Vendored rows", () => {
  for (const folder of FOLDERS) {
    const u = raw(`${folder}/UPSTREAM.md`).toString("utf8").replace(/\r\n/g, "\n");
    const row = (field) => (u.match(new RegExp(`^\\| ${field} \\| (.+?) \\|$`, "m")) || [])[1];
    assert.equal(row("Source"), "https://github.com/every-app/open-seo", `${folder}/UPSTREAM.md Source`);
    assert.equal(row("Tag"), "v0.1.36", `${folder}/UPSTREAM.md Tag`);
    assert.equal(row("Plugin version"), "1.0.38", `${folder}/UPSTREAM.md Plugin version`);
    assert.match(row("Vendored") || "", /^\d{4}-\d{2}-\d{2}$/, `${folder}/UPSTREAM.md Vendored date`);
    assert.ok(u.includes(A2_BLOCK.toString("utf8")), `${folder}/UPSTREAM.md lacks the A2 lines`);
  }
});

test("8. core seo-audit tree is unchanged and names no OpenSEO", () => {
  const core = path.join(SKILLS, "seo-audit");
  const files = walk(core).map((p) => path.relative(core, p).split(path.sep).join("/")).sort();
  assert.deepEqual(files, Object.keys(CORE_BASELINE).sort(), "core seo-audit file set");
  for (const [rel, want] of Object.entries(CORE_BASELINE)) {
    const buf = fs.readFileSync(path.join(core, rel));
    // The core tree is not byte-exact in .gitattributes, so a Windows autocrlf
    // checkout turns LF into CRLF; the baseline was hashed from LF content.
    const lf = Buffer.from(buf.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
    assert.equal(sha256(lf), want, `core seo-audit/${rel} differs from baseline`);
    assert.ok(!/openseo/i.test(buf.toString("utf8")), `core seo-audit/${rel} names OpenSEO`);
  }
});

test("9. this test reads nothing under the spec tree or the system temp dir", () => {
  const src = fs.readFileSync(__filename, "utf8");
  const specTree = ["docs", "specs"].join("/");
  const tmp = ["", "tmp"].join("/");
  assert.ok(!src.includes(specTree), "source names the spec tree");
  assert.ok(!src.includes(`"${tmp}`) && !src.includes(`'${tmp}`) && !src.includes("`" + tmp), "source names the temp dir");
  assert.ok(!/tmpdir|upstream\//.test(src.replace(/[^\n]*\/\/[^\n]*/g, "").replace(/"[^"\n]*"/g, "")), "source touches a temp or upstream dir");
  // NFR-1: no network, no subprocess. Tokens are built in pieces so this
  // file does not name them itself.
  const req = (m) => new RegExp(`require\\(\\s*["'](node:)?${m}["']\\s*\\)|from\\s+["'](node:)?${m}["']`);
  for (const m of ["ht" + "tp", "ht" + "tps", "n" + "et", "d" + "ns", "child" + "_process"]) {
    assert.ok(!req(m).test(src), `source loads the ${m} module`);
  }
  assert.ok(!new RegExp("\\b" + "fe" + "tch\\s*\\(").test(src), "source calls the global fetch");
});
