# Proposal: Update the vendored skill pins

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/update-vendorized-skills` |
| Type | Change |
| Deliverable | software |
| Depth | Lite |
| Approval Mode | `pre-approved (JC, 2026-12-26)`: "Routine gates are pre-approved by JC; proceed to a tested, validated result." No push, PR, tag, publish or `akili update` |
| Source | JC's brief ("Punto 3B"); source questions skipped, supplied by the brief (pre-approved mode) |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Base | `501dae9` (`origin/dev`) |
| Depends on | none |

## 2. Intent

Move the three vendored skill families to the versions JC approved. Releases v2.48.0 to v2.50.0 deferred the first two to their own change.

| Family | From | To | Upstream commit |
|---|---|---|---|
| Impeccable (1 skill) | 4.11.0, engine 0.1.30 (`88cfafa`) | 4.13.21, engine 0.1.56, tag `skill-v4.13.21` | `2160106898cabc7f9ba307d0dc02f1facd055cd2` |
| NestJS (6 skills) | v0.1.1 (`68e1d54`) | v0.1.4, npm shasum `a16d33aea273a265b559533df20168e6ad11f0ba` | `bbcc011bd4b90fa5d7408a0e9966ea8c4eaf09f2` |
| OpenSEO (4 skills) | v0.1.36, plugin 1.0.38 (`90ec204`) | v0.1.38, plugin 1.0.41 | `326d05619022b6d31d6cf99f086730af4c6767bc` |

`/akili-quick` does not apply: the change is over 20 lines and edits sync-script logic.

## 3. What upstream changed

- **Impeccable:** one file removed (`reference/foundations.md`), 31 changed. The launcher skips a home engine of another version. A usage question precedes the first catalog request. `LICENSE` is unchanged; `NOTICE.md` gains a font used only by the browser extension.
- **NestJS:** v0.1.3 moved the skills from `skills/` to `plugins/nestjs/skills/`. All 16 skill files are byte-identical to v0.1.1. `scripts/sync-nestjs-skills.js` reads the old path, so it cannot vendor v0.1.4 without a change.
- **OpenSEO:** `seo-audit`, `seo-report` and `ai-visibility-audit` get new report-writing guidance. `seo-project-setup` is byte-identical. No MCP tool name is added or removed in the four. `LICENSE` is unchanged.

## 4. Scope

Vendored folders, the NestJS sync script, version and hash locks in tests, docs that state a pin, `CHANGELOG.md`.

## 5. Non-Goals

- New bundled OpenSEO skills, or a sync script for OpenSEO.
- Edits to upstream text beyond the declared adaptations.
- Running the Impeccable engine or an OpenSEO account live.

## 6. Visual Reference

None; no UI surface.

## 7. Risks

- The Impeccable launcher is larger and changed its engine selection. `test/design-eval-followup-launcher.test.js` runs the real launcher offline and covers the isolation rule the bridge states.
- Upstream's Impeccable notes say "beta". GitHub marks the release non-prerelease and latest; JC named the version.
