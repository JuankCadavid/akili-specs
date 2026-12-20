# Tasks: OpenSEO integration (guide, `/akili-seo` bridge, 4-skill bundle)

> **The short version.** Eleven serial tasks, T1 → T11:
> - **T1–T2:** bundle and hash lock.
> - **T3:** counts and catalog, so the interim red window closes early.
> - **T4:** foreign copies.
> - **T5–T7:** `/akili-seo`, one task per region.
> - **T8:** the guide.
> - **T9:** docs and governance.
> - **T10:** CHANGELOG and full verification.
> - **T11:** a HITL live walk.
>
> T4 to T9 depend on T1 and could run in parallel. They run serially anyway: they share count tests and docs, and AGENTS.md allows one session per checkout. No task is `skip-eligible`.

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/openseo-integration` |
| Depth | Standard |
| Approval Mode | gated |
| Phase 3 gate | Continue chosen by JC on 2026-12-20; Verification Checklist passed |
| Sources | `requirements.md` (FR-4 amended), `design.md` (commit `a271a4d`) |
| Budget (design §12) | 11 tasks · about 2,150 LOC (raised to about 2,600 by the session user after the T8 tripwire, 2026-12-20; measured at validation: 2,618 insertions over `a271a4d`, excluding `docs/specs/`; see `execution.md`) · 22 review rounds |
| Baseline | `npm test` → `# tests 2892`, `# pass 2892`, `# fail 0` at `a271a4d` (run 2026-12-20) |
| Upstream bytes | `/tmp/openseo-upstream/`, read by T1 only. Never committed, and never read by a test (NFR-1) |
| Hard constraints | English only. Commits local, prefixed `[SPEC:changes/openseo-integration]`. Never push, open a PR, merge, tag or publish |

## Coverage (scenario and clause level)

| Requirement clause | Owner |
|---|---|
| FR-1 adaptation table A1–A4 (writing them) | T1 |
| FR-1 *Locked bytes*: THEN (reversed → upstream hash), AND (shipped hash), BUT (no normalization), AND IT MUST (name the file) | T2 |
| FR-1 *Identifiers kept*: THEN (`skill: "seo-audit"` and URL present), BUT (no other rewrite) | T1 writes, T2 asserts |
| FR-1 *Hand edit caught* | T2 |
| FR-2 file table (`LICENSE`, `NOTICE`, `UPSTREAM.md`) | T1 writes, T2 asserts |
| FR-2 *Attribution complete*: THEN (author, source, license), AND (`adapted-by` beside `author`), AND IT MUST (`NOTICE` lists exactly that folder's adaptations) | T1 writes, T2 asserts |
| FR-3 *No diff*: THEN (empty diff) | T2 (hash of core files), T10 (`git diff`) |
| FR-3 *No diff*: BUT (no OpenSEO reference) | T2 |
| FR-4 *Connected*: THEN, AND (to consent), BUT (no call before consent) | T5 |
| FR-4 *Not connected*: THEN, AND (no question), BUT (no stop, warning, or install prompt) | T5 |
| FR-4 *Present but unauthenticated*: THEN (`not determined`, continue), AND IT MUST (OAuth hint) | T6 |
| FR-5 consent question content (credits, domain, two choices) | T5 |
| FR-5 *Declined*: THEN, BUT (asked once) | T5 |
| FR-5 *Pre-approved mode*: THEN (stops), BUT (no inferred consent) | T5 |
| FR-5 *Analytics question*: THEN (each asked once), AND (independent) | T5 |
| FR-6 chain order 1–4 | T6 |
| FR-6 *Skill loaded by name*: THEN, BUT (never core `seo-audit` for OpenSEO; never `openseo-audit` for GSC phases) | T6 |
| FR-6 *Bundle skill missing*: THEN, AND IT MUST (guide pointer) | T6 |
| FR-6 *No duplication*: THEN (listed once, both sources cited) | T6 (2C.5 merge), T7 (report rule) |
| FR-7 *Repo-actionable move*: THEN (`OS-<n>`, format), AND (cites report title and id or link), AND (Fix names files, templates or URL and element) | T6 (classification, DD-9), T7 (section 14 and Phase 4) |
| FR-7 *Off-repo move*: THEN (listed under Off-repo actions), BUT (not in prompt) | T7 |
| FR-7 *Not run*: THEN (state string only) | T7 |
| FR-8 *Error mid-chain*: THEN (`stopped at`, saved reports kept), AND (Phases 1–5 complete), BUT (no blind retry) | T6 (2C text), T7 (Error Handling rows) |
| FR-8 *Absent MCP regression*: THEN (only the state line differs) | T5 (Phase 0), T7 (sections) |
| FR-8 *Absent MCP regression*: BUT (prerequisites 1–7, stop rules C1 and analytics question C2 unchanged) | T5 |
| FR-8 *Privacy*: THEN (no token, email, balance or HTML in files) | T7 (Checklist row), T8 (guide says it) |
| FR-9 content bullets | T8 |
| FR-9 *Generic content*: THEN (no private identifiers), AND (URL allow-list) | T8 |
| FR-9 *Twelve skills named*: THEN (12 named, 4 marked, rename stated) | T8 |
| FR-9 *Linked* | T9 |
| FR-10 *Foreign copy, install*: THEN, BUT (bytes unchanged) | T4 |
| FR-10 *Foreign copy, update*: THEN, AND IT MUST (`install --force` only) | T4 |
| FR-10 *Every target, every name* (24 cases) | T4 |
| FR-11 *Inventory*: THEN (45 everywhere), AND (`SKILL_FILE_EXPECTED` +16) | T3 |
| FR-11 *Inventory*: AND (catalog `conditional`) | T3 |
| FR-11 *Inventory*: AND (README, overview, governance list the four), AND (pages exist) | T9 |
| FR-11 *Governance rule*: THEN (category defined, bundle listed), BUT (verbatim rules not weakened) | T9 |
| FR-11 *Wired, not an exception*: THEN (integration point Phase 2C), BUT (no "not yet wired") | T9 |
| FR-12 *Entry*: THEN (attribution, contents, total 45), AND (every claim true, KZ-002) | T10 |
| NFR-1 no network, no `docs/specs/` or `/tmp` reads in tests | T2, T4, T5, T8 (each test file asserts it) |
| NFR-2 English | every task (Reviewer) |
| NFR-3 no MCP config written, no `model:` key | T4 (installer writes none), T10 (grep) |
| NFR-4 `-text` | T1 writes, T2 asserts |
| NFR-5 green gates | T10 |
| NFR-6 command growth of at most about 60 lines | T7 (measures the final size) |

---

## T1: Bundle the four skills with provenance (FR-1, FR-2, NFR-4)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | none |
| Requirements | FR-1 (adaptation table, *Identifiers kept*), FR-2 (files, *Attribution complete*), NFR-4 |
| Design | §4, §5 (A1–A4 exact text, upstream hashes, `UPSTREAM.md` shape), DD-1, DD-3 |
| Skills | none beyond repo conventions (`tdd` not assigned: a byte contract) |
| Review | `full`: third-party text enters the package |

**Scope:**
- **First step: re-verify.** Run `shasum -a 256` on the staged `LICENSE` and the four `SKILL.md` files and compare with design §5. If any differs, stop (Pivot).
- Copy into `.claude/skills/{seo-project-setup,openseo-audit,seo-report,ai-visibility-audit}/`, renaming the `seo-audit` folder to `openseo-audit`.
- Apply A1–A4 exactly as design §5 gives them, and nothing else. Copy `LICENSE` unchanged.
- Write `NOTICE` in the java-springboot shape. List that folder's A-rows verbatim and include the non-affiliation sentence.
- Write `UPSTREAM.md` per design §5, with upstream and shipped sha256 blocks. The shipped values are computed after writing.
- Add four `.claude/skills/<name>/** -text` lines to `.gitattributes`, with a comment in the existing style.

**Tests:** none new. T2 owns the lock. Run a manual check instead (Verification).

| Verification field | Value |
|---|---|
| Verification | `diff <(sed '/^license: MIT$/,/^  version: "1.0.38"$/d' .claude/skills/seo-report/SKILL.md) /tmp/openseo-upstream/skills/seo-report/SKILL.md` → no output. The same check for the other three after reversing their A1/A3/A4 by hand. `grep -n 'skill: "seo-audit"' .claude/skills/openseo-audit/SKILL.md` → 1 line. `grep -c "openseo.so/docs/skills/seo-audit" .claude/skills/openseo-audit/SKILL.md` → 1 |
| Falsifier | Applying A3 to every `seo-audit` occurrence in `openseo-audit/SKILL.md` (also rewriting the line 21 tag) → the `skill: "seo-audit"` grep returns 0 |
| Red run | predicted — greenfield artifact (observed in T1): before the copy, `grep -c 'skill: "seo-audit"' .claude/skills/openseo-audit/SKILL.md` gives `No such file or directory`; quote it in `execution.md` |
| Disqualifier | A diff produced after a CRLF conversion or an editor reformat, or YAML that no longer parses (check: `node -e` with the frontmatter split on `---` and the existing frontmatter parse used by `bin/akili.js`) |
| Consumers | Count tests (`test/install-cursor.test.js:263`, `test/install-akili-panel.test.js:114,399`, `test/akili-panel-flow.test.js:1504,1522`, `test/akili-panel-catalog.test.js`). They go red here and are fixed in T3: an expected interim red, recorded in `execution.md` |

**Done:** 16 files and 4 `.gitattributes` lines. The manual diffs are empty; the two identifier greps return 1 each. The interim reds are listed.

---

## T2: Hash lock and provenance test (FR-1, FR-2, FR-3, NFR-1, NFR-4)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | T1 |
| Requirements | FR-1 (all three scenarios), FR-2 (*Attribution complete*), FR-3 (*No diff*), NFR-1, NFR-4 |
| Design | DD-2, §5 |
| Skills | `tdd` |
| Review | `full`: the drift guard for third-party bytes |

**Scope:** Create `test/openseo-bundle.test.js` (with an `@akili-spec changes/openseo-integration` header). Hard-code the upstream sha256 values from design §5 and the shipped values from T1. Assert:

1. Each shipped file's raw-byte sha256 equals its shipped value, with the failure message naming the file.
2. Each `SKILL.md`, after its A-rows are reversed by exact single-occurrence replacement (asserting that each occurrence exists), equals its upstream hash.
3. No line-ending normalization anywhere: the test reads `Buffer`s.
4. Frontmatter fields: `author`, `source` (full SHA, `v1.0.38`), `license: MIT`, `adapted-by`, `binding: conditional`.
5. Each `NOTICE` lists exactly its folder's A-IDs, for example none beyond A2 for `seo-report`.
6. `UPSTREAM.md` lists the same hashes as the test.
7. The `.gitattributes` lines exist.
8. The core `seo-audit` tree hashes equal the baseline values, hard-coded from `a271a4d`, and the core tree contains no `openseo`, case-insensitive.
9. The test reads nothing under `docs/specs/` or `/tmp`: a static check of its own source.

| Verification field | Value |
|---|---|
| Verification | `node --test test/openseo-bundle.test.js` |
| Falsifier | (a) Append one space to `seo-report/SKILL.md` → assertion 1 goes red and names `seo-report/SKILL.md`. (b) Change the description prefix on `ai-visibility-audit` to `Requires OpenSEO MCP.` → assertion 2 goes red (the reversal finds no occurrence). (c) Delete one line in core `seo-audit/SKILL.md` → assertion 8 goes red. Each is run against the post-change code and reverted |
| Red run | predicted — greenfield artifact (observed in T2): the first run before the shipped hashes are filled in fails on assertion 1 with a mismatch; quote it |
| Disqualifier | Hashes computed by the test from the files it checks (a tautology), or reversal that uses a global replace (which hides A3 over-application) |
| Consumers | none outside the new file |

**Done:** the test is green, all three falsifiers were observed red and reverted, and the reds are quoted in `execution.md`.

---

## T3: Counts, catalog and fixtures (FR-11 *Inventory*: totals and catalog)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | S |
| Dependencies | T1 |
| Requirements | FR-11 *Inventory* (45 everywhere, `SKILL_FILE_EXPECTED` +16, catalog `conditional`) |
| Design | §9, P-13, P-14, P-15, P-16 |
| Skills | none |
| Review | `checklist`: mechanical count updates against an enumerated list |

**Scope:**
- Update every P-13 reader of 41 to 45, including the `docs/cli.md:327,339,360,377` totals and the `install-cursor` comments.
- `SKILL_FILE_EXPECTED` `+ 16`, with the message string extended (`+ 16 openseo bundle`).
- `SKILL_CATALOG` in `flow.mjs` gets 4 entries `{ binding: 'conditional' }` in alphabetical order.
- `test/akili-panel-flow.test.js:1448` conditional list +4, and `conditional (12)` → `(16)` at `:1522,1544`.
- `test/fixtures/doctor-codex-baseline.txt` gets 4 `OK <name>` lines in sorted position, plus any summary count in that fixture.
- The plugin stays `1.2.0` (P-16).
- **Re-run the P-13/P-14 greps first.** List every hit, and treat a hit not in the design as a finding (KZ-changes--archify-diagrams-2).

| Verification field | Value |
|---|---|
| Verification | `node --test test/install-cursor.test.js test/install-akili-panel.test.js test/akili-panel-flow.test.js test/akili-panel-catalog.test.js test/akili-panel-cli-coverage.test.js test/install-grokbot.test.js test/akili-security-command.test.js test/diagram-design.test.js test/akili-marketing-docs.test.js` |
| Falsifier | Omit `seo-report` from `SKILL_CATALOG` → `akili-panel-catalog.test.js` goes red |
| Red run | Observed at baseline: `ls -d .claude/skills/*/` with `SKILL.md` → `41`, and `grep -c openseo-audit .claude/skills/akili-panel/hooks/flow.mjs` → `0`. After T1 the count tests go red on `41 !== 45`; quote the first failure |
| Disqualifier | A count updated where it refers to something else (for example `geo.md:41` or `SKILL.md:41`); the hand-removed hits listed in P-13 stay unchanged |
| Consumers | P-13 and P-14 lists (design §11), in full |

**Done:** the listed tests are green, and the grep re-run is recorded with no unlisted hit, or each new hit is fixed and recorded.

---

## T4: Foreign copies survive install and update (FR-10, NFR-3)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | T1 |
| Requirements | FR-10 (all three scenarios), NFR-3 |
| Design | DD-4, §7.2, P-1 to P-4, P-22 |
| Skills | `tdd` |
| Review | `full`: installer behavior on user data |

**Scope:**
- Create `test/install-openseo-foreign.test.js` in the `test/install-nestjs-foreign.test.js` pattern: a real CLI subprocess with `HOME` and `cwd` set to a scratch directory.
- For each of the 6 targets × 4 names, it plants a foreign folder holding `SKILL.md` with unique bytes and no `UPSTREAM.md`. It asserts:
  - `install` → skipped as foreign, bytes unchanged;
  - `update` → still skipped, bytes unchanged;
  - `install --force` → replaced by AKILI's copy, with `UPSTREAM.md` present.
- For Grok Bot, the existing ownership record path applies (P-2).
- Then add the 4 names to `VENDORED_ENTRIES` and update the comments at `bin/akili.js:893-905`, `:1433` and `:1975`.
- Also assert that no MCP config file appears in the scratch `HOME` after install (NFR-3).

| Verification field | Value |
|---|---|
| Verification | `node --test test/install-openseo-foreign.test.js test/install-nestjs-foreign.test.js test/install-impeccable-foreign.test.js` |
| Falsifier | Remove `seo-report` from `VENDORED_ENTRIES` → the `update` case for `seo-report` goes red (the foreign bytes are overwritten) on the 5 non-Grok-Bot targets |
| Red run | predicted — greenfield artifact (observed in T4): with the test written and before the `VENDORED_ENTRIES` edit, the `update` cases fail with overwritten bytes; quote one |
| Disqualifier | A fixture whose bytes equal AKILI's copy (an `identical` skip hides the overwrite), or a scratch `HOME` that leaks the real `~/.claude/skills` (which holds real foreign copies on the maintainer's machine; see requirements §1) |
| Consumers | `test/install-nestjs-foreign.test.js`, `test/install-impeccable-foreign.test.js` (the same policy), and `scripts/ci/install-layout-regression.js:541` (P-22: unaffected, run it to confirm) |

**Done:** 24 × 3 cases are green, the falsifier was observed and reverted, and the sibling foreign tests are green.

---

## T5: `/akili-seo` prerequisites, Tool Inventory and Phase 0 (FR-4, FR-5, FR-8 regression)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | T1 |
| Requirements | FR-4 *Connected*, *Not connected*; FR-5 (all); FR-8 *Absent MCP regression* |
| Design | §7.1 rows: Prerequisites, Tool Inventory, Phase 0 steps 6–7; DD-5, DD-6 (generic presence rule), P-18 |
| Skills | none (command prose) |
| Review | `full`: rules text that agents execute |

**Scope (4 edit sites in one file):**
- Prerequisite item 8 and its never-stop clause at `:62`.
- 3 Tool Inventory rows.
- Phase 0 step 6: generic presence detection by the server named `openseo`, or OpenSEO's own tool names together; never one host's prefix.
- Phase 0 step 7: the consent question.

Create `test/openseo-bridge.test.js` with one assertion per owned clause, plus:
- a regression assertion that prerequisites 1–7, the `:97` stop rule and the `:98` analytics question are byte-identical to baseline strings hard-coded in the test;
- the absence of any hard-coded host prefix (`mcp__`) in the new text;
- the NFR-1 self-check.

| Verification field | Value |
|---|---|
| Verification | `node --test test/openseo-bridge.test.js test/seo-analytics.test.js test/seo-analytics-contract.test.js test/flow-data.test.js` |
| Falsifier | Delete the "BUT no OpenSEO call before consent" sentence → its assertion goes red. Change one word of the `:98` analytics question → the regression assertion goes red |
| Red run | Observed at baseline: `grep -c 'OpenSEO: not connected' .claude/commands/akili-seo.md` → `0`; `grep -c 'OpenSEO: not run — declined at Phase 0'` → `0` |
| Disqualifier | An assertion that matches a keyword anywhere in the file rather than within its Phase 0 step (a presence-only match). Assertions scope to the step's text block |
| Consumers | `test/seo-analytics.test.js`, `test/seo-analytics-contract.test.js`, `test/design-skill-routing.test.js:156,204`, `test/flow-data.test.js` (P-11 quotes verbatim), `assets/flow/akili-flow.json:240-243` |

**Done:** the tests are green, the falsifiers were observed, and all P-11 quotes still resolve.

---

## T6: `/akili-seo` Phase 2C (FR-4 unauthenticated, FR-6, FR-7 classification, FR-8 mid-chain)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | T5 |
| Requirements | FR-4 *Present but unauthenticated*; FR-6 (all); FR-7 classification (DD-9); FR-8 *Error mid-chain* |
| Design | §7.1 Phase 2C row, DD-5, DD-7, DD-9 |
| Skills | none |
| Review | `full`: rules text |

**Scope (1 new section):** `### Phase 2C: OpenSEO bridge (optional)`, placed after Phase 2B and before Phase 3, with steps 2C.1 to 2C.5 exactly per design §7.1, including:
- DD-9's two lists and its fall-through (`classification: review`);
- the missing-skill line;
- the `stopped at` rule.

The `openseo-bridge` test gets one assertion per owned clause, scoped to the 2C block, including:
- the order of the four skill loads;
- that `seo-audit` is absent from 2C;
- that `openseo-audit` is absent from Phase 2 steps 2.1 to 2.8.

| Verification field | Value |
|---|---|
| Verification | `node --test test/openseo-bridge.test.js test/flow-data.test.js` |
| Falsifier | Swap 2C.3 and 2C.4 → the order assertion goes red. Write `seo-audit` instead of `openseo-audit` in 2C.3 → red |
| Red run | Observed at baseline: `grep -c '^### Phase 2C' .claude/commands/akili-seo.md` → `0`; `grep -c openseo-audit` → `0` |
| Disqualifier | An order check that only tests presence |
| Consumers | as T5 |

**Done:** green, and both falsifiers were observed.

---

## T7: `/akili-seo` Phases 3–5, Checklist and Error Handling (FR-7, FR-8, NFR-6)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | T6 |
| Requirements | FR-6 *No duplication* (report rule); FR-7 (all three); FR-8 *Error mid-chain* (Error rows), *Absent MCP regression* (sections), *Privacy*; NFR-6 |
| Design | §7.1 rows: Phase 3 list, `:313` sentence, Phase 4, Phase 5, Checklist, Error Handling; DD-8 |
| Skills | none |
| Review | `full`: rules text |

**Scope (7 edit sites):**
- Insert `14. OpenSEO Findings` and renumber to `15. Remediation Plan` and `16. Re-audit Schedule`, with the Remediation Plan rule that `OS-<n>` items join the SEO list.
- Extend the `:313` state sentence with the closed OpenSEO state set.
- Phase 4 bullet.
- Phase 5 bullet.
- 3 Checklist rows.
- 2 Error Handling rows.

Update the `test/seo-analytics.test.js:292-305` pins to the new numbers: `15. ` for the item-14 lookup (P-12). Bridge test assertions are added per clause. Measure the command's growth: `git diff --stat a271a4d -- .claude/commands/akili-seo.md` gives at most about 60 added lines in total across T5–T7.

| Verification field | Value |
|---|---|
| Verification | `node --test test/openseo-bridge.test.js test/seo-analytics.test.js test/seo-analytics-contract.test.js test/flow-data.test.js`; the `git diff --stat` above |
| Falsifier | Add "Off-repo actions" items to the Phase 4 prompt bullet list → the BUT assertion goes red. Leave the old `14. Remediation Plan` → the renumber assertion goes red |
| Red run | Observed at baseline: `grep -c '^15\. Remediation Plan'` → `0`; `grep -c '^14\. OpenSEO Findings'` → `0`; `grep -c 'Off-repo actions'` → `0` |
| Disqualifier | The seo-analytics test edited to weaken its assertion (anything beyond the number change) |
| Consumers | `test/seo-analytics.test.js:292-305` (edited), plus T5's list |

**Done:** green, the growth is measured and within NFR-6 (or the overrun is reported as a tripwire), and the falsifiers were observed.

---

## T8: The guide `docs/integrations/openseo.md` (FR-9 content, *Generic content*, *Twelve skills*)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | T1 |
| Requirements | FR-9 (content bullets, *Generic content*, *Twelve skills named*); FR-8 *Privacy* (the guide states the data shared) |
| Design | DD-10, DD-11, P-19, P-20 |
| Skills | `cognitive-doc-design` |
| Review | `full`: public doc, privacy bar |

**Scope:**
- Write the page per DD-10, in English, leading with the answer. Its sections:
  1. What OpenSEO is, and the non-affiliation statement.
  2. What AKILI bundles, with the rename.
  3. Connect: the host-neutral shape, the Claude Code command, the other hosts' generic line, and self-hosting.
  4. The free check.
  5. Credits and data.
  6. All 12 skills in a table: bundled yes/no, install path.
  7. Installing the other 8: the plugin path or the loose path with the rename.
  8. Collisions and `--force`.
  9. How `/akili-seo` uses it.
- Create `test/openseo-guide.test.js` with:
  - the DD-11 scan;
  - the 12 names, with exactly 4 marked bundled;
  - the rename sentence;
  - no host-specific syntax beyond the Claude Code line;
  - the NFR-1 self-check.

| Verification field | Value |
|---|---|
| Verification | `node --test test/openseo-guide.test.js` |
| Falsifier | Insert `contact: someone@client-domain.com` → the scan goes red. Insert `https://client-site.co` → the host allow-list goes red. Remove `seo-coach` from the table → the 12-name assertion goes red |
| Red run | predicted — greenfield artifact (observed in T8): `ls docs/integrations/openseo.md` → `No such file or directory` at baseline (observed); the test's first run before the page exists fails with `ENOENT`, to be quoted |
| Disqualifier | A scan that skips code blocks (a key in a config sample is the likeliest leak) |
| Consumers | none yet (links come in T9) |

**Done:** green, three falsifiers were observed, and a Reviewer reads the page whole for prose leaks (the residual of requirements §8).

---

## T9: Skill pages, inventory rows, governance and links (FR-9 *Linked*, FR-11)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | M |
| Dependencies | T3, T8 |
| Requirements | FR-9 *Linked*; FR-11 *Inventory* (rows and pages), *Governance rule*, *Wired* |
| Design | DD-1, DD-12, P-14 |
| Skills | `cognitive-doc-design` |
| Review | `full`: the governance rule is policy text |

**Scope:**
- Four `docs/skills/<name>.md` pages, per DD-12, each linking to the guide.
- Four `docs/skills/README.md` rows: `conditional`, "Ben Senescu — OpenSEO (MIT)", integration point `/akili-seo` Phase 2C.
- `docs/overview.md`:
  - skill rows in the `seo-audit` group;
  - the mechanism row "OpenSEO bridge (`/akili-seo`)";
  - the glossary entry "Phase 2C";
  - the guide link.
- `docs/skills/governance.md`:
  - the new subsection *Adapted third-party with provenance*, placed after *Vendored third-party (verbatim)*, which stays unchanged;
  - the four names in the `conditional` binding row with "(`/akili-seo` Phase 2C)" and no "not yet wired".
- `docs/commands/akili-seo.md`: one "OpenSEO bridge (optional)" section linking to the guide.
- Add assertions to `test/openseo-guide.test.js` for:
  - the links;
  - the README and overview rows;
  - the governance category;
  - no "not yet wired" on the four;
  - the verbatim subsection unchanged against its baseline text, hard-coded.

| Verification field | Value |
|---|---|
| Verification | `node --test test/openseo-guide.test.js test/docs-overview*.test.js test/akili-panel-catalog.test.js`; `npm test` |
| Falsifier | Add "not yet wired" to the `seo-report` governance entry → red. Edit one word of the verbatim subsection → red |
| Red run | Observed at baseline: `grep -c -i 'adapted third-party with provenance' docs/skills/governance.md` → `0` |
| Disqualifier | Rows that state a total not re-counted at HEAD (KZ-002) |
| Consumers | the docs-overview tests (row shape), the P-14 enumerations in docs |

**Done:** green; every new claim is quote-checked at HEAD.

---

## T10: CHANGELOG and full verification (FR-12, FR-3, NFR-3, NFR-5)

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | S |
| Dependencies | T2 to T9 |
| Requirements | FR-12; FR-3 *No diff* (THEN); NFR-3; NFR-5 |
| Design | DD-14 |
| Skills | `cognitive-doc-design` |
| Review | `full`: aggregate claims (KZ-002) |

**Scope:**
- One `### Added` entry under `[Unreleased]`. It names:
  - every-app/open-seo, MIT, Copyright (c) 2026 Ben Senescu, plugin v1.0.38 and `90ec204eea64ac7ee6347f01ddd50f3c8edbd246`;
  - the 4 skills and the rename;
  - the A4 prefix;
  - Phase 2C;
  - the guide;
  - the foreign-copy protection;
  - the total of 45 skills;
  - minor.
- Then run the full gate: `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`, `node bin/akili.js install --tool all --dry-run`, `node bin/akili.js doctor --tool all`, and `git diff a271a4d -- .claude/skills/seo-audit/` (empty).
- Run `git grep -n "model:" .claude/commands/` (no new hit) and `git diff a271a4d --stat -- bin/` (only `akili.js`, only the T4 lines).
- Run the falsifying grep for each CHANGELOG claim before writing it.

| Verification field | Value |
|---|---|
| Verification | the commands above, each output quoted in `execution.md`; the test count is 2892 plus the new tests, with 0 fail |
| Falsifier | Write "ships 44 skills" → the KZ-002 quote-check against `ls` fails. A non-empty `seo-audit` diff fails FR-3 |
| Red run | Observed at baseline: `grep -c 'every-app/open-seo' CHANGELOG.md` → `0` |
| Disqualifier | A green `npm test` run in a tree with uncommitted edits from another session (AGENTS.md: one session per checkout), or a `pack:dry-run` that does not list the four folders |
| Consumers | the CHANGELOG tests that read the newest section (AGENTS.md rule) |

**Done:** every gate is green with its output quoted, and the dry-run and doctor list the four skills.

---

## T11: HITL live walk (P-8, P-9, P-10; the runtime defect class)

| Field | Value |
|---|---|
| Status | `[ ]` |
| Size | S |
| Dependencies | T10 |
| Requirements | requirements §8 row "agent misreads the bridge" (substitute gate); FR-4, FR-5, FR-6, FR-7 at runtime |
| Design | P-8, P-9, P-10 (UNVERIFIED rows settled here) |
| Skills | none |
| Review | `checklist`: the verdict per numbered check comes from JC (KZ-changes--akili-panel-polish-1) |

**Scope:** JC runs `/akili-seo` against a site of their choosing (never named in any committed file), with the installed build. Six numbered checks, each with its own verdict:

1. **P-10 first:** with the OpenSEO MCP connected, the agent reports `OpenSEO: connected` from the tool inventory alone, with no OpenSEO call before the consent answer (the transcript shows none).
2. Consent is asked once, separate from the analytics question; it names credits and domain sharing.
3. After yes, `whoami` runs. P-8 (credits spent by `whoami`) and P-9 (OAuth on first use) are recorded as observed.
4. The chain order is followed; `openseo-audit` is loaded, not core `seo-audit`.
5. The report has section 14, with `OS-<n>` findings citing the OpenSEO report, Off-repo actions outside the prompt, and no token or email in any file.
6. **Held-out case:** with the OpenSEO MCP disabled, the run shows only `OpenSEO: not connected` as new output, and no new question.

| Verification field | Value |
|---|---|
| Verification | JC's verdict per number, quoted verbatim in `execution.md`; the transcript excerpts are kept local, never committed if they contain the site or account |
| Falsifier | Any OpenSEO tool call before the consent answer in check 1 → FAIL, and P-10 or DD-6 goes to the Pivot Protocol |
| Red run | n/a — a manual walk; there is no automated red |
| Disqualifier | An overall "looks good" with no verdict per number; an unanswered number stays open |
| Consumers | none |

**Done:** six verdicts recorded. P-8, P-9 and P-10 are updated in `design.md` as verified or refuted, and a refuted row goes to the Pivot Protocol.

---

## Requirement ID Index

| ID | Tasks |
|---|---|
| FR-1 | T1, T2 |
| FR-2 | T1, T2 |
| FR-3 | T2, T10 |
| FR-4 | T5, T6, T11 |
| FR-5 | T5, T11 |
| FR-6 | T6, T7, T11 |
| FR-7 | T6, T7, T11 |
| FR-8 | T5, T6, T7, T8 |
| FR-9 | T8, T9 |
| FR-10 | T4 |
| FR-11 | T3, T9 |
| FR-12 | T10 |
| NFR-1 | T2, T4, T5, T8 |
| NFR-2 | all |
| NFR-3 | T4, T10 |
| NFR-4 | T1, T2 |
| NFR-5 | T10 |
| NFR-6 | T7 |
