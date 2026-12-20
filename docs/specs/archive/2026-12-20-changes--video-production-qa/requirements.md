# Requirements: Video Production QA, Consent and Production References

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/video-production-qa` |
| Depth | Standard. Methodology text for one skill, its tests, docs and changelog. No API, data, auth or migration |
| Type | Change |
| Deliverable | software. Methodology text; no video is produced |
| AI Agent | no. The spec delivers skill text that AKILI agents read, and AKILI's own prompts are not an AI agent |
| Approval Mode | gated through Phase 1. From the Phase 2 Review Design onward: **pre-approved (Juan Carlos, 2026-12-20) for routine gates**. Wording: "Juan Carlos authorized routine gates; keep all constraints … Stop only at a real risky or ambiguous decision." Exceptions still stop |
| Amended | 2026-12-20 after judgment-day round 1, by owner decision: FR-3, FR-9, FR-10, FR-14 and §4 (`judgment.md` J-2, J-4, and warnings J-6, J-9). NFR-1 is kept as written (J-1: the calibration drafts were discarded and rewritten fresh). Round 2 (J-1 residue): FR-9 made append-only; FR-10's part order left to the template. After the escalation (owner, 2026-12-20, fixed, not re-judged): FR-7 groups chosen by the design, FR-10 column order free, FR-9 reports work left open |
| Date | 2026-12-20 |
| Proposal | `proposal.md`, **Option A**, approved by Juan Carlos on 2026-12-20 (outcomes O1–O10) |
| Source | The Designer And Producer technical proposal (Spanish, 2026-12-19), cited below as **source §n**, plus its field guide (secondary). Neither is copied into the repo |
| Format source | There is no `docs/specs/general-setup/` in this repo. The shape mirrors `archive/2026-10-23-changes--video-production-hardening/requirements.md` |
| Owner constraints | English only, in our own words. **HyperFrames is the only video engine**: no Remotion, OpenMontage or lemo-opuscar. Every HyperFrames and `ffmpeg-skill` measurement is marked `UNVERIFIED`. Nothing is downloaded or installed on this Mac. No commit, push or publish. No `/akili-execute` |
| Phase 1 gate | **Continue**, Juan Carlos, 2026-12-20. Ruling on FR-8: the generic examples may share standard platform format values (1080×1920, 30 fps, −14 LUFS); only brand colours and the Akili-specific safe-zone and cover figures stay out |

## 2. Executive Summary

A video can pass every current AKILI gate and still ship with the wrong pixel format, untagged colour, off-target loudness or text outside the safe zone. This spec adds what the source proposal asks for, as rules in the `video-production` skill:

| Area | What changes | FR |
|---|---|---|
| Availability gate | A project-local CLI route, the optional skills named, the global install's evidence, the first-render notice restated as a reported figure | FR-1, FR-2 |
| Traceability | The tool versions behind each render are recorded | FR-3 |
| Consent | Vendor-account generation and login, the usage events call, the reverse workflow and hosted transcription become per-use consent actions; an approved voice is never swapped | FR-4 |
| Delivery QA | An optional, read-only external QA gate with a fallback | FR-5, FR-6 |
| Review | A coded checklist for cuts, key frames, pacing, sound and process | FR-7 |
| Profiles | A delivery-profile shape with generic 9:16 and 16:9 examples | FR-8 |
| Memory | A per-session section in `execution.md` | FR-9 |
| Teardown | A layered template for studying reference videos | FR-10 |
| Criteria and evidence | Two new acceptance rows, a new defect class, QA evidence items | FR-11 |
| Attribution and engine | Credits restated; HyperFrames as the only engine | FR-12, FR-13 |
| Tests, docs, changelog | Guards extended by this spec, a doc page, a changelog note | FR-14 |

## 3. Glossary

| Term | Meaning |
|---|---|
| External QA gate | A read-only check of a rendered file by an environment-provided FFmpeg-based skill (today `ffmpeg-skill`, MIT). It never writes the file it reads |
| Fallback | The `ffprobe` / `ffmpeg` loudness measurement used when no QA skill is installed |
| Master | The rendered file under test: the draft render at `/akili-test`, the delivery render at `/akili-validate` |
| Delivery profile | A named set of measurable delivery values (container, codecs, pixel format, colour tags, resolution, fps, loudness, safe zone, cover crop, end card) that a project states in `requirements.md` |
| Contact sheet | One image tiling frames sampled across the master, for a reviewer's eyes |
| Content liveness | The master shows no black, frozen or silent stretch and no one-frame flash, and its first frame is not flat |
| Checklist item | A coded review item (for example `WV1`, `ST2`) reported as `<code> ✗ t=<seconds>: <finding>` |
| Session section | One appended section of the spec's `execution.md` that records one video work session |
| Reference teardown | A structured study of someone else's video, done to learn structure and rhythm, never to copy material |
| `UNVERIFIED` marker | The exact string `UNVERIFIED — confirm at source before relying on it` |
| Outward action | Any action that sends data, spends credits or uses an account outside this machine |

## 4. System Context & Scope

Current behavior is cited in `proposal.md` § *Problem / Current Behavior* (P1–P11, citations run 2026-12-19 at `a1cddc3`); it is not restated here. In short: the skill has no delivery QA beyond `check`, stills, a draft render, `ffprobe` and duration; no loudness, safe-zone or colour criterion; a consent list without the newer vendor actions; and a cap of 3 files and 20,000 bytes, enforced by `test/video-production.test.js`.

**In scope:** proposal outcomes O1–O10 (source §1–§5). **Out of scope:** the proposal's *Non-Goals*. In particular, no second engine, no brand data, no installs by default, no command-file edits beyond one pointer each in `.claude/commands/akili-propose.md` and `.claude/commands/akili-resume.md` (owner, judgment-day J-2, 2026-12-20), and no live run of any tool on this Mac.

**Facts from the source.** Every figure, flag or behavior the source measured on its own machine (HyperFrames 0.10.52, the 6-skill core set, ~283 MB, `ffmpeg-skill` 4.40.43 scripts and gotchas, the AAC offset, the pixel-format fix) enters this spec as `UNVERIFIED`, with `source §n` as its origin. The owner barred re-running them here (proposal gate, Q3).

## 5. Stakeholders / Personas

| Persona | Need |
|---|---|
| Video-spec author (any host) | Measurable delivery checks that run without extra installs and never alter the master |
| Video reviewer (HITL or T6) | A concrete list of what to inspect at each cut and key frame |
| Project owner | Their own brand values in their own `requirements.md`; every outward action and spend asked for, each time |
| Methodology maintainer | Skill text that stays license-clean, generic and guarded by tests |

## 6. Functional Requirements

### FR-1: Install routes and optional skills (O1, source §2.1)

The availability gate SHALL offer a **project-local CLI** route: HyperFrames installed into the video folder with an exact version pinned in that folder's `package.json`, its lock file kept under version control when the repo allows it, then `doctor` run with telemetry off. The gate SHALL name `reverse-any-video` and `style-sampling` as **optional** skills, and the required core set and the router-based pass rule SHALL stay as they are.

#### Scenario: Local CLI route

- GIVEN the router is missing and the gate prints its install routes
- WHEN the user reads the routes
- THEN one route installs HyperFrames locally into the video folder at an exact pinned version, and runs `doctor` with `HYPERFRAMES_NO_TELEMETRY=1`
- BUT it must NOT carry `-g` or any global flag
- AND IT MUST mark the version the source used (0.10.52) as an example with the `UNVERIFIED` marker, never as the required version

#### Scenario: Optional skills

- GIVEN the core-set route
- WHEN the agent decides what to install
- THEN the 4 required skills are unchanged, and `reverse-any-video` and `style-sampling` are listed as optional, installed by name on demand
- BUT it must NOT make the gate depend on either optional skill
- AND IT MUST note that the reverse workflow is an outward action (FR-4)

### FR-2: Global install evidence and the first-render notice (O1, source §2.1)

The global route SHALL stay consent-gated, and SHALL cite the `Location` line printed by `skills check` as the evidence of where it wrote. The first-render rule SHALL state the browser download as a figure **reported for one version** (~283 MB at 0.10.52, cached under `~/.cache/hyperframes`), carrying the `UNVERIFIED` marker. It SHALL keep the consent-before-first-render obligation and the runtime-cache wording.

#### Scenario: First render

- GIVEN a machine that has never rendered
- WHEN the agent reaches the first render, draft or delivery
- THEN it tells the user about the download (the size reported for one version, `UNVERIFIED`), the home caches and the network need, and waits for consent
- BUT it must NOT present a download size as fixed or current
- AND IT MUST keep every existing obligation of the first-render row (`test/video-production.test.js`, test *FR-4 (A3, first render)*), with the figure updated

### FR-3: Tool-version traceability (O2, source §2.1)

For every render, `execution.md` SHALL record the HyperFrames version, the FFmpeg version, and, when a QA skill ran, its reported version plus its clone commit.

#### Scenario: Render recorded

- GIVEN a draft or delivery render
- WHEN the task logs its evidence
- THEN `execution.md` names the three versions, or `not used` for the QA skill
- BUT it must NOT record a version from memory; each comes from a command run in that session

### FR-4: Wider consent rule (O3, source §2.2)

The consent rule SHALL add, as outward actions needing explicit consent **each time**:

- vendor-account generation, vendor login, and any use of vendor catalog, credits, voices or avatars
- the usage events call. It is **off** under AKILI, as the post-render report already is
- the reverse workflow, because it reports the run to the vendor
- hosted speech-to-text, which also needs an explicit spend cap. Local transcription is the default

It SHALL state that a voice the owner approved for a piece is never swapped for another provider's voice. It SHALL note that `telemetry disable` persists the preference, while the environment variable remains the rule.

#### Scenario: Hosted transcription

- GIVEN a task that needs a transcript
- WHEN no consent and no spend cap are recorded for this use
- THEN the agent uses local transcription, or stops and asks
- BUT it must NOT send audio to a hosted service on earlier consent

#### Scenario: Approved voice

- GIVEN a piece whose voice the owner approved
- WHEN a tool offers a different provider's voice
- THEN the approved voice stays
- BUT it must NOT substitute a voice without the owner's decision

#### Scenario: Placement

- GIVEN the skill text
- WHEN the guard scans for outward actions
- THEN every new outward action appears only on the consent-rule line
- BUT it must NOT appear as an instructed `npx hyperframes` command anywhere
- AND IT MUST NOT name the vendor ("HeyGen") outside the lines *FR-8* already allows

### FR-5: Optional external QA gate (O4, source §2.3, §3.1)

When an FFmpeg-based QA skill is installed in the environment, the gate SHALL run on the draft render at `/akili-test` and on the delivery render at `/akili-validate`. It SHALL produce:

| Check | Passes when |
|---|---|
| Stream summary | Matches acceptance rows 1–3, including pixel format and colour tags |
| Platform compliance | 0 FAIL. Each WARN is read and recorded |
| Loudness, measured without writing | Integrated loudness and true peak inside the profile's band |
| Content liveness | No black, frozen or silent stretch, no one-frame flash, first frame not flat |
| Contact sheet | Inspected by the reviewer, with nothing cut off |

The gate SHALL be **read-only**: a checksum of the master is taken before and after, and the two match. It is evidence, never approval. It SHALL NOT be installed without consent. Its install route is a clone pinned to a commit, outside the repo; the tool's own `npx` installer, which writes the agent's global skill folder, is not offered. Every flag, script name and tool gotcha the skill states SHALL carry the `UNVERIFIED` marker, with the installed tool's own documentation as the owner of its flags.

#### Scenario: Installed, off-profile master

- GIVEN `ffmpeg-skill` is installed and the master is full-range video with an untagged colour matrix
- WHEN the gate runs
- THEN the stream-summary and compliance checks fail, quoting the measured pixel format and colour values
- AND the task reports FAIL with those values

#### Scenario: Read-only

- GIVEN any QA run
- WHEN it finishes
- THEN the checksums before and after are recorded and equal
- BUT it must NOT accept a QA run whose checksums differ. That is a FAIL of the gate itself

#### Scenario: Evidence, not approval

- GIVEN every QA check passes
- WHEN the agent considers the delivery render
- THEN the final-look approval is still required
- BUT it must NOT treat a QA pass as approval

#### Scenario: Tool gotchas

- GIVEN the gotchas from source §3.1 (a custom platform preset skips the pixel-format check; the tool's safe-zone overlay is not the project's; a crop script on a still image writes a video file)
- WHEN the skill states them
- THEN each carries the `UNVERIFIED` marker and names the safe alternative
- BUT it must NOT state the tool's safe-zone overlay as the project's safe zone

### FR-6: Fallback and recorded skip (O4)

When no QA skill is installed, the agent SHALL measure the stream summary with `ffprobe` and loudness with `ffmpeg`'s loudness filter, and SHALL record in `execution.md` that the QA skill was skipped and why.

#### Scenario: No QA skill

- GIVEN no FFmpeg-based QA skill is installed
- WHEN the render-evidence suite runs
- THEN rows 1–3 and 12 are still measured by the fallback, and the skip is recorded
- BUT it must NOT install the QA skill to fill the gap
- AND IT MUST record row 11 (safe zone) as checked by stills and the final look, because the fallback cannot measure it

### FR-7: Cut-and-frame review checklist (O5, source §3.2)

The skill SHALL provide a checklist of coded items, grouped by how each item is inspected (the design chooses the groups and their order). Together the items SHALL cover:

| Topic | Covers |
|---|---|
| Cuts | Checked within ±1.5 s of each cut **on the render**, not on the sources |
| Key frames | First and last 2 s, 2–3 frames in between, and every shot change |
| Pacing | How long key information holds, eased entries, the first draft's tempo |
| Sound | Cue table, timing, music level, codec offset, beat sync, licences, versions |
| Process | Pass cap, independent review, strategy confirmed, session log |

The final look SHALL walk it. Each finding SHALL be reported as `<code> ✗ t=<seconds>: <finding>`, and an item without evidence SHALL read `not verified`. Numeric thresholds SHALL be stated as defaults the project may override in its profile. Measured tool facts, such as the AAC encoder offset, SHALL carry the `UNVERIFIED` marker. The author's own fix–render–review loop SHALL stop after **3 passes**, then report what is left. Anything shipped outward SHALL first get a fresh-context reviewer, whose output is a verdict, ranked issues with timestamps and evidence, and the first five fixes.

#### Scenario: Unverified item

- GIVEN a checklist item with no frame, waveform or measurement behind it
- WHEN the reviewer reports
- THEN the item reads `not verified`
- BUT it must NOT be reported as passed

#### Scenario: Pass cap

- GIVEN the author has completed 3 fix–render–review passes
- WHEN issues remain
- THEN the author stops and reports them
- BUT it must NOT start a fourth pass without the owner

#### Scenario: Licensed sound only

- GIVEN a sound effect from a library
- WHEN it is added
- THEN its licence is CC0 or CC BY, with credit, and its link, author and licence are recorded
- BUT it must NOT use a non-commercial or unknown licence

### FR-8: Delivery profiles (O6, source §3.3)

The skill SHALL define a delivery-profile shape whose values feed acceptance rows 1–3, 8, 11 and 12, plus a cover crop and an end card. It SHALL ship **one generic 9:16 example and one generic 16:9 example**. A project SHALL state its own profile in `requirements.md`. The skill SHALL record, with the `UNVERIFIED` marker, the source's finding: an encode from a PNG sequence defaults to full-range video with an untagged legacy matrix, and the skill names the conversion to tagged, limited-range BT.709.

#### Scenario: Generic examples

- GIVEN the two shipped examples
- WHEN they are compared with the source's brand profile
- THEN they share no brand value: no brand colour, and no brand safe-zone pixel figure or cover-crop figure
- BUT it must NOT ship any Akili value as a default

#### Scenario: Project profile

- GIVEN a video spec
- WHEN its requirements are written
- THEN the profile values come from the project, or the project adopts an example by name and states that it does

### FR-9: Per-session memory (O7, source §3.4)

Each video work session SHALL append one section to the spec's `execution.md`. The section records the session's strategy, its decisions with reasons, a log of reasons for non-obvious choices, credits and spend against the approved cap with real figures, and deferred work. The first section SHALL be written as soon as the session makes a decision; later notes from the same session SHALL be further appended sections, never edits in place, so `execution.md` stays append-only. Resuming work SHALL read the latest session's sections. For a `Deliverable: video` spec, `/akili-resume` SHALL read that session's sections and report the work it left open, through one pointer line in its command file, while its *Last Action* still reports the most recent task entry. No new artifact type SHALL be added.

#### Scenario: Resume

- GIVEN a spec with two session sections
- WHEN `/akili-resume` runs, or the next execute session starts
- THEN the latest section is read first, and `/akili-resume` reports the work it left open
- BUT it must NOT replace or reorder task entries in `execution.md`
- AND IT MUST keep `/akili-resume`'s *Last Action* reading meaningful (proposal R10)

#### Scenario: Spend

- GIVEN a session that used paid credits
- WHEN its section is written
- THEN it records the amount used against the approved cap
- BUT it must NOT record an estimate as a figure

### FR-10: Reference teardown template (O8, source §3.5)

The skill SHALL provide a layered teardown template that covers, in an order of its own choosing with the summary card first:

- a summary card with a verdict
- the story thread
- what making something similar would need, and the open doubts
- a timeline whose columns, in any order, cover story, what is seen, camera, overlay, sound, how it was made (inferred), how we would remake it, and flags
- pacing, packaging and sound

The reader SHALL start from the card and open shots only to verify. Inferred values SHALL be marked as inferences. The template SHALL be for study only. `/akili-propose` SHALL point to the template, through one pointer line in its command file, when a reference video informs a `Deliverable: video` proposal.

#### Scenario: Study, not copy

- GIVEN a reference video
- WHEN it is torn down
- THEN the output describes structure and rhythm
- BUT it must NOT import the reference's footage, audio, text or templates into the project
- AND IT MUST NOT install any automated teardown tool (rea-video included) without consent

### FR-11: Acceptance criteria and evidence wiring (O9, source §4)

- Acceptance row 1 SHALL also state the pixel format and colour tags.
- New row 11 *Safe zone* and row 12 *Loudness target* (integrated LUFS and true peak) SHALL be added. Each is checked by the QA gate or the fallback (row 12) and by stills plus the final look (row 11).
- A defect-class row SHALL map "pixel format, colour, loudness, variable frame rate or safe zone off-profile" to the QA gate (or `ffprobe`) plus `check`.
- The draft evidence set SHALL gain the compliance output, the loudness output and the contact sheet, all on relative paths under the spec's evidence folder.
- The skill SHALL state that `check` can exit ok while text sits outside the safe zone (a warning) and while contrast fails (an error), and that the gate records both.

#### Scenario: Check ok, safe zone warned

- GIVEN `check` exits 0 with an outside-safe-zone warning
- WHEN evidence is logged
- THEN the warning is recorded against row 11
- BUT it must NOT be dropped because the exit status is 0

### FR-12: Attribution (O10, source §1)

The Attribution section and the frontmatter `inspired-by` SHALL state:

- This is an original AKILI skill with no third-party text.
- The QA criteria are inspired by video-shotcraft (Apache-2.0) and video-use (MIT), and the teardown by rea-video's VIDEO.md format (Apache-2.0), all restated in our own words.
- HyperFrames (Apache-2.0) and `ffmpeg-skill` (MIT) are independent projects that the user installs and the skill only names.
- This skill is not a HeyGen product.

#### Scenario: Credits

- GIVEN the skill's frontmatter and Attribution
- WHEN they are read
- THEN each inspiring source is named with its licence
- AND IT MUST keep the existing credit to HyperFrames, HeyGen and Apache-2.0 on `inspired-by` (test *FR-8*)

### FR-13: HyperFrames is the only engine (owner constraint)

The skill SHALL name HyperFrames as its only video engine. `ffmpeg-skill`, `ffprobe` and `ffmpeg` are measurement aids that never compose or render a deliverable.

#### Scenario: Excluded tools

- GIVEN the files under `.claude/skills/video-production/`
- WHEN they are searched for Remotion, OpenMontage and lemo-opuscar
- THEN at most one line names them, and only as excluded
- BUT it must NOT describe any of them as a route, an option or a fallback

### FR-14: Tests, docs and changelog

- The skill-size guard SHALL take the caps this spec sets (NFR-4).
- The subcommand guard's allowed set SHALL add only `doctor`, `--version` and the two-word `telemetry disable` (captured as two words, like `skills`). Each instructed line carries the `UNVERIFIED` marker. `init` enters the set only if a line instructs it.
- `doctor` and `--version` SHALL carry `HYPERFRAMES_SKIP_SKILLS=1` beside the telemetry variable, and the guard's pinned prefix list SHALL grow to match.
- The guard's outward set SHALL add the exact phrases `auth login`, `media-use generate`, `usage events`, `reverse workflow` and `hosted transcription`. Each SHALL appear on the consent-rule line, and never as an instructed `npx hyperframes` command.
- The vendor-name guard SHALL scan every skill file, not only `SKILL.md`.
- The two command pointers (FR-9, FR-10) SHALL be pinned by tests, and mirrored by one line each in `docs/commands/akili-propose.md` and `docs/commands/akili-resume.md`.
- `docs/skills/README.md` and `docs/overview.md` SHALL restate the skill's catalog row to match the new credit and scope.
- `SKILL_FILE_EXPECTED` SHALL rise by the number of files added.
- New behavior SHALL be pinned by `node:test` text-contract tests.
- `docs/skills/video-production.md` SHALL describe the new layer.
- `CHANGELOG.md` > `Unreleased` SHALL carry a note.

#### Scenario: Summary surfaces match the shipped text

- GIVEN the CHANGELOG note and the doc page
- WHEN each claim is quote-checked against the shipped skill (KZ-002)
- THEN every claim holds

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | **Own words.** No sentence, table, card, code, template or audio is copied or translated line by line from video-shotcraft, video-use, rea-video, `ffmpeg-skill`, HyperFrames or the source proposal's Spanish text. Every rule is written fresh in English from its criterion |
| NFR-2 | **No brand data** in `.claude/skills/video-production/`. None of the source's brand hex colours or safe-zone figures appears there (grep-checked) |
| NFR-3 | **`UNVERIFIED` everywhere it applies.** Every HyperFrames and `ffmpeg-skill` figure, flag, script name, default and gotcha in the skill carries the marker |
| NFR-4 | **Caps.** The skill is at most **8 files and 40,000 bytes**, re-measured at design from drafted text (Step 2.4 cap rule). A raise is recorded with the measured size |
| NFR-5 | **Nothing runs on this Mac.** No download, install or render during this spec. Verification is text-contract tests and greps |
| NFR-6 | **Software specs unaffected.** A spec without `Deliverable: video` sees no change |
| NFR-7 | **Tool-agnostic** wording: host-specific values stay in the existing host table |
| NFR-8 | **No test reads `docs/specs/changes/...`** (KZ-changes--archify-diagrams-1) |
| NFR-9 | `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` pass |
| NFR-10 | **English only** in every file this spec writes |

## 8. Defect Classes and Gates

| Defect class | Gate |
|---|---|
| A rule is missing, misplaced or loses a clause | Text-contract test on the rule's line, row or section, one assertion per `THEN` / `BUT` / `AND IT MUST` clause (KZ-changes--gate-falsifiability-2) |
| An outward action is instructed, or named off the consent line | Extended *NFR-2 / DD-8* guard |
| "HeyGen" appears off the allowed lines | Existing *FR-8* guard |
| A measurement lacks `UNVERIFIED` | Test over the new files for each known figure (283 MB, 0.10.52, 4.40.43, the AAC offset) on a line with the marker |
| Brand data leaks in | Grep test for the source's brand values (NFR-2) |
| An excluded engine is offered | Grep test (FR-13) |
| Size or file count exceeds the cap | Size guard (NFR-4) and `SKILL_FILE_EXPECTED` |
| Copied or closely paraphrased third-party text | **No automated check.** Substitute: a judgment-day blind review against the upstream wording (Phase 2 option), and a Reviewer read at execute time. Residual risk accepted |
| A tool fact is wrong (flag, default, size) | **Not measurable here** (NFR-5). Accepted risk: `UNVERIFIED` markers plus a post-merge live check on a machine that has the tools, recorded in the archive summary |
| A summary overstates the shipped text | Reviewer quote-check at HEAD (KZ-002). No automated substitute; accepted |
| An agent misreads a rule (prose ambiguity) | No automated check. Substitute: judgment-day and a Reviewer read. Accepted |

## 9. Requirement ID Index

| ID | Proposal outcome | Expected file(s) (settled in design) |
|---|---|---|
| FR-1 | O1 | `SKILL.md` |
| FR-2 | O1 | `SKILL.md` |
| FR-3 | O2 | `SKILL.md`, `render-evidence.md` |
| FR-4 | O3 | `SKILL.md` |
| FR-5 | O4 | new QA-gate reference, `SKILL.md` |
| FR-6 | O4 | new QA-gate reference, `render-evidence.md` |
| FR-7 | O5 | new review-checklist reference, `render-evidence.md` |
| FR-8 | O6 | new delivery-profiles reference, `acceptance-criteria.md` |
| FR-9 | O7 | new session-memory reference, `.claude/commands/akili-resume.md` |
| FR-10 | O8 | new reference-teardown reference, `.claude/commands/akili-propose.md` |
| FR-11 | O9 | `acceptance-criteria.md`, `render-evidence.md` |
| FR-12 | O10 | `SKILL.md` |
| FR-13 | owner | all skill files |
| FR-14 | — | `test/video-production.test.js`, `test/install-cursor.test.js`, `docs/skills/video-production.md`, `docs/skills/README.md`, `docs/overview.md`, `docs/commands/akili-propose.md`, `docs/commands/akili-resume.md`, `CHANGELOG.md` |
