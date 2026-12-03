"use strict";

// The single coverage table (design.md DD-5). One row per ruleKey:
//   ruleKey, costClass, the CloudFormation/SAM types (`cfn`) and Terraform types
//   (`tf`) it covers, and the property allowlist per flavor (`cfnProps`,
//   `tfProps`): the only properties an inventory row may carry.
// Unknown types, and types whose selector cannot be read, are
// `costClass: unknown` with ruleKey null and no properties.
//
// PRICE-SIDE COLUMN (T4): `price` is `null` for a rule with no Price List entry, else `{ drivers: { <driver>: spec } }`
// (the price table further down: service code, filters, usage-type selector, key parts). Every selector is
// P-21 verified against the 2026-12-01 get-products calls; each carries its call number.
//
// Allowlist paths are dotted (`EphemeralStorage.Size`) and are emitted under
// that dotted name. Everything an allowlisted value carries is scrubbed with
// redact.scrub before it leaves this module (FR-11 scenario 1).

const redact = require("./redact.cjs");

const COST_CLASSES = Object.freeze(["fixed", "variable", "mixed", "free", "negligible-internal", "unknown"]);

const priced = (ruleKey, costClass, cfn, tf, cfnProps, tfProps) => ({ ruleKey, costClass, cfn, tf, cfnProps, tfProps, price: null });
const free = (ruleKey, cfn, tf) => ({ ruleKey, costClass: "free", cfn, tf, cfnProps: [], tfProps: [], price: null });

const RULES = [
  priced("lambda.function", "variable", ["AWS::Lambda::Function", "AWS::Serverless::Function"], ["aws_lambda_function"],
    ["MemorySize", "Architectures", "Timeout", "EphemeralStorage.Size"], ["memory_size", "architectures", "timeout"]),
  priced("apigw.http", "variable", ["AWS::Serverless::HttpApi"], [], ["ProtocolType"], []),
  priced("apigw.rest", "variable", ["AWS::ApiGateway::RestApi", "AWS::Serverless::Api"], ["aws_api_gateway_rest_api"], [], []),
  priced("rds.instance", "mixed", ["AWS::RDS::DBInstance"], ["aws_db_instance"],
    ["DBInstanceClass", "Engine", "MultiAZ", "AllocatedStorage", "StorageType", "Iops"],
    ["instance_class", "engine", "multi_az", "allocated_storage", "storage_type", "iops"]),
  priced("rds.aurora-cluster", "variable", ["AWS::RDS::DBCluster"], ["aws_rds_cluster"],
    ["Engine", "StorageType", "ServerlessV2ScalingConfiguration.MinCapacity", "ServerlessV2ScalingConfiguration.MaxCapacity"],
    ["engine", "storage_type", "serverlessv2_scaling_configuration"]),
  priced("s3.bucket", "mixed", ["AWS::S3::Bucket"], ["aws_s3_bucket"], ["VersioningConfiguration.Status"], []),
  priced("cloudfront.distribution", "variable", ["AWS::CloudFront::Distribution"], ["aws_cloudfront_distribution"], ["DistributionConfig.PriceClass"], ["price_class"]),
  priced("cognito.userpool", "variable", ["AWS::Cognito::UserPool"], ["aws_cognito_user_pool"],
    ["UserPoolTier", "MfaConfiguration", "UserPoolAddOns.AdvancedSecurityMode"], []),
  priced("secretsmanager.secret", "mixed", ["AWS::SecretsManager::Secret"], ["aws_secretsmanager_secret"], ["ReplicaRegions"], []),
  priced("dynamodb.table", "variable", ["AWS::DynamoDB::Table", "AWS::Serverless::SimpleTable"], ["aws_dynamodb_table"],
    ["BillingMode", "TableClass", "ProvisionedThroughput.ReadCapacityUnits", "ProvisionedThroughput.WriteCapacityUnits"],
    ["billing_mode", "table_class", "read_capacity", "write_capacity"]),
  priced("sqs.queue", "variable", ["AWS::SQS::Queue"], ["aws_sqs_queue"], ["FifoQueue"], ["fifo_queue"]),
  priced("vpc.nat-gateway", "mixed", ["AWS::EC2::NatGateway"], ["aws_nat_gateway"], ["ConnectivityType"], ["connectivity_type"]),
  priced("vpc.endpoint-interface", "mixed", [], [], ["VpcEndpointType", "ServiceName", "SubnetIds"], ["vpc_endpoint_type", "service_name", "subnet_ids"]),
  // A gateway endpoint has no charge; it shares the CloudFormation / Terraform type with the interface endpoint (see SELECTORS).
  { ruleKey: "vpc.endpoint-gateway", costClass: "free", cfn: [], tf: [], cfnProps: ["VpcEndpointType", "ServiceName"], tfProps: ["vpc_endpoint_type", "service_name"], price: null },
  // Bedrock tokens are priced per model from assumptions.json, not from a resource type: no cfn/tf type maps here.
  { ruleKey: "bedrock.tokens", costClass: "variable", cfn: [], tf: [], cfnProps: [], tfProps: [], price: null },

  // Types a selector chooses between (resolved in SELECTORS, not by a plain type match).
  { ruleKey: "internal.custom-resource", costClass: "negligible-internal", cfn: ["AWS::CloudFormation::CustomResource"], tf: [], cfnProps: [], tfProps: [], price: null },
  { ruleKey: "internal.cdk-provider", costClass: "negligible-internal", cfn: [], tf: [], cfnProps: [], tfProps: [], price: null },

  free("free.cdk.metadata", ["AWS::CDK::Metadata"], []),
  free("free.iam.role", ["AWS::IAM::Role"], ["aws_iam_role"]),
  free("free.iam.policy", ["AWS::IAM::Policy", "AWS::IAM::ManagedPolicy"], ["aws_iam_policy", "aws_iam_role_policy", "aws_iam_role_policy_attachment"]),
  free("free.ec2.vpc", ["AWS::EC2::VPC"], ["aws_vpc"]),
  free("free.ec2.subnet", ["AWS::EC2::Subnet"], ["aws_subnet"]),
  free("free.ec2.security-group", ["AWS::EC2::SecurityGroup"], ["aws_security_group"]),
  free("free.ec2.routing", ["AWS::EC2::RouteTable", "AWS::EC2::Route", "AWS::EC2::SubnetRouteTableAssociation", "AWS::EC2::InternetGateway", "AWS::EC2::VPCGatewayAttachment"],
    ["aws_route_table", "aws_route", "aws_route_table_association", "aws_internet_gateway"]),
  free("free.lambda.permission", ["AWS::Lambda::Permission", "AWS::Lambda::Version", "AWS::Serverless::LayerVersion"], ["aws_lambda_permission"]),
  free("free.apigateway.plumbing", ["AWS::ApiGateway::Resource", "AWS::ApiGateway::Method", "AWS::ApiGateway::Deployment", "AWS::ApiGatewayV2::Stage", "AWS::ApiGatewayV2::Route", "AWS::ApiGatewayV2::Integration"],
    ["aws_api_gateway_resource", "aws_api_gateway_method", "aws_apigatewayv2_stage", "aws_apigatewayv2_route", "aws_apigatewayv2_integration"]),
  free("free.sqs.policy", ["AWS::SQS::QueuePolicy"], ["aws_sqs_queue_policy"]),
  free("free.s3.policy", ["AWS::S3::BucketPolicy"], ["aws_s3_bucket_policy"]),
  free("free.cognito.client", ["AWS::Cognito::UserPoolClient"], ["aws_cognito_user_pool_client"]),
];

const BY_KEY = new Map(RULES.map((r) => [r.ruleKey, r]));
const BY_TYPE = { cfn: new Map(), tf: new Map() };
for (const rule of RULES) {
  for (const flavor of ["cfn", "tf"]) for (const type of rule[flavor]) BY_TYPE[flavor].set(type, rule.ruleKey);
}

// Types whose rule depends on one property. `variants[value]` is a ruleKey; a missing property uses `default`
// (undefined = unknown); a value that is not a string (e.g. {Ref: ...}) or not listed is unknown.
const SELECTORS = {
  cfn: {
    "AWS::EC2::VPCEndpoint": { prop: "VpcEndpointType", default: "Gateway", variants: { Interface: "vpc.endpoint-interface", Gateway: "vpc.endpoint-gateway" } },
    "AWS::ApiGatewayV2::Api": { prop: "ProtocolType", variants: { HTTP: "apigw.http" } },
  },
  tf: {
    aws_vpc_endpoint: { prop: "vpc_endpoint_type", default: "Gateway", variants: { Interface: "vpc.endpoint-interface", Gateway: "vpc.endpoint-gateway" } },
    aws_apigatewayv2_api: { prop: "protocol_type", variants: { HTTP: "apigw.http" } },
  },
};

const UNKNOWN = Object.freeze({ ruleKey: null, costClass: "unknown", allow: Object.freeze([]) });

function ownString(props, name) {
  if (props === null || typeof props !== "object" || !Object.prototype.hasOwnProperty.call(props, name)) return undefined;
  return props[name];
}

// CDK framework plumbing (custom-resource providers, log-retention helpers): real resources, negligible cost.
function isCdkInternalLambda(type, cdkPath) {
  if (type !== "AWS::Lambda::Function" || typeof cdkPath !== "string") return false;
  return cdkPath.split("/").some((seg) => seg.startsWith("Custom::") || seg.startsWith("LogRetention"));
}

function resolved(rule, flavor) {
  return { ruleKey: rule.ruleKey, costClass: rule.costClass, allow: flavor === "tf" ? rule.tfProps : rule.cfnProps };
}

// lookup(flavor "cfn" | "tf", type, rawProperties, { cdkPath }) -> { ruleKey, costClass, allow }
function lookup(flavor, type, props, meta) {
  if (flavor === "cfn") {
    if (typeof type === "string" && type.startsWith("Custom::")) return resolved(BY_KEY.get("internal.custom-resource"), flavor);
    if (isCdkInternalLambda(type, meta && meta.cdkPath)) return resolved(BY_KEY.get("internal.cdk-provider"), flavor);
  }
  const table = SELECTORS[flavor];
  const selector = table && typeof type === "string" && Object.prototype.hasOwnProperty.call(table, type) ? table[type] : undefined;
  if (selector) {
    let value = ownString(props, selector.prop);
    if (value === undefined) value = selector.default;
    const key = typeof value === "string" && Object.prototype.hasOwnProperty.call(selector.variants, value) ? selector.variants[value] : undefined;
    return key ? resolved(BY_KEY.get(key), flavor) : UNKNOWN;
  }
  const key = BY_TYPE[flavor] && BY_TYPE[flavor].get(type); // a Map: a hostile type string is only a key
  return key ? resolved(BY_KEY.get(key), flavor) : UNKNOWN;
}

// ---------- allowlisted projection (null-prototype, scrubbed) ----------

const SAFE_DEPTH = 70;

function clean(value, depth) {
  if (depth > SAFE_DEPTH) return null;
  if (typeof value === "string") return redact.scrub(value);
  if (typeof value === "number") {
    const s = String(value);
    const scrubbed = redact.scrub(s);
    return scrubbed === s ? value : scrubbed;
  }
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (value !== null && typeof value === "object") {
    const out = Object.create(null);
    for (const key of Object.keys(value)) out[redact.scrub(key)] = clean(value[key], depth + 1);
    return out;
  }
  return value === undefined ? null : value;
}

function pick(props, dotted) {
  let cur = props;
  for (const part of dotted.split(".")) {
    if (cur === null || typeof cur !== "object" || Array.isArray(cur) || !Object.prototype.hasOwnProperty.call(cur, part)) return { found: false };
    cur = cur[part];
  }
  return { found: true, value: cur };
}

// projectProps(rawProperties, allowlist) -> null-prototype map { <dotted path>: scrubbed value }, allowlist order.
function projectProps(props, allow) {
  const out = Object.create(null);
  if (props === null || typeof props !== "object") return out;
  for (const dotted of allow) {
    const hit = pick(props, dotted);
    if (hit.found) out[dotted] = clean(hit.value, 0);
  }
  return out;
}

// Byte-order comparison of two strings (UTF-8), the one ordering every inventory list uses (NFR-2).
function byteCompare(a, b) {
  return Buffer.compare(Buffer.from(a), Buffer.from(b));
}

// ---------- price side (design DD-7, DD-8; P-5, P-6, P-16, P-20, P-21) ----------
//
// spec = { serviceCode, filters(region, attrs) -> [[Field, Value]], usage(attrs) -> RegExp, parts(attrs) -> string[] }
//   filters: TERM_MATCH filters sent in ONE JSON argv element (prices.cjs); `usage`: the usage-type selector applied
//   to the response; `parts`: what distinguishes one priceKey from another beyond ruleKey, driver and region.
// A spec throws Unpriceable(reason) when an attribute it needs is missing or has no Price List mapping; the
// resource is then `not estimated (<reason>)`.
// `R` is the Region prefix of a usage type (USE1-, EUW1-, ...); a selector writes `${R}?` where the prefix is optional.

class Unpriceable extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

const R = "(?:[A-Z]{2,5}[0-9]-)";
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const need = (attrs, name, label) => {
  const v = attrs ? attrs[name] : undefined;
  if (typeof v !== "string" || v === "") throw new Unpriceable(`missing: ${label || name}`);
  return v;
};
const region = (r, more = []) => [["regionCode", r], ...more];
const mk = (serviceCode, filters, usage, parts = () => []) => Object.freeze({ serviceCode, filters, usage, parts });

// RDS engine names the Price List uses. P-21 verified 2026-12-01: AmazonRDS, productFamily "Database Storage"
// (databaseEngine values Oracle, MySQL, SQL Server, PostgreSQL, Db2, Any, MariaDB) and the call 3 filter set — get-products calls 3, 4.
const RDS_ENGINES = { postgres: "PostgreSQL", mysql: "MySQL", mariadb: "MariaDB" };
// Aurora engines (DD-30). P-24 verified 2026-12-02 against the Price List: the databaseEngine values are "Aurora PostgreSQL" / "Aurora MySQL".
// The legacy `aurora` engine is deliberately absent (unsupported engine).
const AURORA_ENGINES = { "aurora-postgresql": "Aurora PostgreSQL", "aurora-mysql": "Aurora MySQL" };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isAuroraEngine = (e) => typeof e === "string" && has(AURORA_ENGINES, e);
const rdsEngine = (a) => {
  const e = need(a, "engine");
  if (has(AURORA_ENGINES, e)) return AURORA_ENGINES[e];
  if (!has(RDS_ENGINES, e)) throw new Unpriceable(`unsupported engine: ${redact.scrub(e)}`);
  return RDS_ENGINES[e];
};
// A cluster prices only Aurora engines.
const auroraEngine = (a) => {
  const e = need(a, "engine");
  if (!has(AURORA_ENGINES, e)) throw new Unpriceable(`unsupported engine: ${redact.scrub(e)}`);
  return AURORA_ENGINES[e];
};
// Cluster StorageType -> { io: "standard" | "iopt" } or { ioReason }. Absent and `aurora` are Aurora Standard.
const classifyAuroraStorage = (t) => {
  if (t === undefined || t === null || t === "" || t === "aurora") return { io: "standard" };
  if (t === "aurora-iopt1") return { io: "iopt" };
  return { ioReason: typeof t === "string" ? `unsupported storage type: ${redact.scrub(t)}` : "unresolved: cluster storage type" };
};
// T16 calls A/B (2026-12-03, us-east-1): Aurora MySQL Standard storage (Aurora:StorageUsage) and I/O (Aurora:StorageIOUsage) are listed once each under
// databaseEngine "Any" (the shared Aurora SKU), not "Aurora MySQL"; PostgreSQL has its own SKU and I/O-Optimized MySQL storage stays under "Aurora MySQL".
const auroraStandardEngine = (a) => (auroraEngine(a) === "Aurora MySQL" ? "Any" : "Aurora PostgreSQL");
const auroraIo = (a) => {
  if (a && (a.io === "standard" || a.io === "iopt")) return a.io;
  throw new Unpriceable((a && a.ioReason) || "unresolved: cluster storage type");
};
// Only Single-AZ was fetched (calls 3, 4 filter deploymentOption Single-AZ), so a Multi-AZ resource has no verified price source.
const rdsAz = (a) => {
  if (a && a.multiAZ === true) throw new Unpriceable("no price source in Phase 1: Multi-AZ");
  return "Single-AZ";
};
// Only General Purpose (gp2) storage was fetched (call 4: volumeType "General Purpose", usage type RDS:GP2-Storage).
// Only an explicit gp2 is priced (JC decision B): an absent type is never assumed gp2, and Iops without a type implies io1.
const RDS_STORAGE = { gp2: { volumeType: "General Purpose", usage: "GP2-Storage" } };
const rdsStorage = (a) => {
  const t = typeof a.storageType === "string" && a.storageType !== "" ? a.storageType : undefined;
  if (t === undefined) {
    const iops = a.iops !== undefined ? a.iops : a.Iops;
    if (iops !== undefined && iops !== null && iops !== "") throw new Unpriceable("unsupported storage type: Iops set without StorageType");
    throw new Unpriceable("missing: StorageType");
  }
  if (!Object.prototype.hasOwnProperty.call(RDS_STORAGE, t)) throw new Unpriceable(`unsupported storage type: ${redact.scrub(t)}`);
  return RDS_STORAGE[t];
};

// A property that is one of a closed set; anything else (absent, a {Ref}, a list) is the caller's reason.
const oneOf = (v, set) => (typeof v === "string" && Object.prototype.hasOwnProperty.call(set, v) ? v : undefined);
// Lambda `Architectures` is a one-element list (CloudFormation, Terraform) or a bare string; absent means x86_64.
const lambdaArch = (a) => {
  const v = a ? a.Architectures : undefined;
  const list = v === undefined || v === null ? [] : Array.isArray(v) ? v : [v];
  if (list.length === 0) return "x86_64";
  if (list.length === 1 && list[0] === "x86_64") return "x86_64";
  if (list.length === 1 && list[0] === "arm64") return "arm64";
  throw new Unpriceable(`unsupported architecture: ${list.length === 1 && typeof list[0] === "string" ? redact.scrub(list[0]) : "not a single known value"}`);
};
const lambdaUsage = (base) => (a) => new RegExp(`^${R}?${base}${lambdaArch(a) === "arm64" ? "-ARM" : ""}$`);
const noSource = (serviceCode, reason) => {
  const fail = () => {
    throw new Unpriceable(reason);
  };
  return mk(serviceCode, fail, fail, fail);
};
const bedrockPart = (a) => [need(a, "priceListModel", "priceListModel"), a.scope || "unknown"];
// DD-8 filters: AmazonBedrockFoundationModels, regionCode, model, feature, inferenceType.
const bedrockFilters = (inferenceType) => (r, a) =>
  region(r, [["model", need(a, "priceListModel", "priceListModel")], ["feature", "On-demand Inference"], ["inferenceType", inferenceType]]);
// DD-8 / P-16 naming families, global and regional scope, input and output; every other usage type is not a
// per-token on-demand price. Prompt-cache usage types are out of Phase 1 and never match.
// P-21 verified 2026-12-01: AmazonBedrockFoundationModels, regionCode + model + feature "On-demand Inference" + inferenceType,
// the four family selectors below — get-products calls 14, 15, 16, 17.
const BEDROCK = Object.freeze({
  input: Object.freeze({
    global: [/^[A-Z0-9]+-MP:[A-Z0-9]+_InputTokenCount_Global-Units$/, /^[A-Z0-9]+-MP:[A-Z0-9]+_input_tokens_global_standard-Units$/],
    regional: [/^[A-Z0-9]+-MP:[A-Z0-9]+_InputTokenCount-Units$/, /^[A-Z0-9]+-MP:[A-Z0-9]+_input_tokens_standard-Units$/],
  }),
  output: Object.freeze({
    global: [/^[A-Z0-9]+-MP:[A-Z0-9]+_OutputTokenCount_Global-Units$/, /^[A-Z0-9]+-MP:[A-Z0-9]+_output_tokens_global_standard-Units$/],
    regional: [/^[A-Z0-9]+-MP:[A-Z0-9]+_OutputTokenCount-Units$/, /^[A-Z0-9]+-MP:[A-Z0-9]+_output_tokens_standard-Units$/],
  }),
});
const BEDROCK_CACHE = /cache/i;

function bedrockSpec(direction, inferenceType) {
  const families = BEDROCK[direction];
  const scopeOf = (a) => (a.scope === "global" ? "global" : "regional");
  return Object.freeze({
    ...mk("AmazonBedrockFoundationModels", bedrockFilters(inferenceType), (a) => {
      const [x, y] = families[scopeOf(a)];
      return new RegExp(`(?:${x.source})|(?:${y.source})`);
    }, bedrockPart),
    recognized: (usageType) => [...families.global, ...families.regional].some((r) => r.test(usageType)),
    excluded: (usageType) => BEDROCK_CACHE.test(usageType),
  });
}

const COGNITO_TIERS = { LITE: "CognitoLiteMAU", ESSENTIALS: "CognitoEssentialsMAU", PLUS: "CognitoPlusMAU" };
const cognitoTier = (a) => {
  const t = oneOf(a ? a.UserPoolTier : undefined, COGNITO_TIERS);
  if (!t) throw new Unpriceable("missing: UserPoolTier");
  return t;
};
// DynamoDB: on-demand only; the infrequent-access class prices under an `IA-` usage-type prefix (call 10).
const dynamoClass = (a) => {
  const b = a ? a.BillingMode : undefined;
  if (b !== "PAY_PER_REQUEST") throw new Unpriceable(b === undefined ? "missing: BillingMode" : "unsupported billing mode: on-demand only");
  const c = a.TableClass;
  if (c === undefined || c === "STANDARD") return "";
  if (c === "STANDARD_INFREQUENT_ACCESS") return "IA-";
  throw new Unpriceable("unsupported table class");
};
const dynamo = (base) => mk("AmazonDynamoDB", (r) => region(r), (a) => new RegExp(`^${R}?${dynamoClass(a)}${base}$`), (a) => [dynamoClass(a) === "IA-" ? "ia" : "standard"]);
const sqsKind = (a) => {
  const f = a ? a.FifoQueue : undefined;
  if (f === undefined || f === false) return "standard";
  if (f === true) return "fifo";
  throw new Unpriceable("unsupported FifoQueue value");
};
const nat = (base) => mk("AmazonEC2", (r) => region(r, [["productFamily", "NAT Gateway"]]), () => new RegExp(`^${R}?NatGateway-${base}$`));
const CLOUDFRONT = "no price source in Phase 1 (CloudFront is priced by edge location, not regionCode)";

function auroraAcu() {
  return mk(
    "AmazonRDS",
    (r, a) => region(r, [["productFamily", "ServerlessV2"], ["databaseEngine", auroraEngine(a)]]),
    (a) => new RegExp(`^${R}?Aurora:ServerlessV2${auroraIo(a) === "iopt" ? "IOOptimized" : ""}Usage$`),
    (a) => [auroraEngine(a), auroraIo(a)],
  );
}

const PRICE = {
  "lambda.function": {
    // P-21 verified 2026-12-01: AWSLambda, regionCode, ^R?Request$ (x86_64) / ^R?Request-ARM$ (arm64) — get-products call 1
    requests: mk("AWSLambda", (r) => region(r), lambdaUsage("Request"), (a) => [lambdaArch(a)]),
    // P-21 verified 2026-12-01: AWSLambda, regionCode, ^R?Lambda-GB-Second$ / ^R?Lambda-GB-Second-ARM$ (different tiers) — get-products call 1
    "duration-gb-seconds": mk("AWSLambda", (r) => region(r), lambdaUsage("Lambda-GB-Second"), (a) => [lambdaArch(a)]),
  },
  "apigw.http": {
    // P-21 verified 2026-12-01: AmazonApiGateway, regionCode, ^R?ApiGatewayHttpRequest$ (operation ApiGatewayHttpApi) — get-products call 2
    requests: mk("AmazonApiGateway", (r) => region(r), () => new RegExp(`^${R}?ApiGatewayHttpRequest$`)),
  },
  "apigw.rest": {
    // P-21 verified 2026-12-01: AmazonApiGateway, regionCode, ^R?ApiGatewayRequest$ — get-products call 2
    requests: mk("AmazonApiGateway", (r) => region(r), () => new RegExp(`^${R}?ApiGatewayRequest$`)),
  },
  "rds.instance": {
    // P-5, P-21 verified 2026-12-01: AmazonRDS, regionCode + instanceType + databaseEngine + deploymentOption Single-AZ,
    // ^R?InstanceUsage:<class>$ (the `UnusedBox:<class>` SKU, same price, is not selected) — get-products call 3. Multi-AZ: Unpriceable (not fetched).
    // P-24 verified 2026-12-02 against the Price List — Aurora engines: productFamily "Database Instance", no deploymentOption (Multi-AZ does not
    // apply), ^R?InstanceUsage:<class>$ (Aurora Standard) / ^R?InstanceUsageIOOptimized:<class>$ (I/O-Optimized); `UnusedBox:<class>` is not selected.
    "instance-hours": mk(
      "AmazonRDS",
      (r, a) => {
        const cls = need(a, "instanceClass", "instance class");
        const engine = rdsEngine(a);
        if (isAuroraEngine(a.engine)) return region(r, [["productFamily", "Database Instance"], ["instanceType", cls], ["databaseEngine", engine]]);
        return region(r, [["instanceType", cls], ["databaseEngine", engine], ["deploymentOption", rdsAz(a)]]);
      },
      (a) => {
        const cls = esc(need(a, "instanceClass", "instance class"));
        if (isAuroraEngine(a.engine)) return new RegExp(`^${R}?InstanceUsage${auroraIo(a) === "iopt" ? "IOOptimized" : ""}:${cls}$`);
        return new RegExp(`^${R}?InstanceUsage:${cls}$`);
      },
      (a) => {
        const base = [need(a, "instanceClass", "instance class"), rdsEngine(a)];
        return isAuroraEngine(a.engine) ? [...base, auroraIo(a)] : [...base, rdsAz(a)];
      },
    ),
    // P-21 verified 2026-12-01: AmazonRDS, regionCode + productFamily "Database Storage" + volumeType "General Purpose" + deploymentOption Single-AZ,
    // ^R?RDS:GP2-Storage$ (18 identical SKUs across engines, deduped) — get-products call 4. gp3, io1, Multi-AZ: Unpriceable (not fetched).
    // An Aurora instance has no storage line: its storage is the cluster's (estimate.cjs never plans it).
    "storage-gb-month": mk(
      "AmazonRDS",
      (r, a) => region(r, [["productFamily", "Database Storage"], ["volumeType", rdsStorage(a).volumeType], ["deploymentOption", rdsAz(a)]]),
      (a) => new RegExp(`^${R}?RDS:${rdsStorage(a).usage}$`),
      (a) => [rdsStorage(a).usage, rdsAz(a)],
    ),
    // P-24 verified 2026-12-02 against the Price List — Serverless v2 (class db.serverless): AmazonRDS, regionCode + productFamily ServerlessV2 + databaseEngine,
    // ^R?Aurora:ServerlessV2Usage$ / ^R?Aurora:ServerlessV2IOOptimizedUsage$.
    "acu-hours": auroraAcu(),
  },
  "rds.aurora-cluster": {
    // P-24 verified 2026-12-02 against the Price List — AmazonRDS, regionCode + productFamily "Database Storage" + databaseEngine,
    // ^R?Aurora:StorageUsage$ (Standard) / ^R?Aurora:IO-OptimizedStorageUsage$ (I/O-Optimized); the $0.00 -LimitlessPreview SKUs do not match.
    // T16 calls A/B 2026-12-03: Aurora MySQL Standard storage is the single "Any" SKU (an inference recorded in P-24: the Any SKU is read as Aurora MySQL Standard); I/O-Optimized MySQL stays under "Aurora MySQL".
    "storage-gb-month": mk(
      "AmazonRDS",
      (r, a) => region(r, [["productFamily", "Database Storage"], ["databaseEngine", auroraIo(a) === "iopt" ? auroraEngine(a) : auroraStandardEngine(a)]]),
      (a) => new RegExp(`^${R}?Aurora:${auroraIo(a) === "iopt" ? "IO-Optimized" : ""}StorageUsage$`),
      (a) => [auroraEngine(a), auroraIo(a)],
    ),
    // P-24 verified 2026-12-02 against the Price List — AmazonRDS, regionCode + productFamily "System Operation" + databaseEngine,
    // ^R?Aurora:StorageIOUsage$ (Aurora Standard only; the driver does not apply to an I/O-Optimized cluster); the -LimitlessPreview SKU does not match.
    // T16 calls A/B 2026-12-03: Aurora MySQL I/O is the single "Any" SKU under "System Operation" (inference recorded in P-24).
    "io-requests": mk(
      "AmazonRDS",
      (r, a) => region(r, [["productFamily", "System Operation"], ["databaseEngine", auroraStandardEngine(a)]]),
      () => new RegExp(`^${R}?Aurora:StorageIOUsage$`),
      (a) => [auroraEngine(a)],
    ),
    // P-24 verified 2026-12-02 against the Price List — same selector as the instance's acu-hours; applies only when the source holds no
    // db.serverless instance of the engine (one owner for ACU, see driverApplies).
    "acu-hours": auroraAcu(),
  },
  "s3.bucket": {
    // P-21 verified 2026-12-01: AmazonS3, regionCode + productFamily Storage, ^R?TimedStorage-ByteHrs$ (Standard; Files-/Annotation- are not) — get-products call 5
    "storage-gb-month": mk("AmazonS3", (r) => region(r, [["productFamily", "Storage"]]), () => new RegExp(`^${R}?TimedStorage-ByteHrs$`)),
    // P-21 verified 2026-12-01: AmazonS3, regionCode + productFamily "API Request", ^R?Requests-Tier1$ (PUT, COPY, POST, LIST) — get-products call 6
    "put-requests": mk("AmazonS3", (r) => region(r, [["productFamily", "API Request"]]), () => new RegExp(`^${R}?Requests-Tier1$`)),
    // P-21 verified 2026-12-01: AmazonS3, regionCode + productFamily "API Request", ^R?Requests-Tier2$ (GET and others) — get-products call 6
    "get-requests": mk("AmazonS3", (r) => region(r, [["productFamily", "API Request"]]), () => new RegExp(`^${R}?Requests-Tier2$`)),
  },
  "cloudfront.distribution": {
    // P-21 verified 2026-12-01: AmazonCloudFront with regionCode returns only Lambda@Edge and Origin Shield SKUs (get-products call 7): no price source.
    "https-requests": noSource("AmazonCloudFront", CLOUDFRONT),
    "data-transfer-out-gb": noSource("AmazonCloudFront", CLOUDFRONT),
  },
  "cognito.userpool": {
    // P-21 verified 2026-12-01: AmazonCognito, regionCode, ^R?Cognito<Lite|Essentials|Plus>MAU$ by UserPoolTier; the legacy CognitoUserPoolsMAU
    // and the MRR/Enterprise/ASF usage types are never selected, and an absent tier is never defaulted — get-products call 8
    mau: mk("AmazonCognito", (r) => region(r), (a) => new RegExp(`^${R}?${COGNITO_TIERS[cognitoTier(a)]}$`), (a) => [cognitoTier(a)]),
  },
  "secretsmanager.secret": {
    // P-21 verified 2026-12-01: AWSSecretsManager, regionCode, ^R?AWSSecretsManager-Secrets$ — get-products call 9
    "secret-months": mk("AWSSecretsManager", (r) => region(r), () => new RegExp(`^${R}?AWSSecretsManager-Secrets$`)),
    // P-21 verified 2026-12-01: AWSSecretsManager, regionCode, ^R?AWSSecretsManagerAPIRequest$ (no dash) — get-products call 9
    "api-calls": mk("AWSSecretsManager", (r) => region(r), () => new RegExp(`^${R}?AWSSecretsManagerAPIRequest$`)),
  },
  "dynamodb.table": {
    // P-21 verified 2026-12-01: AmazonDynamoDB, regionCode, ^R?(IA-)?WriteRequestUnits$ / ReadRequestUnits$ / TimedStorage-ByteHrs$ — get-products call 10.
    // On-demand only (BillingMode PAY_PER_REQUEST); the TimedStorage-ByteHrs $0 first-25-GB tier is the published list price (FR-10).
    "write-requests": dynamo("WriteRequestUnits"),
    "read-requests": dynamo("ReadRequestUnits"),
    "storage-gb-month": dynamo("TimedStorage-ByteHrs"),
  },
  "sqs.queue": {
    // P-20, P-21 verified 2026-12-01: AWSQueueService, regionCode, ^R?Requests-RBP$ (standard) / ^R?Requests-FIFO-RBP$ (FifoQueue true);
    // Requests-Fair-RBP is never selected — get-products call 11
    requests: mk("AWSQueueService", (r) => region(r), (a) => new RegExp(`^${R}?Requests-${sqsKind(a) === "fifo" ? "FIFO-" : ""}RBP$`), (a) => [sqsKind(a)]),
  },
  "vpc.nat-gateway": {
    // P-20, P-21 verified 2026-12-01: AmazonEC2, regionCode + productFamily "NAT Gateway", ^R?NatGateway-Hours$ (operation NatGateway; the standard gateway
    // AWS::EC2::NatGateway creates). The USE1-RegionalNatGateway-* SKUs are Transit Gateway / Cloud WAN operations and NatGateway-Prvd-* is not selected — get-products call 12
    hours: nat("Hours"),
    // P-21 verified 2026-12-01: same filters, ^R?NatGateway-Bytes$ — get-products call 12
    "data-processed-gb": nat("Bytes"),
  },
  "vpc.endpoint-interface": {
    // P-21 verified 2026-12-01: AmazonVPC, regionCode + productFamily VpcEndpoint, ^R-VpcEndpoint-Hours$ — get-products call 13
    hours: mk("AmazonVPC", (r) => region(r, [["productFamily", "VpcEndpoint"]]), () => new RegExp(`^${R}VpcEndpoint-Hours$`)),
    // P-21 verified 2026-12-01: same filters, ^R-VpcEndpoint-Bytes$ — get-products call 13
    "data-processed-gb": mk("AmazonVPC", (r) => region(r, [["productFamily", "VpcEndpoint"]]), () => new RegExp(`^${R}VpcEndpoint-Bytes$`)),
  },
  "bedrock.tokens": {
    // DD-8, P-6, P-16, P-21 verified 2026-12-01 (calls 14-17)
    "input-tokens": bedrockSpec("input", "Input tokens"),
    "output-tokens": bedrockSpec("output", "Output tokens"),
  },
};

for (const rule of RULES) {
  const drivers = Object.prototype.hasOwnProperty.call(PRICE, rule.ruleKey) ? PRICE[rule.ruleKey] : null;
  rule.price = drivers ? Object.freeze({ drivers: Object.freeze(drivers) }) : null;
}

// priceSpec(ruleKey, driver) -> spec | null
function priceSpec(ruleKey, driver) {
  const rule = BY_KEY.get(ruleKey);
  if (!rule || !rule.price || !Object.prototype.hasOwnProperty.call(rule.price.drivers, driver)) return null;
  return rule.price.drivers[driver];
}

// driverApplies(ruleKey, driver, attrs) -> boolean: whether a priced driver is a line of this resource at all (DD-30).
// Only rds.* has conditional drivers; every other rule applies all of its drivers.
//   rds.instance:   an Aurora instance has no storage (the cluster's); db.serverless has acu-hours and no instance-hours;
//                   a provisioned instance has no acu-hours.
//   rds.aurora-cluster: io-requests only on Aurora Standard; acu-hours only for a Serverless v2 cluster whose source holds
//                   no db.serverless instance of the engine, so ACU has one owner (the instance).
function driverApplies(ruleKey, driver, attrs) {
  const a = attrs || {};
  if (ruleKey === "rds.instance") {
    const aurora = isAuroraEngine(a.engine);
    const serverless = aurora && a.instanceClass === "db.serverless";
    if (driver === "instance-hours") return !serverless;
    if (driver === "storage-gb-month") return !aurora;
    if (driver === "acu-hours") return serverless;
  }
  if (ruleKey === "rds.aurora-cluster") {
    if (driver === "io-requests") return a.io !== "iopt";
    if (driver === "acu-hours") return a.serverless === true && a.hasServerlessInstance !== true;
  }
  return true;
}

module.exports = { COST_CLASSES, RULES, byteCompare, lookup, projectProps, clean, priceSpec, Unpriceable, driverApplies, classifyAuroraStorage, isAuroraEngine };
