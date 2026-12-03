"use strict";

// The only module of the finops skill that writes files (design.md section 7,
// FR-11, FR-12, DD-17, DD-23, A-17). Everything a run writes passes through
// writeFile(), which
//   1. refuses a relative path that could leave the output root,
//   2. runs the redaction gate on the final bytes BEFORE touching the disk
//      (a refusal names the file and the classes, never the matched value),
//   3. walks every component below the root with lstat and refuses a symlink,
//   4. writes a `wx` temp file in the destination directory and renames it.
// assumptions.json is never overwritten; accounts.json is merged by profile.
//
// Scope note: lstat-then-write is not atomic against a concurrent process that
// swaps a directory for a symlink between the check and the rename; the CLI is
// a single short-lived process writing into its own output directory.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const redact = require("./redact.cjs");

class WriteRefused extends Error {
  constructor(code, message, extra) {
    super(message);
    this.name = "WriteRefused";
    this.code = code;
    if (extra) Object.assign(this, extra);
  }
}

const SYMLINK_MESSAGE = "refused: symlink in output path";
const OWNERSHIP = ["akili", "client"];
// Display order for the refusal message: FR-11 shows `redaction: arn, account-id in <file>`.
const DISPLAY_ORDER = ["arn", "account-id", "access-key", "secret-key", "session-token", "physical-id", "email"];

function symlinkRefusal() {
  return new WriteRefused("SYMLINK", SYMLINK_MESSAGE);
}

function lstatOrNull(p) {
  try {
    return fs.lstatSync(p);
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

// ---------- output root ----------

// Resolves the output root once. `out` (--out) is realpath'd as far as it exists;
// without it the root is <target>/docs/finops, and there `docs` and `finops` must
// not be symlinks (a target that ships one would redirect every write).
function resolveRoot({ out, target } = {}) {
  if (typeof out === "string" && out !== "") {
    const abs = path.resolve(out);
    let existing = abs;
    const tail = [];
    for (;;) {
      try {
        const real = fs.realpathSync(existing);
        if (tail.length > 0 && lstatOrNull(path.join(real, tail[0]))) throw symlinkRefusal(); // dangling link
        return path.join(real, ...tail);
      } catch (err) {
        if (err instanceof WriteRefused) throw err;
        if (err.code !== "ENOENT") throw err;
        const parent = path.dirname(existing);
        if (parent === existing) throw err;
        tail.unshift(path.basename(existing));
        existing = parent;
      }
    }
  }
  if (typeof target !== "string" || target === "") throw new WriteRefused("BADPATH", "refused: no output location");
  let cur = fs.realpathSync(target);
  for (const seg of ["docs", "finops"]) {
    cur = path.join(cur, seg);
    const st = lstatOrNull(cur);
    if (st && st.isSymbolicLink()) throw symlinkRefusal();
    if (st && !st.isDirectory()) throw new WriteRefused("NOTDIR", "refused: output path component is not a directory");
  }
  return cur;
}

// ---------- relative path ----------

function splitRel(rel) {
  if (typeof rel !== "string" || rel === "" || rel.includes("\0")) throw new WriteRefused("BADPATH", "refused: invalid output path");
  if (path.isAbsolute(rel) || /^[A-Za-z]:/.test(rel) || rel.startsWith("/") || rel.startsWith("\\")) {
    throw new WriteRefused("ESCAPE", "refused: output path escapes the output directory");
  }
  const segs = rel.split(/[\\/]+/).filter((s) => s !== "" && s !== ".");
  if (segs.includes("..")) throw new WriteRefused("ESCAPE", "refused: output path escapes the output directory");
  if (segs.length === 0) throw new WriteRefused("BADPATH", "refused: invalid output path");
  return segs;
}

// ---------- the write ----------

function writeFile(root, rel, content) {
  const segs = splitRel(rel);
  const display = segs.join("/");
  let bytes;
  if (Buffer.isBuffer(content)) bytes = content;
  else if (typeof content === "string") bytes = Buffer.from(content, "utf8");
  else throw new TypeError("content must be a string or a Buffer");

  // Redaction gate: on the final bytes, before anything exists on disk.
  const classes = redact.scan(bytes.toString("utf8"));
  if (classes.length > 0) {
    const shown = [...classes].sort((a, b) => DISPLAY_ORDER.indexOf(a) - DISPLAY_ORDER.indexOf(b));
    throw new WriteRefused("REDACTION", `redaction: ${shown.join(", ")} in ${display}`, { classes, file: display });
  }

  const protectedName = segs.length === 1 && segs[0].toLowerCase() === "assumptions.json";

  fs.mkdirSync(root, { recursive: true });
  const rootStat = fs.lstatSync(root);
  if (rootStat.isSymbolicLink()) throw symlinkRefusal();

  // lstat every component below the root; create the missing ones one at a time.
  let dir = root;
  for (const seg of segs.slice(0, -1)) {
    dir = path.join(dir, seg);
    let st = lstatOrNull(dir);
    if (!st) {
      fs.mkdirSync(dir);
      st = fs.lstatSync(dir);
    }
    if (st.isSymbolicLink()) throw symlinkRefusal();
    if (!st.isDirectory()) throw new WriteRefused("NOTDIR", "refused: output path component is not a directory");
  }

  const base = segs[segs.length - 1];
  const dest = path.join(dir, base);
  const existing = lstatOrNull(dest);
  if (existing) {
    if (existing.isSymbolicLink()) throw symlinkRefusal();
    if (!existing.isFile()) throw new WriteRefused("NOTDIR", "refused: output path component is not a file");
    if (protectedName) {
      throw new WriteRefused("EXISTS", "refused: assumptions.json exists and is never overwritten", { file: display });
    }
  } else if (protectedName) {
    // Case-insensitive file systems: a differently-cased sibling is the same file.
    const sibling = fs.readdirSync(dir).find((n) => n.toLowerCase() === "assumptions.json");
    if (sibling) throw new WriteRefused("EXISTS", "refused: assumptions.json exists and is never overwritten", { file: display });
  }

  const tmp = path.join(dir, `.${base}.${crypto.randomBytes(6).toString("hex")}.tmp`);
  let fd;
  try {
    fd = fs.openSync(tmp, "wx", 0o644);
    fs.writeSync(fd, bytes, 0, bytes.length);
    fs.closeSync(fd);
    fd = undefined;
    fs.renameSync(tmp, dest);
  } catch (err) {
    if (fd !== undefined) fs.closeSync(fd);
    try {
      fs.unlinkSync(tmp);
    } catch (_) {
      // temp file was never created or is already gone
    }
    throw err;
  }
  return { path: dest, rel: display, bytes: bytes.length };
}

// ---------- accounts.json (DD-17) ----------

function nonEmptyString(v) {
  return typeof v === "string" && v !== "";
}

function sortedUnique(list) {
  return [...new Set(list)].sort();
}

// Merges one Accounts row into the accounts document, keyed by profile.
//  - a new profile becomes a new row; its ownership is the flag, else the row's;
//  - an existing row keeps label, region and ownership; ownership changes only
//    on an explicit ownershipFlag; modes[] gains the run's modes;
//  - only the five FR-3 fields are ever kept, so an account number, principal ARN
//    or user name handed in with the row never reaches the file;
//  - inputs are not mutated; rows come back sorted by profile.
function mergeAccounts(existing, row, opts = {}) {
  if (row === null || typeof row !== "object") throw new TypeError("row must be an object");
  if (!nonEmptyString(row.profile)) throw new TypeError("row.profile must be a non-empty string");
  if (!Array.isArray(row.modes) || row.modes.length === 0 || !row.modes.every(nonEmptyString)) {
    throw new TypeError("row.modes must be a non-empty array of strings");
  }
  const flag = opts.ownershipFlag;
  if (flag !== undefined && flag !== null && !OWNERSHIP.includes(flag)) throw new RangeError("ownership must be akili or client");
  if (row.ownership !== undefined && row.ownership !== null && !OWNERSHIP.includes(row.ownership)) {
    throw new RangeError("ownership must be akili or client");
  }

  const doc = Array.isArray(existing) ? { accounts: existing } : existing && typeof existing === "object" ? existing : {};
  const rows = (Array.isArray(doc.accounts) ? doc.accounts : []).map((r) => ({ ...r, ...(Array.isArray(r.modes) ? { modes: [...r.modes] } : {}) }));
  const at = rows.findIndex((r) => r.profile === row.profile);

  if (at < 0) {
    const ownership = flag || row.ownership;
    if (!OWNERSHIP.includes(ownership)) throw new TypeError("ownership is required for a new profile");
    if (!nonEmptyString(row.label) || !nonEmptyString(row.region)) throw new TypeError("label and region are required for a new profile");
    rows.push({ label: row.label, profile: row.profile, region: row.region, ownership, modes: sortedUnique(row.modes) });
  } else {
    const cur = rows[at];
    const ownership = flag || (OWNERSHIP.includes(cur.ownership) ? cur.ownership : row.ownership);
    if (!OWNERSHIP.includes(ownership)) throw new TypeError("ownership is required");
    rows[at] = {
      label: cur.label,
      profile: cur.profile,
      region: cur.region,
      ownership,
      modes: sortedUnique([...(Array.isArray(cur.modes) ? cur.modes : []), ...row.modes]),
    };
  }
  rows.sort((a, b) => (a.profile < b.profile ? -1 : a.profile > b.profile ? 1 : 0));

  const out = { ...doc, schemaVersion: 1, accounts: rows };
  if (opts.generatedAt !== undefined) out.generatedAt = opts.generatedAt;
  return out;
}

// Reads accounts.json under root (a corrupt or symlinked file is refused, never
// replaced), merges the row, and writes the result through writeFile().
function writeAccounts(root, row, opts = {}) {
  const file = path.join(root, "accounts.json");
  const st = lstatOrNull(file);
  let existing;
  if (st) {
    if (st.isSymbolicLink()) throw symlinkRefusal();
    try {
      existing = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (_) {
      throw new WriteRefused("BADJSON", "refused: accounts.json is not valid JSON and is not replaced", { file: "accounts.json" });
    }
  }
  const doc = mergeAccounts(existing, row, opts);
  return writeFile(root, "accounts.json", JSON.stringify(doc, null, 2) + "\n");
}

module.exports = { WriteRefused, resolveRoot, writeFile, mergeAccounts, writeAccounts };
