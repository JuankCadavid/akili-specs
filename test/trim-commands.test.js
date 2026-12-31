// @akili-spec changes/trim-commands-and-review-intensity
//
// FR-1 / FR-2 / NFR-1: text moved out of a command into a Reference is read at a
// stated moment, none of it is lost or duplicated, and the command stays small.
//
// The base commands are frozen byte copies in test/fixtures/trim-base/ (CI
// checkouts are shallow, so git history is not read).
//
// Falsifier hook: TRIM_COMMANDS_TEST_ROOT points the tests at a scratch copy of
// the repo files so a mutation can run without touching the tree.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.TRIM_COMMANDS_TEST_ROOT || path.join(__dirname, "..");
const REF_DIR = "software-architect/references/";
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8").replace(/\r\n/g, "\n");

// Base lines that were rewritten on purpose instead of moved. Closed list: each
// row is { command, line, reason, file, now }, with `line` byte-exact from the
// base and `now` the text in `file` that carries its obligation today.
const INTENDED_REWRITES = JSON.parse(read("test", "fixtures", "trim-base", "rewrites.json"));

// Clauses of the *Reference files* paragraph shared by every trimmed command;
// each entry adds its own re-entry and scope wording.
const REFERENCE_PARAGRAPH = [
  "**Reference files.**",
  "Read the named section when its trigger fires, or earlier when another step cites its rules.",
  "cannot be read, stop that path, name the file and `akili update`, and do not continue from memory.",
];

// One entry per trimmed command. A site is one place text moved out of: `name`
// is the line prefix that must remain, `end` closes the site's region, `rule`
// is the hard rule (or rules) that must stay inside it, and `pointer` is the
// trigger, Reference, section and moment that must stay there.
const COMMANDS = [
  {
    command: "akili-specify",
    maxBytes: 62289,
    paragraph: [
      "A session that enters at a later phase, or resumes a task, first reads every section whose trigger has already passed and that applies",
      "Any other file in that folder keeps the missing-file rule stated where it is cited.",
    ],
    refs: ["specify-modes.md", "specify-premise-ledger.md", "specify-verification.md"],
    sites: [
      {
        name: "### Bug Mode",
        end: /^#{1,4} /,
        rule: "never specify a fix for a guessed cause, and at least one task adds a regression test, red before the fix and green after",
        pointer: ["When the spec is a bug, read ", "specify-modes.md", "Bug Mode", "before writing `requirements.md`"],
      },
      {
        name: "   - When the source is a generated mockup",
        end: /^   - /,
        pointer: [
          "When the source is a generated mockup (under `docs/specs/$SPEC_PATH/mockup/` or `.stitch/`, from Stitch, Claude Design or OpenDesign), read ",
          "specify-modes.md",
          "Visual Reference",
          "and load it that way",
        ],
      },
      {
        name: "**Scope Chunking:**",
        end: /^#{1,4} /,
        pointer: ["When you propose a split, read ", "specify-modes.md", "Spec Family", "before you order the parts or create any folder"],
      },
      {
        name: "Use additional stack skills as needed",
        end: /^$/,
        pointer: ["When the project has no Skill Map, read ", "specify-modes.md", "Stack Skills", "and select them as it says"],
      },
      {
        name: "- **Rules text:**",
        end: /^- /,
        pointer: [
          "When the spec changes text that other agents execute (a command, a persona, a skill, a template), read ",
          "specify-modes.md",
          "Rules Text",
          "before writing `design.md`",
        ],
      },
      {
        name: "#### Step 2.3",
        end: /^#{1,4} /,
        rule: "**Every design decision that reverts behavior already delivered gets one cheap challenge before it reaches `tasks.md`.**",
        pointer: ["When the trigger fires and the skip does not apply, read ", "specify-modes.md", "Reversion Challenge", "run the challenge, and record its answer next to the DD"],
      },
      {
        name: "### Video Mode",
        end: /^#{1,4} /,
        pointer: ["When `Deliverable: video`, read ", "specify-modes.md", "Video Mode", "before writing `requirements.md`"],
      },
      {
        name: "### AI Agent Mode",
        end: /^#{1,4} /,
        rule: "Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces",
        pointer: ["When `AI Agent: yes`, read ", "specify-modes.md", "AI Agent Mode", "before writing `requirements.md`"],
      },
      {
        name: "### Deployed Surface Mode",
        end: /^#{1,4} /,
        rule: "Detect and record the row on every spec; while the mode is `yes`, no phase gate passes while missing the items that phase produces",
        pointer: ["When `Deployed Surface: yes`, read ", "specify-modes.md", "Deployed Surface Mode", "before writing `requirements.md`"],
      },
      {
        name: "- **Premise Ledger.**",
        end: /^- /,
        rule: "the section is mandatory, and an absent one is never an empty state",
        pointer: ["Read ", "specify-premise-ledger.md", "Premise Ledger", "at the start of Phase 2, before Step 2.1"],
      },
      {
        name: "  **Falsifiability**",
        end: /^- /,
        rule: "every check names an input that makes it fail, run before it is claimed",
        pointer: ["Read ", "specify-verification.md", "Falsifiability", "at the start of Step 3.2"],
      },
      {
        name: "- **a presence-assertion is not a behavioral proof** (*Falsifiability*)",
        end: /^- /,
        rule: [
          "the task records what that assertion cannot prove and names the check that proves the behavior itself",
          "a property the harness cannot evaluate is an explicit gap",
        ],
      },
    ],
  },
  {
    command: "akili-execute",
    maxBytes: 58816,
    refs: ["execute-exceptions.md", "execute-hosts.md"],
    // Named in the paragraph, but not a Reference.
    otherFiles: ["execution.md"],
    paragraph: [
      "live in `software-architect/references/`",
      "A session that resumes a `[~]` task first reads each section whose trigger already fired for that task, as `execution.md` shows.",
      "One exception: when the dispatch section cannot be read, use the persona prompt.",
      "Any other file in that folder keeps the missing-file rule stated where it is cited.",
    ],
    sites: [
      {
        name: "- **Other hosts** (Antigravity, Codex, Cursor, Grok CLI)",
        end: /^$/,
        rule: "Spawn the named wrapper when the project has one for that role; otherwise use the persona prompt.",
        pointer: ["(Antigravity, Codex, Cursor, Grok CLI): before dispatching, read ", "execute-hosts.md", "Dispatch"],
      },
      { name: "**Runtime-failure fallback (per role):**", end: /^$/ },
      {
        name: "4. **Parallel Execution:**",
        end: /^#{1,4} /,
        rule: ["Run the first eligible task by document order.", "Default 2, never more than 4."],
        pointer: ["When several are completely independent, read ", "execute-exceptions.md", "Parallel", "before spawning more than one Implementer"],
      },
      {
        name: "- **Environment-dependent verification:**",
        end: /^- /,
        rule: "run its pre-check now, before spawning the Implementer",
        pointer: ["when the verification needs a running stack, read ", "execute-exceptions.md", "Environment"],
      },
      {
        name: "   - **execute-time spec edits:**",
        end: /^\*\*Review lens modes/,
        rule: [
          "Each edited section is a named conformance check in this brief and the next one",
          "an edit that changes an approved requirement's meaning is a Pivot",
        ],
        pointer: ["when the Leader made any since the previous PASS, read ", "execute-exceptions.md", "Edits"],
      },
      {
        name: "  - **Copied or generated files:**",
        end: /^ {0,2}- /,
        rule: "With no recorded source or generator command it counts as authored.",
        pointer: ["When a file was copied or generated, read ", "execute-exceptions.md", "Budget"],
      },
      {
        name: "**Accounting rule:**",
        end: /^\*\*Delegation Thresholds/,
        rule: ["The event consumes no attempt.", "The Leader never does the Reviewer's work, and a waiver needs the user."],
        pointer: ["On a runtime event, read ", "execute-exceptions.md", "Events"],
      },
      {
        name: "**Checkpoint report.**",
        end: /^When the Implementer/,
        rule: [
          "Do not re-run evidence or spawn a Reviewer on it; spawn a fresh Implementer.",
          "A task gets at most 2 checkpoints, and a third is a HALT.",
        ],
        pointer: ["When a report starts with `STATUS: CHECKPOINT`, read ", "execute-exceptions.md", "Checkpoint"],
      },
      {
        name: "**Pre-review gate.**",
        end: /^\*\*Checkpoint report/,
        rule: ["No Reviewer is spawned before the checks are green.", "Until its row allows it, spawn no Reviewer.", "Never repeat a valid red until it passes."],
        pointer: ["a run was spoiled or a Verifier died, read ", "execute-exceptions.md", "Gate"],
      },
      {
        name: "0. **Checks the report",
        end: /^1\. /,
        rule: ["- **Names a blocker** → `[~]` and escalate", "At most 2 continuations per task; one consumes no attempt."],
        pointer: ["When it names no blocker, read ", "execute-exceptions.md", "Continuation", "before acting on it"],
      },
      {
        name: "- **Budget Tripwire:**",
        end: /^- /,
        rule: ["**stop and escalate to the user**", "A task outside the approved `tasks.md` always stops the run."],
        pointer: [
          "When a total passes its estimate, a tripwire number is recorded, the budget has one undivided line number, the run stops on the budget, or the user approves an amendment, a pivot or a new estimate, read ",
          "execute-exceptions.md",
          "Budget",
        ],
      },
      {
        name: "5. **Constitution Impact Check:**",
        end: /^#{1,4} /,
        rule: "append its `## Constitution Impact: <Task ID>` block to `execution.md`",
        pointer: ["When the task created a new module/package, moved a module boundary, or changed a module's public surface, read ", "execute-exceptions.md", "Impact"],
      },
      {
        name: "- **Effort Ceiling:**",
        end: /^- /,
        rule: "Never use a Reviewer weaker than the Implementer or on the same model.",
        pointer: ["when a rework retry finds the Implementer already at `xhigh` on T2, read ", "execute-exceptions.md", "Ceiling"],
      },
      {
        name: "**Write the evidence before the checkbox",
        end: /^3\. /,
        rule: ["always write `execution.md` first", "Answer a hook block by writing the evidence, never by a workaround."],
        pointer: ["When a `[x]` write is blocked, read ", "execute-exceptions.md", "Order"],
      },
      {
        name: "### Step 4: HALT",
        end: /^#{1,4} /,
        rule: [
          "Mark the task `[~]`, record the HALT, ask the user, and do not advance.",
          "Never restore a path that no task entry accounts for.",
        ],
        pointer: ["On a HALT, read ", "execute-exceptions.md", "HALT", "before restoring anything"],
      },
      {
        name: "**Unattended Mode",
        end: /^\*\*Context checkpoint/,
        rule: ["Never use `/goal` under `gated`.", "Sessions on other hosts run attended."],
        pointer: ["When the user asks for an unattended run, on any host, Claude Code included, read ", "execute-hosts.md", "Unattended"],
      },
      {
        name: "- decisions made",
        end: /^- /,
        rule: "record the edit at the moment it is made",
        pointer: [
          "When a spec document was edited during execution, or a factual correction makes shipped text differ from one, read ",
          "execute-exceptions.md",
          "Forward spec edits",
        ],
      },
      {
        name: "**`## REVIEW_SKIPPED",
        end: /^A `REVIEW_SKIPPED` record/,
        rule: "written by the Leader, before `[x]`",
        pointer: ["When a task closes this way, read ", "execute-exceptions.md", "Skip record", "for the fields it must hold"],
      },
      {
        name: "**`## REVIEW_WAIVED",
        end: /^\*\*`## REVIEW_SKIPPED/,
        rule: ["written by the Leader, before `[x]`", "Write the record before `[x]`, and only with the user's approval."],
        pointer: ["When a waiver is needed, read ", "execute-exceptions.md", "Waiver"],
      },
      {
        name: "- **Pivot Protocol:**",
        end: /^---/,
        rule: ["On a pivot, stop and mark the task `[~]`; it consumes no attempt.", "Resume only after the user approves."],
        pointer: ["On a pivot or any user-approved spec amendment, read ", "execute-exceptions.md", "Pivot"],
      },
    ],
  },
];

const commandText = (entry) => read(".claude", "commands", `${entry.command}.md`);
const baseText = (entry) => read("test", "fixtures", "trim-base", `${entry.command}.md`);
const refPath = (name) => [".claude", "skills", "software-architect", "references", name];

// Non-blank lines of a text, each with the number of times it occurs.
function lineCounts(...texts) {
  const counts = new Map();
  for (const line of texts.join("\n").split("\n")) {
    if (line.trim()) counts.set(line, (counts.get(line) || 0) + 1);
  }
  return counts;
}

function siteRegion(text, site) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.startsWith(site.name));
  assert.notEqual(start, -1, `the command no longer holds the name "${site.name}"`);
  const stop = lines.findIndex((line, i) => i > start && site.end.test(line));
  return lines.slice(start, stop === -1 ? lines.length : stop).join("\n");
}

for (const entry of COMMANDS) {
  const { command } = entry;

  test(`${command}: every base line is in the command or a Reference (FR-2 2a)`, () => {
    const now = lineCounts(commandText(entry), ...entry.refs.map((ref) => read(...refPath(ref))));
    const rewritten = INTENDED_REWRITES.filter((r) => r.command === command);
    for (const r of rewritten) assert.ok(r.reason, `rewrite without a reason: ${r.line}`);
    const excused = new Set(rewritten.map((r) => r.line));
    const lost = [...lineCounts(baseText(entry))]
      .filter(([line, count]) => !excused.has(line) && (now.get(line) || 0) < count)
      .map(([line]) => line);
    assert.deepEqual(lost, [], "base lines lost in the move");
  });

  test(`${command}: the text that replaced each rewritten line is in its file (changes/trim-loop-context FR-3)`, () => {
    // Only files that a reader of this command loads may carry the obligation.
    const own = [`.claude/commands/${command}.md`, ...entry.refs.map((ref) => refPath(ref).join("/"))];
    const base = lineCounts(baseText(entry));
    for (const r of INTENDED_REWRITES.filter((row) => row.command === command)) {
      assert.ok(base.has(r.line), `not a base line: ${r.line}`);
      assert.ok(own.includes(r.file), `${r.file} is not read by ${command}: ${r.line}`);
      assert.ok(r.now && r.now.trim().length > 0, `rewrite without its present text: ${r.line}`);
      assert.ok(read(r.file).includes(r.now), `${r.file} no longer holds "${r.now}", which replaced: ${r.line}`);
    }
  });

  test(`${command}: no moved line is also left in the command (FR-2 2b)`, () => {
    const base = lineCounts(baseText(entry));
    const kept = lineCounts(commandText(entry));
    const moved = lineCounts(...entry.refs.map((ref) => read(...refPath(ref))));
    const twice = [...moved]
      .filter(([line, count]) => base.has(line) && count + (kept.get(line) || 0) > base.get(line))
      .map(([line]) => line);
    assert.deepEqual(twice, [], "lines present both in the command and in a Reference");
  });

  test(`${command}: every Reference path and section it names exists (FR-1 1b)`, () => {
    const text = commandText(entry);
    const paths = [...text.matchAll(new RegExp(`${REF_DIR}([\\w.-]+\\.md)`, "g"))].map((m) => m[1]);
    for (const ref of paths) {
      assert.ok(fs.existsSync(path.join(ROOT, ...refPath(ref))), `${command} names a missing Reference: ${ref}`);
    }
    // Outside the Reference files paragraph, a named file always has a section.
    const body = text.split("\n").filter((line) => !line.startsWith("**Reference files.**")).join("\n");
    for (const ref of entry.refs) {
      const pointers = [...body.matchAll(new RegExp(`\`${REF_DIR}${ref}\`, section \\*([^*]+)\\*`, "g"))];
      assert.ok(pointers.length > 0, `${command} does not point at ${ref} with a section`);
      assert.equal(pointers.length, body.split(ref).length - 1, `${command} names ${ref} without a section`);
      const headings = read(...refPath(ref)).split("\n");
      for (const [, section] of pointers) {
        assert.ok(headings.includes(`## ${section}`), `${ref} has no section "## ${section}"`);
      }
    }
  });

  test(`${command}: the Reference files paragraph precedes Step 0 (FR-1 1c)`, () => {
    const lines = commandText(entry).split("\n");
    const step0 = lines.findIndex((line) => line.startsWith("### Step 0"));
    const paragraph = lines.slice(0, step0).filter((line) => line.trim()).pop();
    for (const clause of [...REFERENCE_PARAGRAPH, ...entry.paragraph]) {
      assert.ok(paragraph.includes(clause), `Reference files paragraph lacks: ${clause}`);
    }
    // The stop rule covers the files this command moved text into, and no other.
    const other = new Set(entry.otherFiles || []);
    const scoped = new Set([...paragraph.matchAll(/`([\w.-]+\.md)`/g)].map((m) => m[1]).filter((n) => !other.has(n)));
    assert.deepEqual([...scoped].sort(), [...entry.refs].sort(), "Reference files paragraph names the wrong files");
  });

  test(`${command}: each pointer states its trigger (FR-1 1b)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      if (!site.pointer) continue;
      const [before, ref, section, moment] = site.pointer;
      const pointer = `${before}\`${REF_DIR}${ref}\`, section *${section}*${moment ? `, ${moment}` : ""}`;
      assert.ok(siteRegion(text, site).includes(pointer), `"${site.name}" lost its trigger: ${pointer}`);
    }
  });

  test(`${command}: each site keeps its name and its hard rule (FR-1 1b, 1d)`, () => {
    const text = commandText(entry);
    for (const site of entry.sites) {
      const region = siteRegion(text, site);
      for (const rule of [].concat(site.rule || [])) {
        assert.ok(region.includes(rule), `"${site.name}" lost its hard rule: ${rule}`);
      }
    }
  });

  test(`${command}: at most ${entry.maxBytes} bytes (NFR-1)`, () => {
    const bytes = Buffer.byteLength(commandText(entry), "utf8");
    assert.ok(bytes <= entry.maxBytes, `${command}.md is ${bytes} bytes, over ${entry.maxBytes}`);
  });
}

// A line the LITE merge extended keeps every base sentence, apart from the ones
// listed here, whose replacement stands beside them. The last eight were
// shortened by changes/trim-loop-context: only a reason or a repeat was dropped.
const LITE_MERGE = "merge of changes/quick-routing-and-lite-profile";
const REPLACED_SENTENCES = {
  "When the proposal leaves it unclear, ask one question and do not guess.": "When the proposal leaves it unclear, or with no proposal the request",
  "It also records the release step: a deploy that opens production traffic, run after `/akili-validate` (*Traffic* in the reference).":
    "It also records the release step: a deploy that opens production traffic, run after `/akili-validate` (*Traffic* in the reference), or for a LITE spec after the LITE close",
  "**Delegation Thresholds (scout research):** Beyond the constitutional docs above, apply the *Delegation Thresholds* from `.agents/leader.md` to source-code exploration in every Explore step of this command — if answering a design question requires reading **4+ full source files**, spawn a scout/Explore subagent with fresh context and consume its conclusions instead of reading the files inline.":
    "**Delegation Thresholds (scout research):** Beyond the constitutional docs above, apply the *Delegation Thresholds* from `.agents/leader.md` in every Explore step of this command: if answering a design question requires reading **4+ full source files**, spawn a scout/Explore subagent with fresh context and use its conclusions instead of reading the files inline.",
  "CodeGraph lookups (rule 7) do not count toward the threshold.":
    "CodeGraph lookups (rule 7) do not count.",
  "Present a clear summary of the generated design on the screen (including the architecture, data models, API endpoints, and main design decisions) so the user can review what was done before deciding.":
    "Present a clear summary of the generated design on the screen (including the architecture, data models, API endpoints, and main design decisions).",
  "Include the **budget** from Step 2.4 and the outcome of any **reversion challenge** from Step 2.3 — both are decisions the user is entitled to overrule.":
    "Include the **budget** from Step 2.4 and the outcome of any **reversion challenge** from Step 2.3.",
  "Print the **Premise Ledger**'s count line as written, and every `UNVERIFIED` row in full — claim, Impact, and the *Settled by* owner — since a row that stays inside the document is a row the user cannot correct.":
    "Print the **Premise Ledger**'s count line as written, and every `UNVERIFIED` row in full: claim, Impact, and the *Settled by* owner.",
  "When any open row carries `High` Impact, recommend **Review Design** and name the rows that drove the recommendation; the recommendation does not gate the menu, and **Continue** stays available because the user may hold knowledge the repository does not.":
    "When any open row carries `High` Impact, recommend **Review Design** and name the rows that drove the recommendation; it does not gate the menu, and **Continue** stays available.",
  "Under `pre-approved` this adds no stop — judgment-day always runs in that mode, so the Premise Ledger is attacked either way.":
    "Under `pre-approved` this adds no stop, because judgment-day always runs in that mode.",
  "- [ ] `requirements.md` names the **defect classes this spec can produce** and maps each to the command that catches it — with any class lacking an automated check either substituted (human check at a HITL pause, or a T6 visual review) or recorded as an accepted risk":
    "- [ ] `requirements.md` names the **defect classes this spec can produce** and maps each to the command that catches it, a substitute (human check at a HITL pause, or a T6 visual review) or an accepted risk",
};

test("LITE merge: each extended base line keeps its other sentences", () => {
  const extended = INTENDED_REWRITES.filter((r) => r.reason.startsWith(LITE_MERGE));
  assert.equal(extended.length, 12);
  for (const { command, line } of extended) {
    const entry = COMMANDS.find((c) => c.command === command);
    const lines = [commandText(entry), ...entry.refs.map((ref) => read(...refPath(ref)))].join("\n").split("\n");
    const sentences = line.split(/(?<=\.\**) /).map((s) => REPLACED_SENTENCES[s] || s);
    assert.ok(
      lines.some((now) => sentences.every((s) => now.includes(s))),
      `no line of ${command} keeps every sentence of: ${line.slice(0, 120)}`
    );
  }
});

// FR-3 / FR-4: one test per clause of the new predicate. Each clause is looked
// for only in the region of the command that owns it.
function region(command, from, to) {
  const lines = read(".claude", "commands", `${command}.md`).split("\n");
  const start = lines.findIndex((line) => line.startsWith(from));
  const stop = lines.findIndex((line, i) => i > start && line.startsWith(to));
  assert.ok(start >= 0 && stop > start, `no region from "${from}" to "${to}" in ${command}`);
  return lines.slice(start, stop).join("\n");
}

// The fields of the skip record moved to the Reference; the site "**`## REVIEW_SKIPPED"
// above pins the pointer that sends the Leader there.
function skipRecord() {
  const [, ...parts] = read(...refPath("execute-exceptions.md")).split(/^## /m);
  const part = parts.find((p) => p.startsWith("Skip record\n"));
  assert.ok(part, 'execute-exceptions.md has no section "Skip record"');
  assert.ok(
    region("akili-execute", "**`## REVIEW_SKIPPED", "A `REVIEW_SKIPPED` record").includes(`\`${REF_DIR}execute-exceptions.md\`, section *Skip record*`),
    "the command no longer points at the skip record's fields"
  );
  return part;
}

const REGIONS = {
  predicate: ["akili-execute", "**Review intensity.**", "**The evidence re-run"],
  rerun: ["akili-execute", "**The evidence re-run", "**Checkpoint report.**"],
  brief: ["akili-execute", "3. Spawns a conformance Reviewer", "**Review lens modes"],
  // The paragraph is one line.
  step5: ["akili-execute", "**Approval Mode (inherited", ""],
  record: skipRecord,
  field: ["akili-specify", "- `Review` — one of", "- done criteria"],
  gate: ["akili-specify", "#### Step 3.3", "Then explicitly ask"],
};

const CLAUSES = [
  ["FR-3 every condition must hold", "predicate", "only when every condition below holds, evaluated by the Leader against the **Implementer's actual report"],
  ["FR-3 condition 1", "predicate", "| 1 | The task's `Falsifier` was **executed against the post-change code and the gate observed red**"],
  ["FR-3 condition 2", "predicate", "| 2 | Every check in the task's Verification is **fully deterministic**"],
  ["FR-3 condition 3", "predicate", "\n| 3 | The task's `Consumers` field reads `none`, or names only test files that the evidence re-run ran green and that this task did not modify |\n"],
  ["FR-3 condition 4 (3d)", "predicate", "\n| 4 | Whoever performs the evidence re-run also confirmed every Done criterion by command, and the result is recorded per criterion. A task with no Done criteria, or with one that needs a reading, fails this condition |\n"],
  ["FR-3 condition 5", "predicate", "\n| 5 | No override below applies |\n"],
  ["FR-3 the field decides, the report proves", "predicate", "The task's `Review` field decides whether the predicate applies; the report, never the field, proves it"],
  ["FR-3 field skip-eligible", "predicate", "\n| `skip-eligible` | The plan expects the predicate to be proved. A claim that fails is reported at the continue gate |\n"],
  ["FR-3 field checklist (3a)", "predicate", "\n| `checklist` | A Reviewer runs unless the predicate is proved. An unproved one is routine and needs no report |\n"],
  ["FR-3 field full and lenses", "predicate", "\n| `full`, `lenses` | Always reviewed |\n"],
  ["FR-3 field absent", "predicate", "\n| absent on one task, or in the whole file | Always reviewed |\n"],
  ["FR-3 override b (3a, 3b, 3g)", "predicate", "\n| b | Fires when the task **changes** an enumeration, contract, exported symbol, selector, DOM hook or event that something outside the task already reads; or when it adds, changes or removes an API request or response, an emitted event, or a stored format or field, whoever reads it, even if nothing does yet; or a package export, CLI flag, exit code or configuration key that users or systems outside the project read. A test file that condition 3 covers is not an outside reader. A new internal symbol whose only readers are later tasks of this spec does not fire it |\n"],
  ["FR-3 override c", "predicate", "\n| c | Fires when the task produces derived evidence that a later gate relies on **without re-running it** |\n"],
  ["FR-3 overrides beat the field (3b)", "predicate", "A conformance Reviewer is spawned, whatever the predicate says, when **any** of these holds"],
  ["FR-3 no waiving on judgment (3e)", "predicate", "The Leader does not substitute its own judgment that a task \"looks simple\" for any condition"],
  ["FR-3 an unproved checklist is not an unearned claim", "predicate", "When a `skip-eligible` claim is **not earned** (an unproved `checklist` is not one)"],
  ["FR-3 Step 5 unproved checklist is routine", "step5", "that turns out **not earned** (unlike an unproved `checklist`, which is routine)"],
  ["FR-3 re-run on every task (3f)", "rerun", "For **every** task, whether or not a conformance Reviewer runs"],
  ["FR-3 re-run never waived (3f)", "rerun", "**The re-run is never waived — by any category, predicate, mode, or approval setting.**"],
  ["FR-4 4a skipped dependency in the brief", "brief", "\n   - **skipped dependencies**: each task this one depends on that closed as `REVIEW_SKIPPED`, named with its files\n"],
  ["FR-4 4b Done criteria in the record", "record", "the `Consumers` value; the result of each Done criterion |"],
  ["FR-4 4b verification PASS", "record", "| evidence re-run | `VERIFIED — verification PASS`, the mode (inline or Verifier), and who performed it |"],
  ["FR-3 specify field: who may skip", "field", "A `skip-eligible` or `checklist` task may close without a Reviewer only when it proves the predicate at execute time"],
  ["FR-3 specify field: the rest is reviewed", "field", "`full` and `lenses` are always reviewed, and so is a task with no `Review` field, including every task of a `tasks.md` that has none"],
  ["FR-4 4c tasks gate list", "gate", "The **`skip-eligible` and `checklist` task list**: these may close without a Reviewer."],
  ["FR-4 4c checklist item", "checklistItem", "- [ ] Every `skip-eligible` and `checklist` task was named with its reason in the Step 3.3 presentation list"],
];

for (const [name, where, text] of CLAUSES) {
  test(`${name} is in the shipped text`, () => {
    const place = REGIONS[where];
    const hay = typeof place === "function" ? place() : place ? region(...place) : read(".claude", "commands", "akili-specify.md");
    assert.ok(hay.includes(text), `missing clause (${name}): ${text.trim()}`);
  });
}

test("FR-3: overrides a, d, e, f and g are byte-identical to the base", () => {
  const entry = COMMANDS.find((c) => c.command === "akili-execute");
  const rows = (text) => text.split("\n").filter((line) => /^\| [adefg] \| /.test(line));
  const expected = rows(baseText(entry));
  assert.equal(expected.length, 5, "the base no longer yields the five override rows");
  assert.deepEqual(rows(commandText(entry)), expected);
});

test("akili-execute: the no-checkpoint-status report lines stay (base 250, 251, 257)", () => {
  const entry = COMMANDS.find((c) => c.command === "akili-execute");
  const base = baseText(entry).split("\n");
  const lines = commandText(entry).split("\n");
  for (const n of [250, 251, 257]) assert.ok(lines.includes(base[n - 1]), `base line ${n} is not in the command`);
});

// NFR-3 / NFR-5: the CHANGELOG entry. Each value is read from the newest section
// that states it, in document order, so the test survives a later spec and the
// release cut (AGENTS.md).
const changelogSections = () => read("CHANGELOG.md").split(/^(?=## \[)/m).filter((s) => s.startsWith("## ["));

function sectionStating(value) {
  const section = changelogSections().find((s) => s.includes(value));
  assert.ok(section, `no CHANGELOG section states "${value}"`);
  return section;
}

test("NFR-5 CHANGELOG: the baseline figures are stated", () => {
  for (const row of [
    "| Execute, tokens | 35.03M |",
    "| Execute, time | 68.1 min |",
    "| Low-risk tasks that got a Reviewer | 2 of 2 |",
    "| Full loop, tokens | 53.34M |",
    "| Full loop, time | 107.3 min |",
    "| Human stops | 5 |",
    "| Acceptance | 14/14 |",
    "| Defects found later in a skipped task | 0 |",
  ]) sectionStating(row);
});

test("NFR-3 CHANGELOG: the measured prompt sizes are stated", () => {
  sectionStating("from 73,520 to 58,649 bytes");
  sectionStating("from 77,862 to 60,317");
});

test("FR-1 CHANGELOG: moved /akili-specify text is called loaded later, not saved", () => {
  sectionStating("Most of the `/akili-specify` text that moved is still read later in a full run: it is loaded later, not saved.");
});

test("NFR-5 CHANGELOG: no released section holds a TBD placeholder", () => {
  const released = changelogSections().filter((s) => /^## \[\d+\.\d+\.\d+/.test(s));
  assert.ok(released.length > 0, "expected released sections");
  for (const section of released) {
    assert.ok(!section.includes("[TBD"), `${section.split("\n")[0]} holds a [TBD placeholder`);
  }
});

module.exports = { COMMANDS, INTENDED_REWRITES, lineCounts, siteRegion };
