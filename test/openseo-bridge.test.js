"use strict";

// @akili-spec changes/openseo-integration (T5: /akili-seo prerequisites, Tool Inventory, Phase 0 steps 6-7)
//
// Text contract for the OpenSEO bridge's Phase 0 half in `.claude/commands/akili-seo.md`:
// one assertion per owned THEN / AND / BUT clause of FR-4, FR-5 and FR-8 (Phase 0 part).
// Every check is scoped to its own step or item block, so a clause deleted there cannot be
// masked by the same words elsewhere in the file. The regression baseline (prerequisites
// 1-7, the GSC stop rule, the analytics question) is hard-coded below, never read from git
// or the spec tree. SEO_ROOT points the suite at a scratch copy to prove assertions go red.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.SEO_ROOT || path.join(__dirname, "..");
const norm = (s) => s.replace(/\s+/g, " ").trim();
const cmd = fs.readFileSync(path.join(ROOT, ".claude", "commands", "akili-seo.md"), "utf8").replace(/\r\n/g, "\n");

function between(text, from, to, label) {
  const a = text.indexOf(from);
  assert.ok(a >= 0, `${label}: start "${from}" not found`);
  const b = to ? text.indexOf(to, a + from.length) : text.length;
  assert.ok(b >= 0, `${label}: end "${to}" not found`);
  return norm(text.slice(a, b));
}

const phase0 = between(cmd, "### Phase 0: Setup", "### Phase 1:", "Phase 0");
const step4 = between(cmd, "\n4. Confirm the GSC MCP", "\n5. ", "Phase 0 step 4");
const step5 = between(cmd, "\n5. Ask once whether", "\n6. ", "Phase 0 step 5");
const step6 = between(cmd, "\n6. Detect the OpenSEO MCP", "\n7. ", "Phase 0 step 6");
const step7 = between(cmd, "\n7. Only when step 6", "\n---", "Phase 0 step 7");
const item8 = between(cmd, "\n8. The OpenSEO MCP server", "\n\nIf any of prerequisites", "prerequisite 8");
const stopPara = between(cmd, "If any of prerequisites", "\n\n## Tool Inventory", "stop paragraph");
const inventory = between(cmd, "## Tool Inventory", "\n---", "Tool Inventory");

const has = (block, needle, label) => assert.ok(block.includes(norm(needle)), `${label}: missing "${needle}"`);

// ---- FR-4 Connected ----
test("FR-4 Connected THEN: step 6 records `OpenSEO: connected`", () => {
  has(step6, "record `OpenSEO: connected`", "step 6");
});
test("FR-4 Connected AND: connected proceeds to the consent question (step 7)", () => {
  has(step6, "and go to step 7", "step 6");
  has(step7, "Only when step 6 recorded `OpenSEO: connected`: ask one question", "step 7");
});
test("FR-4 Connected BUT: no OpenSEO call before consent", () => {
  has(step6, "No OpenSEO tool is called before consent.", "step 6");
  has(step6, "by tool presence only, with no call", "step 6");
});

// ---- FR-4 Not connected ----
test("FR-4 Not connected THEN: step 6 records `OpenSEO: not connected`", () => {
  has(step6, "record `OpenSEO: not connected`", "step 6");
});
test("FR-4 Not connected AND: no OpenSEO question is asked", () => {
  has(step6, "no question is asked", "step 6");
  has(step7, "Only when step 6 recorded `OpenSEO: connected`", "step 7");
});
test("FR-4 Not connected BUT: no stop, warning or install prompt", () => {
  has(step6, "the run does not stop, warn, or ask the user to install OpenSEO", "step 6");
});

// ---- DD-6 / P-10: generic presence rule ----
test("DD-6 presence is generic: server named openseo, or OpenSEO's own tool names together", () => {
  has(step6, "tools served by a connected MCP server named `openseo`", "step 6");
  has(step6, "or tools carrying OpenSEO's own names together", "step 6");
  for (const t of ["whoami", "list_projects", "get_project_context", "run_site_audit", "save_report"]) {
    has(step6, `\`${t}\``, "step 6");
  }
  has(step6, "never match one host's tool prefix", "step 6");
});
test("no hard-coded host prefix in any new text", () => {
  const prefix = "mcp" + "__";
  for (const [label, block] of [["step 6", step6], ["step 7", step7], ["item 8", item8], ["inventory", inventory]]) {
    assert.ok(!block.includes(prefix), `${label} hard-codes a host tool prefix`);
  }
});

// ---- FR-5 consent question ----
test("FR-5 question content: one question, two separate choices, credits and domain named", () => {
  has(step7, "ask one question, once, separate from step 5", "step 7");
  has(step7, "(a) the OpenSEO audit and (b) the AI visibility audit as separate choices", "step 7");
  has(step7, "both spend OpenSEO credits", "step 7");
  has(step7, "send the domain to OpenSEO", "step 7");
});
test("FR-5 consent is the gate: the first call comes only after the answer", () => {
  has(step7, "Yes to (a), (b) or both", "step 7");
  has(step7, "its first call, the connection check, comes only after this answer", "step 7");
});
test("FR-5 Declined THEN: records the decline and skips the bridge", () => {
  has(step7, "No or no answer: record `OpenSEO: not run — declined at Phase 0`, skip the bridge phase, and complete Phases 1–5 as without it", "step 7");
});
test("FR-5 Declined BUT: the question is not asked again in the run", () => {
  has(step7, "never repeated in the run", "step 7");
});
test("FR-5 Pre-approved THEN: the run stops for the user", () => {
  has(step7, "when the spec's Approval Mode is `pre-approved` and its mandate does not name credit spending, stop for the user's answer", "step 7");
});
test("FR-5 Pre-approved BUT: no consent is inferred from a routine pre-approval", () => {
  has(step7, "A routine pre-approval is never consent", "step 7");
});
test("FR-5 Analytics THEN: each question is asked once", () => {
  has(step7, "each is asked once", "step 7");
  has(step5, "The question is asked once and never repeated in the run.", "step 5");
});
test("FR-5 Analytics AND: the answers are independent", () => {
  has(step7, "This question and the analytics question in step 5 are independent", "step 7");
  has(step7, "the answer to one never changes the other", "step 7");
});

// ---- Order: step 5 (analytics) before 6, 6 before 7 ----
test("Phase 0 order: analytics question, then detection, then consent", () => {
  const i5 = phase0.indexOf("5. Ask once whether");
  const i6 = phase0.indexOf("6. Detect the OpenSEO MCP");
  const i7 = phase0.indexOf("7. Only when step 6");
  assert.ok(i5 >= 0 && i5 < i6 && i6 < i7, `step order ${i5}/${i6}/${i7}`);
});

// ---- Prerequisite 8 and the never-stop clause ----
test("Prerequisite 8: optional OpenSEO bridge, MCP plus the four bundled skills, guide link", () => {
  has(cmd.replace(/\s+/g, " "), "**Optional: OpenSEO bridge**", "prerequisites");
  has(item8, "The OpenSEO MCP server (`openseo`) connected on the host", "item 8");
  for (const s of ["openseo-audit", "seo-project-setup", "seo-report", "ai-visibility-audit"]) {
    has(item8, `\`${s}\``, "item 8");
  }
  has(item8, "`docs/integrations/openseo.md`", "item 8");
});
test("Never-stop clause: item 8 never stops the run", () => {
  has(stopPara, "Item 8 never stops the run either: without it the OpenSEO bridge is skipped and Phases 1–5 complete.", "stop paragraph");
});

// ---- Tool Inventory ----
test("Tool Inventory: detection, connection and chain rows", () => {
  has(inventory, "| 0 OpenSEO detection | tool presence in the session's tool inventory; no call | session tool list |", "inventory");
  has(inventory, "| 2C.1 Connection | `whoami` | OpenSEO MCP |", "inventory");
  has(inventory, "| 2C.2–2C.4 Chain | the bundled OpenSEO skills | bundled skills |", "inventory");
});

// ---- FR-8 Absent MCP regression: baseline hard-coded ----
test("FR-8 regression: prerequisites 1-7 are byte-identical to the baseline", () => {
  const a = cmd.indexOf("1. A Google Cloud service account");
  const bStart = cmd.indexOf("7. Clarity:");
  assert.ok(a >= 0 && bStart > a, "prerequisite block not found");
  const block = cmd.slice(a, cmd.indexOf("\n", bStart));
  assert.equal(block.length, 1802, "prerequisites 1-7 length");
  assert.equal(
    crypto.createHash("sha256").update(block).digest("hex"),
    "2377dc1bb23bf1c8f7b69b38d45580d131dc4292ffeeaf93fbb9364aad8bb0a2",
    "prerequisites 1-7 differ from baseline"
  );
});
test("FR-8 regression: the GSC stop rules (C1) are unchanged", () => {
  assert.ok(
    cmd.includes("If any of prerequisites 1–5 is missing, stop and report exactly what is missing and how to obtain it. Items 6–7 never stop the run: a missing one skips only its part of Phase 2B."),
    "prerequisite stop rule changed"
  );
  assert.ok(cmd.includes("\n4. Confirm the GSC MCP is reachable. If not, stop and report.\n"), "Phase 0 step 4 changed");
});
test("FR-8 regression: the analytics question (C2) is unchanged", () => {
  const baseline =
    "5. Ask once whether to run the optional analytics phase (GA4 and/or Microsoft Clarity). The question is asked once and never repeated in the run. No answer or no: record `Analytics: not run — declined at Phase 0`, skip Phase 2B, and complete Phases 1–5 as without it. Yes: list the analytics prerequisites (items 6–7) and ask only for those not already present; a missing one never blocks Phase 1 or Phase 2.\n";
  assert.ok(cmd.includes("\n" + baseline), "Phase 0 step 5 changed");
});
test("FR-8 Absent MCP THEN (Phase 0 part): not connected adds only the state line", () => {
  has(step6, "record `OpenSEO: not connected` and nothing else happens", "step 6");
});

// ---- NFR-1 self-check ----
test("NFR-1: this test makes no network or subprocess call and reads no spec-tree or temp path", () => {
  const src = fs.readFileSync(__filename, "utf8");
  const specTree = ["docs", "specs"].join("/");
  const tmp = ["", "tmp"].join("/");
  assert.ok(!src.includes(specTree), "source names the spec tree");
  assert.ok(!src.includes(`"${tmp}`) && !src.includes(`'${tmp}`) && !src.includes("`" + tmp), "source names the temp dir");
  assert.ok(!src.includes("tmp" + "dir"), "source touches a temp dir");
  const req = (m) => new RegExp(`require\\(\\s*["'](node:)?${m}["']\\s*\\)|from\\s+["'](node:)?${m}["']`);
  for (const m of ["ht" + "tp", "ht" + "tps", "n" + "et", "d" + "ns", "child" + "_process"]) {
    assert.ok(!req(m).test(src), `source loads the ${m} module`);
  }
  assert.ok(!new RegExp("\\b" + "fe" + "tch\\s*\\(").test(src), "source calls the global fetch");
});
