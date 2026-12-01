# Design: `/akili-finops` — Phase 1 (preflight, inventory, cost estimate)

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Depth | Full (compact) |
| Status | Draft — Phase 2 gate pending |
| Date | 2026-12-01 |
| Requirements | `requirements.md` — **Approved** 2026-12-01 by JC |
| Base commit | `370ef5e` |
| Format source | `docs/specs/archive/2026-10-18-changes--akili-security/design.md` shape (no `general-setup/` in this repo) |
| Skills applied | `software-architect` (Decision Spine, compact), `cognitive-doc-design`; backend route: `none — project conventions` (Node built-ins, no stack row matches: `package.json` has no `dependencies`) |
| AWS checks | Read-only, free; every call passed the client profile explicitly; no output carries account numbers or physical IDs |

## 2. Executive Summary

The design turns the two safety requirements that a prompt can only *ask* for into properties of code: **the scripts make every AWS call and write every output file**. A hard-coded call allowlist (FR-4) and the redaction gate (FR-11) sit in the only code path that can reach AWS or the disk, so tests can falsify them; the command text forbids the agent from calling AWS or writing `docs/finops/` itself. Everything else is a pipeline of pure functions: **discover → parse → normalize → (live diff) → price → estimate → render → redact → write**, each fed by a rules table that is the single definition of coverage. Money is fixed-point BigInt. Two live findings shaped the design: the pilot's deployed stack matches a hand-written CloudFormation YAML rather than its CDK synth (so no source is ever assumed deployed), and one Bedrock model's input-token price has **8** Price List SKUs (so price selection is an explicit, tested rule, not "first result").

## 3. Architecture Overview

```mermaid
flowchart LR
  U[User] --> C["/akili-finops command (gates, questions, chat summary)"]
  C -->|node finops.cjs preflight / inventory / estimate| S[finops.cjs CLI]
  S --> D[discover + parse IaC]
  S --> A[aws wrapper: allowlist]
  A -->|sts, pricing, cloudformation read| AWS[(AWS APIs)]
  D --> N[normalize via rules table]
  N --> L[live diff]
  A --> L
  N --> P[price extraction]
  A --> P
  P --> E[estimate: BigInt arithmetic]
  E --> R[render md/json]
  R --> W[writer: redaction gate]
  W --> O[(docs/finops or --out)]
```

| Layer | Owns | Never does |
|---|---|---|
| Command (`akili-finops.md`) | Mode routing, preflight presentation, profile confirmation, source choice, ownership question, check 8 (MCP detection from its own tool list), chat summary | Call AWS; write any output file; run target toolchains; compute numbers |
| Skill (`finops/SKILL.md` + `references/`) | Method, cost model in words, setup guidance, IAM policy, MCP notes, coverage | Hold executable logic |
| Scripts (`finops/scripts/`) | All parsing, AWS calls, arithmetic, rendering, redaction, writes | Network other than the `aws` CLI child process; writes outside the output dir |

## 4. Extended Directory Structure

```text
.claude/commands/akili-finops.md
.claude/skills/finops/
  SKILL.md
  references/
    setup.md            # preflight items: what / why / how-to-fix, per check
    iam-readonly.md     # Phase 1 actions + future-phase actions marked
    mcp.md              # optional servers, snippets, warnings
    iac-sources.md      # supported sources, limits, user-run synth/package/show commands
    cost-model.md       # cost classes, formulas in words, allocation convention
    coverage.md         # priced resource types (asserted equal to the rules table)
    focus-columns.md    # FOCUS column subset used, list vs billed columns
    tagging.md          # akili:* convention, what applying it would change, gates
  scripts/
    finops.cjs          # CLI entry: preflight | inventory | estimate
    lib/discover.cjs  lib/yaml.cjs  lib/cfn.cjs  lib/terraform.cjs
    lib/rules.cjs     lib/aws.cjs   lib/live.cjs lib/prices.cjs
    lib/money.cjs     lib/estimate.cjs lib/render.cjs lib/redact.cjs lib/write.cjs
docs/commands/akili-finops.md
docs/skills/finops.md
test/finops-*.test.js
test/fixtures/finops/…   # synthetic only (NFR-5)
```

No script file name contains `.test.` (the installer ships the skill tree; `node --test` must not discover scripts as tests).

## 5. Data Model

All JSON files carry `schemaVersion: 1`, `generatedAt` (UTC date from the system clock, FR-2), and no physical IDs.

| File | Shape (fields) | Written by | Overwritten on re-run |
|---|---|---|---|
| `inventory.json` | `sources[]`: `{path (repo-relative), kind (cdk-synth \| cfn-json \| cfn-yaml \| sam \| serverless \| terraform-json), status (read \| not-read), reason?, stale?: {templateDate, newestSourceDate}, resources[]}`; resource: `{logicalId, ResourceType, ruleKey, costClass, properties (allowlisted per rule), parameterDeps[], derived?}`; `live?: {stacks[]: {name, region, resources[]: {logicalId, ResourceType}}, drift[]: {source, inIacNotLive[], liveNotInIac[], typeMismatch[]}, closestSource}` | `inventory` | yes |
| `prices.json` | `prices[]`: `{ruleKey, driver, ServiceName, SkuId, usageType, PricingUnit, tiers[]: {beginRange, endRange, ListUnitPrice}, RegionId, filters, fetchedAt, publicationDate}`; `declared[]` mirrored from assumptions with `source: declared` | `estimate` | yes |
| `assumptions.json` | `currency: USD`, `scenarios[]: {name, operations: {<opName>: monthlyVolume}}`, `operations[]: {name, perOperation: {lambda[]: {logicalId, invocations, durationMs}, apiRequests, bedrock[]: {modelId, priceListModel, endpoint, inputTokens, outputTokens}, other drivers}}`, `baseline: {<logicalId>: {driver: monthlyQuantity}}` (non-operation drivers, e.g. S3 GB-month), `declaredPrices[]`; every number `{value, source: declared \| measured, note?}` | `estimate` creates a skeleton when absent | **never** |
| `estimates/<date>.json` | per scenario: `fixedMonthly`, `variableMonthly`, `totalMonthly`, `lines[]: {logicalId, ruleKey, driver, PricingQuantity, ListUnitPrice, ListCost, ChargeCategory: Usage, costClass, assumptionRef, priceRef}`, `operations[]: {name, variablePerOp, fullyLoadedPerOp}`, `notEstimated[]: {logicalId, missing}` | `estimate` | new file per date (same date → replaced) |
| Markdown | `README.md`, `inventory.md`, `cost-model.md`, `estimates/<date>.md`, `tagging-plan.md` — rendered from the JSON above, no free text from the model | `render` | yes (except prior dated estimates) |

FOCUS: column names from FOCUS are used verbatim where they fit (`ServiceName`, `ResourceType`, `RegionId`, `SkuId`, `PricingUnit`, `PricingQuantity`, `ListUnitPrice`, `ListCost`, `ChargeCategory`, `Tags`); `BilledCost`/`EffectiveCost` never appear in Phase 1 output (FR-12). Exact column set against FOCUS 1.4: P-12.

## 6. API Design (CLI contract of `finops.cjs`)

| Subcommand | Inputs | Output (stdout JSON) | Exit |
|---|---|---|---|
| `preflight` | `--target`, `--profile?`, `--region?`, `--live?`, `--mode` | checklist rows `{n, item, state: ok \| missing \| denied \| skipped, what, why, fix[]}`, `today`, `identity: {principalType, accountMasked}` | 0 always (state is data) |
| `inventory` | `--target`, `--out`, `--profile?`, `--live? stacks`, `--ownership?` | summary: sources, counts by costClass, drift summary, written files | 0; 2 on redaction refusal; 3 on bad args |
| `estimate` | as above + `--source?` | summary per scenario, not-estimated count, written files, skeleton-created flag | same |

The CLI never prompts; questions belong to the command. The `aws` binary is resolved once; tests inject a runner (DD-1).

## 7. Backend Module Design

| Module | Responsibility | Req |
|---|---|---|
| `aws.cjs` | The only `child_process` user. Builds `aws <service> <op> … --profile <p> --output json` with `execFile` (no shell). Allowlist: `sts get-caller-identity`; `pricing describe-services \| get-attribute-values \| get-products` (always `--region us-east-1`); `cloudformation describe-stacks \| list-stack-resources`. Anything else throws `refused: <service> <op>`. Maps error text to `denied (<action>)`, `expired-credentials`, `not-found`. Strips `PhysicalResourceId`, ARNs and account fields at the boundary | FR-3, FR-4, FR-5 |
| `discover.cjs` | Walks the target with `lstat` (no symlink follow), skips `node_modules`, `.git`, `.terraform`, `.aws-sam/cache`, files > 5 MB; classifies by content (top-level `Resources` of `{Type: AWS::…}` objects; `Transform` SAM; Serverless packaged path; Terraform `format_version` + `planned_values`/`values`) | FR-7 |
| `yaml.cjs` | Bounded CloudFormation-YAML reader (DD-4); returns a tree or `{notRead: reason}` | FR-7 |
| `cfn.cjs` / `terraform.cjs` | Source → resources; SAM types and implicit event APIs as derived rows; parameter dependencies with counts resolved from a sibling parameter file when found | FR-7 |
| `rules.cjs` | The single coverage table (DD-5) | FR-7, FR-9, FR-10 |
| `live.cjs` | Live listing + three-way drift + closest source by fewest differences | FR-8 |
| `prices.cjs` | Rule filters → `get-products` → exactly-one selection (DD-7, DD-8) → tiers | FR-9 |
| `money.cjs` | Fixed-point BigInt at 10⁻¹⁰ USD; tier application; half-up rounding only at render | FR-10, NFR-2 |
| `estimate.cjs` | Scenarios × operations; fixed/variable split; allocation (DD-10); not-estimated list; token split enforcement | FR-10 |
| `render.cjs` | Markdown/JSON from data, FOCUS column names, list-price header with price date | FR-12, FR-13 |
| `redact.cjs` | Pattern classes of FR-11; `scan(text) → classes[]`; `scrub(value)` for normalization | FR-11 |
| `write.cjs` | The only `fs.write*` user: resolves `--out` (default `<target>/docs/finops`), refuses paths escaping it, runs `redact.scan` on the final bytes, refuses and reports class names on a hit; never overwrites `assumptions.json` | FR-11, FR-12 |

## 8. Frontend / UX Component Architecture

No UI. User-facing surface = chat output of the command:

1. Preflight checklist table (always first; date line before it).
2. Questions, at most these, each only when needed: profile confirmation (FR-3), which source to estimate (DD-9), ownership `akili | client` (first run per profile), "assumptions skeleton created — fill it and re-run, or estimate with what is declared?".
3. Result summary: counts, totals per scenario with the list-price caveat, not-estimated count, file list, skipped items with fixes.

## 9. Shared Contracts / Package Extensions

| Surface | Change |
|---|---|
| `.mcp.json.example` | Add `aws-pricing` and `billing-cost-management` entries (uvx-launched, `AWS_PROFILE` env placeholder); extend the top-level `//` note to name `/akili-finops` and the warnings (FR-14) |
| Catalogs & counts | See P-13 consumer list; all move 14 → 15 commands, 38 → 39 skills |
| `AGENTS.md` | One *Skill Usage* bullet: use `finops` for cloud inventory and cost estimates; `/akili-finops` loads it |
| `assets/akili-flow*.svg` | **Unchanged** (DD-15) |

## 10. Design Decisions

| DD | Decision | Why / rejected alternative | Req |
|---|---|---|---|
| DD-1 | **Scripts own every AWS call and every output write.** The agent never runs `aws` for FinOps and never writes under the output dir; it runs `finops.cjs` and relays. `aws.cjs` takes an injectable runner for tests | Makes FR-4 and FR-11 falsifiable in `node:test` instead of presence-only text checks. Rejected: agent-run CLI calls with a prompt allowlist (unfalsifiable; host MCPs such as `call_aws` could write) | FR-4, FR-11 |
| DD-2 | One CommonJS entry `finops.cjs` + `lib/*.cjs`, Node built-ins only, Node ≥ 18 | NFR-1; precedent `pr-review/post-review.cjs`, `security-audit/*.cjs` ship as skill-tree scripts | FR-1, NFR-1 |
| DD-3 | Discovery by content, never by filename alone; all sources reported separately; none assumed deployed | P-8: deployed ≠ synth in the pilot | FR-7 |
| DD-4 | YAML reader subset: block mappings/sequences, simple flow collections, plain/quoted scalars, `\|`/`>` block scalars, comments, and short-form tags `!Ref !GetAtt !Sub !Join !Select !Split !If !Equals !Not !And !Or !Condition !FindInMap !ImportValue !Base64 !Cidr !GetAZs`. Anchors/aliases, multi-document streams, complex keys, unknown tags → `not read` | Fail closed (FR-7 "no partial list"); a general YAML parser is out of budget and would be a dependency | FR-7 |
| DD-5 | `rules.cjs` is the one coverage definition: per CFN/SAM/TF type → `ruleKey`, `costClass`, property allowlist, drivers, Price List service code + filters + usage-type selector. `references/coverage.md` lists the same keys; a test asserts equality both ways. Unknown types → `costClass: unknown`, `not estimated (not in coverage)` | One owner per fact (KZ-changes--archify-diagrams-2: a hand-written list drifts) | FR-7, FR-9 |
| DD-6 | Money: BigInt at 10⁻¹⁰ USD (Price List publishes 10 decimals, P-5); 730 hours/month; display rounding half-up: monthly to cents, per-operation to 6 decimals | NFR-2 determinism; floats accumulate error | FR-10 |
| DD-7 | Price selection: rule filters + usage-type selector must leave **exactly one** SKU, else `ambiguous price: n matches` / `no price match`. Tiered `priceDimensions` are applied by range to the monthly quantity, exactly as published — a $0 tier the Price List publishes is list price and is applied; free-tier *offers* not in the Price List are never modelled (wording to confirm at this gate, see §12) | P-5 (2 RDS SKUs at one filter set), P-6 (8 Bedrock SKUs) | FR-9, FR-10 |
| DD-8 | Bedrock: `assumptions.json` names `priceListModel` (Price List `model` value) and `endpoint` (`global` \| `geo` \| `in-region`); when only `modelId` is given, endpoint defaults from its prefix (`global.` → global; `us.`/`eu.`/`apac.` → geo; none → in-region) and the run says so. Filters: `AmazonBedrockFoundationModels`, `regionCode`, `model`, `feature = On-demand Inference`, `inferenceType ∈ {Input tokens, Output tokens}`, then the endpoint usage-type selector (P-16). Model absent → `declaredPrices` or `not estimated` | P-6/P-7: current Claude models live in `AmazonBedrockFoundationModels`, not `AmazonBedrock`; global $3.00 vs non-global $3.30 per 1M input tokens for one model | FR-9, FR-10 |
| DD-9 | Estimate source: `--source`, else the only readable source, else `closestSource` from `--live`, else the command asks. Sources are never merged | DD-3 | FR-7, FR-10 |
| DD-10 | Fixed-cost allocation per operation = fixed monthly × (operation's monthly volume ÷ all operations' monthly volume in the scenario); fully-loaded per op = variable per op + that share ÷ its volume. Stated in `cost-model.md` and in every estimate header | One documented convention; alternatives (by Lambda time, by tokens) need measured data (Phase 3) | FR-10 |
| DD-11 | All Markdown is rendered from JSON by scripts; the model writes no file under the output dir and adds no figure to chat that is not in script output | FR-10 "no figure not copied from script output" becomes structural | FR-10, FR-12 |
| DD-12 | Live read uses only `describe-stacks` and `list-stack-resources`; `get-template` is not used (narrower than FR-4 permits); physical IDs dropped in `aws.cjs` | Logical ID + type is all drift needs | FR-4, FR-8, FR-11 |
| DD-13 | Staleness by file modification time, no git in the target | Running git in a target is a code-execution vector (`core.fsmonitor`), the `/akili-security` rule | FR-6, FR-7 |
| DD-14 | Preflight checks 1–7 in the script; check 8 (MCP servers) by the agent from its own tool list, rendered in the same table | A script cannot see host MCP config portably | FR-2 |
| DD-15 | `/akili-finops` is added to text catalogs, not to `assets/akili-flow.svg` / `akili-flow-animated.svg` (byte-compared generated figures; the contract test only forbids names that are *not* commands, P-13). Recorded as a follow-up | Keeps the figure work out of a Phase 1 budget | FR-15 |
| DD-16 | Native Windows supported: no `O_NOFOLLOW` dependency; symlinks refused via `lstat`; `execFile('aws')` resolution on Windows checked (P-18) | NFR-1 matrix | NFR-1 |
| DD-17 | Accounts table keyed by profile name; ownership passed as `--ownership`, asked once by the command and read back from the existing README on later runs | FR-3 | FR-3 |
| DD-18 | Terraform: read `planned_values` (plan) or `values` (state) root + `child_modules` recursively; TF type → `ruleKey` only for covered types | FR-7, Q2 | FR-7 |
| DD-19 | Parameter-driven multipliers (e.g. interface-endpoint subnet list): count resolved from a parameter file next to the template when one exists, as a number only; otherwise `unresolved parameter` | P-9 | FR-7, FR-11 |

**Reversion challenge (Step 2.3):** not triggered — every DD adds; none removes, disables or inverts shipped behavior.

**NFR scenarios (software-architect, compact):**

| Quality | Scenario | Tactic |
|---|---|---|
| Safety | A host MCP offers a write call during a run | DD-1: agent never calls AWS for FinOps; script allowlist throws |
| Confidentiality | A template embeds an account ID; output to a public repo | Property allowlist (DD-5) + `scrub` at normalize + `scan` at write (FR-11) |
| Correctness | Same inputs twice | Pure functions, BigInt, sorted keys, one timestamp line |
| Portability | Six hosts, three OSes, Node 18/22 | Built-ins only, `execFile` without shell, LF output |

## 11. Premise Ledger

**Count:** 15 verified, 4 `UNVERIFIED` (High 1, Low 3).
**Blast-radius triggers:** `consumer` fired (adds a member to the command set and the skill set; P-13, P-14). `live-path`: none apply — no existing user action reaches changed code; all runtime code is new. `shared-state`: none apply — no existing state, base class or lifecycle hook is changed.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The installer copies a skill's whole tree, non-Markdown files included, so `scripts/*.cjs` reach every host | existence | `bin/akili.js:52` `copyTreeSync`; `SKILL_FILE_EXPECTED` counts every file under `.claude/skills` (`test/install-cursor.test.js:260`); shipped precedent `.claude/skills/pr-review/post-review.cjs`, `.claude/skills/security-audit/validate-findings.cjs` | 370ef5e | DD-1/DD-2 fail; scripts unreachable (High) | — |
| P-2 | The package has no runtime `dependencies` | data-env | `grep -n '"dependencies"' package.json` → no hit | 370ef5e | DD-2 could use a YAML library (Low) | — |
| P-3 | CI runs Ubuntu, macOS, Windows × Node 18, 22 | data-env | `.github/workflows/ci.yml:29-37` (`os: [ubuntu-latest, macos-latest, windows-latest]`, `node-version: ${{ matrix.node }}`); AGENTS.md *Branch model* names `Node <18\|22>` | 370ef5e | Test portability scope (Low) | — |
| P-4 | The client IAM user can call the Price List API and CloudFormation list/describe | data-env | `aws pricing describe-services --service-code AmazonBedrock`, `get-products` (RDS), `cloudformation list-stacks`, `list-stack-resources`, `describe-stacks` with the client profile → data returned, 2026-12-01 | 370ef5e | Pilot (T11) runs inventory-only (Low) | — |
| P-5 | A filter set (instance type, engine, deployment option, region) can return >1 SKU: RDS `db.t3.micro` PostgreSQL Single-AZ us-east-1 → 2 (`InstanceUsage:db.t3.micro`, `UnusedBox:db.t3.micro`), both `0.0180000000` USD/Hrs | data-env | `aws pricing get-products --service-code AmazonRDS --filters …` → `PriceList.length` 2, 2026-12-01 | 370ef5e | DD-7 exactly-one rule unnecessary (Low) | — |
| P-6 | One Bedrock model's input-token price has 8 SKUs: `Claude Sonnet 4.6` / `Input tokens` / us-east-1 → on-demand `InputTokenCount_Global` 3.00, on-demand `InputTokenCount` 3.30, plus batch and provisioned SKUs | data-env | `aws pricing get-products --service-code AmazonBedrockFoundationModels --filters regionCode=us-east-1, model="Claude Sonnet 4.6", inferenceType="Input tokens"` → 8, 2026-12-01 | 370ef5e | DD-8 selector simpler (Low) | — |
| P-7 | Current Claude models are priced under `AmazonBedrockFoundationModels` (attributes include `model`, `inferenceType`, `feature`, `provider`); `AmazonBedrock`'s `model` values list only Claude 2.0, 2.1, 3 Haiku, 3 Sonnet, Instant among Claude models | location | `aws pricing describe-services --service-code AmazonBedrockFoundationModels`; `get-attribute-values --service-code AmazonBedrock --attribute-name model \| grep -i claude`, 2026-12-01 | 370ef5e | DD-8 service code wrong → every Bedrock line `not estimated` (High) | — |
| P-8 | The pilot has two IaC sources for one stack; live (31 resources) matches the hand-written CFN YAML's logical IDs, not the CDK synth (30); live includes 4 interface VPC endpoints + 1 gateway endpoint absent from the synth; live stack tags `[]` | data-env | sorted `LogicalId\tType` diff of synth template vs `cloudformation list-stack-resources` (client profile); `describe-stacks … Tags`, 2026-12-01 | 370ef5e | DD-3/DD-9 could assume one source (High) | — |
| P-9 | The pilot CFN YAML uses short-form intrinsics (`!Sub`, `!Ref`), `\|` block scalars are plausible (CloudFront function code), and takes endpoint subnets as a list parameter whose values sit in a parameter file holding physical IDs | data-env | pilot `infra/cfn/*.template.yaml` lines with `ServiceName: !Sub …`, `SubnetIds: !Ref EndpointSubnetIds`; parameter file head shows a `VpcId` value, read 2026-12-01. Block scalar presence: UNVERIFIED (see P-17) | 370ef5e | DD-4 subset / DD-19 (Low) | — |
| P-10 | The pilot logs summed tokens | data-env | pilot `packages/api/src/infrastructure/bedrock/bedrock.service.ts:93-95` | 370ef5e | Assumptions could be `measured` (Low) | — |
| P-11 | Commands install as skills on Codex/Cursor/Grok and the doctor baseline lists each command and skill by name with an `ok` total | location | `test/fixtures/doctor-codex-baseline.txt:20-21` (`OK akili-security.md`, `OK akili-seo.md`), `:53` (`OK security-audit`), `:89` (`ok 60`) | 370ef5e | T9 fixture edit shape (Low) | — |
| P-12 | The FOCUS column names used (§5) exist in FOCUS 1.4 with these spellings and meanings (`ListUnitPrice`, `ListCost`, `PricingUnit`, `PricingQuantity`, `SkuId`, `RegionId`, `ServiceName`, `ResourceType`, `ChargeCategory`, `Tags`) | other | UNVERIFIED — confirm at source before relying on it | — | Column renames in render + references (Low) | T6 first step: read the FOCUS 1.4 column list at focus.finops.org |
| P-13 | Consumers of the command and skill sets | consumer | `git grep -nE '\b(14\|fourteen) (commands\|AKILI commands\|slash commands)\b\|\b38 (skills\|packaged skills)\b' -- ':!docs/specs' ':!CHANGELOG.md'` → `docs/cli.md:326,327,338,339,360,377`; `test/akili-marketing-docs.test.js:114-118`; `test/akili-panel-cli-coverage.test.js:508,520,543`; `test/diagram-design.test.js:418`; `test/install-akili-panel.test.js:111,123,146,427,433,435`. Member-name sweep `git grep -l 'akili-security'` / `'security-audit'` (same exclusions) → also `README.md`, `docs/README.md`, `docs/overview.md:173` (Anytime list), `docs/commands/README.md`, `docs/flow.md`, `docs/skills/README.md`, `docs/skills/governance.md`, `AGENTS.md`, `.claude/skills/akili-panel/hooks/flow.mjs:633` `SKILL_CATALOG` (pinned both ways by `test/akili-panel-catalog.test.js`), `test/install-cursor.test.js:260` `SKILL_FILE_EXPECTED`, `test/fixtures/doctor-codex-baseline.txt`, `test/docs-overview.test.js:214,268` (every command has an overview and README row), `:290-312` (every `<N> commands\|skills` claim in README/CONTRIBUTING/docs equals the derived total), `test/growth-track.test.js:88` (docs/README Anytime line regex), `test/flow-figure-contract.test.js:35-41` (forbids figure names that are not commands — does not require every command), `.claude/skills/software-architect/references/stack-detection.md`, `.claude/commands/akili-constitution.md`, `.claude/commands/akili-review.md`, `.claude/templates/reviewer.md` (name the security command in prose — to read at T9, no count) | 370ef5e | T9 misses a consumer; CI red (High if missed) | — |
| P-14 | `akili-panel` keeps a spec only for six named commands; other commands map to none | consumer | `test/akili-panel-flow-coverage.test.js:135-139` | 370ef5e | Panel would need a finops branch (Low) | — |
| P-15 | Price List calls work from `us-east-1` for a resource region of `us-east-1` | data-env | all pricing calls above used `--region us-east-1`, 2026-12-01 | 370ef5e | aws.cjs region rule (Low) | — |
| P-16 | Which on-demand usage type is the **geo** (cross-region `us.` prefix) price versus **in-region**: observed suffixes are `_Global` and none; whether "none" is geo, in-region, or both | data-env | UNVERIFIED — confirm at source before relying on it | — | DD-8 selector maps a `us.` model to the wrong SKU (≈10% error per token line) — **High** | T4 first step: `get-products` for one model listing all on-demand usage types + AWS Bedrock pricing page; record the mapping in `rules.cjs` and `coverage.md` |
| P-17 | The pilot CFN YAML is inside the DD-4 subset (no anchors/aliases, no multi-doc, block scalars only `\|`/`>`) | data-env | UNVERIFIED — confirm at source before relying on it | — | Pilot YAML `not read`; inventory falls back to synth + live (Low) | T11 pilot run |
| P-18 | `execFile('aws', …)` without a shell resolves the AWS CLI v2 on Windows (`aws.exe`) | data-env | UNVERIFIED — confirm at source before relying on it (runtime-bound, rule f) | — | Windows users get `missing` for an installed CLI (Low) | T3: Windows CI leg exercises resolution with a stub on PATH, or the check falls back to `where aws` |
| P-19 | Price List responses carry a publication date usable for `prices.json` | data-env | `PriceList[0]` keys of the saved RDS and Bedrock `get-products` responses → `product,serviceCode,terms,version,publicationDate` (`2026-11-27T00:38:42Z`, `2026-11-23T09:58:41Z`), 2026-12-01 | 370ef5e | `publicationDate` field dropped from FR-9 record (Low) | — |

P-19 citation note: the field was present in the saved responses; T4 re-reads it from its fixture.

## 12. Clarification for the gate

DD-7 reads FR-10's "no free tier" as **"free-tier offers outside the Price List are not modelled; tiers the Price List publishes, including $0 tiers, are applied as published."** If JC prefers to ignore $0 tiers too, the rule flips in one place (`money.cjs` tier application) and FR-10's sentence is amended.

## 13. Budget (Step 2.4)

| Measure | Estimate | Basis |
|---|---|---|
| Tasks | **11** | §14 outline |
| LOC | **≈ 3,600** — scripts ≈ 1,050; command ≈ 220; skill + references ≈ 400; tests + fixtures ≈ 1,650 (≈ 1.6× scripts; KZ-bugfix--init-ctrlc-abort-2 says budget per clause — 15 FRs, ~45 clauses); docs/catalogs/CHANGELOG ≈ 280 | |
| Review rounds | **22** (2 per task: rules text in T6–T9, scripts with many clauses in T1–T5) | Step 2.4 rules-document rule |

Depth check: Full matches (11 tasks, cross-cutting safety). PR strategy: **two PRs** — PR 1 scripts + tests (T1–T5), PR 2 command, skill, docs, catalogs, CHANGELOG, pilot (T6–T11).

## 14. Task outline (for Phase 3)

| T | Scope |
|---|---|
| T1 | `money`, `redact`, `write` + tests (FR-11, FR-12 write rules, NFR-2) |
| T2 | `discover`, `yaml`, `cfn`, `terraform`, `rules` (inventory side) + fixtures/tests (FR-7) |
| T3 | `aws` wrapper + allowlist, `preflight`, `live` drift + tests with injected runner (FR-2–FR-5, FR-8) |
| T4 | `prices` + rules price side, Bedrock selector (settles P-16) + tests (FR-9) |
| T5 | `estimate`, assumptions skeleton, `render`, tagging plan, golden outputs, `.gitattributes` (FR-10, FR-12, FR-13) |
| T6 | `SKILL.md` + references (settles P-12; coverage equality test) (FR-1, FR-14) |
| T7 | `.claude/commands/akili-finops.md` + text-contract tests (FR-1–FR-6, DD-1, DD-11, DD-14) |
| T8 | `.mcp.json.example`, `docs/commands/akili-finops.md`, `docs/skills/finops.md` (FR-14, FR-15) |
| T9 | Catalogs and counts per P-13/P-11 (FR-15) |
| T10 | CHANGELOG `[Unreleased]` (FR-15, KZ-002) |
| T11 | Pilot run, read-only, `--out` outside the pilot repo, HITL (settles P-17; defect-class substitute) |
