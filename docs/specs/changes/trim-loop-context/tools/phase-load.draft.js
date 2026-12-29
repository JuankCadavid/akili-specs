#!/usr/bin/env node
// Bytes of AKILI rule text that the normal route loads per phase: a Standard spec with UI on
// Claude Code, wrappers present. Usage: node scripts/phase-load.js [git-ref] [--json]
// The Route holds every AKILI file or section that a rule loads without a condition, or because the
// spec has UI. Not counted: vendored Impeccable, stack skills, and the project's own files.
// Agent counts are those of benchmark run arm-full-r4 (8 Implementers, 2 of them first attempts on
// UI tasks; 14 Reviewers; 2 + 2 for the validation fix). Tokens are estimated as bytes / 4.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const C = (n) => `.claude/commands/akili-${n}.md`;
const S = (n) => `.claude/skills/${n}/SKILL.md`;
const R = (n) => `.claude/skills/software-architect/references/${n}.md`;
const T = (n) => `.claude/templates/${n}.md`;
const DR = ".claude/skills/impeccable-bridge/references/design-routing.md";
// [file, sections | null for the whole file, loads, "new" when the file does not exist at older revisions]
const ROUTE = {
  constitution: [[C("constitution"), null, 1], [S("brainstorming"), null, 1], [S("product-manager-toolkit"), null, 1], [S("impeccable-bridge"), null, 1], [DR, null, 1],
    [S("software-architect"), null, 1], [S("diagram-design"), null, 1], [R("stack-detection"), null, 1], [R("backend-routing"), null, 1], [R("context-loading"), ["Impeccable"], 1],
    [R("constitution-hooks"), ["Common", "Claude Code"], 1, "new"]],
  specify: [[C("specify"), null, 1], [S("brainstorming"), null, 1], [S("cognitive-doc-design"), null, 1], [R("context-loading"), ["Rules", "Specify", "Impeccable"], 1],
    [R("size-routing"), ["Routes", "LITE gate"], 1], [R("pre-deploy-gate"), ["When it applies"], 1], [R("specify-premise-ledger"), null, 1], [R("specify-verification"), null, 1],
    [S("impeccable-bridge"), null, 1], [DR, null, 1], [S("judgment-day"), null, 1]],
  execute: [[C("execute"), null, 1], [R("context-loading"), ["Rules", "Execute", "Impeccable"], 1], [T("leader"), null, 1], [R("execute-exceptions"), ["Proportion"], 1], [S("caveman"), null, 1],
    [DR, null, 1], [T("implementer"), null, 8], [S("impeccable-bridge"), null, 2], [DR, ["Build route"], 2], [T("reviewer"), null, 14]],
  validate: [[C("validate"), null, 1], [S("cognitive-doc-design"), null, 1], [R("context-loading"), ["Rules", "Validate", "Impeccable"], 1], [S("impeccable-bridge"), null, 1], [DR, null, 1],
    [T("implementer"), null, 2], [T("reviewer"), null, 2]],
  archive: [[C("archive"), null, 1], [S("kaizen"), null, 1], [".claude/skills/kaizen/references/apply-mode.md", null, 1, "new"], [S("cognitive-doc-design"), null, 1]],
};
const read = (ref, f, isNew) => {
  try { return ref ? execFileSync("git", ["show", `${ref}:${f}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1e8 }) : fs.readFileSync(path.join(ROOT, f), "utf8"); } catch (e) { if (isNew && ref) return null; throw new Error(`cannot read ${f}${ref ? ` at ${ref}` : ""}`); }
};
function sections(text, names) {
  let out = ""; let level = 0; let fence = false;
  for (const l of text.split("\n")) {
    if (/^```/.test(l)) fence = !fence;
    const h = !fence && /^(#{2,4}) (.*)$/.exec(l);
    if (h && level && h[1].length <= level) level = 0;
    if (h && !level && names.some((n) => h[2].replace(/[*`]/g, "").startsWith(n))) level = h[1].length;
    if (level) out += l + "\n";
  }
  return out;
}
function sectionOf(text, name, f) { const s = sections(text, [name]); if (!s) throw new Error(`no section "${name}" in ${f}`); return s; }
function measure(ref) {
  const res = {};
  for (const [phase, rows] of Object.entries(ROUTE)) {
    res[phase] = { rows: rows.map(([f, names, n, isNew]) => { const t = read(ref, f, isNew); return { file: f, sections: names, loads: n, bytes: t === null ? 0 : Buffer.byteLength(names ? names.map((x) => sectionOf(t, x, f)).join("") : t) }; }) };
    res[phase].bytes = res[phase].rows.reduce((a, r) => a + r.bytes * r.loads, 0);
  }
  return res;
}
module.exports = { ROUTE, sections, measure };
if (require.main === module) {
  const a = process.argv.slice(2); const m = measure(a.find((x) => !x.startsWith("--")));
  if (a.includes("--json")) console.log(JSON.stringify(m, null, 2));
  else for (const [p, v] of Object.entries(m)) { console.log(`${p}: ${v.bytes} bytes, ~${Math.round(v.bytes / 4)} tokens`); for (const r of v.rows) console.log(`  ${r.bytes} x${r.loads} ${r.file.replace(/^\.claude\//, "")}${r.sections ? " [" + r.sections.join(", ") + "]" : ""}`); }
}
