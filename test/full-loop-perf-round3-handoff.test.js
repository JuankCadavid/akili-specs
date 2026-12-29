// @akili-spec bugfix/full-loop-perf-round3
"use strict";

// One test per clause. Each reads only the line or section that owns the rule.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec bugfix/full-loop-perf-round3";
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");

// Text under one heading, up to the next heading of the same or a higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => /^#+ /.test(l) && l.replace(/^#+ /, "") === heading);
  assert.notEqual(start, -1, `missing heading: ${heading}`);
  const level = lines[start].match(/^#+/)[0].length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => new RegExp(`^#{1,${level}} `).test(l));
  return rest.slice(0, end === -1 ? rest.length : end).join("\n");
}
// The one line of a text that starts with `opener`.
function line(text, opener) {
  const found = text.split("\n").filter((l) => l.startsWith(opener));
  assert.equal(found.length, 1, `expected one line starting: ${opener}`);
  return found[0];
}

const command = (name) => read(".claude", "commands", `${name}.md`);
const judgment = () => read(".claude", "skills", "judgment-day", "SKILL.md");

const HANDOFF =
  "**Context checkpoint:** once this phase is approved (under `pre-approved`, at once) and every decision given in chat is written to its file, the next command needs nothing from this session, and a session that keeps this phase's context pays for it again on every call. Name the host's context reset before the next command: in Claude Code, `/clear`, then the command. On another host, name its equivalent only if confirmed. It is one line, never a pause: when the same session was asked to run the next phase too, go on.";
const AFTER_LAST_TASK =
  "After the last task closes, name that reset, then the route's next command: `/akili-test`, or what *LITE Profile* names.";

// The handoff is the whole line, after `before` and right ahead of the approval question.
function handoff(name, heading, before, question) {
  const lines = section(command(name), heading).split("\n").filter((l) => l.trim());
  const at = lines.indexOf(HANDOFF);
  assert.notEqual(at, -1, "the handoff line is missing or changed");
  assert.ok(lines[at - 1].startsWith(before), `handoff must follow: ${before}`);
  assert.ok(lines[at + 1].startsWith(question), `handoff must precede: ${question}`);
}

test(`${SPEC} 3a: constitution Step 9 names the reset after the next-step table, before approval`, () => {
  handoff("akili-constitution", "Step 9: Present and Confirm", "| **Active AKILI-SPECS** |", "Ask the user whether to approve or request changes.");
});

test(`${SPEC} 3a: propose names the reset at the end of Report To User, before approval`, () => {
  handoff("akili-propose", "Report To User", "7. next command to run after approval", "Ask whether to approve the proposal, revise it, or stop.");
});

const checkpoint = () => line(command("akili-execute"), "**Context checkpoint (this gate");

test(`${SPEC} 3a: execute names the reset and the route's next command after the last task`, () => {
  assert.ok(checkpoint().endsWith(` it costs one line, not a pause. ${AFTER_LAST_TASK}`), "Step 5 checkpoint does not end with the handoff");
  assert.ok(checkpoint().includes("in `execution.md` + `tasks.md`. If your context is getting heavy"));
  assert.ok(checkpoint().includes("(`/clear`, then `/akili-resume` rebuilds from the audit trail)"), "'that reset' lost its referent");
});

test(`${SPEC} 3b: the handoff is a line, never a pause`, () => {
  for (const name of ["akili-constitution", "akili-propose"]) {
    assert.ok(
      line(command(name), "**Context checkpoint:**").endsWith(
        "It is one line, never a pause: when the same session was asked to run the next phase too, go on."
      ),
      name
    );
  }
  assert.ok(checkpoint().includes("This checkpoint fires even under `pre-approved` mode: it costs one line, not a pause."));
});

const RULES = "AKILI-SPECS Integration";
const fewCalls = () => line(section(judgment(), RULES), "- **Few calls, same review.**");
const has = (needle) => assert.ok(fewCalls().includes(needle), `missing: ${needle}`);

test(`${SPEC} 4a: both judges read each document once and re-run all citations in one command`, () => {
  has(
    "- **Few calls, same review.** Put these rules in both judges' briefs. Read each document once, several per call. Re-run every Premise Ledger citation, all together in one command where the host allows it."
  );
  assert.ok(section(judgment(), RULES).split("Adaptation rules:\n")[1].includes(fewCalls()), "the rule is not an adaptation rule");
  assert.ok(judgment().includes('  version: "1.10"\n'));
});

test(`${SPEC} 4b: a failing or varying citation is repeated once, then reported`, () => {
  has("A citation that fails or varies is repeated once, alone; then report what was seen, and never keep sampling.");
});

test(`${SPEC} 4c: a re-judgment re-runs only changed or concerned citations`, () => {
  has("In a re-judgment, re-run only the citations that the fix changed or a finding concerns.");
  assert.ok(fewCalls().endsWith("None of this narrows what a judge may question."));
});

test(`${SPEC} 4d: pins base Hard Rules wording (blind judges, ledger first, every citation, two rounds)`, () => {
  const rules = section(judgment(), "Hard Rules");
  for (const needle of [
    "launch two blind read-only judges in parallel with identical scope and criteria.",
    "Wait for both; never accept a partial judgment.",
    "- Before any other reading, judges attack the design's Premise Ledger at its source: re-run or re-read every citation,",
    "- Permit at most two fix rounds and two scoped re-judgments.",
  ]) {
    assert.ok(rules.includes(needle), `missing: ${needle}`);
  }
});

test(`${SPEC} NFR-1: akili-execute.md stays at most 58,816 bytes (pins a base cap)`, () => {
  const bytes = Buffer.byteLength(command("akili-execute"), "utf8");
  assert.ok(bytes <= 58816, `${bytes} bytes`);
});
