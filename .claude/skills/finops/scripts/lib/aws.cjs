"use strict";

// The only child_process user of the finops skill (design.md section 7, DD-1, DD-12,
// DD-16, DD-20, DD-22, DD-24; FR-3, FR-4, FR-5, FR-6, FR-11).
//
//   resolveAws(opts)        -> absolute path of the AWS CLI or null (DD-16). Never a bare name.
//   createClient(opts)      -> { available, bin, network(), probe() }
//   validate                -> argument validators (DD-22); a failure throws ArgError naming the flag
//   childEnv(env, opts)     -> the scrubbed child environment (W-1)
//
// Two closed classes of argv, nothing else ever reaches execFile:
//   (a) local probes, no network (DD-20): --version | configure list-profiles | configure get region --profile <p>
//   (b) network calls, each with --output json: sts get-caller-identity, pricing describe-services |
//       get-attribute-values | get-products (always --region us-east-1), cloudformation describe-stacks |
//       list-stack-resources.
// Anything else throws `refused: <service> <op>`; a class (b) call other than sts without an explicit,
// validated profile throws `refused: no profile` (W-1).
//
// Results are data, never raw text: { ok: true, data } or { ok: false, code, action?, reason } with code in
// denied | expired-credentials | not-found | throttled | other | no-cli. Raw stderr (it can embed the
// principal ARN, B-12) is classified and dropped here; account-bearing JSON is stripped at this boundary.
//
// Runner seam (DD-1): runner({ bin, args, env, cwd, maxBuffer, timeout }) -> { status, stdout, stderr, errorCode? },
// synchronous. The default runner is child_process.execFileSync (no shell).

const childProcess = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const redact = require("./redact.cjs");

// ---------- errors ----------

class AwsRefused extends Error {
  constructor(message) {
    super(message);
    this.name = "AwsRefused";
  }
}

// A rejected user value. The message names the flag and never the value (DD-22).
class ArgError extends Error {
  constructor(flag, reason) {
    super(`bad argument: ${flag}${reason ? ` (${reason})` : ""}`);
    this.name = "ArgError";
    this.flag = flag;
    this.reason = reason || null;
  }
}

// ---------- argument validation (DD-22, P-23) ----------

// P-23 (settled at source, T3): the AWS CLI v2 guide, "Loading a parameter from a file", names `file://` and
// `fileb://`; the v1 guide additionally names `http://` and `https://` under "Remote files". The list keeps all four:
// a validator that is stricter than the CLI never lets a value through that the CLI would read as a location.
const PARAMFILE_PREFIXES = Object.freeze(["file://", "fileb://", "http://", "https://"]);

const PATTERNS = Object.freeze({
  profile: /^[A-Za-z0-9_+=,.@-]{1,128}$/,
  region: /^[a-z]{2}(-[a-z]+)+-[0-9]$/,
  stack: /^[A-Za-z][A-Za-z0-9-]{0,127}$/,
  serviceCode: /^[A-Za-z][A-Za-z0-9]{0,63}$/,
  attributeName: /^[A-Za-z][A-Za-z0-9_]{0,63}$/,
  formatVersion: /^aws_v1$/,
  maxResults: /^[1-9][0-9]{0,3}$/,
});

const MAX_FILTER_BYTES = 100000;

function startsWithParamPrefix(value) {
  const lower = value.toLowerCase();
  return PARAMFILE_PREFIXES.some((p) => lower.startsWith(p));
}

// Shared guard: a string that cannot become an option or a paramfile reference.
function plain(flag, value) {
  if (typeof value !== "string" || value === "") throw new ArgError(flag, "empty");
  if (value.startsWith("-")) throw new ArgError(flag, "starts with a dash");
  if (startsWithParamPrefix(value)) throw new ArgError(flag, "parameter-file prefix");
  if (value.includes("\0")) throw new ArgError(flag, "control character");
  return value;
}

function matching(flag, pattern, value) {
  plain(flag, value);
  if (!pattern.test(value)) throw new ArgError(flag, "format");
  return value;
}

const validate = Object.freeze({
  profile: (v) => matching("--profile", PATTERNS.profile, v),
  region: (v) => matching("--region", PATTERNS.region, v),
  stack: (v, flag = "--live") => matching(flag, PATTERNS.stack, v),
  serviceCode: (v) => matching("--service-code", PATTERNS.serviceCode, v),
  attributeName: (v) => matching("--attribute-name", PATTERNS.attributeName, v),
  formatVersion: (v) => matching("--format-version", PATTERNS.formatVersion, v),
  maxResults: (v) => matching("--max-results", PATTERNS.maxResults, v),
  // Price List filters carry model names from assumptions.json: one JSON argv element that starts with `[`.
  filters(v) {
    if (typeof v !== "string" || !v.startsWith("[")) throw new ArgError("--filters", "must be one JSON array");
    if (v.includes("\0") || Buffer.byteLength(v) > MAX_FILTER_BYTES) throw new ArgError("--filters", "size");
    try {
      if (!Array.isArray(JSON.parse(v))) throw new Error("not an array");
    } catch (_) {
      throw new ArgError("--filters", "must be one JSON array");
    }
    return v;
  },
  // A user-supplied path (--target, --out, --source): not an option, no NUL.
  pathArg: (flag, v) => {
    plain(flag, v);
    if (v.length > 4096) throw new ArgError(flag, "length");
    return v;
  },
});

// ---------- the closed allowlist ----------

const FLAG_VALIDATORS = Object.freeze({
  "stack-name": (v) => validate.stack(v, "--stack-name"),
  "service-code": validate.serviceCode,
  "attribute-name": validate.attributeName,
  "format-version": validate.formatVersion,
  "max-results": validate.maxResults,
  filters: validate.filters,
});

const NETWORK = Object.freeze({
  "sts get-caller-identity": { flags: [] },
  "pricing describe-services": { flags: ["service-code", "format-version", "max-results"] },
  "pricing get-attribute-values": { flags: ["service-code", "attribute-name", "max-results"] },
  "pricing get-products": { flags: ["service-code", "filters", "format-version", "max-results"] },
  "cloudformation describe-stacks": { flags: ["stack-name"] },
  "cloudformation list-stack-resources": { flags: ["stack-name"] },
});

const PROBES = Object.freeze({
  version: { argv: ["--version"], display: "--version" },
  profiles: { argv: ["configure", "list-profiles"], display: "configure list-profiles" },
  region: { argv: ["configure", "get", "region", "--profile"], display: "configure get region --profile <p>" },
});

// The literal shapes, for tests and for the skill's references.
const ALLOWED = Object.freeze({
  network: Object.freeze(Object.keys(NETWORK)),
  probes: Object.freeze(Object.values(PROBES).map((p) => p.display)),
});

const COMMON_FLAGS = new Set(["output", "profile", "region"]);

// Structural gate on a final argv: the only function that decides whether an argv may be spawned.
function classify(argv) {
  if (!Array.isArray(argv) || argv.some((a) => typeof a !== "string")) throw new AwsRefused("refused: argv");
  const [service, op] = argv;
  const shown = op === undefined ? String(service) : `${service} ${op}`;

  // class (a): local probes
  if (argv[0] === "--version" && argv.length === 1) return { kind: "probe", name: "version" };
  if (argv[0] === "configure" && argv[1] === "list-profiles" && argv.length === 2) return { kind: "probe", name: "profiles" };
  if (argv[0] === "configure" && argv[1] === "get" && argv[2] === "region" && argv[3] === "--profile" && argv.length === 5) {
    validate.profile(argv[4]);
    return { kind: "probe", name: "region" };
  }

  // class (b): network calls
  const entry = Object.prototype.hasOwnProperty.call(NETWORK, shown) ? NETWORK[shown] : undefined;
  if (!entry) throw new AwsRefused(`refused: ${shown}`);
  const rest = argv.slice(2);
  if (rest.length % 2 !== 0) throw new AwsRefused(`refused: ${shown}`);
  const seen = new Map();
  for (let i = 0; i < rest.length; i += 2) {
    const flag = rest[i];
    if (!flag.startsWith("--")) throw new AwsRefused(`refused: ${shown}`);
    const name = flag.slice(2);
    if (!entry.flags.includes(name) && !COMMON_FLAGS.has(name)) throw new AwsRefused(`refused: ${shown}`);
    if (seen.has(name)) throw new AwsRefused(`refused: ${shown}`);
    seen.set(name, rest[i + 1]);
  }
  if (seen.get("output") !== "json") throw new AwsRefused(`refused: ${shown}`);
  for (const [name, value] of seen) {
    if (name === "output") continue;
    if (name === "profile") validate.profile(value);
    else if (name === "region") validate.region(value);
    else FLAG_VALIDATORS[name](value);
  }
  if (service === "pricing" && seen.get("region") !== "us-east-1") throw new AwsRefused(`refused: ${shown}`);
  if (service !== "sts" && !seen.has("profile")) throw new AwsRefused("refused: no profile");
  return { kind: "network", service, op, shown };
}

// ---------- child environment (W-1) ----------

const DROP_ALWAYS = new Set(["AWS_PROFILE", "AWS_DEFAULT_PROFILE", "AWS_REGION", "AWS_DEFAULT_REGION"]);
const DROP_WITH_PROFILE = new Set([
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_SESSION_TOKEN",
  "AWS_SECURITY_TOKEN",
  "AWS_CREDENTIAL_EXPIRATION",
  "AWS_CONTAINER_CREDENTIALS_FULL_URI",
  "AWS_CONTAINER_CREDENTIALS_RELATIVE_URI",
  "AWS_CONTAINER_AUTHORIZATION_TOKEN",
  "AWS_CONTAINER_AUTHORIZATION_TOKEN_FILE",
  "AWS_WEB_IDENTITY_TOKEN_FILE",
  "AWS_ROLE_ARN",
  "AWS_ROLE_SESSION_NAME",
]);

// Copy of env without the variables that could select another identity, region or endpoint. With a profile the
// profile is the only credential source, so credential variables go too (local probes need none, so they never see them).
// Names compare upper-cased (Windows).
function childEnv(env, { profile, dropCredentials } = {}) {
  const out = {};
  for (const key of Object.keys(env || {})) {
    const upper = key.toUpperCase();
    if (DROP_ALWAYS.has(upper) || upper.startsWith("AWS_ENDPOINT_URL")) continue;
    if ((profile || dropCredentials) && (DROP_WITH_PROFILE.has(upper) || upper.startsWith("AWS_BEARER_TOKEN"))) continue;
    if (upper === "AWS_PAGER") continue;
    out[key] = env[key];
  }
  out.AWS_PAGER = "";
  return out;
}

// ---------- resolution (DD-16) ----------

function realOrResolved(p) {
  try {
    return fs.realpathSync(p);
  } catch (_) {
    return path.resolve(p);
  }
}

function insideDir(p, root, platform) {
  const fold = platform === "win32" || platform === "darwin" ? (s) => s.toLowerCase() : (s) => s;
  const a = fold(realOrResolved(p));
  const b = fold(realOrResolved(root));
  return a === b || a.startsWith(b.endsWith(path.sep) ? b : b + path.sep);
}

function isRegularFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch (_) {
    return false;
  }
}

function isExecutable(p, platform) {
  if (platform === "win32") return true;
  try {
    fs.accessSync(p, fs.constants.X_OK);
    return true;
  } catch (_) {
    return false;
  }
}

// Never by bare name. AKILI_AWS_BIN (an absolute path; the test seam) wins and is not searched for elsewhere when
// invalid. Otherwise PATH is walked in order, skipping empty, relative and "." entries and anything inside the
// target; Windows tries only the `.exe` suffix (a .cmd/.bat cannot run under execFile without a shell, A-15).
function resolveAws({ env = process.env, platform = process.platform, target } = {}) {
  const override = env.AKILI_AWS_BIN;
  if (typeof override === "string" && override !== "") {
    return path.isAbsolute(override) && isRegularFile(override) ? override : null;
  }
  const pathKey = Object.keys(env).find((k) => k.toUpperCase() === "PATH");
  const raw = pathKey ? env[pathKey] : "";
  if (typeof raw !== "string" || raw === "") return null;
  const delimiter = platform === "win32" ? ";" : ":";
  const name = platform === "win32" ? "aws.exe" : "aws";
  for (let entry of raw.split(delimiter)) {
    if (platform === "win32" && entry.length >= 2 && entry.startsWith('"') && entry.endsWith('"')) entry = entry.slice(1, -1);
    if (entry === "" || entry === "." || !path.isAbsolute(entry)) continue;
    if (target && insideDir(entry, target, platform)) continue;
    const candidate = path.join(entry, name);
    if (!isRegularFile(candidate) || !isExecutable(candidate, platform)) continue;
    if (target && insideDir(candidate, target, platform)) continue;
    return candidate;
  }
  return null;
}

// ---------- runner ----------

const MAX_BUFFER = 256 * 1024 * 1024; // pricing get-products can return many megabytes
const TIMEOUT_MS = 120000;

function defaultRunner({ bin, args, env, cwd, maxBuffer, timeout }) {
  try {
    const stdout = childProcess.execFileSync(bin, args, {
      env,
      cwd,
      maxBuffer,
      timeout,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    return {
      status: typeof err.status === "number" ? err.status : null,
      stdout: typeof err.stdout === "string" ? err.stdout : "",
      stderr: typeof err.stderr === "string" ? err.stderr : "",
      errorCode: err.code || null,
    };
  }
}

// ---------- error mapping: codes only (B-12) ----------

const EXPIRED = /ExpiredToken|Token has expired|security token included in the request is (?:expired|invalid)|InvalidClientTokenId|UnrecognizedClientException|InvalidToken|Unable to locate credentials|Error loading SSO Token|SSO session|AuthFailure|credentials.*(?:expired|invalid)/i;
const DENIED = /AccessDenied|UnauthorizedOperation|is not authorized to perform|not authorized/i;
const THROTTLED = /Throttling|Rate exceeded|TooManyRequests|RequestLimitExceeded/i;
const NOT_FOUND = /does not exist|ValidationError.*(?:not found|does not exist)|could not be found|NoSuchEntity|ResourceNotFound/i;

function pascal(kebab) {
  return kebab
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

// The denied action is derived from the argv that ran, never parsed out of the error text.
function actionOf(service, op) {
  return `${service}:${pascal(op)}`;
}

function failure(code, extra) {
  const out = { ok: false, code };
  if (extra && extra.action) {
    out.action = extra.action;
    out.reason = `${code} (${extra.action})`;
  } else {
    out.reason = code;
  }
  return out;
}

function mapError(res, service, op) {
  const text = typeof res.stderr === "string" ? res.stderr : "";
  if (EXPIRED.test(text)) return failure("expired-credentials");
  if (DENIED.test(text)) return failure("denied", { action: actionOf(service, op) });
  if (THROTTLED.test(text)) return failure("throttled");
  if (NOT_FOUND.test(text)) return failure("not-found");
  return failure("other");
}

// ---------- boundary strip (DD-12, DD-24) ----------

const DROP_KEY = /^(?:PhysicalResourceId|StackId|RootId|ParentId|ChangeSetId|Account|AccountId|OwnerId|UserId|Parameters|Outputs)$|(?:Arn|ARN|Arns|ARNs)$/;

function strip(value, { scrubValues = true } = {}) {
  if (typeof value === "string") return scrubValues ? redact.scrub(value) : value;
  if (Array.isArray(value)) return value.map((v) => strip(v, { scrubValues }));
  if (value !== null && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value)) {
      if (DROP_KEY.test(key)) continue;
      out[redact.scrub(key)] = strip(value[key], { scrubValues });
    }
    return out;
  }
  return value;
}

function principalTypeOf(arn) {
  if (typeof arn !== "string") return "other";
  const parts = arn.split(":");
  const resource = parts.length >= 6 ? parts.slice(5).join(":") : "";
  if (resource === "root") return "root";
  const kind = resource.split("/")[0];
  return ["user", "role", "assumed-role", "federated-user"].includes(kind) ? kind : "other";
}

function maskAccount(account) {
  return typeof account === "string" && /^[0-9]{12}$/.test(account) ? `********${account.slice(-4)}` : null;
}

// ---------- the client ----------

function createClient({ runner = defaultRunner, bin, env = process.env, tmpdir = os.tmpdir(), target, platform = process.platform } = {}) {
  const resolved = bin === undefined ? resolveAws({ env, platform, target }) : bin;

  function spawn(argv, { profile, dropCredentials } = {}) {
    const args = resolved === process.execPath && env.AKILI_AWS_STUB ? [env.AKILI_AWS_STUB, ...argv] : argv;
    return runner({ bin: resolved, args, env: childEnv(env, { profile, dropCredentials }), cwd: tmpdir, maxBuffer: MAX_BUFFER, timeout: TIMEOUT_MS });
  }

  function exec(argv, { profile } = {}) {
    const shape = classify(argv);
    if (!resolved) return failure("no-cli");
    return { shape, res: spawn(argv, { profile, dropCredentials: shape.kind === "probe" }) };
  }

  function network(service, op, { profile, region, flags = {} } = {}) {
    const shown = `${service} ${op}`;
    const entry = Object.prototype.hasOwnProperty.call(NETWORK, shown) ? NETWORK[shown] : undefined;
    if (!entry) throw new AwsRefused(`refused: ${shown}`);
    if (service !== "sts" && (profile === undefined || profile === null || profile === "")) throw new AwsRefused("refused: no profile");
    if (profile !== undefined && profile !== null && profile !== "") validate.profile(profile);

    const argv = [service, op];
    for (const name of Object.keys(flags)) {
      if (!entry.flags.includes(name)) throw new AwsRefused(`refused: ${shown}`);
      argv.push(`--${name}`, FLAG_VALIDATORS[name](flags[name]));
    }
    argv.push("--output", "json");
    if (profile) argv.push("--profile", profile);
    if (service === "pricing") argv.push("--region", "us-east-1");
    else if (region !== undefined && region !== null && region !== "") argv.push("--region", validate.region(region));
    else if (service === "cloudformation") throw new ArgError("--region", "required");

    const ran = exec(argv, { profile });
    if (ran.ok === false) return ran;
    const { res } = ran;
    if (res.status !== 0) return mapError(res, service, op);
    let parsed;
    try {
      parsed = JSON.parse(res.stdout);
    } catch (_) {
      return failure("other");
    }
    if (service === "sts") {
      return { ok: true, data: { principalType: principalTypeOf(parsed && parsed.Arn), accountMasked: maskAccount(parsed && parsed.Account) } };
    }
    return { ok: true, data: strip(parsed, { scrubValues: service !== "pricing" }) };
  }

  function probe(name, { profile } = {}) {
    if (!Object.prototype.hasOwnProperty.call(PROBES, name)) throw new AwsRefused(`refused: probe ${String(name)}`);
    const argv = [...PROBES[name].argv];
    if (name === "region") argv.push(validate.profile(profile));
    const ran = exec(argv, { profile: name === "region" ? profile : undefined });
    if (ran.ok === false) return ran;
    const { res } = ran;
    const text = typeof res.stdout === "string" ? res.stdout : "";
    if (name === "version") {
      const m = /^aws-cli\/(\d+)\.(\d+)\.(\d+)/.exec(text.trim());
      if (res.status !== 0 || !m) return failure("other");
      return { ok: true, data: { version: `aws-cli/${m[1]}.${m[2]}.${m[3]}`, major: Number(m[1]) } };
    }
    if (name === "profiles") {
      if (res.status !== 0) return failure("other");
      const profiles = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => PATTERNS.profile.test(l) && !l.startsWith("-"));
      return { ok: true, data: { profiles } };
    }
    // `configure get region` exits 1 with no output when the profile has none: that is data, not an error.
    const region = text.trim();
    return { ok: true, data: { region: PATTERNS.region.test(region) ? region : null } };
  }

  return { available: Boolean(resolved), bin: resolved, network, probe };
}

module.exports = {
  AwsRefused,
  ArgError,
  ALLOWED,
  PARAMFILE_PREFIXES,
  MAX_BUFFER,
  validate,
  classify,
  childEnv,
  resolveAws,
  createClient,
  strip,
  principalTypeOf,
  maskAccount,
  defaultRunner,
};
