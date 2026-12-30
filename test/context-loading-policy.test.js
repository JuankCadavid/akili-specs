// @akili-spec changes/context-loading-policy
"use strict";

// One test per clause. Each reads only the line or section that owns the rule.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SPEC = "@akili-spec changes/context-loading-policy";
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
// A named clause test: every needle must sit in the one line `get` returns.
const clause = (name, get, needles) => test(`${SPEC} ${name}`, () => hasAll(get(), needles));

// ---------------------------------------------- T1: the craft and polish record

const bridge = (...p) => read(".claude", "skills", "impeccable-bridge", ...p);
const routing = () => bridge("references", "design-routing.md");
const record = () => section(routing(), "Craft and polish record");
const established = () => section(routing(), "Established system");
const inRecord = (opener) => () => line(record(), opener);
const inEstablished = (opener) => () => line(established(), opener);
const step4 = () => section(read(".claude", "commands", "akili-constitution.md"), "Step 4: Create or Enhance the UX/UI Design Document");

clause("3a: the constitution reads both files once and records their checks", () => line(step4(), "**Record the craft and polish checks.**"), [
  "With skill source `vendored` or `user-installed`, once the tokens are settled, read Impeccable's `craft-floor.md` and `polish.md` once and write a *Craft and Polish Checks* subsection under *Design Tokens*",
  "Later UI tasks use it instead of reading the two files again",
  "It gets no `Compared:` line here: the first UI task compares it",
  "An existing section whose `Source:` line differs from the skill source Step 0 names is written again, without that line",
  "With skill source `missing`, write none",
]);

test(`${SPEC} 3b: with no current record the design approves it and the first UI task writes it`, () => {
  hasAll(inRecord("- **Who writes it.**")(), [
    "When a UI spec finds it absent or not current, the spec's `design.md` approves writing it and the first UI task writes it",
  ]);
  hasAll(inRecord("- **How it reaches that task.**")(), [
    "`/akili-specify` puts the record in the task's Scope and the comparison in its Done criteria, with `Review: full`",
    "No other task changes the record",
  ]);
  hasAll(line(section(routing(), "Design route line"), "**Record.**"), [
    "When the project has no current *Craft and polish record*, the spec's first UI task also carries what that section lists for its Scope, Done criteria and `Review` value",
  ]);
  hasAll(line(section(bridge("SKILL.md"), "Phase map"), "| Craft and polish checks |"), [
    "`/akili-specify` design when the record is absent or not current",
    "the first UI task that finds it absent, not current or not yet compared writes or compares it, and `/akili-specify` puts that in the task",
  ]);
});

test(`${SPEC} 3c: the record names its source and holds every item of both files`, () => {
  hasAll(inRecord("- **Head lines.**")(), [
    "`Source: <skill source>; items: craft-floor <n>, polish <n>`",
    "Then `Compared: <spec path> <task ID>`, written only by the task that compares the record",
  ]);
  hasAll(inRecord("- **One line per item**")(), [
    "Where the design sets a value, the line names the token or section and does not copy the value, so a token change needs no new record",
    "The lines take no clause ID",
    "An item is every sentence, from the first line to the last, that tells the reader to do, check, ask or avoid something",
    "The lists below name the parts that are easy to miss; they do not limit the rule",
  ]);
  hasAll(inRecord("- **One line per item**")(), ["of both files", "An item that does not apply reads `n/a — <reason>`; none is left out"]);
  hasAll(inRecord("  - `craft-floor.md`:")(), [
    "what a pinned brief or a committed world overrides, and that a ban is never overridden",
    "what to do when the design hook is active",
    "every item of *Verify*, how to look at the render, and what to use when the app cannot run",
    "what `default` and `ban` mean, and every item of *Refuse* with its mark",
    "the closing rule",
  ]);
  hasAll(inRecord("  - `polish.md`:")(), [
    "the limits before section 1 (refinement, never a redesign; a detector result is no proof of quality; inspect the rendered page and the real path)",
    "what to read first, the drift classes, the level to fix at, and when to ask",
    "the evidence to gather, with its measurement and prior-critique commands and when each one runs",
    "the triage order",
    "every item of the whole-path pass",
    "no second detector pass under a hook",
    "which exceptions may stay",
    "when a critique snapshot is closed",
  ]);
});

test(`${SPEC} 3c: the record is compared before use, and a rewrite is compared again`, () => {
  hasAll(inRecord("- **Who writes it.**")(), [
    "A record that lacks only its `Compared:` line is compared, not written again",
    "Any write, rewrite or merge of the record removes that line; only a new comparison adds it",
  ]);
  hasAll(inRecord("- **Who compares it.**")(), [
    "The first UI task that finds no `Compared:` line, the task that wrote the record included",
    "Its Implementer compares the record item by item, adds what is missing and writes the line; its Reviewer makes the same comparison",
  ]);
});

test(`${SPEC} 3d: a current record replaces the two files, and anything else means read them`, () => {
  hasAll(inEstablished("- **`craft-floor.md` and `polish.md`:**")(), [
    "each is skipped only when the *Craft and polish record* (below) is current and the brief names its section; the Implementer reads that section instead",
    "With no section named, read the file",
  ]);
  hasAll(inRecord("- **Current** means:")(), [
    "`Source:` equals the value Step 0 names now",
    "that value has a version and is not marked modified",
    "the item lines match the two counts",
    "the committed file has a `Compared:` line",
    "A task is committed only after its review, so a line still in the working tree does not count, and a waived review removes the line",
    "The Leader checks this once per spec, after its first UI task closes",
    "Anything else is not current: read the files",
  ]);
});

clause("3e: the polish pass and every check stay owed", inEstablished("- **Still owed:**"), [
  "**Still owed:**",
  "the `polish` pass at its limit",
  "every check in the task's Verification",
]);

// The vendored folder itself is locked by test/impeccable-vendor.test.js.
test(`${SPEC} 5a: templates, size routing, the pre-deploy gate and Impeccable carry none of the record rules`, () => {
  const references = ["size-routing.md", "pre-deploy-gate.md"].map((f) => [".claude", "skills", "software-architect", "references", f]);
  const personas = ["leader.md", "implementer.md", "reviewer.md", "tester.md"].map((f) => [".claude", "templates", f]);
  const vendored = ["craft-floor.md", "polish.md"].map((f) => [".claude", "skills", "impeccable", "reference", f]);
  [...references, ...personas, ...vendored].forEach((file) => {
    const text = read(...file);
    [/craft and polish (record|checks)/i, /Compared:/].forEach((term) => assert.doesNotMatch(text, term, `${file.at(-1)} mentions ${term}`));
  });
});

// The record's content list names these parts. An Impeccable upgrade that renames one turns this red.
test(`${SPEC} 3c: the shipped Impeccable files still have the parts the record lists`, () => {
  const file = (name) => read(".claude", "skills", "impeccable", "reference", name);
  const headings = (text) => text.split("\n").filter((l) => /^## /.test(l));
  const craft = file("craft-floor.md");
  assert.deepEqual(headings(craft), ["## Verify", "## Refuse"]);
  const verify = [...section(craft, "Verify").matchAll(/^- \*\*([^*]+):\*\*/gm)].map((m) => m[1]);
  assert.deepEqual(verify, ["Contrast", "Depth", "Spacing", "Type", "Motion", "States", "Browser surfaces", "Copy", "Coverage"]);
  assert.deepEqual(headings(file("polish.md")), [
    "## 1. Establish the system",
    "## 2. Gather the evidence",
    "## 3. Triage",
    "## 4. Polish the whole path",
    "## 5. Verify and finish",
  ]);
});

// ---------------------------------------------- T1: docs pages

clause("docs impeccable-bridge page: who writes and compares the record, and what later tasks read", () => line(section(read("docs", "skills", "impeccable-bridge.md"), "Build route"), "The design file records"), [
  "the craft-floor and `polish` checks",
  "`/akili-constitution` Step 4 writes it; when it is absent or not current, a UI spec's first UI task writes it",
  "The first UI task that finds it not yet compared checks it item by item against both files, and so does that task's Reviewer",
  "The record counts only once that comparing task is reviewed and committed",
  "reads the record's section instead of the two files",
]);
clause("docs constitution page: the design file records the checks", () => line(section(read("docs", "commands", "akili-constitution.md"), "Outputs"), "- `docs/ux-ui/design.md`"), [
  "Step 4 also records the craft-floor and `polish` checks in it",
  "The constitution writes the record and does not compare it: the first UI task and its Reviewer compare it with both files",
  "later UI tasks then read the record's section instead of the two files",
]);

// ---------------------------------------------- T2: the policy, its links and the release note

const ARCH = [".claude", "skills", "software-architect"];
const policyPath = [...ARCH, "references", "context-loading.md"];
const policy = () => read(...policyPath);
const rule = (n) => () => line(section(policy(), "Rules"), `${n}. **`);
const command = (name) => read(".claude", "commands", `${name}.md`);
const PHASES = ["Specify", "Execute", "Validate"];

// The data rows of a phase table, each as { column name: cell }.
function rows(phase) {
  const table = section(policy(), phase).split("\n").filter((l) => l.startsWith("|"));
  const cells = (l) => l.split("|").slice(1, -1).map((c) => c.trim());
  const head = cells(table[0]);
  return table.slice(2).map((l) => Object.fromEntries(cells(l).map((c, i) => [head[i], c])));
}

const LOADED = {
  Specify: ["Baseline documents, related specs", "`size-routing.md`", "`pre-deploy-gate.md`", "`specify-modes.md`", "`specify-premise-ledger.md`",
    "`specify-verification.md`", "`software-architect`", "`impeccable-bridge` and Impeccable", "Any other skill or reference"],
  Execute: ["Baseline and spec documents", "`leader.md`; worker personas", "`execute-exceptions.md`, `execute-hosts.md`", "`size-routing.md`",
    "`pre-deploy-gate.md`", "`pre-deploy-gate.md`", "Root guides; TRD, UX/UI design and spec", "Skills", "`impeccable-bridge`, Impeccable", "The brief", "The diff and the cited sections",
    "`pre-deploy-gate.md`", "Anything else", "Any other skill or reference"],
  Validate: ["Baseline, spec and test report", "`pre-deploy-gate.md`", "`size-routing.md`", "`impeccable-bridge`; Impeccable's `critique` and `audit`", "Any other skill or reference"],
};

test(`${SPEC} 1a: each phase table states what is loaded, when, how much and who owns it`, () => {
  PHASES.forEach((phase) => {
    assert.deepEqual(rows(phase).map((r) => r.Loaded), LOADED[phase], `${phase} rows`);
    rows(phase).forEach((r) => ["When", "How much", "Owner"].forEach((c) => assert.ok(r[c], `${phase}, ${r.Loaded}: empty ${c}`)));
  });
  assert.deepEqual([...new Set(rows("Execute").map((r) => r.Role))], ["Leader", "Implementer", "Reviewer", "All"]);
});

test(`${SPEC} 1a: every phase has a catch-all row for what no row names`, () => {
  PHASES.forEach((phase) => {
    const last = rows(phase).at(-1);
    assert.deepEqual(
      ["Loaded", "When", "How much", "Owner"].map((c) => last[c]),
      ["Any other skill or reference", "The step that names it", "As that step says", "That step"],
      phase
    );
  });
});
clause("1a: with no skill source the bridge's fallback replaces the Impeccable table", () => line(section(policy(), "Impeccable"), '"In full" means'), [
  "With skill source `missing`, use the bridge's fallback instead of this table",
]);
clause("1a: a later UI task keeps what *Still owed* lists", () => line(section(policy(), "Impeccable"), "| Later UI task, *Established system* holds, and the brief names a current record"), [
  "the record's section, and what its *Still owed* line lists",
]);

clause("1b: a methodology reference is read once per run, not once per task", rule(2), [
  "A run is one command in one session",
  "when its trigger first fires",
  "For later tasks use what is in context",
]);
clause("1c: when a reference is read again, and never from memory", rule(3), [
  "the file changed, another section is needed, or you must quote its exact words",
  "After compaction, or in a cleared or resumed session",
  "every section whose trigger already fired for the open work",
  "never work from memory",
]);
test(`${SPEC} 1d: the owner wins, and a saved read skips nothing`, () => {
  hasAll(rule(5)(), ["Where this file and an owner differ, the owner's text applies"]);
  hasAll(rule(6)(), ["Reading less never means checking less"]);
});
test(`${SPEC} 1e: without the file a command continues with its own rules`, () => {
  hasAll(line(policy(), "The session that runs a command"), ["If this file cannot be read, use the command's own rules"]);
  ["specify", "execute", "validate"].forEach((c) => hasAll(line(command(`akili-${c}`), "**Token Optimization"), ["if missing, continue"]));
});

test(`${SPEC} 2a: the skill, the flow page and the skill page link the policy`, () => {
  hasAll(line(read(...ARCH, "SKILL.md"), "| What each phase and role loads"), ["`references/context-loading.md`"]);
  hasAll(line(section(read("docs", "flow.md"), "Context Loading Policy"), "**Each file is loaded once"), [
    "](../.claude/skills/software-architect/references/context-loading.md)",
  ]);
  hasAll(section(read("docs", "skills", "software-architect.md"), "Context Loading Policy"), [
    "](../../.claude/skills/software-architect/references/context-loading.md)",
  ]);
});

for (const [name, phase, step] of [["specify", "Specify", "Step 0: Setup"], ["execute", "Execute", "Step 0: Load Context"], ["validate", "Validate", "Phase 0: Load Context"]]) {
  test(`${SPEC} 2b: /akili-${name} points at its sections once, at its first step`, () => {
    const pointer = line(section(command(`akili-${name}`), step), "**Token Optimization");
    hasAll(pointer, [`\`software-architect/references/context-loading.md\`, sections *Rules*, *${phase}* and, for UI work, *Impeccable*, read once now`]);
    assert.equal(command(`akili-${name}`).split("context-loading.md").length, 2, "named once");
    const headings = policy().split("\n");
    ["Rules", phase, "Impeccable"].forEach((s) => assert.ok(headings.includes(`## ${s}`), `no section ## ${s}`));
  });
}

const reviewerRow = (loaded) => () => line(section(policy(), "Execute"), `| Reviewer | ${loaded} |`);
test(`${SPEC} 4a: the Reviewer gets an inline brief and reads the diff and cited sections first`, () => {
  hasAll(reviewerRow("The brief")(), ["In the spawn message", "Requirement IDs, changed files, verification summary", "path, heading and line range"]);
  hasAll(reviewerRow("The diff and the cited sections")(), ["| First |", "The diff, then each cited section at the source"]);
});
clause("4b: the reading order does not limit the audit", reviewerRow("Anything else"), ["This limits the reading, never the audit"]);

// NFR-1 byte limits. The two commands are already under theirs at the base.
const bytes = (file) => Buffer.byteLength(read(...file), "utf8");
test(`${SPEC} NFR-1: the two commands stay under their caps`, () => {
  assert.ok(bytes([".claude", "commands", "akili-execute.md"]) < 58816);
  assert.ok(bytes([".claude", "commands", "akili-specify.md"]) < 62289);
});
test(`${SPEC} NFR-1: the policy stays at or under 7,500 bytes`, () => assert.ok(bytes(policyPath) <= 7500));

test(`${SPEC} NFR-3: the CHANGELOG entry states the change and claims no separate gain`, () => {
  const title = "- **One context loading policy, and Impeccable's two checklists recorded once";
  const release = read("CHANGELOG.md").split(/^## /m).find((s) => s.includes(title));
  assert.ok(release, "no CHANGELOG section holds the entry");
  const entry = release.slice(release.indexOf(title)).split(/\n(?=- |#)/)[0];
  hasAll(entry, [
    "It was first measured in benchmark run r3, together with the change above, and is part of r5; no separate gain is known.",
    "references/context-loading.md",
    "read once per run",
    "After compaction",
    "`impeccable-bridge` 2.4",
    "`/akili-constitution` Step 4",
    "existing projects get it with their next UI spec",
    "It counts once that task is reviewed and committed",
    "**What does not change.**",
    "`akili update`",
  ]);
});

test(`${SPEC} 5a: rule 6 of the policy names each protected gate`, () => {
  hasAll(rule(6)(), [
    "non-author evidence re-run", "pre-review gate", "Reviewer on a different model", "review-skip conditions", "review-always override",
    "LITE gate and its Reviewer", "pre-deploy gate", "deploy target check", "detector", "`polish` pass", "task's Verification",
    "3-attempt ceiling", "hard stops", "user's approvals",
  ]);
});

// The protections themselves; the exact wording is locked by test/full-loop-performance.test.js (6a, 6c).
test(`${SPEC} 5a: the skip table, the re-run, the ceiling, LITE and the 15 controls still stand`, () => {
  const execute = command("akili-execute");
  const step = section(execute, "2.3 — Spawn Reviewer");
  const keys = step.split("\n").map((l) => (l.match(/^\| ([1-5a-g]) \|/) || [])[1]).filter(Boolean);
  assert.equal(keys.join(""), "12345abcdefg");
  assert.match(step, /re-run is never waived/);
  assert.match(execute, /ceiling of \*\*3 rework attempts\*\*/);
  const reference = (f) => read(...ARCH, "references", f);
  const criteria = section(reference("size-routing.md"), "LITE gate").split("\n").map((l) => (l.match(/^\| (L\d) \|/) || [])[1]).filter(Boolean);
  assert.deepEqual(criteria, ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"]);
  hasAll(line(section(reference("size-routing.md"), "Execute steps"), "| Step 2.3, *Review intensity* |"), [
    "every attempt gets a Reviewer, and no task closes with `REVIEW_SKIPPED`",
  ]);
  const controls = section(reference("pre-deploy-gate.md"), "Controls").split("\n").filter((l) => /^\| [A-Z]?\d/.test(l));
  assert.equal(controls.length, 15);
});

// [phase, Owner cell, file, the lines that must start in that file]. "That step" points at no one place.
const specifyCmd = ".claude/commands/akili-specify.md";
const executeCmd = ".claude/commands/akili-execute.md";
const validateCmd = ".claude/commands/akili-validate.md";
const OWNERS = [
  ["Specify", "`/akili-specify` Step 0", specifyCmd, ["### Step 0"]],
  ["Specify", "*LITE Profile*", specifyCmd, ["### LITE Profile"]],
  ["Specify", "*Deployed Surface Mode*", specifyCmd, ["### Deployed Surface Mode"]],
  ["Specify", "The mode's paragraph, or that step", specifyCmd, ["### Video Mode", "### AI Agent Mode", "### Deployed Surface Mode", "### Bug Mode"]],
  ["Specify", "Step 2.2", specifyCmd, ["#### Step 2.2"]],
  ["Specify", "Step 3.2", specifyCmd, ["#### Step 3.2"]],
  ["Specify", "Step 2.1", specifyCmd, ["#### Step 2.1"]],
  ["Specify", "That step", specifyCmd, []],
  ["Execute", "`/akili-execute` Step 0", executeCmd, ["### Step 0"]],
  ["Execute", "Step 0", executeCmd, ["### Step 0"]],
  ["Execute", "*Reference files*", executeCmd, ["**Reference files.**"]],
  ["Execute", "*LITE Profile*", executeCmd, ["### LITE Profile"]],
  ["Execute", "Step 2.1, *Deploy target check*", executeCmd, ["#### 2.1 ", "- **Deploy target check:**"]],
  ["Execute", "`implementer.md` item 1", ".claude/templates/implementer.md", ["1.  **"]],
  ["Execute", "Bridge, *UI Implementer*", ".claude/skills/impeccable-bridge/SKILL.md", ["#### UI Implementer"]],
  ["Execute", "Step 2.3", executeCmd, ["#### 2.3 "]],
  ["Execute", "`reviewer.md` item 1", ".claude/templates/reviewer.md", ["1.  **"]],
  ["Execute", "`size-routing.md`, *Live software* and *Close*", ".claude/skills/software-architect/references/size-routing.md", ["### Live software", "### Close"]],
  ["Execute", "`size-routing.md`, *Execution* and *Live software*", ".claude/skills/software-architect/references/size-routing.md", ["### Execution", "### Live software"]],
  ["Execute", "That step", executeCmd, []],
  ["Validate", "`/akili-validate` Phase 0", validateCmd, ["### Phase 0"]],
  ["Validate", "Phase 0", validateCmd, ["### Phase 0"]],
  ["Validate", "Phase 5", validateCmd, ["### Phase 5"]],
  ["Validate", "That step", validateCmd, []],
];

test(`${SPEC} 1a: every Owner the policy names exists where it points`, () => {
  PHASES.forEach((phase) => {
    const named = [...new Set(rows(phase).map((r) => r.Owner))].sort();
    assert.deepEqual(named, OWNERS.filter((o) => o[0] === phase).map((o) => o[1]).sort(), `${phase}: Owner column and table differ`);
  });
  OWNERS.forEach(([, owner, file, anchors]) => {
    const lines = read(...file.split("/")).split("\n");
    anchors.forEach((a) => assert.ok(lines.some((l) => l.startsWith(a)), `${owner}: ${file} has no line starting "${a}"`));
  });
  hasAll(section(policy(), "Impeccable"), ["`references/design-routing.md` → *Craft and polish record*"]);
  record();
});

// An anchor that exists does not show the rule is there. For each row about a gate, a review or LITE,
// the owner's own text must name the loaded file or the rule.
const sizeRouting = () => read(...ARCH, "references", "size-routing.md");
const inSize = (heading) => () => section(sizeRouting(), heading);
const inCommand = (name, heading) => () => section(command(name), heading);
// Item 1 of a persona: from its opener to the end of its marked block.
const item1 = (persona) => () => read(".claude", "templates", `${persona}.md`).split("\n1.  **")[1].split("<!-- /akili:section")[0];
const HOLDS = [
  ["Specify", "`size-routing.md`", "*LITE Profile*", [[inCommand("akili-specify", "LITE Profile"), ["size-routing.md"]]]],
  ["Specify", "`pre-deploy-gate.md`", "*Deployed Surface Mode*", [[inCommand("akili-specify", "Deployed Surface Mode"), ["pre-deploy-gate.md", "*When it applies*"]]]],
  ["Execute", "`size-routing.md`", "*LITE Profile*", [[inCommand("akili-execute", "LITE Profile"), ["size-routing.md", "*Execution*", "*Close*", "*Live software*"]]]],
  ["Execute", "`pre-deploy-gate.md`", "Step 2.1, *Deploy target check*", [
    [() => line(command("akili-execute"), "- **Deploy target check:**"), ["pre-deploy-gate.md", "*Traffic*", "*Classify rule*"]],
  ]],
  ["Execute", "`pre-deploy-gate.md`", "`size-routing.md`, *Live software* and *Close*", [
    [inSize("Live software"), ["`pre-deploy-gate.md`", "last task"]],
    [inSize("Close"), ["`pre-deploy-gate.md`", "*Classify rule*"]],
  ]],
  ["Execute", "`pre-deploy-gate.md`", "`size-routing.md`, *Execution* and *Live software*", [
    [inSize("Execution"), ["`pre-deploy-gate.md`", "*Classify rule*", "every LITE spec"]],
    [inSize("Live software"), ["`pre-deploy-gate.md`", "That Reviewer"]],
  ]],
  ["Execute", "The brief", "Step 2.3", [[inCommand("akili-execute", "2.3 — Spawn Reviewer"), ["the whole brief, in the spawn message"]]]],
  ["Execute", "The diff and the cited sections", "`reviewer.md` item 1", [[item1("reviewer"), ["**git diff**", "**at the source**"]]]],
  ["Execute", "Anything else", "`reviewer.md` item 1", [[item1("reviewer"), ["Do not request or read full source files unless absolutely necessary"]]]],
  ["Validate", "`pre-deploy-gate.md`", "Phase 0", [[inCommand("akili-validate", "Phase 0: Load Context"), ["pre-deploy-gate.md", "Deployed Surface row"]]]],
  ["Validate", "`size-routing.md`", "Phase 0", [[inCommand("akili-validate", "Phase 0: Load Context"), ["size-routing.md", "REVIEW_WAIVED", "*Close*", "*LITE gate*"]]]],
  ["Validate", "`impeccable-bridge`; Impeccable's `critique` and `audit`", "Phase 5", [[inCommand("akili-validate", "Phase 5: Quality Audit"), ["`critique`", "`audit`"]]]],
];

test(`${SPEC} 1a: each gate, review and LITE row names an owner whose text holds the rule`, () => {
  HOLDS.forEach(([phase, loaded, owner, texts]) => {
    assert.ok(rows(phase).some((r) => (r.Loaded ?? "") === loaded && r.Owner === owner), `${phase}: no row ${loaded} / ${owner}`);
    texts.forEach(([get, needles]) => hasAll(get(), needles));
  });
});

test(`${SPEC} links: every relative link in the two new docs sections resolves`, () => {
  [["docs", "flow.md"], ["docs", "skills", "software-architect.md"]].forEach((file) => {
    const targets = [...section(read(...file), "Context Loading Policy").matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    assert.ok(targets.length > 0, `${file.join("/")}: no link`);
    targets.forEach((target) => {
      const [to, anchor] = target.split("#");
      const resolved = path.join(ROOT, ...file.slice(0, -1), to);
      assert.ok(fs.existsSync(resolved), `${file.join("/")}: broken link ${target}`);
      if (!anchor) return;
      const slugs = fs.readFileSync(resolved, "utf8").split(/\r?\n/).filter((l) => /^#+ /.test(l))
        .map((l) => l.replace(/^#+ /, "").toLowerCase().replace(/[^\w\- ]/g, "").replace(/ /g, "-"));
      assert.ok(slugs.includes(anchor), `${file.join("/")}: no heading for ${target}`);
    });
  });
});
