"use strict";

// @akili-spec changes/quick-routing-and-lite-profile — LITE for live software.
// Expected values come from requirements.md FR-2 (2d to 2h), FR-5 and FR-8
// (8a to 8h).
//
// Falsifier hook: SIZE_ROUTING_TEST_ROOT points the tests at a scratch copy of
// the repo files. Unset, the tests read this checkout.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.SIZE_ROUTING_TEST_ROOT || path.join(__dirname, "..");

function read(...parts) {
  return fs.readFileSync(path.join(ROOT, ".claude", ...parts), "utf8").replace(/\r\n/g, "\n");
}

// Lines from a heading up to the next heading of the same or higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const level = heading.match(/^#+/)[0].length;
  const start = lines.findIndex((l) => l.trim() === heading);
  assert.ok(start >= 0, `expected heading "${heading}"`);
  let end = lines.findIndex((l, i) => i > start && /^#+\s/.test(l) && l.match(/^#+/)[0].length <= level);
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end).join("\n");
}

// The one line of `sec` that begins with \`start\`.
function line(sec, start) {
  const hits = sec.split("\n").filter((l) => l.startsWith(start));
  assert.equal(hits.length, 1, `expected exactly one line starting ${JSON.stringify(start)}, found ${hits.length}`);
  return hits[0];
}

const reference = () => read("skills", "software-architect", "references", "size-routing.md");
const gateFile = () => read("skills", "software-architect", "references", "pre-deploy-gate.md");
const inRef = (heading, start) => () => (start ? line(section(reference(), heading), start) : section(reference(), heading));
const command = (name, heading, start) => () => {
  const sec = section(read("commands", `akili-${name}.md`), heading);
  return start ? line(sec, start) : sec;
};
const live = (start) => inRef("### Live software", start);
const step = (name) => live(`| ${name} |`);
const gate = (start) => inRef("## LITE gate", start);
const close = (start) => inRef("### Close", start);
const execution = (start) => inRef("### Execution", start);

// Each entry: the file, a reader of the section or line, and the phrases it must hold.
const REF = "skills/software-architect/references/size-routing.md";
const GATE = "skills/software-architect/references/pre-deploy-gate.md";
const SPECIFY = "commands/akili-specify.md";
const EXECUTE = "commands/akili-execute.md";
const local = gate("- **L7, what shows that an app is local:**");
const unclear = gate("- **Unclear deployment under `pre-approved`:**");
const item = (n) => command("specify", "### Deployed Surface Mode", `${n}. **`);
const liteRow = command("execute", "### LITE Profile", "- **`LITE`:**");

const TABLE = [
  ["2d", REF, unclear, ["neither the request nor the repository shows", "record `Deployed Surface: yes`", "`LITE gate` row", "requirements gate row", "do not ask", "An assumed `yes` does not show that the software is already live", "L7 fails and the Standard flow runs", "with or without a proposal", "A `gated` run still asks one question"]],
  ["2d specify", SPECIFY, item(1), ["with no proposal the request and the repository do", "ask one question and do not guess", "with or without a proposal, do not ask", "record `yes` and log the assumption", "`LITE gate` row", "requirements gate row"]],
  ["2e-2h local", REF, local, ["the request says the app runs only on the user's machine", "the request creates a new app and binds it to the local host", "an earlier spec of that app recorded `no — local only`", "nothing in the request or the repository shows a deployment", "deploy configuration", "a deploy pipeline", "a public hostname", "a deployed environment named in `docs/infrastructure.md`", "that file existing shows nothing by itself", "A localhost bind found in the code of an existing app proves nothing", "When something shows a deployment, record `yes`.", "With neither, the deployment is unclear.", "\"work only in this repository\" or \"do not push\", says nothing about where the software runs"]],
  ["no-check pointer", REF, gate("- **L7, checking a `no`:**"), ["the last Reviewer of every LITE spec checks it (*Execution*)"]],
  ["no-check rule", REF, execution("- In every LITE spec"), ["whether or not the pre-deploy gate applies", "the last Reviewer's brief asks it to check a `Deployed Surface: no`", "*Classify rule*", "against the diff of the whole spec, which the Leader puts in that brief", "When that last review is waived, the Leader makes the check under *Waived last review of a `no`* (*Close*)", "A `no` the change contradicts is a `FAIL` issue either way, and L7 no longer holds"]],
  ["no-check execute", EXECUTE, liteRow, ["The last Reviewer checks a `Deployed Surface: no` against the diff of the whole spec", "When that review is waived, check the `no` yourself before the verdict", "A wrong or unproved `no` is a hard `FAIL`, never a `WARN`, and the spec does not close"]],
  ["8a gate", REF, gate("| L7 |"), ["already live and the change opens no new exposure"]],
  ["8a scope", REF, live(), ["is LITE when L1 to L8 hold", "`pre-deploy-gate.md` is the only home of the 15 controls", "whenever that gate applies", "not only when the row says `yes`"]],
  ["8a fix", REF, live("| A fix or new logic inside"), ["| Holds |"]],
  ["8a field", REF, live("| An optional field"), ["L5 holds"]],
  ["8a view", REF, live("| A page or view"), ["| Holds |"]],
  ["8a checks", REF, step("Checks"), ["Before every Reviewer spawn of the last task", "on that attempt's final code", "someone who did not write the code", "a Verifier when the Leader wrote any of it", "locally or in a non-production environment", "records in `execution.md`", "one row or group per control", "all 15 IDs", "never deploy, probe production or a third party, or send load"]],
  ["8a review", REF, step("Review"), ["gets those rows", "the mechanisms in `design.md`", "diff of the whole spec", "judges every control", "a missing row", "a `PENDING` or `N/A` that breaks a rule is a `FAIL` issue"]],
  ["8a execute", EXECUTE, liteRow, ["judges the gate checks when the pre-deploy gate applies"]],
  ["sections", EXECUTE, command("execute", "### LITE Profile"), ["the L7 bullets of *LITE gate*", "*Live software*, *Escalation* and *Compatibility*"]],
  ["execution bullet", REF, execution(), ["*Live software* adds checks before the last task's review, and that Reviewer also judges the controls"]],
  ["specify step", REF, step("Specify"), ["items 2 to 6", "the single approval makes their checks", "Controls may be grouped", "reused only as `pre-deploy-gate.md` allows"]],
  ["8b", REF, live(), ["a new entry point (route, method, webhook, hostname)", "a new source of untrusted input", "authentication, CORS, security headers, throttling, alerts, or the deploy pipeline or its target", "A route is one the server answers"]],
  ["8b route", REF, live("| A new server route"), ["| Fails |"]],
  ["8b worker", REF, live("| A worker that reads"), ["| Fails |"]],
  ["8c", REF, live(), ["**New exposure** fails L7: a first deployment"]],
  ["8d row", REF, close("| 2 |"), ["pre-deploy gate is WARN", "`WARN`"]],
  ["8d verdict", REF, step("Verdict"), ["Gate FAIL or BLOCKED joins row 1", "gate WARN joins row 2"]],
  ["8d close", REF, step("Close"), ["*Pre-Deploy Gate*", "gate verdict, the row that decided it", "`CLEARED` or `NOT CLEARED for production traffic`"]],
  ["8d reports", REF, close(), ["both files also carry what the *Close* row of *Live software* lists"]],
  ["8e", REF, close("| 1 |"), ["pre-deploy gate is FAIL or BLOCKED", "`FAIL`, not archive-ready"]],
  ["8f release", REF, step("Release"), ["release step after the close, never a task", "waits for `CLEARED`", "With a waived criterion or a waived last review, it follows `/akili-validate`, not the LITE close", "Neither pre-approval nor a LITE waiver changes this", "`/akili-validate` runs again"]],
  ["8f specify", "skills/software-architect/references/specify-modes.md", () => line(section(read("skills", "software-architect", "references", "specify-modes.md"), "## Deployed Surface Mode"), "4. **"), ["after the LITE close of `/akili-execute` unless waived"]],
  ["8f traffic", GATE, () => line(section(gateFile(), "## Traffic"), "- **Release step:**"), ["after the LITE close of `/akili-execute` unless waived", "`size-routing.md`"]],
  ["8f verdict", GATE, () => section(gateFile(), "## Verdict"), ["or the LITE close of `/akili-execute` (*Live software* in `size-routing.md`), takes the rows"]],
  ["8g", REF, live(), ["checks before approval that a mechanism exists for each applicable control", "A missing one fails L7", "so the Standard flow adds it", "is a Pivot, and uses no rework attempt"]],
  ["8g row", REF, live("| A control mechanism"), ["| Fails |"]],
  ["8g specify", SPECIFY, command("specify", "### LITE Profile"), ["apply *Live software* too, with its mechanism check before approval"]],
  ["8h", REF, step("Waived review"), ["`REVIEW_WAIVED`", "wins over the `WARN`", "the verdict is `FAIL`, the tasks stay `[x]`", "`/akili-test`, then `/akili-validate`, are owed", "A wrong `no` follows *Way out of a wrong one* (*Close*) instead"]],
  ["8h on FAIL", REF, close("- On `FAIL`"), ["waived last review of a live change is the exception", "its tasks stay `[x]`", "except with a wrong `no` (*Way out of a wrong one*)"]],
  ["8h not owed", REF, close("- Unless a criterion is waived"), ["or the last review of a live change was waived"]],
  ["waiver", REF, live(), ["the close writes no reports, so `/akili-test` and `/akili-validate` own the gate, in full"]],
  ["waiver close", REF, close(), ["The pre-deploy gate then belongs to `/akili-test` and `/akili-validate`"]],
  ["waiver routes", REF, inRef("## Routes"), ["never drops the pre-deploy gate"]],
  ["5c verdict", REF, close("| 1 |"), ["or the last review was waived and a `Deployed Surface: no` is wrong or unproved (below) | `FAIL`"]],
  ["5c check", REF, close("**Waived last review of a `no`.**"), ["closed with `REVIEW_WAIVED`", "before the verdict", "*Classify rule*", "the signs of a deployment", "the diff of the whole spec", "`execution.md` records what was read for each sign"]],
  ["5c wrong", REF, close("- **Wrong:**"), ["is a hard `FAIL`, never a `WARN`", "whoever finds it and whenever: the Leader, `/akili-validate` or `/akili-archive`", "A `WARN` already written becomes `FAIL`"]],
  ["5c unproved", REF, close("- **Unproved:**"), ["missing or settles nothing counts as wrong"]],
  ["5c nothing lifts it", REF, close("- **Nothing lifts it:**"), ["not the review waiver, a waived criterion, pre-approval, or a user who accepts the finding", "the `FAIL` goes in `execution.md` and the run stops"]],
  ["5c way out", REF, close("- **Way out of a wrong one:**"), ["goes back to `[~]`, also when the software is live", "Pivot Protocol corrects the row to `yes`", "`/akili-test`, then `/akili-validate`, are then owed, also when L7 was waived"]],
  ["5c validate", "commands/akili-validate.md", () => line(read("commands", "akili-validate.md"), "   - **Deployed Surface row:**"), ["FAIL instead of WARN", "`REVIEW_WAIVED`, read *Close*", "the L7 bullets of *LITE gate*", "always classify the change yourself", "a wrong or unproved `no` makes the spec FAIL", "accepting the finding does not lift it"]],
  ["5c archive", "commands/akili-archive.md", command("archive", "### Step 1: Check Archive Readiness", "- when a `Profile: LITE` spec records"), ["`REVIEW_WAIVED`, read *Close*", "the L7 bullets of *LITE gate*", "classify the change yourself before anything is moved", "is a FAIL that blocks the archive, even where `validation-report.md` says WARN", "No accepted finding or accepted risk opens it"]],
  ["2c AI agent", REF, gate("- **Unclear AI agent:**"), ["stop and ask one question in every mode, `pre-approved` included", "Never assume a value"]],
  ["2c AI agent exception", REF, gate("- **Unclear criterion:**"), ["The next bullet is the exception"]],
  ["2c AI agent specify", SPECIFY, command("specify", "### AI Agent Mode", "1. **"), ["ask one question and do not guess", "This stop holds in every mode, `pre-approved` included: wait for the answer"]],
  ["reader rows, close", REF, () => line(reference(), "| `/akili-validate`, `/akili-archive` |"), ["was waived and it records `Deployed Surface: no`: the gate's L7 bullets and close"]],
  ["reader rows", REF, () => line(reference(), "| `/akili-specify` |"), ["live software"]],
];

for (const [name, , text, phrases] of TABLE) {
  test(`live software: ${name}`, () => {
    for (const phrase of phrases) assert.ok(text().includes(phrase), `expected text ${JSON.stringify(phrase)}`);
  });
}

test("NFR-3: the 15 controls and the verdict table are unchanged", () => {
  const rows = gateFile().split("\n").filter((l) => /^\| (G\d\.\d|[1-4]) \|/.test(l));
  assert.equal(rows.length, 19);
  assert.equal(
    crypto.createHash("sha256").update(rows.join("\n")).digest("hex"),
    "7b353592cd59d53dd98c1092ee07f27382f10ceda1737f392868d89aa4ac5250"
  );
});
