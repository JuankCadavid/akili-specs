# Tasks: Video Production QA

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/video-production-qa` |
| Depth | Standard |
| Type / Deliverable | Change / software · AI Agent: no |
| Approval Mode | gated through Phase 1; pre-approved for routine gates from the Phase 2 review onward (Juan Carlos, 2026-12-20). The exceptions still stop |
| Tasks | 11 · est. ~830 LOC, re-baselined to ≈ 1,000 at execute (owner, 2026-12-20) · ~22 review rounds (design §12, the budget tripwire) · 1 PR (see *PR strategy*) |
| Commit prefix | `[SPEC:changes/video-production-qa]` |
| Baselines | Every *Red run* reading below was observed at `a1cddc3` on Node v22.23.4. `node --test test/video-production.test.js test/install-cursor.test.js` → `# tests 45 / # pass 45 / # fail 0` |
| Owner constraints | English only, in our own words (MIT/Apache-2.0 respected; no third-party text, code or audio); HyperFrames is the only engine; every HyperFrames and `ffmpeg-skill` figure stays `UNVERIFIED`; nothing is downloaded, installed or rendered (NFR-5); no commit, push or publish without Juan Carlos |
| Draft | The calibration draft at `/private/tmp/claude-501/s/862396462970/scratchpad/draft/skill/` may be reused only after the task's own-words check passes (DD-18). It is a scratch copy, not a source |
| Phase 3 gate | auto-approved (pre-approved mode), 2026-12-20. Under Juan Carlos's mandate for routine gates. The Verification Checklist passed (see the Review Handoff) |

### Order

1. **T1 → T2** (same test file). Together they write every guard and clause assertion first. Afterwards the suite is red on purpose, and each content task turns its own assertions green.
2. **T3 → T4** (`SKILL.md`). Beside them, in parallel: **T5**, **T6**, **T7**, **T8**, **T9** and **T10**. Each of those edits one file or one set of new files.
3. **T11** runs after T1–T10. It covers the docs, the CHANGELOG, and the full verification.

The parallel width cap is 2–4 (`akili-execute.md` Step 1).

### Shared conventions

- **Quiet-tree rule.** No `npm test` or `npm run …` while a delegated agent is active (AGENTS.md *Concurrency*). Scoped suites run after the task's own Implementer returns. The full suite runs at T11.
- **Falsifier convention.**
  - A falsifier is a mutation executed **against the post-change text** in the task's Done step, with its observed output quoted in `execution.md`.
  - A baseline reading of `0` for a clause that does not exist yet is a precondition, not a red run.
  - The red runs of new assertions (T1, T2) are observed in those tasks. The readings they will fail on are quoted below.
- **Assertion ownership.** T2 tags every new assertion with its FR and clause in the test name. A content task's Done criteria read "its tagged assertions are green". Assertions owned by later tasks may stay red until T11.
- **Own-words check** (DD-18, P-16). Every task that writes a new reference or the Attribution starts with a side-by-side read of the source's §1–§3 and the guide's teardown template, and quotes the result in `execution.md`. A sentence-level or list-order match fails the task. Criteria, numbers and facts may match.
- **Shared pre-review sweep** for every rules-text task:
  - Run the guard greps on the changed files: the outward words and the five phrases off the consent line, the vendor name, the excluded engines, brand values, and the `UNVERIFIED` marker on each listed figure.
  - Quote-check every summary clause against HEAD (KZ-002).
- **No spec-path reads in tests** (NFR-8; self-check at `test/video-production.test.js:530`).
- **Nothing runs on this Mac** (NFR-5). No HyperFrames, `ffmpeg-skill` or `ffmpeg` command is executed. Verification is text-contract tests and greps.

---

### T1 — Test guards and caps (existing assertions)

- **Status:** [x] · **Size:** M · **Depends on:** none
- **Requirements:** FR-14 (guards, file count); FR-2 *First render* AND IT MUST (figure pattern); FR-4 *Placement* THEN, BUT and AND IT MUST; NFR-4 (caps), NFR-8
- **Design:** DD-3, DD-7, DD-14, DD-16; §9; P-1, P-2, P-3, P-4, P-5, P-10, P-12
- **Scope:**
  - `test/video-production.test.js`:
    1. Caps at `:145-150` and `:529-531`: exactly 8 files, ≤ 40,000 bytes.
    2. The allowed subcommand set (`:153`) adds `doctor`, `--version` and the two-word `telemetry disable`. The capture (`:160-161`) handles both.
    3. The outward guard (`:154`) adds the five phrases (`auth login`, `media-use generate`, `usage events`, `reverse workflow`, `hosted transcription`), allowed only on the `**Consent rule.**` line.
    4. The vendor-name guard (`:128-143`) scans every skill file. The `SKILL.md` allowances stay as they are.
    5. The SKIP test (`:405-418`) pins seven names, and its capture widens to `` `([a-z -]+)` ``.
    6. The first-render pattern (`:220`) changes to the two marked figures (DD-7).
  - `test/install-cursor.test.js`: `SKILL_FILE_EXPECTED` gets +5 (`:261`), and the comments at `:234`, `:359` and the message at `:265` are updated.
- **Tests / Verification:**
  1. `node --test test/video-production.test.js test/install-cursor.test.js`. Every edited assertion is red on the baseline skill, for the reason its name states, before T3–T8 land.
  2. `git diff --stat test/` shows only these two files.
- **Falsifier:** post-change, set the cap back to `3` → the 8-file assertion reads green on the baseline and red after T7/T8. Also delete `doctor` from the allowed set → the T3 content fails the subcommand guard. Observe, quote and revert both.
- **Red run:** baseline readings the edited assertions fail on (observed at a1cddc3):
  - `find .claude/skills/video-production -type f | wc -l` → `3`, and the bytes → `17306`, so "expected exactly 8 files" goes red.
  - `grep -c "200 MB" SKILL.md` → `1`, and no `204 MB` / `283 MB`, so the new figure pattern goes red.
  - The SKIP capture `` `([a-z ]+)` `` cannot match `--version`, so the seven-name pin is red until T4.
- **Disqualifier:**
  - A red that comes from a syntax or setup error rather than the named assertion.
  - A cap raised above 40,000 B, or a file count stated as a range.
  - A guard loosened to make a draft pass.
- **Consumers:** `test/video-production.test.js` (whole suite); `test/install-cursor.test.js:234,261,265,359`; `test/modern-web-guidance.test.js:857` (must stay green, and it is not edited).
- **Review:** `full`. Guards are the spec's only automated gate for its dominant defect class.
- **Done:**
  - The falsifiers and the reds are quoted.
  - No assertion is weakened. Each edited assertion keeps or tightens its old obligation.
- **Skills:** `video-production`, `tdd`

### T2 — New clause assertions (one per scenario clause)

- **Status:** [x] · **Size:** L · **Depends on:** T1 (same file)
- **Requirements:** every scenario clause in the *Coverage* table: 52 `THEN` / `BUT` / `AND IT MUST` and the one plain `AND`. NFR-2, NFR-3, NFR-8
- **Design:** DD-4, DD-6, DD-8, DD-13, DD-14; §7.7
- **Scope:** `test/video-production.test.js` gets 52 new tests (amended at execute from 53, 2026-12-20), each named `FR-n <scenario>: <clause>`, reading only `.claude/skills/video-production/**` and `.claude/commands/akili-{propose,resume}.md`. Among them:
  - the `UNVERIFIED` marker on every line holding 0.10.52, 283 MB, 204 MB, 4.40.43, 1.28, `<clone>/scripts/`, a *Known tool facts* bullet, or `npx hyperframes doctor|--version|telemetry` (DD-4);
  - the brand rejects (6-digit hex, 120/250/384 px, 1440, 3:4) across all files (DD-8);
  - the excluded engines on at most one line containing "excluded" (DD-13);
  - privacy item 4 placement, with `privacyRule(3)` still sanitize (DD-6);
  - the two command pointer lines (§7.5).
- **Tests / Verification:** `node --test test/video-production.test.js`. Count the new tests (`test(` before and after; the difference is 52: 46 clause tests and 6 design guards, with the no-re-encode guard inside DD-13; amended at execute, 2026-12-20). Every new assertion is red on the baseline content.
- **Falsifier:**
  - Post-T3, strip the marker from the 0.10.52 line → the DD-4 assertion is red.
  - Add `#2D6BFF` to a draft example → the brand reject is red.
  - Observe, quote and revert both.
- **Red run:** predicted — greenfield assertions (observed in T2). Readings they fail on (observed at a1cddc3): `SKILL.md` has `reverse-any-video` 0, `save-exact` 0, `Traceability` 0, `media-use generate` 0, `## References` 0. `akili-propose.md` has `reference-teardown` 0. `akili-resume.md` has `session-memory` 0.
- **Disqualifier:**
  - An assertion that passes on the baseline (it tests nothing new).
  - An assertion keyed on a phrase only the draft uses, when the clause allows other wording; assert the obligation, not the draft's sentence.
  - A test that reads `docs/specs/`.
- **Consumers:** same as T1.
- **Review:** `full`. The clause map is what proves coverage.
- **Done:**
  - Every *Coverage* row names its assertion's test title.
  - The 52 reds are summarized as a count per FR, with the falsifiers quoted.
- **Skills:** `video-production`, `tdd`

### T3 — `SKILL.md` part A: engine, Step 0, commands, references

- **Status:** [x] · **Size:** M · **Depends on:** T2
- **Requirements:**
  - FR-1: *Local CLI route* THEN, BUT and AND IT MUST; *Optional skills* THEN, BUT and AND IT MUST.
  - FR-2: the global-evidence sentence.
  - FR-3: the commands table rows.
  - FR-12: the `inspired-by` line.
  - FR-13: *Excluded tools* THEN and BUT.
  - NFR-3 and NFR-7.
- **Design:** §7.1 rows *Frontmatter*, *Intro*, the three *Step 0* rows, *Commands table*, *References*; DD-1, DD-2, DD-5, DD-12, DD-13; P-10, P-11, P-14a, P-14b, P-15
- **Scope:** `.claude/skills/video-production/SKILL.md`, 7 sites: the `inspired-by` line; the Engine line; the core-set row; the new Project-local CLI row; the global row; the commands table rows; the References section.
- **Tests / Verification:**
  1. T2's FR-1, FR-12 and FR-13 assertions and T1's subcommand guard are green.
  2. `grep -n -- "save-exact" SKILL.md | grep -c -- " -g"` → 0.
  3. `grep -ciE "remotion|openmontage|opuscar" SKILL.md` → 1, on the line containing "excluded".
- **Falsifier:** post-change, append ` -g` to the `npm install` route → check (2) reads 1, and T2's FR-1 BUT is red. Observe, quote and revert.
- **Red run:** at a1cddc3, `grep -c` gives `save-exact` 0, `reverse-any-video` 0, `video-shotcraft` 0, `## References` 0, `excluded` 0 (preconditions). The red is T2's FR-1/FR-12/FR-13 assertions, quoted in T2.
- **Disqualifier:**
  - A version, size or flag written without the marker.
  - The optional skills written into the gate's pass rule.
  - An engine other than HyperFrames offered as a route, option or fallback.
- **Consumers:** `test/video-production.test.js:111-121` (`inspired-by`), `:128-143` (vendor-name lines), `:152-175` (outward and subcommand guards); `docs/skills/video-production.md` (T11).
- **Review:** `full`. The skill's entry point.
- **Done:**
  - Checks and falsifier quoted.
  - P-15's marker sits on the `doctor` row.
  - P-14a and P-14b stay `UNVERIFIED` (owner: post-merge live check, Juan Carlos).
- **Skills:** `video-production`, `cognitive-doc-design`

### T4 — `SKILL.md` part B: privacy, render rules, attribution

- **Status:** [x] · **Size:** M · **Depends on:** T3 (same file)
- **Requirements:**
  - FR-2 *First render*: THEN, BUT and AND IT MUST.
  - FR-3 *Render recorded*: THEN and BUT.
  - FR-4: *Hosted transcription* THEN and BUT; *Approved voice* THEN and BUT; *Placement* THEN, BUT and AND IT MUST.
  - FR-12 *Credits*: THEN and AND IT MUST.
  - FR-14: the SKIP list.
  - NFR-1 and NFR-3.
- **Design:** §7.1 rows *Privacy item 1*, *item 2*, *item 4*, *first-render row*, *Traceability*, *Attribution*; DD-3, DD-5, DD-6, DD-7, DD-12, DD-16, DD-18; P-5, P-13, P-14c, P-14g, P-16
- **Scope:** `SKILL.md`, 6 sites: privacy item 1 (seven-name SKIP list, the telemetry sentence); item 2 (the consent line extended in place); item 4 (new, after item 3); the first-render row figure; the Traceability row; the Attribution section.
- **First step:** the own-words check on the Attribution (P-16).
- **Tests / Verification:**
  1. T1's SKIP test, outward guard and first-render pattern pass, and T2's FR-2, FR-3, FR-4 and FR-12 assertions pass.
  2. `grep -c "Consent rule" SKILL.md` → 1. Every one of the five phrases is on that line.
  3. `node --test test/video-production.test.js`: `privacyRule(3)` still reads sanitize.
- **Falsifier:** post-change, copy `hosted transcription` onto the Attribution line → the outward guard is red. Also put `HYPERFRAMES_SKIP_SKILLS=1` on `skills update` → the SKIP test is red. Observe, quote and revert both.
- **Red run:** at a1cddc3, `grep -c` gives `200 MB` 1, `Traceability` 0, `media-use generate` 0, `auth login` 0, `hosted transcription` 0. The T1 first-render and SKIP assertions are red on that text (quoted in T1).
- **Disqualifier:**
  - A clause of the old first-render row dropped. Every one except the figure stays verbatim.
  - The consent line split over two lines.
  - "publish" or any other outward word in the Attribution.
  - The own-words check written after the text.
- **Consumers:** `test/video-production.test.js:220` (first render), `:337`/`:397` (privacy items), `:405-418` (SKIP); `docs/skills/video-production.md:7`, `:47` (T11); `CHANGELOG.md:442` and `releases/v2.34.0.md:19` (released, kept).
- **Review:** `full`. Consent and privacy rules.
- **Done:**
  - Own-words result quoted.
  - Checks and falsifiers quoted.
  - P-14c and P-14g stay marked.
- **Skills:** `video-production`, `cognitive-doc-design`

### T5 — `acceptance-criteria.md`: profile lead, rows 1, 11, 12, defect row

- **Status:** [x] · **Size:** S · **Depends on:** T2
- **Requirements:** FR-8 *Project profile* THEN; FR-11 *Check ok, safe zone warned* THEN and BUT; FR-6 row 11 by stills; NFR-2, NFR-3
- **Design:** §7.2; DD-1, DD-4
- **Scope:** `references/acceptance-criteria.md`, 5 sites: the lead line; row 1's value; new rows 11 and 12; the defect-class row. Rows stay in numeric order (10, 11, 12).
- **Tests / Verification:**
  1. T2's FR-8 and FR-11 assertions pass.
  2. `grep -n "^| 1[0-2] " acceptance-criteria.md` shows rows 10, 11, 12 in order.
- **Falsifier:** post-change, drop "record both, never the exit status alone" → T2's FR-11 BUT is red. Observe, quote and revert.
- **Red run:** at a1cddc3, `grep -c "^| 1[12] "` → 0 and `grep -c delivery-profiles` → 0 (preconditions). The red is in T2's FR-8/FR-11 assertions.
- **Disqualifier:**
  - A brand value in a row.
  - A `check` behaviour stated without the marker.
  - Rows out of order.
- **Consumers:** `.claude/commands/akili-specify.md:70` (loads these criteria; unchanged); `test/video-production.test.js` (criteria reads, if any; grep at the task's start).
- **Review:** `checklist`. One file, 5 sites, rules text.
- **Done:** checks and falsifier quoted.
- **Skills:** `video-production`

### T6 — `render-evidence.md`: items 8 and 9, evidence files, final look

- **Status:** [x] · **Size:** S · **Depends on:** T2
- **Requirements:**
  - FR-3 (item 9).
  - FR-5: *Read-only* THEN and BUT; *Evidence, not approval* THEN and BUT.
  - FR-7 (the final look walks the checklist).
  - FR-11 (evidence items).
- **Design:** §7.3; DD-11, DD-17; P-6, P-7
- **Scope:** `references/render-evidence.md`, 5 sites: item 8 *Delivery QA*; item 9 *Versions*; *Evidence files* item 1 (redirects); final-look step 2; step 4 (items 4–6 and 8, the delivery sheet `not verified` unless inspected). Items stay in numeric order (7, 8, 9).
- **Tests / Verification:**
  1. T2's FR-5 and FR-7 evidence assertions pass.
  2. `grep -c "references/review-checklist.md\|references/qa-gate.md" render-evidence.md` → ≥ 2.
- **Falsifier:** post-change, delete "and the before and after hashes match" → T2's FR-5 *Read-only* BUT is red. Observe, quote and revert.
- **Red run:** at a1cddc3, `grep -c "^| [89] "` → 0 and `grep -c "review-checklist\|qa-gate"` → 0 (preconditions). The red is in T2.
- **Disqualifier:**
  - A QA pass worded as approval.
  - The delivery contact sheet counted as verified without a reviewer.
- **Consumers:** `.claude/commands/akili-test.md:116`, `akili-validate.md:69`, `:172` (load this file; unchanged, P-6, P-7); `docs/skills/video-production.md:61-62` (T11).
- **Review:** `checklist`. One file, 5 sites.
- **Done:** checks and falsifier quoted.
- **Skills:** `video-production`

### T7 — New references: `qa-gate.md`, `delivery-profiles.md`

- **Status:** [x] · **Size:** M · **Depends on:** T2
- **Requirements:**
  - FR-5: *Installed, off-profile master* THEN and AND; *Read-only* THEN and BUT; *Tool gotchas* THEN and BUT.
  - FR-6 *No QA skill*: THEN, BUT and AND IT MUST.
  - FR-8: *Generic examples* THEN and BUT; *Project profile* THEN.
  - NFR-1, NFR-2, NFR-3.
- **Design:** §7.4 rows `qa-gate.md`, `delivery-profiles.md`; DD-4, DD-8, DD-11, DD-13, DD-17, DD-18; P-14d, P-14e, P-14f, P-16
- **Scope:** two new files under `.claude/skills/video-production/references/`.
- **First step:** the own-words check (P-16).
- **Tests / Verification:**
  1. T2's FR-5, FR-6 and FR-8 assertions pass, along with DD-4 markers and DD-8 brand rejects.
  2. `wc -c` of both files, recorded.
- **Falsifier:** post-change, add the generic `ffmpeg … -pix_fmt yuv420p` re-encode line to the pixel-format note → T2's DD-13 engine assertion, or the "no re-encode" assertion, is red. Observe, quote and revert.
- **Red run:** predicted — greenfield artifact (observed in T7). T2's assertions on these files fail with "file not found" at baseline. The quoted red must name the content assertion once the file exists empty.
- **Disqualifier:**
  - Any `ffmpeg-skill` flag or figure without the marker.
  - A hash command for only one OS.
  - A Measurements row that fails on a warning.
  - Text reused from the draft without the own-words check.
- **Consumers:** `test/install-cursor.test.js:261` (+5, T1); `docs/skills/video-production.md` `## Source` (T11).
- **Review:** `full`. New rules text and the own-words risk.
- **Done:**
  - Own-words result, checks and falsifier quoted.
  - P-14d, P-14e and P-14f stay marked.
- **Skills:** `video-production`, `cognitive-doc-design`

### T8 — New references: `review-checklist.md`, `session-memory.md`, `reference-teardown.md`

- **Status:** [x] · **Size:** M · **Depends on:** T2
- **Requirements:**
  - FR-7: *Unverified item* THEN and BUT; *Pass cap* THEN and BUT; *Licensed sound only* THEN and BUT.
  - FR-9: *Resume* BUT and AND IT MUST (format side); *Spend* THEN and BUT.
  - FR-10 *Study, not copy*: THEN, BUT and AND IT MUST.
  - NFR-1 and NFR-10.
- **Design:** §7.4 rows `review-checklist.md`, `session-memory.md`, `reference-teardown.md`; DD-9, DD-10, DD-18; P-14e, P-16, P-21
- **Scope:** three new files under `references/`.
- **First step:** the own-words check against source §3.2, §3.4 and the guide's teardown template (P-16; A3-1 to A3-4, B3-1 to B3-3).
- **Tests / Verification:**
  1. T2's FR-7, FR-9 (format) and FR-10 assertions pass.
  2. `grep -c "^| [A-Z][A-Z][0-9]" review-checklist.md` → 25, and no two consecutive items map to consecutive source items in more than one group (recorded in the own-words result).
- **Falsifier:** post-change, change session-memory Rule 1 to "update the section in place" → T2's FR-9 BUT assertion (append-only) is red. Observe, quote and revert.
- **Red run:** predicted — greenfield artifact (observed in T8).
- **Disqualifier:**
  - A teardown template that asks to commit a still, clip, audio or transcript.
  - A session skeleton with no outbound *Left open* field.
  - Checklist items reordered back into source order.
  - An item that can pass without evidence.
- **Consumers:** `.claude/commands/akili-resume.md` (T10 reads the format); `execution.md` readers in P-21 (unchanged; Rule 2 keeps task entries intact); `docs/skills/video-production.md` (T11).
- **Review:** `full`. The own-words residue concentrates here.
- **Done:**
  - Own-words result quoted, with the item-order mapping.
  - Checks and falsifier quoted.
- **Skills:** `video-production`, `cognitive-doc-design`

### T9 — `/akili-propose` pointer

- **Status:** [x] · **Size:** XS · **Depends on:** T2
- **Requirements:** FR-10 (the propose pointer); FR-14 (mirror)
- **Design:** §7.5 row `akili-propose.md`; DD-2; P-18, P-25
- **Scope:** one new paragraph in `.claude/commands/akili-propose.md`, after the `### Deliverable Outline` template block (`:251`), plus a one-line mirror in `docs/commands/akili-propose.md`.
- **Tests / Verification:**
  1. T2's propose-pointer assertion passes.
  2. Run every suite P-25 lists: `node --test $(grep -ln "akili-propose" test/*.js)`. All of them stay green, apart from assertions owned by unfinished tasks.
- **Falsifier:** post-change, drop "triggers no availability gate" → T2's pointer assertion is red. Observe, quote and revert.
- **Red run:** at a1cddc3, `grep -c "reference-teardown" .claude/commands/akili-propose.md` → 0. The red is in T2.
- **Disqualifier:**
  - An existing line of the command edited. Only the paragraph is added.
  - The pointer worded so that the propose step loads the whole skill or its gate.
- **Consumers:** the 16 test files of P-25 (`command-contracts.test.js:101` and others); `docs/commands/akili-propose.md`.
- **Review:** `checklist`. One paragraph in a command file.
- **Done:** checks and falsifier quoted, and the suite list as run.
- **Skills:** `video-production`

### T10 — `/akili-resume` pointer

- **Status:** [x] · **Size:** XS · **Depends on:** T2
- **Requirements:** FR-9 *Resume*: THEN and AND IT MUST (resume side); FR-14 (mirror)
- **Design:** §7.5 row `akili-resume.md`; DD-2, DD-9; P-9, P-19, P-21, P-26
- **Scope:** one new bullet in `.claude/commands/akili-resume.md` Step 1, after the `REVIEW_SKIPPED` bullet (`:49`), plus a one-line mirror in `docs/commands/akili-resume.md`.
- **Tests / Verification:**
  1. T2's resume-pointer assertion passes.
  2. `node --test $(grep -ln "akili-resume" test/*.js)` stays green (P-26).
  3. The bullet reads the `Deliverable` row of `requirements.md` Document Control, and states that *Last Action* skips `## Session` sections.
- **Falsifier:** post-change, delete the *Last Action* clause → T2's FR-9 AND IT MUST assertion is red. Observe, quote and revert.
- **Red run:** at a1cddc3, `grep -c "session-memory" .claude/commands/akili-resume.md` → 0, and `grep -niE "video"` → 0 (P-19). The red is in T2.
- **Disqualifier:**
  - The bullet keyed on the proposal instead of `requirements.md`.
  - *Last Action* redirected to a session section.
- **Consumers:** `test/akili-review-contract-coverage.test.js:338`, `test/docs-overview-contract.test.js:218`, `test/akili-panel-flow*.test.js` (P-26); `docs/commands/akili-resume.md`.
- **Review:** `checklist`. One bullet in a command file.
- **Done:** checks and falsifier quoted.
- **Skills:** `video-production`

### T11 — Docs, CHANGELOG, full verification

- **Status:** [x] · **Size:** M · **Depends on:** T1–T10
- **Requirements:** FR-14 *Summary surfaces match the shipped text* THEN, plus the doc page, catalog rows and CHANGELOG bullets; NFR-4 (re-measured), NFR-6, NFR-9, NFR-10
- **Design:** §7.6; DD-14; P-13, P-22, P-23, P-24
- **Scope:**
  - `docs/skills/video-production.md`:
    - New sections: Delivery QA, Review checklist, Profiles, Session memory, Teardown, Engine.
    - The `:7` attribution sentence and the `:47` figure.
    - `## Source` lists all 8 files.
  - `docs/skills/README.md:60`.
  - `docs/overview.md:111`.
  - `CHANGELOG.md` > `Unreleased`: one minor note, with no spec path.
- **Tests / Verification:**
  1. `npm test` with 0 fail. The 45 baseline tests are still present, plus the new ones.
  2. `npm run verify:cli`.
  3. `npm run pack:dry-run`, which lists the 5 new files.
  4. `git diff --check`.
  5. `grep -n "200 MB" docs/skills/video-production.md` → 0.
  6. Quote-check every CHANGELOG and catalog claim against the shipped text (KZ-002).
- **Falsifier:** post-change, remove the Modern Web Guidance sentence from the doc page → `test/modern-web-guidance.test.js:857` is red. Observe, quote and revert.
- **Red run:** at a1cddc3, `grep -c "qa-gate\|Delivery QA" docs/skills/video-production.md` → 0 and `grep -c video-shotcraft docs/skills/README.md docs/overview.md CHANGELOG.md` → 0 / 0 / 0 (preconditions). The full-suite red is any T2 assertion still open.
- **Disqualifier:**
  - A green `npm test` with fewer than 45 + 52 tests in the two suites T1 and T2 touched (amended at execute, 2026-12-20).
  - A released CHANGELOG section edited.
  - A doc claim that no shipped line supports.
  - Running the suite while an agent is active.
- **Consumers:** `test/modern-web-guidance.test.js:857`; `test/docs-overview-contract.test.js`; `.claude/skills/akili-panel/hooks/flow.mjs:807` and `test/fixtures/doctor-codex-baseline.txt:67` (P-24; unaffected, confirmed by grep).
- **Review:** `checklist`. Docs and the changelog, with the full suite as the gate.
- **Done:**
  - All four verification commands quoted.
  - The budget actuals (tasks, LOC, rounds) compared with design §12.
- **Skills:** `video-production`, `cognitive-doc-design`

---

## Coverage (scenario and clause level)

| Requirement · scenario | Clause | Content owner | Assertion owner |
|---|---|---|---|
| FR-1 · Local CLI route | THEN local exact-pinned install, `doctor` with no-telemetry | T3 | T2 |
| | BUT no `-g` or global flag | T3 | T2 |
| | AND IT MUST mark 0.10.52 as an `UNVERIFIED` example | T3 | T2 |
| FR-1 · Optional skills | THEN 4 required unchanged; 2 optional by name | T3 | T2 |
| | BUT the gate never depends on them | T3 | T2 |
| | AND IT MUST note reverse as outward | T3 (and T4 consent line) | T2 |
| FR-2 · First render | THEN download notice (marked size), caches, network, wait for consent | T4 | T1 |
| | BUT no fixed or current size | T4 | T1 |
| | AND IT MUST keep every other first-render obligation | T4 | T1 |
| FR-3 · Render recorded | THEN three versions or `not used` | T4, T6 | T2 |
| | BUT never from memory; each from a command run | T4 | T2 |
| FR-4 · Hosted transcription | THEN local, or stop and ask | T4 | T2 |
| | BUT never on earlier consent | T4 | T2 |
| FR-4 · Approved voice | THEN the approved voice stays | T4 | T2 |
| | BUT no substitution without the owner | T4 | T2 |
| FR-4 · Placement | THEN new outward actions only on the consent line | T4 | T1 |
| | BUT never an instructed `npx hyperframes` command | T4 | T1 |
| | AND IT MUST NOT name the vendor off allowed lines | T3, T4, T7, T8 | T1 |
| FR-5 · Installed, off-profile master | THEN stream-summary and compliance fail, quoting values | T7 | T2 |
| | AND the task reports FAIL with those values | T7 | T2 |
| FR-5 · Read-only | THEN checksums recorded and equal | T7, T6 | T2 |
| | BUT differing checksums fail the gate | T7, T6 | T2 |
| FR-5 · Evidence, not approval | THEN final-look approval still required | T6, T7 | T2 |
| | BUT a QA pass is never approval | T6, T7 | T2 |
| FR-5 · Tool gotchas | THEN each marked, with the safe alternative | T7 | T2 |
| | BUT tool safe zone ≠ project safe zone | T7 | T2 |
| FR-6 · No QA skill | THEN rows 1–3 and 12 by fallback; skip recorded | T7 | T2 |
| | BUT never install to fill the gap | T7 | T2 |
| | AND IT MUST record row 11 by stills and final look | T7, T5 | T2 |
| FR-7 · Unverified item | THEN reads `not verified` | T8 | T2 |
| | BUT never reported as passed | T8 | T2 |
| FR-7 · Pass cap | THEN the author stops and reports | T8 | T2 |
| | BUT no fourth pass without the owner | T8 | T2 |
| FR-7 · Licensed sound only | THEN CC0 or CC BY with credit; link, author, licence recorded | T8 | T2 |
| | BUT no non-commercial or unknown licence | T8 | T2 |
| FR-8 · Generic examples | THEN no brand value | T7 | T2 |
| | BUT no Akili value as a default | T7 | T2 |
| FR-8 · Project profile | THEN values from the project, or an example adopted by name | T7, T5 | T2 |
| FR-9 · Resume | THEN latest session read first; resume reports the work it left open | T8, T10 | T2 |
| | BUT task entries never replaced or reordered | T8 | T2 |
| | AND IT MUST keep *Last Action* meaningful | T10 | T2 |
| FR-9 · Spend | THEN amount used against the approved cap | T8 | T2 |
| | BUT no estimate recorded as a figure | T8 | T2 |
| FR-10 · Study, not copy | THEN describes structure and rhythm | T8 | T2 |
| | BUT imports no footage, audio, text or templates | T8 | T2 |
| | AND IT MUST NOT install a teardown tool without consent | T8 | T2 |
| FR-11 · Check ok, safe zone warned | THEN warning recorded against row 11 | T5 | T2 |
| | BUT not dropped for exit status 0 | T5 | T2 |
| FR-12 · Credits | THEN each source named with its licence | T3, T4 | T2 |
| | AND IT MUST keep the HyperFrames/HeyGen/Apache-2.0 credit | T3 | T2 (and the existing FR-8 test) |
| FR-13 · Excluded tools | THEN at most one line, only as excluded | T3 | T2 |
| | BUT never a route, option or fallback | T3, T7 | T2 |
| FR-14 · Summary surfaces | THEN every claim holds | T11 | T11 (quote-check) |

Body obligations without a scenario:
- FR-10's propose pointer → T9.
- FR-14's guards → T1.
- FR-14's command pointers and mirrors → T9, T10.
- FR-14's doc page, catalog rows and CHANGELOG → T11.

**NFR coverage:**
- NFR-1 (own words): T4, T7, T8 first steps.
- NFR-2 (no brand data): T7, T5; asserted by T2.
- NFR-3 (`UNVERIFIED`): T3, T4, T5, T7; asserted by T2.
- NFR-4 (caps): T1; re-measured at T11.
- NFR-5 (nothing runs): every task, via the shared conventions.
- NFR-6 (software specs unaffected): T9 and T10 key their pointers on `Deliverable: video`; T11 runs the full suite.
- NFR-7 (tool-agnostic): T3, T9, T10.
- NFR-8 (no spec-path reads): T1, T2.
- NFR-9 (the four verification commands): T11.
- NFR-10 (English only): every task; T8 and T11 check it explicitly.

**`UNVERIFIED` rows:**
- P-16 is settled by T4, T7 and T8 as their first step.
- P-14a to P-14g and P-15 stay marked in the shipped text. Their settling check is the post-merge live check (Juan Carlos), which is recorded at archive.

## PR strategy

**One PR into `dev`, about 830 LOC (about 485 of them test lines), with commits in task order.** A split leaves CI red:
- the exact-8-file pin (T1) and the clause assertions (T2) interlock with every content task;
- no prefix of the task order is green on its own.

Review order for the PR description (`cognitive-doc-design`):
1. the tests (T1, T2) as the contract;
2. `SKILL.md` (T3, T4);
3. the five new references;
4. the two pointers;
5. docs.

Out of scope: the release, and the live HyperFrames check.

## `skip-eligible` tasks

None. Every task edits rules text that agents execute, or the guards that protect it.
