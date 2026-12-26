"use strict";

// @akili-spec changes/cursor-install-target
//
// NFR-7: "Gate regression-safe. The gate script's Edit arm and Codex
// apply_patch branch produce identical exit codes on their fixtures after
// the Write-arm change, including an Edit with an empty new_string and a
// removal-only apply_patch (both exit 0); the new fixtures (Cursor Write
// with content; with new_content; with neither -- on a tasks.md path adding
// a [x] with no PASS) are run red before the edit (exit 0 -- the silent
// allow) and green after (exit 2)."
//
// Extraction contract: no packaged copy of the gate script exists under
// .claude/hooks/ (P-13) -- its only source is the Step 8F fenced block in
// .claude/commands/akili-constitution.md. These fixtures locate the line
// containing the sentence "Write the gate script", then the next line that
// is exactly "   ```bash" (three-space indent, so this can never match
// either of the two later JSON fences in the same file), and read through
// the next line that is exactly "   ```". The first extracted line must be
// "#!/bin/bash" and the last must be "exit 0" -- both asserted before any
// fixture runs, so a wrong-fence extraction fails loudly instead of
// silently testing the wrong text.
//
// AKILI_GATE_SCRIPT: set this env var to point every fixture at a
// throwaway copy of the script instead of the extraction result above.
// This exists only for a manual falsifier run against a scratch mutation
// of the script (proving the fixtures catch a mis-scoped deny) -- it is
// never set in CI, and no path reachable from it is the constitution file
// itself; this suite never edits that file.
//
// win32 guard: the gate script is bash, spawned directly (no shebang
// execution on win32) and matches tasks.md paths against a POSIX glob, so
// win32 cannot run these fixtures regardless of whether jq happens to be on
// PATH there (windows-latest ships jq). On win32 the suite registers exactly
// one test.skip naming that reason and registers none of F1-F10. On every
// other platform jq is probed; if it is absent the module fails loudly
// instead of skipping (jq is expected on the ubuntu/macos CI legs that
// exercise this file).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const CONSTITUTION_FILE = path.join(__dirname, "..", ".claude", "commands", "akili-constitution.md");

const BASE_TASKS = "- [x] T1 first\n- [ ] T2 second\n";
const TASKS_WITH_SECOND_X = "- [x] T1 first\n- [x] T2 second\n";
const TASKS_NO_NEW_X = "- [x] T1 first\n- [ ] T2 second\n";
const EXECUTION_NO_PASS = "no evidence yet\n";
const EXECUTION_WITH_PASS = "Reviewer PASS recorded\n";

function withTempDir(prefix, fn) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    fn(tmpDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function makeSpecDir(tmpDir, { tasksContent, executionContent }) {
  const specDir = path.join(tmpDir, "docs", "specs", "x");
  fs.mkdirSync(specDir, { recursive: true });
  const tasksPath = path.join(specDir, "tasks.md");
  const executionPath = path.join(specDir, "execution.md");
  fs.writeFileSync(tasksPath, tasksContent);
  fs.writeFileSync(executionPath, executionContent);
  return { specDir, tasksPath, executionPath };
}

// Reads the Step 8F fenced block verbatim from the constitution file. See
// the "Extraction contract" header comment above.
function extractGateScript() {
  const source = fs.readFileSync(CONSTITUTION_FILE, "utf8");
  const lines = source.split("\n");

  const anchorIndex = lines.findIndex((line) => line.includes("Write the gate script"));
  assert.notEqual(
    anchorIndex,
    -1,
    'extraction failed: no line containing "Write the gate script" was found in akili-constitution.md'
  );

  let fenceStart = -1;
  for (let i = anchorIndex; i < lines.length; i++) {
    if (lines[i] === "   ```bash") {
      fenceStart = i;
      break;
    }
  }
  assert.notEqual(
    fenceStart,
    -1,
    'extraction failed: no "   ```bash" fence found after the "Write the gate script" sentence'
  );

  let fenceEnd = -1;
  for (let i = fenceStart + 1; i < lines.length; i++) {
    if (lines[i] === "   ```") {
      fenceEnd = i;
      break;
    }
  }
  assert.notEqual(fenceEnd, -1, 'extraction failed: no closing "   ```" fence found for the gate script block');

  const indented = lines.slice(fenceStart + 1, fenceEnd);
  const stripped = indented.map((line) => (line.startsWith("   ") ? line.slice(3) : line));

  assert.equal(
    stripped[0],
    "#!/bin/bash",
    "extraction failed: first extracted line is not the shebang -- wrong fence was picked"
  );
  assert.equal(
    stripped[stripped.length - 1],
    "exit 0",
    "extraction failed: last extracted line is not the terminal exit 0 -- wrong fence was picked"
  );

  return stripped.join("\n") + "\n";
}

function runGate(gateScriptPath, payload, cwd, { home = cwd, env = {} } = {}) {
  const result = spawnSync(gateScriptPath, [], {
    cwd,
    input: typeof payload === "string" ? payload : JSON.stringify(payload),
    encoding: "utf8",
    timeout: 10000,
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      GROK_HOME: path.join(cwd, "grok-home"),
      CODEX_HOME: path.join(cwd, "codex-home"),
      CURSOR_CONFIG_DIR: path.join(cwd, "cursor-config"),
      AKILI_OFFLINE: "1",
      ...env,
    },
  });
  assert.equal(
    result.error,
    undefined,
    `gate script failed to spawn or timed out: ${result.error && result.error.message}`
  );
  return {
    exitCode: result.status,
    stderr: result.stderr || "",
    stdout: result.stdout || "",
  };
}

if (process.platform === "win32") {
  test(
    "tasks-gate fixtures (NFR-7)",
    {
      skip: "windows skip: these fixtures spawn a bash script and match POSIX-style tasks.md paths against a glob, neither of which win32 provides, regardless of whether jq is on PATH",
    },
    () => {}
  );
} else {
  const jqProbe = spawnSync("jq", ["--version"], { encoding: "utf8" });
  const jqMissing = Boolean(jqProbe.error) || jqProbe.status !== 0;

  if (jqMissing) {
    assert.fail(
      `jq is required to run test/tasks-gate.test.js (NFR-7 fixtures) but was not found on PATH on ${process.platform}. ` +
        "Install jq (the brief names /opt/homebrew/bin/jq on macOS) -- this platform is expected to have it, so the run fails loudly rather than skipping."
    );
  }

  let gateScriptPath;
  let cleanupScriptDir = null;
  if (process.env.AKILI_GATE_SCRIPT) {
    gateScriptPath = process.env.AKILI_GATE_SCRIPT;
    assert.equal(
      fs.existsSync(gateScriptPath),
      true,
      `AKILI_GATE_SCRIPT points at a file that does not exist: ${gateScriptPath}`
    );
  } else {
    const scriptText = extractGateScript();
    const scriptDir = fs.mkdtempSync(path.join(os.tmpdir(), "akili-gate-script-"));
    cleanupScriptDir = scriptDir;
    gateScriptPath = path.join(scriptDir, "akili-tasks-gate.sh");
    fs.writeFileSync(gateScriptPath, scriptText, { mode: 0o755 });
    fs.chmodSync(gateScriptPath, 0o755);
  }

  test.after(() => {
    if (cleanupScriptDir) {
      fs.rmSync(cleanupScriptDir, { recursive: true, force: true });
    }
  });

  // --- F1-F3: Cursor Write fixtures. T3 landed the Write-arm change, so
  // these now run as plain (non-todo) tests.

  test("F1 Cursor Write with content field: new [x] and no PASS -> exit 2", () => {
    withTempDir("akili-gate-f1-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath, content: TASKS_WITH_SECOND_X },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 2, `expected exit 2; stderr:\n${run.stderr}`);
    });
  });

  test("F2 Cursor Write with new_content field: new [x] and no PASS -> exit 2", () => {
    withTempDir("akili-gate-f2-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath, new_content: TASKS_WITH_SECOND_X },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 2, `expected exit 2; stderr:\n${run.stderr}`);
      // F2 must deny for the evidence-first reason (no PASS), never the
      // empty-content fail-closed reason -- content WAS present, just under
      // the new_content field name.
      assert.equal(
        run.stderr.includes("no readable new content"),
        false,
        `expected F2 to deny for missing PASS evidence, not the empty-content reason; stderr:\n${run.stderr}`
      );
    });
  });

  test("F3 Cursor Write with neither content nor new_content: empty new content -> exit 2", () => {
    withTempDir("akili-gate-f3-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 2, `expected exit 2; stderr:\n${run.stderr}`);
    });
  });

  // --- F4-F10: existing-branch regression fixtures. Not todo -- these must
  // pass today and must keep passing after T3 (NFR-7, Empty-content
  // fail-closed scenario).

  test("F4 Claude Code Edit flips [ ] to [x], no PASS -> exit 2 (unchanged)", () => {
    withTempDir("akili-gate-f4-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Edit",
        tool_input: { file_path: tasksPath, old_string: "[ ]", new_string: "[x]" },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 2, `expected exit 2; stderr:\n${run.stderr}`);
    });
  });

  test("F5 Claude Code Edit removes a line (empty new_string) -> exit 0 (unchanged)", () => {
    withTempDir("akili-gate-f5-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Edit",
        tool_input: { file_path: tasksPath, old_string: "- [ ] T2 second", new_string: "" },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
    });
  });

  test("F6 Claude Code Write with content carrying no new [x] -> exit 0 (unchanged)", () => {
    withTempDir("akili-gate-f6-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath, content: TASKS_NO_NEW_X },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
    });
  });

  test("F7 Codex apply_patch, removal-only hunk (no + lines) -> exit 0 (unchanged)", () => {
    withTempDir("akili-gate-f7-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const command = [
        "*** Begin Patch",
        `*** Update File: ${tasksPath}`,
        "@@",
        "-- [x] T1 first",
        "*** End Patch",
      ].join("\n");
      const payload = {
        tool_name: "apply_patch",
        tool_input: { command },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
    });
  });

  test("F8 Codex apply_patch, hunk adds a [x] line -> exit 2 (unchanged)", () => {
    withTempDir("akili-gate-f8-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const command = [
        "*** Begin Patch",
        `*** Update File: ${tasksPath}`,
        "@@",
        "-- [x] T1 first",
        "+- [x] T2",
        "*** End Patch",
      ].join("\n");
      const payload = {
        tool_name: "apply_patch",
        tool_input: { command },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 2, `expected exit 2; stderr:\n${run.stderr}`);
    });
  });

  test("F9 F1 payload but execution.md already shows PASS -> exit 0", () => {
    withTempDir("akili-gate-f9-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_WITH_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath, content: TASKS_WITH_SECOND_X },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
    });
  });

  test("F10 F3 payload but file_path is outside docs/specs -> exit 0", () => {
    withTempDir("akili-gate-f10-", (tmpDir) => {
      const readmePath = path.join(tmpDir, "README.md");
      fs.writeFileSync(readmePath, "irrelevant\n");
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: readmePath },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
    });
  });

  // --- F11-F13: a Cursor payload (top-level
  // cursor_version) gets '{"permission":"allow"}' on stdout on every allow
  // terminal; Claude Code/Codex payloads (no cursor_version) keep today's
  // empty stdout. Live finding 2026-10-01: a native .cursor/hooks.json entry
  // with failClosed: true reads empty stdout as a hook FAILURE and blocks
  // the allow, so the allow path must emit JSON when Cursor is the caller.

  test('F11 Cursor Write (cursor_version) with content carrying no new [x] -> exit 0, stdout {"permission":"allow"}', () => {
    withTempDir("akili-gate-f11-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath, content: TASKS_NO_NEW_X },
        cursor_version: "2026.10.01-14929f9",
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
      assert.equal(
        run.stdout,
        '{"permission":"allow"}',
        `expected exact stdout '{"permission":"allow"}'; got: ${JSON.stringify(run.stdout)}`
      );
    });
  });

  test('F12 Cursor Write (cursor_version) with new [x] and PASS present -> exit 0, stdout {"permission":"allow"}', () => {
    withTempDir("akili-gate-f12-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_WITH_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath, content: TASKS_WITH_SECOND_X },
        cursor_version: "2026.10.01-14929f9",
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
      assert.equal(
        run.stdout,
        '{"permission":"allow"}',
        `expected exact stdout '{"permission":"allow"}'; got: ${JSON.stringify(run.stdout)}`
      );
    });
  });

  test("F13 Claude Code Write (no cursor_version) with content carrying no new [x] -> exit 0, stdout empty", () => {
    withTempDir("akili-gate-f13-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = {
        tool_name: "Write",
        tool_input: { file_path: tasksPath, content: TASKS_NO_NEW_X },
      };
      const run = runGate(gateScriptPath, payload, tmpDir);
      assert.equal(run.exitCode, 0, `expected exit 0; stderr:\n${run.stderr}`);
      assert.equal(run.stdout, "", `expected empty stdout (no cursor_version); got: ${JSON.stringify(run.stdout)}`);
    });
  });

  // --- Existing hosts: decisions recorded with the gate script as it was
  // before the Grok rules (changes/antigravity-grok-cli FR-10: "decisions for
  // Claude Code, Codex and Cursor payloads must NOT change"). Each row was
  // produced by running that script; "{TMP}" stands for the scratch project.
  // Rows that look like gaps (dot segments, a `path` key, another letter case)
  // are recorded on purpose: the Grok rules must not reach these payloads.

  const T = "{TMP}/docs/specs/x/tasks.md";
  const claudeCase = (toolName, toolInput, extra = {}) => ({
    hook_event_name: "PreToolUse",
    cwd: "{TMP}",
    tool_name: toolName,
    tool_input: toolInput,
    ...extra,
  });
  const edit = (filePath, oldString, newString) =>
    claudeCase("Edit", { file_path: filePath, old_string: oldString, new_string: newString });
  const write = (filePath, fields, extra) => claudeCase("Write", { file_path: filePath, ...fields }, extra);
  const patchHeader = (file, verb = "Update") => `*** ${verb} File: {TMP}/docs/specs/x/${file}`;
  const patch = (...lines) =>
    claudeCase("apply_patch", { command: ["*** Begin Patch", ...lines, "*** End Patch"].join("\n") });
  const cursor = { cursor_version: "2026.10.01" };

  const noPass = (at) =>
    `BLOCKED (AKILI guardrail): ${at}/execution.md contains no PASS evidence. A task reaches [x] only after a Reviewer PASS is recorded (evidence before checkbox).\n`;
  const NO_PASS = noPass("{TMP}/docs/specs/x");
  const unknownTool = (name) =>
    `BLOCKED (AKILI guardrail): unrecognized tool "${name}" writing to ${T}; the gate cannot extract the new content, so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F).\n`;
  const EMPTY_WRITE = `BLOCKED (AKILI guardrail): write payload for ${T} carried no readable new content (neither .tool_input.content nor .tool_input.new_content); the gate cannot check it, so the write is denied fail-closed (/akili-constitution Step 8F host-data table).\n`;
  const PATCH_DELETE = `BLOCKED (AKILI guardrail): apply_patch payload deletes ${T} — unsupported verb for this gate (no new content to check), so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F).\n`;
  const PATCH_NO_HEADER = `BLOCKED (AKILI guardrail): apply_patch payload's command text carried no recognized "*** Update File:"/"*** Add File:"/"*** Delete File:" header; the gate cannot determine whether this write targets a tasks.md file, so it is denied fail-closed (Codex host-data table, /akili-constitution Step 8F).\n`;
  const PATCH_NO_COMMAND = `BLOCKED (AKILI guardrail): apply_patch payload carried neither .tool_input.file_path nor .tool_input.command; the gate cannot determine whether this write targets a tasks.md file, so it is denied fail-closed (Codex host-data table, /akili-constitution Step 8F).\n`;
  const PATCH_FP_NO_COMMAND = `BLOCKED (AKILI guardrail): apply_patch payload for ${T} carried no readable command text; the gate cannot extract the new content, so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F).\n`;

  // [name, payload, decision without PASS, decision with PASS]
  // decision: null = allow, a string = exit 2 with exactly that stderr.
  const EXISTING_HOSTS = [
    ["claude Edit new [x]", edit(T, "[ ]", "[x]"), NO_PASS, null],
    ["claude Edit no new [x]", edit(T, "second", "2nd"), null, null],
    ["claude Edit without old/new keys", claudeCase("Edit", { file_path: T }), null, null],
    ["claude Edit relative path", edit("docs/specs/x/tasks.md", "[ ]", "[x]"), noPass("docs/specs/x"), null],
    ["claude Edit dot segment", edit("{TMP}/docs/./specs/x/tasks.md", "[ ]", "[x]"), null, null],
    ["claude Edit doubled slash", edit("{TMP}/docs//specs/x/tasks.md", "[ ]", "[x]"), null, null],
    ["claude Edit upper-case name", edit("{TMP}/docs/specs/x/TASKS.MD", "[ ]", "[x]"), null, null],
    [
      "claude path key other than file_path",
      claudeCase("Edit", { path: T, old_string: "[ ]", new_string: "[x]" }),
      null,
      null,
    ],
    ["claude no path at all", claudeCase("Edit", { old_string: "[ ]", new_string: "[x]" }), null, null],
    ["claude unknown tool", claudeCase("MultiEdit", { file_path: T }), unknownTool("MultiEdit"), unknownTool("MultiEdit")],
    [
      "claude search_replace name",
      claudeCase("search_replace", { file_path: T, old_string: "a", new_string: "b" }),
      unknownTool("search_replace"),
      unknownTool("search_replace"),
    ],
    ["claude Write new [x]", write(T, { content: TASKS_WITH_SECOND_X }), NO_PASS, null],
    ["claude Write no new [x]", write(T, { content: TASKS_NO_NEW_X }), null, null],
    ["claude Write empty", write(T, {}), EMPTY_WRITE, EMPTY_WRITE],
    ["claude Write contents key only", write(T, { contents: TASKS_NO_NEW_X }), EMPTY_WRITE, EMPTY_WRITE],
    ["claude truncated flag", { ...edit(T, "second", "2nd"), toolInputTruncated: true }, null, null],
    ["claude other file", edit("{TMP}/README.md", "[ ]", "[x]"), null, null],
    ["codex patch new [x]", patch(patchHeader("tasks.md"), "@@", "+- [x] T2"), NO_PASS, null],
    ["codex patch removal only", patch(patchHeader("tasks.md"), "@@", "-- [x] T1 first"), null, null],
    ["codex patch delete", patch(patchHeader("tasks.md", "Delete")), PATCH_DELETE, PATCH_DELETE],
    ["codex patch no header", claudeCase("apply_patch", { command: "nothing" }), PATCH_NO_HEADER, PATCH_NO_HEADER],
    ["codex patch no command", claudeCase("apply_patch", {}), PATCH_NO_COMMAND, PATCH_NO_COMMAND],
    ["codex patch other file", patch(patchHeader("notes.md"), "+[x]"), null, null],
    ["codex patch file_path without command", claudeCase("apply_patch", { file_path: T }), PATCH_FP_NO_COMMAND, PATCH_FP_NO_COMMAND],
    ["cursor Write new [x]", write(T, { content: TASKS_WITH_SECOND_X }, cursor), NO_PASS, null],
    ["cursor Write new_content new [x]", write(T, { new_content: TASKS_WITH_SECOND_X }, cursor), NO_PASS, null],
    ["cursor Write no new [x]", write(T, { content: TASKS_NO_NEW_X }, cursor), null, null],
    ["cursor Write empty", write(T, {}, cursor), EMPTY_WRITE, EMPTY_WRITE],
    ["cursor other file", write("{TMP}/README.md", { content: "x" }, cursor), null, null],
  ];

  for (const [name, payload, withoutPass, withPass] of EXISTING_HOSTS) {
    test(`existing host, unchanged decision: ${name}`, () => {
      for (const [execution, expected] of [
        [EXECUTION_NO_PASS, withoutPass],
        [EXECUTION_WITH_PASS, withPass],
      ]) {
        withTempDir("akili-gate-host-", (tmpDir) => {
          makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: execution });
          const run = runGate(gateScriptPath, JSON.stringify(payload).split("{TMP}").join(tmpDir), tmpDir);
          const isCursor = Boolean(payload.cursor_version);
          assert.equal(run.exitCode, expected === null ? 0 : 2, `stderr:\n${run.stderr}`);
          assert.equal(run.stderr.split(tmpDir).join("{TMP}"), expected === null ? "" : expected);
          assert.equal(run.stdout, expected === null && isCursor ? '{"permission":"allow"}' : "");
        });
      }
    });
  }

  // --- Grok payloads (changes/antigravity-grok-cli FR-10, design §7.5).
  // A payload is grok's when it has the top-level key hookEventName.

  const grok = (toolName, toolInput, extra = {}) => ({
    hookEventName: "pre_tool_use",
    hook_event_name: "PreToolUse",
    tool_name: toolName,
    tool_input: toolInput,
    toolInputTruncated: false,
    ...extra,
  });
  const NO_PASS_RE = /contains no PASS evidence/;

  // Writes tasks.md and execution.md at `dir` (relative to tmpDir).
  function specAt(tmpDir, dir, execution, names = {}) {
    const full = path.join(tmpDir, dir);
    fs.mkdirSync(full, { recursive: true });
    fs.writeFileSync(path.join(full, names.tasks || "tasks.md"), BASE_TASKS);
    fs.writeFileSync(path.join(full, "execution.md"), execution);
  }

  // One notation of one tasks.md file. `make(tmp)` returns the spec folder on
  // disk (relative to tmp), the path as grok sends it, its key, and the rest.
  const NOTATIONS = [
    ["absolute path", (tmp) => ({ file: `${tmp}/docs/specs/x/tasks.md` })],
    ["relative path joined to cwd", (tmp) => ({ file: "specs/x/tasks.md", cwd: `${tmp}/docs` })],
    ["absolute path ignores cwd", (tmp) => ({ file: `${tmp}/docs/specs/x/tasks.md`, cwd: `${tmp}/elsewhere` })],
    ["dot segment", (tmp) => ({ file: `${tmp}/docs/./specs/x/tasks.md` })],
    ["dot-dot segment", (tmp) => ({ file: `${tmp}/docs/other/../specs/x/tasks.md` })],
    ["relative dot-dot above cwd", (tmp) => ({ file: "../specs/x/tasks.md", cwd: `${tmp}/docs/sub` })],
    ["doubled slashes", (tmp) => ({ file: `${tmp}/docs//specs/x//tasks.md` })],
    ["leading double slash is kept", (tmp) => ({ file: `/${tmp}/docs/specs/x/tasks.md`, shown: `//` })],
    ["backslashes in the path", (tmp) => ({ file: "docs\\specs\\x\\tasks.md", cwd: tmp })],
    [
      "bare tasks.md with a backslash cwd",
      () => ({ file: "tasks.md", cwd: "C:\\proj\\docs\\specs\\x", dir: "C:/proj/docs/specs/x" }),
    ],
    ["tilde", () => ({ file: "~/docs/specs/x/tasks.md", cwd: "/nowhere", home: (tmp) => `${tmp}/me`, dir: "me/docs/specs/x" })],
    [
      "tilde with a backslash home",
      () => ({ file: "~/docs/specs/x/tasks.md", home: () => "C:\\Users\\me", dir: "C:/Users/me/docs/specs/x" }),
    ],
    ["file URL", (tmp) => ({ file: `file://${tmp}/docs/specs/x/tasks.md` })],
    ["file URL in another letter case", (tmp) => ({ file: `FILE://${tmp}/docs/specs/x/tasks.md` })],
    ["file://localhost URL", (tmp) => ({ file: `File://LocalHost${tmp}/docs/specs/x/tasks.md`, cwd: tmp })],
    [
      "file URL with %XX",
      (tmp) => ({ file: `file://${tmp}/my%20proj/docs/specs/x/%74asks.md`, dir: "my proj/docs/specs/x" }),
    ],
    [
      "Windows drive with backslashes",
      () => ({ file: "C:\\proj\\docs\\specs\\x\\tasks.md", cwd: "C:\\proj", dir: "C:/proj/docs/specs/x" }),
    ],
    [
      "URL slash before a drive letter",
      () => ({ file: "file:///C:/proj/docs/specs/x/tasks.md", cwd: "C:\\proj", dir: "C:/proj/docs/specs/x" }),
    ],
    [
      "another letter case",
      (tmp) => ({
        file: `${tmp}/Docs/SPECS/x/Tasks.MD`,
        dir: "Docs/SPECS/x",
        names: { tasks: "Tasks.MD" },
      }),
    ],
    [
      "drive letter without a slash",
      () => ({ file: "C:docs\\specs\\x\\tasks.md", cwd: "C:\\r", dir: "C:/r/docs/specs/x" }),
    ],
    [
      "drive letter without a slash, bare name, other letter case",
      () => ({ file: "c:tasks.md", cwd: "C:\\r\\docs\\specs\\x", dir: "C:/r/docs/specs/x" }),
    ],
    [
      "drive letter without a slash, dot-dot",
      () => ({ file: "C:..\\specs\\x\\tasks.md", cwd: "C:\\r\\docs\\sub", dir: "C:/r/docs/specs/x" }),
    ],
    [
      "file URL with a drive letter and no slash",
      () => ({ file: "file:///C:docs/specs/x/tasks.md", cwd: "C:\\r", dir: "C:/r/docs/specs/x" }),
    ],
    ["file URL with a fragment", (tmp) => ({ file: `file://${tmp}/docs/specs/x/tasks.md#L1` })],
    ["file URL with a query", (tmp) => ({ file: `file://${tmp}/docs/specs/x/tasks.md?a` })],
    ["file URL with a raw # in a folder", (tmp) => ({ file: `file://${tmp}/c#/docs/specs/x/tasks.md`, dir: "c#/docs/specs/x" })],
    ["file URL with %23", (tmp) => ({ file: `file://${tmp}/c%23/docs/specs/x/tasks.md`, dir: "c#/docs/specs/x" })],
    ["file URL with %3F", (tmp) => ({ file: `file://${tmp}/q%3F/docs/specs/x/tasks.md`, dir: "q?/docs/specs/x" })],
    ["resolvedPath key", (tmp) => ({ file: `${tmp}/docs/specs/x/tasks.md`, key: "resolvedPath" })],
    ["path key", (tmp) => ({ file: `${tmp}/docs/specs/x/tasks.md`, key: "path" })],
    ["target_file key", (tmp) => ({ file: `${tmp}/docs/specs/x/tasks.md`, key: "target_file" })],
    ["target_notebook key", (tmp) => ({ file: `${tmp}/docs/specs/x/tasks.md`, key: "target_notebook" })],
    [
      "resolvedPath wins over tool_input",
      (tmp) => ({ file: `${tmp}/docs/specs/x/tasks.md`, key: "resolvedPath", decoy: `${tmp}/README.md` }),
    ],
  ];

  const TOOL_EDITS = {
    search_replace: {
      same: { old_string: "second", new_string: "2nd" },
      flip: { old_string: "[ ]", new_string: "[x]" },
    },
    write: { same: { content: TASKS_NO_NEW_X }, flip: { content: TASKS_WITH_SECOND_X } },
  };

  for (const [name, make] of NOTATIONS) {
    for (const tool of Object.keys(TOOL_EDITS)) {
      test(`grok ${tool}, ${name}: allow, deny, then allow with PASS`, () => {
        withTempDir("akili-gate-grok-", (tmpDir) => {
          const n = make(tmpDir);
          const dir = n.dir || "docs/specs/x";
          specAt(tmpDir, dir, EXECUTION_NO_PASS, n.names);
          // The hook's own folder: the scratch root only for drive-letter
          // strings, which have no root on this system; otherwise an empty
          // folder, so that a path not joined to the payload's cwd misses.
          const drive = /[A-Za-z]:/.test(`${n.file} ${n.cwd || ""} ${n.home ? n.home(tmpDir) : ""}`);
          const proc = drive ? tmpDir : path.join(tmpDir, "proc");
          fs.mkdirSync(proc, { recursive: true });
          const home = n.home ? n.home(tmpDir) : tmpDir;
          const run = (edits) => {
            const key = n.key || "file_path";
            const toolInput = { ...edits };
            const extra = n.cwd ? { cwd: n.cwd } : {};
            if (key === "resolvedPath") extra.resolvedPath = n.file;
            else toolInput[key] = n.file;
            if (n.decoy) toolInput.file_path = n.decoy;
            return runGate(gateScriptPath, grok(tool, toolInput, extra), proc, { home });
          };

          const allowed = run(TOOL_EDITS[tool].same);
          assert.equal(allowed.exitCode, 0, `no new [x] must be allowed; stderr:\n${allowed.stderr}`);
          const denied = run(TOOL_EDITS[tool].flip);
          assert.equal(denied.exitCode, 2, `new [x] without PASS must be denied; stderr:\n${denied.stderr}`);
          assert.match(denied.stderr, NO_PASS_RE);
          if (n.shown) assert.ok(denied.stderr.includes(`): ${n.shown}`), denied.stderr);
          fs.writeFileSync(path.join(tmpDir, dir, "execution.md"), EXECUTION_WITH_PASS);
          const passed = run(TOOL_EDITS[tool].flip);
          assert.equal(passed.exitCode, 0, `new [x] with PASS must be allowed; stderr:\n${passed.stderr}`);
        });
      });
    }
  }

  // Every case below has a PASS on disk, so a deny comes from the payload.
  function grokWithPass(payloadFor, check) {
    withTempDir("akili-gate-grok-", (tmpDir) => {
      makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_WITH_PASS });
      const file = `${tmpDir}/docs/specs/x/tasks.md`;
      check(runGate(gateScriptPath, payloadFor(file, tmpDir), tmpDir), tmpDir);
    });
  }
  const denies = (pattern) => (run) => {
    assert.equal(run.exitCode, 2, `expected a deny; stderr:\n${run.stderr}`);
    assert.match(run.stderr, pattern);
  };
  const allows = (run) => assert.equal(run.exitCode, 0, `expected an allow; stderr:\n${run.stderr}`);

  test("grok with no readable path is denied, naming the keys and how to report", () => {
    grokWithPass(
      () => grok("search_replace", { filename: "docs/specs/x/tasks.md", old_string: "a", new_string: "b" }),
      (run) => {
        assert.equal(run.exitCode, 2, run.stderr);
        for (const key of ["resolvedPath", "file_path", "path", "target_file", "target_notebook"]) {
          assert.match(run.stderr, new RegExp(`\\b${key}\\b`));
        }
        assert.match(run.stderr, /names no file/);
        assert.match(run.stderr, /github\.com\/JuankCadavid\/akili-specs\/issues/);
      }
    );
  });

  for (const [name, file, cwd] of [
    ["bare tasks.md without cwd", "tasks.md"],
    ["bare tasks.md with an empty cwd", "tasks.md", ""],
    ["bare tasks.md with cwd .", "tasks.md", "."],
    ["relative path without cwd", "specs/x/tasks.md"],
    ["relative path with a relative cwd", "tasks.md", "docs/specs/x"],
    ["drive letter without a slash, no cwd", "C:docs\\specs\\x\\tasks.md"],
    ["drive letter without a slash, cwd on another drive", "C:tasks.md", "D:\\r\\docs\\specs\\x"],
    ["empty file URL", "file://", "/r"],
    ["file URL that is only a query", "file://?a", "/r"],
  ]) {
    test(`grok path that cannot be found is denied: ${name}`, () => {
      grokWithPass(
        () => grok("search_replace", { file_path: file, old_string: "[ ]", new_string: "[x]" }, cwd === undefined ? {} : { cwd }),
        denies(/cannot be found.*cwd/)
      );
    });
  }

  test("grok file URL whose %FF bytes are folded away is still judged, in a UTF-8 locale", () => {
    withTempDir("akili-gate-grok-", (tmpDir) => {
      const { executionPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = grok("search_replace", {
        file_path: `file://${tmpDir}/%FF/../docs/specs/x/tasks.md`,
        old_string: "[ ]",
        new_string: "[x]",
      });
      const run = () => runGate(gateScriptPath, payload, tmpDir, { env: { LANG: "en_US.UTF-8", LC_ALL: "en_US.UTF-8" } });
      denies(NO_PASS_RE)(run());
      fs.writeFileSync(executionPath, EXECUTION_WITH_PASS);
      allows(run());
    });
  });

  test("grok file URL whose two readings are both tasks.md needs a PASS for both", () => {
    withTempDir("akili-gate-grok-", (tmpDir) => {
      specAt(tmpDir, "docs/specs/x", EXECUTION_NO_PASS);
      specAt(tmpDir, "docs/specs/y", EXECUTION_WITH_PASS);
      // Uncut: docs/specs/y/tasks.md (the text after "?" folds back). Cut: x.
      const payload = grok("search_replace", {
        file_path: `file://${tmpDir}/docs/specs/x/tasks.md?/../../y/tasks.md`,
        old_string: "[ ]",
        new_string: "[x]",
      });
      denies(NO_PASS_RE)(runGate(gateScriptPath, payload, tmpDir));
      fs.writeFileSync(path.join(tmpDir, "docs/specs/x/execution.md"), EXECUTION_WITH_PASS);
      allows(runGate(gateScriptPath, payload, tmpDir));
    });
  });

  test("grok file URL with a query for another file is allowed", () => {
    grokWithPass((_, tmp) => grok("write", { file_path: `file://${tmp}/notes.md?a`, content: "[x]" }), allows);
  });

  test("grok truncated input on tasks.md is denied", () => {
    grokWithPass(
      (file) => grok("search_replace", { file_path: file, old_string: "a", new_string: "b" }, { toolInputTruncated: true }),
      denies(/truncated/)
    );
  });

  test("grok truncated input and unknown tool on another file are allowed (scope comes first)", () => {
    grokWithPass(
      (_, tmp) => grok("hashline_edit", { file_path: `${tmp}/notes.md` }, { toolInputTruncated: true }),
      allows
    );
  });

  test("grok truncation is reported before the unknown tool (order of rules)", () => {
    grokWithPass((file) => grok("hashline_edit", { file_path: file }, { toolInputTruncated: true }), denies(/truncated/));
  });

  for (const tool of ["hashline_edit", "EditNotebook", "Edit"]) {
    test(`grok tool ${tool} on tasks.md is denied`, () => {
      grokWithPass(
        (file) => grok(tool, { file_path: file, old_string: "a", new_string: "b" }),
        denies(new RegExp(`unrecognized tool "${tool}"`))
      );
    });
  }

  for (const [tool, input] of [
    ["StrReplace", { old_string: "second", new_string: "2nd" }],
    ["Write", { content: TASKS_NO_NEW_X }],
    ["write", { contents: TASKS_NO_NEW_X }],
  ]) {
    test(`grok tool ${tool} with ${Object.keys(input)} and no new [x] is allowed`, () => {
      grokWithPass((file) => grok(tool, { file_path: file, ...input }), allows);
    });
  }

  for (const tool of ["search_replace", "StrReplace"]) {
    for (const [missing, input] of [
      ["old_string", { new_string: "b" }],
      ["new_string", { old_string: "a" }],
    ]) {
      test(`grok ${tool} without ${missing} is denied`, () => {
        grokWithPass((file) => grok(tool, { file_path: file, ...input }), denies(/no readable old_string and new_string/));
      });
    }
  }

  for (const tool of ["write", "Write"]) {
    test(`grok ${tool} without content and contents is denied`, () => {
      grokWithPass((file) => grok(tool, { file_path: file }), denies(/no readable content or contents/));
    });
  }

  test("grok write under `contents` adding a [x] without PASS is denied for the evidence", () => {
    withTempDir("akili-gate-grok-", (tmpDir) => {
      const { tasksPath } = makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const run = runGate(gateScriptPath, grok("write", { file_path: tasksPath, contents: TASKS_WITH_SECOND_X }), tmpDir);
      denies(NO_PASS_RE)(run);
    });
  });

  test("grok file URL with %20 for a file that is not tasks.md is allowed", () => {
    grokWithPass(
      (_, tmp) => grok("write", { file_path: `file://${tmp}/my%20notes.md`, content: "[x]" }),
      allows
    );
  });

  test("grok path that folds away from docs/specs is allowed", () => {
    withTempDir("akili-gate-grok-", (tmpDir) => {
      makeSpecDir(tmpDir, { tasksContent: BASE_TASKS, executionContent: EXECUTION_NO_PASS });
      const payload = grok("write", { file_path: `${tmpDir}/docs/specs/../other/tasks.md`, content: "[x]" });
      allows(runGate(gateScriptPath, payload, tmpDir));
    });
  });
}
