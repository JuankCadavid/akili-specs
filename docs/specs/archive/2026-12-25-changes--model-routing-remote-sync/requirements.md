# Requirements: Model Routing Remote Sync

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-remote-sync` |
| Depth | Standard |
| Type | Change |
| Deliverable | software |
| AI Agent | no |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-25)`, mandate quoted in `proposal.md` |
| Baseline | `npm test` at `2ca52a1`: 3205 tests, 3205 pass, Node 22.23.4 |
| Format source | No `docs/specs/general-setup/` here; the shape follows recent archived specs |
| Phase 1 gate | `auto-approved (pre-approved mode)`, 2026-12-25 |

## 2. Executive Summary

`akili routing` reads its model data from the newest valid registry among a public JSON file, a per-user cache and the package. The network can never make it fail or hang, and a remote file can never choose a file path or a command. A script produces the file to publish.

## 3. Glossary

| Term | Meaning |
|---|---|
| Registry | The JSON document that lists hosts, models and tier preferences |
| Packaged registry | `.claude/templates/model-registry.json` in the installed package |
| Remote registry | The same contract served over HTTPS |
| Cache | One per-user file holding the last good remote registry and a hash of the URL it came from |
| Effective registry | The one a run uses |
| Model data | `crossHost`, and per host `models`, `tierPreference`, `notes`, `lastVerified` |
| Mechanics | Per host `label`, `cliSuggestion`, `pin`, `wrapper` |
| Offline mode | `--offline`, `--no-remote`, or `AKILI_OFFLINE` set |

## 4. System Context & Scope

Today `runRouting` reads the packaged registry and nothing else (`bin/akili.js:3302`, the only reader in `bin/` and `scripts/`). The registry carries no ordering field and is not validated. In scope: the CLI, the contract, the export script, docs and tests. Out of scope: hosting, the MCP endpoint, scheduled refresh, payload signing, proxies, new hosts or tiers, and today's model choices.

## 5. Stakeholders

| Who | Needs |
|---|---|
| Project owner | Current models without a package upgrade, and a clear statement of what was used |
| `/akili-constitution` Step 8C | The same JSON result, with additive fields only |
| Air-gapped or CI user | A deterministic run with no network |
| Registry publisher | A command that produces a valid file |
| Website and future MCP server | One exact contract |

## 6. Functional Requirements

### FR-1: Registry contract and ordering metadata

The registry SHALL keep `version: 1` and its current core schema, and SHALL add two top-level fields: `revision`, an integer from 1 to 999999999, and `updatedAt`, an ISO 8601 UTC timestamp.

#### Scenario: Packaged registry carries the metadata

- GIVEN the packaged registry
- WHEN it is read
- THEN `revision` and `updatedAt` are present and well formed
- AND no model id, tier preference, note or host field differs from v2.51.0

#### Scenario: Content changes need a new revision

- GIVEN a change to any packaged registry content other than the two metadata fields
- WHEN the test suite runs without a new `revision`
- THEN a test fails and says to raise `revision` and `updatedAt`

### FR-2: Strict validation

A remote or cached registry SHALL be used only when it passes every rule below. Unknown extra fields and unknown extra hosts SHALL be ignored, so the contract can grow.

| Part | Rule |
|---|---|
| Top level | A JSON object with `version === 1`, a valid `revision`, a valid `updatedAt`, an object `hosts`, and `crossHost.T6` naming a known host |
| Hosts | All five known hosts are present |
| `lastVerified` | A real `YYYY-MM-DD` date |
| `models` | A non-empty array; each entry has a unique string `id` and a `label`; optional fields: `family` text, `alias`, `dated` and `planGated` boolean, `effortRungs` `null` or an array of `low`, `medium`, `high`, `xhigh`, `max` |
| `id` | 1 to 100 characters from letters, digits and `. _ / : -`, starting with a letter; not a YAML word (`true`, `false`, `null`, `yes`, `no`, `on`, `off`, `y`, `n`, any letter case) |
| `wrapperModel` | `flash` or `pro` when present |
| `tierPreference` | `T1` to `T6` all present, each a non-empty array without repeats, every entry an `id` of that host |
| `notes` | Optional; the values of `T1` to `T6` are plain text, other keys are ignored. **Plain text** is at most 100 characters from ASCII letters, digits, space and `. , ; ( ) * ' + % - – — ≠`. That excludes line breaks, invisible characters, code marks, table pipes, tags and URLs |
| Model `label`, `family` | Non-empty plain text |
| Placeholders | No `<CONFIRM` text anywhere in the document, in any letter case |

#### Scenario: Unsupported version

- GIVEN a remote file with `version` 2, `"1"` or no version
- WHEN `akili routing` runs
- THEN the file is rejected with a reason that names the version problem, and the run falls back

#### Scenario: Malformed structure

- GIVEN a remote file that breaks any one rule of the table
- WHEN `akili routing` runs
- THEN the file is rejected with a reason naming the field
- BUT it must NOT throw, change the exit code, or print text taken from the file

#### Scenario: Additive growth

- GIVEN a valid file with an extra top-level field, host field, model field, host or tier
- WHEN it is validated
- THEN it is accepted, and the extra parts change nothing

### FR-3: Remote model data, local mechanics

When a remote or cached registry is used, the effective registry SHALL take **model data** from it and **mechanics** from the package.

#### Scenario: Hostile mechanics

- GIVEN a newer remote file whose `wrapper.location` is `../../evil/<role>`, whose `cliSuggestion` is another command and whose host `label` differs
- WHEN `akili routing` writes a project
- THEN every wrapper path, suggested command and host label is the packaged one
- AND the remote's model picks are used

### FR-4: Source resolution

By default, a run SHALL try the remote registry once and use the newest valid candidate among packaged, cached and remote.

- URL precedence: `--registry-url`, then `AKILI_MODEL_REGISTRY_URL` when not empty, then `https://akili.com.co/methodology/model-routing.json`.
- Freshness: the higher `revision`; on a tie the later `updatedAt`; on a full tie packaged, then remote, then cache.

#### Scenario: Newer remote

- GIVEN a valid remote with a higher revision than the package and the cache
- WHEN `akili routing` runs
- THEN a host configured for the first time, and every column the project never recorded, uses the remote's models
- AND the cache now holds that registry, tied to its URL

#### Scenario: Newer registry and a recorded host

- GIVEN a project whose answers file records a host's models, and a remote or cached registry in use that adds a model the package does not have
- WHEN `akili routing --yes` runs
- THEN the host keeps its recorded roster, as after a package upgrade today
- AND the reports name each such new model and say to add it with `--models`
- BUT it must NOT add a model to a recorded roster by itself

#### Scenario: Older registry than the one that recorded the models

- GIVEN a project configured from a remote registry with a model the package does not have
- WHEN a later run is offline or its remote fails, and the registry it falls back to lacks that model
- THEN the host is held: its recorded routing, fence column and wrapper files stay
- AND the reports say the registry used may be older than the one that recorded these models, and to run online before using a printed move command

#### Scenario: Commands printed after a custom URL

- GIVEN a run with `--registry-url`
- WHEN its reports print an `akili routing` command
- THEN the reports also say to add the same `--registry-url` to it

#### Scenario: Remote not newer

- GIVEN a valid remote whose revision equals or is below the packaged one
- WHEN `akili routing` runs
- THEN the packaged registry is used and the report says the remote was not newer

#### Scenario: Custom URL

- GIVEN `--registry-url` and `AKILI_MODEL_REGISTRY_URL` naming different servers
- WHEN `akili routing` runs
- THEN only the flag's server is contacted

### FR-5: Safe fallback

A remote failure SHALL never change the exit code or prevent the run. The failures are: DNS or connection error, timeout, HTTP status other than 200 after redirects, more than 3 redirects, a disallowed or malformed URL, a body over 256 KiB, invalid JSON, and an invalid registry.

#### Scenario: Remote fails and a newer cache exists

- GIVEN a cached registry for the same URL, valid and newer than the packaged one
- WHEN the remote fails in any of those ways
- THEN the cached registry is used, and the report names the cache and the failure

#### Scenario: Remote fails without a usable cache

- GIVEN no cache, or one that is corrupt, invalid, older, or saved from another URL
- WHEN the remote fails
- THEN the packaged registry is used, with the same project files and exit code as an offline run

#### Scenario: Response that never ends

- GIVEN a server that sends headers and then drips bytes forever
- WHEN `akili routing` runs
- THEN the request is abandoned and the process ends within the deadline of NFR-1 plus its normal run time
- AND the same holds when the endless body belongs to a 404 or a redirect, and when the DNS lookup never answers

#### Scenario: Transport rules

- GIVEN a URL that is not HTTPS, has a user name or password, or a redirect to such a URL
- WHEN `akili routing` runs
- THEN it is not requested and the run falls back
- AND IT MUST still allow plain HTTP to `localhost`, `127.0.0.1` and `[::1]` when the URL first requested is itself one of these, for local servers and tests

#### Scenario: Cache cannot be written

- GIVEN a home directory that is not writable
- WHEN a newer remote is fetched
- THEN the run uses the remote and completes normally

### FR-6: Offline mode

`--offline` and `--no-remote` SHALL be the same switch, and `AKILI_OFFLINE` set to anything but an empty string, `0` or `false` SHALL have the same effect. Offline mode uses the packaged registry only.

#### Scenario: Offline run

- GIVEN a newer cache and a reachable newer remote
- WHEN `akili routing --offline` runs, with or without `--registry-url`
- THEN the packaged registry is used
- BUT it must NOT make any network request, including the CLI's own update check, or read or write the registry cache

### FR-7: Source report

Every run that reaches planning SHALL say which registry it used.

#### Scenario: Text output

- WHEN a run without `--json` resolves its registry
- THEN stdout has one line starting `registry:` with the source (`remote`, `cache` or `packaged`), revision and `updatedAt`
- AND when the remote was not used, the same line gives the reason

#### Scenario: JSON output

- WHEN a run uses `--json`
- THEN the result has one added object, `registry`, with `source`, `revision`, `updatedAt`, `url`, `remote` and `reason`
- AND every existing field keeps its name and meaning
- BUT stdout must NOT hold anything besides the JSON object
- AND IT MUST print URLs without credentials or query string

#### Scenario: Usage error after a failed fetch

- GIVEN `--json`, a remote that failed, and a `--models` id the fallback registry does not know
- WHEN the run ends with the existing usage error
- THEN stderr also has the `registry:` line, so the cause is visible

### FR-8: Publishable export

`npm run export:model-routing` SHALL write the publishable registry from the packaged one, and `-- --check <file>` SHALL validate an existing file.

#### Scenario: Export

- GIVEN the packaged registry with its unresolved `<CONFIRM ID>` marker
- WHEN the export runs
- THEN the file passes the CLI's own validator, keeps every contract field including the mechanics, and has the same `revision` and `updatedAt`
- AND the script lists each item it removed
- BUT the file must NOT contain a placeholder or **pricing**: a field named `price`, `prices`, `pricing`, `cost`, `costs` or `allowance`, or text with `$`, `€` or `£` before a digit, or the word `USD` or `EUR`
- AND IT MUST be byte-identical when run again on the same input

#### Scenario: Export cannot be valid

- GIVEN a packaged registry that is still invalid after removal, for example a tier left empty
- WHEN the export runs
- THEN it exits 1, prints each problem, and writes nothing

#### Scenario: Check

- GIVEN a file with a placeholder, pricing text or a schema error
- WHEN `--check` runs on it
- THEN it exits 1 and prints each problem; a publishable file exits 0

### FR-9: Documentation

`docs/model-routing.md` SHALL hold the one full contract: URL, every field with its rule, metadata, comparison order, versioning policy, publisher steps and consumer duties. Help text and `docs/cli.md` SHALL describe the flags, environment variables, cache file, fallback and report. `/akili-constitution` Step 8C SHALL name the new JSON field. `CHANGELOG.md` SHALL state that a default run now makes a network request.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | Remote resolution, redirects included, ends within 4 seconds (`3 s ≤ deadline ≤ 5 s`) |
| NFR-2 | No new runtime dependency; Node 18 and later; no warning on stderr |
| NFR-3 | The request carries no project, user or answers data |
| NFR-4 | Existing flags, prompts, answers file, wrappers, tokens and exit codes are unchanged; the answers file gains no field |
| NFR-5 | The test suite makes no request beyond loopback |
| NFR-6 | `bin/routing.js` stays free of file and network access |

### Defect classes and gates

| Defect class | Gate |
|---|---|
| Invalid data accepted, valid data rejected | One unit test per rule of FR-2 |
| Hang or crash on a bad server | Subprocess tests against loopback servers, one per failure of FR-5 |
| Remote text reaching a path or command | End-to-end test of FR-3 |
| Wrong candidate chosen | Table-driven comparison test |
| Existing behavior broken | The existing suite, changed only by an offline switch in the environment |
| Docs disagree with code | Test that reads the default URL, flags, variables and field names from both |
| The real public URL misbehaves | **No gate**: it is not hosted (HTTP 404 on 2026-12-25). Accepted risk; the fallback covers it |
| Misleading but well-formed remote content, including a short instruction hidden in a note, which agents would read in `AGENTS.md` | **No gate.** Accepted risk: HTTPS and the publisher are trusted. FR-2 limits a note to 100 plain characters with no URL or code, and FR-3 keeps paths and commands out of reach |

## 8. Requirement ID Index

FR-1 contract · FR-2 validation · FR-3 mechanics · FR-4 resolution · FR-5 fallback · FR-6 offline · FR-7 report · FR-8 export · FR-9 docs · NFR-1 to NFR-6
