// @akili-spec bugfix/known-errors-round4
//
// FR-5 and FR-7a to 7c: the MISMATCH list and the pending lessons, each read
// from the section that owns the rule.
//
// Falsifier hook: LESSONS_TEST_ROOT points the tests at a scratch copy.

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = process.env.LESSONS_TEST_ROOT || path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");

const REF = ".claude/skills/software-architect/references/";
const MODES = `${REF}specify-modes.md`;
const LEDGER = `${REF}specify-premise-ledger.md`;
const VERIFY = `${REF}specify-verification.md`;
const EXCEPTIONS = `${REF}execute-exceptions.md`;
const EXECUTE = ".claude/commands/akili-execute.md";
const SPECIFY = ".claude/commands/akili-specify.md";

// The text under a Markdown heading, up to the next heading of its level.
function section(file, title) {
  const text = read(file);
  const found = new RegExp(`^(#+) ${title}$`, "m").exec(text);
  assert.ok(found, `${file} has no section "${title}"`);
  const rest = text.slice(found.index + found[0].length);
  const end = rest.search(new RegExp(`^#{1,${found[1].length}} `, "m"));
  return end === -1 ? rest : rest.slice(0, end);
}

function persona(name, id) {
  const found = new RegExp(`<!-- akili:section id=${id} [^>]*-->\\n([\\s\\S]*?)<!-- /akili:section -->`).exec(read(`.claude/templates/${name}.md`));
  assert.ok(found, `${name}.md has no section ${id}`);
  return found[1];
}

// The one line of a text that starts with a prefix.
function line(text, prefix) {
  const found = text.split("\n").filter((l) => l.trim().startsWith(prefix));
  assert.equal(found.length, 1, `expected one line starting "${prefix}", found ${found.length}`);
  return found[0];
}

const has = (text, ...needles) => needles.forEach((n) => assert.ok(text.includes(n), `missing: ${n}`));

test("5a: every sentence that lists what consumes an attempt names MISMATCH", () => {
  const files = [EXECUTE, EXCEPTIONS, `${REF}size-routing.md`, "docs/flow.md", "docs/commands/akili-execute.md"];
  const lists = files.flatMap((file) =>
    read(file)
      .split("\n")
      .flatMap((l) => l.split(/(?<=[.!?])\s+(?=[A-Z*])/))
      .filter((s) => /consum\w* (an |a |one )?(rework )?attempt|attempt is consumed/.test(s))
      .filter((s) => /verification failure|Reviewer `FAIL`/.test(s))
      .map((s) => ({ file, s })),
  );
  assert.ok(lists.length >= 3, `only ${lists.length} attempt lists found`);
  for (const { file, s } of lists) assert.ok(s.includes("`MISMATCH`"), `${file}: no MISMATCH in: ${s}`);
  has(line(read(EXECUTE), "**Runtime-failure fallback"), "consume an attempt or stop the loop by their own rules: an Implementer-reported verification failure or a re-run `MISMATCH` (both implicit FAILs),");
});

const RULES_TEXT = [
  ["an exception updates its default", "- **An exception updates its default.**", "When the design adds an exception to a rule, search", "for every sentence that states the default", "Give it the exception, a pointer to it, or the reason it needs none.", "search the rule's file, the other commands and skills, and the docs for every sentence that states the default", "List each hit in the design."],
  ["a narrowed check is walked", "- **A narrowed check is walked.**", "When a rule that forces a check is narrowed, walk each item of the old rule as added, changed, removed and \"no reader yet\"", "name every item whose answer changes", "added, changed, removed and \"no reader yet\", and write the new answer. At the gate, name every item whose answer changes."],
  ["an earlier result", "- **A rule that reads an earlier result**", "is walked at attempts 1, 2 and 3, and names who writes the value it reads"],
  ["a new check", "- **A new check is complete**", "when the design states its set-up, run, outcomes, record and restore steps, and who sees the diff after it"],
  ["an obligation has a reader", "- **An obligation has a reader.**", "For each obligation placed in a shared reference, name the command step that reads that section", "name the command step that reads that section and the input the check needs."],
  ["moved text", "- **Moved text.**", "If it does, the line stays, or its read trigger is the normal path", "check that a reader reaches the target from there", "For each moved line, record whether the normal path needs it.", "List every phrase that points at it by name, position or number"],
  ["an adapted workflow", "- **An adapted workflow**", "quotes each source step's name and number, and says whether it runs before or after implementation"],
  ["one definition", "- **One definition.**", "the last rules task lists each new rule with the one sentence that defines it", "Two that disagree are a FAIL.", "with the one sentence that defines it and reads every other mention against it."],
  ["an ordered table", "- **An ordered outcome table**", "is never restated in prose", "is never restated in prose. A docs page points to it and says only what each outcome costs."],
];
for (const [name, start, ...needles] of RULES_TEXT) {
  test(`7a specify-modes, Rules Text: ${name}`, () => has(line(section(MODES, "Rules Text"), start), ...needles));
}

test("7a premise ledger: a consumer row covers deployed state", () => {
  has(line(section(LEDGER, "Premise Ledger"), "| changes an exported symbol"), "When the change alters packaged data or a format that the tool has already written into users' projects, add a row for that deployed state: run the new version over output of the last release and record what a plain re-run does to it.");
});
test("7a premise ledger (f): an echoed value is run with other values", () => {
  has(line(section(LEDGER, "Premise Ledger"), "- **(f) Runtime-bound.**"), "A row about a value the other side negotiates or echoes", "quotes the value sent, and is run with at least one other valid value and one invalid value");
});
test("7a premise ledger (g): a claimed saving cites both sides", () => {
  has(line(section(LEDGER, "Premise Ledger"), "- **(g) Claimed saving.**"), "cites, for each part and on both sides, the rule or record that puts it there", "It gives the added cost per session and role, every reader that loads the new text, and the break-even point.", "**Falsifier:** a base charged for a file no rule loads.");
});

const falsifiability = () => section(VERIFY, "Falsifiability");
test("7a verification 1: points to item 10", () => has(line(falsifiability(), "1. **Expressible"), "revert the change or apply the named mutation (rules text: item 10) and observe the gate go red"));
test("7a verification 7: one mutation per member", () => has(line(falsifiability(), "7. **Enumeration"), "A rule with several members", "A rule with several members (a compound condition, a list of protected fields) gets one mutation per member: one that breaks them all proves only the first assertion it meets."));
test("7a verification 9: the enumeration runs on every member and obligation", () => has(line(falsifiability(), "9. **One run"), "An enumeration-wide falsifier (item 7) still runs on every member, and a rules-text one (item 10) on every obligation."));
test("7a verification 10: rules text", () =>
  has(line(falsifiability(), "10. **Rules text**"), "when a task's tests pin rules text, its `Falsifier` is one inversion or deletion per obligation, all run by one script.", "Restoring the old text is not a falsifier.", "A needle holds the condition, the verb and the negation, and is read from the section that owns the rule."));
test("7a falsifiability: the pilot runs first", () => has(line(falsifiability(), "- **Pilot first.**"), "When a spec has a pilot run and a fixed coverage list", "runs before the tasks that implement the list, and the list is amended from what it finds."));
test("7a bounded interaction: overlays and graphs", () =>
  has(line(section(VERIFY, "Bounded interaction"), "- **Drawn overlays and graphs.**"), "A rule that positions an overlay", "is probed, read-only, over every view it applies to", "before the design gate", "one that fails is a design defect", "The design records how many views hold, and one that fails is a design defect.", "When every node of a data graph must be reachable by keyboard, the design names the key map and records a walk from the first state over the real data that reaches every node."));

test("7a specify Step 2.2: a state that waits names its exit", () => {
  const lines = read(SPECIFY).split("\n");
  const at = lines.findIndex((l) => l.startsWith("- **Clause walk.**"));
  assert.notEqual(at, -1);
  has(lines[at + 1], "- **A state that waits names its exit.**", "For each state such as pending, blocked or not cleared, state who acts, where the result is recorded and which later step reads it, and walk one item from entry to exit.");
});

test("7a judgment-day: a rule that turns a safety check off", () => {
  has(line(section(".claude/skills/judgment-day/SKILL.md", "Hard Rules"), "- For each rule that turns a safety check off"), "judges describe a dangerous system that shows the same signals", "If one exists, the rule needs a positive statement, not a hint, and its absence is a finding.");
  has(read(".claude/skills/judgment-day/SKILL.md"), '  version: "1.11"\n');
});

for (const [name, id] of [["leader", "delegation"], ["implementer", "verification"], ["tester", "prove-behavior"]]) {
  test(`7a ${name}: a mutation is undone only from a byte copy`, () => {
    const rule = persona(name, id).split("\n").filter((l) => l.includes("**Undo a deliberate mutation**"));
    assert.equal(rule.length, 1);
    has(rule[0], "only from a byte copy taken just before it", "or mutate a scratch copy; never with `git checkout` or `git restore` on a path that holds uncommitted task edits.");
  });
}
test("7a tester: a pointer test asserts its target", () => has(persona("tester", "prove-behavior"), "A test for a pointer (link, owner, section name) also asserts that the target holds the rule it is cited for."));
test("7a implementer and spawn budget: the call bound is the host's count", () => {
  const bound = "or **60 tool calls** by the host's count, which is about **45** by your own";
  has(line(persona("implementer", "verification"), "*   **Self-correction loop"), `${bound}, whichever comes first.`);
  has(line(read(EXECUTE), "- **Spawn budget:**"), bound);
});

test("7c HALT: record, ask, then restore, then stop", () => {
  const halt = section(EXCEPTIONS, "HALT");
  const at = ["1. Mark the task `[~]`", "2. Append a final `## HALT", "3. Present the blocker to the user", "4. **Rollback, by tree state", "5. Do **not** advance"].map((s) => halt.indexOf(`\n${s}`));
  assert.ok(at.every((i, n) => i !== -1 && (n === 0 || i > at[n - 1])), `HALT steps missing or out of order: ${at}`);
  has(line(halt, "2. Append"), "with the paths a restore would touch");
  has(line(halt, "- the tree-state branch"), "the tree-state branch that would apply, its pathspec (if any),");
  has(line(halt, "3. Present"), "Ask with the task's edits left uncommitted in the tree.");
});
test("7c HALT: no restore before the answer, or before another attempt", () =>
  has(line(section(EXCEPTIONS, "HALT"), "4. **Rollback"), "only after the answer", "Restore only when the user chooses to stop, going on to another task included, or to start over, never before another attempt that the user grants, a waiver or a Pivot."));
test("7c HALT: the tree is read again before a restore", () =>
  has(line(section(EXCEPTIONS, "HALT"), "4. **Rollback"), "**Read the tree state again first**", "ask again when it now holds changes the block does not list"));
test("7c HALT: the restore is added to the block and unattributed paths stay", () => {
  const halt = section(EXCEPTIONS, "HALT");
  has(line(halt, "After any restore"), "add the restore and its pathspec to the block");
  has(line(halt, "| **Holds unattributed changes**"), "the unattributed paths are **never restored**");
});
test("7c HALT: with no answer the edits stay", () =>
  has(line(section(EXCEPTIONS, "HALT"), "5. Do **not**"), "With no answer, or in a new session, the edits stay and the block says so; the next session asks before it restores."));
test("7c command Step 4: restore only after the answer", () => has(section(EXECUTE, "Step 4: HALT on Rework Limit"), "before restoring anything; restore only after the answer.", "ask the user, and do not advance", "Never restore a path that no task entry accounts for."));
test("7b docs: the HALT page asks before it restores", () =>
  has(line(read("docs/commands/akili-execute.md"), "- **Rollback by tree state.**"), "records and asks first", "it restores only after the answer, when you choose to stop, going on to another task included, or to start over", "never before another attempt you grant, a waiver or a Pivot", "it reads the tree again just before", "unattributed changes are never restored"));
test("7b docs: One run each names the rules-text falsifier", () => has(line(read("docs/commands/akili-specify.md"), "- *One run each*"), "a task whose tests pin rules text runs one inversion or deletion per obligation"));

// F-1: the block is written before the restore, so the restore must keep it.
const SPEC_DIR = "docs/specs/changes/x";
const cleanRow = () => line(section(EXCEPTIONS, "HALT"), "| **Clean**");

// The commands of the row, as argument lists for git: no shell, so it runs on Windows.
function restoreCommands() {
  const found = [...cleanRow().matchAll(/`git ([^`]+)`/g)].map((m) => m[1].split(" ").map((a) => a.replace(/^'(.*)'$/, "$1").replace("docs/specs/<spec-path>", SPEC_DIR)));
  assert.deepEqual(found.map((args) => args[0]), ["restore", "clean"], "the Clean row does not name one restore and one clean");
  return found;
}

// `tracked`: which of the two starting files are committed before the task runs.
function haltedRepo(t, tracked) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "halt-restore-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: "pipe" });
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  };
  git("init", "-q");
  for (const [key, value] of [["user.name", "t"], ["user.email", "t@example.com"], ["core.autocrlf", "false"]]) git("config", key, value);
  write("src/app.js", "old\n");
  if (tracked !== "none") write("docs/readme.md", "docs\n");
  if (tracked === "spec") write(`${SPEC_DIR}/tasks.md`, "- [ ] T1\n");
  git("add", "-A");
  git("commit", "-qm", "base");
  write("src/app.js", "broken\n");
  write("src/new/file.js", "broken\n");
  write("staged.js", "staged\n");
  git("add", "staged.js");
  write(`${SPEC_DIR}/tasks.md`, "- [~] T1\n");
  write(`${SPEC_DIR}/execution.md`, "## HALT: T1\n");
  const state = () =>
    Object.fromEntries(
      ["src/app.js", "src/new/file.js", "staged.js", "docs/readme.md", `${SPEC_DIR}/tasks.md`, `${SPEC_DIR}/execution.md`].map((f) => [f, fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), "utf8") : null]),
    );
  return { git, state };
}

for (const [tracked, name] of [["spec", "spec folder tracked"], ["docs", "spec folder untracked"], ["none", "whole docs/ untracked"]]) {
  test(`F-1 HALT: the Clean restore keeps the record, ${name}`, (t) => {
    const { git, state } = haltedRepo(t, tracked);
    for (const args of restoreCommands()) git(...args);
    const after = state();
    assert.equal(after[`${SPEC_DIR}/tasks.md`], "- [~] T1\n", "the [~] mark was lost");
    assert.equal(after[`${SPEC_DIR}/execution.md`], "## HALT: T1\n", "the HALT block was lost");
    assert.equal(after["src/app.js"], "old\n", "the task's edit stayed");
    assert.equal(after["src/new/file.js"], null, "the task's new file stayed");
    // A file staged with git add ends as under the plain commands: no worse.
    const plain = haltedRepo(t, tracked);
    plain.git("restore", ".");
    plain.git("clean", "-fd");
    assert.equal(after["staged.js"], plain.state()["staged.js"]);
  });
}

test("F-1 HALT: no restore touches this spec's folder", () => {
  has(line(section(EXCEPTIONS, "HALT"), "4. **Rollback"), "A restore never touches this spec's folder: it holds the `[~]` and this block.");
  has(cleanRow(), "only the halted task's changes and this spec's own records are uncommitted", "so no broken code stays behind");
  assert.ok(!cleanRow().includes("Do not leave broken code"), "the old reason clashes with the edits that stay");
});
test("F-1 HALT: the docs page says the record is kept", () => has(line(read("docs/commands/akili-execute.md"), "- **Rollback by tree state.**"), "a restore never touches this spec's folder, so the `[~]` and the HALT record stay"));
