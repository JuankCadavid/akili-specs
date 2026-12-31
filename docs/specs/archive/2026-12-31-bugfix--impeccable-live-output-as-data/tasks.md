# Tasks: Impeccable live output is data

## T1: Bound live output, keep the bound through a sync, warn about the Grok Reviewer

| Field | Value |
|---|---|
| Status | `[x]` |
| Requirements | FR-1 to FR-4, all scenarios |
| Design | D1 to D7, *The block (A1)* |
| Skills | `systematic-debugging` is done (proposal); none else |
| Review | `checklist` |
| Depends on | none |
| Files | `.claude/skills/impeccable/{reference/live.md,SKILL.md,UPSTREAM.md,NOTICE}`; `.claude/skills/impeccable-bridge/SKILL.md`; `scripts/sync-impeccable.js`; `docs/skills/{governance,impeccable,README}.md`; `docs/overview.md`; `docs/model-routing.md`; `docs/cli.md`; `software-architect/references/constitution-routing.md`; `AGENTS.md`; `CHANGELOG.md`; tests |
| Red run | The new tests fail on the unchanged tree, on their assertion |
| Falsifier | Remove the block from `live.md`: the vendor test fails. Remove the insertion from the sync script: the sync test fails |
| Verification | `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check` |

**Done criteria**

1. The block of `design.md` is in `live.md`, byte for byte, before *The contract*.
2. The sync test runs the real script on a temporary upstream repository: success, missing anchor, doubled anchor, block already present; each stop leaves the target folder unchanged.
3. `node scripts/phase-load.js` stays under the unchanged ceilings.
4. `grep -rn verbatim` finds no page that still calls `impeccable` unmodified, archives and past changelog entries aside.
5. The full suite has no failure.
