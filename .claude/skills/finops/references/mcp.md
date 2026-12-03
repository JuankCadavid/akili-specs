# Optional MCP servers

**The skill works end to end with the AWS CLI only.** No MCP server is a dependency, and none is needed for `inventory` or `estimate`. Phase 1 makes its AWS calls through `finops.cjs`; you never call AWS through an MCP server for FinOps, even when one offers a write or a paid call.

Preflight check 8 reports which of these your host has, from your own tool list. Informational only.

| Server | Package | Use | Phase 1 |
|---|---|---|---|
| `aws-pricing` | `awslabs.aws-pricing-mcp-server` | Browse the Price List interactively | Optional; the scripts do not use it |
| `billing-cost-management` | `awslabs.billing-cost-management-mcp-server` | Cost Explorer and billing data | Not used: its calls are paid and belong to a later phase |
| AWS MCP Server | the host's AWS-provided server | General AWS access | Not used for FinOps |

## Config snippets

Copy into your global MCP config or a project `.mcp.json`. They launch with `uvx`; set `AWS_PROFILE` to the read-only FinOps profile of `iam-readonly.md`, never an administrator profile. The installer also ships a reference MCP configuration, `.mcp.json.example`, in the AKILI resources folder (on Claude Code, `~/.claude/akili/.mcp.json.example`; the folder differs per tool).

```json
{
  "mcpServers": {
    "aws-pricing": {
      "command": "uvx",
      "args": ["awslabs.aws-pricing-mcp-server@latest"],
      "env": { "AWS_PROFILE": "<finops-readonly-profile>", "AWS_REGION": "us-east-1", "FASTMCP_LOG_LEVEL": "ERROR" }
    },
    "billing-cost-management": {
      "command": "uvx",
      "args": ["awslabs.billing-cost-management-mcp-server@latest"],
      "env": { "AWS_PROFILE": "<finops-readonly-profile>", "AWS_REGION": "us-east-1", "FASTMCP_LOG_LEVEL": "ERROR" }
    }
  }
}
```

## Warnings

1. Do not use `awslabs.aws-serverless-mcp-server` configured with `--allow-write --allow-sensitive-data-access` for FinOps: it can deploy and change resources and read sensitive data, which the read-only, free contract of this skill forbids.
2. The `cost-explorer-mcp-server` and `cdk-mcp-server` packages are deprecated; do not add them.
3. Community FinOps MCP servers are not dependencies of this skill; nothing here relies on one, and none is recommended.
