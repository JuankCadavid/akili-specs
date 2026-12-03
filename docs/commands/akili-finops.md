# `/akili-finops`

Inventory every IaC source of a project and estimate its monthly AWS cost at **list price** with the packaged [`finops`](../skills/finops.md) skill. Phase 1 is read-only and free: no paid AWS call, nothing changed in any account.

## Usage

```text
/akili-finops <inventory|estimate> [--profile <name>] [--region <code>] [--out <dir>] [--live <stack>[,<stack>…]] [--source <path>] [--prices cached|refresh]
```

| Mode | What it does |
|---|---|
| `inventory` | Lists every IaC source and what it declares |
| `estimate` | Adds a monthly list-price cost; fixed and variable kept apart, every assumption visible |

Any other first argument is an unknown mode: the command says `actual` arrives in Phase 2, `unit` in Phase 3 and `report` in Phase 5, then stops without an AWS call. `--source` and `--prices` are `estimate` only. The full flag table is in the command's *Usage*.

## Flow

| Step | What happens |
|---|---|
| 0. Mode | Resolves the skill directory and the target; routes the mode |
| 1. Preflight | Prints a `Date (UTC)` line, then an eight-row checklist (`ok`, `missing`, `denied`, `skipped`), each non-`ok` row with what, why and the fix. Row 8 (MCP servers detected) is informational |
| 2. Profile | With `--profile`, nothing to ask. Without it, shows the identity the default credential chain resolves (masked) and asks you to confirm it or name a profile; no AWS call runs on an unconfirmed identity |
| 3. Run | Runs `finops.cjs` for the mode and relays its output |
| 4. Questions | One at a time: source, ownership (`akili` or `client`), whether to fill the `assumptions.json` skeleton |
| 5. Summary | Counts, scenario totals, `not estimated` resources, price date, files written, skipped items with fixes |

## Outputs

`docs/finops/` in the target, or `--out`: `README.md`, `accounts.json`, `inventory.md` and `.json`, `prices.json`, `assumptions.json`, `cost-model.md`, `estimates/<date>.md` and `.json`, `tagging-plan.md`. Re-runs overwrite generated files, add a dated estimate, and keep `assumptions.json`, `accounts.json` rows and earlier estimates. Every output passes a redaction gate: no account number, ARN, resource ID, key or email.

## Safety

| Rule | Effect |
|---|---|
| Scripts only | The scripts make every AWS call and write every file; the agent runs `finops.cjs` and relays it |
| Allowlist | `sts get-caller-identity`, `pricing describe-services` / `get-attribute-values` / `get-products`, `cloudformation describe-stacks` / `list-stack-resources`; anything else is refused |
| Never guessed | No profile is used unless you named or confirmed it |
| Target is data | Target code (`cdk synth`, `terraform plan`, package scripts) is never run; the command prints it for you |
| List price | Published price tiers apply as published; unpublished free-tier offers, discounts, Savings Plans, credits and taxes are never included |

## Optional MCP servers

None is needed: the skill works with the AWS CLI only, and never calls AWS through an MCP server. `.mcp.json.example`, installed in the AKILI resources folder, gains optional `aws-pricing` and `billing-cost-management` entries (set `AWS_PROFILE` to the read-only FinOps profile). Three warnings:

- Do not use `awslabs.aws-serverless-mcp-server` configured with `--allow-write --allow-sensitive-data-access` for FinOps: it can deploy and change resources.
- `cost-explorer-mcp-server` and `cdk-mcp-server` are deprecated; do not add them.
- Community FinOps MCP servers are not dependencies of the skill.

**After upgrading:** `.mcp.json.example` changed, so `akili doctor` shows `DIFFERS` for the installed copy on existing installs. It is a warning only (it never fails the run); `akili update` replaces the copy. Snippets: the skill's `references/mcp.md`.

## What It Does Not Do

No paid call (no Cost Explorer, CloudWatch Logs Insights, GetMetricData or Athena), no write to any account, no install of an MCP server or the AWS CLI. IAM policy and setup fixes: the skill's `references/iam-readonly.md` and `references/setup.md`.

## Source

- `../../.claude/commands/akili-finops.md`
