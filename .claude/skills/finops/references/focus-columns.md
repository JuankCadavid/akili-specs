# FOCUS columns

Tables and JSON use [FOCUS](https://focus.finops.org) (FinOps Open Cost and Usage Specification) column names verbatim wherever a FOCUS column fits, so the files load next to billing data in a later phase. Spellings below were checked against the FOCUS 1.4 column definitions (Cost and Usage dataset, column IDs; `https://focus.finops.org/focus-specification/v1-4/` and the `v1.4` tag of `FinOps-Open-Cost-and-Usage-Spec/FOCUS_Spec`), read 2026-12-02. Re-check against the current FOCUS version when upgrading.

## Columns used

| Column | Where it appears | Value in Phase 1 |
|---|---|---|
| `ServiceName` | `prices.json`, estimate lines | Price List service (for example `AWSLambda`) |
| `ResourceType` | `inventory.md`, estimate lines | The IaC resource type (for example `AWS::Lambda::Function`) |
| `RegionId` | `prices.json`, estimate lines | Region of the price |
| `SkuId` | `prices.json`, estimate lines | Price List SKU; the lowest of identical SKUs that were merged |
| `PricingUnit` | `prices.json`, estimate lines | Unit of the price (for example `GB-Mo`, `Hrs`) |
| `PricingQuantity` | estimate lines | Quantity in that unit |
| `ListUnitPrice` | `prices.json`, estimate lines | Published unit price in USD; on a line, the average rate after tiers |
| `ListCost` | estimate lines | `ListUnitPrice` × `PricingQuantity` |
| `ChargeCategory` | estimate lines | Always `Usage` |

## List columns only

Estimates fill **list-price** columns. `BilledCost`, `EffectiveCost` and the contracted-price columns never appear in Phase 1 output: no invoice, discount or commitment is modeled, and an estimate is not a charge. They belong to a later phase that reads actual billing data.

`Tags` is a FOCUS column and keeps its spelling, but Phase 1 emits no `Tags` column: the `akili:*` convention is documented only (`tagging.md`).

## Not FOCUS

Fields with no FOCUS column keep their own names: `ruleKey`, `costClass`, `driver`, `logicalId`, `assumptionRef`, `priceRef`, `fixedCost`, `variableCost`. They describe the method, not billing data.
