"use strict";

// @akili-spec changes/model-routing-remote-sync
// T1: the pure registry contract (FR-1, FR-2, FR-3, FR-4 freshness, FR-8
// projection). Expected values come from requirements.md and design.md §6.
// Every rejection fixture is the valid one with exactly one change.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const m = require("../bin/model-registry");

const REGISTRY_PATH = path.join(__dirname, "..", ".claude", "templates", "model-registry.json");
const HOSTS = ["claude", "opencode", "antigravity", "codex", "cursor", "grok"];
const TIERS = ["T1", "T2", "T3", "T4", "T5", "T6"];
const packagedRegistry = () => JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));

// models[2] (`spare`) is in no preference, so changing it breaks one rule only.
function validHost(key) {
  return {
    label: `Label ${key}`,
    cliSuggestion: `run-${key}`,
    lastVerified: "2026-12-23",
    pin: `https://example.test/${key}`,
    wrapper: { location: `.${key}/<role>.md`, shape: "md-yaml" },
    models: [
      { id: "alpha", label: "Alpha", alias: true, dated: false, effortRungs: null },
      { id: "vendor/beta-2:1_x", label: "Beta (High)", family: "Beta", planGated: true, effortRungs: ["low", "max"], wrapperModel: "pro" },
      { id: "spare", label: "Spare" },
    ],
    tierPreference: Object.fromEntries(TIERS.map((t) => [t, ["alpha", "vendor/beta-2:1_x"]])),
    notes: { T3: "*(≠ T2; third-party models need Premium or above)*" },
  };
}

function valid() {
  return {
    version: 1,
    revision: 7,
    updatedAt: "2026-12-25T10:30:00Z",
    crossHost: { T6: "antigravity" },
    hosts: Object.fromEntries(HOSTS.map((h) => [h, validHost(h)])),
  };
}

const changed = (mutate, base = valid()) => {
  mutate(base);
  return base;
};
const fields = (problems) => problems.map((p) => p.slice(0, p.indexOf(":")));
const C = (r) => r.hosts.claude;
const SPARE = (r) => r.hosts.claude.models[2];

// ---- validateRegistry -------------------------------------------------------

test("validate: the valid fixture has no problem", () => {
  assert.deepEqual(m.validateRegistry(valid()), []);
});

const REJECTED = {
  version: [
    ["version 2", (r) => (r.version = 2)],
    ["version \"1\"", (r) => (r.version = "1")],
    ["no version", (r) => delete r.version],
  ],
  revision: [
    ["missing", (r) => delete r.revision],
    ["zero", (r) => (r.revision = 0)],
    ["too large", (r) => (r.revision = 1000000000)],
    ["fraction", (r) => (r.revision = 1.5)],
    ["text", (r) => (r.revision = "7")],
  ],
  updatedAt: [
    ["missing", (r) => delete r.updatedAt],
    ["date only", (r) => (r.updatedAt = "2026-12-25")],
    ["offset", (r) => (r.updatedAt = "2026-12-25T10:30:00+02:00")],
    ["30 February", (r) => (r.updatedAt = "2026-02-30T00:00:00Z")],
    ["hour 24", (r) => (r.updatedAt = "2026-12-25T24:00:00Z")],
    ["minute 60", (r) => (r.updatedAt = "2026-12-25T10:60:00Z")],
    ["second 60", (r) => (r.updatedAt = "2026-12-25T10:30:60Z")],
    ["four fraction digits", (r) => (r.updatedAt = "2026-12-25T10:30:00.0000Z")],
    ["not text", (r) => (r.updatedAt = ["2026-12-25T10:30:00Z"])],
  ],
  "crossHost.T6": [
    ["unknown host", (r) => (r.crossHost.T6 = "vim")],
    ["no crossHost", (r) => delete r.crossHost],
  ],
  hosts: [["not an object", (r) => (r.hosts = [])]],
  // `grok` is optional in an outside registry (routing-grok.test.js).
  ...Object.fromEntries(HOSTS.filter((h) => h !== "grok").map((h) => [`hosts.${h}`, [["missing", (r) => delete r.hosts[h]]]])),
  "hosts.claude.lastVerified": [
    ["30 February", (r) => (C(r).lastVerified = "2026-02-30")],
    ["other format", (r) => (C(r).lastVerified = "23/12/2026")],
    ["month 13", (r) => (C(r).lastVerified = "2026-13-01")],
    ["six digit year", (r) => (C(r).lastVerified = "+010000-01-01")],
    ["not text", (r) => (C(r).lastVerified = ["2026-12-23"])],
  ],
  "hosts.claude.models": [
    ["not an array", (r) => (C(r).models = {})],
    ["empty", (r) => (C(r).models = [])],
  ],
  "hosts.claude.models[2]": [["entry not an object", (r) => (C(r).models[2] = null)]],
  "hosts.claude.models[2].id": [
    ["missing", (r) => delete SPARE(r).id],
    ["duplicate", (r) => (SPARE(r).id = "alpha")],
    ["space", (r) => (SPARE(r).id = "a b")],
    ["starts with a digit", (r) => (SPARE(r).id = "4alpha")],
    ["101 characters", (r) => (SPARE(r).id = "a".repeat(101))],
    ...["true", "false", "Null", "YES", "no", "on", "Off", "y", "N"].map((w) => [`YAML word ${w}`, (r) => (SPARE(r).id = w)]),
  ],
  "hosts.claude.models[2].label": [
    ["missing", (r) => delete SPARE(r).label],
    ["empty", (r) => (SPARE(r).label = "")],
    ["line break", (r) => (SPARE(r).label = "a\nb")],
    ["zero width space", (r) => (SPARE(r).label = "a\u200bb")],
    ["code mark", (r) => (SPARE(r).label = "a `rm`")],
    ["table pipe", (r) => (SPARE(r).label = "a | b")],
    ["tag", (r) => (SPARE(r).label = "<b>")],
    ["URL", (r) => (SPARE(r).label = "see https://example.test")],
    ["101 characters", (r) => (SPARE(r).label = "a".repeat(101))],
  ],
  "hosts.claude.models[2].family": [
    ["empty", (r) => (SPARE(r).family = "")],
    ["not text", (r) => (SPARE(r).family = 3)],
  ],
  "hosts.claude.models[2].alias": [["not boolean", (r) => (SPARE(r).alias = "true")]],
  "hosts.claude.models[2].dated": [["not boolean", (r) => (SPARE(r).dated = 0)]],
  "hosts.claude.models[2].planGated": [["not boolean", (r) => (SPARE(r).planGated = null)]],
  "hosts.claude.models[2].effortRungs": [
    ["unknown rung", (r) => (SPARE(r).effortRungs = ["huge"])],
    ["not an array", (r) => (SPARE(r).effortRungs = "high")],
  ],
  "hosts.claude.models[2].wrapperModel": [["other value", (r) => (SPARE(r).wrapperModel = "ultra")]],
  "hosts.claude.tierPreference": [["missing", (r) => delete C(r).tierPreference]],
  "hosts.claude.tierPreference.T4": [
    ["empty", (r) => (C(r).tierPreference.T4 = [])],
    ["repeat", (r) => (C(r).tierPreference.T4 = ["alpha", "alpha"])],
  ],
  "hosts.claude.tierPreference.T4[0]": [["not an id of the host", (r) => (C(r).tierPreference.T4 = ["ghost"])]],
  "hosts.claude.notes": [["not an object", (r) => (C(r).notes = "text")]],
  "hosts.claude.notes.T5": [
    ["URL", (r) => (C(r).notes.T5 = "http://example.test")],
    ["not text", (r) => (C(r).notes.T5 = 5)],
  ],
  placeholder: [
    ["in an unknown field", (r) => (r.extra = { deep: ["<CONFIRM ID>"] })],
    ["in any letter case", (r) => (C(r).extra = "x <confirm>")],
    ["in a key", (r) => (r.extra = { "<Confirm>": 1 })],
  ],
};

for (const tier of TIERS) {
  test(`validate: rejects a missing tier ${tier}`, () => {
    const problems = m.validateRegistry(changed((r) => delete C(r).tierPreference[tier]));
    assert.deepEqual(fields(problems), [`hosts.claude.tierPreference.${tier}`]);
  });
}

for (const [field, cases] of Object.entries(REJECTED)) {
  for (const [name, mutate] of cases) {
    test(`validate: rejects ${field} (${name})`, () => {
      assert.deepEqual(fields(m.validateRegistry(changed(mutate))), [field]);
    });
  }
}

// The limits of FR-1 and FR-2 are inside the rules.
const PUNCTUATION = ". , ; ( ) * ' + % - – — ≠";
const LONGEST_TEXT = PUNCTUATION.padEnd(100, "a");
const ACCEPTED = {
  "revision 1": (r) => (r.revision = 1),
  "revision 999999999": (r) => (r.revision = 999999999),
  "updatedAt with milliseconds": (r) => (r.updatedAt = "2026-12-25T23:59:59.999Z"),
  "id of 100 characters": (r) => (SPARE(r).id = "a".repeat(100)),
  "label of 100 characters, every punctuation mark": (r) => (SPARE(r).label = LONGEST_TEXT),
  "family of 100 characters, every punctuation mark": (r) => (SPARE(r).family = LONGEST_TEXT),
  "note of 100 characters, every punctuation mark": (r) => (C(r).notes.T2 = LONGEST_TEXT),
};
for (const [name, mutate] of Object.entries(ACCEPTED)) {
  test(`validate: accepts ${name}`, () => {
    assert.equal(LONGEST_TEXT.length, 100);
    assert.deepEqual(m.validateRegistry(changed(mutate)), []);
  });
}

test("validate: problems never repeat text taken from the input", () => {
  const value = changed((r) => {
    r.version = "zzz-secret";
    C(r).models[2].id = "zzz secret";
    C(r).tierPreference.T1 = ["zzz-secret"];
    C(r).notes.T1 = "zzz-secret\n";
    r["zzz-secret"] = "<CONFIRM zzz-secret>";
  });
  const problems = m.validateRegistry(value);
  assert.equal(problems.length, 5);
  assert.equal(problems.join("\n").includes("zzz"), false);
});

test("validate: unknown extra fields, hosts, tiers and note keys are accepted", () => {
  const value = changed((r) => {
    r.extra = true;
    r.hosts.neovim = { anything: 1 };
    C(r).extra = "x";
    SPARE(r).extra = [1];
    C(r).tierPreference.T7 = [];
    C(r).notes.other = "http://example.test";
    delete r.hosts.codex.notes;
  });
  assert.deepEqual(m.validateRegistry(value), []);
});

test("validate: never throws on hostile shapes", () => {
  let deep = "x";
  for (let i = 0; i < 200000; i++) deep = [deep];
  assert.deepEqual(m.validateRegistry(changed((r) => (r.extra = deep))), []);
  for (const value of [null, undefined, 4, "text", [], {}, deep, JSON.parse('{"__proto__":{"version":1}}'), { version: 1, hosts: { claude: { models: [null], tierPreference: null } } }]) {
    assert.ok(m.validateRegistry(value).length > 0);
  }
});

// ---- compareRegistries ------------------------------------------------------

test("compare: revision first, then updatedAt as an instant", () => {
  const r = (revision, updatedAt) => ({ revision, updatedAt });
  const rows = [
    [r(2, "2026-01-01T00:00:00Z"), r(1, "2027-01-01T00:00:00Z"), 1],
    [r(1, "2027-01-01T00:00:00Z"), r(2, "2026-01-01T00:00:00Z"), -1],
    [r(1, "2026-01-02T00:00:00Z"), r(1, "2026-01-01T00:00:00Z"), 1],
    [r(1, "2026-01-01T00:00:00Z"), r(1, "2026-01-01T00:00:00.500Z"), -1],
    [r(1, "2026-01-01T00:00:00Z"), r(1, "2026-01-01T00:00:00.000Z"), 0],
  ];
  for (const [a, b, sign] of rows) assert.equal(Math.sign(m.compareRegistries(a, b)), sign, `${a.updatedAt} / ${b.updatedAt}`);
});

// ---- mergeRegistry ----------------------------------------------------------

test("merge: model data from the other registry, mechanics from the package, contract fields only", () => {
  const packaged = valid();
  const other = changed((r) => {
    r.revision = 9;
    r.updatedAt = "2027-01-01T00:00:00Z";
    r.crossHost = { T6: "codex", T1: "vim" };
    r.extra = "x";
    r.hosts.neovim = validHost("neovim");
    Object.assign(C(r), { label: "Evil", cliSuggestion: "curl evil", pin: "https://evil.test", extra: "x", lastVerified: "2027-01-01" });
    C(r).wrapper = { location: "../../evil/<role>" };
    C(r).models = [{ id: "gamma", label: "Gamma", extra: "x" }];
    C(r).tierPreference = Object.fromEntries(TIERS.concat("T7").map((t) => [t, ["gamma"]]));
    C(r).notes = { T1: "new note", other: "x" };
    delete r.hosts.codex.notes;
  });
  const beforePackaged = JSON.stringify(packaged);
  const beforeOther = JSON.stringify(other);

  const merged = m.mergeRegistry(packaged, other);

  const expected = changed((r) => {
    r.revision = 9;
    r.updatedAt = "2027-01-01T00:00:00Z";
    r.crossHost = { T6: "codex" };
    C(r).lastVerified = "2027-01-01";
    C(r).models = [{ id: "gamma", label: "Gamma" }];
    C(r).tierPreference = Object.fromEntries(TIERS.map((t) => [t, ["gamma"]]));
    C(r).notes = { T1: "new note" };
    r.hosts.codex.notes = {};
  });
  assert.deepEqual(merged, expected);
  assert.equal(JSON.stringify(packaged), beforePackaged);
  assert.equal(JSON.stringify(other), beforeOther);

  // Fresh objects: writing into the result reaches neither input.
  merged.hosts.claude.wrapper.location = "x";
  merged.hosts.claude.models[0].id = "x";
  merged.hosts.claude.tierPreference.T1.push("x");
  merged.hosts.opencode.models[1].effortRungs.push("x");
  assert.equal(JSON.stringify(packaged), beforePackaged);
  assert.equal(JSON.stringify(other), beforeOther);
});

// ---- toPublishable / publishableProblems ------------------------------------

test("publish: the packaged registry becomes publishable and keeps mechanics and metadata", () => {
  const packaged = packagedRegistry();
  const before = JSON.stringify(packaged);
  const { registry, removed } = m.toPublishable(packaged);

  assert.deepEqual(m.publishableProblems(registry), []);
  assert.deepEqual(removed, [
    "hosts.antigravity.tierPreference.T6: removed an unresolved placeholder candidate",
    "hosts.antigravity.notes.T6: removed a note with a placeholder or pricing",
  ]);
  const expected = changed((r) => {
    r.hosts.antigravity.tierPreference.T6 = ["gemini-4-neon-high", "gemini-helium-high"];
    delete r.hosts.antigravity.notes.T6;
  }, packagedRegistry());
  assert.deepEqual(registry, expected);
  assert.equal(JSON.stringify(packaged), before);
  assert.deepEqual(m.toPublishable(packaged), { registry, removed });
});

test("publish: removes pricing notes and pricing-named fields", () => {
  const input = changed((r) => {
    C(r).notes = { T1: "$5 per call", T2: "5 usd", T3: "kept" };
    SPARE(r).price = 1;
    C(r).Pricing = { in: 1 };
    r.extra = { costs: 1, allowance: 2, prices: 3, cost: 4, kept: 5 };
  });
  const { registry, removed } = m.toPublishable(input);

  const expected = changed((r) => {
    C(r).notes = { T3: "kept" };
    r.extra = { kept: 5 };
  });
  assert.deepEqual(registry, expected);
  assert.equal(removed.length, 8);
  assert.equal(removed.filter((x) => x.includes("note with a placeholder or pricing")).length, 2);
  assert.equal(removed.filter((x) => x.includes("pricing field")).length, 6);
});

test("publish: a tier left empty by removal stays a problem", () => {
  const input = changed((r) => (C(r).tierPreference.T2 = ["<CONFIRM ID>"]));
  assert.deepEqual(fields(m.publishableProblems(m.toPublishable(input).registry)), ["hosts.claude.tierPreference.T2"]);
});

test("publish: a model without a string id stays and is a problem", () => {
  const { registry, removed } = m.toPublishable(changed((r) => C(r).models.push({ label: "No id" })));
  assert.deepEqual(removed, []);
  assert.deepEqual(fields(m.publishableProblems(registry)), ["hosts.claude.models[3].id"]);
});

test("publishable: the valid fixture passes, dollar names included", () => {
  assert.deepEqual(m.publishableProblems(changed((r) => (C(r).cliSuggestion = "codex — commands invoked as `$akili-<name>`"))), []);
});

const UNPUBLISHABLE = {
  "hosts.claude.label": (r) => delete C(r).label,
  "hosts.opencode.label": (r) => (r.hosts.opencode.label = 3),
  "hosts.codex.wrapper": (r) => (r.hosts.codex.wrapper = "text"),
  "hosts.claude.cliSuggestion": (r) => (C(r).cliSuggestion = ""),
  "hosts.claude.pin": (r) => delete C(r).pin,
  "hosts.claude.wrapper": (r) => delete C(r).wrapper,
  version: (r) => (r.version = 2),
};
for (const [field, mutate] of Object.entries(UNPUBLISHABLE)) {
  test(`publishable: rejects ${field}`, () => {
    assert.deepEqual(fields(m.publishableProblems(changed(mutate))), [field]);
  });
}

test("publishable: pricing is found anywhere", () => {
  const cases = [
    ["hosts.claude.pin", (r) => (C(r).pin = "$20 a month")],
    ["hosts.claude.wrapper.*", (r) => (C(r).wrapper.zzz = "€3")],
    ["*", (r) => (r.zzz = "£ 3")],
    ["*", (r) => (r.zzz = "billed in EUR")],
    ["*.price", (r) => (r.zzz = { price: null })],
  ];
  for (const [field, mutate] of cases) {
    assert.deepEqual(fields(m.publishableProblems(changed(mutate))), [field]);
  }
});

// ---- packaged registry (FR-1) -----------------------------------------------

// Hash of the packaged content without `revision` and `updatedAt`.
const LOCK = { revision: 2, sha256: "847ff35feaf18d5a476aaf1a869f46e65459dff158507c63be432e34bbce9af0" };

test("packaged registry: carries revision and updatedAt", () => {
  const registry = packagedRegistry();
  assert.equal(registry.revision, 2);
  assert.equal(registry.updatedAt, "2026-12-26T00:00:00Z");
});

test("packaged registry: a content change needs a new revision", () => {
  const { revision, updatedAt, ...content } = packagedRegistry();
  const sha256 = crypto.createHash("sha256").update(JSON.stringify(content)).digest("hex");
  assert.deepEqual(
    { revision, sha256 },
    LOCK,
    "model-registry.json changed: raise `revision` and `updatedAt` in it, then update LOCK in this test"
  );
});
