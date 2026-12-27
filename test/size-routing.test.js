"use strict";

// @akili-spec changes/quick-routing-and-lite-profile — static contract tests
// for size routing and the LITE profile. The shipped artifacts are prose an
// agent follows, so each test locates the named section first and asserts
// inside it. Expected values come from requirements.md FR-1 to FR-7.
//
// Falsifier hook: SIZE_ROUTING_TEST_ROOT points the tests at a scratch copy of
// the repo files. Unset, the tests read this checkout.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.SIZE_ROUTING_TEST_ROOT || path.join(__dirname, "..");
const SKILL_DIR = path.join(ROOT, ".claude", "skills", "software-architect");
const REFERENCE = path.join(SKILL_DIR, "references", "size-routing.md");

function read(file) {
  return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

// Lines from a heading up to the next heading of the same or higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const level = heading.match(/^#+/)[0].length;
  const start = lines.findIndex((l) => l.trim() === heading);
  assert.ok(start >= 0, `expected heading "${heading}"`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const h = lines[i].match(/^(#+)\s/);
    if (h && h[1].length <= level) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end).join("\n");
}

const ref = (heading) => section(read(REFERENCE), heading);

function has(text, ...needles) {
  for (const needle of needles) {
    assert.ok(text.includes(needle), `expected text ${JSON.stringify(needle)}`);
  }
}

// The table row of `sec` whose first cell is `key`.
function row(sec, key) {
  const hits = sec.split("\n").filter((l) => l.startsWith(`| ${key} |`));
  assert.equal(hits.length, 1, `expected exactly one row "${key}", found ${hits.length}`);
  return hits[0];
}

test("FR-1: ordered route table, first match wins", () => {
  const routes = ref("## Routes");
  has(row(routes, 1), "names a route", "heavier", "name the failed criterion");
  has(row(routes, 2), "*Triviality Gate*", "`/akili-quick <name>`");
  has(row(routes, 3), "LITE gate", "with no proposal", "*Bug Track*");
  has(row(routes, 4), "Standard flow", "`/akili-specify`");
  has(routes, "entry point, not a named route", "does not rule LITE out", "Bug Mode");
  const preamble = read(REFERENCE).split("\n## Routes\n")[0];
  has(preamble, "first match wins", "not the **LITE architecture tier**");
});

test("FR-1: a criterion the user waives", () => {
  has(
    ref("## Routes"),
    "`waived by the user`, with the date",
    "no longer triggers escalation",
    "only the two reports and the verdict of the LITE close are skipped",
    "`/akili-test` and `/akili-validate` are owed",
    "never lifts the cap of two tasks"
  );
  has(ref("## LITE gate"), "Only the user can waive a criterion");
  has(row(ref("### Documents and approval"), "Marker"), "the user waived it");
  has(ref("### Close"), "Unless a criterion is waived");
  has(ref("## Escalation"), "criterion that is not waived fails", "that is not waived stops holding");
});

const CRITERIA = {
  L1: ["300 authored lines", "800", "Step 2.4"],
  L2: ["One package or app", "two at most"],
  L3: ["No runtime dependency"],
  L4: ["sign-in, permissions, secrets, payments or personal data"],
  L5: ["API, event, schema or exported symbol", "serving only itself is not shared"],
  L6: ["migrated, rewritten or deleted"],
  L7: ["`Deployed Surface: no`", "`AI Agent: no`", "`Deliverable: software`"],
  L8: ["what the user will observe", "no architecture decision is open"],
};

for (const [id, needles] of Object.entries(CRITERIA)) {
  test(`FR-2: criterion ${id}`, () => has(row(ref("## LITE gate"), id), ...needles));
}

test("FR-2: the gate passes on held or waived criteria", () => {
  has(ref("## LITE gate"), "The gate passes when every criterion holds or is waived by the user.", "mean this everywhere");
});

test("FR-1: the baseline and last re-run still apply under a waiver", () => {
  has(
    ref("### Close"),
    "On a spec with a waived criterion (*Routes*), *Baseline* and *Last re-run* still apply. Only the two reports and the verdict are skipped; baseline failures are recorded in `execution.md`.",
    "or in `execution.md` under a waiver",
    "when no criterion is waived"
  );
});

test("FR-6: a third task escalates, waiver or not", () => {
  const rows = ref("## Escalation").split("\n").filter((l) => l.includes("a third task is needed, waiver or not |"));
  assert.equal(rows.length, 2, "expected the specify and execute rows");
  has(rows[0], "In `/akili-specify`", "Drop the `Profile` row");
  has(rows[1], "In `/akili-execute`", "Pivot Protocol");
});

test("FR-2: every criterion holds, local apps, unclear criterion, judgment limits", () => {
  has(
    ref("## LITE gate"),
    "every criterion holds",
    "judgment values",
    "`Deployed Surface: no — local only, no deployment requested`",
    "records `yes`",
    "ask one question",
    "does not stop to ask"
  );
});

test("FR-3: documents and approval", () => {
  const sec = ref("### Documents and approval");
  has(row(sec, "Marker"), "`Profile: LITE`", "`LITE gate` row");
  has(row(sec, "Approval Mode"), "explicit mandate, quoted", "`gated`");
  has(row(sec, "Format"), "`docs/specs/general-setup/`");
  has(row(sec, "Files"), "one pass", "no `proposal.md`");
  has(row(sec, "`requirements.md`"), "scenario each", "edge sweep");
  has(row(sec, "`design.md`"), "budget", "Premise Ledger");
  has(row(sec, "`tasks.md`"), "two at most", "Step 3.2");
  has(row(sec, "Approval"), "One gate", "`auto-approved (pre-approved mode)`");
  has(row(sec, "Not run"), "Judgment-day", "mockup offer", "reversion challenge");
  has(row(sec, "Review field"), "Never `skip-eligible`");
  has(
    sec,
    "`n/a — <reason>`",
    "second tab",
    "double-clicked",
    "restart or reload",
    "largest input",
    "failed write or request",
    "Untrusted text",
    "`/akili-constitution` is not required",
    "no `Profile: LITE` row"
  );
});

test("FR-4: execution keeps independence", () => {
  has(
    ref("### Execution"),
    "one Reviewer on a different model",
    "evidence re-run",
    "3-attempt ceiling",
    "every hard stop",
    "Parallel lens reviewers are not used",
    "`REVIEW_WAIVED`",
    "Never close a task with `REVIEW_SKIPPED`",
    "never let the Leader write the code",
    "scenario with neither is a `FAIL`",
    "no pause between them",
    "`akili/templates/`",
    "do not create `.agents/`",
    "`/akili-constitution`",
    "`/akili-test` does the same",
    "every finalize",
    "These two rules hold for every spec with a `Profile` row, whatever its value",
    "*Baseline* rule under *Close*"
  );
});

test("FR-5: close, reports and verdict", () => {
  const sec = ref("### Close");
  has(sec, "before the first Implementer spawn", "whole test suite", "`MISMATCH`", "A new failure is");
  has(row(sec, "`test-report.md`"), "one row per scenario");
  has(row(sec, "`validation-report.md`"), "Reviewer's model", "advisories", "checks not run", "archive readiness");
  has(row(sec, 1), "no evidence", "inconclusive", "`FAIL`, not archive-ready");
  has(row(sec, 2), "`REVIEW_WAIVED`", "baseline failure", "`WARN`");
  has(row(sec, 3), "`PASS`");
  has(
    sec,
    "never by the Implementer alone",
    "`Design route:`",
    "`/akili-archive`",
    "goes back to `[~]`",
    "the run stops for the user",
    "the task does not reach `[x]`, and no report claims `PASS`",
    "are not owed",
    "are the fallback"
  );
});

test("FR-6: escalation out of LITE", () => {
  const sec = ref("## Escalation");
  has(row(sec, "In `/akili-quick`"), "Name LITE", "`/akili-propose`");
  has(row(sec, "In `/akili-specify`, before approval"), "third task", "Drop the `Profile` row", "which criterion failed");
  const pivot = sec.split("\n").filter((l) => l.includes("stops holding"));
  assert.equal(pivot.length, 1, "expected exactly one Pivot row");
  has(
    pivot[0],
    "A criterion L2 to L8",
    "Pivot Protocol",
    "also under `pre-approved`",
    "`Profile: Standard (escalated from LITE, <date>, <criterion>)`",
    "`/akili-test` and `/akili-validate` are owed"
  );
  has(sec, "*Budget Tripwire*");
  has(sec, "never lower it to LITE", "the user asks and the gate passes");
});

test("FR-7: older specs are unchanged", () => {
  has(
    ref("## Compatibility"),
    "absent `Profile` row",
    "any value other than `LITE`",
    "cannot be read, say so and use the Standard flow",
    "A spec with no `Profile` row and no `.agents/` stops the command"
  );
});

test("routing: the skill's read table names the reference", () => {
  const hits = read(path.join(SKILL_DIR, "SKILL.md"))
    .split("\n")
    .filter((l) => l.includes("`references/size-routing.md`"));
  assert.equal(hits.length, 1);
  has(hits[0], "without activating this skill");
});

test("FR-2 L7: the pre-deploy `no` rule names local-only apps", () => {
  const hits = read(path.join(SKILL_DIR, "references", "pre-deploy-gate.md"))
    .split("\n")
    .filter((l) => l.startsWith("- **`no — <reason>` rule:**"));
  assert.equal(hits.length, 1);
  has(hits[0], "runs on the developer's machine when the request asks for no deployment");
});

const command = (name) => read(path.join(ROOT, ".claude", "commands", `${name}.md`));
const POINTER = "`software-architect/references/size-routing.md`";

test("FR-6: /akili-quick escalation names the route from the table", () => {
  const sec = section(command("akili-quick"), "### Automatic Escalation");
  has(sec, POINTER, "without activating the skill", "when the LITE gate passes, else `/akili-propose <change-name>`");
  has(sec, "If it cannot be read, say so and name `/akili-propose <change-name>`");
  const bug = sec.split("\n").filter((l) => l.startsWith("- A **bug**"));
  assert.equal(bug.length, 1);
  has(bug[0], "Bug Mode", "regression test", "LITE only when the route table's LITE gate passes, else the Standard flow");
  assert.ok(!/\(Lite\)|\*\*Lite\*\* depth/.test(sec), "escalation sends work to Lite without the table");
});

test("FR-1: /akili-propose Step 1 routes by size", () => {
  const sec = section(command("akili-propose"), "### Step 1: Classify Request Type & Route");
  has(sec, "**Route by size:**", "`references/size-routing.md` by path, without activating the skill", "first matching row");
  has(row(sec, "LITE route, not a bug"), "Write no proposal", "`/akili-specify <spec-path>` (LITE)", "`pre-approved`", "continue into it");
  has(row(sec, "Bug"), "diagnose it first", "*Bug Track*");
  has(row(sec, "The user names a heavier route"), "Use it", "`Route` row of Document Control", "the user's words");
  has(row(sec, "**Feature / Change**"), "Route by size (below); the proposal flow applies unless the route is LITE");
  const control = section(command("akili-propose"), "### Step 2: Write `proposal.md`")
    .split("\n")
    .filter((l) => l.startsWith("1. Document Control"));
  assert.equal(control.length, 1);
  has(control[0], "`Route`, only when the user chose a route heavier than the table gives");
  has(row(sec, "`size-routing.md` cannot be read"), "Say so", "Standard flow");
});

test("FR-1: /akili-propose sends bug size to the route table", () => {
  const text = command("akili-propose");
  const bullet = text.split("\n").filter((l) => l.startsWith("- Recommend a **fix strategy**"));
  assert.equal(bullet.length, 1);
  for (const sec of [bullet[0], section(text, "### Fix Strategy")]) {
    has(sec, "Bug Mode", "regression test", "LITE only when the LITE gate of the route table", "else the Standard flow");
  }
  const next = section(text, "### Next Step");
  has(next, "LITE or Standard as the route table", "LITE only when the route table's LITE gate passes, else the Standard flow");
  assert.ok(!text.includes("`/akili-specify` (Lite)"), "work sent to Lite without the route table");
});
