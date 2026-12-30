#!/usr/bin/env node
// Usage: node line-ledger.js <base-ref> <ledger.json> [--template | --review]   |   node line-ledger.js <base-ref> --coverage <ledger-dir>
// Ledger: {
//   "files":   ["<base file>", …],
//   "targets": ["<other file that may carry its text>", …],
//   "moves":   [{ "from", "to", "pointer": "<exact text now in `from` that names the target and its trigger>" }],
//   "rows":    [{ "file", "line": "<full base line>", "to": "<file>", "now": "<exact text in it>" }
//             | { "file", "line", "cut": "reason | history | example", "why": "…" }
//             | { "file", "line", "cut": "repeat", "to": "<file>", "now": "<the surviving text>" }] }
// Lines are counted, so losing one of two equal lines needs a row. A cut of a line that commands or forbids
// something is only accepted as "repeat". --review prints each row with its share of kept words, lowest first,
// the moved lines under their pointer, and the added lines: the Reviewer judges every row, because the script cannot judge meaning.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1e8 });
const [ref, file, flag] = process.argv.slice(2);
const RULES = [".claude/commands", ".claude/templates", ".claude/skills"];
if (file === "--coverage") {
  const led = fs.readdirSync(flag).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(flag, f), "utf8"))).filter((l) => l.files);
  const atBase = new Set(git("ls-tree", "-r", "--name-only", ref, "--", ...RULES).split("\n"));
  // A file that existed at the base must be in some "files" list: only there are its lines checked.
  const covered = (f) => led.some((l) => l.files.includes(f) || (!atBase.has(f) && (l.targets || []).includes(f)));
  const changed = [...git("diff", "--name-only", ref, "--", ...RULES).split("\n"), ...git("ls-files", "-o", "--exclude-standard", "--", ...RULES).split("\n")].filter((f) => f && f.endsWith(".md"));
  const miss = changed.filter((f) => !covered(f)); miss.forEach((f) => console.log("NOT IN ANY LEDGER " + f));
  console.log(`changed rule files ${changed.length}, not covered ${miss.length}`); process.exit(miss.length ? 1 : 0);
}
const L = JSON.parse(fs.readFileSync(file, "utf8"));
const norm = (s) => s.trim().replace(/^>\s?/, "");
const skip = (l) => !l || /^[-|: `*#]+$/.test(l);
const lines = (t) => t.replace(/\r\n/g, "\n").split("\n").map(norm).filter((l) => !skip(l));
const count = (a) => a.reduce((m, l) => m.set(l, (m.get(l) || 0) + 1), new Map());
const words = (s) => new Set((s.toLowerCase().match(/[a-z0-9_/.-]{3,}/g) || []));
const baseOf = (f) => { try { return execFileSync("git", ["show", `${ref}:${f}`], { encoding: "utf8", maxBuffer: 1e8, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
const all = [...new Set([...L.files, ...(L.targets || [])])];
const cur = {}, spare = {}, base = {};
for (const f of all) { cur[f] = fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n") : ""; base[f] = lines(baseOf(f)); const b = count(base[f]); spare[f] = new Map([...count(lines(cur[f]))].map(([l, n]) => [l, n - (b.get(l) || 0)])); }
const bad = [], tpl = [], used = new Set(), moved = {}; let gone = 0;
for (const f of L.files) {
  const now = count(lines(cur[f])); const seen = new Map();
  for (const l of base[f]) {
    seen.set(l, (seen.get(l) || 0) + 1);
    if (seen.get(l) <= (now.get(l) || 0)) continue;
    const to = all.find((t) => t !== f && (spare[t].get(l) || 0) > 0);
    if (to) { spare[to].set(l, spare[to].get(l) - 1); (moved[`${f} -> ${to}`] ||= []).push(l); continue; }
    gone++;
    const i = L.rows.findIndex((r, k) => !used.has(k) && r.file === f && norm(r.line) === l);
    if (i < 0) { bad.push(`NO ROW ${f}: ${l.slice(0, 140)}`); tpl.push({ file: f, line: l, to: f, now: "" }); } else used.add(i);
  }
}
for (const k of Object.keys(moved)) {
  const [from, to] = k.split(" -> "); const m = (L.moves || []).filter((x) => x.from === from && x.to === to);
  if (!m.length) bad.push(`MOVE WITHOUT A POINTER ${k} (${moved[k].length} lines)`);
  for (const x of m) if (!x.pointer || !cur[from].includes(x.pointer) || !x.pointer.includes(path.basename(to))) bad.push(`POINTER NOT IN ${from} OR NOT NAMING ${path.basename(to)}: ${(x.pointer || "").slice(0, 100)}`);
}
const ORDER = /\b(must|never|only|do not|don't|shall|stop|always|not allowed|required|ask)\b/i;
const scored = L.rows.map((r, i) => {
  const s = (r.line || "").slice(0, 90);
  if (!used.has(i)) bad.push(`ROW MATCHES NO LOST LINE ${r.file}: ${s}`);
  if (r.cut && r.cut !== "repeat") {
    if (!["reason", "history", "example"].includes(r.cut) || !r.why || r.why.length < 15) bad.push(`CUT WITHOUT A VALID REASON: ${s}`);
    if (ORDER.test(r.line)) bad.push(`CUT OF A LINE THAT COMMANDS (keep it, or name the text that repeats it): ${s}`);
    return [0, r];
  }
  if (!r.now || r.now.length < 20) bad.push(`NO TEXT: ${s}`); else if (!(cur[r.to] || "").includes(r.now)) bad.push(`TEXT NOT IN ${r.to}: ${r.now.slice(0, 100)}`);
  const a = words(r.line || ""), b = words(r.now || ""); const kept = [...a].filter((w) => b.has(w)).length / Math.max(1, a.size);
  if (kept < 0.2 && !r.why) bad.push(`FEW WORDS IN COMMON (${Math.round(kept * 100)} %), add "why": ${s}`);
  return [kept, r];
});
if (flag === "--template") console.log(JSON.stringify(tpl, null, 1));
else if (flag === "--review") {
  for (const [k, r] of scored.sort((a, b) => a[0] - b[0])) console.log(`${Math.round(k * 100)} % ${r.cut ? "CUT " + r.cut : ""}\n  - ${r.line}\n  + ${r.now ? `[${path.basename(r.to)}] ${r.now}` : ""}${r.why ? ` (why: ${r.why})` : ""}`);
  for (const [k, v] of Object.entries(moved)) { console.log(`MOVED ${k}\n  pointer: ${(L.moves || []).filter((m) => `${m.from} -> ${m.to}` === k).map((m) => m.pointer).join(" | ")}`); v.forEach((l) => console.log(`    ${l}`)); }
  const claimed = L.rows.map((r) => r.now || "").join("\n");
  for (const f of all) { const b = count(base[f]); for (const l of lines(cur[f])) if (!b.has(l) && !claimed.includes(l) && !Object.values(moved).some((m) => m.includes(l))) console.log(`ADDED ${path.basename(f)}: ${l}`); }
} else { bad.forEach((b) => console.log(b)); for (const [k, v] of Object.entries(moved)) console.log(`moved ${v.length} lines ${k}`); console.log(`changed ${gone}, rows ${L.rows.length} (cut ${L.rows.filter((r) => r.cut).length}), problems ${bad.length}`); }
process.exit(bad.length && flag !== "--review" ? 1 : 0);
