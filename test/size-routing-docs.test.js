"use strict";

// @akili-spec changes/quick-routing-and-lite-profile — the docs name LITE and
// the size-routing reference, and the CHANGELOG never releases an unmeasured
// figure. Expected figures come from requirements.md NFR-4.
//
// Falsifier hook: SIZE_ROUTING_TEST_ROOT points the tests at a scratch copy.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.SIZE_ROUTING_TEST_ROOT || path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");

const DOCS = [
  "AGENTS.md",
  "docs/flow.md",
  "docs/overview.md",
  "docs/commands/README.md",
  "docs/commands/akili-quick.md",
  "docs/commands/akili-propose.md",
  "docs/commands/akili-specify.md",
  "docs/commands/akili-execute.md",
  "docs/commands/akili-test.md",
  "docs/skills/software-architect.md",
];

test("FR-1: each guide names LITE and the size-routing reference", () => {
  for (const file of DOCS) {
    const text = read(file);
    assert.ok(text.includes("LITE"), `${file} does not name LITE`);
    assert.ok(text.includes("size-routing.md"), `${file} does not name size-routing.md`);
  }
  assert.ok(read("README.md").includes("LITE"), "README.md does not name LITE");
});

const sections = (text) => text.split(/^(?=## \[)/m).filter((s) => s.startsWith("## ["));

// Versions of the released sections that still hold a placeholder.
function releasedWithPlaceholder(text) {
  return sections(text)
    .map((s) => ({ version: s.match(/^## \[(\d+\.\d+\.\d+[^\]]*)\]/), body: s }))
    .filter(({ version, body }) => version && body.includes("[TBD"))
    .map(({ version }) => version[1]);
}

test("NFR-5: no released CHANGELOG section holds a placeholder", () => {
  assert.deepEqual(releasedWithPlaceholder(read("CHANGELOG.md")), []);
});

test("NFR-5: the guard sees a placeholder in a released section and allows it in Unreleased", () => {
  const fixture = [
    "## [Unreleased]",
    "| x | [TBD % after post-fix benchmark rerun] |",
    "## [2.53.0] - 2026-12-26",
    "| y | [TBD after post-fix benchmark rerun] |",
    "## [2.52.0] - 2026-12-25",
    "- done",
  ].join("\n");
  assert.deepEqual(releasedWithPlaceholder(fixture), ["2.53.0"]);
});

// The newest section that states the baseline, so a release cut moves it freely.
const performanceEntry = () => {
  const hit = sections(read("CHANGELOG.md")).find((s) => s.includes("107.3 min"));
  assert.ok(hit, "no CHANGELOG section states the 107.3 min baseline");
  return hit;
};

test("NFR-4: the performance table states each baseline and target, with a placeholder or a measured value", () => {
  const rows = [
    ["Wall time, request to archive", "107.3 min", "26.8 min or less"],
    ["Tokens, same span", "53.34M", "13.3M or less"],
    ["Human stops, same span", "5", "1 or fewer"],
    ["`/akili-execute` time, LITE close included", "68.1 min", "17.0 min or less"],
    ["`/akili-execute` tokens, LITE close included", "35.03M", "8.7M or less"],
    ["Acceptance", "14/14", "14/14"],
    ["Escaped edge defects", "0", "0"],
  ];
  const lines = performanceEntry().split("\n").map((l) => l.trim());
  for (const [metric, baseline, target] of rows) {
    const line = lines.find((l) => l.startsWith(`| ${metric} |`));
    assert.ok(line, `no row for ${metric}`);
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    assert.equal(cells.length, 4, `${metric}: expected 4 columns`);
    assert.equal(cells[1], baseline, `${metric}: baseline`);
    assert.ok(cells[2].startsWith(target), `${metric}: target ${cells[2]}`);
    const placeholder = "[TBD % after post-fix benchmark rerun]";
    if (cells[3].includes("TBD")) assert.equal(cells[3], placeholder, `${metric}: placeholder`);
    else assert.match(cells[3], /\d/, `${metric}: measured value`);
  }
});

test("NFR-2/NFR-4: the entry states how to read the figures", () => {
  const entry = performanceEntry();
  for (const needle of [
    "Targets are goals, not results",
    "One run of one small Todo app",
    "LITE does not make the full loop faster",
    "`pre-approved`",
    "103.2 min",
    "49.64M",
    "4 stops",
    "comes from the maintainer, not the log",
    "gate overridden",
    "lighter than the full loop",
  ]) {
    assert.ok(entry.includes(needle), `performance entry lacks ${JSON.stringify(needle)}`);
  }
});

// DD-8: LITE is weaker than the full loop, and a waiver brings the two commands
// back. Exact counts per page, so changing any one statement goes red.
const count = (text, needle) => text.split(needle).length - 1;

test("DD-8: each page that compares LITE says its checks are lighter than the full loop", () => {
  const pages = {
    "AGENTS.md": 1,
    "README.md": 1,
    "docs/flow.md": 2,
    "docs/overview.md": 2,
    "docs/commands/README.md": 1,
    "docs/commands/akili-execute.md": 1,
    "docs/commands/akili-propose.md": 1,
    "docs/commands/akili-specify.md": 1,
  };
  for (const [file, expected] of Object.entries(pages)) {
    const text = read(file);
    assert.equal(count(text, "lighter than the full loop"), expected, `${file}: "lighter than the full loop"`);
  }
  assert.ok(performanceEntry().includes("lighter than the full loop"), "CHANGELOG entry");
});

test("DD-8: each page that states the waiver says /akili-test and /akili-validate are owed", () => {
  const owed = "`/akili-test` and `/akili-validate` are owed";
  const pages = {
    "docs/flow.md": 2,
    "docs/overview.md": 1,
    "docs/commands/README.md": 1,
    "docs/commands/akili-execute.md": 1,
    "docs/commands/akili-test.md": 1,
  };
  for (const [file, expected] of Object.entries(pages)) {
    assert.equal(count(read(file), owed), expected, `${file}: waiver sentence`);
  }
  assert.equal(count(performanceEntry(), owed), 1, "CHANGELOG entry: waiver sentence");
});

// The docs' bug route: a logic bug is diagnosed first, and is LITE only through
// the gate. Exact counts per page, as above.
test("FR-1: each page that sends a logic bug to the diagnosis first still says so", () => {
  const starts = /logic bug (still )?starts (in `?\/akili-propose|there)/g;
  const pages = {
    "README.md": 1,
    "docs/flow.md": 2,
    "docs/overview.md": 1,
    "docs/commands/README.md": 2,
  };
  for (const [file, expected] of Object.entries(pages)) {
    assert.equal((read(file).match(starts) || []).length, expected, `${file}: logic bug starts in /akili-propose`);
  }
  assert.equal((performanceEntry().match(starts) || []).length, 1, "CHANGELOG entry: logic bug");
  assert.equal(
    count(read("AGENTS.md"), "a logic bug goes through the `/akili-propose` diagnosis first"),
    1,
    "AGENTS.md: bug clause",
  );
});

test("FR-1: a logic bug is LITE only when the LITE gate passes", () => {
  for (const file of ["docs/commands/akili-quick.md", "docs/commands/akili-propose.md"]) {
    assert.equal(count(read(file), "LITE only when the LITE gate passes, else the Standard flow"), 1, file);
  }
});

// FR-8, NFR-2: what a reader must learn about LITE on live software.
// Body of one heading, up to the next heading of the same or a higher level.
function section(file, heading) {
  if (heading === null) return performanceEntry();
  const lines = read(file).split("\n");
  const start = lines.indexOf(heading);
  assert.ok(start >= 0, `${file}: no heading ${heading}`);
  const level = heading.match(/^#+/)[0].length;
  const stop = new RegExp(`^#{1,${level}} `);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => stop.test(l));
  return rest.slice(0, end < 0 ? rest.length : end).join("\n");
}

const FLOW = "docs/flow.md";
const LIVE = "### Live Software";
// A null heading means the CHANGELOG entry of the LITE release.
const LIVE_DOCS = [
  [FLOW, LIVE, "LITE also covers small changes to software that is already live"],
  [FLOW, LIVE, "a first launch, a new server entry point, a new source of untrusted input, or a change to the app's protections or deploy setup"],
  [FLOW, LIVE, "So does a live app that lacks a required control"],
  [FLOW, LIVE, "[Pre-Deploy Gate](#12-pre-deploy-gate) stay mandatory"],
  [FLOW, LIVE, "The independent Reviewer judges them inside `/akili-execute`, and nothing opens to production until `CLEARED`"],
  [FLOW, LIVE, "LITE never deploys to production"],
  [FLOW, LIVE, "a `pre-approved` run treats it as deployed, takes the full loop and does not stop to ask"],
  [FLOW, LIVE, "A localhost setting in existing code proves nothing"],
  [FLOW, "### 12. Pre-Deploy Gate", "for a LITE spec the `/akili-execute` close does, unless `/akili-validate` is owed"],
  [FLOW, LIVE, "With a waived criterion, `/akili-test` and `/akili-validate` judge them instead"],
  [FLOW, LIVE, "A waived last review of a live change fails the verdict and leaves both commands owed"],
  [FLOW, LIVE, "A normal run asks one question"],
  [FLOW, LIVE, "This also holds for Standard specs"],
  [FLOW, LIVE, "is wrong or unproved, the run fails and the spec cannot close or be archived. It is never a warning, and nobody can accept it away"],
  [FLOW, LIVE, "when it is unclear whether the software is an AI agent, every run stops and asks, `pre-approved` included"],
  ["CHANGELOG.md", null, "is a `FAIL`, never a `WARN`; `/akili-validate` and `/akili-archive` check it again"],
  ["CHANGELOG.md", null, "`/akili-specify` stops and asks in every mode,** `pre-approved` included"],
  ["docs/commands/akili-execute.md", "## LITE Profile", "a wrong or unproved `Deployed Surface: no` is a `FAIL`, never a `WARN`"],
  ["docs/commands/akili-archive.md", "## Archive Summary", "a wrong or unproved one blocks the archive, whatever the report says, and no accepted risk opens it"],
  ["docs/commands/akili-validate.md", "## Deployed Surface", "a wrong or unproved `no` is a FAIL instead of a WARN"],
  ["CHANGELOG.md", null, "LITE also covers small changes to software that is already live"],
  ["CHANGELOG.md", null, "a new source of untrusted input, or a change to the app's protections or deploy setup takes the full loop"],
  ["CHANGELOG.md", null, "controls stay mandatory.** In LITE the independent Reviewer judges them"],
  ["CHANGELOG.md", null, "nothing opens to production until `CLEARED`"],
  ["CHANGELOG.md", null, "a `pre-approved` spec treats it as deployed"],
  ["CHANGELOG.md", null, "does not stop to ask"],
  ["CHANGELOG.md", null, "A first launch, a new server entry point"],
  ["CHANGELOG.md", null, "so does a live app that lacks a required control"],
  ["CHANGELOG.md", null, "LITE never deploys to production"],
  ["CHANGELOG.md", null, "A waived criterion or a waived last review hands them to `/akili-validate`"],
  ["CHANGELOG.md", null, "a normal run asks one question"],
  ["CHANGELOG.md", null, "A localhost setting in existing code does not prove an app is local"],
  ["docs/commands/akili-execute.md", "## LITE Profile", "gate checks run before the last task's review, that Reviewer judges the controls"],
  ["docs/commands/akili-specify.md", "## LITE Profile", "a mechanism must exist for each applicable one before approval"],
  ["docs/commands/akili-test.md", "## Use When", "Both are also owed after a waived last review"],
  ["docs/commands/akili-validate.md", "## Deployed Surface", "gets this verdict from the `/akili-execute` close, unless `/akili-validate` is owed"],
  ["docs/commands/README.md", "## Normal Sequence", "a waived last review leaves both owed"],
  ["docs/overview.md", "## How AKILI works under the hood", "`/akili-validate`, or the LITE close of `/akili-execute`, answers `CLEARED`"],
  ["AGENTS.md", "## Development Rules", "with the pre-deploy gate still mandatory"],
];

test("FR-8: the docs say what LITE does with software that is already live", () => {
  for (const [file, heading, phrase] of LIVE_DOCS) {
    assert.ok(
      section(file, heading).includes(phrase),
      `${file} ${heading || "(LITE entry)"} lacks ${JSON.stringify(phrase)}`,
    );
  }
});
