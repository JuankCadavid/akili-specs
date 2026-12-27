"use strict";

// @akili-spec changes/close-review-intensity-trial — contract tests for the two
// texts that record the closed trial (requirements.md FR-1 to FR-3; design.md
// DD-3). The predicate itself is not frozen: a later approved spec may change it.
//
// Falsifier hook: REVIEW_TRIAL_TEST_ROOT points the tests at a scratch copy of
// the repo files so a mutation can run without touching the tree.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.REVIEW_TRIAL_TEST_ROOT || path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");

const LEAD = "- **The Review intensity trial is closed: not exercised, no escaped defect.**";

// The Review intensity block: from its opening paragraph up to the overrides.
function intensityBlock() {
  const lines = read(".claude", "commands", "akili-execute.md").split("\n");
  const start = lines.findIndex((l) => l.startsWith("**Review intensity.**"));
  const end = lines.findIndex((l, i) => i > start && l.startsWith("**Overrides"));
  assert.ok(start >= 0 && end > start, "expected the Review intensity block");
  return lines.slice(start, end);
}

// The note in the newest section that has it, in document order, so the test
// survives a release cut (AGENTS.md).
function changelogNote() {
  const section = read("CHANGELOG.md")
    .split(/^(?=## \[)/m)
    .find((s) => s.startsWith("## [") && s.includes(LEAD));
  assert.ok(section, "expected a CHANGELOG section with the trial-closure note");
  return section.split("\n").find((l) => l.startsWith(LEAD));
}

test("FR-1 /akili-execute: the Review intensity block says the trial is closed and the predicate remains a standing option", () => {
  const item = intensityBlock().find((l) => l.startsWith("- **Standing option.**"));
  assert.ok(item, "expected the Standing option item inside the Review intensity block");
  assert.match(item, /trial .* is closed/);
  assert.match(item, /not exercised, no escaped defect/);
  assert.match(item, /remains a standing option/);
  // The scope of the verdict, and no claim that a skip is safe.
  assert.match(item, /AKILI-SPECS repository/);
  assert.match(item, /says nothing about how safe a skip is/);
});

test("FR-2 CHANGELOG: the trial-closure note states the date, the data and what is missing", () => {
  const note = changelogNote();
  assert.match(note, /2026-12-26/);
  assert.match(note, /55 specs/);
  assert.match(note, /52 of them/);
  assert.match(note, /410 values/);
  assert.match(note, /3 `skip-eligible` claims/);
  assert.match(note, /0 skips/);
  assert.match(note, /says nothing about how safe a skip is/);
  assert.match(note, /No data was collected from product projects/);
});
