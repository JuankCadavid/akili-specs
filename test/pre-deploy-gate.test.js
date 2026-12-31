"use strict";

// @akili-spec changes/pre-deploy-security-gate — static contract tests for the
// pre-deploy gate: the reference software-architect/references/pre-deploy-gate.md,
// its routing row and the wiring in six commands. One assertion per THEN / AND /
// BUT / AND IT MUST clause of FR-1 to FR-8, plus NFR-1 and NFR-2.
//
// These are text contracts: the shipped artifacts ARE prose an agent follows,
// so each test asserts the rule is stated where the agent reads it (the named
// section, numbered item, bullet or table row). Expected values come from
// requirements.md and design.md sections 5 to 7.
//
// Falsifier hook: PRE_DEPLOY_GATE_TEST_ROOT points the tests at a scratch copy
// of the repo files so a mutation can be run without touching the working
// tree. Unset, the tests read this checkout.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.join(__dirname, "..");
const ROOT = process.env.PRE_DEPLOY_GATE_TEST_ROOT || REPO_ROOT;
const COMMANDS = path.join(ROOT, ".claude", "commands");
const SKILL_DIR = path.join(ROOT, ".claude", "skills", "software-architect");
const REFERENCE = path.join(SKILL_DIR, "references", "pre-deploy-gate.md");
const REF_PATH = "`software-architect/references/pre-deploy-gate.md`";

function read(file) {
  return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

const reference = () => read(REFERENCE);
const command = (name) => read(path.join(COMMANDS, `akili-${name}.md`));

// Lines from a heading up to (not including) the next heading of the same or
// higher level.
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

// The one line of `sec` whose trimmed text starts with `prefix`.
function lineStarting(sec, prefix) {
  const hits = sec.split("\n").filter((l) => l.trim().startsWith(prefix));
  assert.equal(hits.length, 1, `expected exactly one line starting "${prefix}", found ${hits.length}`);
  return hits[0].trim();
}

function has(text, needle, why) {
  assert.ok(text.includes(needle), `${why}: expected text ${JSON.stringify(needle)} in: ${text}`);
}

const ref = (heading) => section(reference(), heading);
const rule = (heading, lead) => lineStarting(ref(heading), `- **${lead}`);

// Control table rows of the reference: ID -> { control, evidence, pending }.
function controls() {
  const rows = ref("## Controls")
    .split("\n")
    .filter((l) => /^\| G\d\.\d \|/.test(l))
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
  const map = new Map(rows.map(([id, control, evidence, pending]) => [id, { control, evidence, pending }]));
  assert.equal(map.size, rows.length, "control IDs must be unique");
  return map;
}

function control(id) {
  const row = controls().get(id);
  assert.ok(row, `expected control ${id}`);
  return `${row.control} ${row.evidence}`;
}

// The new block of each command: the place an agent reads the rule.
// Items 2-6 of the mode moved to a Reference the command reads at its trigger.
const specifyMode = () =>
  [
    section(command("specify"), "### Deployed Surface Mode"),
    section(read(path.join(SKILL_DIR, "references", "specify-modes.md")), "## Deployed Surface Mode"),
  ].join("\n");
const item = (n) => lineStarting(specifyMode(), `${n}. **`);
const executeBullet = () =>
  lineStarting(section(command("execute"), "#### 2.1 — Read Scope & Design (Leader)"), "- **Deploy target check");
const testPlan = () =>
  lineStarting(section(command("test"), "### Phase 1: Plan Suites & Delegation (Leader)"), "- When the pre-deploy gate applies");
const testReport = () =>
  lineStarting(section(command("test"), "### Phase 4: Generate Test Report (Leader)"), "**Pre-Deploy Gate");
const testRule = () => lineStarting(section(command("test"), "## Testing Rules"), "- **Pre-deploy gate:");
const validateLoad = () =>
  lineStarting(section(command("validate"), "### Phase 0: Load Context"), "- **Deployed Surface row");
const validateBlock = () => {
  const phase = section(command("validate"), "### Phase 4: Requirement Coverage Verification");
  const start = phase.indexOf("**Pre-deploy gate");
  assert.ok(start >= 0, "expected the Pre-deploy gate block in Phase 4");
  assert.ok(start > phase.indexOf("**Agent eval gate"), "the pre-deploy gate follows the agent eval gate");
  return phase.slice(start);
};
const archiveReady = () =>
  lineStarting(section(command("archive"), "### Step 1: Check Archive Readiness"), "- when the pre-deploy gate applies");
const archiveSummary = () =>
  lineStarting(section(command("archive"), "### Step 2: Create Archive Summary"), "9. Accepted Warnings Or Follow-Ups");
const step6c = () => section(command("constitution"), "#### Step 6C: The Pre-Deploy Baseline");

const newBlocks = () => ({
  specify: specifyMode(),
  execute: executeBullet(),
  test: [testPlan(), testReport(), testRule()].join("\n"),
  validate: [validateLoad(), validateBlock()].join("\n"),
  archive: [archiveReady(), archiveSummary()].join("\n"),
  constitution: step6c(),
});

// ---------------------------------------------------------------------------
// FR-1 — one definition of the gate
// ---------------------------------------------------------------------------

test("FR-1: the reference gives the yes rule and the no rule", () => {
  const yes = rule("## When it applies", "`yes`");
  for (const k of ["service", "API", "webhook", "web platform", "worker", "configuration that exposes"]) {
    has(yes, k, "yes rule");
  }
  const no = rule("## When it applies", "`no");
  for (const k of ["library", "package", "local-only CLI", "documentation", "tests", "never reach a deployed artifact"]) {
    has(no, k, "no rule");
  }
});

test("FR-1: a control has exactly four states", () => {
  const states = rule("## Evidence rules", "Four states");
  has(states, "exactly one of `PASS`, `FAIL`, `PENDING`, `N/A`", "states");
});

test("FR-1: N/A carries a surface reason, never effort, schedule or low risk", () => {
  const na = rule("## Evidence rules", "`N/A`");
  has(na, "a reason about the surface", "N/A reason");
  has(na, "never rests on effort, schedule or \"low risk\"", "N/A forbidden reasons");
});

test("FR-1: PENDING is only the target part, under four conditions", () => {
  const sec = ref("## Evidence rules");
  has(lineStarting(sec, "- **`PENDING`"), "only for the target part of the controls marked `target part`", "PENDING scope");
  has(lineStarting(sec, "1."), "mechanism is committed", "condition 1");
  has(lineStarting(sec, "2."), "locally or in a non-production environment has passed", "condition 2");
  has(lineStarting(sec, "3."), "Only the target part is left", "condition 3");
  const four = lineStarting(sec, "4.");
  for (const k of ["exact check", "owner", "\"before production traffic opens\""]) has(four, k, "condition 4");
  has(sec, "A missing mechanism is `FAIL`", "missing mechanism");
});

test("FR-1: earlier evidence is reused only from an earlier PASS, never from the baseline", () => {
  const reuse = rule("## Evidence rules", "Reuse");
  for (const k of ["only a `PASS` in an earlier validation report", "path", "date", "changed paths that show the control is unaffected"]) {
    has(reuse, k, "reuse");
  }
  has(reuse, "The project baseline is a plan, never evidence", "baseline");
  has(reuse, "`G4.3` and `G4.4` never reuse", "always rechecked");
});

test("FR-1: no row, no evidence or another state is BLOCKED; so is a missing reference", () => {
  has(rule("## Evidence rules", "Four states"), "no row, no evidence or any other state is `BLOCKED`, never passed", "blocked");
  has(rule("## When it applies", "Missing file"), "`BLOCKED`, never a reason to skip the gate", "missing file");
});

test("FR-1: the classify rule makes an absent or invalid row fail closed", () => {
  const classify = rule("## When it applies", "Classify");
  for (const k of ["missing or unrecognized", "`no` without a reason", "`no` the change contradicts", "classifies the change", "WARN only", "Deployed: the gate applies"]) {
    has(classify, k, "classify rule");
  }
});

test("FR-1: commands point to the reference and do not copy the controls", () => {
  for (const [name, block] of Object.entries(newBlocks())) {
    has(block, REF_PATH, `akili-${name} points to the reference`);
    assert.ok(!/\bG[1-5]\.\d/.test(block), `akili-${name} must not copy control IDs`);
  }
});

test("FR-1: the software-architect routing table has the row", () => {
  const row = lineStarting(
    section(read(path.join(SKILL_DIR, "SKILL.md")), "## Routing — load the matching reference"),
    "| Which controls a deployed surface"
  );
  has(row, "`references/pre-deploy-gate.md`", "row path");
  has(row, "without activating this skill", "read by path");
});

// ---------------------------------------------------------------------------
// FR-2 — the five areas
// ---------------------------------------------------------------------------

test("FR-2: exactly 15 controls in five areas", () => {
  assert.deepEqual(
    [...controls().keys()],
    "G1.1 G1.2 G1.3 G2.1 G2.2 G2.3 G2.4 G3.1 G3.2 G4.1 G4.2 G4.3 G4.4 G5.1 G5.2".split(" ")
  );
  const headings = ref("## Controls").split("\n").filter((l) => l.startsWith("### "));
  assert.deepEqual(headings, [
    "### 1. Perimeter",
    "### 2. Authentication and authorization",
    "### 3. Headers and CORS",
    "### 4. Privacy, secrets and observability",
    "### 5. Monitoring and health",
  ]);
});

test("FR-2: the five rows that may never be PENDING", () => {
  const never = [...controls()].filter(([, r]) => r.pending === "never").map(([id]) => id);
  assert.deepEqual(never, ["G2.2", "G2.4", "G4.3", "G4.4", "G5.1"]);
  for (const [id, r] of controls()) assert.ok(["never", "target part"].includes(r.pending), `${id} PENDING column`);
});

test("FR-2: every control has its evidence and a negative check", () => {
  const negative = /reject|refus|denied|`FAIL`|finds none|same marker|scan|stops before|no permission|redirected|body of|notification/i;
  for (const [id, r] of controls()) assert.match(r.evidence, negative, `${id} negative check`);
});

test("FR-2: perimeter", () => {
  for (const k of ["WAF", "rate limit", "quota"]) has(control("G1.1"), k, "throttling");
  has(control("G1.2"), "declared HTTP methods", "methods");
  for (const k of ["default and preview hostnames", "direct origin addresses", "data stores", "closed to the public or equally protected"]) {
    has(control("G1.3"), k, "no way around the edge");
  }
});

test("FR-2: authentication and authorization", () => {
  for (const k of ["Route inventory", "access class per route", "least privilege", "other-owner or other-tenant"]) {
    has(control("G2.1"), k, "inventory");
  }
  for (const k of ["Webhooks", "signature"]) has(control("G2.2"), k, "webhook");
  has(control("G2.3"), "verify admin access", "admin");
  for (const k of ["public read-only", "written justification", "strict caps"]) has(control("G2.4"), k, "public read-only");
  has(control("G2.4"), "never covers a route that changes state", "no state change");
});

test("FR-2: headers and CORS", () => {
  has(control("G3.1"), "HTTPS only", "https");
  const set = ref("## Header set by type");
  for (const k of ["Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options", "frame-ancestors", "CSP"]) {
    has(set, k, "header set");
  }
  for (const k of ["CORS", "named origins"]) has(control("G3.2"), k, "cors");
});

test("FR-2: privacy, secrets and observability", () => {
  for (const k of ["Structured", "PII", "raw IPs", "tokens", "secrets"]) has(control("G4.1"), k, "logs");
  for (const k of ["Query strings", "sensitive parameters", "redacted"]) has(control("G4.2"), k, "redaction");
  for (const k of ["secret, credential or cloud account identifier", "git, packages or logs"]) has(control("G4.3"), k, "zero secrets");
  has(control("G4.4"), "verifies its target environment and account first", "target guard");
});

test("FR-2: monitoring and health", () => {
  for (const k of ["Health and error responses", "no internals"]) has(control("G5.1"), k, "leak nothing");
  for (const k of ["Uptime, error and abuse alerts", "registered", "before production traffic opens", "test notification that reached"]) {
    has(control("G5.2"), k, "alerting");
  }
});

test("FR-2 and DD-6, DD-7, DD-9: redaction, anonymous writes, grouping, safe testing", () => {
  has(rule("## Evidence rules", "Redact"), "never tokens, account identifiers or raw log lines with personal data", "redaction");
  const anon = rule("## Evidence rules", "Anonymous writes");
  for (const k of ["not public read-only", "G1.1", "G2.1"]) has(anon, k, "anonymous writes");
  has(rule("## Evidence rules", "Grouping"), "all 15 IDs still appear", "grouping");
  has(rule("## Evidence rules", "Safe testing"), "Never probe production or a third party, and never send load to find a limit", "safe testing");
});

// ---------------------------------------------------------------------------
// Verdict and traffic (design section 6), in the reference and in validate
// ---------------------------------------------------------------------------

function verdictRows(text) {
  const rows = text
    .split("\n")
    .filter((l) => /^\| [1-9] \|/.test(l))
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
  assert.equal(rows.length, 4, "expected four ordered verdict rows");
  return rows;
}

for (const [where, text] of [["reference", () => ref("## Verdict")], ["validate", validateBlock]]) {
  test(`FR-6: verdict order in ${where}`, () => {
    has(text(), "first matching row decides", "order rule");
    const [fail, blocked, warn, pass] = verdictRows(text());
    assert.deepEqual([fail[0], fail[2], fail[3]], ["1", "FAIL", "FAIL"]);
    has(fail[1], "Any control `FAIL`", "row 1");
    assert.deepEqual([blocked[0], blocked[2], blocked[3]], ["2", "BLOCKED", "Not PASS"]);
    for (const k of ["reference is missing", "no row, no evidence, another state", "`PENDING` that breaks a rule", "`N/A` without a valid reason"]) {
      has(blocked[1], k, "row 2");
    }
    assert.deepEqual([warn[0], warn[2], warn[3]], ["3", "WARN", "`NOT CLEARED for production traffic`"]);
    has(warn[1], "Any allowed `PENDING`", "row 3");
    assert.deepEqual([pass[0], pass[2], pass[3]], ["4", "PASS", "`CLEARED`"]);
    has(pass[1], "All 15 are `PASS` or a valid `N/A`", "row 4");
  });
}

test("Traffic rule in the reference", () => {
  const t = ref("## Traffic");
  for (const k of ["non-production environment", "closed to production callers", "reaches production callers at once", "waits for `CLEARED`", "non-production copy", "archive/<folder>"]) {
    has(t, k, "traffic");
  }
});

test("The reference says how it differs from /akili-security", () => {
  has(ref("## How it differs from `/akili-security`"), "/akili-security", "difference");
});

// ---------------------------------------------------------------------------
// FR-3 — /akili-specify plans the gate
// ---------------------------------------------------------------------------

test("FR-3: every spec carries the row", () => {
  const one = item(1);
  has(one, "`Deployed Surface: yes` or `Deployed Surface: no — <reason>`", "row values");
  has(one, "on every spec", "every spec");
  has(one, "`requirements.md`", "where");
});

test("FR-3: a missing reference is reported and never turns the gate off", () => {
  has(item(2), "report it", "reported");
  has(item(2), "never turns the gate off", "never off");
});

test("FR-3: a yes spec has requirements, mechanism and owning task per control", () => {
  has(item(3), "applicable controls as requirements", "requirements");
  has(item(4), "mechanism per control", "design");
  has(item(5), "owning task per control", "tasks");
  has(item(5), "One requirement, row or task may own several controls", "grouping");
  has(item(5), "Lite or Bug spec stays short", "lite");
});

test("FR-3: each phase gate checks its product, and a no spec gains nothing", () => {
  const six = item(6);
  for (const k of ["Phase 1 gate", "Phase 2 gate", "Phase 3 gate"]) has(six, k, "phase gates");
  has(specifyMode(), "A `no` spec gains only its row: no other section and no task", "no spec");
  const check = lineStarting(section(command("specify"), "## Verification Checklist"), "- [ ] `requirements.md` records `Deployed Surface");
  has(check, "owning task", "checklist");
});

// ---------------------------------------------------------------------------
// FR-4 — /akili-execute never deploys to the wrong place
// ---------------------------------------------------------------------------

test("FR-4: the target check applies whatever the row says, before the first change", () => {
  const b = executeBullet();
  has(b, "deploys or changes a deployed environment, whatever the `Deployed Surface` row says", "scope");
  has(b, "before the first command that changes anything", "timing");
  has(b, "target environment and account", "what");
});

test("FR-4: expected target from the out-of-git source; mismatch or unknown stops", () => {
  const b = executeBullet();
  has(b, "out-of-git source", "source");
  has(b, "never from the account that is currently signed in", "not the signed-in account");
  has(b, "A mismatch or an unknown target stops the task", "stop");
});

test("FR-4: traffic stays closed until CLEARED, pre-approved or not", () => {
  const b = executeBullet();
  has(b, "Never open production traffic while the gate is not `CLEARED`", "traffic");
  has(b, "pre-approval does not change this", "pre-approval");
  has(b, "reaches production callers at once", "in-place deploy");
  has(b, "counts as opening it", "in-place deploy");
});

// ---------------------------------------------------------------------------
// FR-5 — /akili-test produces the evidence
// ---------------------------------------------------------------------------

test("FR-5: the gate suite runs on yes, and on an absent or invalid row that classifies as deployed", () => {
  const p = testPlan();
  has(p, "`Deployed Surface: yes`", "yes");
  has(p, "absent or invalid (per the *Classify rule*) and the change classifies as deployed", "fail closed");
  has(p, "pre-deploy gate suite", "suite");
  has(p, "negative check of each control", "negative checks");
  has(p, "locally or in a non-production environment named by the spec", "where");
  has(p, "never turns the gate off", "missing file");
});

test("FR-5: test-report.md records one row per control", () => {
  has(testReport(), "one row per control", "rows");
});

test("FR-5: a Tester does not deploy, probe production or a third party, or send load", () => {
  for (const [where, text] of [["plan", testPlan()], ["rules", testRule()]]) {
    for (const k of ["must not deploy", "probe production or a third party", "send load to find a limit"]) {
      has(text, k, `tester prohibition in ${where}`);
    }
  }
});

// ---------------------------------------------------------------------------
// FR-6 — /akili-validate decides
// ---------------------------------------------------------------------------

test("FR-6: the spec is never PASS while the gate is FAIL or BLOCKED", () => {
  has(validateBlock(), "MUST NOT report the spec PASS while the gate is FAIL or BLOCKED", "never PASS");
});

test("FR-6: an absent or invalid row makes validate classify and report a WARN", () => {
  const l = validateLoad();
  for (const k of ["absent or unrecognized", "`no` without a reason", "`no` the change contradicts", "classify the change", "WARN (spec defect)", "same table"]) {
    has(l, k, "classify");
  }
});

test("FR-6: a correct no produces no gate entry", () => {
  has(validateBlock(), "A correct `no` gets no gate and no gate entry", "no entry");
});

test("FR-6: the report records the verdict in item 6", () => {
  const six = lineStarting(section(command("validate"), "### Phase 7: Generate Validation Report"), "6. Requirement Coverage");
  has(six, "pre-deploy gate's verdict and the row that decided it", "report item");
  has(six, "`CLEARED` or `NOT CLEARED for production traffic`", "clearance");
});

// ---------------------------------------------------------------------------
// FR-7 — open checks survive the archive
// ---------------------------------------------------------------------------

test("FR-7: the archive summary lists PENDING controls as NOT CLEARED", () => {
  const s = archiveSummary();
  for (const k of ["`PENDING` control", "check", "owner", "`NOT CLEARED for production traffic`", "`/akili-validate` on the archived path"]) {
    has(s, k, "summary");
  }
});

test("FR-7: a FAIL, BLOCKED or absent gate is not archive-ready", () => {
  has(archiveReady(), "a gate that is FAIL, BLOCKED or absent is not ready", "readiness");
});

// ---------------------------------------------------------------------------
// FR-8 — a project baseline
// ---------------------------------------------------------------------------

test("FR-8: the infrastructure document has the Pre-Deploy Baseline", () => {
  const six = section(command("constitution"), "### Step 6: Create or Enhance the Infrastructure Document");
  has(lineStarting(six, "7. "), "Pre-Deploy Baseline", "required structure");
  const s = step6c();
  has(s, "`## Pre-Deploy Baseline`", "section");
  has(s, "mechanism per area", "mechanism");
  has(s, "specs cite", "cited");
});

test("FR-8: unknown is not decided, the expected target has an out-of-git source", () => {
  has(step6c(), "`not decided`", "unknown");
  has(step6c(), "out-of-git source of the expected target environment and account", "source");
});

test("FR-8: no secrets; one line when nothing deploys; a plan, never evidence", () => {
  has(step6c(), "no secret, credential or cloud account identifier", "no secrets");
  has(step6c(), "A project that deploys nothing records one line", "one line");
  has(step6c(), "a plan, never evidence", "plan");
});

// ---------------------------------------------------------------------------
// NFR-1, NFR-2
// ---------------------------------------------------------------------------

test("NFR-1: vendor-neutral, no account identifiers", () => {
  const banned = /\b(aws|amazon|azure|gcp|google|cloudflare|cloudfront|vercel|netlify|heroku|akamai|fastly|firebase|supabase|digitalocean|lambda)\b/i;
  for (const [name, text] of Object.entries({ reference: reference(), ...newBlocks() })) {
    assert.doesNotMatch(text, banned, `${name}: provider or product name`);
    assert.doesNotMatch(text, /\b\d{12}\b/, `${name}: 12-digit number`);
    assert.doesNotMatch(text, /\barn:/i, `${name}: resource identifier`);
  }
});

test("NFR-2: the reference is at most 12 KB", () => {
  const bytes = Buffer.byteLength(reference(), "utf8");
  assert.ok(bytes <= 12 * 1024, `reference is ${bytes} bytes`);
});

test("DD-2: execute classifies an absent or invalid row instead of turning the gate off", () => {
  has(executeBullet(), "An absent or invalid row (per the *Classify rule*) does not turn the gate off: classify the change", "fail closed");
});

test("FR-3 and Traffic: the release step is in design.md, after validate, never a task", () => {
  const t = rule("## Traffic", "Release step");
  has(t, "recorded in the spec's `design.md`", "where");
  has(t, "after `/akili-validate`", "when");
  has(t, "never a task in `tasks.md`", "not a task");
});

test("Traffic: no closed target and no non-production copy means no CLEARED", () => {
  has(rule("## Traffic", "No safe target"), "no closed target and no non-production copy cannot reach `CLEARED` until it has one", "no safe target");
});

test("Traffic: there is no waiver", () => {
  const w = rule("## Traffic", "No waiver");
  has(w, "an agent never opens traffic on `NOT CLEARED`", "agent");
  has(w, "a user's decision to do so is recorded and the verdict stays", "user decision");
});

test("FR-3: specify puts the release step in design.md, not in tasks.md", () => {
  has(item(4), "records the release step", "design");
  has(item(4), "after `/akili-validate`", "after validate");
  has(item(5), "The release step is never a task in `tasks.md`", "not a task");
});

// ---------------------------------------------------------------------------
// Full rule phrases: a word match stays green when a rule is inverted.
// ---------------------------------------------------------------------------

// design.md section 5, as the reference states it.
const CONTROL_ROWS = [
  "| G1.1 | Abuse throttling on every reachable route: WAF, rate limit or quota, with the limit written down | The configured limit; a small burst over a low test limit in a non-production environment is rejected | target part |",
  "| G1.2 | Only declared HTTP methods are processed | An undeclared method is rejected and has no side effect | target part |",
  "| G1.3 | No way around the edge: default and preview hostnames, direct origin addresses and data stores are closed to the public or equally protected | A list of public entry points; a request to each unintended one is refused | target part |",
  "| G2.1 | Route inventory with one access class per route (public, authenticated, role, admin, webhook, operational); protected routes deny by default; the runtime identity has least privilege | An unclassified route is `FAIL`; anonymous, wrong-role and other-owner or other-tenant requests are denied; the identity's permissions have no unexplained wildcard | target part |",
  "| G2.2 | Webhooks verify a signature (HMAC or asymmetric) over the raw body, in constant time, with replay protection, before any side effect | Missing, wrong, altered-body and replayed signatures are rejected | never |",
  "| G2.3 | Admin and operational routes verify admin access on the server | A signed-in non-admin is denied | target part |",
  "| G2.4 | Intentionally public read-only access has a written justification, an approver and strict caps on rate, payload, result size and cost. It never covers a route that changes state | The justification; a request over the payload or result cap is refused. The rate cap is G1.1 | never |",
  "| G3.1 | HTTPS only, and the security headers that fit the service type | Plain HTTP is redirected or refused; the header set on a success and an error response | target part |",
  "| G3.2 | CORS allows named origins only, or is not enabled; a wildcard origin is allowed only for a G2.4 public read-only route without credentials | On a route without an allowed wildcard, an unlisted origin gets no permission; credentials are never combined with a wildcard or reflected origin | target part |",
  "| G4.1 | Structured application, access and edge logs without PII, raw IPs, tokens, cookies, authorization headers or secrets | A request that carries marker values; the search for them in the logs finds none | target part |",
  "| G4.2 | Query strings and sensitive parameters are redacted in every log and in error reports | The same marker method, in a query string | target part |",
  "| G4.3 | No secret, credential or cloud account identifier in git, packages or logs | A scan of the diff and of the built package or image; the G4.1 marker search covers logs | never |",
  "| G4.4 | The deploy verifies its target environment and account first and stops on a mismatch or an unknown target | The guard run with a wrong expected value stops before any change | never |",
  "| G5.1 | Health and error responses expose no internals: no versions, dependencies, hostnames, configuration, stack traces or secrets | The body of the health route and of a forced error | never |",
  "| G5.2 | Uptime, error and abuse alerts are registered, with an owner, before production traffic opens | Alert definitions; a test notification that reached the owner | target part |",
];

test("FR-2: the 15 control rows are exact, Control and Evidence cells included", () => {
  const actual = ref("## Controls").split("\n").filter((l) => /^\| G\d\.\d \|/.test(l));
  assert.deepEqual(actual, CONTROL_ROWS);
});

test("Full phrases: PENDING, traffic and the phase gates", () => {
  has(ref("## Evidence rules"), "allowed only for the target part of the controls marked `target part`, and needs all four:", "PENDING");
  has(ref("## Traffic"), "It stays closed while the gate is not `CLEARED`.", "traffic");
  has(item(6), "does not pass a `Deployed Surface: yes` spec while any of it is missing.", "phase gates");
});

test("Full phrases: execute, validate, archive and constitution", () => {
  has(executeBullet(), "the brief requires verifying the target environment and account against the expected ones", "execute");
  has(validateLoad(), "report a WARN (spec defect); a deployed change then meets the same table in Phase 4, so it can be BLOCKED.", "validate");
  has(archiveReady(), "the gate in `validation-report.md` is PASS or WARN; a gate that is FAIL, BLOCKED or absent is not ready", "archive");
  has(step6c(), "An unknown entry reads `not decided`; never invent one.", "constitution");
});

test("FR-7: a later clearance records results, re-validates and updates the summary", () => {
  const t = lineStarting(ref("## Traffic"), "- After a `NOT CLEARED` deploy");
  has(t, "the owner runs the pending checks, records the redacted result, date and new state in each control's `test-report.md` row", "record");
  has(t, "a `CLEARED` re-run also updates the `NOT CLEARED` line of `archive-summary.md`", "summary");
  has(validateBlock(), "A `CLEARED` run on an archived path also updates the `NOT CLEARED` line of `archive-summary.md`.", "validate");
  has(archiveSummary(), "a later clearance records each result in the control's `test-report.md` row", "item 9 record");
  has(archiveSummary(), "a `CLEARED` re-run updates this line", "item 9 update");
});

test("FR-8: the whole infrastructure file holds no secret", () => {
  has(step6c(), "`docs/infrastructure.md` holds no secret, credential or cloud account identifier.", "file, not only the section");
});

test("FR-1: a missing reference blocks validate unless the row is a valid no", () => {
  has(validateLoad(), "If the file is missing and the row is not a valid `no`, the gate is BLOCKED.", "Phase 0");
  has(validateBlock(), "or the reference is missing and the row is not a valid `no`", "Phase 4 applies");
});

test("The classify rule is named where a command meets an invalid row", () => {
  for (const [name, text] of [["test", testPlan()], ["execute", executeBullet()], ["archive", archiveReady()]]) {
    has(text, "absent or invalid", name);
    has(text, "(per the *Classify rule*)", name);
  }
});

// ---------------------------------------------------------------------------
// FR-9 — documented
// ---------------------------------------------------------------------------

const doc = (...parts) => read(path.join(ROOT, "docs", ...parts));
const ROW = "`Deployed Surface";

for (const name of ["constitution", "specify", "execute", "test", "validate", "archive"]) {
  test(`FR-9: docs/commands/akili-${name}.md names the row and the reference`, () => {
    const page = doc("commands", `akili-${name}.md`);
    has(page, ROW, "row");
    has(page, "references/pre-deploy-gate.md", "reference");
  });
}

test("FR-9: the software-architect page has the Pre-Deploy Gate section", () => {
  const s = section(doc("skills", "software-architect.md"), "## Pre-Deploy Gate");
  has(s, ROW, "row");
  has(s, "`references/pre-deploy-gate.md`", "reference");
});

test("FR-9: docs/flow.md section 12 names the row, the reference, the commands and the five areas", () => {
  const s = section(doc("flow.md"), "### 12. Pre-Deploy Gate");
  has(s, ROW, "row");
  has(s, "references/pre-deploy-gate.md", "reference");
  for (const c of ["constitution", "specify", "execute", "test", "validate", "archive"]) has(s, `/akili-${c}`, "command");
  for (const a of ["Perimeter", "Authentication and authorization", "Headers and CORS", "Privacy, secrets and observability", "Monitoring and health"]) {
    lineStarting(s, `* **${a}:**`);
  }
  has(s, "with a wildcard only for a justified public read-only route without credentials", "G3.2 exception");
});

test("FR-9: docs/overview.md has the mechanism row and two glossary rows", () => {
  const mech = lineStarting(section(doc("overview.md"), "## How AKILI works under the hood"), "| Pre-deploy gate |");
  has(mech, ROW, "row");
  has(mech, "(flow.md#12-pre-deploy-gate)", "link");
  const glossary = section(doc("overview.md"), "## Glossary");
  lineStarting(glossary, "| Deployed surface |");
  lineStarting(glossary, "| Pre-deploy gate |");
});

test("FR-9: CHANGELOG states the entry, and no released section before it does", () => {
  const sections = read(path.join(ROOT, "CHANGELOG.md")).split(/^(?=## \[)/m);
  const found = sections.find((s) => s.includes("**Pre-deploy gate (minor).**"));
  assert.ok(found, "expected a CHANGELOG section with the pre-deploy gate entry");
  const entry = lineStarting(found, "- **Pre-deploy gate (minor).**");
  for (const k of ["`Deployed Surface`", "`PASS`, `FAIL`, `PENDING` or `N/A`", "`CLEARED`", "`NOT CLEARED for production traffic`",
    "classified, not skipped", "can be BLOCKED until its controls have evidence", "a library only gets a warning",
    "No command, skill, install target or dependency is added"]) {
    has(entry, k, "entry");
  }
  for (const s of sections) {
    const v = s.match(/^## \[(\d+)\.(\d+)\.\d+\]/);
    if (v && (Number(v[1]) < 2 || (Number(v[1]) === 2 && Number(v[2]) <= 52))) {
      assert.doesNotMatch(s, /pre-deploy gate/i, "released sections stay unchanged");
    }
  }
});

test("DD-6: akili-test records redacted evidence", () => {
  has(testReport(), "ID, state, redacted evidence", "redaction");
});
