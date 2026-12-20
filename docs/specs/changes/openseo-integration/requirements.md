# Requirements: OpenSEO integration (guide, `/akili-seo` bridge, 4-skill bundle)

> **The short version.** Twelve behaviors:
> - **FR-1:** the 4 bundled skills match the pinned upstream bytes, except for a closed, declared set of adaptations, and a hash lock enforces this.
> - **FR-2:** each bundled folder carries the upstream MIT `LICENSE`, a `NOTICE` and an `UPSTREAM.md`.
> - **FR-3:** AKILI's core `seo-audit` stays byte-identical.
> - **FR-4:** `/akili-seo` detects the OpenSEO MCP without any call, so nothing is spent and no sign-in starts before consent.
> - **FR-5:** a paid OpenSEO run starts only after one explicit consent question.
> - **FR-6:** the chain runs `seo-project-setup` → `openseo-audit` → `seo-report`, plus `ai-visibility-audit` when chosen.
> - **FR-7:** OpenSEO moves become repo tasks in the report and the fix prompt.
> - **FR-8:** when the MCP is absent or fails, the GSC flow runs as today.
> - **FR-9:** the generic guide `docs/integrations/openseo.md`.
> - **FR-10:** a user's own loose copies of these skills survive `install` and `update`.
> - **FR-11:** docs, counts and the panel catalog state the truth.
> - **FR-12:** the CHANGELOG carries the attribution.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/openseo-integration` |
| Type | Change |
| Deliverable | software |
| AI Agent | no. The spec ships methodology text, skills and an installer list. No runtime model in what it delivers decides anything: command and skill prompts are AKILI's own prompts |
| Depth | Standard |
| Approval Mode | gated. The proposal was approved by JC on 2026-12-20 |
| Source | `proposal.md` (commit `0351233`), Option A; Q1–Q4 settled by JC on 2026-12-20 |
| Baseline | `0351233` on `feat/openseo-integration` |
| Upstream pin | `every-app/open-seo` `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (plugin `openseo` v1.0.38, repo tag `v0.1.36`; SHA verified by JC). MIT, Copyright (c) 2026 Ben Senescu |
| Upstream bytes | Staged at `/tmp/openseo-upstream/`, for inspection only. Never committed, and never read by a test |
| Discovery vs. proposal | FR-10 is new. On this machine, `~/.claude/skills/` already holds loose copies named `seo-project-setup`, `seo-report`, `ai-visibility-audit` and `openseo-audit`, each folder holding only `SKILL.md` (`ls` run 2026-12-20). Without FR-10, `akili update` would overwrite them, because the proposal's non-goal "no change to installer logic" left them unprotected. The fix is the data change the installer already supports (adding entries to `VENDORED_ENTRIES`), not new logic. It needs approval at this gate |

## 2. Executive Summary

Teams that use OpenSEO for live SEO data can run it from `/akili-seo` and get its findings back as repo tasks. Teams without OpenSEO see no new question or step. AKILI ships four OpenSEO skills under their MIT terms. The one name that collides is renamed and declared, every other byte is locked to the pin, and a user's own copies of these skills are never overwritten. A generic guide explains the rest of OpenSEO's twelve skills.

## 3. Glossary

| Term | Meaning |
|---|---|
| OpenSEO MCP | The hosted (or self-hosted) OpenSEO MCP server. It is reached over HTTP and authenticated by OAuth on first use |
| Bundle | The 4 skill folders `seo-project-setup`, `openseo-audit`, `seo-report` and `ai-visibility-audit` |
| Pinned upstream bytes | The upstream `SKILL.md` and `LICENSE` bytes at the pin (the staged copies) |
| Adaptation | One of the closed set A1–A4 in FR-1. Any other byte difference is drift |
| Tool presence | The host exposes the OpenSEO MCP's tools in the session. Checking it makes no call |
| Connection check | `whoami`, the first OpenSEO call, made only after consent. Whether it spends credits is `UNVERIFIED — confirm at source before relying on it` (design P-8) |
| Paid call | Any OpenSEO tool that spends credits (for example, a site crawl) |
| Move | One recommendation in an OpenSEO report |
| Repo-actionable move | A move whose fix is a change in the audited site's codebase (a page, markup, a redirect or a sitemap). Other moves are off-repo, such as outreach or a third-party listing |
| Foreign copy | An existing folder on a target, named like a bundled skill, that AKILI did not write |

## 4. System Context & Scope

Current behavior (each claim cited as run at `0351233`):

| # | Today |
|---|---|
| C1 | `/akili-seo` stops when the GSC MCP is unreachable (`.claude/commands/akili-seo.md:97`) and when any of prerequisites 1–5 is missing (`:62`) |
| C2 | Phase 0 asks exactly one optional question today, about analytics, and records `Analytics: not run — declined at Phase 0` on a no (`.claude/commands/akili-seo.md:98`) |
| C3 | The command mentions no OpenSEO tool: `grep -ci openseo .claude/commands/akili-seo.md` → `0` (exit 1) |
| C4 | AKILI ships one skill whose name contains `seo`: `ls .claude/skills \| grep -i seo` → `seo-audit` |
| C5 | The packaged total is 41 skills, pinned in tests and docs (`test/install-akili-panel.test.js:111,123,146,427-435`; `docs/cli.md:327,339,360,377`). The skill file count is pinned at `test/install-cursor.test.js:263` |
| C6 | The installer protects foreign copies only for the names in `VENDORED_ENTRIES`, and only when the existing folder lacks `UPSTREAM.md` (`bin/akili.js:909-927`). `update` force-writes everything else (`bin/akili.js:421`) |
| C7 | The repo has no `docs/integrations/` folder, and no doc outside `docs/specs/` names OpenSEO: `grep -rli openseo docs/ --exclude-dir=specs` → exit 1 |
| C8 | Upstream `seo-audit` names itself at line 2 (`name`), line 21 (`skill: "seo-audit"`, the server report tag) and line 102 (the public docs URL). Upstream `seo-project-setup` names it at line 159 (`grep -n seo-audit /tmp/openseo-upstream/skills/*/SKILL.md`) |

**In scope:** the bundle, its provenance files, the hash lock, the `/akili-seo` bridge, the guide, the `VENDORED_ENTRIES` addition, skill pages, inventory and governance rows, count consumers, the panel catalog and the CHANGELOG.

**Out of scope:**
- An OpenSEO-only mode of `/akili-seo` that runs without GSC. The GSC prerequisites stay as they are (C1).
- The other 8 OpenSEO skills, any shipped MCP config, any edit to core `seo-audit`, any `model:` key, and any live OpenSEO call from a test.

## 5. Stakeholders

| Who | Needs |
|---|---|
| `/akili-seo` user with OpenSEO | Live data, consent before spending credits, and findings turned into repo tasks |
| `/akili-seo` user without OpenSEO | Nothing changes: no new question and no new failure |
| A user with their own OpenSEO skill copies | Their copies are never silently replaced |
| Upstream author (Ben Senescu, every-app) | MIT notice preserved, adaptations declared, and no implied affiliation |
| Maintainer (JC) | A drift guard, true counts, and English-only, generic docs |

## 6. Functional Requirements

### FR-1: Bundle bytes are the pinned bytes plus declared adaptations

The bundle SHALL ship four `SKILL.md` files whose bytes equal the pinned upstream bytes except for these adaptations:

| ID | Where | Change |
|---|---|---|
| A1 | `openseo-audit/SKILL.md` frontmatter | `name: seo-audit` → `name: openseo-audit` |
| A2 | All four `SKILL.md` frontmatter blocks | AKILI governance lines appended before the closing `---`: `license: MIT` and a `metadata` block with `author`, `source`, `adapted-by`, `adapted-for` and `binding: conditional` |
| A3 | `seo-project-setup/SKILL.md`, upstream line 159 | The pointer `` `seo-audit` `` → `` `openseo-audit` `` |
| A4 | `description` of `openseo-audit` and `ai-visibility-audit` | Prefixed with `Requires the OpenSEO MCP.` |

#### Scenario: Locked bytes

- GIVEN the shipped bundle
- WHEN `npm test` runs
- THEN each `SKILL.md`, with the adaptations reversed, hashes to its pinned upstream hash
- AND each shipped file hashes to its locked shipped hash
- BUT it must NOT normalize line endings or whitespace before hashing
- AND IT MUST name the file on mismatch

#### Scenario: Identifiers kept

- GIVEN `openseo-audit/SKILL.md`
- WHEN it is read
- THEN the server report tag `skill: "seo-audit"` and the URL `https://openseo.so/docs/skills/seo-audit` are present unchanged
- BUT no other occurrence of `seo-audit` outside A1/A3 is rewritten

#### Scenario: Hand edit caught

- GIVEN one byte of a bundled file is changed outside A1–A4
- WHEN `npm test` runs
- THEN the hash lock fails and names that file

### FR-2: Provenance files

Each bundled folder SHALL contain the following files, plus its `SKILL.md`:

| File | Content |
|---|---|
| `LICENSE` | The upstream MIT text, byte-identical |
| `NOTICE` | Source, pin, version, copyright holder, license, the adaptations A1–A4 that apply to that folder, verbatim, and a statement that AKILI is not affiliated with OpenSEO or every-app |
| `UPSTREAM.md` | Source, full pin SHA, plugin version, repo tag, vendoring date, and per-file hashes (upstream and shipped) |

#### Scenario: Attribution complete

- GIVEN each bundled folder
- WHEN it is inspected
- THEN `metadata.author` reads `Ben Senescu (OpenSEO)`, `metadata.source` names `every-app/open-seo` with the full pin SHA and `v1.0.38`, and `license` is `MIT`
- AND `adapted-by` is present, without replacing `author`
- AND IT MUST list in `NOTICE` exactly the adaptations that apply to that folder (none beyond A2 for `seo-report`)

### FR-3: Core `seo-audit` untouched

The core `seo-audit` skill SHALL stay byte-identical to the baseline.

#### Scenario: No diff

- GIVEN the finished change
- WHEN `git diff 0351233 -- .claude/skills/seo-audit/` runs
- THEN the output is empty
- BUT it must NOT gain any reference to OpenSEO

### FR-4: Detection without spending credits

`/akili-seo` Phase 0 SHALL detect whether the OpenSEO MCP is connected by tool presence only, making no OpenSEO call before consent (amended at the Phase 2 gate, design DD-6).

#### Scenario: Connected

- GIVEN the session exposes the OpenSEO MCP tools
- WHEN Phase 0 runs
- THEN the run records `OpenSEO: connected`
- AND it proceeds to the FR-5 consent question
- BUT it must NOT call any OpenSEO tool before consent

#### Scenario: Not connected

- GIVEN no OpenSEO MCP tool is available
- WHEN Phase 0 runs
- THEN the run records `OpenSEO: not connected`
- AND no OpenSEO question is asked
- BUT it must NOT stop, warn, or ask the user to install OpenSEO

#### Scenario: Present but unauthenticated

- GIVEN the tools are present and the user consented, but the connection check fails (OAuth not completed, or an error)
- WHEN the bridge phase starts
- THEN the run records `OpenSEO: not determined — <reason>` and continues without the bridge
- AND IT MUST name how to finish the connection (complete the OAuth prompt) in one line

### FR-5: Consent before any paid call

When OpenSEO is connected, Phase 0 SHALL ask one question that offers the OpenSEO audit and, as a separate choice, the AI visibility audit. The question states that both spend OpenSEO credits and send the domain to OpenSEO.

#### Scenario: Declined

- GIVEN the user answers no, or does not answer
- WHEN Phase 0 continues
- THEN the run records `OpenSEO: not run — declined at Phase 0` and the bridge phase is skipped
- BUT the question must NOT be asked again in the run

#### Scenario: Pre-approved mode

- GIVEN the spec's `Approval Mode` is `pre-approved` and the mandate does not name credit spending
- WHEN the consent point is reached
- THEN the run stops for the user
- BUT it must NOT treat a routine pre-approval as consent to spend credits

#### Scenario: Analytics question

- GIVEN Phase 0
- WHEN both questions apply
- THEN the existing analytics question (C2) and the OpenSEO question are each asked once
- AND the answer to one never changes the other

### FR-6: The chain

After consent, a bridge phase SHALL run, in order:

1. `seo-project-setup`, only when no OpenSEO project matches the domain; otherwise it is skipped with a note.
2. `openseo-audit`.
3. `seo-report`, used by the audit to save its report.
4. `ai-visibility-audit`, only when the user chose it.

#### Scenario: Skill loaded by name

- GIVEN the bridge phase
- WHEN it starts each step
- THEN it loads `openseo-audit` by that name
- BUT it must NOT load core `seo-audit` for OpenSEO work, and must NOT load `openseo-audit` for the GSC phases

#### Scenario: Bundle skill missing

- GIVEN one of the four skills is not installed on the host
- WHEN the bridge needs it
- THEN that step is recorded as `skipped — <skill> not installed` and the run continues with GSC phases
- AND IT MUST point to `docs/integrations/openseo.md`

#### Scenario: No duplication with GSC

- GIVEN the GSC phases already produced findings
- WHEN OpenSEO findings repeat one of them
- THEN the report lists the finding once, citing both sources

### FR-7: Moves become repo tasks

`seo-audit-report.md` SHALL gain an **OpenSEO Findings** section, and Phase 4 SHALL carry the repo-actionable moves into the implementation prompt.

#### Scenario: Repo-actionable move

- GIVEN an OpenSEO report with a repo-actionable move
- WHEN Phases 3 and 4 run
- THEN the move becomes a finding with ID `OS-<n>` in the Issue / Impact / Evidence / Fix / Priority format
- AND it cites the OpenSEO report by its title and the report id or link that `save_report` returned
- AND its Fix names the files or page templates to change, so that the prompt is self-contained

#### Scenario: Off-repo move

- GIVEN a move that is not repo-actionable
- WHEN Phase 4 runs
- THEN it is listed under **Off-repo actions** in the report
- BUT it must NOT appear in the implementation prompt

#### Scenario: Not run

- GIVEN the bridge did not run
- WHEN Phase 3 writes the report
- THEN the OpenSEO Findings section holds only the recorded state string from FR-4/FR-5/FR-8

### FR-8: Failure never blocks the GSC flow

#### Scenario: Error mid-chain

- GIVEN an OpenSEO call fails after consent (out of credits, auth expiry, server error)
- WHEN the bridge phase handles it
- THEN it records `OpenSEO: stopped at <step> — <reason>` and keeps any report already saved
- AND Phases 1–5 complete
- BUT it must NOT retry a paid call blindly

#### Scenario: Absent MCP regression

- GIVEN a session with no OpenSEO MCP
- WHEN `/akili-seo` runs
- THEN the only difference from today's flow is the state line `OpenSEO: not connected`
- BUT the prerequisites, the stop rules (C1) and the analytics question (C2) must NOT change

#### Scenario: Privacy

- GIVEN any bridge outcome
- WHEN the reports are written
- THEN no OAuth token, account email, credit balance or report HTML body appears in any written file

### FR-9: Generic guide

`docs/integrations/openseo.md` SHALL explain the following, in English:

- what OpenSEO is, and that AKILI is not affiliated with it;
- connecting the MCP: the public HTTP endpoint with OAuth, or a self-hosted server, for each AKILI host, written as a config shape the user adds themselves;
- the free connection check;
- that credits are spent and the domain is shared;
- what AKILI bundles (the four skills and the rename);
- installing the other 8 upstream skills, through the plugin path or the loose path, with upstream `seo-audit` renamed to `openseo-audit`;
- collisions and `--force`;
- how `/akili-seo` uses it.

#### Scenario: Generic content

- GIVEN the guide
- WHEN it is scanned
- THEN it contains no private domain, email address, client name, AWS account ID, access key, token, or local filesystem path
- AND every URL is a public upstream or OpenSEO page, or a placeholder such as `example.com`

#### Scenario: Twelve skills named

- GIVEN the guide
- WHEN it lists OpenSEO's skills
- THEN all 12 upstream skills are named, the 4 bundled ones are marked, and the rename is stated

#### Scenario: Linked

- GIVEN `docs/overview.md`, `docs/skills/README.md` and the four skill pages
- WHEN read
- THEN each links to the guide

### FR-10: Foreign copies survive install and update

The installer SHALL treat each bundle name as a vendored entry: AKILI's copy is recognized by its `UPSTREAM.md`, and an existing folder without it is foreign.

#### Scenario: Foreign copy, install

- GIVEN a target with a `seo-report/` folder holding only `SKILL.md`
- WHEN `akili install` runs
- THEN the folder is skipped whole and reported as foreign
- BUT its bytes must NOT change

#### Scenario: Foreign copy, update

- GIVEN the same target
- WHEN `akili update` runs
- THEN the folder is still skipped whole
- AND IT MUST be replaced only by `akili install --force`

#### Scenario: Every target, every name

- GIVEN each of the six targets and each of the four names
- WHEN the foreign-copy fixture runs
- THEN all 24 cases are skipped without `--force`

### FR-11: Truthful docs, counts and catalog

#### Scenario: Inventory

- GIVEN the finished change
- WHEN docs and tests are read
- THEN every stated packaged-skill total reads 45, and `SKILL_FILE_EXPECTED` grows by exactly 16
- AND `SKILL_CATALOG` lists the four names as `conditional`
- AND `docs/skills/README.md`, `docs/overview.md` and the governance binding table each list the four
- AND each skill has a `docs/skills/<name>.md` page

#### Scenario: Governance rule

- GIVEN `docs/skills/governance.md`
- WHEN read
- THEN it defines the **adapted third-party with provenance** category (closed adaptations declared in `NOTICE`, `LICENSE`/`NOTICE`/`UPSTREAM.md` present, hash lock) and lists the bundle under it
- BUT it must NOT weaken the existing vendored-verbatim rules

#### Scenario: Wired, not an exception

- GIVEN the binding table
- WHEN the four `conditional` rows are read
- THEN each names `/akili-seo`'s bridge phase as its integration point
- BUT none carries a "not yet wired" exception

### FR-12: CHANGELOG attribution

#### Scenario: Entry

- GIVEN `CHANGELOG.md` `[Unreleased]`
- WHEN read
- THEN one entry names every-app/open-seo, MIT, Copyright (c) 2026 Ben Senescu, plugin v1.0.38 and the full pin SHA, the four skills, the rename, the `/akili-seo` bridge, the guide, and the new total of 45 skills
- AND every claim in it is true of the shipped files (KZ-002)

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | Tests make no network call and read no file under `docs/specs/` or `/tmp`. Pins and hashes are hard-coded in the test (KZ-changes--archify-diagrams-1) |
| NFR-2 | All shipped text is in English |
| NFR-3 | No MCP server config is written by the installer, and no `model:` key is added to command frontmatter |
| NFR-4 | Hash-locked bytes are byte-exact on Windows CI: the bundle gets `-text` lines in `.gitattributes` |
| NFR-5 | `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` all pass, and `install --tool all --dry-run` and `doctor --tool all` report the four skills |
| NFR-6 | The `/akili-seo` edit grows the command by at most about 60 lines. The bridge's detail lives in the bundled skills and the guide, and the command does not restate it |

## 8. Defect classes and gates

| Defect class | Gate | Automated? |
|---|---|---|
| Bundle byte drift or an undeclared adaptation | Hash lock on raw bytes, upstream and shipped (FR-1) | Yes |
| Missing or altered `LICENSE`/`NOTICE`/`UPSTREAM.md`, or wrong attribution | Contract test on the files and the frontmatter (FR-2) | Yes |
| Core `seo-audit` changed | `git diff` empty, plus a hash check in the test (FR-3) | Yes |
| Bridge text missing a branch (absent, unauthenticated, declined, failure, skill missing) | Text-contract test, one assertion per THEN/BUT/AND IT MUST clause | Yes (text contract) |
| An agent misreads the bridge at runtime (spends credits without consent, loads the wrong `seo-audit`) | No automated check: command prose is executed by agents | No. Substitute: a HITL walk with a connected OpenSEO MCP, plus a walk with the MCP disabled, plus one held-out case |
| Foreign copy overwritten | CLI subprocess test across 6 targets × 4 names, for both install and update (FR-10) | Yes |
| Stale count, fixture or catalog | `npm test` (install-cursor, install-akili-panel, akili-panel-flow and catalog, doctor fixtures, docs tests) | Yes |
| Private identifier in the guide | A scan test over the guide (domains outside an allow-list, emails, AWS IDs, key patterns) | Yes, partly. Residual risk: a client name in plain prose; a Reviewer reads the guide whole |
| Overstated doc or CHANGELOG claim | Reviewer quote-check at HEAD (KZ-002) | No: human or Reviewer check |
| CRLF breaks the hash on Windows | `.gitattributes` `-text`, and Windows CI legs | Yes, in CI |

## 9. Requirement ID Index

| ID | Title | Tasks |
|---|---|---|
| FR-1 | Bundle bytes locked | set at Phase 3 |
| FR-2 | Provenance files | set at Phase 3 |
| FR-3 | Core `seo-audit` untouched | set at Phase 3 |
| FR-4 | Detection | set at Phase 3 |
| FR-5 | Consent | set at Phase 3 |
| FR-6 | Chain | set at Phase 3 |
| FR-7 | Moves become tasks | set at Phase 3 |
| FR-8 | Failure never blocks | set at Phase 3 |
| FR-9 | Guide | set at Phase 3 |
| FR-10 | Foreign copies protected | set at Phase 3 |
| FR-11 | Docs, counts, catalog | set at Phase 3 |
| FR-12 | CHANGELOG | set at Phase 3 |
| NFR-1–6 | No network, English, no MCP config, CRLF, green gates, command size | set at Phase 3 |
