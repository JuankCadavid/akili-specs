# Tasks: Model Routing Remote Sync

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-remote-sync` |
| Budget (design §12) | 5 tasks · ~520 authored code lines (tests ~1,300 and docs ~240 reported apart) · 9 review rounds |
| PR strategy | One PR into `dev`; opening it is the owner's action. Review order: `bin/model-registry.js`, `bin/registry-fetch.js`, `bin/registry-source.js`, `bin/akili.js`, script, docs |
| `skip-eligible` tasks | none |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-25. No task is `skip-eligible` |

## 2. Order

```text
T1 contract module → T2 source module → T3 CLI wiring → T5 docs and closing gate
T1 → T4 export script → T5
```

## 3. Shared conventions

- Commit prefix `[SPEC:changes/model-routing-remote-sync]`. Local commits only: no push, PR, tag, release or publish.
- Tests first; the red is seen on the assertion and quoted in `execution.md`. Falsifiers run in a scratch copy, never in this worktree.
- Tests reach loopback only. A server in the test process cannot answer a `spawnSync` child, because the event loop is blocked: start the CLI with asynchronous `spawn`.
- Tests never read or write the real home directory: set `HOME` and `USERPROFILE` to a scratch directory.
- Full suite: run as shards at the same time (`node --test --test-shard=1/3`, `2/3`, `3/3`). Every shard must pass, and the totals must add up to at least the 3205 baseline.
- Cite rules by name, never by line number (KZ-005).

## 4. Tasks

### T1 — Registry contract module and metadata

- **Status:** [x] · **Size:** M · **Depends on:** none
- **Requirements:** FR-1 (both scenarios); FR-2 (all); the merge rule of FR-3; the freshness rule of FR-4; the publishable projection and pricing rule of FR-8; NFR-2
- **Design:** §4, §6 (`validateRegistry`, `compareRegistries`, `mergeRegistry`, `toPublishable`, `publishableProblems`); DD-1, DD-4, DD-10; P-5, P-7, P-8
- **Scope:** `bin/model-registry.js` (pure: no file, network or process access); `revision: 1` and `updatedAt` in the packaged registry; `test/model-registry.test.js` with the content lock.
- **Backend route:** lead `software-architect`; support `none — project conventions`; test-first
- **Verification:** `node --test test/model-registry.test.js test/registry-drift.test.js test/routing.test.js`
- **Falsifier:** for each rule row of FR-2, removing that rule turns its own test red; changing one packaged note without a new `revision` turns the lock red; making the merge copy `wrapper` from the other registry turns the merge test red.
- **Red run:** `predicted — greenfield artifact (observed in T1)`. The lock on the packaged file is not greenfield: at `2ca52a1` `revision` is `undefined`.
- **Disqualifier:** a rejection test that passes because of another broken field. Every invalid fixture is the valid one with exactly one change, and the test checks the named field path in the problem.
- **Consumers:** `test/registry-drift.test.js`, `test/routing.test.js`, `test/routing-io.test.js` (`nextPackage`), `test/routing-rebaseline-coverage.test.js` read the packaged registry.
- **Review:** `full`. It is the trust boundary.
- **Done:** one test per rule, accepted additive growth, no throw on hostile input (deep nesting included), falsifiers seen red.
- **Skills:** `tdd`, `software-architect`

### T2 — Remote, cache and selection

- **Status:** [ ] · **Size:** M · **Depends on:** T1
- **Requirements:** FR-4 *Newer remote* (selection and cache), *Remote not newer*; FR-5 (all); FR-6 (no request, no cache access); URL privacy of FR-7; NFR-1, NFR-2, NFR-3
- **Design:** §5, §6 `resolveRegistry` and *Request*, §7; DD-2 to DD-5, DD-7 to DD-9
- **Scope:** `bin/registry-source.js`, `bin/registry-fetch.js`, `test/registry-source.test.js`.
- **Backend route:** lead `software-architect`; support `error-handling-patterns`; test-first
- **Verification:** `node --test test/registry-source.test.js`
- **Falsifier:** remove the parent's kill timer → the drip and stuck-lookup tests go red. Skip the URL comparison of the cache → the other-URL test goes red. Allow any redirect target → the redirect tests go red. Read the cache when offline → the offline test goes red.
- **Red run:** `predicted — greenfield artifact (observed in T2)`
- **Disqualifier:** a timeout test that ends because the server closed the connection; a stuck-lookup test whose stub merely never calls back (it must block the child, so that only a kill ends it); an offline test without a server that counts requests.
- **Consumers:** none (new module).
- **Review:** `full`. Network and trust boundary.
- **Done:** one test per failure of FR-5, each asserting source, `remote`, and `reason`; all-failure runs resolve and never reject; falsifiers seen red.
- **Skills:** `tdd`, `error-handling-patterns`

### T3 — CLI wiring, flags and report

- **Status:** [ ] · **Size:** M · **Depends on:** T2
- **Requirements:** FR-2 rejection end to end; FR-3 *Hostile mechanics* end to end; FR-4 (URL precedence, new host, recorded host, older registry, custom URL); FR-5 same result as offline and process end; FR-6 (update check, `--no-remote`, and the `AKILI_OFFLINE` values `0`, `false` and empty included); FR-7 (all); FR-9 help text; NFR-1, NFR-4, NFR-5, NFR-6
- **Design:** §3, §6 *Added reports* and *Text line*, §8, §9; DD-6, DD-11 to DD-13; P-1 to P-4, P-6, P-9, P-10, P-13, P-14
- **Scope:** `bin/akili.js` (options, help text, `runRouting`, `main`); `test/routing-remote.test.js`; `AKILI_OFFLINE=1` in the environment of existing tests that start the routing CLI. No other change to an existing test.
- **Backend route:** lead `software-architect`; support `none — project conventions`; test-first
- **Verification:** `node --test test/routing-remote.test.js test/routing-io.test.js test/routing-pty.test.js test/routing-rebaseline-coverage.test.js test/docs-overview-contract.test.js`, then the full suite in shards.
- **Falsifier:** pass the remote registry on unmerged → the hostile test goes red. Await the child without the deadline → the stuck-lookup subprocess test goes red. Keep the update check in offline mode → its test goes red. Drop each added report → its scenario test goes red.
- **Red run:** at `2ca52a1` there is no `registry:` line and a newer registry named by `AKILI_MODEL_REGISTRY_URL` changes nothing, because nothing reads that variable (P-9). The Implementer quotes the assertion-level red.
- **Disqualifier:** a red caused by the unknown option instead of the behavior; an update-check test run without a terminal, where the check never happens.
- **Consumers:** `/akili-constitution` Step 8C and Step 9, `docs/cli.md` (→ T5); `test/routing-io.test.js`, `test/routing.test.js`; `test/fixtures/routing/*.exp` environments.
- **Review:** `full`. Compatibility of every existing run.
- **Done:** every listed scenario has a subprocess test; existing tests pass with only the environment change; no request beyond loopback.
- **Skills:** `tdd`

### T4 — Export and check script

- **Status:** [ ] · **Size:** S · **Depends on:** T1
- **Requirements:** FR-8 (all scenarios)
- **Design:** §4, §6; DD-10
- **Scope:** `scripts/export-model-routing.js` (`--out <file>`, default `dist/model-routing.json`; `--check <file>`), `package.json` script, `.gitignore`, a `node --check` line in the CI syntax step, `test/export-model-routing.test.js`.
- **Backend route:** lead `software-architect`; support `none — project conventions`; test-first
- **Verification:** `node --test test/export-model-routing.test.js`; `npm run export:model-routing`; `npm run export:model-routing -- --check dist/model-routing.json`; `npm run pack:dry-run` lists no `dist/`.
- **Falsifier:** skip the placeholder removal → export exits 1. Remove the pricing rule → the pricing check test goes red. Write before validating → the "writes nothing" test goes red.
- **Red run:** observed at `2ca52a1`: `npm run export:model-routing` → `Missing script`.
- **Disqualifier:** a `--check` test on a file with more than one problem.
- **Consumers:** tests that pin the `package.json` scripts or the CI syntax list, found by search before the edit.
- **Review:** `checklist`. Small script over a reviewed module.
- **Done:** scenarios tested on the real packaged registry; two exports are byte-identical.
- **Skills:** `tdd`

### T5 — Contract, CLI and process docs; closing gate

- **Status:** [ ] · **Size:** M · **Depends on:** T3, T4
- **Requirements:** FR-9; the docs row of the defect table
- **Design:** §9, §14; DD-11 to DD-13; P-12
- **Scope:** `docs/model-routing.md`, `docs/cli.md`, `.claude/commands/akili-constitution.md` Step 8C (and its page under `docs/commands/` if it lists the JSON fields), `docs/release-checklist.md`, `AGENTS.md` file map, `CHANGELOG.md` `[Unreleased]`, `test/model-routing-contract.test.js`.
- **Verification:** `node --test test/model-routing-contract.test.js`; full suite in shards; `npm run verify:cli`; `npm run pack:dry-run`; `git diff --check`; `node bin/akili.js install --tool all --dry-run`.
- **Falsifier:** change the default URL, a flag, a variable or a JSON field name in the docs only → the contract test goes red for that member.
- **Red run:** observed at `2ca52a1`: `docs/model-routing.md` has no `methodology/model-routing.json`.
- **Disqualifier:** the test proves the names agree, not that the prose is right; the Reviewer reads each contract rule against `bin/model-registry.js`.
- **Consumers:** tests that pin `CHANGELOG.md`, `AGENTS.md`, `docs/cli.md` or Step 8C text, found by search on each reworded phrase.
- **Review:** `full`. The website and MCP server will be built from this text.
- **Done:** every FR-2 rule is in the contract with the same limits as the code; all closing commands pass.
- **Skills:** `cognitive-doc-design`

## 5. Coverage

| Clause | Task |
|---|---|
| FR-1 metadata · revision lock | T1 |
| FR-2 version · malformed, BUT · additive growth | T1; end to end T3 |
| FR-3 hostile mechanics, AND | T1 merge, T3 end to end |
| FR-4 newer remote · not newer | T2; new host end to end T3 |
| FR-4 recorded host, BUT · older registry · custom URL command · URL precedence | T3 |
| FR-5 cache fallback · no usable cache · never ends · transport, AND IT MUST · cache write | T2 |
| FR-5 same files and exit code as offline · process ends | T3 |
| FR-6 packaged only, BUT no request or cache | T2; update check, both flags and the variable's values T3 |
| FR-7 text · JSON, BUT, AND IT MUST · usage error | T3 |
| FR-8 export, BUT, AND IT MUST · cannot be valid · check | T4 on T1 |
| FR-9 help text | T3 |
| FR-9 docs, Step 8C, CHANGELOG | T5 |
| NFR-1 T2, T3 · NFR-2 T1, T2 · NFR-3 T2 · NFR-4, NFR-5, NFR-6 T3 | |
