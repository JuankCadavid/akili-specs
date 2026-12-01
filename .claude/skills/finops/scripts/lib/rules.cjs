"use strict";

// The single coverage table (design.md DD-5). One row per ruleKey:
//   ruleKey, costClass, the CloudFormation/SAM types (`cfn`) and Terraform types
//   (`tf`) it covers, and the property allowlist per flavor (`cfnProps`,
//   `tfProps`): the only properties an inventory row may carry.
// Unknown types, and types whose selector cannot be read, are
// `costClass: unknown` with ruleKey null and no properties.
//
// PRICE-SIDE COLUMNS (T4): the Price List service code, filters, usage-type
// selector and drivers per ruleKey are added to the rows below as `price`
// (`price: null` until T4 fills it). Nothing here invents a selector.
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

module.exports = { COST_CLASSES, RULES, byteCompare, lookup, projectProps, clean };
