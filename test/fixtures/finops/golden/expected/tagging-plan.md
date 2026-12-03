# Tagging plan

Documentation only. This run edited no IaC, called no tagging API and activated no cost allocation tag.

## Convention

- `akili:project`: the project the resource belongs to.
- `akili:env`: the environment (dev, test, qa, staging, prod).
- `akili:module`: the stack or module that owns the resource.

## Proposed values

| akili:module | akili:project | akili:env | State |
| --- | --- | --- | --- |
| template | target | <set by owner> | proposed |

A value of <set by owner> means the inputs did not settle it; the owner chooses.

## What applying this would change

Each item is a separate future change and needs the owner's explicit approval before anyone makes it.

1. IaC edits: add the three tags to the stacks or resources in the sources above.
2. Cost allocation tag activation: activate `akili:project`, `akili:env` and `akili:module` as cost allocation tags in the billing account.
3. Backfill: tag the resources that already exist and are not redeployed.
