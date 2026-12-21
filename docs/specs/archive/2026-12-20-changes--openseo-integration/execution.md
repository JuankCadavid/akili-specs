# Execution Log: OpenSEO integration

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/openseo-integration` |
| Approval Mode | gated |
| Branch / worktree | `feat/openseo-integration` / `openseo-integration` |
| Leader model | Opus 5.5 (T1) |
| Implementer / Reviewer | `sonnet` (T2) / `opus` (T3) through general-purpose subagents seeded with `.agents/` personas. No Step 8E wrappers exist in this repo |
| Personas | `.agents/` copied from the main checkout (it is gitignored), then `node bin/akili.js doctor --agents --fix --allow-branch` was run on 2026-12-20. After the fix, the only remaining state was `CUSTOM-EDITED delegation` in `leader.md` (the maintainer's call) |
| Budget (design §12) | 11 tasks · about 2,150 LOC · 22 review rounds |

## Task Execution History

### T1: Bundle the four skills with provenance (FR-1, FR-2, NFR-4)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 2 |
| Requirements covered | FR-1 (adaptation table A1–A4, *Identifiers kept*: written), FR-2 (file table, *Attribution complete*: written), NFR-4 (`-text` lines) |
| Skills / effort | none; `medium`, then `high` for attempt 2 (the effort bump on FAIL) |

**Attempt 1**

| Field | Value |
|---|---|
| Files changed | `.claude/skills/{seo-project-setup,openseo-audit,seo-report,ai-visibility-audit}/{SKILL.md,LICENSE,NOTICE,UPSTREAM.md}` (16 new), `.gitattributes` (+11 lines: a comment and 4 `** -text` lines) |
| Upstream re-verify | `shasum -a 256` of the staged `LICENSE` and the 4 `SKILL.md` files: all 5 equal design §5 |
| Red run (observed) | `grep -c 'skill: "seo-audit"' .claude/skills/openseo-audit/SKILL.md` before the copy printed `ugrep: warning: .claude/skills/openseo-audit/SKILL.md: No such file or directory` |
| Implementer verification | Removing the A2 block and reversing A1/A3/A4 with `sed` gave an empty `diff` against upstream for all 4. `grep -n 'skill: "seo-audit"'` → `29:` (1 line). `grep -c "openseo.so/docs/skills/seo-audit"` → `1`. No CR bytes. Ruby `YAML.safe_load` parses all 4 frontmatters (`bin/akili.js` has no frontmatter parser) |
| Falsifier (observed) | On a scratch copy, A3 applied to every `seo-audit` occurrence (tag included) → `grep -c 'skill: "seo-audit"'` = `0` |
| Interim reds (expected, fixed in T3) | `test/install-cursor.test.js` (file count, doctor exit 0); `test/install-akili-panel.test.js` (skill count); `test/akili-panel-catalog.test.js` (catalog missing the new folders, per-binding counts). `test/akili-panel-flow.test.js` was green at the time. The Implementer reported counts of 418 files and 49 skills; four stray folders inflated them (see Issues) |
| Evidence re-run (Leader, inline) | VERIFIED. All 4 reversal diffs `EMPTY`. Identifier greps `29:…` and `1`. Every `LICENSE` has the single hash `c23e0aa0…0f06`. `shasum -c` of each `UPSTREAM.md` shipped block → `OK` for every file |
| Reviewer verdict | **FAIL**. The verbatim report was relayed to attempt 2. Issue 1: the A3 entry in `seo-project-setup/NOTICE` and `UPSTREAM.md` said "line 159 of `SKILL.md`" and dropped "upstream". The shipped file's pointer is at line 167 after A2. Violated: `requirements.md` FR-1 A3 row ("upstream line 159"), FR-2 `NOTICE` row (verbatim), KZ-002 |
| runtime events | none |

**Attempt 2**

| Field | Value |
|---|---|
| Files changed | `.claude/skills/seo-project-setup/NOTICE` (A3 line), `.claude/skills/seo-project-setup/UPSTREAM.md` (A3 line + shipped `NOTICE` hash `15d45e87…` → `fb2e66852a136e7de0b16448e1f1d8a093910308e43c993178f3a54fde5cd3d2`) |
| Implementer verification | `sed -n 167p` of the shipped file → `` - `openseo-audit`: when the site already exists… ``. `sed -n 159p` of upstream → `` - `seo-audit`: when the site already exists… ``. `shasum -c` of the shipped block → `SKILL.md: OK`, `LICENSE: OK`, `NOTICE: OK` |
| Evidence re-run (Leader, inline) | VERIFIED: the same `shasum -c` gave all `OK`; the A3 text appears at `NOTICE:38` and `UPSTREAM.md:32`. A `diff` of the attempt 1 and attempt 2 full diffs shows only those 3 lines changed |
| Reviewer verdict | **PASS**: "Attempt 2 fixes issue 1 and adds no regression." The Reviewer re-ran `shasum -c` on all 4 folders' shipped blocks (all OK) and found no CR bytes |
| runtime events | none |

**spawns:** Implementer 20 calls, 91,976 tokens, ended complete; Reviewer 8 calls, 94,371 tokens, ended complete (FAIL); Implementer (resumed) 1 call, 94,826 tokens, ended complete; Reviewer (resumed) 1 call, 96,959 tokens, ended complete (PASS). Token figures are as reported by the host, cumulative per resumed agent.

**ADVISORY (Reviewer, attempt 1; recorded, not actioned):**
- READABILITY: the four `NOTICE` files open with "vendored third-party work, used under its original MIT license", while DD-1 names the category *adapted third-party with provenance*. Wording only.
- RISK: the `.gitattributes` comment names "the openseo contract test", which is not yet written (T2). Check that the name matches `test/openseo-bundle.test.js` when T2 lands.

**Decisions made:**
- The A3 entry is written as "upstream line 159 (line 167 of the shipped `SKILL.md`)". The FR-1 row reads "upstream line 159"; design §5 reads "`seo-project-setup/SKILL.md` line 159". This is no spec edit: both refer to the upstream line.
- Each `UPSTREAM.md` shipped block lists `SKILL.md`, `LICENSE` and `NOTICE`. `UPSTREAM.md` cannot hash itself.
- `UPSTREAM.md` Path is written as `skills/<name>/` of plugin `openseo` (the staged tree has no `plugin/` prefix). Vendored date: 2026-12-20.
- The task Verification quoted the `skill: "seo-audit"` tag at line 21 (the upstream line). It is at line 29 of the shipped file, after A2. This is a line-number note; the grep count of 1 is what the task checks.

**Issues encountered:**
- A zsh word-splitting slip in the Implementer's first copy loop created four untracked folders named `<name> <upstream-name>`, each holding only an upstream `LICENSE`. The permission system denied the Implementer's `rm`. The Leader inspected them (`ls -la`: one `LICENSE` each) and removed them by exact path. They are not in the diff.

**Running totals (budget check):** tasks 1 of 11; LOC about 1,012 of about 2,150 (16 files at 1,001 lines plus 11 `.gitattributes` lines); review rounds 2 of 22. There is no tripwire yet. One category runs over its estimate: vendored bytes plus provenance are about 1,001 lines against about 715 estimated (upstream `SKILL.md` plus `LICENSE` about 629 with A2, against about 515; `NOTICE` plus `UPSTREAM.md` 372, against about 200).

**Final verification:** PASS (attempt 2).

### T2: Hash lock and provenance test (FR-1, FR-2, FR-3, NFR-1, NFR-4)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 2 |
| Requirements covered | FR-1 (*Locked bytes*, *Identifiers kept* through the upstream hash, *Hand edit caught*), FR-2 (*Attribution complete*, file-table content), FR-3 (*No diff*: core hashes, no OpenSEO reference), NFR-1 (no network, no `docs/specs/` or `/tmp` read), NFR-4 |
| Skills / effort | `tdd`; `medium`, then `high` for attempt 2 |

**Attempt 1**

| Field | Value |
|---|---|
| Files changed | `test/openseo-bundle.test.js` (new, 9 tests) |
| Red run (observed) | A scratch copy with one shipped hash zeroed: `not ok 1 - 1. each shipped file matches its locked sha256 (raw bytes)`, `expected: '0000…0000'`, `actual: 'c9812051ca330222bda9ad6b94a040e93dd9d5f4cdfb283a49cadb699bced6f1'` |
| Falsifiers (observed, reverted) | (a) a space appended to `seo-report/SKILL.md` gave `seo-report/SKILL.md differs from its shipped hash`; (b) the `ai-visibility-audit` prefix changed to `Requires OpenSEO MCP.` gave `ai-visibility-audit A4: occurrence not found`; (c) line 10 of core `seo-audit/SKILL.md` deleted gave `core seo-audit/SKILL.md differs from baseline` |
| Implementer verification | `node --test test/openseo-bundle.test.js` passed 9 of 9. `npm test` gave `# tests 2901`, `# pass 2854`, `# fail 47`. The failures are in akili-panel-catalog, akili-panel-cli-coverage, docs-overview, install-akili-panel, install-cursor and install-grokbot: the 41→45 count and enumeration readers owned by T3 and T9 |
| Evidence re-run (Leader, inline) | VERIFIED: 9 of 9 pass; the tree holds only the new file |
| Reviewer verdict | **FAIL**, 3 issues (relayed verbatim): (1) `.gitattributes` was split on `"\n"` and breaks on the Windows `core.autocrlf=true` legs (NFR-4, NFR-5); (2) the FR-2 file-table content of `NOTICE` and `UPSTREAM.md` was pinned only by T1-derived hashes, a snapshot (FR-2, coverage row "T1 writes, T2 asserts", KZ-changes--gate-falsifiability-2); (3) NFR-1 "no network call" was not asserted |
| runtime events | none |

**Attempt 2**

| Field | Value |
|---|---|
| Files changed | `test/openseo-bundle.test.js` (287 lines, 12 tests) |
| Changes | A `hasLine` helper splits on `/\r?\n/`, and new test 7b covers CRLF content. Assertion 10 checks the `NOTICE` holder, license, source, pin, tag, plugin version, A2 block verbatim, the per-folder A1/A3/A4 rows and the exact non-affiliation sentence. Assertion 11 checks the `UPSTREAM.md` rows. Assertion 9 now rejects `http`, `https`, `net`, `dns` and `child_process` loads, and any `fetch(` call |
| Falsifiers (observed, reverted) | (i) a `"\n"` split in a scratch copy gave `not ok 8 - 7b. hasLine tolerates CRLF content`; (ii) deleting the last line of `seo-report/NOTICE` gave `seo-report/NOTICE lacks the non-affiliation statement`; (iii) `require("https")` in a scratch copy gave `source loads the https module` |
| Evidence re-run (Leader, inline) | VERIFIED: 12 of 12 pass. The Leader repeated falsifier (ii) and got `error: 'seo-report/NOTICE lacks the non-affiliation statement'` (`# fail 2`, assertions 1 and 10). It was reverted with `git checkout`; the tree holds only the test file |
| Reviewer verdict | **PASS**: "Attempt 2 fixes all three issues from attempt 1 without breaking anything or claiming more than the spec says." |
| runtime events | none |

**spawns:** Implementer 14 calls, 100,997 tokens, ended complete; Reviewer 6 calls, 92,446 tokens, ended complete (FAIL); Implementer (resumed) 3 calls, 109,851 tokens cumulative, ended complete; Reviewer (resumed) 2 calls, 99,851 tokens cumulative, ended complete (PASS).

**ADVISORY (Reviewer; recorded, not actioned):**
- RELIABILITY: assertion 9 misses a segmented `path.join(ROOT, "docs", "specs")` and `"/private/tmp"`. Its `//` line-strip also drops whole lines that hold URLs. NFR-1 holds today: the test reads only `.claude/skills/`, `.gitattributes` and itself.
- READABILITY: *Identifiers kept* is pinned only through the upstream hash in assertion 2. An explicit presence check would name the identifier in the failure message.
- READABILITY: the tests are declared out of number order (7, 7b, 10, 11, 8, 9).
- RELIABILITY: `"| License | MIT"` is a prefix match and would accept `MIT-0`.

**Decisions made:** `UPSTREAM.md` cannot hash itself, so assertion 6 parses its blocks against the hard-coded values instead of hashing the file.

**Issues encountered:** a second background `npm test` the Implementer started timed out. Its output was not used.

**Running totals (budget check):** tasks 2 of 11; LOC about 1,299 of about 2,150 (T1 about 1,012, T2 287); review rounds 4 of 22. There is no tripwire. Tests are estimated at about 1,000 LOC across T2, T4, T5–T8 and T9, and 287 is spent so far.

**Final verification:** PASS (attempt 2).

### T3: Counts, catalog and fixtures (FR-11 *Inventory*: totals and catalog)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 1 |
| Requirements covered | FR-11 *Inventory*: THEN (45 everywhere in the test and CLI-docs readers), AND (`SKILL_FILE_EXPECTED` +16), AND (catalog `conditional`) |
| Skills / effort | none; `medium` |
| Files changed | `.claude/skills/akili-panel/hooks/flow.mjs`, `docs/cli.md`, `test/akili-marketing-docs.test.js`, `test/akili-panel-cli-coverage.test.js`, `test/akili-panel-flow.test.js`, `test/diagram-design.test.js`, `test/fixtures/doctor-codex-baseline.txt`, `test/install-akili-panel.test.js`, `test/install-cursor.test.js` (+49 / −40) |
| Red run (observed) | Before the edits, `install-cursor.test.js` test 1 failed on `414 !== 398` (4 skills × 4 files = 16) |
| Grep re-run | Every P-13 listed hit became 45. The 6 hand-removed hits are unchanged (`CHANGELOG.md:11`, `akili-security-command.test.js:222`, `install-stale-skills.test.js:344-345`, `geo.md:41`, `structure.md:67`, `vercel…/AGENTS.md:44`). Hits not in the design, all fixed and recorded: `Skills (40)` → 44 at `akili-panel-flow.test.js:1615` (45 minus kaizen); hybrid `\| 42 skills \|` → 46 at `akili-panel-cli-coverage.test.js:537`; the slice `at + 13` → `at + 17` at `akili-panel-flow.test.js:1544,1546`; the `install-cursor` comments `15 + 41 = 56` → `15 + 45 = 60` and "40 top-level" → 45 (the old 40 was already stale); the codex fixture summary `ok 64` → `ok 68` |
| Falsifier (observed, reverted) | `seo-report` removed from `SKILL_CATALOG` gave `not ok 1 - FR-5 every skill folder is in the catalog with the same binding` / `skills missing from SKILL_CATALOG: seo-report` |
| Implementer verification | The verification set passed 519 of 519. `npm test` passed 2902 of 2904. The 2 failures are in `test/docs-overview.test.js`, `(a) … missing row for skill ai-visibility-audit` and `(c) docs/skills/README.md Skill Inventory has one row per skill`. They are owned by T9 (docs rows), expected interim red |
| Evidence re-run (Leader, inline) | VERIFIED: the verification set passed `# tests 519`, `# pass 519`, `# fail 0` |
| Reviewer verdict | **PASS** (checklist): "T3 meets the design (§11 P-13 to P-16) and FR-11 *Inventory*." Each derived value was re-checked against what it counts. `SKILL_CATALOG` is sorted with 45 entries, and `plugin.json` is still `1.2.0` |
| runtime events | none |

**spawns:** Implementer 14 calls, 92,922 tokens, ended complete; Reviewer 6 calls, 87,261 tokens, ended complete (PASS).

**ADVISORY (Reviewer; recorded, not actioned):** A1: the `SKILL_FILE_EXPECTED` message string starts at `247` while the expression starts at `246`. This predates T3. A2: the remaining `docs-overview` failures are T9's.

**Issues encountered:** the Implementer's first macOS `sed -i` attempt left 7 untracked `*-E` backup files (`docs/cli.md-E` and 6 `test/*.test.js-E`), and its `rm` was denied. The Leader confirmed each was byte-identical to its HEAD file, and JC approved deleting them by exact path.

**Running totals (budget check):** tasks 3 of 11; LOC about 1,388 of about 2,150 (T3 about 89 changed lines); review rounds 5 of 22. There is no tripwire.

**Final verification:** PASS (attempt 1).

### T4: Foreign copies survive install and update (FR-10, NFR-3)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 2 |
| Requirements covered | FR-10 (*Foreign copy, install*: THEN, BUT bytes unchanged; *Foreign copy, update*: THEN, AND IT MUST `install --force` only; *Every target, every name*: 6 targets × 4 names), NFR-3 (the installer writes no MCP config), NFR-1 (self-check) |
| Skills / effort | `tdd`; `medium`, then `high` for attempt 2 |

**Attempt 1**

| Field | Value |
|---|---|
| Files changed | `test/install-openseo-foreign.test.js` (new: 18 generated tests, 6 targets × 3 modes, each test planting all 4 names); `bin/akili.js` (4 names added to `VENDORED_ENTRIES`; comments at the policy header, the install call site and the doctor note) |
| Red run (observed) | Before the `VENDORED_ENTRIES` edit, 11 of 18 failed. Install failed on `seo-project-setup: reported as foreign` (the CLI printed `skip existing … (differs: …)`); update failed on `update left the bytes unchanged` (overwritten). Grok Bot update was already green (P-2) |
| Falsifier (observed) | With `seo-report` removed, 10 tests went red, 5 install and 5 update, and Grok Bot stayed green |
| Implementer verification | The 3 foreign suites passed 39 of 39. `install --tool all --dry-run` exited 0. `doctor --tool all` exited 1 on the real machine's install state. `scripts/ci/install-layout-regression.js` printed `FIXTURE OK` |
| Evidence re-run (Leader, inline) | VERIFIED: 39 of 39. The layout regression exited 0, and its only diff lines are 5 pre-existing `EXPECTED-DIFF … impeccable/scripts/data/font-index-failures.json`. On the real `HOME`, `doctor --tool all` prints `OK <name> (not AKILI's copy; not compared)` for the four where real foreign copies exist (requirements §1), and `MISSING` where none is installed |
| Reviewer verdict | **FAIL**, 1 issue (relayed verbatim). The `update` test spawned `akili update` with the real `PATH`. `detectInstallType` found the global install and `runUpdate` ran `npm install -g akili-specs@latest`: a network call plus a write to the real global npm prefix. On a machine without a global install the update cases pass vacuously. Violated: NFR-1, the coverage row NFR-1 → T4, FR-10 *Foreign copy, update*, and the disqualifier intent (no leak to real install state) |
| runtime events | none |

**Side effect on the maintainer's machine (attempt 1, reported to JC):** the update cases, run by the Implementer and once by the Leader's evidence re-run, executed the real `npm install -g akili-specs@latest`. The global `akili-specs` went from 2.48.0 (the SessionStart hook reported "update available: 2.48.0 → 2.49.0") to 2.49.0. `$(npm root -g)/akili-specs/package.json` was written on 2026-12-20 at 16:00. It was not reverted: reverting would be another global write, and the decision is JC's.

**Attempt 2**

| Field | Value |
|---|---|
| Files changed | `test/install-openseo-foreign.test.js` (158 lines, 19 tests): a stub `npm` and `pnpm` go first on `PATH` for `update` (the pattern in `test/retired-skills.test.js:22-47`; `list` prints `akili-specs@9.9.9`, `root` a nonexistent path, anything else exits 0), with the update cases `posixOnly`. Update asserts `Detected installation type: global`, `Reinstalling files with --force`, and `skip foreign …/<name>\b` for each name. The foreign regexes are anchored, and a new NFR-1 self-check covers no `http`/`https`/`net`/`dns`, no `fetch(` and no specs-folder read. `bin/akili.js`: the long comment line was reflowed (+10 / −2 in total) |
| Global-install guard | The mtime of `$(npm root -g)/akili-specs/package.json` was `1797800402` before and after every Implementer run, the Leader re-run and the Reviewer run |
| Red run (observed) | With the 4 names removed from `VENDORED_ENTRIES`: `error: 'seo-project-setup: reported as foreign by update'` (10 failed, 9 passed). The foreign assertion fails first, so the byte-overwrite assertion behind it was **not** observed firing |
| Falsifier (observed) | With `seo-report` removed there were 10 reds: `error: 'seo-report: reported as foreign by update'` (5) and `error: 'seo-report: reported as foreign'` (5). The task's falsifier says "the `update` case … goes red", and it did on all 5 non-Grok-Bot targets. Its parenthetical, "the foreign bytes are overwritten", was not itself observed: the foreign-report assertion fires first |
| Evidence re-run (Leader, inline) | VERIFIED: the 3 foreign suites passed 40 of 40 with 0 skipped; mtime unchanged |
| Reviewer verdict | **PASS**: "Attempt 2 fixes issue 1 and I found no regression." The Reviewer confirmed that every package-manager call on the update path (`list -g`, `list`, `install -g`, `root -g`) goes through the stubbed `npm`/`pnpm`, and that yarn and bun are never probed |
| runtime events | none |

**spawns:** Implementer 22 calls, 99,108 tokens, ended complete; Reviewer 12 calls, 88,761 tokens, ended complete (FAIL); Implementer (resumed) 6 calls, 110,672 tokens cumulative, ended complete; Reviewer (resumed) 3 calls, 96,376 tokens cumulative, ended complete (PASS).

**ADVISORY (Reviewer; recorded, not actioned):**
- RELIABILITY: the stub answers both `list` and `list -g`. That is harmless, because the global probe returns first; `retired-skills.test.js` answers only `list -g`.
- READABILITY: `bin/akili.js:1983` is about 100 columns wide. Its width predates this change.

**Decisions made:** NFR-3's "no `model:` key" is left to T10 (coverage row: T10 "(grep)"); T4 asserts the MCP-config half. The update cases skip on win32, as `test/retired-skills.test.js` does; install and `--force` still run there.

**Running totals (budget check):** tasks 4 of 11; LOC about 1,554 of about 2,150 (T4: 158 + 12); review rounds 7 of 22. There is no tripwire yet. With 7 tasks left (the command edits, the guide, docs pages, CHANGELOG, HITL) and about 600 LOC of budget remaining, the guide (about 150), docs (about 230), command (about 60) and three test files (bridge, guide) are likely to cross the total. If they do, the tripwire will stop the run at that task's finalize.

**Final verification:** PASS (attempt 2).

### T5: `/akili-seo` prerequisites, Tool Inventory and Phase 0 (FR-4, FR-5, FR-8 regression)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 1 |
| Requirements covered | FR-4 *Connected* (THEN, AND, BUT), *Not connected* (THEN, AND, BUT); FR-5 (question content, *Declined*, *Pre-approved mode*, *Analytics question*); FR-8 *Absent MCP regression* (THEN for Phase 0; BUT prerequisites 1–7, C1, C2); NFR-1 (self-check) |
| Skills / effort | none; `high` (rules text that agents execute) |
| Files changed | `.claude/commands/akili-seo.md` (+10 / −1: prerequisite 8 with its never-stop sentence, 3 Tool Inventory rows, Phase 0 steps 6 and 7); `test/openseo-bridge.test.js` (new, 184 lines, 25 assertions scoped to their step, item block or table) |
| Red run (observed) | At baseline, `grep -c 'OpenSEO: not connected'` → `0` and `grep -c 'OpenSEO: not run — declined at Phase 0'` → `0` |
| Falsifiers (observed, scratch copies via `SEO_ROOT`) | Deleting the no-call sentence gave `not ok 3 - FR-4 Connected BUT: no OpenSEO call before consent` (`step 6: missing "No OpenSEO tool is called before consent."`). Changing one word of the step 5 analytics question gave `not ok 23 - FR-8 regression: the analytics question (C2) is unchanged`. `cmp` confirmed the shipped command was unchanged |
| Implementer verification | The bridge, both seo-analytics suites, flow-data and design-skill-routing passed 153 of 153 |
| Evidence re-run (Leader, inline) | VERIFIED: the same 5 suites passed `# tests 153`, `# pass 153`, `# fail 0` |
| Reviewer verdict | **PASS**: "All four T5 edit sites … match the FR-4, FR-5 and FR-8 clauses, DD-6 and design §7.1 term by term." The Reviewer re-checked the baseline at `a271a4d` (prerequisites 1–7 are 1802 bytes, sha256 `2377dc1b…a2`, equal to the test) and re-ran three falsifiers on scratch copies |
| runtime events | none |

**spawns:** Implementer 14 calls, 97,249 tokens, ended complete; Reviewer 5 calls, 91,568 tokens, ended complete (PASS).

**Clause ledger (from the Implementer's report):** each owned clause maps to a sentence in step 6, step 7 or the prerequisites block, and to a named assertion. The FR-8 BUT regression pins prerequisites 1–7 (sha256 and length), the C1 stop line, step 4, and the C2 analytics question, as literal strings.

**Step outcomes (KZ-004):** step 6 present leads to `OpenSEO: connected` and step 7, with no call. Step 6 absent leads to `OpenSEO: not connected` and nothing else. Step 7 yes to (a), (b) or both runs the bridge for the chosen part, with the connection check after the answer. No, or no answer, leads to `OpenSEO: not run — declined at Phase 0`. A `pre-approved` mandate that does not name credits stops for the answer. A pre-approval that does name credits is unstated, and the spec is silent on it as well.

**ADVISORY (Reviewer; recorded, not actioned):**
- READABILITY: under pre-approval, step 7 leaves implicit which outcome wins on silence ("no answer: declined" or "stop for the answer"). Both spend nothing.
- READABILITY: "OpenSEO's own names together" carries DD-6's ambiguity forward (all five names, or several?). P-10 stays `UNVERIFIED` until T11.
- RISK: the prerequisite-8 heading assertion matches anywhere in the file rather than within the prerequisites block.

**Decisions made (execute-time spec edit):** `design.md` §7.1, Prerequisites row, was amended on 2026-12-20. The row said the `:62` sentence "gains 'or 8'", but FR-8 *Absent MCP regression* BUT requires C1 to stay unchanged, so the shipped text adds a separate never-stop sentence and C1 stays byte-identical. The requirement's meaning is unchanged, and this is no Pivot. Correction Closure sweep: `grep -rn 'or 8' docs/specs/changes/openseo-integration/` finds no other site. This edit is carried into T6's Reviewer brief as a named conformance check.

**Running totals (budget check):** tasks 5 of 11; LOC about 1,749 of about 2,150 (T5: 11 command lines + 184 test lines); review rounds 8 of 22. There is no tripwire yet. NFR-6 command growth so far is 10 added lines of the about 60 allowed.

**Final verification:** PASS (attempt 1).

### T6: `/akili-seo` Phase 2C (FR-4 unauthenticated, FR-6, FR-7 classification, FR-8 mid-chain)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 2 |
| Requirements covered | FR-4 *Present but unauthenticated* (THEN, AND IT MUST); FR-6 (chain order 1–4, *Skill loaded by name* THEN/BUT, *Bundle skill missing* THEN/AND IT MUST, *No duplication* THEN at 2C.5); FR-7 classification (DD-9); FR-8 *Error mid-chain* (THEN, AND, BUT, as 2C text) |
| Skills / effort | none; `high`, and attempt 2 stayed at `high`: the fix was a one-sentence wording change named verbatim by the Reviewer |

**Attempt 1**

| Field | Value |
|---|---|
| Files changed | `.claude/commands/akili-seo.md` (new `### Phase 2C: OpenSEO bridge (optional)`, 2C.1–2C.5, +28 lines; Phase 0 step 7 sentence pair reworded, see Decisions); `test/openseo-bridge.test.js` (+116 lines: 2C block assertions, order by `indexOf`, a `stepBlock` helper); `docs/specs/changes/openseo-integration/design.md` (Leader: §7.1 step 7 and 2C.4 rows amended) |
| Red run (observed) | At baseline, `grep -c '^### Phase 2C'` → `0`. `grep -c openseo-audit` → `1` before the edit (T5's prerequisite 8; the task's `0` was taken before T5) |
| Falsifiers (observed, scratch via `SEO_ROOT`) | Swapping 2C.3/2C.4 gave `not ok 26 - Phase 2C steps 2C.1 to 2C.5 appear in order` and `not ok 30 - FR-6 chain order`. `seo-audit` in 2C.3 gave `not ok 30`, `not ok 33`, `not ok 34 - 2C names core seo-audit`. The old step 7 sentence restored gave `not ok 10` and `not ok 32 - FR-5/FR-6: the AI visibility audit runs only in addition to the OpenSEO audit` |
| Implementer verification | The 5 suites (bridge, flow-data, seo-analytics, seo-analytics-contract, design-skill-routing) passed 175 of 175 |
| Evidence re-run (Leader, inline) | VERIFIED: 175 of 175 |
| Reviewer verdict | **FAIL**, 1 issue (relayed verbatim). 2C.3 said "Never load the core GSC audit skill" in place of the name `seo-audit`, and test 35 failed the spec's own wording. Violated: FR-6 *Skill loaded by name* BUT; design §7.1 Phase 2C row ("never core `seo-audit`"). Both execute-time amendments passed as named conformance checks |
| runtime events | none |

**Attempt 2**

| Field | Value |
|---|---|
| Files changed | `.claude/commands/akili-seo.md` (2C.3: "Never load core `seo-audit` for this work, and never load `openseo-audit` in Phases 1–2B."); `test/openseo-bridge.test.js` (test 35 strips the exact never-load clause, then fails on any bare `seo-audit` or "load `seo-audit`"; a `has()` check keeps the clause) |
| Falsifiers (observed) | Spec wording: 47 of 47 pass. `seo-audit` loaded in 2C.3: red at 30, 34 and 35 (`2C names seo-audit outside the never-load clause`). The Reviewer also ran the attempt 1 wording restored (red at 35) and a stray mention (red at 35) |
| Evidence re-run (Leader, inline) | VERIFIED: 175 of 175; `grep` shows the clause at command line 314 |
| Reviewer verdict | **PASS**: "Issue 1 is fixed, and attempt 2 broke nothing." The Reviewer's own glob run passed 184 of 184; `git diff --check` is clean |
| runtime events | none |

**spawns:** Implementer 16 calls, 101,478 tokens, ended complete; Implementer (resumed, step 7 correction) 28 calls, 108,101 tokens cumulative, ended complete; Reviewer 6 calls, 92,883 tokens, ended complete (FAIL); Implementer (resumed, attempt 2) 5 calls, 112,956 tokens cumulative, ended complete; Reviewer (resumed) 1 call, 96,406 tokens cumulative, ended complete (PASS).

**ADVISORY (Reviewer; recorded, not actioned):**
- RELIABILITY: "skip the remaining 2C steps" also skips 2C.5. A stop at 2C.4 keeps the 2C.3 report but leaves its moves unclassified. FR-8 requires only "keeps", and design §7.1 says "Any failure … continue to Phase 3"; the Leader keeps the text as is.
- READABILITY: the missing-skill and `stopped at` paragraph sits under the `#### 2C.4` heading. Its wording is generic, but a "For 2C.2–2C.4:" lead-in would remove any doubt about scope.
- RESILIENCE: if `seo-report` is missing, the text does not say whether 2C.3 counts as skipped or stopped.

**Decisions made (execute-time spec edits):**
- **Spec tension resolved, no Pivot.** The Implementer found that T5's Phase 0 step 7 ("Yes to (a), (b) or both: the OpenSEO bridge phase runs for the chosen part") let the user choose the AI visibility audit alone, while FR-6 runs `openseo-audit` unconditionally after consent and `ai-visibility-audit` "only when the user chose it". Only one reading satisfies both FR-5 ("offers the OpenSEO audit and, as a separate choice, the AI visibility audit") and FR-6: the visibility audit is an add-on, never alone. The Leader settled it as a single-answer correction of shipped text and changed no approved requirement's meaning. The T6 Reviewer confirmed this ("No Pivot"). Step 7's "Offer…" and "Yes…" sentences were reworded; its other four sentences are byte-identical. 2C.4 now reads "Only when the AI visibility audit was also chosen at Phase 0 step 7".
- `design.md` §7.1 was amended on 2026-12-20. In the Phase 0 step 7 row, (b) is "a separate choice on top of it … never alone", with the reason. In the Phase 2C row, 2C.4 is "only if (b) was also chosen". Correction Closure sweep: `grep -rn "(a), (b) or both\|chosen part"` over the spec folder and the command finds only T5's history entry in this log, which is append-only and superseded by this record.
- The task line "`seo-audit` is absent from 2C" is read as "2C never loads `seo-audit`", consistent with its own falsifier and FR-6 BUT.

**Running totals (budget check):** tasks 6 of 11; LOC about 1,897 of about 2,150 (T6: 28 command + 118 test + 4 design); review rounds 10 of 22. There is no tripwire yet. NFR-6 command growth is 38 of about 60. The remaining tasks (T7 command and tests, T8 guide about 150 plus a test, T9 docs about 230, T10 CHANGELOG) will cross the about 2,150 LOC total. The tripwire fires at the finalize where the total is first exceeded.

**Final verification:** PASS (attempt 2).

### T7: `/akili-seo` Phases 3–5, Checklist and Error Handling (FR-7, FR-8, NFR-6)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 2 |
| Requirements covered | FR-6 *No duplication* (report rule); FR-7 *Repo-actionable move* (THEN, AND title and id or link, AND Fix), *Off-repo move* (THEN, BUT), *Not run* (THEN); FR-8 *Error mid-chain* (Error rows), *Absent MCP regression* (sections), *Privacy* (Checklist row); NFR-6 |
| Skills / effort | none; `high` for both attempts |

**Attempt 1**

| Field | Value |
|---|---|
| Files changed | `.claude/commands/akili-seo.md` (+13 / −3: item `14. OpenSEO Findings`, renumbered `15. Remediation Plan` with the `OS-<n>` rule and `16. Re-audit Schedule`, the state sentence with the closed set, Phase 4 bullet and the "never in the prompt" sentence, Phase 5 bullet, 3 Checklist rows, 2 Error rows); `test/openseo-bridge.test.js` (new assertions per clause); `test/seo-analytics.test.js` (numbers only: 14→15, 15→16, item lookup `14. `→`15. `) |
| Red run (observed) | At baseline, `^15\. Remediation Plan` → `0`, `^14\. OpenSEO Findings` → `0`, `Off-repo actions` → `0` |
| Falsifiers (observed, scratch via `SEO_ROOT`) | An Off-repo bullet in the Phase 4 list gave `not ok 53 - FR-7 Off-repo BUT: Off-repo actions are never in the Phase 4 prompt`. The old `14. Remediation Plan` left in place gave `not ok 47 - DD-8 Phase 3 list…` (`item order 1684,-1,2667`) and `not ok 55` |
| Renumber consumer sweep | `.claude`, `docs`, `assets`, `test`, `README.md`, `bin`: in-scope hits were only the command list and `test/seo-analytics.test.js:292-307`. Archived specs hit as history and were not edited. Nothing for T9 |
| Evidence re-run (Leader, inline) | VERIFIED: the 5 suites passed 189 of 189; `git diff --stat a271a4d -- .claude/commands/akili-seo.md` → `51 insertions(+), 4 deletions(-)` |
| Reviewer verdict | **FAIL**, 1 issue (relayed verbatim). The first Error row routed "auth expires" to `not determined` and dropped "keep every report already saved", while FR-8 *Error mid-chain* and the 2C stop paragraph route auth expiry to `stopped at`. Its source was the `design.md` §7.1 Error Handling row |
| runtime events | none |

**Attempt 2**

| Field | Value |
|---|---|
| Files changed | `.claude/commands/akili-seo.md` (the two Error rows: "If the 2C.1 connection check fails (OAuth not completed), record `OpenSEO: not determined — <reason>` …" and "If OpenSEO is out of credits, auth expires, or a server error occurs after the connection check, record `OpenSEO: stopped at <step> — <reason>`, keep every report already saved, do not retry a paid call blindly, and complete Phases 1–5."); `test/openseo-bridge.test.js` (pins both rows: "auth expires" in the `stopped at` row, no `auth expir` in the `not determined` row) |
| Falsifier (observed) | The old first row restored on a scratch copy gave `not ok 60 - FR-8 Error mid-chain` |
| Evidence re-run (Leader, inline) | VERIFIED: 189 of 189; the rows are at command lines 430–431 and the assertions at test lines 361–367 |
| Reviewer verdict | **PASS**: "Attempt 2 fixes the one failure from attempt 1, and the rest of T7 is unchanged." The design amendment was confirmed as a factual correction that changes the meaning of neither FR-4 nor FR-8 |
| runtime events | none |

**spawns:** Implementer 11 calls, 100,864 tokens, ended complete; Reviewer 7 calls, 95,511 tokens, ended complete (FAIL); Implementer (resumed) 1 call, 105,616 tokens cumulative, ended complete; Reviewer (resumed) 1 call, 99,965 tokens cumulative, ended complete (PASS).

**ADVISORY (Reviewer, attempt 1; recorded, not actioned, per *Scope only grows through approval*):**
- Section 14 reads "each Phase 2C move as an `OS-<n>` finding", which also covers off-repo moves, while FR-7 numbers only repo-actionable moves. The "never in the prompt" sentence still keeps off-repo actions out of Phase 4. Suggested wording: "each repo-actionable Phase 2C move".
- No 2C step records `OpenSEO: run` on success, although `run` is in the closed set.
- "a state outside that set is `not determined`" drops the `<reason>`, and could swallow a step note such as `skipped — <skill> not installed`.
- Section 14 says "repeats a GSC finding" while 2C.5 says "a Phase 2 or 2B finding". Both are consistent with FR-6.

These four are candidates for a follow-up proposal and are listed for JC at the end of the run.

**Decisions made (execute-time spec edit):** `design.md` §7.1, Error Handling row, was amended on 2026-12-20 as a factual correction. It said "OAuth or auth expiry → `not determined`". It now says: the connection check fails → `not determined`; credits, auth expiry or a server error after the check → `stopped at`, keep saved reports, no blind retry. FR-8 *Error mid-chain* names auth expiry as a `stopped at` case, so the answer was single. Sweep: `grep -n "OAuth or auth expiry"` over the spec folder finds no other site.

**NFR-6 measured:** `git diff --stat a271a4d -- .claude/commands/akili-seo.md` → `51 insertions(+), 4 deletions(-)` across T5–T7, within about 60.

**Running totals (budget check):** tasks 7 of 11; LOC about 2,005 of about 2,150 (T7: 108 insertions); review rounds 12 of 22. There is no tripwire yet. T8 (the guide, about 150, plus its test) will cross the total at its finalize.

**Final verification:** PASS (attempt 2).

### T8: The guide `docs/integrations/openseo.md` (FR-9 content, *Generic content*, *Twelve skills*)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 2 |
| Requirements covered | FR-9 (content bullets, *Generic content*, *Twelve skills named*); FR-8 *Privacy* (the guide states the data shared); NFR-1 (self-check) |
| Skills / effort | `cognitive-doc-design`; `medium`, then `high` for attempt 2 |

**Attempt 1**

| Field | Value |
|---|---|
| Files changed | `docs/integrations/openseo.md` (new, 116 lines); `test/openseo-guide.test.js` (new, 120 lines, 7 tests, with an `AKILI_GUIDE_FILE` override for falsifiers) |
| Red run (observed, simulated) | The page existed before the test's first run, so `AKILI_GUIDE_FILE` was pointed at a missing path: `error: "ENOENT: no such file or directory, open '…/scratchpad/none.md'"`. At baseline, `ls docs/integrations/openseo.md` → `No such file or directory` (observed at specify) |
| Falsifiers (observed, scratch copies) | A planted `contact: someone@client-domain.com` gave `'email address: someone@client-domain.com'`. A planted `https://client-site.co` gave `'URL host not allowed: client-site.co'`. Removing the `seo-coach` row gave `- 'seo-coach',` (test 3). Test 2 plants each leak class inside a code fence |
| Sources | The 12 names come from the staged upstream `README.md` "Included skills" list. The MCP URL and shape come from the staged `.mcp.json`. The free check, OAuth, pricing and self-host link come from the README; MIT from `plugin.json`. `/akili-seo` behavior comes from `akili-seo.md` (Phase 0 steps 6–7, 2C, section 14, Phase 4, Checklist, Error rows); foreign copies from `bin/akili.js` and `test/install-openseo-foreign.test.js`. The Claude Code line is DD-10 verbatim (no `--scope`) |
| Leader corroboration | The Implementer kebab-cased the 8 non-bundled names from README display titles and marked them UNVERIFIED. The Leader checked that all 8 folder names exist among the upstream copies installed on the maintainer's machine (requirements §1): `ls -d` listed `ai-prompt-research`, `competitive-landscape`, `competitor-analysis`, `keyword-clustering`, `keyword-research`, `link-prospecting`, `local-seo`, `seo-coach`. No content was read |
| Left out as unverifiable | Per-host MCP syntax; a Claude Code marketplace for the plugin; other hosts' skills-folder paths; whether the upstream plugin collides with core `seo-audit` |
| Evidence re-run (Leader, inline) | VERIFIED: 7 of 7 |
| Reviewer verdict | **FAIL**, 2 issues (relayed verbatim). (1) Line 3, "runs exactly as before", was false: an absent MCP still adds `OpenSEO: not connected` (FR-8 *Absent MCP regression*, KZ-002). (2) Line 93 stated the `UPSTREAM.md` ownership rule for every host; on Grok Bot the ownership record decides (`bin/akili.js:697-850`) (KZ-002, FR-9 collisions bullet). The Reviewer ran 4 extra falsifiers (a client URL in a json fence, an unbolded `yes`, a fifth bolded `**yes**`, a `codex mcp add` line), and all went red |
| runtime events | none |

**Attempt 2**

| Field | Value |
|---|---|
| Files changed | `docs/integrations/openseo.md` only. Line 3 now reads "runs as before, apart from one `OpenSEO: not connected` line in its report." Line 93 is scoped to "On every host except Grok Bot", with the Grok Bot ownership-record sentence added. The doctor row adds "On Grok Bot it reports `FOREIGN` instead." Two of the Reviewer's advisory overstatements in the Implementer's own sentences were narrowed: self-hosting now reads "See the upstream self-hosting guide for the server URL." and the 2C.5 row reads "a move that repeats an earlier audit finding is listed once" |
| Implementer verification | 7 of 7; the 3 falsifiers were red again |
| Evidence re-run (Leader, inline) | VERIFIED: 7 of 7; the changed sentences sit at lines 3, 42, 93, 100 and 114; `FOREIGN` is printed inside `checkOwnedEntry` (`bin/akili.js:1896-1922`) |
| Reviewer verdict | **PASS**: "Both issues are fixed, the Grok Bot claims are accurate at HEAD, and nothing regressed." The Reviewer confirmed from `test/install-openseo-foreign.test.js` (`grokbot` in `TARGETS`) and the ownership policy that the Grok Bot install/update/`--force` outcomes are the same, and that the doctor `FOREIGN` path short-circuits the "not compared" branch |
| runtime events | none |

**spawns:** Implementer 13 calls, 102,971 tokens, ended complete; Reviewer 10 calls, 97,755 tokens, ended complete (FAIL); Implementer (resumed) 3 calls, 110,510 tokens cumulative, ended complete; Reviewer (resumed) 2 calls, 106,357 tokens cumulative, ended complete (PASS).

**ADVISORY (Reviewer; recorded, not actioned):**
- READABILITY: there is no `## What AKILI bundles` heading of its own; FR-9's bullet is still met.
- RISK: the scan catches a client domain only when it is written as a URL; a bare `client-site.co` passes (the residual accepted in DD-11 and §8).
- RELIABILITY: line 93's "the outcomes … are the same" on Grok Bot assumes a valid or absent ownership record. With an invalid `grokbot-owned.json`, `install --force` is `blocked` (`bin/akili.js:836-838`).

**Decisions made:** narrowing the two advisory-flagged overstatements (self-hosting, merge row) was a KZ-002 factual correction of the Implementer's own sentences on this page. It removed claims, added no scope, and needed no spec edit.

**Running totals (budget check): TRIPWIRE.** Tasks 8 of 11. LOC: `git diff --shortstat a271a4d HEAD -- . ':!docs/specs'` gave `1957 insertions(+), 53 deletions(-)` through T7; with T8's 236 new lines the branch is about **2,193** against the about **2,150** budget (design §12). Review rounds 14 of 22. The tripwire fires at this finalize. Cause: provenance files and tests ran over their estimates — vendored bytes plus provenance about 1,001 against about 715, and tests about 1,000 estimated with about 930 spent by T8 (bundle 287, foreign 158, bridge about 390, guide 120). T9 (four skill pages, rows, governance, links, assertions; about 230 docs estimated plus tests) and T10 (CHANGELOG) remain, so the projected final is about 2,600. The run stops for JC.

**Final verification:** PASS (attempt 2).

### Budget tripwire decision (after T8)

| Field | Value |
|---|---|
| Date | 2026-12-20 |
| Decision | The LOC budget is raised from about 2,150 to about **2,600**. Finish T9 and T10, then stop before T11 (HITL). |
| Approved by | the session user, in this conversation (message after the T8 tripwire stop) |
| Other instructions | Keep everything local: no push, no PR, no npm publish, no `akili update`. Leave the global `akili-specs` at 2.49.0; the user will report the T4 side effect to Juan Carlos |
| Correction | Earlier entries in this log (T3 Issues, T4 side-effect note) attribute approvals and decisions to "JC". They came from the session user, who may not be JC. Read "JC" there as "the session user" |

### T9: Skill pages, inventory rows, governance and links (FR-9 *Linked*, FR-11)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 2 |
| Requirements covered | FR-9 *Linked*; FR-11 *Inventory* (README, overview and governance list the four; the pages exist), *Governance rule* (THEN; BUT verbatim rules not weakened), *Wired, not an exception* (THEN Phase 2C; BUT no "not yet wired") |
| Skills / effort | `cognitive-doc-design`; `medium`, then `high` for attempt 2 |

**Attempt 1**

| Field | Value |
|---|---|
| Files changed | 4 new pages `docs/skills/{seo-project-setup,openseo-audit,seo-report,ai-visibility-audit}.md` (138 lines, DD-12's five sections); `docs/skills/README.md` (4 rows); `docs/overview.md` (4 skill rows in the `seo-audit` group, the mechanism row "OpenSEO bridge (`/akili-seo`)" with the guide link, the glossary entry "Phase 2C"); `docs/skills/governance.md` (new subsection *Adapted third-party with provenance* after the unchanged verbatim subsection; the four names in the `conditional` row with "(`/akili-seo` Phase 2C)"); `docs/commands/akili-seo.md` ("OpenSEO bridge (optional)" section); `test/openseo-guide.test.js` (tests 8–11, with an `AKILI_GOVERNANCE_FILE` override) |
| Red run (observed) | `grep -c -i 'adapted third-party with provenance' docs/skills/governance.md` → `0`. `test/docs-overview.test.js` was red on the 4 missing rows before the edit |
| Falsifiers (observed, scratch via override) | "not yet wired" on the `seo-report` entry gave `not ok 10 … 'seo-report carries "not yet wired"'`. "build"→"builds" in the verbatim subsection gave `not ok 11 - 11. the vendored-verbatim subsection is unchanged` |
| Implementer verification | `npm test` → `# tests 2995`, `# pass 2995`, `# fail 0` |
| Evidence re-run (Leader, inline) | VERIFIED: `npm test` 2995 of 2995. The global `akili-specs` `package.json` mtime was `1797800402` before and after |
| Reviewer verdict | **FAIL**, 1 issue (relayed verbatim). `docs/skills/README.md` did not link to the guide, as FR-9 *Scenario: Linked* requires, and test 8 did not check it. Advisory: DD-1 relaxed only rule 1, while vendored rule 2 ("The one permitted change is the AKILI governance block") also forbids A1/A3/A4 |
| runtime events | none |

**Attempt 2**

| Field | Value |
|---|---|
| Files changed | `docs/skills/README.md` (a sentence linking `[OpenSEO guide](../integrations/openseo.md)`); `docs/skills/governance.md` (item 1: "**Rules 1 and 2 allow a closed, numbered list of text changes** (`A1`, `A2`, and so on), in place of the unmodified build and the frontmatter-only change. Each is declared verbatim in `NOTICE` and `UPSTREAM.md`; a change not on the list is a defect."); `docs/commands/akili-seo.md` (the load sentence narrowed: `seo-project-setup` "only when no OpenSEO project matches the domain"); `test/openseo-guide.test.js` (asserts the README link and "Rules 1 and 2") |
| Red first (observed) | `not ok 8 … 'skills README does not link the guide'` and `not ok 10 … 'exception covers rules 1 and 2'` |
| Evidence re-run (Leader, inline) | VERIFIED: `npm test` 2995 of 2995; global mtime unchanged; the three sentences were found at `README.md` (1 link), `governance.md:71` and `docs/commands/akili-seo.md:74` |
| Reviewer verdict | **PASS**: "Attempt 2 fixes issue 1. The DD-1 amendment keeps FR-11 *Governance rule* intact, and I found no regression." The verbatim subsection still equals the bytes at `a271a4d`. Reverting "Rules 1 and 2" turns test 10 red |
| runtime events | none |

**spawns:** Implementer 25 calls, 122,589 tokens, ended complete; Reviewer 12 calls, 108,062 tokens, ended complete (FAIL); Implementer (resumed) 2 calls, 127,345 tokens cumulative, ended complete; Reviewer (resumed) 2 calls, 115,650 tokens cumulative, ended complete (PASS).

**ADVISORY (Reviewer; recorded, not actioned):**
- READABILITY: `docs/commands/akili-seo.md:74` lists `openseo-audit` before `seo-project-setup`, the reverse of the run order (2C.2, then 2C.3).
- RELIABILITY: test 10's "not yet wired" check reads only inside each name's first parenthetical, and its `UPSTREAM.md` check is also satisfied by the rules-3-and-4 sentence.
- Pre-existing: `docs/skills/README.md:7` calls `impeccable` "the one skill" shipped unmodified, which the NestJS set already falsified.
- The governance sentence "A second, narrower category" (inside the unchanged verbatim subsection) still reads true; the new subsection calls itself "A third category".

**Decisions made (execute-time spec edit):** `design.md` DD-1 was amended on 2026-12-20 as a single-answer factual correction. It said "except that rule 1 allows a closed, numbered list of text changes" and now says "rules 1 and 2 allow". Vendored rule 2 restricts changes to the governance block, so A1 (`name`), A3 (a body line) and A4 (`description`) break it. DD-1's own rationale ("Verbatim is impossible with A1/A3/A4 (`governance.md:49-50`)") cites rules 1 and 2. FR-11 *Governance rule*'s meaning (closed, declared adaptations; verbatim rules not weakened) is unchanged, and the Reviewer confirmed it as a named conformance check. Sweep: `grep -n "rule 1 allows"` over the spec folder finds only the amended DD-1 row's own history note. "admission scan" (DD-1) is written as "re-runs the admission scan against the acceptance checklist below"; the checklist's item 3 defines the third-party admission review.

**Running totals (budget check, raised to about 2,600 after T8):** tasks 9 of 11; LOC about 2,429 (T9: 98 + 138 = 236 changed lines) of about 2,600; review rounds 16 of 22. There is no tripwire.

**Final verification:** PASS (attempt 2).

### T10: CHANGELOG and full verification (FR-12, FR-3, NFR-3, NFR-5)

| Field | Value |
|---|---|
| Final status | PASS |
| Date | 2026-12-20 |
| Attempts | 1 |
| Requirements covered | FR-12 *Entry* (attribution, contents, total 45, every claim true); FR-3 *No diff*; NFR-3; NFR-5 |
| Skills / effort | `cognitive-doc-design`; `high` |
| Files changed | `CHANGELOG.md` only. One `### Added` entry at the end of `[Unreleased]` › `### Added`: a lead bullet plus 7 sub-bullets (Rename, Declared text changes, Phase 2C, Guide, Foreign-copy protection, Governance, Count). Restatement fix in the existing `migration-safety` bullet: "`akili install` now ships 41 skills" → "`akili install` shipped 41 skills with this change (45 once the OpenSEO bundle below is counted)" (KZ-002: "now ships 41" is false at HEAD; the count was 41 at `bd5621d` and `a271a4d`; no test pins "41 skills") |
| Red run (observed) | `grep -c 'every-app/open-seo' CHANGELOG.md` → `0` before the edit, `1` after |
| Falsifier (observed) | `ls -d .claude/skills/*/SKILL.md \| wc -l` → `45`, so a "ships 44 skills" claim fails (`akili-panel` has no `SKILL.md`). `git diff a271a4d -- .claude/skills/seo-audit/` → empty; the Reviewer found it also empty against FR-3's literal baseline `0351233` |
| Claim ledger | `Copyright (c) 2026 Ben Senescu` in all 4 `LICENSE` files; pin `90ec204e…8dd246` and plugin 1.0.38 from `NOTICE`/`UPSTREAM.md`; A1 rename (`openseo-audit/NOTICE`); the A4 prefix `Requires the OpenSEO MCP.` on exactly `openseo-audit` and `ai-visibility-audit`; Phase 2C from `git diff a271a4d -- .claude/commands/akili-seo.md`; foreign copies from `VENDORED_ENTRIES`, `makeImpeccableForeignPolicy` and `test/install-openseo-foreign.test.js` (6 targets, Grok Bot through its ownership record); the governance category in `docs/skills/governance.md`; 4 `SKILL_CATALOG` rows, `plugin.json` still 1.2.0. The entry states no test count |
| Gate (Implementer) | `npm test` → `# tests 2995`, `# pass 2995`, `# fail 0`. `npm run verify:cli` → `Summary: 15 commands \| 45 skills \| 1 plugin \| 8 resources (akili-specs v2.49.0)`. `npm run pack:dry-run` → exit 0; the four folders appear (16 file lines; `openseo-audit/SKILL.md` 17.6kB, etc.). `git diff --check` → exit 0. `node bin/akili.js install --tool all --dry-run` → exit 0, nothing written. `doctor --tool all` → exit 1 (see below). `git grep -n "model:" .claude/commands/` → 10 hits at HEAD, 10 at `a271a4d`. `git diff a271a4d --stat -- bin/` → `bin/akili.js \| 12` (10+/2−, T4 lines only) |
| Evidence re-run (Leader, inline) | VERIFIED: `npm test` 2995/2995, fail 0; the `verify:cli` summary is identical; pack shows 16 file lines under the four folders; `diff --check` exit 0; the `seo-audit` stat is empty. `doctor --tool all` → exit 1 here, and **also exit 1 in the main checkout** (`dev`, without this spec): the cause is the machine's home-directory install state, not this change |
| Doctor (NFR-5) | NFR-5 asks that `doctor --tool all` "report the four skills"; it does not ask for exit 0. The Reviewer confirmed the four are reported by name on every target, in both a scratch HOME (MISSING) and the real home (OK "not AKILI's copy; not compared", or MISSING). The exit 1 comes from install state that predates this change (`migration-safety`, `verification-anti-patterns` MISSING; `video-production`, `akili-panel` DIFFERS) |
| Reviewer verdict | **PASS**: every clause is true at HEAD; the entry names everything FR-12 *Entry* and DD-14 require; it is consistent with the amended DD-1; the reworded `migration-safety` count is accurate. The Reviewer ran its own gate: 2995/2995; install dry-run in a scratch HOME exits 0 with 0 files written |
| runtime events | none |

**spawns:** Implementer 15 calls, 106,627 tokens, ended complete; Reviewer 18 calls, 100,924 tokens, ended complete (PASS).

**Not Done / Assumptions (Implementer, verbatim summary):** the 2995 count is 2892 plus the new tests and is not asserted in the CHANGELOG; the tree held no other session's edits; the A1 rationale ("core `seo-audit` already names a different AKILI skill") was written from the governance text on name collisions, since `NOTICE` A1 only states the rename; no `docs/` or test changes. No owed item, so no continuation.

**ADVISORY (Reviewer; recorded, not actioned):**
- READABILITY: "Declared text changes" names A1, A2 and A4 but leaves out A3 (the `seo-project-setup` cross-reference). The entry is not false, only incomplete.
- READABILITY: "what each host and `akili doctor` report" is loose; "what `install`, `update` and `doctor` do with a foreign copy on each host" is exact.
- RISK: "a free connection check" rests on premise P-8, which is UNVERIFIED until T11 HITL. If T11 refutes it, the guide, `akili-seo.md` 2C.1 and this entry all need the same correction.
- READABILITY: FR-3 names baseline `0351233`; the brief used `a271a4d`. Both diffs are empty.

**Decisions made:** the restatement fix in the `migration-safety` bullet (KZ-002, a single-answer factual correction to a sentence the 45-skill total made false). No spec edit.

**Running totals (budget check, raised to about 2,600 after T8):** tasks 10 of 11; LOC about 2,439 (T10: 10 CHANGELOG lines) of about 2,600; review rounds 17 of 22. No tripwire.

**Final verification:** PASS (attempt 1).

### T11: HITL live walk — DEFERRED

| Field | Value |
|---|---|
| Final status | DEFERRED (not run; task stays `[ ]`) |
| Date | 2026-12-20 |
| Decision | Juan Carlos decided on 2026-12-20 to defer T11 and archive now (relayed by the session user) |
| What stays unverified | Runtime agent behavior on the bridge (consent before any paid call, `openseo-audit` loaded by name and never core `seo-audit`, state lines written, privacy, no duplication); P-8 (the `whoami` connection check spends no credits); P-9 (OAuth prompt on first use); P-10 (presence detection by tool names) |
| Consequence if refuted later | If P-8 or P-10 is refuted, it is a Pivot-class correction for `docs/integrations/openseo.md` ("The free check"), the CHANGELOG entry ("a free connection check"), and `.claude/commands/akili-seo.md` Phase 0 step 6 and 2C.1 |
| Live calls in this run | None. No OpenSEO call was made and no credits were spent |
| Owner | Juan Carlos, as a maintainer check after archive |
