# Execution Log: Video Production QA

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/video-production-qa` |
| Started | 2026-12-20 |
| Approval Mode | pre-approved for routine gates (Juan Carlos, 2026-12-20, "Continue now with /akili-execute … then /akili-test and /akili-validate"); exceptions stop |
| Personas | `.agents/` copied from the main checkout; `doctor --agents --fix --allow-branch` fixed `context-alignment` and `prove-behavior` (tester.md, matched 2.30.0) |
| Wrappers | none (no Step 8E wrappers): persona-seeded subagents. Implementer `sonnet` (T2), Reviewer `opus` (author ≠ auditor) |
| Commits | local only, `[SPEC:changes/video-production-qa]`; never pushed |
| Budget | 11 tasks · ~830 LOC · ~22 review rounds (design §12) |

## Task Execution History

### T1 — Test guards and caps · PASS · 2026-12-20

- **Attempts:** 2
- **Attempt 1:** files changed `test/video-production.test.js`, `test/install-cursor.test.js`. Verification `node --test test/video-production.test.js test/install-cursor.test.js test/modern-web-guidance.test.js` → 136 tests / 130 pass / 6 fail, the 6 intended reds (install-cursor shared root `392 !== 397`; NFR-4 8-file cap `3 !== 8`; NFR-2/DD-8 guard "consent rule line must name 'auth login'"; FR-4 first render; FR-2 Skill refresh SKIP 5 vs 7; NFR-4/NFR-8 self-check `3 !== 8`). Evidence re-run (Leader inline): VERIFIED, same 6. Reviewer: **FAIL**, verbatim:
  > 1. Discovered Issue: The first-render test drops the "into" link between the browser download and its cache path. Old `/headless browser \(~200 MB\) into `~\/\.cache\/hyperframes`/`, new `/headless browser[^|]*`~\/\.cache\/hyperframes`/` — accepts any text between the two terms; a row saying "not stored in `~/.cache/hyperframes`" would pass. Violated Rule: tasks.md T1 Done ("No assertion is weakened"); FR-2 ("SHALL keep … the runtime-cache wording"); FR-2 First render AND IT MUST; DD-7. Remediation: `/headless browser(?: \([^)]*\))? into `~\/\.cache\/hyperframes`/`.
- **Attempt 2** (effort high): line 233 only, the remediation pattern. Verification: same 6 intended reds; draft run (pre-existing `VIDEO_PRODUCTION_TEST_ROOT` hook) first-render green; falsifier "headless browser, not stored in `~/.cache/hyperframes`" → `not ok 1 - FR-4 (A3, first render)`. Evidence re-run: VERIFIED (136/130/6). Reviewer: **PASS**: "Attempt 2 fixes the only FAIL … No removed assertion loses its obligation."
- **Falsifiers (attempt 1, kept):** cap back to 3 → `ok 1 - NFR-4 …` on baseline; `doctor` removed from the allowed set → `SKILL.md:33 instructs unverified subcommand "npx hyperframes doctor"` on the draft; `telemetry enable` and a HeyGen line in a reference both fail.
- **runtime events:** none
- **spawns:** Implementer 16 calls, 106,157 tokens, ended complete; Implementer (resumed) 2 calls, 109,710 tokens, ended complete; Reviewer 6 calls, 92,011 tokens, ended complete (FAIL); Reviewer (resumed) 1 call, 93,854 tokens, ended complete (PASS)
- **ADVISORY (recorded, not tasks):** FR-2 BUT proxy (`~N MB`/`200 MB` ban) could also pin "observed"/"reported at 0.10.52"; the install-cursor message breakdown starts at 247 (sum 398) while the code starts at 246 (pre-existing).
- **Requirements covered:** FR-14 (guards, file count), FR-2 First render AND IT MUST, FR-4 Placement THEN/BUT/AND IT MUST, NFR-4, NFR-8
- **Decisions:** the draft ran through the pre-existing `VIDEO_PRODUCTION_TEST_ROOT` hook (test file `:13-25`, present at a1cddc3). `FR-2 Output flag` fails on the draft (not edited by T1). That is a content-task issue, carried as a forward pointer to T3/T4.
- **Forward pointer → T3/T4:** the draft fails the existing test `FR-2 Output flag` (every `snapshot` and `render` line passes `--output` under the evidence folder); shipped text must satisfy it.
- **Running totals:** tasks 1/11 · LOC ~66 (diff 42+/24−) · review rounds 2/22
- **Gate:** auto-approved (pre-approved mode)

### T2 — New clause assertions · PASS · 2026-12-20

- **Attempts:** 2
- **Attempt 1:** `test/video-production.test.js` gained 52 new tests (33 → 85; +637 lines). Baseline: 85 tests / 28 pass / 57 fail (52 new + 5 T1-intended reds), every red an `ERR_ASSERTION`. Scratch draft repo (`/private/tmp/claude-501/s/862396462970/scratchpad/scratch`, draft skill plus the two §7.5 pointer paragraphs, via `VIDEO_PRODUCTION_TEST_ROOT`): 84/85, with only `FR-2 Output flag` failing (the forward pointer to T3/T4). Falsifiers: marker stripped from the 0.10.52 line → `not ok 36 - FR-1 Local CLI route: AND IT MUST …` and `not ok 80 - DD-4 …`; `#2D6BFF` in a profiles example → `not ok 63 - FR-8 Generic examples …` and `not ok 81 - DD-8 …`. Evidence re-run (Leader inline): VERIFIED. Reviewer: **FAIL**, 5 issues, verbatim in the Implementer relay (FR-6 THEN not scoped to the Fallback cells; FR-9 AND IT MUST, FR-11 THEN and FR-8 BUT keyed on draft-only sentences; FR-1 THEN missing "video folder"). Remediations: Fallback-column row checks, obligation regexes, `/video folder/i`.
- **Attempt 2** (effort xhigh): the five fixes. Baseline: 0 of 52 new green (85/28/57). Draft: 84/85. Falsifiers: empty row-12 Fallback cell → `not ok 54 - FR-6 No QA skill: THEN …`; "home folder" → `not ok 34 - FR-1 Local CLI route: THEN …`; the design's wording for Rule 2 and row 11 stays green. Evidence re-run: VERIFIED. Reviewer: **PASS**, "All 5 issues from attempt 1 are fixed and re-verified … The execute-time spec edits conform".
- **runtime events:** none
- **spawns:** Implementer 23 calls, 174,290 tokens, ended complete; Implementer (resumed) 2 calls, 179,798 tokens, ended complete; Reviewer 16 calls, 137,837 tokens, ended complete (FAIL); Reviewer (resumed) 3 calls, 146,475 tokens, ended complete (PASS)
- **ADVISORY (recorded, not tasks):** FR-4 "or stops and asks" branch not pinned; the Pass-cap row finder depends on line order; `privacyItem` duplicates `privacyRule`; DD-13 does not check the BT.709 tag; FR-1 BUT scans only `npm install … hyperframes@` lines; FR-8 BUT's `/not .*default/` is loose.
- **Decisions (execute-time spec edits, factual):**
  - The count is 52 new tests, not 53: 46 T2-owned clause rows plus 6 design guards, with the no-re-encode guard inside DD-13. Edited: `tasks.md` T2 Scope, Verification and Done, and the T11 Disqualifier (45 + 52); `design.md` DD-14 and the §12 LOC row.
  - The Coverage owner for FR-5 *Evidence, not approval* is now T6, T7, because the tests read the `qa-gate.md` **Use** line, which T7 writes.
- **Requirements covered:** every T2-owned Coverage row (mapping below), NFR-2, NFR-3, NFR-8
- **Running totals:** tasks 2/11 · LOC ~730 (T1 66 + T2 ~660) · review rounds 4/22

#### T2 mapping: Coverage row → test title

# T2 mapping: Coverage row -> test title (test/video-production.test.js)

| Coverage row | Test title |
|---|---|
| FR-1 Local CLI route THEN | FR-1 Local CLI route: THEN one route installs HyperFrames locally at an exact pin and runs `doctor` with telemetry off |
| FR-1 Local CLI route BUT | FR-1 Local CLI route: BUT the local route carries no `-g` or global flag |
| FR-1 Local CLI route AND | FR-1 Local CLI route: AND IT MUST mark 0.10.52 as an example with the UNVERIFIED marker, never as the required version |
| FR-1 Optional skills THEN | FR-1 Optional skills: THEN the four required skills are unchanged and `reverse-any-video` and `style-sampling` are optional, installed by name |
| FR-1 Optional skills BUT | FR-1 Optional skills: BUT the gate never depends on an optional skill |
| FR-1 Optional skills AND | FR-1 Optional skills: AND IT MUST note the reverse workflow is an outward action |
| FR-3 THEN | FR-3 Render recorded: THEN execution.md records the HyperFrames version, the FFmpeg version and the QA skill version plus clone commit, or `not used` |
| FR-3 BUT | FR-3 Render recorded: BUT no version is recorded from memory; each comes from a command run in that session |
| FR-4 Hosted THEN | FR-4 Hosted transcription: THEN the consent rule makes hosted transcription need a spend cap and local transcription the default |
| FR-4 Hosted BUT | FR-4 Hosted transcription: BUT hosted transcription sits under the each-time rule, so earlier consent never carries over |
| FR-4 Voice THEN | FR-4 Approved voice: THEN the voice the owner approved stays |
| FR-4 Voice BUT | FR-4 Approved voice: BUT no voice is substituted without the owner's decision |
| FR-5 Off-profile THEN | FR-5 Installed, off-profile master: THEN the stream-summary and compliance checks fail, quoting the measured pixel format and colour values |
| FR-5 Off-profile AND | FR-5 Installed, off-profile master: AND the task reports FAIL with those values |
| FR-5 Read-only THEN | FR-5 Read-only: THEN checksums of the master are recorded before and after and are equal |
| FR-5 Read-only BUT | FR-5 Read-only: BUT differing checksums fail the gate itself |
| FR-5 Evidence THEN | FR-5 Evidence, not approval: THEN the final-look approval is still required after a QA pass |
| FR-5 Evidence BUT | FR-5 Evidence, not approval: BUT a QA pass is never treated as approval |
| FR-5 Gotchas THEN | FR-5 Tool gotchas: THEN each tool fact is marked UNVERIFIED and names the safe alternative |
| FR-5 Gotchas BUT | FR-5 Tool gotchas: BUT the tool's safe-zone overlay is never stated as the project's safe zone |
| FR-6 THEN | FR-6 No QA skill: THEN rows 1-3 and 12 are measured by the fallback (ffprobe, ffmpeg loudness filter) and the skip is recorded |
| FR-6 BUT | FR-6 No QA skill: BUT the QA skill is never installed to fill the gap |
| FR-6 AND | FR-6 No QA skill: AND IT MUST record row 11 (safe zone) as checked by stills and the final look |
| FR-7 Unverified THEN | FR-7 Unverified item: THEN an item without a frame, waveform or measurement reads `not verified`, reported as `<code> x t=<seconds>: <finding>` |
| FR-7 Unverified BUT | FR-7 Unverified item: BUT a `not verified` item is never reported as passed |
| FR-7 Pass cap THEN | FR-7 Pass cap: THEN after 3 fix-render-review passes the author stops and reports what is left |
| FR-7 Pass cap BUT | FR-7 Pass cap: BUT no fourth pass starts without the owner |
| FR-7 Licensed THEN | FR-7 Licensed sound only: THEN a library sound is CC0 or CC BY with credit, and its link, author and licence are recorded |
| FR-7 Licensed BUT | FR-7 Licensed sound only: BUT a non-commercial or unknown licence is rejected |
| FR-8 Generic THEN | FR-8 Generic examples: THEN exactly one 9:16 and one 16:9 example ship, with no brand colour and no brand safe-zone or cover-crop figure |
| FR-8 Generic BUT | FR-8 Generic examples: BUT no Akili value ships as a default |
| FR-8 Project profile THEN | FR-8 Project profile: THEN the profile values come from the project, or the project adopts an example by name and says so |
| FR-9 Resume THEN | FR-9 Resume: THEN the latest session is read first and its *Left open* lines are reported |
| FR-9 Resume BUT | FR-9 Resume: BUT task entries are never replaced or reordered; sessions only append |
| FR-9 Resume AND | FR-9 Resume: AND IT MUST keep /akili-resume's Last Action on the most recent task entry, skipping session sections |
| FR-9 Spend THEN | FR-9 Spend: THEN a session section records the amount used against the approved cap |
| FR-9 Spend BUT | FR-9 Spend: BUT an estimate is never recorded as a figure |
| FR-10 THEN | FR-10 Study, not copy: THEN the template starts from a verdict card and covers the story thread, needs and doubts, a full timeline, and pacing, packaging and sound |
| FR-10 BUT | FR-10 Study, not copy: BUT the teardown imports no footage, audio, text or templates from the reference |
| FR-10 AND | FR-10 Study, not copy: AND IT MUST NOT install a teardown tool, rea-video included, without consent |
| FR-11 THEN | FR-11 Check ok, safe zone warned: THEN the safe-zone warning is recorded against row 11 |
| FR-11 BUT | FR-11 Check ok, safe zone warned: BUT the warning is not dropped because `check` exited 0 |
| FR-12 THEN | FR-12 Credits: THEN frontmatter and Attribution name each inspiring source with its licence, and the independent projects with theirs |
| FR-12 AND | FR-12 Credits: AND IT MUST keep the HyperFrames, HeyGen and Apache-2.0 credit on the single `inspired-by` line, ahead of the new credits |
| FR-13 THEN | FR-13 Excluded tools: THEN HyperFrames is named the only engine and at most one line names Remotion, OpenMontage or lemo-opuscar, only as excluded |
| FR-13 BUT | FR-13 Excluded tools: BUT no excluded tool is a route, option or fallback, and ffmpeg tools never compose or render a deliverable |

Design guards (not Coverage rows):

| Source | Test title |
|---|---|
| DD-4 | DD-4: every line holding a listed tool fact carries the UNVERIFIED marker, and each kind of fact is present |
| DD-8 | DD-8: no brand data in any skill file (6-digit hex colours, 120/250/384 px, 1440, 3:4), and the two generic profiles exist |
| DD-13 (no re-encode) | DD-13: the pixel-format note names the re-render remedy and the skill ships no re-encode command |
| DD-6 | DD-6: privacy item 4 follows item 3 (still the sanitize rule), covers the approved voice and the spend cap, and names no outward phrase |
| §7.5 propose pointer | FR-10 Propose pointer (design §7.5): after the Deliverable Outline block, names references/reference-teardown.md, no availability gate, study input cited by link |
| §7.5 resume pointer | FR-9 Resume pointer (design §7.5): reads the Deliverable row of requirements.md Document Control, reports Left open lines, names references/session-memory.md |

- **Gate:** auto-approved (pre-approved mode)

### T5 — acceptance-criteria.md · PASS · 2026-12-20

- **Attempts:** 1 (ran in parallel with T3; disjoint files)
- **Attempt 1:** files changed `.claude/skills/video-production/references/acceptance-criteria.md` (5 sites: lead line, row 1, new rows 11 and 12, defect row; reused from the calibration draft after the own-words check). Verification: `node --test test/video-production.test.js` → 38 pass / 47 fail (whole tree, with T3's SKILL.md in it); FR-11 THEN and BUT (74–75) green. FR-8 *Project profile* (#65) and FR-6 AND IT MUST (#56) stay red only on `needRef` for T7's files; their acceptance-criteria side is satisfied (confirmed by the Reviewer). `grep -n "^| 1[0-2] "` → rows 10, 11, 12 at lines 18–20. Falsifier: removing "record both, never the exit status alone" → `not ok 75 - FR-11 Check ok, safe zone warned: BUT the warning is not dropped because check exited 0`; restored. Evidence re-run (Leader inline, quiet tree): VERIFIED. Reviewer: **PASS**, "Each one matches design §7.2 almost word for word … Issues: none."
- **Reviewer note (not gating):** row 11 names `check` safe-zone warnings without the marker. Design §7.2 approves that row's text, and the defect row carries the marker for the same fact. To re-check against the DD-4 guard (#80) at T11.
- **runtime events:** none
- **spawns:** Implementer 8 calls, 78,936 tokens, ended complete; Reviewer 6 calls, 83,891 tokens, ended complete (PASS)
- **Requirements covered:** FR-8 Project profile (acceptance side), FR-11 THEN/BUT, FR-6 row 11 (acceptance side), NFR-2, NFR-3
- **Running totals:** tasks 3/11 · LOC ~740 · review rounds 5/22 (T3 attempt 1 review counted when T3 closes)
- **Gate:** auto-approved (pre-approved mode)

### T3 — SKILL.md part A · PASS · 2026-12-20

- **Attempts:** 2 (ran in parallel with T5)
- **Attempt 1:** files changed `.claude/skills/video-production/SKILL.md`, 7 sites (inspired-by, Engine line, core-set row, Project-local CLI row, global row, commands table, References section; reused from the draft for these sites only). Verification: `node --test test/video-production.test.js` → 38 pass / 47 fail; FR-1 34–38, FR-12 AND IT MUST 77 and FR-13 78–79 green; `FR-2 Output flag` stays green; the remaining reds are owned by T4–T10. Check (2) `save-exact | grep -c " -g"` → 0; check (3) excluded engines → 1 line, containing "excluded". Falsifier: ` -g ` appended → check (2) 1, FR-1 BUT test 35 red; reverted. Evidence re-run (Leader inline, quiet tree): VERIFIED. Reviewer: **FAIL**, verbatim:
  > 1. Discovered Issue: The Project-local CLI row (SKILL.md line 32) says "keep `package-lock.json` when the repository allows it". It drops the obligation to keep the lock file under version control … The design §7.1 row also says only "keep", so that row and the requirement statement don't agree. The requirement takes precedence. Violated Rule: requirements.md FR-1 statement (line 76): "its lock file kept under version control when the repo allows it". Remediation: "keep `package-lock.json` under version control when the repository allows it".
- **Attempt 2** (effort high): that line only. Verification: 38/47 unchanged; 34–36 and 78–79 green; check (2) 0. Evidence re-run: VERIFIED. Reviewer: **PASS**, "The FAIL from attempt 1 is fixed … Design amendment conforms."
- **runtime events:** none
- **spawns:** Implementer 14 calls, 100,747 tokens, ended complete; Implementer (resumed) 1 call, 102,632 tokens, ended complete; Reviewer 12 calls, 92,532 tokens, ended complete (FAIL); Reviewer (resumed) 2 calls, 95,487 tokens, ended complete (PASS)
- **Issues encountered:** the Implementer's falsifier exposed a weakness in the T2 test `FR-1 Local CLI route: BUT …`. Its regex `(^|\s)(-g|--global)(\s|$)` misses a `-g` placed directly before a closing backtick. T2 is closed, and the advisory is recorded here, not as a task. It is reported at the end of the run as a recommended follow-up.
- **Implementer assumption (kept):** the FFmpeg and git command rows carry no marker, since they state no HyperFrames or `ffmpeg-skill` fact (the Reviewer agreed).
- **Decisions (execute-time spec edit):** design.md §7.1 *Project-local CLI* row amended from "keep `package-lock.json` when the repo allows it" to "… under version control …" to match FR-1. To be carried into T4's Reviewer brief as a named conformance check.
- **Requirements covered:** FR-1 Local CLI route THEN/BUT/AND IT MUST, Optional skills THEN/BUT (AND IT MUST completed by T4's consent line), FR-2 global evidence, FR-3 commands rows, FR-12 AND IT MUST, FR-13 THEN/BUT, NFR-3, NFR-7
- **Running totals:** tasks 4/11 · LOC ~760 · review rounds 7/22
- **Gate:** auto-approved (pre-approved mode)

### T6 — render-evidence.md · PASS · 2026-12-20

- **Attempts:** 2
- **Attempt 1:** `.claude/skills/video-production/references/render-evidence.md`, 5 sites from the draft. Verification: 37 pass / 48 fail. Test 19 `FR-2 Output flag` went green → red, because the redirect clause was inserted inside the sentence it pins ("written there by the command's own output flag, one subfolder per snapshot run"). **Implicit FAIL** (Implementer-reported verification failure). This also resolves T1's forward pointer: the draft's breakage of that test came from this file.
- **Attempt 2** (effort high): the pinned sentence restored byte-identical. The design §7.3 allowance is a separate sentence: "A QA tool that prints its result (the `--json` outputs) may instead write it there by redirecting its standard output." Verification: test 19 green, no new red; grep ≥ 2 → 2. Evidence re-run (Leader inline, quiet tree, with T4 in the tree): VERIFIED, 50 pass / 35 fail. Reviewer: **PASS**: "All 5 sites from design §7.3 are present … Issues: none."
- **Falsifier:** while `qa-gate.md` was missing it could not discriminate (tests 48–49 were red on both sides). The T7 worker, a non-author of T6, re-ran it after creating `qa-gate.md`: deleting "; the before and after hashes match" → `not ok 48 - FR-5 Read-only: THEN checksums … error: 'evidence item 8 passes only when the before and after hashes match'`; restored, `cmp` identical.
- **runtime events:** none
- **spawns:** Implementer 11 calls, 82,665 tokens, ended complete (implicit FAIL); Implementer (resumed) 12 calls, 84,185 tokens, ended complete; Reviewer 10 calls, 86,232 tokens, ended complete (PASS)
- **Requirements covered:** FR-3 item 9, FR-5 Read-only and Evidence-not-approval (render-evidence side), FR-7 final look, FR-11 evidence items
- **Running totals:** tasks 5/11 · LOC ~770 · review rounds 9/22 (counting T4's FAIL round)
- **Gate:** auto-approved (pre-approved mode)

### T4 — SKILL.md part B · PASS · 2026-12-20

- **Attempts:** 2 (ran in parallel with T6)
- **Attempt 1** (effort high): `.claude/skills/video-production/SKILL.md`, 6 sites (privacy items 1, 2 and 4, first-render row, Traceability row, Attribution). The own-words check (P-16) was done before writing: the source §1 Attribution order and the §2.2 consent-list order were not reproduced, and the draft's "prácticas publicadas por" echo was reworded. Verification: 50 pass / 35 fail. Green: #4, #8, #19, #20, #22, #37–45, #76–77, #83. `grep -c "Consent rule"` → 1, with all 5 phrases on it. Falsifiers: (a) `hosted transcription.` on the Attribution line → `not ok 4 - NFR-2 / DD-8 … outward actions are only named on the consent-rule line`; (b) `HYPERFRAMES_SKIP_SKILLS=1` on `skills update` → `not ok 22 - FR-2 Skill refresh …`; both reverted. Evidence re-run (Leader inline, quiet tree): VERIFIED. Reviewer: **FAIL**, verbatim:
  > 1. Discovered Issue: The Attribution body (SKILL.md:136) narrows or drops three FR-12 statements. The no-text claim now covers only the three inspirations ("no text from any of them is reproduced"). The old explicit "no HyperFrames text is included" is removed … "the skill only names" is lost … The mapping (QA criteria ← video-shotcraft and video-use; teardown ← rea-video's VIDEO.md format) is flattened into "its ideas come from" … The FR-12 tests (#76–77) check for names and licences only, so they are green on this text. Violated Rule: requirements.md §6 FR-12 bullets 1–3 … Also design.md §7.1 Attribution row. Remediation: keep the sentence order and restore the three statements without outward words.
- **Attempt 2** (effort xhigh): the Attribution body only — "Two independent projects are installed by the user, never bundled, and only named here: … This skill is not a HeyGen product. It is an original AKILI-SPECS skill with no third-party text: its QA criteria draw on video-shotcraft (Apache-2.0) and video-use (MIT), and its teardown on rea-video's VIDEO.md format (Apache-2.0), each restated in our own words." Verification: #4, #19, #76–77, #83 green, no new red; the falsifier (a) is red again. Evidence re-run (quiet tree, T7 and T8 files present): VERIFIED, video-production 82/85. Reviewer: **PASS**, "Attempt 2 fixes the one FAIL: the Attribution body now meets FR-12."
- **ADVISORY (recorded, not tasks):**
  - T3's `inspired-by` line says "practices published by", which echoes the source's "prácticas publicadas por" and comes close to "publish". Raised by both T4 reviews.
  - The first-render marker sits after the 283 MB clause. It covers the 204 MB figure line by line, but could be read as covering 283 MB only.
  - The Traceability row only implies DD-5's "a `package.json` pin never replaces the command".
- **runtime events:** none
- **spawns:**
  - Implementer: 11 calls, 99,566 tokens, ended complete.
  - Implementer (resumed): 1 call, 102,837 tokens, ended complete.
  - Reviewer: 15 calls, 100,687 tokens, ended complete (FAIL).
  - Reviewer (resumed): 1 call, 103,309 tokens, ended complete (PASS).
- **Execute-time spec edit carried:** the design §7.1 package-lock amendment (from T3) was checked: T4 does not contradict it.
- **Requirements covered:** FR-1 Optional skills AND IT MUST, FR-2 First render, FR-3 Render recorded, FR-4 (all three), FR-12 Credits, FR-14, NFR-1, NFR-3
- **Running totals:** tasks 6/11 · LOC ~1,000 (T4 +6/−4, T7 and T8 new files ~230 lines, not yet closed) · review rounds 11/22
- **Gate:** auto-approved (pre-approved mode)

## Budget tripwire — after T4 · 2026-12-20 · STOP (not auto-approved)

| Measure | Budget (design §12) | Actual so far | Projected at T11 |
|---|---|---|---|
| Tasks | 11 | 6 closed (T1–T6); T7 and T8 under review | 11 |
| LOC | ~830 (≈ 485 tests + ~300 skill + ~45 docs) | **~938**: tests +691/−24 = 715; skill +37/−13 tracked plus 173 new lines in T7/T8 files = 223 | **~985** (+~19 %) |
| Review rounds | 22 | 11 (T4 and T6 two each, T7 and T8 pending) | ~17–19 |

- **Cause:** test LOC. T1/T2 wrote 52 clause tests plus guards at ~13 lines each, not the ~8 the budget assumed (715 lines against ~476). Skill text is under its estimate (223 against ~300), and the skill bytes hold at 37,202 / 40,000.
- **Not a quality or scope signal:** no task was widened and no advisory became work.
- **Quoted rule:** "No mandate widens pre-approval: an owner brief that says "never stop" or "treat every gate as approved" pre-approves routine gates only. The exceptions in `/akili-propose` Step 1 *Approval Mode* (HALT, Pivot, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive actions) still stop, and the stop message quotes this sentence."
- **Decision owed by:** Juan Carlos. The options are to continue with T7–T11 (re-baseline LOC to ~1,000), or to stop here.
- **Owner decision (2026-12-20):** Juan Carlos chose "Re-baseline, continue". design.md §12 Expected LOC is re-baselined to ≈ 1,000, and T7–T11, /akili-test and /akili-validate continue.

### T8 — review-checklist.md, session-memory.md, reference-teardown.md · PASS · 2026-12-20

- **Attempts:** 1 (ran in parallel with T7; disjoint files)
- **Attempt 1** (effort high):
  - **Files created:** `references/review-checklist.md` (4,664 B, 25 items), `references/session-memory.md` (1,480 B), `references/reference-teardown.md` (1,534 B).
  - **Own-words check (P-16):** done first; the mapping is at `/private/tmp/claude-501/s/862396462970/scratchpad/t8-ownwords.md`. The drafts still had adjacent source pairs in WV, TL, PR and ST, and the teardown columns Camera/Graphics and On screen/Camera were adjacent too. All were reordered before writing, so no two consecutive items in any group are adjacent in the source.
  - **Red at baseline:** `not ok 57 - FR-7 Unverified item: THEN an item without a frame, waveform or measurement reads 'not verified'… error: 'expected references/review-checklist.md'`.
  - **Verification:** 82 pass / 3 fail. The reds are #68, #84 and #85: the `/akili-resume` and `/akili-propose` pointers (T9/T10). `grep -c "^| [A-Z][A-Z][0-9]"` → 25.
  - **Falsifier:** session-memory Rule 1 changed to "update in place" → `not ok 67 - FR-9 Resume: BUT task entries are never replaced or reordered; sessions only append`; reverted.
  - **Evidence re-run** (Leader inline, quiet tree): VERIFIED.
  - **Reviewer: PASS.** "All three T8 files meet the T8 obligations … None of the residuals A3-1..A3-4 or B3-1..B3-3 has come back." On the session field order, the Reviewer ruled that the reversal does not reproduce order: the merge and the added *Inherited* field mean it is not a pure reversal, the field set is fixed by FR-9, and DD-18 prescribes that order.
- **Decisions (execute-time spec edits):**
  - design.md §7.4 `review-checklist.md` row: the WV/ST/TL/PR item order, synced to the shipped reorder, with the byte figure updated to 4,664.
  - design.md §7.4 `reference-teardown.md` row: the shot-log column order synced, with the byte figure updated from 1,504 to 1,534.
  - design.md clause-map row: PR3/PR4 → PR4 (cycle cap)/PR2 (reviewer outputs).

  The Reviewer confirmed that no approved requirement changes meaning (FR-7 and FR-10 leave order free) and that no other file cites the old codes. These sections are carried into T9's Reviewer brief.
- **ADVISORY (recorded, not tasks):**
  - Teardown *Craft notes* keeps rhythm/packaging/sound, and *To make ours* keeps needs before doubts, both in the source's order inside merged sections.
  - TL3 and TL4 are the closest remaining echoes of the source's F5 and R1.
  - The Use line says "every check reads the render", while CS and PR read documents.
- **runtime events:** none
- **spawns:** Implementer 15 calls, 112,379 tokens, ended complete; Reviewer 9 calls, 100,407 tokens, ended complete (PASS)
- **Requirements covered:** FR-7 (all three), FR-9 Resume BUT/AND IT MUST (format side) and Spend, FR-10 Study not copy, NFR-1, NFR-10
- **Running totals:** tasks 7/11 · LOC ~950 (re-baselined budget ≈ 1,000) · review rounds 13/22
- **Gate:** auto-approved (pre-approved mode)

### T7 — qa-gate.md, delivery-profiles.md · PASS · 2026-12-20

- **Attempts:** 2 (ran in parallel with T8)
- **Attempt 1** (effort high):
  - **Files created:** `references/qa-gate.md` (5,034 B) and `references/delivery-profiles.md` (2,387 B).
  - **Own-words check (P-16)** was done first. The gotcha order changed from the source's crop/custom/overlay/loudness/doctor to overlay/custom/crop/loudness/advisory. The shape fields were reordered.
  - **Red at baseline:** `not ok 46 - FR-5 Installed, off-profile master … error: 'expected references/qa-gate.md'`.
  - **Verification:** 66 pass / 19 fail. FR-5, FR-6, FR-8, DD-8 and DD-13 green; the remaining reds belong to T8–T10.
  - **Falsifier:** appending ``Fix it with `ffmpeg -i in.mp4 -pix_fmt yuv420p out.mp4`.`` to the pixel-format note → `not ok 82 - DD-13 … a re-encode command would break 'never renders a deliverable'`; restored, `cmp` identical. The worker also re-ran T6's pending falsifier (see T6).
  - **Evidence re-run** (Leader inline, quiet tree, with T8 present): VERIFIED, 82/85.
  - **Reviewer: FAIL**, verbatim:
    > 1. Discovered Issue: The 9:16 example's values do not match DD-8. The safe zone ships as "10 % top and bottom, 5 % each side". DD-8 fixes "10 % top, 15 % bottom and 5 % each side". The cover ships as "simulate the grid's crop of the cover frame", with no figure. DD-8 fixes "a centred 4:5 crop (1080×1350)" as the cover example … Violated Rule: design.md DD-8, 9:16 bullet (owner ruling, 2026-12-20), and §7.4 row delivery-profiles.md. Remediation: "replace with the target platform's current guidance (for instance 10 % top, 15 % bottom and 5 % each side)"; "simulate the grid's crop of the cover frame (for instance a centred 4:5 crop, 1080×1350)".
- **Attempt 2** (effort xhigh): only `delivery-profiles.md` changed (2,447 B), to the DD-8 values. The worker stated the earlier figures were its own simplification, not an intended divergence.
  - **Verification:** 82/85; FR-8 #63–65, DD-8 #81 and DD-13 #82 green.
  - **Brand grep** (hex, 120/250/384 px, 1440, standalone 3:4): no hits.
  - **Evidence re-run:** VERIFIED; skill total 37,262 B / 40,000.
  - **Reviewer: PASS**: "The attempt-1 issue is fixed … All nine mandatory checks pass."
- **ADVISORY (recorded, not tasks):**
  - The `qa-gate.md` Contact-sheet cell says "the T6 reviewer"; "tier-T6" would avoid reading it as a task ID.
  - The pixel-format note's "HyperFrames renders were reported to come out right" sits close to a short source sentence; it is a shared fact.
  - Row 11's *With QA skill* cell restates a gotcha without the marker; the matching *Known tool facts* bullet is marked.
- **Size note:** the two files are +457 B over their per-file design estimates. No requirement caps per-file size, and the NFR-4 total cap holds.
- **runtime events:** none
- **spawns:**
  - Implementer: 14 calls, 104,237 tokens, ended complete.
  - Implementer (resumed): 3 calls, 108,610 tokens, ended complete.
  - Reviewer: 9 calls, 94,982 tokens, ended complete (FAIL).
  - Reviewer (resumed): 1 call, 97,612 tokens, ended complete (PASS).
- **Requirements covered:** FR-5 (all four), FR-6 No QA skill, FR-8 (Generic examples, Project profile, pixel-format note), NFR-1, NFR-2, NFR-3
- **Running totals:** tasks 8/11 · LOC ~950 (budget ≈ 1,000 re-baselined) · review rounds 15/22
- **Gate:** auto-approved (pre-approved mode)

### T9 — /akili-propose pointer · PASS · 2026-12-20

- **Attempts:** 1 (ran in parallel with T10)
- **Attempt 1** (effort medium):
  - **Files changed:** `.claude/commands/akili-propose.md` (+2/−0: one paragraph after the Deliverable Outline template) and `docs/commands/akili-propose.md` (+2/−0: one mirror line after the Proposal Sections list; the page has no Deliverable Outline section).
  - **Verification:** `node --test test/video-production.test.js` → 85/85, with #84 now green. `node --test $(grep -ln "akili-propose" test/*.js)` (16 suites: akili-panel-flow-coverage, akili-panel-flow, akili-review-command, akili-review-contract-coverage, akili-security-command, command-contracts, design-eval-contract, design-skill-routing-coverage, design-skill-routing, docs-overview-contract, flow-figure-contract, impeccable-bridge, install-grokbot-edge, modern-web-guidance, stack-detection, video-production) → 854/854.
  - **Falsifier:** "triggers no availability gate" → "triggers nothing" → `not ok 84 - FR-10 Propose pointer …`; reverted.
  - **Red precondition:** re-run by the Leader: `git show a1cddc3:.claude/commands/akili-propose.md | grep -c reference-teardown` → 0.
  - **Evidence re-run** (Leader inline, quiet tree): VERIFIED, 85/85 and 854/854.
  - **Reviewer: PASS**: "The diff adds one paragraph … and edits no existing line … the pointer does not load the skill or its gate." The amended §7.4 rows (carried from T8) were checked against the shipped files and conform.
- **runtime events:** none
- **spawns:** Implementer 13 calls, 81,811 tokens, ended complete; Reviewer (shared with T10) 9 calls, 85,231 tokens, ended complete (T9 PASS / T10 FAIL)
- **Requirements covered:** FR-10 propose pointer, FR-14 mirror, NFR-7
- **Running totals:** tasks 9/11 · LOC ~955 (budget ≈ 1,000) · review rounds 16/22
- **Gate:** auto-approved (pre-approved mode)

### T10 — /akili-resume pointer · PASS · 2026-12-20

- **Attempts:** 2 (attempt 1 ran in parallel with T9)
- **Attempt 1** (effort medium): `.claude/commands/akili-resume.md` (+1/−0, a bullet after `REVIEW_SKIPPED`) and `docs/commands/akili-resume.md` (+2/−0).
  - Verification: 85/85, with #68 and #85 green; `node --test $(grep -ln "akili-resume" test/*.js)` (5 suites: akili-panel-flow-coverage, akili-panel-flow, akili-review-contract-coverage, docs-overview-contract, video-production) → 429/429.
  - Falsifier: deleting the *Last Action* clause gave `not ok 68 - FR-9 Resume: AND IT MUST keep /akili-resume's Last Action on the most recent task entry, skipping session sections`; reverted.
  - Red precondition, re-run by the Leader: `git show a1cddc3:… | grep -ciE "session-memory|video"` → 0.
  - Evidence re-run: VERIFIED.
  - Reviewer: **FAIL**, verbatim (abridged headings, full text relayed to attempt 2):
  > 1. Discovered Issue: The command bullet points to the Claude-only install path `.claude/skills/video-production/references/session-memory.md` … Violated Rule: requirements.md NFR-7 …; design.md §7.5 row `akili-resume.md`; AGENTS.md Development Rules. Remediation: `video-production`'s `references/session-memory.md`.
  > 2. Discovered Issue (check 3): The docs mirror says "the highest-numbered `## Session` section", in the singular … Violated Rule: requirements.md FR-9 and FR-14; design.md §7.5. Remediation: "the *Left open* lines of the `## Session` sections with the highest session number".
- **Attempt 2** (effort high): only those two lines changed.
  - Verification: 85/85 and 429/429; numstat 1/0 and 2/0; `grep -c "\.claude/skills"` in the command → 0.
  - Evidence re-run: VERIFIED.
  - Reviewer: **PASS**, "Attempt 2 fixes both issues from attempt 1, and I found nothing new."
- **runtime events:** none
- **spawns:** Implementer 7 calls, 78,079 tokens, ended complete; Implementer (resumed) 3 calls, 80,835 tokens, ended complete; Reviewer (shared with T9) recorded under T9; Reviewer (resumed) 2 calls, 88,349 tokens, ended complete (PASS)
- **Requirements covered:** FR-9 Resume THEN and AND IT MUST (resume side), FR-14 mirror, NFR-7
- **Running totals:** tasks 10/11 · LOC ~958 (budget ≈ 1,000) · review rounds 18/22
- **Gate:** auto-approved (pre-approved mode)

### T11 — Docs, CHANGELOG, full verification · PASS · 2026-12-20

- **Attempts:** 2
- **Attempt 1** (effort high):
  - **Files changed** (+43/−4): `docs/skills/video-production.md` (six sections, the `:7` attribution, the first-render figure, `## Source` listing 8 files), `docs/skills/README.md`, `docs/overview.md`, and `CHANGELOG.md` `[Unreleased]` (one minor bullet, no spec path).
  - **Verification:**
    - `npm test` → 2885/2885, 0 fail.
    - `node --test test/video-production.test.js test/install-cursor.test.js` → 97 tests, 0 fail (≥ 45 + 52).
    - `npm run verify:cli` → "15 commands | 40 skills | 1 plugin | 8 resources".
    - `npm run pack:dry-run` lists all 5 new references.
    - `git diff --check` is clean, and `grep -c "200 MB"` on the doc page → 0.
  - **Falsifier:** removing the Modern Web Guidance sentence → `not ok 77 - docs (FR-2 AND, P-16, T11 forward pointer): every restatement of rule 4 gains the per-selector outcome`; restored, 91/91.
  - **Red preconditions at a1cddc3:** `qa-gate|Delivery QA` → 0; `video-shotcraft` → 0/0/0.
  - **Consumers:** `flow.mjs:807` and `doctor-codex-baseline.txt:67` unchanged, and docs-overview-contract 19/19.
  - **T5's forward note:** DD-4 #80 is green.
  - **Evidence re-run** (Leader inline, quiet tree): VERIFIED, matching every figure above.
  - **Reviewer: FAIL**, verbatim:
    > 1. Discovered Issue: In the doc page's Delivery QA section, "Tool-specific commands and facts in the gate carry the marker `UNVERIFIED — …`" says more than the shipped text. `qa-gate.md:14` marks only the *With QA skill* commands, and `:30-34` marks the Known tool facts. The Fallback `ffprobe` / `ffmpeg` commands (`:18-21`) and the hash commands … have no marker … Violated Rule: requirements.md FR-14 …; tasks.md T11 Disqualifier "A doc claim that no shipped line supports"; design §7.6 (KZ-002).
    > 2. Discovered Issue: The CHANGELOG says the first-render note "now carries the observed browser download sizes". SKILL.md `:110` … separates the two figures: about 204 MB was *observed* …, and about 283 MB was *reported* … Violated Rule: the same FR-14 scenario and T11 Disqualifier (KZ-002).
- **Attempt 2** (effort xhigh): only those two sentences changed.
  - **Verification:** three suites → 195/195; `git diff --check` clean; CHANGELOG still one line inside `[Unreleased]`.
  - **Evidence re-run:** `npm test` → 2885/2885. VERIFIED.
  - **Reviewer: PASS**: "Attempt 2 fixes both FAIL issues … The new sentences now say no more than the shipped text."
- **ADVISORY (recorded, not a task):** the doc page's Delivery QA "Report" row states "Warnings never fail the gate" as gate-wide; in `qa-gate.md:18` it applies to the rows 1–3 platform check.
- **Quote-check table:** `/private/tmp/claude-501/s/862396462970/scratchpad/t11-quotecheck.md`
- **runtime events:** none
- **spawns:**
  - Implementer: 14 calls, 105,806 tokens, ended complete.
  - Implementer (resumed): 1 call, 108,456 tokens, ended complete.
  - Reviewer: 11 calls, 99,448 tokens, ended complete (FAIL).
  - Reviewer (resumed): 2 calls, 102,218 tokens, ended complete (PASS).
- **Requirements covered:** FR-14 Summary surfaces, NFR-4 (re-measured: 8 files, 37,262 B), NFR-6, NFR-9, NFR-10
- **Running totals:** tasks 11/11 · LOC 992 (+951/−41, excluding spec docs) · review rounds 20/22
- **Gate:** auto-approved (pre-approved mode)

## Summary — all tasks complete · 2026-12-20

| Measure | Budget (design §12) | Actual |
|---|---|---|
| Tasks | 11 | 11 (all PASS) |
| LOC | ~830 → re-baselined ≈ 1,000 (owner decision after the tripwire at T4) | 992 (+951/−41; tests 715, skill 223 + 5 new files, commands and docs ~54) |
| Review rounds | 22 | 20 Reviewer verdicts. First-pass PASS: T5, T8, T9. Reworked once: T1, T2, T3, T4, T6 (implicit FAIL), T7, T10, T11 |
| Skill size | ≤ 8 files, ≤ 40,000 B | 8 files, 37,262 B |
| Full suite | 0 fail | `npm test` 2885/2885 |

- **Attempts:** no task hit the 3-attempt ceiling; no HALT, Pivot or FATAL_FAIL. One budget tripwire fired after T4 and was re-baselined by Juan Carlos.
- **Execute-time spec edits:**
  - design §7.1 package-lock wording (T3);
  - design §7.4 checklist order, teardown columns and byte figures, plus the clause-map codes (T8);
  - design §12 LOC re-baseline (owner).
- **Advisories carried out of this spec** (none became tasks):
  - T3 `inspired-by` "practices published by" echo;
  - T2 FR-1 BUT regex misses `-g` before a closing backtick;
  - first-render marker placement;
  - DD-5 pin wording;
  - teardown/TL3/TL4 residual echoes;
  - `qa-gate.md` "T6 reviewer" → "tier-T6";
  - docs "Report" row scope.
- **Nothing pushed.** All commits are local on `JuankCadavid/video-production-qa`.
- **Next:** `/akili-test changes/video-production-qa`.

## Validation remediation · 2026-12-20

- **Figure correction (append-only, the earlier entries are left as written):** the review-round running totals overcounted by one from T8 on. T8 was a single-attempt PASS, so its round count should have gone from 11 to 12, not 13. The correct totals are T8 12, T7 14, T9 15, T10 17, and T11 **19/22**. The Summary's "20 Reviewer verdicts" reads **19**.
- **Owner decision:** after `/akili-validate` returned FAIL (NFR-1) with 3 WARN items, Juan Carlos chose "Fix all".
- **Execute-time spec edits:**
  - design.md §7.2 defect-class row, corrected to FR-11 ("can also exit 0 while it reports a contrast error");
  - test-report.md, two counts (46 + 6 = 52 new; 85 = 33 + 52).
  - design.md §7.4 qa-gate Measurements order: synced after the Implementer's reorder.
- **Remediation result:** items 1–7 of validation-report §11 are applied in `reference-teardown.md` (Craft notes, To make ours), `review-checklist.md` (TL3, TL4, WV1), `qa-gate.md` (Measurements order) and `acceptance-criteria.md:35` (FR-11 contrast wording). The Implementer (Sonnet) could not read the source (permission denied). The independent auditor (Opus) re-checked against the Spanish source: NFR-1 closed, with no new adjacency. `npm test` → 2892/2892.
- **Skill size re-measured after remediation:** 8 files, 37,176 B / 40,000. design §7.4 byte figures are synced to the shipped files: qa-gate 5,034, review-checklist 4,550, delivery-profiles 2,447, reference-teardown 1,536. tasks.md Document Control notes the LOC re-baseline.
