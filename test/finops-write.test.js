"use strict";

// @akili-spec changes/akili-finops (T1)
//
// Seam: resolveRoot / writeFile / mergeAccounts / writeAccounts of lib/write.cjs
// (FR-11 gate, FR-12 write rules, DD-17 merge, DD-23 symlink refusal, A-17).
// Synthetic fixtures only (NFR-5): identifiers are assembled at runtime so no
// 12-digit literal and no ARN literal is committed.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const write = require(path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib", "write.cjs"));

const ACCT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2].join("");
const LEAK_ARN = ["arn", "aws", "iam", "", ACCT, "user/x"].join(":");

function tmp(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "finops-write-")));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// Lists every entry (files and dirs, relative, sorted) under dir; symlinks are listed, never followed.
function tree(dir) {
  const out = [];
  const walk = (d, prefix) => {
    for (const name of fs.readdirSync(d).sort()) {
      const full = path.join(d, name);
      const st = fs.lstatSync(full);
      out.push(prefix + name + (st.isSymbolicLink() ? "@" : st.isDirectory() ? "/" : ""));
      if (st.isDirectory() && !st.isSymbolicLink()) walk(full, prefix + name + "/");
    }
  };
  walk(dir, "");
  return out;
}

// Returns false (after t.skip) when the OS refuses symlink creation.
function symlinkOrSkip(t, target, linkPath, type) {
  try {
    fs.symlinkSync(target, linkPath, type);
    return true;
  } catch (err) {
    t.skip(`symlink creation refused by this OS (${err.code})`);
    return false;
  }
}

const thrown = (fn) => {
  try {
    fn();
  } catch (err) {
    return err;
  }
  assert.fail("expected the call to throw");
};

// ---------- resolveRoot ----------

test("resolveRoot: default is <target>/docs/finops, resolved once and not created", (t) => {
  const target = tmp(t);
  const root = write.resolveRoot({ target });
  assert.equal(root, path.join(target, "docs", "finops"));
  assert.deepEqual(tree(target), []);
});

test("resolveRoot: --out outside the target; writes land there and nothing appears in the target (FR-12 pilot)", (t) => {
  const target = tmp(t);
  fs.mkdirSync(path.join(target, "docs"));
  fs.writeFileSync(path.join(target, "README.md"), "target readme\n");
  const before = tree(target);
  const outside = tmp(t);
  const root = write.resolveRoot({ out: path.join(outside, "run1"), target });
  assert.equal(root, path.join(outside, "run1"));
  write.writeFile(root, "inventory.md", "# inventory\n");
  write.writeFile(root, "estimates/2026-12-01.md", "# estimate\n");
  assert.deepEqual(tree(target), before);
  assert.deepEqual(tree(outside), ["run1/", "run1/estimates/", "run1/estimates/2026-12-01.md", "run1/inventory.md"]);
});

test("resolveRoot: a docs/finops symlink planted in the target is refused (DD-23 safety row)", (t) => {
  const target = tmp(t);
  const outside = tmp(t);
  if (!symlinkOrSkip(t, outside, path.join(target, "docs"), "dir")) return;
  const err = thrown(() => write.resolveRoot({ target }));
  assert.equal(err.code, "SYMLINK");
  assert.equal(err.message, "refused: symlink in output path");
});

test("resolveRoot: docs/finops itself a symlink is refused", (t) => {
  const target = tmp(t);
  const outside = tmp(t);
  fs.mkdirSync(path.join(target, "docs"));
  if (!symlinkOrSkip(t, outside, path.join(target, "docs", "finops"), "dir")) return;
  assert.equal(thrown(() => write.resolveRoot({ target })).code, "SYMLINK");
});

// ---------- writeFile: location and atomicity ----------

test("writeFile: creates nested dirs, writes the bytes, leaves no temp file, overwrites a generated file", (t) => {
  const root = path.join(tmp(t), "out");
  const r = write.writeFile(root, "estimates/2026-12-01.json", '{"a":1}\n');
  assert.equal(r.path, path.join(root, "estimates", "2026-12-01.json"));
  assert.equal(fs.readFileSync(r.path, "utf8"), '{"a":1}\n');
  write.writeFile(root, "estimates/2026-12-01.json", '{"a":2}\n'); // same date -> replaced
  assert.equal(fs.readFileSync(r.path, "utf8"), '{"a":2}\n');
  assert.deepEqual(tree(root), ["estimates/", "estimates/2026-12-01.json"]);
});

test("writeFile: accepts a Buffer and scans its final bytes", (t) => {
  const root = path.join(tmp(t), "out");
  write.writeFile(root, "a.md", Buffer.from("fine\n"));
  assert.equal(fs.readFileSync(path.join(root, "a.md"), "utf8"), "fine\n");
  assert.equal(thrown(() => write.writeFile(root, "b.md", Buffer.from(`id ${ACCT}`))).code, "REDACTION");
  assert.throws(() => write.writeFile(root, "c.md", 42), TypeError);
});

test("writeFile: a path that escapes the root is refused and nothing is written", (t) => {
  const base = tmp(t);
  const root = path.join(base, "out");
  fs.mkdirSync(root);
  for (const rel of ["../escape.md", "a/../../escape.md", "..\\escape.md", path.join(base, "abs.md"), "/abs.md", "C:\\abs.md", ""]) {
    const err = thrown(() => write.writeFile(root, rel, "x\n"));
    assert.ok(err instanceof write.WriteRefused, `${rel}: ${err.message}`);
    assert.ok(["ESCAPE", "BADPATH"].includes(err.code), rel);
  }
  assert.deepEqual(tree(base), ["out/"]);
});

// ---------- writeFile: symlinks (A-17, DD-23) ----------

test("writeFile: a symlinked directory component below the root is refused; nothing lands outside (A-17)", (t) => {
  const base = tmp(t);
  const root = path.join(base, "out");
  const outside = path.join(base, "elsewhere");
  fs.mkdirSync(root);
  fs.mkdirSync(outside);
  if (!symlinkOrSkip(t, outside, path.join(root, "estimates"), "dir")) return;
  const err = thrown(() => write.writeFile(root, "estimates/2026-12-01.md", "# e\n"));
  assert.equal(err.code, "SYMLINK");
  assert.equal(err.message, "refused: symlink in output path");
  assert.deepEqual(tree(outside), []);
});

test("writeFile: a symlink deeper in the path is refused", (t) => {
  const base = tmp(t);
  const root = path.join(base, "out");
  const outside = path.join(base, "elsewhere");
  fs.mkdirSync(path.join(root, "a"), { recursive: true });
  fs.mkdirSync(outside);
  if (!symlinkOrSkip(t, outside, path.join(root, "a", "b"), "dir")) return;
  assert.equal(thrown(() => write.writeFile(root, "a/b/c/f.md", "x\n")).code, "SYMLINK");
  assert.deepEqual(tree(outside), []);
});

test("writeFile: the destination file being a symlink is refused and its target untouched", (t) => {
  const base = tmp(t);
  const root = path.join(base, "out");
  fs.mkdirSync(root);
  const victim = path.join(base, "victim.txt");
  fs.writeFileSync(victim, "original\n");
  if (!symlinkOrSkip(t, victim, path.join(root, "README.md"), "file")) return;
  assert.equal(thrown(() => write.writeFile(root, "README.md", "overwritten\n")).code, "SYMLINK");
  assert.equal(fs.readFileSync(victim, "utf8"), "original\n");
});

// ---------- writeFile: the redaction gate (FR-11) ----------

test("writeFile: the leak scenario is refused with 'redaction: arn, account-id in <file>' and nothing is written", (t) => {
  const root = path.join(tmp(t), "out");
  const err = thrown(() => write.writeFile(root, "inventory.md", `owner ${LEAK_ARN}\n`));
  assert.ok(err instanceof write.WriteRefused);
  assert.equal(err.code, "REDACTION");
  assert.equal(err.message, "redaction: arn, account-id in inventory.md");
  assert.deepEqual(err.classes, ["account-id", "arn"]);
  assert.equal(err.file, "inventory.md");
  assert.ok(!err.message.includes(ACCT), "the message never carries the matched value");
  assert.ok(!err.message.includes("user/x"));
  assert.equal(fs.existsSync(path.join(root, "inventory.md")), false);
  assert.equal(fs.existsSync(root), false, "not even the output directory is created");
});

test("writeFile: a refused write leaves an existing file and the directory untouched", (t) => {
  const root = path.join(tmp(t), "out");
  write.writeFile(root, "estimates/x.md", "good\n");
  const before = tree(root);
  assert.equal(thrown(() => write.writeFile(root, "estimates/x.md", `leak ${ACCT}\n`)).code, "REDACTION");
  assert.equal(fs.readFileSync(path.join(root, "estimates", "x.md"), "utf8"), "good\n");
  assert.deepEqual(tree(root), before);
});

test("writeFile: the same files pass once scrubbed (scenario 1: gate still runs on the final file and passes)", (t) => {
  const redact = require(path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib", "redact.cjs"));
  const root = path.join(tmp(t), "out");
  const clean = redact.scrub(`parameter AccountNumber = ${ACCT}\n`);
  assert.equal(clean, "parameter AccountNumber = <redacted:account>\n");
  write.writeFile(root, "inventory.md", clean);
  assert.equal(fs.readFileSync(path.join(root, "inventory.md"), "utf8"), clean);
});

// ---------- assumptions.json ----------

test("assumptions.json: created when absent, never overwritten once it exists", (t) => {
  const root = path.join(tmp(t), "out");
  write.writeFile(root, "assumptions.json", '{"skeleton":true}\n');
  fs.writeFileSync(path.join(root, "assumptions.json"), '{"user":"values"}\n'); // the user edits it
  for (const rel of ["assumptions.json", "Assumptions.json", "./assumptions.json"]) {
    const err = thrown(() => write.writeFile(root, rel, '{"skeleton":true}\n'));
    assert.equal(err.code, "EXISTS", rel);
  }
  assert.equal(fs.readFileSync(path.join(root, "assumptions.json"), "utf8"), '{"user":"values"}\n');
  assert.deepEqual(tree(root), ["assumptions.json"]);
});

// ---------- mergeAccounts (DD-17) ----------

const row = (over) => ({ label: "Pilot", profile: "profile-a", region: "us-east-1", ownership: "client", modes: ["inventory"], ...over });

test("mergeAccounts: a new profile becomes a new row, shaped label/profile/region/ownership/modes", () => {
  const doc = write.mergeAccounts(undefined, row(), {});
  assert.deepEqual(doc, {
    schemaVersion: 1,
    accounts: [{ label: "Pilot", profile: "profile-a", region: "us-east-1", ownership: "client", modes: ["inventory"] }],
  });
});

test("mergeAccounts: a second profile keeps the first row; rows sort by profile", () => {
  const one = write.mergeAccounts(undefined, row({ profile: "zeta", label: "Z" }), {});
  const two = write.mergeAccounts(one, row({ profile: "alpha", label: "A", ownership: "akili", modes: ["estimate"] }), {});
  assert.deepEqual(
    two.accounts.map((r) => [r.profile, r.label, r.ownership]),
    [
      ["alpha", "A", "akili"],
      ["zeta", "Z", "client"],
    ]
  );
});

test("mergeAccounts: an existing row keeps its ownership unless the flag is passed; modes gain the run mode", () => {
  const first = write.mergeAccounts(undefined, row({ modes: ["inventory"] }), {});
  const again = write.mergeAccounts(first, row({ ownership: "akili", modes: ["estimate"] }), {});
  assert.equal(again.accounts[0].ownership, "client", "row ownership does not change without --ownership");
  assert.deepEqual(again.accounts[0].modes, ["estimate", "inventory"]);
  const flagged = write.mergeAccounts(again, row({ modes: ["estimate"] }), { ownershipFlag: "akili" });
  assert.equal(flagged.accounts[0].ownership, "akili");
  assert.deepEqual(flagged.accounts[0].modes, ["estimate", "inventory"], "modes stay unique");
  assert.equal(flagged.accounts.length, 1);
});

test("mergeAccounts: only the five FR-3 fields are kept; account number, ARN and user name never are", () => {
  const dirty = row({ accountId: ACCT, principalArn: LEAK_ARN, userName: "someone", Account: ACCT });
  const doc = write.mergeAccounts(undefined, dirty, {});
  assert.deepEqual(Object.keys(doc.accounts[0]), ["label", "profile", "region", "ownership", "modes"]);
  assert.ok(!JSON.stringify(doc).includes(ACCT));
});

test("mergeAccounts: rejects what cannot be a row; does not mutate its inputs", () => {
  const existing = write.mergeAccounts(undefined, row(), {});
  const snapshot = JSON.stringify(existing);
  assert.throws(() => write.mergeAccounts(existing, row({ profile: "b", ownership: undefined }), {}), TypeError); // new profile, no ownership
  assert.throws(() => write.mergeAccounts(existing, row({ profile: "b", ownership: "other" }), {}), RangeError);
  assert.throws(() => write.mergeAccounts(existing, row(), { ownershipFlag: "other" }), RangeError);
  assert.throws(() => write.mergeAccounts(existing, row({ profile: "" }), {}), TypeError);
  assert.throws(() => write.mergeAccounts(existing, row({ modes: "inventory" }), {}), TypeError);
  write.mergeAccounts(existing, row({ modes: ["estimate"] }), { ownershipFlag: "akili" });
  assert.equal(JSON.stringify(existing), snapshot);
});

test("mergeAccounts: a new profile takes the ownership flag when the row carries none", () => {
  const doc = write.mergeAccounts(undefined, row({ ownership: undefined }), { ownershipFlag: "akili" });
  assert.equal(doc.accounts[0].ownership, "akili");
});

// ---------- writeAccounts: merge through the writer ----------

test("writeAccounts: two runs with two profiles leave both rows in accounts.json, never overwritten wholesale", (t) => {
  const root = path.join(tmp(t), "out");
  write.writeAccounts(root, row({ profile: "profile-a" }), { generatedAt: "2026-12-01" });
  write.writeAccounts(root, row({ profile: "profile-b", label: "Other", ownership: "akili" }), { generatedAt: "2026-12-01" });
  write.writeAccounts(root, row({ profile: "profile-a", modes: ["estimate"] }), { generatedAt: "2026-12-02" });
  const doc = JSON.parse(fs.readFileSync(path.join(root, "accounts.json"), "utf8"));
  assert.equal(doc.schemaVersion, 1);
  assert.equal(doc.generatedAt, "2026-12-02");
  assert.deepEqual(
    doc.accounts.map((r) => [r.profile, r.ownership, r.modes]),
    [
      ["profile-a", "client", ["estimate", "inventory"]],
      ["profile-b", "akili", ["inventory"]],
    ]
  );
  assert.deepEqual(tree(root), ["accounts.json"]);
});

test("writeAccounts: a corrupt accounts.json is not replaced", (t) => {
  const root = path.join(tmp(t), "out");
  fs.mkdirSync(root);
  fs.writeFileSync(path.join(root, "accounts.json"), "{ not json");
  assert.equal(thrown(() => write.writeAccounts(root, row(), {})).code, "BADJSON");
  assert.equal(fs.readFileSync(path.join(root, "accounts.json"), "utf8"), "{ not json");
});

test("writeAccounts: a row smuggling an account number in a kept field is stopped by the gate", (t) => {
  const root = path.join(tmp(t), "out");
  const err = thrown(() => write.writeAccounts(root, row({ label: `Acct ${ACCT}` }), {}));
  assert.equal(err.code, "REDACTION");
  assert.equal(err.message, "redaction: account-id in accounts.json");
  assert.equal(fs.existsSync(path.join(root, "accounts.json")), false);
});

test("writeFile: JSON with an unquoted AccountId followed by a comma is refused and nothing is written (DD-26)", (t) => {
  const root = path.join(tmp(t), "out");
  const err = thrown(() => write.writeFile(root, "inventory.json", `{"AccountId": ${ACCT}, "Name": "x"}\n`));
  assert.ok(err instanceof write.WriteRefused);
  assert.equal(err.code, "REDACTION");
  assert.equal(err.message, "redaction: account-id in inventory.json");
  assert.ok(!err.message.includes(ACCT));
  assert.equal(fs.existsSync(path.join(root, "inventory.json")), false);
  assert.equal(fs.existsSync(root), false);
});
