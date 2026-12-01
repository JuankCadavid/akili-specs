"use strict";

// The single coverage table (design.md DD-5). One row per ruleKey:
//   ruleKey, costClass, the CloudFormation/SAM types (`cfn`) and Terraform types
//   (`tf`) it covers, and the property allowlist per flavor (`cfnProps`,
//   `tfProps`): the only properties an inventory row may carry.
// Unknown types, and types whose selector cannot be read, are
// `costClass: unknown` with ruleKey null and no properties.
//
// PRICE-SIDE COLUMN (T4): `price` is `null` for a rule with no Price List entry, else `{ drivers: { <driver>: spec } }`
// (the price table further down: service code, filters, usage-type selector, key parts). Every selector not
// cited in design.md P-5/P-6/P-16/P-20 is UNVERIFIED until the T4 first-step get-products calls (P-21).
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

// RDS engine names the Price List uses (P-21 pending: confirmed by the T4 first-step get-products call).
const RDS_ENGINES = { postgres: "PostgreSQL", mysql: "MySQL", mariadb: "MariaDB" };
const rdsEngine = (a) => {
  const e = need(a, "engine");
  if (!Object.prototype.hasOwnProperty.call(RDS_ENGINES, e)) throw new Unpriceable(`unsupported engine: ${redact.scrub(e)}`);
  return RDS_ENGINES[e];
};
const rdsAz = (a) => (a.multiAZ === true ? "Multi-AZ" : "Single-AZ");
const RDS_STORAGE = {
  // P-21 pending: confirmed by the T4 first-step get-products call
  gp2: { volumeType: "General Purpose", usage: "GP2-Storage" },
  gp3: { volumeType: "General Purpose-GP3", usage: "GP3-Storage" },
  io1: { volumeType: "Provisioned IOPS", usage: "PIOPS-Storage" },
};
const rdsStorage = (a) => {
  const t = typeof a.storageType === "string" && a.storageType !== "" ? a.storageType : "gp2";
  if (!Object.prototype.hasOwnProperty.call(RDS_STORAGE, t)) throw new Unpriceable(`unsupported storage type: ${redact.scrub(t)}`);
  return RDS_STORAGE[t];
};

const arm = (a) => a && a.architecture === "arm64";
const bedrockPart = (a) => [need(a, "priceListModel", "priceListModel"), a.scope || "unknown"];
// DD-8 filters: AmazonBedrockFoundationModels, regionCode, model, feature, inferenceType.
const bedrockFilters = (inferenceType) => (r, a) =>
  region(r, [["model", need(a, "priceListModel", "priceListModel")], ["feature", "On-demand Inference"], ["inferenceType", inferenceType]]);
// DD-8 / P-16 naming families, global and regional scope, input and output; every other usage type is not a
// per-token on-demand price. Prompt-cache usage types are out of Phase 1 and never match.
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

const PRICE = {
  "lambda.function": {
    // P-21 pending: confirmed by the T4 first-step get-products call
    requests: mk("AWSLambda", (r) => region(r), (a) => new RegExp(`^${R}?Request${arm(a) ? "-ARM" : ""}$`), (a) => [arm(a) ? "arm64" : "x86_64"]),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "duration-gb-seconds": mk("AWSLambda", (r) => region(r), (a) => new RegExp(`^${R}?Lambda-GB-Second${arm(a) ? "-ARM" : ""}$`), (a) => [arm(a) ? "arm64" : "x86_64"]),
  },
  "apigw.http": {
    // P-21 pending: confirmed by the T4 first-step get-products call
    requests: mk("AmazonApiGateway", (r) => region(r), () => new RegExp(`^${R}?ApiGatewayHttpApi$`)),
  },
  "apigw.rest": {
    // P-21 pending: confirmed by the T4 first-step get-products call
    requests: mk("AmazonApiGateway", (r) => region(r), () => new RegExp(`^${R}?ApiGatewayRequest$`)),
  },
  "rds.instance": {
    // P-5: AmazonRDS, `InstanceUsage:<class>` is the on-demand instance SKU (the `UnusedBox:<class>` SKU, same price, is not).
    // P-21 pending: the Multi-AZ `Multi-AZUsage:` selector, the filter field names and the engine values are confirmed by the T4 first-step get-products call.
    "instance-hours": mk(
      "AmazonRDS",
      (r, a) => region(r, [["instanceType", need(a, "instanceClass", "instance class")], ["databaseEngine", rdsEngine(a)], ["deploymentOption", rdsAz(a)]]),
      (a) => new RegExp(`^${R}?${rdsAz(a) === "Multi-AZ" ? "Multi-AZUsage" : "InstanceUsage"}:${esc(need(a, "instanceClass", "instance class"))}$`),
      (a) => [need(a, "instanceClass", "instance class"), rdsEngine(a), rdsAz(a)],
    ),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "storage-gb-month": mk(
      "AmazonRDS",
      (r, a) => region(r, [["productFamily", "Database Storage"], ["volumeType", rdsStorage(a).volumeType], ["deploymentOption", rdsAz(a)]]),
      (a) => new RegExp(`^${R}?RDS:${rdsAz(a) === "Multi-AZ" ? "Multi-AZ-" : ""}${rdsStorage(a).usage}$`),
      (a) => [rdsStorage(a).usage, rdsAz(a)],
    ),
  },
  "s3.bucket": {
    // P-21 pending: confirmed by the T4 first-step get-products call
    "storage-gb-month": mk("AmazonS3", (r) => region(r, [["productFamily", "Storage"]]), () => new RegExp(`^${R}?TimedStorage-ByteHrs$`)),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "put-requests": mk("AmazonS3", (r) => region(r, [["productFamily", "API Request"]]), () => new RegExp(`^${R}?Requests-Tier1$`)),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "get-requests": mk("AmazonS3", (r) => region(r, [["productFamily", "API Request"]]), () => new RegExp(`^${R}?Requests-Tier2$`)),
  },
  "cloudfront.distribution": {
    // P-21 pending: confirmed by the T4 first-step get-products call (CloudFront usage types carry a geography prefix, and the Region filter may need `location` instead of `regionCode`)
    "https-requests": mk("AmazonCloudFront", (r) => region(r), () => /^(?:[A-Z]{2}-)?Requests-Tier2-HTTPS$/),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "data-transfer-out-gb": mk("AmazonCloudFront", (r) => region(r), () => /^(?:[A-Z]{2}-)?DataTransfer-Out-Bytes$/),
  },
  "cognito.userpool": {
    // P-21 pending: confirmed by the T4 first-step get-products call
    mau: mk("AmazonCognito", (r) => region(r), () => new RegExp(`^${R}?CognitoUserPools-MAU$`)),
  },
  "secretsmanager.secret": {
    // P-21 pending: confirmed by the T4 first-step get-products call
    "secret-months": mk("AWSSecretsManager", (r) => region(r), () => new RegExp(`^${R}?AWSSecretsManager-Secrets$`)),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "api-calls": mk("AWSSecretsManager", (r) => region(r), () => new RegExp(`^${R}?AWSSecretsManager-APIRequest$`)),
  },
  "dynamodb.table": {
    // P-21 pending: confirmed by the T4 first-step get-products call (on-demand request units; the standard table class only)
    "write-requests": mk("AmazonDynamoDB", (r) => region(r), () => new RegExp(`^${R}?WriteRequestUnits$`)),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "read-requests": mk("AmazonDynamoDB", (r) => region(r), () => new RegExp(`^${R}?ReadRequestUnits$`)),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "storage-gb-month": mk("AmazonDynamoDB", (r) => region(r), () => new RegExp(`^${R}?TimedStorage-ByteHrs$`)),
  },
  "sqs.queue": {
    // P-20: the service code is AWSQueueService. P-21 pending: the filters and the usage-type selector are confirmed by the T4 first-step get-products call.
    requests: mk("AWSQueueService", (r) => region(r), (a) => new RegExp(`^${R}?Requests-${a.fifo === true ? "FIFO-" : ""}Tier1$`), (a) => [a.fifo === true ? "fifo" : "standard"]),
  },
  "vpc.nat-gateway": {
    // P-20: AmazonEC2, productFamily `NAT Gateway`; hours are `USE1-RegionalNatGateway-Hours` (10 identical SKUs, deduped), not `RegionalNatGateway-Hours` or `NatGateway-Hours`.
    // P-21 pending: which usage type is the standard gateway's hours is confirmed by the T4 first-step get-products call.
    hours: mk("AmazonEC2", (r) => region(r, [["productFamily", "NAT Gateway"]]), () => new RegExp(`^${R}RegionalNatGateway-Hours$`)),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "data-processed-gb": mk("AmazonEC2", (r) => region(r, [["productFamily", "NAT Gateway"]]), () => new RegExp(`^${R}RegionalNatGateway-Bytes$`)),
  },
  "vpc.endpoint-interface": {
    // P-21 pending: confirmed by the T4 first-step get-products call
    hours: mk("AmazonVPC", (r) => region(r, [["productFamily", "VpcEndpoint"]]), () => new RegExp(`^${R}VpcEndpoint-Hours$`)),
    // P-21 pending: confirmed by the T4 first-step get-products call
    "data-processed-gb": mk("AmazonVPC", (r) => region(r, [["productFamily", "VpcEndpoint"]]), () => new RegExp(`^${R}VpcEndpoint-Bytes$`)),
  },
  "bedrock.tokens": {
    // DD-8, P-6, P-16 (service code and filters per DD-8; naming families per P-16)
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

module.exports = { COST_CLASSES, RULES, byteCompare, lookup, projectProps, clean, priceSpec, Unpriceable };
