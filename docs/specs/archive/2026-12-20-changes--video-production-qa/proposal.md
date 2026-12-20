# Proposal: video-production QA, consent and production references

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/video-production-qa` |
| Slug | `video-production-qa` (derived from free-text argument) |
| Type | Change |
| Deliverable | software. The change edits the methodology skill text; it renders no video |
| Stack (detected) | Node.js package (`package.json`) → no packaged skill |
| Approval Mode | gated. Owner brief: "Stop at every methodology gate and wait for Juan Carlos." |
| Requirement source | External technical proposal by the Designer And Producer agent (Spanish), dated 2026-12-19, plus its field guide as a secondary reference. Both were read from a temporary path outside the repo and are not copied in. No Jira ticket and no other material (owner, proposal gate, 2026-12-20) |
| Visual source | None. Text-only skill change |
| Proposal gate | 2026-12-20, Juan Carlos: **Option A**. Adopt the whole source proposal in this one spec, including the reference-teardown template and the per-session memory. Q1 is resolved by Option A (no follow-up spec). Q2: ship the profile shape plus one generic 9:16 and one generic 16:9 example, with no Akili brand data. Q3: nothing new is downloaded or installed on this Mac, and every HyperFrames measurement stays `UNVERIFIED`. Q4: no Jira ticket and no material beyond the two files |
| Owner constraints | (1) All specs, docs and skill text in English. (2) MIT / Apache-2.0 respected: no third-party text, code or audio is copied; every criterion is restated in our own words. (3) **HyperFrames stays the only video engine** of the methodology. Remotion, OpenMontage (AGPL-3.0) and lemo-opuscar (CC BY-NC) stay strictly out. (4) No commit, push or publish |
| Date | 2026-12-19 (revised 2026-12-20 after the proposal gate) |
| Amended at specify | 2026-12-20, owner decisions at judgment-day round 1 (`judgment.md`): one pointer line each in `akili-propose.md` and `akili-resume.md` (J-2); outward guard words as exact phrases, and `init` only if instructed (J-4). `requirements.md` is the authority from here |
| Depends on | none |
| Parallel-safe | yes. Touches only the `video-production` skill, its doc page, its tests, the skill-file count and `CHANGELOG.md` |

## Intent

A video built under AKILI today can pass every gate and still ship with the wrong pixel format, untagged colour, off-target loudness or text outside the safe zone. This change adopts the Designer And Producer proposal as a whole:

- a refreshed availability gate
- a read-only delivery QA gate
- a cut-and-frame review checklist
- delivery profiles
- a per-session production memory
- a reference-teardown template
- wider consent rules

All of it is rewritten in English in our own words. HyperFrames stays the only engine. Every other tool is an optional, read-only aid around it.

## Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| P1 | The delivery checks are `check`, stills, a draft render, `ffprobe` and duration. Nothing measures loudness, pixel format, colour tags, constant frame rate or safe zone | `.claude/skills/video-production/references/render-evidence.md` § *Evidence set (draft render)*, items 1–7 |
| P2 | The acceptance criteria have 10 rows. None states a loudness target, a safe zone or a colour or pixel format | `references/acceptance-criteria.md` § *Criteria template*, rows 1–10 |
| P3 | The consent rule names `feedback`, `--file-issue`, `publish`, `cloud`, `lambda`, `cloudrun` and `snapshot --describe`. It does not name vendor-account generation, vendor login, the usage-events call, the reverse workflow, or hosted transcription | `SKILL.md` § *Privacy and outward actions*, item 2 |
| P4 | The first-render row warns of a ~200 MB browser download | `SKILL.md` § *Render rules*, row *First render on a machine*. The source measured ~283 MB at HyperFrames 0.10.52 on a Linux box: `UNVERIFIED — confirm at source before relying on it` |
| P5 | The install routes have no project-local CLI route. The core set is 4 skills, and no optional skills are named | `SKILL.md` § *Step 0*, install-routes table. The source's report that `skills update` installs 6 skills and leaves 4 on demand: `UNVERIFIED — confirm at source before relying on it` |
| P6 | The skill records no tool versions. A render cannot be traced to the HyperFrames or FFmpeg build that made it | `SKILL.md` has no version-recording rule (whole-file read, 2026-12-19) |
| P7 | No reviewer checklist covers cuts, key frames, pacing or sound. The final look names the criteria but not what to inspect | `references/render-evidence.md` § *Final look (validate)* |
| P8 | There is no delivery-profile concept. Social vertical and horizontal deliveries restate their values by hand in each spec | `references/acceptance-criteria.md` (whole-file read, 2026-12-19) |
| P9 | There is no per-session production memory and no reference-teardown method | `SKILL.md` and both references (whole-file read, 2026-12-19). `/akili-resume` already reads the latest `execution.md` entry: `.claude/commands/akili-resume.md`, *Last Action* and *Execution Trail* |
| P10 | The skill is capped at **3 files and 20,000 bytes**. It is at 17,306 bytes today | `test/video-production.test.js`, test *NFR-3*; `wc -c` run 2026-12-19 |
| P11 | Only six `npx hyperframes` subcommands may be instructed: `check`, `snapshot`, `render`, `preview`, `skills update`, `skills check`. Outward words may appear only on the consent-rule line, and "HeyGen" only on the allowed lines | `test/video-production.test.js`, tests *NFR-2 / DD-8* and *FR-8* |

## Proposed Outcome

The items follow the source proposal's sections 2–4.

| # | Outcome | Lands in |
|---|---|---|
| O1 | **Availability gate refreshed.** (a) A new *project-local CLI* route: install HyperFrames into the video folder with an exact version pinned in that folder's `package.json`, then run `doctor` with telemetry off. (b) The core set stays at 4 required skills, and `reverse-any-video` and `style-sampling` are named as optional. (c) `skills update` stays global and consent-gated, and the location line from `skills check` is cited as its evidence. (d) The first-render row states the download as reported for one version (~283 MB, `UNVERIFIED`), not as a fixed figure | `SKILL.md` § *Step 0*, § *Render rules* |
| O2 | **Traceability.** `execution.md` records the HyperFrames, FFmpeg and QA-skill versions used for each render | `SKILL.md` |
| O3 | **Wider consent rule.** Ask each time before: vendor-account generation and login, and any vendor catalog, credits, voices or avatars; the usage-events call (off under AKILI); the reverse workflow, which reports the run to the vendor; and hosted speech-to-text, which also needs an explicit spend cap (local transcription is the default). An approved voice is never swapped for another provider's voice. The rule also notes that `telemetry disable` persists the preference, and the environment variable stays the rule | `SKILL.md` § *Privacy and outward actions* |
| O4 | **Optional external QA gate (read-only).** When `ffmpeg-skill` (MIT) is installed in the environment, the gate runs on the draft render at `/akili-test` and on the delivery render at `/akili-validate`. It covers: a stream summary; a platform compliance check; loudness measured without writing (integrated LUFS and true peak); content liveness (no black, frozen, silent or one-frame flash, and a first frame that is not flat); and a contact sheet. When the skill is absent, an `ffprobe` / `ffmpeg ebur128` fallback covers the measurable rows, and the skip is recorded. The gate is never installed without consent: the route is a pinned clone outside the repo, not its `npx` installer, which writes the agent's global folder. A checksum of the master is taken before and after. The gate is evidence, never approval. Known tool gotchas that affect a gate are recorded as `UNVERIFIED` tool facts, for example that a custom platform preset skips the pixel-format check, and that the tool's safe-zone overlay is not the project's | new `references/qa-gate.md`; `SKILL.md` § *Commands* (optional rows) |
| O5 | **Cut-and-frame checklist.** Coded items, reported as `<code> ✗ t=<s>: <finding>`; an item without evidence reads `not verified`. Groups: cuts (visual jump, audio click, a cut inside a word, a covered caption, a misaligned overlay); key frames (phone-size legibility, safe zone, contrast, frame 0 as a thumbnail, each shot adds information, clipped glow and no shake); pacing (key information holds, eased entries, a slower first draft); sound (a cue table tied to visible events, done last, alternating repeats, music under voice, a measured AAC offset, beat-sync error, licensed effects only, with-music and without-music versions); process (at most 3 self-review passes, a fresh-context reviewer before anything ships outward, the strategy confirmed in plain words, the session log) | new `references/review-checklist.md` |
| O6 | **Delivery profiles.** Each profile is a set of measurable values that feeds acceptance rows 1–3, 8, 11 and 12, plus a cover crop and an end card. The skill ships the shape plus **one generic 9:16 example and one generic 16:9 example**, with no brand data. A project states its own values in `requirements.md`. The generic pixel-format lesson goes here: a PNG-sequence encode defaults to full-range video with an untagged legacy matrix, and the conversion to tagged limited-range BT.709 is named (`UNVERIFIED`) | new `references/delivery-profiles.md` |
| O7 | **Per-session production memory.** Each video session appends one section to the spec's `execution.md`: strategy, decisions with reasons, a reasons log, credits and spend against the approved cap, and deferred work. Work resumes from the latest section, which `/akili-resume` reaches through a new pointer (amended at specify, J-2). No new artifact type is added | new `references/session-memory.md` |
| O8 | **Reference-teardown template.** A layered template for studying a reference video's structure and rhythm, never for copying its material: summary card, verdict, story thread, what to get, open doubts, a timeline whose columns are story, seen, camera, overlay, sound, how it was made (inferred), how to remake it and flags, then pacing, packaging and sound. Read the card and summary first, and open shots only to verify. Inferred keys are marked as inferences. Automated teardown tools are not installed | new `references/reference-teardown.md` |
| O9 | **Criteria and evidence wiring.** Row 1 also states the pixel format and colour tags. New row 11 is *Safe zone* and row 12 is *Loudness target*. A new defect-class row covers format, loudness, variable frame rate or safe zone off-spec, gated by `qa-gate.md` (or `ffprobe`) plus `check`. The draft evidence set gains `qa/check.json`, `qa/loudness.json` and a contact sheet, on relative paths. The skill states that `check` can return ok while text sits outside the safe zone (a warning) and while contrast fails (an error), and that the gate records both | `references/acceptance-criteria.md`, `references/render-evidence.md` |
| O10 | **Attribution rewritten.** This is an original AKILI skill with no third-party text. The QA criteria are inspired by practices published by video-shotcraft (Apache-2.0) and video-use (MIT), and the teardown is inspired by rea-video's VIDEO.md format (Apache-2.0), all restated in our own words. HyperFrames (Apache-2.0) and `ffmpeg-skill` (MIT) are independent projects that the user installs and that the skill names only. The "not a HeyGen product" line stays | `SKILL.md` § *Attribution*, frontmatter `inspired-by` |

## Scope

| In | Files |
|---|---|
| O1–O3, the optional QA rows in *Commands*, O10, pointers to the new references | `.claude/skills/video-production/SKILL.md` |
| O9 | `references/acceptance-criteria.md`, `references/render-evidence.md` |
| O4–O8 (5 new files; names to be settled in design) | `references/qa-gate.md`, `references/review-checklist.md`, `references/delivery-profiles.md`, `references/session-memory.md`, `references/reference-teardown.md` |
| Caps, allowed set and outward set changed by approved requirement; new contract tests | `test/video-production.test.js` |
| Skill file count: `SKILL_FILE_EXPECTED` goes up by 5 (AGENTS.md *Verification*) | `test/install-cursor.test.js` |
| Doc page and changelog | `docs/skills/video-production.md`, `CHANGELOG.md` > `Unreleased` |

## Non-Goals

- **No second engine.** Remotion, OpenMontage and lemo-opuscar are out in any form, and so are video-shotcraft's Remotion templates. HyperFrames is the only engine.
- No text, tables, cards, code, templates or audio copied from video-shotcraft, video-use, rea-video, `ffmpeg-skill` or HyperFrames.
- No Akili brand data (colours, safe-zone pixels, cover crop, voices) in the skill or its examples.
- AKILI never installs `ffmpeg-skill`, rea-video or any optional HyperFrames skill by default.
- Nothing is downloaded, installed or rendered on this Mac during this spec (owner, Q3).
- No `/akili-*` command-file edit beyond one pointer line each in `akili-propose.md` and `akili-resume.md` (amended at specify, J-2). The phase map, the draft-vs-delivery rule and the quiet-tree rule do not change.
- The skill pins no HyperFrames version for its users. A version appears only as the one a measurement was taken on.

## Affected Users, Systems, And Specs

| Affected | How |
|---|---|
| Teams that run `Deliverable: video` specs | New optional QA evidence, a review checklist, profiles, session memory, a teardown method, two new acceptance rows, a wider consent list |
| `/akili-test`, `/akili-validate`, `/akili-resume` | They read the skill's references or `execution.md`. `/akili-propose` and `/akili-resume` each gain one pointer line (amended at specify, J-2) |
| `test/video-production.test.js` | NFR-3 caps, NFR-2 / DD-8 allowed and outward sets, FR-5 consent line, FR-8 "HeyGen" placement |
| `test/install-cursor.test.js` | `SKILL_FILE_EXPECTED` +5 |
| `test/fixtures/doctor-codex-baseline.txt` | Lists the skill by name only (`OK video-production`). Expected unaffected; confirm in design |
| Prior specs | `archive/2026-10-23-changes--video-production-hardening` (current skill shape; T15–T21 deferred), `archive/2026-10-18-changes--video-deliverable-track` |

## Visual Reference

- Source: None
- Location: n/a
- Notes: a skill-text and test change, with no UI surface.

## Requirement Delta Preview

### ADDED Requirements

- A project-local CLI install route with a pinned version; the optional skills `reverse-any-video` and `style-sampling`, named.
- A per-render version-recording line in `execution.md`.
- Consent entries for vendor-account generation, login, catalog, credits, voices and avatars; the usage-events call; the reverse workflow; and hosted transcription with a spend cap. The approved-voice rule.
- An optional, read-only external QA gate with a consent-gated install, a fallback, a recorded skip, a checksum before and after, and the rule that it is evidence, not approval.
- A coded cut-and-frame review checklist that the final look walks, with `not verified` for any item without evidence and a 3-pass self-review cap.
- A delivery-profile shape with generic 9:16 and 16:9 examples.
- A per-session memory section format in `execution.md`.
- A layered reference-teardown template, for study only.
- Acceptance rows 11 (safe zone) and 12 (loudness), and a format/loudness/safe-zone defect class.
- Draft evidence items `qa/check.json`, `qa/loudness.json` and a contact sheet.

### MODIFIED Requirements

- **NFR-3 caps: 3 files → 8 files, and 20,000 → 40,000 bytes.** Estimate: current 17.3 KB; SKILL.md +3 KB; existing references +1.5 KB; new references ~4 + 5 + 2.5 + 1.5 + 3 KB. That is about 38 KB, so 40 KB leaves about 5% headroom (superseded at specify: a measured full draft is about 36.3 KB; see `design.md` §12). The final figure is set in design from a byte count of the drafted text.
- NFR-2 / DD-8: the allowed set grows by `doctor`, `--version` and `telemetry disable`, each marked `UNVERIFIED`; `init` only if instructed. The outward set grows by the exact phrases `auth login`, `media-use generate`, `usage events`, `reverse workflow` and `hosted transcription`, which may appear only on the consent-rule line (amended at specify, J-4).
- Acceptance row 1 also states the pixel format and colour tags.
- The first-render row states the download as reported for one version, not as a fixed figure.
- The Attribution section and `inspired-by` credit the criteria sources by name and license.

### REMOVED Requirements

- None.

## Approach Options

| Option | What | Status |
|---|---|---|
| **A. Adopt the source proposal as a whole** | All of the source's sections 2–4 in this one spec, restated in English, with no brand data and no copied text | **Chosen** at the proposal gate, 2026-12-20 |
| B. Bounded QA core | One new reference; memory and teardown left out | Not chosen |
| C. Family of 3 specs | Split by concern | Not chosen |

## Recommended Approach

**Option A**, as decided. Three guardrails keep it safe:

1. **Generic, not brand.** Values a project owns (profiles, safe zone, loudness band, voices) are shapes plus generic examples. The project states its own.
2. **Fresh wording.** The source's suggested text is itself a translation of third-party criteria. Each line is written from the criterion, never translated from the Spanish, and a judgment-day review checks for overlap.
3. **Facts as evidence.** HyperFrames and `ffmpeg-skill` figures, flags and gotchas are tool facts marked `UNVERIFIED` until confirmed on a machine that has the tools. The installed skill still wins on HyperFrames facts (`SKILL.md` § *Deferral table*, last paragraph).

## Risks, Dependencies, And Open Questions

| # | Item | Handling |
|---|---|---|
| R1 | **Copy risk** across 5 new files | Fresh English wording from each criterion; `inspired-by` credits; a judgment-day blind review for verbatim or close-paraphrase overlap against the upstream repos' wording, where a reviewer can read those repos without installing them |
| R2 | **Test guards.** "publish" or "cloud" outside the consent line fails *NFR-2 / DD-8*. "HeyGen" outside the allowed lines fails *FR-8*. The checklist's "before anything ships outward" and the reverse workflow's "reports to the vendor" are exposed | Write "shipped outward" and "the vendor". Every outward action sits on the consent line. Run the guards on each new file before review |
| R3 | **No verification on this Mac** (owner, Q3). Every HyperFrames and `ffmpeg-skill` figure, flag and gotcha stays `UNVERIFIED`, and the newly allowed subcommands are not re-run here | The `UNVERIFIED` marker lives in the skill text, and tests assert that it is present. Live confirmation is a post-merge item for a machine that has the tools, recorded in the archive summary |
| R4 | **Size and scope.** About 38 KB across 8 files (estimate; superseded at specify by a measured ~36.3 KB, `design.md` §12), more than double today's skill. Governance item 4 (*Size justified*) prefers references for progressive disclosure, which this follows | The design records the byte count per file and the rule that each reference is loaded only by the phase that needs it |
| R5 | **Volatile tool facts.** HyperFrames ships almost daily (source, `UNVERIFIED`) | Pin a version per project, not in the skill. Record versions per render (O2). Review the changelog before raising a pin |
| R6 | **Loudness varies with the FFmpeg build** (source: HyperFrames warns its figure is comparable only on one build; `UNVERIFIED`) | Measure with one tool and record its version. The pass band is a profile value |
| R7 | **Budget.** Text-contract tests ship at about 3× their estimate (KZ-bugfix--init-ctrlc-abort-2) | Budget the test task at 3× in `tasks.md` |
| R8 | **Set-change consumers.** Adding 5 skill files changes counts some fixtures enumerate (KZ-changes--archify-diagrams-2) | Grep for the file names and the counts before editing; `SKILL_FILE_EXPECTED` +5 in the same task |
| R9 | **Aggregate claims** in CHANGELOG and docs, such as "every consent action" or "all rows" (KZ-002) | Run the falsifying grep before writing them |
| R10 | **Session memory in `execution.md`** could blur the execution audit trail (AGENTS.md *Concurrency*) | Memory sections carry their own heading and never replace task entries. The design decides the heading so that `/akili-resume`'s *Last Action* still reads correctly |
| Q1 | Final file names for the 5 references | Settled in design |
| Q2 | Does `/akili-validate` or `/akili-test` need a one-line pointer to the checklist or the QA gate, or is `render-evidence.md` enough? | Settled at specify: `render-evidence.md` is enough for test and validate. `/akili-propose` and `/akili-resume` each get one pointer (J-2) |

## Success Criteria

1. A draft render whose pixel format, colour tags or loudness is off its profile fails a named evidence item, with the measured value quoted.
2. With no QA skill installed, the fallback still measures rows 1–3, 11 and 12, and the skip is recorded.
3. The master's checksum is identical before and after the QA gate.
4. Every new outward action sits on the consent-rule line. *NFR-2 / DD-8* and *FR-8* pass with their sets extended by approved requirement.
5. The skill and its examples hold no Akili brand data. A grep for the source's brand values (its hex colours and safe-zone pixel figures) returns nothing in `.claude/skills/video-production/`.
6. No third-party text: judgment-day finds no verbatim or close-paraphrase overlap with video-shotcraft, video-use, rea-video, `ffmpeg-skill` or HyperFrames.
7. Remotion, OpenMontage and lemo-opuscar appear nowhere in `.claude/skills/video-production/`, except at most one line that names them as excluded (asserted by a test). HyperFrames is the only engine the skill names.
8. Every HyperFrames and `ffmpeg-skill` measurement in the skill carries `UNVERIFIED`.
9. The skill is ≤ 8 files and ≤ 40,000 bytes (the final figure set in design), and `SKILL_FILE_EXPECTED` is updated.
10. `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` pass.

## Next Step

```text
/akili-specify changes/video-production-qa
```

Standard depth. `Deliverable: software`, so Video Mode does not apply. Not run until Juan Carlos approves this revision.
