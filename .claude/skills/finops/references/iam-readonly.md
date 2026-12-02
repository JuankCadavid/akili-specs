# Read-only IAM policy (Phase 1)

Phase 1 reads and prices; it creates, changes and tags nothing. The profile it runs under needs only the actions below.

## Recommendation

Use a **separate read-only FinOps role or user** (an SSO permission set also works) that carries this policy and nothing else. Do not run FinOps under an administrator or deploy identity: the scripts only call the allowlist, but a narrow identity makes that true even if a script or a host MCP server misbehaves. This skill documents the role; it never creates one. The user creates it, in the account's own tooling, and passes its profile with `--profile`.

## Phase 1 actions

| Action | Used by | Needed for |
|---|---|---|
| `sts:GetCallerIdentity` | preflight check 4 | Which identity runs (principal type, masked account) |
| `pricing:DescribeServices` | preflight check 5 | Price List reachable |
| `pricing:GetAttributeValues` | nothing in Phase 1 | Granted but unused: the allowlist in `scripts/lib/aws.cjs` lets it through, but no script calls it. It is on the list so a later phase needs no policy change; prices come from `GetProducts` alone |
| `pricing:GetProducts` | estimate | List prices (`--prices refresh`, or no `prices.json` yet) |
| `cloudformation:DescribeStacks` | `--live` | Exact stack lookup |
| `cloudformation:ListStackResources` | `--live` | Logical IDs and types of a stack's resources |
| `cloudformation:GetTemplate` | nothing in Phase 1 | Granted but unused: no script calls it. It is on the list so a later phase needs no policy change; the scripts compare logical IDs and types, which `ListStackResources` already gives |

Two rows are **granted but never called**: `pricing:GetAttributeValues` (allowlisted in `aws.cjs`, invoked by nothing) and `cloudformation:GetTemplate` (not even on the allowlist). Every other row is called by a script, as its row says. No `pricing:` action runs with `--prices cached` or in `inventory` mode, and no `cloudformation:` action runs without `--live`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "FinOpsPhase1ReadOnly",
      "Effect": "Allow",
      "Action": [
        "sts:GetCallerIdentity",
        "pricing:DescribeServices",
        "pricing:GetAttributeValues",
        "pricing:GetProducts",
        "cloudformation:DescribeStacks",
        "cloudformation:ListStackResources",
        "cloudformation:GetTemplate"
      ],
      "Resource": "*"
    }
  ]
}
```

`sts:GetCallerIdentity` needs no permission to call, but listing it keeps the policy self-describing. The Price List actions do not support resource scoping, so `"Resource": "*"` is required for them. To narrow the CloudFormation actions, move them to their own statement with `"Resource": "arn:aws:cloudformation:<region>:<account-id>:stack/<stack-name>/*"`. Fill the placeholders in your own policy; never paste them into a FinOps output.

## Future phases (not granted, not used)

Do not add these now. Each is a paid or wider read, and a later phase must announce the call count and per-call price and get the user's approval before the first call.

| Action | Future use | Cost |
|---|---|---|
| `ce:GetCostAndUsage`, `ce:GetDimensionValues`, `ce:GetTags` | Actual spend (Cost Explorer) | Billed per request |
| `cloudwatch:GetMetricData` | Measured volumes | Billed per metric requested |
| `logs:StartQuery`, `logs:GetQueryResults` | Logs Insights counts | Billed per GB scanned |
| `athena:StartQueryExecution`, `athena:GetQueryResults` | Cost and Usage Report queries | Billed per TB scanned |

## When an action is denied

The preflight line names the missing action and this file. Grant it to the profile, or accept that source being skipped: a denied Price List leaves every priced resource `not estimated (price list unavailable (<reason>))` unless a `prices.json` cache exists, in which case its prices are used and a note says so, a denied `cloudformation:` action skips that stack.
