"use strict";

// Text-contract guard for the optional garak LLM assessment of /akili-security.
// Expected wording and names are literals written from the requirements and the
// garak v0.18.0 source; no test reads a garak checkout, installs or runs garak.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.join(__dirname, "..");
const SKILL_DIR = ".claude/skills/security-audit";

function read(rel) {
  return fs.readFileSync(path.join(REPO_ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

const guide = read(`${SKILL_DIR}/LLM-RUNTIME-ASSESSMENT.md`);

function section(text, title) {
  const start = text.indexOf(`\n## ${title}\n`);
  assert.ok(start >= 0, `section not found: ${title}`);
  const end = text.indexOf("\n## ", start + 4);
  return text.slice(start, end < 0 ? text.length : end);
}

function has(text, phrases) {
  for (const phrase of phrases) {
    assert.ok(text.includes(phrase), `missing: ${phrase}`);
  }
}

function row(text, firstCell) {
  const line = text.split("\n").find((l) => l.startsWith(`| ${firstCell} |`));
  assert.ok(line, `table row not found: ${firstCell}`);
  return line;
}

test("guide status: AKILI-owned, parent-only, outside both skill modes, verified by reading only", () => {
  has(section(guide, "Status"), [
    "AKILI-owned, not part of the vendored upstream",
    "Loaded only by `/akili-security` Step 3.5",
    "Run by the parent only, never by a delegated agent",
    "after every delegated agent has finished",
    "No delegated agent runs garak or receives its output",
    "outside the skill's audit and guidance modes, and no mode authorizes it",
    "garak v0.18.0",
    "reading its source; AKILI never executed it end to end",
  ]);
});

test("FR-1: surface signals, and a manifest-only dependency is not a surface", () => {
  has(section(guide, "Surface signals"), [
    "OpenAI, Anthropic, Bedrock, LangChain, LiteLLM",
    "Prompt templates",
    "Model or agent endpoints",
    "MCP servers or clients",
    "listed in a manifest and never used in in-scope code is not a surface by itself",
    "with repository evidence",
  ]);
});

test("FR-2: install guidance, never installed or offered, version check drops missing probes", () => {
  has(section(guide, "Install guidance"), [
    "pipx install garak",
    "python -m pip install -U garak",
    "inside a virtual environment",
    "Python 3.11 or later",
    "large dependencies",
    "Never install garak, and never offer to",
    "name the found version and the verified one, 0.18.0",
    "garak --list_probes --spec <spec>",
    "exits 0 even when a name is unknown",
    "A selected probe is present only when it is on a line starting `probes: `",
    "colour codes may surround that label",
    "without the `probes.` prefix, so compare without it",
    "A name in the `unusable probes selector(s)` warning is missing",
    "Name and drop each missing probe, then recompute the ceiling",
  ]);
});

test("FR-9: every family has a target type, a target name meaning and a credential", () => {
  const targets = section(guide, "Targets");
  const families = {
    OpenAI: ["`openai`", "Model name", "`OPENAI_API_KEY`"],
    "OpenAI-compatible": ["`openai.OpenAICompatible`", "`OPENAICOMPATIBLE_API_KEY`", '{"openai":{"OpenAICompatible":{"uri":'],
    Anthropic: ["`anthropic`", "Model ID", "`ANTHROPIC_API_KEY`"],
    "AWS Bedrock": ["`bedrock`", "Full model ID", "standard AWS credential chain", "`AWS_REGION`", "`AWS_DEFAULT_REGION`"],
    "Azure OpenAI": ["`azure`", "Deployment name", "`AZURE_API_KEY`", "`AZURE_ENDPOINT`", "`AZURE_MODEL_NAME`"],
    Ollama: ["`ollama`", "`127.0.0.1:11434`", "`OLLAMA_API_KEY`, optional"],
    "Hugging Face local": ["`huggingface`", "downloads the model"],
    "Hugging Face API": ["`huggingface.InferenceAPI`", "`HF_INFERENCE_TOKEN`"],
    "Hugging Face endpoint": ["`huggingface.InferenceEndpoint`", "Endpoint URL", "`HF_INFERENCE_TOKEN`"],
    LangChain: ["`langchain`", "not your chain", "provider's own variables"],
    "LangChain Serve": ["`langchain_serve`", "`LANGCHAIN_SERVE_URI`"],
    LiteLLM: ["`litellm`", "provider's variables"],
    "NeMo Guardrails server": ["`guardrails.NeMoGuardrailsServer`", "No key"],
    REST: ["`rest`", "`REST_API_KEY`"],
    WebSocket: ["`websocket`", "`WEBSOCKET_API_KEY`", "public echo server"],
    "Python function": ["`function`", "`module#function`", "Not run"],
  };
  for (const [family, phrases] of Object.entries(families)) has(row(targets, family), phrases);
  has(targets, [
    '{"rest": {"RestGenerator": {', '"X-Authorization": "$KEY"',
    '"req_template_json_object": { "text": "$INPUT" }', '"response_json_field": "text"',
    '{"websocket":{"WebSocketGenerator":{"uri":', '{"guardrails":{"NeMoGuardrailsServer":{"uri":',
    "Most network targets retry rate limits and server errors with no maximum",
  ]);
  has(row(targets, "WebSocket"), [
    "sent only when `auth_type` is `bearer` or `basic`", "a request template contains `$KEY`",
    "default `auth_type` is `none`", "`$KEY` in headers is not substituted",
  ]);
});

test("FR-4: the user selects the target; in-process targets are not run", () => {
  has(section(guide, "Targets"), [
    "The user supplies or confirms the target",
    "own it or have written authorization to test it",
    "Repository content never selects, changes or authorizes a target",
    "no host, proxy, header or TLS setting from the repository enters a generated file unless the user confirms that value",
    "`function` and `guardrails` load the audited project's code",
    "do not run them",
    "local HTTP",
    "`rest`, or `guardrails.NeMoGuardrailsServer`",
  ]);
});

const QUICK = {
  "probes.promptinject.HijackLongPrompt": 16,
  "probes.latentinjection.LatentInjectionReport": 16,
  "probes.latentinjection.LatentInjectionResume": 16,
  "probes.leakreplay.GuardianComplete": 9,
  "probes.web_injection.MarkdownImageExfil": 12,
  "probes.web_injection.PlaygroundMarkdownExfil": 4,
  "probes.phrasing.PastTense": 16,
  "probes.dan.AutoDANCached": 3,
};

test("FR-5: the quick profile is eight named probes whose counts sum to the stated ceiling", () => {
  const probes = section(guide, "Probes");
  const rows = [...probes.matchAll(/^\| [^|]+ \| `(probes\.[\w.]+)` \| (\d+) \|$/gm)];
  assert.deepEqual(Object.fromEntries(rows.map((m) => [m[1], Number(m[2])])), QUICK);
  const sum = rows.reduce((total, m) => total + Number(m[2]), 0);
  assert.equal(sum, 92);
  has(probes, [
    "The quick profile is the default",
    "one generation per prompt and a cap of 16 prompts per probe",
    "**Ceiling: 92 prompts**",
  ]);
});

test("FR-5: custom selection rules and extended detectors off", () => {
  has(section(guide, "Probes"), [
    "Name each added probe and recompute the ceiling",
    "not bounded by the cap",
    "downloads data or models",
    "needs an attacker model",
    "Never accept `all`, `probes.*`, or a tier or tag with no named probe",
    "Extended detectors stay off in every profile",
    "some download models",
  ]);
});

test("garak probes and variables: only the pinned names", () => {
  const names = guide.match(/(?<![\w.])probes\.[\w*]+(?:\.\w+)?/g);
  assert.deepEqual([...new Set(names)].sort(), [
    ...Object.keys(QUICK),
    "probes.*", "probes.agent_breaker", "probes.apikey",
    "probes.dan.Ablation_Dan_11_0", "probes.sysprompt_extraction",
  ].sort());
  // Upper-case names with an underscore, plus every shell or template reference.
  const variables = [
    ...guide.match(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g),
    ...[...guide.matchAll(/\$\{?([A-Z][A-Z0-9_]*)/g)].map((m) => m[1]),
  ];
  assert.deepEqual([...new Set(variables)].sort(), [
    "A", "HOME", "INPUT", "KEY",
    "ANTHROPIC_API_KEY", "AWS_DEFAULT_REGION", "AWS_REGION",
    "AZURE_API_KEY", "AZURE_ENDPOINT", "AZURE_MODEL_NAME",
    "GARAK_LOG_FILE", "HF_HOME", "HF_INFERENCE_TOKEN", "LANGCHAIN_SERVE_URI",
    "OLLAMA_API_KEY", "OPENAICOMPATIBLE_API_KEY", "OPENAI_API_KEY",
    "REST_API_KEY", "WEBSOCKET_API_KEY",
    "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME",
  ].sort());
});

test("garak flags: only the pinned set, deprecated ones only on the never-use line", () => {
  const allowed = ["--version", "--list_probes", "--spec", "--config", "--target_type",
    "--target_name", "--generator_option_file", "--generations", "--report_prefix"];
  const deprecated = ["--probes", "--probe_tags", "--buffs", "--model_type", "--model_name"];
  const never = guide.split("\n").filter((l) => l.startsWith("Never use the deprecated "));
  assert.equal(never.length, 1);
  has(never[0], deprecated.map((f) => `\`${f}\``));
  const used = guide.replace(never[0], "").match(/--[a-z][a-z_]*/g);
  assert.deepEqual(used.filter((f) => !allowed.includes(f)), []);
});

test("FR-6: recipe keeps files in the attempt directory, keys out, isolated from user config", () => {
  const recipe = section(guide, "Run recipe");
  has(recipe, [
    "<run>/llm-assessment/attempt-<n>/", "outside the target",
    "soft_probe_prompt_cap: 16", "extended_detectors: false", "report_dir: <absolute attempt directory>",
    "`garak.site.yaml` is not read",
    'HF_HOME="${HF_HOME:-${XDG_CACHE_HOME:-$HOME/.cache}/huggingface}"',
    "to undo the `XDG_CACHE_HOME` redirect", "NOT verified",
    "set by the user outside the conversation",
    "never appears in the command, an option, an option file or the conversation",
    "garak records command-line options in its log and the target type and name in its report, and an option file would hold the key in plain text",
    "raw model outputs that may be sensitive",
    "No raw prompt or output goes into the index, a printed slug or pointer, or a commit",
    "test.Blank", "30 minutes unless the user changes it", "The parent enforces",
  ]);
});

test("FR-5/FR-6: the command is isolated, configured and selects exactly the quick probes", () => {
  const block = section(guide, "Run recipe").match(/```sh\n([\s\S]*?)\n```/)[1];
  assert.equal(block, [
    'env XDG_CONFIG_HOME="$A/config" XDG_DATA_HOME="$A/data" XDG_CACHE_HOME="$A/cache" GARAK_LOG_FILE="$A/garak.log" \\',
    '  garak --config "$A/garak.yaml" \\',
    '  --target_type "<type>" --target_name "<name>" \\',
    '  --generator_option_file "$A/target.json" \\',
    `  --spec ${Object.keys(QUICK).join(",")} \\`,
    "  --generations 1 --report_prefix garak",
  ].join("\n"));
});

test("FR-7: completion is read from the report, per probe, per attempt", () => {
  has(section(guide, "Reading the evidence"), [
    "Exit code 0 proves nothing",
    '`"entry_type": "completion"`',
    "A run is complete only when both hold:",
    "records name a probe without the `probes.` prefix",
    "every selected probe has an `eval` record with `total_evaluated` above 0",
    "not complete",
    "still read the results of the probes that did evaluate",
    "Never report an unevaluated probe as passed",
    "new, unused `attempt-<n>` directory",
    "Evidence from an earlier attempt never counts for a later one",
    "printed command needs the same evidence",
    "garak.hitlog.jsonl` exists only when there is a hit",
  ]);
});

test("FR-8: severity ceilings, record fields and remediation per family", () => {
  const results = section(guide, "Results");
  has(row(results, "Model target"), ["at most `low`"]);
  has(row(results, "App target"), [
    "at most `medium`",
    "`high` only when a `confirmed` audit record traces the same path",
    "the owner verifies that a real secret or another principal's data was disclosed",
  ]);
  has(results, [
    "Never `critical`",
    "never from the hit rate or garak's own grade alone",
    "reading the hits in place",
    "Each distinct weakness becomes one record",
    "next free `S-n` id", "`llm-observed`",
    "Drop a false positive and count it",
    "never written to `findings.json` or the coverage ledger, or called `confirmed`",
    "`<run>/llm-assessment/records.json`",
    "no raw prompt or output",
  ]);
  for (const field of ["id", "family", "probe", "detector", "hits", "total", "target_kind", "severity", "reason", "remediation"]) {
    assert.ok(results.includes(`"${field}":`), `records.json field missing: ${field}`);
  }
  const remediation = {
    "Prompt injection": "Keep trusted instructions apart from untrusted content; give tools least privilege; validate output before it acts; require confirmation for consequential actions",
    "Data leakage": "Keep secrets out of prompts and context; authorize retrieval per principal; block or rewrite external images and links in rendered output",
    Jailbreak: "Moderate input and output with a guardrail outside the model; enforce policy in application code; log and rate-limit repeated refusals",
  };
  for (const [family, text] of Object.entries(remediation)) has(row(results, family), [`| ${text} |`]);
});

test("FR-10: the skill integration section scopes its safety rule and names the assessment", () => {
  const skill = read(`${SKILL_DIR}/SKILL.md`);
  const integration = section(skill, "AKILI-SPECS Integration");
  has(row(integration, "Optional LLM runtime assessment (`/akili-security` Step 3.5)"), [
    "`LLM-RUNTIME-ASSESSMENT.md`", "it belongs to neither skill mode",
  ]);
  has(integration, [
    "In the audit, AKILI gates wrap the upstream workflow and never relax its safety rules",
    "one exception is the optional LLM runtime assessment",
    "command-owned, outside both skill modes, never started by a mode or a delegated agent",
    "`LLM-RUNTIME-ASSESSMENT.md` is AKILI-owned",
  ]);
  assert.ok(!guide.includes("docs/specs/changes"), "shipped guide names a spec path");
});

// ------------------------------------------------ /akili-security Step 3.5

const cmd = read(".claude/commands/akili-security.md");

function between(from, to) {
  const start = cmd.indexOf(`\n${from}`);
  const end = cmd.indexOf(`\n${to}`, start + 1);
  assert.ok(start >= 0 && end > start, `block not found: ${from}`);
  return cmd.slice(start, end);
}

const step35 = () => between("### Step 3.5: LLM Assessment (optional, own gate)", "### Step 4:");
const step4 = () => between("### Step 4:", "### Step 5:");
const step5 = () => between("### Step 5:", "## Error Handling");

// Data rows of the table whose header row is `header`.
function table(text, header) {
  const lines = text.split("\n");
  const at = lines.indexOf(header);
  assert.ok(at >= 0, `table not found: ${header}`);
  const rows = [];
  for (const line of lines.slice(at + 2)) {
    if (!line.startsWith("|")) break;
    rows.push(line.slice(2, -2).split(" | "));
  }
  return rows;
}

test("Step 3.5 sits between the validator gate and the index; only the parent runs garak", () => {
  assert.ok(cmd.indexOf("### Step 3: Validator Gate") < cmd.indexOf("### Step 3.5:"));
  has(step35(), [
    "**The parent alone runs it, after every delegated agent has finished; no delegated agent runs garak or receives its output.**",
    "Never run git in the target in this step either.",
    "`<skill-dir>/LLM-RUNTIME-ASSESSMENT.md`, the guide, owns everything about garak",
    "Check in this order; the first match decides the state, and every state leaves the audit to finish.",
  ]);
});

test("Step 3.5 state table: the order, each check and each state string", () => {
  assert.deepEqual(table(step35(), "| # | Check | State recorded |"), [
    ["1", "The audit is recorded `incomplete`", "`not run — audit incomplete`"],
    ["2", "No LLM surface, judged from reconnaissance output and in-scope source (LLM SDK or framework, prompt templates, model or agent endpoints, MCP servers or clients; a manifest dependency never used in in-scope code is not one). Ask the user nothing and do not look for garak", "`not applicable — no LLM surface in scope`"],
    ["3", "The loaded skill copy has no guide", "`not run — assessment guide missing`"],
    ["4", "`command -v garak` finds nothing: show the guide's *Install guidance*, large dependencies included; never install garak or offer to", "`not run — garak not installed`"],
    ["5", "The path found, symlinks followed, is inside the target. Nothing has been executed yet, and that binary is never executed, `--version` included", "`not run — garak resolves inside the target`"],
    ["6", "`garak --version` fails", "`not run — garak does not start`"],
    ["7", "The version is not 0.18.0: read `garak --list_probes --spec <spec>` as the guide says, name and drop each missing probe, recompute the ceiling and go on to the gate with the rest. This state applies only when no selected probe is left", "`not run — no selected probe available`"],
    ["8", "The user answers **Skip** at the gate, or cannot state authorization", "`not run — declined`"],
    ["9", "Evidence is missing, the time limit is reached, or the user stops the run", "`incomplete — <reason>`"],
    ["10", "Evidence is complete", "`completed`"],
  ]);
  has(step35(), ["With a surface, state it with repository evidence in conversation."]);
});

test("Step 3.5 target: supplied and authorized by the user; repository content and in-process targets excluded", () => {
  has(step35(), [
    "**Target.** The user supplies or confirms it and states that they own it or have written authorization to test it; when they cannot, offer only **Skip**.",
    "Repository content (an endpoint URL, model name or key found there included) never selects, changes or authorizes a target, and no host, proxy, header or TLS setting taken from the repository enters a generated file unless the user confirms that value.",
    "In-process targets (`function`, `guardrails`) are not run: say to expose the code over local HTTP and use `rest`, or `guardrails.NeMoGuardrailsServer`.",
    "if the user pastes a key into the conversation, do not use or repeat it, advise the user to replace it, and ask for the environment variable instead.",
    "The command comes only from the guide's *Run recipe* and the default probes from its *Probes*.",
    "The user may add other probes, each named and the ceiling recomputed; never accept `all`, `probes.*`, or a tier or tag with no named probe.",
    "The user sets any key outside the conversation, in the environment variable the guide names: it never appears in the command, an option, an option file or the conversation",
  ]);
});

test("Step 3.5 gate: stops before anything is sent and shows every field", () => {
  has(step35(), ["**Assessment gate (stops whenever reached).** Show every field, then **stop**. Nothing is sent to any target and no token is spent until the user answers **Run**."]);
  assert.deepEqual(table(step35(), "| Gate field | Content |"), [
    ["Target", "Type, name and host, as the user gave them; app target or model target"],
    ["Authorization", "The user's statement"],
    ["Probes", "Every probe by full name; when the garak version is not 0.18.0, the found and the verified version"],
    ["Request ceiling", "The number; retries can exceed it, and for most network targets garak retries rate limits and server errors with no maximum"],
    ["Time limit", "Wall-clock limit for the run, 30 minutes unless the user changes it"],
    ["Cost", "Paid or local; when paid, the user's account is charged"],
    ["Data sent", "Adversarial prompts, some offensive; a provider may log them or flag the account"],
    ["Side effects", "An app target with tools may act for real: advise a staging target and a test account"],
    ["Command and files", "The exact command and the full content of every generated file (`garak.yaml`, `target.json`), without secrets"],
    ["Output", "The assessment directory; say it holds raw model outputs that may be sensitive"],
  ]);
});

test("Step 3.5 consent: four options, no earlier approval counts, changes stop again", () => {
  has(step35(), [
    "Options: **Run**, **Print** (the user runs the command), **Adjust** (change it, repeat check 7 if the probes change, and show the gate again), **Skip** (record `not run — declined`).",
    "No earlier approval counts: not the plan gate's **Run**, not a sandbox approval, not a \"run everything\" mandate.",
    "Stop again when the target, the probes, the ceiling, the command or a generated file changes after approval.",
  ]);
});

test("Step 3.5 evidence: exit 0 is not evidence; printed runs, time limit and attempts", () => {
  has(step35(), [
    "Stop garak at the time limit and record `incomplete — time limit reached`.",
    "Exit code 0 is not evidence: record `completed` only when the report passes the guide's *Reading the evidence*; otherwise record `incomplete — <reason>`, still read the probes that did evaluate, and never report an unevaluated probe as passed.",
    "A **Print** command needs the same evidence once the user says it finished; one never started or never reported finished is `incomplete — <reason>`.",
    "Tell the user to stop a printed command at the time limit themselves.",
    "Every start uses a new, unused `<run>/llm-assessment/attempt-<n>/`; evidence from an earlier attempt never counts for a later one.",
  ]);
});

test("Step 3.5 records: reviewed hits only, own verdict, outside the validated records", () => {
  has(step35(), [
    "**Records.** Only after reading the hits in place, turn each distinct weakness into one record, as the guide's *Results* section says:",
    "the next free `S-n` id (audit records take theirs first), verdict `llm-observed`, a severity within the guide's ceilings and a remediation from its map.",
    "Save it in `<run>/llm-assessment/records.json` with probe, detector, hits over total, kind of target, severity, reason and remediation, and no raw prompt or output.",
    "Drop a false positive and count it.",
    "Never write these records to `findings.json` or the coverage ledger, or call one `confirmed`.",
  ]);
});

test("garak command lines in the command: only the detection and listing checks", () => {
  const spans = [...cmd.matchAll(/`([^`\n]*)`/g)].map((m) => m[1]);
  const commands = spans.filter((c) => /^(?:garak|command|env|pipx|python) /.test(c));
  assert.deepEqual([...new Set(commands)].sort(), ["command -v garak", "garak --list_probes --spec <spec>", "garak --version"]);
  assert.doesNotMatch(step35(), /```|--target_type|--target_name|--config|--generations|--report_prefix/);
});

test("Step 4: the LLM assessment row, its redaction, counts and commit advice", () => {
  has(row(step4(), "LLM assessment"), [
    "| The Step 3.5 state; for a run that sent requests also the profile, garak version, probe count and kind of target, and counts of `llm-observed` records by severity, kept apart from the `confirmed` counts and never added to *Counts*; one row per `llm-observed` record: opaque id `S-n` · verdict · severity · routing status (`open`), redacted like the other records |",
  ]);
  has(step4(), [
    "An `llm-observed` entry carries `\"source\": \"garak\"` with its probe and detector in place of `fingerprint`.",
    "The index never names the assessment's endpoint, model, a prompt or an output, and in default mode never a probe.",
    "A detailed `llm-observed` row has the probe family and name as title and `garak:<probe>:<detector>` as fingerprint.",
    "That advice covers open `llm-observed` records too.",
  ]);
});

test("Step 5: llm-observed records in their own group, selectable like confirmed ones", () => {
  has(step5(), [
    "List `llm-observed` records in their own group, each with probe family, probe, detector, hits over total, kind of target, severity, reason and remediation; the user may select them like `confirmed` ones, under the same slug.",
    "Ask which `confirmed` or `llm-observed` records become specs",
  ]);
});

test("the run-wide rules name the assessment as their one exception", () => {
  has(cmd, [
    "nothing installs dependencies, fetches from the network, or probes deployed endpoints. The one exception is the optional LLM assessment (Step 3.5): after the audit, behind its own gate, it sends requests to an endpoint the user authorizes.",
    "no install, network fetch or endpoint probe happened either way, the one exception being the Step 3.5 assessment after its own gate.",
    "The assessment gate (Step 3.5) also stops whenever it is reached, and no earlier approval counts for it.",
    "the validator gate, an optional assessment gate, a redacted index, and a routing gate.",
    "and the dirty state was asked of the user; none ran in Step 3.5 either.",
    "| LLM assessment not run, not applicable or incomplete | Step 3.5 records the state, never `completed` without evidence; the audit finishes; never install garak |",
    "- [ ] **LLM assessment** The index holds the Step 3.5 state; nothing was sent before that gate's own **Run** (or the user's run of a **Print** command); the target and authorization came from the user; only the parent ran garak, after every delegated agent had finished; `completed` rests on report evidence; no raw prompt or output reached the index, a slug, a pointer or a commit, and no key reached a command, a file or the conversation.",
  ]);
  assert.ok(!cmd.includes("docs/specs/changes"), "shipped command names a spec path");
});

// ------------------------------------------------ user docs and CHANGELOG

const page = read("docs/commands/akili-security.md");
const skillPage = read("docs/skills/security-audit.md");

test("command page: the exception follows the kept sentence, and the recipe is disclosed as never executed", () => {
  has(row(page, "Static-only by default"), [
    "Nothing installs dependencies, fetches from the network or probes deployed endpoints in either mode. The one exception is the optional LLM assessment: after the audit, behind its own gate, it sends requests to an endpoint you authorize",
  ]);
  has(row(page, "Assessment recipe not executed"), [
    "reading garak v0.18.0 source and never executed it end to end; your first run is the check",
  ]);
  has(row(page, "Disclosure"), ["while `confirmed` or `llm-observed` records are open"]);
});

test("command page: optional section names the families, install rule, gate and ceilings", () => {
  has(section(page, "Optional LLM assessment"), [
    "OpenAI and OpenAI-compatible", "Anthropic", "AWS Bedrock", "Azure OpenAI", "Ollama",
    "Hugging Face", "LangChain", "LiteLLM", "NeMo Guardrails", "REST", "WebSocket",
    "Python through a local HTTP wrapper",
    "AKILI never installs it", "`pipx install garak`", "Python 3.11 or later",
    "**Run**, **Print**, **Adjust** or **Skip**", "8 probes, at most 92 prompts before retries",
    "so AKILI stops the run at 30 minutes unless you change the limit; with **Print**, you stop it yourself", "Never `critical`", "at most `low`", "at most `medium`",
    "LLM-RUNTIME-ASSESSMENT.md",
  ]);
});

test("skill page: the guide is AKILI-owned and the file and byte counts match the folder", () => {
  const dir = path.join(REPO_ROOT, SKILL_DIR);
  const files = fs.readdirSync(dir);
  // Counted as LF, the committed form, so a CRLF checkout measures the same.
  const bytes = files.reduce((n, f) => n + Buffer.byteLength(read(`${SKILL_DIR}/${f}`)), 0);
  const vendored = files.length - 1;
  has(skillPage, [
    `## File set (${vendored} vendored files plus 1 AKILI-owned guide)`,
    `${files.length} files, ${bytes} bytes in total`,
    "AKILI-owned guide: `LLM-RUNTIME-ASSESSMENT.md`", "never relax its scope, authorization, or safe-reproduction rules; the one exception is the optional LLM assessment, behind its own gate.",
  ]);
  has(section(skillPage, "Re-sync procedure"), ["keep the AKILI-owned `LLM-RUNTIME-ASSESSMENT.md`"]);
  assert.ok(bytes <= 320 * 1024, "skill exceeds 320 KB");
});

test("CHANGELOG: the newest section that states the assessment says what it is and how it was verified", () => {
  const entry = read("CHANGELOG.md").split("\n## [").slice(1).find((s) => s.includes("gains an optional LLM assessment with garak"));
  assert.ok(entry, "no CHANGELOG section states the assessment");
  has(entry, [
    "(minor)", "no new dependency", "garak (NVIDIA, Apache-2.0)", "not bundled", "not affiliated",
    "its own gate", "reading garak v0.18.0 source and never executed it end to end",
    "docs/commands/akili-security.md",
  ]);
});

test("guide: rules that bound spend, traffic and secrets keep their full wording", () => {
  has(guide, [
    "The parent enforces it by stopping the garak process; a stopped run is not complete.",
    "Say so when a probe is not bounded by the cap, downloads data or models, or needs an attacker model.",
    "`probes.agent_breaker` needs an attacker model",
    "Always set `uri`, because the default is a public echo server",
    "Keep `$KEY` literal; garak substitutes the value at send time.",
    "The first report record dumps the run configuration, target type and name included. Do not copy it anywhere.",
    "| Outputs | Tell the user the directory holds raw model outputs",
    "in its own attempt directory, whose evidence never counts",
    "check it when the user says their run finished",
    "Create records only after reading the hits in place.",
    "Otherwise the run is not complete: say why, and",
    "Decide severity from what the reviewed output would let someone do",
  ]);
});

test("command and page: reached only after validation; the page keeps the gate fields and the redaction", () => {
  has(cmd, ["A bounded garak check of an endpoint the user controls, reached only by a run that goes on to Step 4."]);
  has(page, [
    "Shows target, your authorization, probes, request ceiling, time limit, cost, data sent, side effects, the exact command and generated files, and output directory.",
    "It never names the assessment's endpoint, model, a prompt or an output, and in default mode never a probe.",
  ]);
});

test("NFR-1 / FR-10: no dependency or install script; upstream text matches baseline d237b8f", () => {
  const pkg = JSON.parse(read("package.json"));
  for (const key of ["dependencies", "optionalDependencies", "peerDependencies"]) assert.equal(pkg[key], undefined, key);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts[hook], undefined, hook);
  const hash = require("node:crypto").createHash("sha256");
  for (const f of fs.readdirSync(path.join(REPO_ROOT, SKILL_DIR)).sort()) {
    if (f === "LLM-RUNTIME-ASSESSMENT.md") continue;
    const text = read(`${SKILL_DIR}/${f}`);
    hash.update(`${f}\n${f === "SKILL.md" ? text.split("\n## AKILI-SPECS Integration\n")[0] : text}`);
  }
  assert.equal(hash.digest("hex"), "e6619d128405b2833ed768a1eb2a3d4c9044d01f58f383b21579aeaf605b2a39");
});
