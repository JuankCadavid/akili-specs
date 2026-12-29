#!/usr/bin/env node
// Bytes of AKILI rule text that the normal route loads per phase.
//
//   node scripts/phase-load.js [git-ref] [--json]     without a ref: the working tree
//
// The Route is a Standard spec with UI on Claude Code, wrappers present, no failure path, the
// guardrail hook accepted, and a successful `akili routing`. It has no mockup, no deployed surface and
// no split. It holds every AKILI file or section that a rule loads without a condition, or because the
// spec has UI. Agent counts are those of benchmark run arm-full-r4: 8 Implementers, 2 of them first
// attempts on UI tasks; 14 Reviewers; 2 + 2 for the validation fix. Tokens are estimated as bytes / 4.
//
// When it is unsure whether a run reads a section, the newer text counts it and the older does not, so
// that a comparison never flatters the change. Those entries say "unsure".
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const NOT_COUNTED = "Not counted: vendored Impeccable, stack skills, and the project's own files.";

const C = (n) => `.claude/commands/akili-${n}.md`;
const S = (n) => `.claude/skills/${n}/SKILL.md`;
const R = (n) => `.claude/skills/software-architect/references/${n}.md`;
const T = (n) => `.claude/templates/${n}.md`;
const BRIDGE = S("impeccable-bridge");
const DR = ".claude/skills/impeccable-bridge/references/design-routing.md";
const EVALUATION = ".claude/skills/impeccable-bridge/references/evaluation-gate.md";
const APPLY = ".claude/skills/kaizen/references/apply-mode.md";

// The text before the first `##` heading of a file.
const TOP = "(top)";
const WHOLE = null;

// `since: [file, heading]` marks an entry whose rule is newer than some revisions. At a revision
// without that file or heading, `before` applies: other sections, WHOLE, or 0 when the text did not
// exist or was still part of the command.
const ROUTING_TABLE = [BRIDGE, "Routing sections per phase"];
// Before that table, constitution and specify named sections of design-routing.md and are charged the
// whole file. The execute Leader and validate had no rule that loaded it: 0. The UI Implementer was
// sent to *Build route*.
const routing = (sections, loads, by, before = WHOLE) => ({ file: DR, sections: [TOP, ...sections], loads, by, since: ROUTING_TABLE, before });
const file = (f, loads, by) => ({ file: f, sections: WHOLE, loads, by });
const part = (f, sections, loads, by) => ({ file: f, sections, loads, by });
const added = (f, sections, loads, by) => ({ file: f, sections, loads, by, since: [f, sections ? sections[0] : TOP], before: 0 });

// `by: [file, text]` is the sentence that loads the entry; test/phase-load.test.js checks it.
// *Build route* contains *Established system* and *Craft and polish record* (its subsections).
const ROUTE = {
  constitution: [
    file(C("constitution"), 1),
    file(S("brainstorming"), 1, [C("constitution"), "use the `brainstorming` skill"]),
    file(S("product-manager-toolkit"), 1, [C("constitution"), "`product-manager-toolkit`"]),
    file(BRIDGE, 1, [C("constitution"), "load `impeccable-bridge` and run its Step 0"]),
    routing(["Decision rule", "Environment classification", "Matrix", "Craft and polish record", "Motion", "Mockup route"], 1, [BRIDGE, "| `/akili-constitution` | *Decision rule*, *Environment classification*, *Matrix*, *Craft and polish record*, *Motion*, *Mockup route* |"]),
    file(S("cognitive-doc-design"), 1, [C("constitution"), "Write the document following `cognitive-doc-design`"]),
    file(S("software-architect"), 1, [C("constitution"), "load `software-architect` before drafting the TRD"]),
    file(S("diagram-design"), 1, [C("constitution"), "load `diagram-design`"]),
    file(R("stack-detection"), 1, [C("constitution"), "Read `software-architect` → `references/stack-detection.md`"]),
    // Unsure, at every revision: the command only names this matrix, and only the policy's own table
    // names this phase.
    file(R("backend-routing"), 1, [C("constitution"), "`software-architect` → `references/backend-routing.md`"]),
    part(R("context-loading"), ["Impeccable"], 1, [R("context-loading"), "The design system is established (`/akili-constitution` Step 4)"]),
    // The hook script is copied, never read. constitution-routing.md is read only when `akili routing`
    // is absent or refused, or for wrappers of another host.
    added(R("constitution-hooks"), ["Common", "Claude Code"], 1, [C("constitution"), "read `software-architect/references/constitution-hooks.md` (by path), sections *Common* and *Claude Code*"]),
  ],
  specify: [
    file(C("specify"), 1),
    file(S("brainstorming"), 1, [C("specify"), "Use `brainstorming`"]),
    file(S("cognitive-doc-design"), 1, [C("specify"), "`cognitive-doc-design`"]),
    part(R("context-loading"), ["Rules", "Specify", "Impeccable"], 1, [C("specify"), "`software-architect/references/context-loading.md`, sections *Rules*, *Specify* and, for UI work, *Impeccable*"]),
    part(R("size-routing"), ["Routes", "LITE gate"], 1, [C("specify"), "Apply its *Routes*, its *LITE gate*"]),
    part(R("pre-deploy-gate"), ["When it applies"], 1, [C("specify"), "*When it applies* rules of `software-architect/references/pre-deploy-gate.md`"]),
    file(R("specify-premise-ledger"), 1, [C("specify"), "Read `software-architect/references/specify-premise-ledger.md`, section *Premise Ledger*, at the start of Phase 2"]),
    file(R("specify-verification"), 1, [C("specify"), "Read `software-architect/references/specify-verification.md`, section *Falsifiability*, at the start of Step 3.2"]),
    file(BRIDGE, 1, [C("specify"), "load `impeccable-bridge` (lead design skill)"]),
    // The Route has more than one UI task, so *Established system* counts. Unsure: *Motion*.
    routing(["Decision rule", "Environment classification", "Matrix", "Established system", "Craft and polish record", "Design route line", "Motion"], 1, [BRIDGE, "| `/akili-specify` | *Decision rule*, *Environment classification*, *Matrix*, *Craft and polish record*, *Design route line* | *Established system*: more than one UI task. *Motion*: the work has animation."]),
    file(R("backend-routing"), 1, [C("specify"), "`software-architect` → `references/backend-routing.md`"]),
    file(S("judgment-day"), 1, [C("specify"), "Use the `judgment-day` skill to review the design"]),
  ],
  execute: [
    file(C("execute"), 1),
    part(R("context-loading"), ["Rules", "Execute", "Impeccable"], 1, [C("execute"), "`software-architect/references/context-loading.md`, sections *Rules*, *Execute* and, for UI work, *Impeccable*"]),
    file(T("leader"), 1, [C("execute"), "`.agents/leader.md` — always"]),
    part(R("execute-exceptions"), ["Proportion"], 1, [C("execute"), "When the task builds UI, or the spawn is a rework or a continuation, read `software-architect/references/execute-exceptions.md`, section *Proportion*"]),
    // Unsure: a task may close without a Reviewer, and a spec document may be edited. Both texts were
    // part of the command before.
    added(R("execute-exceptions"), ["Skip record"], 1, [C("execute"), "`software-architect/references/execute-exceptions.md`, section *Skip record*"]),
    added(R("execute-exceptions"), ["Forward spec edits"], 1, [C("execute"), "`software-architect/references/execute-exceptions.md`, section *Forward spec edits*"]),
    file(S("caveman"), 1, [C("execute"), "load the `caveman` skill"]),
    // The Leader reads these sections of the bridge by path, once. *Routing sections per phase* contains
    // *UI Implementer*. *Engine consent* is read only when a task needs the launcher and none answers.
    { ...added(BRIDGE, ["Step 0", "Launcher form", "Privacy and consent", "Routing sections per phase"], 1, [C("execute"), "read its `SKILL.md`, *Step 0* with *Engine state*, *Launcher form*, *Privacy and consent* and *Routing sections per phase*, and run *Step 0* once"]), except: ["Engine consent", "Who does what in each state"], since: ROUTING_TABLE },
    // Unsure: *Motion* and *Platform guidance*, for the Leader and the Implementer.
    routing(["Established system", "Craft and polish record", "Motion", "Platform guidance"], 1, [BRIDGE, "| `/akili-execute` Leader | *Established system*, *Craft and polish record* |"], 0),
    file(T("implementer"), 8, [C("execute"), "A wrapper loads its own persona"]),
    // A UI Implementer reads the bridge by path; before that rule it loaded the whole skill. Unsure:
    // *Launcher form* and *Privacy and consent*, read before the first launcher call.
    { ...part(BRIDGE, ["UI Implementer", "Design source of truth", "Launcher form", "Privacy and consent"], 2, [BRIDGE, "A UI Implementer does not load this skill, even when a skills list names it."]), since: [BRIDGE, "UI Implementer"], before: WHOLE },
    // *Matrix* is counted whole, although the Implementer needs only the rows of its task.
    routing(["Decision rule", "Matrix", "Build route", "Motion", "Platform guidance"], 2, [BRIDGE, "| `/akili-execute` Implementer | *Decision rule*, the task's rows of *Matrix*, *Build route*, *Established system* |"], ["Build route"]),
    file(T("reviewer"), 14, [C("execute"), "A wrapper loads its own persona"]),
    // The brief carries the *Build route* facts. The first UI task compares the craft and polish record,
    // and so does its Reviewer. Unsure: r4 does not say how often that task was reviewed; counted twice.
    { ...part(DR, ["Craft and polish record"], 2, [BRIDGE, "| `/akili-execute` Reviewer | What the brief names | *Craft and polish record*: the task writes or compares it |"]), since: ROUTING_TABLE, before: 0 },
  ],
  validate: [
    file(C("validate"), 1),
    file(S("cognitive-doc-design"), 1, [C("validate"), "following `cognitive-doc-design`"]),
    part(R("context-loading"), ["Rules", "Validate", "Impeccable"], 1, [C("validate"), "`software-architect/references/context-loading.md`, sections *Rules*, *Validate* and, for UI work, *Impeccable*"]),
    file(BRIDGE, 1, [C("validate"), "Load `impeccable-bridge`"]),
    added(EVALUATION, WHOLE, 1, [C("validate"), "always read its `references/evaluation-gate.md` before evaluating"]),
    // The design records its `ENV-*` class and no screen is native, so only *Motion* is left (unsure).
    routing(["Motion"], 1, [BRIDGE, "*Motion*: the change adds or alters motion |"], 0),
    // The workers of the fix, and the Leader's reads for a UI fix, are left out at every revision,
    // although r4's fix was UI.
    file(T("implementer"), 2, [C("validate"), "an Implementer briefed on the FAIL findings only"]),
    file(T("reviewer"), 2, [C("validate"), "a Reviewer on a different model"]),
  ],
  archive: [
    file(C("archive"), 1),
    file(S("kaizen"), 1, [C("archive"), "load the `kaizen` skill"]),
    // The Route archives on the apply-capable branch.
    added(APPLY, WHOLE, 1, [S("kaizen"), "read `references/apply-mode.md`, sections *Apply Mode* and *Kaizen Log Format*"]),
    file(S("cognitive-doc-design"), 1, [C("archive"), "following `cognitive-doc-design`"]),
  ],
};

// The text of `name` at a revision, or in the working tree of `root`; null when it does not exist.
// Line endings are normalized, so that a Windows checkout measures the same.
function readAt(ref, name, root) {
  let text;
  if (!ref) {
    if (!fs.existsSync(path.join(root, name))) return null;
    text = fs.readFileSync(path.join(root, name), "utf8");
  } else {
    try {
      text = execFileSync("git", ["show", `${ref}:${name}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1e8 });
    } catch {
      return null;
    }
  }
  return text.replace(/\r\n/g, "\n");
}

// The lines of the named sections, each line once, with their subsections. A heading matches when it
// starts with the name. Subsections in `except` are left out. A section that ends the file counts one byte more than it has.
function sections(text, names, except = []) {
  let out = "";
  let level = 0;
  let skip = 0;
  let fence = false;
  let top = names.includes(TOP);
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) fence = !fence;
    const heading = !fence && /^(#{2,4}) (.*)$/.exec(line);
    if (heading) {
      top = false;
      const depth = heading[1].length;
      const named = (list) => list.some((n) => heading[2].replace(/[*`]/g, "").startsWith(n));
      if (level && depth <= level) level = 0;
      if (skip && depth <= skip) skip = 0;
      if (!level && named(names)) level = depth;
      if (!skip && named(except)) skip = depth;
    }
    if ((level && !skip) || top) out += line + "\n";
  }
  return out;
}

function measure(ref, { root = ROOT, route = ROUTE } = {}) {
  if (ref) {
    try {
      execFileSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: root, stdio: "ignore" });
    } catch {
      throw new Error(`not a git revision: ${ref}`);
    }
  }
  const cache = new Map();
  const read = (name) => {
    if (!cache.has(name)) cache.set(name, readAt(ref, name, root));
    return cache.get(name);
  };
  const where = ref ? ` at ${ref}` : "";
  const has = ([name, heading]) => read(name) !== null && sections(read(name), [heading]) !== "";
  const result = {};
  for (const [phase, entries] of Object.entries(route)) {
    const rows = entries.map((entry) => {
      // Only an older revision may lack a newer rule; in the working tree its absence is an error.
      const older = Boolean(ref && entry.since && !has(entry.since));
      const names = older ? entry.before : entry.sections;
      const row = { file: entry.file, sections: names || null, ...(entry.except && names ? { except: entry.except } : {}), loads: entry.loads, bytes: 0 };
      if (names === 0) return { ...row, sections: entry.sections, absent: true };
      const text = read(entry.file);
      if (text === null) throw new Error(`cannot read ${entry.file}${where}`);
      if (entry.since && !older && !has(entry.since)) throw new Error(`no section "${entry.since[1]}" in ${entry.since[0]}${where}`);
      for (const name of [...(names || []), ...(older ? [] : entry.except || [])]) {
        if (!sections(text, [name])) throw new Error(`no section "${name}" in ${entry.file}${where}`);
      }
      return { ...row, bytes: Buffer.byteLength(names ? sections(text, names, entry.except) : text) };
    });
    result[phase] = { bytes: rows.reduce((sum, r) => sum + r.bytes * r.loads, 0), rows };
  }
  return result;
}

module.exports = { ROUTE, NOT_COUNTED, TOP, sections, measure };

if (require.main === module) {
  const args = process.argv.slice(2);
  try {
    const result = measure(args.find((a) => !a.startsWith("--")));
    if (args.includes("--json")) {
      console.log(JSON.stringify({ notCounted: NOT_COUNTED, phases: result }, null, 2));
    } else {
      let total = 0;
      for (const [phase, { bytes, rows }] of Object.entries(result)) {
        total += bytes;
        console.log(`${phase}: ${bytes} bytes, ~${Math.round(bytes / 4)} tokens`);
        for (const r of rows) {
          const names = r.sections ? ` [${r.sections.join(", ")}${r.except ? `; without ${r.except.join(", ")}` : ""}]` : "";
          console.log(`  ${r.bytes} x${r.loads} ${r.file.replace(/^\.claude\//, "")}${names}${r.absent ? " (not loaded at this revision)" : ""}`);
        }
      }
      console.log(`total: ${total} bytes, ~${Math.round(total / 4)} tokens`);
      console.log(NOT_COUNTED);
    }
  } catch (error) {
    console.error(`phase-load: ${error.message}`);
    process.exit(1);
  }
}
