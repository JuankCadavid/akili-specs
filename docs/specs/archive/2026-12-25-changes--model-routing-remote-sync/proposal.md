# Proposal: Model Routing Remote Sync

**Answer first:** `akili routing` will read its model registry from a public JSON file, so new model data reaches projects without an npm release. It prefers the newest valid registry among the remote file, a local cache and the packaged one, and it never fails because of the network. An export script produces the file to publish. The remote file supplies *model data only*: wrapper paths and CLI commands always come from the installed package.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-remote-sync` |
| Type | Change |
| Deliverable | software |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-25)`. Mandate: "Juan Carlos prefers routine methodology gates to be approved and the work to advance straight through /akili-propose -> /akili-specify -> /akili-execute -> /akili-validate -> /akili-archive until a tested, validated, archived local result. Only stop for an important or risky architectural ambiguity or a genuine blocker." |
| Requirement source | The owner's brief, 2026-12-25. Source questions skipped: supplied by the brief (pre-approved mode); no visual source, CLI and docs only |
| Base | `origin/dev` @ `47083dd` (v2.51.0) |
| Depends on | none (`changes/model-routing-2026-12-rebaseline` is archived and released) |
| Parallel-safe | no. It edits `bin/akili.js`, the packaged registry and `docs/model-routing.md` |
| Out of bounds | push, PR, merge, tag, release, publish, `akili update`, any change to the global Claude Code install or its model |

## 2. Intent

Model names change faster than this package is released. One published file should feed every project's next `akili routing` run, the way a package upgrade does today: new projects and hosts get the new defaults, recorded hosts keep their chosen models and are told what is new. The same file should be the exact contract for the website and a later MCP endpoint.

## 3. Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| 1 | `akili routing` reads only the packaged registry, so new defaults need an npm release and an update on each machine | `bin/akili.js` `runRouting`: `JSON.parse(fs.readFileSync(… "model-registry.json"))` |
| 2 | The registry has `version` and per-host `lastVerified`, but nothing that orders two copies of it | `.claude/templates/model-registry.json` top-level keys: `version`, `crossHost`, `hosts` |
| 3 | The registry is not validated; the code trusts its shape | `bin/routing.js` indexes `registry.hosts[h]` and `tierPreference[t]` directly |
| 4 | One unresolved marker remains, in two Antigravity T6 fields (`tierPreference.T6`, `notes.T6`). There is no pricing text in the JSON; the dollar figures are only in the `docs/model-routing.md` table | `grep -n "CONFIRM\|pric\|\$" .claude/templates/model-registry.json`, 2026-12-25: three hits, the third being the `` `$akili-<name>` `` invocation |
| 5 | Registry fields reach sensitive sinks: `wrapper.location` becomes a file path, `label` and `notes` are rendered into `AGENTS.md`, and model ids are printed inside shell commands | `bin/routing.js` `wrapperPath`, `tableParts`, `moveCommand` |
| 6 | The public URL is not hosted yet | `curl https://akili.com.co/methodology/model-routing.json` → HTTP 404, 2026-12-25 |

## 4. Proposed Outcome

- A default run tries the remote file for at most 4 s, picks the newest valid registry, and prints which source, revision and date it used, with the reason for any fallback.
- `--offline` (alias `--no-remote`) uses the packaged registry only: no network and no cache, so the result is the same on every machine.
- `npm run export:model-routing` writes a publishable file and says what it removed; `--check <file>` validates an existing one.
- `docs/model-routing.md` holds the one written contract.

## 5. Scope

1. `updatedAt` and `revision` in the packaged registry, and a guard so its content cannot change without a new revision.
2. A pure validator, comparator and publishable projection, shared by the CLI and the export script.
3. Remote fetch, per-user cache, selection and fallback; `--registry-url`, `AKILI_MODEL_REGISTRY_URL`, `--offline`, `--no-remote`.
4. Source reporting in text output and as an added `registry` field in `--json`.
5. The export and validation script.
6. Contract and CLI docs, help text, release checklist, CHANGELOG, `AGENTS.md` file map, tests.

## 6. Non-Goals

- Hosting the file, the website, or the MCP endpoint (separate private repository).
- A scheduled or background refresh, or any network read outside `akili routing`.
- New hosts, new tiers, or a change to today's model choices.
- Signing the payload. HTTPS plus strict validation is the trust boundary in this change.
- HTTP proxy support, which Node's `https` module does not provide by itself.

## 7. Affected Users, Systems, And Specs

Every `akili routing` user, including `/akili-constitution` Step 8C, which runs it with `--json`. Code: `bin/akili.js`, new modules under `bin/`, a new script, the packaged registry. Tests that start the CLI must become network-free.

## 8. Visual Reference

- Source: None. CLI, data and docs only.

## 9. Requirement Delta Preview

- **ADDED:** remote source, cache, freshness selection, offline mode, source report, schema validation, export script, `revision` and `updatedAt`.
- **MODIFIED:** where `akili routing` gets its registry. A default run now makes one network request.
- **REMOVED:** none.

## 10. Approach Options

| Option | For | Against |
|---|---|---|
| A. Replace the packaged registry with the whole remote file | Simplest | A bad or compromised file controls file paths, commands and text that agents read |
| **B. Take validated model data from the remote; keep `wrapper` and `cliSuggestion` from the package** | Model updates flow; the code that writes files keeps its own mechanics | A new wrapper format still needs a release, which it needs anyway because the renderer is code |
| C. A separate `akili routing sync` command that only refreshes a cache | Default runs stay offline | The brief asks for the fetch by default |

## 11. Recommended Approach

**Option B.** It delivers the whole brief and limits what a remote file can do.

Decisions taken under pre-approval:

| Decision | Reason |
|---|---|
| `--offline` ignores the cache too | The brief asks for deterministic runs; a cache differs per machine |
| `AKILI_OFFLINE=1` is added as the environment form of `--offline` | CI and this repository's own tests need it without editing each command |
| The cache belongs to one URL | A cache from a custom registry must not feed a default run |
| `--dry-run` may write the per-user cache, never the project | Changed at design (DD-6): the preview and the run that applies it must see the same registry |
| Order: higher `revision`, then later `updatedAt`, then packaged over remote over cache | A full tie is resolved the same way every time |

## 12. Risks, Dependencies, And Open Questions

| Risk | Handling |
|---|---|
| Untrusted text reaches `AGENTS.md` or a printed command | Strict character and length rules per field; Option B; HTTPS only, except loopback |
| Until the file is hosted, each default run reports a fallback | Expected; one informational line, exit code unchanged |
| Someone edits the registry and forgets the revision | A test locks content to revision |
| A newer remote retires models a project uses | Existing held-host behavior applies: routing is kept and the move command is printed |
| A wrong high revision is published | It is replaced only by a higher one; revisions are capped, and deleting the cache file recovers a machine. Documented |
| Tests estimated too low (Active Lesson `KZ-bugfix--init-ctrlc-abort-2`) | Budget tests at about three times the code |

No open question blocks specification.

## 13. Success Criteria

1. With a newer valid remote, a newly configured host uses its models, a recorded host keeps its roster and is told the new ids, and the output names `remote` and its revision.
2. For an HTTP error, timeout, refused connection, bad JSON, oversize body, wrong version or placeholder, the run completes with the same exit code as offline and names the reason.
3. A server that never finishes its response does not hold the run beyond the deadline.
4. `--offline` makes no request and reads no cache.
5. The export passes the same validator the CLI uses, with no placeholder and no pricing text.
6. `npm test` and `npm run verify:cli` pass.

## 14. Next Step

```text
/akili-specify changes/model-routing-remote-sync
```

Proposal gate: `auto-approved (pre-approved mode)`, 2026-12-25.
