# `finops`

**Binding `core`** — loaded by `/akili-finops` for the inventory and list-price estimate of a project's IaC. Authored for AKILI-SPECS.

## Purpose

Inventory every IaC source of a project, then estimate its monthly AWS cost at **list price**, with fixed and variable cost kept apart and every assumption visible. Phase 1 is read-only and free. The command owns the gates and the chat text; the skill owns the method and the shipped scripts (`scripts/finops.cjs`), which make every AWS call and write every output file.

## Use When

- Running `/akili-finops inventory` or `/akili-finops estimate`.

## AKILI Integration

| AKILI moment | How the skill is used |
|---|---|
| `/akili-finops` Steps 0-5 | Required skill; the command runs `finops.cjs` for preflight, `inventory` and `estimate` |

## Attribution and licence

| Item | Value |
|---|---|
| Author | Juan Carlos Cadavid — jcadavid.com |
| Licence | MIT |
| Source | Original to AKILI-SPECS; no upstream |

## References

`SKILL.md` loads one reference per need: `setup.md` (preflight rows), `iam-readonly.md` (read-only policy, separate FinOps role), `mcp.md` (optional MCP servers and warnings), `iac-sources.md`, `cost-model.md`, `coverage.md`, `focus-columns.md`, `tagging.md`.

## Acceptance checklist (governance)

| # | Item | Answer |
|---|---|---|
| 1 | Need | `/akili-finops` Steps 0-5 |
| 2 | Binding declared | `core`, wired into `/akili-finops` in the same change; `metadata.binding: core` |
| 3 | Attribution | Author and licence above; original, so no `source` |
| 4 | Size justified | One skill with eight `references/` (progressive disclosure) instead of sibling skills; the `scripts/` payload (Node built-ins only, zero dependencies) is the one thing that must run deterministically, so it ships with the skill: 23 files, 223344 bytes |
| 5 | Docs + CHANGELOG | This page, plus the README command row, the `docs/overview.md` rows, the row in [README.md](README.md), [governance.md](governance.md) *Current assignment* and the CHANGELOG entry |
| 6 | Panel catalog | `SKILL_CATALOG` entry `{ name: 'finops', binding: 'core' }` in `.claude/skills/akili-panel/hooks/flow.mjs`; `test/akili-panel-catalog.test.js` pins it to the folders on disk |

## Source

- `../../.claude/skills/finops/SKILL.md`
