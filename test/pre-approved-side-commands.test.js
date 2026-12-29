// @akili-spec changes/trim-loop-context
"use strict";

// FR-5: `pre-approved` in /akili-test, /akili-resume and /akili-audit. Each
// test reads only the section that owns the rule and compares its sentences
// whole, so a cut, moved or inverted sentence fails.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/trim-loop-context";
const command = (name) => fs.readFileSync(path.join(ROOT, ".claude", "commands", `${name}.md`), "utf8").replace(/\r\n/g, "\n");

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
// The one line of a text that starts with `opener` (indentation ignored).
function line(text, opener) {
  const found = text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith(opener));
  assert.equal(found.length, 1, `expected one line starting: ${opener}`);
  return found[0];
}
const hasAll = (text, needles) => needles.forEach((n) => assert.ok(text.includes(n), `missing: ${n}`));
// `rule` is one whole line of `text` and stands before the line opening with `next`.
function ruleBefore(text, rule, next) {
  assert.equal(line(text, rule.slice(0, 40)), rule);
  assert.ok(text.indexOf(rule) < text.indexOf(next) && text.includes(next), `the rule must stand before: ${next}`);
}

const TEST_RULE = [
  "**Under `pre-approved`** (the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal), ask no closing question.",
  "Record failures and gaps in the report as they are, and offer no fix: a failure that the Testers could not settle goes to `/akili-validate`.",
  "Commit the tests and the report locally with the `[SPEC:<spec-path>]` prefix, only what this run changed, and never push.",
  "When a project rule or the user forbids commits on this branch, leave them uncommitted and say so.",
  "Then name the context reset (`/clear` in Claude Code) and `/akili-validate <spec-path>`.",
  "With an unavailable environment, try the documented start once, then the fallback route of the environment contract, then stop.",
  "These still stop: `PRODUCT_BUG`, a missing persona, an environment that does not start, no test infrastructure, no eval runner (when `AI Agent: yes`), no distinct Tester model, and the hard stops of `/akili-propose` Step 1.",
  "An engine that needs consent is not downloaded: record the suite as `Unevaluated`.",
].join(" ");
const RESUME_RULE =
  "When exactly one spec is active, its `Approval Mode` (the row of `proposal.md`, or of `requirements.md` when there is no proposal) is `pre-approved`, and it has no blocked task, open question, open FAIL or BLOCKED result or hard stop, and the state gives a single next command, end with the next command as a statement instead of a question. When the same request asked to go on, run it. In every other case, ask as shown.";
const AUDIT_RULE = [
  "**When the request is pre-approved** (the user said so for this run; an audit has no `Approval Mode` row), ask no optional question.",
  "Use CodeGraph when `.codegraph/` exists; otherwise go on without it, start no index, and record `unavailable` when the CLI is missing or `not initialized (pre-approved, not asked)` when only the index is.",
  "Download nothing: record what an engine or a tool would have covered as `Unevaluated` or `not run`, with the state.",
  "End with the recommended route of each finding, and start none of them.",
  "The audit still changes only its report.",
].join(" ");

const phase = (heading) => section(command("akili-test"), heading);
const report = () => phase("Phase 5: Report to User (Leader)");
const audit = (heading) => section(command("akili-audit"), heading);

test(`${SPEC} FR-5a: /akili-test under pre-approved records, commits locally, names the next command and keeps its stops`, () => {
  assert.equal(line(report(), "**Under `pre-approved`**"), TEST_RULE);
  assert.ok(line(report(), "Generate a short").endsWith("If failures exist, except under `pre-approved` (below), ask whether to fix failures, add missing tests, fix all, or keep only the report."));
});

test(`${SPEC} FR-5a: the environment, engine and Leader-fallback sentences of /akili-test do not ask under pre-approved`, () => {
  hasAll(line(phase("Phase 1: Plan Suites & Delegation (Leader)"), "- **Integration/E2E suites"), [
    "resolve it with the user (start it, or use the fallback route) before spawning suites, not mid-suite; under `pre-approved`, do not ask: try the documented start once, then the fallback route, then stop.",
  ]);
  hasAll(line(phase("UX Testing Guidance"), "| Engine `consent needed` |"), [
    "Ask once per session through the bridge's *Engine consent* before planning, or record the suite as `Unevaluated`. Under `pre-approved`, do not ask or download: record it as `Unevaluated` |",
  ]);
  hasAll(line(phase("Multi-Agent Harness"), "- The Leader writes no tests"), [
    "the user approves a Leader fallback (under `pre-approved`, never asked: the failure goes to `/akili-validate`, Phase 5).",
  ]);
});

test(`${SPEC} FR-5b: /akili-resume ends with a statement only for one clear pre-approved spec, and asks otherwise`, () => {
  const step2 = section(command("akili-resume"), "Step 2: Present Dashboard");
  ruleBefore(step2, RESUME_RULE, "If **multiple specs** are active");
  assert.ok(step2.indexOf("Ready to continue? Next eligible task:") < step2.indexOf(RESUME_RULE), "the rule follows the question it replaces");
  hasAll(section(command("akili-resume"), "Output"), [
    "The scan and the briefing create or modify no file: they output a screen summary only. A next command run under the `pre-approved` rule of Step 2 writes its own files.",
  ]);
});

test(`${SPEC} FR-5c: a pre-approved /akili-audit asks nothing optional, starts nothing and changes only its report`, () => {
  const step4 = audit("Step 4: Report to User");
  ruleBefore(step4, AUDIT_RULE, "Summarize the conformance score");
  assert.ok(line(step4, "Summarize the").endsWith("Unless the request is pre-approved (above), ask the user whether they would like to:"));
  hasAll(line(audit("Usage"), "With no argument"), ["In every mode, a pre-approved request follows *When the request is pre-approved* (Step 4)."]);
});

test(`${SPEC} FR-5c: the CodeGraph offer, the state list and the checklist carry the not-asked state`, () => {
  hasAll(line(audit("Step 1: Scan Active Codebase"), "**CodeGraph check"), [
    "**ask the user whether to run `codegraph init -i` before scanning**, except when the request is pre-approved (Step 4): do not ask, start no index.",
    "Record which of the five states applied (used / offered and declined / unavailable / not applicable / not initialized (pre-approved, not asked))",
  ]);
  hasAll(line(audit("Verification Checklist"), "- [ ] **The `Code Graph Used` field"), [
    "which of the five states applied** — used, offered and declined, unavailable, not applicable, or not initialized (pre-approved, not asked).",
  ]);
});

test(`${SPEC} FR-5d: no download and no push comes from pre-approved, and the hard stops stay`, () => {
  hasAll(line(report(), "**Under `pre-approved`**"), [
    "only what this run changed, and never push.",
    "and the hard stops of `/akili-propose` Step 1. An engine that needs consent is not downloaded: record the suite as `Unevaluated`.",
  ]);
  hasAll(line(audit("Design Evaluation Mode"), "| Engine `consent needed` |"), ["When the request is pre-approved, do not ask or download: `Unevaluated`, with the state |"]);
  hasAll(line(audit("Modern Web Mode"), "2. Not applicable"), ["When the request is pre-approved, `consent needed` is not asked: record `not run: consent needed`."]);
  hasAll(line(phase("Multi-Agent Harness"), "4. Otherwise **stop**"), ["it is never auto-passed under `pre-approved`"]);
});
