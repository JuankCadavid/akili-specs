# Tasks: Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/antigravity-grok-cli` |
| Budget (design §12) | 10 tasks · ~520 authored lines · 18 review rounds. Reported apart: ~1,300 test, ~260 prose, ~330 copied lines |
| PR strategy | Two PRs into `dev`, opened by the owner: PR 1 is T1 to T3 (registry, routing, wrappers); PR 2 is T4 to T10 (install, hook, texts). One PR with a commit per task also works; the parts are not released apart |
| `skip-eligible` tasks | none |
| Baseline | `e1df4d3`: 3589 tests pass, 0 fail |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-26. No task is `skip-eligible` |

## 2. Order

```text
T1 → T2
T1 → T3 → T7
T1 → T4 → T5
T6 → T7
T3, T4 → T8
T2, T5, T7, T8 → T9 → T10
```

T4 and T5 edit `bin/akili.js`; T6 and T7 edit `akili-constitution.md`. Neither pair runs at the same time.

## 3. Shared conventions

- Commit prefix `[SPEC:changes/antigravity-grok-cli]`. Local commits only: no push, PR, tag, release or publish.
- Tests first. The red is seen on the assertion and quoted in `execution.md`. Falsifiers run in a scratch copy, never in this worktree.
- Every test and probe sets `HOME`, `USERPROFILE`, `GROK_HOME`, `CODEX_HOME`, `CURSOR_CONFIG_DIR` and `AKILI_OFFLINE=1`. Nothing writes to the real `~/.gemini`, `~/.grok`, `~/.claude` or `~/.agents`.
- `.claude/templates/legacy/**` and `test/fixtures/routing-legacy-2.50/**` are never edited.
- Full suite: shards run at the same time (`node --test --test-shard=1/3`, `2/3`, `3/3`). Every shard passes, and the totals add up to at least 3589.
- Rules are cited by name, never by line number (KZ-005).
- Reds below were observed on 2026-12-26 in scratch homes, on code equal to `e1df4d3`.

## 4. Tasks

### T1 — `grok` host: registry, contract, rendering, wrapper

- **Status:** [x] · **Size:** L · **Depends on:** none
- **Requirements:** FR-7 (both scenarios); FR-8 *Five-host file*, *Six-host file*, *Other hosts*
- **Design:** §5.1, §5.2, §7.2, §7.3; DD-4, DD-5, DD-7; P-4, P-5, P-14, P-18, P-19
- **Scope:** `bin/routing.js`, `bin/model-registry.js`, `.claude/templates/model-registry.json` (host, `revision` 2, `updatedAt`), the Cursor and Grok CLI paragraph of `model-routing.section.md`, the registry table of `docs/model-routing.md` (the drift test compares them), `test/routing-grok.test.js`, and the existing tests that pin the host set.
- **Backend route:** lead `software-architect`; support `none — project conventions`; test-first
- **Verification:** `node --test test/routing-grok.test.js test/model-registry.test.js test/registry-source.test.js test/registry-drift.test.js test/model-routing-contract.test.js test/routing*.test.js test/docs-overview*.test.js test/export-model-routing.test.js`
- **Falsifier:** require `grok` in the validator → the five-host test goes red. Make any one of the other five optional → that host's case goes red (run for all five). Render from a fixed host list → the v2.50 fence tests go red. Give another role a `tools:` line → the wrapper test goes red. Drop the merge fill → the five-host run has no Grok column.
- **Red run:** `akili routing --hosts grok --yes` → ``ERROR: --hosts: unknown host `grok` — accepted: claude, opencode, antigravity, codex, cursor``
- **Disqualifier:** an invalid-`grok` test that fails for another field: each fixture is the valid file with one change, and the test checks the field path named in the reason.
- **Consumers:** the `"cursor"`, `/grok/i`, `HOST_KEYS`, `Codex | Cursor` and `revision` rows of design §13.1. `docs-overview.test.js` and `docs-overview-contract.test.js` are narrowed to `grokbot`.
- **Review:** `full`. Trust boundary and shared data contract.
- **Done:** four wrapper files with packaged ids; Reviewer ≠ Implementer; the `cursor` host's data and files unchanged; every host flag and the wizard accept `grok`; `--json` has the entry; falsifiers seen red.
- **Skills:** `tdd`, `software-architect`

### T2 — Upgrade and compatibility

- **Status:** [x] · **Size:** M · **Depends on:** T1
- **Requirements:** FR-8 *Publishing*, and both file shapes end to end, remote and cached; FR-9 (all)
- **Design:** §4, §5.2, §5.3, §9; DD-3, DD-6; P-3, P-6
- **Scope:** `test/fixtures/routing-2.53/**`, written by `akili routing` from tag `v2.53.0` with the command recorded beside it; upgrade tests from v2.50 and v2.53; five-host and six-host remote and cache tests; `scripts/export-model-routing.js` only if a test shows it needs a change.
- **Backend route:** lead `software-architect`; support `none — project conventions`; test-first
- **Verification:** `node --test test/routing-grok.test.js test/routing-remote.test.js test/routing-remote-coverage.test.js test/export-model-routing.test.js`; once, by hand, the v2.53.0 validator from the tag on the exported file, result quoted.
- **Falsifier:** change one byte inside a fixture fence → the untouched-fence test goes red. Bypass the fence state check → the hand-edited test goes red. Select `grok` by default → the answers test finds `.grok/`. Add `wrapperModel: "inherit"` to a packaged model → the compatibility test goes red.
- **Red run:** a project written by the real v2.53.0 CLI, re-run with today's code: `grep -c 'Grok CLI' AGENTS.md` → `0`
- **Disqualifier:** a fixture written by hand or by the new code; a second-run test that compares only the fence and not every file.
- **Consumers:** `/akili-constitution` Step 8C (→ T7).
- **Review:** `full`. Existing projects depend on it.
- **Done:** v2.50 and v2.53 fences regenerate with exit 0 and an unchanged second run; bytes outside the fence identical; edited fences refused and identical; answers kept and no `.grok/`; both file shapes accepted by `--check`; the v2.53.0 result recorded.
- **Skills:** `tdd`

### T3 — Antigravity Leader and Reviewer wrappers

- **Status:** [x] · **Size:** M · **Depends on:** T1
- **Requirements:** FR-1 (all); FR-2 (both)
- **Design:** §7.1; DD-1, DD-2, DD-3; P-1, P-2; reversion row 2
- **Scope:** wrapper planning and its report lines in `bin/routing.js`; the Antigravity paragraph of `model-routing.section.md`; tests in `test/routing.test.js` and `test/routing-io.test.js`.
- **Backend route:** lead `software-architect`; support `none — project conventions`; test-first
- **Verification:** `node --test test/routing.test.js test/routing-io.test.js test/routing-remote.test.js test/routing-rebaseline-coverage.test.js`, with a test over all 4,095 packaged roster subsets.
- **Falsifier:** search T3 candidates only → the Neon High, Helium Medium, Hydrogen Medium test goes red. Drop the "differs from the Implementer" condition → the subset test reports a collision. Write the Leader from its tier value → the Helium roster test goes red. Remove a report line → its test goes red.
- **Red run:** ``Antigravity Leader: no wrapper — `gemini-4-neon-high` has no Antigravity wrapper model (flash | pro)``, and the same for the Reviewer; `.agents/agents` holds only `akili-implementer` and `akili-tester`.
- **Disqualifier:** a subset test whose expected value comes from the function under test. It asserts properties: values differ, none is a model id, and one added model of the advised family gives a Reviewer.
- **Consumers:** the `has no Antigravity wrapper` row of design §13.1; `test/routing.test.js` cases that expect no Leader.
- **Review:** `full`. Author ≠ auditor.
- **Done:** the values of FR-1's table; files on disk kept without `--force`; the Reviewer compared with the Implementer on disk; a newer five-host remote gives the same four wrappers; the fence paragraph states the rule without naming Neon as the wrapper's model.
- **Skills:** `tdd`

### T4 — `--tool grok`

- **Status:** [x] · **Size:** L · **Depends on:** T1
- **Requirements:** FR-5 (all); FR-6 (all); NFR-1, NFR-2
- **Design:** §6, §7.4 *Grok CLI in doctor*; DD-10; P-14, P-20
- **Scope:** `bin/akili.js` (target entry, flags, help, tool lists, `init`, detection list, environment row, next steps); `scripts/ci/install-layout-regression.js`; `test/install-grok.test.js`; existing tests that pin "all five".
- **Backend route:** lead `none — project conventions`; test-first
- **Verification:** `node --test test/install-grok.test.js test/install-cursor.test.js test/install-grokbot.test.js test/init-pty.test.js test/docs-overview.test.js test/install-akili-panel.test.js`; `node bin/akili.js install --tool all --dry-run`
- **Falsifier:** detect grok by the shared skill folder → the Codex-only and Cursor-only detection tests go red. Honor `$GROK_HOME` under `--local` → its test goes red. Renumber the menu → the 1-to-8 test goes red. Let the `grok` binary row count as missing → the exit-code test goes red.
- **Red run:** `akili install --tool grok` → `ERROR: --tool must be one of: claude, opencode, antigravity, codex, cursor, grokbot, both, all`, exit 1
- **Disqualifier:** a doctor test on a machine that has `grok` on `PATH`: the test sets its own `PATH`, with and without a stub.
- **Consumers:** the `All five`, `ALL_TOOLS` and `"cursor"` rows of design §13.1.
- **Review:** `full`. It writes to users' home folders.
- **Done:** a listing of the scratch home shows only `~/.agents/skills` and `~/.grok/akili`; a file-tree comparison shows no other change under the Grok home; each pairwise detection case passes, a five-tool v2.53 home included.
- **Skills:** `tdd`

### T5 — Antigravity discovery: installer and doctor

- **Status:** [x] · **Size:** M · **Depends on:** T4
- **Requirements:** FR-3 (all); FR-4 (all)
- **Design:** §7.4; DD-8, DD-9, DD-12; P-7, P-8, P-12, P-13; reversion row 1
- **Scope:** `bin/akili.js` (local shared root, discovery root, doctor presence rule and `--fix`, Codex sibling rule, cleanup and stale scan, next steps, labels); `test/antigravity-discovery.test.js`.
- **Backend route:** lead `none — project conventions`; test-first
- **Verification:** `node --test test/antigravity-discovery.test.js test/install-stale-skills.test.js test/install-cursor.test.js test/finops-suite-b-gaps.test.js test/social-marketing-install.test.js test/akili-review-contract-coverage.test.js`
- **Falsifier:** accept any location in doctor → the legacy-only test goes red. Let `--fix` overwrite → the kept-bytes test goes red. Restore the old sibling rule → Codex is detected. Let the stale scan enter the shared root → a retired-name folder placed there disappears.
- **Red run:** with one command only in `antigravity/global_workflows`, doctor prints `OK akili-quick.md`. After `install --tool antigravity --local` there is no `./.agents`. With Antigravity's local files and one skill in `./.agents/skills`: `Auto-detected installed target(s): antigravity, codex`
- **Disqualifier:** a legacy-only fixture in `~/.gemini/config/global_workflows`: AKILI never wrote there, so doctor says `MISSING` today too, and the test proves nothing.
- **Consumers:** the `global_workflows` row of design §13.1.
- **Review:** `full`. Shared folders and a removed acceptance rule.
- **Done:** every v2.53 file still written, by comparison with a v2.53 file listing; a v2.53 global install has nothing `MISSING`; a v2.53 local one is repaired by `--fix`; full and `--commands-only` local installs detect Antigravity only; custom targets write nothing outside.
- **Skills:** `tdd`

### T6 — Gate script for Grok

- **Status:** [x] · **Size:** M · **Depends on:** none
- **Requirements:** FR-10 (all; the docs clause is T9's)
- **Design:** §7.5; DD-11, DD-14; P-9, P-11, P-21
- **Scope:** Step 8F of `akili-constitution.md` (script, host table row, no Cursor hook file, folder trust, refresh note); `test/tasks-gate.test.js`.
- **Backend route:** lead `none — project conventions`; test-first
- **Verification:** `node --test test/tasks-gate.test.js`, which extracts the script from the shipped command file.
- **Falsifier:** drop each path key, each normalization rule, the truncation rule and each missing-text rule, one at a time → its own case goes red. Apply the grok rules to every payload → the unchanged-decisions table goes red.
- **Red run:** a grok payload with `path` and a new `[x]`: exit 0 for `search_replace` and `write`. `docs/./specs/…` and `docs//specs/…` with a new `[x]`: exit 0. `file_path` with no new `[x]`: exit 2, "unrecognized tool".
- **Disqualifier:** a deny caused by a missing `execution.md` where the case is about reading the payload: each deny case has a `PASS` on disk, and the test checks the message.
- **Consumers:** the `tasks-gate` row of design §13.1.
- **Review:** `full`. It is a guard; a mistake is silent.
- **Done:** a decision table for the existing hosts, recorded before the change, is identical after it; every notation of FR-10 has an allow, a deny and a deny-then-`PASS` case; Windows notations are string cases that run on every system. The cases include a `cwd` with backslashes and a bare `tasks.md` (M-1, not re-judged, so its red and green are both quoted), and a `file://` URL with `%20` for a file that is not `tasks.md`, which is allowed.
- **Skills:** `tdd`

### T7 — `/akili-constitution` Steps 7, 8C and 8E

- **Status:** [x] · **Size:** M · **Depends on:** T3, T6
- **Requirements:** FR-11 *Agent instructions* (templates, six hosts, fallback table)
- **Design:** §7.6 *Step 8E on Antigravity*, §7.1, §7.3
- **Scope:** `akili-constitution.md` outside Step 8F: template lookup, host question, fallback table, Antigravity and Grok wrapper bullets. Step 8F belongs to T6.
- **Backend route:** `none — command text`
- **Verification:** `node --test test/model-routing-contract.test.js test/routing-rebaseline-coverage.test.js test/registry-drift.test.js`, plus a new test that compares the fallback table's columns with the CLI's header.
- **Falsifier:** remove one column from the fallback table → the comparison goes red. Restore the "Leader and Reviewer are skipped" sentence → its absence test goes red.
- **Red run:** the fallback table has no Grok CLI column. The file's single match for `grok cli|\.grok/` is not in Step 8C or 8E.
- **Disqualifier:** a comparison with a column list written in the test. It uses the CLI's rendered header.
- **Consumers:** the `Codex | Cursor`, `no wrapper` and `all five` rows of design §13.1.
- **Review:** `checklist`, two rounds expected. Rules text.
- **Done:** a reader with only this file writes the same files as the CLI for Antigravity and Grok CLI; no remaining sentence says those Antigravity roles are skipped.
- **Skills:** `cognitive-doc-design`

### T8 — `/akili-execute`, `/akili-test`, `/akili-audit`

- **Status:** [x] · **Size:** S · **Depends on:** T3, T4
- **Requirements:** FR-11 *Agent instructions* (dispatch and audit clauses)
- **Design:** §7.6; P-10, P-17
- **Scope:** the Antigravity and Grok CLI dispatch bullets of `akili-execute.md` and `akili-test.md`; *Model Registry Drift* and *Antigravity wrapper gaps* of `akili-audit.md`. One task for three files, because it is about six short edits that must say the same thing.
- **Backend route:** `none — command text`
- **Verification:** `node --test` over the test files that name these commands (`grep -rlE 'akili-(execute|test|audit)\.md' test`), plus presence tests for the new bullets.
- **Falsifier:** restore "no per-agent model binding" in either command → its absence test goes red.
- **Red run:** `grep -rn 'no per-agent model binding' .claude/commands` → one line in each of `akili-execute.md` and `akili-test.md`. `grep -ciE 'grok cli|\.grok/'` → 0 in all three files.
- **Disqualifier:** presence tests prove wording, not dispatch. Dispatch is live validation item 2.
- **Consumers:** the `contradict the registry` and `.cursor/agents` rows of design §13.1.
- **Review:** `checklist`, two rounds expected. Rules text.
- **Done:** per-role fallback stated for both hosts; the audit accepts exactly the FR-1 values and still flags a Reviewer on `inherit` or on the Implementer's value.
- **Skills:** `cognitive-doc-design`

### T9 — Human docs, `AGENTS.md`, `CHANGELOG`

- **Status:** [x] · **Size:** M · **Depends on:** T2, T5, T7, T8
- **Requirements:** FR-2 *Written guidance* in `docs/`; FR-10 *No Cursor hook file for Grok* (docs clause); FR-11 *Docs*
- **Design:** §7.7, §5.3, §9; DD-13; the open rows of §13
- **Scope:** the files of design §7.7 and the count rows of §13.1.
- **Backend route:** `none — docs`
- **Verification:** `node --test test/docs-overview.test.js test/docs-overview-contract.test.js test/registry-drift.test.js`; the searches of design §13.1, every hit read.
- **Falsifier:** leave one "six install targets" or "all five" as a current count → the search shows it. Remove the `grok` row from the target table → `docs-overview.test.js` goes red.
- **Red run:** `grep -ciE 'grok cli|\.grok/'` → 0 in `docs/cli.md`, `docs/flow.md` and `docs/overview.md`. `CONTRIBUTING.md` says "six install targets" twice.
- **Disqualifier:** a clean search alone: released `CHANGELOG` sections and archived specs keep their old counts and are not edited.
- **Consumers:** none beyond the tests above.
- **Review:** `checklist`. Docs, with claims about other vendors' tools.
- **Done:** `grok`, `grokbot` and `cursor` separated in one table; Antigravity paths per surface; hook load errors and the switch explained; the hook on Windows marked unverified, with `GROK_SHELL=bash` named; script refresh and team-upgrade notes present; every unobserved host behavior marked unverified; `[Unreleased]` covers each user-visible change.
- **Skills:** `cognitive-doc-design`

### T10 — Closing gate

- **Status:** [x] · **Size:** S · **Depends on:** T9
- **Requirements:** NFR-1 to NFR-4; the final state of every FR
- **Design:** §12, §13
- **Scope:** no feature code. Fixes for a failure go back to the owning task.
- **Backend route:** `none — verification`
- **Verification:** the full suite in shards; `npm run verify:cli`; `npm run pack:dry-run`; `git diff --check`; `install --tool all --dry-run` and `doctor --tool all` in a scratch home; `agy plugin validate` on the four generated wrappers; `grok inspect --json` in a scratch project with the four Grok wrappers.
- **Falsifier:** a wrapper with a model id → `agy plugin validate` prints `Invalid model tier`.
- **Red run:** n/a: this task adds no behavior.
- **Disqualifier:** a total under 3589; a file change under the real `~/.gemini`, `~/.grok`, `~/.claude` or `~/.agents` caused by a check.
- **Consumers:** none.
- **Review:** `checklist`.
- **Done:** outputs quoted in `execution.md`; the CI-only Windows and Linux legs listed as not run locally; the open rows handed to the owner.
- **Skills:** `none — project conventions`

## 5. Live validation (owner)

These facts cannot be settled here without writing to the real host folders. They do not block execution. They should be settled before a release.

| # | Check | Settles | If it fails |
|---|---|---|---|
| 1 | In `agy`, start on Neon and call the Implementer and the Reviewer wrapper; note the model each reports | P-2 (High) | FR-1's separation needs other values: Pivot |
| 2 | In `grok`, spawn the AKILI Reviewer and Implementer; note each model, and whether the Reviewer can write a file. Repeat with only `.claude/agents` present | P-18 (High), P-16, P-17 | Docs caveat, or another way to bind the model |
| 3 | In `grok`, in a trusted project with the new hook: edit any file, then a spec's `tasks.md` without and with a new `[x]` | P-11 (High) | The message names the keys tried; add the real one |
| 4 | In the Antigravity IDE, remove one command from `antigravity/global_workflows` and look for it | P-12 (Low) | Nothing: the folders are still written |
| 5 | After the release, publish the exported six-host file | FR-8 | Clients keep the package's data |

## 6. Coverage

| Requirement | Scenario → task |
|---|---|
| FR-1 | *Packaged roster*, *No separate tier*, *Hydrogen outside the T3 list*, *No T2 and T3 split at all*, *Existing files*, *Remote registry* → T3 |
| FR-2 | *Wrapper differs from the table* → T3; *Written guidance*: fence → T3, docs → T9 |
| FR-3 | *Global install*, *Local install* ("must NOT make a later run detect Codex, Cursor or Grok CLI" and "cleanup must NOT touch that shared folder" included), *Custom target* → T5 |
| FR-4 | *Only legacy workflows* ("must NOT change a file that already exists" included), *Missing legacy workflow*, *Existing v2.53 install* → T5 |
| FR-5 | *Install* ("must NOT write any other file under the Grok home" included), *Doctor*, *Unknown tool name* → T4 |
| FR-6 | *All* ("NOT on Grok Bot" included), *Init*, *Detection* → T4 |
| FR-7 | *Wrappers* ("`claude-sonnet-5-6` must NOT be in the packaged roster" included), *Everywhere a host is accepted* → T1 |
| FR-8 | *Five-host file*, *Six-host file* → T1 (rules), T2 (end to end); *Other hosts* → T1; *Publishing* → T2 |
| FR-9 | *Untouched fence*, *Hand-edited fence*, *Answers without grok* → T2 |
| FR-10 | *Edit without a new `[x]`*, *New `[x]`*, *Unreadable payload* ("must NOT change" included) → T6; *No Cursor hook file for Grok*: step → T6, docs → T9 |
| FR-11 | *Agent instructions*: constitution → T7, dispatch and audit → T8; *Docs* → T9 |
| NFR-1 to NFR-4 | T4 (NFR-1, NFR-2), every test task (NFR-4), T10 (all) |

Ledger rows with an owner here: P-2, P-11, P-12, P-16, P-17, P-18 → §5.

## 7. Follow-ups, not in this spec

| Item | Why not here |
|---|---|
| The gate script lets `docs/./specs/…` and `docs//specs/…` through for Claude Code, Codex and Cursor too | FR-10 keeps those hosts' decisions unchanged. It needs its own Bug proposal |
| Duplicate Antigravity skill folders | Removal is a non-goal (design DD-12); P-12 first |
