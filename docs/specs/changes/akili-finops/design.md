# Design: `/akili-finops` — Phase 1 (preflight, inventory, cost estimate)

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Depth | Full (compact) |
| Status | **Approved** 2026-12-01 by JC (Phase 2 gate), with the `--prices cached\|refresh` and `accounts.json` requirement amendments; judgment round 1 *fixed, not re-judged* |
| Date | 2026-12-01 |
| Requirements | `requirements.md` — **Approved** 2026-12-01 by JC |
| Base commit | `370ef5e` |
| Format source | `docs/specs/archive/2026-10-18-changes--akili-security/design.md` shape (no `general-setup/` in this repo) |
| Skills applied | `software-architect` (Decision Spine, compact), `cognitive-doc-design`; backend route: `none — project conventions` (Node built-ins, no stack row matches: `package.json` has no `dependencies`) |
| AWS checks | Read-only, free; every call passed the client profile explicitly; no output carries account numbers or physical IDs |
| Corrections | 2026-12-01 (T1 gate, JC): DD-26 comma rule amended — a comma never shields a 12-digit run (was: "not adjacent to … `,`", a leak path for JSON numbers). 2026-12-01 (Phase 3 baseline, factual): P-13 no longer lists `test/akili-panel-flow.test.js` literals — fixture-bound, executed green with `finops` in the catalog. 2026-12-02 (validation W-4, JC, factual): §2, §5 `prices.json`, DD-7 and P-20 no longer call the 10 identical `USE1-RegionalNatGateway-Hours` SKUs NAT SKUs; P-21 (T4) identified them as Transit Gateway / Cloud WAN |
| Judgment | `judgment.md` round 1 (target `f9f4fdd`); fixed: S-1…S-6, W-1…W-9, A-11, A-17, A-19, B-5, B-12 |

## 2. Executive Summary

The design turns the two safety requirements that a prompt can only *ask* for into properties of code: **the scripts make every AWS call and write every output file**. A hard-coded call allowlist (FR-4) and the redaction gate (FR-11) sit in the only code path that can reach AWS or the disk, so tests can falsify them; the command text forbids the agent from calling AWS or writing `docs/finops/` itself. Everything else is a pipeline of pure functions: **discover → parse → normalize → (live diff) → price → estimate → render → redact → write**, each fed by a rules table that is the single definition of coverage. Money is fixed-point BigInt. Two live findings shaped the design: the pilot's deployed stack matches a hand-written CloudFormation YAML rather than its CDK synth (so no source is ever assumed deployed), one Bedrock model's input-token price has **8** Price List SKUs, and the `AmazonEC2` `NAT Gateway` product family returns **10** identical `USE1-RegionalNatGateway-Hours` SKUs, which T4 identified as Transit Gateway / Cloud WAN, not NAT (P-21) (so price selection is an explicit, tested rule — dedupe, then exactly one — not "first result"). Prices are cached in `prices.json` and re-fetched only on request, so two runs over the same files give the same bytes.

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
| Scripts (`finops/scripts/`) | All parsing, AWS calls, arithmetic, rendering, redaction, writes; validation of every user value before it reaches an argv | Network other than the `aws` CLI child process; writes outside the output dir; print unredacted text to stdout |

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
assets/akili-flow.svg  assets/akili-flow-animated.svg  docs/flow.md   # DD-15
test/finops-*.test.js
test/fixtures/finops/…   # synthetic only (NFR-5)
```

No script file name contains `.test.` (the installer ships the skill tree; `node --test` must not discover scripts as tests).

**Skill file delta: +23** (`SKILL.md` 1 + `references/` 8 + `finops.cjs` 1 + `lib/` 13) → `SKILL_FILE_EXPECTED` gains `+ 23`. Command set 14 → 15, skill set 38 → 39, `core` binding 12 → 13, Codex doctor baseline `ok 60` → `ok 62` (P-13).

## 5. Data Model

All JSON files carry `schemaVersion: 1`, `generatedAt` (UTC date from the system clock, FR-2), and no physical IDs. Money and quantities are written as decimal strings with an explicit fraction (`"0.0450000000"`, `"1500.000"`), never as scaled integers (W-9).

| File | Shape (fields) | Written by | Overwritten on re-run |
|---|---|---|---|
| `inventory.json` | `sources[]` (sorted by path): `{path (repo-relative, `/` separators), kind (cdk-app \| cdk-synth \| cfn-json \| cfn-yaml \| sam \| serverless \| terraform-json), status (read \| not-read), reason? (e.g. `CDK app (no synthesized template)`, `too large (> 5 MB)`, `nesting too deep`, `unsupported YAML: <feature>`), stale?: {templateDate, newestSourceDate}, parameterCounts?: {<env \| default>: {<param>: count}}, resources[]}`; resource: `{logicalId, ResourceType, ruleKey, costClass, properties (allowlisted per rule), parameterDeps[], derived?}`; `live?: {stacks[]: {name, region, resources[]: {logicalId, ResourceType}}, drift[]: {source, inIacNotLive[], liveNotInIac[], typeMismatch[]}, closestSource}` | `inventory` | yes |
| `prices.json` | `prices[]`: `{priceKey, ruleKey, driver, ServiceName, SkuId (lowest of the deduped set), duplicateSkus (count of **every** SKU merged into this record, the kept one included: 10 for the 10 identical `USE1-RegionalNatGateway-Hours` SKUs (Transit Gateway / Cloud WAN, P-21), 1 for a single SKU — JC 2026-12-01), usageType, PricingUnit, tiers[] (sorted by `beginRange`): {beginRange, endRange, ListUnitPrice}, RegionId, filters, fetchedAt, publicationDate}`; `declared[]` mirrored from assumptions with `source: declared` | `estimate` with `--prices refresh`, or when absent (DD-21) | only on refresh |
| `assumptions.json` | `currency: USD`, `scenarios[]: {name, operations: {<opName>: monthlyVolume}}`, `environment?` (selects a `parameterCounts` key, DD-19), `operations[]: {name, perOperation: {lambda[]: {logicalId, invocations, durationMs}, apiRequests, bedrock[]: {modelId, priceListModel, scope (global \| regional), inputTokens, outputTokens}, other drivers}}`, `baseline: {<logicalId>: {driver: monthlyQuantity}}` (non-operation drivers, e.g. S3 GB-month), `declaredPrices[]`; every number `{value, source: declared \| measured, note?}` | `estimate` creates a skeleton when absent | **never** |
| `accounts.json` | `accounts[]` sorted by profile: `{label, profile, region, ownership (akili \| client), modes[]}`; no account number, ARN or user name (FR-3) | every run with a profile; merged by profile (DD-17) | **never** wholesale; a row's `ownership` changes only on an explicit `--ownership` |
| `estimates/<date>.json` | `pricesFetchedAt`, `pricesWarning?` (> 30 days), per scenario: `fixedMonthly`, `variableMonthly`, `totalMonthly`, `lines[]: {logicalId, ruleKey, driver, PricingQuantity, ListUnitPrice, ListCost, ChargeCategory: Usage, costClass, assumptionRef, priceRef}`, `operations[]: {name, variablePerOp, fullyLoadedPerOp}`, `notEstimated[]: {logicalId, missing}` | `estimate` | new file per date (same date → replaced) |
| Markdown | `README.md` (Accounts table rendered from `accounts.json`), `inventory.md`, `cost-model.md`, `estimates/<date>.md`, `tagging-plan.md` — rendered from the JSON above, no free text from the model | `render` | yes (except prior dated estimates) |

FOCUS: column names from FOCUS are used verbatim where they fit (`ServiceName`, `ResourceType`, `RegionId`, `SkuId`, `PricingUnit`, `PricingQuantity`, `ListUnitPrice`, `ListCost`, `ChargeCategory`, `Tags`); `BilledCost`/`EffectiveCost` never appear in Phase 1 output (FR-12). Exact column set against FOCUS 1.4: P-12.

## 6. API Design (CLI contract of `finops.cjs`)

| Subcommand | Inputs | Output (stdout JSON) | Exit |
|---|---|---|---|
| `preflight` | `--target`, `--profile?`, `--region?`, `--live?`, `--mode`, `--prices?` | checklist rows `{n, item, state: ok \| missing \| denied \| skipped, what, why, fix[]}`, `today`, `identity: {principalType, accountMasked}` | 0 (state is data); 3 on bad args |
| `inventory` | `--target`, `--out`, `--profile?`, `--live? stacks`, `--ownership?` | summary: sources, counts by costClass, drift summary, written files | 0; 2 on redaction refusal; 3 on bad args |
| `estimate` | as above + `--source?`, `--prices cached\|refresh` | summary per scenario, not-estimated count, price date + age warning, written files, skeleton-created flag | same |

The CLI never prompts; questions belong to the command. Every argument is validated before use (DD-22); a bad value exits 3 naming the flag, never echoing the value. **Stdout is redacted:** the final JSON passes `redact.scan`; a hit replaces the output with `{refused: "redaction", classes[]}` and exit 2 (DD-24). The `aws` binary is resolved once (DD-16); tests inject a runner (DD-1).

## 7. Backend Module Design

| Module | Responsibility | Req |
|---|---|---|
| `aws.cjs` | The only `child_process` user. `execFile` (no shell) of the **resolved absolute** `aws` path (DD-16) with `cwd` = `os.tmpdir()`, `maxBuffer` raised for `get-products`. Two closed classes: **(a) local probes** (no network, DD-20): `--version`; `configure list-profiles`; `configure get region --profile <p>`; **(b) network calls**: `sts get-caller-identity`; `pricing describe-services \| get-attribute-values \| get-products` (always `--region us-east-1`); `cloudformation describe-stacks \| list-stack-resources`, each with `--output json`. Anything else throws `refused: <service> <op>`. **Profile rule (W-1):** class (b) calls other than `sts` throw `refused: no profile` without an explicit validated `--profile`. **Child env (W-1):** copy of `process.env` minus `AWS_PROFILE`, `AWS_DEFAULT_PROFILE`, `AWS_REGION`, `AWS_DEFAULT_REGION`, every `AWS_ENDPOINT_URL*`; plus `AWS_PAGER=""`; credential env vars are dropped too when `--profile` is given (the profile is the only source). Error mapping returns codes only — `denied (<action>)` (action parsed as `<svc>:<Op>`), `expired-credentials`, `not-found`, `throttled`, `other` — never the raw stderr, which can embed the principal ARN (B-12). Strips `PhysicalResourceId`, ARNs and account fields from stdout at the boundary | FR-3, FR-4, FR-5 |
| `discover.cjs` | Walks the target with `lstat` (no symlink follow) in sorted byte order, `/`-joined paths; skips `node_modules`, `.git`, `.terraform`, `.aws-sam/cache`, `cdk.out/asset.*`; a candidate file > 5 MB is reported `not read (too large: > 5 MB)`, never skipped silently. Reads bytes, strips a UTF-8 BOM, normalizes CRLF → LF before parsing (W-7). Classifies by content (top-level `Resources` of `{Type: AWS::…}` objects; `Transform` SAM; Serverless packaged path; Terraform `format_version` + `planned_values`/`values`). **CDK app detector (A-11):** a `cdk.json` marks a CDK app dir; no `cdk.out/*.template.json` there → `not read: CDK app (no synthesized template)` with the user-run synth command; with templates, staleness compares the newest template mtime with the newest mtime of `*.ts *.js *.mjs *.py *.java *.cs *.go` under the app dir (same skip list, `cdk.out` excluded) | FR-6, FR-7 |
| `yaml.cjs` | Bounded CloudFormation-YAML reader (DD-4); returns a null-prototype tree or `{notRead: reason}`; text inside block scalars is never tag-parsed (P-17: the pilot's `\|` scalar holds JavaScript containing `!name`) | FR-7 |
| `cfn.cjs` / `terraform.cjs` | Source → resources; SAM types and implicit event APIs as derived rows; parameter dependencies with counts resolved from a sibling parameter file in one of the DD-19 shapes | FR-7 |
| `rules.cjs` | The single coverage table (DD-5) | FR-7, FR-9, FR-10 |
| `live.cjs` | Live listing + three-way drift + closest source by fewest differences | FR-8 |
| `prices.cjs` | Cache policy (DD-21) → rule filters as one JSON argv element → `get-products` (second `JSON.parse` per `PriceList` element) → dedupe → exactly-one selection (DD-7, DD-8) → tiers sorted by `beginRange`; age check (> 30 days before today → warning with both dates) | FR-9 |
| `money.cjs` | Fixed-point BigInt at 10⁻¹⁰ USD; tier application to an aggregated quantity (DD-7); half-up rounding only at render | FR-10, NFR-2 |
| `estimate.cjs` | Scenarios × operations; per-`priceKey` quantity aggregation before tiering, then average-rate attribution to lines and operations (DD-7); fixed/variable split; allocation (DD-10); not-estimated list; token split enforcement | FR-10 |
| `render.cjs` | Markdown/JSON from data, FOCUS column names, list-price header with price date; Accounts table from `accounts.json`; tag values per DD-25 | FR-3, FR-12, FR-13 |
| `redact.cjs` | Pattern classes of FR-11 with boundaries and lengths (DD-26); `scan(text) → classes[]` (used on every file and on stdout); `scrub(value)` for normalization | FR-11 |
| `write.cjs` | The only `fs.write*` user: resolves `--out` (default `<target>/docs/finops`) once with `realpath`, refuses paths escaping it, refuses any existing **symlink** component below that root (`lstat` per component, A-17), writes to a `wx` temp file in the same dir then `rename`; runs `redact.scan` on the final bytes, refuses and reports class names on a hit; never overwrites `assumptions.json`; merges `accounts.json` by profile (DD-17) | FR-11, FR-12 |

## 8. Frontend / UX Component Architecture

No UI. User-facing surface = chat output of the command:

1. Preflight checklist table (always first; date line before it).
2. Questions, at most these, each only when needed: profile confirmation (FR-3 — **wording rule, JC 2026-12-01 at the T3 gate:** without `--profile`, the identity shown comes from `sts get-caller-identity` run with `AWS_PROFILE`/`AWS_DEFAULT_PROFILE` stripped (§7 `aws.cjs`, W-1), so the command never asks the user to confirm "their shell identity"; it names it as the identity the default credential chain resolves without `AWS_PROFILE` and asks for confirmation or a profile name), which source to estimate (DD-9), ownership `akili | client` (first run per profile), "assumptions skeleton created — fill it and re-run, or estimate with what is declared?".
3. Result summary: counts, totals per scenario with the list-price caveat, not-estimated count, file list, skipped items with fixes.

## 9. Shared Contracts / Package Extensions

| Surface | Change |
|---|---|
| `.mcp.json.example` | Add `aws-pricing` and `billing-cost-management` entries (uvx-launched, `AWS_PROFILE` env placeholder); extend the top-level `//` note to name `/akili-finops` and the warnings (FR-14) |
| Catalogs & counts | Full site list in P-13; 14 → 15 commands, 38 → 39 skills, `core` 12 → 13, `SKILL_FILE_EXPECTED` + 23, Codex doctor `ok 60` → `ok 62` |
| `AGENTS.md` | One *Skill Usage* bullet: use `finops` for cloud inventory and cost estimates; `/akili-finops` loads it |
| `assets/akili-flow.svg`, `assets/akili-flow-animated.svg`, `docs/flow.md` | `/akili-finops` drawn as an Anytime command; animated figure regenerated by `scripts/animate-flow.js`; figure `<desc>` and `docs/flow.md` alt text name it (DD-15) |

## 10. Design Decisions

| DD | Decision | Why / rejected alternative | Req |
|---|---|---|---|
| DD-1 | **Scripts own every AWS call and every output write.** The agent never runs `aws` for FinOps and never writes under the output dir; it runs `finops.cjs` and relays. `aws.cjs` takes an injectable runner for tests | Makes FR-4 and FR-11 falsifiable in `node:test` instead of presence-only text checks. Rejected: agent-run CLI calls with a prompt allowlist (unfalsifiable; host MCPs such as `call_aws` could write) | FR-4, FR-11 |
| DD-2 | One CommonJS entry `finops.cjs` + `lib/*.cjs`, Node built-ins only, Node ≥ 18 | NFR-1; precedent `pr-review/post-review.cjs`, `security-audit/*.cjs` ship as skill-tree scripts | FR-1, NFR-1 |
| DD-3 | Discovery by content, never by filename alone; all sources reported separately; none assumed deployed | P-8: deployed ≠ synth in the pilot | FR-7 |
| DD-4 | YAML reader subset: block mappings/sequences, simple flow collections, plain/quoted scalars, `\|`/`>` block scalars, comments, and short-form tags `!Ref !GetAtt !Sub !Join !Select !Split !If !Equals !Not !And !Or !Condition !FindInMap !ImportValue !Base64 !Cidr !GetAZs`. Anchors/aliases, multi-document streams, complex keys, unknown tags → `not read` | Fail closed (FR-7 "no partial list"); a general YAML parser is out of budget and would be a dependency | FR-7 |
| DD-5 | `rules.cjs` is the one coverage definition: per CFN/SAM/TF type → `ruleKey`, `costClass`, property allowlist, drivers, Price List service code + filters + usage-type selector. `references/coverage.md` lists the same keys; a test asserts equality both ways. Unknown types → `costClass: unknown`, `not estimated (not in coverage)` | One owner per fact (KZ-changes--archify-diagrams-2: a hand-written list drifts) | FR-7, FR-9 |
| DD-6 | Money: BigInt at 10⁻¹⁰ USD (Price List publishes 10 decimals, P-5); 730 hours/month; display rounding half-up: monthly to cents, per-operation to 6 decimals | NFR-2 determinism; floats accumulate error | FR-10 |
| DD-7 | Price selection: rule filters + usage-type selector, then **dedupe** SKUs whose `(usageType, unit, sorted tiers)` are identical (FR-9 "distinct priced SKU"; record the lowest `SkuId` + `duplicateSkus` = the count of every merged SKU, kept one included — JC 2026-12-01), then **exactly one** must remain, else `ambiguous price: n matches` / `no price match`. Per-type service code, filters and selector come from the P-20/P-21 table in `rules.cjs`. **Tiers (W-3):** tiers sorted by `beginRange`; within a scenario the monthly quantity of one `priceKey` is summed across all lines first, tiers applied once to that total, and each line (and each operation) gets total × its quantity ÷ total quantity (average rate). Tiers are applied exactly as published — a $0 tier the Price List publishes is list price; free-tier offers it does not publish are never included (JC 2026-12-01, FR-10) | P-5 (2 RDS SKUs at one filter set), P-6 (8 Bedrock SKUs), P-20 (10 identical `USE1-RegionalNatGateway-Hours` SKUs; Transit Gateway / Cloud WAN per P-21, not NAT) | FR-9, FR-10 |
| DD-8 | Bedrock (W-6): two price **scopes**, `global` and `regional`. `assumptions.json` names `priceListModel` (Price List `model` value) and `scope`; when only `modelId` is given, scope derives from its prefix: `global.` → global; `us.`/`eu.`/`apac.` (geographic cross-region) or no prefix → regional, because geographic inference is billed at the source Region's rate (P-16); any other prefix (`jp.`, `au.`, `ca.`, `in.`, …) → the command asks, else `not estimated (unknown inference prefix)`; the run states the derivation. Filters: `AmazonBedrockFoundationModels`, `regionCode`, `model`, `feature = On-demand Inference`, `inferenceType ∈ {Input tokens, Output tokens}`; then a selector per **naming family**: `…InputTokenCount_Global-Units` / `…InputTokenCount-Units` (and `Output…`) or `…input_tokens_global_standard-Units` / `…input_tokens_standard-Units` (and `output_…`); a usage type matching neither family → `not estimated (unrecognized usage type)`. Prompt-cache tokens are **out of Phase 1** (stated in `cost-model.md`; cached reads/writes are priced differently, P-16). Model absent → `declaredPrices` or `not estimated` | P-6/P-7/P-16 | FR-9, FR-10 |
| DD-9 | Estimate source: `--source`, else the only readable source, else `closestSource` from `--live`, else the command asks. Sources are never merged | DD-3 | FR-7, FR-10 |
| DD-10 | Fully-loaded per operation = variable per operation + scenario fixed monthly ÷ **the summed monthly volume of all declared operations in the scenario** (FR-10 as amended, JC 2026-12-01 — equivalently, each operation carries a volume-proportional share of fixed cost). Summed volume 0 → fully-loaded `n/a (no declared volume)`. Stated in `cost-model.md` and in every estimate header | One documented convention; alternatives (by Lambda time, by tokens) need measured data (Phase 3) | FR-10 |
| DD-11 | All Markdown is rendered from JSON by scripts; the model writes no file under the output dir and adds no figure to chat that is not in script output | FR-10 "no figure not copied from script output" becomes structural | FR-10, FR-12 |
| DD-12 | Live read uses only `describe-stacks` and `list-stack-resources`; `get-template` is not used (narrower than FR-4 permits); physical IDs dropped in `aws.cjs`. Stack names are exact (no name filter: a substring filter on the pilot matched two stacks) | Logical ID + type is all drift needs | FR-4, FR-8, FR-11 |
| DD-13 | Staleness by file modification time, no git in the target | Running git in a target is a code-execution vector (`core.fsmonitor`), the `/akili-security` rule | FR-6, FR-7 |
| DD-14 | Preflight checks 1–7 in the script; check 8 (MCP servers) by the agent from its own tool list, rendered in the same table | A script cannot see host MCP config portably | FR-2 |
| DD-15 | **Reversed by judgment S-5.** `/akili-finops` is drawn in `assets/akili-flow.svg` as an Anytime command (text element whose whole text is `/akili-finops`); `assets/akili-flow-animated.svg` is regenerated with `scripts/animate-flow.js`, never hand-edited (both stay `-text` in `.gitattributes`); the SVG `<desc>` and the `docs/flow.md` alt text name it and stay equal; the figure contract tests are re-run | `test/flow-figure.test.js:45-54` requires every `.claude/commands/akili-*.md` to be drawn (P-22); without it CI is red | FR-15 |
| DD-16 | **`aws` resolution (S-3):** never by bare name. `AKILI_AWS_BIN` (absolute path; test seam) wins; else walk `PATH` in order, skipping empty, relative and `.` entries and any entry inside the target; on Windows try only the `.exe` suffix (a `.cmd`/`.bat` cannot run under `execFile` without a shell, A-15); first regular file wins. Not found → check 2 `missing`. Spawned with `cwd` = `os.tmpdir()`. End-to-end tests set `AKILI_AWS_BIN` to `process.execPath` and pass a stub script as the first argv element, which the runner does only when the binary **is** the running Node. Native Windows: no `O_NOFOLLOW` dependency; symlinks refused via `lstat` | Bare-name `execFile` on Windows searches the cwd first, so run from the target a planted `aws.exe` executes target code (FR-6) | FR-6, NFR-1 |
| DD-17 | Accounts live in `accounts.json` (W-2), keyed by profile, merged by `write.cjs` (new profile → new row; existing row keeps its `ownership` unless `--ownership` is passed; `modes[]` gains the run mode); never overwritten wholesale; `README.md` renders the table from it. The command asks ownership only when the profile has no row | Parsing Markdown back is fragile and the README is overwritten on every run | FR-3, FR-12 |
| DD-18 | Terraform: read `planned_values` (plan) or `values` (state) root + `child_modules` recursively; TF type → `ruleKey` only for covered types | FR-7, Q2 | FR-7 |
| DD-19 | Parameter-driven multipliers (W-5), e.g. an interface-endpoint subnet list. A JSON parameter file in the template's directory is used when it names the parameter, in one of three shapes: CFN CLI `[{ParameterKey, ParameterValue}]`; flat `{<name>: value}` or `{Parameters: {…}}`; **env-keyed** `{<env>: {<name>: value}}` (every top-level value an object — the pilot's shape). A value counts as an array length or a comma-split string length (empty items dropped); only the count is kept (`parameterCounts`), per env when env-keyed. Estimate uses `assumptions.environment`; env-keyed counts with no `environment` → `not estimated (choose environment: <envs>)`. Other shapes → `unresolved parameter: <name>` | P-9 | FR-7, FR-11 |
| DD-20 | **Local probes (S-2):** `aws --version`, `aws configure list-profiles`, `aws configure get region --profile <p>` form a second fixed-argv class in `aws.cjs`; they read local files only and are tested like the network allowlist (unknown argv → refused). Preflight checks 2–3 and region default use them | FR-2 checks 2–3 are commands too; one child-process owner keeps FR-4 falsifiable | FR-2, FR-3, FR-4 |
| DD-21 | **Price cache (S-4):** `--prices cached\|refresh`. Default: `cached` when `prices.json` exists, `refresh` when absent. `cached` makes no pricing call; a needed `priceKey` missing from the cache → `not estimated (no cached price — re-run with --prices refresh)`. `refresh` fetches all needed keys and replaces `prices.json`. Every estimate prints the price fetch date; > 30 days before today → warning with both dates (FR-9). Pricing denied or CLI missing with a cache present → cached prices used and the run says so. Golden tests run in `cached` mode | FR-9 "Old prices" and FR-10 "Determinism" are unreachable if every run re-fetches | FR-9, FR-10, NFR-2 |
| DD-22 | **Argument validation (B-5):** profile `^[A-Za-z0-9_+=,.@-]{1,128}$`, region `^[a-z]{2}(-[a-z]+)+-[0-9]$`, stack name `^[A-Za-z][A-Za-z0-9-]{0,127}$`; no value may start with `-` or with a CLI paramfile prefix (`file://`, `fileb://`, `http://`, `https://`). Price List filters (which carry model names from `assumptions.json`) go as **one JSON argv element** starting with `[`. Failure exits 3 naming the flag | A leading `--` turns a user value into a CLI option; a paramfile prefix makes the CLI read a local file or URL | FR-4, FR-6 |
| DD-23 | **Output symlinks (A-17):** see `write.cjs`; a symlink component below the `--out` root refuses that write with `refused: symlink in output path` | A planted link in `docs/finops/` would redirect a write outside the output dir | FR-12 |
| DD-24 | **Stdout and error text are redacted (B-12):** `finops.cjs` scans its final stdout with `redact.scan`; AWS errors cross `aws.cjs` as codes only (§7 `aws.cjs` row) | AccessDenied text embeds the principal ARN; the command relays stdout into chat and transcripts | FR-11 |
| DD-25 | **Proposed tag values (A-19), documentation only:** `akili:project` = target root `package.json` `name` (scope dropped), else the target directory name, lowercased kebab; `akili:env` = a whole hyphen-separated token of the live stack name (or the parameter-file env key) in `{dev, test, qa, staging, prod, production}`, else `<set by owner>`; `akili:module` = the live stack name, else the source file's base name without extension. Every value passes `redact.scan` and is marked `proposed`. Declared volumes and prices enter only by the user editing `assumptions.json` (the skeleton says so) | FR-13 asks for proposed values; a fixed rule keeps them deterministic | FR-13 |
| DD-26 | **Redaction boundaries (W-9):** account id = 12 digits not adjacent to a digit or `_`, not followed by `.` + digit and not preceded by digit + `.` (so `…012.` ending a sentence still matches, `"<12 digits>.000"` does not); **a comma never shields a run** (amended 2026-12-01, JC, T1 gate: a comma is only a separator with a digit on both sides, and a digit-grouped number holds at most 3 digits per group, so a 12-digit run beside `,` is always an account candidate — `"AccountId": <12 digits>,` and a compact JSON array `[<12 digits>,<12 digits>]` both match; `scan` and `scrub` share one pattern); access key = `(AKIA\|ASIA)[A-Z0-9]{16}` with word boundaries; physical IDs = `(vpc\|subnet\|sg\|vpce\|i\|eni)-` + 8 or 17 lowercase hex, and `db-` + 26 uppercase alphanumerics, each not preceded by `[A-Za-z0-9-]` and not followed by `[A-Za-z0-9]`; ARN = `arn:` + partition + `:`; email = RFC-ish `local@domain.tld`. Because numbers render as decimal strings with a fraction (§5), a 12-digit quantity never trips the account class; a bare 12-digit run still refuses the write (fail closed). False-positive fixtures (`db-cafe`, `i-love`, a 13-digit total) are part of T1 | Loose classes block legitimate writes; tight classes miss nothing the FR lists | FR-11 |
| DD-27 | **Input hygiene (W-7):** parsed objects use null-prototype maps; keys such as `__proto__`, `constructor` and `prototype` stay plain data in those maps and are never merged into ordinary objects; nesting depth > 64 → `not read (nesting too deep)` | Target content is untrusted data | FR-6, FR-7 |

**Reversion challenge (Step 2.3):** not triggered — every DD adds; none removes, disables or inverts shipped behavior (DD-15 reverses a decision of this draft, not shipped behavior).

**NFR scenarios (software-architect, compact):**

| Quality | Scenario | Tactic |
|---|---|---|
| Safety | A host MCP offers a write call during a run | DD-1: agent never calls AWS for FinOps; script allowlist throws |
| Safety | A target ships `aws.exe` or a `docs/finops` symlink | DD-16 absolute resolution, neutral cwd; DD-23 symlink refusal |
| Confidentiality | A template embeds an account ID; output to a public repo | Property allowlist (DD-5) + `scrub` at normalize + `scan` at write (FR-11) |
| Correctness | Same inputs twice | Pure functions, BigInt, sorted keys and walk, cached prices (DD-21), one timestamp line |
| Portability | Six hosts, three OSes, Node 18/22 | Built-ins only, `execFile` without shell, LF output |

## 11. Premise Ledger

**Count:** 19 verified, 4 `UNVERIFIED` (all Low: P-12, P-18, P-21, P-23). Round 1 changes: P-13 re-run as a pattern sweep (S-1); P-16, P-17 settled at source; P-18 restated for DD-16; P-20…P-23 added.
**Blast-radius triggers:** `consumer` fired (adds a member to the command set and the skill set; P-13, P-14, P-22). `live-path`: none apply — no existing user action reaches changed code; all runtime code is new. `shared-state`: none apply — no existing state, base class or lifecycle hook is changed.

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
| P-9 | The pilot CFN YAML uses short-form intrinsics (`!Sub`, `!Ref`), `\|` block scalars are plausible (CloudFront function code), and takes endpoint subnets as a list parameter whose values sit in a parameter file holding physical IDs | data-env | pilot `infra/cfn/*.template.yaml` lines with `ServiceName: !Sub …`, `SubnetIds: !Ref EndpointSubnetIds`; parameter file head shows a `VpcId` value, read 2026-12-01. Block scalar presence: settled by P-17 | 370ef5e | DD-4 subset / DD-19 (Low) | — |
| P-10 | The pilot logs summed tokens | data-env | pilot `packages/api/src/infrastructure/bedrock/bedrock.service.ts:93-95` | 370ef5e | Assumptions could be `measured` (Low) | — |
| P-11 | Commands install as skills on Codex/Cursor/Grok and the doctor baseline lists each command and skill by name with an `ok` total | location | `test/fixtures/doctor-codex-baseline.txt:20-21` (`OK akili-security.md`, `OK akili-seo.md`), `:53` (`OK security-audit`), `:89` (`ok 60`) | 370ef5e | T9 fixture edit shape (Low) | — |
| P-12 | The FOCUS column names used (§5) exist in FOCUS 1.4 with these spellings and meanings (`ListUnitPrice`, `ListCost`, `PricingUnit`, `PricingQuantity`, `SkuId`, `RegionId`, `ServiceName`, `ResourceType`, `ChargeCategory`, `Tags`) | other | UNVERIFIED — confirm at source before relying on it | — | Column renames in render + references (Low) | T6 first step: read the FOCUS 1.4 column list at focus.finops.org |
| P-13 | Consumers of the command and skill sets — **full site list** (S-1) | consumer | Pattern sweep `git grep -nE '\b(14\|38\|39\|12\|60\|fourteen)\b' -- test/ docs/cli.md docs/README.md docs/overview.md docs/flow.md docs/skills/ docs/commands/README.md README.md CONTRIBUTING.md AGENTS.md`, filtered to command/skill/core/ok/COUNT lines, plus `git grep -nE 'command skills\|packaged skills'` over README/docs, as run 2026-12-01 → **literals to move:** `docs/cli.md:247` ("14 command skills"), `:326`, `:327`, `:338`, `:339`, `:360`, `:377`; `test/akili-marketing-docs.test.js:114-119` (totals + stale-total regex); `test/akili-panel-cli-coverage.test.js:192` (`COMMAND_COUNT + 38`), `:508`, `:518`, `:520` (`38 skills \| 2 plugins`), `:537` (`39 skills \| 1 plugin` → 40), `:543`, `:547`, `:555` (`COMMAND_COUNT + 38 + …`); `test/install-akili-panel.test.js:111`, `:114`, `:123`, `:146`, `:398`, `:399`, `:427`, `:433`, `:435`; `test/install-cursor.test.js:260` (`SKILL_FILE_EXPECTED` `+ 23` and its message), `:267` (`COMMAND_COUNT, 14`), comments `:234`, `:239`, `:245`, `:358`, `:405`; `test/diagram-design.test.js:418` (`38 packaged skills`); `test/fixtures/doctor-codex-baseline.txt` (`OK akili-finops.md`, `OK finops` lines; `:89` `ok 60` → `ok 62` = 15 + 39 + 8 resources). **Not to move (correction 2026-12-01, Phase 3 baseline):** `test/akili-panel-flow.test.js` `Skills (38)` / `core (12)` read the test's own `SKILL_NAMES` fixture (`:1436-1438`), not `SKILL_CATALOG` — with `finops` added to the live catalog the file stays 237/237 green. **Derived, no literal:** `test/docs-overview.test.js:214,268` (every command has an overview + README row), `:290-312` (every `<N> commands\|skills\|command skills` claim equals the derived total). **Member-name sites** (`git grep -l 'akili-security'` / `'security-audit'`, same exclusions): `README.md`, `docs/README.md`, `docs/overview.md:173` (Anytime list), `docs/commands/README.md`, `docs/flow.md`, `docs/skills/README.md`, `docs/skills/governance.md` (core list, inventory), `AGENTS.md`, `.claude/skills/akili-panel/hooks/flow.mjs:633` `SKILL_CATALOG` (pinned both ways by `test/akili-panel-catalog.test.js`), `test/growth-track.test.js:88` (Anytime line regex), figure P-22; prose-only reads at T9: `.claude/skills/software-architect/references/stack-detection.md`, `.claude/commands/akili-constitution.md`, `.claude/commands/akili-review.md`, `.claude/templates/reviewer.md`. Counts as run: `ls .claude/skills \| wc -l` → 39 (38 skills + `akili-panel` plugin); `git grep -n 'binding: core' -- .claude/skills \| wc -l` → 12 | f9f4fdd | T9 misses a consumer; CI red (High if missed) | — |
| P-14 | `akili-panel` keeps a spec only for six named commands; other commands map to none | consumer | `test/akili-panel-flow-coverage.test.js:135-139` | 370ef5e | Panel would need a finops branch (Low) | — |
| P-15 | Price List calls work from `us-east-1` for a resource region of `us-east-1` | data-env | all pricing calls above used `--region us-east-1`, 2026-12-01 | 370ef5e | aws.cjs region rule (Low) | — |
| P-16 | Bedrock on-demand has two price scopes per model, `_Global`/`global_standard` and unsuffixed/`standard` (regional), in two naming families; geographic cross-region inference (`us.`, `eu.`, `apac.`) is billed at the source Region's rate, so it takes the regional SKU; prompt-cache tokens have their own usage types | data-env | `aws pricing get-products --service-code AmazonBedrockFoundationModels --filters regionCode=us-east-1, model=<m>` (client profile) for `Claude Sonnet 4.6`, `Claude Haiku 4.5` → `USE1-MP:USE1_InputTokenCount_Global-Units` 3.00 / `…InputTokenCount-Units` 3.30 (Sonnet 4.6); `Claude Sonnet 5.5` → `USE1-MP:USE1_input_tokens_global_standard-Units` 2.00 / `…input_tokens_standard-Units` 2.20; cache read/write usage types present for all three, 2026-12-01. Bedrock User Guide, *cross-Region inference* → "There's no additional routing cost … The price is calculated based on the Region from which you call an inference profile" (docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html, read 2026-12-01) | f9f4fdd | DD-8 maps a prefix to the wrong SKU (≈10% per token line) (Low, now settled) | — |
| P-17 | The pilot CFN YAML is inside the DD-4 subset | data-env | read-only greps of the pilot template, 2026-12-01: document separators 0, anchors/aliases 0, CR 0; tags `!GetAtt` 23, `!Ref` 45, `!Sub` 31; one `\|` block scalar, whose body holds the only other `!` token (JavaScript `!name`, line 546 inside the scalar from line 537) | f9f4fdd | Pilot YAML `not read` (Low) | — |
| P-18 | The DD-16 PATH walk with the `.exe` suffix finds AWS CLI v2 on Windows | data-env | UNVERIFIED — confirm at source before relying on it (runtime-bound, rule f) | — | Windows users get `missing` for an installed CLI (Low) | T3: resolver unit tests with a temp dir holding `aws.exe` on every OS, plus the Windows CI leg |
| P-19 | Price List responses carry a publication date usable for `prices.json` | data-env | `PriceList[0]` keys of the saved RDS and Bedrock `get-products` responses → `product,serviceCode,terms,version,publicationDate` (`2026-11-27T00:38:42Z`, `2026-11-23T09:58:41Z`), 2026-12-01 | 370ef5e | `publicationDate` field dropped from FR-9 record (Low) | — |

| P-20 | Price List quirks the selector table must absorb: NAT Gateway is priced under `AmazonEC2` (`productFamily: NAT Gateway`) and its hours return **10** SKUs with identical usage type `USE1-RegionalNatGateway-Hours` at 0.045, beside `RegionalNatGateway-Hours` and `NatGateway-Hours` ×1 each; SQS is priced under service code `AWSQueueService`. **Correction (2026-12-02, validation W-4):** the SKU counts hold, but P-21 (T4) found the 10 `USE1-RegionalNatGateway-Hours` SKUs carry Transit Gateway / Cloud WAN operations; NAT Gateway hours are operation `NatGateway` (`NatGateway-Hours`) | location | `aws pricing get-products --service-code AmazonEC2 --filters regionCode=us-east-1, productFamily="NAT Gateway"` → 26 SKUs (architect re-run during judgment, 2026-12-01); `aws pricing describe-services --service-code AWSQueueService --query 'Services[0].ServiceCode'` → `AWSQueueService`, 2026-12-01 | f9f4fdd | DD-7 reports NAT ambiguous; SQS never priced (High) | — |
| P-21 | The per-type table in `rules.cjs` (service code, filters, usage-type selector for each FR-9 coverage type: which NAT usage type is the standard gateway, API Gateway HTTP vs REST, S3, CloudFront, Cognito, Secrets Manager, DynamoDB, SQS, interface endpoint, RDS storage) leaves exactly one distinct SKU per driver | data-env | **Verified 2026-12-01 (T4):** 17 JC-approved `aws pricing get-products … --profile <profile> --region us-east-1` calls (log: `execution.md` *T4 first step — AWS call log*). Every priced driver resolves to exactly one distinct SKU; the selectors are recorded per driver in `rules.cjs` (`// P-21 verified 2026-12-01 … call <n>`). Corrections to the pre-call reading: NAT = operation `NatGateway` (`NatGateway-Hours`/`-Bytes`; the 10 identical `USE1-RegionalNatGateway-Hours` SKUs are Transit Gateway / Cloud WAN), API Gateway HTTP `USE1-ApiGatewayHttpRequest`, SQS `Requests-RBP`/`Requests-FIFO-RBP`, Cognito per `UserPoolTier`, Lambda arm64 types. **Not reachable → `not estimated` in Phase 1 (JC decision B):** CloudFront (priced by edge location, not `regionCode`), RDS Multi-AZ and non-gp2 storage | 99827ac | A type is `ambiguous`/`no price match` → `not estimated` (Low: fails visibly) | Settled in T4; `coverage.md` is written in T6 from `rules.cjs` (no separate T4 draft) |
| P-22 | The flow figure test requires every command to be drawn | consumer | `test/flow-figure.test.js:45-54`: every `.claude/commands/akili-*.md` → `/<name>` must be the whole text of an SVG text element; `.gitattributes:19-20` keeps both figures `-text`; `scripts/animate-flow.js` exists; `assets/akili-flow.svg:927` `<desc>` lists the Anytime commands, read 2026-12-01 | f9f4fdd | CI red on the figure test (High) | — |
| P-23 | An AWS CLI parameter value starting with `file://`, `fileb://` or `http(s)://` is loaded from that location | other | UNVERIFIED — confirm at source before relying on it (AWS CLI *paramfile* behaviour, from knowledge) | — | DD-22 refuses a harmless prefix (Low: validation is stricter, never looser) | T3 first step: read the AWS CLI v2 user guide page on loading parameters from a file |

P-19 citation note: the field was present in the saved responses; T4 re-reads it from its fixture.

## 12. Gate decisions recorded

**Settled 2026-12-01 (JC):** tiers the Price List publishes, $0 tiers included, are applied as published; free-tier offers the Price List does not publish are never included. FR-10 amended accordingly; DD-7 implements it.

**Settled 2026-12-01 (JC, judgment W-4):** fully-loaded cost per operation = variable per operation + fixed ÷ the summed monthly volume of all operations. FR-10 amended; DD-10 implements it.

**Judgment-day round 1 — Fix only (JC 2026-12-01):** S-1…S-6, W-1…W-9, A-11, A-17, A-19, B-5, B-12 applied; not re-judged. Consequential requirement amendments: FR-1 gains `--prices cached|refresh` (S-4), FR-12 gains `accounts.json` (W-2). Single-judge items not applied stay info in `judgment.md`.

## 13. Budget (Step 2.4)

| Measure | Estimate | Basis |
|---|---|---|
| Tasks | **12** | §14 outline (figure work split out of T9, W-8/S-5) |
| LOC | **≈ 5,500** — scripts ≈ 1,500 (round 1 added resolver, probes, cache, validation, dedupe/aggregation, parameter shapes, symlink and stdout gates); command ≈ 250; skill + references ≈ 450; tests + fixtures ≈ 3,000 (≈ 2× scripts; KZ-bugfix--init-ctrlc-abort-2 budgets per clause — 15 FRs and 27 DDs); docs/catalogs/figure/CHANGELOG ≈ 300 | W-8 |
| Review rounds | **24** (2 per task) | Step 2.4 rules-document rule |

Depth check: Full matches (12 tasks, cross-cutting safety). PR strategy: **two PRs** — PR 1 scripts + tests (T1–T5), PR 2 command, skill, docs, catalogs, figure, CHANGELOG, pilot (T6–T12).

## 14. Task outline (for Phase 3)

| T | Scope |
|---|---|
| T1 | `money`, `redact` (DD-26 boundaries + false-positive fixtures), `write` (symlink refusal, `accounts.json` merge) + tests (FR-11, FR-12 write rules, NFR-2) |
| T2 | `discover` (sorted walk, BOM/CRLF, > 5 MB `not read`, CDK app detector), `yaml`, `cfn` (DD-19 parameter shapes), `terraform`, `rules` (inventory side) + fixtures/tests (FR-6, FR-7) |
| T3 | `aws` wrapper: resolver (DD-16, settles P-18), local probes (DD-20), allowlist, profile rule + env scrub, error codes; argument validation (DD-22, settles P-23); `preflight`; `live` drift; stdout redaction (DD-24) + tests with injected runner (FR-2–FR-5, FR-8) |
| T4 | `prices` + rules price side: per-type table (settles P-21), dedupe, Bedrock scopes and naming families, cache policy and age warning (DD-21) + tests (FR-9) |
| T5 | `estimate` (aggregation before tiers, DD-10 allocation, `n/a` on zero volume), assumptions skeleton, `render`, tagging plan (DD-25), golden outputs in cached mode, `.gitattributes` (FR-10, FR-12, FR-13) |
| T6 | `SKILL.md` + references (settles P-12; coverage equality test) (FR-1, FR-14) |
| T7 | `.claude/commands/akili-finops.md` + text-contract tests (FR-1–FR-6, DD-1, DD-11, DD-14) |
| T8 | `.mcp.json.example`, `docs/commands/akili-finops.md`, `docs/skills/finops.md` (FR-14, FR-15) |
| T9 | Catalogs and counts: every P-13 site, then the pattern sweep re-run to zero stale hits (FR-15) |
| T10 | Flow figure: `assets/akili-flow.svg` node, regenerated animated SVG, `<desc>` = `docs/flow.md` alt text, figure tests (DD-15, P-22) |
| T11 | CHANGELOG `[Unreleased]` (FR-15, KZ-002) |
| T12 | Pilot run, read-only, `--out` outside the pilot repo, HITL (defect-class substitute) |
