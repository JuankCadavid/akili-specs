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
