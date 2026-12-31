#!/usr/bin/env node

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { parseArgs } = require("util");

const { execFileSync } = require("child_process");
const { parsePersona, sectionStates, resultExitCode, applyFix, migratePersona } = require("./persona.js");
const { scanSkillMap, RETIRED_SKILLS } = require("./skill-map.js"); // @akili-spec changes/nestjs-official-skills T4
const { compareEntry, formatDiffers } = require("./install-compare.js");
// @akili-spec changes/model-routing-remote-sync
const { DEFAULT_URL, URL_ENV, OFFLINE_ENV, CACHE_FILE, isOffline, resolveRegistry, formatReport } = require("./registry-source.js");

// Spawn a CLI without a shell on POSIX. On Windows, package-manager bins are
// .cmd shims, and patched Node (CVE-2024-27980) throws EINVAL when spawning
// .cmd/.bat without shell: true — so Windows gets a shell. That is safe here
// ONLY because every argument passed through this helper is a static literal;
// never route untrusted input through it.
function execCliSync(bin, args, options = {}) {
  const win = process.platform === "win32";
  return execFileSync(win ? bin + ".cmd" : bin, args, { ...options, shell: win });
}

function atomicWriteFileSync(targetPath, data) {
  const tmpPath = targetPath + "." + crypto.randomBytes(6).toString("hex") + ".tmp";
  try {
    fs.writeFileSync(tmpPath, data, { flag: "wx" });
    fs.renameSync(tmpPath, targetPath);
  } finally {
    try { fs.rmSync(tmpPath, { force: true }); } catch (e) {}
  }
}

function atomicCopyFileSync(sourcePath, targetPath) {
  const tmpPath = targetPath + "." + crypto.randomBytes(6).toString("hex") + ".tmp";
  try {
    fs.copyFileSync(sourcePath, tmpPath, fs.constants.COPYFILE_EXCL);
    fs.renameSync(tmpPath, targetPath);
  } finally {
    try { fs.rmSync(tmpPath, { force: true }); } catch (e) {}
  }
}

// Recursive copy that never hands a destination path to a call that follows
// symlinks. fs.cpSync(force) writes THROUGH a nested destination symlink on
// current Node 22.x (proven by scripts/ci/install-symlink-probe.js), so the
// removeTargetSymlinks check ahead of it left a TOCTOU window. Directories are
// created with mkdirSync after unlinking anything non-directory squatting at
// the path; every file lands via atomicCopyFileSync (COPYFILE_EXCL temp file +
// renameSync, which replaces a symlink instead of following it).
// Mirrored in scripts/ci/install-symlink-probe.js — keep in sync.
function copyTreeSync(sourcePath, targetPath) {
  if (!fs.statSync(sourcePath).isDirectory()) {
    atomicCopyFileSync(sourcePath, targetPath);
    return;
  }
  let targetStat = null;
  try {
    targetStat = fs.lstatSync(targetPath);
  } catch (e) {
    // Does not exist
  }
  if (targetStat && !targetStat.isDirectory()) {
    fs.rmSync(targetPath, { force: true }); // symlink or stray file where a directory belongs
  }
  fs.mkdirSync(targetPath, { recursive: true });
  for (const entry of fs.readdirSync(sourcePath, { withFileTypes: true })) {
    copyTreeSync(path.join(sourcePath, entry.name), path.join(targetPath, entry.name));
  }
}

const PACKAGE_ROOT = path.resolve(__dirname, "..");
const SOURCE_CLAUDE = path.join(PACKAGE_ROOT, ".claude");
const SOURCE_COMMANDS = path.join(SOURCE_CLAUDE, "commands");
const SOURCE_SKILLS = path.join(SOURCE_CLAUDE, "skills");
const SOURCE_TEMPLATES = path.join(SOURCE_CLAUDE, "templates");
const AGENT_TEMPLATES = ["leader.md", "implementer.md", "reviewer.md", "tester.md"];
const RESOURCE_SCRIPTS = ["gsc_verify.py", "parse_tests.js"];
const SOURCE_SCRIPTS = path.join(PACKAGE_ROOT, "scripts");
const SOURCE_MCP_EXAMPLE = path.join(PACKAGE_ROOT, ".mcp.json.example");
const BANNER = ` █████╗ ██╗  ██╗██╗██╗     ██╗
██╔══██╗██║ ██╔╝██║██║     ██║
███████║█████╔╝ ██║██║     ██║
██╔══██║██╔═██╗ ██║██║     ██║
██║  ██║██║  ██╗██║███████╗██║
╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚══════╝╚═╝`;

// ANSI Colors
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
};

function formatPath(p) {
  // Normalize paths for display to prefer forward slashes, even on Windows, for consistency in docs/CLI
  return p.split(path.sep).join("/");
}

// Default paths per OS
const defaultPaths = {
  claude: path.join(os.homedir(), ".claude"),
  opencode: path.join(os.homedir(), ".config", "opencode"),
  antigravity: path.join(os.homedir(), ".gemini"),
  // @akili-spec changes/codex-install-target — T1 delta (T7 CODEX_HOME finding):
  // Codex's own config home follows $CODEX_HOME when set (glossary: "config home
  // $CODEX_HOME, default ~/.codex"). This is the global default only — --local
  // keeps ./.codex, and --codex-target/--target still override it exactly as
  // before. codexSkills below is unaffected: Codex's Agent Skills root does not
  // follow CODEX_HOME.
  codex:
    process.env.CODEX_HOME && process.env.CODEX_HOME.trim() !== ""
      ? resolveUserPath(process.env.CODEX_HOME.trim())
      : path.join(os.homedir(), ".codex"),
  codexSkills: path.join(os.homedir(), ".agents", "skills"),
  // @akili-spec changes/cursor-install-target — T1: Cursor's config home follows
  // $CURSOR_CONFIG_DIR when set (glossary: "config home $CURSOR_CONFIG_DIR,
  // default ~/.cursor"), same shape as CODEX_HOME above. Global default only —
  // --local keeps ./.cursor, and --cursor-target/--target still override it.
  // cursorSkills shares the same path as codexSkills (DD-3, DD-1): one shared
  // Agent Skills root, named separately so each target stays independently
  // overridable.
  cursor:
    process.env.CURSOR_CONFIG_DIR && process.env.CURSOR_CONFIG_DIR.trim() !== ""
      ? resolveUserPath(process.env.CURSOR_CONFIG_DIR.trim())
      : path.join(os.homedir(), ".cursor"),
  cursorSkills: path.join(os.homedir(), ".agents", "skills"),
  // @akili-spec changes/antigravity-grok-cli — FR-5: Grok CLI's home follows
  // $GROK_HOME when set and non-blank (global default only — --local keeps
  // ./.grok). Its skills root is the shared Agent Skills root; AKILI writes
  // nothing else under the Grok home than its resources (NFR-1).
  grok:
    process.env.GROK_HOME && process.env.GROK_HOME.trim() !== ""
      ? resolveUserPath(process.env.GROK_HOME.trim())
      : path.join(os.homedir(), ".grok"),
  grokSkills: path.join(os.homedir(), ".agents", "skills"),
  // @akili-spec changes/grokbot-target — T1 (FR-2, DD-2): Grok Bot's workflows
  // root follows $AKILI_GROKBOT_TARGET when set and non-blank (global default
  // only — --local keeps ./.grokbot/workflows, and --grokbot-target/--target
  // still override it), else the box path. Resources default to its sibling
  // `akili` directory (see getArgs).
  grokbot:
    process.env.AKILI_GROKBOT_TARGET && process.env.AKILI_GROKBOT_TARGET.trim() !== ""
      ? resolveUserPath(process.env.AKILI_GROKBOT_TARGET.trim())
      : "/home/box/agent-data/workflows",
};

// @akili-spec bugfix/known-errors-round4 -- where `--local` puts each root; read
// by getArgs and by doctor's notice about a local install it did not check.
function localPaths(cwd) {
  return {
    claude: path.join(cwd, ".claude"),
    opencode: path.join(cwd, ".config", "opencode"),
    antigravity: path.join(cwd, ".gemini"),
    codex: path.join(cwd, ".codex"),
    codexSkills: path.join(cwd, ".agents", "skills"),
    cursor: path.join(cwd, ".cursor"),
    cursorSkills: path.join(cwd, ".agents", "skills"),
    grok: path.join(cwd, ".grok"),
    grokSkills: path.join(cwd, ".agents", "skills"),
    grokbot: path.join(cwd, ".grokbot", "workflows"),
  };
}

// Tool Registry defining target directories mapping per tool. Each entry is a
// function of a `roots` object ({ root } for the three tools whose skills and
// resources live under one directory; { root, skillsRoot } for Codex, Cursor
// and Grok CLI, each of whose Agent Skills root is shared with other tools and
// lives outside its config home) so no entry has to know how CLI flags map to
// paths.
const TOOL_REGISTRY = {
  claude: (roots) => ({
    commands: [path.join(roots.root, "commands")],
    skills: [path.join(roots.root, "skills")],
    resources: path.join(roots.root, "akili"),
    legacyResources: path.join(roots.root, "sdd-jc"),
  }),
  opencode: (roots) => ({
    commands: [path.join(roots.root, "commands")],
    skills: [path.join(roots.root, "skills")],
    resources: path.join(roots.root, "akili"),
    legacyResources: path.join(roots.root, "sdd-jc"),
  }),
  // @akili-spec changes/antigravity-grok-cli — FR-3, FR-4 (DD-8, DD-9):
  // `discoveryRoot` is the one folder doctor judges. `sharedRoot` (--local, no
  // custom target) is agy's workspace folder ./.agents/skills, fourth in
  // `skills`; detection, retired-skill cleanup and the stale scan skip it.
  // The `*_workflows` folders are legacy and still written.
  antigravity: (roots) => ({
    discoveryRoot: roots.sharedRoot || path.join(roots.root, "config", "skills"),
    sharedRoot: roots.sharedRoot,
    commands: [
      path.join(roots.root, "antigravity", "global_workflows"),
      path.join(roots.root, "antigravity-cli", "global_workflows"),
      path.join(roots.root, "antigravity-cli", "workflows"),
    ],
    skills: [
      path.join(roots.root, "config", "skills"),
      path.join(roots.root, "skills"),
      path.join(roots.root, "antigravity-cli", "skills"),
      ...(roots.sharedRoot ? [roots.sharedRoot] : []),
    ],
    resources: path.join(roots.root, "config", "akili"),
    legacyResources: path.join(roots.root, "config", "sdd-jc"),
    commandsAsSkills: true,
  }),
  // @akili-spec changes/codex-install-target — Codex: commands install as skills into a shared Agent Skills root
  codex: (roots) => ({
    commands: [],
    skills: [roots.skillsRoot],
    resources: path.join(roots.root, "akili"),
    legacyResources: null,
    commandsAsSkills: true,
    sharedSkillsRoot: true,
  }),
  // @akili-spec changes/cursor-install-target — Cursor: same shape as Codex,
  // sharing the Agent Skills root. detectByResourcesOnly (DD-2) keys detection
  // on the resources root only, never the shared command-skill probe.
  cursor: (roots) => ({
    commands: [],
    skills: [roots.skillsRoot],
    resources: path.join(roots.root, "akili"),
    legacyResources: null,
    commandsAsSkills: true,
    sharedSkillsRoot: true,
    detectByResourcesOnly: true,
  }),
  // @akili-spec changes/antigravity-grok-cli — Grok CLI: the Cursor shape.
  grok: (roots) => ({
    commands: [],
    skills: [roots.skillsRoot],
    resources: path.join(roots.root, "akili"),
    legacyResources: null,
    commandsAsSkills: true,
    sharedSkillsRoot: true,
    detectByResourcesOnly: true,
  }),
  // @akili-spec changes/grokbot-target — Grok Bot: the Cursor shape (DD-1).
  // `roots.root` is the resources root itself (not <root>/akili): the two
  // roots are siblings the operator can relocate independently (FR-2).
  // ownershipRecord (DD-8) only flags the entry here; the write policy that
  // reads it lands in a later task.
  grokbot: (roots) => ({
    commands: [],
    skills: [roots.skillsRoot],
    resources: roots.root,
    legacyResources: null,
    commandsAsSkills: true,
    sharedSkillsRoot: true,
    detectByResourcesOnly: true,
    ownershipRecord: true,
  }),
};

function printHelp() {
  console.log(`AKILI-SPECS Methodology CLI

Usage:
  akili <command> [options]

Commands:
  install   Install commands, skills, and helper resources
  update    Update npm package to latest version, reinstall files, and show what changed
  doctor    Check whether expected files are installed
  list      List packaged commands, skills, and helper resources
  routing   Configure model routing: AGENTS.md ## Model Routing, native agent wrappers, .agents/model-routing.json
  check-update    Print one line if a newer version exists (--quiet: silent when current; for session hooks)
  notifications   enable | disable | status — opt-in Claude Code SessionStart hook announcing new versions
  help      Show this help

Options:
  --tool <name>        Install target: claude, opencode, antigravity, codex, cursor, grok, grokbot, both, or all.
                       "both" = Claude Code + OpenCode. "all" = all six desktop targets (not grokbot).
                       When omitted, install/update/doctor auto-detect already-installed
                       targets; if none are found they default to claude.
  --target <path>      Target config directory for selected single tool.
                       For --tool codex, cursor or grok this selects a single-root
                       sandbox layout: <path>/akili (resources) and <path>/skills (skills).
                       For --tool grokbot: <path>/workflows (skills) and <path>/akili (resources).
  --claude-target      Claude config directory. Default: ~/.claude
  --opencode-target    OpenCode config directory. Default: ~/.config/opencode
  --antigravity-target Antigravity config directory. Default: ~/.gemini
                       Skills, commands included, are read from <path>/config/skills (--local without a
                       target: ./.agents/skills). The *_workflows folders are legacy workflow folders, still written.
  --codex-target       Codex config home (resources land at <path>/akili). Default: $CODEX_HOME if set, else ~/.codex
  --codex-skills-target Codex Agent Skills root (shared with other tools). Default: ~/.agents/skills
  --cursor-target       Cursor config home (resources land at <path>/akili). Default: $CURSOR_CONFIG_DIR if set, else ~/.cursor
  --cursor-skills-target Cursor Agent Skills root (shared with other tools). Default: ~/.agents/skills
  --grok-target         Grok CLI home (resources land at <path>/akili). Default: $GROK_HOME if set, else ~/.grok
  --grok-skills-target  Grok CLI Agent Skills root (shared with other tools). Default: ~/.agents/skills
  --grokbot-target      Grok Bot workflows root (skills and commands). Default: $AKILI_GROKBOT_TARGET if set, else /home/box/agent-data/workflows
  --grokbot-resources-target Grok Bot resources root. Default: <parent of the workflows root>/akili
  --force              With install: overwrite existing files (update always does)
  --dry-run            Show what would happen without writing files
  --commands-only      Install or check only commands
  --skills-only        Install or check only skills
  --fix                Automatically fix missing files during doctor command
  --local, -l          Install locally to the current project instead of globally

Routing options (akili routing; flags pre-answer the wizard):
  --hosts <a,b>        Hosts to configure: claude, opencode, antigravity, codex, cursor, grok
  --models <host>=<id>[@T<n>[+T<m>]],...  Models for one host (repeatable; last per host wins)
  --cli <host>=<binary>  Confirmed CLI invocation for a host (repeatable)
  --wrappers yes|no    Write native agent wrappers (Step 8E); --yes without it means yes
  --t3-cross-host <host>=<other>  Dispatch a host's Reviewer (T3) to another host (repeatable)
  --antigravity-tools <a,b>  Confirmed Antigravity tool names for the Reviewer restriction
  --opencode-agent-dir <path>  OpenCode wrapper directory. Default: .opencode/agent
  --pin-reason <host>=<id>=<text>  Recorded reason for a dated model id (repeatable)
  --yes                Accept the derived mapping without the confirm prompt
  --adopt              Adopt an unfenced ## Model Routing section without asking
  --json               Print the plan result as JSON on stdout (nothing else)
  --project <path>     Project directory. Default: current directory
  --force / --dry-run  With routing: overwrite wrappers and a hand-edited fence / print the plan only
  --registry-url <url> Model registry to fetch. Default: $${URL_ENV} if set, else
                       ${DEFAULT_URL}
  --offline, --no-remote  Packaged registry only: no network or registry cache (also ${OFFLINE_ENV}=1)
                       Otherwise the newest valid of remote, package and cache
                       (~/${CACHE_FILE}) is used; a failed fetch
                       falls back. The registry: line (--json: registry) says which.

Examples:
  akili init
  akili install
  akili install --local
  akili install --tool opencode
  akili install --tool codex
  akili install --tool both --dry-run
  akili install --tool claude --target ./.claude
  akili install --tool codex --codex-target ~/.codex --codex-skills-target ~/.agents/skills
  akili install --tool cursor
  akili install --tool grok
  akili install --tool grokbot
  akili update --tool both
  akili doctor --tool all --fix
  akili doctor --tool codex
  akili doctor --tool cursor
  akili doctor --tool grok
  akili doctor --tool grokbot
  akili list
  akili notifications enable
  akili routing
  akili routing --hosts claude --models claude=opus,sonnet,haiku --cli claude=claude --wrappers yes --yes --json
  akili routing --dry-run
  akili routing --offline
`);
}

function printBanner() {
  console.log(colors.cyan + BANNER + colors.reset);
}

function fail(message) {
  console.error(`${colors.red}ERROR: ${message}${colors.reset}`);
  process.exit(1);
}

function resolveUserPath(input) {
  // Works for both ~/path (Unix) and ~\\path (Windows)
  return path.resolve(input.replace(/^~(?=$|\/|\\)/, os.homedir()));
}

// Shared --target / --<tool>-target / default resolution for a single tool: a
// single-tool --target wins outright, then an explicitly-passed --<tool>-target
// override, then the computed default (global or --local base). Parameterized
// by tool name so this is data flowing through one function, not a per-tool
// `values.tool === "<name>"` branch repeated for each target (DD-1 applied to
// arg parsing, not just the registry).
function resolveToolTarget(toolName, values, targetFlagKey, defaultPath, basePath) {
  if (values.target && values.tool === toolName) return values.target;
  return values[targetFlagKey] !== defaultPath ? values[targetFlagKey] : basePath;
}

function getArgs() {
  const options = {
    tool: { type: "string", default: "claude" },
    target: { type: "string" },
    "claude-target": { type: "string", default: defaultPaths.claude },
    "opencode-target": { type: "string", default: defaultPaths.opencode },
    "antigravity-target": { type: "string", default: defaultPaths.antigravity },
    "codex-target": { type: "string", default: defaultPaths.codex },
    "codex-skills-target": { type: "string", default: defaultPaths.codexSkills },
    "cursor-target": { type: "string", default: defaultPaths.cursor },
    "cursor-skills-target": { type: "string", default: defaultPaths.cursorSkills },
    "grok-target": { type: "string", default: defaultPaths.grok },
    "grok-skills-target": { type: "string", default: defaultPaths.grokSkills },
    "grokbot-target": { type: "string", default: defaultPaths.grokbot },
    "grokbot-resources-target": { type: "string" },
    force: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    "commands-only": { type: "boolean", default: false },
    "skills-only": { type: "boolean", default: false },
    fix: { type: "boolean", default: false },
    local: { type: "boolean", short: "l", default: false },
    quiet: { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
    // doctor --agents (persona-upgrade FR-3/FR-4): report/fix persona drift
    // against the CLI's packaged templates. `section` is repeatable so
    // --fix can name several custom-edited/unlocated ids in one run.
    agents: { type: "boolean", default: false },
    section: { type: "string", multiple: true, default: [] },
    "allow-branch": { type: "boolean", default: false },
    // routing (model-routing-configurator FR-2 / design §5.7): flags
    // pre-answer the wizard; validation lives in bin/routing.js.
    hosts: { type: "string" },
    models: { type: "string", multiple: true },
    cli: { type: "string", multiple: true },
    wrappers: { type: "string" },
    "t3-cross-host": { type: "string", multiple: true },
    "antigravity-tools": { type: "string" },
    "opencode-agent-dir": { type: "string" },
    "pin-reason": { type: "string", multiple: true },
    yes: { type: "boolean", default: false },
    adopt: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    project: { type: "string" },
    "registry-url": { type: "string" },
    offline: { type: "boolean", default: false },
    "no-remote": { type: "boolean", default: false }, // the same switch as --offline
  };

  try {
    const { values, positionals } = parseArgs({
      options,
      strict: true,
      allowPositionals: true,
    });

    let command = positionals[0] || "help";
    if (values.help) command = "help";

    if (values["commands-only"] && values["skills-only"]) {
      fail("Use only one of --commands-only or --skills-only");
    }

    if (!["claude", "opencode", "antigravity", "codex", "cursor", "grok", "grokbot", "both", "all"].includes(values.tool)) {
      fail("--tool must be one of: claude, opencode, antigravity, codex, cursor, grok, grokbot, both, all");
    }

    if (values.target && (values.tool === "both" || values.tool === "all")) {
      fail("--target can only be used with a single tool target.");
    }

    // Resolve paths
    const base = values.local ? localPaths(process.cwd()) : defaultPaths;

    // @akili-spec changes/grokbot-target — FR-2 root table: --target with
    // --tool grokbot → <p>/workflows, else an explicit --grokbot-target, else
    // the base (local or default). Resources: explicit flag, else the
    // workflows root's sibling `akili` (DD-3).
    const grokbotWorkflows = resolveUserPath(
      values.target && values.tool === "grokbot"
        ? path.join(values.target, "workflows")
        : (values["grokbot-target"] !== defaultPaths.grokbot ? values["grokbot-target"] : base.grokbot)
    );
    const grokbotResources = values["grokbot-resources-target"]
      ? resolveUserPath(values["grokbot-resources-target"])
      : path.join(path.dirname(grokbotWorkflows), "akili");

    // Whether the user explicitly passed --tool. When they did not, install/
    // update/doctor auto-detect already-installed targets instead of assuming
    // the "claude" default (see resolveTools).
    const toolExplicit =
      process.argv.includes("--tool") ||
      process.argv.some((a) => a.startsWith("--tool="));

    const args = {
      command,
      action: positionals[1] || null,
      tool: values.tool,
      toolExplicit,
      quiet: values.quiet,
      force: values.force,
      // @akili-spec changes/grokbot-target — DD-6: `--force` given on the
      // `install` command only; `update` forces writes without consent to take
      // over foreign folders. Consumed by the ownership policy (later task).
      forceExplicit: values.force && command === "install",
      dryRun: values["dry-run"],
      commandsOnly: values["commands-only"],
      skillsOnly: values["skills-only"],
      fix: values.fix,
      local: values.local,
      // @akili-spec bugfix/known-errors-round4 -- a target flag other than Grok
      // Bot's two, whose commands already carry their roots.
      customTargets: process.argv.some((a) =>
        /^--((claude|opencode|antigravity|codex|codex-skills|cursor|cursor-skills|grok|grok-skills)-)?target(=|$)/.test(a)
      ),
      agents: values.agents,
      section: values.section,
      allowBranch: values["allow-branch"],
      hosts: values.hosts,
      models: values.models,
      cli: values.cli,
      wrappers: values.wrappers,
      t3CrossHost: values["t3-cross-host"],
      antigravityTools: values["antigravity-tools"],
      opencodeAgentDir: values["opencode-agent-dir"],
      pinReason: values["pin-reason"],
      yes: values.yes,
      registryUrl: values["registry-url"],
      offline: values.offline || values["no-remote"],
      adopt: values.adopt,
      json: values.json,
      project: values.project,
      claudeTarget: resolveUserPath(resolveToolTarget("claude", values, "claude-target", defaultPaths.claude, base.claude)),
      opencodeTarget: resolveUserPath(resolveToolTarget("opencode", values, "opencode-target", defaultPaths.opencode, base.opencode)),
      antigravityTarget: resolveUserPath(resolveToolTarget("antigravity", values, "antigravity-target", defaultPaths.antigravity, base.antigravity)),
      // A custom target keeps everything inside it, so it adds no shared root.
      antigravitySharedTarget:
        values.local && !(values.target && values.tool === "antigravity") && values["antigravity-target"] === defaultPaths.antigravity
          ? base.codexSkills
          : null,
      codexTarget: resolveUserPath(resolveToolTarget("codex", values, "codex-target", defaultPaths.codex, base.codex)),
      // --target with --tool codex selects a single-root sandbox layout: resources
      // at <path>/akili (via codexTarget above) and skills at <path>/skills here —
      // see DD-2. Without --target, the two roots resolve independently.
      codexSkillsTarget: resolveUserPath(
        values.target && values.tool === "codex"
          ? path.join(values.target, "skills")
          : (values["codex-skills-target"] !== defaultPaths.codexSkills ? values["codex-skills-target"] : base.codexSkills)
      ),
      cursorTarget: resolveUserPath(resolveToolTarget("cursor", values, "cursor-target", defaultPaths.cursor, base.cursor)),
      // --target with --tool cursor selects a single-root sandbox layout: resources
      // at <path>/akili (via cursorTarget above) and skills at <path>/skills here —
      // the Codex rule (:331-337) as a second clause, not a refactor (NFR-6).
      cursorSkillsTarget: resolveUserPath(
        values.target && values.tool === "cursor"
          ? path.join(values.target, "skills")
          : (values["cursor-skills-target"] !== defaultPaths.cursorSkills ? values["cursor-skills-target"] : base.cursorSkills)
      ),
      grokTarget: resolveUserPath(resolveToolTarget("grok", values, "grok-target", defaultPaths.grok, base.grok)),
      // --target with --tool grok: the Cursor rule.
      grokSkillsTarget: resolveUserPath(
        values.target && values.tool === "grok"
          ? path.join(values.target, "skills")
          : (values["grok-skills-target"] !== defaultPaths.grokSkills ? values["grok-skills-target"] : base.grokSkills)
      ),
      grokbotTarget: grokbotWorkflows,
      grokbotResourcesTarget: grokbotResources,
    };

    return args;
  } catch (err) {
    fail(err.message);
  }
}

function ensureDirectory(dir, dryRun) {
  if (fs.existsSync(dir)) return;
  if (dryRun) {
    console.log(`  ${colors.yellow}would create dir${colors.reset} ${dir}`);
    return;
  }
  fs.mkdirSync(dir, { recursive: true });
}

function listEntries(dir, filter) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(filter)
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

function listCommands() {
  return listEntries(SOURCE_COMMANDS, (entry) => entry.isFile() && entry.name.endsWith(".md"));
}

// @akili-spec changes/akili-panel T2 (DD-1, §7.1): an entry under .claude/skills/
// is a Claude Code plugin, not a skill, when it carries .claude-plugin/plugin.json
// and no SKILL.md. Plugins install for Claude only and never count as skills.
const PLUGIN_NAME = "akili-panel";
const PLUGIN_TYPES_DIR = path.join(".claude-plugin", "types"); // generated by Claude Code, never copied (DD-16)
const PLUGIN_COMPARE_OPTIONS = { ignore: [".claude-plugin/types"] }; // compareEntry form (posix); never compared (DD-10, W-2)

function isPluginEntry(dir) {
  try {
    return fs.statSync(path.join(dir, ".claude-plugin", "plugin.json")).isFile() && !fs.existsSync(path.join(dir, "SKILL.md"));
  } catch (e) {
    return false;
  }
}

function listSkills() {
  return listEntries(SOURCE_SKILLS, (entry) => entry.isDirectory() && !isPluginEntry(path.join(SOURCE_SKILLS, entry.name)));
}

function listPlugins() {
  return listEntries(SOURCE_SKILLS, (entry) => entry.isDirectory() && isPluginEntry(path.join(SOURCE_SKILLS, entry.name)));
}

function selectedTools(args) {
  if (args.tool === "both") return ["claude", "opencode"];
  if (args.tool === "all") return [...ALL_TOOLS];
  return [args.tool];
}

const ALL_TOOLS = ["claude", "opencode", "antigravity", "codex", "cursor", "grok"];

// @akili-spec changes/grokbot-target — DD-4: auto-detection reads a wider list
// than `--tool all` acts on. ALL_TOOLS (and selectedTools/toolFlagFor) stay the
// six desktop targets.
const DETECTABLE_TOOLS = [...ALL_TOOLS, "grokbot"];

// A tool counts as installed when any of its target directories exists and is
// non-empty. Checking commands / skills / resources covers --commands-only and
// --skills-only installs too, not just full ones.
//
// The skills root of Codex, Cursor and Grok CLI (`sharedSkillsRoot`) is the exception: it is
// shared with other tools (e.g. a local Codex install populates
// `~/.agents/skills` with foreign skills too), so a non-empty skills dir is not
// evidence any of them is installed. The split is asymmetric (DD-2): Cursor and
// Grok CLI detect by their own resources root only; Codex detects by its resources root,
// or by the presence of a command skill file when no sibling tenant has files of
// its own (resources; for a local Antigravity also its command folders) — never
// the raw skills directory alone.
function isToolInstalled(tool, args) {
  const { paths } = getToolRegistryInfo(tool, args);
  if (paths.sharedSkillsRoot) {
    let resourcesNonEmpty = false;
    try {
      resourcesNonEmpty = fs.existsSync(paths.resources) && fs.readdirSync(paths.resources).length > 0;
    } catch {
      resourcesNonEmpty = false;
    }
    if (resourcesNonEmpty) return true;
    // @akili-spec changes/cursor-install-target — DD-2 (symmetric detection).
    // A tool flagged detectByResourcesOnly (Cursor, Grok CLI) is evidenced ONLY by its own
    // resources root; it never falls through to the shared command-skill probe
    // below, so a Codex-only machine's akili-* skill files never make Cursor
    // auto-detect as installed.
    if (paths.detectByResourcesOnly) return false;
    const skillDirs = Array.isArray(paths.skills) ? paths.skills : [paths.skills];
    const resolvedSkillDirs = skillDirs.map((dir) => path.resolve(dir));
    // Symmetric half: a tool WITHOUT the flag (Codex) only counts the shared
    // command-skill probe while no sibling tenant resolving to the same skills
    // root has files of its own — otherwise a Cursor-only machine's
    // command-skill files (written by the Cursor install itself) would make
    // `akili update` auto-detect Codex too. A sibling is any other tool that
    // writes this folder: a shared-root tool (evidence: its resources), or a
    // local Antigravity (also its own command folders, for --commands-only).
    const siblingResourcesPopulated = DETECTABLE_TOOLS.some((otherTool) => {
      if (otherTool === tool) return false;
      const { paths: otherPaths } = getToolRegistryInfo(otherTool, args);
      const otherShared = otherPaths.sharedSkillsRoot ? otherPaths.skills : [otherPaths.sharedRoot].filter(Boolean);
      if (!otherShared.some((dir) => resolvedSkillDirs.includes(path.resolve(dir)))) return false;
      const evidence = otherPaths.sharedRoot ? [otherPaths.resources, ...otherPaths.commands] : [otherPaths.resources];
      return evidence.some((dir) => {
        try {
          return fs.existsSync(dir) && fs.readdirSync(dir).length > 0;
        } catch {
          return false;
        }
      });
    });
    if (siblingResourcesPopulated) return false;
    return listCommands().some((cmdFile) => {
      const cmdName = cmdFile.replace(/\.md$/, "");
      return skillDirs.some((dir) => fs.existsSync(path.join(dir, cmdName, "SKILL.md")));
    });
  }
  const skillDirs = Array.isArray(paths.skills) ? paths.skills : [paths.skills];
  const dirs = [...paths.commands, ...skillDirs.filter((dir) => dir !== paths.sharedRoot), paths.resources];
  return dirs.some((dir) => {
    try {
      return fs.existsSync(dir) && fs.readdirSync(dir).length > 0;
    } catch {
      return false;
    }
  });
}

function detectInstalledTools(args) {
  return DETECTABLE_TOOLS.filter((tool) => isToolInstalled(tool, args));
}

// Resolve which tools an install/update/doctor run should act on. An explicit
// --tool always wins. Otherwise we auto-detect targets already on disk so a bare
// `akili update` refreshes every installed tool (e.g. claude AND opencode)
// instead of silently defaulting to claude only. A first-time run with nothing
// installed falls back to the default (claude). The resolved list and any
// auto-detection note are stashed on args for the summary output.
function resolveTools(args) {
  if (args.toolExplicit) {
    args.resolvedTools = selectedTools(args);
    return args.resolvedTools;
  }
  const detected = detectInstalledTools(args);
  const isJustDefault = detected.length === 1 && detected[0] === args.tool;
  if (detected.length > 0 && !isJustDefault) {
    args.autoDetected = detected;
    args.resolvedTools = detected;
    return detected;
  }
  args.resolvedTools = selectedTools(args);
  return args.resolvedTools;
}

// Map a resolved tool list back to a --tool flag value for verify hints. Returns
// null when the set is neither the full six-tool "all" set nor the Claude+
// OpenCode "both" pair — e.g. an auto-detected {claude, antigravity} pair must
// not be told to check codex, so callers fall back to one hint per tool (W-13).
function toolFlagFor(tools) {
  if (tools.length === 1) return tools[0];
  const set = new Set(tools);
  if (set.size === 2 && set.has("claude") && set.has("opencode")) return "both";
  if (set.size === ALL_TOOLS.length && ALL_TOOLS.every((t) => set.has(t))) return "all";
  return null;
}

// One or more `akili doctor --tool <x>` command strings that together verify
// exactly `tools`. A single string when `--tool all`/`--tool both` covers the
// whole set, otherwise one string per tool in resolved order.
function verifyHints(tools) {
  const flag = toolFlagFor(tools);
  return flag ? [flag] : tools;
}

// @akili-spec bugfix/known-errors-round4 -- target flags are named in words, never
// rebuilt. Printed after a block of suggested doctor commands.
function printTargetFlagNote(hints, args) {
  if (args.customTargets && hints.some((h) => h !== "grokbot")) console.log("      (add the same target flags as this run)");
}

// @akili-spec changes/grokbot-target — T4 (FR-7): the root flags that reproduce
// a grokbot run, each present only when its root differs from what the run
// would resolve without it (the default workflows root; the `akili` sibling of
// the workflows root). Empty when both roots are the defaults.
function grokbotRootFlags(workflows, resources) {
  const quote = (p) => (/\s/.test(p) ? `"${p}"` : p);
  const flags = [];
  if (workflows !== resolveUserPath(defaultPaths.grokbot)) flags.push(`--grokbot-target ${quote(workflows)}`);
  if (resources !== path.join(path.dirname(workflows), "akili")) flags.push(`--grokbot-resources-target ${quote(resources)}`);
  return flags.join(" ");
}

// `akili <verb> --tool grokbot [root flags] [tail]`, without double spaces.
function grokbotCommand(verb, workflows, resources, tail) {
  return ["akili", verb, "--tool grokbot", grokbotRootFlags(workflows, resources), tail].filter(Boolean).join(" ");
}

// The text after `akili doctor --tool ` for a verify hint: grokbot carries its
// root flags when a root is not the default; every other value carries --local.
function doctorHintFor(h, args) {
  if (h !== "grokbot") return args.local ? `${h} --local` : h; // @akili-spec bugfix/known-errors-round4
  return grokbotCommand("doctor", args.grokbotTarget, args.grokbotResourcesTarget).replace(/^akili doctor --tool /, "");
}

function shouldInclude(type, args) {
  if (args.commandsOnly) return type === "commands";
  if (args.skillsOnly) return type === "skills";
  return true;
}

function removeTargetSymlinks(sourcePath, targetPath) {
  let sourceStat = null;
  let targetStat = null;
  try {
    sourceStat = fs.lstatSync(sourcePath);
  } catch (e) {
    return; // Source does not exist
  }
  try {
    targetStat = fs.lstatSync(targetPath);
  } catch (e) {
    return; // Target does not exist
  }

  if (targetStat.isSymbolicLink()) {
    fs.rmSync(targetPath, { force: true });
  } else if (sourceStat.isDirectory() && targetStat.isDirectory()) {
    const entries = fs.readdirSync(sourcePath, { withFileTypes: true });
    for (const entry of entries) {
      removeTargetSymlinks(path.join(sourcePath, entry.name), path.join(targetPath, entry.name));
    }
  }
}

// @akili-spec changes/grokbot-target — T2 (FR-4, DD-5..DD-7, DD-10, DD-11):
// ownership of entries in a shared workflows root. The record lists entry
// NAMES (never paths) that AKILI wrote or began writing; a same-name entry
// that is not listed is foreign and is never written, unless the operator
// explicitly takes it over with `install --force`.
const OWNERSHIP_RECORD_FILE = "grokbot-owned.json";

function ownershipRecordPath(paths) {
  return path.join(paths.resources, OWNERSHIP_RECORD_FILE);
}

// Three states: absent (empty set, writes allowed), valid, invalid (empty set,
// `reason` set, writes refused). Never throws and never writes.
function readOwnership(recordPath) {
  const result = (state, names, reason) => ({ state, names, recordPath, reason });
  let raw;
  try {
    raw = fs.readFileSync(recordPath, "utf8");
  } catch (e) {
    if (e && e.code === "ENOENT") return result("absent", new Set());
    return result("invalid", new Set(), `unreadable (${(e && e.code) || e})`);
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return result("invalid", new Set(), "not valid JSON");
  }
  const shapeOk =
    data !== null &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    data.version === 1 &&
    Array.isArray(data.folders) &&
    data.folders.every((name) => typeof name === "string" && name !== "");
  if (!shapeOk) return result("invalid", new Set(), "unexpected shape (expected {version: 1, folders: [names]})");
  return result("valid", new Set(data.folders));
}

// lstat, never existsSync: a dangling symlink is an entry, not an absence (DD-7).
function classifyEntry(entryPath, ownership) {
  try {
    fs.lstatSync(entryPath);
  } catch (e) {
    if (e && (e.code === "ENOENT" || e.code === "ENOTDIR")) return "absent";
    throw e;
  }
  return ownership.state === "valid" && ownership.names.has(path.basename(entryPath)) ? "owned" : "foreign";
}

// Atomic rewrite of the whole record with `name` added. The caller holds the
// invariant that this is never reached while the record is invalid.
function recordOwned(ownership, name) {
  if (ownership.state === "invalid") {
    throw new Error(`refusing to write over the invalid ownership record ${ownership.recordPath}`);
  }
  if (ownership.names.has(name)) return;
  const names = new Set(ownership.names).add(name);
  const body = JSON.stringify({ version: 1, folders: [...names].sort() }, null, 2) + "\n";
  fs.mkdirSync(path.dirname(ownership.recordPath), { recursive: true });
  atomicWriteFileSync(ownership.recordPath, body);
  ownership.names = names;
  ownership.state = "valid";
}

// @akili-spec changes/akili-panel T2 (§7.4, P-39): atomic rewrite of the record
// without `name`. Same invariant as recordOwned: never reached while invalid.
function dropOwned(ownership, name) {
  if (ownership.state === "invalid") {
    throw new Error(`refusing to write over the invalid ownership record ${ownership.recordPath}`);
  }
  if (!ownership.names.has(name)) return;
  const names = new Set(ownership.names);
  names.delete(name);
  const body = JSON.stringify({ version: 1, folders: [...names].sort() }, null, 2) + "\n";
  atomicWriteFileSync(ownership.recordPath, body);
  ownership.names = names;
}

// Removes the entry itself: recursive for a real directory, unlink for a
// symlink or file. Never follows a link, so a symlink's target is untouched.
function removeEntryNoFollow(entryPath) {
  if (fs.lstatSync(entryPath).isDirectory()) {
    fs.rmSync(entryPath, { recursive: true });
  } else {
    fs.unlinkSync(entryPath);
  }
}

// @akili-spec changes/grokbot-target (BUG-1): an owned entry is only ever
// written into as a real directory. lstat it first; a plain file, or a dangling
// or live symlink, is removed with the no-follow helper so the write that
// follows creates a real folder and never goes through a link.
function clearNonDirectoryEntry(entryPath) {
  let st;
  try {
    st = fs.lstatSync(entryPath);
  } catch (e) {
    if (e && (e.code === "ENOENT" || e.code === "ENOTDIR")) return;
    throw e;
  }
  if (!st.isDirectory()) removeEntryNoFollow(entryPath);
}

// @akili-spec bugfix/known-errors-round4 -- FR-4: entries that are not folders.
// A link whose target does not exist. A target that cannot be read (EACCES,
// EPERM) is a live link, never a dangling one.
function isDanglingLink(p) {
  return isSymlink(p) && ["ENOENT", "ENOTDIR", "ELOOP"].includes(statErrorCode(p));
}

function statErrorCode(p) {
  try {
    fs.statSync(p);
    return null;
  } catch (e) {
    return e.code;
  }
}

// Something is at the path and it does not lead to a folder.
function blocksFolder(p) {
  try {
    fs.lstatSync(p);
  } catch (e) {
    return false;
  }
  try {
    return !fs.statSync(p).isDirectory();
  } catch (e) {
    return true;
  }
}

// A dangling link at a folder the run writes into, or above it, ends the run:
// the link is the user's (an unmounted disk) and is never removed. Entry
// folders are never checked here.
function assertNoDanglingRoot(paths, args) {
  const skillDirs = Array.isArray(paths.skills) ? paths.skills : [paths.skills];
  const roots = [];
  if (shouldInclude("commands", args)) roots.push(...paths.commands, ...(paths.commandsAsSkills ? skillDirs : []));
  if (shouldInclude("skills", args)) roots.push(...skillDirs);
  if (shouldInclude("resources", args)) roots.push(path.join(paths.resources, "scripts"), path.join(paths.resources, "templates"));
  if (paths.ownershipRecord) roots.push(paths.resources); // the record is written there on partial runs too
  for (const root of roots) {
    for (let dir = root; dir !== path.dirname(dir); dir = path.dirname(dir)) {
      if (isDanglingLink(dir)) {
        fail(`${dir} is a link to a folder that does not exist (${fs.readlinkSync(dir)}). Restore the target or remove the link, then run again.`);
      }
      const code = isSymlink(dir) && statErrorCode(dir);
      if (code) fail(`${dir} is a link that cannot be read (${code}). Restore access to its target, then run again.`);
    }
  }
}

function isRealDirectory(entryPath) {
  try {
    return fs.lstatSync(entryPath).isDirectory();
  } catch (e) {
    return true; // absent: nothing to clear or skip
  }
}

// T2b (DD-11): step (1) of a takeover. One atomic rename of the entry itself
// (a symlink moves as a link, never followed) into AKILI's own directory, so a
// failure here (EACCES, EXDEV, ...) cannot leave a half-deleted foreign entry.
function moveEntryAside(entryPath, takeoverDir, name) {
  fs.mkdirSync(takeoverDir, { recursive: true });
  const asidePath = path.join(takeoverDir, `${name}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`);
  fs.renameSync(entryPath, asidePath);
  return asidePath;
}

// The per-entry policy `copyDirectoryContents` and the command-skill loop call
// before touching `<workflows root>/<name>`. It returns one of:
//   "write"    absent: the name is recorded first (intent first, DD-10)
//   "owned"    listed in the record: today's skip-or-overwrite rules apply
//   "foreign"  exists and is not listed: skip, never write
//   "takeover" foreign + `install --force`: moved aside, then recorded; the
//              caller copies, then calls policy.finish() to delete the moved-
//              aside entry (a failure there is a warning, never an error)
//   "blocked"  the record is invalid: nothing may be written
// Side effects (move, record) happen here, in that order, and never under
// --dry-run. A throw leaves no name recorded that was not begun, and a foreign
// entry is never recorded while it still sits in the workflows root.
function makeOwnershipPolicy(ownership, args) {
  const takeoverDir = path.join(path.dirname(ownership.recordPath), ".takeover");
  let pendingAside = null;
  const policy = (name, entryPath) => {
    const state = classifyEntry(entryPath, ownership);
    if (ownership.state === "invalid") {
      if (state === "absent") return "blocked";
      return args.forceExplicit ? "blocked" : "foreign";
    }
    if (state === "owned") return "owned";
    if (state === "absent") {
      if (!args.dryRun) recordOwned(ownership, name);
      return "write";
    }
    if (!args.forceExplicit) return "foreign";
    if (!args.dryRun) {
      const asidePath = moveEntryAside(entryPath, takeoverDir, name);
      try {
        recordOwned(ownership, name);
      } catch (e) {
        // Step (2) failed after the move: put the foreign entry back so the
        // run leaves it whole in place. The path is still empty, and a rename
        // within one filesystem is atomic.
        try {
          fs.renameSync(asidePath, entryPath);
        } catch (restoreError) {
          throw new Error(
            `${e.message}; and the foreign entry could not be put back (${(restoreError && restoreError.code) || restoreError}): it is at ${asidePath}`
          );
        }
        throw e;
      }
      pendingAside = asidePath;
    }
    return "takeover";
  };
  policy.finish = () => {
    if (!pendingAside) return;
    const asidePath = pendingAside;
    pendingAside = null;
    try {
      removeEntryNoFollow(asidePath);
    } catch (e) {
      console.log(
        `  ${colors.red}warning${colors.reset} could not delete the replaced foreign entry (${(e && e.code) || e}); it may be partly removed and is kept at ${asidePath}`
      );
      return;
    }
    try {
      fs.rmdirSync(takeoverDir); // only succeeds when empty
    } catch (e) {
      // Other moved-aside entries remain
    }
  };
  return policy;
}

function logForeignSkip(entryPath, detail) {
  console.log(`  ${colors.yellow}skip foreign${colors.reset} ${entryPath}${detail ? ` ${detail}` : ""}`);
}

// @akili-spec changes/impeccable-hardening T2b (P-7 Option A)
// @akili-spec changes/nestjs-official-skills T3 (DD-5)
// @akili-spec changes/openseo-integration T4 (DD-4)
// The policy for a target WITHOUT an ownership record (Claude Code, OpenCode,
// Antigravity, Codex, Cursor, Grok CLI). It judges each name in VENDORED_ENTRIES
// (`impeccable`, the six official NestJS skills and the four bundled OpenSEO
// skills: seo-project-setup, openseo-audit, seo-report, ai-visibility-audit)
// and passes every other
// name through as "owned" so today's skip-or-overwrite rules apply unchanged.
// A vendored entry is AKILI's when the existing folder holds UPSTREAM.md (the
// marker the vendored copy ships); anything else is the developer's own
// install and is skipped whole. `install --force` takes it over: moved aside
// (one atomic rename), replaced by the copy, then the aside copy is deleted;
// policy.restore() puts it back when the copy fails. policy.detail names a
// `.nestjs-skills` folder "(installed by npx @nestjs/skills)", otherwise it
// reports the `impeccable` version.
const IMPECCABLE_ENTRY = "impeccable";
const VENDORED_ENTRIES = new Set([
  IMPECCABLE_ENTRY,
  "nestjs",
  "nestjs-auth",
  "nestjs-data",
  "nestjs-feature",
  "nestjs-production",
  "nestjs-testing",
  "seo-project-setup",
  "openseo-audit",
  "seo-report",
  "ai-visibility-audit",
]);
function makeImpeccableForeignPolicy(args, targetDir) {
  const takeoverDir = path.join(path.dirname(targetDir), ".akili-takeover");
  let pending = null; // { asidePath, entryPath }
  const policy = (name, entryPath) => {
    if (!VENDORED_ENTRIES.has(name)) return "owned";
    try {
      fs.lstatSync(entryPath);
    } catch (e) {
      if (e && (e.code === "ENOENT" || e.code === "ENOTDIR")) return "write";
      throw e;
    }
    if (fs.existsSync(path.join(entryPath, "UPSTREAM.md"))) return "owned";
    if (!args.forceExplicit) return "foreign";
    if (!args.dryRun) {
      pending = { asidePath: moveEntryAside(entryPath, takeoverDir, name), entryPath };
    }
    return "takeover";
  };
  policy.detail = (entryPath) => {
    if (fs.existsSync(path.join(entryPath, ".nestjs-skills"))) return "(installed by npx @nestjs/skills)";
    try {
      const head = fs.readFileSync(path.join(entryPath, "SKILL.md"), "utf8").split(/\r?\n/);
      if (head[0] !== "---") return "";
      for (let i = 1; i < head.length && head[i] !== "---"; i += 1) {
        const m = /^version:\s*["']?([^"'\s]+)["']?\s*$/.exec(head[i]);
        if (m) return m[1];
      }
    } catch (e) {
      // unreadable: no version
    }
    return "";
  };
  policy.finish = () => {
    if (!pending) return;
    const { asidePath } = pending;
    pending = null;
    try {
      removeEntryNoFollow(asidePath);
    } catch (e) {
      console.log(
        `  ${colors.red}warning${colors.reset} could not delete the replaced foreign entry (${(e && e.code) || e}); it may be partly removed and is kept at ${asidePath}`
      );
      return;
    }
    try {
      fs.rmdirSync(takeoverDir); // only succeeds when empty
    } catch (e) {
      // Other moved-aside entries remain
    }
  };
  policy.restore = () => {
    if (!pending) return;
    const { asidePath, entryPath } = pending;
    pending = null;
    try {
      if (fs.existsSync(entryPath) || isSymlink(entryPath)) removeEntryNoFollow(entryPath);
      fs.renameSync(asidePath, entryPath);
    } catch (e) {
      console.log(
        `  ${colors.red}warning${colors.reset} could not put the foreign entry back (${(e && e.code) || e}); it is kept at ${asidePath}`
      );
    }
  };
  return policy;
}

// @akili-spec changes/akili-panel T2 (DD-10, §7.2): composed in front of the
// inner policy. A plugin entry gets the "plugin" verdict (copyDirectoryContents
// skips it with no line, no count, no record write); every other name goes to
// the inner policy, whose .detail, .finish and .restore are forwarded.
function makePluginPolicy(inner) {
  const policy = (name, targetPath) => (isPluginEntry(path.join(SOURCE_SKILLS, name)) ? "plugin" : inner(name, targetPath));
  policy.detail = (entryPath) => (inner.detail ? inner.detail(entryPath) : "");
  policy.finish = () => {
    if (inner.finish) inner.finish();
  };
  policy.restore = () => {
    if (inner.restore) inner.restore();
  };
  return policy;
}

// Plugin copy for Claude: same skip-existing / --force rules and lines as a
// skill, but it walks the tree itself so `.claude-plugin/types` never lands (W-2).
function copyPluginTreeSync(sourcePath, targetPath, relPath) {
  if (!fs.statSync(sourcePath).isDirectory()) {
    atomicCopyFileSync(sourcePath, targetPath);
    return;
  }
  let targetStat = null;
  try {
    targetStat = fs.lstatSync(targetPath);
  } catch (e) {
    // Does not exist
  }
  if (targetStat && !targetStat.isDirectory()) fs.rmSync(targetPath, { force: true });
  fs.mkdirSync(targetPath, { recursive: true });
  for (const entry of fs.readdirSync(sourcePath, { withFileTypes: true })) {
    const rel = relPath ? path.join(relPath, entry.name) : entry.name;
    if (rel === PLUGIN_TYPES_DIR) continue;
    copyPluginTreeSync(path.join(sourcePath, entry.name), path.join(targetPath, entry.name), rel);
  }
}

// Writes only the plugin files absent at the target (never overwrites a present
// one), skipping .claude-plugin/types like copyPluginTreeSync (T3 rework, FR-4).
function copyPluginAbsentSync(sourcePath, targetPath, relPath) {
  if (relPath === PLUGIN_TYPES_DIR) return;
  if (fs.statSync(sourcePath).isDirectory()) {
    let stat = null;
    try {
      stat = fs.lstatSync(targetPath);
    } catch (e) {
      // absent
    }
    if (stat && !stat.isDirectory()) return;
    if (!stat) fs.mkdirSync(targetPath, { recursive: true });
    for (const entry of fs.readdirSync(sourcePath, { withFileTypes: true })) {
      copyPluginAbsentSync(path.join(sourcePath, entry.name), path.join(targetPath, entry.name), relPath ? path.join(relPath, entry.name) : entry.name);
    }
    return;
  }
  try {
    fs.lstatSync(targetPath);
    return; // present: never overwritten
  } catch (e) {
    atomicCopyFileSync(sourcePath, targetPath);
  }
}

function copyPlugins(targetDir, args) {
  let installed = 0;
  let overwritten = 0;
  let skipped = 0;
  let identical = 0;
  let differs = 0;
  let ensured = false;
  for (const name of listPlugins()) {
    const sourcePath = path.join(SOURCE_SKILLS, name);
    const targetPath = path.join(targetDir, name);
    let exists = true;
    try {
      fs.lstatSync(targetPath);
    } catch (e) {
      exists = false;
    }
    if (exists && !args.force) {
      const cls = compareEntry(sourcePath, targetPath, PLUGIN_COMPARE_OPTIONS);
      console.log(`  ${colors.yellow}skip existing${colors.reset} ${targetPath} ${skipClassSuffix(cls)}`);
      skipped += 1;
      if (cls.state === "identical") identical += 1;
      else differs += 1;
      continue;
    }
    if (!ensured) {
      ensureDirectory(targetDir, args.dryRun);
      ensured = true;
    }
    console.log(`  ${colors.green}${args.dryRun ? "would " : ""}${exists ? "overwrite" : "install"}${colors.reset} ${targetPath}`);
    if (!args.dryRun) {
      removeTargetSymlinks(sourcePath, targetPath);
      copyPluginTreeSync(sourcePath, targetPath, "");
    }
    if (exists) overwritten += 1;
    else installed += 1;
  }
  return { installed, overwritten, skipped, identical, differs };
}

// @akili-spec changes/akili-panel T2 (§7.4, DD-18): a leaked copy is a real
// folder named akili-panel holding .claude-plugin/plugin.json whose `name` is
// akili-panel, and no SKILL.md. Anything else of that name is foreign.
function isLeakedPlugin(entryPath) {
  try {
    if (!fs.lstatSync(entryPath).isDirectory()) return false;
    if (fs.existsSync(path.join(entryPath, "SKILL.md"))) return false;
    const manifest = JSON.parse(fs.readFileSync(path.join(entryPath, ".claude-plugin", "plugin.json"), "utf8"));
    return manifest !== null && typeof manifest === "object" && manifest.name === PLUGIN_NAME;
  } catch (e) {
    return false;
  }
}

// Removes each identified leaked copy from `targetDir`; returns how many.
// With a Grok Bot ownership record, the name is dropped from it first (so an
// interrupted run leaves a copy the next run still identifies and removes);
// an invalid record blocks the removal, as it blocks every write there.
function removeLeakedPlugin(tool, targetDir, args, ownership) {
  const entryPath = path.join(targetDir, PLUGIN_NAME);
  if (!isLeakedPlugin(entryPath)) return 0;
  if (ownership && ownership.state === "invalid") return 0;
  const note = `akili-panel (Claude Code plugin, not used by ${tool})`;
  if (args.dryRun) {
    console.log(`  ${colors.red}would remove${colors.reset} ${note}`);
    console.log(`    ${entryPath}`);
    return 1;
  }
  if (ownership) dropOwned(ownership, PLUGIN_NAME);
  fs.rmSync(entryPath, { recursive: true, force: true });
  console.log(`  ${colors.red}REMOVED${colors.reset} ${note}`);
  console.log(`    ${entryPath}`);
  return 1;
}

function isSymlink(p) {
  try {
    return fs.lstatSync(p).isSymbolicLink();
  } catch (e) {
    return false;
  }
}

function logBlocked(entryPath) {
  console.log(`  ${colors.red}blocked (invalid ownership record)${colors.reset} ${entryPath}`);
}

// @akili-spec changes/impeccable-audit-fixes/install-stale-skills — T2 (FR-2)
function skipClassSuffix(cls) {
  return cls.state === "identical" ? "(identical)" : `(differs: ${formatDiffers(cls.differing)})`;
}

function copySingleFile(sourcePath, targetPath, args) {
  ensureDirectory(path.dirname(targetPath), args.dryRun);

  let targetStat = null;
  try {
    targetStat = fs.lstatSync(targetPath);
  } catch (e) {
    // Does not exist
  }

  const exists = targetStat !== null;

  if (exists && !args.force) {
    const cls = compareEntry(sourcePath, targetPath);
    console.log(`  ${colors.yellow}skip existing${colors.reset} ${targetPath} ${skipClassSuffix(cls)}`);
    return { installed: 0, overwritten: 0, skipped: 1, identical: cls.state === "identical" ? 1 : 0, differs: cls.state === "differs" ? 1 : 0 };
  }

  const action = exists ? "overwrite" : "install";
  console.log(`  ${colors.green}${args.dryRun ? "would " : ""}${action}${colors.reset} ${targetPath}`);

  if (!args.dryRun) {
    removeTargetSymlinks(sourcePath, targetPath);
    atomicCopyFileSync(sourcePath, targetPath);
  }

  return exists
    ? { installed: 0, overwritten: 1, skipped: 0, identical: 0, differs: 0 }
    : { installed: 1, overwritten: 0, skipped: 0, identical: 0, differs: 0 };
}

// `policy` is optional (T2). Without it this behaves exactly as before and
// returns the same three counts. With it, each top-level entry is first put
// through policy(name, targetPath), and the result also carries `foreignSkipped`,
// `blocked` and `written` (the entry names written or begun).
function copyDirectoryContents(sourceDir, targetDir, args, policy) {
  // With a policy the directory is created lazily: a run that writes nothing
  // (everything foreign or blocked) must not create the workflows root.
  let ensured = !policy;
  if (!policy) ensureDirectory(targetDir, args.dryRun);

  const entries = fs.readdirSync(sourceDir, { withFileTypes: true });
  let installed = 0;
  let overwritten = 0;
  let skipped = 0;
  let identical = 0;
  let differs = 0;
  let foreignSkipped = 0;
  let blocked = 0;
  const written = [];

  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);

    let decision = null;
    if (policy) {
      decision = policy(entry.name, targetPath);
      if (decision === "plugin") continue; // silent skip: no line, no count, no write (DD-10)
      if (decision === "foreign") {
        logForeignSkip(targetPath, policy.detail ? policy.detail(targetPath) : "");
        foreignSkipped += 1;
        continue;
      }
      if (decision === "blocked") {
        logBlocked(targetPath);
        blocked += 1;
        continue;
      }
    }

    let targetStat = null;
    try {
      targetStat = fs.lstatSync(targetPath);
    } catch (e) {
      // Does not exist
    }

    const exists = targetStat !== null;
    const takeover = decision === "takeover";

    if (exists && !takeover && !args.force) {
      const cls = compareEntry(sourcePath, targetPath);
      console.log(`  ${colors.yellow}skip existing${colors.reset} ${targetPath} ${skipClassSuffix(cls)}`);
      skipped += 1;
      if (cls.state === "identical") identical += 1;
      else differs += 1;
      continue;
    }

    if (!ensured) {
      ensureDirectory(targetDir, args.dryRun);
      ensured = true;
    }

    const action = takeover ? "replace foreign" : exists ? "overwrite" : "install";
    console.log(`  ${colors.green}${args.dryRun ? "would " : ""}${action}${colors.reset} ${targetPath}`);

    if (!args.dryRun) {
      removeTargetSymlinks(sourcePath, targetPath);
      try {
        copyTreeSync(sourcePath, targetPath);
      } catch (e) {
        if (takeover && policy.restore) policy.restore(); // T2b: leave the foreign entry whole
        throw e;
      }
      if (takeover) policy.finish();
    }
    if (exists || takeover) overwritten += 1;
    else installed += 1;
    written.push(entry.name);
  }

  return policy
    ? { installed, overwritten, skipped, identical, differs, foreignSkipped, blocked, written }
    : { installed, overwritten, skipped, identical, differs };
}

// Which parsed `args` fields feed each tool's `roots` object — data, not a
// per-tool branch chain (DD-1 applied to arg → root mapping as well as the
// registry itself).
const TOOL_ROOT_ARGS = {
  claude: (args) => ({ root: args.claudeTarget }),
  opencode: (args) => ({ root: args.opencodeTarget }),
  antigravity: (args) => ({ root: args.antigravityTarget, sharedRoot: args.antigravitySharedTarget }),
  codex: (args) => ({ root: args.codexTarget, skillsRoot: args.codexSkillsTarget }),
  cursor: (args) => ({ root: args.cursorTarget, skillsRoot: args.cursorSkillsTarget }),
  grok: (args) => ({ root: args.grokTarget, skillsRoot: args.grokSkillsTarget }),
  // @akili-spec changes/grokbot-target — root = resources root, skillsRoot = workflows root
  grokbot: (args) => ({ root: args.grokbotResourcesTarget, skillsRoot: args.grokbotTarget }),
};

function getToolRegistryInfo(tool, args) {
  const roots = TOOL_ROOT_ARGS[tool](args);
  return { rootPath: roots.root, roots, paths: TOOL_REGISTRY[tool](roots) };
}

// Header string for a tool's install/doctor block. Codex has two roots (config
// home + shared skills root); every other tool has one (W-1).
function toolTargetLabel(rootPath, roots, paths) {
  return paths.sharedSkillsRoot ? `${rootPath} (skills → ${roots.skillsRoot})` : rootPath;
}

function cleanupLegacyFiles(tool, args) {
  const { paths } = getToolRegistryInfo(tool, args);
  let cleaned = 0;

  if (shouldInclude("commands", args)) {
    for (const cmdDir of paths.commands) {
      if (fs.existsSync(cmdDir)) {
        const files = fs.readdirSync(cmdDir);
        for (const file of files) {
          if (file.startsWith("sdd-") && file.endsWith(".md")) {
            const filePath = path.join(cmdDir, file);
            if (args.dryRun) {
              console.log(`  ${colors.red}would delete legacy file${colors.reset} ${filePath}`);
            } else {
              fs.rmSync(filePath, { force: true });
              console.log(`  ${colors.red}deleted legacy file${colors.reset} ${filePath}`);
            }
            cleaned++;
          }
        }
      }
    }
  }

  // Legacy-skill cleanup never runs against a shared skills root (DD-11, CS-2):
  // AKILI never owned that directory pre-Codex, so it has no legacy skills of
  // its own to remove, and a foreign tool's directory there must never be
  // touched by this loop.
  if (shouldInclude("skills", args) && !paths.sharedSkillsRoot) {
    const skillDirs = Array.isArray(paths.skills) ? paths.skills : [paths.skills];
    for (const targetSkills of skillDirs.filter((dir) => dir !== paths.sharedRoot)) {
      for (const { name: skillName, replacement } of RETIRED_SKILLS) {
        const skillDir = path.join(targetSkills, skillName);
        if (fs.existsSync(skillDir)) {
          if (args.dryRun) {
            console.log(`  ${colors.red}would delete retired skill${colors.reset} ${skillDir} (replaced by ${replacement})`);
          } else {
            fs.rmSync(skillDir, { recursive: true, force: true });
            console.log(`  ${colors.red}deleted retired skill${colors.reset} ${skillDir} (replaced by ${replacement})`);
          }
          cleaned++;
        }
      }
    }
  }

  if (shouldInclude("resources", args)) {
    if (paths.legacyResources && fs.existsSync(paths.legacyResources)) {
      if (args.dryRun) {
        console.log(`  ${colors.red}would delete legacy directory${colors.reset} ${paths.legacyResources}`);
      } else {
        fs.rmSync(paths.legacyResources, { recursive: true, force: true });
        console.log(`  ${colors.red}deleted legacy directory${colors.reset} ${paths.legacyResources}`);
      }
      cleaned++;
    }
  }

  return cleaned;
}

function installTool(tool, args) {
  const { rootPath, roots, paths } = getToolRegistryInfo(tool, args);

  let installed = 0;
  let overwritten = 0;
  let skipped = 0;
  let identical = 0;
  let differs = 0;
  let foreignSkipped = 0;
  let blocked = 0;

  assertNoDanglingRoot(paths, args); // @akili-spec bugfix/known-errors-round4
  console.log(`\n${colors.cyan}${tool.toUpperCase()} target: ${toolTargetLabel(rootPath, roots, paths)}${colors.reset}`);

  const cleaned = cleanupLegacyFiles(tool, args);
  if (cleaned > 0 && !args.dryRun) {
    console.log(`  ${colors.green}Legacy cleanup complete.${colors.reset}`);
  }

  // @akili-spec changes/grokbot-target — T2: a tool with an ownership record
  // gets a per-entry policy for every skill and command-skill it writes.
  let ownership = null;
  let policy = null;
  if (paths.ownershipRecord) {
    ownership = readOwnership(ownershipRecordPath(paths));
    policy = makeOwnershipPolicy(ownership, args);
    if (ownership.state === "invalid") {
      console.log(
        `  ${colors.red}warning${colors.reset} ownership record ${ownership.recordPath} is ${ownership.reason}; it is left untouched and nothing is written into ${roots.skillsRoot}.`
      );
      console.log(
        `  To recover: restore the record; or run ${colors.cyan}${grokbotCommand("doctor", roots.skillsRoot, paths.resources)}${colors.reset} first to see which same-name entries belong to other authors, then delete the record and run ${colors.cyan}${grokbotCommand("install", roots.skillsRoot, paths.resources, "--force")}${colors.reset}, knowing that every AKILI-named entry will be replaced.`
      );
    }
  }

  const add = (result) => {
    installed += result.installed;
    overwritten += result.overwritten;
    skipped += result.skipped;
    identical += result.identical || 0;
    differs += result.differs || 0;
    foreignSkipped += result.foreignSkipped || 0;
    blocked += result.blocked || 0;
  };

  if (shouldInclude("commands", args)) {
    for (const targetCommands of paths.commands) {
      add(copyDirectoryContents(SOURCE_COMMANDS, targetCommands, args));
    }
    if (paths.commandsAsSkills) {
      const skillDirs = Array.isArray(paths.skills) ? paths.skills : [paths.skills];
      for (const cmdFile of listCommands()) {
        const cmdName = cmdFile.replace(/\.md$/, "");
        for (const targetSkills of skillDirs) {
          const entryDir = path.join(targetSkills, cmdName);
          if (policy) {
            const decision = policy(cmdName, entryDir);
            if (decision === "foreign") {
              logForeignSkip(entryDir);
              foreignSkipped += 1;
              continue;
            }
            if (decision === "blocked") {
              logBlocked(entryDir);
              blocked += 1;
              continue;
            }
            if (decision === "takeover") {
              console.log(`  ${colors.green}${args.dryRun ? "would " : ""}replace foreign${colors.reset} ${entryDir}`);
            }
            // @akili-spec changes/grokbot-target (BUG-1): an owned entry that is not a
            // real directory is overwritten only under --force/update (FR-4: install =
            // skip); plain install leaves it alone, as the skill side does.
            if (decision === "owned" && !isRealDirectory(entryDir)) {
              if (!args.force) {
                console.log(`  ${colors.yellow}skip existing${colors.reset} ${entryDir} (differs: SKILL.md)`);
                skipped += 1;
                differs += 1;
                continue;
              }
              if (!args.dryRun) clearNonDirectoryEntry(entryDir);
            }
          } else if (blocksFolder(entryDir)) {
            // @akili-spec bugfix/known-errors-round4 -- as for a skill folder:
            // plain install skips it, --force and update replace it.
            if (!args.force) {
              console.log(`  ${colors.yellow}skip existing${colors.reset} ${entryDir} (differs: SKILL.md)`);
              skipped += 1;
              differs += 1;
              continue;
            }
            if (!args.dryRun) clearNonDirectoryEntry(entryDir);
          }
          add(copySingleFile(path.join(SOURCE_COMMANDS, cmdFile), path.join(entryDir, "SKILL.md"), args));
          if (policy) policy.finish();
        }
      }
    }
  }

  if (shouldInclude("skills", args)) {
    const skillDirs = Array.isArray(paths.skills) ? paths.skills : [paths.skills];
    for (const targetSkills of skillDirs) {
      // @akili-spec changes/impeccable-hardening T2b: no ownership record -> judge only the vendored entries.
      // @akili-spec changes/nestjs-official-skills T3 (DD-5): VENDORED_ENTRIES = impeccable + six NestJS skills.
      // @akili-spec changes/openseo-integration T4 (DD-4): plus the four bundled OpenSEO skills.
      const skillsPolicy = makePluginPolicy(policy || makeImpeccableForeignPolicy(args, targetSkills));
      if (tool !== "claude") removeLeakedPlugin(tool, targetSkills, args, ownership);
      add(copyDirectoryContents(SOURCE_SKILLS, targetSkills, args, skillsPolicy));
      if (tool === "claude") add(copyPlugins(targetSkills, args));
    }
  }

  if (shouldInclude("resources", args)) {
    for (const scriptName of RESOURCE_SCRIPTS) {
      add(
        copySingleFile(
          path.join(SOURCE_SCRIPTS, scriptName),
          path.join(paths.resources, "scripts", scriptName),
          args
        )
      );
    }

    for (const templateName of AGENT_TEMPLATES) {
      add(
        copySingleFile(
          path.join(SOURCE_TEMPLATES, templateName),
          path.join(paths.resources, "templates", templateName),
          args
        )
      );
    }

    // DD-11: digests.json ships beside the four templates, as one more
    // resource file — AGENT_TEMPLATES itself stays the fixed four-name list.
    add(
      copySingleFile(
        path.join(SOURCE_TEMPLATES, "digests.json"),
        path.join(paths.resources, "templates", "digests.json"),
        args
      )
    );

    add(copySingleFile(SOURCE_MCP_EXAMPLE, path.join(paths.resources, ".mcp.json.example"), args));
  }

  return {
    rootPath,
    installed,
    overwritten,
    skipped,
    identical,
    differs,
    cleaned,
    foreignSkipped,
    blocked,
    recordInvalid: ownership !== null && ownership.state === "invalid",
  };
}

// Package managers to probe, preferring the one that invoked this process
// (npm/pnpm/yarn set npm_config_user_agent when running bins via npx / pnpm dlx / exec).
function packageManagerOrder() {
  const ua = process.env.npm_config_user_agent || "";
  return ua.startsWith("pnpm") ? ["pnpm", "npm"] : ["npm", "pnpm"];
}

// Detect how akili-specs is installed: { type: "global" | "local" | "npx", pm: "npm" | "pnpm" }.
// pnpm keeps its own global tree, so each manager must be probed separately.
function detectInstallType() {
  const managers = packageManagerOrder();

  for (const pm of managers) {
    try {
      const globalList = execCliSync(pm, ["list", "-g", "akili-specs", "--depth=0"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      if (globalList.includes("akili-specs")) return { type: "global", pm };
    } catch (e) {}
  }

  for (const pm of managers) {
    try {
      const localList = execCliSync(pm, ["list", "akili-specs", "--depth=0"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      if (localList.includes("akili-specs")) return { type: "local", pm };
    } catch (e) {}
  }

  return { type: "npx", pm: managers[0] };
}

// Resolve the installed akili-specs package directory (global or local) after an update.
// Returns the absolute path to the package root, or null if it cannot be found.
function resolveInstalledPackageDir(install) {
  try {
    const args = install.type === "global" ? ["root", "-g"] : ["root"];
    const root = execCliSync(install.pm, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (root) {
      const dir = path.join(root, "akili-specs");
      if (fs.existsSync(path.join(dir, "package.json"))) return dir;
    }
  } catch (e) {}
  return null;
}

// Read the version from an installed package's package.json.
function readInstalledVersion(packageDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(packageDir, "package.json"), "utf8")).version;
  } catch (e) {
    return null;
  }
}

// Parse CHANGELOG.md and return the raw text of every version section strictly
// newer than `fromVersion` up to and including `toVersion`. Sections look like
// `## [X.Y.Z] - date`. Returns an array of { version, body } newest-first.
function changelogSectionsBetween(changelogPath, fromVersion, toVersion) {
  let text;
  try {
    text = fs.readFileSync(changelogPath, "utf8");
  } catch (e) {
    return [];
  }

  const lines = text.split("\n");
  const sections = [];
  let current = null;

  // Versions can come from the update cache or the registry: a non-string
  // compares as "not newer" instead of throwing.
  const isNewer = (a, b) =>
    typeof a === "string" &&
    typeof b === "string" &&
    a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }) > 0;

  for (const line of lines) {
    const match = line.match(/^##\s+\[([^\]]+)\]/);
    if (match) {
      if (current) sections.push(current);
      current = { version: match[1], bodyLines: [] };
    } else if (current) {
      current.bodyLines.push(line);
    }
  }
  if (current) sections.push(current);

  return sections
    .filter((s) => /^\d+\.\d+\.\d+/.test(s.version)) // skip "Unreleased"
    .filter((s) => {
      const newerThanFrom = !fromVersion || isNewer(s.version, fromVersion);
      const notNewerThanTo = !toVersion || !isNewer(s.version, toVersion);
      return newerThanFrom && notNewerThanTo;
    })
    .map((s) => ({ version: s.version, body: s.bodyLines.join("\n").trim() }));
}

// Print a concise summary of what changed between two versions, sourced from the
// installed package's CHANGELOG.md.
function printUpdateChangeSummary(packageDir, fromVersion, toVersion) {
  if (!packageDir || !fromVersion || !toVersion) return;

  if (fromVersion === toVersion) {
    console.log(
      `\n${colors.cyan}Already on the latest version (${toVersion}). No changelog to show.${colors.reset}`
    );
    return;
  }

  const changelogPath = path.join(packageDir, "CHANGELOG.md");
  const sections = changelogSectionsBetween(changelogPath, fromVersion, toVersion);

  console.log(
    `\n${colors.cyan}What changed (${fromVersion} → ${toVersion}):${colors.reset}`
  );

  if (sections.length === 0) {
    console.log(`  (No changelog entries found for this range.)`);
    return;
  }

  for (const section of sections) {
    console.log(`\n${colors.green}v${section.version}${colors.reset}`);
    const body = section.body || "  (No details recorded.)";
    // Indent each line slightly for readability.
    console.log(
      body
        .split("\n")
        .map((l) => (l.length ? `  ${l}` : l))
        .join("\n")
    );
  }
}

function runUpdate(args) {
  const install = detectInstallType();

  console.log(
    `\n${colors.cyan}Detected installation type: ${install.type}${install.type === "npx" ? "" : ` (${install.pm})`}${colors.reset}`
  );

  if (install.type === "npx") {
    console.log(`\n${colors.yellow}You are running via a package runner (npx / pnpm dlx). No persistent installation to update.${colors.reset}`);
    console.log(`To install globally: ${colors.cyan}npm install -g akili-specs${colors.reset} or ${colors.cyan}pnpm add -g akili-specs${colors.reset}`);
    console.log(`To install locally:  ${colors.cyan}npm install akili-specs${colors.reset} or ${colors.cyan}pnpm add akili-specs${colors.reset}`);
    return;
  }

  // Capture the version before updating so we can show what changed afterward.
  const versionBefore = currentVersion;

  const updateArgs =
    install.pm === "pnpm"
      ? install.type === "global"
        ? ["add", "-g", "akili-specs@latest"]
        : ["add", "akili-specs@latest"]
      : install.type === "global"
        ? ["install", "-g", "akili-specs@latest"]
        : ["install", "akili-specs@latest"];

  // @akili-spec bugfix/update-dry-run — a preview never reaches the package call.
  if (args.dryRun) {
    const command = `${install.pm} ${updateArgs.join(" ")}`;
    console.log(`\n${colors.yellow}Dry run: the package was not updated.${colors.reset} A real run would run: ${command}`);
    console.log(`The file preview below comes from the running version (v${currentVersion}); the new version may differ.`);
    args.force = true;
    runInstall(args);
    console.log(`\n${colors.cyan}${"─".repeat(56)}${colors.reset}`);
    console.log(`${colors.cyan}Update Summary${colors.reset} ${colors.yellow}(dry run)${colors.reset}`);
    console.log(`  Package: not updated (would run: ${command})`);
    console.log(`  Files: none written; preview for ${args.resolvedTools.join(", ")}`);
    return;
  }

  console.log(`\n${colors.yellow}Updating package via ${install.pm}...${colors.reset}`);

  try {
    execCliSync(install.pm, updateArgs, { stdio: "inherit" });

    console.log(`\n${colors.green}Package updated successfully via ${install.pm}.${colors.reset}`);
  } catch (e) {
    console.error(`\n${colors.red}Failed to update package (ran: ${install.pm} ${updateArgs.join(" ")}).${colors.reset}`);
    process.exit(1);
  }

  console.log(`\n${colors.yellow}Reinstalling files with --force...${colors.reset}`);
  args.force = true;
  runInstall(args);

  // After reinstalling, read the freshly installed version and show the changelog
  // between the old and new versions. The running process still has the old code
  // loaded, so we read version + CHANGELOG from the installed package on disk.
  const packageDir = resolveInstalledPackageDir(install);
  const versionAfter = packageDir ? readInstalledVersion(packageDir) : null;
  printUpdateChangeSummary(packageDir, versionBefore, versionAfter);

  console.log(`\n${colors.cyan}${"─".repeat(56)}${colors.reset}`);
  console.log(`${colors.cyan}Update Summary${colors.reset}`);
  const installLabel = `${install.type} install via ${install.pm}`;
  if (versionAfter && versionAfter !== versionBefore) {
    console.log(`  Package: ${versionBefore} → ${colors.green}${versionAfter}${colors.reset} (${installLabel})`);
  } else if (versionAfter) {
    console.log(`  Package: already up to date at ${colors.green}v${versionAfter}${colors.reset} (${installLabel})`);
  } else {
    console.log(`  Package: updated from v${versionBefore} (${installLabel}; new version could not be read)`);
  }
  const updatedTools = args.resolvedTools || selectedTools(args);
  console.log(`  Files: reinstalled with --force for ${updatedTools.join(", ")}${args.autoDetected ? " (auto-detected)" : ""}${args.foreignSkipped > 0 ? ` (${args.foreignSkipped} foreign skipped${updatedTools.includes("grokbot") ? " for grokbot" : ""})` : ""} (see Install Summary above)`);
  const updateHints = verifyHints(updatedTools).map((h) => `akili doctor --tool ${doctorHintFor(h, args)}`);
  if (updateHints.length === 1) {
    console.log(`  Verify: ${colors.cyan}${updateHints[0]}${colors.reset}`);
  } else {
    console.log(`  Verify: ${updateHints.map((h) => colors.cyan + h + colors.reset).join(" ; ")}`);
  }
  printTargetFlagNote(updatedTools, args);
}

function isUnderHome(p) {
  if (typeof p !== "string") return false;
  const home = path.resolve(os.homedir());
  const rel = path.relative(home, path.resolve(p));
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function summaryCounts(result) {
  return `${colors.green}installed ${result.installed}${colors.reset} | overwritten ${result.overwritten} | ${colors.yellow}skipped ${result.skipped}${colors.reset}${result.skipped > 0 ? ` (identical ${result.identical}, differs ${result.differs})` : ""}${result.cleaned ? ` | legacy cleaned ${result.cleaned}` : ""}`;
}

function runInstall(args) {
  const tools = resolveTools(args);
  if (args.autoDetected) {
    console.log(
      `\n${colors.cyan}Auto-detected installed target(s): ${args.autoDetected.join(", ")}${colors.reset}`
    );
    console.log(
      `  Refreshing all detected targets. Pass ${colors.yellow}--tool <name>${colors.reset} to override.`
    );
  }
  const results = [];

  for (const tool of tools) {
    results.push({ tool, ...installTool(tool, args) });
  }

  const totals = results.reduce(
    (acc, r) => ({
      installed: acc.installed + r.installed,
      overwritten: acc.overwritten + r.overwritten,
      skipped: acc.skipped + r.skipped,
      identical: acc.identical + r.identical,
      differs: acc.differs + r.differs,
      cleaned: acc.cleaned + r.cleaned,
      foreignSkipped: acc.foreignSkipped + r.foreignSkipped,
    }),
    { installed: 0, overwritten: 0, skipped: 0, identical: 0, differs: 0, cleaned: 0, foreignSkipped: 0 }
  );
  // @akili-spec changes/grokbot-target — T2: runUpdate and the next-steps
  // block (T4) read the total of foreign entries left alone.
  args.foreignSkipped = totals.foreignSkipped;

  console.log(`\n${colors.cyan}${"─".repeat(56)}${colors.reset}`);
  console.log(`${colors.cyan}Install Summary${colors.reset} — akili-specs v${currentVersion}${args.dryRun ? ` ${colors.yellow}(dry-run: no files were written)${colors.reset}` : ""}`);
  for (const r of results) {
    console.log(`  ${r.tool.toUpperCase().padEnd(12)} ${summaryCounts(r)}`);
    console.log(`  ${"".padEnd(12)} → ${r.rootPath}`);
  }
  if (results.length > 1) {
    console.log(`  ${"TOTAL".padEnd(12)} ${summaryCounts(totals)}`);
  }
  // @akili-spec changes/impeccable-audit-fixes/install-stale-skills — T2 (FR-4)
  if (!args.local && results.some((r) => isUnderHome(r.rootPath))) {
    console.log(`  Home: ${os.homedir()}`);
  }

  console.log(`\n${colors.cyan}Next steps:${colors.reset}`);
  if (totals.differs > 0 && !args.force) {
    console.log(`  - ${totals.differs} existing ${totals.differs === 1 ? "entry differs" : "entries differ"} from the package (stale or locally edited): run ${colors.cyan}akili update${colors.reset} or ${colors.cyan}akili install --force${colors.reset} to replace them (with the same --tool, --local and --target flags as this run).`);
  } else if (totals.skipped > 0 && !args.force) {
    console.log(`  - ${totals.skipped} existing ${totals.skipped === 1 ? "entry already matches" : "entries already match"} the package.`);
  }
  if (tools.includes("antigravity") && !args.dryRun) {
    console.log(`  - In ${colors.cyan}Antigravity${colors.reset} commands are skills, typed ${colors.cyan}/akili-<name>${colors.reset}; ${colors.cyan}/skills reload${colors.reset} refreshes a running session.`);
  }
  if (tools.includes("opencode") && !args.dryRun) {
    console.log(`  - Restart ${colors.cyan}OpenCode${colors.reset} for installed commands and skills to be loaded.`);
  }
  if (tools.includes("codex") && !args.dryRun) {
    console.log(`  - Restart ${colors.cyan}Codex${colors.reset} or open a new chat for installed commands and skills to be loaded.`);
  }
  if (tools.includes("cursor") && !args.dryRun) {
    console.log(`  - Restart ${colors.cyan}Cursor${colors.reset} or open a new chat for installed commands and skills to be loaded.`);
  }
  if (tools.includes("grok") && !args.dryRun) {
    console.log(`  - Restart ${colors.cyan}Grok CLI${colors.reset} or open a new session for installed commands and skills to be loaded.`);
  }
  // @akili-spec changes/grokbot-target — T4 (FR-7): where Grok Bot reads, the
  // foreign skips, and the explicit takeover command with this run's roots.
  if (tools.includes("grokbot") && !args.dryRun) {
    console.log(`  - Grok Bot reads skills from ${colors.cyan}${args.grokbotTarget}${colors.reset}; it must be configured to read that directory.`);
    if (totals.foreignSkipped > 0) {
      console.log(`  - ${totals.foreignSkipped} foreign ${totals.foreignSkipped === 1 ? "entry" : "entries"} skipped (not AKILI's, left untouched). To replace ${totals.foreignSkipped === 1 ? "it" : "them"} with AKILI's copies, run ${colors.cyan}${grokbotCommand("install", args.grokbotTarget, args.grokbotResourcesTarget, "--force")}${colors.reset}.`);
    }
  }
  if (args.dryRun) {
    console.log(`  - Re-run without ${colors.yellow}--dry-run${colors.reset} to apply the changes above.`);
  } else {
    const installHints = verifyHints(tools).map((h) => `akili doctor --tool ${doctorHintFor(h, args)}`);
    if (installHints.length === 1) {
      console.log(`  - Verify the installation with ${colors.cyan}${installHints[0]}${colors.reset}.`);
    } else {
      console.log(`  - Verify the installation with:`);
      for (const h of installHints) {
        console.log(`      ${colors.cyan}${h}${colors.reset}`);
      }
    }
    printTargetFlagNote(tools, args);
    console.log(`  - Optional: ${colors.cyan}akili notifications enable${colors.reset} to hear about new versions at Claude Code session start.`);
  }

  // @akili-spec changes/grokbot-target — T2 (FR-4 *Invalid record*): a blocked
  // run is reported and exits non-zero, after its output is complete.
  if (results.some((r) => r.recordInvalid)) {
    process.exitCode = 1;
  }
}

function runList() {
  const commands = listCommands();
  const skills = listSkills();
  const plugins = listPlugins();
  console.log(`\n${colors.cyan}Commands:${colors.reset}`);
  commands.forEach((name) => console.log(`  ${name.replace(/\.md$/, "")}`));

  console.log(`\n${colors.cyan}Skills:${colors.reset}`);
  skills.forEach((name) => console.log(`  ${name}`));

  // @akili-spec changes/akili-panel T3 (DD-11, FR-3): plugin entries are not skills.
  console.log(`\n${colors.cyan}Plugins:${colors.reset}`);
  plugins.forEach((name) => console.log(`  ${name}`));

  console.log(`\n${colors.cyan}Resources:${colors.reset}`);
  RESOURCE_SCRIPTS.forEach((name) => console.log(`  ${formatPath(path.join("scripts", name))}`));
  AGENT_TEMPLATES.forEach((name) => console.log(`  ${formatPath(path.join("templates", name))}`));
  console.log(`  ${formatPath(path.join("templates", "digests.json"))}`);
  console.log("  .mcp.json.example");

  const resourceCount = RESOURCE_SCRIPTS.length + AGENT_TEMPLATES.length + 1 /* digests.json */ + 1 /* .mcp.json.example */;
  console.log(`\n${colors.cyan}Summary:${colors.reset} ${commands.length} commands | ${skills.length} skills | ${plugins.length} ${plugins.length === 1 ? "plugin" : "plugins"} | ${resourceCount} resources (akili-specs v${currentVersion})`);
}

function hasInstalledCommand(targetCommandsList, skillDirsList, name) {
  for (const targetCommands of targetCommandsList) {
    if (fs.existsSync(path.join(targetCommands, name))) {
      return true;
    }
  }
  const cmdName = name.replace(/\.md$/, "");
  for (const targetSkills of skillDirsList) {
    if (fs.existsSync(path.join(targetSkills, cmdName, "SKILL.md"))) {
      return true;
    }
  }
  return false;
}

function hasInstalledSkill(skillDirsList, skill) {
  for (const targetSkills of skillDirsList) {
    if (fs.existsSync(path.join(targetSkills, skill, "SKILL.md"))) {
      return true;
    }
  }
  return false;
}

function doctorTool(tool, args) {
  const { rootPath, roots, paths } = getToolRegistryInfo(tool, args);
  const skillDirs = Array.isArray(paths.skills) ? paths.skills : [paths.skills];
  let okCount = 0;
  let missing = 0;
  let fixed = 0;
  let foreign = 0;
  let differs = 0;

  if (args.fix) assertNoDanglingRoot(paths, args); // @akili-spec bugfix/known-errors-round4
  console.log(`\n${colors.cyan}Checking ${tool.toUpperCase()}: ${toolTargetLabel(rootPath, roots, paths)}${colors.reset}`);

  // @akili-spec changes/grokbot-target — T3 (FR-4, FR-5, DD-7, DD-9): a tool
  // with an ownership record classifies each entry (lstat, never existsSync)
  // before the OK/MISSING check. FOREIGN is counted apart from `missing`, and
  // `--fix` writes only absent entries and owned entries missing SKILL.md.
  let ownership = null;
  if (paths.ownershipRecord) {
    ownership = readOwnership(ownershipRecordPath(paths));
    if (ownership.state === "invalid") {
      console.log(
        `  ${colors.red}warning${colors.reset} ownership record ${ownership.recordPath} is ${ownership.reason}; nothing is written into ${roots.skillsRoot} while it is invalid.`
      );
    }
  }
  // Returns true when the entry was handled here (ownership-managed tools).
  // @akili-spec changes/impeccable-audit-fixes/install-stale-skills T3 (FR-3,
  // DD-5): a present entry whose bytes differ from the package is a warning.
  // It is counted apart from `ok`, never from `missing`, and --fix never
  // writes it. `compare()` returns the compareEntry result.
  const reportPresent = (label, compare, suffix) => {
    const result = compare();
    if (result.state === "differs") {
      differs += 1;
      console.log(`  ${colors.yellow}DIFFERS${colors.reset} ${label} (${formatDiffers(result.differing)})`);
    } else {
      okCount += 1;
      console.log(`  ${colors.green}OK${colors.reset} ${label}${suffix || ""}`);
    }
  };
  // Folds the per-location results of one entry into one, prefixing each name
  // with its location index (1-based, in the registry's order) when more than
  // one location holds the entry.
  const mergeLocations = (located) => {
    const differing = [];
    for (const { index, result } of located) {
      for (const name of result.differing) differing.push(located.length > 1 ? `${index + 1}:${name}` : name);
    }
    return { state: differing.length ? "differs" : "identical", differing };
  };
  const checkOwnedEntry = (label, name, restore, compare) => {
    if (!ownership) return false;
    const entryPath = path.join(skillDirs[0], name);
    const state = classifyEntry(entryPath, ownership);
    if (state === "foreign") {
      console.log(`  ${colors.yellow}FOREIGN${colors.reset} ${label}`);
      foreign += 1;
    } else if (state === "owned" && fs.existsSync(path.join(entryPath, "SKILL.md"))) {
      reportPresent(label, () => compare(entryPath));
    } else if (!args.fix) {
      console.log(`  ${colors.red}MISSING${colors.reset} ${label}`);
      missing += 1;
    } else if (ownership.state === "invalid") {
      console.log(`  ${colors.red}BLOCKED${colors.reset} ${label} (invalid ownership record; nothing is written)`);
      missing += 1;
    } else {
      recordOwned(ownership, name);
      clearNonDirectoryEntry(entryPath); // @akili-spec changes/grokbot-target (BUG-1)
      restore(entryPath);
      console.log(`  ${colors.cyan}FIXED${colors.reset} ${label}`);
      fixed += 1;
    }
    return true;
  };

  // @akili-spec changes/antigravity-grok-cli — FR-4: repair in a tool with a
  // discovery root. A dangling link holds no file, so replacing it changes none;
  // FIXED is claimed only when the discovery root then has the entry.
  const dropDanglingLink = (file) => {
    if (isDanglingLink(file)) fs.unlinkSync(file);
  };
  const notRepaired = (label, root) => {
    console.log(`  ${colors.red}MISSING${colors.reset} ${label} (not repaired: something else is at its path in ${root})`);
    missing += 1;
  };
  // @akili-spec bugfix/known-errors-round4 -- FR-4: before anything is copied
  // into entry `name`, removes a dangling link in each skills root. Returns a
  // root where something else is still at the entry's path, else null.
  const clearEntry = (name) => {
    let blockedRoot = null;
    for (const dir of skillDirs) {
      const entry = path.join(dir, name);
      dropDanglingLink(entry);
      if (blocksFolder(entry)) blockedRoot = dir;
    }
    return blockedRoot;
  };
  const reportRepair = (label, name) => {
    if (hasInstalledSkill([paths.discoveryRoot], name)) {
      console.log(`  ${colors.cyan}FIXED${colors.reset} ${label}`);
      fixed += 1;
    } else {
      notRepaired(label, paths.discoveryRoot);
    }
  };

  if (shouldInclude("commands", args)) {
    console.log(`\n${colors.yellow}Commands:${colors.reset}`);
    for (const command of listCommands()) {
      const cmdEntry = command.replace(/\.md$/, "");
      if (
        checkOwnedEntry(command, cmdEntry, (entryPath) =>
          copySingleFile(path.join(SOURCE_COMMANDS, command), path.join(entryPath, "SKILL.md"), { force: true, dryRun: false }),
          (entryPath) => compareEntry(path.join(SOURCE_COMMANDS, command), path.join(entryPath, "SKILL.md"))
        )
      ) {
        continue;
      }
      // @akili-spec changes/antigravity-grok-cli — FR-4: a tool with a
      // discovery root is judged by it alone.
      const ok = paths.discoveryRoot
        ? hasInstalledSkill([paths.discoveryRoot], cmdEntry)
        : hasInstalledCommand(paths.commands, skillDirs, command);
      const locations = paths.commands.map((dir) => path.join(dir, command));
      if (paths.commandsAsSkills) locations.push(...skillDirs.map((dir) => path.join(dir, cmdEntry, "SKILL.md")));
      if (ok) {
        reportPresent(command, () =>
          mergeLocations(
            locations
              .map((target, index) => ({ target, index }))
              .filter(({ target }) => fs.existsSync(target))
              .map(({ target, index }) => ({ index, result: compareEntry(path.join(SOURCE_COMMANDS, command), target) }))
          )
        );
      } else {
        const blockedRoot = args.fix && paths.commandsAsSkills ? clearEntry(cmdEntry) : null;
        if (args.fix && paths.discoveryRoot) {
          // every location that lacks it, never over an existing entry
          for (const target of locations) {
            dropDanglingLink(target);
            const dir = path.dirname(target);
            if (fs.existsSync(target) || blocksFolder(dir)) continue;
            copySingleFile(path.join(SOURCE_COMMANDS, command), target, { force: false, dryRun: false });
          }
          reportRepair(command, cmdEntry);
        } else if (blockedRoot) {
          notRepaired(command, blockedRoot);
        } else if (args.fix) {
          // No paths.commands[0] access when the tool has no raw commands dir
          // (Codex: `commands: []`) — that indexed access on an empty array is
          // undefined, and path.join(undefined, ...) throws (CS-1).
          if (paths.commands.length > 0) {
            const targetPath = path.join(paths.commands[0], command);
            copySingleFile(path.join(SOURCE_COMMANDS, command), targetPath, { force: true, dryRun: false });
          }
          if (paths.commandsAsSkills) {
            const cmdName = command.replace(/\.md$/, "");
            for (const targetSkills of skillDirs) {
              copySingleFile(path.join(SOURCE_COMMANDS, command), path.join(targetSkills, cmdName, "SKILL.md"), { force: true, dryRun: false });
            }
          }
          console.log(`  ${colors.cyan}FIXED${colors.reset} ${command}`);
          fixed += 1;
        } else {
          console.log(`  ${colors.red}MISSING${colors.reset} ${command}`);
          missing += 1;
        }
      }
    }
  }

  if (shouldInclude("skills", args)) {
    console.log(`\n${colors.yellow}Skills:${colors.reset}`);
    for (const skill of listSkills()) {
      if (
        checkOwnedEntry(skill, skill, (entryPath) =>
          copyDirectoryContents(path.join(SOURCE_SKILLS, skill), entryPath, { force: true, dryRun: false }),
          (entryPath) => compareEntry(path.join(SOURCE_SKILLS, skill), entryPath)
        )
      ) {
        continue;
      }
      const ok = hasInstalledSkill(paths.discoveryRoot ? [paths.discoveryRoot] : skillDirs, skill);
      if (ok) {
        // DD-8: install and update never replace a vendored entry (`impeccable/` or
        // a NestJS skill or a bundled OpenSEO skill) without UPSTREAM.md, so a DIFFERS there could never
        // clear: it is not compared.
        let notCompared = false;
        const located = [];
        skillDirs.forEach((dir, index) => {
          const entryPath = path.join(dir, skill);
          if (!fs.existsSync(entryPath)) return;
          if (VENDORED_ENTRIES.has(skill) && !fs.existsSync(path.join(entryPath, "UPSTREAM.md"))) {
            notCompared = true;
            return;
          }
          located.push({ index, result: compareEntry(path.join(SOURCE_SKILLS, skill), entryPath) });
        });
        reportPresent(skill, () => mergeLocations(located), notCompared ? " (not AKILI's copy; not compared)" : "");
      } else {
        const blockedRoot = args.fix ? clearEntry(skill) : null;
        if (blockedRoot && !paths.discoveryRoot) {
          notRepaired(skill, blockedRoot);
        } else if (args.fix) {
          for (const targetSkills of skillDirs) {
            const from = path.join(SOURCE_SKILLS, skill);
            const to = path.join(targetSkills, skill);
            if (!paths.discoveryRoot) copyDirectoryContents(from, to, { force: true, dryRun: false });
            // a location without SKILL.md lacks the skill: add only absent files
            else if (!hasInstalledSkill([targetSkills], skill)) {
              dropDanglingLink(path.join(to, "SKILL.md"));
              // follow a link to a folder; the copy itself never follows one
              const linked = isSymlink(to) && fs.existsSync(to) && fs.statSync(to).isDirectory();
              copyPluginAbsentSync(from, linked ? fs.realpathSync(to) : to, "");
            }
          }
          if (paths.discoveryRoot) reportRepair(skill, skill);
          else {
            console.log(`  ${colors.cyan}FIXED${colors.reset} ${skill}`);
            fixed += 1;
          }
        } else {
          console.log(`  ${colors.red}MISSING${colors.reset} ${skill}`);
          missing += 1;
        }
      }
    }
    // @akili-spec changes/akili-panel T3 (FR-4, DD-10, DD-18, §7.3): a plugin
    // entry is checked for Claude only, by its manifest, and compared ignoring
    // .claude-plugin/types/. As for a skill, --fix restores a MISSING plugin and
    // never writes a differing one. Every other tool reports a leaked copy.
    if (tool === "claude") {
      for (const plugin of listPlugins()) {
        const located = [];
        skillDirs.forEach((dir, index) => {
          if (!fs.existsSync(path.join(dir, plugin, ".claude-plugin", "plugin.json"))) return;
          located.push({ index, result: compareEntry(path.join(SOURCE_SKILLS, plugin), path.join(dir, plugin), PLUGIN_COMPARE_OPTIONS) });
        });
        if (located.length) {
          reportPresent(plugin, () => mergeLocations(located));
        } else if (skillDirs.some((dir) => fs.existsSync(path.join(dir, plugin, "SKILL.md")))) {
          // a SKILL.md makes the folder a skill, not the plugin: --fix cannot
          // repair it, so it is counted apart from `missing` (no repair hint)
          console.log(`  ${colors.red}BLOCKED${colors.reset} ${plugin} (the folder holds a SKILL.md, so it is not the plugin; nothing is written)`);
          foreign += 1;
        } else if (args.fix) {
          const blockedRoot = clearEntry(plugin); // @akili-spec bugfix/known-errors-round4
          if (blockedRoot) {
            notRepaired(plugin, blockedRoot);
            continue;
          }
          // --fix writes the files that are absent and never one that is present
          for (const targetSkills of skillDirs) copyPluginAbsentSync(path.join(SOURCE_SKILLS, plugin), path.join(targetSkills, plugin), "");
          // FIXED only when the check above would now find it: something inside
          // the folder can keep the manifest out.
          if (skillDirs.some((dir) => fs.existsSync(path.join(dir, plugin, ".claude-plugin", "plugin.json")))) {
            console.log(`  ${colors.cyan}FIXED${colors.reset} ${plugin}`);
            fixed += 1;
          } else {
            notRepaired(plugin, skillDirs[0]);
          }
        } else {
          console.log(`  ${colors.red}MISSING${colors.reset} ${plugin}`);
          missing += 1;
        }
      }
    } else {
      for (const targetSkills of skillDirs) {
        if (!isLeakedPlugin(path.join(targetSkills, PLUGIN_NAME))) continue;
        if (args.fix && removeLeakedPlugin(tool, targetSkills, { dryRun: false }, ownership)) {
          fixed += 1;
        } else {
          console.log(`  ${colors.red}LEAKED${colors.reset} ${PLUGIN_NAME} (Claude Code plugin, not used by ${tool}: ${path.join(targetSkills, PLUGIN_NAME)})`);
          missing += 1;
        }
      }
    }
    // STALE scan never runs against a shared skills root (DD-11, CS-2): the
    // directory holds foreign tools' skills too, and AKILI never wrote a
    // legacy gsap-* copy there to begin with, so there is nothing of ours to
    // find or remove — a `RETIRED_SKILLS` name match on a foreign dir (e.g. a
    // real `gsap-core` skill some other tool ships) would be a false STALE.
    // For the same reason a local Antigravity's `sharedRoot` is not scanned.
    if (!paths.sharedSkillsRoot) {
      for (const { name: skillName, replacement } of RETIRED_SKILLS) {
        for (const targetSkills of skillDirs.filter((dir) => dir !== paths.sharedRoot)) {
          const skillDir = path.join(targetSkills, skillName);
          if (fs.existsSync(skillDir)) {
            if (args.fix) {
              fs.rmSync(skillDir, { recursive: true, force: true });
              console.log(`  ${colors.cyan}REMOVED${colors.reset} ${skillName} (retired, replaced by ${replacement})`);
              fixed += 1;
            } else {
              console.log(`  ${colors.red}STALE${colors.reset} ${skillName} (retired, replaced by ${replacement} — run with --fix or akili update to remove)`);
              missing += 1;
            }
          }
        }
      }
    }

    // FR-3 "Legacy manual copies": a pre-Codex-target manual copy at the old
    // `~/.codex/skills/akili-*` location is neither required nor deleted — the
    // shared `~/.agents/skills` root is what is checked. Informational only
    // (W-9): never counted toward missing/fixed, never touched by --fix.
    // Two guards: (1) `<codex-home>/skills` can legitimately BE the resolved
    // skills root (single-root `--target`, or `--codex-skills-target` pointed
    // under the codex home) — compare resolved paths so the line never fires
    // on the directory this very run just verified as OK. (2) the probe must
    // never throw (a non-directory or unreadable path there is treated as "no
    // legacy copies"), matching the try/catch convention `isToolInstalled`
    // already uses for the same kind of existsSync/readdirSync pair.
    if (tool === "codex") {
      const legacySkillsDir = path.join(roots.root, "skills");
      const isManagedSkillsDir = skillDirs.some((dir) => path.resolve(dir) === path.resolve(legacySkillsDir));
      let hasLegacyCopies = false;
      if (!isManagedSkillsDir) {
        try {
          hasLegacyCopies =
            fs.existsSync(legacySkillsDir) &&
            fs.readdirSync(legacySkillsDir).some((name) => name.startsWith("akili-"));
        } catch {
          hasLegacyCopies = false;
        }
      }
      if (hasLegacyCopies) {
        console.log(
          `  ${colors.yellow}INFO${colors.reset} legacy manual copies present at ${legacySkillsDir} (not managed by akili-specs)`
        );
      }
    }
  }

  if (shouldInclude("resources", args)) {
    console.log(`\n${colors.yellow}Resources:${colors.reset}`);
    const resourceChecks = [
      { src: path.join(SOURCE_SCRIPTS, "gsc_verify.py"), dest: path.join(paths.resources, "scripts", "gsc_verify.py") },
      { src: path.join(SOURCE_SCRIPTS, "parse_tests.js"), dest: path.join(paths.resources, "scripts", "parse_tests.js") },
      { src: SOURCE_MCP_EXAMPLE, dest: path.join(paths.resources, ".mcp.json.example") },
      ...AGENT_TEMPLATES.map((name) => ({
        src: path.join(SOURCE_TEMPLATES, name),
        dest: path.join(paths.resources, "templates", name),
      })),
      { src: path.join(SOURCE_TEMPLATES, "digests.json"), dest: path.join(paths.resources, "templates", "digests.json") },
    ];

    for (const check of resourceChecks) {
      const ok = fs.existsSync(check.dest);
      if (ok) {
        reportPresent(check.dest, () => compareEntry(check.src, check.dest));
      } else {
         if (args.fix) {
          copySingleFile(check.src, check.dest, { force: true, dryRun: false });
          console.log(`  ${colors.cyan}FIXED${colors.reset} ${check.dest}`);
          fixed += 1;
        } else {
          console.log(`  ${colors.red}MISSING${colors.reset} ${check.dest}`);
          missing += 1;
        }
      }
    }
  }

  return { rootPath, ok: okCount, missing, fixed, foreign, differs, recordState: ownership ? ownership.state : null };
}

// Environment dependencies the methodology recommends but never requires.
// Doctor reports them without failing: a missing recommended tool degrades
// analysis quality (commands fall back to Glob/Grep), it does not break the
// installation — so it must never flip the exit code, only inform.
const RECOMMENDED_ENV = [
  {
    name: "codegraph",
    bin: "codegraph",
    args: ["--version"],
    why: "semantic code analysis in /akili-constitution, /akili-audit, and worker briefs",
    withoutIt: "commands fall back to Glob/Grep with a lower-confidence scan",
    installHint: "npm install -g @colbymchenry/codegraph",
    postInstall: "then run codegraph init -i in your project",
  },
  {
    name: "playwright-cli",
    bin: "playwright-cli",
    args: ["--version"],
    why: "token-lean browser automation for E2E Testers and browser verification (Skill Map row; alternative to loading the Playwright MCP)",
    withoutIt: "E2E/browser work loads the Playwright MCP schemas into every session instead",
    installHint: "npm install -g @playwright/cli",
    postInstall: "then run playwright-cli install --skills FROM YOUR HOME DIRECTORY (it writes to ./.claude/skills of the cwd)",
  },
  {
    name: "codex",
    bin: "codex",
    args: ["--version"],
    appliesTo: ["codex"],
    why: "the OpenAI Codex CLI itself — required to load and run the Codex-hosted skills this installer writes",
    withoutIt: "Codex-hosted commands/skills cannot be loaded; if the binary is present but still reports NOT FOUND, it may be a broken vendor install (spawn ENOENT) — reinstalling usually fixes it, and on Windows only a codex.cmd shim is probed, not a standalone codex.exe",
    installHint: "npm install -g @openai/codex",
  },
  // @akili-spec changes/cursor-install-target — DD-5: probe `cursor-agent` (the
  // unambiguous binary name), not `agent` (too generic to probe reliably; any
  // `agent` on PATH would answer). `agent` is the documented alias and is named
  // in the row's text, as is the Windows install command.
  {
    name: "cursor-agent",
    bin: "cursor-agent",
    args: ["--version"],
    appliesTo: ["cursor"],
    why: "the Cursor CLI itself — required to load and run the Cursor-hosted skills this installer writes",
    withoutIt: "Cursor-hosted commands/skills cannot be loaded; the CLI is also invoked as agent (documented alias of cursor-agent)",
    installHint:
      "curl https://cursor.com/install -fsS | bash (macOS/Linux/WSL) or, on Windows PowerShell, irm 'https://cursor.com/install?win32=true' | iex",
  },
  // @akili-spec changes/antigravity-grok-cli — FR-5: informational, like every
  // row here; the install commands are the two in grok's own guide.
  {
    name: "grok",
    bin: "grok",
    args: ["--version"],
    appliesTo: ["grok"],
    // grok's Windows installer ships grok.exe and no .cmd shim, so this row
    // probes the bare name through the shell (PATHEXT finds .exe or .cmd).
    bareOnWindows: true,
    why: "the Grok CLI itself — required to load and run the Grok-hosted skills this installer writes",
    withoutIt: "Grok-hosted commands/skills cannot be loaded",
    installHint:
      "curl -fsSL https://x.ai/cli/install.sh | bash (macOS/Linux) or, on Windows PowerShell, irm https://x.ai/cli/install.ps1 | iex",
  },
];

// `tools` restricts which rows print: a row with `appliesTo` only applies when
// at least one resolved tool matches (DD-4) — e.g. Claude-only users are never
// nagged about a missing `codex` binary. Rows without `appliesTo` (codegraph,
// playwright-cli) always print, as before.
function checkEnvironment(tools) {
  return RECOMMENDED_ENV.filter((dep) => !dep.appliesTo || dep.appliesTo.some((t) => tools.includes(t))).map((dep) => {
    try {
      const options = { stdio: ["ignore", "pipe", "ignore"], timeout: 5000 };
      // bin and args are static literals from the table above.
      const output = dep.bareOnWindows && process.platform === "win32"
        ? execFileSync(dep.bin, dep.args, { ...options, shell: true })
        : execCliSync(dep.bin, dep.args, options);
      const version = output
        .toString()
        .trim()
        .split("\n")[0];
      return { ...dep, ok: true, version };
    } catch {
      return { ...dep, ok: false, version: null };
    }
  });
}

// FR-3: `akili doctor --agents` — report-only by default. Compares
// `./.agents/<role>.md` against the CLI's own PACKAGED templates
// (SOURCE_TEMPLATES; the same bytes regardless of which tool is installed or
// which --tool is passed — FR-3's "same states whichever --tool is passed"
// scenario), states one row per owned section via bin/persona.js's
// sectionStates, and sets the exit code per §5.4. `--fix` (FR-4/FR-10/FR-5)
// adds guards, a backup, one atomic write per rewritten persona, and a
// re-report; an `unmarked` persona is migrated (fenced) via
// bin/persona.js's migratePersona rather than run through applyFix's normal
// outdated/missing branches.
//
// T5/DD-11: `.claude/templates/digests.json` now ships as a packaged
// resource, keyed by role FIRST (`releases[r][role][id]`,
// `legacy[role][id][tag]`) — but sectionStates/applyFix/migratePersona all
// take a ROLE-SCOPED table (`releases[r][id]`, `legacy[id][tag]`), per
// design §7's forward pointer from T2. `loadTemplates()` reads the packaged
// file once (missing or unparsable -> the empty table, same degraded
// behavior as before T5: everything not matching the current template
// reads `custom-edited`, never a crash); `digestsForRole` slices it per
// role for each call site below.
function loadTemplates() {
  const digestsPath = path.join(SOURCE_TEMPLATES, "digests.json");
  try {
    const parsed = JSON.parse(fs.readFileSync(digestsPath, "utf8"));
    return {
      version: parsed.version || null,
      releases: parsed.releases || {},
      legacy: parsed.legacy || {},
    };
  } catch {
    return { version: null, releases: {}, legacy: {} };
  }
}

function digestsForRole(digests, role) {
  const releases = {};
  for (const [release, byRole] of Object.entries(digests.releases || {})) {
    releases[release] = (byRole && byRole[role]) || {};
  }
  return { releases, legacy: (digests.legacy && digests.legacy[role]) || {} };
}

const SECTION_STATE_COLOR = {
  current: "green",
  outdated: "red",
  "custom-edited": "yellow",
  missing: "red",
  unlocated: "yellow",
  extra: "yellow",
  unmarked: "red",
};

const FIX_ROW_COLOR = {
  fixed: "green",
  inserted: "green",
  installed: "green",
  skipped: "yellow",
  fenced: "green",
  "not located": "yellow",
};

// Runs a git subcommand quietly; returns trimmed stdout, or null on any
// failure (not a repo, git missing, no such ref). Every caller below treats
// null as "this signal is unavailable", never as an error to surface —
// DD-12's resolution is built entirely out of "try the next signal" steps.
function tryGit(cwd, gitArgs) {
  try {
    return execFileSync("git", gitArgs, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

// Reads the `Default Branch:` / `Integration Branch:` pins that
// /akili-constitution writes into the root guide's constitution summary
// (AGENTS.md preferred, CLAUDE.md as the other root guide) — the same pins
// the kaizen skill's "### Branch Context" resolves against. Bullet-list
// prefixes ("- Default Branch: master") are tolerated; only the value after
// the colon is captured.
function readConstitutionPins(cwd) {
  for (const name of ["AGENTS.md", "CLAUDE.md"]) {
    const p = path.join(cwd, name);
    if (!fs.existsSync(p)) continue;
    let text;
    try {
      text = fs.readFileSync(p, "utf8");
    } catch {
      continue;
    }
    const defaultMatch = text.match(/Default Branch:\s*(\S+)/);
    const integrationMatch = text.match(/Integration Branch:\s*(\S+)/);
    if (defaultMatch || integrationMatch) {
      return {
        defaultBranch: defaultMatch ? defaultMatch[1].replace(/[.,;]+$/, "") : null,
        integrationBranch: integrationMatch ? integrationMatch[1].replace(/[.,;]+$/, "") : null,
      };
    }
  }
  return { defaultBranch: null, integrationBranch: null };
}

// DD-12: "--fix resolves the branch the way the kaizen skill does, and
// refuses when it cannot" — mirroring the kaizen SKILL.md "### Branch
// Context" resolution order: an Integration Branch: pin, else a Default
// Branch: pin, else the remote's origin/HEAD, else the unique main/master
// among local and origin branches; unresolved when none of those settle it.
// Not a git checkout: no branch guard applies at all (DD-12: "no branch
// exists → proceed, say so").
function resolveBranchContext(cwd) {
  const isGitRepo = tryGit(cwd, ["rev-parse", "--is-inside-work-tree"]) === "true";
  if (!isGitRepo) {
    return { isGitRepo: false, currentBranch: null, applyCapableBranch: null, resolved: false, source: "not-a-git-repo" };
  }

  const currentBranch = tryGit(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const pins = readConstitutionPins(cwd);

  if (pins.integrationBranch) {
    return { isGitRepo: true, currentBranch, applyCapableBranch: pins.integrationBranch, resolved: true, source: "integration-pin" };
  }
  if (pins.defaultBranch) {
    return { isGitRepo: true, currentBranch, applyCapableBranch: pins.defaultBranch, resolved: true, source: "default-pin" };
  }

  const symbolic = tryGit(cwd, ["symbolic-ref", "refs/remotes/origin/HEAD"]);
  if (symbolic) {
    return {
      isGitRepo: true,
      currentBranch,
      applyCapableBranch: symbolic.replace(/^refs\/remotes\/origin\//, ""),
      resolved: true,
      source: "origin-head",
    };
  }

  const refsRaw = tryGit(cwd, ["for-each-ref", "--format=%(refname:short)", "refs/heads", "refs/remotes/origin"]) || "";
  const names = refsRaw
    .split("\n")
    .filter(Boolean)
    .map((n) => n.replace(/^origin\//, ""));
  const hasMain = names.includes("main");
  const hasMaster = names.includes("master");
  if (hasMain && !hasMaster) {
    return { isGitRepo: true, currentBranch, applyCapableBranch: "main", resolved: true, source: "unique-main-master" };
  }
  if (hasMaster && !hasMain) {
    return { isGitRepo: true, currentBranch, applyCapableBranch: "master", resolved: true, source: "unique-main-master" };
  }

  // Neither settled, or both main and master exist — never guess (DD-12).
  return { isGitRepo: true, currentBranch, applyCapableBranch: null, resolved: false, source: "unresolved" };
}

// DD-12 dirty-tree guard: `git status --porcelain -- .agents`, with the
// fix's own artifacts (DD-5: its backup folder and the .gitignore line it
// writes) excluded, so a --fix run is never blocked by evidence of its own
// prior run.
function agentsDirtyStatus(cwd) {
  const out = tryGit(cwd, ["status", "--porcelain", "--", ".agents"]);
  if (out === null) return { dirty: false, lines: [] };
  const lines = out
    .split("\n")
    .filter(Boolean)
    .filter((line) => {
      const filePath = line.slice(3);
      return filePath !== ".agents/.gitignore" && !filePath.startsWith(".agents/.backup/");
    });
  return { dirty: lines.length > 0, lines };
}

// Both --fix guards (DD-12), evaluated in this order: branch, then dirty
// tree. Prints an override notice when a passed flag defused a guard that
// would otherwise have refused; returns an array of refusal reason strings
// (empty when the run may proceed). Both guards are always evaluated (and
// any override printed) — DD-4's disqualifier note ("a guard test that stubs
// git must stub it for the refusing case too") is about test coverage, not
// about short-circuiting real runs — and every refusing guard contributes
// its own reason (RISK issue 1: a lone `if (!reason)` on the second guard
// used to drop it whenever the first guard had already refused).
function evaluateFixGuards(branchCtx, cwd, args) {
  const reasons = [];

  if (!branchCtx.isGitRepo) {
    console.log(`  ${colors.yellow}Not a git checkout — branch guard skipped, proceeding.${colors.reset}`);
  } else {
    const onApplyCapable = branchCtx.resolved && branchCtx.currentBranch === branchCtx.applyCapableBranch;
    if (!onApplyCapable) {
      const detail = branchCtx.resolved
        ? `on "${branchCtx.currentBranch}", the apply-capable branch is "${branchCtx.applyCapableBranch}"`
        : `the apply-capable branch could not be resolved (kaizen skill's Branch Context)`;
      if (args.allowBranch) {
        console.log(`  ${colors.yellow}--allow-branch: branch guard overridden (${detail}).${colors.reset}`);
      } else {
        reasons.push(`branch: ${detail} — pass --allow-branch to proceed anyway`);
      }
    }
  }

  if (branchCtx.isGitRepo) {
    const dirty = agentsDirtyStatus(cwd);
    if (dirty.dirty) {
      if (args.force) {
        console.log(`  ${colors.yellow}--force: dirty-tree guard overridden (${dirty.lines.length} changed path(s) under .agents/).${colors.reset}`);
      } else {
        reasons.push(`dirty tree: .agents/ has uncommitted changes outside the fix's own backup/ignore artifacts — pass --force to proceed, or commit first`);
      }
    }
  }

  return reasons;
}

// DD-5: ".agents/.gitignore gains .backup/ (created when missing)." Called
// lazily, the first time a backup is actually about to be written this run
// — a run that changes nothing never touches this file.
function ensureBackupGitignore(agentsDir) {
  const gitignorePath = path.join(agentsDir, ".gitignore");
  let contents = "";
  let exists = false;
  if (fs.existsSync(gitignorePath)) {
    exists = true;
    contents = fs.readFileSync(gitignorePath, "utf8");
  }
  if (contents.split(/\r?\n/).some((line) => line.trim() === ".backup/")) return;
  const next = exists ? (contents.length && !contents.endsWith("\n") ? contents + "\n" : contents) + ".backup/\n" : ".backup/\n";
  atomicWriteFileSync(gitignorePath, next);
}

// FR-4: "Before writing a persona it SHALL copy the file to
// .agents/.backup/<role>.md.<timestamp>" — and, per the scenario, the file
// must NOT be written before its backup exists. `fs.writeFileSync` with
// `flag: "wx"` fails loudly (rather than silently overwriting) if a backup
// of the same name already exists.
function backupPersona(agentsDir, roleFile, originalText) {
  const backupDir = path.join(agentsDir, ".backup");
  fs.mkdirSync(backupDir, { recursive: true });
  // DD-5: "<role>.md.<YYYYMMDD-HHMMSS>". Neither DD-5 nor FR-4 names a
  // timezone; local time is used so the name reads against the machine's
  // own clock (matching the report's other timestamps), not against a
  // pinned UTC offset a maintainer would have to convert.
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const timestamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const backupPath = path.join(backupDir, `${roleFile}.${timestamp}`);
  fs.writeFileSync(backupPath, originalText, { flag: "wx" });
  return backupPath;
}

function printFixRow(row) {
  const color = colors[FIX_ROW_COLOR[row.action]] || colors.reset;
  const label = row.action.toUpperCase();
  const idPart = row.id ? `  ${row.id}` : "";
  const detailPart = row.detail ? ` (${row.detail})` : "";
  console.log(`    ${color}${label}${colors.reset}${idPart}${detailPart}`);
}

// @akili-spec changes/nestjs-official-skills T4
function reportRetiredSkills(cwd) {
  for (const file of ["AGENTS.md", "CLAUDE.md"]) {
    const filePath = path.join(cwd, file);
    if (!fs.existsSync(filePath)) continue;
    let text;
    try {
      text = fs.readFileSync(filePath, "utf8");
    } catch (err) {
      console.log(`  ${colors.yellow}warning${colors.reset} could not read ${file} for the Skill Map scan (${err.code || err.message})`);
      continue;
    }
    for (const hit of scanSkillMap(text)) {
      console.log(`  ${colors.yellow}RETIRED${colors.reset} ${hit.name} (${file}:${hit.line}) -> replace with ${hit.replacement}`);
    }
  }
}

function runAgentsDoctor(args) {
  const cwd = process.cwd();
  const agentsDir = path.join(cwd, ".agents");

  console.log(`\n${colors.cyan}Persona drift (doctor --agents)${colors.reset} — akili-specs v${currentVersion}`);

  const tools = resolveTools(args);
  for (const tool of tools) {
    const { rootPath } = getToolRegistryInfo(tool, args);
    console.log(`  ${colors.yellow}Tool root (info only):${colors.reset} ${tool} → ${rootPath}`);
  }

  // @akili-spec changes/nestjs-official-skills T4
  // Read-only Skill Map scan (FR-5): runs before the ABSENT return and the
  // --fix guards, never writes, never assigns process.exitCode.
  reportRetiredSkills(cwd);

  if (!fs.existsSync(agentsDir)) {
    console.log(`\n  ${colors.red}ABSENT${colors.reset} ${formatPath(agentsDir)} does not exist`);
    process.exitCode = 1;
    return;
  }

  // Guards only matter for --fix — report-only mode never writes, so it
  // never needs to ask permission to. A real (non-dry) run keeps
  // short-circuiting on the first refusal, exactly as before: no I/O has
  // happened yet, so there is nothing to lose by stopping here. Under
  // --dry-run there is nothing to lose by continuing either — it never
  // writes — so every guard's plan AND every guard's refusal reason get
  // printed (RISK issue 1): the reasons are held and reported after the
  // per-persona plan loop below, instead of exiting before it ever runs.
  let guardReasons = [];
  if (args.fix) {
    const branchCtx = resolveBranchContext(cwd);
    guardReasons = evaluateFixGuards(branchCtx, cwd, args);
    if (guardReasons.length && !args.dryRun) {
      console.log(`\n  ${colors.red}REFUSED (${guardReasons[0]})${colors.reset}`);
      process.exitCode = 1;
      return;
    }
  }

  let overallExit = 0;
  let gitignoreEnsured = false;
  let wroteAtLeastOne = false;
  const postFixExits = [];
  const packagedDigests = loadTemplates();

  for (const roleFile of AGENT_TEMPLATES) {
    const role = roleFile.replace(/\.md$/, "");
    const personaPath = path.join(agentsDir, roleFile);
    const templatePath = path.join(SOURCE_TEMPLATES, roleFile);
    const template = parsePersona(fs.readFileSync(templatePath, "utf8"));
    const personaExists = fs.existsSync(personaPath);
    const personaText = personaExists ? fs.readFileSync(personaPath, "utf8") : null;
    const persona = personaText !== null ? parsePersona(personaText) : null;
    const roleDigests = digestsForRole(packagedDigests, role);
    const result = sectionStates(persona, template, roleDigests);
    const exitCode = resultExitCode(result);
    if (exitCode !== 0) overallExit = 1;

    console.log(`\n${colors.cyan}${role}${colors.reset} (${formatPath(path.relative(cwd, personaPath))})`);
    if (result.status === "absent") {
      console.log(`  ${colors.red}ABSENT${colors.reset} persona file does not exist`);
    } else if (result.status === "unreadable") {
      console.log(`  ${colors.red}UNREADABLE${colors.reset} ${result.reason}`);
    } else if (result.status === "unmarked") {
      console.log(`  ${colors.yellow}UNMARKED${colors.reset} no marker of any kind found`);
      for (const row of result.sections) {
        console.log(`    ${colors.yellow}UNMARKED${colors.reset}  ${row.id}`);
      }
    } else {
      for (const row of result.sections) {
        const color = colors[SECTION_STATE_COLOR[row.state]] || colors.reset;
        const matched = row.matched ? ` (matched ${row.matched})` : "";
        console.log(`    ${color}${row.state.toUpperCase()}${colors.reset}  ${row.id}${matched}`);
      }
    }

    if (!args.fix) continue;

    // FR-5: an `unmarked` persona is migrated (fenced), never treated as a
    // normal outdated/missing fix — applyFix's own `unmarked` branch exists
    // only to explain why it skips (design §7's migratePersona).
    const fix =
      persona && persona.unmarked
        ? migratePersona(personaText, template, roleDigests, currentVersion)
        : applyFix(persona, template, roleDigests, { sections: args.section || [] });
    for (const row of fix.rows) printFixRow(row);

    let postExit = exitCode;
    if (fix.changed) {
      if (args.dryRun) {
        console.log(`    ${colors.yellow}(dry-run — no file written)${colors.reset}`);
        // The plan's own exit-code contribution: what the state WOULD be
        // after this text, without ever touching disk.
        postExit = resultExitCode(sectionStates(parsePersona(fix.text), template, roleDigests));
      } else {
        if (personaExists) {
          // Guard -> backup -> one atomic write -> re-report (design §7):
          // the backup is written before this persona file is touched at
          // all, never after (FR-4's "must NOT be written before its
          // backup exists").
          const backupPath = backupPersona(agentsDir, roleFile, personaText);
          if (!gitignoreEnsured) {
            ensureBackupGitignore(agentsDir);
            gitignoreEnsured = true;
          }
          console.log(`    ${colors.cyan}BACKUP${colors.reset} ${formatPath(backupPath)}`);
        }
        atomicWriteFileSync(personaPath, fix.text);
        wroteAtLeastOne = true;
        // Re-report: recompute from the file just written, on disk — never
        // reuse the pre-fix `result` for the exit code (FR-4 idempotence:
        // a section this run just fixed must not still read as failing).
        const rewritten = parsePersona(fs.readFileSync(personaPath, "utf8"));
        postExit = resultExitCode(sectionStates(rewritten, template, roleDigests));
      }
    } else if (persona && persona.unreadable) {
      // applyFix skips an unreadable file rather than guessing at its
      // markers — still fails until the maintainer fixes it by hand.
      // (An `unmarked` persona never reaches here: migratePersona above
      // always changes the text, so this `else if` is unreadable-only.)
      postExit = 1;
    }
    postFixExits.push(postExit);
  }

  const finalExit = args.fix ? (postFixExits.some((e) => e !== 0) ? 1 : 0) : overallExit;

  console.log(`\n${colors.cyan}${"─".repeat(56)}${colors.reset}`);
  if (finalExit !== 0) {
    console.log(`${colors.red}Persona drift found.${colors.reset} Sections reported outdated, missing, unmarked or unreadable, or a persona is absent.`);
    process.exitCode = 1;
  } else {
    console.log(`${colors.green}No persona drift blocking CI.${colors.reset} custom-edited, extra and unlocated sections remain the maintainer's call.`);
  }

  // RISK issue 1 (--dry-run only; a real run already returned above before
  // any of this printed): the full plan above is followed by one REFUSED
  // row per refusing guard, and the exit code reflects the refusal
  // regardless of what the persona plan itself would have exited with.
  if (args.fix && guardReasons.length) {
    for (const reason of guardReasons) {
      console.log(`  ${colors.red}REFUSED (${reason})${colors.reset}`);
    }
    process.exitCode = 1;
  }

  // DD-5: the rewritten personas make .agents/ dirty by design, so the
  // report tells the maintainer what the next --fix will need — but only
  // when a persona was actually written this run (never under --dry-run,
  // never on a guard refusal, never when every persona was already current).
  if (wroteAtLeastOne) {
    console.log("commit `.agents/` before the next `--fix`, or pass `--force`");
  }
}

// @akili-spec bugfix/known-errors-round4 -- FR-1d: a run without --local and
// target flags says when this folder holds a local install it did not check.
// Grok Bot's box has one install.
function reportUncheckedLocalInstall(missingTools, checkedTools, args) {
  if (args.local || args.customTargets) return;
  const local = localPaths(process.cwd());
  const localArgs = {
    claudeTarget: local.claude,
    opencodeTarget: local.opencode,
    antigravityTarget: local.antigravity,
    antigravitySharedTarget: local.codexSkills,
    codexTarget: local.codex,
    codexSkillsTarget: local.codexSkills,
    cursorTarget: local.cursor,
    cursorSkillsTarget: local.cursorSkills,
    grokTarget: local.grok,
    grokSkillsTarget: local.grokSkills,
    grokbotTarget: local.grokbot,
    grokbotResourcesTarget: path.join(path.dirname(local.grokbot), "akili"),
  };
  const real = (p) => {
    try {
      return fs.realpathSync(p);
    } catch (e) {
      return path.resolve(p);
    }
  };
  const checkedSkills = new Set(
    checkedTools.flatMap((tool) => [].concat(getToolRegistryInfo(tool, args).paths.skills)).map(real)
  );
  const found = missingTools.filter((tool) => {
    if (tool === "grokbot") return false;
    const here = getToolRegistryInfo(tool, localArgs);
    const there = getToolRegistryInfo(tool, args).roots;
    if (["root", "skillsRoot"].every((k) => !here.roots[k] || real(here.roots[k]) === real(there[k]))) return false;
    // the only evidence is a shared skills folder that this run already checked
    if (
      here.paths.sharedSkillsRoot &&
      !fs.existsSync(here.paths.resources) &&
      here.paths.skills.every((dir) => checkedSkills.has(real(dir)))
    ) {
      return false;
    }
    return isToolInstalled(tool, localArgs);
  });
  if (!found.length) return;
  const commands = verifyHints(found).map((h) => `${colors.cyan}akili doctor --tool ${h} --local${colors.reset}`);
  console.log(`  - A project-local install was found in this folder and was not checked: ${found.join(", ")}. Check it with ${commands.join(" ; ")}.`);
}

function runDoctor(args) {
  const results = [];

  const tools = resolveTools(args);
  if (args.autoDetected) {
    console.log(
      `\n${colors.cyan}Auto-detected installed target(s): ${args.autoDetected.join(", ")}${colors.reset}`
    );
    console.log(
      `  Checking all detected targets. Pass ${colors.yellow}--tool <name>${colors.reset} to override.`
    );
  }
  for (const tool of tools) {
    results.push({ tool, ...doctorTool(tool, args) });
  }

  // Environment section — recommended tooling, reported once per run (not per
  // tool) and never counted toward missing/exit code.
  const envResults = checkEnvironment(tools);
  console.log(`\n${colors.yellow}Environment (recommended, not required):${colors.reset}`);
  for (const dep of envResults) {
    if (dep.ok) {
      console.log(`  ${colors.green}OK${colors.reset} ${dep.name} (${dep.version})`);
    } else {
      console.log(`  ${colors.yellow}NOT FOUND${colors.reset} ${dep.name} — used for ${dep.why}.`);
      console.log(`  ${"".padEnd(9)}Without it, ${dep.withoutIt}.`);
      console.log(`  ${"".padEnd(9)}Install: ${colors.cyan}${dep.installHint}${colors.reset}${dep.postInstall ? `, ${dep.postInstall}` : ""}.`);
    }
  }

  const missingTotal = results.reduce((acc, r) => acc + r.missing, 0);
  const fixedTotal = results.reduce((acc, r) => acc + r.fixed, 0);
  // @akili-spec changes/grokbot-target — T3 (DD-9): foreign entries are not
  // missing (--fix cannot repair them), but they fail the run all the same.
  const foreignTotal = results.reduce((acc, r) => acc + r.foreign, 0);
  // @akili-spec changes/impeccable-audit-fixes/install-stale-skills T3 (FR-3,
  // DD-5): DIFFERS is a warning. It feeds the hint and the closing line only,
  // never `process.exitCode` or the per-tool status.
  const differsTotal = results.reduce((acc, r) => acc + r.differs, 0);
  const differsHint = () =>
    `  - ${differsTotal} ${differsTotal === 1 ? "entry differs" : "entries differ"} from the package: run ${colors.cyan}akili update${colors.reset} to replace ${differsTotal === 1 ? "it" : "them"} (local edits are overwritten; use the same --tool, --local and --target flags as this run).`;
  const differsSee = () => `${differsTotal} ${differsTotal === 1 ? "entry differs" : "entries differ"} from the package (see above).`;

  console.log(`\n${colors.cyan}${"─".repeat(56)}${colors.reset}`);
  console.log(`${colors.cyan}Doctor Summary${colors.reset} — akili-specs v${currentVersion}`);
  for (const r of results) {
    const status =
      r.missing + r.foreign > 0
        ? `${colors.red}INCOMPLETE${colors.reset}`
        : r.fixed > 0
        ? `${colors.cyan}REPAIRED${colors.reset}`
        : `${colors.green}HEALTHY${colors.reset}`;
    console.log(`  ${r.tool.toUpperCase().padEnd(12)} ${status}  ${colors.green}ok ${r.ok}${colors.reset} | ${colors.red}missing ${r.missing}${colors.reset} | fixed ${r.fixed}${r.recordState ? ` | foreign ${r.foreign}` : ""}${r.differs > 0 ? ` | differs ${r.differs}` : ""}`);
    console.log(`  ${"".padEnd(12)} → ${r.rootPath}`);
  }

  if (missingTotal + foreignTotal > 0) {
    console.log(`\n${colors.cyan}Next steps:${colors.reset}`);
    if (missingTotal > 0) {
      // @akili-spec bugfix/known-errors-round4 -- FR-1: the hint names the
      // tools that have missing entries and the install that was checked.
      const missingTools = results.filter((r) => r.missing > 0).map((r) => r.tool);
      const repairs = verifyHints(missingTools).map((h) => `${colors.cyan}akili doctor --tool ${doctorHintFor(h, args)} --fix${colors.reset}`);
      if (repairs.length === 1) {
        console.log(`  - Run ${repairs[0]} to auto-repair the ${missingTotal} missing file(s).`);
      } else {
        console.log(`  - Run these to auto-repair the ${missingTotal} missing file(s):`);
        for (const repair of repairs) console.log(`      ${repair}`);
      }
      printTargetFlagNote(missingTools, args);
      const sameFlags = args.local || args.customTargets ? " (with the same --tool, --local and --target flags as this run)" : "";
      console.log(`  - Or run ${colors.cyan}akili update${colors.reset}${sameFlags} to refresh the package and reinstall everything.`);
      reportUncheckedLocalInstall(missingTools, tools, args);
    }
    // Hints come from the resolved tool and its roots, never from args.tool
    // (which is `claude` on an auto-detected run).
    for (const r of results) {
      if (!r.recordState || (r.foreign === 0 && r.recordState === "valid")) continue;
      const { roots, paths } = getToolRegistryInfo(r.tool, args);
      const installCmd = grokbotCommand("install", roots.skillsRoot, paths.resources, "--force");
      if (r.foreign > 0 && r.recordState !== "invalid") {
        console.log(
          `  - ${r.foreign} ${r.tool} entr${r.foreign === 1 ? "y is" : "ies are"} not recorded as AKILI's; --fix leaves them untouched. To replace them with AKILI's copies, run ${colors.cyan}${installCmd}${colors.reset}.`
        );
      }
      if (r.recordState === "valid") continue;
      if (r.recordState === "absent" && r.foreign === 0) continue;
      console.log(
        `  - Ownership record (${ownershipRecordPath(paths)}): restore the record; or run ${colors.cyan}${grokbotCommand("doctor", roots.skillsRoot, paths.resources)}${colors.reset} first to see which same-name entries belong to other authors, then delete the record and run ${colors.cyan}${installCmd}${colors.reset}, knowing that every AKILI-named entry will be replaced.`
      );
    }
    if (differsTotal > 0) console.log(differsHint());
    process.exitCode = 1;
  } else if (fixedTotal > 0) {
    console.log(`\nAll issues repaired: ${fixedTotal} file(s) restored.`);
    if (differsTotal > 0) {
      console.log(differsSee());
      console.log(`\n${colors.cyan}Next steps:${colors.reset}\n${differsHint()}`);
    }
  } else if (differsTotal > 0) {
    console.log(`\nNo missing files. ${differsSee()}`);
    console.log(`\n${colors.cyan}Next steps:${colors.reset}\n${differsHint()}`);
  } else {
    console.log(`\nAll checks passed. Your installation is complete and healthy.`);
  }
}

const readline = require("readline/promises");
const readlineCore = require("readline"); // emitKeypressEvents (P-3: absent from readline/promises)
const https = require("https");
const { version: currentVersion } = require("../package.json");

// Update-check cache: one registry hit per day, shared by every entry point
// (startup banner, `check-update`, the session hook). Without it, every CLI
// run paid up to 1.5s of registry latency for information that changes at
// most a few times a week.
const UPDATE_CACHE_PATH = path.join(os.homedir(), ".akili-specs-update.json");
const UPDATE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const UPDATE_CHECK_DEADLINE_MS = 3000;

function readUpdateCache() {
  try {
    const cache = JSON.parse(fs.readFileSync(UPDATE_CACHE_PATH, "utf8"));
    // A `latest` that is not a string is a corrupt cache, not a version.
    if (
      cache &&
      typeof cache.checkedAt === "number" &&
      typeof cache.latest === "string" &&
      Date.now() - cache.checkedAt < UPDATE_CACHE_TTL_MS
    ) {
      return cache;
    }
  } catch {
    /* missing or corrupt cache is the same as no cache */
  }
  return null;
}

function writeUpdateCache(latest) {
  if (typeof latest !== "string") return;
  try {
    atomicWriteFileSync(UPDATE_CACHE_PATH, JSON.stringify({ checkedAt: Date.now(), latest }));
  } catch {
    /* a cache we cannot write just means we check again next run */
  }
}

function fetchLatestVersion() {
  return new Promise((resolve) => {
    // The request `timeout` below is an idle timer that every received byte
    // re-arms, so a registry that drips bytes never trips it; the deadline
    // bounds the whole call.
    let deadline;
    const settle = (value) => {
      clearTimeout(deadline);
      resolve(value);
    };
    const req = https.get("https://registry.npmjs.org/-/package/akili-specs/dist-tags", { timeout: 1500 }, (res) => {
      // 🛡️ Sentinel: Handle stream errors to prevent unhandled exceptions and DoS
      res.on("error", () => {
        req.destroy();
        settle(null);
      });
      if (res.statusCode !== 200) {
        res.resume();
        return settle(null);
      }
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
        if (data.length > 50000) {
          req.destroy();
          settle(null);
        }
      });
      res.on("end", () => {
        try {
          settle(JSON.parse(data).latest || null);
        } catch {
          settle(null);
        }
      });
    });
    deadline = setTimeout(() => {
      req.destroy();
      settle(null);
    }, UPDATE_CHECK_DEADLINE_MS);
    req.on("error", () => settle(null));
    req.on("timeout", () => {
      req.destroy();
      settle(null);
    });
  });
}

// Returns the latest published version, from cache when fresh, hitting the
// registry (and refreshing the cache) otherwise. Null when it cannot tell.
async function getLatestVersion() {
  const cache = readUpdateCache();
  if (cache) return cache.latest;
  const latest = await fetchLatestVersion();
  if (typeof latest !== "string") return null;
  writeUpdateCache(latest);
  return latest;
}

function isNewerVersion(latestVersion) {
  return (
    typeof latestVersion === "string" &&
    latestVersion &&
    latestVersion !== currentVersion &&
    latestVersion.localeCompare(currentVersion, undefined, { numeric: true, sensitivity: "base" }) > 0
  );
}

async function checkForUpdates() {
  // Scripted/CI runs neither want the banner nor should pay for the check.
  if (!process.stdout.isTTY) return;
  const latestVersion = await getLatestVersion();
  if (!isNewerVersion(latestVersion)) return;

  const border = `╭─────────────────────────────────────────────────────────────╮`;
  const emptyLine = `│                                                             │`;

  console.log(`\n${colors.yellow}${border}`);
  console.log(`${emptyLine}`);
  const rawStr1 = `   Update available! ${currentVersion} -> ${latestVersion}`;
  const pad1 = " ".repeat(Math.max(0, 61 - rawStr1.length));
  console.log(`│   ${colors.yellow}Update available!${colors.reset} ${colors.red}${currentVersion}${colors.reset} → ${colors.green}${latestVersion}${colors.reset}${pad1}│`);

  const rawStr2 = `   Run akili update to upgrade.`;
  const pad2 = " ".repeat(Math.max(0, 61 - rawStr2.length));
  console.log(`│   Run ${colors.cyan}akili update${colors.reset} to upgrade.${pad2}│`);
  console.log(`${emptyLine}`);
  console.log(`╰─────────────────────────────────────────────────────────────╯${colors.reset}\n`);
}

// `akili check-update [--quiet]` — the session-hook entry point. One short
// line when an update exists, silence otherwise, exit 0 always: a hook that
// can fail or spam would be worse than no hook. Uses the shared 24h cache,
// so the common case (fresh cache, no update) costs one file read.
async function runCheckUpdate(args) {
  const latestVersion = await getLatestVersion();
  if (isNewerVersion(latestVersion)) {
    if (args.quiet) {
      // Plain text, no colors: this line lands in a session-context buffer,
      // not a human terminal.
      console.log(
        `akili-specs update available: ${currentVersion} → ${latestVersion}. Tell the user to run: akili update`
      );
    } else {
      console.log(
        `${colors.yellow}Update available:${colors.reset} ${currentVersion} → ${colors.green}${latestVersion}${colors.reset}. Run ${colors.cyan}akili update${colors.reset}.`
      );
    }
  } else if (!args.quiet) {
    console.log(`akili-specs ${currentVersion} is up to date.`);
  }
}

// `akili notifications enable|disable|status` — opt-in SessionStart hook in
// Claude Code's user settings, so people who never re-run the CLI still hear
// about new versions where they actually work: at session start. Claude Code
// only for now — OpenCode and Antigravity hook mechanisms differ and are not
// wired here.
const NOTIFY_HOOK_COMMAND = "akili check-update --quiet";

function runNotifications(args, action) {
  const settingsPath = path.join(args.claudeTarget || defaultPaths.claude, "settings.json");

  let settings = {};
  if (fs.existsSync(settingsPath)) {
    try {
      settings = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    } catch {
      fail(`${settingsPath} exists but is not valid JSON — fix it manually before enabling notifications. Nothing was changed.`);
    }
  }

  const sessionStart = settings.hooks && Array.isArray(settings.hooks.SessionStart) ? settings.hooks.SessionStart : [];
  const hasHook = sessionStart.some(
    (entry) => Array.isArray(entry.hooks) && entry.hooks.some((h) => typeof h.command === "string" && h.command.includes("akili check-update"))
  );

  if (action === "status") {
    console.log(`\nUpdate notifications (Claude Code SessionStart hook): ${hasHook ? colors.green + "enabled" : colors.yellow + "disabled"}${colors.reset}`);
    console.log(`Settings file: ${settingsPath}`);
    const cache = readUpdateCache();
    if (cache) console.log(`Last registry check: ${new Date(cache.checkedAt).toISOString()} (latest seen: ${cache.latest})`);
    return;
  }

  if (action === "enable") {
    if (hasHook) {
      console.log(`\nAlready enabled in ${settingsPath}.`);
      return;
    }
    settings.hooks = settings.hooks || {};
    settings.hooks.SessionStart = sessionStart;
    sessionStart.push({ hooks: [{ type: "command", command: NOTIFY_HOOK_COMMAND }] });
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    atomicWriteFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n");
    console.log(`\n${colors.green}Enabled.${colors.reset} Claude Code sessions will surface new akili-specs versions at session start.`);
    console.log(`Hook added to ${settingsPath} (remove anytime with ${colors.cyan}akili notifications disable${colors.reset}).`);
    return;
  }

  if (action === "disable") {
    if (!hasHook) {
      console.log(`\nAlready disabled — no akili hook found in ${settingsPath}.`);
      return;
    }
    settings.hooks.SessionStart = sessionStart
      .map((entry) => {
        if (!Array.isArray(entry.hooks)) return entry;
        const kept = entry.hooks.filter((h) => !(typeof h.command === "string" && h.command.includes("akili check-update")));
        return kept.length === entry.hooks.length ? entry : { ...entry, hooks: kept };
      })
      .filter((entry) => !Array.isArray(entry.hooks) || entry.hooks.length > 0);
    if (settings.hooks.SessionStart.length === 0) delete settings.hooks.SessionStart;
    atomicWriteFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n");
    console.log(`\n${colors.green}Disabled.${colors.reset} The akili hook was removed from ${settingsPath}; other hooks were left untouched.`);
    return;
  }

  fail(`Unknown notifications action: ${action || "(none)"}. Use enable, disable, or status.`);
}

async function runInteractiveInit() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log(`\n${colors.cyan}Welcome to the AKILI-SPECS Setup!${colors.reset}`);
  console.log("Let's configure your AI-assisted development environment.\n");

  let tool = "claude";
  let scopeAnswer;
  try {
    const toolAnswer = await questionOrAbort(
      rl,
      `Which tool do you want to install AKILI-SPECS for?\n` +
      `  1) Claude Code\n` +
      `  2) OpenCode\n` +
      `  3) Google Antigravity\n` +
      `  4) OpenAI Codex\n` +
      `  5) Cursor\n` +
      `  6) Both (Claude Code + OpenCode)\n` +
      `  7) All six\n` +
      `  8) Grok CLI\n` +
      `${colors.cyan}>${colors.reset} `,
      process.stdout
    );

    if (toolAnswer.trim() === "2") tool = "opencode";
    else if (toolAnswer.trim() === "3") tool = "antigravity";
    else if (toolAnswer.trim() === "4") tool = "codex";
    else if (toolAnswer.trim() === "5") tool = "cursor";
    else if (toolAnswer.trim() === "6") tool = "both";
    else if (toolAnswer.trim() === "7") tool = "all";
    else if (toolAnswer.trim() === "8") tool = "grok";

    console.log("");
    scopeAnswer = await questionOrAbort(
      rl,
      `Do you want to install it globally or locally for this specific project?\n` +
      `  1) Globally (available in all your projects)\n` +
      `  2) Locally (only for this project workspace)\n` +
      `${colors.cyan}>${colors.reset} `,
      process.stdout
    );
  } catch (e) {
    // bugfix/init-ctrlc-abort DD-2: Ctrl-C at either question exits 130
    // before any install argument is built (mirrors runRouting).
    if (e && e.code === "AKILI_SELECT_ABORT") {
      rl.close();
      process.exitCode = 130;
      return;
    }
    throw e;
  }

  const isLocal = scopeAnswer.trim() === "2";
  rl.close();

  const args = {
    command: "install",
    tool: tool,
    toolExplicit: true,
    force: false,
    dryRun: false,
    commandsOnly: false,
    skillsOnly: false,
    fix: false,
    local: isLocal,
  };

  if (isLocal) {
    const cwd = process.cwd();
    args.claudeTarget = path.join(cwd, ".claude");
    args.opencodeTarget = path.join(cwd, ".config", "opencode");
    args.antigravityTarget = path.join(cwd, ".gemini");
    args.antigravitySharedTarget = path.join(cwd, ".agents", "skills");
    args.codexTarget = path.join(cwd, ".codex");
    args.codexSkillsTarget = path.join(cwd, ".agents", "skills");
    args.cursorTarget = path.join(cwd, ".cursor");
    args.cursorSkillsTarget = path.join(cwd, ".agents", "skills");
    args.grokTarget = path.join(cwd, ".grok");
    args.grokSkillsTarget = path.join(cwd, ".agents", "skills");
    console.log(`\n${colors.yellow}Setting up local project installation...${colors.reset}`);
  } else {
    args.claudeTarget = defaultPaths.claude;
    args.opencodeTarget = defaultPaths.opencode;
    args.antigravityTarget = defaultPaths.antigravity;
    args.codexTarget = defaultPaths.codex;
    args.codexSkillsTarget = defaultPaths.codexSkills;
    args.cursorTarget = defaultPaths.cursor;
    args.cursorSkillsTarget = defaultPaths.cursorSkills;
    args.grokTarget = defaultPaths.grok;
    args.grokSkillsTarget = defaultPaths.grokSkills;
    console.log(`\n${colors.yellow}Setting up global installation...${colors.reset}`);
  }

  runInstall(args);
}

// ---- akili routing (model-routing-configurator, design §3, §7) ----
// bin/routing.js owns flags, derivation, rendering, and the plan (pure);
// this block keeps only the I/O: answers file, terminal, snapshot, writes.

const routing = require("./routing.js");
const ROUTING_ANSWERS = ".agents/model-routing.json";
const ROUTING_ROLES = ["leader", "implementer", "reviewer", "tester"];

function routingAbs(projectDir, relPath) {
  return path.join(projectDir, ...relPath.split("/"));
}

function readTextOrNull(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
}

function readRoutingAnswers(projectDir) {
  const text = readTextOrNull(routingAbs(projectDir, ROUTING_ANSWERS));
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch (e) {
    fail(`${ROUTING_ANSWERS}: not valid JSON (${e.message}) — fix or remove it`);
  }
}

// Everything buildPlan reads from disk (design §7 snapshot): AGENTS.md,
// CLAUDE.md, existing wrapper contents at the six hosts' locations (the
// OpenCode dir from the answers, else the previous file, else the default),
// the previous answers, the EOL, the packaged section template, and the frozen
// v2.34.0–v2.50.0 template and registry (FR-2 of model-routing-2026-12-rebaseline).
function takeSnapshot(projectDir, registry, answers, previousAnswers) {
  const agentsMd = readTextOrNull(path.join(projectDir, "AGENTS.md"));
  const existingFiles = new Map();
  const pick = (a) => (a && a.decisions && a.decisions.opencode && typeof a.decisions.opencode.agentDir === "string" ? a.decisions.opencode.agentDir : undefined);
  const opencodeDir = pick(answers) || pick(previousAnswers);
  for (const host of routing.HOST_KEYS) {
    const location = registry.hosts[host].wrapper.location;
    for (const role of ROUTING_ROLES) {
      const relPath = host === "opencode" && opencodeDir
        ? path.posix.join(opencodeDir, `akili-${role}.md`)
        : location.replace("<role>", role);
      const content = readTextOrNull(routingAbs(projectDir, relPath));
      if (content !== null) existingFiles.set(relPath, content);
    }
  }
  const templates = path.join(PACKAGE_ROOT, ".claude", "templates");
  return {
    agentsMd,
    claudeMd: readTextOrNull(path.join(projectDir, "CLAUDE.md")),
    existingFiles,
    previousAnswers,
    eol: agentsMd !== null && /\r\n/.test(agentsMd) ? "\r\n" : "\n",
    sectionTemplate: fs.readFileSync(path.join(templates, "model-routing.section.md"), "utf8"),
    legacy: {
      sectionTemplate: fs.readFileSync(path.join(templates, "legacy", "model-routing.section.v2.34-2.50.md"), "utf8"),
      registry: JSON.parse(fs.readFileSync(path.join(templates, "legacy", "model-registry.v2.34-2.50.json"), "utf8")),
    },
  };
}

const ROUTING_WRITING = ["created", "replaced", "appended", "adopted", "overwritten"];

// NFR-3: every planned path stays inside the project (an --opencode-agent-dir
// of `../x` is refused here, before any write).
function checkRoutingPaths(plan, projectDir) {
  const root = path.resolve(projectDir);
  for (const w of plan.writes) {
    const abs = path.resolve(routingAbs(root, w.relPath));
    if (abs !== root && !abs.startsWith(root + path.sep)) fail(`routing: ${w.relPath} resolves outside the project (${root})`);
  }
}

// The only writer (DD-1): atomic writes for the writing tokens, nothing for
// skipped / unchanged / refused, nothing at all under --dry-run. Missing
// directories are created quietly and reported as one aggregated line under
// --dry-run (U4). Returns the summary lines (one per planned file — NFR-6).
function applyPlan(plan, args, projectDir) {
  const toWrite = plan.writes.filter((w) => ROUTING_WRITING.includes(w.token));
  const dirs = [...new Set(toWrite.map((w) => path.dirname(routingAbs(projectDir, w.relPath))))].filter((d) => !fs.existsSync(d));
  const lines = [];
  if (args.dryRun) {
    if (dirs.length > 0) lines.push(`[dry-run] would create ${dirs.length} dir${dirs.length === 1 ? "" : "s"}`);
  } else {
    for (const d of dirs) fs.mkdirSync(d, { recursive: true });
    for (const w of toWrite) atomicWriteFileSync(routingAbs(projectDir, w.relPath), w.content);
  }
  const prefix = args.dryRun ? "[dry-run] " : "";
  for (const w of plan.writes) {
    const note = w.note ? (w.note.startsWith("—") ? ` ${w.note}` : ` — ${w.note}`) : "";
    lines.push(`${prefix}${w.token}  ${w.relPath}${note}`);
  }
  return lines;
}

function printRoutingSummary(plan, lines, args) {
  for (const line of lines) console.log(line);
  const agents = plan.writes.find((w) => w.relPath === "AGENTS.md");
  if (agents && agents.diff) console.log(agents.diff.replace(/\n$/, "").split("\n").map((l) => `    ${l}`).join("\n"));
  for (const r of plan.stale) console.log(r);
  for (const r of plan.reports) console.log(r);
  if (args.dryRun) {
    console.log("");
    console.log(plan.registryTable.replace(/\n$/, ""));
  } else {
    for (const h of plan.hints) console.log(`${colors.cyan}hint:${colors.reset} ${h}`);
  }
}

// --json (U1, FR-8): the plan result the constitution's Step 9 reads — no
// content bodies, and the --dry-run fact as a field, not a token prefix.
function printRoutingJson(plan, args, registryReport) {
  const restrictions = {};
  for (const h of plan.answers.hosts) restrictions[h] = (plan.answers.decisions[h] || {}).restriction;
  const out = {
    dryRun: args.dryRun === true,
    exitCode: plan.exitCode,
    hosts: plan.answers.hosts,
    writes: plan.writes.map((w) => (w.note ? { relPath: w.relPath, token: w.token, note: w.note } : { relPath: w.relPath, token: w.token })),
    restrictions,
    authorAuditor: plan.authorAuditor,
    placeholdersByColumn: plan.placeholdersByColumn,
    sectionBytes: plan.sectionBytes,
    stale: plan.stale,
    reports: plan.reports,
    hints: args.dryRun ? [] : plan.hints,
    registry: registryReport,
  };
  process.stdout.write(JSON.stringify(out, null, 2) + "\n");
}

// @akili-spec changes/routing-keyboard-select
// Terminal I/O for the routing prompts (design §7.2): one readline interface
// per typed question (DD-4) and, on a capable terminal (DD-3), a raw-mode
// keyboard multi-select driven by routing.js's pure reducer (DD-1). Ctrl-C in
// the select is a tagged rejection that runRouting turns into exit 130 (DD-5).

// The four DD-3 members, a closed set; `out` is the prompt output stream.
function canKeySelect(out) {
  return process.stdin.isTTY === true && typeof process.stdin.setRawMode === "function" && out.isTTY === true && process.env.TERM !== "dumb";
}

// -> select(title, options, preChecked) -> Promise<ascending checked indices>;
// rejects with the tagged abort error on Ctrl-C. Raw mode is held for this
// question only and restored on confirm, Ctrl-C, and any throw (FR-5).
function keySelect(out) {
  return (title, options, preChecked) => new Promise((resolve, reject) => {
    const stdin = process.stdin;
    let state = { options, checked: options.map((_, i) => preChecked.includes(i)), cursor: 0, guidance: false, done: false, aborted: false };
    let drawn = 0;
    let wasRaw = false;
    let restored = false;
    const draw = () => {
      const lines = routing.selectLines(title, state);
      out.write((drawn ? `\x1b[${drawn}A` : "") + lines.map((l) => `\x1b[2K${l}\n`).join(""));
      drawn = lines.length;
    };
    const restore = () => {
      if (restored) return;
      restored = true;
      stdin.removeListener("keypress", onKey);
      stdin.setRawMode(wasRaw);
      stdin.pause();
      out.write("\x1b[?25h");
    };
    const fault = (e) => { restore(); reject(e); };
    function onKey(str, key) {
      try {
        const token = routing.keyToken(str, key);
        if (token === null) return;
        state = routing.selectStep(state, token);
        if (state.aborted) {
          restore();
          out.write("\n");
          reject(Object.assign(new Error("selection aborted"), { code: "AKILI_SELECT_ABORT" }));
          return;
        }
        draw();
        // selectStep sets `done` only when >= 1 option is checked, so the
        // resolved list is never empty (design §5.3).
        if (state.done) {
          restore();
          resolve(state.checked.flatMap((c, i) => (c ? [i] : [])));
        }
      } catch (e) {
        fault(e);
      }
    }
    try {
      readlineCore.emitKeypressEvents(stdin);
      wasRaw = stdin.isRaw === true;
      stdin.setRawMode(true);
      stdin.resume();
      out.write("\x1b[?25l");
      draw();
      stdin.on("keypress", onKey);
    } catch (e) {
      fault(e);
    }
  });
}

// @akili-spec bugfix/init-ctrlc-abort — shared by `akili routing` (makeRoutingIo)
// and `akili init` (runInteractiveInit). Asks `prompt` on `rl`; the caller owns
// the interface and closes it.
async function questionOrAbort(rl, prompt, out) {
  // From routing-keyboard-select FR-5 / DD-5 (Pivot B); here FR-1 / DD-1:
  // Ctrl-C closes the interface. Node >= 22.23 rejects the pending question
  // with an AbortError; Node <= 22.12 / 18 never settles it — so a close
  // before the answer rejects too. Both end as the tagged abort that the
  // caller turns into exit 130; so does end-of-input, which also closes the
  // interface (FR-4 / DD-6).
  const abort = () => {
    out.write("\n");
    return Object.assign(new Error("question aborted"), { code: "AKILI_SELECT_ABORT" });
  };
  let onClose;
  const closed = new Promise((_, reject) => {
    onClose = () => reject(abort());
  });
  rl.once("close", onClose);
  try {
    return await Promise.race([rl.question(prompt), closed]);
  } catch (e) {
    if (e && (e.code === "ABORT_ERR" || e.name === "AbortError")) throw abort();
    throw e;
  } finally {
    rl.removeListener("close", onClose);
  }
}

// -> { ask, select? }: `ask` opens and closes its own readline interface per
// question, in today's `q [def] ` format; `select` only on a capable terminal.
function makeRoutingIo(args) {
  const out = args.json ? process.stderr : process.stdout;
  const io = {
    ask: async (question, def) => {
      const rl = readline.createInterface({ input: process.stdin, output: out });
      try {
        return await questionOrAbort(rl, def ? `${question} [${def}] ` : `${question} `, out);
      } finally {
        rl.close();
      }
    },
  };
  if (canKeySelect(out)) io.select = keySelect(out);
  return io;
}

// @akili-spec changes/model-routing-remote-sync — the reports that depend on
// where the registry came from (design §6); routing.js does not know that.
function registryReports(plan, args, previous, packaged, registry, registryReport) {
  const out = [];
  // A recorded roster is never extended (DD-12): name what it could add.
  for (const host of plan.answers.hosts) {
    if (!previous?.roster?.[host]) continue;
    const roster = (plan.answers.roster[host] || []).map((e) => e.id);
    const shipped = packaged.hosts[host].models.map((m) => m.id);
    const added = registry.hosts[host].models.map((m) => m.id).filter((id) => !shipped.includes(id) && !roster.includes(id));
    if (added.length > 0) {
      out.push(`${registry.hosts[host].label}: new in this registry: ${added.join(", ")}. To use them, add them to the host's full --models list`);
    }
  }
  // DD-13: a held host with no remote answer may only mean an older registry.
  if (plan.stale.length > 0 && ["offline", "failed"].includes(registryReport.remote)) {
    out.push("The registry used may be older than the one that recorded these models; run online before using a printed move command");
  }
  if (args.registryUrl !== undefined && plan.reports.some((r) => r.includes("akili routing "))) {
    out.push("Add the same --registry-url to the `akili routing` command above");
  }
  return out;
}

async function runRouting(args) {
  const projectDir = path.resolve(args.project || process.cwd());
  if (!fs.existsSync(projectDir) || !fs.statSync(projectDir).isDirectory()) fail(`--project: ${projectDir} is not a directory`);
  const packaged = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, ".claude", "templates", "model-registry.json"), "utf8"));
  const previous = readRoutingAnswers(projectDir);
  const { registry, report } = await resolveRegistry({
    packaged,
    flagUrl: args.registryUrl,
    env: process.env,
    offline: args.offline,
    cachePath: path.join(os.homedir(), CACHE_FILE),
    writeFile: atomicWriteFileSync,
    userAgent: `akili-specs/${currentVersion}`,
  });
  if (!args.json) console.log(formatReport(report));
  // W6 / NFR-2: without a TTY on stdin, collectAnswers never asks and returns
  // a usage error when answers are still missing.
  const isTTY = process.stdin.isTTY === true;
  // @akili-spec changes/routing-keyboard-select — per-question readline, keyboard select when capable.
  const io = makeRoutingIo(args);
  try {
    const collected = await routing.collectAnswers(args, previous, registry, io, { isTTY });
    if (collected.error) {
      // FR-7: with --json this is the only place a failed fetch would show.
      if (args.json && report.remote === "failed") console.error(formatReport(report));
      fail(collected.error);
    }
    if (collected.quit) return;
    const snapshot = takeSnapshot(projectDir, registry, collected.answers, previous);
    const build = (adopt) => routing.buildPlan(collected.answers, registry, currentVersion, snapshot, new Date(), { force: args.force, adopt });
    let plan = build(args.adopt);
    // State (b) on a TTY: show the diff, ask adopt / skip (without a TTY,
    // --adopt alone decides — W5).
    const agents = plan.writes.find((w) => w.relPath === "AGENTS.md");
    if (isTTY && !args.adopt && agents && agents.token === "skipped (unfenced; --adopt to replace)") {
      const out = args.json ? process.stderr : process.stdout;
      if (agents.diff) out.write(agents.diff.endsWith("\n") ? agents.diff : agents.diff + "\n");
      const reply = String(await io.ask("AGENTS.md has an unfenced ## Model Routing section — [a]dopt / [s]kip?", "s")).trim().toLowerCase();
      if (reply === "a" || reply === "adopt") plan = build(true);
    }
    plan.reports.push(...registryReports(plan, args, previous, packaged, registry, report));
    checkRoutingPaths(plan, projectDir);
    const lines = applyPlan(plan, args, projectDir);
    if (args.json) printRoutingJson(plan, args, report);
    else printRoutingSummary(plan, lines, args);
    if (plan.exitCode !== 0) process.exitCode = plan.exitCode;
  } catch (e) {
    // FR-5 / DD-5: Ctrl-C in a keyboard question — terminal already restored,
    // nothing written (the plan is built only after collectAnswers resolves).
    if (e && e.code === "AKILI_SELECT_ABORT") {
      process.exitCode = 130;
      return;
    }
    throw e;
  }
}

async function main() {
  const args = getArgs();

  // check-update IS the update check (and runs from a session hook, where
  // banners and a second registry hit would be noise) — every other command
  // keeps the startup banner-check behavior.
  if (args.command === "check-update") {
    await runCheckUpdate(args);
    return;
  }

  // routing --json: stdout carries the JSON plan result and nothing else (U1).
  const routingJson = args.command === "routing" && args.json;

  // @akili-spec changes/model-routing-remote-sync — FR-6: offline routing makes no request at all.
  const offlineRouting = args.command === "routing" && isOffline(args.offline, process.env);

  // @akili-spec bugfix/update-dry-run — a preview makes no request and writes no cache.
  const updatePreview = args.command === "update" && args.dryRun;

  if (!routingJson && !offlineRouting && !updatePreview) await checkForUpdates();

  if (args.command !== "help" && args.command !== "list" && args.command !== "init" && !routingJson) {
    printBanner();
  }

  if (args.command === "init") {
    printBanner();
    await runInteractiveInit();
    return;
  }

  switch (args.command) {
    case "install":
      runInstall(args);
      break;
    case "update":
      runUpdate(args);
      break;
    case "doctor":
      if (args.agents) {
        runAgentsDoctor(args);
      } else {
        runDoctor(args);
      }
      break;
    case "routing":
      await runRouting(args);
      break;
    case "list":
      runList();
      break;
    case "notifications":
      runNotifications(args, args.action);
      break;
    case "help":
      printHelp();
      break;
    default:
      fail(`Unknown command: ${args.command}`);
  }
}

main();