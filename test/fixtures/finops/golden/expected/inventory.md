# Inventory

Generated (UTC): 2026-12-01

| Source | Kind | Status | Reason |
| --- | --- | --- | --- |
| template.json | cfn-json | read |  |

## template.json

| logicalId | ResourceType | ruleKey | costClass |
| --- | --- | --- | --- |
| Cdn | AWS::CloudFront::Distribution | cloudfront.distribution | variable |
| Database | AWS::RDS::DBInstance | rds.instance | mixed |
| Fn | AWS::Lambda::Function | lambda.function | variable |
| FnRole | AWS::IAM::Role | free.iam.role | free |
| JobsQueue | AWS::SQS::Queue | sqs.queue | variable |
| Nat | AWS::EC2::NatGateway | vpc.nat-gateway | mixed |
