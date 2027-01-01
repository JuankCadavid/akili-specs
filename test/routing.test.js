"use strict";

// T2 / FR-2 (Validation errors) + FR-3 (all three scenarios) / design §5.3,
// §5.7, §7: bin/routing.js flag grammar and tier derivation, part 1. Expected
// values come from the FR-3 scenarios; the "every host" case loads the shipped
// .claude/templates/model-registry.json, never a hand-typed fixture.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const routing = require("../bin/routing.js");

const ROOT = path.join(__dirname, "..");
const REGISTRY_PATH = path.join(ROOT, ".claude", "templates", "model-registry.json");
const REGISTRY = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));
const TIERS = ["T1", "T2", "T3", "T4", "T5", "T6"];

// The packaged roster, typed from requirements FR-3 and design §5.2 of
// changes/model-routing-2026-12-rebaseline, never read from the JSON under test.
const oc = (id) => `opencode-go/${id}`;
const MODEL_IDS = {
  claude: ["opus", "sonnet", "haiku"],
  opencode: ["glm-5.4", "glm-5.3", "deepseek-v4-pro", "deepseek-v4.1-flash", "glm-5.3-flash", "mimo-v2.6-flash", "hy4-flash", "qwen3.8-flash", "kimi-k3.1-pro"].map(oc),
  antigravity: [
    "gemini-4-neon-high", "gemini-4-neon-xhigh",
    "gemini-helium-high", "gemini-helium-medium", "gemini-helium-low", "gemini-helium-xhigh",
    "gemini-4-hydrogen-high", "gemini-4-hydrogen-medium", "gemini-4-hydrogen-low", "gemini-4-hydrogen-xhigh",
    "gemini-4-carbon-high", "claude-sonnet-5-5-high",
  ],
  codex: ["gpt-6.3-astra", "gpt-6.2-sol", "gpt-6.1-terra", "gpt-6-luna"],
  cursor: ["grok-4.7", "composer-2.5", "claude-opus-5-6", "claude-sonnet-5-6", "gpt-6.2-sol", "gemini-helium"],
  grok: ["grok-4.7", "composer-2.5", "claude-opus-5-6", "gpt-6.2-sol", "gemini-helium"],
};
// Tier -> [primary, first fallback, ...].
const FR3 = {
  claude: { T1: ["opus", "sonnet"], T2: ["sonnet", "haiku"], T3: ["opus", "sonnet"], T4: ["sonnet", "opus"], T5: ["haiku", "sonnet"], T6: ["sonnet", "opus"] },
  opencode: {
    T1: ["glm-5.4", "glm-5.3", "deepseek-v4-pro"].map(oc),
    T2: ["deepseek-v4.1-flash", "glm-5.3-flash"].map(oc),
    T3: ["glm-5.4", "glm-5.3", "deepseek-v4-pro"].map(oc),
    T4: ["deepseek-v4.1-flash", "mimo-v2.6-flash"].map(oc),
    T5: ["hy4-flash", "qwen3.8-flash"].map(oc),
    T6: ["kimi-k3.1-pro", "glm-5.3-flash"].map(oc),
  },
  antigravity: {
    T1: ["gemini-4-neon-high", "gemini-4-carbon-high", "gemini-helium-high"],
    T2: ["gemini-helium-medium", "gemini-4-hydrogen-medium"],
    T3: ["gemini-4-neon-high", "claude-sonnet-5-5-high", "gemini-4-carbon-high", "gemini-4-hydrogen-high"],
    T4: ["gemini-helium-high", "gemini-4-hydrogen-high"],
    T5: ["gemini-helium-low", "gemini-4-hydrogen-low"],
    T6: ["gemini-4-neon-high", "gemini-helium-high", "<CONFIRM ID>"],
  },
  codex: {
    T1: ["gpt-6.2-sol", "gpt-6.1-terra"], T2: ["gpt-6-luna", "gpt-6.1-terra"], T3: ["gpt-6.2-sol", "gpt-6.1-terra"],
    T4: ["gpt-6.2-sol", "gpt-6.1-terra"], T5: ["gpt-6-luna"], T6: ["gpt-6.1-terra", "gpt-6.2-sol"],
  },
  cursor: {
    T1: ["grok-4.7", "claude-opus-5-6"], T2: ["composer-2.5", "grok-4.7"], T3: ["claude-opus-5-6", "gpt-6.2-sol", "grok-4.7"],
    T4: ["grok-4.7", "claude-sonnet-5-6"], T5: ["composer-2.5", "gemini-helium"], T6: ["gemini-helium", "grok-4.7"],
  },
  grok: {
    T1: ["grok-4.7", "claude-opus-5-6"], T2: ["composer-2.5", "grok-4.7"], T3: ["claude-opus-5-6", "gpt-6.2-sol", "grok-4.7"],
    T4: ["grok-4.7", "claude-opus-5-6"], T5: ["composer-2.5", "gemini-helium"], T6: ["gemini-helium", "grok-4.7"],
  },
};
const cloneRegistry = () => JSON.parse(JSON.stringify(REGISTRY));

// ---- parseHosts (FR-2) ----

test("parseHosts: accepts the six keys, trims, keeps order, drops duplicates", () => {
  assert.deepEqual(routing.parseHosts("claude, cursor,claude"), { hosts: ["claude", "cursor"] });
});

test("parseHosts: the accepted set is the registry's host keys", () => {
  assert.deepEqual(routing.HOST_KEYS, Object.keys(REGISTRY.hosts));
});

test("parseHosts: unknown host -> error naming it and the accepted set (FR-2 `--hosts claude,vscode`)", () => {
  const r = routing.parseHosts("claude,vscode");
  assert.equal(r.hosts, undefined);
  assert.match(String(r.error), /`vscode`/);
  assert.match(String(r.error), /claude, opencode, antigravity, codex, cursor/);
});

test("parseHosts: empty value -> error", () => {
  assert.match(String(routing.parseHosts(" ").error), /--hosts/);
});

// ---- parsePinReasons / parseCli / parseCrossHost (FR-2, design §5.7) ----

test("parsePinReasons: host=id=text, text may contain `=`, last flag per host+id wins", () => {
  const r = routing.parsePinReasons(
    ["claude=claude-opus-4-20250514=old", "claude=claude-opus-4-20250514=pinned: eval a=b"],
    ["claude"],
  );
  assert.deepEqual(r, { reasons: { claude: { "claude-opus-4-20250514": "pinned: eval a=b" } } });
});

test("parsePinReasons: host not in --hosts -> error naming it", () => {
  const r = routing.parsePinReasons(["codex=x=why"], ["claude"]);
  assert.match(String(r.error), /`codex`/);
  assert.match(String(r.error), /--hosts: claude/);
});

test("parsePinReasons: missing id or text -> error naming the value", () => {
  assert.match(String(routing.parsePinReasons(["claude=x"], ["claude"]).error), /`claude=x`/);
  assert.match(String(routing.parsePinReasons(["claude==why"], ["claude"]).error), /`claude==why`/);
});

test("parseCli: host=binary map, last flag per host wins", () => {
  assert.deepEqual(routing.parseCli(["claude=claude", "cursor=agent", "claude=claude-beta"], ["claude", "cursor"]), {
    cli: { claude: "claude-beta", cursor: "agent" },
  });
});

test("parseCli: unknown host / host not selected / empty binary -> error naming the value", () => {
  assert.match(String(routing.parseCli(["vscode=code"], ["claude"]).error), /`vscode`.*accepted: claude, opencode, antigravity, codex, cursor/);
  assert.match(String(routing.parseCli(["codex=codex"], ["claude"]).error), /`codex`.*--hosts: claude/);
  assert.match(String(routing.parseCli(["claude="], ["claude"]).error), /`claude=`/);
});

test("parseCrossHost: host=other map", () => {
  assert.deepEqual(routing.parseCrossHost(["claude=antigravity"], ["claude"]), { crossHost: { claude: "antigravity" } });
});

test("parseCrossHost: other unknown, or other == host -> error naming the value", () => {
  assert.match(String(routing.parseCrossHost(["claude=vscode"], ["claude"]).error), /`vscode`.*accepted: claude, opencode/);
  assert.match(String(routing.parseCrossHost(["claude=claude"], ["claude"]).error), /`claude=claude`/);
  assert.match(String(routing.parseCrossHost(["codex=claude"], ["claude"]).error), /`codex`.*--hosts: claude/);
});

// ---- parseModels (FR-2 Validation errors, FR-3 Unknown model id, design §5.7) ----

const P = (id) => ({ id, source: "packaged" });
const U = (id, tiers, reason) => (reason ? { id, source: "user", tiers, reason } : { id, source: "user", tiers });

test("parseModels: packaged ids -> source packaged, roster order kept", () => {
  assert.deepEqual(routing.parseModels(["claude=opus, sonnet,haiku"], ["claude"], REGISTRY), {
    roster: { claude: [P("opus"), P("sonnet"), P("haiku")] },
  });
});

test("parseModels: last --models flag for a host wins", () => {
  assert.deepEqual(routing.parseModels(["claude=opus,sonnet,haiku", "claude=sonnet"], ["claude"], REGISTRY), {
    roster: { claude: [P("sonnet")] },
  });
});

test("parseModels: FR-2 fully-specified Cursor ids with `+`-joined placements parse as user ids", () => {
  const r = routing.parseModels(["cursor=claude-opus-4-7@T1+T3,composer-2@T2+T5,gpt-5.6-terra@T3"], ["cursor"], REGISTRY);
  assert.deepEqual(r, {
    roster: { cursor: [U("claude-opus-4-7", ["T1", "T3"]), U("composer-2", ["T2", "T5"]), U("gpt-5.6-terra", ["T3"])] },
  });
});

test("parseModels: a packaged id with a placement is a user placement (DD-4 head of its tiers)", () => {
  assert.deepEqual(routing.parseModels(["claude=opus,sonnet@T3"], ["claude"], REGISTRY), {
    roster: { claude: [P("opus"), U("sonnet", ["T3"])] },
  });
});

test("parseModels: unknown host -> error naming it and the accepted set", () => {
  const r = routing.parseModels(["vscode=x@T1"], ["claude"], REGISTRY);
  assert.equal(r.roster, undefined);
  assert.match(String(r.error), /`vscode`.*accepted: claude, opencode, antigravity, codex, cursor/);
});

test("parseModels: host not in --hosts -> error naming it and the selected set (FR-2 `--models codex=…`)", () => {
  assert.match(String(routing.parseModels(["codex=gpt-5.6-luna"], ["claude"], REGISTRY).error), /`codex`.*--hosts: claude/);
});

test("parseModels: empty list -> error naming the flag value (FR-2 `--models claude=`)", () => {
  assert.match(String(routing.parseModels(["claude="], ["claude"], REGISTRY).error), /`claude=`.*empty/);
  assert.match(String(routing.parseModels(["claude=opus,,haiku"], ["claude"], REGISTRY).error), /`claude=opus,,haiku`.*empty/);
});

test("parseModels: tier outside 1–6 -> error naming the suffix and the accepted set (FR-2 `@T9`)", () => {
  const r = routing.parseModels(["cursor=x@T1+T9"], ["cursor"], REGISTRY);
  assert.match(String(r.error), /`T9`/);
  assert.match(String(r.error), /T1–T6/);
  assert.match(String(routing.parseModels(["cursor=x@T0"], ["cursor"], REGISTRY).error), /`T0`.*T1–T6/);
});

test("parseModels: id absent from the packaged roster without @T… -> error naming it (FR-3 `--models cursor=my-new-model`)", () => {
  const r = routing.parseModels(["cursor=my-new-model"], ["cursor"], REGISTRY);
  assert.match(String(r.error), /`my-new-model`/);
  assert.match(String(r.error), /@T<n>\[\+T<m>\]/);
  assert.match(String(routing.parseModels(["claude=opus,gpt-9"], ["claude"], REGISTRY).error), /`gpt-9`.*packaged: opus, sonnet, haiku/);
});

test("parseModels: `@` inside an id -> error naming the id (`@` reserved)", () => {
  assert.match(String(routing.parseModels(["cursor=org@model@T1"], ["cursor"], REGISTRY).error), /`org@model`.*reserved/);
  assert.match(String(routing.parseModels(["cursor=org@model"], ["cursor"], REGISTRY).error), /`org@model`.*reserved/);
});

test("parseModels: one id placed on both T2 and T3 -> error naming the id", () => {
  const r = routing.parseModels(["cursor=x@T1+T2+T3"], ["cursor"], REGISTRY);
  assert.match(String(r.error), /`x`.*T2 and T3/);
});

test("parseModels: dated user id without a reason, non-interactive -> error naming the id and --pin-reason", () => {
  const r = routing.parseModels(["claude=sonnet,claude-opus-4-20250514@T1+T3"], ["claude"], REGISTRY);
  assert.match(String(r.error), /`claude-opus-4-20250514`/);
  assert.match(String(r.error), /--pin-reason claude=claude-opus-4-20250514=<text>/);
});

test("parseModels: dated id with --pin-reason carries the reason; interactive mode defers the reason to the wizard", () => {
  const reasons = { claude: { "claude-opus-4-20250514": "eval baseline" } };
  assert.deepEqual(routing.parseModels(["claude=sonnet,claude-opus-4-20250514@T1+T3"], ["claude"], REGISTRY, { reasons }), {
    roster: { claude: [P("sonnet"), U("claude-opus-4-20250514", ["T1", "T3"], "eval baseline")] },
  });
  assert.deepEqual(routing.parseModels(["claude=sonnet,claude-opus-4-20250514@T1+T3"], ["claude"], REGISTRY, { interactive: true }), {
    roster: { claude: [P("sonnet"), U("claude-opus-4-20250514", ["T1", "T3"])] },
  });
});

test("parseModels: a packaged `dated: true` id needs a reason too (registry flag drives it)", () => {
  const reg = JSON.parse(JSON.stringify(REGISTRY));
  reg.hosts.opencode.models.find((m) => m.id === "opencode-go/glm-5.3").dated = true;
  const r = routing.parseModels(["opencode=opencode-go/glm-5.3,opencode-go/deepseek-v4.1-flash"], ["opencode"], reg);
  assert.match(String(r.error), /`opencode-go\/glm-5.3`.*--pin-reason/);
  const ok = routing.parseModels(["opencode=opencode-go/glm-5.3"], ["opencode"], reg, {
    reasons: { opencode: { "opencode-go/glm-5.3": "pinned for parity" } },
  });
  assert.deepEqual(ok, { roster: { opencode: [{ id: "opencode-go/glm-5.3", source: "packaged", reason: "pinned for parity" }] } });
});

// ---- deriveTiers (FR-3, design §5.3) ----

const fullRoster = (host) => REGISTRY.hosts[host].models.filter((m) => m.id !== null).map((m) => P(m.id));
const derive = (host, roster, opts = {}) =>
  routing.deriveTiers(roster, REGISTRY.hosts[host], {
    crossHost: undefined,
    selectedHosts: [host],
    hostKey: host,
    crossHostT6Owner: REGISTRY.crossHost.T6,
    ...opts,
  });
const cells = (mapping) => Object.fromEntries(TIERS.map((t) => [t, [mapping[t].primary, mapping[t].fallback]]));

test("deriveTiers: FR-3 full Claude Code roster -> the scenario's primaries and fallbacks", () => {
  const r = derive("claude", [P("opus"), P("sonnet"), P("haiku")]);
  assert.deepEqual(cells(r.mapping), {
    T1: ["opus", "sonnet"],
    T2: ["sonnet", "haiku"],
    T3: ["opus", "sonnet"],
    T4: ["sonnet", "opus"],
    T5: ["haiku", "sonnet"],
    T6: ["sonnet", "opus"],
  });
  assert.equal(r.authorAuditor, "ok");
});

test("FR-3: for every host, the full packaged roster derives the table of requirements FR-3, author ≠ auditor `ok`", () => {
  assert.deepEqual(Object.keys(REGISTRY.hosts), Object.keys(FR3));
  for (const host of Object.keys(FR3)) {
    const r = derive(host, MODEL_IDS[host].map(P));
    assert.deepEqual(cells(r.mapping), Object.fromEntries(TIERS.map((t) => [t, [FR3[host][t][0], FR3[host][t][1] || "—"]])), host);
    assert.equal(r.authorAuditor, "ok", host);
  }
});

test("FR-3 / design §5.2: models[], the whole fallback order, dates and pins; no retired id", () => {
  for (const host of Object.keys(FR3)) {
    const h = REGISTRY.hosts[host];
    assert.deepEqual(h.models.map((m) => m.id), MODEL_IDS[host], host);
    assert.deepEqual(h.tierPreference, FR3[host], host);
    assert.equal(h.lastVerified, { grok: "2026-12-26", opencode: "2027-01-01" }[host] || "2026-12-23", host);
  }
  const ids = Object.values(REGISTRY.hosts).flatMap((h) => h.models.map((m) => m.id));
  assert.deepEqual(ids.filter((id) => /argon|gemini-3\.8-flash|gpt-5\.6|deepseek-v4-flash|mimo-v2\.5/.test(id)), []);
  assert.deepEqual(Object.fromEntries(Object.entries(REGISTRY.hosts).map(([h, r]) => [h, r.pin])), {
    claude: "https://code.claude.com/docs/en/model-config",
    opencode: "https://opencode.ai/docs/go",
    antigravity: "https://antigravity.google/docs/models",
    codex: "https://learn.chatgpt.com/docs/agent-configuration/subagents",
    cursor: "https://docs.grok.com/build/agents-window/subagents",
    grok: "https://docs.x.ai/build/overview",
  });
});

test("FR-4 / design §5.2: Helium binds `pro`, Hydrogen `flash`, nothing else has a wrapper value; plan-gated ids and families", () => {
  const bound = (id) => (id.startsWith("gemini-helium-") ? "pro" : id.startsWith("gemini-4-hydrogen-") ? "flash" : undefined);
  for (const m of REGISTRY.hosts.antigravity.models) assert.equal(m.wrapperModel, bound(m.id), m.id);
  const gated = (h) => REGISTRY.hosts[h].models.filter((m) => m.planGated).map((m) => m.id);
  assert.deepEqual(gated("codex"), ["gpt-6.3-astra", "gpt-6.2-sol"]);
  assert.deepEqual(gated("cursor"), ["claude-opus-5-6", "claude-sonnet-5-6", "gpt-6.2-sol", "gemini-helium"]);
  const families = (h) => REGISTRY.hosts[h].models.map((m) => m.family);
  assert.deepEqual(families("codex"), ["Astra", "Sol", "Terra", "Luna"]);
  assert.deepEqual(families("cursor"), ["Grok", "Composer", "Claude Opus", "Claude Sonnet", "GPT Sol", "Gemini Helium"]);
  assert.deepEqual([...new Set(families("antigravity"))], ["Gemini Neon", "Gemini Helium", "Gemini Hydrogen", "Gemini Carbon", "Claude Sonnet"]);
});

test("FR-4: Free and Plus (Helium and Hydrogen only) -> T1 Helium, T3 Hydrogen, ok; Implementer wrapper `pro`, Reviewer `flash`", () => {
  const roster = MODEL_IDS.antigravity.filter((id) => /helium|hydrogen/.test(id)).map(P);
  assert.equal(roster.length, 8);
  const r = derive("antigravity", roster);
  assert.equal(r.mapping.T1.primary, "gemini-helium-high");
  assert.equal(r.mapping.T3.primary, "gemini-4-hydrogen-high");
  assert.equal(r.authorAuditor, "ok");
  assert.match(routing.renderWrapper("antigravity", "implementer", r.mapping, {}, REGISTRY).content, /^model: pro$/m);
  assert.match(routing.renderWrapper("antigravity", "reviewer", r.mapping, {}, REGISTRY).content, /^model: flash$/m);
});

test("FR-4: Antigravity without Sonnet -> T3 Neon, fallback Carbon; Cursor without third-party models -> T3 Grok, T2 Composer, ok", () => {
  const ag = derive("antigravity", MODEL_IDS.antigravity.filter((id) => !id.startsWith("claude-")).map(P));
  assert.deepEqual(cells(ag.mapping).T3, ["gemini-4-neon-high", "gemini-4-carbon-high"]);
  const cu = derive("cursor", [P("grok-4.7"), P("composer-2.5")]);
  assert.deepEqual([cu.mapping.T3.primary, cu.mapping.T2.primary, cu.authorAuditor], ["grok-4.7", "composer-2.5", "ok"]);
});

test("deriveTiers: a placeholder second entry survives as the fallback (registry clone); a Cursor host without models stays all-placeholder", () => {
  const reg = cloneRegistry();
  reg.hosts.codex.tierPreference.T4 = ["gpt-6.2-sol", "<CONFIRM SLUG>"];
  const m = routing.deriveTiers([P("gpt-6.2-sol"), P("gpt-6-luna")], reg.hosts.codex, { selectedHosts: ["codex"], hostKey: "codex", crossHostT6Owner: "antigravity" }).mapping;
  assert.deepEqual([m.T4.primary, m.T4.fallback], ["gpt-6.2-sol", "<CONFIRM SLUG>"]);
  const cursor = derive("cursor", []);
  assert.deepEqual(cells(cursor.mapping).T3, ["<CONFIRM SLUG>", "—"]);
  assert.match(cursor.mapping.T3.note, /^author ≠ auditor NOT satisfied — add a model or dispatch T3 cross-host/);
});

test("deriveTiers: deterministic — same input, same output; input not mutated", () => {
  const roster = [P("opus"), U("x", ["T1", "T3"]), P("sonnet")];
  const copy = JSON.parse(JSON.stringify(roster));
  assert.deepEqual(derive("claude", roster), derive("claude", roster));
  assert.deepEqual(roster, copy);
});

const NOTE_T3 = "author ≠ auditor NOT satisfied — add a model or dispatch T3 cross-host";

test("deriveTiers: FR-3 single-model roster `sonnet` -> unsatisfiable, T3 note verbatim, `single-model roster` note", () => {
  const r = derive("claude", [P("sonnet")]);
  assert.deepEqual(cells(r.mapping), {
    T1: ["sonnet", "—"],
    T2: ["sonnet", "—"],
    T3: ["sonnet", "—"],
    T4: ["sonnet", "—"],
    T5: ["sonnet", "—"],
    T6: ["sonnet", "—"],
  });
  assert.equal(r.authorAuditor, "unsatisfiable");
  assert.equal(r.mapping.T3.note, `${NOTE_T3}; *(must differ from T2)*`);
  assert.deepEqual(r.notes, ["single-model roster"]);
});

test("deriveTiers: roster `opus,sonnet` -> T2 sonnet (fallback —), T3 opus, T5 sonnet (fallback —)", () => {
  const r = derive("claude", [P("opus"), P("sonnet")]);
  assert.deepEqual(cells(r.mapping), {
    T1: ["opus", "sonnet"],
    T2: ["sonnet", "—"],
    T3: ["opus", "sonnet"],
    T4: ["sonnet", "opus"],
    T5: ["sonnet", "—"],
    T6: ["sonnet", "opus"],
  });
  assert.equal(r.authorAuditor, "ok");
  assert.deepEqual(r.notes, []);
});

test("deriveTiers: user id `x@T1+T3` on Claude -> T1 x, T3 x (≠ T2 sonnet), fallback opus", () => {
  const r = derive("claude", [P("opus"), P("sonnet"), P("haiku"), U("x", ["T1", "T3"])]);
  assert.deepEqual(cells(r.mapping).T1, ["x", "opus"]);
  assert.deepEqual(cells(r.mapping).T2, ["sonnet", "haiku"]);
  assert.deepEqual(cells(r.mapping).T3, ["x", "opus"]);
  assert.equal(r.authorAuditor, "ok");
});

test("deriveTiers: T2's pick placed at the T3 head (`sonnet@T3`) is skipped -> T3 opus (the ≠ T2 hard rule)", () => {
  const r = derive("claude", [P("opus"), U("sonnet", ["T3"])]);
  assert.equal(r.mapping.T2.primary, "sonnet");
  assert.equal(r.mapping.T3.primary, "opus");
  assert.equal(r.authorAuditor, "ok");
});

test("deriveTiers: user id on T2+T3 is a validation error, never derived (parseModels)", () => {
  assert.match(String(routing.parseModels(["claude=sonnet,x@T2+T3"], ["claude"], REGISTRY).error), /`x`.*T2 and T3/);
});

test("deriveTiers: --t3-cross-host claude=antigravity -> T3 primary `→ antigravity`, authorAuditor cross-host", () => {
  const r = derive("claude", [P("sonnet")], { crossHost: "antigravity" });
  assert.deepEqual(r.mapping.T3, { primary: "→ antigravity", fallback: "—", note: "*(must differ from T2)*", crossHost: "antigravity" });
  assert.equal(r.authorAuditor, "cross-host: antigravity");
});

test("deriveTiers: fixed per-tier notes from the registry are appended (full Claude roster)", () => {
  const m = derive("claude", fullRoster("claude")).mapping;
  assert.deepEqual(TIERS.map((t) => m[t].note), ["*(alias — always latest)*", "", "*(must differ from T2)*", "(long context)", "", "(vision)"]);
});

test("deriveTiers: empty T4 -> T2's pick + `no long-context model selected`", () => {
  const r = derive("antigravity", [P("gemini-helium-medium"), P("gemini-4-neon-high")]);
  assert.deepEqual(r.mapping.T4, { primary: "gemini-helium-medium", fallback: "—", note: "no long-context model selected" });
});

test("deriveTiers: empty T6 -> `<CONFIRM>`; note names the packaged owner when unselected / selected / is the host", () => {
  const unselected = derive("claude", [P("haiku")]).mapping.T6;
  assert.deepEqual(unselected, { primary: "<CONFIRM>", fallback: "—", note: "→ cross-host dispatch: antigravity; (vision)" });
  const selected = derive("claude", [P("haiku")], { selectedHosts: ["claude", "antigravity"] }).mapping.T6;
  assert.equal(selected.note, "→ cross-host dispatch: antigravity (selected); (vision)");
  const owner = derive("opencode", [P("opencode-go/glm-5.3")], { crossHostT6Owner: "opencode" }).mapping.T6;
  assert.deepEqual(owner, { primary: "<CONFIRM>", fallback: "—", note: "no vision model selected" });
});

test("deriveTiers: empty T1/T5 -> `<CONFIRM SLUG>`; empty T3 -> T2's pick in the registry, unsatisfiable", () => {
  const r = derive("opencode", [P("opencode-go/deepseek-v4.1-flash"), P("opencode-go/kimi-k3.1-pro")]);
  assert.deepEqual(cells(r.mapping), {
    T1: ["<CONFIRM SLUG>", "—"],
    T2: ["opencode-go/deepseek-v4.1-flash", "—"],
    T3: ["opencode-go/deepseek-v4.1-flash", "—"],
    T4: ["opencode-go/deepseek-v4.1-flash", "—"],
    T5: ["<CONFIRM SLUG>", "—"],
    T6: ["opencode-go/kimi-k3.1-pro", "—"],
  });
  assert.equal(r.authorAuditor, "unsatisfiable");
});

test("deriveTiers: empty T2 -> `<CONFIRM SLUG>`, so T3 cannot be checked ≠ T2 -> unsatisfiable (ids only)", () => {
  const r = derive("claude", [P("opus")]);
  assert.deepEqual(cells(r.mapping).T2, ["<CONFIRM SLUG>", "—"]);
  assert.deepEqual(cells(r.mapping).T3, ["opus", "—"]);
  assert.equal(r.authorAuditor, "unsatisfiable");
  assert.match(r.mapping.T3.note, /^author ≠ auditor NOT satisfied/);
});

// T9 (T8 pivot, §5.3 step 6 as amended): the fixed per-tier note describes the
// packaged default, so it is never appended to a `source: "user"` primary.
test("deriveTiers: Cursor user ids on every tier -> no fixed note on any cell", () => {
  const r = derive("cursor", [
    U("claude-opus-4-6", ["T1", "T3"]),
    U("composer-2", ["T2", "T5"]),
    U("claude-sonnet-4-6", ["T4", "T6"]),
  ]);
  assert.match(derive("cursor", MODEL_IDS.cursor.map(P)).mapping.T3.note, /third-party models need Premium or above/);
  for (const t of TIERS) assert.equal(r.mapping[t].note, "", `cursor ${t} note`);
});

test("deriveTiers: a packaged note stays true on a partial roster — no `$` figure, no \"different vendor\" (OpenCode without GLM, Cursor Grok + Composer)", () => {
  const rosters = { opencode: MODEL_IDS.opencode.filter((id) => !id.includes("glm")), cursor: ["grok-4.7", "composer-2.5"] };
  for (const [host, ids] of Object.entries(rosters)) {
    const { mapping } = derive(host, ids.map(P));
    const wrong = TIERS.filter((t) => /\$|different vendor/.test(mapping[t].note)).map((t) => `${host} ${t} ${mapping[t].primary}: ${mapping[t].note}`);
    assert.deepEqual(wrong, []);
  }
});

test("deriveTiers: a dated user id on Claude T1 -> T1 note drops `alias — always latest`; packaged T3 keeps its note", () => {
  const r = derive("claude", [U("claude-opus-4-20250514", ["T1"], "pinned for eval parity"), P("opus"), P("sonnet"), P("haiku")]);
  assert.equal(r.mapping.T1.primary, "claude-opus-4-20250514");
  assert.doesNotMatch(r.mapping.T1.note, /alias — always latest/);
  assert.match(r.mapping.T3.note, /\*\(must differ from T2\)\*/);
});

// T11 (pivot 2, §5.3 step 6 as corrected): the discriminator is registry
// membership, not roster `source` — a T3 re-pick of the packaged `opus` (T8
// case 2) must not strip T1's or T3's fixed note.
test("deriveTiers: packaged `opus` re-placed on Claude T3 as a user entry -> T1 and T3 keep their fixed notes", () => {
  const r = derive("claude", [U("opus", ["T3"]), P("sonnet"), P("haiku")]);
  assert.equal(r.mapping.T1.primary, "opus");
  assert.equal(r.mapping.T3.primary, "opus");
  assert.match(r.mapping.T1.note, /alias — always latest/);
  assert.match(r.mapping.T3.note, /must differ from T2/);
});

// ---- canonicalAnswers (FR-6, DD-8) ----

test("canonicalAnswers: stable key order, `updatedAt` excluded, array order kept", () => {
  assert.equal(
    routing.canonicalAnswers({ version: 1, updatedAt: "2026-10-01", roster: { claude: [{ source: "packaged", id: "sonnet" }, { id: "opus", source: "packaged" }] }, hosts: ["claude"] }),
    '{"hosts":["claude"],"roster":{"claude":[{"id":"sonnet","source":"packaged"},{"id":"opus","source":"packaged"}]},"version":1}',
  );
});

test("canonicalAnswers: same answers in another key order and another updatedAt -> identical; a changed value -> different", () => {
  const a = { version: 1, generatedBy: "2.31.0", updatedAt: "2026-09-01", hosts: ["claude"], wrappers: "yes", cli: { claude: "claude" } };
  const b = { cli: { claude: "claude" }, wrappers: "yes", hosts: ["claude"], updatedAt: "2026-10-01", generatedBy: "2.31.0", version: 1 };
  assert.equal(routing.canonicalAnswers(a), routing.canonicalAnswers(b));
  assert.notEqual(routing.canonicalAnswers(a), routing.canonicalAnswers({ ...b, wrappers: "no" }));
  assert.doesNotMatch(routing.canonicalAnswers(a), /updatedAt/);
});

// ---- NFR-5: pure core ----

test("bin/routing.js is pure: requires only `path`, `crypto` (hashing) and ./persona.js, reads no environment", () => {
  const src = fs.readFileSync(path.join(ROOT, "bin", "routing.js"), "utf8");
  const requires = [...src.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]);
  assert.deepEqual(requires.filter((r) => r !== "path" && r !== "crypto" && r !== "./persona.js"), []);
  assert.doesNotMatch(src, /\bprocess\.|Math\.random|Date\.now|new Date\(/);
});

// ===========================================================================
// T3 / FR-4 (Six states of `AGENTS.md`), FR-5, FR-6 / design §5.4–§5.6, §7:
// part 2 — fence replacer, section render, wrappers, buildPlan. Fixtures under
// test/fixtures/routing/ carry prose before and after every fence, so a write
// outside the fence is visible as a byte difference.
// ===========================================================================

const persona = require("../bin/persona.js");
const FIX = path.join(__dirname, "fixtures", "routing");
const fixture = (name) => fs.readFileSync(path.join(FIX, name), "utf8");

const OLD_BODY = "## Model Routing\n\nOld registry body, line one.\nOld registry body, line two.";
const NEW_BODY = "## Model Routing\n\nNew registry body.\n";
const OPEN_NEW = "<!-- akili:section id=model-routing since=v9.9.9 -->";
const CLOSE = "<!-- /akili:section -->";
const BLOCK_NEW = `${OPEN_NEW}\n## Model Routing\n\nNew registry body.\n${CLOSE}`;
const TOKEN_REFUSED_EDIT = "refused (hand-edited fence; --force to regenerate)";

// Mirrors bin/routing.js detectEol (majority line ending, routing.js:294-300)
// so expectations match the EOL replaceFencedSection actually emits even on
// a checkout that converts the LF fixtures to CRLF (e.g. Windows
// core.autocrlf=true) -- T13, NFR-4. Not imported: routing.js exports no
// EOL helper (read-only per the brief).
function fixtureEol(text) {
  const crlfCount = (text.match(/\r\n/g) || []).length;
  const lfOnlyCount = (text.match(/\n/g) || []).length - crlfCount;
  return crlfCount > lfOnlyCount ? "\r\n" : "\n";
}
const blockNewFor = (src) => (fixtureEol(src) === "\r\n" ? BLOCK_NEW.replace(/\n/g, "\r\n") : BLOCK_NEW);

// Bytes before the open marker and after the close marker, cut by the test.
function outside(text) {
  const open = text.indexOf("<!-- akili:section id=model-routing");
  const close = text.indexOf(CLOSE, open) + CLOSE.length;
  return { before: text.slice(0, open), after: text.slice(close) };
}

// ---- replaceFencedSection: the six states (FR-4) ----

test("replacer (a) clean fence, new body -> `replaced`, only the fence changes, since= bumped", () => {
  const src = fixture("agents-fenced-clean.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", OLD_BODY, {});
  assert.equal(out.token, "replaced");
  const { before, after } = outside(src);
  assert.equal(out.text, before + blockNewFor(src) + after);
});

test("replacer (a) clean fence, same body -> `unchanged`, file byte-identical, since= kept", () => {
  const src = fixture("agents-fenced-clean.md");
  const out = routing.replaceFencedSection(src, OLD_BODY + "\n", "v9.9.9", OLD_BODY, {});
  assert.equal(out.token, "unchanged");
  assert.equal(out.text, src);
  assert.match(out.text, /since=v2\.30\.0 -->/);
});

test("replacer (a′) hand-edited fence -> refused with a unified diff, file untouched", () => {
  const src = fixture("agents-fenced-edited.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", OLD_BODY, {});
  assert.equal(out.token, TOKEN_REFUSED_EDIT);
  assert.equal(out.text, src);
  assert.match(out.diff || "", /^--- /m);
  assert.match(out.diff || "", /^\+\+\+ /m);
  assert.match(out.diff || "", /^-HAND-EDITED: a user changed this line\.$/m);
  assert.match(out.diff || "", /^\+New registry body\.$/m);
});

test("replacer (a′) no answers file (expectedBody null) -> refused even on an untouched body", () => {
  const src = fixture("agents-fenced-clean.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", null, {});
  assert.equal(out.token, TOKEN_REFUSED_EDIT);
  assert.equal(out.text, src);
});

test("replacer (a′) no answers file but the body already equals the new render -> `unchanged`, nothing refused", () => {
  const src = fixture("agents-fenced-clean.md");
  const out = routing.replaceFencedSection(src, OLD_BODY, "v9.9.9", null, {});
  assert.equal(out.token, "unchanged");
  assert.equal(out.text, src);
});

test("replacer (a′) with --force -> `overwritten`, bytes outside the fence untouched", () => {
  const src = fixture("agents-fenced-edited.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", OLD_BODY, { force: true });
  assert.equal(out.token, "overwritten");
  const { before, after } = outside(src);
  assert.equal(out.text, before + blockNewFor(src) + after);
});

test("replacer (b) unfenced heading, no --adopt -> skipped with a diff; extent ignores headings in code fences", () => {
  const src = fixture("agents-unfenced.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", null, {});
  assert.equal(out.token, "skipped (unfenced; --adopt to replace)");
  assert.equal(out.text, src);
  assert.match(out.diff || "", /^-Still part of the unfenced section\.$/m);
  assert.doesNotMatch(out.diff || "", /^-## Release Rules$/m);
});

test("replacer (b) unfenced heading with --adopt -> `adopted`, extent up to the next `## ` replaced", () => {
  const src = fixture("agents-unfenced.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", null, { adopt: true });
  assert.equal(out.token, "adopted");
  const head = src.slice(0, src.indexOf("## Model Routing"));
  const tail = src.slice(src.indexOf("## Release Rules"));
  const eol = fixtureEol(src);
  assert.equal(out.text, head + blockNewFor(src) + eol + eol + tail);
});

test("replacer (c) no section -> `appended` after a blank line, existing bytes kept", () => {
  const src = fixture("agents-no-section.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", null, {});
  assert.equal(out.token, "appended");
  const eol = fixtureEol(src);
  assert.equal(out.text, src + eol + blockNewFor(src) + eol);
});

test("replacer (d) no AGENTS.md (text null) -> `created` with the one-line header", () => {
  const out = routing.replaceFencedSection(null, NEW_BODY, "v9.9.9", null, {});
  assert.equal(out.token, "created");
  assert.equal(out.text, "# Agent Guidance\n\n" + BLOCK_NEW + "\n");
});

test("replacer (e) malformed: open without close / two blocks / close without open -> refused, untouched", () => {
  const cases = {
    "open without close": fixture("agents-malformed.md"),
    "two blocks": `# A\n\n${BLOCK_NEW}\n\n${BLOCK_NEW}\n`,
    "close without open": `# A\n\n## Model Routing\n\nx\n${CLOSE}\n`,
  };
  for (const [name, src] of Object.entries(cases)) {
    const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", OLD_BODY, { force: true, adopt: true });
    assert.equal(out.token, "refused (malformed fence)", name);
    assert.equal(out.text, src, name);
  }
});

test("replacer (f) fence + stray unfenced heading -> handled as (a), stray heading reported by line", () => {
  const src = fixture("agents-mixed.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", OLD_BODY, {});
  assert.equal(out.token, "replaced");
  assert.deepEqual(out.notes, ['+ stray "## Model Routing" heading at line 5 — remove it']);
  const { before, after } = outside(src);
  assert.equal(out.text, before + blockNewFor(src) + after);
});

test("replacer: CRLF file -> fence detected, output keeps `\\r\\n`, outside bytes untouched (W14)", () => {
  const src = fixture("agents-crlf.md");
  const out = routing.replaceFencedSection(src, NEW_BODY, "v9.9.9", OLD_BODY, {});
  assert.equal(out.token, "replaced");
  const { before, after } = outside(src);
  assert.equal(out.text, before + BLOCK_NEW.replace(/\n/g, "\r\n") + after);
  assert.doesNotMatch(out.text, /[^\r]\n/);
});

test("replacer: the fence it writes is the grammar persona.js parses (NFR-8)", () => {
  assert.ok(persona.SECTION_OPEN_RE instanceof RegExp && persona.SECTION_CLOSE_RE instanceof RegExp);
  const lines = routing.replaceFencedSection(null, NEW_BODY, "v9.9.9", null, {}).text.split("\n");
  const open = lines.find((l) => persona.SECTION_OPEN_RE.test(l));
  assert.deepEqual(open && open.match(persona.SECTION_OPEN_RE).slice(1), ["model-routing", "v9.9.9"]);
  assert.ok(lines.some((l) => persona.SECTION_CLOSE_RE.test(l)));
});

// ---- shared fixtures for render / wrappers / buildPlan ----

const TEMPLATE = fs.readFileSync(path.join(ROOT, ".claude", "templates", "model-routing.section.md"), "utf8");
const PKG = "2.31.0";
const SEPT = new Date("2026-09-15T10:00:00Z");
const OCT = new Date("2026-10-02T08:00:00Z");
const ROLES = ["leader", "implementer", "reviewer", "tester"];
const ANS_PATH = ".agents/model-routing.json";
const DD9_HINT = "commit .agents/model-routing.json and the wrappers — akili doctor --agents --fix refuses a dirty .agents/";

// §5.5 / Step 8E rule 3: the body is one sentence referencing the persona.
const BODY = (role) => `Read \`.agents/${role}.md\` in the project root and adopt it fully as your persona and\noperating contract before doing anything else.\n`;
const DESC = {
  leader: "AKILI Leader — orchestrates the spec run, selects skills, adjudicates FAILs, and writes no code.",
  implementer: "AKILI Implementer — executes one spec task with strict scope and verification.",
  reviewer: "AKILI Reviewer — independent audit of the Implementer's diff against the spec.",
  tester: "AKILI Tester — authors and runs one test suite and reports PASS, FAIL, or PRODUCT_BUG.",
};
const md = (role, fields) => ["---", `name: akili-${role}`, `description: ${DESC[role]}`, ...fields, "---", BODY(role)].join("\n");
const toml = (role, model, effort, extra = []) =>
  [`name = "akili-${role}"`, `description = "${DESC[role]}"`, `developer_instructions = """`, BODY(role) + `"""`, `model = "${model}"`, `model_reasoning_effort = "${effort}"`, ...extra].join("\n") + "\n";

const packagedRoster = (host) => REGISTRY.hosts[host].models.filter((m) => m.id !== null).map((m) => ({ id: m.id, source: "packaged" }));
const deriveFor = (host, roster, extra = {}) =>
  routing.deriveTiers(roster, REGISTRY.hosts[host], { selectedHosts: [host], hostKey: host, crossHostT6Owner: REGISTRY.crossHost.T6, ...extra }).mapping;
const CURSOR_ROSTER = [
  { id: "claude-opus-4-7", source: "user", tiers: ["T1"] },
  { id: "composer-2", source: "user", tiers: ["T2", "T5"] },
  { id: "gpt-5.6-terra", source: "user", tiers: ["T3"] },
];

const W = (plan, rel) => ((plan && plan.writes) || []).find((w) => w.relPath === rel) || {};
const claudeAnswers = (over = {}) => ({ version: 1, hosts: ["claude"], roster: { claude: packagedRoster("claude") }, cli: { claude: "claude" }, wrappers: "yes", decisions: {}, ...over });
const snapshot = (over = {}) => ({ agentsMd: fixture("agents-no-section.md"), claudeMd: "@AGENTS.md\n", existingFiles: new Map(), previousAnswers: null, sectionTemplate: TEMPLATE, eol: "\n", ...over });
const plan = (answers = claudeAnswers(), snap = snapshot(), now = SEPT, opts = {}, pkg = PKG) => routing.buildPlan(answers, REGISTRY, pkg, snap, now, opts);
// What applyPlan would leave on disk, as the next run's snapshot.
function afterApply(p, base) {
  const files = new Map(base.existingFiles);
  let agentsMd = base.agentsMd;
  let previousAnswers = base.previousAnswers;
  for (const w of (p && p.writes) || []) {
    if (w.content == null) continue;
    if (w.relPath === "AGENTS.md") agentsMd = w.content;
    else if (w.relPath === ANS_PATH) previousAnswers = JSON.parse(w.content);
    else files.set(w.relPath, w.content);
  }
  return { ...base, agentsMd, existingFiles: files, previousAnswers };
}
// A row of the registry table (the section also has a tier-definitions table).
const rowOf = (text, label) => {
  const lines = String(text).split("\n");
  const head = lines.findIndex((l) => l.startsWith("| Tier | Claude Code |"));
  return lines.slice(head).find((l) => l.startsWith(`| **${label}**`)) || "";
};
const cellsOf = (row) => row.split("|").slice(1, -1).map((c) => c.trim());

// ---- renderSection / renderRegistryTable (FR-4, §5.4) ----

test("renderSection: fills the eight template placeholders; a missing value throws naming it", () => {
  const keys = ["registryTable", "updated", "pinReasons", "antigravityDialMap", "authorAuditorNotes", "cliInvocationRow", "crossHostLine", "regenerateHint"];
  const ctx = Object.fromEntries(keys.map((k) => [k, `<<${k}>>`]));
  const out = routing.renderSection(TEMPLATE, ctx);
  assert.doesNotMatch(out, /\{\{/);
  for (const k of keys) assert.ok(out.includes(`<<${k}>>`), k);
  const { cliInvocationRow, ...partial } = ctx; // eslint-disable-line no-unused-vars
  assert.throws(() => routing.renderSection(TEMPLATE, partial), /cliInvocationRow/);
});

test("renderRegistryTable: no mapping -> 8 columns, packaged default cells, Fallback lists `id` (Host)", () => {
  const lines = routing.renderRegistryTable({}, REGISTRY, {}).split("\n");
  assert.equal(lines[0], "| Tier | Claude Code | OpenCode | Antigravity | Codex | Cursor | Grok CLI | Fallback |");
  assert.equal(lines.length, 8);
  for (const l of lines.slice(2)) assert.equal(cellsOf(l).length, 8, l);
  const t1 = cellsOf(lines[2]);
  assert.equal(t1[0], "**T1 Architect**");
  assert.equal(t1[1], "`opus` *(alias — always latest)*");
  assert.equal(t1[2], "`opencode-go/glm-5.4`");
  assert.equal(t1[3], "`gemini-4-neon-high`");
  assert.equal(t1[4], "`gpt-6.2-sol` Astra where the plan allows");
  assert.equal(t1[5], "`grok-4.7`");
  assert.equal(cellsOf(lines[7])[3], "`gemini-4-neon-high` `<CONFIRM ID>` vision");
  assert.equal(t1[6], "`grok-4.7`");
  for (const f of ["`claude-opus-5-6` (Grok CLI)", "`sonnet` (Claude Code)", "`opencode-go/glm-5.3` (OpenCode)", "`gpt-6.1-terra` (Codex)", "`claude-opus-5-6` (Cursor)"]) assert.ok(t1[7].includes(f), f);
});

test("renderRegistryTable: a host with a mapping renders it; the others keep packaged defaults (C3)", () => {
  const t = routing.renderRegistryTable({ claude: deriveFor("claude", [{ id: "opus", source: "packaged" }, { id: "sonnet", source: "packaged" }]) }, REGISTRY, {});
  assert.equal(cellsOf(rowOf(t, "T5 Fast-Cheap"))[1], "`sonnet`");
  assert.ok(!cellsOf(rowOf(t, "T2 Coder"))[6].includes("(Claude Code)"));
  assert.equal(cellsOf(rowOf(t, "T2 Coder"))[4], "`gpt-6-luna`");
});

// ---- renderWrapper: host shapes, four roles (FR-5, §5.5) ----

test("renderWrapper Claude Code: md-yaml, aliases from the mapping, Reviewer-only `tools`", () => {
  const m = deriveFor("claude", packagedRoster("claude"));
  const want = { leader: ["model: opus"], implementer: ["model: sonnet"], reviewer: ["model: opus", "tools: Read, Grep, Glob"], tester: ["model: sonnet"] };
  for (const role of ROLES) {
    assert.deepEqual(routing.renderWrapper("claude", role, m, {}, REGISTRY), { relPath: `.claude/agents/akili-${role}.md`, content: md(role, want[role]) }, role);
  }
});

test("renderWrapper OpenCode: slugs, no Reviewer restriction, agent dir overridable", () => {
  const m = deriveFor("opencode", packagedRoster("opencode"));
  const want = { leader: "opencode-go/glm-5.4", implementer: "opencode-go/deepseek-v4.1-flash", reviewer: "opencode-go/glm-5.4", tester: "opencode-go/deepseek-v4.1-flash" };
  for (const role of ROLES) {
    assert.deepEqual(routing.renderWrapper("opencode", role, m, {}, REGISTRY), { relPath: `.opencode/agent/akili-${role}.md`, content: md(role, [`model: ${want[role]}`]) }, role);
  }
  assert.equal(routing.renderWrapper("opencode", "leader", m, { agentDir: "config/agents" }, REGISTRY).relPath, "config/agents/akili-leader.md");
});

test("renderWrapper Antigravity: tier values only, `mainAgent` Leader-only, `tools` Reviewer-only when confirmed", () => {
  const m = deriveFor("antigravity", packagedRoster("antigravity"));
  // FR-1 *Packaged roster*: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`.
  const want = {
    leader: ["model: inherit", "subagent: true", "mainAgent: true"],
    implementer: ["model: pro", "subagent: true", "mainAgent: false"],
    reviewer: ["model: flash", "subagent: true", "mainAgent: false"],
    tester: ["model: pro", "subagent: true", "mainAgent: false"],
  };
  const roster = packagedRoster("antigravity");
  for (const role of ROLES) {
    assert.deepEqual(routing.renderWrapper("antigravity", role, m, {}, REGISTRY, roster), { relPath: `.agents/agents/akili-${role}/agent.md`, content: md(role, want[role]) }, role);
  }
  assert.equal(
    routing.renderWrapper("antigravity", "reviewer", m, { antigravityTools: ["view_file", "grep_search"] }, REGISTRY, roster).content,
    md("reviewer", [...want.reviewer, "tools:", "  - view_file", "  - grep_search"]),
  );
});

test("renderWrapper Codex: TOML, triple-quoted developer_instructions, effort per role, Reviewer sandbox", () => {
  const m = deriveFor("codex", packagedRoster("codex"));
  const want = {
    leader: toml("leader", "gpt-6.2-sol", "high"),
    implementer: toml("implementer", "gpt-6-luna", "medium"),
    reviewer: toml("reviewer", "gpt-6.2-sol", "high", ['sandbox_mode = "read-only"']),
    tester: toml("tester", "gpt-6-luna", "medium"),
  };
  for (const role of ROLES) {
    assert.deepEqual(routing.renderWrapper("codex", role, m, {}, REGISTRY), { relPath: `.codex/agents/akili-${role}.toml`, content: want[role] }, role);
  }
});

test("renderWrapper Cursor: Reviewer `readonly: true`; bracket only for a confirmed rung (S1)", () => {
  const m = deriveFor("cursor", CURSOR_ROSTER);
  const want = { leader: ["model: claude-opus-4-7"], implementer: ["model: composer-2"], reviewer: ["model: gpt-5.6-terra", "readonly: true"], tester: ["model: composer-2"] };
  for (const role of ROLES) {
    assert.deepEqual(routing.renderWrapper("cursor", role, m, {}, REGISTRY), { relPath: `.cursor/agents/akili-${role}.md`, content: md(role, want[role]) }, role);
  }
  const reg = JSON.parse(JSON.stringify(REGISTRY));
  reg.hosts.cursor.models.push({ id: "composer-2", effortRungs: ["low", "medium"] }, { id: "gpt-5.6-terra", effortRungs: ["low", "medium", "high"] });
  assert.equal(routing.renderWrapper("cursor", "implementer", m, {}, reg).content, md("implementer", ["model: composer-2[effort=medium]"]));
  assert.equal(routing.renderWrapper("cursor", "reviewer", m, {}, reg).content, md("reviewer", ["model: gpt-5.6-terra[effort=high]", "readonly: true"]));
  assert.equal(routing.renderWrapper("cursor", "leader", m, {}, reg).content, md("leader", ["model: claude-opus-4-7"]));
});

test("FR-6: the packaged Cursor roster writes four wrappers, the Reviewer with `readonly: true`, none with an effort bracket", () => {
  const m = deriveFor("cursor", MODEL_IDS.cursor.map(P));
  const want = { leader: ["model: grok-4.7"], implementer: ["model: composer-2.5"], reviewer: ["model: claude-opus-5-6", "readonly: true"], tester: ["model: composer-2.5"] };
  for (const role of ROLES) assert.equal(routing.renderWrapper("cursor", role, m, {}, REGISTRY)?.content, md(role, want[role]), role);
});

test("renderWrapper: null for a cross-host Reviewer, a placeholder tier, an Antigravity id without wrapperModel", () => {
  const cross = deriveFor("claude", [{ id: "sonnet", source: "packaged" }], { crossHost: "antigravity" });
  assert.equal(routing.renderWrapper("claude", "reviewer", cross, {}, REGISTRY), null);
  assert.equal(routing.renderWrapper("cursor", "leader", deriveFor("cursor", CURSOR_ROSTER.slice(1)), {}, REGISTRY), null);
  const agy = deriveFor("antigravity", [{ id: "gemini-helium-medium", source: "packaged" }, { id: "claude-sonnet-5-5-high", source: "packaged" }]);
  assert.equal(agy.T3.primary, "claude-sonnet-5-5-high");
  assert.equal(routing.renderWrapper("antigravity", "reviewer", agy, {}, REGISTRY), null);
});

// ---- buildPlan (FR-1 dry-run vocabulary, FR-4, FR-5, FR-6, DD-8) ----

test("buildPlan first run: `appended`, four wrappers `created`, answers `created`, DD-9 hint", () => {
  const p = plan();
  assert.equal(W(p, "AGENTS.md").token, "appended");
  for (const r of ROLES) assert.equal(W(p, `.claude/agents/akili-${r}.md`).token, "created", r);
  assert.equal(W(p, ANS_PATH).token, "created");
  assert.equal(W(p, ".claude/agents/akili-reviewer.md").content, md("reviewer", ["model: opus", "tools: Read, Grep, Glob"]));
  assert.equal(p.exitCode, 0);
  assert.ok((p.hints || []).includes(DD9_HINT));
});

test("buildPlan section: `Updated:` from updatedAt, 8 columns, CLI row confirmed-only, since=v<pkg>, no branch pins", () => {
  const p = plan();
  const text = W(p, "AGENTS.md").content || "";
  assert.ok(text.startsWith(fixture("agents-no-section.md")));
  assert.match(text, /^<!-- akili:section id=model-routing since=v2\.31\.0 -->$/m);
  assert.match(text, /^Updated: 2026-09$/m);
  assert.match(text, /^\| Tier \| Claude Code \| OpenCode \| Antigravity \| Codex \| Cursor \| Grok CLI \| Fallback \|$/m);
  assert.match(text, /^\| `claude` \| `<CONFIRM>` \| `<CONFIRM>` \| `<CONFIRM>` \| `<CONFIRM>` \| `<CONFIRM>` \|$/m);
  assert.doesNotMatch(text, /Default Branch:|Integration Branch:|\{\{/);
  assert.equal(JSON.parse(W(p, ANS_PATH).content || "{}").updatedAt, "2026-09-15");
});

test("buildPlan idempotent re-run across a month boundary: every token `unchanged`, `no changes`, Updated kept (DD-8)", () => {
  const s1 = snapshot();
  const s2 = afterApply(plan(claudeAnswers(), s1, SEPT), s1);
  const p2 = plan(claudeAnswers(), s2, OCT);
  assert.equal((p2.writes || []).length, 6);
  for (const w of p2.writes) assert.equal(w.token, "unchanged", w.relPath);
  assert.ok((p2.reports || []).includes("no changes"));
  assert.ok(!(p2.hints || []).includes(DD9_HINT));
  assert.match(s2.agentsMd, /^Updated: 2026-09$/m);
});

test("buildPlan changed answers: AGENTS.md `replaced` with since=v<new pkg>, Updated and updatedAt move to `now`", () => {
  const s1 = snapshot();
  const s2 = afterApply(plan(claudeAnswers(), s1, SEPT), s1);
  const p3 = plan(claudeAnswers({ cli: {} }), s2, OCT, {}, "2.32.0");
  assert.equal(W(p3, "AGENTS.md").token, "replaced");
  assert.match(W(p3, "AGENTS.md").content || "", /^<!-- akili:section id=model-routing since=v2\.32\.0 -->$/m);
  assert.match(W(p3, "AGENTS.md").content || "", /^Updated: 2026-10$/m);
  assert.equal(W(p3, ANS_PATH).token, "replaced");
  assert.equal(JSON.parse(W(p3, ANS_PATH).content || "{}").updatedAt, "2026-10-02");
});

test("buildPlan `hosts: [cursor]` after a Claude run keeps the Claude column and drops its CLI cell (FR-4 C3)", () => {
  const s1 = snapshot();
  const s = afterApply(plan(claudeAnswers({ roster: { claude: [{ id: "opus", source: "packaged" }, { id: "sonnet", source: "packaged" }] } }), s1, SEPT), s1);
  const p = plan({ version: 1, hosts: ["cursor"], roster: { cursor: CURSOR_ROSTER }, cli: { cursor: "agent" }, wrappers: "yes", decisions: {} }, s, OCT);
  const text = W(p, "AGENTS.md").content || "";
  assert.equal(cellsOf(rowOf(text, "T5 Fast-Cheap"))[1], "`sonnet`");
  assert.deepEqual(JSON.parse(W(p, ANS_PATH).content || "{}").mapping.claude, s.previousAnswers.mapping.claude);
  assert.match(text, /^\| `<CONFIRM>` \| `<CONFIRM>` \| `<CONFIRM>` \| `<CONFIRM>` \| `agent` \| `<CONFIRM>` \|$/m);
});

test("buildPlan skip-by-default: existing Reviewer `skipped (exists; --force to replace)` + model drift; --force -> `overwritten`", () => {
  const existing = new Map([[".claude/agents/akili-reviewer.md", fixture("reviewer-existing.md")]]);
  const p = plan(claudeAnswers(), snapshot({ existingFiles: existing }));
  assert.equal(W(p, ".claude/agents/akili-reviewer.md").token, "skipped (exists; --force to replace)");
  assert.equal(W(p, ".claude/agents/akili-reviewer.md").note, "— model drift: file says haiku, mapping says opus");
  assert.equal(W(p, ".claude/agents/akili-leader.md").token, "created");
  const pf = plan(claudeAnswers(), snapshot({ existingFiles: existing }), SEPT, { force: true });
  assert.equal(W(pf, ".claude/agents/akili-reviewer.md").token, "overwritten");
});

test("buildPlan `wrappers: no` -> every wrapper `skipped (wrappers=no)`, nothing to write", () => {
  const p = plan(claudeAnswers({ wrappers: "no" }));
  for (const r of ROLES) {
    assert.equal(W(p, `.claude/agents/akili-${r}.md`).token, "skipped (wrappers=no)", r);
    assert.equal(W(p, `.claude/agents/akili-${r}.md`).content, null, r);
  }
});

test("buildPlan single-model roster -> `skipped (author ≠ auditor unsatisfiable)` ×4, exit 0, T3 note in the table", () => {
  const p = plan(claudeAnswers({ roster: { claude: [{ id: "sonnet", source: "packaged" }] } }));
  for (const r of ROLES) assert.equal(W(p, `.claude/agents/akili-${r}.md`).token, "skipped (author ≠ auditor unsatisfiable)", r);
  assert.equal((p.authorAuditor || {}).claude, "unsatisfiable");
  assert.equal(p.exitCode, 0);
  assert.ok(cellsOf(rowOf(W(p, "AGENTS.md").content, "T3 Auditor"))[1].includes("author ≠ auditor NOT satisfied — add a model or dispatch T3 cross-host"));
});

test("buildPlan cross-host T3: three wrappers, no Reviewer, dispatch reported with the unselected target", () => {
  const p = plan(claudeAnswers({ roster: { claude: [{ id: "sonnet", source: "packaged" }] }, crossHost: { claude: "antigravity" } }));
  for (const r of ["leader", "implementer", "tester"]) assert.equal(W(p, `.claude/agents/akili-${r}.md`).token, "created", r);
  assert.equal(W(p, ".claude/agents/akili-reviewer.md").token, undefined);
  assert.equal((p.authorAuditor || {}).claude, "cross-host: antigravity");
  assert.ok((p.reports || []).includes("Claude Code Reviewer: dispatched cross-host to Antigravity — no wrapper written (Antigravity is not selected in this run)"));
  assert.match(W(p, "AGENTS.md").content || "", /Claude Code T3 Reviewer → Antigravity \(not selected in this run\)/);
});

test("buildPlan AGENTS.md states: (d) `created` + constitution hint; (e) refused, wrappers and answers still planned; (a′) refused", () => {
  const pd = plan(claudeAnswers(), snapshot({ agentsMd: null }));
  assert.equal(W(pd, "AGENTS.md").token, "created");
  assert.ok((pd.hints || []).includes("run /akili-constitution to complete AGENTS.md"));
  const pe = plan(claudeAnswers(), snapshot({ agentsMd: fixture("agents-malformed.md") }));
  assert.equal(W(pe, "AGENTS.md").token, "refused (malformed fence)");
  assert.equal(W(pe, "AGENTS.md").content, null);
  assert.equal(W(pe, ".claude/agents/akili-leader.md").token, "created");
  assert.equal(W(pe, ANS_PATH).token, "created");
  assert.equal(pe.exitCode, 1);
  const s1 = snapshot();
  const s2 = afterApply(plan(claudeAnswers(), s1, SEPT), s1);
  const edited = { ...s2, agentsMd: s2.agentsMd.replace("Updated: 2026-09", "Updated: 2026-08") };
  const pa = plan(claudeAnswers({ cli: {} }), edited, OCT);
  assert.equal(W(pa, "AGENTS.md").token, TOKEN_REFUSED_EDIT);
  assert.match(W(pa, "AGENTS.md").diff || "", /^-Updated: 2026-08$/m);
});

test("buildPlan (f) stray heading reported on the AGENTS.md line", () => {
  const s1 = snapshot();
  const s2 = afterApply(plan(claudeAnswers(), s1, SEPT), s1);
  const mixed = { ...s2, agentsMd: "# Agent Guidance\n\n## Model Routing\n\nstray\n\n" + s2.agentsMd.slice(s2.agentsMd.indexOf("<!-- akili:section")) };
  const p = plan(claudeAnswers(), mixed, OCT);
  assert.equal(W(p, "AGENTS.md").token, "unchanged");
  assert.equal(W(p, "AGENTS.md").note, '+ stray "## Model Routing" heading at line 3 — remove it');
});

test("buildPlan CLAUDE.md with a Model Routing section -> one report line, never a write", () => {
  const p = plan(claudeAnswers(), snapshot({ claudeMd: fixture("claude-with-routing.md") }));
  assert.ok((p.reports || []).includes("CLAUDE.md carries a Model Routing section — move it to AGENTS.md"));
  assert.ok(!(p.writes || []).some((w) => /CLAUDE\.md$/.test(w.relPath)));
  assert.ok((p.writes || []).length > 0);
});

test("buildPlan restrictions and effort: omitted + reported (OpenCode, Antigravity, Cursor); Tester collapse noted", () => {
  const answers = {
    version: 1, hosts: ["opencode", "antigravity", "codex", "cursor"], wrappers: "yes", cli: {}, decisions: {},
    roster: { opencode: packagedRoster("opencode"), antigravity: packagedRoster("antigravity"), codex: packagedRoster("codex"), cursor: CURSOR_ROSTER },
  };
  const p = plan(answers);
  const reports = p.reports || [];
  for (const line of [
    "OpenCode Reviewer: read-only by instruction (restriction shape unconfirmed — Step 8E rule 2)",
    "Cursor: effort bracket omitted — rung unconfirmed",
    "Codex Tester: same model as the Implementer (`gpt-6-luna`, T2 primary) — Step 8E default; Rule 1 allows it",
  ]) assert.ok(reports.includes(line), line);
  for (const line of [
    "Antigravity Reviewer: read-only by instruction (tools omitted — names unconfirmed)",
    "Antigravity: in-session `/agents` lists only `akili-leader` — that is the success condition",
  ]) assert.ok(reports.includes(line), line);
  assert.doesNotMatch(W(p, ".agents/agents/akili-reviewer/agent.md").content || "", /tools:/);
  const dec = JSON.parse(W(p, ANS_PATH).content || "{}").decisions || {};
  assert.equal((dec.antigravity || {}).restriction, "omitted: names unconfirmed");
  assert.equal((dec.cursor || {}).effortBracket, "omitted: rung unconfirmed");
  const pt = routing.buildPlan({ ...answers, decisions: { antigravity: { antigravityTools: ["view_file", "grep_search"] } } }, REGISTRY, PKG, snapshot(), SEPT);
  assert.match(W(pt, ".agents/agents/akili-reviewer/agent.md").content || "", /^tools:\n {2}- view_file\n {2}- grep_search$/m);
  assert.ok(!(pt.reports || []).some((l) => l.startsWith("Antigravity Reviewer: read-only")));
  assert.equal(JSON.parse(W(pt, ANS_PATH).content || "{}").decisions.antigravity.restriction, "applied");
});

test("buildPlan placeholdersByColumn: the packaged default carries 1 (Antigravity T6)", () => {
  assert.deepEqual(plan().placeholdersByColumn, { claude: 0, opencode: 0, antigravity: 1, codex: 0, cursor: 0, grok: 0 });
});

test("buildPlan stale ids: a mapping id absent from the packaged roster is reported, never edited", () => {
  const s1 = snapshot();
  const s2 = afterApply(plan(claudeAnswers(), s1, SEPT), s1);
  // An unselected OpenCode column kept from an earlier run, holding an id the package dropped.
  const opencode = deriveFor("opencode", packagedRoster("opencode"));
  opencode.T1 = { primary: "opencode-go/old-model", fallback: "—", note: "" };
  const answers = claudeAnswers({ mapping: { opencode }, roster: { claude: packagedRoster("claude"), opencode: [{ id: "opencode-go/old-model", source: "packaged" }] } });
  const p = plan(answers, s2, OCT);
  assert.deepEqual(p.stale, ["stale? opencode-go/old-model not in packaged roster (2027-01-01)"]);
  assert.equal(W(p, "AGENTS.md").token, "replaced");
  assert.equal(cellsOf(rowOf(W(p, "AGENTS.md").content, "T1 Architect"))[2], "`opencode-go/old-model`");
});

test("buildPlan answers file: only §5.2 fields, no run results; sectionBytes = the fenced block's byte length", () => {
  const p = plan();
  const ans = JSON.parse(W(p, ANS_PATH).content || "{}");
  assert.deepEqual(Object.keys(ans).sort(), ["authorAuditor", "cli", "decisions", "generatedBy", "hosts", "mapping", "roster", "sectionDigest", "unselectedHosts", "updatedAt", "version", "wrappers"]);
  assert.equal(ans.unselectedHosts, "keep-previous-else-packaged");
  assert.equal(ans.generatedBy, PKG);
  const text = W(p, "AGENTS.md").content || "";
  const block = text.slice(text.indexOf("<!-- akili:section"), text.indexOf(CLOSE) + CLOSE.length);
  assert.equal(p.sectionBytes, Buffer.byteLength(block, "utf8"));
});

// ---- @akili-spec changes/model-routing-2026-12-rebaseline T1 — FR-1 fence digest ----

const NEXT_TEMPLATE = TEMPLATE.replace("**Criteria first, model second:**", "**Criteria first, model later:**");
const DIGEST_RE = /^sha256:[0-9a-f]{64}$/;
// The digest of the body on disk, computed here from the file's own lines.
const diskDigest = (agentsMd) => {
  const lines = agentsMd.split(/\r\n|\n/);
  const open = lines.findIndex((l) => l.startsWith("<!-- akili:section id=model-routing"));
  const body = lines.slice(open + 1, lines.indexOf(CLOSE, open)).join("\n");
  return "sha256:" + crypto.createHash("sha256").update(body, "utf8").digest("hex");
};
const routedOnce = (over = {}) => {
  const s1 = snapshot(over);
  return afterApply(plan(claudeAnswers(), s1, SEPT), s1);
};
const answersOf = (p) => JSON.parse(W(p, ANS_PATH).content || "{}");
const withoutDigest = ({ sectionDigest, ...rest }) => rest; // eslint-disable-line no-unused-vars

test("FR-1 regression: package text changed, fence untouched -> `replaced`, exit 0 (LF and CRLF AGENTS.md)", () => {
  assert.notEqual(NEXT_TEMPLATE, TEMPLATE);
  for (const eol of ["\n", "\r\n"]) {
    const s2 = routedOnce({ agentsMd: fixture("agents-no-section.md").replace(/\r?\n/g, eol) });
    const p = plan(claudeAnswers(), { ...s2, sectionTemplate: NEXT_TEMPLATE }, OCT);
    assert.equal(W(p, "AGENTS.md").token, "replaced", JSON.stringify(eol));
    assert.equal(p.exitCode, 0);
    assert.equal(answersOf(p).sectionDigest, diskDigest(W(p, "AGENTS.md").content));
  }
});

test("FR-1: every written body records its digest (`appended`, `created`, `adopted`, `replaced`, `overwritten`)", () => {
  const s2 = routedOnce();
  const edited = { ...s2, agentsMd: s2.agentsMd.replace("Updated: 2026-09", "Updated: 2026-08") };
  const cases = {
    appended: plan(),
    created: plan(claudeAnswers(), snapshot({ agentsMd: null })),
    adopted: plan(claudeAnswers(), snapshot({ agentsMd: fixture("agents-unfenced.md") }), SEPT, { adopt: true }),
    replaced: plan(claudeAnswers({ cli: {} }), s2, OCT),
    overwritten: plan(claudeAnswers({ cli: {} }), edited, OCT, { force: true }),
  };
  for (const [token, p] of Object.entries(cases)) {
    assert.equal(W(p, "AGENTS.md").token, token);
    assert.equal(answersOf(p).sectionDigest, diskDigest(W(p, "AGENTS.md").content), token);
  }
});

test("FR-1: a hand edit is refused with the diff although package text also changed; --force -> `overwritten`", () => {
  const s2 = routedOnce();
  const edited = { ...s2, agentsMd: s2.agentsMd.replace("Updated: 2026-09", "Updated: 2026-08"), sectionTemplate: NEXT_TEMPLATE };
  const p = plan(claudeAnswers(), edited, OCT);
  assert.equal(W(p, "AGENTS.md").token, TOKEN_REFUSED_EDIT);
  assert.match(W(p, "AGENTS.md").diff || "", /^-Updated: 2026-08$/m);
  assert.equal(p.exitCode, 1);
  assert.equal(W(plan(claudeAnswers(), edited, OCT, { force: true }), "AGENTS.md").token, "overwritten");
});

test("FR-1: an edit that only adds blank lines inside the fence is refused (end, start, middle)", () => {
  const s2 = routedOnce();
  const edits = {
    end: s2.agentsMd.replace(CLOSE, `\n\n${CLOSE}`),
    start: s2.agentsMd.replace("\n## Model Routing\n", "\n\n## Model Routing\n"),
    middle: s2.agentsMd.replace("### Effort dial\n", "### Effort dial\n\n"),
  };
  for (const [where, agentsMd] of Object.entries(edits)) {
    assert.notEqual(agentsMd, s2.agentsMd, where);
    assert.equal(W(plan(claudeAnswers({ cli: {} }), { ...s2, agentsMd }, OCT), "AGENTS.md").token, TOKEN_REFUSED_EDIT, where);
  }
});

test("FR-1 / DD-2: with a valid digest, a body equal to the current re-render but not to the digest is refused", () => {
  const s2 = routedOnce();
  const other = "sha256:" + "0".repeat(64);
  const p = plan(claudeAnswers({ cli: {} }), { ...s2, previousAnswers: { ...s2.previousAnswers, sectionDigest: other } }, OCT);
  assert.equal(W(p, "AGENTS.md").token, TOKEN_REFUSED_EDIT);
});

test("FR-1: a digest that is not `sha256:` + 64 lowercase hex counts as absent (re-render fallback decides)", () => {
  const s2 = routedOnce();
  const hex = "a".repeat(64);
  for (const bad of [`sha256:${hex.toUpperCase()}`, `sha256:${hex}0`, `sha256:${hex.slice(1)}`, hex, `sha1:${hex}`, `sha256:${hex}\n`, "", null, 7, [`sha256:${hex}`]]) {
    const p = plan(claudeAnswers({ cli: {} }), { ...s2, previousAnswers: { ...s2.previousAnswers, sectionDigest: bad } }, OCT);
    assert.equal(W(p, "AGENTS.md").token, "replaced", JSON.stringify(bad));
    assert.match(String(answersOf(p).sectionDigest), DIGEST_RE);
  }
});

test("FR-1 idempotent: a digest alone is recorded once and never moves `updatedAt`; the next run writes nothing", () => {
  const s2 = routedOnce();
  const legacy = { ...s2, previousAnswers: withoutDigest(s2.previousAnswers) };
  const p2 = plan(claudeAnswers(), legacy, OCT);
  assert.equal(W(p2, "AGENTS.md").token, "unchanged");
  assert.equal(answersOf(p2).sectionDigest, diskDigest(s2.agentsMd));
  assert.equal(answersOf(p2).updatedAt, "2026-09-15");
  const p3 = plan(claudeAnswers(), afterApply(p2, legacy), OCT);
  assert.ok(p3.writes.every((w) => w.token === "unchanged"), JSON.stringify(p3.writes.map((w) => w.token)));
  assert.ok(p3.reports.includes("no changes"));
});

test("FR-1: a refused or skipped fence keeps the previous valid digest, or records none", () => {
  const s2 = routedOnce();
  const kept = s2.previousAnswers.sectionDigest;
  assert.match(String(kept), DIGEST_RE);
  const fences = {
    [TOKEN_REFUSED_EDIT]: s2.agentsMd.replace("Updated: 2026-09", "Updated: 2026-08"),
    "refused (malformed fence)": fixture("agents-malformed.md"),
    "skipped (unfenced; --adopt to replace)": fixture("agents-unfenced.md"),
  };
  for (const [token, agentsMd] of Object.entries(fences)) {
    const p = plan(claudeAnswers({ cli: {} }), { ...s2, agentsMd }, OCT);
    assert.equal(W(p, "AGENTS.md").token, token);
    assert.equal(answersOf(p).sectionDigest, kept, token);
    const first = plan(claudeAnswers(), snapshot({ agentsMd }));
    assert.equal(W(first, "AGENTS.md").token, token);
    assert.equal(W(first, ANS_PATH).token, "created", token);
    assert.ok(!("sectionDigest" in answersOf(first)), token);
  }
});

// ---- FR-2 legacy answers files. test/fixtures/routing-legacy-2.50/ was written
// by the real CLI at 6fa086b (v2.50.0) over fixtures/routing/agents-no-section.md:
// `akili routing --hosts … --models … --cli … --wrappers no --yes`, `all-hosts`
// with every packaged id of claude, opencode, antigravity and codex. The answers
// file sits beside AGENTS.md because `.agents/` is gitignored.

const LEGACY_DIR = path.join(ROOT, ".claude", "templates", "legacy");
const LEGACY_FILES = {
  "model-routing.section.v2.34-2.50.md": "c6dba9327ee4bfb8a7f645c831ecd9a1fbb7273e54d62817c5a653d193c071a7",
  "model-registry.v2.34-2.50.json": "fc4cb53c03882dfdb362fb2a8e914294ac4b8cbb49c5a7af6551b6e8e8ad22c1",
};
const LEGACY_TEXT = Object.fromEntries(Object.keys(LEGACY_FILES).map((f) => [f, fs.readFileSync(path.join(LEGACY_DIR, f), "utf8")]));
const LEGACY = { sectionTemplate: LEGACY_TEXT["model-routing.section.v2.34-2.50.md"], registry: JSON.parse(LEGACY_TEXT["model-registry.v2.34-2.50.json"]) };
const LEGACY_FIX = path.join(__dirname, "fixtures", "routing-legacy-2.50");
const legacyProject = (name, over = {}) => snapshot({
  agentsMd: fs.readFileSync(path.join(LEGACY_FIX, name, "AGENTS.md"), "utf8"),
  previousAnswers: JSON.parse(fs.readFileSync(path.join(LEGACY_FIX, name, "model-routing.json"), "utf8")),
  legacy: LEGACY,
  ...over,
});
// The upgrade: this package's template and registry over the v2.50.0 answers.
const planNext = (snap, opts = {}, over = {}) =>
  routing.buildPlan({ ...snap.previousAnswers, ...over }, REGISTRY, "2.51.0", snap, OCT, opts);
const TOKEN_FENCE_REFUSED = "skipped (fence refused)";

test("FR-2: the frozen legacy files are the bytes of 6fa086b", () => {
  for (const [f, sha] of Object.entries(LEGACY_FILES)) {
    assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(LEGACY_DIR, f))).digest("hex"), sha, f);
  }
});

for (const name of ["claude", "all-hosts"]) {
  test(`FR-2 (${name}): routed by v2.50.0, then upgraded -> \`replaced\`, exit 0, digest recorded (LF and CRLF)`, () => {
    for (const eol of ["\n", "\r\n"]) {
      const snap = legacyProject(name);
      assert.ok(!("sectionDigest" in snap.previousAnswers));
      const p = planNext({ ...snap, agentsMd: snap.agentsMd.replace(/\n/g, eol) });
      assert.equal(W(p, "AGENTS.md").token, "replaced", JSON.stringify(eol));
      assert.equal(p.exitCode, 0);
      assert.equal(answersOf(p).sectionDigest, diskDigest(W(p, "AGENTS.md").content));
    }
  });
}

test("FR-2: legacy and hand-edited -> refused, answers and every wrapper left as they were; undoing the edit -> `replaced`", () => {
  const snap = legacyProject("claude");
  const wrapper = ".claude/agents/akili-reviewer.md";
  const existingFiles = new Map([[wrapper, fixture("reviewer-existing.md")]]);
  const agentsMd = snap.agentsMd.replace("### Effort dial", "### Effort dial (ours)");
  assert.notEqual(agentsMd, snap.agentsMd);
  const edited = { ...snap, agentsMd, existingFiles };
  for (const wrappers of ["yes", "no"]) {
    const p = planNext(edited, {}, { wrappers });
    assert.equal(W(p, "AGENTS.md").token, TOKEN_REFUSED_EDIT);
    assert.match(W(p, "AGENTS.md").diff || "", /^-### Effort dial \(ours\)$/m);
    assert.equal(p.exitCode, 1);
    assert.deepEqual(p.writes.slice(1).map((w) => [w.relPath, w.token]), [...ROLES.map((r) => `.claude/agents/akili-${r}.md`), ANS_PATH].map((f) => [f, TOKEN_FENCE_REFUSED]));
    assert.ok(p.writes.every((w) => w.content === null));
    assert.ok(p.reports.some((l) => /resolve the fence first, or pass --force/.test(l)), JSON.stringify(p.reports));
    assert.ok(!p.hints.includes(DD9_HINT));
    assert.equal(W(planNext({ ...afterApply(p, edited), agentsMd: snap.agentsMd }), "AGENTS.md").token, "replaced");
  }
  const pf = planNext(edited, { force: true }, { wrappers: "yes" });
  assert.equal(W(pf, "AGENTS.md").token, "overwritten");
  assert.equal(W(pf, wrapper).token, "overwritten");
  assert.match(answersOf(pf).sectionDigest, DIGEST_RE);
});

test("FR-2: a legacy fence edited only by blank lines is refused", () => {
  const snap = legacyProject("claude");
  const p = planNext({ ...snap, agentsMd: snap.agentsMd.replace(CLOSE, `\n${CLOSE}`) });
  assert.equal(W(p, "AGENTS.md").token, TOKEN_REFUSED_EDIT);
});

test("FR-2: a malformed fence with a legacy answers file writes nothing, and the report does not offer --force (it cannot help)", () => {
  const p = planNext(legacyProject("claude", { agentsMd: fixture("agents-malformed.md") }));
  assert.equal(W(p, "AGENTS.md").token, "refused (malformed fence)");
  assert.ok(p.writes.slice(1).every((w) => w.token === TOKEN_FENCE_REFUSED && w.content === null), JSON.stringify(p.writes.map((w) => w.token)));
  assert.ok(p.reports.some((l) => /resolve the fence first/.test(l) && !/--force/.test(l)), JSON.stringify(p.reports));
});

test("FR-2: a snapshot without the legacy files still plans (re-render only)", () => {
  const snap = legacyProject("claude", { legacy: undefined });
  assert.equal(W(planNext(snap), "AGENTS.md").token, TOKEN_REFUSED_EDIT);
  const s2 = routedOnce();
  assert.equal(W(planNext({ ...s2, previousAnswers: withoutDigest(s2.previousAnswers) }, {}, { cli: {} }), "AGENTS.md").token, "replaced");
});

// ---- FR-5 effort dial (design §7) ----

const dialRows = (text) => String(text).split("\n").filter((l) => /^\| (Dial|Antigravity effort ID) \|/.test(l));
const DIAL_HEAD = "| Dial | `low` | `medium` | `high` | `xhigh` / `max` |";
const dialOf = (reg) => dialRows(W(routing.buildPlan(claudeAnswers(), reg, PKG, snapshot(), SEPT), "AGENTS.md").content);

test("FR-5: the dial map names the packaged families that serve `-xhigh`, in roster order", () => {
  assert.deepEqual(dialOf(REGISTRY), [DIAL_HEAD, "| Antigravity effort ID | `-low` | `-medium` | `-high` | `-xhigh` for Gemini Neon, Gemini Helium, Gemini Hydrogen; `-high` for every other family |"]);
});

test("FR-5: a registry clone that gives Carbon an `xhigh` id lists it; a clone without any `xhigh` id says so", () => {
  const more = cloneRegistry();
  more.hosts.antigravity.models.push({ id: "gemini-4-carbon-xhigh", label: "Gemini Carbon (XHigh)", family: "Gemini Carbon", alias: false, dated: false, effortRungs: ["xhigh"] });
  assert.equal(dialOf(more)[1], "| Antigravity effort ID | `-low` | `-medium` | `-high` | `-xhigh` for Gemini Neon, Gemini Helium, Gemini Hydrogen, Gemini Carbon; `-high` for every other family |");
  const none = cloneRegistry();
  none.hosts.antigravity.models = none.hosts.antigravity.models.filter((m) => !m.id.endsWith("-xhigh"));
  assert.equal(dialOf(none)[1], "| Antigravity effort ID | `-low` | `-medium` | `-high` | `-high` (no family serves `-xhigh`) |");
});

test("FR-2 / FR-5: the previous rendering keeps the frozen three-rung dial map, so the v2.50.0 fence is recognized while the new one is written", () => {
  const snap = legacyProject("claude");
  assert.deepEqual(dialRows(snap.agentsMd), ["| Dial | `low` | `medium` | `high` / `xhigh` / `max` |", "| Antigravity effort ID | `-low` | `-medium` | `-high` |"]);
  const p = planNext(snap);
  assert.equal(W(p, "AGENTS.md").token, "replaced", "the legacy rendering did not use the frozen dial map");
  assert.equal(dialRows(W(p, "AGENTS.md").content)[0], DIAL_HEAD);
});

// ---- FR-7 section template ----

test("FR-7: the template names the current families and the `fable` alias, and no retired model", () => {
  for (const word of ["Gemini Neon", "Gemini Helium", "Gemini Hydrogen", "Gemini Carbon", "`gpt-6.1-terra`", "`gpt-6-luna`", "Grok Build", "`fable`", "`claude-fable-5-2`"]) assert.ok(TEMPLATE.includes(word), word);
  assert.doesNotMatch(TEMPLATE, /argon|gemini 3|gpt-5|claude-fable-5(?!-2)/i);
});

test("replacer: expectedBody accepts an array; opts.digest overrides it", () => {
  const text = fixture("agents-fenced-clean.md");
  assert.equal(routing.replaceFencedSection(text, NEW_BODY, "v9.9.9", ["something else", OLD_BODY]).token, "replaced");
  assert.equal(routing.replaceFencedSection(text, NEW_BODY, "v9.9.9", ["something else"]).token, TOKEN_REFUSED_EDIT);
  assert.equal(routing.replaceFencedSection(text, NEW_BODY, "v9.9.9", null, { digest: diskDigest(text) }).token, "replaced");
  assert.equal(routing.replaceFencedSection(text, NEW_BODY, "v9.9.9", OLD_BODY, { digest: "sha256:" + "0".repeat(64) }).token, TOKEN_REFUSED_EDIT);
});

test("buildPlan dated id: rendered with a pin marker and its recorded reason (C9)", () => {
  const roster = [...packagedRoster("claude"), { id: "claude-opus-4-6-20260101", source: "user", tiers: ["T1"], reason: "freeze for the audit window" }];
  const text = W(plan(claudeAnswers({ roster: { claude: roster } })), "AGENTS.md").content || "";
  assert.ok(cellsOf(rowOf(text, "T1 Architect"))[1].startsWith("`claude-opus-4-6-20260101` [pin 1]"));
  assert.ok(text.includes("[pin 1] `claude-opus-4-6-20260101` (Claude Code): freeze for the audit window"));
});

// ===========================================================================
// T4 / FR-1, FR-2, FR-3, FR-6 / design §7 "Prompt seam", DD-6, DD-14: part 3 —
// collectAnswers and the prompt helpers through a scripted `io` (W11). The
// scripted io records every question and throws when asked past its script,
// so an unexpected prompt is visible both as a recorded question and a throw.
// ===========================================================================

function scriptedIo(replies, selects) {
  const asked = [];
  const defaults = [];
  const queue = replies.slice();
  const io = {
    ask: async (question, def) => {
      asked.push(question);
      defaults.push(def);
      if (queue.length === 0) throw new Error(`scripted io: no reply for \`${String(question).split("\n")[0]}\``);
      return queue.shift();
    },
  };
  const result = { io, asked, defaults, left: () => queue.length };
  if (selects) {
    const selectQueue = selects.slice();
    result.selectCalls = [];
    io.select = async (title, options, preChecked) => {
      result.selectCalls.push({ title, options, preChecked });
      if (selectQueue.length === 0) throw new Error(`scripted io: no select reply for \`${title}\``);
      return selectQueue.shift();
    };
  }
  return result;
}
const firstLine = (q) => String(q).split("\n")[0];
const collect = (args, previous, s, isTTY = true, registry = REGISTRY) =>
  routing.collectAnswers(args, previous, registry, s.io, { isTTY }).catch((e) => ({ thrown: e.message }));
// The equivalent non-interactive run: flags only, --yes, no TTY, an io that must never be asked.
async function fromFlags(args) {
  const s = scriptedIo([]);
  const r = await collect({ ...args, yes: true }, null, s, false);
  assert.deepEqual(s.asked, [], "the flag-built run asked a question");
  return r;
}

const Q = {
  hosts: "Which hosts do you use? (comma-separated numbers)",
  hostsPre: "Which hosts do you use? (comma-separated numbers; Enter keeps [x])",
  roster: (l) => `${l} — which models do you have? (comma-separated numbers)`,
  rosterPre: (l) => `${l} — which models do you have? (comma-separated numbers; Enter keeps [x])`,
  cli: (l, d) => `${l} — CLI invocation [${d}] (Enter accepts, type another, \`-\` leaves <CONFIRM>)`,
  wrappers: "Bind the personas with native wrappers (Step 8E)? [Y/n]",
  confirm: "Derived tier table:",
  ids: (l) => `${l} — type the model id(s), comma-separated`,
  place: (id) => `Which tier(s) does \`${id}\` serve? (1–6, comma-separated)`,
  reason: (id) => `Why pin the dated id \`${id}\`? (recorded as a registry footnote)`,
  agTools: "Antigravity — Reviewer tool names (comma-separated, as Antigravity lists them; `-` omits)",
  ocDir: "OpenCode — agent directory",
  tier: "Adjust which tier? (1–6)",
  pick: (t) => `${t} — pick a model:`,
  unsat: (l) => `${l}: author ≠ auditor NOT satisfied — the Reviewer cannot differ from the Implementer`,
};
const CODEX_IDS = MODEL_IDS.codex;

// ---- promptMultiSelect ----

test("promptMultiSelect: numbered [x]/[ ] options, comma list in typed order, Enter keeps pre-checked", async () => {
  const s = scriptedIo(["3,1", ""]);
  const a = await routing.promptMultiSelect(s.io, "Pick", ["A", "B", "C"], [1]);
  assert.deepEqual(a, { picked: [2, 0] });
  assert.equal(s.asked[0], "Pick (comma-separated numbers; Enter keeps [x])\n  [ ] 1) A\n  [x] 2) B\n  [ ] 3) C\n> ");
  const b = await routing.promptMultiSelect(s.io, "Pick", ["A", "B", "C"], [2, 0]);
  assert.deepEqual(b, { picked: [2, 0] });
  assert.equal(s.defaults[1], "3,1");
});

test("promptMultiSelect: invalid number -> re-ask once with the reason, then error", async () => {
  const ok = scriptedIo(["9", "2"]);
  assert.deepEqual(await routing.promptMultiSelect(ok.io, "Pick", ["A", "B"], []), { picked: [1] });
  assert.equal(firstLine(ok.asked[1]), "`9` is not a number from 1 to 2 — try again.");
  const bad = scriptedIo(["9", "x"]);
  const r = await routing.promptMultiSelect(bad.io, "Pick", ["A", "B"], []);
  assert.equal(bad.asked.length, 2);
  assert.match(r.error || "", /Pick: `x` is not a number from 1 to 2/);
  const empty = scriptedIo(["", ""]);
  assert.match((await routing.promptMultiSelect(empty.io, "Pick", ["A"], [])).error || "", /nothing selected/);
});

test("promptMultiSelect: FR-2 comma form — the empty-reply re-ask carries the new guidance text; :961's regex still matches", async () => {
  const s = scriptedIo(["", ""]);
  const r = await routing.promptMultiSelect(s.io, "Pick", ["A"], []);
  assert.equal(firstLine(s.asked[1]), "nothing selected: type at least one number, e.g. 1,3 — try again.");
  assert.match(r.error || "", /nothing selected/);
});

test("promptMultiSelect: io.select receives preChecked filtered exactly as the comma form (`:943`)", async () => {
  const s = scriptedIo([], [[0]]);
  const r = await routing.promptMultiSelect(s.io, "Pick", ["A", "B", "C"], [-1, 0, 9]);
  assert.deepEqual(r, { picked: [0] });
  assert.deepEqual(s.selectCalls, [{ title: "Pick", options: ["A", "B", "C"], preChecked: [0] }]);
});

// ---- keyToken (design §5.2, closed set) ----

test("keyToken: up/down from key.name", () => {
  assert.equal(routing.keyToken("", { name: "up" }), "up");
  assert.equal(routing.keyToken("", { name: "down" }), "down");
});

test("keyToken: space from key.name === \"space\" or the literal \" \" string", () => {
  assert.equal(routing.keyToken("", { name: "space" }), "space");
  assert.equal(routing.keyToken(" ", {}), "space");
});

test("keyToken: toggle-all from `a` with no ctrl/meta", () => {
  assert.equal(routing.keyToken("a", {}), "toggle-all");
  assert.equal(routing.keyToken("a", { name: "a" }), "toggle-all");
});

test("keyToken: confirm from return or enter", () => {
  assert.equal(routing.keyToken("", { name: "return" }), "confirm");
  assert.equal(routing.keyToken("", { name: "enter" }), "confirm");
});

test("keyToken: abort from Ctrl-C", () => {
  assert.equal(routing.keyToken("\u0003", { ctrl: true, name: "c" }), "abort");
});

test("keyToken: everything else is null, including `a` with ctrl or meta held", () => {
  assert.equal(routing.keyToken("x", { name: "x" }), null);
  assert.equal(routing.keyToken("", { name: "left" }), null);
  assert.equal(routing.keyToken("a", { ctrl: true, name: "a" }), null);
  assert.equal(routing.keyToken("a", { meta: true, name: "a" }), null);
});

// ---- selectStep / selectLines (design §5.1, §5.2, §5.4; FR-1, FR-2) ----

const SELECT_HINT = "↑/↓ move · space toggles · a toggles all · Enter confirms";
const SELECT_GUIDANCE = "mark at least one option — space toggles, Enter confirms";

function selState(options, overrides) {
  return Object.assign({ options, checked: options.map(() => false), cursor: 0, guidance: false, done: false, aborted: false }, overrides);
}

test("selectStep/selectLines: space toggles the current row and clears guidance; does not mutate the input state", () => {
  const s0 = selState(["A", "B", "C"], { guidance: true });
  const s1 = routing.selectStep(s0, "space");
  assert.deepEqual(s1.checked, [true, false, false]);
  assert.equal(s1.guidance, false);
  assert.deepEqual(s0.checked, [false, false, false], "input state must not mutate");
  assert.deepEqual(routing.selectLines("Pick", s1), ["Pick", "❯ [x] 1) A", "  [ ] 2) B", "  [ ] 3) C", SELECT_HINT]);
});

test("selectStep/selectLines: ↑/↓ move the cursor and wrap at both ends", () => {
  let s = selState(["A", "B", "C"]);
  s = routing.selectStep(s, "down");
  assert.equal(s.cursor, 1);
  s = routing.selectStep(s, "down");
  assert.equal(s.cursor, 2);
  s = routing.selectStep(s, "down");
  assert.equal(s.cursor, 0, "wraps past the last row back to the first");
  const up = routing.selectStep(selState(["A", "B", "C"], { cursor: 0 }), "up");
  assert.equal(up.cursor, 2, "wraps past the first row back to the last");
  assert.deepEqual(routing.selectLines("Pick", up), ["Pick", "  [ ] 1) A", "  [ ] 2) B", "❯ [ ] 3) C", SELECT_HINT]);
});

test("selectStep/selectLines: FR-1 scenario — space, ↓×4, space, confirm selects rows 1 and 5 in list order", () => {
  const options = ["Claude Code", "OpenCode", "Antigravity", "Codex", "Cursor"];
  let s = selState(options);
  s = routing.selectStep(s, "space");
  for (let i = 0; i < 4; i++) s = routing.selectStep(s, "down");
  s = routing.selectStep(s, "space");
  assert.deepEqual(s.checked, [true, false, false, false, true]);
  s = routing.selectStep(s, "confirm");
  assert.equal(s.done, true);
  assert.equal(s.aborted, false);
  assert.deepEqual(routing.selectLines("Which hosts do you use?", s), [
    "Which hosts do you use?",
    "  [x] 1) Claude Code",
    "  [ ] 2) OpenCode",
    "  [ ] 3) Antigravity",
    "  [ ] 4) Codex",
    "❯ [x] 5) Cursor",
    SELECT_HINT,
  ]);
});

test("selectStep: `a` toggles all; all-true flips back to all-false on a second press (FR-1 scenario)", () => {
  const options = ["A", "B", "C", "D", "E"];
  let s = selState(options);
  s = routing.selectStep(s, "toggle-all");
  assert.deepEqual(s.checked, [true, true, true, true, true]);
  assert.deepEqual(routing.selectLines("Pick", s), [
    "Pick",
    "❯ [x] 1) A",
    "  [x] 2) B",
    "  [x] 3) C",
    "  [x] 4) D",
    "  [x] 5) E",
    SELECT_HINT,
  ]);
  s = routing.selectStep(s, "toggle-all");
  assert.deepEqual(s.checked, [false, false, false, false, false]);
  const wrapped = routing.selectStep(selState(options, { cursor: 0 }), "up");
  assert.equal(wrapped.cursor, 4);
});

test("selectStep/selectLines: confirm with nothing checked sets guidance and never done; a toggle clears it (FR-2 keyboard)", () => {
  const options = ["A", "B"];
  let s = selState(options);
  s = routing.selectStep(s, "confirm");
  assert.equal(s.guidance, true);
  assert.equal(s.done, false, "must NOT count as a retry, error, or exit");
  assert.deepEqual(routing.selectLines("Pick", s), ["Pick", "❯ [ ] 1) A", "  [ ] 2) B", SELECT_GUIDANCE]);
  s = routing.selectStep(s, "space");
  assert.equal(s.guidance, false, "the guidance line is replaced by the normal hint on the next toggle");
  assert.deepEqual(routing.selectLines("Pick", s), ["Pick", "❯ [x] 1) A", "  [ ] 2) B", SELECT_HINT]);
});

test("selectStep: Ctrl-C sets aborted", () => {
  const s = routing.selectStep(selState(["A"]), "abort");
  assert.equal(s.aborted, true);
});

test("selectStep: an unrecognized key (keyToken's null) leaves state unchanged — no redraw", () => {
  const s0 = selState(["A", "B"], { cursor: 1, checked: [true, false] });
  const s1 = routing.selectStep(s0, routing.keyToken("x", { name: "x" }));
  assert.deepEqual(s1, s0);
});

// ---- orderPicked (design §7.1; FR-1 Result order) ----

test("orderPicked: keeps pre-checked order when the picked set is unchanged, else returns picked in list order", () => {
  assert.deepEqual(routing.orderPicked([0, 4], [4, 0]), [4, 0]);
  assert.deepEqual(routing.orderPicked([0, 4], [0]), [0, 4]);
});

// ---- FR-3: io.select seam, deep equality with the comma form ----

test("FR-3: collectAnswers deep-equals through io.select vs the comma form; select called 3x with the comma form's own titles/options; ask never sees a multi-select question", async () => {
  const commaRun = scriptedIo(["1,4", "1,2,3", "1,2,3,4", "", "", "", ""]);
  const viaComma = await collect({}, null, commaRun);

  const viaSelect = scriptedIo(["", "", "", ""], [[0, 3], [0, 1, 2], [0, 1, 2, 3]]);
  const r = await collect({}, null, viaSelect);

  assert.equal(routing.canonicalAnswers(r.answers), routing.canonicalAnswers(viaComma.answers));
  assert.equal(viaSelect.selectCalls.length, 3);

  const parseCommaQuestion = (q) => {
    const lines = q.split("\n");
    return {
      title: lines[0].replace(/ \(comma-separated numbers.*\)$/, ""),
      options: lines.slice(1, -1).map((l) => l.replace(/^ {2}\[.\] \d+\) /, "")),
    };
  };
  for (let i = 0; i < 3; i++) {
    const expected = parseCommaQuestion(commaRun.asked[i]);
    assert.deepEqual({ title: viaSelect.selectCalls[i].title, options: viaSelect.selectCalls[i].options }, expected, `select call ${i} vs comma question ${i}`);
  }
  assert.deepEqual(viaSelect.asked.map(firstLine), [Q.cli("Claude Code", "claude"), Q.cli("Codex", "codex"), Q.wrappers, Q.confirm]);
});

test("FR-3: previous hosts [cursor, claude] through io.select -> answers.hosts stays [cursor, claude] (pre-checked order kept)", async () => {
  const previous = {
    hosts: ["cursor", "claude"],
    wrappers: "yes",
  };
  const s = scriptedIo([""], [[0, 4]]);
  const r = await collect(
    {
      models: ["claude=opus,sonnet,haiku", "cursor=c-one@T1+T3,c-two@T2+T5,c-three@T3"],
      cli: ["claude=claude", "cursor=agent"],
      wrappers: "yes",
    },
    previous,
    s,
  );
  assert.equal(s.selectCalls.length, 1);
  assert.deepEqual(s.selectCalls[0].preChecked, [4, 0]);
  assert.deepEqual(r.answers.hosts, ["cursor", "claude"]);
  assert.deepEqual(s.asked.map(firstLine), [Q.confirm]);
});

test("FR-3: the adjust-path (`t`) replay with io.select present leaves select uncalled — single-choice prompts stay io.ask", async () => {
  const s = scriptedIo(["t", "3", "2", "3", "a"], []);
  const r = await collect({ hosts: "claude", models: ["claude=opus,sonnet,haiku"], cli: ["claude=claude"], wrappers: "yes" }, null, s);
  assert.equal(s.selectCalls.length, 0);
  const flags = await fromFlags({ hosts: "claude", models: ["claude=opus,sonnet,haiku@T3"], cli: ["claude=claude"], wrappers: "yes" });
  assert.deepEqual(r, flags);
});

// ---- collectAnswers: FR-1 order and count ----

test("collectAnswers: FR-1 two hosts, packaged ids only (Claude Code + Codex) -> exactly 7 questions, in the DD-6 order", async () => {
  const s = scriptedIo(["1,4", "1,2,3", "1,2,3,4", "", "", "", ""]);
  const r = await collect({}, null, s);
  assert.deepEqual(s.asked.map(firstLine), [
    Q.hosts,
    Q.roster("Claude Code"),
    Q.roster("Codex"),
    Q.cli("Claude Code", "claude"),
    Q.cli("Codex", "codex"),
    Q.wrappers,
    Q.confirm,
  ]);
  assert.equal(s.left(), 0);
  assert.deepEqual(r, {
    answers: {
      hosts: ["claude", "codex"],
      roster: { claude: [P("opus"), P("sonnet"), P("haiku")], codex: CODEX_IDS.map(P) },
      cli: { claude: "claude", codex: "codex" },
      wrappers: "yes",
      decisions: {},
      crossHost: {},
    },
  });
});

test("collectAnswers: FR-2 the scripted happy path deep-equals the answers built from the equivalent flags", async () => {
  const s = scriptedIo(["1,4", "1,2,3", "1,2,3,4", "", "", "", ""]);
  const interactive = await collect({}, null, s);
  const flags = await fromFlags({ hosts: "claude,codex", models: ["claude=opus,sonnet,haiku", `codex=${CODEX_IDS.join(",")}`], cli: ["claude=claude", "codex=codex"], wrappers: "yes" });
  assert.deepEqual(flags.answers.hosts, ["claude", "codex"]);
  assert.deepEqual(interactive, flags);
});

test("collectAnswers: invocation default is the suggestion's leading binary token, the rest is help text; `-` leaves <CONFIRM>", async () => {
  const s = scriptedIo(["-", "cx", "", ""]);
  const r = await collect({ hosts: "claude,codex", models: ["claude=opus,sonnet,haiku", `codex=${CODEX_IDS.join(",")}`] }, null, s);
  assert.deepEqual(s.defaults.slice(0, 2), ["claude", "codex"]);
  assert.match(s.asked[1], /\n {2}commands invoked as `\$akili-<name>`/);
  assert.deepEqual(r.answers.cli, { codex: "cx" });
});

test("collectAnswers: FR-1 Claude Code + Cursor with three typed ids deep-equals FR-2's fully-specified flags", async () => {
  const s = scriptedIo(["1,5", "1,2,3", "7", "c-one, c-two, c-three", "1,3", "2,5", "3", "", "", "", ""]);
  const r = await collect({}, null, s);
  assert.deepEqual(s.asked.map(firstLine), [
    Q.hosts,
    Q.roster("Claude Code"),
    Q.roster("Cursor"),
    Q.ids("Cursor"),
    Q.place("c-one"),
    Q.place("c-two"),
    Q.place("c-three"),
    Q.cli("Claude Code", "claude"),
    Q.cli("Cursor", "agent"),
    Q.wrappers,
    Q.confirm,
  ]);
  const flags = await fromFlags({ hosts: "claude,cursor", models: ["claude=opus,sonnet,haiku", "cursor=c-one@T1+T3,c-two@T2+T5,c-three@T3"], cli: ["claude=claude", "cursor=agent"], wrappers: "yes" });
  assert.deepEqual(r, flags);
  assert.deepEqual(r.answers.roster.cursor, [U("c-one", ["T1", "T3"]), U("c-two", ["T2", "T5"]), U("c-three", ["T3"])]);
});

test("collectAnswers: a family without an id (registry clone) leads to typing one id for that family", async () => {
  const reg = cloneRegistry();
  reg.hosts.cursor.models = ["Claude Opus", "Composer"].map((family) => ({ id: null, label: `${family} family`, family, alias: false, dated: false, effortRungs: null }));
  const s = scriptedIo(["1,2", "cur-opus", "1,3", "cur-composer", "2,5", "", "", ""]);
  const r = await collect({ hosts: "cursor" }, null, s, true, reg);
  assert.deepEqual(s.asked.slice(1, 5).map(firstLine), ["Cursor — model id for Claude Opus family", Q.place("cur-opus"), "Cursor — model id for Composer family", Q.place("cur-composer")]);
  assert.match(s.asked[0], /\[ \] 1\) Claude Opus family — type its id/);
  assert.deepEqual(r.answers.roster.cursor, [U("cur-opus", ["T1", "T3"]), U("cur-composer", ["T2", "T5"])]);
});

test("collectAnswers: Antigravity tool names, then the OpenCode directory, come after the invocations and before wrappers", async () => {
  const ag = REGISTRY.hosts.antigravity.models.map((m) => m.id).join(",");
  const oc = REGISTRY.hosts.opencode.models.map((m) => m.id).join(",");
  const s = scriptedIo(["", "", "read_file, grep_search", "", "", ""]);
  const r = await collect({ hosts: "opencode,antigravity", models: [`opencode=${oc}`, `antigravity=${ag}`] }, null, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.cli("OpenCode", "opencode"), Q.cli("Antigravity", "agy"), Q.agTools, Q.ocDir + " [.opencode/agent]", Q.wrappers, Q.confirm]);
  assert.deepEqual(r.answers.decisions, { antigravity: { antigravityTools: ["read_file", "grep_search"] }, opencode: { agentDir: ".opencode/agent" } });
  const flags = await fromFlags({ hosts: "opencode,antigravity", models: [`opencode=${oc}`, `antigravity=${ag}`], cli: ["opencode=opencode", "antigravity=agy"], antigravityTools: "read_file,grep_search", wrappers: "yes" });
  assert.deepEqual(r, flags);
});

// ---- FR-2 mixed input, FR-6 pre-fill ----

test("collectAnswers: FR-2 mixed input — `--hosts claude` skips the host question; roster, invocation, wrappers, confirm asked", async () => {
  const s = scriptedIo(["1,2,3", "", "", ""]);
  const r = await collect({ hosts: "claude" }, null, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.roster("Claude Code"), Q.cli("Claude Code", "claude"), Q.wrappers, Q.confirm]);
  assert.deepEqual(r.answers.hosts, ["claude"]);
});

test("collectAnswers: FR-6 pre-fill — [x] 1) Claude Code, Enter keeps it; previous ids (user id included) pre-checked, never re-typed", async () => {
  const previous = { version: 1, hosts: ["claude"], roster: { claude: [P("opus"), P("sonnet"), U("my-model", ["T1"])] }, cli: { claude: "cc" }, wrappers: "no", authorAuditor: { claude: "ok" } };
  const s = scriptedIo(["", "", "", "", ""]);
  const r = await collect({}, previous, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.hostsPre, Q.rosterPre("Claude Code"), Q.cli("Claude Code", "cc"), "Bind the personas with native wrappers (Step 8E)? [y/N]", Q.confirm]);
  assert.match(s.asked[0], /\n {2}\[x\] 1\) Claude Code\n {2}\[ \] 2\) OpenCode\n/);
  assert.match(s.asked[1], /\[x\] 1\) Opus \(opus\)\n {2}\[x\] 2\) Sonnet \(sonnet\)\n {2}\[ \] 3\) Haiku \(haiku\)\n {2}\[x\] 4\) my-model/);
  assert.deepEqual(r.answers, { hosts: ["claude"], roster: { claude: [P("opus"), P("sonnet"), U("my-model", ["T1"])] }, cli: { claude: "cc" }, wrappers: "no", decisions: {}, crossHost: {} });
});

test("collectAnswers: flags override the previous answers file", async () => {
  const previous = { hosts: ["codex"], roster: { codex: CODEX_IDS.map(P) }, cli: { claude: "cc", codex: "codex" }, wrappers: "yes" };
  const s = scriptedIo(["1,2", "", ""]);
  const r = await collect({ hosts: "claude", cli: ["claude=claude"] }, previous, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.roster("Claude Code"), "Bind the personas with native wrappers (Step 8E)? [Y/n]", Q.confirm]);
  assert.deepEqual(r.answers.hosts, ["claude"]);
  assert.deepEqual(r.answers.cli, { claude: "claude" });
});

// ---- --yes, no TTY (FR-1 No TTY, FR-6 --yes re-run, W6) ----

test("collectAnswers: --yes with complete flags asks 0 questions (TTY or not)", async () => {
  const args = { hosts: "claude", models: ["claude=opus,sonnet,haiku"], cli: ["claude=claude"], wrappers: "yes", yes: true };
  for (const isTTY of [true, false]) {
    const s = scriptedIo([]);
    const r = await collect(args, null, s, isTTY);
    assert.deepEqual(s.asked, []);
    assert.deepEqual(r.answers.roster, { claude: [P("opus"), P("sonnet"), P("haiku")] });
  }
});

test("collectAnswers: no TTY + missing roster -> usage error naming the non-interactive form; io.ask never called", async () => {
  const s = scriptedIo([]);
  const r = await collect({ hosts: "claude", yes: true }, null, s, false);
  assert.deepEqual(s.asked, []);
  assert.match(r.error || "", /--models claude=…/);
  assert.match(r.error || "", /--hosts <h1,h2> --models <host>=<id>\[@T<n>\[\+T<m>\]\],… --cli <host>=<binary> --wrappers yes\|no --yes/);
  const none = scriptedIo([]);
  const r2 = await collect({}, null, none, false);
  assert.deepEqual(none.asked, []);
  assert.match(r2.error || "", /missing: --hosts, --models, --yes/);
});

test("collectAnswers: no TTY, the previous answers file completes the picture -> --yes succeeds without prompting; without --yes -> usage error", async () => {
  const previous = { hosts: ["claude"], roster: { claude: [P("sonnet"), P("haiku")] }, cli: {}, wrappers: "no", decisions: {}, authorAuditor: { claude: "ok" } };
  const s = scriptedIo([]);
  const r = await collect({ yes: true }, previous, s, false);
  assert.deepEqual(s.asked, []);
  assert.deepEqual(r.answers, { hosts: ["claude"], roster: { claude: [P("sonnet"), P("haiku")] }, cli: {}, wrappers: "no", decisions: {}, crossHost: {} });
  const r2 = await collect({}, previous, s, false);
  assert.deepEqual(s.asked, []);
  assert.match(r2.error || "", /missing: --yes/);
});

test("collectAnswers: a hand-edited previous user entry without tiers -> usage error naming the entry", async () => {
  const previous = { hosts: ["claude"], roster: { claude: [P("opus"), { id: "x-model", source: "user" }] }, wrappers: "yes" };
  const r = await collect({ yes: true }, previous, scriptedIo([]), false);
  assert.match(r.error || "", /roster\.claude\[1\] \(`x-model`\): source "user" needs tiers T1–T6/);
});

// ---- FR-1 adjust a tier ----

test("collectAnswers: FR-1 adjust — `t`, T3, a pick equal to T2 is rejected with a one-line reason and re-asked, then accepted", async () => {
  const s = scriptedIo(["t", "3", "2", "3", "a"]);
  const r = await collect({ hosts: "claude", models: ["claude=opus,sonnet,haiku"], cli: ["claude=claude"], wrappers: "yes" }, null, s);
  assert.deepEqual(s.asked.map(firstLine), [
    Q.confirm,
    Q.tier,
    Q.pick("T3"),
    "T3 = T2 rejected: `sonnet` is the Implementer's model (T2) — the Reviewer must run on a different model (author ≠ auditor)",
    Q.confirm,
  ]);
  assert.match(s.asked[4], /\n {2}T3 {2}haiku /);
  const flags = await fromFlags({ hosts: "claude", models: ["claude=opus,sonnet,haiku@T3"], cli: ["claude=claude"], wrappers: "yes" });
  assert.deepEqual(r, flags);
});

test("collectAnswers: adjust works on any selected host and any tier (host question when more than one)", async () => {
  const s = scriptedIo(["t", "2", "5", "1", "a"]);
  const r = await collect({ hosts: "claude,codex", models: ["claude=opus,sonnet,haiku", `codex=${CODEX_IDS.join(",")}`], cli: ["claude=claude", "codex=codex"], wrappers: "yes" }, null, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.confirm, "Adjust which host?", Q.tier, Q.pick("T5"), Q.confirm]);
  assert.deepEqual(r.answers.roster.codex[0], U("gpt-6.3-astra", ["T5"]));
});

test("promptTierAdjust: placing a tier moves it off another user placement; a packaged id emptied of tiers reverts to packaged", async () => {
  const mapping = deriveFor("claude", [U("opus", ["T5"]), P("sonnet"), P("haiku")]);
  const s = scriptedIo(["5", "3"]);
  const r = await routing.promptTierAdjust(s.io, mapping, [U("opus", ["T5"]), P("sonnet"), P("haiku")], { packagedIds: ["opus", "sonnet", "haiku"] });
  assert.deepEqual(r.roster, [P("opus"), P("sonnet"), U("haiku", ["T5"])]);
});

// ---- FR-3 unknown id, dated id, single-model roster ----

test("collectAnswers: FR-3 unknown id via *other* -> one placement question; recorded source user with the given tiers", async () => {
  const s = scriptedIo(["1,2,4", "my-new-model", "1,3", "", "", ""]);
  const r = await collect({ hosts: "claude" }, null, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.roster("Claude Code"), Q.ids("Claude Code"), Q.place("my-new-model"), Q.cli("Claude Code", "claude"), Q.wrappers, Q.confirm]);
  const flags = await fromFlags({ hosts: "claude", models: ["claude=opus,sonnet,my-new-model@T1+T3"], cli: ["claude=claude"], wrappers: "yes" });
  assert.deepEqual(r, flags);
});

test("collectAnswers: FR-3 placement on both T2 and T3 is re-asked with the reason", async () => {
  const s = scriptedIo(["1,2,4", "my-new-model", "2,3", "1", "", "", ""]);
  const r = await collect({ hosts: "claude" }, null, s);
  assert.equal(firstLine(s.asked[3]), "`my-new-model` cannot serve both T2 and T3 — T3 must differ from T2 (author ≠ auditor) — try again.");
  assert.deepEqual(r.answers.roster.claude[2], U("my-new-model", ["T1"]));
});

test("collectAnswers: FR-3 dated id -> reason question after its placement; equals --pin-reason", async () => {
  const id = "claude-opus-4-20250514";
  const s = scriptedIo(["1,2,4", id, "1", "eval parity with the 2025 baseline", "", "", ""]);
  const r = await collect({ hosts: "claude" }, null, s);
  assert.deepEqual(s.asked.slice(1, 4).map(firstLine), [Q.ids("Claude Code"), Q.place(id), Q.reason(id)]);
  const flags = await fromFlags({ hosts: "claude", models: [`claude=opus,sonnet,${id}@T1`], pinReason: [`claude=${id}=eval parity with the 2025 baseline`], cli: ["claude=claude"], wrappers: "yes" });
  assert.deepEqual(r, flags);
  assert.equal(r.answers.roster.claude[2].reason, "eval parity with the 2025 baseline");
});

test("collectAnswers: dated id given by --models without --pin-reason on a TTY -> the reason is asked, not an error", async () => {
  const id = "claude-opus-4-20250514";
  const s = scriptedIo(["why", "", ""]);
  const r = await collect({ hosts: "claude", models: [`claude=opus,sonnet,${id}@T1`], cli: ["claude=claude"] }, null, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.reason(id), Q.wrappers, Q.confirm]);
  assert.equal(r.answers.roster.claude[2].reason, "why");
});

const SINGLE = { hosts: "claude", models: ["claude=sonnet"], cli: ["claude=claude"], wrappers: "yes" };

test("collectAnswers: FR-3 single-model roster — accept offers add / cross-host / leave; cross-host equals --t3-cross-host", async () => {
  const s = scriptedIo(["a", "2", "1", "a"]);
  const r = await collect(SINGLE, null, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.confirm, Q.unsat("Claude Code"), "Claude Code — dispatch the Reviewer (T3) to which host?", Q.confirm]);
  assert.match(s.asked[1], /\n {2}1\) add a model\n {2}2\) dispatch T3 cross-host\n {2}3\) leave it/);
  assert.deepEqual(r.answers.crossHost, { claude: "opencode" });
  assert.deepEqual(r, await fromFlags({ ...SINGLE, t3CrossHost: ["claude=opencode"] }));
});

test("collectAnswers: FR-3 single-model roster — leave it records nothing; add a model re-asks the roster pre-checked", async () => {
  const leave = scriptedIo(["a", "3"]);
  const r1 = await collect(SINGLE, null, leave);
  assert.equal(leave.left(), 0);
  assert.deepEqual(r1, await fromFlags(SINGLE));
  const s = scriptedIo(["a", "1", "2,1", "a"]);
  const r2 = await collect(SINGLE, null, s);
  assert.deepEqual(s.asked.map(firstLine), [Q.confirm, Q.unsat("Claude Code"), Q.rosterPre("Claude Code"), Q.confirm]);
  assert.match(s.asked[2], /\[x\] 2\) Sonnet \(sonnet\)/);
  assert.deepEqual(r2.answers.roster.claude, [P("sonnet"), P("opus")]);
});

test("collectAnswers: --yes with a single-model roster leaves it (no prompt) — buildPlan reports the skip", async () => {
  const s = scriptedIo([]);
  const r = await collect({ ...SINGLE, yes: true }, null, s, true);
  assert.deepEqual(s.asked, []);
  assert.deepEqual(r.answers.crossHost, {});
});

test("collectAnswers: `q` at the confirm quits with nothing collected", async () => {
  const r = await collect({ ...SINGLE, models: ["claude=opus,sonnet"] }, null, scriptedIo(["q"]));
  assert.deepEqual(r, { quit: true });
});

// ---- T12: author ≠ auditor compared on the bound wrapper model (validation FAIL FR-3) ----

test("deriveTiers (f): Antigravity `gemini-helium-medium` + `gemini-helium-high@T3` -> both bind `pro`, unsatisfiable", () => {
  const r = derive("antigravity", [P("gemini-helium-medium"), U("gemini-helium-high", ["T3"])]);
  assert.equal(r.authorAuditor, "unsatisfiable");
  assert.ok(r.mapping.T3.note.includes("author ≠ auditor NOT satisfied"), r.mapping.T3.note);
});

test("deriveTiers (g): Antigravity `gemini-helium-medium` + `gemini-4-neon-high@T3` -> distinct wrapper models, ok", () => {
  const r = derive("antigravity", [P("gemini-helium-medium"), U("gemini-4-neon-high", ["T3"])]);
  assert.equal(r.authorAuditor, "ok");
  assert.equal(r.mapping.T3.primary, "gemini-4-neon-high");
  assert.ok(!r.mapping.T3.note.includes("author ≠ auditor NOT satisfied"), r.mapping.T3.note);
});

const REASON_SHARED = "T3 = T2 rejected: `gemini-helium-high` binds wrapper model `pro`, the same as the Implementer's (T2 `gemini-helium-medium`) — the Reviewer must run on a different model (author ≠ auditor)";

test("promptTierAdjust (h): a T3 pick sharing T2's wrapper model is rejected with a one-line reason and re-asked", async () => {
  const roster = [P("gemini-helium-medium"), P("gemini-helium-high"), P("gemini-4-neon-high")];
  const mapping = deriveFor("antigravity", roster);
  const s = scriptedIo(["3", "2", "3"]);
  const r = await routing.promptTierAdjust(s.io, mapping, roster, { packagedIds: roster.map((e) => e.id), hostRegistry: REGISTRY.hosts.antigravity });
  assert.equal(s.asked.length, 3, "expected a rejection, got acceptance");
  assert.equal(firstLine(s.asked[2]), REASON_SHARED);
  assert.equal(r.id, "gemini-4-neon-high");
  // The wizard passes the host's registry: the same rejection through collectAnswers.
  const w = scriptedIo(["-", "t", "3", "2", "3", "a"]); // `-`: Antigravity's Reviewer tool-names question first
  await collect({ hosts: "antigravity", models: ["antigravity=gemini-helium-medium,gemini-helium-high,gemini-4-neon-high"], cli: ["antigravity=agy"], wrappers: "yes" }, null, w);
  assert.equal(firstLine(w.asked[4]), REASON_SHARED);
});

const modelLine = (content) => {
  const m = String(content || "").match(/^model\s*[:=].*$/m);
  return m ? m[0] : null;
};

test("buildPlan (i): for every host's full packaged roster, the Reviewer wrapper's `model` differs from the Implementer's", () => {
  // Antigravity's T3 pick (Neon) has no tier value: its Reviewer borrows one (changes/antigravity-grok-cli FR-1).
  assert.deepEqual(Object.keys(REGISTRY.hosts), ["claude", "opencode", "antigravity", "codex", "cursor", "grok"]);
  const rosters = Object.keys(REGISTRY.hosts).map((h) => [h, packagedRoster(h)]).concat([["cursor", CURSOR_ROSTER]]);
  for (const [h, roster] of rosters) {
    const p = routing.buildPlan({ version: 1, hosts: [h], roster: { [h]: roster }, cli: {}, wrappers: "yes", decisions: {} }, REGISTRY, PKG, snapshot(), SEPT);
    const loc = REGISTRY.hosts[h].wrapper.location;
    const impl = W(p, loc.replace("<role>", "implementer"));
    const rev = W(p, loc.replace("<role>", "reviewer"));
    assert.equal(rev.token, "created", `${h} reviewer`);
    assert.equal(impl.token, "created", `${h} implementer`);
    assert.ok(modelLine(rev.content) && modelLine(impl.content), `${h} model lines`);
    assert.notEqual(modelLine(rev.content), modelLine(impl.content), `${h}: reviewer ${modelLine(rev.content)} vs implementer ${modelLine(impl.content)}`);
  }
});

test("buildPlan (j) belt and braces: a mapping the derivation lets through with T2 = T3 rendered models -> Reviewer skipped + report, Implementer written", () => {
  // Cursor's effort bracket: T2 `m` (rung `medium`) renders `m[effort=medium]`;
  // T3 is the distinct id `m[effort=medium]` with no rungs — it renders the
  // same string. Distinct ids and distinct bound values, so deriveTiers says ok.
  const reg = JSON.parse(JSON.stringify(REGISTRY));
  reg.hosts.cursor.models.push({ id: "m", label: "m", alias: false, dated: false, effortRungs: ["medium"] });
  const roster = [U("m", ["T1", "T2", "T5"]), U("m[effort=medium]", ["T3"])];
  const p = routing.buildPlan({ version: 1, hosts: ["cursor"], roster: { cursor: roster }, cli: {}, wrappers: "yes", decisions: {} }, reg, PKG, snapshot(), SEPT);
  assert.equal((p.authorAuditor || {}).cursor, "ok");
  assert.equal(W(p, ".cursor/agents/akili-reviewer.md").token, "skipped (author ≠ auditor unsatisfiable)");
  assert.equal(W(p, ".cursor/agents/akili-reviewer.md").content, null);
  assert.ok(p.reports.includes("Cursor Reviewer skipped: its wrapper model m[effort=medium] equals the Implementer's"), JSON.stringify(p.reports));
  assert.equal(W(p, ".cursor/agents/akili-implementer.md").token, "created");
  assert.equal(modelLine(W(p, ".cursor/agents/akili-implementer.md").content), "model: m[effort=medium]");
});

// ===========================================================================
// @akili-spec changes/model-routing-2026-12-rebaseline T2 — FR-10, FR-11, FR-12 /
// design §5.4, §5.5: the upgrade to a registry that retired ids. The previous
// answers were written by the real v2.50.0 CLI.
// ===========================================================================

const HELD_HOSTS = ["opencode", "antigravity", "codex"];
const TOKEN_HELD = "skipped (retired models; host held)";
const wrapperOf = (h, role) => REGISTRY.hosts[h].wrapper.location.replace("<role>", role);
const legacyAll = (over = {}) => legacyProject("all-hosts", over);
const heldLine = (p, h) => p.reports.filter((l) => l.startsWith(`${REGISTRY.hosts[h].label}: held — `));

for (const h of HELD_HOSTS) {
  test(`FR-11 (${h}): a plain re-run after the upgrade keeps the recorded column and author ≠ auditor, and plans no wrapper write`, () => {
    const snap = legacyAll();
    const before = snap.previousAnswers;
    for (const force of [false, true]) {
      const p = planNext(snap, { force }, { wrappers: "yes" });
      const after = answersOf(p);
      assert.deepEqual(after.mapping[h], before.mapping[h]);
      assert.equal(after.authorAuditor[h], "ok");
      assert.deepEqual(after.decisions[h], before.decisions[h]);
      assert.deepEqual(ROLES.map((r) => W(p, wrapperOf(h, r)).token), ROLES.map(() => TOKEN_HELD), `force ${force}`);
      assert.ok(ROLES.every((r) => W(p, wrapperOf(h, r)).content === null));
      assert.equal(p.exitCode, 0);
      assert.equal(heldLine(p, h).length, 1, JSON.stringify(p.reports));
    }
  });
}

test("FR-11 / FR-2: the all-hosts upgrade adds no placeholder, holds only the hosts with retired packaged ids, and a second run prints `no changes`", () => {
  const snap = legacyAll();
  const p = planNext(snap);
  assert.equal(W(p, "AGENTS.md").token, "replaced");
  // The held columns keep their v2.50.0 counts; Cursor (user ids, not held) loses its six.
  assert.deepEqual(p.placeholdersByColumn, { claude: 0, opencode: 1, antigravity: 1, codex: 2, cursor: 0, grok: 0 });
  assert.deepEqual(p.authorAuditor, { claude: "ok", opencode: "ok", antigravity: "ok", codex: "ok", cursor: "ok" });
  assert.deepEqual(p.reports.filter((l) => /: held — /.test(l)).map((l) => l.split(":")[0]), ["OpenCode", "Antigravity", "Codex"]);
  assert.equal(cellsOf(rowOf(W(p, "AGENTS.md").content, "T2 Coder"))[4], "`gpt-5.6-luna`");
  const again = planNext(afterApply(p, snap));
  assert.ok(again.writes.every((w) => w.content === null), JSON.stringify(again.writes));
  assert.ok(again.reports.includes("no changes"));
  assert.equal(heldLine(again, "codex").length, 1);
});

test("FR-11 / design §6: `skipped (wrappers=no)` wins over the hold, `skipped (fence refused)` over both", () => {
  const snap = legacyAll();
  const tokens = (p) => [...new Set(ROLES.map((r) => W(p, wrapperOf("codex", r)).token))];
  assert.deepEqual(tokens(planNext(snap)), ["skipped (wrappers=no)"]);
  assert.deepEqual(tokens(planNext(snap, {}, { wrappers: "yes" })), [TOKEN_HELD]);
  const edited = legacyAll({ agentsMd: snap.agentsMd.replace("### Effort dial", "### Effort dial (ours)") });
  for (const wrappers of ["yes", "no"]) assert.deepEqual(tokens(planNext(edited, {}, { wrappers })), [TOKEN_FENCE_REFUSED]);
});

test("FR-11: a cross-host flag, tool names and an agent directory given for a held host are reported as not applied; the CLI answer is stored", () => {
  const snap = legacyAll();
  const p = planNext(snap, {}, {
    crossHost: { codex: "claude" },
    cli: { ...snap.previousAnswers.cli, codex: "cx" },
    decisions: { antigravity: { antigravityTools: ["read_file"] }, opencode: { agentDir: "elsewhere" } },
  });
  assert.equal(answersOf(p).authorAuditor.codex, "ok");
  assert.equal(answersOf(p).cli.codex, "cx");
  assert.deepEqual(answersOf(p).decisions.opencode, snap.previousAnswers.decisions.opencode);
  for (const [l, flag] of [["Codex", "--t3-cross-host"], ["Antigravity", "--antigravity-tools"], ["OpenCode", "--opencode-agent-dir"]]) {
    assert.ok(p.reports.includes(`${l}: ${flag} not applied — the host is held`), JSON.stringify(p.reports));
  }
  assert.ok(!planNext(snap).reports.some((l) => /not applied/.test(l)));
  // A recorded dispatch is in force, so repeating it is not "not applied".
  const crossed = { ...snap.previousAnswers, authorAuditor: { ...snap.previousAnswers.authorAuditor, codex: "cross-host: claude" } };
  const pc = planNext({ ...snap, previousAnswers: crossed }, {}, { crossHost: { codex: "claude" } });
  assert.equal(pc.authorAuditor.codex, "cross-host: claude");
  assert.ok(!pc.reports.some((l) => /not applied/.test(l)), JSON.stringify(pc.reports));
});

test("FR-11: a host whose retired ids are all `source: \"user\"` is not held; nor is one without a complete recorded mapping", () => {
  const snap = legacyAll();
  const prev = snap.previousAnswers;
  const roster = { ...prev.roster, codex: [U("gpt-5.6-terra", ["T1", "T3"]), U("gpt-5.6-luna", ["T2"])] };
  const user = planNext({ ...snap, previousAnswers: { ...prev, roster } }, {}, { wrappers: "yes" });
  assert.equal(heldLine(user, "codex").length, 0);
  assert.equal(W(user, wrapperOf("codex", "implementer")).token, "created");
  assert.equal(answersOf(user).mapping.codex.T5.primary, "<CONFIRM SLUG>");
  const { T6, ...five } = prev.mapping.codex; // eslint-disable-line no-unused-vars
  for (const codex of [undefined, five]) {
    // With a digest: an incomplete mapping cannot be re-rendered to identify the fence.
    const p = planNext({ ...snap, previousAnswers: { ...prev, sectionDigest: diskDigest(snap.agentsMd), mapping: { ...prev.mapping, codex } } });
    assert.equal(heldLine(p, "codex").length, 0);
    assert.equal(p.authorAuditor.codex, "unsatisfiable"); // derives as today
    assert.equal(heldLine(p, "opencode").length, 1);
  }
});

// ---- FR-10 ----

test("FR-10: every retired packaged id of the merged roster is reported once, unselected hosts included; user ids never", () => {
  const snap = legacyAll();
  const prev = snap.previousAnswers;
  const line = (id) => `stale? ${id} not in packaged roster (${id.startsWith("opencode-go/") ? "2027-01-01" : "2026-12-23"})`;
  const retired = {
    opencode: ["opencode-go/deepseek-v4-flash", "opencode-go/deepseek-v4-flash-vision-exp", "opencode-go/mimo-v2.5"],
    antigravity: ["gemini-4-argon-high", "gemini-3.8-flash-high", "gemini-3.8-flash-medium", "gemini-3.8-flash-low"],
    codex: ["gpt-6-astra", "gpt-5.6-sol", "gpt-5.6-terra", "gpt-5.6-luna"],
  };
  const all = Object.values(retired).flat().map(line);
  assert.deepEqual(planNext(snap).stale, all);
  assert.deepEqual(planNext(snap, {}, { hosts: ["claude"] }).stale, all);
  // Astra serves no tier, so only the roster names it; as a user id it is not reported.
  const codex = prev.roster.codex.map((e) => (e.id === "gpt-6-astra" ? U(e.id, ["T1"]) : e));
  const user = planNext({ ...snap, previousAnswers: { ...prev, roster: { ...prev.roster, codex } } });
  assert.deepEqual(user.stale, all.filter((l) => !l.includes("astra")));
});

// ---- FR-12 ----

const FREE_PLUS = MODEL_IDS.antigravity.filter((id) => /helium|hydrogen/.test(id)).map(P);
const AG = (role) => wrapperOf("antigravity", role);

test("FR-12 (Free/Plus upgrade): a Reviewer that would share the kept Implementer file's model is skipped, naming the file and --force; --force writes both", () => {
  const existing = md("implementer", ["model: flash", "subagent: true", "mainAgent: false"]);
  const answers = { version: 1, hosts: ["antigravity"], roster: { antigravity: FREE_PLUS }, cli: {}, wrappers: "yes", decisions: {} };
  const run = (force, content = existing) =>
    routing.buildPlan(answers, REGISTRY, PKG, snapshot({ existingFiles: new Map([[AG("implementer"), content]]) }), SEPT, { force });
  const kept = run(false);
  assert.equal(W(kept, AG("reviewer")).token, "skipped (author ≠ auditor unsatisfiable)");
  assert.equal(W(kept, AG("reviewer")).content, null);
  assert.equal(W(kept, AG("implementer")).token, "skipped (exists; --force to replace)");
  assert.ok(kept.reports.some((l) => l.startsWith("Antigravity Reviewer skipped") && l.includes(AG("implementer")) && l.includes("--force")), JSON.stringify(kept.reports));
  for (const spelled of ["model: 'flash'", "model: flash # ours"]) {
    assert.equal(W(run(false, existing.replace("model: flash", spelled)), AG("reviewer")).token, "skipped (author ≠ auditor unsatisfiable)", spelled);
  }
  const forced = run(true);
  assert.deepEqual(["implementer", "reviewer"].map((r) => [W(forced, AG(r)).token, modelLine(W(forced, AG(r)).content)]), [["overwritten", "model: pro"], ["created", "model: flash"]]);
});

test("FR-12: the kept file decides, not the planned Implementer; --force is not offered when the Implementer has no planned wrapper", () => {
  // The planned models are equal (see the belt-and-braces test) but the file on disk differs.
  const reg = JSON.parse(JSON.stringify(REGISTRY));
  reg.hosts.cursor.models.push({ id: "m", label: "m", alias: false, dated: false, effortRungs: ["medium"] });
  const roster = [U("m", ["T1", "T2", "T5"]), U("m[effort=medium]", ["T3"])];
  const files = new Map([[".cursor/agents/akili-implementer.md", md("implementer", ["model: other"])]]);
  const p = routing.buildPlan({ version: 1, hosts: ["cursor"], roster: { cursor: roster }, cli: {}, wrappers: "yes", decisions: {} }, reg, PKG, snapshot({ existingFiles: files }), SEPT);
  assert.equal(W(p, ".cursor/agents/akili-reviewer.md").token, "created");
  // T2 = Neon binds no wrapper, so the old Implementer file stays even with --force.
  const ag = { version: 1, hosts: ["antigravity"], roster: { antigravity: [U("gemini-4-neon-high", ["T2"]), U("gemini-4-hydrogen-high", ["T3"])] }, cli: {}, wrappers: "yes", decisions: {} };
  const stays = routing.buildPlan(ag, REGISTRY, PKG, snapshot({ existingFiles: new Map([[AG("implementer"), md("implementer", ["model: flash"])]]) }), SEPT, { force: true });
  assert.equal(W(stays, AG("reviewer")).token, "skipped (author ≠ auditor unsatisfiable)");
  const line = stays.reports.find((l) => l.startsWith("Antigravity Reviewer skipped")) || "";
  assert.ok(line.includes(AG("implementer")) && !line.includes("--force"), line);
});

// ---- FR-11: the printed command, read back by the CLI's own grammar ----

const commandOf = (p, h) => (heldLine(p, h)[0] || "").match(/move with: (akili routing .* --yes) \(add --force to replace existing wrapper files\)$/)?.[1] || "";

test("FR-11: the printed command lists every packaged id, then the user entries with their tiers, then their pin reasons shell-quoted", () => {
  const snap = legacyAll();
  const prev = snap.previousAnswers;
  const withCodex = (extra) => planNext({ ...snap, previousAnswers: { ...prev, roster: { ...prev.roster, codex: [...extra, ...prev.roster.codex] } } });
  assert.equal(commandOf(planNext(snap), "codex"), "akili routing --models codex=gpt-6.3-astra,gpt-6.2-sol,gpt-6.1-terra,gpt-6-luna --yes");
  assert.equal(commandOf(planNext(snap), "antigravity"), `akili routing --models antigravity=${MODEL_IDS.antigravity.join(",")} --yes`);
  // A user placement on an id that is packaged now comes last, so it wins.
  assert.equal(
    commandOf(withCodex([U("gpt-6-luna", ["T5"]), U("mine-2025-05-14", ["T1", "T3"], "eval parity")]), "codex"),
    'akili routing --models codex=gpt-6.3-astra,gpt-6.2-sol,gpt-6.1-terra,gpt-6-luna,gpt-6-luna@T5,mine-2025-05-14@T1+T3 --pin-reason "codex=mine-2025-05-14=eval parity" --yes',
  );
  assert.ok(commandOf(withCodex([U("m[effort=high]", ["T1"], "it's $5")]), "codex").endsWith(",m[effort=high]@T1\" --pin-reason 'codex=m[effort=high]=it'\\''s $5' --yes"));
});

// ---- FR-11: the wizard ----

const enters = (n) => Array.from({ length: n }, () => "");

test("FR-11 wizard: Enter on every prompt keeps each held host's column; the table marks it held; nothing asks to repair it", async () => {
  const snap = legacyAll();
  const prev = snap.previousAnswers;
  const s = scriptedIo(enters(15));
  const r = await collect({}, prev, s);
  // hosts, five rosters, five invocations, tool names, agent directory, wrappers, confirm.
  assert.equal(s.asked.length, 15, s.asked.slice(15).map(firstLine).join("\n"));
  assert.equal(firstLine(s.asked[14]), Q.confirm);
  assert.match(s.asked[5 - 1], /\n {2}\[ \] 1\) GPT-6\.3 Astra \(gpt-6\.3-astra\)/);
  assert.match(s.asked[5 - 1], /\n {2}\[x\] 7\) gpt-5\.6-terra \(retired\)\n/);
  const table = s.asked[14];
  assert.match(table, /\nCodex \(held — retired models; author ≠ auditor: ok\)\n {2}T1 {2}gpt-5\.6-terra {2}\(fallback gpt-5\.6-sol\)/);
  assert.match(table, /\nClaude Code \(author ≠ auditor: ok\)\n/);
  assert.deepEqual(r.answers.roster, prev.roster);
  const p = routing.buildPlan(r.answers, REGISTRY, "2.51.0", snap, OCT);
  for (const h of HELD_HOSTS) assert.deepEqual(answersOf(p).mapping[h], prev.mapping[h]);
  assert.deepEqual(p.placeholdersByColumn, { claude: 0, opencode: 1, antigravity: 1, codex: 2, cursor: 0, grok: 0 });
});

test("FR-11 wizard: unchecking the retired ids and checking new ones moves the host", async () => {
  const snap = legacyAll();
  const s = scriptedIo(["1,2,3,4", "", ""]);
  const r = await collect({ hosts: "codex", cli: ["codex=codex"] }, snap.previousAnswers, s);
  assert.deepEqual(r.answers.roster.codex, MODEL_IDS.codex.map(P));
  assert.match(s.asked[2], /\nCodex \(author ≠ auditor: ok\)\n {2}T1 {2}gpt-6\.2-sol /);
  const p = routing.buildPlan(r.answers, REGISTRY, "2.51.0", snap, OCT);
  assert.equal(heldLine(p, "codex").length, 0);
  assert.equal(answersOf(p).mapping.codex.T2.primary, "gpt-6-luna");
});

test("FR-11 wizard: the adjust step offers only hosts that are not held, and says which are", async () => {
  const prev = legacyAll().previousAnswers;
  const only = scriptedIo(["", "", "t", "a"]);
  const r = await collect({ hosts: "codex", cli: ["codex=codex"] }, prev, only);
  assert.match(firstLine(only.asked[3]), /^Held, not adjustable here: Codex /);
  assert.match(only.asked[3], /\nDerived tier table:\n/);
  assert.deepEqual(r.answers.roster.codex, prev.roster.codex);
  const both = scriptedIo(["", "", "", "t", "1", "5", "2", "a"]);
  const r2 = await collect({ hosts: "codex,claude", cli: ["codex=codex", "claude=claude"] }, prev, both);
  assert.match(both.asked[4], /^Adjust which host\? \(held, not listed: Codex\)\n {2}1\) Claude Code\n> $/);
  assert.deepEqual(r2.answers.roster.claude[1], U("sonnet", ["T5"]));
});

// ===========================================================================
// @akili-spec changes/antigravity-grok-cli T3 — FR-1, FR-2 / design §7.1: the
// Antigravity Leader and Reviewer wrappers and their report lines.
// ===========================================================================

const AGY_PACKAGED = MODEL_IDS.antigravity;
const AGY_TIER_VALUES = ["inherit", "flash", "pro"];
const agyPlan = (roster, { registry = REGISTRY, files, force = false, wrappers = "yes" } = {}) =>
  routing.buildPlan(
    { version: 1, hosts: ["antigravity"], roster: { antigravity: roster }, cli: {}, wrappers, decisions: {} },
    registry, PKG, files ? snapshot({ existingFiles: files }) : snapshot(), SEPT, { force },
  );
const agyWrapper = (p, role) => W(p, `.agents/agents/akili-${role}/agent.md`);
const agyModel = (p, role) => (String(agyWrapper(p, role).content || "").match(/^model: (.*)$/m) || [])[1] || null;
const agyModels = (p) => ROLES.map((r) => agyModel(p, r));
const agyLines = (p) => p.reports.filter((l) => /^Antigravity (Leader|Implementer|Reviewer|Tester): wrapper model /.test(l));
const leaderLine = (pick) => `Antigravity Leader: wrapper model \`inherit\`, table pick \`${pick}\` — it runs on the session's model, so start the session on \`${pick}\``;
const borrowLine = (value, pick, from) => `Antigravity Reviewer: wrapper model \`${value}\`, table pick \`${pick}\` — tier value borrowed from roster model \`${from}\``;

test("FR-1 / FR-2 packaged roster: Leader `inherit`, Implementer and Tester `pro`, Reviewer `flash`; one line for the Leader, one for the Reviewer", () => {
  const p = agyPlan(AGY_PACKAGED.map(P));
  assert.deepEqual(agyModels(p), ["inherit", "pro", "flash", "pro"]);
  // Search order: T3 candidates (Neon, Sonnet, Carbon, then Hydrogen High) before the rest of the roster.
  assert.deepEqual(agyLines(p), [leaderLine("gemini-4-neon-high"), borrowLine("flash", "gemini-4-neon-high", "gemini-4-hydrogen-high")]);
});

test("FR-1 Hydrogen outside the T3 list: Neon High, Helium Medium, Hydrogen Medium -> four wrappers, Reviewer `flash`", () => {
  const p = agyPlan(["gemini-4-neon-high", "gemini-helium-medium", "gemini-4-hydrogen-medium"].map(P));
  assert.deepEqual(agyModels(p), ["inherit", "pro", "flash", "pro"]);
  assert.deepEqual(agyLines(p), [leaderLine("gemini-4-neon-high"), borrowLine("flash", "gemini-4-neon-high", "gemini-4-hydrogen-medium")]);
});

test("FR-1 / DD-1: a Helium T1 pick still writes an `inherit` Leader; a Reviewer whose T3 pick has a tier value gets no line", () => {
  const p = agyPlan(AGY_PACKAGED.filter((id) => /helium|hydrogen/.test(id)).map(P));
  assert.equal(p.answers.mapping.antigravity.T1.primary, "gemini-helium-high");
  assert.deepEqual(agyModels(p), ["inherit", "pro", "flash", "pro"]);
  assert.deepEqual(agyLines(p), [leaderLine("gemini-helium-high")]);
});

test("FR-1: the Implementer on `flash` -> the Reviewer borrows `pro`; an Implementer pick with no tier value -> the first tier value in search order", () => {
  const flash = agyPlan(["gemini-4-neon-high", "gemini-4-hydrogen-medium", "gemini-helium-low"].map(P));
  assert.deepEqual(agyModels(flash), ["inherit", "flash", "pro", "flash"]);
  assert.ok(agyLines(flash).includes(borrowLine("pro", "gemini-4-neon-high", "gemini-helium-low")), JSON.stringify(flash.reports));
  const none = agyPlan([U("gemini-4-neon-xhigh", ["T2"]), P("gemini-4-neon-high"), P("gemini-helium-high")]);
  assert.deepEqual(agyModels(none), ["inherit", null, "pro", null]);
  assert.ok(agyLines(none).includes(borrowLine("pro", "gemini-4-neon-high", "gemini-helium-high")), JSON.stringify(none.reports));
});

test("FR-1: a user placement on T3 heads the search order", () => {
  const p = agyPlan([P("gemini-4-neon-high"), P("gemini-helium-medium"), P("gemini-4-hydrogen-high"), U("gemini-4-neon-xhigh", ["T3"]), P("gemini-4-hydrogen-low")].concat(U("gemini-4-hydrogen-medium", ["T3"])));
  assert.equal(p.answers.mapping.antigravity.T3.primary, "gemini-4-neon-xhigh");
  assert.ok(agyLines(p).includes(borrowLine("flash", "gemini-4-neon-xhigh", "gemini-4-hydrogen-medium")), JSON.stringify(p.reports));
});

test("FR-1 No separate tier: no roster model on another tier value -> Reviewer skipped naming the value and the family; the other three written", () => {
  for (const [roster, value, family] of [
    [["gemini-4-neon-high", "gemini-helium-medium"], "pro", "Gemini Hydrogen"],
    [["gemini-4-neon-high", "gemini-4-hydrogen-medium"], "flash", "Gemini Helium"],
  ]) {
    const p = agyPlan(roster.map(P));
    assert.equal(p.answers.authorAuditor.antigravity, "ok", value);
    assert.deepEqual(agyModels(p), ["inherit", value, null, value]);
    assert.ok(p.reports.includes(`Antigravity Reviewer: no wrapper — no roster model has a tier value other than the Implementer's \`${value}\`; add a ${family} model`), JSON.stringify(p.reports));
    assert.deepEqual(agyLines(p), [leaderLine("gemini-4-neon-high")]);
  }
});

test("FR-1: a user-only roster with no tier value anywhere -> Leader only, Reviewer skipped", () => {
  const p = agyPlan([U("mine-a", ["T1", "T2"]), U("mine-b", ["T3"])]);
  assert.deepEqual(agyModels(p), ["inherit", null, null, null]);
  assert.ok(p.reports.includes("Antigravity Reviewer: no wrapper — no roster model has a tier value; add a Gemini Hydrogen or Gemini Helium model"), JSON.stringify(p.reports));
});

test("FR-1 No T2 and T3 split: Helium only -> all four skipped with today's token, no wrapper line", () => {
  const p = agyPlan(AGY_PACKAGED.filter((id) => id.startsWith("gemini-helium")).map(P));
  for (const r of ROLES) assert.equal(agyWrapper(p, r).token, "skipped (author ≠ auditor unsatisfiable)", r);
  assert.deepEqual(agyLines(p), []);
});

test("FR-2: no wrapper line when wrappers are not planned (`--wrappers no`)", () => {
  assert.deepEqual(agyLines(agyPlan(AGY_PACKAGED.map(P), { wrappers: "no" })), []);
});

test("FR-1 Existing files: kept without --force, only missing written; the Reviewer is compared with the Implementer file on disk", () => {
  const path_ = (r) => `.agents/agents/akili-${r}/agent.md`;
  const leader = md("leader", ["model: pro", "subagent: true", "mainAgent: true"]);
  const p = agyPlan(AGY_PACKAGED.map(P), { files: new Map([[path_("leader"), leader]]) });
  assert.equal(agyWrapper(p, "leader").token, "skipped (exists; --force to replace)");
  assert.equal(agyWrapper(p, "leader").content, null);
  assert.equal(agyWrapper(p, "leader").note, "— model drift: file says pro, mapping says inherit");
  for (const r of ["implementer", "reviewer", "tester"]) assert.equal(agyWrapper(p, r).token, "created", r);
  const kept = agyPlan(AGY_PACKAGED.map(P), { files: new Map([[path_("implementer"), md("implementer", ["model: flash", "subagent: true", "mainAgent: false"])]]) });
  assert.equal(agyWrapper(kept, "reviewer").token, "skipped (author ≠ auditor unsatisfiable)");
  assert.ok(!agyLines(kept).some((l) => l.startsWith("Antigravity Reviewer")), "a skipped Reviewer has no wrapper line");
});

test("FR-1 Remote registry: a newer five-host registry with today's Antigravity data writes the same four wrappers", () => {
  const remote = JSON.parse(JSON.stringify(REGISTRY));
  delete remote.hosts.grok;
  remote.hosts.antigravity.lastVerified = "2027-01-15";
  const p = agyPlan(AGY_PACKAGED.map(P), { registry: remote });
  assert.deepEqual(agyModels(p), ["inherit", "pro", "flash", "pro"]);
});

// Properties only: no expected value here comes from the code under test.
test("FR-1: over all 4,095 non-empty packaged rosters no Reviewer shares the Implementer's value, no wrapper names a model id, and the advice works", () => {
  assert.equal(AGY_PACKAGED.length, 12);
  const familyOf = { "Gemini Hydrogen": /^gemini-4-hydrogen-/, "Gemini Helium": /^gemini-helium-/ };
  const plans = new Map();
  const planOf = (mask) => {
    if (!plans.has(mask)) plans.set(mask, agyPlan(AGY_PACKAGED.filter((_, i) => mask & (1 << i)).map(P)));
    return plans.get(mask);
  };
  const problems = [];
  let withReviewer = 0;
  let advised = 0;
  for (let mask = 1; mask < 1 << 12; mask++) {
    const p = planOf(mask);
    const roster = AGY_PACKAGED.filter((_, i) => mask & (1 << i)).join(",");
    for (const v of agyModels(p)) if (v !== null && !AGY_TIER_VALUES.includes(v)) problems.push(`${roster}: model ${v}`);
    if (p.answers.authorAuditor.antigravity !== "ok") continue;
    if (agyModel(p, "reviewer") !== null) {
      withReviewer++;
      if (agyModel(p, "reviewer") === agyModel(p, "implementer") || agyModel(p, "reviewer") === "inherit") problems.push(`${roster}: collision ${agyModel(p, "reviewer")}`);
      continue;
    }
    const family = (p.reports.map((l) => l.match(/^Antigravity Reviewer: no wrapper — .*; add a (Gemini \w+) model$/)).find(Boolean) || [])[1];
    if (!family) {
      problems.push(`${roster}: Reviewer missing without advice ${JSON.stringify(p.reports)}`);
      continue;
    }
    advised++;
    AGY_PACKAGED.forEach((id, i) => {
      if (familyOf[family].test(id) && !(mask & (1 << i)) && agyModel(planOf(mask | (1 << i)), "reviewer") === null) problems.push(`${roster} + ${id}: still no Reviewer`);
    });
  }
  assert.deepEqual(problems.slice(0, 5), [], `${problems.length} problem(s)`);
  assert.ok(withReviewer > 0 && advised > 0, `${withReviewer} / ${advised}`);
});

test("FR-2 Written guidance: the fence states the Leader and Reviewer rule and names no Neon wrapper model", () => {
  const text = W(agyPlan(AGY_PACKAGED.map(P)), "AGENTS.md").content;
  const para = text.split(/\r?\n/).find((l) => l.startsWith("**Antigravity wrappers**")) || "";
  for (const words of ["`inherit`, `flash` or `pro`", "not a model id", "start the session on the T1 model", "Reviewer runs on `flash` (Gemini Hydrogen)", "`pro` (Gemini Helium) when the Implementer is on `flash`", "`UNVERIFIED`"]) {
    assert.ok(para.includes(words), `${words} in: ${para}`);
  }
  assert.doesNotMatch(para, /Neon/);
});
