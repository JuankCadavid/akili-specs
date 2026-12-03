# Cost model

Every figure comes from `finops.cjs estimate`, computed from three inputs: the inventory, `prices.json` and `assumptions.json`. The model relays; it adds no number. The same text, in the script's wording, is written to `cost-model.md` in the output directory.

## Basis

- **List price.** Price tiers the Price List publishes are applied as published, a $0 tier included. Free-tier offers it does not publish, discounts, Savings Plans, credits and taxes are never included. Every estimate states this with the price date.
- **A month is 730 hours.**
- **Exact arithmetic.** Money and quantities are exact decimals (BigInt rationals), never floating point. The result is rounded half-up (ties away from zero) when written: JSON values to 10 decimals (quantities to 3); the Markdown re-rounds those JSON strings, monthly figures and line costs to cents and per-operation figures to 6 decimals.
- **Determinism.** The same three inputs give byte-identical files apart from the run date line.
- **Old prices.** A `prices.json` fetched more than 30 days before today triggers a warning showing both dates.

## Fixed and variable

| Class | Meaning | Examples |
|---|---|---|
| Fixed | Does not change with the declared operation volumes | RDS instance hours and allocated storage, NAT Gateway hours, interface endpoint hours per subnet, Secrets Manager secret-months, any `baseline` quantity declared in `assumptions.json` |
| Variable | Scales with the monthly volume of an operation | Lambda requests and GB-seconds, API requests, per-operation quantities of other drivers, Bedrock tokens |
| Not estimated | A price or an assumption is missing | Listed with the missing input named, never counted as zero |

## Formulas

| Driver | Quantity |
|---|---|
| Hours (RDS instance, NAT Gateway) | 730 hours |
| Interface endpoint hours | 730 hours × number of subnets (a count from the template, or from a parameter file and `environment`) |
| RDS storage | `AllocatedStorage` GB-months |
| Secrets Manager secret-months | 1 + number of `ReplicaRegions` |
| Lambda requests | invocations per operation × operation volume |
| Lambda GB-seconds | invocations × (average duration ms ÷ 1000) × (memory MB ÷ 1024), × operation volume |
| API requests | requests per operation × operation volume |
| Other drivers (S3, DynamoDB, SQS, Cognito, data processed, API calls) | `baseline` monthly quantity (fixed) plus `perOperation.other` quantity × operation volume (variable) |
| Bedrock tokens | tokens per operation ÷ 1,000,000 × operation volume, **input and output priced separately**, at the model's scope (`global` or `regional`) |

A driver with no declared quantity reads `not estimated (missing: <input>)`. A single combined token figure is rejected: `tokens must be split into input and output`. A Lambda with no declared invocations is never given a default volume.

**Tiers.** In one scenario the monthly quantity of one price is summed across every line first; the tiers are applied once to that total; each line and each operation receives the average rate (total cost ÷ total quantity).

## Per operation

An operation is a unit of work declared in `assumptions.json` (for example one request through an API). A scenario sets its monthly volume.

- **Variable cost per operation** = Σ over lines of (quantity per operation × average rate).
- **Fully-loaded cost per operation** = variable cost per operation + monthly fixed cost ÷ the **summed monthly volume of all declared operations in the scenario**. Equivalent: every operation carries a volume-proportional share of the fixed cost. With a summed volume of zero, or an operation without a volume, the value reads `n/a (no declared volume)`.
- Fixed cost is identical at 100 and at 10,000 operations per month; only the fixed share per operation changes.

## Out of scope in Phase 1

- **Prompt-cache tokens.** Cached reads and writes of Bedrock models are priced under their own usage types and are not estimated; only on-demand input and output tokens are.
- **CloudFront.** Requests and data transfer out: the Price List prices them by edge location, not Region, so there is no price source in Phase 1.
- **RDS Multi-AZ**, and RDS storage other than an explicit `gp2`.
- **Anything outside the coverage table** (`coverage.md`): `not estimated (not in coverage)`.
- Measured or billed cost: estimates fill list-price columns only (`focus-columns.md`).
