# Execution Log: Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/antigravity-grok-cli` |
| Approval Mode | Routine gates pre-approved by the owner for this run (2026-12-26); exceptions still stop |
| Measurement base | `6ae9d96`, the commit before T1 |
| Personas | `.agents/` deployed from this branch's `.claude/templates/`; `akili doctor --agents`: no drift. No tool-native wrappers, so workers are seeded from the persona files |
| Models | Implementer `sonnet` (T2), Reviewer `opus` (T3) |
| Tripwire (design §12) | Authored lines stop at 781 (estimate 520); review rounds stop at 28 (estimate 18) |

## 2. Task Execution History

### T1 — `grok` host: registry, contract, rendering, wrapper — PASS

- **Date:** 2026-12-26 · **Attempts:** 2 · **Requirements:** FR-7; FR-8 *Five-host file*, *Six-host file*, *Other hosts*
- **Attempt 1**
  - Files: `bin/{routing,model-registry,akili}.js`, `.claude/templates/{model-registry.json,model-routing.section.md}`, the registry table of `docs/model-routing.md`, new `test/routing-grok.test.js`, and the host-set pins in `docs-overview`, `docs-overview-contract`, `model-registry`, `registry-drift`, `routing`, `routing-io`, `routing-pty`, `routing-remote`, `routing-remote-coverage`.
  - Red first: 19 of 27 new tests failed; ``ERROR: --hosts: unknown host `grok` — accepted: claude, opencode, antigravity, codex, cursor``.
  - Falsifiers, in scratch copies, all red: `grok` required → *a five-host file is valid*; each of the other five made optional → its own *a file without <host> is rejected*; fixed host list → 8 failures, both v2.50 upgrade tests included; `tools:` on every role → the wrapper test; merge fill dropped → *a five-host file gets the whole packaged grok entry*.
  - Evidence re-run (Leader): `VERIFIED`, 487 pass, 0 fail.
  - Reviewer: **FAIL**, 1 issue (DD-13): the Grok CLI paragraph of the template states two unobserved host facts without a mark: that a `[subagents.models]` pin wins over the wrapper's `model:`, and (P-16) that grok enforces the `tools:` list.
- **Attempt 2**
  - Files: the template paragraph, `test/routing-grok.test.js`, and two comments the change had made false (`bin/routing.js`, `test/routing-pty.test.js`).
  - Red first: `did not match the regular expression /grok's guide says/`; each of the three claims removed in turn → red on its own assertion.
  - Evidence re-run (Leader): `VERIFIED`, 488 pass, 0 fail, 0 skipped.
  - Reviewer: **PASS**, no advisory.
- **Leader addition, `[advisory-grade]`:** a test that a retired `grok` id is reported as stale.
- **Decision:** `bin/akili.js` got the `--hosts` help text here, because that flag is T1's. `docs/model-routing.md` prose stays with T9.
- **Spawns:** Implementer (`sonnet`) 32 calls, ended complete; Reviewer (`opus`) 23 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T3 — Antigravity Leader and Reviewer wrappers — PASS

- **Date:** 2026-12-26 · **Attempts:** 1 · **Requirements:** FR-1; FR-2 (fence part of *Written guidance*)
- **Attempt 1**
  - Files: `bin/routing.js`, `.claude/templates/model-routing.section.md`, `test/routing.test.js`, `test/routing-io.test.js`. The registry JSON is unchanged (DD-3).
  - Red first: 15 failures; CLI values expected `['inherit','pro','flash','pro']`, actual `[undefined,'pro',undefined,'pro']`.
  - Falsifiers, in a scratch copy, all red: T3 candidates only → the Hydrogen test and 3,136 subset problems; no "differs from the Implementer" → 1,400 subset problems; Leader from its tier value → the Helium roster test; Leader line and Reviewer line removed → four tests each.
  - Evidence re-run (Leader): `VERIFIED`, 267 pass, 0 fail.
  - Reviewer: **PASS**. Own probes: 26,832 old-against-new `deriveTiers` cases with 0 differences; about 20,000 random rosters against an independent oracle with 0 mismatches; a newer five-host remote through the real CLI.
- **Decisions, confirmed by the Reviewer:** a Reviewer line appears only when the value is borrowed; a roster with no tier value at all gets its own skip text, naming both families.
- **ADVISORY (recorded only):** the Leader line describes the planned value even when an older Leader file is kept; the fence paragraph does not mention the skipped-Reviewer case; the remote-registry unit test calls `buildPlan` directly (T2 covers the CLI path).
- **Spawns:** Implementer (`sonnet`) 19 calls, ended complete; Reviewer (`opus`) 11 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T6 — Gate script for Grok — PASS

- **Date:** 2026-12-26 · **Attempts:** 2 · **Requirements:** FR-10 (its docs clause stays with T9)
- **Attempt 1**
  - Files: `.claude/commands/akili-constitution.md` (Step 8F only), `test/tasks-gate.test.js`. A decision table of 29 rows for the existing hosts was recorded with the old script first.
  - Red first: 62 failures. Key `path` with a new `[x]`: exit 0. `docs/./specs` and `docs//specs`: exit 0. `file_path` with no new `[x]`: exit 2, `unrecognized tool "search_replace"`. M-1 (bare `tasks.md`, `cwd` with backslashes): red `new [x] without PASS must be denied ... 0 !== 2`, green `ok 61` and `ok 62`.
  - Falsifiers, in a scratch copy, all red: each of the five path keys, each normalization rule, truncation, each missing-text rule, no path; grok rules on every payload → 25 failures, unchanged-decision rows included.
  - Evidence re-run (Leader): `VERIFIED`, 109 pass; suites that read the command file, 691 pass.
  - Reviewer: **FAIL**, 4 issues: (1) a drive letter without a slash (`C:docs\…`, `C:tasks.md`) passed the gate; (2) a `file://` URL with `#…` or `?…` passed; (3) a relative path with no absolute `cwd` was allowed instead of denied; (4) the refresh note said an old script blocks grok's edits, but with key `path` it lets them through.
- **Attempt 2**
  - Files: the same two.
  - Red first: 23 failures, then 139 pass. Falsifiers for each new rule, all red.
  - Evidence re-run (Leader): `VERIFIED`, 139 pass in `tasks-gate`; 721 pass over the 14 suites that read the command file.
  - Reviewer: **PASS**. A differential of 530 Claude Code, Codex and Cursor payloads against the old script shows 0 differences, in both attempts.
- **Decision — execute-time spec edit:** `design.md` §7.5 step 2 (a) and (e) now state the query and fragment rule, drive-relative paths, and that a path not absolute after the join cannot be found. FR-10 is unchanged; it already required each outcome.
- **ADVISORY (recorded only):** a payload with both `hookEventName` and `cursor_version` prints the allow JSON more than once; a raw `?` in a folder name plus `#` after the file is outside the two readings; the body of `judge()` is not indented; `toolInputTruncated` as a string is not read as true; `write` with both `content` and `contents` reads only the first; the Step 9 summary bullet does not name the Grok CLI.
- **Not run here:** the script on Windows (the test file skips there, as before).
- **Spawns:** Implementer (`sonnet`) 27 calls, ended complete; Reviewer (`opus`) 13 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T2 — Upgrade and compatibility — PASS

- **Date:** 2026-12-26 · **Attempts:** 1 · **Requirements:** FR-8 *Publishing* and both file shapes end to end; FR-9
- **Attempt 1**
  - Files: new `test/fixtures/routing-2.53/{claude-antigravity,all-hosts}/`, with `command.txt` beside each; `test/routing-grok.test.js`, `test/routing-remote.test.js`, `test/export-model-routing.test.js`. No production code; the export script needed no change.
  - Red run: a v2.53.0 project re-run with `6ae9d96` → `grep -c 'Grok CLI' AGENTS.md` = `0`. The new tests against `6ae9d96`: 30 of 56 fail, for example actual `'unchanged'`, expected `'replaced'`.
  - Falsifiers, in a scratch copy, all red: one byte changed in a fixture fence; fence check bypassed (4 tests); `grok` selected by default (the run also wrote four `.grok/agents` files); `wrapperModel: "inherit"` in a packaged model.
  - v2.53.0 validator on the exported file: `{"validate":[],"publishable":[],"revision":2,"hosts":["claude","opencode","antigravity","codex","cursor","grok"]}`. The v2.53.0 CLI fetching it over loopback: exit 0, `registry: remote · revision 2`.
  - Evidence re-run (Leader): `VERIFIED`, 93 pass, 0 fail.
  - Reviewer: **PASS**. Both fixtures regenerated from the tag, byte-identical; four real upgrades and three kinds of hand edit re-run through the CLI.
- **Decision, confirmed by the Reviewer:** a refused v2.53 fence still lets missing wrapper files be created and exits 1. The v2.53.0 CLI does the same, and FR-9 covers the fence only.
- **ADVISORY (recorded only):** the mapping comparison treats `<CONFIRM SLUG>` and `—` as equal for every host, not only for the six Cursor cells that change; the v2.53 hand-edit test allows the two new wrappers but does not require them.
- **Budget note:** copied lines 968 against an estimate of ~330: the wrappers of all five hosts, the answers files and the commands are included. Copied lines do not stop the run.
- **Spawns:** Implementer (`sonnet`) 26 calls, ended complete; Reviewer (`opus`) 10 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T7 — `/akili-constitution` Steps 7, 8C and 8E — PASS

- **Date:** 2026-12-26 · **Attempts:** 3 · **Requirements:** FR-11 *Agent instructions* (templates, six hosts, fallback table)
- **Files (all attempts):** `.claude/commands/akili-constitution.md` outside Step 8F, `test/model-routing-contract.test.js`
- **Attempt 1**
  - Red first: the column comparison lacked `'Grok CLI'`; the absence test matched `Leader and Reviewer … are skipped`. Falsifiers, both red: Grok column removed; the old sentence restored.
  - Evidence re-run (Leader): `VERIFIED`, 743 pass over 16 files.
  - Reviewer: **FAIL**, 5 issues: (1) two picks with one tier value are `unsatisfiable` in the CLI, but the text wrote three wrappers; (2) the Grok CLI bullet had no outcome for a placeholder, cross-host, unsatisfiable or held role; (3) the `[subagents.models]` claim was not marked unverified; (4) the local Antigravity template path was missing; (5) no outcome when the user declines the package update.
- **Attempt 2**
  - One table, *Which roles get a wrapper (every host)*, now holds the shared outcomes. All five issues closed.
  - Evidence re-run (Leader): `VERIFIED`, 744 pass.
  - Reviewer: **FAIL**, 1 issue: "on Antigravity compare tier values" gives no wrappers when neither pick has a tier value; the CLI compares ids there.
- **Attempt 3**
  - The comparison sentence now matches `boundModel`; one sentence says how the rows combine. 13 CLI runs compared with the text.
  - Evidence re-run (Leader): `VERIFIED`, 744 pass.
  - Reviewer: **PASS**. The text and the CLI were compared on more than 20 rosters over the six hosts.
- **Forward pointer to T5:** the tenant table states that `--local` Antigravity writes `.agents/skills` (DD-9).
- **ADVISORY (recorded only):** the Antigravity `tools:` YAML list is not shown (older than this diff); the checklist names one of three causes of a missing Reviewer; the "are skipped" test matches the old wording only.
- **Spawns:** Implementer (`sonnet`) 26 calls, ended complete; Reviewer (`opus`) 23 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T4 — `--tool grok` — PASS

- **Date:** 2026-12-26 · **Attempts:** 2 · **Requirements:** FR-5; FR-6; NFR-1; NFR-2
- **Attempt 1**
  - Files: `bin/akili.js`, `scripts/ci/install-layout-regression.js`, new `test/install-grok.test.js`; menu, error, `all` and count pins in `init-pty`, `install-grokbot`, `akili-panel-cli-coverage`, `open-design-coverage`; `GROK_HOME` pinned to scratch in the other tests that install or detect.
  - Red first: `ERROR: --tool must be one of: claude, opencode, antigravity, codex, cursor, grokbot, both, all`, exit 1.
  - Falsifiers, in a scratch copy, all red: detection by the shared folder (4 tests, Codex-only and Cursor-only included); `$GROK_HOME` honored under `--local`; menu renumbered; the `grok` row counted as missing.
  - Evidence re-run (Leader): `VERIFIED`, 18 files green; `install --tool all --dry-run` exit 0, nothing written.
  - Reviewer: **FAIL**, 1 issue (NFR-2, FR-5 *Doctor*): on Windows the row probes `grok.cmd`, but the official installer writes `grok.exe`, so an installed grok reads `NOT FOUND`.
- **Attempt 2**
  - The row probes bare `grok` through the shell on Windows; other rows unchanged. Red first: `["grok.cmd",["--version"],true]` was the only probe. The test pins missed in the `"cursor"` consumer row now include grok (`install-akili-panel`, `akili-panel-cli-coverage`, `impeccable-vendor`, `install-stale-skills-gaps`, `video-production`, and the `install-grokbot` header).
  - Evidence re-run (Leader): `VERIFIED`, 19 files, 549 pass, 0 fail.
  - Reviewer: **PASS**. Own probes: 192 flag and environment combinations with 0 differences from Cursor; all 7 subsets of Codex, Cursor and Grok detect themselves; a real v2.53.0 home does not gain grok; seeded Grok config files keep bytes and times.
- **Leader note:** the "restart or open a new session" next-step line follows Cursor's; the design does not name it.
- **ADVISORY (recorded only):** `install --tool grok --commands-only` is auto-detected as `codex`, as Cursor's already is (design §7.4 accepts detection by resources alone); the *v2.53 home* test builds its home with the current CLI.
- **Not run here:** real Windows; `akili update` (forbidden in this run; the Reviewer used a stub npm).
- **Spawns:** Implementer (`sonnet`) 34 calls, ended complete; Reviewer (`opus`) 19 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`
- **Budget note:** authored 577 vs ~520 — the gate script (path notations) and the constitution's outcome table are larger than estimated; below the stop at 781. Review rounds 11 vs 18.

### T8 — `/akili-execute`, `/akili-test`, `/akili-audit` — PASS

- **Date:** 2026-12-26 · **Attempts:** 2 · **Requirements:** FR-11 *Agent instructions* (dispatch and audit)
- **Attempt 1**
  - Files: `.claude/commands/akili-{execute,test,audit}.md`, `test/model-routing-contract.test.js`.
  - Red first: 4 new tests failed. Falsifiers, both red: "no per-agent model binding" restored in either command.
  - Evidence re-run (Leader): `VERIFIED`, 11 files, 618 pass, 0 fail.
  - Reviewer: **FAIL**, 1 issue: *Antigravity wrapper gaps* called a Reviewer that routing skips by rule (cross-host, or equal to a kept Implementer file) a gap.
- **Attempt 2**
  - The paragraph now tests a missing wrapper against every Step 8E skip rule. Red first: `did not match /wrappers is no/`.
  - Evidence re-run (Leader): `VERIFIED`, 618 pass, 0 fail.
  - Reviewer: **PASS**. Each outcome compared with the CLI, the held host included.
- **ADVISORY (recorded only):** for a leftover Implementer file with a T2 pick that has no tier value, `--force` is not the fix; the CLI report says to change or remove the file.
- **Not proved here:** dispatch on the real hosts (live validation item 2, owner).
- **Spawns:** Implementer (`sonnet`) 14 calls, ended complete; Reviewer (`opus`) 12 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T5 — Antigravity discovery: installer and doctor — PASS

- **Date:** 2026-12-26 · **Attempts:** 2 · **Requirements:** FR-3; FR-4
- **Attempt 1**
  - Files: `bin/akili.js`, new `test/antigravity-discovery.test.js`. No existing expectation changed.
  - Red first: 11 of 19 new tests failed, for example the legacy-only doctor case `expected: 1, actual: 0`.
  - Falsifiers, in scratch copies, all red: any location accepted; `--fix` overwrites; old sibling rule → `['antigravity','codex']`; stale scan enters the shared root.
  - Compared with the real v2.53.0 CLI: 0 of its files lost, global 1,358 files identical, local gains only `./.agents/skills`. A v2.53 global home is `HEALTHY`; a local one exits 1 and `--fix` restores 61 entries.
  - Evidence re-run (Leader): `VERIFIED`, 23 files, 829 pass, 0 fail.
  - Reviewer: **FAIL**, 1 issue: `--fix` prints `FIXED` and exits 0 while the entry is still absent, when the skill folder is a link to a folder without `SKILL.md`, `SKILL.md` is a dangling link, or a regular file sits at the path. v2.53.0 repaired the first two.
- **Attempt 2**
  - Links to folders are followed, dangling links replaced, and `FIXED` is printed only after the discovery root is checked; otherwise `MISSING (not repaired: …)` and exit 1. Red first on all three states; falsifier (check removed) red.
  - Evidence re-run (Leader): `VERIFIED`, 23 files, 832 pass, 0 fail.
  - Reviewer: **PASS**. The other five tools print and install exactly as before, global and local.
- **Incident:** a probe of attempt 1 ran `doctor --fix --local` in this worktree after a failed `cd`, and wrote `./.gemini/` and `./.agents/skills/`. The worker removed both. Checked by the Leader: tree clean, personas byte-equal to the templates, no AKILI-owned file changed in the real host folders.
- **Decision, confirmed by the Reviewer:** a `--commands-only` local Codex install beside a local Antigravity one is not detected as Codex (design §7.4 sibling rule).
- **ADVISORY (recorded only):** doctor's repair hint and the install "Verify" line omit `--local` (older than this spec, but every v2.53 `--local` user will now see the hint, and following it writes to the global folder); a command folder that is itself a dangling link still aborts `--fix` with `ENOENT`, as in v2.53.0; the hint suggests `--fix` for an entry it just reported as not repairable; after `--local --commands-only`, deleting the legacy folders makes Codex detected.
- **Spawns:** Implementer (`sonnet`) 24 calls, ended complete; Reviewer (`opus`) 13 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`
- **Budget note:** authored 674 vs ~520, below the stop at 781; test 2,003 vs ~1,300; review rounds 15 vs 18.

### T9 — Human docs, `AGENTS.md`, `CHANGELOG` — PASS

- **Date:** 2026-12-26 · **Attempts:** 2 · **Requirements:** FR-2 *Written guidance*; FR-10 (docs clause); FR-11 *Docs*
- **Attempt 1**
  - Files: `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `.claude/README.md`, `CHANGELOG.md` `[Unreleased]`, `docs/{README,overview,flow,cli,model-routing}.md`, `docs/commands/{README,akili-constitution,akili-execute,akili-test,akili-audit}.md`, `docs/integrations/openseo.md`, `docs/plugins/akili-panel.md`, `docs/skills/impeccable.md`, `test/docs-overview.test.js`.
  - Red first: `## Install targets has 6 rows, expected 7`; `grok cli|\.grok/` counted 0 in `cli.md`, `flow.md` and `overview.md`.
  - Falsifiers, in a scratch copy: Grok CLI row removed → `docs-overview` red; "all six install targets" restored → shown by the §13.1 search.
  - Evidence re-run (Leader): `VERIFIED`, full suite, 127 files, 3,828 pass, 0 fail.
  - Reviewer: **FAIL**, 4 issues: (1) Grok CLI's T4 pick given as Opus, which is only its fallback; (2) "no tool misreads another's install" is false for a `--commands-only` Cursor or Grok CLI install, detected as Codex; (3) one member list in `CONTRIBUTING.md` lacked Grok CLI; (4) typing `/akili-<name>` on Antigravity and `/skills reload` stated without a source or mark.
- **Attempt 2**
  - All four fixed, the member-list search repeated over current docs.
  - Evidence re-run (Leader): `VERIFIED`, 87 files that read docs, 3,078 pass, 0 fail.
  - Reviewer: **PASS**. Released CHANGELOG sections byte-identical to `6ae9d96`.
- **Leader adjudication on issue 4:** `requirements.md` §4 records one observation (agy 1.6.4 expands `/akili-resume` to a skill call), so that sentence stands as observed; the App, the IDE, a full run and `/skills reload` are cited and marked "not run by AKILI".
- **Leader addition, `[advisory-grade]`:** grok loads `./.agents/skills` only in a trusted folder (observed by the Reviewer with `grok inspect --json`).
- **ADVISORY (recorded only):** some bullets of `docs/cli.md` for other hosts sit under *Antigravity wrappers*; the skill-root table of `.claude/skills/impeccable-bridge/SKILL.md` lacks Grok CLI and Antigravity's `./.agents/skills`.
- **Spawns:** Implementer (`sonnet`) 49 calls, ended complete; Reviewer (`opus`) 27 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T10 — Closing gate — PASS

- **Date:** 2026-12-26 · **Requirements:** NFR-1 to NFR-4; the final state of every FR
- **Tree:** `eae89d5`, clean. No code changed by this task. Checks run by the Leader, homes set to scratch folders.

| Check | Output |
|---|---|
| Full suite, 3 shards at once | 994 + 1,308 + 1,535 = 3,837 pass, 0 fail, 0 skipped (baseline 3,589) |
| Full suite, one process per file | 127 files, 3,828 pass, 0 fail. The 9 extra shard entries are helper and fixture files that `node --test` also picks up; every other test name is in both lists |
| `npm run verify:cli` | exit 0: `15 commands \| 46 skills \| 1 plugin \| 8 resources` |
| `npm run pack:dry-run` | exit 0: 562 files, 3.9 MB; no `.agents/`, fixture, `.env` or `dist/` entry |
| `git diff --check 6ae9d96 HEAD` | exit 0 |
| `install --tool all --dry-run` | exit 0, 0 files written |
| `install --tool all`, then `doctor --tool all` | exit 0 and exit 0; six tools `HEALTHY`, 0 missing |
| `scripts/ci/install-layout-regression.js` (CI step) | exit 0: `LAYOUT-IDENTICAL antigravity`, `FIXTURE OK` |
| `agy plugin validate`, the four generated wrappers inside a scratch plugin folder | `agents 4`, `✔ Validation passed`, exit 0 |
| Falsifier: Implementer wrapper with `model: gemini-4-neon-high` | `Invalid model tier gemini-4-neon-high. The loader skips this agent`, `agents 3`, exit 1 |
| `grok inspect --json`, scratch project | the four `akili-*` agents listed, source `<project>/.grok/agents/` |
| Real `~/.gemini`, `~/.grok`, `~/.agents`, `~/.claude/{commands,skills,akili,agents}`, `~/.codex/akili`, `~/.cursor/akili`: 94,182 files, path, size and time before and after | identical |

- **Earlier in the run:** three files there had changed: agy's own log under `~/.gemini/antigravity-cli/log/`, and two sync files of Claude Code under `~/.claude/skills/synced/`. None is an AKILI file. The log is named after an agy session started on 2026-12-25; whether a probe of this run also wrote to it is not known.
- **Not run here:** the four required CI legs, `CLI on <ubuntu|windows>-latest / Node <18|22>`. Windows behavior was checked by reading and by tests with Windows-style paths only.
- **Handed to the owner:** live validation 1 to 5 (`tasks.md` §5). P-2, P-11, P-12, P-16, P-17 and P-18 stay `UNVERIFIED`.
- **Also run:** `scripts/ci/install-symlink-probe.js` exit 0; `export-model-routing.js` then `--check` exit 0, revision 2, six hosts.
- **Window of the real-folder comparison:** 17:09:58 to 17:12:06. The per-file suite and the layout script ended later; the Reviewer's snapshots at about 17:16 and after its own agy and grok runs show the same three non-AKILI files and nothing else.
- **Reviewer (`opus`):** **PASS** on attempt 1, no issue. It repeated the cheap checks in its own scratch homes and compared every row with its raw output. Not covered by an automated test: the FR-10 clause on `.cursor/hooks.json` (text only), FR-11's frozen files (shown by `git diff`), real Windows, Linux and Node 18 runs, and the host behavior in the open rows.
- **Spawns:** Reviewer (`opus`) 16 calls, ended complete. No Implementer: the task changes no code.
- **Gate:** `auto-approved (pre-approved mode)`

## 3. Summary

All ten tasks are `[x]`, each with a Reviewer PASS. No HALT, no Pivot, no waiver, no skipped review.

| Measure | Actual | Estimate | Stop |
|---|---|---|---|
| Tasks | 10 | 10 | — |
| Authored lines | 679 | ~520 | 781 |
| Review rounds | 18 | 18 | 28 |
| Test lines | 2,008 | ~1,300 | none |
| Prose lines | 269 | ~260 | none |
| Copied lines | 968 | ~330 | none |

Budget note: authored lines are 31% over the estimate, below the stop. The causes are the relative-path handling of the gate script (T6) and the doctor repair cases (T5), both found in review.

Seven of the ten tasks failed at least one review (T1, T4, T5, T6, T7, T8, T9); T7 passed on its last allowed attempt.

**Open, for the owner:** live validation 1 to 5 (`tasks.md` §5) before a release, and the four CI legs.
