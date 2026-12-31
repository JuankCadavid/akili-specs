// @akili-spec changes/context-loading-policy
"use strict";

// Gaps left by test/context-loading-policy.test.js: sentences and table cells it does not
// read, and phrases it finds even when the words around them reverse the rule.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/context-loading-policy gap";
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
const has = (text, needle) => assert.ok(text.includes(needle), `missing: ${needle}`);
const endsWith = (text, tail) => assert.ok(text.trimEnd().endsWith(tail), `must end with: ${tail}`);

const policy = () => read(".claude", "skills", "software-architect", "references", "context-loading.md");
const rule = (n) => line(section(policy(), "Rules"), `${n}. **`);
// The cells of the one table row that starts with `opener`.
const cells = (heading, opener) => line(section(policy(), heading), opener).split("|").slice(1, -1).map((c) => c.trim());

test(`${SPEC} 1c: a summary never stands in for the rule`, () => {
  endsWith(rule(3), " A summary is not the rule: never work from memory.");
});

test(`${SPEC} 1a: a worker or a validator never relies on what the Leader had loaded`, () => {
  has(rule(4), "A file the Leader read is not in a worker's context");
  has(rule(4), "The brief gives the path and section, or the worker does not have the rule");
  has(line(section(policy(), "Validate"), "A validator is a new session."), "It never relies on what the Leader or a Reviewer had loaded");
});

test(`${SPEC} 1d: in doubt the section is read`, () => {
  endsWith(rule(5), " In doubt whether a section applies, read it.");
});

test(`${SPEC} 5a: rule 6 keeps the gates it lists, and does not excuse them`, () => {
  has(rule(6), "**Reading less never means checking less.** These stay as their owners state them: ");
});

test(`${SPEC} 1e: a missing policy adds no condition to going on`, () => {
  ["specify", "execute", "validate"].forEach((name) => {
    endsWith(line(read(".claude", "commands", `akili-${name}.md`), "**Token Optimization"), "if missing, continue.");
  });
});

test(`${SPEC} 1a: the pre-deploy gate is read for every spec, and at the last review of every LITE spec`, () => {
  assert.match(cells("Specify", "| `pre-deploy-gate.md` |")[1], /^Every spec\b/);
  assert.equal(cells("Execute", "| Reviewer | `pre-deploy-gate.md` |")[2], "The last review of every LITE spec, a `no` included");
});

// The moment and load cells of the policy's *Impeccable* table.
const LATER = "Later UI task, ";
const HOLDS = "*Established system* holds";
const loads = (moment) => {
  const [when, load] = cells("Impeccable", `| ${moment}`);
  assert.equal(when, moment);
  return load;
};

test(`${SPEC} 3d: the first UI task, and a later one that fails a condition, load the full set and the playbooks`, () => {
  assert.match(loads("First UI task of a spec"), /^In full, plus the playbooks its `Design route:` names/);
  assert.match(loads(`${LATER}a condition of *Established system* fails`), /^In full, plus its playbooks/);
  const full = line(section(policy(), "Impeccable"), '"In full" means').split(". ")[0];
  ["`SKILL.md`", "the guide of the page mode", "`craft-floor.md`", "`polish.md`"].forEach((part) => has(full, part));
});

test(`${SPEC} 3d: a later UI task skips the two files only with a current, named record, and the build route agrees`, () => {
  const later = section(policy(), "Impeccable").split("\n").filter((l) => l.startsWith(`| ${LATER}`));
  assert.equal(later.length, 3, "a later UI task has three cases");
  const recorded = loads(`${LATER}${HOLDS}, and the brief names a current record`);
  assert.match(recorded, /^Only its 1–2 playbooks, the record's section\b/);
  assert.doesNotMatch(recorded, /craft-floor\.md|polish\.md/);
  assert.match(loads(`${LATER}${HOLDS}, no current record named`), /^Its 1–2 playbooks, `craft-floor\.md` and `polish\.md`/);

  const established = section(read(".claude", "skills", "impeccable-bridge", "references", "design-routing.md"), "Established system");
  const opening = line(established, "The first UI task of a spec");
  has(opening, "The first UI task of a spec loads the full set. ");
  has(opening, "A later UI task loads only the one or two reference files its new surface needs");
  has(opening, "when every condition holds:");
  assert.equal(line(established, "- **Any condition fails:**"), "- **Any condition fails:** load the full set.");
  const files = line(established, "- **`craft-floor.md` and `polish.md`:**");
  has(files, "each is skipped only when the *Craft and polish record* (below) is current and the brief names its section");
  has(files, "With no section named, read the file.");
});

test(`${SPEC} NFR-3: no line of the CHANGELOG entry claims a gain`, () => {
  const title = "- **One context loading policy, and Impeccable's two checklists recorded once";
  const release = read("CHANGELOG.md").split(/^## /m).find((s) => s.includes(title));
  assert.ok(release, "no CHANGELOG section holds the entry");
  const entry = release.slice(release.indexOf(title)).split(/\n(?=- |#)/)[0];
  assert.doesNotMatch(entry, /\d\s*%|\b(?:faster|quicker|cheaper|speeds? up|saves?|fewer tokens|less time)\b/i);
});
