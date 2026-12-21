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
  has(step7, "Offer the OpenSEO audit and, as a separate choice, the AI visibility audit on top of it", "step 7");
  has(step7, "both spend OpenSEO credits", "step 7");
  has(step7, "send the domain to OpenSEO", "step 7");
});
test("FR-5 consent is the gate: the first call comes only after the answer", () => {
  has(step7, "Yes: the OpenSEO bridge phase runs the OpenSEO audit", "step 7");
  has(step7, "the bridge's first call, the connection check, comes only after this answer", "step 7");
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

// ---- T6: Phase 2C (FR-4 unauthenticated, FR-6, FR-7 classification, FR-8 mid-chain) ----
const phase2C = between(cmd, "### Phase 2C: OpenSEO bridge (optional)", "\n---\n\n### Phase 3", "Phase 2C");
const stepBlock = (n) => {
  const from = `#### 2C.${n} — `;
  const a = cmd.indexOf(from);
  assert.ok(a >= 0, `2C.${n}: heading not found`);
  const rest = cmd.slice(a + from.length);
  const ends = [rest.indexOf("\n#### 2C."), rest.indexOf("\n---\n\n### Phase 3")].filter((v) => v >= 0);
  return norm(rest.slice(0, Math.min(...ends)));
};
const [s2C1, s2C2, s2C3, s2C4, s2C5] = [1, 2, 3, 4, 5].map(stepBlock);
const phase2steps = between(cmd, "#### Step 2.1 ", "### Phase 2B:", "Phase 2 steps 2.1-2.8");
const bareCore = /(?<![\w-])seo-audit(?![\w-])/;

test("Phase 2C sits after Phase 2B and before Phase 3", () => {
  const b = cmd.indexOf("### Phase 2B:");
  const c = cmd.indexOf("### Phase 2C: OpenSEO bridge (optional)");
  const p3 = cmd.indexOf("### Phase 3:");
  assert.ok(b >= 0 && b < c && c < p3, `phase order ${b}/${c}/${p3}`);
  assert.equal(cmd.split("### Phase 2C").length - 1, 1, "exactly one Phase 2C heading");
});
test("Phase 2C steps 2C.1 to 2C.5 appear in order", () => {
  const idx = ["2C.1", "2C.2", "2C.3", "2C.4", "2C.5"].map((s) => phase2C.indexOf(`#### ${s} — `));
  assert.ok(idx[0] >= 0 && idx.every((v, i) => i === 0 || v > idx[i - 1]), `step order ${idx}`);
});
test("Phase 2C runs only after Phase 0 consent", () => {
  has(phase2C, "Runs only when the user consented at Phase 0 step 7", "2C");
});
test("FR-4 Unauthenticated THEN: failed check records `not determined` and continues without the bridge", () => {
  has(s2C1, "Call `whoami`", "2C.1");
  has(s2C1, "only after consent", "2C.1");
  has(s2C1, "record `OpenSEO: not determined — <reason>`", "2C.1");
  has(s2C1, "skip 2C.2–2C.5 and continue to Phase 3", "2C.1");
});
test("FR-4 Unauthenticated AND: one line names how to finish the connection", () => {
  has(s2C1, "say in one line how to finish the connection (complete the OAuth prompt)", "2C.1");
});
test("FR-6 chain order: the four skill loads come in order 1-4", () => {
  const names = ["seo-project-setup", "openseo-audit", "seo-report", "ai-visibility-audit"];
  const at = names.map((n) => phase2C.indexOf(`\`${n}\``));
  assert.ok(at.every((v) => v >= 0), `a chain skill is missing from 2C: ${at}`);
  assert.ok(at.every((v, i) => i === 0 || v > at[i - 1]), `chain order ${at}`);
  has(s2C2, "load `seo-project-setup`", "2C.2");
  has(s2C3, "Load `openseo-audit` by that name", "2C.3");
  has(s2C3, "it saves its report through `seo-report`", "2C.3");
  has(s2C4, "load `ai-visibility-audit`", "2C.4");
});
test("FR-6 step 1: project setup only when no project matches the domain, else skipped with a note", () => {
  has(s2C2, "Call `list_projects` and match by domain.", "2C.2");
  has(s2C2, "A match: record `project setup: skipped — project exists`.", "2C.2");
  has(s2C2, "No match: load `seo-project-setup`.", "2C.2");
});
test("FR-5/FR-6: the AI visibility audit runs only in addition to the OpenSEO audit", () => {
  has(step7, "the AI visibility audit runs too only when the user also chose it", "step 7");
  assert.ok(!step7.includes("Yes to (a), (b) or both"), "step 7 lets (b) be chosen alone");
});
test("FR-6 step 4: ai-visibility-audit only when also chosen", () => {
  has(s2C4, "Only when the AI visibility audit was also chosen at Phase 0 step 7", "2C.4");
  has(s2C4, "Otherwise skip this step.", "2C.4");
});
test("FR-6 Skill by name THEN: openseo-audit loaded by that name", () => {
  has(s2C3, "Load `openseo-audit` by that name", "2C.3");
});
test("FR-6 Skill by name BUT: core seo-audit is absent from 2C", () => {
  const outsideProhibition = phase2C.split("Never load core `seo-audit`").join("");
  assert.ok(!bareCore.test(outsideProhibition), "2C names seo-audit outside the never-load clause");
  assert.ok(!/load `seo-audit`/i.test(phase2C.replace("Never load core `seo-audit`", "")), "2C loads seo-audit");
  has(s2C3, "Never load core `seo-audit` for this work", "2C.3");
});
test("FR-6 Skill by name BUT: openseo-audit is absent from Phase 2 steps 2.1-2.8 and from 2B", () => {
  assert.ok(!phase2steps.includes("openseo-audit"), "Phase 2 steps name openseo-audit");
  assert.ok(!between(cmd, "### Phase 2B:", "### Phase 2C:", "Phase 2B").includes("openseo-audit"), "2B names openseo-audit");
  has(s2C3, "never load `openseo-audit` in Phases 1–2B", "2C.3");
});
test("FR-6 Bundle skill missing THEN: step recorded as skipped and the run continues", () => {
  has(phase2C, "A bundled skill that is not installed: record `skipped — <skill> not installed; see docs/integrations/openseo.md` for that step and continue with the next.", "2C");
});
test("FR-6 Bundle skill missing AND: the guide is pointed to", () => {
  has(phase2C, "see docs/integrations/openseo.md", "2C");
});
test("FR-6 No duplication THEN: a repeated finding is listed once, citing both sources", () => {
  has(s2C5, "A move that repeats a Phase 2 or 2B finding is listed once, citing both sources.", "2C.5");
});
test("FR-7 classification (DD-9): repo-actionable list is exact", () => {
  has(s2C5, "**Repo-actionable:** the fix changes what the site serves: page content, templates, markup, metadata, structured data, `robots.txt`, sitemaps, redirects, internal links, or performance assets.", "2C.5");
});
test("FR-7 classification (DD-9): off-repo list is exact", () => {
  has(s2C5, "**Off-repo:** third-party pages, backlinks and outreach, business listings, the AI visibility tracker, and OpenSEO project settings.", "2C.5");
});
test("FR-7 classification (DD-9): split, fall-through to review, and URL-and-element Fix", () => {
  has(s2C5, "A move with both parts is split into two.", "2C.5");
  has(s2C5, "A move that matches neither list is off-repo and flagged `classification: review`.", "2C.5");
  has(s2C5, "When the site's code is not in this repo, the Fix names the URL and page element.", "2C.5");
});
test("FR-8 Mid-chain THEN: `stopped at` recorded and saved reports kept", () => {
  has(phase2C, "record `OpenSEO: stopped at <step> — <reason>`, keep every report already saved", "2C");
});
test("FR-8 Mid-chain AND: Phases 1-5 complete", () => {
  has(phase2C, "skip the remaining 2C steps and continue to Phase 3; Phases 1–5 complete.", "2C");
});
test("FR-8 Mid-chain BUT: no blind retry of a paid call", () => {
  has(phase2C, "never retry a paid call blindly", "2C");
});
test("2C names only whoami and list_projects as bridge tool calls", () => {
  has(s2C1, "`whoami`", "2C.1");
  has(s2C2, "`list_projects`", "2C.2");
  for (const t of ["get_project_context", "run_site_audit", "save_report"]) {
    assert.ok(!phase2C.includes(`\`${t}\``), `2C names the skill-owned tool ${t}`);
  }
  assert.ok(!phase2C.includes("mcp" + "__"), "2C hard-codes a host tool prefix");
});

// ---- T7: Phases 3-5, Checklist, Error Handling (FR-6 No duplication, FR-7, FR-8, NFR-6) ----
const rawBlock = (from, to) => {
  const a = cmd.indexOf(from);
  assert.ok(a >= 0, `start "${from}" not found`);
  const b = cmd.indexOf(to, a + from.length);
  assert.ok(b >= 0, `end "${to}" not found`);
  return cmd.slice(a, b);
};
const p3raw = rawBlock("### Phase 3:", "\n---\n\n### Phase 4");
const p4raw = rawBlock("### Phase 4:", "\n#### 4.1");
const p5 = between(cmd, "### Phase 5:", "\n---", "Phase 5");
const checklist = rawBlock("## Verification Checklist", "\n---\n\n## Error Handling");
const errors = rawBlock("## Error Handling", "\n---\n\n## Authorship");
const item = (n) => norm(p3raw.split("\n").find((l) => l.startsWith(`${n}. `)) || "");
const stateSentence = norm(p3raw.split("\n").find((l) => l.includes("Section 14 holds")) || "");
const promptBullets = p4raw.split("\n").filter((l) => l.startsWith("- "));

test("DD-8 Phase 3 list: 14 OpenSEO Findings, then 15 Remediation Plan, then 16 Re-audit Schedule", () => {
  const at = ["14. OpenSEO Findings", "15. Remediation Plan", "16. Re-audit Schedule"].map((t) => p3raw.indexOf(`\n${t}`));
  assert.ok(at[0] >= 0 && at[0] < at[1] && at[1] < at[2], `item order ${at}`);
  assert.ok(!p3raw.includes("\n14. Remediation Plan") && !p3raw.includes("\n15. Re-audit Schedule"), "old numbering remains");
});
test("P-11: the four kept headings and the Required-skill line are verbatim", () => {
  for (const t of [
    "**Required skill:** load `seo-audit` before starting this phase and apply it throughout:",
    "### Phase 3: Write `seo-audit-report.md`",
    "### Phase 4: Generate a Fix Prompt",
    "### Phase 5: Present & Approve",
  ]) assert.ok(cmd.includes(t), `kept line changed: ${t}`);
});
test("FR-7 Repo-actionable THEN: section 14 holds OS-<n> findings in the seo-audit format", () => {
  const i = item(14);
  has(i, "`OS-<n>` finding in the `seo-audit` Issue / Impact / Evidence / Fix / Priority format", "item 14");
});
test("FR-7 Repo-actionable AND: each cites the report title and the id or link save_report returned", () => {
  has(item(14), "citing the OpenSEO report by its title and the id or link `save_report` returned", "item 14");
});
test("FR-7 Repo-actionable AND: the Fix names files, templates, or the URL and element; Phase 4 carries the High ones", () => {
  has(item(14), "The Fix names the files or page templates to change (or the URL and page element)", "item 14");
  assert.ok(promptBullets.some((l) => norm(l).includes("each High `OS-<n>` finding by ID, with its Fix")), "Phase 4 lost the OS-<n> bullet");
});
test("FR-7 Off-repo THEN: Off-repo actions are listed in section 14", () => {
  has(item(14), "**Off-repo actions**: the off-repo moves, listed only here", "item 14");
});
test("FR-7 Off-repo BUT: Off-repo actions are never in the Phase 4 prompt", () => {
  has(norm(p4raw), "**Off-repo actions** are never in the prompt.", "Phase 4");
  const leaked = promptBullets.filter((l) => /off-repo/i.test(l));
  assert.deepEqual(leaked, [], "an Off-repo item is in the Phase 4 prompt bullet list");
});
test("FR-6 No duplication THEN: a repeated move is listed once, citing both sources, in section 14", () => {
  has(item(14), "A move that repeats a GSC finding is listed once, citing both sources.", "item 14");
});
test("Remediation Plan: OS-<n> items join the SEO list, never Measurement & Compliance", () => {
  has(item(15), "`OS-<n>` items join the SEO priority list (they are SEO findings), never the Measurement & Compliance group", "item 15");
});
test("FR-7 Not run THEN / KZ-004: the closed OpenSEO state set stands in the Phase 3 state sentence", () => {
  has(stateSentence, "Section 14 holds `OS-<n>` findings or one OpenSEO state string.", "state sentence");
  for (const st of ["`connected`", "`not connected`", "`not run — declined at Phase 0`", "`not determined — <reason>`", "`stopped at <step> — <reason>`", "`run`"]) {
    has(stateSentence, st, "state sentence");
  }
  has(stateSentence, "`run` and `stopped at` precede the findings; the other four stand alone as the whole section", "state sentence");
  has(stateSentence, "Use only the Phase 0, Phase 2B and Phase 2C state strings", "state sentence");
  assert.ok(!cmd.includes("Phase 0 and Phase 2B state strings"), "superseded state-string phrasing remains");
});
test("FR-8 Absent MCP THEN (Phases 3-5): the only report difference is the state line", () => {
  has(item(14), "one `OpenSEO: <state>` line", "item 14");
  has(p5, "The OpenSEO state and, when it ran, the OpenSEO report titles.", "Phase 5");
});
test("FR-8 Privacy THEN: Checklist row bars token, email, balance and HTML from any file", () => {
  has(norm(checklist), "No OpenSEO OAuth token, account email, credit balance or report HTML appears in any written file.", "Checklist");
});
test("Checklist rows: the state is named in section 14; off-repo actions are absent from the prompt", () => {
  has(norm(checklist), "The OpenSEO state is named in section 14, as one string from the closed set.", "Checklist");
  has(norm(checklist), "Off-repo actions are listed in section 14 and absent from the implementation prompt.", "Checklist");
});
test("FR-8 Error mid-chain: auth and credit/server rows record the state, keep reports, never retry blindly", () => {
  const e = norm(errors);
  has(e, "If the 2C.1 connection check fails (OAuth not completed), record `OpenSEO: not determined — <reason>`, tell the user to complete the OAuth prompt, and continue without the bridge.", "Error Handling");
  has(e, "If OpenSEO is out of credits, auth expires, or a server error occurs after the connection check, record `OpenSEO: stopped at <step> — <reason>`, keep every report already saved, do not retry a paid call blindly, and complete Phases 1\u20135.", "Error Handling");
  const rows = errors.split("\n").filter((l) => l.startsWith("- If ")).map(norm);
  const nd = rows.find((l) => l.includes("`OpenSEO: not determined"));
  const st = rows.find((l) => l.includes("`OpenSEO: stopped at"));
  assert.ok(nd && st, "an OpenSEO Error Handling row is missing");
  assert.ok(st.includes("auth expires"), "auth expiry is not in the `stopped at` row");
  assert.ok(!/auth expir/.test(nd), "auth expiry is in the `not determined` row");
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
