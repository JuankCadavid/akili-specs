# Preflight checks: what, why, how to fix

Every run starts with `finops.cjs preflight`: the UTC date from the system clock, then one line per check with a state of `ok`, `missing`, `denied` or `skipped (<reason>)`. Checks 1 to 7 are computed by the script; check 8 is yours. A `missing` or `denied` line carries three things, and you relay all three: **what** is missing, **why** this run needs it, **how** to fix it. The user runs every fix; you install, download and configure nothing.

| # | Check | What | Why this run needs it | How to fix |
|---|---|---|---|---|
| 1 | Node.js | `node --version` is 18 or newer | Every finops script runs on Node | Install Node.js 18 or newer from https://nodejs.org, then `node --version` |
| 2 | AWS CLI v2 | `aws --version` reports 2.x | `estimate` reads prices and `--live` reads stacks through the AWS CLI; an inventory of IaC files needs neither | Install the AWS CLI v2 for the OS (macOS `.pkg`, Linux zip with `./aws/install`, Windows `.msi`; the preflight prints the exact commands), then `aws --version` |
| 3 | Named profile | `aws configure list-profiles` lists the `--profile` value | Every AWS call passes an explicit profile | `aws configure --profile <name>`, or `aws configure sso --profile <name>` |
| 4 | Credentials valid | `sts get-caller-identity` answers; the line shows the principal type and the account **masked** to its last 4 digits | Any AWS call needs valid credentials, and the masked account tells the user which account runs | Expired or invalid: `aws sso login --profile <name>`, or `aws configure` for static keys. Denied: grant `sts:GetCallerIdentity` (`iam-readonly.md`) |
| 5 | Price List access | One `pricing describe-services` call works | `estimate` retrieves list prices from the Price List API. Skipped when `--prices cached` or the mode is `inventory` | Grant `pricing:DescribeServices`, `pricing:GetAttributeValues`, `pricing:GetProducts` (`iam-readonly.md`). The user can verify with `aws pricing describe-services --region us-east-1 --profile <name> --max-results 1` |
| 6 | CloudFormation read | Each `--live` stack answers `describe-stacks` and `list-stack-resources` | `--live` lists the resources of the named stacks and compares them with the IaC sources. `skipped (no --live)` otherwise | Grant `cloudformation:DescribeStacks` and `cloudformation:ListStackResources`; check the exact stack name and `--region`; with no region configured pass `--region <code>` or `aws configure set region <code> --profile <name>` |
| 7 | IaC sources | At least one source is readable; each is listed with its kind; a synthesized template older than the code beside it is flagged `stale` | Inventory reads every IaC source under `--target` | Point `--target` at the directory holding the IaC. A CDK app with no `cdk.out` is `not read`: the user runs `cdk synth` (see `iac-sources.md`) and re-runs |
| 8 | Optional MCP servers | You check your own tool list for `aws-pricing`, `billing-cost-management` and the AWS MCP Server and report each as detected or not; the script cannot see host MCP config | Informational only: the run works with the AWS CLI alone | Nothing to fix. Snippets and warnings are in `mcp.md`; `.mcp.json.example` in the AKILI resources folder is the reference MCP configuration the installer ships (on Claude Code, `~/.claude/akili/.mcp.json.example`; the folder differs per tool). Never install a server yourself |

## Rules for the relay

- **Order and date.** The date line comes before the first AWS call. Print the checklist before any inventory output.
- **No `--profile`.** Check 4 shows the identity the default credential chain resolves *without* `AWS_PROFILE`, marked `(default credential chain)`. Ask the user to confirm it or name a profile. Until then no `pricing` or `cloudformation` call is made.
- **Missing AWS CLI.** Check 2 reads `missing` with the install fix; the run continues with inventory only and says pricing was skipped.
- **Price List denied.** Check 5 reads `denied` and prints the three pricing actions and the path of `iam-readonly.md`; `estimate` continues and reports every resource `not estimated (no price source)`.
- **Denied or expired later.** An `AccessDenied` on any allowlisted call becomes a checklist line naming the missing action; the run continues without that source. Expired credentials stop AWS work with the `aws sso login` fix; inventory from IaC still completes.
- **Fixes are text.** Print them as given. Do not run them, do not wrap them in your own commands.
