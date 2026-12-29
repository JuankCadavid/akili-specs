// @akili-spec bugfix/full-loop-performance-regression
"use strict";

// Gaps left by test/full-loop-performance.test.js: a negation put before a phrase it
// checks, words added after one, and sentences no clause test reads. Assertions here
// keep the start and the end of the sentence, so neither edit gets through.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec bugfix/full-loop-performance-regression gap";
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

const execute = () => read(".claude", "commands", "akili-execute.md");
const reference = (file) => read(".claude", "skills", "software-architect", "references", file);
const bridge = (...p) => read(".claude", "skills", "impeccable-bridge", ...p);
const established = () => section(bridge("references", "design-routing.md"), "Established system");

test(`${SPEC} 1a: the joining rule is an order, not a ban`, () => {
  const specify = section(read(".claude", "commands", "akili-specify.md"), "Step 3.2 — Write");
  hasAll(line(specify, "- **bundle coupled work.**"), [
    "- **bundle coupled work.** Setup, entry-point, page-shell or harness work goes in the task of the first slice that needs it. Before joining",
  ]);
  hasAll(line(section(reference("specify-verification.md"), "Bundling"), "- **Join.**"), ["- **Join.** Put that work in the task of the first slice that needs it:"]);
});

test(`${SPEC} 2a: the Reference tells the task writer when a falsifier runs again`, () => {
  hasAll(line(section(reference("specify-verification.md"), "Falsifiability"), "  9. **One run each**"), [
    ". The Implementer runs each once on the finished code and quotes the red, and again only after a later change. ",
  ]);
});

test(`${SPEC} 2c: the brief asks for the run`, () => {
  hasAll(line(section(execute(), "2.2 — Spawn Implementer"), "- **one run each:**"), ["- **one run each:** the brief asks for each named `Falsifier` once"]);
});

test(`${SPEC} 2d: the re-run keeps its whole scope, manual steps and Consumers suites included`, () => {
  hasAll(line(section(execute(), "2.3 — Spawn Reviewer"), "- **Covers.**"), [
    "- **Covers.** The re-run covers the task's whole Verification (its commands and manual steps), with the test suites its `Consumers` field names, on every attempt.",
    "task does not name. Run each command once, or as often as the task asks.",
  ]);
});

test(`${SPEC} 4c: the Reviewer keeps the tools to read past a range`, () => {
  hasAll(line(section(execute(), "2.3 — Spawn Reviewer"), "   - **pointers** to the relevant sections"), [
    "never limits the audit: the Reviewer keeps `Read`/`Grep`/`Glob` to go further",
  ]);
});

test(`${SPEC} 3a, 3b: which files load, and what ends the shorter load`, () => {
  hasAll(line(established(), "The first UI task of a spec"), [
    "loads only the one or two reference files its new surface needs, the playbooks its `Design route:` line names, when every condition holds:",
  ]);
  assert.equal(line(established(), "- **Any condition fails:**"), "- **Any condition fails:** load the full set.");
  hasAll(line(established(), "| 2 |"), ["is closed, and its `execution.md` entry names"]);
  assert.equal(line(established(), "| 4 |"), "| 4 | The route names one or two playbooks |");
});

test(`${SPEC} 3a: Setup is replaced by the Step 0 record, which the Leader hands over`, () => {
  hasAll(line(established(), "- **Not read again:**"), [
    "- **Not read again:** Impeccable's `SKILL.md` and mode guide. The Step 0 record stands in for step 1 (Setup).",
    "The Leader puts the phase's Step 0 record (skill source, hash check, engine state) and the earlier entry in the brief, and the Implementer reuses them.",
  ]);
});

test(`${SPEC} 3c: an open question, platform guidance and the report line survive the shorter load`, () => {
  hasAll(line(established(), "- **Still owed:**"), ["platform guidance when the route asks for it"]);
  assert.equal(line(established(), "- **A question the design files do not answer:**"), "- **A question the design files do not answer:** read the reference file that does.");
  hasAll(line(established(), "- **Report:**"), ["`established system: <files loaded>; base <task ID>`"]);
  hasAll(line(bridge("SKILL.md"), "| Build (playbook → craft floor → polish) |"), [
    "reads the craft floor before edits and runs `polish`",
    "a later UI task loads less under its *Established system*",
  ]);
});

test(`${SPEC} docs: the two skip lines name the skip run`, () => {
  const harness = read("docs", "flow.md").split("\n").filter((l) => l.includes("✓ Reviewer audits the diff"));
  assert.equal(harness.length, 1, "expected one Reviewer line in the flow");
  hasAll(harness[0], ["closing the task REVIEW_SKIPPED instead, after one run of the falsifier"]);
  const record = line(read("docs", "commands", "akili-execute.md"), "- When a task closes because Review intensity");
  hasAll(record, ["naming the predicate evidence, the skip run's red included"]);
});

test(`${SPEC} docs: the specify page agrees with the Bundling exceptions and the repeat rule`, () => {
  const rules = section(read("docs", "commands", "akili-specify.md"), "Key Rules");
  hasAll(line(rules, "- **Bundling.**"), [
    "- **Bundling.** Setup, entry-point, page-shell and harness work goes in",
    "It stays apart when two parallel slices need it, the joined task is too big for one session, or another split rule applies, and its Scope then says why",
    "A joined task keeps every check of its parts",
  ]);
  hasAll(line(rules, "  - *One run each*"), ["a measured value whose spread decides the result, and the task then states the count and the reason"]);
});

test(`${SPEC} docs: the impeccable-bridge page agrees with Established system`, () => {
  const page = section(read("docs", "skills", "impeccable-bridge.md"), "Build route");
  hasAll(page, [
    "The first UI task of a spec loads the full set.",
    "It needs the recorded design system, an earlier closed UI task and the same page mode, platform and direction. If any condition fails, it loads the full set.",
    "files are skipped only when the brief names the design section that records their checks. The `polish` pass and every check are still owed.",
  ]);
});

test(`${SPEC} NFR-3: the CHANGELOG entry keeps the exceptions of the rules it summarizes`, () => {
  const title = "- **The full loop repeats less work, with the same protections.**";
  const release = read("CHANGELOG.md").split(/^## /m).find((s) => s.includes(title));
  assert.ok(release, "no CHANGELOG section holds the entry");
  const entry = release.slice(release.indexOf(title)).split(/\n(?=- |#)/)[0];
  hasAll(line(entry, "  - **`/akili-execute` runs each piece of evidence once.**"), ["no longer repeats falsifiers. The exception is one run before a `REVIEW_SKIPPED` close, after which the tree is restored. A missing or older red is an owed item."]);
  hasAll(line(entry, "  - **The whole Reviewer brief is in the spawn message**"), ["never a path to a brief file", "never limit the audit"]);
  hasAll(line(entry, "  - **Command-settled fields.**"), ["The Leader never supplies one."]);
  hasAll(line(entry, "  - **`impeccable-bridge` 2.3"), ["when every condition holds. The `polish` pass and every check are still owed."]);
});
