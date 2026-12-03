# IaC sources

`inventory` discovers sources **by content**, never by file name alone, and reports each one separately. A source is never assumed deployed and two sources are never merged: a repository can hold a hand-written template and a synthesized one for the same stack, and they can differ.

## Supported kinds

| Kind | Recognized by | Notes |
|---|---|---|
| `cfn-json`, `cfn-yaml` | A top-level `Resources` map of `{Type: AWS::…}` objects | `.json`, `.yaml`, `.yml`, `.template` files |
| `sam` | The same, with `Transform: AWS::Serverless-2016-10-31` | Serverless types and implicit event APIs become derived rows |
| `cdk-synth` | A `*.template.json` under `cdk.out/` | Stale when its mtime is older than the newest app source beside it (mtime only; no git is run in a target) |
| `serverless` | A `cloudformation-template-*.json` under `.serverless/` | The packaged output, not `serverless.yml` |
| `terraform-json` | `format_version` plus `planned_values` (a plan) or `values` (a state) | Root and nested `child_modules`; data sources are skipped |
| `cdk-app` | A `cdk.json` with no `cdk.out/*.template.json` | Reported `not read: CDK app (no synthesized template)` |

## Limits (nothing is skipped silently)

| Limit | Result |
|---|---|
| File over 5 MB | `not read (too large (> 5 MB))` |
| Nesting deeper than 64 | `not read (nesting too deep)` |
| A symlinked file or directory | Not followed; a linked candidate is `not read` |
| YAML beyond the supported subset: anchors and aliases, multiple documents, complex keys, unknown tags | `not read (unsupported YAML: <feature>)`. Block and flow collections, quoted and plain scalars, `\|` and `>` blocks, comments and the short-form tags `!Ref`, `!GetAtt`, `!Sub`, `!Join`, `!If` and the other CloudFormation tags are supported |
| Skipped directories | `node_modules`, `.git`, `.terraform`, `.aws-sam/cache`, `cdk.out/asset.*` |

A file the reader cannot read whole is `not read` with no resources: never a partial list. Preflight check 7 and `README.md` list each one with its reason.

## Commands the user runs

The skill never runs target code: no synth, no plan, no package script. When a source needs a build step, print the command and let the user run it, then re-run.

| Source | The user runs | Then |
|---|---|---|
| CDK app, or a stale `cdk.out` template | `npx cdk synth` in the app directory | Re-run; the template appears under `cdk.out/` |
| Terraform | `terraform plan -out=plan.bin` then `terraform show -json plan.bin > plan.json` | Keep `plan.json` out of version control unless it is redacted; point `--target` at its directory |
| Serverless Framework | `serverless package` | Reads `.serverless/cloudformation-template-*.json` |
| SAM | Nothing: the template is read as written | |

## Parameter-driven counts

A multiplier that comes from a template parameter, such as an interface endpoint's subnet list, is resolved from a JSON parameter file in the template's directory when it names the parameter. Three shapes are read: the CloudFormation CLI list `[{ParameterKey, ParameterValue}]`; a flat map `{<name>: value}` or `{Parameters: {…}}`; and an environment-keyed map `{<env>: {<name>: value}}`. Only a count is kept: an array's length or a comma-split string's length. With an environment-keyed file, set `environment` in `assumptions.json`; otherwise the line reads `not estimated (choose environment: <envs>)`. Any other shape reads `unresolved parameter: <name>`.

## Redaction at read time

Account numbers and similar values inside a source are replaced with `<redacted:account>` (or the class of the match) before any output is built, and only an allowlisted set of properties per resource type is kept (`coverage.md`). The write gate checks the final bytes again.
