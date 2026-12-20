# Judgment Day: design.md (changes/video-production-qa)

| Field | Value |
|---|---|
| Target | `design.md`, against `requirements.md` and `proposal.md` (frozen 2026-12-20, HEAD `a1cddc3`, spec untracked) |
| Mode | judgment_day, round 1 |
| Judges | Two blind read-only judges on Sonnet (the author is Opus: author ≠ auditor), identical scope and criteria |
| Skill resolution | `judgment-day` (packaged). Ledger persisted here; no `references/` prompts packaged, so prompts were derived from the Hard Rules |
| State | **ESCALATED**: the final re-judgment is contradictory, and the fix ceiling (2 rounds) is exhausted. Awaiting Juan Carlos |

## Counts

| Class | Count |
|---|---|
| Confirmed severe (both judges) | 3 (J-1, J-2, J-3) |
| Severity disagreement (one severe, one warning) | 1 (J-4) |
| Suspect severe (one judge) | 1 (J-5) |
| Confirmed warnings (both judges) | 10 (J-6 to J-15) |
| Single-judge warnings and suggestions (info) | 11 |

## Confirmed severe

| ID | Judges | Finding | Evidence as run |
|---|---|---|---|
| J-1 | A-1, B-1 | **Own-words breach (P-16 refuted).** The calibration drafts `review-checklist.md` and `qa-gate.md` are item-for-item translations of the source's suggested Spanish text: same codes, order and near-literal phrasing (C3 is the cited example). The design lets execute reuse them, which breaches approved NFR-1 | Both judges compared the drafts with the source's §3.1–3.2; 28 of 28 checklist items map 1:1 (A) |
| J-2 | A-2, B-2 | **DD-2's reach claims are false for `/akili-propose` and `/akili-resume`.** Neither command loads `video-production`, and `/akili-execute` reads only the latest task entry, so FR-9 (resume reads the latest session) and FR-10 (teardown at propose) have no mechanism. The live-path rows for these are missing | `grep -n "video-production" .claude/commands/*.md` → no hit in `akili-propose.md` or `akili-resume.md`; `akili-execute.md:107` |
| J-3 | A-4, B-3 | **The consumer search is refuted and under-scoped.** `docs/skills/video-production.md:61-62` lists the reference files, which contradicts "None of them lists the skill's reference files". Missing consumers: `test/modern-web-guidance.test.js:857` (pins a sentence of the doc page), `docs/skills/README.md:60` and `docs/overview.md:111` (restate the attribution FR-12 rewrites), the `install-cursor.test.js` comments at 234 and 359 and the message at 265, `.claude/skills/akili-panel/hooks/flow.mjs:807` (name only), and the released `CHANGELOG.md:449` | Re-run greps quoted by both judges |

## Severity disagreement (owner decides)

| ID | Judges | Finding |
|---|---|---|
| J-4 | B-4 (severe), A-8 (warning) | **DD-3 narrows approved FR-14 without a gate.** It changes the outward tokens to phrases, drops `init`, and reads "only" as a ceiling. It allows `telemetry` where FR-14 says `telemetry disable`; the guard can handle two-word forms as it does for `skills`. The HeyGen guard scans `SKILL.md` only, so FR-4's vendor-name clause is unguarded in the new files |

## Suspect severe (one judge; not auto-fixed)

| ID | Judge | Finding |
|---|---|---|
| J-5 | A-3 | The shared-state trigger fires: DD-9 adds a section type to `execution.md`, which execute, resume, archive, validate and test read and write. The trigger line says "none apply" |

## Confirmed warnings (both judges; info unless the owner includes them)

| ID | Judges | Finding |
|---|---|---|
| J-6 | A-5, B-9 | P-15 is misrated: if `doctor` refreshes skills, the instructed route makes an unconsented network or global write. Prefix it with SKIP_SKILLS, or rate the row High with an owner |
| J-7 | A-6, B-5 | DD-4's section-level marker shortens FR-5 and NFR-3 ("each carries"). The marker is 51 characters, not 54, and marking each row costs ~0.6–0.8 KB, not 2 KB. In the draft, the lead marker sits under the wrong heading |
| J-8 | A-7, B-7 | The budget arithmetic is wrong. The new references total ~11.2 KB, not 10.3; the projection is ≈ 33 KB or more (A puts the edits at 6–7 KB, ≈ 36 KB); headroom is not 20 %. Only 2 of 8 files are drafted, against the Step 2.4 cap rule. CRLF bytes on Windows |
| J-9 | A-9, B-12 | Requirement clauses no design section realizes: FR-5 quoting the measured values and reporting FAIL; FR-7's "no fourth pass without the owner"; FR-10's no rea-video install and the no-text/no-template import ban; FR-6's row 11 checked by stills; FR-5's checksum record location; the FR-14 doc page, CHANGELOG and README rows |
| J-10 | A-12, B-14 | The brand grep values are not listed in the design. The source also holds hex colours (`#1c3b5a`, `#db7624`, `#e37a25`, `#faf9f6`), 384 px, 1440 and the 3:4 crop |
| J-11 | A-14, B-11 | "`.json` kept as is" conflicts with the sanitize greps when tool JSON embeds absolute paths. No output flag is given for the compliance output |
| J-12 | A-11, B-8 | The DD-15 reversion challenge ran without the one reviewer Step 2.3 names. The archive holds an observed ~204 MB download on macOS arm64 (`archive/2026-10-18-changes--video-deliverable-track/t12-smoke-evidence.md:23,72`), and the design drops it |
| J-13 | A-17, B-10 | Newly instructed commands (`ffmpeg -version`, `git rev-parse`, `ebur128`, the checksum, `npm install --save-exact`) are not in the "Only these" Commands table, and no portable checksum is named |
| J-14 | A-20, B-16 | Citation slips: `numberedItem` is at `:329`, not `:337`; the reader spans `:49-68`; P-8 has no line (`akili-specify.md:457`); P-11's printed pattern, `\|` under `-E`, matches nothing |
| J-15 | A-13 (+B-16 on counts) | P-14 bundles eight claims into one row, which understates the open-item count |

## Single-judge info

A-10 (the ffmpeg re-encode conflicts with the engine line), A-15 (no reviewer for the contact sheet at test time; no route for a QA failure after approval), A-16 (test-name and ID collisions), A-18 (the existing banned words also apply to new files), A-19 (a session that ends early leaves no memory), B-6 (the FR-3 QA version vs. a commit; `package.json` is not a command), B-13 (unmarked `check` behaviour claims; "source §n" in shipped text; the doc page restates 283 MB), B-15 (the DD-3 example phrase is not reproducible).

## Premise Ledger verdicts (merged)

P-1–P-4, P-6, P-7, P-12 and P-13 are confirmed by both judges. P-5, P-8, P-10 and P-11 are confirmed with corrected citations (J-14). P-9 is confirmed but insufficient for FR-9 (J-2). P-14 and P-15 were not re-run (offline). **P-16 is refuted** (J-1). Missing rows: the live-path rows for propose and resume (J-2), the consumer rows (J-3), and shared-state (J-5, suspect).

## Verdict

Round 1: not approved. Round-one correction waits for the owner.

## Owner decisions (2026-12-20)

| Item | Decision |
|---|---|
| J-1 | Rewrite fresh: NFR-1 kept as is; the translated drafts deleted and the full skill re-drafted from the criteria |
| J-2 | Add pointers: one line each in `akili-propose.md` and `akili-resume.md`; FR-9, FR-10 and §4 amended |
| J-4 | Amend to phrases: FR-14 amended (two-word `telemetry disable`, phrase-level outward set, vendor guard on all files, SKIP list grows, `init` only if instructed) |
| Fix scope | Severe findings plus the 10 two-judge warnings |

## Round-1 fix delta

| Finding | Fixed in |
|---|---|
| J-1 | `design.md` DD-18, §1 Calibration draft; a fresh full draft at scratchpad `draft/skill/`; P-16 re-rowed as `UNVERIFIED` (round-2 overlap check) |
| J-2 | `requirements.md` FR-9, FR-10, §4; `proposal.md` amendment row; `design.md` §3, §7.5, DD-2, P-18–P-20 |
| J-3 | `design.md` §7.6, the *Consumer search as run* paragraph, P-12, P-22–P-25 |
| J-4 | `requirements.md` FR-14; `design.md` DD-3 |
| J-5 | `design.md` P-21 (shared-state), the trigger line, DD-9 |
| J-6 | DD-3 SKIP list; P-15 re-rated High with an owner |
| J-7 | DD-4: a marker on every line, the 51-character figure |
| J-8 | §12: the full 8-file draft measured (34,807 B; 35,213 with CRLF) |
| J-9 | §7.4 obligations and the §7.7 clause map; FR-3 amended (version plus clone commit) |
| J-10 | DD-8: the explicit reject list (hex pattern, 120/250/384 px, 1440, 3:4) |
| J-11 | DD-11 (relative paths, `--json` redirect, JSON sanitized) |
| J-12 | DD-15 run by one separate reviewer; DD-7 keeps the observed ~204 MB |
| J-13 | §7.1 Commands rows; portable hash commands in `qa-gate.md` |
| J-14 | P-5, P-8, P-10, P-11 citations corrected |
| J-15 | P-14 split into P-14a–P-14g |
| Info folded in | A-10 (DD-13), A-15 (DD-17), A-18 (DD-16), A-19 (DD-9), B-6 (DD-5), B-13 (§7.1 no `source §n`; markers) |

## Reversion challenge record (DD-15, one reviewer, Sonnet, 2026-12-20)

- **(a) Cap 3 files / 20,000 B → 8 files / 40,000 B.** Breaks `test/video-production.test.js:145-150` and `:529-531`, and the `test/install-cursor.test.js:261` sum (+5). The protection lost is a doubled budget. Mitigation covers both video tests. The install-cursor count is in DD-14.
- **(b) "~200 MB" replaced.** Breaks `test/video-production.test.js:220` and leaves `docs/skills/video-production.md:47` stale (no test pins it). `CHANGELOG.md:442` and `releases/v2.34.0.md:19` are history and stay. No other reader depends on the number, and the consent semantics are unchanged.

## Round 2: scoped re-judgment (two blind judges, Sonnet)

| Result | Judges |
|---|---|
| **J-1 not resolved (severe, both judges)**: the round-1 fresh checklist was still a structural and near-literal rendering of the source (25 of 26 items in source order, letter-renamed codes). The session skeleton, teardown template, attribution, gotcha order and conversion string were also too close. DD-18's "own splits" claim was false | A2-1, A2-2, B2-1, B2-2, B2-3 |
| J-2, J-3, J-4, J-6–J-12, J-14 (partly), J-15 resolved; J-5, J-13 partial | both |
| Fix-caused or residual warnings: §12 byte split (21,551, not 18,452); draft SKIP list and Traceability marker missing; the SKIP test regex cannot capture `--version`; `git rev-parse` and `npm install` not in the commands table; positional resume readers versus `## Session`; in-place editing versus append-only; `:311` → `:310`; the re-encode command versus the engine line; FR-14 missing the docs rows; the glossary's old codes; 52 vs 53 clauses; proposal leftovers; row order; redirect wording; propose pointer "no gate"; `sha256sum`; delivery sheet inspection; resume consumers; reversion record missing | A2-3–A2-13, B2-4–B2-16 |

## Round-2 (final) fix delta

| Item | Fixed in |
|---|---|
| J-1 | Draft rewritten again: checklist regrouped by inspection method (WV, ST, TL, CS, PR) with items moved across groups and written as pass conditions; session skeleton renamed and reordered; teardown re-sectioned (Card, Shot log, Arc, Craft notes, To make ours) with renamed columns; attribution re-ordered; tool facts restated as consequences in a new order; conversion string removed. `design.md` DD-18 and §7.4; `requirements.md` FR-10 (part order left to the template); P-16 re-rated High |
| Draft residuals | SKIP list now seven; Traceability marked; commands rows for `git rev-parse` and `npm install --save-exact`; rows and items in numeric order; *Evidence files* item 1 covers redirects; `sha256sum`; delivery sheet `not verified` unless inspected; propose pointer "read directly, no gate"; an Attribution "publish" caught and reworded |
| Design and requirements | §12 re-measured (36,344 B; 36,749 with CRLF; split 22,005 + 14,339); DD-3 widens the SKIP-test regex; DD-9 append-only plus the positional-reader rule; FR-9 amended to append-only; §7.5 resume pointer reads the Document Control row and keeps *Last Action* on task entries; DD-13 removes the re-encode command; P-11 printed with `-e`; P-21 `:310` and positional readers; P-26 resume consumers; 52 + 1 assertions; FR-14 adds the docs rows; §9 index; glossary codes; the summary row's consent wording; proposal superseded-estimate notes |

## Final scoped re-judgment (two blind judges, Sonnet)

| Judge | Verdict | Residue |
|---|---|---|
| A | **NOT APPROVE** | A3-1 (severe): checklist items still run in source order inside each group, 26 → 26. A3-2: about 9 items are close paraphrase (ST1, ST7, TL3, CS1, CS3–CS5, PR2, PR3). A3-3 (severe): the teardown's 9 columns are in source order and renamed, and Rule 2 is close. A3-4: session fields 4 of 5 in source order. A3-5: attribution content (acceptable, facts). A3-6: stale P-14e ("A5") and P-14f ("the named conversion"). A3-7: FR-7 still names the source's five groups |
| B | **APPROVE**, with conditions | B3-1: in-group order and the TL4, CS3, CS5, PR3, ST4 phrasing. B3-2: teardown column order. B3-3 (fix-caused): `Carried over` is inbound, but FR-9 and §7.5 need outbound work left open. B3-4: the profile field order is natural fact order (none required) |

Both judges agree on: guards, size (36,344 B), citations, the premise count, and J-5, J-13 and J-14 resolved. Both agree the residual similarity is not only shared criteria or facts. They disagree only on whether it is severe.

## Terminal receipt

- Target: `design.md` (+ `requirements.md`, `proposal.md`), with the calibration draft as evidence
- Rounds: 2 fix rounds, 3 judgments
- Confirmed severe at the end: none (A3-1 and A3-3 are severe for one judge only; B rates the same items warnings), so this is a **judge contradiction**
- Correction work units: round 1 (J-1 to J-15), round 2 (J-1 residue plus 20 warnings)
- Skill resolution: `judgment-day` (packaged)

JUDGMENT: ESCALATED ⚠️

## Owner decision after escalation (2026-12-20)

Juan Carlos: **fix the residue and continue**. The design proceeds to Phase 3.

**fixed, not re-judged**: A3-1, A3-2, A3-3, A3-4, A3-6, A3-7, B3-1, B3-2, B3-3. A3-5 and B3-4 were accepted as facts; no change.
- Checklist: 25 items regrouped and reordered by our own logic, with merges (CS1, PR2), and the quoted items reworded.
- Teardown: shot-log columns reordered, Method plus `~`, Rule 2 reworded.
- Session skeleton: new field set (Left open, Spend, Decisions with `?`, Aim, Inherited). FR-9 and the §7.5 resume pointer report *Left open*.
- FR-7: groups chosen by the design. FR-10: column order free.
- P-14e and P-14f corrected.
- Own-words side-by-side check: a mandatory Done criterion on every execute task that writes a new reference or the Attribution (DD-18).
- Draft re-measured: 36,694 B (37,099 with CRLF). Guard scans re-run: 0 hits.

The judgment lineage stays **ESCALATED ⚠️** (the terminal state is unchanged). Continuing is the owner's explicit decision.
