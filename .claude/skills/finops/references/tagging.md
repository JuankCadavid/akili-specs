# Tagging convention

`tagging-plan.md` documents a tag convention and proposes values for the inventoried stacks. **Documentation only:** a run edits no IaC, calls no tagging API and activates no cost allocation tag.

## Convention

| Tag | Meaning | Proposed value |
|---|---|---|
| `akili:project` | The project the resource belongs to | The target's root `package.json` `name` with any scope dropped, else the target directory name, lowercased kebab-case |
| `akili:env` | The environment | A whole hyphen-separated token of the live stack name (or the parameter file's environment key) in `dev`, `test`, `qa`, `staging`, `prod`, `production`; else `<set by owner>` |
| `akili:module` | The stack or module that owns the resource | The live stack name, else the source file's base name without its extension |

Every proposed value is marked `proposed`, is deterministic for the same inputs, and passes the redaction scan. `<set by owner>` means the inputs did not settle it; the owner chooses.

## What applying it would change

Each item is a separate future change and needs the owner's explicit approval first. Never start one as part of a FinOps run.

| Change | Effect |
|---|---|
| IaC edits | Add the three tags to the stacks or resources in the sources: a code change, deployed through the project's normal flow |
| Cost allocation tag activation | Activate `akili:project`, `akili:env` and `akili:module` as cost allocation tags in the billing account; they appear in cost data only once activated |
| Backfill | Tag resources that already exist and are not redeployed |

## Gates

- Do not edit IaC, call a tagging API or activate cost allocation tags from `/akili-finops`.
- Do not present a proposed value as applied.
- Ask the owner which values to adopt; the plan is a proposal, not a decision.
