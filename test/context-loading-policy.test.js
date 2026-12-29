// @akili-spec changes/context-loading-policy
"use strict";

// One test per clause. Each reads only the line or section that owns the rule.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/context-loading-policy";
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
const hasAll = (text, needles) => needles.forEach((n) => assert.ok(text.includes(n), `missing: ${n}`));
// A named clause test: every needle must sit in the one line `get` returns.
const clause = (name, get, needles) => test(`${SPEC} ${name}`, () => hasAll(get(), needles));

// ---------------------------------------------- T1: the craft and polish record

const bridge = (...p) => read(".claude", "skills", "impeccable-bridge", ...p);
const routing = () => bridge("references", "design-routing.md");
const record = () => section(routing(), "Craft and polish record");
const established = () => section(routing(), "Established system");
const inRecord = (opener) => () => line(record(), opener);
const inEstablished = (opener) => () => line(established(), opener);
const step4 = () => section(read(".claude", "commands", "akili-constitution.md"), "Step 4: Create or Enhance the UX/UI Design Document");

clause("3a: the constitution reads both files once and records their checks", () => line(step4(), "**Record the craft and polish checks.**"), [
  "With skill source `vendored` or `user-installed`, once the tokens are settled, read Impeccable's `craft-floor.md` and `polish.md` once and write a *Craft and Polish Checks* subsection under *Design Tokens*",
  "Later UI tasks use it instead of reading the two files again",
  "It gets no `Compared:` line here: the first UI task compares it",
  "An existing section whose `Source:` line differs from the skill source Step 0 names is written again, without that line",
  "With skill source `missing`, write none",
]);

test(`${SPEC} 3b: with no current record the design approves it and the first UI task writes it`, () => {
  hasAll(inRecord("- **Who writes it.**")(), [
    "When a UI spec finds it absent or not current, the spec's `design.md` approves writing it and the first UI task writes it",
  ]);
  hasAll(inRecord("- **How it reaches that task.**")(), [
    "`/akili-specify` puts the record in the task's Scope and the comparison in its Done criteria, with `Review: full`",
    "No other task changes the record",
  ]);
  hasAll(line(section(routing(), "Design route line"), "**Record.**"), [
    "When the project has no current *Craft and polish record*, the spec's first UI task also carries what that section lists for its Scope, Done criteria and `Review` value",
  ]);
  hasAll(line(section(bridge("SKILL.md"), "Phase map"), "| Craft and polish checks |"), [
    "`/akili-specify` design when the record is absent or not current",
    "in the second case the spec's first UI task writes it, and `/akili-specify` puts it in that task",
  ]);
});

test(`${SPEC} 3c: the record names its source and holds every item of both files`, () => {
  hasAll(inRecord("- **Head lines.**")(), [
    "`Source: <skill source>; items: craft-floor <n>, polish <n>`",
    "Then `Compared: <spec path> <task ID>`, written only by the task that compares the record",
  ]);
  hasAll(inRecord("- **One line per item**")(), [
    "Where the design sets a value, the line names the token or section and does not copy the value, so a token change needs no new record",
    "The lines take no clause ID",
    "An item is every sentence, from the first line to the last, that tells the reader to do, check, ask or avoid something",
    "The lists below name the parts that are easy to miss; they do not limit the rule",
  ]);
  hasAll(inRecord("- **One line per item**")(), ["of both files", "An item that does not apply reads `n/a — <reason>`; none is left out"]);
  hasAll(inRecord("  - `craft-floor.md`:")(), [
    "what a pinned brief or a committed world overrides, and that a ban is never overridden",
    "what to do when the design hook is active",
    "every item of *Verify*, how to look at the render, and what to use when the app cannot run",
    "what `default` and `ban` mean, and every item of *Refuse* with its mark",
    "the closing rule",
  ]);
  hasAll(inRecord("  - `polish.md`:")(), [
    "the limits before section 1 (refinement, never a redesign; a detector result is no proof of quality; inspect the rendered page and the real path)",
    "what to read first, the drift classes, the level to fix at, and when to ask",
    "the evidence to gather, with its measurement and prior-critique commands and when each one runs",
    "the triage order",
    "every item of the whole-path pass",
    "no second detector pass under a hook",
    "which exceptions may stay",
    "when a critique snapshot is closed",
  ]);
});

test(`${SPEC} 3c: the record is compared before use, and a rewrite is compared again`, () => {
  hasAll(inRecord("- **Who writes it.**")(), [
    "A record that lacks only its `Compared:` line is compared, not written again",
    "Any write, rewrite or merge of the record removes that line; only a new comparison adds it",
  ]);
  hasAll(inRecord("- **Who compares it.**")(), [
    "The first UI task that finds no `Compared:` line",
    "Its Implementer compares the record item by item, adds what is missing and writes the line; its Reviewer makes the same comparison",
  ]);
});

test(`${SPEC} 3d: a current record replaces the two files, and anything else means read them`, () => {
  hasAll(inEstablished("- **`craft-floor.md` and `polish.md`:**")(), [
    "each is skipped only when the *Craft and polish record* (below) is current and the brief names its section; the Implementer reads that section instead",
    "With no section named, read the file",
  ]);
  hasAll(inRecord("- **Current** means:")(), [
    "`Source:` equals the value Step 0 names now",
    "that value has a version and is not marked modified",
    "the item lines match the two counts",
    "the committed file has a `Compared:` line",
    "A task is committed only after its review, so a line still in the working tree does not count, and a waived review removes the line",
    "The Leader checks this once per spec, after its first UI task closes",
    "Anything else is not current: read the files",
  ]);
});

clause("3e: the polish pass and every check stay owed", inEstablished("- **Still owed:**"), [
  "**Still owed:**",
  "the `polish` pass at its limit",
  "every check in the task's Verification",
]);

// The vendored folder itself is locked by test/impeccable-vendor.test.js.
test(`${SPEC} 5a: templates, size routing, the pre-deploy gate and Impeccable carry none of the record rules`, () => {
  const references = ["size-routing.md", "pre-deploy-gate.md"].map((f) => [".claude", "skills", "software-architect", "references", f]);
  const personas = ["leader.md", "implementer.md", "reviewer.md", "tester.md"].map((f) => [".claude", "templates", f]);
  const vendored = ["craft-floor.md", "polish.md"].map((f) => [".claude", "skills", "impeccable", "reference", f]);
  [...references, ...personas, ...vendored].forEach((file) => {
    const text = read(...file);
    [/craft and polish (record|checks)/i, /Compared:/].forEach((term) => assert.doesNotMatch(text, term, `${file.at(-1)} mentions ${term}`));
  });
});

// The record's content list names these parts. An Impeccable upgrade that renames one turns this red.
test(`${SPEC} 3c: the shipped Impeccable files still have the parts the record lists`, () => {
  const file = (name) => read(".claude", "skills", "impeccable", "reference", name);
  const headings = (text) => text.split("\n").filter((l) => /^## /.test(l));
  const craft = file("craft-floor.md");
  assert.deepEqual(headings(craft), ["## Verify", "## Refuse"]);
  const verify = [...section(craft, "Verify").matchAll(/^- \*\*([^*]+):\*\*/gm)].map((m) => m[1]);
  assert.deepEqual(verify, ["Contrast", "Depth", "Spacing", "Type", "Motion", "States", "Browser surfaces", "Copy", "Coverage"]);
  assert.deepEqual(headings(file("polish.md")), [
    "## 1. Establish the system",
    "## 2. Gather the evidence",
    "## 3. Triage",
    "## 4. Polish the whole path",
    "## 5. Verify and finish",
  ]);
});

// ---------------------------------------------- T1: docs pages

clause("docs impeccable-bridge page: who writes and compares the record, and what later tasks read", () => line(section(read("docs", "skills", "impeccable-bridge.md"), "Build route"), "The design file records"), [
  "the craft-floor and `polish` checks",
  "`/akili-constitution` Step 4 writes it; when it is absent or not current, a UI spec's first UI task writes it",
  "The first UI task that finds it not yet compared checks it item by item against both files, and so does that task's Reviewer",
  "The record counts only once that comparing task is reviewed and committed",
  "reads the record's section instead of the two files",
]);
clause("docs constitution page: the design file records the checks", () => line(section(read("docs", "commands", "akili-constitution.md"), "Outputs"), "- `docs/ux-ui/design.md`"), [
  "Step 4 also records the craft-floor and `polish` checks in it",
  "The constitution writes the record and does not compare it: the first UI task and its Reviewer compare it with both files",
  "later UI tasks then read the record's section instead of the two files",
]);
