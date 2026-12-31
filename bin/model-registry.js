"use strict";
// @akili-spec changes/model-routing-remote-sync
// Pure model-registry contract: validate, compare, merge and export. No file,
// network or process access. Problem strings are built only from fixed text,
// known host keys, tier names, field names and array indexes, never from input.

const { HOST_KEYS } = require("./routing");

const TIERS = ["T1", "T2", "T3", "T4", "T5", "T6"];
// Hosts an outside registry may omit; the packaged entry then fills them.
const OPTIONAL_HOSTS = ["grok"];
const RUNGS = ["low", "medium", "high", "xhigh", "max"];
const MECHANICS = ["label", "cliSuggestion", "pin", "wrapper"];
const MODEL_FIELDS = ["id", "label", "family", "alias", "dated", "planGated", "effortRungs", "wrapperModel"];
const ID_RE = /^[A-Za-z][A-Za-z0-9._/:-]{0,99}$/;
const YAML_WORD_RE = /^(true|false|null|yes|no|on|off|y|n)$/i;
const PLAIN_RE = /^[A-Za-z0-9 .,;()*'+%\-–—≠]{0,100}$/;
const PLACEHOLDER_RE = /<CONFIRM/i;
const PRICE_FIELD_RE = /^(price|prices|pricing|cost|costs|allowance)$/i;
const PRICE_TEXT_RE = /[$€£]\s?\d|\b(USD|EUR)\b/i;
// Object keys that may appear in a message; any other key is shown as `*`.
const KNOWN_KEYS = new Set(["version", "revision", "updatedAt", "crossHost", "hosts", "lastVerified", "models",
  "tierPreference", "notes", ...MECHANICS, ...MODEL_FIELDS, ...TIERS, ...HOST_KEYS]);

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isPlainText = (v) => typeof v === "string" && PLAIN_RE.test(v);
const isText = (v) => isPlainText(v) && v !== "";

function isRealDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isTimestamp(value) {
  const found = typeof value === "string" && /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,3})?Z$/.exec(value);
  return Boolean(found) && isRealDate(found[1]);
}

const childPath = (base, key) => {
  if (typeof key === "number") return `${base}[${key}]`;
  const name = KNOWN_KEYS.has(key) || PRICE_FIELD_RE.test(key) ? key : "*";
  return base ? `${base}.${name}` : name;
};

// Every node of a document, without recursion: input depth is not bounded.
function* walk(root) {
  const stack = [{ key: null, value: root, parent: null }];
  while (stack.length) {
    const node = stack.pop();
    yield node;
    const { value } = node;
    if (value === null || typeof value !== "object") continue;
    const keys = Array.isArray(value) ? [...value.keys()] : Object.keys(value);
    for (let i = keys.length - 1; i >= 0; i--) stack.push({ key: keys[i], value: value[keys[i]], parent: node });
  }
}

function pathOf(node) {
  const keys = [];
  for (let n = node; n.parent; n = n.parent) keys.push(n.key);
  return keys.reduceRight(childPath, "");
}

function checkModel(model, at, ids, add) {
  if (!isObject(model)) return add(at, "must be an object");
  const { id } = model;
  if (typeof id !== "string" || !ID_RE.test(id) || YAML_WORD_RE.test(id)) add(`${at}.id`, "not an accepted model id");
  else if (ids.has(id)) add(`${at}.id`, "repeats an earlier id");
  if (typeof id === "string") ids.add(id);
  if (!isText(model.label)) add(`${at}.label`, "must be non-empty plain text");
  if (model.family !== undefined && !isText(model.family)) add(`${at}.family`, "must be non-empty plain text");
  for (const flag of ["alias", "dated", "planGated"]) {
    if (model[flag] !== undefined && typeof model[flag] !== "boolean") add(`${at}.${flag}`, "must be true or false");
  }
  const rungs = model.effortRungs;
  if (rungs !== undefined && rungs !== null && !(Array.isArray(rungs) && rungs.every((r) => RUNGS.includes(r)))) {
    add(`${at}.effortRungs`, `must be null or a list of ${RUNGS.join(", ")}`);
  }
  if (model.wrapperModel !== undefined && !["flash", "pro"].includes(model.wrapperModel)) {
    add(`${at}.wrapperModel`, "must be flash or pro");
  }
}

function checkHost(host, at, add) {
  if (!isObject(host)) return add(at, "must be an object");
  if (!isRealDate(host.lastVerified)) add(`${at}.lastVerified`, "must be a YYYY-MM-DD date");
  let ids = null; // stays null when there is no model list to check preferences against
  if (!Array.isArray(host.models) || host.models.length === 0) add(`${at}.models`, "must be a non-empty list");
  else {
    ids = new Set();
    host.models.forEach((model, i) => checkModel(model, `${at}.models[${i}]`, ids, add));
  }
  const preference = host.tierPreference;
  if (!isObject(preference)) add(`${at}.tierPreference`, "must be an object");
  else {
    for (const tier of TIERS) {
      const list = preference[tier];
      const where = `${at}.tierPreference.${tier}`;
      if (!Array.isArray(list) || list.length === 0) add(where, "must be a non-empty list");
      else if (new Set(list).size !== list.length) add(where, "repeats an entry");
      else if (ids) list.forEach((id, i) => ids.has(id) || add(`${where}[${i}]`, "is not a model id of this host"));
    }
  }
  const { notes } = host;
  if (notes === undefined) return;
  if (!isObject(notes)) return add(`${at}.notes`, "must be an object");
  for (const tier of TIERS) {
    if (notes[tier] !== undefined && !isPlainText(notes[tier])) add(`${at}.notes.${tier}`, "must be plain text");
  }
}

function validateRegistry(value) {
  const problems = [];
  const add = (where, text) => void problems.push(`${where}: ${text}`);
  if (!isObject(value)) return ["document: must be a JSON object"];
  if (value.version !== 1) add("version", "unsupported, must be the number 1");
  const { revision } = value;
  if (!Number.isInteger(revision) || revision < 1 || revision > 999999999) add("revision", "must be an integer from 1 to 999999999");
  if (!isTimestamp(value.updatedAt)) add("updatedAt", "must be an ISO 8601 UTC timestamp");
  if (!isObject(value.crossHost) || !HOST_KEYS.includes(value.crossHost.T6)) add("crossHost.T6", "must name a known host");
  if (!isObject(value.hosts)) add("hosts", "must be an object");
  else {
    for (const key of HOST_KEYS) {
      // Absent only: a present `null` is checked, and rejected.
      if (OPTIONAL_HOSTS.includes(key) && value.hosts[key] === undefined) continue;
      checkHost(value.hosts[key], `hosts.${key}`, add);
    }
  }
  for (const node of walk(value)) {
    if (PLACEHOLDER_RE.test(node.key) || (typeof node.value === "string" && PLACEHOLDER_RE.test(node.value))) {
      add("placeholder", "the document holds an unresolved <CONFIRM marker");
      break;
    }
  }
  return problems;
}

// Both arguments are valid registries.
function compareRegistries(a, b) {
  return a.revision - b.revision || Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
}

const pick = (source, fields) =>
  Object.fromEntries(fields.filter((f) => source[f] !== undefined).map((f) => [f, structuredClone(source[f])]));

// Mechanics (file paths, commands) come from `packaged` only; `other` is valid.
// A host `other` omits (OPTIONAL_HOSTS) is the whole packaged entry.
function mergeRegistry(packaged, other) {
  const hosts = {};
  for (const key of HOST_KEYS) {
    const data = other.hosts[key];
    if (data === undefined) {
      hosts[key] = structuredClone(packaged.hosts[key]);
      continue;
    }
    hosts[key] = {
      ...pick(packaged.hosts[key], MECHANICS),
      lastVerified: data.lastVerified,
      models: data.models.map((model) => pick(model, MODEL_FIELDS)),
      tierPreference: pick(data.tierPreference, TIERS),
      notes: pick(data.notes || {}, TIERS),
    };
  }
  const { revision, updatedAt } = other;
  return { version: 1, revision, updatedAt, crossHost: { T6: other.crossHost.T6 }, hosts };
}

function toPublishable(packaged) {
  const registry = structuredClone(packaged);
  const removed = [];
  const hosts = isObject(registry.hosts) ? registry.hosts : {};
  for (const [key, host] of Object.entries(hosts)) {
    if (!isObject(host)) continue;
    const at = childPath("hosts", key);
    for (const [tier, list] of Object.entries(isObject(host.tierPreference) ? host.tierPreference : {})) {
      if (!Array.isArray(list)) continue;
      const kept = list.filter((id) => !PLACEHOLDER_RE.test(id));
      if (kept.length === list.length) continue;
      host.tierPreference[tier] = kept;
      removed.push(`${childPath(`${at}.tierPreference`, tier)}: removed an unresolved placeholder candidate`);
    }
    for (const [tier, note] of Object.entries(isObject(host.notes) ? host.notes : {})) {
      if (!PLACEHOLDER_RE.test(note) && !PRICE_TEXT_RE.test(note)) continue;
      delete host.notes[tier];
      removed.push(`${childPath(`${at}.notes`, tier)}: removed a note with a placeholder or pricing`);
    }
  }
  for (const node of walk(registry)) {
    if (!isObject(node.value)) continue;
    for (const name of Object.keys(node.value).filter((k) => PRICE_FIELD_RE.test(k))) {
      delete node.value[name];
      removed.push(`${childPath(pathOf(node), name)}: removed a pricing field`);
    }
  }
  return { registry, removed };
}

function publishableProblems(value) {
  const problems = validateRegistry(value);
  if (!isObject(value)) return problems;
  for (const key of HOST_KEYS) {
    const host = isObject(value.hosts) ? value.hosts[key] : null;
    if (!isObject(host)) continue;
    for (const field of MECHANICS) {
      const present = field === "wrapper" ? isObject(host[field]) : typeof host[field] === "string" && host[field] !== "";
      if (!present) problems.push(`hosts.${key}.${field}: is required in a published file`);
    }
  }
  for (const node of walk(value)) {
    if (PRICE_FIELD_RE.test(node.key) || (typeof node.value === "string" && PRICE_TEXT_RE.test(node.value))) {
      problems.push(`${pathOf(node) || "document"}: pricing is not published`);
    }
  }
  return problems;
}

module.exports = { validateRegistry, compareRegistries, mergeRegistry, toPublishable, publishableProblems };
