# Execution: Update the vendored skill pins

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/update-vendorized-skills` |
| Base | `501dae9` |
| Mode | pre-approved (JC, 2026-12-26). Phase gates: `auto-approved (pre-approved mode)` |
| Authoring | The Leader session (Opus 5.6) made the changes itself, with no separate Implementer: the work is script runs, literal pin edits and one path constant. This departs from the triad |
| Review | One Reviewer on another model (Sonnet), over the whole range |

## 2. Task Execution History

### T1 Impeccable 4.13.21: PASS (2 attempts), 2026-12-26

- `scripts/sync-impeccable.js` at `2160106898cabc7f9ba307d0dc02f1facd055cd2`: 63 → 62 upstream files, `reference/foundations.md` removed.
- Suite after the sync, before the pin edits: 3844 of 3845 pass. The one failure is the packaged file count in `test/install-cursor.test.js`. After the edits: 3845 of 3845.
- Facts refreshed: engine size in `impeccable-bridge`; pin, counts, update check and telemetry in `docs/skills/impeccable.md`.
- Attempt 1 FAIL (FR-4): the CHANGELOG said a mismatched home engine always means a download. AKILI's probe still uses it. Reworded.

### T2 NestJS v0.1.4: PASS (1 attempt), 2026-12-26

- Red: with the fixture on the new layout and the old script, 15 of 16 sync tests fail with "upstream has no files under skills/nestjs/". Green after the path change: 16 of 16, including a new test that refuses the old layout.
- Synced at `bbcc011bd4b90fa5d7408a0e9966ea8c4eaf09f2`. The script reports no changed file in the six folders. `npm pack @nestjs/skills@0.1.4` hashes to the recorded shasum.
- Full suite on a clone of the commit: 3846 of 3846.

### T3 OpenSEO v0.1.38: PASS (2 attempts), 2026-12-26

- Vendored by hand at `326d05619022b6d31d6cf99f086730af4c6767bc`, plugin 1.0.41. A1 to A4 apply unchanged; A3 is still upstream line 159.
- Attempt 1 FAIL (FR-4): the CHANGELOG credited three skills with writing rules that are only in the `seo-report` fallback. Reworded.
- The introductory pin in `test/openseo-coverage.test.js` stays: it checks a released CHANGELOG entry.

## 3. Review

- Attempt 1, FAIL: the two CHANGELOG issues above. Every vendored file matched the upstream git objects in the Reviewer's own comparison.
- Attempt 2, PASS: both fixed; only `CHANGELOG.md` changed between the attempts.

### ADVISORY (recorded, no action in this spec)

- The bridge's engine probe accepts an engine at `~/.impeccable/bin/impeccable` of any version, and pins it. The 4.13.21 launcher alone would skip it. An old engine can then serve newer skill text, which calls verbs such as `measure align`. The bridge records the version difference.
- Exit 127 now also covers a bad `IMPECCABLE_BIN`; the bridge describes it as "found and fetched no engine". The `Unevaluated` reading still holds.

## 4. Not run

The Impeccable engine was not downloaded or run, and no OpenSEO account was connected.
