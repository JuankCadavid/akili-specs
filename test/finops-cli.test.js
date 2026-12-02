"use strict";

// @akili-spec changes/akili-finops (T3)
//
// Seam: scripts/finops.cjs as a real child process (`preflight`, `inventory`), with the AWS CLI replaced by
// the stub in test/fixtures/finops/aws-stub.cjs.txt (copied to a temp .cjs here, so `node --test` never
// discovers it) and reached only through AKILI_AWS_BIN = process.execPath. Every child gets a masked
// environment: PATH is an empty directory, so a real `aws` on this machine can never run (NFR-3, NFR-4).
// Requirements: FR-2 (checks 1-7, date first), FR-3, FR-4, FR-5, FR-6, FR-8, FR-11; DD-14, DD-16, DD-22, DD-24.
//
// Account-like, ARN-like and physical-ID-like strings are assembled at runtime (NFR-5).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const SKILL = path.join(ROOT, ".claude", "skills", "finops", "scripts");
const FINOPS = path.join(SKILL, "finops.cjs");
const finops = require(FINOPS);
const aws = require(path.join(SKILL, "lib", "aws.cjs"));
const STUB_SOURCE = path.join(__dirname, "fixtures", "finops", "aws-stub.cjs.txt");
const FIXTURES = path.join(__dirname, "fixtures", "finops");

const ACCT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2].join("");
const USER_ARN = ["arn", "aws", "iam", "", ACCT, "user/synthetic-user"].join(":");
const VPC_ID = ["vpc", "0a1b2c3d4e5f60718"].join("-");

// Every argv any stub invocation received in this file; the sweep test at the end checks all of them.
const ALL_STUB_ARGV = [];

function tmp(t, prefix = "finops-cli-") {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// A sandbox: an empty PATH directory, the stub copied to a .cjs, a scenario file and a log file.
function sandbox(t) {
  const dir = tmp(t);
  const emptyBin = path.join(dir, "empty-bin");
  fs.mkdirSync(emptyBin);
  const stub = path.join(dir, "aws-stub.cjs");
  fs.copyFileSync(STUB_SOURCE, stub);
  const neutral = path.join(dir, "neutral-tmp");
  fs.mkdirSync(neutral);
  return { dir, emptyBin, neutral, stub, log: path.join(dir, "stub.log"), scenario: path.join(dir, "scenario.json") };
}

function readLog(sb) {
  if (!fs.existsSync(sb.log)) return [];
  const rows = fs
    .readFileSync(sb.log, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  for (const r of rows) ALL_STUB_ARGV.push(r.argv);
  return rows;
}

// Runs finops.cjs as a child. `scenario` (object) switches the stub on; without it no AWS CLI is reachable.
function run(sb, args, { scenario, env = {}, cwd, pathValue } = {}) {
  const childEnv = { PATH: pathValue === undefined ? sb.emptyBin : pathValue, TMPDIR: sb.neutral, TEMP: sb.neutral, TMP: sb.neutral, ...env };
  if (process.platform === "win32" && process.env.SystemRoot) childEnv.SystemRoot = process.env.SystemRoot;
  if (scenario) {
    fs.writeFileSync(sb.scenario, JSON.stringify(scenario));
    Object.assign(childEnv, { AKILI_AWS_BIN: process.execPath, AKILI_AWS_STUB: sb.stub, STUB_LOG: sb.log, STUB_SCENARIO: sb.scenario });
  }
  const r = spawnSync(process.execPath, [FINOPS, ...args], { env: childEnv, cwd: cwd || sb.dir, encoding: "utf8" });
  assert.equal(r.error, undefined, "the child process must start");
  return r;
}

function parseOut(r) {
  const nl = r.stdout.indexOf("\n");
  return { first: r.stdout.slice(0, nl), json: JSON.parse(r.stdout.slice(nl + 1)) };
}

// ---------- scenario pieces ----------

const VERSION = { stdout: "aws-cli/2.15.0 Python/3.11.6 Linux/6.1 exe/x86_64\n" };
const PROFILES = { stdout: "alpha\nbeta\n" };
const REGION = { stdout: "eu-west-1\n" };
const STS = { stdout: JSON.stringify({ UserId: "AIDASYNTHETIC", Account: ACCT, Arn: USER_ARN }) };
const PRICING = { stdout: JSON.stringify({ Services: [{ ServiceCode: "AmazonEC2" }] }) };
const denied = (what) => ({ status: 254, stderr: `An error occurred (AccessDenied) when calling the ${what} operation: User: ${USER_ARN} is not authorized to perform: ${what}\n` });
const expired = { status: 254, stderr: `An error occurred (ExpiredToken) when calling the GetCallerIdentity operation: The security token included in the request is expired (${USER_ARN})\n` };

const base = () => ({ "--version": VERSION, "configure list-profiles": PROFILES, "configure get region": REGION, "sts get-caller-identity": STS, "pricing describe-services": PRICING });

function stage(t, name) {
  const dest = path.join(tmp(t), name);
  fs.cpSync(path.join(FIXTURES, name), dest, { recursive: true });
  const renamed = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const full = path.join(dir, entry.name);
      if (entry.name === "cdk-out") fs.renameSync(full, path.join(dir, "cdk.out"));
      else renamed(full);
    }
  };
  renamed(dest);
  return dest;
}

function emptyTarget(t) {
  const dir = path.join(tmp(t), "target");
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, "template.json"), JSON.stringify({ Resources: { Queue: { Type: "AWS::SQS::Queue" } } }));
  return dir;
}

const stateOf = (json) => json.rows.map((r) => `${r.n}:${r.state}`);

// ---------- FR-2: the checklist, in order, date first ----------

test("everything present: seven rows in order, all ok, the date line first, the account masked (FR-2)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const scenario = {
    ...base(),
    "cloudformation describe-stacks": { stdout: JSON.stringify({ Stacks: [{ StackName: "Demo", StackStatus: "CREATE_COMPLETE" }] }) },
    "cloudformation list-stack-resources": { stdout: JSON.stringify({ StackResourceSummaries: [] }) },
  };
  const before = new Date().toISOString().slice(0, 10);
  const r = run(sb, ["preflight", "--target", target, "--profile", "alpha", "--live", "Demo", "--mode", "estimate"], {
    scenario,
    env: { AWS_PROFILE: "unrelated", AWS_REGION: "ap-south-1", AWS_ACCESS_KEY_ID: "synthetic-key-id", AWS_ENDPOINT_URL: "http://127.0.0.1:9" },
  });
  const after = new Date().toISOString().slice(0, 10);
  assert.equal(r.status, 0, r.stderr);
  const { first, json } = parseOut(r);
  assert.match(first, /^Date \(UTC\): \d{4}-\d{2}-\d{2}$/);
  assert.ok([before, after].includes(first.slice("Date (UTC): ".length)), first);
  assert.equal(json.today, first.slice("Date (UTC): ".length));
  assert.deepEqual(stateOf(json), ["1:ok", "2:ok", "3:ok", "4:ok", "5:ok", "6:ok", "7:ok"]);
  assert.deepEqual(json.identity, { principalType: "user", accountMasked: "********9012" });
  assert.equal(json.capabilities.canPrice, true);
  assert.equal(json.capabilities.canReadLive, true);
  assert.ok(json.rows.every((row) => Array.isArray(row.fix) && typeof row.what === "string" && typeof row.why === "string"));
  assert.ok(!r.stdout.includes(ACCT) && !r.stdout.includes("arn:"), "no account number and no ARN on stdout");

  const log = readLog(sb);
  assert.deepEqual(
    log.map((l) => (l.argv[0].startsWith("-") ? l.argv[0] : l.argv.slice(0, 2).join(" "))),
    ["--version", "configure list-profiles", "sts get-caller-identity", "pricing describe-services", "configure get", "cloudformation describe-stacks", "cloudformation list-stack-resources"]
  );
  for (const call of log) {
    assert.equal(fs.realpathSync(call.cwd), fs.realpathSync(sb.neutral), "the child runs in the neutral temp directory, never in the target");
    assert.equal(call.env.AWS_PAGER, "");
    for (const gone of ["AWS_PROFILE", "AWS_REGION", "AWS_DEFAULT_REGION", "AWS_ENDPOINT_URL", "AWS_ACCESS_KEY_ID"]) {
      assert.ok(!(gone in call.env), `${gone} must not reach the AWS CLI when --profile is given`);
    }
  }
  const sts = log.find((l) => l.argv[0] === "sts");
  assert.deepEqual(sts.argv, ["sts", "get-caller-identity", "--output", "json", "--profile", "alpha"]);
  const price = log.find((l) => l.argv[0] === "pricing");
  assert.deepEqual(price.argv.slice(-2), ["--region", "us-east-1"]);
});

test("the date is printed before the first AWS call: event order through main() with an injected runner (FR-2)", () => {
  const events = [];
  const target = fs.mkdtempSync(path.join(os.tmpdir(), "finops-order-"));
  fs.writeFileSync(path.join(target, "t.json"), JSON.stringify({ Resources: { Q: { Type: "AWS::SQS::Queue" } } }));
  try {
    const runner = (call) => {
      events.push({ aws: call.args });
      if (call.args[0] === "--version") return { status: 0, stdout: "aws-cli/2.15.0 Python/3.11.6\n", stderr: "" };
      if (call.args[0] === "configure") return { status: 0, stdout: "alpha\n", stderr: "" };
      if (call.args[0] === "sts") return { status: 0, stdout: JSON.stringify({ Account: ACCT, Arn: USER_ARN }), stderr: "" };
      return { status: 0, stdout: "{}", stderr: "" };
    };
    const code = finops.main(["preflight", "--target", target, "--profile", "alpha", "--mode", "estimate"], {
      write: (text) => events.push({ write: text }),
      env: { AKILI_AWS_BIN: process.execPath, PATH: "" },
      now: () => new Date("2026-12-01T23:59:59Z"),
      runner,
    });
    assert.equal(code, 0);
    assert.equal(events[0].write, "Date (UTC): 2026-12-01\n");
    const firstAws = events.findIndex((e) => e.aws);
    assert.ok(firstAws > 0, "the first AWS call comes after the date line");
    assert.ok(events.slice(firstAws).filter((e) => e.write).length === 1, "the checklist document is written once, after the calls");
    assert.equal(JSON.parse(events[events.length - 1].write).today, "2026-12-01");
  } finally {
    fs.rmSync(target, { recursive: true, force: true });
  }
});

// ---------- FR-2: Missing AWS CLI ----------

test("missing AWS CLI: check 2 missing with the install and verify commands, AWS checks skipped, inventory continues, nothing installed (FR-2)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const r = run(sb, ["preflight", "--target", target, "--profile", "alpha", "--mode", "estimate"]); // no stub, PATH is an empty dir
  assert.equal(r.status, 0, r.stderr);
  const { json } = parseOut(r);
  assert.deepEqual(stateOf(json), ["1:ok", "2:missing", "3:skipped", "4:skipped", "5:skipped", "6:skipped", "7:ok"]);
  const row2 = json.rows[1];
  assert.ok(row2.fix.some((f) => /^install the AWS CLI v2 \(the user runs this\): /.test(f)), row2.fix.join("|"));
  assert.ok(row2.fix.includes("verify with: aws --version"));
  assert.ok(json.notes.some((n) => n.includes("pricing and --live are skipped") && n.includes("Nothing was installed or configured")));
  assert.equal(json.capabilities.aws, false);
  assert.equal(fs.existsSync(sb.log), false, "no AWS CLI was ever started");
  assert.equal(json.rows[6].state, "ok", "the IaC inventory check still runs");
});

// ---------- FR-2 / FR-5: Price List denied, expired credentials ----------

test("Price List denied: check 5 denied with the three actions and the policy path; text never reaches stdout (FR-2, FR-5)", (t) => {
  const sb = sandbox(t);
  const target = emptyTarget(t);
  const r = run(sb, ["preflight", "--target", target, "--profile", "alpha", "--mode", "estimate"], { scenario: { ...base(), "pricing describe-services": denied("pricing:GetProducts") } });
  assert.equal(r.status, 0, "denied is data, not a failure");
  const { json } = parseOut(r);
  assert.deepEqual(stateOf(json), ["1:ok", "2:ok", "3:ok", "4:ok", "5:denied", "6:skipped", "7:ok"]);
  const fix = json.rows[4].fix.join(" ");
  for (const action of ["pricing:DescribeServices", "pricing:GetAttributeValues", "pricing:GetProducts", "references/iam-readonly.md"]) assert.ok(fix.includes(action), `${action} in ${fix}`);
  assert.equal(json.capabilities.canPrice, false);
  assert.ok(json.notes.some((n) => n.includes("not estimated (price list unavailable (<reason>))") && n.includes("prices.json") && !n.includes("no price source")));
  for (const leak of [ACCT, "arn:", "AccessDenied", "is not authorized"]) assert.ok(!r.stdout.includes(leak), `${leak} must not reach stdout`);
});

test("expired credentials stop AWS work with the sso/configure fix; later AWS checks are skipped and the IaC check still runs (FR-5)", (t) => {
  const sb = sandbox(t);
  const target = emptyTarget(t);
  const r = run(sb, ["preflight", "--target", target, "--profile", "alpha", "--mode", "estimate", "--live", "Demo"], { scenario: { ...base(), "sts get-caller-identity": expired } });
  assert.equal(r.status, 0);
  const { json } = parseOut(r);
  assert.deepEqual(stateOf(json), ["1:ok", "2:ok", "3:ok", "4:missing", "5:skipped", "6:skipped", "7:ok"]);
  assert.deepEqual(json.rows[3].fix, ["aws sso login --profile alpha", "or aws configure (static keys)"]);
  assert.equal(json.rows[3].what, "credentials are expired or invalid (expired-credentials)");
  assert.deepEqual(readLog(sb).map((l) => l.argv[0]), ["--version", "configure", "sts"], "no pricing or cloudformation call after the failure");
  assert.ok(!r.stdout.includes("ExpiredToken") && !r.stdout.includes("arn:"));
});

test("an unrecognized AWS error reaches the checklist as a code only, never as its text (B-12, DD-24)", (t) => {
  const sb = sandbox(t);
  const target = emptyTarget(t);
  const stderr = `An error occurred (SomethingNew) when calling the GetCallerIdentity operation: arn-bearing text ${USER_ARN}\n`;
  const r = run(sb, ["preflight", "--target", target, "--profile", "alpha"], { scenario: { ...base(), "sts get-caller-identity": { status: 254, stderr } } });
  assert.equal(r.status, 0, "exit 0: the checklist is data");
  const { json } = parseOut(r);
  assert.equal(json.rows[3].state, "missing");
  assert.equal(json.rows[3].what, "credentials are expired or invalid (other)");
  assert.ok(!r.stdout.includes("SomethingNew") && !r.stdout.includes("arn-bearing") && !r.stdout.includes("redacted"), r.stdout);
});

// ---------- FR-3: the shell default must not be used ----------

test("no --profile: only sts runs, on the default chain without AWS_PROFILE; pricing and cloudformation are never called (FR-3)", (t) => {
  const sb = sandbox(t);
  const target = emptyTarget(t);
  const r = run(sb, ["preflight", "--target", target, "--mode", "estimate", "--live", "Demo"], {
    scenario: { ...base(), "cloudformation describe-stacks": { stdout: "{}" } },
    env: { AWS_PROFILE: "unrelated", AWS_DEFAULT_PROFILE: "unrelated", AWS_REGION: "ap-south-1" },
  });
  assert.equal(r.status, 0);
  const { json } = parseOut(r);
  assert.deepEqual(stateOf(json), ["1:ok", "2:ok", "3:skipped", "4:ok", "5:skipped", "6:skipped", "7:ok"]);
  assert.equal(json.rows[3].fix[0], "confirm this identity or name a profile with --profile before any further AWS call");
  assert.equal(json.capabilities.identityConfirmed, false);
  const log = readLog(sb);
  assert.deepEqual(log.map((l) => l.argv[0]), ["--version", "sts"]);
  assert.deepEqual(log[1].argv, ["sts", "get-caller-identity", "--output", "json"]);
  assert.ok(!("AWS_PROFILE" in log[1].env) && !("AWS_DEFAULT_PROFILE" in log[1].env) && !("AWS_REGION" in log[1].env), JSON.stringify(log[1].env));
});

// ---------- FR-6: target code is never executed (S-3) ----------

const PLANTED = { skip: process.platform === "win32" ? "a planted aws.exe cannot be a shell script; the resolver is covered by test/finops-aws.test.js on every OS" : false };

function plantedScript(file, marker, output) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `#!/bin/sh\necho ran >> "${marker}"\n${output ? `echo "${output}"\n` : ""}`, { mode: 0o755 });
}

test("a planted aws in the target never runs: PATH '.', relative, empty and in-target entries (FR-6, S-3, enumerated)", PLANTED, (t) => {
  const sb = sandbox(t);
  const target = path.join(sb.dir, "target");
  const marker = path.join(sb.dir, "PLANTED-RAN");
  plantedScript(path.join(target, "aws"), marker);
  plantedScript(path.join(target, "bin", "aws"), marker);
  fs.writeFileSync(path.join(target, "t.json"), JSON.stringify({ Resources: { Q: { Type: "AWS::SQS::Queue" } } }));
  const sep = path.delimiter;
  const variants = {
    "cwd is the target, PATH without it": sb.emptyBin,
    "PATH entry '.'": ".",
    "PATH entry relative 'bin'": "bin",
    "PATH entry './bin'": "./bin",
    "empty PATH entry": [sb.emptyBin, "", sb.emptyBin].join(sep),
    "PATH starting with an empty entry": `${sep}${sb.emptyBin}`,
    "absolute PATH entry inside the target": target,
    "absolute PATH entry inside the target (bin)": path.join(target, "bin"),
  };
  for (const [label, pathValue] of Object.entries(variants)) {
    const r = run(sb, ["preflight", "--target", target], { cwd: target, pathValue });
    assert.equal(r.status, 0, `${label}: ${r.stderr}`);
    assert.equal(fs.existsSync(marker), false, `${label}: the planted aws ran`);
    const { json } = parseOut(r);
    assert.equal(json.rows[1].state, "missing", label);
  }
});

test("control: an aws on an absolute PATH entry outside the target is found and runs (the planted-aws test can detect execution)", PLANTED, (t) => {
  const sb = sandbox(t);
  const target = path.join(sb.dir, "target");
  fs.mkdirSync(target);
  fs.writeFileSync(path.join(target, "t.json"), JSON.stringify({ Resources: { Q: { Type: "AWS::SQS::Queue" } } }));
  const outside = path.join(sb.dir, "outside-bin");
  const marker = path.join(sb.dir, "CONTROL-RAN");
  plantedScript(path.join(outside, "aws"), marker, "aws-cli/2.0.1 Python/3.9 Linux/6.1");
  const r = run(sb, ["preflight", "--target", target], { cwd: target, pathValue: outside });
  const { json } = parseOut(r);
  assert.equal(json.rows[1].state, "ok");
  assert.equal(json.rows[1].what, "aws-cli/2.0.1");
  assert.equal(fs.existsSync(marker), true);
});

// ---------- FR-8 / FR-5: inventory with --live ----------

// The deployed stack of the synthetic pilot: the hand-written CFN template's resources (hand-listed from the
// fixture) plus two interface endpoints that exist only live.
const LIVE_ROWS = [
  ["Api", "AWS::ApiGatewayV2::Api"],
  ["ApiFn", "AWS::Lambda::Function"],
  ["ApiFnRole", "AWS::IAM::Role"],
  ["ApiSecret", "AWS::SecretsManager::Secret"],
  ["ApiStage", "AWS::ApiGatewayV2::Stage"],
  ["Database", "AWS::RDS::DBInstance"],
  ["Distribution", "AWS::CloudFront::Distribution"],
  ["EdgeFunction", "AWS::CloudFront::Function"],
  ["JobsQueue", "AWS::SQS::Queue"],
  ["Nat", "AWS::EC2::NatGateway"],
  ["NatEip", "AWS::EC2::EIP"],
  ["S3Endpoint", "AWS::EC2::VPCEndpoint"],
  ["SecretsEndpoint", "AWS::EC2::VPCEndpoint"],
  ["SsmEndpoint", "AWS::EC2::VPCEndpoint"],
  ["Table", "AWS::DynamoDB::Table"],
  ["UploadsBucket", "AWS::S3::Bucket"],
  ["UserPool", "AWS::Cognito::UserPool"],
  ["Vpc", "AWS::EC2::VPC"],
  ["LiveOnlyEcrEndpoint", "AWS::EC2::VPCEndpoint"],
  ["LiveOnlyLogsEndpoint", "AWS::EC2::VPCEndpoint"],
].map(([id, type]) => ({ LogicalResourceId: id, ResourceType: type, ResourceStatus: "CREATE_COMPLETE", PhysicalResourceId: VPC_ID }));

const STACK_OK = { stdout: JSON.stringify({ Stacks: [{ StackName: "Demo", StackId: USER_ARN, StackStatus: "UPDATE_COMPLETE" }] }) };
const LIVE_OK = { stdout: JSON.stringify({ StackResourceSummaries: LIVE_ROWS }) };

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

test("pilot shape: the hand-written CFN is the closest source; live-only endpoints are reported cost-relevant; inventory.json carries no physical ID (FR-8)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const scenario = { ...base(), "cloudformation describe-stacks": STACK_OK, "cloudformation list-stack-resources": LIVE_OK };
  const r = run(sb, ["inventory", "--target", target, "--profile", "alpha", "--live", "Demo"], { scenario });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const { first, json } = parseOut(r);
  assert.match(first, /^Date \(UTC\): /);
  assert.equal(json.live.status, "run");
  assert.equal(json.live.closestSource, "infra/cfn/app.template.yaml");
  const byName = new Map(json.live.drift.map((d) => [d.source, d]));
  assert.deepEqual(byName.get("infra/cfn/app.template.yaml"), { source: "infra/cfn/app.template.yaml", inIacNotLive: 0, liveNotInIac: 2, typeMismatch: 0, liveOnlyCostRelevant: 2 });
  assert.equal(byName.get("cdk/cdk.out/PilotStack.template.json").inIacNotLive > 0, true);
  assert.deepEqual(json.written, ["inventory.json"]);
  assert.ok(json.notes.some((n) => n.startsWith("more than one IaC source found")));

  const file = path.join(target, "docs", "finops", "inventory.json");
  const doc = readJson(file);
  assert.equal(doc.schemaVersion, 1);
  assert.equal(doc.live.closestSource, "infra/cfn/app.template.yaml");
  const yamlDrift = doc.live.drift.find((d) => d.source === "infra/cfn/app.template.yaml");
  assert.deepEqual(yamlDrift.liveNotInIac, [
    { logicalId: "LiveOnlyEcrEndpoint", ResourceType: "AWS::EC2::VPCEndpoint", costClass: "mixed", costRelevant: true },
    { logicalId: "LiveOnlyLogsEndpoint", ResourceType: "AWS::EC2::VPCEndpoint", costClass: "mixed", costRelevant: true },
  ]);
  const text = fs.readFileSync(file, "utf8");
  for (const leak of [VPC_ID, "PhysicalResourceId", "arn:", ACCT]) assert.ok(!text.includes(leak), `${leak} in inventory.json`);
  assert.equal(readLog(sb).filter((l) => l.argv[0] === "cloudformation").length, 2);
});

// FR-8 Several live stacks (DD-28): two templates (small, large) and two stacks, each matching one template.
// The union rule and the per-stack rule disagree on AppStack: the union holds the large template's five resources,
// so the large template would be "closest" to both.
const row = (id, type) => ({ LogicalResourceId: id, ResourceType: type, ResourceStatus: "CREATE_COMPLETE", PhysicalResourceId: VPC_ID });
const stackOk = (name) => ({ stdout: JSON.stringify({ Stacks: [{ StackName: name, StackStatus: "CREATE_COMPLETE" }] }) });
const rowsOf = (rows) => ({ stdout: JSON.stringify({ StackResourceSummaries: rows }) });

function multiScenario() {
  return {
    ...base(),
    "cloudformation describe-stacks AppStack": stackOk("AppStack"),
    "cloudformation describe-stacks DataStack": stackOk("DataStack"),
    "cloudformation list-stack-resources AppStack": rowsOf([
      row("JobsQueue", "AWS::SQS::Queue"),
      row("AlertsTopic", "AWS::SNS::Topic"),
      row("LiveOnlyEndpoint", "AWS::EC2::VPCEndpoint"),
    ]),
    "cloudformation list-stack-resources DataStack": rowsOf([
      row("Api", "AWS::ApiGatewayV2::Api"),
      row("ApiFn", "AWS::Lambda::Function"),
      row("ApiFnRole", "AWS::IAM::Role"),
      row("Table", "AWS::DynamoDB::Table"),
      row("UploadsBucket", "AWS::S3::Bucket"),
    ]),
  };
}

test("several live stacks: each stack names its own closest source, never the union's winner (FR-8, DD-28)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "multi-stack");
  const r = run(sb, ["inventory", "--target", target, "--profile", "alpha", "--region", "eu-west-1", "--live", "AppStack,DataStack"], { scenario: multiScenario() });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const doc = readJson(path.join(target, "docs", "finops", "inventory.json"));
  assert.deepEqual(doc.live.closestByStack, [
    { stack: "AppStack", source: "infra/cfn/small.template.json" },
    { stack: "DataStack", source: "infra/cfn/large.template.json" },
  ]);
  assert.equal(doc.live.closestSource, null);
  assert.equal(doc.live.drift.length, 4, "one entry per source x stack");
  const pick = (source, stack) => doc.live.drift.find((d) => d.source === source && d.stack === stack);
  const mine = pick("infra/cfn/small.template.json", "AppStack");
  assert.equal(mine.differences, 1);
  assert.deepEqual(mine.liveNotInIac.map((x) => [x.logicalId, x.costRelevant]), [["LiveOnlyEndpoint", true]]);
  assert.equal(pick("infra/cfn/large.template.json", "DataStack").differences, 0);
  assert.equal(pick("infra/cfn/large.template.json", "AppStack").differences, 8);

  const { json } = parseOut(r);
  assert.equal(json.live.closestSource, null);
  assert.deepEqual(json.live.closestByStack, doc.live.closestByStack);
  const sm = json.live.drift.find((d) => d.source === "infra/cfn/small.template.json" && d.stack === "AppStack");
  assert.equal(sm.liveOnlyCostRelevant, 1);
});

test("several live stacks: estimate asks for --source (closestSource is null) (DD-9, DD-28)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "multi-stack");
  const out = path.join(tmp(t), "out");
  const r = run(sb, ["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "eu-west-1", "--live", "AppStack,DataStack"], { scenario: multiScenario() });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr + r.stdout, /choose one source with --source/);
});

test("estimate --live A,B --source: README and inventory.md carry one closest-source line per stack (FR-8, DD-28)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "multi-stack");
  const out = path.join(tmp(t), "out");
  const r = run(sb, ["estimate", "--target", target, "--out", out, "--profile", "alpha", "--region", "eu-west-1", "--live", "AppStack,DataStack", "--source", "infra/cfn/small.template.json"], { scenario: multiScenario() });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const readme = fs.readFileSync(path.join(out, "README.md"), "utf8");
  const inv = fs.readFileSync(path.join(out, "inventory.md"), "utf8");
  const a = "- Stack AppStack: closest source infra/cfn/small.template.json (1 differences)";
  const d = "- Stack DataStack: closest source infra/cfn/large.template.json (0 differences)";
  assert.ok(readme.includes(a) && readme.includes(d), readme);
  assert.ok(inv.includes(a) && inv.includes(d), inv);
  assert.ok(inv.includes("  - live only, cost-relevant: LiveOnlyEndpoint (AWS::EC2::VPCEndpoint)"));
});

test("stack name not found: not found: <stack> in <profile>/<region>, the other stack proceeds, the inventory is written (FR-8)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const scenario = {
    ...base(),
    "cloudformation describe-stacks Absent": { status: 254, stderr: "An error occurred (ValidationError) when calling the DescribeStacks operation: Stack with id Absent does not exist\n" },
    "cloudformation describe-stacks Demo": STACK_OK,
    "cloudformation list-stack-resources Demo": LIVE_OK,
  };
  const r = run(sb, ["inventory", "--target", target, "--profile", "alpha", "--region", "eu-west-1", "--live", "Absent,Demo"], { scenario });
  assert.equal(r.status, 0, r.stdout);
  const { json } = parseOut(r);
  assert.deepEqual(json.live.lines, ["not found: Absent in alpha/eu-west-1"]);
  assert.equal(json.live.closestSource, "infra/cfn/app.template.yaml");
  assert.ok(fs.existsSync(path.join(target, "docs", "finops", "inventory.json")));
  const calls = readLog(sb).map((l) => `${l.argv[0]} ${l.argv[1]} ${l.argv[3]}`);
  assert.deepEqual(calls, ["cloudformation describe-stacks Absent", "cloudformation describe-stacks Demo", "cloudformation list-stack-resources Demo"]);
});

test("live read denied: the drift section reads not run - denied: cloudformation:ListStackResources, the fix is named, the IaC inventory is still written (FR-5)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const scenario = { ...base(), "cloudformation describe-stacks": STACK_OK, "cloudformation list-stack-resources": denied("cloudformation:ListStackResources") };
  const r = run(sb, ["inventory", "--target", target, "--profile", "alpha", "--region", "eu-west-1", "--live", "Demo"], { scenario });
  assert.equal(r.status, 0, r.stdout);
  const { json } = parseOut(r);
  assert.deepEqual(json.live.lines, ["not run — denied: cloudformation:ListStackResources"]);
  assert.equal(json.live.status, "not run");
  assert.ok(json.live.fix[0].startsWith("grant cloudformation:ListStackResources to the profile; see "));
  assert.equal(json.live.closestSource, null);
  const doc = readJson(path.join(target, "docs", "finops", "inventory.json"));
  assert.equal(doc.sources.length, 2, "both IaC sources are in the file");
  assert.deepEqual(doc.live.lines, ["not run — denied: cloudformation:ListStackResources"]);
  for (const leak of ["AccessDenied", "arn:", ACCT]) assert.ok(!r.stdout.includes(leak));
});

test("an expired credential during --live stops AWS work; the IaC inventory is still written (FR-5)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const scenario = { ...base(), "cloudformation describe-stacks": expired };
  const r = run(sb, ["inventory", "--target", target, "--profile", "alpha", "--region", "eu-west-1", "--live", "One,Two"], { scenario });
  assert.equal(r.status, 0, r.stdout);
  const { json } = parseOut(r);
  assert.equal(json.live.lines.length, 2);
  assert.ok(json.live.lines.every((l) => l === "not run — expired or invalid credentials"));
  assert.ok(json.live.fix.includes("aws sso login --profile alpha"));
  assert.equal(readLog(sb).filter((l) => l.argv[0] === "cloudformation").length, 1, "AWS work stopped after the first failure");
  assert.ok(fs.existsSync(path.join(target, "docs", "finops", "inventory.json")));
});

test("without --live no CloudFormation call is made, with or without a stub in reach (FR-8)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const r = run(sb, ["inventory", "--target", target, "--profile", "alpha"], { scenario: { ...base(), "cloudformation describe-stacks": STACK_OK } });
  assert.equal(r.status, 0);
  assert.equal(fs.existsSync(sb.log), false, "no AWS call of any kind");
  assert.equal("live" in readJson(path.join(target, "docs", "finops", "inventory.json")), false);
});

test("--live without a confirmed profile makes no AWS call at all (FR-3)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const r = run(sb, ["inventory", "--target", target, "--live", "Demo", "--region", "eu-west-1"], { scenario: { ...base(), "cloudformation describe-stacks": STACK_OK }, env: { AWS_PROFILE: "unrelated" } });
  assert.equal(r.status, 0);
  const { json } = parseOut(r);
  assert.equal(json.live.status, "not run");
  assert.deepEqual(json.live.lines, ["not run — no profile confirmed; no CloudFormation call was made"]);
  assert.equal(fs.existsSync(sb.log), false);
});

test("--out outside the target: nothing is written inside the target (FR-12 plumbing)", (t) => {
  const sb = sandbox(t);
  const target = stage(t, "two-sources");
  const out = path.join(sb.dir, "elsewhere");
  const before = fs.readdirSync(target).sort();
  const r = run(sb, ["inventory", "--target", target, "--out", out]);
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual(fs.readdirSync(target).sort(), before);
  assert.ok(fs.existsSync(path.join(out, "inventory.json")));
});

// ---------- DD-22: exit 3 names the flag, never the value ----------

test("bad arguments exit 3 naming the flag and never echoing the value; no AWS call is made (DD-22)", (t) => {
  const sb = sandbox(t);
  const target = emptyTarget(t);
  const T = ["--target", target];
  const cases = [
    [["preflight", ...T, "--profile", "--debug"], "--profile", "--debug"],
    [["preflight", ...T, "--profile", "file://x"], "--profile", "file://x"],
    [["preflight", ...T, "--profile", "fileb://x"], "--profile", "fileb://x"],
    [["preflight", ...T, "--live", "file://x"], "--live", "file://x"],
    [["preflight", ...T, "--live", "https://h.invalid/t"], "--live", "https://h.invalid/t"],
    [["preflight", ...T, "--live", "ok-one,-bad"], "--live", "-bad"],
    [["preflight", ...T, "--live", "dup,dup"], "--live", "dup,dup"],
    [["preflight", ...T, "--region", "--debug"], "--region", "--debug"],
    [["preflight", ...T, "--region", "mars-1"], "--region", "mars-1"],
    [["preflight", ...T, "--mode", "destroy"], "--mode", "destroy"],
    [["preflight", ...T, "--prices", "stale"], "--prices", "stale"],
    [["inventory", ...T, "--ownership", "root"], "--ownership", "root"],
    [["inventory", ...T, "--out", "--debug"], "--out", "--debug"],
    [["inventory"], "--target", null],
    [["inventory", "--target", path.join(target, "does-not-exist")], "--target", "does-not-exist"],
    [["preflight", ...T, "--profile", "p1", "--profile", "p2"], "--profile", "p2"],
    [["preflight", ...T, "--profile"], "--profile", null],
  ];
  for (const [args, flag, value] of cases) {
    const r = run(sb, args, { scenario: base() });
    assert.equal(r.status, 3, args.join(" "));
    const out = JSON.parse(r.stdout);
    assert.equal(out.error, "bad-argument");
    assert.equal(out.flag, flag, args.join(" "));
    if (value) assert.ok(!r.stdout.includes(value), `value echoed: ${args.join(" ")}`);
    assert.ok(!r.stdout.startsWith("Date"), "nothing ran, so no date line");
  }
  for (const args of [["preflight", ...T, "--bogus", "x"], ["estimates", ...T], ["preflight", target], ["preflight", ...T, "--profile=p1"]]) {
    const r = run(sb, args, { scenario: base() });
    assert.equal(r.status, 3, args.join(" "));
    const out = JSON.parse(r.stdout);
    assert.equal(out.flag, null);
    assert.ok(!r.stdout.includes("bogus") && !r.stdout.includes("p1"), "no value or option text echoed");
  }
  assert.equal(fs.existsSync(sb.log), false, "no bad invocation reached the AWS CLI");
});

// ---------- DD-24: the stdout gate ----------

test("the stdout gate replaces a document that carries a redaction class with the refusal and exit 2 (DD-24)", () => {
  const leak = JSON.stringify({ line: `see ${USER_ARN}` });
  const gated = finops.gate(leak, 0);
  assert.equal(gated.code, 2);
  assert.deepEqual(JSON.parse(gated.text), { refused: "redaction", classes: ["account-id", "arn"] });
  assert.ok(!gated.text.includes(ACCT));
  assert.deepEqual(finops.gate('{"a":"********9012"}', 0), { text: '{"a":"********9012"}', code: 0 });
});

// ---------- NFR-3 / NFR-4: the sweep ----------

test("sweep: every argv the stub received across the whole file is inside the allowlist (zero non-allowlisted calls)", () => {
  assert.ok(ALL_STUB_ARGV.length >= 15, `the sweep must not be vacuous: ${ALL_STUB_ARGV.length} argv seen`);
  const shapes = new Set();
  for (const argv of ALL_STUB_ARGV) {
    const shape = aws.classify(argv);
    shapes.add(shape.kind === "probe" ? `probe:${shape.name}` : shape.shown);
  }
  assert.deepEqual([...shapes].sort(), [
    "cloudformation describe-stacks",
    "cloudformation list-stack-resources",
    "pricing describe-services",
    "probe:profiles",
    "probe:region",
    "probe:version",
    "sts get-caller-identity",
  ]);
});

// ---------- FR-2: every missing/denied row says what, why and how ----------

test("no missing/denied checklist row has an empty what, why or fix across the error enumeration (FR-2)", (t) => {
  const sb = sandbox(t);
  const withSources = emptyTarget(t);
  const emptyDir = path.join(tmp(t), "no-iac");
  fs.mkdirSync(emptyDir);
  const err = (code, what) => ({ status: 254, stderr: `An error occurred (${code}) when calling the ${what} operation: detail\n` });
  const other = err("SomethingNew", "DescribeServices");
  const throttled = err("Throttling", "DescribeServices");
  const cfnNotFound = err("ValidationError", "DescribeStacks").stderr.replace("detail", "Stack with id Nope does not exist");
  const cases = [
    ["missing CLI", emptyDir, ["--profile", "alpha", "--mode", "estimate"], null],
    ["missing profile", withSources, ["--profile", "nope", "--mode", "estimate"], base()],
    ["expired credentials", withSources, ["--profile", "alpha", "--mode", "estimate"], { ...base(), "sts get-caller-identity": expired }],
    ["sts denied", withSources, ["--profile", "alpha"], { ...base(), "sts get-caller-identity": denied("GetCallerIdentity") }],
    ["pricing other", withSources, ["--profile", "alpha", "--mode", "estimate"], { ...base(), "pricing describe-services": other }],
    ["pricing throttled", withSources, ["--profile", "alpha", "--mode", "estimate"], { ...base(), "pricing describe-services": throttled }],
    ["pricing denied", withSources, ["--profile", "alpha", "--mode", "estimate"], { ...base(), "pricing describe-services": denied("GetProducts") }],
    ["live not-found", withSources, ["--profile", "alpha", "--region", "eu-west-1", "--live", "Nope"], { ...base(), "cloudformation describe-stacks Nope": { status: 254, stderr: cfnNotFound } }],
    ["live other", withSources, ["--profile", "alpha", "--region", "eu-west-1", "--live", "Nope"], { ...base(), "cloudformation describe-stacks Nope": err("SomethingNew", "DescribeStacks") }],
    ["live throttled", withSources, ["--profile", "alpha", "--region", "eu-west-1", "--live", "Nope"], { ...base(), "cloudformation describe-stacks Nope": err("Throttling", "DescribeStacks") }],
    ["live denied", withSources, ["--profile", "alpha", "--region", "eu-west-1", "--live", "Nope"], { ...base(), "cloudformation describe-stacks Nope": denied("DescribeStacks") }],
    ["no region", withSources, ["--profile", "alpha", "--live", "Nope"], { ...base(), "configure get region": { stdout: "" } }],
    ["no IaC sources", emptyDir, ["--profile", "alpha"], base()],
  ];
  let bad = 0;
  for (const [label, target, args, scenario] of cases) {
    const r = run(sb, ["preflight", "--target", target, ...args], scenario ? { scenario } : {});
    assert.equal(r.status, 0, `${label}: ${r.stderr}`);
    for (const row of parseOut(r).json.rows) {
      if (row.state !== "missing" && row.state !== "denied") continue;
      bad++;
      assert.ok(row.what.length > 0 && row.why.length > 0, `${label}: row ${row.n} what/why empty`);
      assert.ok(row.fix.length > 0, `${label}: row ${row.n} (${row.state}: ${row.what}) has an empty fix`);
    }
  }
  assert.ok(bad >= 12, `the enumeration must not be vacuous: ${bad} missing/denied rows seen`);

  // scan failure: the target vanishes between validation and the scan (module seam, no process).
  const client = aws.createClient({ runner: () => ({ status: 1, stdout: "", stderr: "" }), bin: null, env: {}, tmpdir: os.tmpdir(), platform: "linux" });
  const out = finops.preflight({ target: path.join(emptyDir, "gone"), mode: "inventory", prices: null }, { client, today: "2026-12-01", platform: "linux" });
  const row7 = out.rows[6];
  assert.equal(row7.state, "missing");
  assert.equal(row7.what, "the target could not be scanned");
  assert.ok(row7.fix.length > 0, "scan failure carries a fix");
});
