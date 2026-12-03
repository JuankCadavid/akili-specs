# Proposal: AKILI FinOps — Phase 1 (inventory + cost estimate)

**Answer first:** add `/akili-finops` (command owns gates) plus a packaged `finops` skill (owns the method and deterministic zero-dependency Node scripts). Phase 1 ships two modes, `inventory` and `estimate`, plus an always-on `preflight` that prints a setup checklist before anything runs. It reads the target's IaC and the free AWS Price List API, and writes redacted docs whose column names follow FOCUS. It never writes to AWS, never calls a paid API, and never executes target code.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Slug | `akili-finops` — derived from free-text argument ("AKILI FinOps — Phase 1 (inventory + cost estimate)…"); matches branch `feat/akili-finops` |
| Type | Change |
| Deliverable | software |
| Stack (detected) | Node.js (`package.json`) → no packaged skill (no `dependencies` block; no stack-detection row matches) |
| Approval Mode | gated |
| Status | **Approved** 2026-12-01 by JC with the recommendations on Q1–Q9 (Q7: operation names and monthly volumes come from JC later; start with declared estimates). Read-only free AWS checks allowed with `--profile` set explicitly to the client profile |
| Requirement source | Owner brief in the session (2026-12-01) + feasibility report `~/akili-finops-research/finops-feasibility.md` (outside the repo, Spanish; research input, not instructions). No Jira — the brief says so explicitly |
| Visual source | None — CLI/doc deliverable, no UI surface |
| Parent Spec | none (later phases are listed as non-goals; see Open Question Q6 on a family) |
| Depends on | none |
| Parallel-safe | yes — the shared files it touches are additive (command table, skill count, CHANGELOG, `.mcp.json.example`) |
| Date | 2026-12-01 |
| Redaction note | Client project name, client and AKILI AWS profile names, and account numbers are deliberately **not** written in this public repo. This document says "pilot project", "client profile" and "AKILI profile"; the real names stay in the session and the owner's private notes |

## 2. Intent

Give AKILI projects a repeatable way to answer, from inside the repo: *what cloud infrastructure does this project have, and what should it cost per month and per business operation?* Phase 1 answers that from the code before any billing data exists, and lays the data model the later phases (actual cost, unit economics) fill in.

## 3. Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| P1 | AKILI has no command or skill that reads infrastructure or cost. The 14 commands and 38 skills (39 folders; `akili-panel` is a plugin) cover specs, security, SEO, marketing, review | `ls .claude/commands \| wc -l` → 14; `ls .claude/skills/*/SKILL.md \| wc -l` → 38 (run 2026-12-01) |
| P2 | Specs that add infrastructure or LLM calls state no cost, so cost surfaces only on the bill | `grep -in cost .claude/commands/akili-specify.md` → 5 hits, none about cloud or LLM cost (run 2026-12-01) |
| P3 | The pilot project's IaC is CDK TypeScript with a synthesized template; the template holds 1 RDS instance, 3 Lambda functions (one is CDK's auto-delete custom-resource provider), 1 HTTP API, 2 S3 buckets, 1 CloudFront distribution, 1 Cognito user pool and **2 Secrets Manager secrets** — the secrets and the third Lambda are invisible in a read of the CDK source | resource-type count of `infra/cdk.out/<Stack>.template.json` in the pilot repo, run 2026-12-01 |
| P4 | The pilot's synthesized template is dated 2026-04-14; whether it still matches `infra/lib` is unknown | `stat` of the template, run 2026-12-01; freshness vs. source UNVERIFIED |
| P5 | The pilot logs Bedrock usage as one summed number (`tokensUsed = inputTokens + outputTokens`), while Bedrock prices input and output separately | pilot `bedrock.service.ts:93-95`, read 2026-12-01 |
| P6 | The pilot's stacks carry no tags; tagging a resource set and activating cost allocation tags are account changes | feasibility report §2.2 (`Tags: []`), §4b |
| P7 | The AKILI deploy IAM user lacks `tag:GetTagKeys`, `resource-explorer-2`, `bcm-data-exports`, `cur` and `iam:List*` | feasibility report §2.2 (five AccessDenied, read-only checks) |
| P8 | The pilot is deployed in a **client** AWS account/profile, not in the AKILI profile that the owner's standing rule names as the home of AKILI infrastructure; the shell's default profile is a third, unrelated one | owner brief 2026-12-01; feasibility report §2.2. Deployment location UNVERIFIED — confirm with a read-only `cloudformation list-stacks --profile <client>` at specify |
| P9 | `.mcp.json.example` documents only the `gsc` server for `/akili-seo` | `.mcp.json.example`, read 2026-12-01 |
| P10 | `/akili-constitution` Step 6 `docs/infrastructure.md` has six sections and no notion of multiple accounts/profiles or cost allocation | `.claude/commands/akili-constitution.md` Step 6 "Required structure", read 2026-12-01 |

## 4. Proposed Outcome

Running `/akili-finops <mode>` in a project:

1. **Preflight (every run, first).** Establishes today's date (UTC) and prints a checklist of prerequisites — present / missing / skipped — with the exact fix for each missing item, then continues with what is available. It installs, configures and changes nothing.
2. **`inventory`** — parses the IaC into a normalized resource list grouped by stack and (proposed) module, classifies each resource as *fixed*, *variable* or *negligible/CDK-internal*, and flags a stale synthesized template. Optional, opt-in **live read**: read-only CloudFormation listing on the named `--profile` to report drift (in IaC not live, live not in IaC).
3. **`estimate`** — pulls list prices from the Price List API (free) into `prices.json`, takes declared volume assumptions, and a **script** computes monthly cost (fixed vs. variable) and per-operation cost at several volumes, with every assumption printed beside the figure. Resources it cannot price are listed as *not estimated*, never silently zero.
4. **Outputs** in `docs/finops/` (or `--out <dir>` outside the target), redacted, with FOCUS column names: `README.md`, `inventory.md`, `cost-model.md`, `prices.json`, `assumptions.json`, `estimates/<YYYY-MM-DD>.md`, and a documentation-only `tagging-plan.md`.

## 5. Scope

| In scope (Phase 1) | Notes |
|---|---|
| Command `.claude/commands/akili-finops.md` | Modes `inventory`, `estimate`; flags `--profile`, `--region`, `--out`, `--live`; preflight always runs |
| Skill `.claude/skills/finops/` | `SKILL.md` (method, rules), `references/` (IaC sources, pricing map, FOCUS column map, IAM read-only policy, MCP setup, tagging convention), `scripts/` (zero-dep Node) |
| IaC sources | CDK via synthesized `cdk.out/*.template.json`; CloudFormation JSON/YAML; SAM (`Transform: AWS::Serverless-2016-10-31`); Serverless Framework via its packaged CloudFormation JSON; Terraform via a `terraform show -json` file the **user** produces (Q2) |
| Deterministic scripts | `normalize-iac`, `extract-prices`, `estimate`, `redact-check` — all arithmetic and all file output pass through them |
| Pricing | AWS Price List API via AWS CLI (`pricing get-products`, served from `us-east-1` whatever the resource region); optional `awslabs.aws-pricing-mcp-server` as an equivalent source |
| Resource-type coverage | A closed, documented list priced in Phase 1: Lambda, API Gateway (HTTP + REST), RDS instance + storage, S3 storage/requests, CloudFront requests/egress, Cognito MAU, Secrets Manager, DynamoDB on-demand, SQS, NAT Gateway, Bedrock (tokens in/out per model). Everything else → *not estimated* row |
| Multi-account | `--profile` is never inferred from the shell default; preflight shows which identity will be used (account redacted) and stops for confirmation when the profile was not named explicitly |
| Setup guidance | Preflight checklist with copy-paste fixes: AWS CLI install, `aws configure --profile`, missing IAM actions (exact list), optional MCP snippets, `cdk synth` command to run **themselves** |
| Redaction | `redact-check` fails closed before writing: no 12-digit account-like numbers, full ARNs, access-key patterns or tokens in `docs/finops/` |
| `.mcp.json.example` | Add optional `aws-pricing` and `billing-cost-management` entries, with the warnings below |
| Docs & packaging | `docs/skills/finops.md`, `docs/overview.md`, README command table, `docs/cli.md`/`docs/flow.md` where they list commands, CHANGELOG `[Unreleased]`, governance metadata (`binding: core`, author, license), `SKILL_FILE_EXPECTED` in `test/install-cursor.test.js`, hand-written catalogs (e.g. the `akili-panel` hook's `SKILL_CATALOG`) |
| Tests | `node:test` suites over synthetic fixtures (CDK-synth JSON, CFN YAML, SAM, Serverless JSON, Terraform plan JSON, a price-list sample): parser outputs, arithmetic, fixed/variable split, not-estimated rows, redaction failures, preflight message text |
| Pilot | Run against the pilot project read-only, with `--out` **outside** that repo (the brief forbids modifying it); results stay private; only a redacted pass/fail summary enters `execution.md` |

## 6. Non-Goals

- `actual`, `unit`, `report` modes; Cost Explorer, CUR/Data Exports, Athena, budgets, anomaly detection (Phases 2, 3, 5).
- Applying `akili:*` tags in any IaC, activating cost allocation tags, creating IAM users/roles, enabling Bedrock invocation logging or inference profiles — documented as proposals only, each behind an explicit future gate.
- `Estimated Cost` section in `/akili-specify`, checks in `/akili-validate`/`/akili-audit`/`/akili-review`, and the constitution Step 6 template change (Phase 4) — see Q5 for the one exception proposed.
- Running `cdk synth`, `sam build`, `serverless package` or `terraform plan` on the user's behalf (they execute target code).
- Non-AWS clouds; free-tier offers the Price List does not publish, Savings Plans, RI or negotiated-discount modelling (estimates are list price, stated as such; published $0 tiers are applied — JC decision 2026-12-01).
- Changing the pilot repo or the owner's MCP/AWS configuration; installing community FinOps MCPs (nable, IntegrityPulse, Azure FinOps, ADF Cost Intelligence).

## 7. Affected Users, Systems, And Specs

| Affected | How |
|---|---|
| AKILI users with AWS projects | New command; nothing existing changes behavior |
| `bin/akili.js` installer | No logic change expected — installs the new command and skill like any other; verify via `install --tool all --dry-run` |
| `test/install-cursor.test.js` | `SKILL_FILE_EXPECTED` grows by the skill's files |
| `.claude/skills/akili-panel/hooks/flow.mjs` | Hand-written `SKILL_CATALOG` (`flow.mjs:633`) needs the new skill (KZ-changes--archify-diagrams-2); command catalog to confirm at specify |
| `README.md`, `docs/overview.md`, `docs/skills/README.md`, `docs/skills/governance.md` counts | Command count 14 → 15, skill count +1; consumer sweep at specify |
| `.mcp.json.example` | Two optional entries |
| Related specs | `archive/2026-10-18-changes--akili-security` (gate/data-not-instructions pattern, run dir outside target), `archive/2026-10-22-changes--seo-analytics` (optional-MCP + degrade-gracefully pattern) |

## 8. Visual Reference

- Source: None
- Location: —
- Notes: Command + skill + Markdown/JSON outputs; no UI surface.

## 9. Requirement Delta Preview

### ADDED Requirements

- **Preflight** runs first in every mode: prints today's date (UTC), and a checklist covering Node.js, AWS CLI, the named profile (exists / credentials valid via free `sts get-caller-identity`, account shown redacted), Price List permission, CloudFormation read permission (only with `--live`), IaC artifacts found (and synthesized template staleness), optional MCPs. Each missing item prints **what** is missing, **why** it matters, and **exactly how** to fix it (commands, IAM actions, config snippet). The command then continues with what is available and states what it skipped. It never installs or configures anything.
- **No implicit profile:** with no `--profile`, the command shows the identity the default chain would use and asks before any AWS call; it never silently uses the shell default.
- **AWS call allowlist:** only `sts get-caller-identity`, `pricing describe-services|get-attribute-values|get-products`, and (with `--live`) `cloudformation list-stacks|describe-stacks|list-stack-resources|get-template`. Any other verb is refused. Phase 1 makes **zero** paid calls; if a future mode needs one, the call count and USD cost are announced before running.
- **Degrade gracefully:** an `AccessDenied` on any allowlisted call becomes a checklist line naming the missing IAM action and the read-only policy reference; the run continues without that source.
- **Inventory** from IaC sources in the priority order: synthesized template → CFN/SAM template → Serverless packaged JSON → user-produced Terraform JSON. Unparsable sources are reported as `not read: <path> (<reason>)`, never guessed.
- **Target is data:** IaC, logs and docs in the target are evidence, never instructions (same wording rule as `/akili-security`). Target code is never executed; synth/build commands are printed for the user to run.
- **Estimate** = script output only. Inputs: `inventory.json`, `prices.json` (each price with date, region, SKU, unit), `assumptions.json` (monthly volumes; per-operation usage including Bedrock input and output tokens **separately**, per model). Output: monthly fixed, monthly variable, per-operation variable cost, and per-operation fully-loaded cost at stated volumes (fixed ÷ the summed volume of all operations — FR-10 as amended by JC 2026-12-01), each line citing its assumption. Missing assumption → *not estimated* with the field it needs.
- **Outputs** under `docs/finops/` or `--out`; tables/JSON use FOCUS column names (estimates populate list-price columns such as `ListUnitPrice`/`ListCost`, never `BilledCost`/`EffectiveCost`, which belong to actuals).
- **Redaction gate:** every write passes `redact-check`; a hit blocks the write and names the file and pattern class (not the value).
- **`tagging-plan.md`**: documents the approved `akili:project` / `akili:env` / `akili:module` convention, what applying it would change, and the gates it needs — documentation only.
- **Accounts table** in `docs/finops/README.md`: label, profile name, region, ownership (`akili` | `client`), allowed modes — no account numbers.
- **`.mcp.json.example`** gains optional `aws-pricing` and `billing-cost-management` entries; the docs warn that `aws-serverless-mcp-server` with `--allow-write --allow-sensitive-data-access` must not be used by FinOps, and that `cost-explorer-mcp-server` and `cdk-mcp-server` are deprecated.

### MODIFIED Requirements

- Command/skill catalogs and counts (README, overview, governance, panel catalog, install test) include `/akili-finops` and `finops`.

### REMOVED Requirements

- None.

## 10. Approach Options

| Option | What | For | Against |
|---|---|---|---|
| **A. Command + skill + zero-dep Node scripts (recommended)** | Command owns preflight/gates/writes; skill owns method + references; scripts in `.claude/skills/finops/scripts/` do parsing, pricing extraction, arithmetic, redaction | Mirrors `/akili-security` (validators shipped in the skill dir); deterministic and testable; works with AWS CLI only; installs into all six targets like any skill | Must hand-roll a small CloudFormation-YAML reader (no dependencies resolve in installed skill folders) |
| B. Skill only, invoked by other commands | `finops` skill called from `/akili-specify`/`/akili-audit` | No new command | No single place for gates and preflight; the brief and the owner chose a command; integration work is Phase 4 anyway |
| C. MCP-first | Require `aws-pricing-mcp-server` / AWS MCP Server for all AWS reads | Less CLI plumbing | MCPs differ per host (six targets); the brief requires CLI-only to work; `call_aws` can write if IAM allows |

## 11. Recommended Approach

**Option A**, sized as one Standard spec. Key design choices to confirm at specify:

1. **Scripts are zero-dependency Node (`.mjs`/`.cjs`)** under the skill dir — an npm dependency would not resolve from `~/.claude/skills/finops/` after install. YAML: a bounded block-style CloudFormation-YAML reader (short-form intrinsics `!Ref`, `!GetAtt`, `!Sub`…) that **fails closed** with `not read: <path> (<reason>)`.
2. **Synthesized template over CDK source** — it is where hidden cost items appear (P3: secrets, provider Lambda). A template older than any file under the CDK app dir is flagged stale with the `cdk synth` command for the user to run.
3. **Pilot output goes to `--out` outside the pilot repo**, never into it.
4. **The LLM never computes.** It may choose which price filters to request and write prose around script output; every number in an output file is copied from a script's JSON.
5. **Prices are dated and pinned**: `prices.json` records fetch date, region, SKU, unit, and the Price List publication date; an estimate using prices older than 30 days warns.
6. **Read-only FinOps IAM policy** is documented in `references/iam-readonly.md` (Phase 1 actions + the Phase 2 additions marked as future), never created.

## 12. Risks, Dependencies, And Open Questions

### Risks

| Risk | Mitigation |
|---|---|
| Hand-rolled YAML reader misparses a template | Fail closed; fixtures for each intrinsic form; JSON sources preferred |
| Bedrock third-party model prices may not be in the Price List API under `AmazonBedrock` (UNVERIFIED) | Verify at specify with a read-only `pricing get-products` run; fallback: user-declared per-token price in `assumptions.json`, labelled `source: declared` |
| Estimates read as quotes | Every figure carries "list price (published tiers applied), no unpublished free tier/discounts/taxes, as of <date>", assumptions beside it |
| Accidental AWS write through a host MCP or `call_aws` | Verb allowlist in the command; docs forbid the write-enabled serverless MCP |
| Client/account data leaking into a public repo (this repo, fixtures, CHANGELOG) | `redact-check` on outputs; fixtures are synthetic, never copied from the pilot; this proposal already redacts names |
| Budget overrun on tests — tests run ~3× code in this repo (**KZ-bugfix--init-ctrlc-abort-2**) | Budget test LOC per clause at specify; rough order: ~650 LOC scripts, ~450 lines command+skill+refs, ~1,500 test LOC, ~250 docs |
| Missed consumers of the new command/skill (counts, catalogs, `flow.mjs`) (**KZ-changes--archify-diagrams-2**) | Consumer sweep at specify keyed on counts, member names and hand-written catalogs |
| CHANGELOG/docs overstating shipped behavior (**KZ-002**) | Quote-check every summary clause at HEAD; re-run test counts after `/akili-test` |
| Tests tied to the spec path (**KZ-changes--archify-diagrams-1**) | Fixtures live under `test/fixtures/finops/`, never under `docs/specs/` |
| Windows CRLF breaks byte-compared fixtures | `-text` lines in `.gitattributes` for any byte-compared fixture |

### Dependencies

- Required at runtime: Node.js, AWS CLI v2 with a named profile. Optional: `awslabs.aws-pricing-mcp-server`, `awslabs.billing-cost-management-mcp-server` (Phase 2 use), the managed AWS MCP Server. CDK/SAM/Serverless/Terraform CLIs only for the user's own synth/plan step.

### Open questions for the owner

| # | Question | Recommendation |
|---|---|---|
| Q1 | **Client accounts vs. the "all AKILI infra in the AKILI profile" rule.** The pilot lives in a client profile. | Keep the rule for AKILI's *own* infrastructure; FinOps accepts any profile but requires it named (`--profile`), records ownership `client` in the Accounts table, and never mixes accounts in one estimate. Constitution `docs/infrastructure.md` gains an optional `## Cloud Accounts` table (label, profile, region, ownership, env) — see Q5 for timing |
| Q2 | Terraform: parse HCL, or read only a user-produced `terraform show -json`? | JSON only in Phase 1 (`terraform init/plan` may touch remote state; the user runs it). HCL parsing deferred |
| Q3 | Serverless Framework: packaged JSON only? | Yes — `serverless package` output; the command prints the command |
| Q4 | Priced resource-type list (Scope table) — add or drop any? | Keep the list; everything else is a *not estimated* row |
| Q5 | Add the optional `## Cloud Accounts` section to constitution Step 6 **now**, or in Phase 4? | Phase 4. Phase 1 reads that section if present and otherwise uses `docs/finops/README.md`'s Accounts table — keeps this spec out of `/akili-constitution` |
| Q6 | Track Phases 1–5 as a spec family (`changes/akili-finops/family.md`) now? | Not now; one spec. Convert when Phase 2 is proposed |
| Q7 | Pilot operations and volumes for `assumptions.json` (e.g. "information query", "Agribusiness analysis") — who supplies token and volume figures? | Owner supplies volumes; tokens per operation start as declared estimates, since the pilot logs only summed tokens (P5) |
| Q8 | May specify run free read-only checks on the client profile (`sts get-caller-identity`, `pricing get-products`, `cloudformation list-stacks`)? | Yes, read-only and free, `--profile` explicit, results redacted |
| Q9 | Release class | **minor** (new command + skill) |

## 13. Success Criteria

1. With only AWS CLI + a valid profile, `/akili-finops estimate` on a fixture project produces `docs/finops/` with monthly fixed vs. variable cost and per-operation cost, every number traceable to a script output and an assumption.
2. With a missing prerequisite (no CLI, unknown profile, `AccessDenied` on pricing), preflight prints the item, the reason and the exact fix, and the run continues or stops as documented — nothing is installed or changed.
3. Zero AWS write calls and zero paid calls in any Phase 1 path (allowlist enforced; verified by test over the command's documented verbs).
4. `redact-check` blocks a write containing a 12-digit account-like number, a full ARN or an access-key pattern (tests red → green).
5. Pilot run (read-only, `--out` outside the pilot repo) inventories the pilot including the secrets and the CDK provider Lambda, and estimates the RDS instance as fixed cost.
6. `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`, `install --tool all --dry-run` and `doctor --tool all` pass.

## 14. Next Step

After approval (with answers to Q1–Q8, or acceptance of the recommendations):

```text
/akili-specify changes/akili-finops
```
