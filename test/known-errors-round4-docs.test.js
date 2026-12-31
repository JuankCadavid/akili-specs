// @akili-spec bugfix/known-errors-round4
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");
const BRIDGE = [".claude", "skills", "impeccable-bridge"];
const skill = () => read(...BRIDGE, "SKILL.md");
const cli = () => read("docs", "cli.md");

// Text from a heading line up to the next heading of the same or a shallower level.
function section(text, heading) {
  const lines = text.split("\n");
  const start = lines.indexOf(heading);
  assert.ok(start >= 0, `heading ${heading}`);
  const level = heading.match(/^#+/)[0].length;
  let fence = false;
  let end = start + 1;
  for (; end < lines.length; end += 1) {
    if (lines[end].startsWith("```")) fence = !fence;
    const m = !fence && /^(#+) /.exec(lines[end]);
    if (m && m[1].length <= level) break;
  }
  return lines.slice(start, end).join("\n");
}
const line = (text, start) => {
  const found = text.split("\n").filter((l) => l.startsWith(start));
  assert.equal(found.length, 1, `one line starting ${start}`);
  return found[0];
};
const has = (text, needle) => assert.ok(text.includes(needle), `missing: ${needle}`);
const step0 = () => section(skill(), "## Step 0 — Skill source and engine gate (before any design work)");

test("FR-3a: Step 0.2 holds the launcher's version rule for the skill's bin/ and the home engine", () => {
  const s = line(step0(), "2. **Engine probe (no download).**") + step0().slice(step0().indexOf("2. **Engine probe"), step0().indexOf("3. **Ready.**"));
  has(s, "Locations 2 and 3 count only when that version equals the skill's `scripts/VERSION`, as in the launcher");
  has(s, "with no such file, any version counts");
  has(s, "Locations 1 and 5 count at any version, but a `PATH` entry that is the same file as location 3 follows location 3.");
});

test("FR-3b: a skipped engine is recorded and never deleted or replaced without the user's yes", () => {
  const s = step0();
  has(s, "Record one that does not match as `skipped (<path>, engine <version>)` and go on");
  has(s, "never delete or replace it without the user's yes");
});

test("FR-3a: Steps 0.3, 0.4 and the engine-state table speak of a candidate that counts", () => {
  has(line(step0(), "3. **Ready.**"), "When a candidate counts, export");
  has(line(step0(), "4. **Consent.**"), "When no candidate counts and the platform is supported");
  const states = section(skill(), "### Engine state");
  has(line(states, "| `ready ("), "A candidate of the engine probe counts");
  has(line(states, "| `consent needed` |"), "No candidate counts and the platform is supported");
});

test("FR-3d: the consented download runs without an IMPECCABLE_BIN that did not answer", () => {
  has(line(step0(), "4. **Consent.**"), "(this call is the download), with an `IMPECCABLE_BIN` that did not answer unset for it,");
});

test("FR-3e: the skill-root table lists Grok CLI and Antigravity's ./.agents/skills", () => {
  const project = (l) => l.split("|")[2];
  has(project(line(step0(), "      | Antigravity |")), "`./.agents/skills`");
  has(line(step0(), "      | Codex, Cursor, Grok CLI |"), "`~/.agents/skills`");
});

test("FR-3c: exit 127 names its causes and is never a pass", () => {
  const row = line(section(read(...BRIDGE, "references", "evaluation-gate.md"), "### Exit codes"), "| `127` |");
  has(row, "`Unevaluated (engine not available)`: no engine ran.");
  has(row, "None was found, `IMPECCABLE_BIN` names a file that cannot run or this launcher itself, or the download failed or was refused.");
  has(row, "Quote the first stderr line that is not a `skipping` notice; never a pass");
});

test("FR-3c: the recorded stderr line skips the launcher's skipping notices", () => {
  has(line(step0(), "4. **Consent.**"), "or `unavailable (<first stderr line that is not a `skipping` notice>)`");
  const s = section(read(...BRIDGE, "references", "evaluation-gate.md"), "### Exit codes");
  has(s, "Record the **first stderr line** that is not a `skipping` notice for every non-zero exit other than `2`.");
});

test("FR-3b: a later phase that counts no candidate does not ask again", () => {
  has(section(skill(), "### Engine consent"), "A later phase in the same session that probes again and still counts no candidate records `declined` without asking again, when the user was asked");
});

test("FR-3: the bridge page states the version rule and the causes of 127", () => {
  const s = section(read("docs", "skills", "impeccable-bridge.md"), "## Skill source and engine");
  has(s, "counts only when its version equals the skill's `scripts/VERSION`");
  has(s, "with no such file, any version counts.");
  has(s, "`IMPECCABLE_BIN` and `impeccable` on `PATH` count at any version, except a `PATH` entry that is that same home file.");
  has(s, "is never deleted or replaced without your yes");
  has(s, "A launcher exit `127` reads `Unevaluated (engine not available)`, never a pass");
  has(s, "no engine was found, `IMPECCABLE_BIN` names a file that cannot run or the launcher itself, or the download failed or was refused");
});

test("FR-6a: the option row and the safety rules say update always replaces, and what it leaves alone", () => {
  has(line(section(cli(), "## Options"), "| `--force` | install"), "| install | Overwrite existing files. `update` always overwrites, with or without it |");
  const rules = section(cli(), "## Safety Rules");
  has(rules, "`update` always replaces installed files with the packaged ones, so local edits to them are lost.");
  has(rules, "It leaves alone what `install --force` alone can take over: foreign Grok Bot entries and a vendored skill that is not AKILI's copy.");
  has(rules, "With `install`, existing files are skipped by default.");
  assert.ok(!rules.includes("same safe copy behavior"));
});

test("FR-6b: no update example passes --force, and the text after them speaks of install", () => {
  const s = section(cli(), "## Examples");
  assert.ok(!/\bupdate\b[^\n`]*--force/.test(cli().replace(/^\|.*$/gm, "").replace(/also with `update --force`/g, "")), "update ... --force example");
  for (const c of ["akili update --tool claude", "akili update --tool opencode", "akili update --tool both", "akili update --tool antigravity --skills-only"]) {
    assert.ok(s.split("\n").includes(c), `example ${c}`);
  }
  has(s, "With `install`, use `--force` when you want packaged files to replace older installed files. Without `--force`, `install` skips existing files");
  has(s, "`npx akili-specs update` only prints how to install");
});

test("FR-6: the doctor summary says --local hints carry --local and --fix replaces a dangling link", () => {
  const bullet = line(cli(), "- **`doctor`** — a **Doctor Summary**");
  has(bullet, "With `--local`, the suggested `doctor` commands carry `--local`.");
  has(bullet, "`doctor --fix` replaces a dangling skill, command or plugin folder link with the packaged folder.");
});

test("FR-6a: the statement matches the code: runUpdate forces, and only install takes over", () => {
  const code = read("bin", "akili.js");
  const start = code.indexOf("\nfunction runUpdate(");
  const body = code.slice(start, code.indexOf("\n}\n", start));
  assert.ok(start >= 0);
  assert.match(body, /args\.force = true;\n\s*runInstall\(args\);/);
  has(code, 'forceExplicit: values.force && command === "install"');
});
