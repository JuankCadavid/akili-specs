"use strict";

// @akili-spec changes/streamline-gates-reviews — static contract tests for the
// command text this spec changed (requirements.md FR-4, FR-5, FR-9; design.md
// §9.1, DD-4, DD-5).
//
// The shipped artifacts ARE prose an agent follows, so each contract locates
// its section or bullet first, then asserts inside it — never "anywhere in
// the file". Later tasks append to this file; the helpers are reusable.
//
// Falsifier hook: STREAMLINE_GATES_TEST_ROOT points the tests at a scratch
// copy of the repo files so a mutation can run without touching the tree.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.STREAMLINE_GATES_TEST_ROOT || path.join(__dirname, "..");
const CMD = (name) => path.join(ROOT, ".claude", "commands", `akili-${name}.md`);

const read = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

// Lines under the first heading that starts with `prefix`, up to the next
// heading of the same or higher level. `#` lines inside code fences are not
// headings.
function section(text, prefix) {
  const lines = text.split("\n");
  let fenced = false;
  let start = -1;
  let level = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) fenced = !fenced;
    if (fenced) continue;
    const h = lines[i].match(/^(#+)\s/);
    if (start < 0) {
      if (h && lines[i].startsWith(prefix)) {
        start = i;
        level = h[1].length;
      }
    } else if (h && h[1].length <= level) {
      return lines.slice(start + 1, i).join("\n");
    }
  }
  assert.ok(start >= 0, `expected heading starting "${prefix}"`);
  return lines.slice(start + 1).join("\n");
}

// The first line of `text` that starts with `prefix` (a bullet or paragraph).
function line(text, prefix) {
  const found = text.split("\n").find((l) => l.startsWith(prefix));
  assert.ok(found, `expected a line starting ${JSON.stringify(prefix)}`);
  return found;
}

// --- FR-4 / FR-5: /akili-propose Step 1, Approval Mode -----------------------

const approvalMode = () => section(read(CMD("propose")), "### Step 1: Classify");
const preApprovedBullet = () => line(approvalMode(), "- `Approval Mode: pre-approved");
const hardStopBullet = () => line(approvalMode(), "- **Pre-approval covers routine progress");
const mandateBullet = () => line(approvalMode(), "- No mandate widens");
const factualBullet = () => line(approvalMode(), "- **Single-answer factual corrections");

test("FR-4 Mandate given mid-run THEN: the mandate may come up front or mid-run and the row records who, date, wording and the gate", () => {
  const b = preApprovedBullet();
  assert.match(b, /given up front or mid-run/);
  assert.match(b, /updates this row with who, date, the quoted wording and the gate it applies from/);
});

test("FR-4 Mandate given mid-run BUT: gates already passed are not relabelled", () => {
  assert.match(preApprovedBullet(), /gates already passed keep their record and are not relabelled/);
});

test("FR-4 Mandate given mid-run AND IT MUST: a single \"continue\" is not a mandate", () => {
  assert.match(preApprovedBullet(), /A single "continue" is not a mandate/);
});

test("FR-4 Mandate given mid-run: the old up-front-only condition is gone", () => {
  assert.doesNotMatch(approvalMode(), /up-front/);
});

const HARD_STOPS =
  "HALT, Pivot Protocol, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive or irreversible actions, `/akili-quick` escalations, and a push, PR, merge into a shared branch, tag, release or publish";

test("FR-4 Hard stop THEN: the closed list names every hard stop, publishing included", () => {
  const b = hardStopBullet();
  assert.ok(b.includes(HARD_STOPS), "hard-stop list must read exactly as the closed list");
  assert.match(b, /always stop for the user regardless of mode/);
});

test("FR-4 Hard stop: the list is closed", () => {
  assert.match(hardStopBullet(), /closed list/);
});

test("FR-4 Hard stop AND: stops a command defines for itself still apply", () => {
  assert.match(hardStopBullet(), /A stop that a command defines for itself also holds\./);
});

test("FR-4 Publishing on request THEN: a named request approves each action it names and no other", () => {
  const b = hardStopBullet();
  assert.match(b, /explicit request that names a publishing action, in the mandate or in a separate message/);
  assert.match(b, /\("push this branch and open the PR"\), approves each action it names and no other/);
  assert.doesNotMatch(b, /naming one publishing action/);
  assert.doesNotMatch(b, /approves that action only/);
});

test("FR-4 Publishing on request BUT: a general mandate never approves a publishing action", () => {
  assert.match(hardStopBullet(), /a general mandate never does/);
});

test("FR-4 Hard stop: the mandate sentence lists the same stops as the closed list", () => {
  const b = mandateBullet();
  assert.match(
    b,
    /\(HALT, Pivot, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive actions, `\/akili-quick` escalations, push, PR, merge into a shared branch, tag, release, publish\)/
  );
});

test("FR-5 Wrong count, path or quote THEN: a single-answer correction is applied with Correction Closure and logged with the source", () => {
  const b = factualBullet();
  assert.match(b, /Under `pre-approved`/);
  assert.match(b, /exactly one right value/);
  assert.match(b, /changes no requirement obligation, design decision, task scope or risk/);
  assert.match(b, /apply it with the `\/akili-specify` \*Correction Closure\* sweep and log it with the source/);
});

test("FR-5 Wrong count, path or quote BUT: a correction that changes any of those is not applied without the user", () => {
  assert.match(factualBullet(), /A correction that changes any of those is not applied without the user\./);
});

test("FR-5 Wrong count, path or quote AND IT MUST: a refuted Premise Ledger row goes to the Pivot Protocol", () => {
  assert.match(factualBullet(), /refutes a Premise Ledger row goes to the Pivot Protocol/);
});

test("FR-5 Wrong count, path or quote AND: a severe judgment-day finding still stops for the user", () => {
  assert.match(factualBullet(), /severe `judgment-day` finding keeps its own stop, even when its fix is a single-answer correction/);
});

test("FR-4 Review Checklist: the Approval Mode item records the gate of a mid-run mandate", () => {
  const item = line(read(CMD("propose")), "- [ ] Approval Mode is recorded");
  assert.match(item, /a mid-run mandate also records the gate it applies from/);
});

// --- FR-9: the three copies of the mandate sentence stay identical -----------
// command-contracts.test.js pins them against its own MANDATE constant; this
// test makes sure the propose copy and both execute copies agree with each
// other, with no constant that could drift in step.

test("FR-9 THEN: the mandate sentence is byte-identical in /akili-propose and both /akili-execute copies", () => {
  const re = /No mandate widens pre-approval:[^\n]*?quotes this sentence\./g;
  const propose = read(CMD("propose")).match(re) || [];
  const execute = read(CMD("execute")).match(re) || [];
  assert.equal(propose.length, 1, "one copy in /akili-propose");
  assert.equal(execute.length, 2, "two copies in /akili-execute");
  assert.equal(execute[0], propose[0]);
  assert.equal(execute[1], propose[0]);
});
