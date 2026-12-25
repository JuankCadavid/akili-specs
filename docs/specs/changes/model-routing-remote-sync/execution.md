# Execution: Model Routing Remote Sync

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-remote-sync` |
| Leader | Claude Opus 5.6 (session model, T1) |
| Implementer / Reviewer | Sonnet / Opus, general-purpose agents seeded with `.agents/` personas (no Step 8E wrappers in this repository) |
| Personas | `doctor --agents`: current; Leader `delegation` is custom-edited by the maintainer |
| Budget | 5 tasks · 520 authored lines (stop at 781) · 9 review rounds (stop at 14) |
| Budget base | `72bcd49` |
| Approval Mode | `pre-approved`; each task's continue gate is `auto-approved (pre-approved mode)` unless noted |

## T1 — Registry contract module and metadata · PASS (attempt 2)

- **Files:** `bin/model-registry.js`, `test/model-registry.test.js`, `.claude/templates/model-registry.json` (`revision` 1, `updatedAt`).
- **Skills:** `tdd`. `software-architect` dropped: the design had settled its decisions.
- **Red run (stubbed functions):** 78 of 81 red on assertions, for example `rejects version (version 2)`: actual `[]`, expected `['version']`; `packaged registry: carries revision and updatedAt`: `undefined !== 1`.
- **Attempt 1:** 297 of 297 pass. Re-run by the Leader: `VERIFIED`. Reviewer: **FAIL**, one issue: the "non-empty" half of the `models` rule had no test, and removing it stayed green, against "one test per rule". The Implementer's claim that every rule removal went red was wrong for that rule, because its mutation removed the whole check.
- **Leader error corrected:** the attempt 1 brief told `toPublishable` to drop models without a string id, which the design does not ask for. Withdrawn; such a model now fails the export.
- **Attempt 2:** rejection for an empty list, exact-limit accept tests, one rejection per missing host and tier, more date and time cases. 139 split mutations, all red. 324 of 324 pass; Leader re-run `VERIFIED` (291 + 33). Reviewer: **PASS**, with its own 37 mutations all red.
- **Decisions:** `updatedAt` requires seconds, `Z`, and at most 3 fraction digits (documented by T5).
- **ADVISORY, recorded:** `toPublishable` throws on hostile input, so `--check` must not call it (in T4's brief); report only the first problem (in T2's brief); an id named `constructor` meets a plain-object lookup in `routing.js`, which a typed id can already do today; `5USD`, `$` with several spaces and prices inside keys are not caught; a single-space label is accepted.
- **Review rounds:** 2. Gate: `auto-approved (pre-approved mode)`.

## T4 — Export and check script · PASS (attempt 1)

- **Files:** `scripts/export-model-routing.js`, `test/export-model-routing.test.js`, `package.json`, `.gitignore`, `.github/workflows/ci.yml` (one syntax-check line). Ran beside T2 on separate files.
- **Skills:** `tdd`.
- **Red run:** at the base, `npm error Missing script: "export:model-routing"`; with a stub, 15 of 15 red, for example *Export cannot be valid*: expected exit 1, actual 0.
- **Evidence:** 15 of 15 pass; export then `--check` exit 0; two removals listed (Antigravity T6 candidate and note); no `dist/` in the package; 213 consumer tests pass. Leader re-run: `VERIFIED` (15 of 15, export, check).
- **Falsifiers:** all three red (exit 1 with the T6 problem; pricing tests; "writes nothing").
- **Reviewer:** **PASS**; 12 of 13 own mutations red. The survivor, a pricing-only note, is covered in `test/model-registry.test.js` ("publish: removes pricing notes and pricing-named fields").
- **ADVISORY, recorded:** a malformed packaged file can print a stack trace instead of a problem line (still exit 1, nothing written); "prints each problem" is proven through the shared printing function.
- **Review rounds:** 1 (total 3). Gate: `auto-approved (pre-approved mode)`.

## T2 — Remote, cache and selection · PASS (attempt 1)

- **Files:** `bin/registry-fetch.js` (98 lines), `bin/registry-source.js` (153), `test/registry-source.test.js` (613).
- **Skills:** `tdd`, `error-handling-patterns`.
- **Red run (stubs):** 23 of 24 red; `newer remote is used, …`: expected `remote: 'used'`, `source: 'remote'`, actual `remote: 'offline'`, `source: 'packaged'`.
- **Evidence:** 37 of 37 on Node 22.23.4 and 18.20.8. Leader re-run on both: `VERIFIED`. No cache file appeared in the real home directory.
- **Falsifiers:** all four red. About 60 mutants; the survivors are guards with no observable effect.
- **Reviewer:** **PASS**. Extra probes: look-alike hosts and odd `Location` values refused; response text never reaches a reason; a hanging server ends at 4004 ms; no leftover process; HTTPS success works on loopback with a throwaway certificate.
- **Decision:** `url` is also `null` for a URL that is not HTTP(S), so a password in an opaque path is never printed. Design §5 amended to say so; no requirement changes meaning.
- **ADVISORY, recorded:** a body that grows past 256 KiB when re-serialized is cached but never read back; the "no cache read offline" clause is proven by result, not by watching file access; no committed test of a successful HTTPS fetch; one duplicated case in "remote not newer"; `https://localhost` may redirect to `http://127.0.0.1` (contract text, T5).
- **Review rounds:** 1 (total 4). Gate: `auto-approved (pre-approved mode)`.

## T3 — CLI wiring, flags and report · PASS (attempt 2)

- **Files:** `bin/akili.js`; `test/routing-remote.test.js`, `test/fixtures/routing/pty-remote-cli.exp`, `test/fixtures/routing/record-update-check.js`; one `AKILI_OFFLINE` line each in `test/routing-io.test.js`, `test/routing-pty.test.js`, `test/routing-rebaseline-coverage.test.js`. No existing assertion changed.
- **Skills:** `tdd`.
- **Red run:** *newer remote*: expected `['registry: remote · revision 2 · 2027-01-01T00:00:00Z']`, actual `[]`. Tests whose first red was `Unknown option` are not counted; the falsifiers are their evidence.
- **Attempt 1:** 3381 of 3381; Leader re-run `VERIFIED` (three shards). 20 mutations red. Reviewer: **FAIL**, one issue: the hostile test could not see a remote `cliSuggestion`, because only the interactive question reads it. Shipped code was correct; the gate was hollow.
- **Attempt 2 (tests, and two help lines re-wrapped):** an interactive case on a real terminal, each mechanic mutated separately, and the unselected-column clause of FR-4. 3382 of 3382, Node 18 16 of 16; Leader re-run `VERIFIED` (six shards). Reviewer: **PASS**; both earlier surviving mutants now red; 12 simultaneous runs without a flake.
- **Note:** a preload with `require("https")` first tripped `test/modern-web-guidance.test.js`; it moved to `test/fixtures/routing/`, like `no-rawmode.js`. The guard is unchanged. A harness check also refused one of the Implementer's shell edits as a false alarm about removal; the same in-scope edits were made with the edit tool.
- **For T5:** a fenced `AGENTS.md` without its answers file is refused after any newer registry, as it already is after a package upgrade; the Antigravity T6 cell differs between the packaged file (placeholder kept, DD-10) and a published one; `stale?` keeps saying "packaged roster".
- **ADVISORY, recorded:** the new terminal test does not save its transcript to `AKILI_PTY_LOG_DIR`.
- **Review rounds:** 2 (total 6). Gate: `auto-approved (pre-approved mode)`.
