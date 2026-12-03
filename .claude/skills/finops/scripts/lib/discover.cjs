"use strict";

// IaC discovery and the inventory object (design.md section 7, DD-3, DD-13, DD-27; FR-6, FR-7).
//
// inventory(target) -> { schemaVersion: 1, sources, notes }, `sources` being the sources[] of
// inventory.json (section 5): one entry per IaC source, sorted by path, never merged, none
// assumed deployed. The caller adds generatedAt and (with --live) the `live` block.
//
// Rules this module owns
//   - Walk with lstat, entries in byte order, `/`-joined paths; a symlink is never followed
//     (a linked candidate is reported `not read`, a linked directory is not entered).
//   - Skip node_modules, .git, .terraform, .aws-sam/cache and cdk.out/asset.*.
//   - A candidate file (.json .yaml .yml .template) over 5 MB is reported
//     `not read (too large (> 5 MB))`, never skipped silently; exactly 5 MB is read.
//   - Read bytes, strip a UTF-8 BOM, turn CRLF / CR into LF, then parse (decode()).
//   - Classify by content: a top-level `Resources` map of `{Type: ...}` objects (CFN; SAM when
//     Transform is AWS::Serverless-2016-10-31), or Terraform `format_version` + planned_values/values.
//     The path only refines the kind (cdk.out template, .serverless package).
//   - CDK app (`cdk.json`): no cdk.out/*.template.json -> `not read: CDK app (no synthesized
//     template)` with the user-run synth command; with templates, staleness compares the newest
//     template mtime with the newest app-source mtime (no git, DD-13). Nothing is ever executed.
//   - Parsed trees are null-prototype, depth <= 64 (DD-27). A file the reader cannot read whole is
//     `not read` with an empty resource list: never a partial list.
//   - Every string that reaches the output (path, logical ID, type, property value) is scrubbed.

const fs = require("fs");
const path = require("path");
const yaml = require("./yaml.cjs");
const cfn = require("./cfn.cjs");
const terraform = require("./terraform.cjs");
const rules = require("./rules.cjs");
const redact = require("./redact.cjs");

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_DEPTH = yaml.MAX_DEPTH;
const CANDIDATE = /\.(json|ya?ml|template)$/i;
const SKIP_DIRS = new Set(["node_modules", ".git", ".terraform"]);
// File names that are never IaC; a lock file can pass 5 MB and would only be noise as `too large`.
const NEVER_IAC = new Set(["package-lock.json", "npm-shrinkwrap.json"]);
const SOURCE_EXT = new Set([".ts", ".js", ".mjs", ".py", ".java", ".cs", ".go"]);
const SNIFF = /AWSTemplateFormatVersion|AWS::[A-Za-z0-9]+::|(?:^|[\s{,"])Resources"?\s*:|"planned_values"|"format_version"/m;
const SYNTH_FIX = "npx cdk synth";

class TooDeep extends Error {}

// ---------- reading ----------

function decode(buffer) {
  let text = buffer.toString("utf8");
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return text.replace(/\r\n?/g, "\n");
}

function describe(source) {
  return `not read: ${source.path} (${source.reason})`;
}

function toTree(value, depth) {
  if (value === null || typeof value !== "object") return value;
  if (depth > MAX_DEPTH) throw new TooDeep();
  if (Array.isArray(value)) return value.map((v) => toTree(v, depth + 1));
  const out = Object.create(null);
  for (const key of Object.keys(value)) out[key] = toTree(value[key], depth + 1);
  return out;
}

function parseJson(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    if (err instanceof RangeError) return { notRead: "nesting too deep" };
    return { notRead: "invalid JSON" };
  }
  try {
    return { tree: toTree(raw, 1) };
  } catch (err) {
    if (err instanceof TooDeep || err instanceof RangeError) return { notRead: "nesting too deep" };
    throw err;
  }
}

// Returns { tree, fmt } or { notRead, fmt }. A `.json` file is JSON only; other extensions are YAML unless they start like JSON and parse as it.
function parseText(text, ext) {
  const first = text.trimStart()[0];
  if (ext === "json" || first === "{" || first === "[") {
    const json = parseJson(text);
    if (json.tree !== undefined || ext === "json" || json.notRead === "nesting too deep") return { ...json, fmt: "json" };
  }
  return { ...yaml.parse(text), fmt: "yaml" };
}

// ---------- walking ----------

const byPath = (a, b) => rules.byteCompare(a.rel, b.rel);

const unreadable = (err) => `unreadable (${err && typeof err.code === "string" ? err.code.replace(/[^A-Z0-9_]/g, "?") : "error"})`;

function walk(root) {
  const files = [];
  const lost = []; // directories or entries the walk could not read: reported as notes, never silently dropped
  const visit = (relDir) => {
    const absDir = relDir === "" ? root : path.join(root, ...relDir.split("/"));
    let names;
    try {
      names = fs.readdirSync(absDir).sort(rules.byteCompare);
    } catch (err) {
      lost.push({ rel: relDir === "" ? "." : relDir, reason: unreadable(err) });
      return;
    }
    for (const name of names) {
      const rel = relDir === "" ? name : `${relDir}/${name}`;
      const abs = path.join(absDir, name);
      let st;
      try {
        st = fs.lstatSync(abs);
      } catch (err) {
        lost.push({ rel, reason: unreadable(err) });
        continue;
      }
      if (st.isSymbolicLink()) {
        if (CANDIDATE.test(name)) files.push({ rel, abs, symlink: true });
        continue;
      }
      if (st.isDirectory()) {
        if (SKIP_DIRS.has(name)) continue;
        if (rel === ".aws-sam/cache" || rel.endsWith("/.aws-sam/cache")) continue;
        if (name.startsWith("asset.") && path.posix.basename(relDir) === "cdk.out") continue;
        visit(rel);
      } else if (st.isFile()) {
        if (name.startsWith("asset.") && path.posix.basename(relDir) === "cdk.out") continue;
        files.push({ rel, abs, size: st.size, mtimeMs: st.mtimeMs });
      }
    }
  };
  visit("");
  files.sort(byPath);
  files.lost = lost;
  return files;
}

// ---------- classification ----------

function kindByExt(name) {
  return /\.ya?ml$/i.test(name) ? "cfn-yaml" : "cfn-json";
}

function templateKind(rel, tree, fmt) {
  const parts = rel.split("/");
  const name = parts[parts.length - 1];
  const dirs = parts.slice(0, -1);
  if (dirs.includes(".serverless") && /^cloudformation-template-.*\.json$/.test(name)) return "serverless";
  if (dirs.includes("cdk.out") && name.endsWith(".template.json")) return "cdk-synth";
  if (cfn.isSam(tree)) return "sam";
  return fmt === "yaml" ? "cfn-yaml" : "cfn-json";
}

const dirOf = (rel) => (rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "");
const dateOf = (ms) => new Date(ms).toISOString().slice(0, 10);

function tally(rows, key) {
  const counts = new Map(); // keys come from the target (resource Type): a Map, then a null-prototype object
  for (const r of rows) counts.set(r[key], (counts.get(r[key]) || 0) + 1);
  const out = Object.create(null);
  for (const k of [...counts.keys()].sort(rules.byteCompare)) out[k] = counts.get(k);
  return out;
}

function notRead(rel, kind, reason, extra) {
  return { path: redact.scrub(rel), kind, status: "not-read", reason: redact.scrub(reason), ...extra, counts: { byType: {}, byCostClass: {} }, resources: [] };
}

// ---------- inventory ----------

function inventory(target) {
  const root = path.resolve(target);
  if (!fs.lstatSync(root).isDirectory()) throw new Error("target is not a directory");
  const files = walk(root);

  const sources = [];
  const parsed = []; // readable IaC documents awaiting extraction
  const paramsByDir = new Map(); // dir -> [{ doc }] JSON files that are not IaC themselves

  for (const file of files) {
    const name = path.posix.basename(file.rel);
    if (!CANDIDATE.test(name) || NEVER_IAC.has(name)) continue;
    if (file.symlink) {
      sources.push(notRead(file.rel, kindByExt(name), "symlink not followed"));
      continue;
    }
    if (file.size > MAX_BYTES) {
      sources.push(notRead(file.rel, kindByExt(name), "too large (> 5 MB)"));
      continue;
    }
    let text;
    try {
      text = decode(fs.readFileSync(file.abs));
    } catch (err) {
      sources.push(notRead(file.rel, kindByExt(name), unreadable(err)));
      continue;
    }
    const ext = /\.json$/i.test(name) ? "json" : "other";
    const result = parseText(text, ext);

    if (result.notRead !== undefined) {
      if (!SNIFF.test(text)) continue;
      const kind = /"planned_values"/.test(text) ? "terraform-json" : result.fmt === "yaml" ? "cfn-yaml" : kindByExt(name);
      sources.push(notRead(file.rel, kind, result.notRead));
      continue;
    }
    const tree = result.tree;
    if (cfn.looksLikeTemplate(tree)) {
      parsed.push({ file, tree, kind: templateKind(file.rel, tree, result.fmt), flavor: "cfn" });
    } else if (terraform.looksLikePlanOrState(tree)) {
      parsed.push({ file, tree, kind: "terraform-json", flavor: "tf" });
    } else if (result.fmt === "json") {
      const dir = dirOf(file.rel);
      if (!paramsByDir.has(dir)) paramsByDir.set(dir, []);
      paramsByDir.get(dir).push({ doc: tree });
    }
  }

  // CDK apps: `cdk.json` marks the app directory; its synthesized templates are sources of their own.
  const appDirs = files.filter((f) => !f.symlink && path.posix.basename(f.rel) === "cdk.json").map((f) => dirOf(f.rel));
  const synthPrefix = (appDir) => (appDir === "" ? "cdk.out/" : `${appDir}/cdk.out/`);
  const templatesOf = (appDir) => files.filter((f) => !f.symlink && f.rel.startsWith(synthPrefix(appDir)) && f.rel.endsWith(".template.json"));
  for (const appDir of appDirs) {
    if (templatesOf(appDir).length > 0) continue;
    const where = appDir === "" ? "." : appDir;
    sources.push(
      notRead(appDir === "" ? "cdk.json" : `${appDir}/cdk.json`, "cdk-app", "CDK app (no synthesized template)", {
        fix: `run \`${SYNTH_FIX}\` in ${redact.scrub(where)} (the user runs it; the inventory never does)`,
      })
    );
  }

  const staleOf = (rel) => {
    const parts = rel.split("/");
    const at = parts.indexOf("cdk.out");
    if (at < 0) return null;
    const appDir = parts.slice(0, at).join("/");
    if (!appDirs.includes(appDir)) return null;
    const templates = templatesOf(appDir);
    const prefix = appDir === "" ? "" : `${appDir}/`;
    let newestTemplate = 0;
    for (const f of templates) newestTemplate = Math.max(newestTemplate, f.mtimeMs);
    let newestSource = 0;
    for (const f of files) {
      if (f.symlink || !f.rel.startsWith(prefix) || f.rel.startsWith(synthPrefix(appDir))) continue;
      if (SOURCE_EXT.has(path.posix.extname(f.rel))) newestSource = Math.max(newestSource, f.mtimeMs);
    }
    if (newestSource > newestTemplate) return { templateDate: dateOf(newestTemplate), newestSourceDate: dateOf(newestSource), appDir };
    return null;
  };

  for (const item of parsed) {
    const { file, tree, kind, flavor } = item;
    const out =
      flavor === "tf"
        ? terraform.extract(tree)
        : cfn.extract(tree, { paramDocs: () => paramsByDir.get(dirOf(file.rel)) || [] });
    if (out.malformed) {
      sources.push(notRead(file.rel, kind, "malformed resource"));
      continue;
    }
    const source = { path: redact.scrub(file.rel), kind, status: "read" };
    if (kind === "cdk-synth") {
      const stale = staleOf(file.rel);
      if (stale) {
        source.stale = { templateDate: stale.templateDate, newestSourceDate: stale.newestSourceDate };
        source.fix = `run \`${SYNTH_FIX}\` in ${redact.scrub(stale.appDir === "" ? "." : stale.appDir)} (the user runs it; the inventory never does)`;
      }
    }
    if (out.parameterCounts) source.parameterCounts = out.parameterCounts;
    if (out.unresolvedParameters) source.unresolvedParameters = out.unresolvedParameters;
    source.counts = { byType: tally(out.resources, "ResourceType"), byCostClass: tally(out.resources, "costClass") };
    source.resources = out.resources;
    sources.push(source);
  }

  sources.sort((a, b) => rules.byteCompare(a.path, b.path));
  const notes = [];
  for (const l of files.lost) notes.push(`not read: ${redact.scrub(l.rel)} (${l.reason})`);
  if (sources.length > 1) {
    const read = sources.filter((s) => s.status === "read").length;
    notes.push(`more than one IaC source found (${sources.length} sources, ${read} read); --live or the user decides which is deployed`);
  }
  return { schemaVersion: 1, sources, notes };
}

module.exports = { MAX_BYTES, decode, describe, inventory };
