# Tasks: Update the vendored skill pins (Lite)

One commit per family. Prefix `[SPEC:changes/update-vendorized-skills]`. No push, PR, tag or publish. Lite depth: no recorded budget.

- [x] **T1 Impeccable 4.13.21** (FR-1, FR-4). Verification: `test/impeccable-vendor.test.js`, `test/install-cursor.test.js`, full `npm test`.
- [x] **T2 NestJS v0.1.4** (FR-2, FR-4). Test first: the sync fixture moves to `plugins/nestjs/skills/` and must be red against the old script. Verification: `test/sync-nestjs-skills.test.js`, `test/nestjs-vendor.test.js`, full `npm test`.
- [x] **T3 OpenSEO v0.1.38** (FR-3, FR-4). Verification: `test/openseo-*.test.js`, full `npm test`.
