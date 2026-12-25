# Design: Model Routing Remote Sync

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-remote-sync` |
| Depth | Standard (re-checked in §12: matches) |
| Verified at | `2ca52a1` unless a row says otherwise |
| Architecturally significant | Yes, in one respect: the first network input that shapes generated files. NFRs are in `requirements.md` §7 |
| Stack skills | `none — project conventions` |
| Backend route | lead `software-architect` (trust boundary, fallback); support `error-handling-patterns`, `none — project conventions` |
| Phase 2 gate | `auto-approved (pre-approved mode)`, 2026-12-25, after `JUDGMENT: APPROVED` (`judgment.md`) |

## 2. Executive Summary

1. A **pure module** validates, compares, merges and exports registries.
2. A **source module** runs the fetch in a child process it can kill, handles the cache and the selection, and always returns a usable registry plus a report.
3. `runRouting` calls the source module in place of its file read. `bin/routing.js` does not change.
4. An **export script** reuses the pure module.

## 3. Architecture Overview

```mermaid
flowchart LR
  F[flags and env] --> S[registry-source.js]
  P[(packaged registry)] --> S
  C[(user cache)] <--> S
  R[(remote JSON)] --> H[registry-fetch.js, child process] --> S
  S -- validate, compare, merge --> M[model-registry.js]
  S -- effective registry and report --> A[akili.js runRouting]
  A --> B[routing.js, unchanged]
  P --> X[export-model-routing.js] --> M
  X --> D[dist/model-routing.json]
```

## 4. Extended Directory Structure

| Path | Change |
|---|---|
| `bin/model-registry.js` | New, pure |
| `bin/registry-source.js` | New: child process, cache, selection |
| `bin/registry-fetch.js` | New: the child. One GET with the transport rules; prints one JSON line |
| `bin/akili.js` | Flags, help, `runRouting`, report, no update check when routing is offline |
| `scripts/export-model-routing.js` | New; `package.json` script `export:model-routing` |
| `.claude/templates/model-registry.json` | `revision: 1`, `updatedAt` |
| `.gitignore` | `dist/` |
| `test/model-registry.test.js`, `test/registry-source.test.js`, `test/routing-remote.test.js`, `test/export-model-routing.test.js`, `test/model-routing-contract.test.js` | New |
| Test files that start the routing CLI | `AKILI_OFFLINE=1` in the environment |

## 5. Data Model

**Registry:** `requirements.md` FR-1 and FR-2.

**Cache:** `~/.akili-specs-model-registry.json`, beside the existing `~/.akili-specs-update.json`: `{ urlSha256, fetchedAt, registry }`. The hash is of the requested URL, not a redirect target, so a token in a query string is not stored. It is validated on every read exactly like a remote body, including the size limit.

**Resolution result:** `{ registry, report }`, where `report` is the FR-7 JSON object:

| Field | Values |
|---|---|
| `source` | `remote`, `cache`, `packaged` |
| `revision`, `updatedAt` | Of the effective registry |
| `url` | Origin and path only; `null` offline, or when the URL cannot be parsed or is not HTTP(S) |
| `remote` | `used`, `not-newer`, `failed`, `offline` |
| `reason` | `null` when `used`; otherwise a short fixed phrase |

`not-newer` covers a valid remote that lost to the package or to the cache.

## 6. API Design

| Function | Contract |
|---|---|
| `validateRegistry(value)` | List of problems, empty when valid. Never throws |
| `compareRegistries(a, b)` | Negative, zero or positive by revision, then `updatedAt` as an instant |
| `mergeRegistry(packaged, other)` | New registry: packaged mechanics, the other's model data and metadata. Copies only contract fields of the five known hosts |
| `toPublishable(packaged)` | `{ registry, removed }` |
| `publishableProblems(value)` | `validateRegistry` plus pricing, plus presence of the mechanics |
| `resolveRegistry({ packaged, flagUrl, env, offline, cachePath, writeFile, userAgent, deadlineMs })` | Resolves to the result of §5. Never rejects |

**Request.** The child reads the URL from stdin, so it never shows in a process list, and prints `{ body }` or `{ reason }`. The parent starts it with the current Node binary, reads at most six times the size limit plus a fixed overhead (JSON escaping grows the body; the child enforces the 256 KiB limit on received bytes), and kills it (`SIGKILL`) when the total timer ends. `GET` through Node's `https` (or `http` for loopback), with `Accept: application/json` and `User-Agent: akili-specs/<version>`. `agent: false`, so no socket is kept alive. The child also ends itself with `SIGKILL` one second after the parent's deadline, so it cannot outlive a dead parent. The parent's timer covers child start, lookup, connection, redirects and body. Every response that is not used is destroyed. A child that cannot start, dies or prints anything else is a failed remote.

**Text line.** `registry: <source> · revision <n> · <updatedAt>`, followed by ` (<reason>)` when the remote was not used.

**Reasons** are built from fixed phrases, a system error code, an HTTP status, or a field path made of known host keys, tier names and array indexes. No text from a response is ever included.

**Added reports** (`runRouting` appends them to `plan.reports`; `routing.js` is not touched):

| When | Report |
|---|---|
| Source is `remote` or `cache`; for a selected host that had a recorded roster before the run, this run's roster (`plan.answers.roster`) lacks an id that the effective registry has and the package does not | `<Host>: new in this registry: <ids>. To use them, add them to the host's full --models list` |
| `plan.stale` is not empty and `remote` is `offline` or `failed`, whatever the source | The registry may be older than the one that recorded these models; run online before using a move command |
| `--registry-url` was given and a report holds an `akili routing` command | Add the same `--registry-url` to it |

A host configured for the first time in this run gets no "new" notice. Known limit, documented: a project configured from a custom URL and later run against the default one is held without the "older" report, because that remote did answer.

**Usage error.** With `--json` and `remote: failed`, `runRouting` writes the text line to stderr before the existing error. Other `--json` runs write nothing new to stderr.

## 7. Selection

| Mode | Candidates, in tie order |
|---|---|
| Offline | packaged |
| Remote valid | packaged, remote, cache for the same URL |
| Remote failed | packaged, cache for the same URL |

The cache is replaced when the remote is valid and the cache is unusable, belongs to another URL, or is not newer than the remote. A write error is ignored.

## 8. Frontend / UX

None. In interactive runs the line prints before the first question.

## 9. Contracts and sweep

- `/akili-constitution` Step 8C lists the JSON fields (P-6): add `registry`.
- `/akili-constitution` Step 8C: also say that ids are checked against the registry in use, and to relay the new reports.
- `docs/cli.md`: the `--dry-run` line ("write nothing" means the project), options table, routing flags, `--json` list, "Packaged data, not installed resources".
- `docs/model-routing.md`: new contract section; the "single editable source" paragraph gains the revision rule.
- `docs/release-checklist.md`: raise the revision; export and publish the file after a release that changes it.
- `AGENTS.md`: file map lines for the three modules and the script.

## 10. Design Decisions

| ID | Decision | Rejected alternative |
|---|---|---|
| DD-1 | Mechanics always come from the package (FR-3) | Requiring them to equal the packaged ones: one harmless wrapper change on the website would then block all model updates for older CLIs |
| DD-2 | `https` module, not `fetch` | `fetch`: checking each redirect target and destroying unused bodies is more direct with `https`, which the CLI already uses. Early Node 18 releases may also warn on stderr, which a test pins (P-4) |
| DD-3 | Fetch in a child process, one total timer in the parent, then `SIGKILL` | In process: the socket idle timeout never fires on a dripping server, and a stuck DNS lookup blocks a worker thread that even `process.exit` waits for (judge A reproduced it on Node 18.20.8 and 22.23.4). Node's cancellable resolver ignores the hosts file and VPN rules |
| DD-4 | `revision` and `updatedAt` are required in remote and cached files | Treating absence as 0: the same result, with a second code path |
| DD-5 | Offline ignores the cache | Allowing it: the result would depend on the machine |
| DD-6 | `--dry-run` may write the user cache; it still writes nothing in the project. This replaces the proposal's row | Skipping it: Step 8C previews with `--dry-run` and then applies, so a network drop in between could apply something other than the preview |
| DD-7 | A malformed `--registry-url` falls back like any remote failure | A usage error: two outcomes for one class of problem |
| DD-8 | The cache is tied to its URL | A shared cache: a custom registry would leak into default runs |
| DD-9 | Every run tries the network; there is no time-to-live | A TTL: "newest" would be up to a day old, and runs are rare |
| DD-10 | The packaged file keeps its placeholder; only the export removes it | Editing the packaged file changes every project's T6 cell, which is out of scope |
| DD-12 | A recorded roster is never extended by a registry; the run reports what is new | Adopting ids: it overrides a recorded user choice and breaks the compatibility the brief requires |
| DD-13 | The older-registry case is a report derived from the run's source, not a revision stored in the answers file | Storing it: changes the answers file for every project. Holding already protects the routing; only the advice was misleading |
| DD-11 | A newer remote may retire an id that a script names in `--models`; the existing usage error then applies. Docs tell scripted runs to use `--offline` | Accepting ids known only to the package: a second roster rule in `routing.js` |

## 11. Reversion Challenge

Not triggered. No delivered behavior is removed; offline mode reproduces today's source exactly.

## 12. Budget

| | Estimate |
|---|---|
| Tasks | 5 |
| Authored code | ~520 lines |
| Reported apart | tests ~1,300 (about three times the code, `KZ-bugfix--init-ctrlc-abort-2`), docs ~240 |
| Review rounds | 9 |

Risky enough for Standard, not for Full: no migration, and `--offline` is the rollback.

## 13. Premise Ledger

13 verified, 1 `UNVERIFIED` (High 0, Low 1).
Blast-radius triggers: `live-path` (names the `akili routing` action), `consumer` (adds a field to the `--json` result). `shared-state` does not apply: no shared state changes.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The packaged registry has one reader in shipped code | location | `grep -n "model-registry.json" bin/*.js scripts/*.js` → 1 hit, `bin/akili.js:3302` | `2ca52a1` | §3 wiring, High | — |
| P-2 | The command reaches that reader: `main` → `switch (args.command)` `case "routing"` → `runRouting` | live-path | `sed -n 3341,3397p bin/akili.js`; no other branch on the way except `checkForUpdates`, skipped for `--json` | `2ca52a1` | §3 wiring, High | — |
| P-3 | On a terminal, a routing run without `--json` may already make a network request, the update check, when its 24 h cache is stale | existence | `bin/akili.js:3355` calls `checkForUpdates`; `:2843` returns without a TTY; `getLatestVersion` reads the cache first | `2ca52a1` | FR-6 scope, High | — |
| P-4 | A test pins the usage error's stderr byte for byte | existence | `test/routing-io.test.js`, "non-TTY fallback lock (FR-4)" | `2ca52a1` | DD-2, Low | — |
| P-5 | Registry fields reach a file path, `AGENTS.md` and a printed command | location | `bin/routing.js:662` path; `:496` and `:258` notes; `dialMap` `family`; `moveCommand` ids; `:1489` `cliSuggestion` | `2ca52a1` | DD-1, High | — |
| P-6 | Readers of the `--json` result outside `docs/specs`: Step 8C and Step 9 of `akili-constitution.md`, `docs/cli.md`, tests | consumer | `grep -rln "placeholdersByColumn" .claude bin docs scripts test`, `docs/specs` excluded → `akili-constitution.md`, `bin/akili.js`, `bin/routing.js`, `test/routing-io.test.js`, `test/routing.test.js`; `grep -n -- "--json" docs/cli.md` → 5 hits; the readers are lines 260 and 613, in prose | `2ca52a1` | §9 list, Low | — |
| P-7 | The packaged registry has one unresolved entry, `<CONFIRM ID>`, in Antigravity `tierPreference.T6` and `notes.T6`, and every other preference is an id of its host | data-env | `node -e` walk of all preferences: one `not-in-models` hit | `2ca52a1` | FR-8, Low | — |
| P-8 | The JSON has no pricing text | data-env | `grep -n "CONFIRM\|pric\|\$" .claude/templates/model-registry.json` → lines 100, 103 (placeholder), 108 (`` `$akili-<name>` ``) | `2ca52a1` | FR-8, Low | — |
| P-9 | No existing flag or variable uses the new names | existence | `grep -rn "AKILI_OFFLINE\|registry-url\|no-remote" bin scripts test docs/*.md .claude/commands` → 0 hits | `2ca52a1` | FR-4, FR-6, Low | — |
| P-10 | Tests that start the CLI pass their environment on from `process.env` | data-env | `test/routing-io.test.js` `run` uses `Object.assign({}, process.env, …)`; `pty-keyboard.exp:14-17` only sets HOME, PS1 and TERM; `routing-rebaseline-coverage.test.js` builds `scratchEnv` | `2ca52a1` | T3 scope, Low | — |
| P-11 | A project with retired packaged ids is held, not remapped | other | `bin/routing.js` `heldRouting`, called for each selected host in `buildPlan` | `2ca52a1` | Risk of a newer remote, High | — |
| P-13 | A recorded roster limits derivation: ids outside it are dropped, so a new registry id does not reach a recorded host | other | `bin/routing.js:207` `cands[t] = list.filter((x) => ids.includes(x) …)`; both judges executed it | `2ca52a1` | DD-12, High | — |
| P-14 | A remote-only id is recorded as `source: "packaged"`, so an older registry reads it as retired and holds the host | other | `bin/routing.js:742` `retiredIds`; both judges executed it | `2ca52a1` | DD-13, High | — |
| P-12 | The public host will serve the file with status 200 and no HTTP redirect to plain HTTP | data-env | `UNVERIFIED — confirm at source before relying on it` | — | Publisher docs, Low | HTTP 404 on 2026-12-25; settled by Juan Carlos when the file is hosted, with the documented `--check` and a routing run |

## 14. Rollback and observability

`--offline` restores the v2.51.0 source at once. The report line and JSON object say what happened on every run. A bad published file is corrected by publishing a higher revision.
