"use strict";

// @akili-spec bugfix/known-errors-round4
//
// FR-2 (design 4): the tasks gate gives one answer for one file, whatever the
// notation of its path, and judges every gated file of a patch by the evidence
// of its own spec. AKILI_GATE_SCRIPT points the fixtures at a scratch copy
// (red run, falsifiers). Skipped on win32 for the reason tasks-gate.test.js
// gives: the fixtures spawn a bash script.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const SCRIPT =
  process.env.AKILI_GATE_SCRIPT ||
  path.join(__dirname, "..", ".claude", "skills", "software-architect", "references", "akili-tasks-gate.sh");
const ALLOW_JSON = '{"permission":"allow"}';

if (process.platform === "win32") {
  test("known-errors-round4 gate fixtures", { skip: "windows skip: these fixtures spawn a bash script" }, () => {});
} else {
  const jq = spawnSync("sh", ["-c", "command -v jq"], { encoding: "utf8" }).stdout.trim();
  assert.ok(jq, "jq is required to run the gate fixtures");

  // docs/specs/a has no PASS, docs/specs/b has one.
  const project = () => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "akili-gate-r4-")));
    for (const [spec, evidence] of [["a", "no evidence yet\n"], ["b", "Reviewer PASS\n"]]) {
      const dir = path.join(root, "docs", "specs", spec);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "tasks.md"), "- [ ] T1\n");
      fs.writeFileSync(path.join(dir, "execution.md"), evidence);
    }
    return root;
  };
  const root = project();
  test.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const caseless = fs.existsSync(path.join(root, "DOCS", "SPECS", "b", "TASKS.MD"));

  const run = (payload, { cwd = root, env = {} } = {}) => {
    const r = spawnSync("bash", [SCRIPT], {
      cwd,
      input: JSON.stringify(payload),
      encoding: "utf8",
      timeout: 10000,
      env: { ...process.env, HOME: root, ...env },
    });
    assert.equal(r.error, undefined);
    return r;
  };

  const withCwd = (cwd, p) => (cwd === undefined ? p : { ...p, cwd });
  const edit = (file_path, cwd) => withCwd(cwd, { tool_name: "Edit", tool_input: { file_path, old_string: "- [ ] T1", new_string: "- [x] T1" } });
  const write = (file_path, cwd) => withCwd(cwd, { tool_name: "Write", tool_input: { file_path, content: "- [x] T1\n" } });
  const section = (file, { verb = "Update", tick = true } = {}) =>
    `*** ${verb} File: ${file}\n` + (verb === "Delete" ? "" : `@@\n-- [ ] T1\n+- [${tick ? "x" : " "}] T1\n`);
  const patch = (sections, cwd, eol = "\n") =>
    withCwd(cwd, {
      tool_name: "apply_patch",
      tool_input: { command: `*** Begin Patch\n${sections.join("")}*** End Patch\n`.replace(/\n/g, eol) },
    });
  const HOSTS = {
    "Claude Edit": (p, c) => edit(p, c),
    "Claude Write": (p, c) => write(p, c),
    "Cursor Write": (p, c) => ({ ...write(p, c), cursor_version: "1" }),
    "Codex apply_patch": (p, c) => patch([section(p)], c),
  };

  // [name, path for spec s, payload cwd relative to the root]
  const NOTATIONS = [
    ["inner /./", (s) => `docs/./specs/${s}/tasks.md`, ""],
    ["doubled slash", (s) => `docs//specs/${s}/tasks.md`, ""],
    ["inner ..", (s) => `docs/x/../specs/${s}/tasks.md`, ""],
    ["backslashes", (s) => `docs\\specs\\${s}\\tasks.md`, ""],
    ["absolute with /./", (s) => `${root}/docs/./specs/${s}/tasks.md`, ""],
    ["relative to docs/", (s) => `specs/${s}/tasks.md`, "docs"],
    ["relative to the spec folder", () => "tasks.md", "docs/specs/*"],
    ["./ in the spec folder", () => "./tasks.md", "docs/specs/*"],
    ["other letter case", (s) => `Docs/Specs/${s}/Tasks.MD`, ""],
  ];

  for (const [name, file, dir] of NOTATIONS) {
    test(`2a/2b ${name}: blocked without PASS, allowed with it, every host`, () => {
      for (const [host, make] of Object.entries(HOSTS)) {
        for (const spec of ["a", "b"]) {
          const payload = make(file(spec), path.join(root, dir.replace("*", spec)));
          const r = run(payload);
          // On a case-sensitive disk the evidence of "Docs/Specs" is another folder: blocked.
          const want = spec === "b" && (name !== "other letter case" || caseless) ? 0 : 2;
          assert.equal(r.status, want, `${host}, ${name}, spec ${spec}: ${r.stderr}`);
          assert.equal(r.stdout, want === 0 && host.startsWith("Cursor") ? ALLOW_JSON : "", `${host} ${spec} stdout`);
        }
      }
    });
  }

  test("2a a payload with no cwd joins a relative path to the hook's folder", () => {
    const dir = (s) => ({ cwd: path.join(root, "docs", "specs", s) });
    assert.equal(run(edit("tasks.md"), dir("a")).status, 2);
    assert.equal(run(edit("tasks.md"), dir("b")).status, 0);
  });

  test("2c a path the gate already recognizes keeps today's reading (pins behavior that stays)", () => {
    // Folded, it would be src/tasks.md and out of scope.
    assert.equal(run(edit("docs/specs/a/../../../src/tasks.md", root)).status, 2);
    assert.equal(run(patch([section("docs/specs/a/../../../src/tasks.md")], root)).status, 2);
    // Relative: evidence from the hook's folder, not from the payload's cwd.
    assert.equal(run(edit("docs/specs/b/tasks.md", "/nowhere")).status, 0);
  });

  test("2d a path outside docs/specs/*/tasks.md stays allowed (pins behavior that stays)", () => {
    for (const file of ["src/tasks.md", "docs/specs/a/other.md", "docs/myspecs/a/tasks.md", "docs/specs/a/tasks.md.bak", "docs/specs/../x/tasks.MD.txt", ""]) {
      for (const [host, make] of Object.entries(HOSTS)) {
        if (host.startsWith("Codex") && !file) continue;
        const r = run(make(file, root));
        assert.equal(r.status, 0, `${host} ${file}: ${r.stderr}`);
        assert.equal(r.stdout, host.startsWith("Cursor") ? ALLOW_JSON : "");
      }
    }
  });

  test("2a a drive-relative path on another drive is blocked: no evidence is readable", () => {
    assert.equal(run(edit("Q:docs/./specs/b/tasks.md", "C:/w")).status, 2);
  });

  const plain = (s) => `docs/specs/${s}/tasks.md`;
  const odd = (s) => `docs/./specs/${s}/tasks.md`;
  for (const [label, a, b] of [["both plain", plain, plain], ["a new notation", odd, plain], ["b new notation", plain, odd], ["both new", odd, odd]]) {
    test(`2e two-spec patch, ${label}: a PASS for b never stands in for a, both orders, LF and CRLF${label === "b new notation" ? " (pins behavior that stays)" : ""}`, () => {
      for (const order of [["a", "b"], ["b", "a"]]) {
        for (const eol of ["\n", "\r\n"]) {
          const make = { a, b };
          const r = run(patch(order.map((s) => section(make[s](s))), root, eol));
          assert.equal(r.status, 2, `${order.join(",")} ${JSON.stringify(eol)}: ${r.stderr}`);
          assert.match(r.stderr, /docs\/specs\/a\/execution\.md contains no PASS/);
        }
      }
    });
  }

  test("2e a gated file with no new [x] needs no evidence; each file is judged alone", () => {
    // As written, the last matched path (spec a) is still judged against every
    // added line, as before; so the plain form lists spec a first.
    for (const sections of [
      [section(plain("a"), { tick: false }), section(plain("b"))],
      [section(odd("a"), { tick: false }), section(odd("b"))],
      [section(odd("b")), section(odd("a"), { tick: false })],
      [section(odd("a"), { tick: false }), section("src/x.md")],
    ]) {
      const r = run({ ...patch(sections, root), cursor_version: "1" });
      assert.equal(r.status, 0, r.stderr);
      assert.equal(r.stdout, ALLOW_JSON, "exactly one allow object");
    }
    assert.equal(run(patch([section(plain("b")), section(plain("a"), { tick: false })], root)).status, 2);
    const denied = run({ ...patch([section(odd("b")), section(odd("a"))], root), cursor_version: "1" });
    assert.equal(denied.status, 2);
    assert.equal(denied.stdout, "", "nothing on stdout on a deny");
  });

  test("2e a delete of a gated file is denied in every notation, and beside another file", () => {
    for (const [name, file, dir] of NOTATIONS) {
      const r = run(patch([section("src/x.md"), section(file("b"), { verb: "Delete" })], path.join(root, dir.replace("*", "b"))));
      assert.equal(r.status, 2, `${name}: ${r.stderr}`);
      assert.match(r.stderr, /deletes/);
    }
  });

  test("2a a jq that ends lines with CRLF does not hide a match", () => {
    // Empty output stays empty: the host markers (cursor_version, hookEventName) are not part of this.
    const bin = path.join(root, "shim");
    fs.mkdirSync(bin, { recursive: true });
    fs.writeFileSync(path.join(bin, "jq"), `#!/bin/bash\n'${jq}' "$@" | awk '{ if (length) printf "%s\\r\\n", $0; else print }'\n`, { mode: 0o755 });
    const env = { PATH: `${bin}:${process.env.PATH}` };
    for (const file of [plain, odd]) {
      for (const make of [edit, write]) {
        assert.equal(run(make(file("a"), root), { env }).status, 2);
        assert.equal(run(make(file("b"), root), { env }).status, 0);
      }
    }
    assert.equal(run(patch([section(odd("a"))], root), { env }).status, 2);
  });

  // Only a trailing CR is jq's line ending; one inside a path names another folder.
  test("2b/2c a CR inside a path, tool name or cwd is not deleted", () => {
    const cr = path.join(root, "docs", "specs", "b\r");
    const forms = ["docs/specs/b\r/tasks.md", "docs/./specs/b\r/tasks.md"];
    const rows = () =>
      forms.flatMap((f) => [
        [`Edit ${JSON.stringify(f)}`, edit(f, root)],
        [`Write ${JSON.stringify(f)}`, write(f, root)],
        [`patch ${JSON.stringify(f)}`, patch([section(f)], root)],
      ]);
    const check = (want) => {
      for (const [name, payload] of rows()) assert.equal(run(payload).status, want, name);
    };
    check(2); // no such folder: spec b's PASS never stands in
    assert.equal(run(edit("tasks.md", `${cr}/.`)).status, 2, "cwd");
    assert.equal(run({ ...edit(plain("b"), root), tool_name: "Ed\rit" }).status, 2, "tool name");
    fs.mkdirSync(cr);
    try {
      fs.writeFileSync(path.join(cr, "execution.md"), "Reviewer PASS\n");
      check(0); // the evidence is read from that folder
    } finally {
      fs.rmSync(cr, { recursive: true, force: true });
    }
  });

  // A CRLF patch read through a CRLF jq ends each header in two CRs.
  test("2e a CRLF patch through a CRLF jq: blocked without PASS, allowed with it", () => {
    const bin = path.join(root, "shim2");
    fs.mkdirSync(bin, { recursive: true });
    fs.writeFileSync(path.join(bin, "jq"), `#!/bin/bash\n'${jq}' "$@" | awk '{ if (length) printf "%s\\r\\n", $0; else print }'\n`, { mode: 0o755 });
    const env = { PATH: `${bin}:${process.env.PATH}` };
    const other = section("src/x.md");
    const back = (s) => `docs\\specs\\${s}\\tasks.md`;
    const rows = (s) => [
      ["/./ alone", [section(odd(s))], root],
      ["/./ in three files", [other, section(odd(s)), section(plain("b"))], root],
      ["backslashes alone", [section(back(s))], root],
      ["backslashes in three files", [other, section(back(s)), section(plain("b"))], root],
      ["tasks.md in the spec folder", [section("tasks.md")], path.join(root, "docs", "specs", s)],
      ["plain, then b", [section(plain(s)), section(plain("b"))], root],
    ];
    for (const [spec, want] of [["a", 2], ["b", 0]]) {
      for (const [name, sections, cwd] of rows(spec)) {
        const r = run(patch(sections, cwd, "\r\n"), { env });
        assert.equal(r.status, want, `${name}, spec ${spec}: ${r.stderr}`);
      }
    }
  });
}
