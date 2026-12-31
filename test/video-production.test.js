"use strict";

// @akili-spec changes/video-deliverable-track — static contract tests for the
// packaged bridge skill `video-production` and the command / governance text
// that routes `Deliverable: video` to it. Each test names the requirement it
// proves (requirements.md FR-4, FR-5, FR-6, FR-8, FR-9, FR-10, §7 NFR-1..4;
// design.md §9, DD-8, DD-10, DD-12, §11 P-5, P-22).
//
// These are text contracts: the shipped artifacts ARE prose an agent follows,
// so each test asserts the rule is stated where the agent reads it (the right
// row / line / section), not merely that a word occurs somewhere.
//
// Falsifier hook: VIDEO_PRODUCTION_TEST_ROOT points the text tests at a
// scratch copy of the repo files so a mutation can be run without touching
// the working tree. Unset, the tests read this checkout.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const REPO_ROOT = path.join(__dirname, "..");
const ROOT = process.env.VIDEO_PRODUCTION_TEST_ROOT || REPO_ROOT;
const SKILL_DIR = path.join(ROOT, ".claude", "skills", "video-production");
const SKILL_MD = path.join(SKILL_DIR, "SKILL.md");
const RENDER_EVIDENCE = path.join(SKILL_DIR, "references", "render-evidence.md");
const GOVERNANCE = path.join(ROOT, "docs", "skills", "governance.md");
const COMMANDS = path.join(ROOT, ".claude", "commands");
const AKILI_BIN = path.join(REPO_ROOT, "bin", "akili.js");

function read(file) {
  return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

// Minimal YAML frontmatter reader: top-level keys and one level of
// two-space-indented `metadata:` children. Values keep surrounding quotes off.
function frontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, "expected a YAML frontmatter block");
  const top = {};
  const nested = {};
  let parent = null;
  for (const line of match[1].split("\n")) {
    const child = line.match(/^ {2}([A-Za-z0-9_-]+):\s*(.*)$/);
    const root = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    const clean = (v) => v.replace(/^"(.*)"$/, "$1");
    if (root) {
      parent = root[1];
      top[parent] = clean(root[2]);
    } else if (child && parent) {
      nested[parent] = nested[parent] || {};
      nested[parent][child[1]] = clean(child[2]);
    }
  }
  return { top, nested, lineCount: match[0].split("\n").length - 1 };
}

// Lines from a `## Heading` up to (not including) the next heading of the
// same or higher level.
function section(text, heading) {
  const lines = text.split("\n");
  const level = heading.match(/^#+/)[0].length;
  const start = lines.findIndex((l) => l.trim() === heading);
  assert.ok(start >= 0, `expected heading "${heading}"`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const h = lines[i].match(/^(#+)\s/);
    if (h && h[1].length <= level) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end).join("\n");
}

// A numbered list item ("N. **…") through the line before the next numbered
// item or the next blank line that is followed by a non-indented line.
function numberedRule(text, n) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l.startsWith(`${n}. **`));
  assert.ok(start >= 0, `expected numbered rule ${n}`);
  const out = [lines[start]];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^\d+\. \*\*/.test(lines[i]) || lines[i].trim() === "") break;
    out.push(lines[i]);
  }
  return out.join(" ").replace(/\s+/g, " ");
}

function countOf(text, needle) {
  return text.split(needle).length - 1;
}

const skillText = () => read(SKILL_MD);
const skillLines = () => skillText().split("\n");

// ---------------------------------------------------------------------------

test("FR-8: frontmatter is the original-authorship variant (name, MIT, author, conditional, inspired-by credits HyperFrames/HeyGen/Apache-2.0; no source/adapted-by)", () => {
  const { top, nested } = frontmatter(skillText());
  assert.equal(top.name, "video-production");
  assert.doesNotMatch(top.name, /^hyperframes-/, "FR-8 BUT: must NOT be named hyperframes-*");
  assert.equal(top.license, "MIT");
  const meta = nested.metadata || {};
  assert.equal(meta.author, "Juan Carlos Cadavid — jcadavid.com");
  assert.equal(meta.binding, "conditional");
  assert.ok(meta["inspired-by"], "expected metadata.inspired-by");
  for (const credit of ["HyperFrames", "HeyGen", "Apache-2.0"]) {
    assert.ok(meta["inspired-by"].includes(credit), `inspired-by must credit ${credit}`);
  }
  for (const key of ["source", "adapted-by"]) {
    assert.ok(!(key in meta) && !(key in top), `original-authorship skill must not carry ${key}`);
  }
});

test("FR-8 BUT / FR-4 Placement: 'HeyGen' appears in SKILL.md only on the inspired-by line, install-route lines, and the Attribution section, and in no other skill file (never presented as a HeyGen product)", () => {
  const text = skillText();
  const lines = text.split("\n");
  const attrStart = lines.findIndex((l) => l.trim() === "## Attribution");
  assert.ok(attrStart >= 0, "expected an Attribution section");
  const offenders = [];
  for (const file of listFiles(SKILL_DIR)) {
    const rel = path.relative(SKILL_DIR, file);
    read(file).split("\n").forEach((line, i) => {
      if (!/heygen/i.test(line)) return;
      if (file === SKILL_MD) {
        const inspired = /^\s+inspired-by:/.test(line);
        const installRoute = /npx skills add heygen-com\//.test(line);
        const attribution = i > attrStart;
        if (inspired || installRoute || attribution) return;
      }
      offenders.push(`${rel}:${i + 1}: ${line}`);
    });
  }
  assert.deepEqual(offenders, [], "HeyGen named outside the allowed sites");
  assert.match(section(text, "## Attribution"), /not a HeyGen product/);
});

test("NFR-4: bridge skill is exactly 8 files and at most 40,000 bytes", () => {
  const files = listFiles(SKILL_DIR);
  assert.equal(files.length, 8, `expected exactly 8 files, got ${files.map((f) => path.relative(SKILL_DIR, f)).join(", ")}`);
  const bytes = files.reduce((sum, f) => sum + fs.statSync(f).size, 0);
  assert.ok(bytes <= 40000, `expected ≤ 40000 bytes, got ${bytes}`);
});

test("NFR-2 / DD-8: every instructed `npx hyperframes` subcommand is in the verified set; outward actions are only named on the consent-rule line", () => {
  const allowed = new Set(["check", "snapshot", "render", "preview", "skills update", "skills check", "doctor", "--version", "telemetry disable"]);
  const outwardPhrases = ["auth login", "media-use generate", "usage events", "reverse workflow", "hosted transcription"];
  const outward = new RegExp(`\\b(feedback|publish|cloud|lambda|cloudrun)\\b|--file-issue|${outwardPhrases.join("|")}`, "i");
  const seen = new Set();
  const misplaced = [];
  for (const file of listFiles(SKILL_DIR)) {
    const rel = path.relative(SKILL_DIR, file);
    read(file).split("\n").forEach((line, i) => {
      for (const m of line.matchAll(/npx hyperframes ([a-z-]+)(?: ([a-z-]+))?/g)) {
        const sub = m[1] === "skills" || m[1] === "telemetry" ? `${m[1]} ${m[2]}` : m[1];
        seen.add(sub);
        assert.ok(allowed.has(sub), `${rel}:${i + 1} instructs unverified subcommand "npx hyperframes ${sub}"`);
      }
      assert.doesNotMatch(
        line,
        /npx hyperframes (feedback|publish|cloud|lambda|cloudrun)\b|npx hyperframes [^`|]*--file-issue/,
        `${rel}:${i + 1} instructs an outward action`
      );
      for (const phrase of outwardPhrases) {
        assert.doesNotMatch(line, new RegExp(`npx [^\`|]*${phrase}`, "i"), `${rel}:${i + 1} instructs outward phrase "${phrase}" as a command`);
      }
      if (outward.test(line) && !/\*\*Consent rule\.\*\*/.test(line)) misplaced.push(`${rel}:${i + 1}: ${line}`);
    });
  }
  assert.deepEqual(misplaced, [], "outward actions named outside the consent rule");
  const consentLine = section(skillText(), "## Privacy and outward actions").split("\n").find((l) => /\*\*Consent rule\.\*\*/.test(l));
  assert.ok(consentLine, "expected the consent rule line");
  for (const phrase of outwardPhrases) assert.ok(consentLine.toLowerCase().includes(phrase), `consent rule line must name "${phrase}"`);
  for (const sub of ["check", "snapshot", "render"]) assert.ok(seen.has(sub), `expected the skill to instruct ${sub}`);
});

test("FR-5: telemetry off by default and every outward action needs consent each time", () => {
  const privacy = section(skillText(), "## Privacy and outward actions");
  assert.match(privacy, /Prefix every HyperFrames command with `HYPERFRAMES_NO_TELEMETRY=1` unless the user has opted in/);
  const consent = privacy.split("\n").find((l) => /\*\*Consent rule\.\*\*/.test(l));
  assert.ok(consent, "expected the consent rule line");
  for (const name of ["`feedback`", "`--file-issue`", "`publish`", "`cloud`", "`lambda`", "`cloudrun`"]) {
    assert.ok(consent.includes(name), `consent rule must name ${name}`);
  }
  assert.match(consent, /explicit consent \*\*each time\*\*/);
  assert.match(consent, /earlier consent does not carry over/);
  assert.match(consent, /post-render report; under AKILI that suggestion is \*\*off\*\*/, "FR-5 scenario: post-render feedback report is NOT sent");
});

test("FR-4: availability gate accepts standalone and plugin-namespaced router; missing router stops without improvising or installing", () => {
  const gate = section(skillText(), "## Step 0 — Availability gate (before any video work)");
  assert.match(gate, /`hyperframes` \(standalone install\)/);
  assert.match(gate, /plugin-namespaced router such as `\/hyperframes:hyperframes`/);
  const missing = gate.split("\n").find((l) => l.startsWith("| Router missing"));
  assert.ok(missing, "expected a Router missing row");
  assert.match(missing, /\*\*STOP\.\*\*/);
  assert.match(missing, /do not hand-write a video pipeline/i);
  assert.match(missing, /do not copy HyperFrames text into the repo/);
  assert.match(missing, /do not install anything without the user's consent/);
});

test("FR-4 / DD-10 (P-24): agent install route is project-scoped (no -g); `skills update` is labelled global and consent-gated", () => {
  const lines = skillLines();
  const route = lines.find((l) => l.includes("npx skills add heygen-com/hyperframes --yes"));
  assert.ok(route, "expected the non-interactive core-set route");
  const cmd = route.match(/`(npx skills add heygen-com\/hyperframes --yes[^`]*)`/)[1];
  assert.doesNotMatch(cmd, /(^|\s)(-g|--global)(\s|$)/, "project-scoped route must not carry -g/--global");
  assert.match(cmd, /--skill hyperframes /);
  assert.match(route, /project-scoped/);
  const update = lines.find((l) => l.includes("`npx hyperframes skills update`") && l.startsWith("| Global install"));
  assert.ok(update, "expected the Global install row naming skills update");
  assert.match(update, /\*\*globally\*\*/);
  assert.match(update, /explicit consent/);
});

test("FR-4 (A3, first render): consent row warns of the browser download, home caches and network before any render", () => {
  const row = skillLines().find((l) => l.startsWith("| First render on a machine"));
  assert.ok(row, "expected the First render render-rule row");
  assert.match(row, /Before the first render, draft or delivery/);
  assert.match(row, /headless browser(?: \([^)]*\))? into `~\/\.cache\/hyperframes`/);
  assert.match(row, /204 MB[^;|]*macOS arm64[^;|]*2026-10/, "FR-2: the observed figure, with platform and date");
  assert.match(row, /283 MB[^;|]*0\.10\.52[^;|]*Linux/, "FR-2: the reported figure, with version and platform");
  assert.match(row, /UNVERIFIED — confirm at source before relying on it/, "FR-2: the figures carry the UNVERIFIED marker");
  assert.doesNotMatch(row, /~\s*\d+ MB|\b200 MB/, "FR-2 BUT: must NOT present a download size as fixed or current");
  assert.match(row, /`~\/\.hyperframes`/);
  assert.match(row, /needs network/);
  assert.match(row, /render only after the user consents/);
  assert.match(row, /runtime caches, not a skill install/);
});

test("FR-4 (A3, freshness scope): `skills check` is stated as global-only and never certifies a project install", () => {
  const row = skillLines().find((l) => l.startsWith("| `npx hyperframes skills check`"));
  assert.ok(row, "expected the skills check command row");
  assert.match(row, /Reads only the user's global skills directory/);
  assert.match(row, /never certifies a project install/);
  assert.match(row, /`skills-lock\.json`/);
});

test("NFR-4 / FR-3: one row per host with its `--agent` id and project-scoped directory", () => {
  const hosts = section(skillText(), "## Step 0 — Availability gate (before any video work)")
    .split("\n")
    .filter((l) => /^\| (Claude Code|OpenCode|Codex|Cursor|Antigravity) \|/.test(l))
    .map((l) => l.split("|").map((c) => c.trim()).filter(Boolean));
  const expected = [
    ["Claude Code", "`claude-code`", "`.claude/skills`"],
    ["OpenCode", "`opencode`", "`.agents/skills`"],
    ["Codex", "`codex`", "`.agents/skills`"],
    ["Cursor", "`cursor`", "`.agents/skills`"],
    ["Antigravity", "`antigravity`", "`.agents/skills`"],
  ];
  assert.deepEqual(hosts, expected, "host table: one row per host, columns Host / --agent id / Directory");
});

test("FR-6 / DD-12: duration compared with BOTH target ± tolerance (default ± 0.1 s) and root data-duration; check exit 0 never offsets it", () => {
  const dur = section(read(RENDER_EVIDENCE), "## Duration comparison");
  assert.match(dur, /Compare `format\.duration` from `ffprobe` with \*\*both\*\*/);
  const rows = dur.split("\n").filter((l) => l.startsWith("| ") && !/^\| (Compared with|---)/.test(l));
  assert.equal(rows.length, 2, "expected exactly two comparison rows");
  assert.ok(rows.some((r) => /target duration, within its stated tolerance \(default \*\*± 0\.1 s\*\* when none is stated\)/.test(r)), "target ± tolerance row with default ± 0.1 s");
  assert.ok(rows.some((r) => /root `data-duration`/.test(r)), "root data-duration row");
  assert.match(dur, /Report FAIL citing both values and the tolerance if either comparison fails/);
  assert.match(dur, /A zero exit from `check` never offsets a duration failure/, "FR-6 BUT: must NOT pass because check exited 0");
});

test("NFR-1 / P-22: `Deliverable: video` gates the specify, test and validate blocks (settled enumeration as lower bounds)", () => {
  const expected = { "akili-specify.md": 5, "akili-test.md": 3, "akili-validate.md": 4 };
  for (const [file, min] of Object.entries(expected)) {
    let text = read(path.join(COMMANDS, file));
    // The video steps of /akili-specify live in the Reference its Video Mode points at.
    if (file === "akili-specify.md") assert.ok(countOf(text, "Deliverable: video") >= 4, "akili-specify.md itself names the gate at least 4 times");
    if (file === "akili-specify.md") text += section(read(path.join(ROOT, ".claude", "skills", "software-architect", "references", "specify-modes.md")), "## Video Mode");
    const n = countOf(text, "Deliverable: video");
    assert.ok(n >= min, `${file}: expected ≥ ${min} "Deliverable: video", got ${n}`);
  }
});

test("NFR-1 / FR-1 Default: specify Video Mode states an absent Deliverable row means software", () => {
  const block = section(read(path.join(COMMANDS, "akili-specify.md")), "### Video Mode");
  assert.match(block, /When the proposal's Document Control says `Deliverable: video`/);
  assert.match(block, /An absent `Deliverable` row means `software`: Video Mode does not apply and nothing below changes/);
});

test("FR-9 (amended): governance rule 4 uses load-direct and exempts illustrative / Skill Map-builder mentions", () => {
  const rule4 = numberedRule(read(GOVERNANCE), 4);
  assert.match(rule4, /load-direct/);
  assert.match(rule4, /only when \(a\) the spec records a `Deliverable` selector/);
  assert.match(rule4, /\(b\) that skill's own availability gate runs first/);
  assert.match(rule4, /Illustrative and Skill Map-builder mentions/);
  assert.match(rule4, /direct no load and are not restricted/);
});

test("FR-9 (amended): governance rule 2 no longer states the unconditional 'every command must still work without it'", () => {
  const rule2 = numberedRule(read(GOVERNANCE), 2);
  assert.doesNotMatch(rule2, /every command must still work without it/i);
  assert.match(rule2, /every command still runs without it/);
  assert.match(rule2, /a spec whose `Deliverable` selects an environment-provided skill stops at that skill's availability gate/);
});

test("FR-10 / P-5: `install --tool all --dry-run` lists video-production for every tool target and writes nothing", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "akili-video-"));
  try {
    const result = spawnSync(process.execPath, [AKILI_BIN, "install", "--tool", "all", "--dry-run"], {
      encoding: "utf8",
      env: {
        ...process.env,
        HOME: home,
        USERPROFILE: home,
        CODEX_HOME: path.join(home, ".codex"),
        CURSOR_CONFIG_DIR: path.join(home, ".cursor"),
        GROK_HOME: path.join(home, ".grok"),
        NO_COLOR: "1",
      },
    });
    assert.equal(result.status, 0, `dry-run failed:\n${result.stderr}`);
    const out = result.stdout.replace(/\x1b\[[0-9;]*m/g, "");
    const blocks = out.split(/\n(?=(?:CLAUDE|OPENCODE|ANTIGRAVITY|CODEX|CURSOR|GROK) target:)/).slice(1);
    const tools = blocks.map((b) => b.match(/^(\w+) target:/)[1]);
    assert.deepEqual(tools, ["CLAUDE", "OPENCODE", "ANTIGRAVITY", "CODEX", "CURSOR", "GROK"]);
    for (const block of blocks) {
      const tool = block.match(/^(\w+)/)[1];
      assert.match(block, /would install \S+[\\/]skills[\\/]video-production\b/, `${tool} dry-run does not list video-production`);
    }
    assert.match(out, /dry-run: no files were written/);
    assert.deepEqual(fs.readdirSync(home), [], "dry-run must write nothing into HOME");
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// @akili-spec changes/video-production-hardening — pins for the hardened skill
// text (FR-1..FR-5, FR-10, FR-14). Each test locates a row / line / section
// first, then asserts inside it.

const rowStarting = (text, prefix) => text.split("\n").find((l) => l.startsWith(prefix));
const cells = (row) => row.split("|").slice(1, -1).map((c) => c.trim());
// Numbered item "N. " through the line before the next item or blank line.
function numberedItem(text, n) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l.startsWith(`${n}. `));
  assert.ok(start >= 0, `expected numbered item ${n}`);
  const out = [lines[start]];
  for (let i = start + 1; i < lines.length && lines[i].trim() !== "" && !/^\d+\. /.test(lines[i]); i++) out.push(lines[i]);
  return out.join(" ").replace(/\s+/g, " ");
}
const privacyRule = (n) => numberedItem(section(skillText(), "## Privacy and outward actions"), n);
const evidenceFiles = () => section(read(RENDER_EVIDENCE), "## Evidence files");
const skillFiles = () => listFiles(SKILL_DIR).map((f) => [path.relative(SKILL_DIR, f), read(f)]);
// Every line of the skill dir that instructs `npx hyperframes <sub>`.
const commandLines = (sub) => {
  const out = [];
  for (const [rel, text] of skillFiles()) {
    text.split("\n").forEach((line, i) => {
      if (new RegExp(`npx hyperframes ${sub}\\b`).test(line)) out.push({ rel, n: i + 1, line });
    });
  }
  return out;
};

test("FR-1 Default snapshot: every instructed `snapshot` line passes `--describe false`; the rule states it and why", () => {
  const lines = commandLines("snapshot");
  assert.ok(lines.length >= 3, `expected snapshot rows in SKILL.md and render-evidence.md, got ${lines.length}`);
  for (const { rel, n, line } of lines) {
    assert.match(line, /--describe false/, `${rel}:${n} snapshot line lacks --describe false`);
  }
  const consent = privacyRule(2);
  assert.match(consent, /Every `snapshot` passes `--describe false` unless the user consents to describe for that use/);
  assert.match(consent, /`snapshot --describe` \(reported in #6138 to send frames to a third-party model when `GEMINI_API_KEY` is set\)/);
});

test("FR-1 Consent per use: describe consent is per snapshot and does not carry over", () => {
  const consent = privacyRule(2);
  assert.match(consent, /Each use needs the user's explicit consent \*\*each time\*\*/);
  assert.match(consent, /consent for one snapshot does not cover the next/);
});

test("FR-2 Output flag: every snapshot and render line passes `--output` under the spec's evidence folder, one folder per snapshot run", () => {
  for (const sub of ["snapshot", "render"]) {
    for (const { rel, n, line } of commandLines(sub)) {
      const out = line.match(/--output (\S+?)[`\s|]/);
      assert.ok(out, `${rel}:${n} ${sub} line has no --output (no default location)`);
      assert.match(out[1], /^<spec>\/evidence\//, `${rel}:${n} --output must sit under <spec>/evidence/`);
    }
  }
  for (const { rel, n, line } of commandLines("snapshot")) {
    assert.match(line.match(/--output (\S+?)[`\s|]/)[1], /\/$/, `${rel}:${n} snapshot output is a folder`);
  }
  const stills = rowStarting(section(skillText(), "## Commands this skill instructs"), "| `npx hyperframes snapshot --at");
  assert.ok(stills, "expected the beat-stills snapshot row");
  assert.match(stills, /--output <spec>\/evidence\/stills\/<task>-<label>\//);
  assert.match(stills, /one output folder per run, because each run clears its folder/);
  assert.match(evidenceFiles(), /written there by the command's own output flag, one subfolder per snapshot run \(each run clears its output folder\)/);
});

test("FR-2 Sanitize: placeholders and both greps appear in Evidence files item 4, before `git add`", () => {
  const item = numberedItem(evidenceFiles(), 4);
  for (const ph of ["`<HOME>`", "`<CACHE>`", "`<TMP>`"]) assert.ok(item.includes(ph), `sanitize rule must name ${ph}`);
  assert.match(item, /Both greps return nothing before `git add`/);
  const block = evidenceFiles().match(/```bash\n([\s\S]*?)```/);
  assert.ok(block, "expected the grep code block in Evidence files");
  const greps = block[1].trim().split("\n");
  assert.deepEqual(greps, [
    'grep -rn "$HOME" <spec>/evidence/',
    'grep -rnE "/(private/)?var/folders/|/tmp/" <spec>/evidence/',
  ]);
  assert.match(privacyRule(3), /Sanitize evidence before `git add` per `references\/render-evidence\.md` \*Evidence files\*/);
});

test("FR-2 Logs `.txt`: captured logs are .txt and need no .gitignore change", () => {
  const item = numberedItem(evidenceFiles(), 2);
  assert.match(item, /Captured logs are `\.txt`, never `\.log`; no `\.gitignore` change is needed/);
});

test("FR-2 Skill refresh: SKIP_SKILLS prefixes exactly check/snapshot/render/preview/init/doctor/--version, never the skills commands; telemetry covers all", () => {
  const rule = privacyRule(1);
  assert.match(rule, /Prefix every HyperFrames command with `HYPERFRAMES_NO_TELEMETRY=1`[^.]*; the `skills` commands are included/);
  const skip = rule.match(/Also prefix ([^:]*) with `HYPERFRAMES_SKIP_SKILLS=1`/);
  assert.ok(skip, "expected the SKIP_SKILLS prefix sentence");
  assert.deepEqual([...skip[1].matchAll(/`([a-z -]+)`/g)].map((m) => m[1]), ["check", "snapshot", "render", "preview", "init", "doctor", "--version"]);
  assert.match(rule, /with `HYPERFRAMES_SKIP_SKILLS=1`: without it `init` checks GitHub and refreshes skills/, "expected the stated reason for SKIP_SKILLS");
  assert.match(rule, /Never put it on `skills update` or bare `skills`: the variable turns them into a silent exit 0/);
  assert.match(rule, /`skills check` carries only the telemetry variable/);
  for (const { rel, n, line } of commandLines("skills")) {
    assert.doesNotMatch(line, /HYPERFRAMES_SKIP_SKILLS=1\s+npx hyperframes skills/, `${rel}:${n} puts SKIP_SKILLS on a skills command`);
  }
});

test("FR-3 Route per host: core-set route is project-scoped with `--agent <id>`; the host table maps each id", () => {
  const gate = section(skillText(), "## Step 0 — Availability gate (before any video work)");
  const route = rowStarting(gate, "| Core set, non-interactive");
  assert.ok(route, "expected the core-set route row");
  assert.match(route, /From the project root, \*\*without `-g`\*\* \(project-scoped\), with `<id>` from the host table/);
  const cmdMatch = route.match(/`(npx skills add [^`]*)`/);
  assert.ok(cmdMatch, "expected the npx skills add command in the route row");
  const cmd = cmdMatch[1];
  assert.match(cmd, /--yes --agent <id> --skill hyperframes --skill hyperframes-cli --skill hyperframes-registry --skill media-use$/);
  assert.doesNotMatch(cmd, /(^|\s)(-g|--global)(\s|$)/, "route must not carry -g/--global");
  const header = rowStarting(gate, "| Host |");
  assert.deepEqual(cells(header), ["Host", "`--agent` id", "Directory"]);
  assert.match(gate, /Project-scoped skill directories by host \(never suggest a global directory, except the consent-gated global route above\)/);
});

test("FR-3 Lock mismatch: Router found row compares skills-lock.json both ways, warns, records, never passes silently", () => {
  const found = rowStarting(section(skillText(), "## Step 0 — Availability gate (before any video work)"), "| Router found");
  assert.ok(found, "expected the Router found row");
  assert.match(found, /If the project has `skills-lock\.json`, list the skills it lists that are not installed under the host's project skill directory, and the installed skills it does not list/);
  assert.match(found, /report both as a warning and record it in `execution\.md`/);
  assert.match(found, /Never pass silently on the router alone when a lock file exists/);
  assert.match(cells(found)[1], /\. Continue$/, "expected the gate to still pass on a found router");
});

test("FR-3 No stale names: every deferral owner is in the core four; captions route to the router", () => {
  const core = new Set(["hyperframes", "hyperframes-cli", "hyperframes-registry", "media-use"]);
  const rows = section(skillText(), "## Deferral table").split("\n").filter((l) => l.startsWith("| ") && !/^\| (Question|---)/.test(l));
  assert.ok(rows.length >= 5, "expected the deferral rows");
  for (const row of rows) {
    const owner = cells(row)[1];
    for (const m of owner.matchAll(/`([^`]+)`/g)) assert.ok(core.has(m[1]), `deferral owner "${m[1]}" is not in the core set`);
  }
  const captions = rows.find((r) => /captions/i.test(cells(r)[0]));
  assert.ok(captions, "expected a row mentioning captions");
  assert.match(cells(captions)[1], /^`hyperframes` \(router\) and its references$/);
  for (const stale of ["hyperframes-core", "hyperframes-animation", "hyperframes-creative", "hyperframes-captions"]) {
    assert.ok(!skillText().includes(stale), `stale skill name ${stale} present`);
  }
});

test("FR-4 Film artifacts: phase map places story.md, SPEC.md, snapshot --review with no second approval", () => {
  const phase = section(skillText(), "## Phase map");
  const story = rowStarting(phase, "| `story.md`");
  assert.ok(story, "expected the story.md row");
  assert.equal(cells(story)[1], "`/akili-propose`", "expected story.md owner");
  assert.match(story, /The Deliverable Outline on the Change track, the Lite proposal's Intent on the Trivial track, the Bug Diagnosis's expected behavior on the Bug track; then `requirements\.md`/, "expected story.md storage");
  assert.match(story, /The storyline pick is that proposal's approval; no second approval/);
  const spec = rowStarting(phase, "| `SPEC.md`");
  assert.ok(spec, "expected the SPEC.md row");
  assert.equal(cells(spec)[1], "`design.md` (beat table and look)", "expected SPEC.md owner");
  assert.match(spec, /stored at the composition root/, "expected SPEC.md storage");
  assert.match(spec, /regenerated, never approved on its own/);
  const review = rowStarting(phase, "| `snapshot --review`");
  assert.ok(review, "expected the snapshot --review row");
  assert.equal(cells(review)[0], "`snapshot --review` and its `REVIEW.md`", "expected REVIEW.md named beside snapshot --review");
  assert.equal(cells(review)[1], "Each execute task's verification", "expected snapshot --review owner");
  assert.match(review, /Run as `snapshot --review --describe false /, "expected --describe false on the review snapshot");
  assert.match(review, /snapshot --review --describe false --output <spec>\/evidence\/review\/<task>\/` with `REVIEW\.md` copied there/, "expected REVIEW.md storage");
  assert.match(review, /it creates no approval of its own/);
  const storyboard = rowStarting(phase, "| Storyboard plan");
  assert.match(storyboard, /The beat table in `design\.md` is the storyboard; its approval is the storyboard approval/, "expected the storyboard rule to hold");
});

test("FR-4 Music bed: criteria row 8 requires a film over about 15 s to state its music bed or n/a", () => {
  const row = rowStarting(read(path.join(SKILL_DIR, "references", "acceptance-criteria.md")), "| 8 |");
  assert.ok(row, "expected criteria row 8");
  assert.match(cells(row)[1], /^Audio$/);
  assert.match(cells(row)[2], /a film over about 15 s states its music bed, or `n\/a — <reason>`/);
});

test("FR-5 Bundled is not local: Fonts row self-hosts every family, cites #6137, rejects a warm-cache check", () => {
  const fonts = rowStarting(section(skillText(), "## Render rules"), "| Fonts |");
  assert.ok(fonts, "expected the Fonts row");
  assert.match(fonts, /Every font family a composition uses is self-hosted: `@font-face` pointing at a local file, "bundled" families included \(#6137 reports they may be fetched from Google Fonts at compile time\)/);
  assert.match(fonts, /cold-font-cache `check` per `references\/render-evidence\.md` item 7; a warm-cache `check` is not evidence/);
  const item7 = rowStarting(read(RENDER_EVIDENCE), "| 7 |");
  assert.match(item7, /"bundled" families are not local \(#6137\)/);
});

test("FR-5 Brand source: criteria row 9 names the font files and their local paths", () => {
  const row = rowStarting(read(path.join(SKILL_DIR, "references", "acceptance-criteria.md")), "| 9 |");
  assert.ok(row, "expected criteria row 9");
  assert.match(cells(row)[1], /^Brand source$/);
  assert.match(cells(row)[2], /names the font files and their local paths/);
});

test("FR-10 Daemon: Quiet tree row treats a running tool daemon as breaking the quiet tree", () => {
  const row = rowStarting(section(skillText(), "## Render rules"), "| Quiet tree |");
  assert.ok(row, "expected the Quiet tree row");
  assert.match(row, /No render, draft or delivery, while a delegated agent is active/);
  assert.match(row, /A running tool daemon also breaks the quiet tree/);
  assert.match(row, /wait for it to exit or stop it, and record which in `execution\.md`/);
});

test("FR-10 One render: Environment row allows one render at a time, a second waits", () => {
  const row = rowStarting(section(skillText(), "## Render rules"), "| Environment |");
  assert.ok(row, "expected the Environment row");
  assert.match(row, /one render at a time: a second render, draft or delivery, waits for the first/);
});

test("FR-14 Motion: defect row gates on stills at transition boundaries then final look; check --at-transitions is not motion", () => {
  const defects = section(read(path.join(SKILL_DIR, "references", "acceptance-criteria.md")), "## Defect class to gate");
  const row = rowStarting(defects, "| Motion:");
  assert.ok(row, "expected the Motion defect row");
  const [klass, gate] = cells(row);
  assert.match(klass, /a transition missing or wrong \(entry, exit, fade\)/);
  assert.match(gate, /^Stills just before and just after each transition boundary, then final look\./);
  assert.doesNotMatch(gate, /^`check`/, "motion must not be gated on check");
  assert.match(gate, /`check --at-transitions` samples overlap and layout at tween boundaries, not motion/);
});

test("NFR-4 / NFR-8: the skill stays 8 files under the cap; this test file reads no active spec folder", () => {
  assert.equal(listFiles(SKILL_DIR).length, 8);
  const self = fs.readFileSync(__filename, "utf8").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  const forbidden = new RegExp(["join\\([^)]*['\"]", "specs['\"]"].join(""));
  assert.doesNotMatch(self, forbidden, "a test joins a path into docs/specs");
});

// ---------------------------------------------------------------------------
// @akili-spec changes/video-production-qa — clause assertions (T2). One test per
// scenario clause (THEN / BUT / AND IT MUST), named `FR-n <scenario>: <clause>`,
// plus design guards (`DD-n`). Each test asserts the OBLIGATION its clause states
// inside the row / section / line that owns it; the reference files may be absent
// at baseline, so they are read through `refText` and the assertion (not an
// ENOENT) is what fails.

const MARKER = "UNVERIFIED — confirm at source before relying on it";
const refText = (name) => {
  const file = path.join(SKILL_DIR, "references", name);
  return fs.existsSync(file) ? read(file) : "";
};
const needRef = (name) => {
  const text = refText(name);
  assert.ok(text.length > 0, `expected references/${name}`);
  return text;
};
const gateText = () => section(skillText(), "## Step 0 — Availability gate (before any video work)");
const consentLine = () => {
  const line = section(skillText(), "## Privacy and outward actions").split("\n").find((l) => /\*\*Consent rule\.\*\*/.test(l));
  assert.ok(line, "expected the consent rule line");
  return line;
};
const norm = (s) => s.replace(/\s+/g, " ");
// A heading found by pattern (any level); content up to the next heading of the same or higher level.
function sectionLike(text, re) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => /^#+\s/.test(l) && re.test(l));
  assert.ok(start >= 0, `expected a heading matching ${re}`);
  const level = lines[start].match(/^#+/)[0].length;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const h = lines[i].match(/^(#+)\s/);
    if (h && h[1].length <= level) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end).join("\n");
}
// Table body rows as cell arrays (header and separator dropped).
function tableRows(text) {
  const rows = text.split("\n").filter((l) => l.startsWith("|"));
  return rows.slice(1).filter((r) => !/^\|[\s:|-]+\|?$/.test(r)).map(cells);
}
// "- " bullets with their continuation lines, each joined into one string.
function bullets(text) {
  const out = [];
  for (const line of text.split("\n")) {
    if (/^- /.test(line)) out.push(line);
    else if (out.length && /^\s+\S/.test(line)) out[out.length - 1] += " " + line.trim();
  }
  return out;
}
const linesMatching = (text, re) => text.split("\n").filter((l) => re.test(l));
const allSkillLines = () => {
  const out = [];
  for (const [rel, text] of skillFiles()) text.split("\n").forEach((line, i) => out.push({ rel, n: i + 1, line }));
  return out;
};
// The numbered rule of the skill's own Privacy section.
const privacyItem = (n) => numberedItem(section(skillText(), "## Privacy and outward actions"), n);

// ---- FR-1 -----------------------------------------------------------------

test("FR-1 Local CLI route: THEN one route installs HyperFrames locally at an exact pin and runs `doctor` with telemetry off", () => {
  const row = gateText().split("\n").find((l) => /npm install/.test(l) && /hyperframes@/.test(l));
  assert.ok(row, "expected a gate route that runs npm install hyperframes@<version>");
  assert.match(row, /video folder/i, "the install goes into the video folder");
  assert.match(row, /--save-exact|\s-E\s/, "the install must pin an exact version");
  assert.match(row, /package-lock\.json/, "the lock file is kept under version control when the repository allows it");
  assert.match(row, /npx hyperframes doctor/);
  assert.match(row, /HYPERFRAMES_NO_TELEMETRY=1/, "doctor runs with telemetry off");
});

test("FR-1 Local CLI route: BUT the local route carries no `-g` or global flag", () => {
  const installs = linesMatching(skillText(), /npm install/).filter((l) => /hyperframes@/.test(l));
  assert.ok(installs.length >= 1, "expected the local npm install route");
  for (const line of installs) assert.doesNotMatch(line, /(^|\s)(-g|--global)(\s|$)/, "local route must not carry a global flag");
  assert.match(installs.join("\n"), /No `-g`|without `-g`|no global/i, "the route states it is local");
});

test("FR-1 Local CLI route: AND IT MUST mark 0.10.52 as an example with the UNVERIFIED marker, never as the required version", () => {
  const lines = linesMatching(skillText(), /0\.10\.52/);
  assert.ok(lines.length >= 1, "expected the source version named as an example");
  const install = lines.find((l) => /npm install/.test(l));
  assert.ok(install, "expected 0.10.52 named on the local install route");
  assert.ok(install.includes(MARKER), "0.10.52 on the install route must carry the UNVERIFIED marker");
  assert.match(install, /hyperframes@<version>/, "the command takes a placeholder, not the example version");
  assert.doesNotMatch(install, /hyperframes@0\.10\.52/);
  assert.doesNotMatch(install, /required version|must be 0\.10\.52/i);
});

test("FR-1 Optional skills: THEN the four required skills are unchanged and `reverse-any-video` and `style-sampling` are optional, installed by name", () => {
  const gate = gateText();
  const core = gate.match(/`(npx skills add heygen-com\/hyperframes --yes[^`]*)`/);
  assert.ok(core, "expected the core-set command");
  assert.equal((core[1].match(/--skill /g) || []).length, 4, "the core command keeps exactly the four required skills");
  assert.doesNotMatch(core[1], /reverse-any-video|style-sampling/, "optional skills are not in the core command");
  const optional = gate.split("\n").find((l) => /reverse-any-video/.test(l) && /style-sampling/.test(l));
  assert.ok(optional, "expected both optional skills named in the gate");
  assert.match(optional, /optional/i);
  assert.match(optional, /by name|on demand/i);
});

test("FR-1 Optional skills: BUT the gate never depends on an optional skill", () => {
  const gate = gateText();
  assert.match(gate, /The gate passes when the router skill is loadable/);
  const missing = rowStarting(gate, "| Router missing");
  const found = rowStarting(gate, "| Router found");
  for (const row of [missing, found]) assert.doesNotMatch(row, /reverse-any-video|style-sampling/, "pass and stop rules must not name an optional skill");
  assert.match(gate, /optional/i, "the optional skills are labelled optional");
});

test("FR-1 Optional skills: AND IT MUST note the reverse workflow is an outward action", () => {
  const optional = gateText().split("\n").find((l) => /reverse-any-video/.test(l));
  assert.ok(optional, "expected the reverse-any-video mention");
  assert.match(optional, /outward/i);
  assert.match(optional, /consent/i);
  assert.match(consentLine().toLowerCase(), /reverse workflow/, "the consent rule names the reverse workflow");
});

// ---- FR-3 -----------------------------------------------------------------

test("FR-3 Render recorded: THEN execution.md records the HyperFrames version, the FFmpeg version and the QA skill version plus clone commit, or `not used`", () => {
  const row = linesMatching(skillText(), /ffmpeg -version/).find((l) => /execution\.md/.test(l));
  assert.ok(row, "expected a rule that records versions in execution.md");
  assert.match(row, /npx hyperframes --version/);
  assert.match(row, /git -C <clone> rev-parse/, "the QA skill's clone commit is recorded");
  assert.match(row, /not used/);
  assert.match(row, /QA skill/);
});

test("FR-3 Render recorded: BUT no version is recorded from memory; each comes from a command run in that session", () => {
  const row = linesMatching(skillText(), /ffmpeg -version/).find((l) => /execution\.md/.test(l));
  assert.ok(row, "expected the version-recording rule");
  assert.match(row, /(every|each) value[^.|]*command[^.|]*session/i);
  const item = rowStarting(read(RENDER_EVIDENCE), "| 9 |");
  assert.ok(item, "expected evidence item 9 (Versions)");
  assert.match(item, /three values/i);
});

// ---- FR-4 -----------------------------------------------------------------

test("FR-4 Hosted transcription: THEN the consent rule makes hosted transcription need a spend cap and local transcription the default", () => {
  const line = consentLine();
  assert.match(line, /hosted transcription/);
  assert.match(line, /spend cap/);
  assert.match(line, /local transcription is the default/i);
});

test("FR-4 Hosted transcription: BUT hosted transcription sits under the each-time rule, so earlier consent never carries over", () => {
  const line = consentLine();
  const at = line.indexOf("hosted transcription");
  assert.ok(at >= 0, "expected hosted transcription on the consent line");
  const carry = line.indexOf("earlier consent does not carry over");
  assert.ok(carry > at, "the each-time / no-carry-over sentence must govern the hosted transcription entry");
  assert.ok(line.indexOf("explicit consent **each time**") > at);
  assert.match(privacyItem(4), /spend cap recorded in `execution\.md`/, "a recorded cap, not earlier consent, releases paid transcription");
});

test("FR-4 Approved voice: THEN the voice the owner approved stays", () => {
  const sentence = norm(section(skillText(), "## Privacy and outward actions")).split(/(?<=\.)\s/).find((s) => /voice/.test(s) && /approved/.test(s));
  assert.ok(sentence, "expected a sentence about the owner's approved voice");
  assert.match(sentence, /\bstays\b|\bis kept\b|\bremains\b/);
});

test("FR-4 Approved voice: BUT no voice is substituted without the owner's decision", () => {
  const sentence = norm(section(skillText(), "## Privacy and outward actions")).split(/(?<=\.)\s/).find((s) => /voice/.test(s) && /approved/.test(s));
  assert.ok(sentence, "expected a sentence about the owner's approved voice");
  assert.match(sentence, /never (swapped|substituted|replaced)|not (be )?(swapped|substituted|replaced)/i);
  assert.match(sentence, /another provider's voice/);
  assert.match(sentence, /owner's decision/);
});

// ---- FR-5 -----------------------------------------------------------------

test("FR-5 Installed, off-profile master: THEN the stream-summary and compliance checks fail, quoting the measured pixel format and colour values", () => {
  const qa = needRef("qa-gate.md");
  const rows = tableRows(sectionLike(qa, /^#+\s+Measurements/i));
  const stream = rows.find((r) => /pixel format/i.test(r[0]) && /colou?r/i.test(r[0]));
  assert.ok(stream, "expected the stream-summary measurement row (pixel format, colour tags)");
  const fails = stream[stream.length - 1];
  assert.match(fails, /FAIL|differs|fails/i);
  assert.match(fails, /quot\w*[^|]*measured|measured[^|]*quot/i, "the report quotes the measured value");
  assert.match(stream.join(" | "), /platform/i, "the row runs the platform-compliance check");
  assert.match(stream[stream.length - 1], /FAIL/, "compliance FAIL fails the row");
});

test("FR-5 Installed, off-profile master: AND the task reports FAIL with those values", () => {
  const qa = norm(needRef("qa-gate.md"));
  assert.match(qa, /report\w*\s+FAIL[^.]*measured value/i);
  assert.match(qa, /Warnings never fail the gate, but every one[^.]*report/i, "warnings are recorded, never dropped");
});

test("FR-5 Read-only: THEN checksums of the master are recorded before and after and are equal", () => {
  const qa = needRef("qa-gate.md");
  const line = qa.split("\n").find((l) => /sha256|shasum|Get-FileHash/.test(l));
  assert.ok(line, "expected a checksum command for the master");
  assert.match(line, /before/i);
  assert.match(line, /after/i);
  assert.match(line, /execution\.md/);
  assert.match(line, /record/i);
  assert.match(rowStarting(read(RENDER_EVIDENCE), "| 8 |") || "", /hashes match/i, "evidence item 8 passes only when the before and after hashes match");
});

test("FR-5 Read-only: BUT differing checksums fail the gate itself", () => {
  const line = needRef("qa-gate.md").split("\n").find((l) => /sha256|shasum|Get-FileHash/.test(l));
  assert.ok(line, "expected the checksum rule");
  assert.match(line, /(differ\w*|mismatch\w*)[^.]*\bfail/i);
  assert.match(line, /gate itself/i);
});

test("FR-5 Evidence, not approval: THEN the final-look approval is still required after a QA pass", () => {
  const qa = needRef("qa-gate.md");
  const use = qa.split("\n").find((l) => /^\*\*Use/.test(l));
  assert.ok(use, "expected the Use line");
  assert.match(use, /final look/i);
  assert.match(use, /stand\w* in for|substitut\w+|replac\w+|instead of/i, "a clean QA result stands in for nothing");
});

test("FR-5 Evidence, not approval: BUT a QA pass is never treated as approval", () => {
  const use = needRef("qa-gate.md").split("\n").find((l) => /^\*\*Use/.test(l));
  assert.ok(use, "expected the Use line");
  assert.match(use, /approves nothing|never[^.]*approv|not (an )?approval|evidence,? (and )?never/i);
});

test("FR-5 Tool gotchas: THEN each tool fact is marked UNVERIFIED and names the safe alternative", () => {
  const facts = bullets(sectionLike(needRef("qa-gate.md"), /known tool facts/i));
  assert.ok(facts.length >= 3, `expected the tool gotchas as bullets, got ${facts.length}`);
  for (const b of facts) assert.ok(b.includes(MARKER), `gotcha lacks the UNVERIFIED marker: ${b.slice(0, 60)}`);
  const preset = facts.find((b) => /custom/i.test(b) && /pixel format/i.test(b));
  assert.ok(preset, "expected the custom-preset gotcha");
  assert.match(preset, /named (platform )?preset|pick/i, "the preset gotcha names its safe alternative");
  const crop = facts.find((b) => /crop/i.test(b) && /still/i.test(b));
  assert.ok(crop, "expected the crop-script-on-a-still gotcha");
  assert.match(crop, /ffmpeg/i, "the crop gotcha names its safe alternative");
});

test("FR-5 Tool gotchas: BUT the tool's safe-zone overlay is never stated as the project's safe zone", () => {
  const qa = needRef("qa-gate.md");
  const overlay = bullets(sectionLike(qa, /known tool facts/i)).find((b) => /overlay/i.test(b));
  assert.ok(overlay, "expected the safe-zone overlay gotcha");
  assert.match(overlay, /never|not|isn't/i);
  assert.match(overlay, /profile|project/i);
  for (const line of linesMatching(qa, /overlay/i)) assert.match(line, /never|not|n\/a|isn't|its own/i, `an overlay mention must deny it is the project's zone: ${line.slice(0, 60)}`);
});

// ---- FR-6 -----------------------------------------------------------------

test("FR-6 No QA skill: THEN rows 1–3 and 12 are measured by the Fallback cell (ffprobe, ffmpeg loudness filter) and the skip is recorded with its reason", () => {
  const qa = needRef("qa-gate.md");
  const rows = tableRows(sectionLike(qa, /^#+\s+Measurements/i));
  const header = cells(sectionLike(qa, /^#+\s+Measurements/i).split("\n").find((l) => l.startsWith("|")));
  const fb = header.findIndex((c) => /fallback/i.test(c));
  assert.ok(fb >= 0, "expected a Fallback column");
  const stream = rows.find((r) => /rows?\s*1.{0,3}3/i.test(r[0]));
  const loud = rows.find((r) => /row\s*12/i.test(r[0]));
  assert.ok(stream, "expected the rows 1–3 measurement row");
  assert.ok(loud, "expected the row 12 measurement row");
  assert.match(stream[fb], /ffprobe/);
  assert.match(loud[fb], /ffmpeg[^|]*(ebur128|loudnorm)/);
  const skip = norm(qa).split(/(?<=\.)\s/).find((s) => /skipp/i.test(s) && /execution\.md/.test(s));
  assert.ok(skip, "expected the sentence that records the skip in execution.md");
  assert.match(skip, /\bwhy\b/i, "the recorded skip states its reason");
});

test("FR-6 No QA skill: BUT the QA skill is never installed to fill the gap", () => {
  const line = linesMatching(needRef("qa-gate.md"), /install/i).find((l) => /(never|do not|don't) install/i.test(l));
  assert.ok(line, "expected a never-install-to-fill-the-gap rule");
  assert.match(line, /fill the gap|skipp/i);
});

test("FR-6 No QA skill: AND IT MUST record row 11 (safe zone) as checked by stills and the final look", () => {
  const rows = tableRows(sectionLike(needRef("qa-gate.md"), /^#+\s+Measurements/i));
  const row = rows.find((r) => /safe.zone/i.test(r[0]));
  assert.ok(row, "expected the safe-zone measurement row");
  const text = row.join(" | ");
  assert.match(text, /stills/i);
  assert.match(text, /final look/i);
  const criteria = rowStarting(read(path.join(SKILL_DIR, "references", "acceptance-criteria.md")), "| 11 |");
  assert.ok(criteria, "expected acceptance row 11");
  assert.match(criteria, /Stills \+ final look|stills[^|]*final look/i);
});

// ---- FR-7 -----------------------------------------------------------------

test("FR-7 Unverified item: THEN an item without a frame, waveform or measurement reads `not verified`, reported as `<code> ✗ t=<seconds>: <finding>`", () => {
  const text = needRef("review-checklist.md");
  assert.match(text, /<code> ✗ t=<seconds>: /);
  const report = text.split("\n").find((l) => /not verified/.test(l));
  assert.ok(report, "expected the not-verified rule");
  assert.match(report, /frame|waveform|number|measurement/i);
});

test("FR-7 Unverified item: BUT a `not verified` item is never reported as passed", () => {
  const report = needRef("review-checklist.md").split("\n").find((l) => /not verified/.test(l));
  assert.ok(report, "expected the not-verified rule");
  assert.match(norm(report), /never[^.]*passed|not (be )?(counted|reported) as passed/i);
});

test("FR-7 Pass cap: THEN after 3 fix–render–review passes the author stops and reports what is left", () => {
  const row = linesMatching(needRef("review-checklist.md"), /\b(3|three)\b/).find((l) => /(cycle|pass|round)/i.test(l));
  assert.ok(row, "expected the 3-pass cap");
  assert.match(row, /render/i);
  assert.match(row, /stops?/i);
  assert.match(row, /(list|report)\w*[^|]*(open|left|remain)|(open|left|remain)[^|]*(list|report)/i);
});

test("FR-7 Pass cap: BUT no fourth pass starts without the owner", () => {
  const text = needRef("review-checklist.md");
  const row = linesMatching(text, /\b(3|three)\b/).find((l) => /(cycle|pass|round)/i.test(l));
  assert.ok(row, "expected the 3-pass cap");
  assert.match(row, /owner/i);
  assert.match(row, /another|fourth|further|more|additional/i);
  for (const line of linesMatching(text, /fourth|4th|another (cycle|pass|round)|extra (cycle|pass|round)/i)) {
    assert.match(line, /only the owner|with the owner|owner/i, `a further pass needs the owner: ${line.slice(0, 60)}`);
  }
});

test("FR-7 Licensed sound only: THEN a library sound is CC0 or CC BY with credit, and its link, author and licence are recorded", () => {
  const row = needRef("review-checklist.md").split("\n").find((l) => /CC0/.test(l));
  assert.ok(row, "expected the licence rule");
  assert.match(row, /CC BY/);
  assert.match(row, /credit/i);
  assert.match(row, /link/i);
  assert.match(row, /author/i);
  assert.match(row, /licen[cs]e/i);
});

test("FR-7 Licensed sound only: BUT a non-commercial or unknown licence is rejected", () => {
  const text = needRef("review-checklist.md");
  const row = text.split("\n").find((l) => /CC0/.test(l));
  assert.ok(row, "expected the licence rule");
  assert.match(row, /non-?commercial/i);
  assert.match(row, /unclear|unknown/i);
  assert.match(row, /reject|never|not allowed|refus|ban/i);
  for (const line of linesMatching(text, /non-?commercial/i)) assert.doesNotMatch(line, /\b(allowed|accepted|ok)\b(?!.*not)/i, "no line may allow a non-commercial licence");
});

// ---- FR-8 -----------------------------------------------------------------

test("FR-8 Generic examples: THEN exactly one 9:16 and one 16:9 example ship, with no brand colour and no brand safe-zone or cover-crop figure", () => {
  const text = needRef("delivery-profiles.md");
  const examples = text.split("\n").filter((l) => /^##\s+Example/i.test(l));
  assert.equal(examples.length, 2, "expected exactly two example sections");
  assert.ok(examples.some((l) => /9:16/.test(l)) && examples.some((l) => /16:9/.test(l)), "one 9:16 and one 16:9");
  assert.doesNotMatch(text, /#[0-9a-fA-F]{6}\b/, "no brand colour");
  assert.doesNotMatch(text, /\b(120|250|384)\s?px\b|1440/i, "no brand safe-zone or cover-crop figure");
});

test("FR-8 Generic examples: BUT no Akili value ships as a default", () => {
  const text = needRef("delivery-profiles.md");
  assert.doesNotMatch(text.replace(/\/akili-[a-z]+/g, ""), /akili/i, "a profile example carries no Akili value");
  assert.doesNotMatch(text, /(^|[^\d:])3:4(?![\d:])/, "no brand cover crop ratio");
  const use = text.split("\n").find((l) => /^\*\*Use/.test(l));
  assert.ok(use, "expected the Use line");
  assert.match(use, /example/i);
  assert.match(use, /replace|starting|generic|not .*default|never brand/i, "examples are not defaults");
});

test("FR-8 Project profile: THEN the profile values come from the project, or the project adopts an example by name and says so", () => {
  const profiles = norm(needRef("delivery-profiles.md"));
  assert.match(profiles, /requirements\.md/);
  assert.match(profiles, /names the profile it adopts|adopts? [^.]*by name/i);
  assert.match(profiles, /states its own|its own/i);
  const lead = read(path.join(SKILL_DIR, "references", "acceptance-criteria.md")).split("\n").find((l) => /profile/i.test(l));
  assert.ok(lead, "expected the criteria lead line to mention a profile");
  assert.match(lead, /by name|states/i);
  assert.match(lead, /references\/delivery-profiles\.md/);
});

// ---- FR-9 -----------------------------------------------------------------

test("FR-9 Resume: THEN the latest session is read first and its *Left open* lines are reported", () => {
  const text = needRef("session-memory.md");
  const rule = text.split("\n").find((l) => /resum/i.test(l) && /Left open/.test(l));
  assert.ok(rule, "expected a resume rule naming Left open");
  assert.match(rule, /highest|latest/i);
  assert.match(rule, /report/i);
  assert.match(text, /## Session <n> — <YYYY-MM-DD>/, "sessions are numbered sections");
});

test("FR-9 Resume: BUT task entries are never replaced or reordered; sessions only append", () => {
  const text = needRef("session-memory.md");
  const rule = text.split("\n").find((l) => /task entries/i.test(l) && /(never|not)/i.test(l));
  assert.ok(rule, "expected the task-entries-untouched rule");
  assert.match(rule, /(never|not)[^.]*(move|reorder|rewrite|replace|merge)/i);
  assert.match(text, /append/i);
  assert.match(text, /never edits? [^.]*in place/i);
});

test("FR-9 Resume: AND IT MUST keep /akili-resume's Last Action on the most recent task entry, skipping session sections", () => {
  const resume = read(path.join(COMMANDS, "akili-resume.md"));
  const bullet = norm(resumeBullet(resume));
  assert.match(bullet, /Last Action/);
  assert.match(bullet, /most recent task entry/i);
  assert.match(bullet, /skips? `## Session`/);
  assert.match(norm(needRef("session-memory.md")), /task entr[^.]*skip\w*[^.]*`## Session`/i);
});

test("FR-9 Spend: THEN a session section records the amount used against the approved cap", () => {
  const spend = needRef("session-memory.md").split("\n").find((l) => /\*\*Spend/.test(l));
  assert.ok(spend, "expected a Spend field in the section skeleton");
  assert.match(spend, /cap/i);
  assert.match(spend, /billed|amount|used/i);
});

test("FR-9 Spend: BUT an estimate is never recorded as a figure", () => {
  const rule = needRef("session-memory.md").split("\n").find((l) => /estimate/i.test(l));
  assert.ok(rule, "expected the estimate rule");
  assert.match(rule, /billed|provider/i);
  assert.match(rule, /(never|not)[^.]*(replace|figure)/i);
  assert.match(rule, /says so|labelled|marked/i);
});

// ---- FR-10 ----------------------------------------------------------------

test("FR-10 Study, not copy: THEN the template starts from a verdict card and covers the story thread, needs and doubts, a full timeline, and pacing, packaging and sound", () => {
  const td = needRef("reference-teardown.md");
  const tpl = td.match(/```markdown\n([\s\S]*?)```/);
  assert.ok(tpl, "expected the template code block");
  const body = tpl[1];
  const heads = body.split("\n").filter((l) => /^##\s/.test(l));
  assert.match(heads[0], /card|summary/i, "the summary card comes first");
  assert.match(sectionLike(body, /^##\s+(card|summary)/i), /verdict|why it works|bottom line/i);
  assert.match(td, /card[^.\n]*(own|alone)|(start|begin)[^.\n]*card/i, "the reader starts from the card");
  assert.ok(heads.some((h) => /arc|story|thread/i.test(h)), "story thread part");
  assert.match(sectionLike(body, /^##\s+to make|needs/i), /(need|require)/i);
  assert.match(sectionLike(body, /^##\s+to make|needs/i), /(question|doubt)/i);
  const notes = sectionLike(body, /craft|pacing/i);
  assert.match(notes, /rhythm|pacing|holds?/i);
  assert.match(notes, /packag|cover|caption/i);
  assert.match(notes, /sound|music|audio/i);
  const header = cells(body.split("\n").find((l) => l.startsWith("|"))).join(" | ");
  const concepts = {
    story: /beat|story|narrative/i,
    seen: /on.?screen|seen|visual|image/i,
    camera: /camera/i,
    overlay: /graphic|overlay/i,
    sound: /audio|sound/i,
    made: /method|made|produced/i,
    remake: /our version|remake|ours/i,
    flags: /risk|flag/i,
  };
  for (const [name, re] of Object.entries(concepts)) assert.match(header, re, `timeline column for ${name}`);
  assert.match(td, /~/, "inferred values are marked");
  assert.match(td, /deduc|infer|guess/i);
});

test("FR-10 Study, not copy: BUT the teardown imports no footage, audio, text or templates from the reference", () => {
  const td = needRef("reference-teardown.md");
  const use = td.split("\n").find((l) => /^\*\*Use/.test(l));
  assert.ok(use, "expected the Use line");
  assert.match(use, /nothing[^.]*enters the project|(no|never)[^.]*import/i);
  assert.match(use, /footage|clip/i);
  assert.match(use, /sound|audio/i);
  assert.match(use, /wording|text/i);
  assert.match(use, /template/i);
  assert.match(td, /commit no still, clip, audio or transcript|no still, clip, audio or transcript/i);
});

test("FR-10 Study, not copy: AND IT MUST NOT install a teardown tool, rea-video included, without consent", () => {
  const line = needRef("reference-teardown.md").split("\n").find((l) => /install/i.test(l) && /consent/i.test(l));
  assert.ok(line, "expected the no-install-without-consent rule");
  assert.match(line, /rea-video/);
  assert.match(line, /(no|never|not)[^.]*install|without the user's consent/i);
});

// ---- FR-11 ----------------------------------------------------------------

test("FR-11 Check ok, safe zone warned: THEN the safe-zone warning is recorded against row 11", () => {
  const criteria = read(path.join(SKILL_DIR, "references", "acceptance-criteria.md"));
  const row11 = rowStarting(criteria, "| 11 |");
  assert.ok(row11, "expected acceptance row 11");
  assert.match(cells(row11)[1], /^Safe zone$/);
  assert.match(cells(row11)[3], /`check`[^|]*safe-zone warning[^|]*record\w*|record\w*[^|]*`check`[^|]*safe-zone warning/i);
  const row12 = rowStarting(criteria, "| 12 |");
  assert.ok(row12, "expected acceptance row 12");
  assert.match(cells(row12)[1], /^Loudness target$/);
});

test("FR-11 Check ok, safe zone warned: BUT the warning is not dropped because `check` exited 0", () => {
  const criteria = read(path.join(SKILL_DIR, "references", "acceptance-criteria.md"));
  const defect = section(criteria, "## Defect class to gate").split("\n").find((l) => /off-profile/i.test(l));
  assert.ok(defect, "expected the off-profile defect-class row");
  assert.match(defect, /`check` can exit 0 with a safe-zone warning/);
  assert.match(defect, /contrast error/);
  assert.match(defect, /never the exit status alone/);
  assert.match(defect, /record both/);
  assert.ok(defect.includes(MARKER), "the check-behaviour claim is a tool fact and carries the marker");
});

// ---- FR-12 ----------------------------------------------------------------

test("FR-12 Credits: THEN frontmatter and Attribution name each inspiring source with its licence, and the independent projects with theirs", () => {
  const { nested } = frontmatter(skillText());
  const inspired = (nested.metadata || {})["inspired-by"] || "";
  const attr = section(skillText(), "## Attribution");
  const credits = [["video-shotcraft", "Apache-2\\.0"], ["video-use", "MIT"], ["rea-video", "Apache-2\\.0"]];
  for (const [name, lic] of credits) {
    const re = new RegExp(`${name}[^;]{0,40}${lic}`);
    assert.match(inspired, re, `inspired-by must credit ${name} with its licence`);
    assert.match(attr, re, `Attribution must credit ${name} with its licence`);
  }
  assert.match(attr, /HyperFrames[^.]{0,30}Apache-2\.0/);
  assert.match(attr, /ffmpeg-skill`?[^.]{0,20}MIT/);
  assert.match(norm(attr), /(independent projects?|installed by the user|never bundled)/i);
  assert.match(attr, /not a HeyGen product/);
});

test("FR-12 Credits: AND IT MUST keep the HyperFrames, HeyGen and Apache-2.0 credit on the single `inspired-by` line, ahead of the new credits", () => {
  const { nested } = frontmatter(skillText());
  const inspired = (nested.metadata || {})["inspired-by"] || "";
  const first = inspired.search(/HyperFrames/);
  const added = inspired.search(/video-shotcraft/);
  assert.ok(first >= 0 && added > first, "the existing credit precedes the new sources");
  for (const credit of ["HyperFrames", "HeyGen", "Apache-2.0"]) assert.ok(inspired.includes(credit), `still credits ${credit}`);
  assert.equal(linesMatching(skillText(), /^\s+inspired-by:/).length, 1, "inspired-by stays one line");
});

// ---- FR-13 ----------------------------------------------------------------

test("FR-13 Excluded tools: THEN HyperFrames is named the only engine and at most one line names Remotion, OpenMontage or lemo-opuscar, only as excluded", () => {
  assert.match(skillText(), /HyperFrames is the only video engine/i);
  const hits = allSkillLines().filter(({ line }) => /remotion|openmontage|lemo-opuscar/i.test(line));
  assert.ok(hits.length <= 1, `expected at most one line naming excluded engines, got ${hits.length}`);
  for (const { rel, n, line } of hits) assert.match(line, /excluded/i, `${rel}:${n} names an excluded engine without saying it is excluded`);
});

test("FR-13 Excluded tools: BUT no excluded tool is a route, option or fallback, and ffmpeg tools never compose or render a deliverable", () => {
  for (const { rel, n, line } of allSkillLines().filter(({ line }) => /remotion|openmontage|lemo-opuscar/i.test(line))) {
    assert.doesNotMatch(line, /\b(route|option|fallback|alternative|instead)\b/i, `${rel}:${n} presents an excluded engine as a choice`);
  }
  assert.match(norm(skillText()), /`ffmpeg-skill`, `ffprobe` and `ffmpeg` measure a master and never compose or render a deliverable/);
});

// ---- Design guards --------------------------------------------------------

test("DD-4: every line holding a listed tool fact carries the UNVERIFIED marker, and each kind of fact is present", () => {
  const anchors = [
    ["0.10.52", /0\.10\.52/],
    ["283 MB", /283 MB/],
    ["204 MB", /204 MB/],
    ["4.40.43", /4\.40\.43/],
    ["1.28", /\b1\.28\b/],
    ["<clone>/scripts/", /<clone>\/scripts\//],
    ["npx hyperframes doctor|--version|telemetry", /npx hyperframes (doctor|--version|telemetry)/],
  ];
  const seen = new Set();
  const bare = [];
  for (const { rel, n, line } of allSkillLines()) {
    for (const [label, re] of anchors) {
      if (!re.test(line)) continue;
      seen.add(label);
      if (!line.includes(MARKER)) bare.push(`${rel}:${n} (${label})`);
    }
  }
  const facts = bullets(sectionLike(refText("qa-gate.md") || "# x\n## Known tool facts missing", /known tool facts/i));
  const missing = anchors.map(([l]) => l).filter((l) => !seen.has(l));
  if (!facts.length) missing.push("Known tool facts bullets");
  assert.deepEqual(missing, [], "each kind of tool fact must be present");
  assert.deepEqual(bare, [], "tool-fact lines without the marker");
  for (const b of facts) assert.ok(b.includes(MARKER), `Known tool facts bullet lacks the marker: ${b.slice(0, 50)}`);
});

test("DD-8: no brand data in any skill file (6-digit hex colours, 120/250/384 px, 1440, 3:4), and the two generic profiles exist", () => {
  assert.ok(refText("delivery-profiles.md"), "expected references/delivery-profiles.md");
  const banned = [
    ["6-digit hex colour", /#[0-9a-fA-F]{6}\b/],
    ["120/250/384 px", /\b(120|250|384)\s?px\b/i],
    ["1440", /1440/],
    ["3:4", /(^|[^\d:])3:4(?![\d:])/],
  ];
  const hits = [];
  for (const { rel, n, line } of allSkillLines()) for (const [label, re] of banned) if (re.test(line)) hits.push(`${rel}:${n} ${label}`);
  assert.deepEqual(hits, []);
});

test("DD-13: the pixel-format note names the re-render remedy and the skill ships no re-encode command", () => {
  const note = sectionLike(needRef("delivery-profiles.md"), /pixel format/i);
  assert.match(note, /limited range/i);
  assert.match(note, /re-?render|render the master through HyperFrames/i);
  const hits = allSkillLines().filter(({ line }) => /-pix_fmt|libx264|-c:v\s+lib|-colorspace\b|-color_range\b|-color_primaries\b|-color_trc\b|-crf\b/.test(line));
  assert.deepEqual(hits.map(({ rel, n }) => `${rel}:${n}`), [], "a re-encode command would break 'never renders a deliverable'");
});

test("DD-6: privacy item 4 follows item 3 (still the sanitize rule), covers the approved voice and the spend cap, and names no outward phrase", () => {
  const privacy = section(skillText(), "## Privacy and outward actions");
  assert.ok(privacy.indexOf("\n4. ") > privacy.indexOf("\n3. ") && privacy.indexOf("\n3. ") > 0, "item 4 comes after item 3");
  assert.match(privacyRule(3), /Sanitize evidence before `git add`/);
  const four = privacyItem(4);
  assert.match(four, /voice/);
  assert.match(four, /spend cap/);
  assert.doesNotMatch(four, /feedback|publish|cloud|lambda|cloudrun|--file-issue|auth login|media-use generate|usage events|reverse workflow|hosted transcription/i);
});

// The bullet after the REVIEW_SKIPPED bullet in akili-resume Step 1.
function resumeBullet(text) {
  const step = section(text, "### Step 1: Determine Phase & Progress");
  const lines = step.split("\n");
  const at = lines.findIndex((l) => /REVIEW_SKIPPED` block/.test(l));
  assert.ok(at >= 0, "expected the REVIEW_SKIPPED bullet");
  let i = at + 1;
  while (i < lines.length && lines[i].trim() === "") i++;
  assert.ok(i < lines.length && /^- /.test(lines[i]), "expected a bullet after the REVIEW_SKIPPED bullet");
  const out = [lines[i]];
  for (let j = i + 1; j < lines.length && lines[j].trim() !== "" && !/^- /.test(lines[j]); j++) out.push(lines[j]);
  return out.join(" ");
}

test("FR-10 Propose pointer (design §7.5): after the Deliverable Outline block, names references/reference-teardown.md, no availability gate, study input cited by link", () => {
  // Fence-aware: the template block holds its own `##` headings.
  const lines = read(path.join(COMMANDS, "akili-propose.md")).split("\n");
  const start = lines.findIndex((l) => l.startsWith("### Deliverable Outline"));
  assert.ok(start >= 0, "expected the Deliverable Outline heading");
  let fenced = false;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("```")) fenced = !fenced;
    else if (!fenced && /^#{1,3}\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  const sec = lines.slice(start + 1, end).join("\n");
  assert.equal(countOf(sec, "```") % 2, 0, "fences balanced inside the section");
  const after = norm(sec.slice(sec.lastIndexOf("```") + 3));
  assert.ok(after.length > 0, "expected a pointer paragraph after the template block");
  assert.match(after, /references\/reference-teardown\.md/);
  assert.match(after, /video-production/);
  assert.match(after, /no availability gate|triggers no (availability )?gate|without (the )?(availability )?gate/i);
  assert.match(after, /study input/i);
  assert.match(after, /cited by link|by link/i);
  assert.match(after, /never imported|not imported|imported material/i);
});

test("FR-9 Resume pointer (design §7.5): reads the Deliverable row of requirements.md Document Control, reports Left open lines, names references/session-memory.md", () => {
  const bullet = norm(resumeBullet(read(path.join(COMMANDS, "akili-resume.md"))));
  assert.match(bullet, /Deliverable/);
  assert.match(bullet, /requirements\.md/);
  assert.match(bullet, /Document Control/);
  assert.match(bullet, /video/);
  assert.match(bullet, /highest session number/i);
  assert.match(bullet, /Left open/);
  assert.match(bullet, /references\/session-memory\.md/);
});

// ---- /akili-test hardening (Tester, changes/video-production-qa) ----------
// Negative clauses whose author test stayed green on a plausible wrong text.
// Expected values are literals copied from requirements.md §6–§7 at 40c9e8e.

// Inline code spans of every skill file (backticks stripped).
const codeSpans = () => {
  const out = [];
  for (const { rel, n, line } of allSkillLines()) for (const m of line.matchAll(/`([^`]+)`/g)) out.push({ rel, n, span: m[1] });
  return out;
};
// Sentences of a text (whitespace normalised).
const sentences = (text) => norm(text).split(/(?<=[.!?])\s+/);
const NEGATION = /\b(never|not|no|nothing|none|without)\b/i;

test("FR-1 Local CLI route (Tester): BUT no install command span carries `-g`/`--global`, even next to a backtick or punctuation", () => {
  // Clause: "BUT it must NOT carry `-g` or any global flag".
  const installs = codeSpans().filter(({ span }) => /^(npm (install|i|add)|pnpm (add|install)|yarn (global )?add|npx skills add)\b/.test(span));
  assert.ok(installs.some(({ span }) => /hyperframes@<version>/.test(span)), "expected the project-local npm install span");
  assert.ok(installs.some(({ span }) => /^npx skills add/.test(span)), "expected the project-scoped core-set span");
  const flagged = installs.filter(({ span }) => /(^|[\s,;(])(-g|--global)(?=$|[\s=,;.)])|\byarn global\b|--location[= ]global/.test(span));
  assert.deepEqual(flagged.map(({ rel, n, span }) => `${rel}:${n} \`${span}\``), [], "a project-local install span carries a global flag");
});

test("NFR-3 (Tester): every line holding a HyperFrames or ffmpeg-skill figure carries the exact marker, spacing-tolerant, and no truncated marker exists", () => {
  // NFR-3: "Every HyperFrames and `ffmpeg-skill` figure, flag, script name, default and gotcha in the skill carries the marker".
  const figures = [/0\.10\.52/, /204\s*MB/i, /283\s*MB/i, /4\.40\.43/, /\b1\.28\b/];
  const bare = [];
  const truncated = [];
  for (const { rel, n, line } of allSkillLines()) {
    if (figures.some((re) => re.test(line)) && !line.includes(MARKER)) bare.push(`${rel}:${n}`);
    const marks = (line.match(/UNVERIFIED/g) || []).length;
    const full = countOf(line, MARKER);
    // A bare `UNVERIFIED` (render-evidence item 3) is allowed only when it names no figure.
    if (marks > full && figures.some((re) => re.test(line))) truncated.push(`${rel}:${n}`);
  }
  assert.deepEqual(bare, [], "figure lines without the exact marker");
  assert.deepEqual(truncated, [], "figure lines carrying a shortened marker");
});

test("FR-13 Excluded tools (Tester): Remotion, OpenMontage and lemo-opuscar appear in skill and doc pages only on an exclusion line, never as a route, option or fallback", () => {
  // Clause: "BUT it must NOT describe any of them as a route, an option or a fallback".
  const docs = [
    path.join(ROOT, "docs", "skills", "video-production.md"),
    path.join(ROOT, "docs", "skills", "README.md"),
    path.join(ROOT, "docs", "overview.md"),
  ];
  const lines = allSkillLines();
  for (const file of docs) read(file).split("\n").forEach((line, i) => lines.push({ rel: path.relative(ROOT, file), n: i + 1, line }));
  const bad = [];
  for (const { rel, n, line } of lines) {
    for (const s of sentences(line).filter((x) => /remotion|openmontage|lemo-opuscar/i.test(x))) {
      if (!/\bexcluded\b|\bno (second )?engine\b|\bout in any form\b/i.test(s)) bad.push(`${rel}:${n} not stated as excluded`);
      if (/\b(route|option|fallback|alternative|instead|or use|may use|can use|supported)\b/i.test(s)) bad.push(`${rel}:${n} offered as a choice`);
    }
  }
  assert.deepEqual(bad, []);
});

test("FR-5 Evidence, not approval (Tester): no QA, gate or check sentence in any skill file words a pass as approval", () => {
  // Clause: "BUT it must NOT treat a QA pass as approval".
  const bad = [];
  for (const [rel, text] of skillFiles()) {
    for (const s of sentences(text)) {
      if (!/\b(QA|gate|check|measure\w*|clean (run|result)|every check)\b/i.test(s)) continue;
      // The final-look / storyboard approvals are the human gates the clause keeps; strip them.
      const rest = s.replace(/(final-look|storyboard|owner('s)?|the) approval/gi, "").replace(/approved (requirements|docs|cap|voice)/gi, "");
      if (/\bapprov\w*|\bsigns? off\b|\bgreen-?lights?\b/i.test(rest) && !NEGATION.test(rest)) bad.push(`${rel}: ${s.slice(0, 90)}`);
    }
  }
  assert.deepEqual(bad, [], "a QA/gate sentence states approval without negating it");
  const use = norm(needRef("qa-gate.md").split("\n").find((l) => /^\*\*Use/.test(l)) || "");
  assert.doesNotMatch(use.replace(/never approval|approves nothing/g, ""), /approv/i, "the Use line names approval only to deny it");
});

test("FR-2 Global install evidence (Tester): the consent-gated global route cites the `Location` line `skills check` prints", () => {
  // FR-2: "SHALL cite the `Location` line printed by `skills check` as the evidence of where it wrote".
  const row = rowStarting(gateText(), "| Global install");
  assert.ok(row, "expected the Global install row");
  assert.match(row, /cite[^|]*`Location` line[^|]*`skills check`[^|]*evidence/);
  assert.match(row, /explicit consent/);
});

test("FR-2 First render (Tester): BUT no download size is stated as fixed or current; every MB figure is tied to a platform and a version or date", () => {
  // Clause: "BUT it must NOT present a download size as fixed or current".
  const row = rowStarting(skillText(), "| First render on a machine");
  assert.ok(row, "expected the First render row");
  const figures = [...row.matchAll(/(\S+\s+)?(\d+)\s*MB([^;:|]*)/g)];
  assert.ok(figures.length >= 2, "expected both reported figures");
  for (const [whole, before = "", , after] of figures) {
    assert.match(before + after, /about|observed|reported/i, `figure not qualified: ${whole}`);
    assert.match(after, /(macOS|Linux|Windows)/, `figure names no platform: ${whole}`);
    assert.match(after, /\d{4}-\d{2}|\d+\.\d+\.\d+/, `figure names no date or version: ${whole}`);
  }
  assert.doesNotMatch(row, /\b(always|current(ly)?|fixed|exactly|will download)\b[^|]{0,30}\d+\s*MB/i);
});

test("FR-14 (Tester): the two command pointers are mirrored by one line each in docs/commands", () => {
  // FR-14: "mirrored by one line each in `docs/commands/akili-propose.md` and `docs/commands/akili-resume.md`".
  const propose = linesMatching(read(path.join(ROOT, "docs", "commands", "akili-propose.md")), /references\/reference-teardown\.md/);
  const resume = linesMatching(read(path.join(ROOT, "docs", "commands", "akili-resume.md")), /references\/session-memory\.md/);
  assert.equal(propose.length, 1, "one propose mirror line");
  assert.equal(resume.length, 1, "one resume mirror line");
  assert.match(propose[0], /Deliverable: video/);
  assert.match(propose[0], /never imported/);
  assert.match(resume[0], /Left open/);
  assert.match(resume[0], /Last Action\*? still reports the most recent task entry/);
});
