"use strict";

// @akili-spec changes/akili-finops (T3)
//
// Seams: lib/aws.cjs (resolver, allowlist, profile rule, child env, error codes, boundary strip) and
// lib/live.cjs (exact stack names, three-way drift, closest source), driven through an injected runner
// (DD-1). No test here ever reaches AWS: every client gets a fake runner and an explicit `bin`, and every
// resolver test builds its own PATH. Requirements: FR-3, FR-4, FR-5, FR-6, FR-8, NFR-3, NFR-4; DD-12,
// DD-16, DD-20, DD-22, DD-24.
//
// Expected values are literals written by hand. Account-like and physical-ID-like strings are assembled
// at runtime so no 12-digit literal and no real ARN is committed (NFR-5).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const LIB = path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib");
const aws = require(path.join(LIB, "aws.cjs"));
const live = require(path.join(LIB, "live.cjs"));
const redact = require(path.join(LIB, "redact.cjs"));

const ACCT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2].join("");
const USER_ARN = ["arn", "aws", "iam", "", ACCT, "user/synthetic-user"].join(":");
const STACK_ARN = ["arn", "aws", "cloudformation", "us-east-1", ACCT, "stack/demo/guid"].join(":");
const VPC_ID = ["vpc", "0a1b2c3d4e5f60718"].join("-");
const FAKE_BIN = path.join(path.parse(process.cwd()).root, "fake-dir", "aws");
const TMP = "/neutral-tmp";

// Every argv any fake runner in this file ever receives; the sweep test at the end checks all of them.
const SEEN_ARGV = [];

function fakeRunner(respond) {
  const calls = [];
  const runner = (call) => {
    calls.push(call);
    SEEN_ARGV.push(call.args);
    return respond ? respond(call) : { status: 0, stdout: "{}", stderr: "" };
  };
  runner.calls = calls;
  return runner;
}

const ok = (obj) => ({ status: 0, stdout: JSON.stringify(obj), stderr: "" });
const fail = (stderr) => ({ status: 254, stdout: "", stderr });

function clientWith(respond, env) {
  const runner = fakeRunner(respond);
  const client = aws.createClient({ runner, bin: FAKE_BIN, env: env || { PATH: "/usr/bin" }, tmpdir: TMP, platform: "linux" });
  return { client, runner };
}

function tmp(t, prefix = "finops-aws-") {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function plant(dir, name, mode = 0o755) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  fs.writeFileSync(file, "#!/bin/sh\nexit 0\n", { mode });
  return file;
}

// ---------- FR-4: the allowlist (DD-12, DD-20) ----------

test("a verb outside the allowlist is refused by name and never reaches the runner (FR-4 write attempt)", () => {
  const { client, runner } = clientWith();
  const cases = [
    ["cloudformation", "delete-stack"],
    ["cloudformation", "create-stack"],
    ["cloudformation", "get-template"], // FR-4 permits it, DD-12 narrows it away
    ["ce", "get-cost-and-usage"],
    ["s3api", "put-object"],
    ["ec2", "create-tags"],
    ["sts", "assume-role"],
    ["iam", "create-user"],
  ];
  for (const [service, op] of cases) {
    assert.throws(() => client.network(service, op, { profile: "p1", region: "us-east-1" }), { message: `refused: ${service} ${op}` });
  }
  assert.equal(runner.calls.length, 0, "a refused call must not reach the runner");
});

test("the exact allowlist: 6 network shapes and 3 local probe shapes, nothing else", () => {
  assert.deepEqual(
    [...aws.ALLOWED.network],
    [
      "sts get-caller-identity",
      "pricing describe-services",
      "pricing get-attribute-values",
      "pricing get-products",
      "cloudformation describe-stacks",
      "cloudformation list-stack-resources",
    ]
  );
  assert.deepEqual([...aws.ALLOWED.probes], ["--version", "configure list-profiles", "configure get region --profile <p>"]);
});

test("classify refuses every argv outside the nine shapes (unknown probe and network argv alike)", () => {
  const bad = [
    [["configure", "set", "region", "us-east-1"], "refused: configure set"],
    [["configure", "list"], "refused: configure list"],
    [["configure", "get", "aws_access_key_id", "--profile", "p1"], "refused: configure get"],
    [["--version", "--debug"], "refused: --version --debug"],
    [["s3", "ls"], "refused: s3 ls"],
    [["sts", "get-caller-identity", "--output", "json", "--query", "Account"], "refused: sts get-caller-identity"],
    [["sts", "get-caller-identity", "--output", "text"], "refused: sts get-caller-identity"],
    [["sts", "get-caller-identity"], "refused: sts get-caller-identity"],
    [["pricing", "get-products", "--service-code", "AmazonEC2", "--output", "json", "--profile", "p1", "--region", "eu-west-1"], "refused: pricing get-products"],
  ];
  for (const [argv, message] of bad) assert.throws(() => aws.classify(argv), { message }, argv.join(" "));
  assert.deepEqual(aws.classify(["--version"]), { kind: "probe", name: "version" });
  assert.deepEqual(aws.classify(["configure", "list-profiles"]), { kind: "probe", name: "profiles" });
});

test("each allowed call spawns exactly its argv: --output json, explicit profile, Price List always us-east-1", () => {
  const { client, runner } = clientWith();
  client.network("sts", "get-caller-identity", {});
  client.network("sts", "get-caller-identity", { profile: "p1", region: "eu-west-1" });
  client.network("pricing", "describe-services", { profile: "p1", region: "eu-west-1", flags: { "max-results": "1" } });
  client.network("pricing", "get-attribute-values", { profile: "p1", flags: { "service-code": "AmazonEC2", "attribute-name": "productFamily" } });
  const filters = JSON.stringify([{ Type: "TERM_MATCH", Field: "regionCode", Value: "eu-west-1" }]);
  client.network("pricing", "get-products", { profile: "p1", region: "eu-west-1", flags: { "service-code": "AmazonEC2", filters } });
  client.network("cloudformation", "describe-stacks", { profile: "p1", region: "eu-west-1", flags: { "stack-name": "Demo-Stack" } });
  client.network("cloudformation", "list-stack-resources", { profile: "p1", region: "eu-west-1", flags: { "stack-name": "Demo-Stack" } });
  assert.deepEqual(
    runner.calls.map((c) => c.args),
    [
      ["sts", "get-caller-identity", "--output", "json"],
      ["sts", "get-caller-identity", "--output", "json", "--profile", "p1", "--region", "eu-west-1"],
      ["pricing", "describe-services", "--max-results", "1", "--output", "json", "--profile", "p1", "--region", "us-east-1"],
      ["pricing", "get-attribute-values", "--service-code", "AmazonEC2", "--attribute-name", "productFamily", "--output", "json", "--profile", "p1", "--region", "us-east-1"],
      ["pricing", "get-products", "--service-code", "AmazonEC2", "--filters", filters, "--output", "json", "--profile", "p1", "--region", "us-east-1"],
      ["cloudformation", "describe-stacks", "--stack-name", "Demo-Stack", "--output", "json", "--profile", "p1", "--region", "eu-west-1"],
      ["cloudformation", "list-stack-resources", "--stack-name", "Demo-Stack", "--output", "json", "--profile", "p1", "--region", "eu-west-1"],
    ]
  );
});

test("the three local probes spawn exactly their argv (DD-20)", () => {
  const { client, runner } = clientWith((c) => {
    if (c.args[0] === "--version") return { status: 0, stdout: "aws-cli/2.15.0 Python/3.11.6 Linux/6.1 exe/x86_64\n", stderr: "" };
    if (c.args[1] === "list-profiles") return { status: 0, stdout: "alpha\nbeta\n", stderr: "" };
    return { status: 0, stdout: "eu-west-1\n", stderr: "" };
  });
  assert.deepEqual(client.probe("version"), { ok: true, data: { version: "aws-cli/2.15.0", major: 2 } });
  assert.deepEqual(client.probe("profiles"), { ok: true, data: { profiles: ["alpha", "beta"] } });
  assert.deepEqual(client.probe("region", { profile: "alpha" }), { ok: true, data: { region: "eu-west-1" } });
  assert.deepEqual(
    runner.calls.map((c) => c.args),
    [["--version"], ["configure", "list-profiles"], ["configure", "get", "region", "--profile", "alpha"]]
  );
  assert.throws(() => client.probe("credentials"), { message: "refused: probe credentials" });
  assert.throws(() => client.probe("region", { profile: "--debug" }), { flag: "--profile" });
  assert.equal(runner.calls.length, 3);
});

test("a profile with no region configured is data, not an error (configure get exits 1, no output)", () => {
  const { client } = clientWith(() => ({ status: 1, stdout: "", stderr: "" }));
  assert.deepEqual(client.probe("region", { profile: "alpha" }), { ok: true, data: { region: null } });
});

// ---------- FR-3: the profile rule (W-1) ----------

test("a network call other than sts without a validated profile is refused: no profile (W-1, FR-3 shell default differs)", () => {
  const { client, runner } = clientWith();
  assert.doesNotThrow(() => client.network("sts", "get-caller-identity", {}));
  for (const [service, op, flags] of [
    ["pricing", "describe-services", {}],
    ["pricing", "get-products", { "service-code": "AmazonEC2", filters: "[]" }],
    ["cloudformation", "describe-stacks", { "stack-name": "Demo" }],
    ["cloudformation", "list-stack-resources", { "stack-name": "Demo" }],
  ]) {
    assert.throws(() => client.network(service, op, { region: "us-east-1", flags }), { message: "refused: no profile" }, `${service} ${op}`);
    assert.throws(() => client.network(service, op, { profile: "", region: "us-east-1", flags }), { message: "refused: no profile" });
  }
  assert.equal(runner.calls.length, 1, "only the sts call was spawned");
});

// ---------- DD-22: argument validation ----------

test("values that could become an option or a parameter-file reference are rejected naming the flag, never the value (DD-22, P-23)", () => {
  const { client, runner } = clientWith();
  const stackCall = (value) => () => client.network("cloudformation", "describe-stacks", { profile: "p1", region: "us-east-1", flags: { "stack-name": value } });
  const cases = [
    ["--profile", "--debug", () => aws.validate.profile("--debug")],
    ["--profile", "-x1", () => aws.validate.profile("-x1")],
    ["--profile", "file://x", () => aws.validate.profile("file://x")],
    ["--profile", "bad profile", () => aws.validate.profile("bad profile")],
    ["--region", "--regionx", () => aws.validate.region("--regionx")],
    ["--region", "us-east", () => aws.validate.region("us-east")],
    ["--region", "US-EAST-1", () => aws.validate.region("US-EAST-1")],
    ["--live", "file://x", () => aws.validate.stack("file://x")],
    ["--live", "fileb://x", () => aws.validate.stack("fileb://x")],
    ["--live", "https://example.invalid/t", () => aws.validate.stack("https://example.invalid/t")],
    ["--live", "http://example.invalid/t", () => aws.validate.stack("http://example.invalid/t")],
    ["--live", "-stack", () => aws.validate.stack("-stack")],
    ["--live", "1stack", () => aws.validate.stack("1stack")],
    ["--filters", "file://filters.json", () => aws.validate.filters("file://filters.json")],
    ["--filters", '{"a":1}', () => aws.validate.filters('{"a":1}')],
    ["--stack-name", "file://x", stackCall("file://x")],
    ["--profile", "--debug", () => client.network("sts", "get-caller-identity", { profile: "--debug" })],
    ["--region", "--debug", () => client.network("sts", "get-caller-identity", { profile: "p1", region: "--debug" })],
  ];
  const long = "a".repeat(129);
  cases.push(["--profile", long, () => aws.validate.profile(long)], ["--live", long, () => aws.validate.stack(long)]);
  for (const [flag, value, fn] of cases) {
    assert.throws(fn, (err) => {
      assert.equal(err.name, "ArgError");
      assert.equal(err.flag, flag, `${flag} for ${value.slice(0, 12)}`);
      assert.ok(err.message.startsWith(`bad argument: ${flag}`));
      assert.ok(!err.message.includes(value), "the message must not echo the value");
      return true;
    });
  }
  assert.equal(runner.calls.length, 0);
  assert.equal(aws.validate.profile("team_a+b=c,d.e@f-g"), "team_a+b=c,d.e@f-g");
  assert.equal(aws.validate.region("ap-southeast-2"), "ap-southeast-2");
  assert.equal(aws.validate.stack("Demo-Stack-01"), "Demo-Stack-01");
});

test("the parameter-file prefixes are the four the AWS CLI guides name (P-23, settled at source in T3)", () => {
  assert.deepEqual([...aws.PARAMFILE_PREFIXES], ["file://", "fileb://", "http://", "https://"]);
});

// ---------- W-1: the child environment ----------

test("the child env drops profile, region, endpoint variables; credentials too when a profile is given; pager is empty (W-1)", () => {
  const parent = {
    PATH: "/usr/bin",
    HOME: "/home/u",
    AWS_PROFILE: "other",
    AWS_DEFAULT_PROFILE: "other",
    AWS_REGION: "eu-west-1",
    AWS_DEFAULT_REGION: "eu-west-1",
    AWS_ENDPOINT_URL: "http://127.0.0.1:1",
    AWS_ENDPOINT_URL_S3: "http://127.0.0.1:2",
    AWS_ACCESS_KEY_ID: "synthetic-id",
    AWS_SECRET_ACCESS_KEY: "synthetic-secret",
    AWS_SESSION_TOKEN: "synthetic-token",
    AWS_PAGER: "less",
    AWS_CONFIG_FILE: "/home/u/.aws/config",
    AKILI_NOTE: "kept",
  };
  const without = aws.childEnv(parent, {});
  assert.deepEqual(Object.keys(without).sort(), ["AKILI_NOTE", "AWS_ACCESS_KEY_ID", "AWS_CONFIG_FILE", "AWS_PAGER", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN", "HOME", "PATH"]);
  assert.equal(without.AWS_PAGER, "");
  const withProfile = aws.childEnv(parent, { profile: "p1" });
  assert.deepEqual(Object.keys(withProfile).sort(), ["AKILI_NOTE", "AWS_CONFIG_FILE", "AWS_PAGER", "HOME", "PATH"]);
  assert.deepEqual(Object.keys(aws.childEnv({ Aws_Profile: "x", aws_endpoint_url_dynamodb: "y", Path: "p" }, {})).sort(), ["AWS_PAGER", "Path"]);
  assert.deepEqual(Object.keys(parent).length, 14, "the parent env is not mutated");
});

test("the runner gets the resolved absolute binary, a neutral cwd, a raised maxBuffer and the scrubbed env", () => {
  const { client, runner } = clientWith(undefined, { PATH: "/usr/bin", AWS_PROFILE: "other", AWS_REGION: "eu-west-1" });
  client.network("sts", "get-caller-identity", { profile: "p1" });
  const [call] = runner.calls;
  assert.equal(call.bin, FAKE_BIN);
  assert.ok(path.isAbsolute(call.bin));
  assert.equal(call.cwd, TMP);
  assert.ok(call.maxBuffer >= 100 * 1024 * 1024, `maxBuffer ${call.maxBuffer}`);
  assert.equal(call.env.AWS_PAGER, "");
  assert.ok(!("AWS_PROFILE" in call.env) && !("AWS_REGION" in call.env));
});

test("local probes never see credential variables, with or without a profile (DD-20)", () => {
  const env = { PATH: "/usr/bin", AWS_ACCESS_KEY_ID: "synthetic-id", AWS_SECRET_ACCESS_KEY: "synthetic-secret", AWS_PROFILE: "other" };
  const { client, runner } = clientWith(() => ({ status: 0, stdout: "aws-cli/2.1.0\n", stderr: "" }), env);
  client.probe("version");
  client.probe("profiles");
  client.probe("region", { profile: "alpha" });
  for (const call of runner.calls) assert.deepEqual(Object.keys(call.env).sort(), ["AWS_PAGER", "PATH"], call.args.join(" "));
});

// ---------- B-12 / DD-24: codes only ----------

test("AWS errors cross the boundary as codes only, never the raw text (B-12, DD-24)", () => {
  const rawDenied = `An error occurred (AccessDenied) when calling the GetProducts operation: User: ${USER_ARN} is not authorized to perform: pricing:GetProducts`;
  const cases = [
    [rawDenied, { ok: false, code: "denied", action: "pricing:GetProducts", reason: "denied (pricing:GetProducts)" }],
    [`An error occurred (ExpiredToken) when calling the GetProducts operation: The security token included in the request is expired (${USER_ARN})`, { ok: false, code: "expired-credentials", reason: "expired-credentials" }],
    ["Error when retrieving token from sso: Token has expired and refresh failed", { ok: false, code: "expired-credentials", reason: "expired-credentials" }],
    [`An error occurred (Throttling) when calling the GetProducts operation: Rate exceeded ${USER_ARN}`, { ok: false, code: "throttled", reason: "throttled" }],
    [`An error occurred (ValidationError) when calling the GetProducts operation: something unrecognized ${USER_ARN}`, { ok: false, code: "other", reason: "other" }],
  ];
  for (const [stderr, expected] of cases) {
    const { client } = clientWith(() => fail(stderr));
    const got = client.network("pricing", "get-products", { profile: "p1", flags: { "service-code": "AmazonEC2" } });
    assert.deepEqual(got, expected);
    const text = JSON.stringify(got);
    assert.equal(redact.scan(text).length, 0, "no redaction class in an error result");
    assert.ok(!text.includes(ACCT) && !text.includes("arn:") && !text.includes("operation"), text);
  }
  const { client } = clientWith(() => fail("An error occurred (ValidationError) when calling the DescribeStacks operation: Stack with id Demo does not exist"));
  assert.deepEqual(client.network("cloudformation", "describe-stacks", { profile: "p1", region: "us-east-1", flags: { "stack-name": "Demo" } }), { ok: false, code: "not-found", reason: "not-found" });
});

test("a missing AWS CLI is the code no-cli and spawns nothing", () => {
  const runner = fakeRunner();
  const client = aws.createClient({ runner, bin: null, env: {}, tmpdir: TMP });
  assert.equal(client.available, false);
  assert.deepEqual(client.network("sts", "get-caller-identity", {}), { ok: false, code: "no-cli", reason: "no-cli" });
  assert.equal(runner.calls.length, 0);
});

// ---------- boundary strip (DD-12, DD-24, FR-11) ----------

test("physical IDs, ARNs and account fields never leave aws.cjs; sts keeps only principal type and the masked account", () => {
  const stackDoc = {
    Stacks: [{ StackName: "Demo", StackId: STACK_ARN, StackStatus: "CREATE_COMPLETE", RoleARN: USER_ARN, NotificationARNs: [STACK_ARN], Parameters: [{ ParameterKey: "Vpc", ParameterValue: VPC_ID }], Tags: [{ Key: "owner", Value: `ops-${ACCT}` }] }],
  };
  const { client } = clientWith(() => ok(stackDoc));
  const described = client.network("cloudformation", "describe-stacks", { profile: "p1", region: "us-east-1", flags: { "stack-name": "Demo" } });
  assert.equal(described.ok, true);
  const text = JSON.stringify(described.data);
  assert.equal(redact.scan(text).length, 0, text);
  assert.ok(text.includes("CREATE_COMPLETE") && text.includes("<redacted:account>"));
  assert.ok(!("StackId" in described.data.Stacks[0]) && !("Parameters" in described.data.Stacks[0]));

  const listed = {
    StackResourceSummaries: [{ LogicalResourceId: "Vpc", PhysicalResourceId: VPC_ID, ResourceType: "AWS::EC2::VPC", ResourceStatus: "CREATE_COMPLETE" }],
  };
  const second = clientWith(() => ok(listed)).client.network("cloudformation", "list-stack-resources", { profile: "p1", region: "us-east-1", flags: { "stack-name": "Demo" } });
  assert.deepEqual(second.data, { StackResourceSummaries: [{ LogicalResourceId: "Vpc", ResourceType: "AWS::EC2::VPC", ResourceStatus: "CREATE_COMPLETE" }] });

  const assumed = ["arn", "aws", "sts", "", ACCT, "assumed-role/ops/session"].join(":");
  const id = clientWith(() => ok({ UserId: "AIDASYNTHETIC", Account: ACCT, Arn: assumed })).client.network("sts", "get-caller-identity", { profile: "p1" });
  assert.deepEqual(id, { ok: true, data: { principalType: "assumed-role", accountMasked: "********9012" } });
  assert.deepEqual(aws.principalTypeOf(USER_ARN), "user");
  assert.deepEqual(aws.principalTypeOf(["arn", "aws", "iam", "", ACCT, "root"].join(":")), "root");
  assert.deepEqual(aws.principalTypeOf("nonsense"), "other");
  assert.equal(aws.maskAccount("123"), null);
});

// ---------- DD-16 / S-3 / P-18: resolution ----------

test("AKILI_AWS_BIN wins when absolute and a regular file; an invalid value is missing, never a PATH fallback", (t) => {
  const dir = tmp(t);
  const real = plant(path.join(dir, "ok"), "tool");
  const onPath = plant(path.join(dir, "path"), "aws");
  assert.equal(aws.resolveAws({ env: { AKILI_AWS_BIN: real, PATH: path.dirname(onPath) }, platform: "linux" }), real);
  assert.equal(aws.resolveAws({ env: { AKILI_AWS_BIN: "relative/aws", PATH: path.dirname(onPath) }, platform: "linux" }), null);
  assert.equal(aws.resolveAws({ env: { AKILI_AWS_BIN: path.join(dir, "absent"), PATH: path.dirname(onPath) }, platform: "linux" }), null);
});

// A POSIX PATH is ":"-delimited, so it cannot carry a Windows host's drive-letter temp paths ("C:\..."): this
// half runs on POSIX hosts only. The Windows half below runs on every host.
test("PATH walk: first absolute, executable regular file wins (P-18)", { skip: process.platform === "win32" ? "a ':'-delimited POSIX PATH cannot hold drive-letter paths; the win32 walk is covered on every host" : false }, (t) => {
  const dir = tmp(t);
  const first = path.join(dir, "first");
  const second = path.join(dir, "second");
  plant(second, "aws");
  const hit = plant(first, "aws");
  assert.equal(aws.resolveAws({ env: { PATH: [first, second].join(":") }, platform: "linux" }), hit);
  assert.equal(aws.resolveAws({ env: { PATH: [path.join(dir, "nowhere"), second].join(":") }, platform: "linux" }), path.join(second, "aws"));
});

test("PATH walk: Windows tries only the .exe suffix (P-18)", (t) => {
  const dir = tmp(t);
  const win = path.join(dir, "win");
  plant(win, "aws.cmd");
  plant(win, "aws.bat");
  plant(win, "aws");
  assert.equal(aws.resolveAws({ env: { PATH: win }, platform: "win32" }), null, "only .exe on Windows");
  const exe = plant(win, "aws.exe");
  assert.equal(aws.resolveAws({ env: { Path: win }, platform: "win32" }), exe);
});

test("a non-executable file named aws is skipped on POSIX hosts", { skip: process.platform === "win32" ? "mode bits are not meaningful on Windows" : false }, (t) => {
  const dir = tmp(t);
  plant(dir, "aws", 0o644);
  assert.equal(aws.resolveAws({ env: { PATH: dir }, platform: "linux" }), null);
});

test("PATH entries that are empty, '.', relative or inside the target never resolve (S-3, FR-6, enumerated)", (t) => {
  const root = tmp(t);
  const target = path.join(root, "target");
  const outside = path.join(root, "outside");
  fs.mkdirSync(outside);
  const names = process.platform === "win32" ? ["aws.exe"] : ["aws"];
  const planted = [];
  for (const n of names) {
    planted.push(plant(target, n), plant(path.join(target, "bin"), n));
  }
  const sep = path.delimiter;
  const previous = process.cwd();
  process.chdir(target);
  try {
    const variants = {
      "target root as cwd, PATH without it": outside,
      "PATH entry '.'": ".",
      "PATH entry relative 'bin'": "bin",
      "PATH entry relative './bin'": "./bin",
      "empty PATH entry": [outside, "", outside].join(sep),
      "leading empty PATH entry": [sep, outside].join(""),
      "absolute PATH entry inside the target": target,
      "absolute PATH entry inside the target (subdirectory)": path.join(target, "bin"),
    };
    for (const [label, value] of Object.entries(variants)) {
      assert.equal(aws.resolveAws({ env: { PATH: value }, platform: process.platform, target }), null, label);
    }
    // control: the same planted files ARE found when the walk is not told about the target and the entry is absolute
    const found = aws.resolveAws({ env: { PATH: target }, platform: process.platform });
    assert.ok(found && planted.includes(found), "positive control: the planted file is a valid hit outside the rule");
  } finally {
    process.chdir(previous);
  }
});

test("a PATH entry that is a symlink into the target is skipped (S-3)", (t) => {
  const root = tmp(t);
  const target = path.join(root, "target");
  plant(path.join(target, "bin"), process.platform === "win32" ? "aws.exe" : "aws");
  const link = path.join(root, "linked");
  try {
    fs.symlinkSync(path.join(target, "bin"), link, "dir");
  } catch (err) {
    t.skip(`symlink creation refused by this OS (${err.code})`);
    return;
  }
  assert.equal(aws.resolveAws({ env: { PATH: link }, platform: process.platform, target }), null);
});

// ---------- FR-8 / DD-12: live read and drift ----------

const summaries = (rows) => ({ StackResourceSummaries: rows.map(([id, type, status]) => ({ LogicalResourceId: id, ResourceType: type, ResourceStatus: status || "CREATE_COMPLETE", PhysicalResourceId: VPC_ID })) });

function liveClient(script) {
  return clientWith((c) => {
    const key = c.args.slice(0, 2).join(" ");
    const stack = c.args[c.args.indexOf("--stack-name") + 1];
    const entry = script[`${key} ${stack}`] || script[key];
    return entry ? entry(c) : fail("unscripted");
  });
}

test("a stack is read by exact name through describe-stacks then list-stack-resources only; deleted resources are dropped (DD-12)", () => {
  const { client, runner } = liveClient({
    "cloudformation describe-stacks": () => ok({ Stacks: [{ StackName: "Demo", StackStatus: "UPDATE_COMPLETE" }] }),
    "cloudformation list-stack-resources": () => ok(summaries([["Vpc", "AWS::EC2::VPC"], ["Gone", "AWS::SQS::Queue", "DELETE_COMPLETE"], ["Api", "AWS::ApiGatewayV2::Api"]])),
  });
  const got = live.readStack(client, { profile: "p1", region: "us-east-1", name: "Demo" });
  assert.deepEqual(got, {
    name: "Demo",
    region: "us-east-1",
    status: "ok",
    stackStatus: "UPDATE_COMPLETE",
    resources: [
      { logicalId: "Api", ResourceType: "AWS::ApiGatewayV2::Api" },
      { logicalId: "Vpc", ResourceType: "AWS::EC2::VPC" },
    ],
  });
  assert.deepEqual(
    runner.calls.map((c) => c.args.slice(0, 4)),
    [
      ["cloudformation", "describe-stacks", "--stack-name", "Demo"],
      ["cloudformation", "list-stack-resources", "--stack-name", "Demo"],
    ]
  );
  assert.equal(redact.scan(JSON.stringify(got)).length, 0);
});

test("stack name not found: the exact line, the other stacks proceed (FR-8)", () => {
  const { client } = liveClient({
    "cloudformation describe-stacks Missing": () => fail("An error occurred (ValidationError) when calling the DescribeStacks operation: Stack with id Missing does not exist"),
    "cloudformation describe-stacks Present": () => ok({ Stacks: [{ StackName: "Present", StackStatus: "CREATE_COMPLETE" }] }),
    "cloudformation list-stack-resources Present": () => ok(summaries([["Vpc", "AWS::EC2::VPC"]])),
  });
  const read = live.readStacks(client, { profile: "p1", region: "eu-west-1", names: ["Missing", "Present"] });
  assert.deepEqual(read.lines, ["not found: Missing in p1/eu-west-1"]);
  assert.deepEqual(read.stacks.map((s) => [s.name, s.status]), [["Missing", "not-found"], ["Present", "ok"]]);
});

test("live read denied: the line names the action and carries the fix (FR-5)", () => {
  const { client } = liveClient({
    "cloudformation describe-stacks": () => ok({ Stacks: [{ StackName: "Demo", StackStatus: "CREATE_COMPLETE" }] }),
    "cloudformation list-stack-resources": () => fail(`An error occurred (AccessDenied) when calling the ListStackResources operation: User: ${USER_ARN} is not authorized to perform: cloudformation:ListStackResources`),
  });
  const read = live.readStacks(client, { profile: "p1", region: "us-east-1", names: ["Demo"] });
  assert.deepEqual(read.lines, ["not run — denied: cloudformation:ListStackResources"]);
  assert.equal(read.stacks[0].status, "denied");
  assert.equal(read.stacks[0].fix.length, 1);
  assert.ok(read.stacks[0].fix[0].startsWith("grant cloudformation:ListStackResources"));
  assert.equal(redact.scan(JSON.stringify(read)).length, 0);
});

test("an expired credential stops AWS work: later stacks are not called (FR-5)", () => {
  const { client, runner } = liveClient({ "cloudformation describe-stacks": () => fail("An error occurred (ExpiredToken) when calling the DescribeStacks operation: expired") });
  const read = live.readStacks(client, { profile: "p1", region: "us-east-1", names: ["One", "Two", "Three"] });
  assert.equal(runner.calls.length, 1);
  assert.deepEqual(read.stacks.map((s) => s.status), ["expired-credentials", "expired-credentials", "expired-credentials"]);
  assert.ok(read.stacks[0].fix.includes("aws sso login --profile p1"));
});

test("three-way drift by logical ID and type; live-only resources are cost-relevant when the type can cost money (FR-8)", () => {
  const iac = [
    { logicalId: "Api", ResourceType: "AWS::ApiGatewayV2::Api" },
    { logicalId: "Queue", ResourceType: "AWS::SQS::Queue" },
    { logicalId: "OnlyInCode", ResourceType: "AWS::SNS::Topic" },
    { logicalId: "Role", ResourceType: "AWS::IAM::Role" },
  ];
  const liveRows = [
    { logicalId: "Api", ResourceType: "AWS::ApiGatewayV2::Api" },
    { logicalId: "Queue", ResourceType: "AWS::SNS::Topic" },
    { logicalId: "Role", ResourceType: "AWS::IAM::Role" },
    { logicalId: "SecretsEndpoint", ResourceType: "AWS::EC2::VPCEndpoint" },
    { logicalId: "RoleLive", ResourceType: "AWS::IAM::Role" },
    { logicalId: "Meta", ResourceType: "AWS::CDK::Metadata" },
  ];
  const d = live.drift(iac, liveRows);
  assert.deepEqual(d.inIacNotLive, [{ logicalId: "OnlyInCode", ResourceType: "AWS::SNS::Topic" }]);
  assert.deepEqual(d.typeMismatch, [{ logicalId: "Queue", iacType: "AWS::SQS::Queue", liveType: "AWS::SNS::Topic" }]);
  assert.deepEqual(d.liveNotInIac, [
    { logicalId: "Meta", ResourceType: "AWS::CDK::Metadata", costClass: "free", costRelevant: false },
    { logicalId: "RoleLive", ResourceType: "AWS::IAM::Role", costClass: "free", costRelevant: false },
    { logicalId: "SecretsEndpoint", ResourceType: "AWS::EC2::VPCEndpoint", costClass: "mixed", costRelevant: true },
  ]);
});

test("closest source = fewest differences, a fact about the diff; none when no stack was read (FR-8 pilot shape)", () => {
  const sources = [
    { path: "a/synth.template.json", status: "read", resources: [{ logicalId: "Vpc", ResourceType: "AWS::EC2::VPC" }, { logicalId: "Fn", ResourceType: "AWS::Lambda::Function" }, { logicalId: "Extra", ResourceType: "AWS::SQS::Queue" }] },
    { path: "b/hand.template.yaml", status: "read", resources: [{ logicalId: "Vpc", ResourceType: "AWS::EC2::VPC" }, { logicalId: "Fn2", ResourceType: "AWS::Lambda::Function" }] },
    { path: "c/app/cdk.json", status: "not-read", resources: [] },
  ];
  const stacks = [
    { name: "Demo", status: "ok", resources: [{ logicalId: "Vpc", ResourceType: "AWS::EC2::VPC" }, { logicalId: "Fn2", ResourceType: "AWS::Lambda::Function" }, { logicalId: "ExtraEndpoint", ResourceType: "AWS::EC2::VPCEndpoint" }] },
  ];
  const out = live.analyze(sources, stacks);
  assert.equal(out.closestSource, "b/hand.template.yaml");
  assert.deepEqual(out.drift.map((d) => [d.source, d.differences]), [["a/synth.template.json", 4], ["b/hand.template.yaml", 1]]);
  assert.deepEqual(out.drift[1].liveNotInIac, [{ logicalId: "ExtraEndpoint", ResourceType: "AWS::EC2::VPCEndpoint", costClass: "mixed", costRelevant: true }]);
  assert.equal(live.analyze(sources, [{ name: "Demo", status: "not-found" }]).closestSource, null);
});

test("several stacks: each stack is diffed against each source alone; ties go to the earlier path; closestSource is null (FR-8, DD-28)", () => {
  const r = (id, type) => ({ logicalId: id, ResourceType: type });
  const small = [r("JobsQueue", "AWS::SQS::Queue"), r("AlertsTopic", "AWS::SNS::Topic")];
  const large = [r("Api", "AWS::ApiGatewayV2::Api"), r("ApiFn", "AWS::Lambda::Function"), r("ApiFnRole", "AWS::IAM::Role"), r("Table", "AWS::DynamoDB::Table"), r("UploadsBucket", "AWS::S3::Bucket")];
  const sources = [
    { path: "z/large.json", status: "read", resources: large },
    { path: "m/twin.json", status: "read", resources: small },
    { path: "a/small.json", status: "read", resources: small },
  ];
  const stacks = [
    { name: "AppStack", status: "ok", resources: [...small, r("LiveOnlyEndpoint", "AWS::EC2::VPCEndpoint")] },
    { name: "Gone", status: "not-found" },
    { name: "DataStack", status: "ok", resources: large },
  ];
  const out = live.analyze(sources, stacks);
  assert.equal(out.closestSource, null);
  assert.deepEqual(out.closestByStack, [{ stack: "AppStack", source: "a/small.json" }, { stack: "DataStack", source: "z/large.json" }]);
  assert.equal(out.drift.length, 6);
  const app = out.drift.find((d) => d.source === "a/small.json" && d.stack === "AppStack");
  assert.deepEqual(app.liveNotInIac.map((x) => x.logicalId), ["LiveOnlyEndpoint"]);
  assert.equal(out.drift.find((d) => d.source === "z/large.json" && d.stack === "AppStack").differences, 8);
  // one ok stack among several named: the single stack's closest source is kept
  assert.equal(live.analyze(sources, [stacks[0], stacks[1]]).closestSource, "a/small.json");
});

test("inventory.md prints one closest-source line per stack with that stack's live-only cost-relevant list; unchanged without live (FR-8, DD-28)", () => {
  const render = require(path.join(LIB, "render.cjs"));
  const sources = [{ path: "a/small.json", kind: "cfn-json", status: "read", resources: [] }];
  const plain = render.inventoryMd({ today: "2026-12-02", sources });
  assert.ok(!plain.includes("Live drift"));
  assert.equal(render.inventoryMd({ today: "2026-12-02", sources, live: null }), plain);
  const ep = { logicalId: "LiveOnlyEndpoint", ResourceType: "AWS::EC2::VPCEndpoint", costClass: "mixed", costRelevant: true };
  const quiet = { logicalId: "Meta", ResourceType: "AWS::CDK::Metadata", costClass: "free", costRelevant: false };
  const md = render.inventoryMd({
    today: "2026-12-02",
    sources,
    live: {
      status: "run",
      closestByStack: [{ stack: "AppStack", source: "a/small.json" }, { stack: "DataStack", source: "z/large.json" }],
      drift: [
        { source: "a/small.json", stack: "AppStack", differences: 2, liveNotInIac: [ep, quiet] },
        { source: "z/large.json", stack: "DataStack", differences: 0, liveNotInIac: [] },
        { source: "z/large.json", stack: "AppStack", differences: 9, liveNotInIac: [{ ...ep, logicalId: "Wrong" }] },
      ],
    },
  });
  assert.ok(md.includes("- Stack AppStack: closest source a/small.json (2 differences)\n  - live only, cost-relevant: LiveOnlyEndpoint (AWS::EC2::VPCEndpoint)\n- Stack DataStack: closest source z/large.json (0 differences)\n"));
  assert.ok(!md.includes("Wrong") && !md.includes("Meta"));
});

test("inventory.md closest-source line is singular for exactly one difference: (1 difference), (0 differences), (2 differences)", () => {
  const render = require(path.join(LIB, "render.cjs"));
  const sources = [{ path: "a/small.json", kind: "cfn-json", status: "read", resources: [] }];
  const md = render.inventoryMd({
    today: "2026-12-02",
    sources,
    live: {
      status: "run",
      closestByStack: [{ stack: "One", source: "a/small.json" }, { stack: "Zero", source: "a/small.json" }, { stack: "Two", source: "a/small.json" }],
      drift: [
        { source: "a/small.json", stack: "One", differences: 1, liveNotInIac: [] },
        { source: "a/small.json", stack: "Zero", differences: 0, liveNotInIac: [] },
        { source: "a/small.json", stack: "Two", differences: 2, liveNotInIac: [] },
      ],
    },
  });
  assert.ok(md.includes("- Stack One: closest source a/small.json (1 difference)\n"));
  assert.ok(md.includes("- Stack Zero: closest source a/small.json (0 differences)\n"));
  assert.ok(md.includes("- Stack Two: closest source a/small.json (2 differences)\n"));
  assert.ok(!md.includes("1 differences"));
});

test("hostile logical IDs stay plain data (no prototype keys, no throw)", () => {
  const evil = ["__proto__", "constructor", "prototype", "hasOwnProperty"];
  const iac = evil.map((id) => ({ logicalId: id, ResourceType: "AWS::SQS::Queue" }));
  const d = live.drift(iac, [{ logicalId: "__proto__", ResourceType: "AWS::SQS::Queue" }]);
  assert.deepEqual(d.inIacNotLive.map((r) => r.logicalId), ["constructor", "hasOwnProperty", "prototype"]);
  assert.deepEqual(d.liveNotInIac, []);
});

// ---------- NFR-3 / NFR-4: the sweep ----------

test("sweep: every argv any test here handed a runner is inside the allowlist (zero non-allowlisted calls)", () => {
  assert.ok(SEEN_ARGV.length >= 30, `the sweep must not be vacuous: ${SEEN_ARGV.length} argv seen`);
  const shapes = new Set();
  for (const argv of SEEN_ARGV) {
    const shape = aws.classify(argv);
    shapes.add(shape.kind === "probe" ? `probe:${shape.name}` : shape.shown);
  }
  assert.deepEqual([...shapes].sort(), [
    "cloudformation describe-stacks",
    "cloudformation list-stack-resources",
    "pricing describe-services",
    "pricing get-attribute-values",
    "pricing get-products",
    "probe:profiles",
    "probe:region",
    "probe:version",
    "sts get-caller-identity",
  ]);
});
