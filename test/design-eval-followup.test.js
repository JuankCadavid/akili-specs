"use strict";
// @akili-spec changes/impeccable-audit-fixes/design-eval-followup
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");
const BRIDGE = [".claude", "skills", "impeccable-bridge"];

const index = (s, needle) => {
  const i = s.indexOf(needle);
  assert.ok(i >= 0, `missing: ${needle}`);
  return i;
};
// The text between two markers, the end marker searched only after the start marker.
const slice = (s, from, to) => {
  const i = index(s, from);
  const j = s.indexOf(to, i + from.length);
  assert.ok(j > i, `missing end marker after "${from}": ${to}`);
  return s.slice(i, j);
};

const bridge = () => read(...BRIDGE, "SKILL.md");
const gateRef = () => read(...BRIDGE, "references", "evaluation-gate.md");
const firstVisit = () => slice(gateRef(), "### First-visit pass", "### Exit codes");
const ctaItem = () => slice(firstVisit(), "3. A fold screenshot", "4. When the product has a consent banner");
const identification = () => slice(ctaItem(), "- Identification, in order:", "- Measurement:");
// The rules for an excluded ~/.impeccable moved to a reference; the bridge keeps the trigger, the pointer and the "never" rule.
const excluded = () => {
  const p = slice(slice(bridge(), "## Step 0", "### Engine state"), "**Exclusion.**", "3. **Ready.**");
  assert.ok(p.includes("When the user excluded `~/.impeccable`, in this session or in a recorded choice, read `references/bridge-exceptions.md`, section *Excluded location*, before this probe"), "pointer");
  assert.ok(p.includes("Never read or launch from an excluded location; if the file cannot be read, record the engine as `unavailable"), "fallback");
  const r = read(...BRIDGE, "references", "bridge-exceptions.md");
  return r.slice(index(r, "## Excluded location"));
};
// Normal path: SKILL.md alone must carry it, so this never reads the reference.
const consentStep = () => slice(slice(bridge(), "## Step 0", "### Engine state"), "4. **Consent.**", "**The gate, stated once:**");
const launcherForm = () => slice(bridge(), "### Launcher form", "### Scan matrix");
const bannerItem = () => slice(firstVisit(), "4. When the product has a consent banner", "- The consent-hiding");

test("FR-1: the banner state is recorded as `not rendered: <reason>`, apart from the CTA outcome", () => {
  assert.ok(bannerItem().includes("the banner state reads `not rendered: <reason>`"), "banner state");
});

test("FR-1: only a would-be `pass` changes", () => {
  assert.ok(bannerItem().includes("only a would-be `pass` changes"), "precedence");
});

test("FR-1: a would-be pass still never reads `pass`", () => {
  assert.ok(bannerItem().includes("and never reads `pass`"), "never pass");
});

test("FR-1: a `below fold` or `covered` outcome stands", () => {
  assert.ok(bannerItem().includes("A `below fold` or `covered` outcome stands"), "outcome stands");
});

test("FR-1: the reason a missing banner cannot change those outcomes ships", () => {
  assert.ok(bannerItem().includes("cannot bring the CTA into view or uncover it"), "rationale");
});

test("FR-1: an item 3 `Unevaluated` outcome keeps its own reason", () => {
  assert.ok(bannerItem().includes("keeps its own reason"), "own reason");
});

test("FR-1: the test-ID remedy applies whatever the CTA outcome", () => {
  assert.ok(bannerItem().includes("whatever the CTA outcome"), "remedy scope");
});

test("FR-1: CTA identification never depends on the CTA's text", () => {
  assert.ok(!/\btext\b/i.test(identification()), "item 3 identification names no text match");
});

test("FR-3: the download call runs with `IMPECCABLE_BIN` unset", () => {
  assert.ok(excluded().includes("also runs with `IMPECCABLE_BIN` unset"), "bin unset");
});

test("FR-3: the download call drops every PATH entry under ~/.impeccable, resolved against the real home before the override", () => {
  const c = excluded();
  assert.ok(c.includes("every `PATH` entry removed whose resolved path lies under `~/.impeccable`"), "path filter");
  assert.ok(c.includes("resolved against the user's real home before the home override"), "resolution order");
});

test("FR-3: the reason ships", () => {
  assert.ok(excluded().includes("each launcher runs `IMPECCABLE_BIN` and then an `impeccable` on `PATH` before it downloads"), "reason");
});

test("FR-3 (BUT): no other call overrides, unsets or filters; every call after the pin carries the pin, PATH and home", () => {
  const c = excluded();
  assert.ok(c.includes("No other call overrides the home variable, unsets `IMPECCABLE_BIN` or filters `PATH`"), "no other call");
  assert.ok(c.includes("every call after the pin carries the pinned `IMPECCABLE_BIN` with the user's `PATH` and home variable"), "after the pin");
  assert.ok(!c.includes("No other call changes it"), "retired sentence gone");
});

test("FR-3 (AND IT MUST): the record carries the widened override field", () => {
  const c = consentStep();
  assert.ok(excluded().includes("`Download home override: <variable>=<dir>; IMPECCABLE_BIN unset; PATH entries removed: <entries, or none> (one call)`"), "record shape");
  assert.ok(excluded().includes("PATH entries removed:"), "PATH entries field");
  assert.ok(/field reads `none` when there is no exclusion/.test(c), "none without exclusion");
});

test("FR-3: the Engine consent Home override row names IMPECCABLE_BIN and PATH", () => {
  assert.match(excluded(), /\| Home override \|[^\n]*, with `IMPECCABLE_BIN` unset and no `PATH` entry under `~\/\.impeccable` \|/);
});

test("FR-3 (BUT): Launcher form gains no environment change", () => {
  const l = launcherForm();
  assert.ok(!l.includes("env -u"), "no env -u");
  assert.ok(!/\bPATH=/.test(l), "no PATH=");
});

test("Guard: this test file reads no file under the spec folder", () => {
  // The forbidden path is built from fragments so this source never contains it.
  const D = "do" + "cs";
  const S = "sp" + "ecs";
  const src = fs.readFileSync(__filename, "utf8");
  assert.ok(!src.includes(`${D}/${S}`), "no literal path into the spec folder");
  assert.ok(!new RegExp(`["']${D}["']\\s*,\\s*["']${S}["']`).test(src), "no path-segment read of the spec folder");
  assert.ok(src.includes("@akili-spec changes/impeccable-audit-fixes/design-eval-followup"), "header comment present");
});

const verifyPara = () => slice(slice(bridge(), "## Step 0", "### Engine state"), "**Verify.**", "2. **Engine probe");
// The shipped reference command: the backticked span that starts with `node -e`.
const refCommand = () => {
  const m = /`(node -e [^`]*)`/.exec(verifyPara());
  assert.ok(m, "a backticked `node -e` reference command ships in Verify");
  return m[1];
};
// The JS between the command's outer double quotes.
const refCode = () => {
  const c = refCommand();
  const i = c.indexOf('"');
  const j = c.lastIndexOf('"');
  assert.ok(i >= 0 && j > i, "the command has outer double quotes");
  return c.slice(i + 1, j);
};

test("FR-2: the strip is byte-exact and keeps a missing final newline", () => {
  const v = verifyPara();
  assert.ok(v.includes("byte-exact"), "byte-exact");
  assert.ok(v.includes("a missing final newline included"), "missing final newline");
});

test("FR-2: a tool that adds or removes any other byte does not conform", () => {
  assert.ok(verifyPara().includes("adds or removes any other byte does not conform"), "non-conformance");
});

test("FR-2: the known case is a strip that appends a final newline", () => {
  assert.ok(verifyPara().includes("appends a final newline"), "known case");
});

test("FR-2: the reference command has no quote-hostile character inside its outer double quotes", () => {
  const code = refCode();
  for (const ch of ['"', "$", "`", "%", "!"]) {
    assert.ok(!code.includes(ch), `no ${ch} inside the command`);
  }
});

test("FR-2: executing the shipped command on the vendored SKILL.md prints the UPSTREAM.md hash", () => {
  const cwd = path.join(ROOT, ".claude", "skills", "impeccable");
  const m = /^([0-9a-f]{64}) {2}SKILL\.md$/m.exec(read(".claude", "skills", "impeccable", "UPSTREAM.md"));
  assert.ok(m, "UPSTREAM.md lists a SKILL.md hash");
  const out = require("node:child_process").execFileSync(process.execPath, ["-e", refCode(), "SKILL.md"], { cwd, encoding: "utf8" });
  assert.strictEqual(out.trim(), m[1]);
});

// FR-4: the restatements follow the amended rules.
// Stays true after the release script moves [Unreleased] into the dated 2.41.0 section.
const unreleased = () => { const c = read("CHANGELOG.md"); return slice(c, (c.includes("\n## [2.41.0] - ") ? "## [2.41.0] - " : "## [Unreleased]"), "\n## ["); };
const bullet = (lead) => {
  const u = unreleased();
  const i = index(u, lead);
  const j = u.indexOf("\n- ", i);
  return u.slice(i, j < 0 ? u.length : j);
};

test("FR-4: the reference template line carries the bridge's download-override shape", () => {
  const ref = read(...BRIDGE, "references", "design-evaluation.md");
  const line = "  - Download home override: <variable>=<dir>; IMPECCABLE_BIN unset; PATH entries removed: <entries, or none> (one call) | none";
  assert.ok(ref.includes(line), "template line");
  const field = "`Download home override: <variable>=<dir>; IMPECCABLE_BIN unset; PATH entries removed: <entries, or none> (one call)`";
  assert.ok(excluded().includes(field), "bridge record sentence carries the same field value");
});

test("FR-4: the doc restates that a missing banner turns only a would-be pass into Unevaluated", () => {
  const g = slice(read("docs", "skills", "impeccable-bridge.md"), "## Detector Gate", "## Existing-Product Evaluation");
  assert.ok(g.includes("A consent banner that is not rendered turns only a would-be `pass` into `Unevaluated`; `covered` and `below fold` stand."));
});

test("FR-4: the CHANGELOG Engine isolation bullet names the unset and the PATH filter", () => {
  assert.ok(bullet("- **Engine isolation and copy integrity.**").includes(
    "under an exclusion only the one download call changes the home variable, unsets `IMPECCABLE_BIN` and drops excluded `PATH` entries"));
});

test("FR-4: the CHANGELOG first-visit bullet limits the banner rule to a would-be pass", () => {
  assert.ok(bullet("- **The first-visit pass is stricter.**").includes(
    "A consent banner must be seen on screen; when it is not, a would-be `pass` reads `Unevaluated (consent banner not rendered: <reason>)`, while `covered` and `below fold` stand"));
});

test("FR-4: the CHANGELOG has a bullet for the byte-exact strip and the reference command", () => {
  const b = unreleased().split("\n- ").find((x) => x.includes("`node -e`")) || "";
  for (const s of ["**The `SKILL.md` strip", "byte-exact", "missing final newline", "`node -e`", "prints the hash"]) assert.ok(b.includes(s), `new bullet lacks: ${s}`);
});

// FR-4 sweep: the retired strings stay out of every shipped file. Scope: .claude/, docs/, README.md and CHANGELOG.md;
// excluded: the spec history and the vendored upstream folder. test/ is not walked, so these literals are never scanned.
test("FR-4: no shipped file keeps a retired restatement (sweep includes CHANGELOG.md)", () => {
  const D = "do" + "cs";
  const S = "sp" + "ecs";
  const skip = [path.join(D, S), path.join(".claude", "skills", "impeccable")];
  const files = [];
  const walk = (rel) => {
    for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      const r = path.join(rel, e.name);
      if (e.isDirectory()) {
        if (!skip.includes(r)) walk(r);
      } else if (e.isFile()) files.push(r);
    }
  };
  walk(".claude");
  walk(D);
  files.push("README.md", "CHANGELOG.md");
  const retired = [
    "No other call changes it",
    "reads `Unevaluated` and never `pass`",
    "`Download home override: <variable>=<dir> (one call)`",
    "otherwise the capture reads `Unevaluated (consent banner not rendered",
  ];
  assert.ok(files.includes("CHANGELOG.md"), "scope includes CHANGELOG.md");
  const hits = [];
  for (const f of files) {
    const buf = fs.readFileSync(path.join(ROOT, f));
    if (buf.includes(0)) continue;
    buf.toString("utf8").replace(/\r\n/g, "\n").split("\n").forEach((line, i) => {
      for (const s of retired) if (line.includes(s)) hits.push(`${f.split(path.sep).join("/")}:${i + 1}: ${s}`);
    });
  }
  assert.deepStrictEqual(hits, []);
});
