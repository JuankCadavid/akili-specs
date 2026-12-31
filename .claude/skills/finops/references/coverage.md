# Coverage

What `inventory` recognizes and what `estimate` prices. This list is written from `scripts/lib/rules.cjs`, the one coverage definition; a test asserts that the keys below equal its rule keys and priced drivers, both ways. A resource type that matches no row is `costClass: unknown` and reads `not estimated (not in coverage)`.

## Rules

Cost classes: `fixed`, `variable`, `mixed` (fixed and variable drivers), `free`, `negligible-internal` (CDK and custom-resource plumbing), `unknown`. Only the properties named in the last column are kept in the inventory, each scrubbed by the redaction rules; everything else is dropped.

| ruleKey | costClass | CloudFormation / SAM types | Terraform types | Priced drivers | Properties kept |
|---|---|---|---|---|---|
| `lambda.function` | variable | `AWS::Lambda::Function`, `AWS::Serverless::Function` | `aws_lambda_function` | `requests`, `duration-gb-seconds` | `MemorySize`, `Architectures`, `Timeout`, `EphemeralStorage.Size` |
| `apigw.http` | variable | `AWS::Serverless::HttpApi` | — | `requests` | `ProtocolType` |
| `apigw.rest` | variable | `AWS::ApiGateway::RestApi`, `AWS::Serverless::Api` | `aws_api_gateway_rest_api` | `requests` | — |
| `rds.instance` | mixed | `AWS::RDS::DBInstance` | `aws_db_instance` | `instance-hours`, `storage-gb-month`, `acu-hours` | `DBInstanceClass`, `Engine`, `MultiAZ`, `AllocatedStorage`, `StorageType`, `Iops` |
| `rds.aurora-cluster` | variable | `AWS::RDS::DBCluster` | `aws_rds_cluster` | `storage-gb-month`, `io-requests`, `acu-hours` | `Engine`, `StorageType`, `ServerlessV2ScalingConfiguration.MinCapacity`, `ServerlessV2ScalingConfiguration.MaxCapacity` |
| `s3.bucket` | mixed | `AWS::S3::Bucket` | `aws_s3_bucket` | `storage-gb-month`, `put-requests`, `get-requests` | `VersioningConfiguration.Status` |
| `cloudfront.distribution` | variable | `AWS::CloudFront::Distribution` | `aws_cloudfront_distribution` | `https-requests`, `data-transfer-out-gb` | `DistributionConfig.PriceClass` |
| `cognito.userpool` | variable | `AWS::Cognito::UserPool` | `aws_cognito_user_pool` | `mau` | `UserPoolTier`, `MfaConfiguration`, `UserPoolAddOns.AdvancedSecurityMode` |
| `secretsmanager.secret` | mixed | `AWS::SecretsManager::Secret` | `aws_secretsmanager_secret` | `secret-months`, `api-calls` | `ReplicaRegions` |
| `dynamodb.table` | variable | `AWS::DynamoDB::Table`, `AWS::Serverless::SimpleTable` | `aws_dynamodb_table` | `write-requests`, `read-requests`, `storage-gb-month` | `BillingMode`, `TableClass`, `ProvisionedThroughput.ReadCapacityUnits`, `ProvisionedThroughput.WriteCapacityUnits` |
| `sqs.queue` | variable | `AWS::SQS::Queue` | `aws_sqs_queue` | `requests` | `FifoQueue` |
| `vpc.nat-gateway` | mixed | `AWS::EC2::NatGateway` | `aws_nat_gateway` | `hours`, `data-processed-gb` | `ConnectivityType` |
| `vpc.endpoint-interface` | mixed | — | — | `hours`, `data-processed-gb` | `VpcEndpointType`, `ServiceName`, `SubnetIds` |
| `vpc.endpoint-gateway` | free | — | — | — | `VpcEndpointType`, `ServiceName` |
| `bedrock.tokens` | variable | — | — | `input-tokens`, `output-tokens` | — |
| `internal.custom-resource` | negligible-internal | `AWS::CloudFormation::CustomResource` | — | — | — |
| `internal.cdk-provider` | negligible-internal | — | — | — | — |
| `free.cdk.metadata` | free | `AWS::CDK::Metadata` | — | — | — |
| `free.iam.role` | free | `AWS::IAM::Role` | `aws_iam_role` | — | — |
| `free.iam.policy` | free | `AWS::IAM::Policy`, `AWS::IAM::ManagedPolicy` | `aws_iam_policy`, `aws_iam_role_policy`, `aws_iam_role_policy_attachment` | — | — |
| `free.ec2.vpc` | free | `AWS::EC2::VPC` | `aws_vpc` | — | — |
| `free.ec2.subnet` | free | `AWS::EC2::Subnet` | `aws_subnet` | — | — |
| `free.ec2.security-group` | free | `AWS::EC2::SecurityGroup` | `aws_security_group` | — | — |
| `free.ec2.routing` | free | `AWS::EC2::RouteTable`, `AWS::EC2::Route`, `AWS::EC2::SubnetRouteTableAssociation`, `AWS::EC2::InternetGateway`, `AWS::EC2::VPCGatewayAttachment` | `aws_route_table`, `aws_route`, `aws_route_table_association`, `aws_internet_gateway` | — | — |
| `free.lambda.permission` | free | `AWS::Lambda::Permission`, `AWS::Lambda::Version`, `AWS::Serverless::LayerVersion` | `aws_lambda_permission` | — | — |
| `free.apigateway.plumbing` | free | `AWS::ApiGateway::Resource`, `AWS::ApiGateway::Method`, `AWS::ApiGateway::Deployment`, `AWS::ApiGatewayV2::Stage`, `AWS::ApiGatewayV2::Route`, `AWS::ApiGatewayV2::Integration` | `aws_api_gateway_resource`, `aws_api_gateway_method`, `aws_apigatewayv2_stage`, `aws_apigatewayv2_route`, `aws_apigatewayv2_integration` | — | — |
| `free.sqs.policy` | free | `AWS::SQS::QueuePolicy` | `aws_sqs_queue_policy` | — | — |
| `free.s3.policy` | free | `AWS::S3::BucketPolicy` | `aws_s3_bucket_policy` | — | — |
| `free.cognito.client` | free | `AWS::Cognito::UserPoolClient` | `aws_cognito_user_pool_client` | — | — |

## Types that depend on a property

| Type | Rule |
|---|---|
| `AWS::EC2::VPCEndpoint`, `aws_vpc_endpoint` | `VpcEndpointType` (`vpc_endpoint_type`) `Interface` is `vpc.endpoint-interface`, `Gateway` or absent is `vpc.endpoint-gateway`, any other value (including a reference) is unknown |
| `AWS::ApiGatewayV2::Api`, `aws_apigatewayv2_api` | `ProtocolType` (`protocol_type`) `HTTP` is `apigw.http`; anything else is unknown |
| `Custom::*` | `internal.custom-resource` |
| `AWS::Lambda::Function` whose CDK path has a `Custom::` or `LogRetention` segment | `internal.cdk-provider` |

## Price selectors

Each priced driver fetches `get-products` with the filters shown, in the resource's Region (`regionCode`), then keeps the SKUs whose usage type matches the selector, ignoring the Region prefix (`USE1-` and the like). SKUs that are identical in usage type, unit and tiers are merged. **Exactly one** distinct price must remain: zero is `not estimated (no price match)`, two or more is `not estimated (ambiguous price: <n> matches)`. The first result is never picked and matches are never averaged.

| ruleKey:driver | Service code | Filters beyond `regionCode` | Usage type |
|---|---|---|---|
| `lambda.function:requests` | `AWSLambda` | none | `Request`; `Request-ARM` for `arm64` |
| `lambda.function:duration-gb-seconds` | `AWSLambda` | none | `Lambda-GB-Second`; `Lambda-GB-Second-ARM` for `arm64` |
| `apigw.http:requests` | `AmazonApiGateway` | none | `ApiGatewayHttpRequest` |
| `apigw.rest:requests` | `AmazonApiGateway` | none | `ApiGatewayRequest` |
| `rds.instance:instance-hours` | `AmazonRDS` | `instanceType`, `databaseEngine` (`postgres`, `mysql`, `mariadb`; Aurora: `Aurora PostgreSQL` / `Aurora MySQL` with `productFamily` Database Instance); `deploymentOption` Single-AZ except Aurora | `InstanceUsage:<class>`; Aurora I/O-Optimized: `InstanceUsageIOOptimized:<class>`; none for `db.serverless` |
| `rds.instance:storage-gb-month` | `AmazonRDS` | `productFamily` Database Storage, `volumeType` General Purpose, `deploymentOption` Single-AZ | `RDS:GP2-Storage`; an explicit `gp2` only; none for an Aurora instance (its storage is the cluster's) |
| `rds.instance:acu-hours` | `AmazonRDS` | `productFamily` ServerlessV2, `databaseEngine` Aurora | `Aurora:ServerlessV2Usage`; `Aurora:ServerlessV2IOOptimizedUsage` for I/O-Optimized; `db.serverless` instances only |
| `rds.aurora-cluster:storage-gb-month` | `AmazonRDS` | `productFamily` Database Storage, `databaseEngine` Aurora | `Aurora:StorageUsage`; `Aurora:IO-OptimizedStorageUsage` for `aurora-iopt1`. Aurora MySQL Standard storage uses `databaseEngine` `Any` (the shared Aurora SKU); I/O-Optimized uses `Aurora MySQL` |
| `rds.aurora-cluster:io-requests` | `AmazonRDS` | `productFamily` System Operation, `databaseEngine` Aurora | `Aurora:StorageIOUsage`; Aurora Standard only. Aurora MySQL I/O requests use `databaseEngine` `Any` (the shared Aurora SKU) |
| `rds.aurora-cluster:acu-hours` | `AmazonRDS` | `productFamily` ServerlessV2, `databaseEngine` Aurora | as `rds.instance:acu-hours`; only when the source has no `db.serverless` instance of that engine (one owner for ACU) |
| `s3.bucket:storage-gb-month` | `AmazonS3` | `productFamily` Storage | `TimedStorage-ByteHrs` (Standard) |
| `s3.bucket:put-requests` | `AmazonS3` | `productFamily` API Request | `Requests-Tier1` |
| `s3.bucket:get-requests` | `AmazonS3` | `productFamily` API Request | `Requests-Tier2` |
| `cloudfront.distribution:https-requests` | `AmazonCloudFront` | none | no price source |
| `cloudfront.distribution:data-transfer-out-gb` | `AmazonCloudFront` | none | no price source |
| `cognito.userpool:mau` | `AmazonCognito` | none | `CognitoLiteMAU`, `CognitoEssentialsMAU` or `CognitoPlusMAU` by `UserPoolTier`; never defaulted |
| `secretsmanager.secret:secret-months` | `AWSSecretsManager` | none | `AWSSecretsManager-Secrets` |
| `secretsmanager.secret:api-calls` | `AWSSecretsManager` | none | `AWSSecretsManagerAPIRequest` |
| `dynamodb.table:write-requests` | `AmazonDynamoDB` | none | `WriteRequestUnits`; `IA-` prefix for `STANDARD_INFREQUENT_ACCESS` |
| `dynamodb.table:read-requests` | `AmazonDynamoDB` | none | `ReadRequestUnits`; same prefix rule |
| `dynamodb.table:storage-gb-month` | `AmazonDynamoDB` | none | `TimedStorage-ByteHrs`; same prefix rule |
| `sqs.queue:requests` | `AWSQueueService` | none | `Requests-RBP`; `Requests-FIFO-RBP` when `FifoQueue` is true |
| `vpc.nat-gateway:hours` | `AmazonEC2` | `productFamily` NAT Gateway | `NatGateway-Hours` |
| `vpc.nat-gateway:data-processed-gb` | `AmazonEC2` | `productFamily` NAT Gateway | `NatGateway-Bytes` |
| `vpc.endpoint-interface:hours` | `AmazonVPC` | `productFamily` VpcEndpoint | `VpcEndpoint-Hours` |
| `vpc.endpoint-interface:data-processed-gb` | `AmazonVPC` | `productFamily` VpcEndpoint | `VpcEndpoint-Bytes` |
| `bedrock.tokens:input-tokens` | `AmazonBedrockFoundationModels` | `model` (`priceListModel`), `feature` On-demand Inference, `inferenceType` Input tokens | Two naming families, per scope: `...InputTokenCount_Global-Units` or `...input_tokens_global_standard-Units` (global); `...InputTokenCount-Units` or `...input_tokens_standard-Units` (regional) |
| `bedrock.tokens:output-tokens` | `AmazonBedrockFoundationModels` | as above with `inferenceType` Output tokens | The same families with `Output` / `output` |

Adding a type: the first discovery call filters on `usagetype` plus `regionCode` and `productFamily`, never on an assumed attribute value (`databaseEngine`, `deploymentOption`, …); read those values from the response, then write the selector (P-24: Aurora MySQL Standard is listed under `databaseEngine` `Any`).

## Not estimated in Phase 1

| Item | Why |
|---|---|
| CloudFront requests and data transfer out | The Price List prices CloudFront by edge location, not `regionCode`: no price source |
| RDS Multi-AZ (an unresolved `MultiAZ` counts as Multi-AZ) | Only Single-AZ prices were verified |
| RDS storage other than an explicit `gp2` (`gp3`, `io1`, an absent `StorageType`, `Iops` without a type) | Only General Purpose prices were verified; an absent type is never assumed `gp2` |
| DynamoDB provisioned capacity | On-demand (`PAY_PER_REQUEST`) only |
| Lambda architectures other than `x86_64` and `arm64`; RDS engines other than PostgreSQL, MySQL, MariaDB | No verified selector |
| Bedrock prompt-cache tokens | Out of Phase 1 (`cost-model.md`) |
| A Bedrock model with no Price List entry | Priced only from `declaredPrices` in `assumptions.json` (`source: declared`, with a reference URL and date, labelled `declared` everywhere); otherwise `not estimated (no price source)` |
| A Bedrock inference-profile prefix other than `global.`, `us.`, `eu.`, `apac.` or none | `not estimated (unknown inference prefix)` unless the user names the scope |
| An unrecognized Bedrock usage type | `not estimated (unrecognized usage type)` |

## Bedrock scope

`assumptions.json` names `priceListModel` (the Price List `model` value) and `scope`. A declared `scope` wins. Otherwise it derives from the `modelId` prefix: `global.` is global; `us.`, `eu.`, `apac.` or no prefix is regional, because geographic cross-Region inference is billed at the source Region's rate. The run states the derivation.
