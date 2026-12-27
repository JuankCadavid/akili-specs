"use strict";

// @akili-spec changes/design-template-and-pre-review-checks
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/design-template-and-pre-review-checks";
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");
const specify = () => read(".claude", "commands", "akili-specify.md");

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
// The one line of a section that starts with `opener`.
function line(text, opener) {
  const found = text.split("\n").filter((l) => l.startsWith(opener));
  assert.equal(found.length, 1, `expected one line starting: ${opener}`);
  return found[0];
}
const hasAll = (text, needles) => needles.forEach((n) => assert.ok(text.includes(n), `missing: ${n}`));

// A named clause test: every needle must sit in the one line `get` returns.
const clause = (name, get, needles) => test(`${SPEC} ${name}`, () => hasAll(get(), needles));

// ---------------------------------------------- FR-1: the rule, Step 2.2

const DESIGN_RULE = "- **Overlapping results in one message area.**";
const designRule = () => line(section(specify(), "Step 2.2 — Write"), DESIGN_RULE);

clause("FR-1 trigger: more than one source writes to one message area", designRule, ["When more than one source can write to one message area"]);
clause("FR-1 sources: a background refresh or a late response counts", designRule, ["A background refresh or a late response counts as a source"]);
clause("FR-1 content: combine, clear, never dropped", designRule, ["the UI section states how overlapping results combine, what clears them, and what is never dropped"]);
clause("FR-1 list: a list of messages does not count", designRule, ["A list of the messages one by one does not count as that statement"]);
clause("FR-1 none: one line with the reason", designRule, ["UI with no such area says so in one line: `Shared message areas: none — <reason>`"]);
clause("FR-1 no UI: nothing is asked", designRule, ["A design with no UI writes nothing"]);
clause("FR-1 older template: the rule still applies", designRule, ["even when the project's design template predates this rule"]);
clause("FR-1 evidence: the source spec is cited", designRule, ["(`changes/todo-app` in the 2026-12-27 benchmark: one task, three Reviewer FAILs and a HALT, each attempt fixing one order of events)"]);

test(`${SPEC} FR-1 placement: the rule comes before the Premise Ledger bullet`, () => {
  const s = section(specify(), "Step 2.2 — Write");
  const at = s.indexOf(DESIGN_RULE);
  assert.ok(at !== -1 && at < s.indexOf("- **Premise Ledger.**"), "rule missing or after the Premise Ledger");
});

// ---------------------------------------------- FR-2: the checks, Step 3.2

const taskRule = () => line(section(specify(), "Step 3.2 — Write"), "- **Checks for a shared message area.**");

clause("FR-2 link: names the Step 2.2 rule", taskRule, ["Step 2.2 *Overlapping results in one message area*"]);
clause("FR-2 owner: the Verification of the task that builds or changes the area", taskRule, ["the Verification of the task that builds or changes the area lists automated checks for:"]);
clause("FR-2 orders: each pair of sources, both arrival orders", taskRule, ["each pair of sources that can overlap, in both arrival orders"]);
clause("FR-2 twice: the same result twice", taskRule, ["the same result twice"]);
clause("FR-2 contained text", taskRule, ["a message whose text contains another message's text"]);
clause("FR-2 clearing: what clears the area", taskRule, ["and what clears the area"]);
clause("FR-2 held back: the overlap is real", taskRule, ["One result is held back so that the overlap is real"]);
clause("FR-2 shared code path: one check, and the task says which", taskRule, ["Sources on one code path may share a check, and the task says which"]);
clause("FR-2 manual: a manual step with the reason", taskRule, ["A check the project cannot automate is listed as a manual step with the reason"]);
clause("FR-2 never deferred: not a later task, not the Reviewer", taskRule, ["None of these checks is left for a later task or for the Reviewer to find"]);

// ---------------------------------------------- Verification Checklist

clause(
  "FR-1, FR-2 checklist: one item covers the design rule and the task checks",
  () => line(section(specify(), "Verification Checklist"), "- [ ] Each shared message area"),
  ["states how overlapping results behave", "`Shared message areas: none — <reason>`", "lists the Step 3.2 checks in its Verification"],
);
