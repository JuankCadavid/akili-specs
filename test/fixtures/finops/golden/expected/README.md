# FinOps

Generated (UTC): 2026-12-01

## Summary

- Estimate source: template.json
- Prices fetched: 2026-12-01
- Scenario low: fixed USD 48.29, variable USD 0.01, total USD 48.30 per month; 3 not estimated
- Scenario high: fixed USD 48.29, variable USD 1.47, total USD 49.76 per month; 3 not estimated

## Accounts

| Label | Profile | Region | Ownership | Modes run |
| --- | --- | --- | --- | --- |
| synthetic-profile | synthetic-profile | us-east-1 | akili | estimate |

## Sources

| Source | Kind | Status |
| --- | --- | --- |
| template.json | cfn-json | read |

## Skipped items

None.

## Missing inputs

- Cdn / data-transfer-out-gb: not estimated (no price source in Phase 1 (CloudFront is priced by edge location, not regionCode))
- Cdn / https-requests: not estimated (no price source in Phase 1 (CloudFront is priced by edge location, not regionCode))
- Nat / data-processed-gb: not estimated (missing: data-processed-gb/month)

## Next steps

- Re-run the estimate after changing assumptions; prior dated estimates are kept.
- Review `tagging-plan.md`: nothing in it has been applied.
