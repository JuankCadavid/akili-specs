# Cost model

Every figure comes from `scripts/finops.cjs`; nothing here is written by the model.

## Basis

- List price: tiers the Price List publishes are applied as published, a $0 tier included; free-tier offers it does not publish, discounts, Savings Plans, credits and taxes are never included.
- Prices come from the AWS Price List (`prices.json`); the price date is in every estimate header. Older than 30 days: the header warns.
- Money is exact decimal arithmetic; it is rounded once, half-up, when shown: monthly to cents, per operation to 6 decimals.
- A month is 730 hours.

## Cost classes

- Fixed: does not change with volume (instance hours, provisioned storage, NAT gateway hours, endpoint hours, declared baseline quantities).
- Variable: scales with the declared monthly volume of an operation (Lambda requests and GB-seconds, API requests, tokens).
- A resource, driver or input without a price or an assumption is listed `not estimated` with the missing input named. It is never counted as zero.

## Formulas

- Lambda requests = invocations per operation x operation volume. Lambda GB-seconds = invocations x average duration (ms) / 1000 x memory (MB) / 1024.
- Bedrock input and output tokens are priced separately, per 1M tokens, at the model's scope (global or regional). Prompt-cache tokens are out of Phase 1.
- Tiers: the monthly quantity of one price is summed across every line first, the tiers are applied once to that total, and each line and operation receives the average rate.
- Variable cost per operation = sum over lines of (quantity per operation x average rate).
- Fully-loaded cost per operation = variable cost per operation + monthly fixed cost / the summed monthly volume of all declared operations in the scenario (n/a when that sum is zero).

## Not estimated in Phase 1

- CloudFront (priced by edge location, not Region).
- RDS Multi-AZ, and RDS storage other than an explicit gp2.
- Any resource type outside the coverage table.
