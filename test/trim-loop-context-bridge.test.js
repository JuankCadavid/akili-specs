// @akili-spec changes/trim-loop-context
"use strict";

// DD-8: the bridge is loaded by role. Each test reads only the line or section that owns the rule.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/trim-loop-context DD-8";
const read = (...p) => fs.readFileSync(path.join(ROOT, ".claude", ...p), "utf8").replace(/\r\n/g, "\n");
const BRIDGE = ["skills", "impeccable-bridge"];
const ARCH = ["skills", "software-architect", "references"];
const bridge = () => read(...BRIDGE, "SKILL.md");
const hasAll = (text, parts) => parts.forEach((p) => assert.ok(text.includes(p), `missing: ${p}`));

// Text under one heading, up to the next heading of the same or a higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === heading);
  assert.notEqual(start, -1, `missing heading: ${heading}`);
  const level = heading.match(/^#+/)[0].length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => new RegExp(`^#{1,${level}} `).test(l));
  return rest.slice(0, end === -1 ? rest.length : end).join("\n");
}
// The one line that contains `part`.
function line(text, part) {
  const found = text.split("\n").filter((l) => l.includes(part));
  assert.equal(found.length, 1, `expected one line with: ${part}`);
  return found[0];
}

const MOVED = ["### Scan matrix", "### First-visit pass (Persuade and Operate screens)", "### Exit codes"];

test(`${SPEC}a: the bridge sends every evaluating phase to evaluation-gate.md, always, and an unreadable file is never a pass`, () => {
  const gate = section(bridge(), "## Detector gate");
  hasAll(gate, [
    "Before they evaluate, `/akili-validate`, `/akili-audit design` and the detector suite of `/akili-test` always read `references/evaluation-gate.md`",
    "If it cannot be read, the detector rows are `Unevaluated` and the gate cannot be `PASS` on them.",
    "Any other step that runs the detector, such as a task whose Verification names it, reads it first too.",
  ]);
  for (const h of MOVED) assert.equal(section(bridge(), h).trim(), "In `references/evaluation-gate.md`.", h);
});

test(`${SPEC}a: evaluation-gate.md holds the moved sections, and the launcher form stays in the bridge`, () => {
  const ref = read(...BRIDGE, "references", "evaluation-gate.md");
  assert.ok(section(ref, "## Detector gate").includes("The gate is active only when the engine state is `ready` or `installed (consented)`."));
  for (const h of MOVED) assert.ok(section(ref, h).trim().length > 400, `${h} has its text`);
  assert.ok(section(bridge(), "### Launcher form").includes("IMPECCABLE_BIN=<pinned path>"));
  assert.ok(!ref.includes("### Launcher form"), "one home");
});

for (const [name, when] of [["validate", "before evaluating"], ["audit", "before evaluating"], ["test", "before planning"]]) {
  test(`${SPEC}a: /akili-${name} always reads evaluation-gate.md ${when}`, () => {
    const l = line(read("commands", `akili-${name}.md`), "evaluation-gate.md");
    assert.match(l, /impeccable-bridge/);
    assert.match(l, new RegExp(`[Aa]lways read its \`references/evaluation-gate\\.md\` ${when}`));
  });
}

test(`${SPEC}b: the bridge says what a UI Implementer reads by path, and what it never does`, () => {
  const s = section(bridge(), "#### UI Implementer");
  hasAll(s, [
    "A UI Implementer does not load this skill, even when a skills list names it.",
    "| Always | *Design source of truth*, *Privacy and consent* |",
    "| The skill source is `missing` | *Fallback* |",
    "| Before the first launcher call | *Launcher form* |",
    "| The task's Verification names the detector | *Detector gate* and what it names |",
    "Call the launcher only when the state is `ready` or `installed (consented)`.",
    "Never ask for consent, download or install",
    "If the brief gives no folder or sections, or a path cannot be read, load the skill.",
  ]);
  const headings = bridge().split("\n").filter((l) => /^#{2,4} /.test(l)).map((l) => l.replace(/^#+ /, ""));
  const named = [...s.split("\n").filter((l) => l.startsWith("| ")).join("\n").matchAll(/\*([A-Z][^*]+)\*/g)].map((m) => m[1]);
  assert.ok(named.length >= 6);
  for (const n of named) assert.ok(headings.some((h) => h.startsWith(n)), `heading ${n}`);
});

test(`${SPEC}b: the Leader's brief rule keeps the bridge out of the skill instruction and gives folder, state and sections`, () => {
  const l = line(read("commands", "akili-execute.md"), "- **UI task:**");
  hasAll(l, [
    "never put `impeccable-bridge` in that instruction, even when the task's list names it",
    "beside `software-architect/`: project install, then user install",
    "run *Step 0* once",
    "the absolute folder, the skill source with its copy's path, the engine state with the pin, and the sections to read: the *UI Implementer* section itself, those of its table that apply,",
    "Before you re-run a detector check, read the bridge's *Detector gate* and what it names.",
    "Copy those texts for a **non-host** worker.",
    "If you cannot read the folder, assign the skill as any other",
  ]);
  assert.ok(line(read("commands", "akili-validate.md"), "- **A fix** runs as").includes("The brief of a UI fix follows the *UI task* rule of Step 2.2."));
});

test(`${SPEC}b: the persona and the loading policy say the same, and a host with only a skills list still loads the skill`, () => {
  hasAll(line(read("templates", "implementer.md"), "**Skill Loading:**"), [
    "do not load `impeccable-bridge` as a skill, even when a skills list names it",
    "Read by path the sections of it that the brief names, in the folder the brief gives.",
    "When the brief lacks either, or a path cannot be read, load it as a skill.",
  ]);
  assert.ok(line(read(...ARCH, "context-loading.md"), "| Implementer | `impeccable-bridge`").includes("The bridge by path; as a skill only when the brief or a path fails."));
});

test(`${SPEC}c: the Reviewer reads what the brief names, and *Proportion* carries the build facts it judges by`, () => {
  assert.ok(line(bridge(), "| `/akili-execute` Reviewer |").startsWith("| `/akili-execute` Reviewer | What the brief names |"));
  const p = section(read(...ARCH, "execute-exceptions.md"), "## Proportion");
  const review = p.slice(p.indexOf("**Review.** Copied into the brief of each Reviewer of a UI task."));
  hasAll(review, [
    "`finish review: not run (AKILI execute)` is the expected record of a UI build, never a finding.",
    "At `polish` `light` (Operate, Read) the author reports missing tokens and conceptual mismatches and does not fix them",
    "at `full` (Persuade, Experience) a missing token is added only when the approved design covers it, and conceptual mismatches outside the task's scope are reported, not fixed",
  ]);
  assert.ok(line(read("commands", "akili-execute.md"), "- **one round:**").includes("for a UI task, copy the *Review* rules of *Proportion*"));
});

test(`${SPEC}b: /akili-execute asks for the engine only before a task that needs the launcher, and leader.md keeps the same fallback`, () => {
  hasAll(section(bridge(), "### Engine consent"), ["`/akili-execute` asks only before a task that needs the launcher, such as one whose Verification names the detector."]);
  assert.ok(line(bridge(), "4. **Consent.**").includes("(see *Engine consent*, which also names the steps that skip the question)"));
  assert.ok(line(read("templates", "leader.md"), "**You own the skill decision").includes("read by path, not loaded whole by the Implementer unless the brief or a path fails"));
});
