# Archive Summary: Model Routing Remote Sync

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/model-routing-remote-sync` |
| Branch | `feat/model-routing-remote-sync` (local only: not pushed, no PR) |
| Base / last commit before the archive | `47083dd` / `0dfc7a1` |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-25)` |

## 2. Original Spec Path

`docs/specs/changes/model-routing-remote-sync/`

## 3. Archive Date

2026-12-25

## 4. Final Status

**Delivered.** All five tasks are done. Validation: PASS with 4 WARN, 0 FAIL. Tests: 3412 of 3412 on Node 22 (macOS).

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1, FR-2 | One JSON contract: today's schema plus `revision` and `updatedAt`, strictly validated |
| FR-3 | A remote file supplies model data only; paths, labels and commands come from the package |
| FR-4, FR-5 | The newest valid registry among remote, cache and package; any network failure falls back |
| FR-6 | `--offline`, `--no-remote`, `AKILI_OFFLINE`: packaged registry only, no request |
| FR-7 | A `registry:` line, and a `registry` object in `--json` |
| FR-8 | `npm run export:model-routing`, with `--check` |
| FR-9 | Contract in `docs/model-routing.md`, behavior in `docs/cli.md`, help, Step 8C, release checklist |
| NFR-1 to NFR-6 | Met on macOS; Linux and Windows wait for CI |

## 6. Files Changed Summary

- **New code:** `bin/model-registry.js`, `bin/registry-source.js`, `bin/registry-fetch.js`, `scripts/export-model-routing.js`
- **Changed:** `bin/akili.js`, `.claude/templates/model-registry.json` (metadata only), `package.json`, `.gitignore`, `ci.yml`
- **Tests:** six new files, three helpers; one environment line in three existing files
- **Docs:** `docs/model-routing.md`, `docs/cli.md`, `docs/release-checklist.md`, `akili-constitution.md` Step 8C, `AGENTS.md`, `CHANGELOG.md`

## 7. Test Evidence Summary

`test-report.md`: PASS, no product bug, every clause mapped to a test or an accepted gap.

## 8. Validation Summary

`validation-report.md`: PASS.

## 9. Accepted Warnings Or Follow-Ups

| Item | Owner |
|---|---|
| Publish the exported file at the public URL (404 today), then `--check` it and run `akili routing` once | Maintainer |
| CI on Linux and Windows | Pull request |
| Two `akili update` tests hung once on Node 18, cause not proven | Watch CI |
| Advisory findings in `validation-report.md` §7 | Later spec, if wanted |

## 10. Historical Notes

- Judgment found that a newer registry does not extend a recorded roster. The claim was narrowed, because the brief asks for full compatibility, and a notice names the new models. The run did not pause for this; the maintainer can overrule it.
- The fetch runs in a child process because a stuck DNS lookup keeps a Node process alive even through `process.exit`.

## 11. Diagrams

None. No baseline diagram slot became stale.
