"use strict";

// @akili-spec changes/quick-routing-and-lite-profile — contract gaps the three
// author suites leave open: each clause below could be deleted or inverted with
// size-routing*.test.js still green. Expected values are inlined from the
// spec's requirements.md FR-1 to FR-7 and NFR-1, NFR-2, NFR-4 at bbfc9eb.
//
// Falsifier hook: SIZE_ROUTING_TEST_ROOT points the tests at a scratch copy of
// the repo files. Unset, the tests read this checkout.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.SIZE_ROUTING_TEST_ROOT || path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");
const REFERENCE = ".claude/skills/software-architect/references/size-routing.md";

// Lines from a heading up to the next heading of the same or higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const level = heading.match(/^#+/)[0].length;
  const start = lines.findIndex((l) => l.trim() === heading);
  assert.ok(start >= 0, `expected heading "${heading}"`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^#+\s/.test(l) && l.match(/^#+/)[0].length <= level);
  return (end < 0 ? rest : rest.slice(0, end)).join("\n");
}

const ref = (heading) => section(read(REFERENCE), heading);

// The single line of `text` that contains `marker`.
function line(text, marker) {
  const hits = text.split("\n").filter((l) => l.includes(marker));
  assert.equal(hits.length, 1, `expected exactly one line with ${JSON.stringify(marker)}, found ${hits.length}`);
  return hits[0];
}

function has(text, ...needles) {
  for (const needle of needles) {
    assert.ok(text.includes(needle), `expected text ${JSON.stringify(needle)}`);
  }
}

// --- FR-1 -------------------------------------------------------------------

test("FR-1: the route rows stand in the order 1, 2, 3, 4", () => {
  const orders = ref("## Routes").split("\n").map((l) => l.match(/^\| (\d+) \|/)).filter(Boolean).map((m) => m[1]);
  assert.deepEqual(orders, ["1", "2", "3", "4"]);
});

test("FR-1 / 1d: a heavier named route is used without argument; a lighter failing one stops for the user", () => {
  has(
    line(ref("## Routes"), "| 1 |"),
    "A heavier route than the table gives is used as asked, without argument.",
    "A lighter one whose gate fails is a stop: name the failed criterion and let the user decide"
  );
});

test("FR-1: a typed /akili-specify continues there in the Standard flow", () => {
  has(line(ref("## Routes"), "| 4 |"), "from `/akili-propose`", "already typed `/akili-specify`, continue there in the Standard flow");
});

test("FR-1: entry points apply the table, and an existing proposal is the approved intent", () => {
  const routes = ref("## Routes");
  has(line(routes, "is an entry point, not a named route"), "each applies this table.");
  has(
    line(routes, "does not rule LITE out"),
    "When the gate passes, it is the approved intent and LITE is used, unless it records that the user chose a heavier route."
  );
});

test("FR-1 / 1e: a logic bug is LITE only through the gate, over any older size rule", () => {
  has(
    line(ref("## Routes"), "the size of bugs"),
    "over any other size rule",
    "LITE only when the LITE gate passes, else it takes the Standard flow in Bug Mode."
  );
  has(line(read(".claude/commands/akili-propose.md"), "| Bug | Always diagnose it first"), "whatever its size");
});

test("FR-1 / 1c: a short sign-in change is not LITE", () => {
  has(ref("## LITE gate"), "A short change that fails a criterion (sign-in, for one) is not LITE unless the user waives it.");
});

test("FR-1: /akili-propose continues into specify only under a pre-approved mandate for the cycle", () => {
  has(
    line(read(".claude/commands/akili-propose.md"), "| LITE route, not a bug |"),
    "End by naming `/akili-specify <spec-path>` (LITE). Under a `pre-approved` mandate that covers the cycle, continue into it"
  );
});

// --- FR-2 -------------------------------------------------------------------

test("FR-2 / 2a: LITE is used without the user asking", () => {
  has(ref("## LITE gate"), "Use LITE then without waiting for the user to ask.");
});

test("FR-2: L1, L4, L5 and L6 keep their limits and their negations", () => {
  const gate = ref("## LITE gate");
  has(
    line(gate, "| L1 |"),
    "About 300 authored lines or fewer changed in existing code",
    "about 800 or fewer for a new standalone app or tool",
    "tests and prose are not counted"
  );
  has(line(gate, "| L4 |"), "| No sign-in, permissions, secrets, payments or personal data |");
  has(line(gate, "| L5 |"), "| No API, event, schema or exported symbol that code outside the change uses is altered.");
  has(line(gate, "| L6 |"), "| No stored data that already exists is migrated, rewritten or deleted |");
});

test("FR-2 / 2c: an unclear criterion fails, and pre-approved does not stop to ask", () => {
  has(
    line(ref("## LITE gate"), "**Unclear criterion:**"),
    "ask one question. If it stays unclear, the criterion fails.",
    "Under `pre-approved`, when the brief does not settle it, the criterion fails and the run does not stop to ask."
  );
});

test("FR-2 L7: only an app on the developer's machine is local, and deploying it is a separate spec", () => {
  has(
    line(ref("## LITE gate"), "**L7, local apps:**"),
    "an app that only runs on the developer's machine, when the request asks for no deployment",
    "Deploying it later is a separate spec that records `yes`."
  );
});

// --- FR-3 -------------------------------------------------------------------

test("FR-3: the marker, the approval default and the files", () => {
  const docs = ref("### Documents and approval");
  has(line(docs, "| Marker |"), "Document Control, beside `Type`", "says how each criterion is met");
  has(
    line(docs, "| Approval Mode |"),
    "`pre-approved` only on the user's explicit mandate, quoted, else `gated`",
    "Later commands read it there"
  );
  has(line(docs, "| Files |"), "a bug has one from its diagnosis, and an existing one stays");
});

test("FR-3 / 3a: the one gate makes the checks of the three, and a bug keeps its diagnosis approval", () => {
  has(
    line(ref("### Documents and approval"), "| Approval |"),
    "One gate over the three files replaces the three phase gates, and makes their checks.",
    "A bug also keeps the diagnosis approval of `/akili-propose` before it"
  );
});

test("FR-3 / 3b: what does not run, the recorded skip, and the challenge that still applies", () => {
  has(
    line(ref("### Documents and approval"), "| Not run |"),
    "Judgment-day, scouts and design agents, and the mockup offer.",
    "Record the judgment-day skip in `design.md`.",
    "The Step 2.3 reversion challenge still applies as written"
  );
});

test("FR-3 / 3c, 3d: every edge row is answered, missing baseline docs do not stop, a failed gate means Standard", () => {
  const docs = ref("### Documents and approval");
  has(line(docs, "**Edge sweep.**"), "turns each row into a scenario or records `n/a — <reason>`");
  has(line(docs, "without baseline docs"), "does not stop a LITE spec");
  has(line(docs, "A Lite-depth spec that fails"), "keeps short documents and the Standard flow");
});

// --- FR-4 -------------------------------------------------------------------

test("FR-4: who runs per attempt, and the non-author re-run", () => {
  const exec = ref("### Execution");
  has(
    exec,
    "keeps one Implementer and one Reviewer on a different model per attempt, the non-author evidence re-run",
    "One Reviewer runs per attempt, with the lens checklist. Parallel lens reviewers are not used at any effort."
  );
});

test("FR-4: with no registry the Reviewer still differs from the Implementer, else the ladder", () => {
  has(
    line(ref("### Execution"), "no model registry or wrapper"),
    "takes any model the host offers that differs from the Implementer's",
    "When there is none, the existing Reviewer ladder applies, up to the `REVIEW_WAIVED` stop."
  );
});

test("FR-4 / 4c: the brief asks for proof of each scenario; no pause in any mode", () => {
  const exec = ref("### Execution");
  has(line(exec, "The Reviewer's brief"), "the test, or the recorded manual check, that proves each scenario.");
  has(line(exec, "With two tasks"), "no pause between them in any mode");
});

test("FR-4 / 4a: the persona fallback survives an escalation and stops when nothing is installed", () => {
  const exec = ref("### Execution");
  has(exec, "whatever its value, so also after an escalation:");
  has(line(exec, "**Missing `.agents/`:**"), "When neither exists, stop and name `/akili-constitution`.");
});

// --- FR-5 -------------------------------------------------------------------

test("FR-5: baseline and last re-run cover suite, build, type-check and lint", () => {
  const close = ref("### Close");
  has(line(close, "**Baseline.**"), "a test suite, build, type-check or lint commands");
  has(
    line(close, "**Last re-run.**"),
    "whole test suite and its build, type-check and lint commands where they exist",
    "A failure already in the baseline is not a `MISMATCH`: list it in `validation-report.md`"
  );
});

test("FR-5 / 5a: both reports in the same run, with no question", () => {
  const close = ref("### Close");
  has(close, "writes both files in the same run, without asking the user:");
  has(line(close, "| `validation-report.md` |"), "the Reviewer's model and its final verdict");
});

test("FR-5: the verdict rows, first match, in order", () => {
  const close = ref("### Close");
  has(close, "The verdict takes the first row that matches:");
  const rows = close.split("\n").filter((l) => /^\| \d \|/.test(l));
  assert.deepEqual(rows, [
    "| 1 | A scenario has no evidence, or its test or check failed or was inconclusive; or the pre-deploy gate is FAIL or BLOCKED (*Live software*); or the last review was waived and a `Deployed Surface: no` is wrong or unproved (below) | `FAIL`, not archive-ready |",
    "| 2 | Any task closed with a `REVIEW_WAIVED` record, a baseline failure remains, or the pre-deploy gate is WARN (*Live software*) | `WARN` |",
    "| 3 | Otherwise | `PASS` |",
  ]);
});

test("FR-5: a manual check is not the Implementer's alone and is recorded; the UI review is listed as not run", () => {
  const close = ref("### Close");
  has(
    line(close, "A manual check is performed"),
    "performed by the Leader or the user, never by the Implementer alone, and `execution.md` records who did it and what was seen"
  );
  has(line(close, "`Design route:`"), "The report lists the `/akili-validate` design review as not run.");
});

test("FR-5: what follows each verdict, and the fallback", () => {
  const close = ref("### Close");
  has(close, "On `PASS` or `WARN` the next command is `/akili-archive`, whenever the user wants it.");
  has(line(close, "On `FAIL` the task"), "the run stops for the user, with the failing scenarios named");
  has(line(close, "are not owed"), "the user may still run either, and it then runs in full");
  has(close, "If the run ends before the reports exist, `/akili-test` and `/akili-validate` are the fallback.");
});

// --- FR-6 -------------------------------------------------------------------

test("FR-6 / 6b: quick stops, in the reference and in the command", () => {
  has(line(ref("## Escalation"), "| In `/akili-quick` |"), "| Stop. Name LITE when the LITE gate passes, else `/akili-propose` |");
  has(section(read(".claude/commands/akili-quick.md"), "### Automatic Escalation"), "fails **any** gate criterion, do **not** fast-track it. Stop");
});

test("FR-6 / 6a: three gates after specify, user approval in execute, size left to the tripwire", () => {
  const esc = ref("## Escalation");
  has(line(esc, "| In `/akili-specify`, before approval |"), "continue in the Standard flow, with its three gates.");
  has(line(esc, "stops holding"), "Pivot Protocol, also under `pre-approved`. After the user approves, the row becomes");
  has(line(esc, "| Size grows |"), "| The *Budget Tripwire* decides, not the L1 number |");
  has(esc, "A spec has started in the Standard flow once `requirements.md` exists without `Profile: LITE`.");
});

// --- FR-7 -------------------------------------------------------------------

test("FR-7 / 7a: a non-LITE spec runs the Standard flow, and only two rules read its Profile value", () => {
  has(
    line(ref("## Compatibility"), "absent `Profile` row"),
    "means the Standard flow.",
    "The only rules that still apply to a non-`LITE` value are the two under *Execution*"
  );
});

// --- NFR --------------------------------------------------------------------

const GUIDES = [
  "AGENTS.md",
  "README.md",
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

// /akili-test names the profile only by its `Profile` row.
const liteLines = (file) => read(file).split("\n").filter((l) => /\bLITE\b|`Profile`/.test(l));

test("NFR-1: the reference claims the single home, and no command or guide restates a limit", () => {
  has(read(REFERENCE).split("\n## ")[0], "This file is the only home of the route order, the criteria and the limits.");
  const commands = ["quick", "propose", "specify", "execute", "test"].map((n) => `.claude/commands/akili-${n}.md`);
  for (const file of [...commands, ...GUIDES]) {
    const lines = liteLines(file);
    assert.ok(lines.length > 0, `${file} does not name the profile`);
    for (const l of lines) {
      assert.doesNotMatch(l, /\b(300|800)\b|\btwo( tasks)? at most\b|\bat most two\b/i, file);
    }
    assert.doesNotMatch(read(file), /^\| L[1-8] \|/m, `${file} copies the criteria table`);
  }
});

test("NFR-2: while the rerun is open, no guide or CHANGELOG line claims a measured LITE gain", () => {
  const entry = read("CHANGELOG.md").split(/^(?=## \[)/m).find((s) => s.includes("107.3 min"));
  assert.ok(entry, "no CHANGELOG section states the 107.3 min baseline");
  if (!entry.includes("[TBD % after post-fix benchmark rerun]")) return; // measured: the ban ends
  has(entry, "Nothing has been measured for LITE yet.");
  for (const file of GUIDES) {
    for (const l of liteLines(file)) assert.doesNotMatch(l, /\d\s?%|\bfaster\b/i, file);
  }
});
