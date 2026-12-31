# Requirements: Update the vendored skill pins (Lite)

- **FR-1 Impeccable.** GIVEN upstream tag `skill-v4.13.21`, WHEN the sync script runs, THEN `.claude/skills/impeccable/` equals upstream's tracked build byte for byte, except the declared `metadata` block, and `UPSTREAM.md` records the full commit.
- **FR-2 NestJS.** GIVEN upstream tag `v0.1.4`, WHEN the sync script runs, THEN the six folders equal `plugins/nestjs/skills/<name>/` byte for byte, except the declared `metadata` block, and `UPSTREAM.md` records path, commit, tag and npm shasum. A checkout with only the old `skills/` layout is refused and nothing changes.
- **FR-3 OpenSEO.** GIVEN upstream tag `v0.1.38`, WHEN adaptations A1 to A4 are reversed, THEN each `SKILL.md` hashes to its upstream bytes. The A-rows and their folders do not change.
- **FR-4 Stated facts.** Every shipped file or doc that states a current pin, count or engine size states the new one. Released `CHANGELOG.md` sections and archived specs are not rewritten.
- **NFR-1.** Each family is one commit that passes `npm test` alone.
