# Design: Video Production QA, Consent and Production References

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/video-production-qa` |
| Depth | Standard (re-checked at §12 Budget) |
| Type | Change. Deliverable: software. AI Agent: no |
| Approval Mode | pre-approved for routine gates (Juan Carlos, 2026-12-20), quoted in `requirements.md` Document Control. Exceptions still stop |
| Date | 2026-12-20 |
| Inputs | `proposal.md` (Option A), `requirements.md` (Phase 1 approved, amended after judgment-day round 1) |
| Verified at | `a1cddc3` (HEAD; the spec files are untracked) |
| Format source | No `docs/specs/general-setup/`; mirrors `archive/2026-10-23-changes--video-production-hardening/design.md` |
| Judgment day | Round 1: 3 confirmed severe, 1 severity disagreement, 1 suspect, 10 confirmed warnings. Owner decisions on 2026-12-20: J-1 rewrite fresh, J-2 add pointers, J-4 amend to phrases, fix the severe findings plus the 10 warnings. Round 2 (scoped re-judgment): J-1 still open, confirmed by both judges, plus warnings. This revision is the **final (round-2) fix delta** (`judgment.md`) |
| Calibration draft | A full draft of the 8-file skill is kept in the session scratchpad at `draft/skill/` and measured in §12. The round-1 drafts were deleted (J-1). In round 2 the checklist, session skeleton, teardown template, attribution and tool-facts list were rewritten again, with new structure and wording. Execute writes the shipped text from this design and the criteria, never from the source's Spanish wording. It may reuse the draft only if the final overlap check passes |
| Phase 2 gate | judgment-day **ESCALATED** (judge contradiction after 2 fix rounds). Owner decision, 2026-12-20: **fix the residue and continue**. Residue fixed, not re-judged (`judgment.md`); own-words check moved to the execute Done criteria. **Continue to Phase 3** |

## 2. Executive Summary

The skill grows from 3 to 8 files. `SKILL.md` stays the bridge and gains a **References** table that says which phase loads which file. Five new references each own one concern. The two existing references gain the new rows and pointers. `/akili-test` and `/akili-validate` already load `render-evidence.md`, which becomes the entry point to the QA gate and the checklist. `/akili-propose` and `/akili-resume` never load the skill, so each gets **one pointer line** (owner, J-2). Tests extend the existing guards. A measured full draft is 36,694 bytes (37,099 with CRLF) against the 40,000-byte cap.

## 3. Architecture Overview

```mermaid
flowchart LR
  S[SKILL.md bridge] --> AC[acceptance-criteria.md]
  S --> RE[render-evidence.md]
  S --> SM[session-memory.md]
  S --> RT[reference-teardown.md]
  AC --> DP[delivery-profiles.md]
  RE --> QA[qa-gate.md]
  RE --> RC[review-checklist.md]
  spec[/akili-specify Video Mode/] --> AC
  test[/akili-test render suite/] --> RE
  val[/akili-validate final look/] --> RE
  exec[/akili-execute video tasks/] --> S
  prop[/akili-propose/] -- new pointer --> RT
  res[/akili-resume/] -- new pointer --> SM
```

| File | Reached by (mechanism) | Owns | FR |
|---|---|---|---|
| `SKILL.md` | `/akili-specify` Video Mode, `/akili-test`, `/akili-validate` (load lines, P-6/P-7/P-17); `/akili-execute` through task skill lists (P-8) | Gate, routes, commands, consent, render rules, traceability, references table, engine line, attribution | FR-1–FR-5, FR-12, FR-13 |
| `references/acceptance-criteria.md` | `/akili-specify` Video Mode (P-17) | Rows 1–12, defect classes, profile pointer | FR-8, FR-11 |
| `references/delivery-profiles.md` | Pointer in acceptance-criteria | Profile shape, 2 generic examples, pixel-format note | FR-8 |
| `references/render-evidence.md` | `/akili-test` (P-6), `/akili-validate` (P-7) | Evidence items 1–9, final look, pointers to QA and checklist | FR-3, FR-5, FR-6, FR-7, FR-11 |
| `references/qa-gate.md` | Pointer in render-evidence item 8 | Optional external gate, fallback, hashes, tool facts | FR-5, FR-6, FR-11 |
| `references/review-checklist.md` | Pointer in render-evidence's final look | Codes WV, ST, TL, CS, PR, grouped by inspection method | FR-7 |
| `references/session-memory.md` | `SKILL.md` References table (execute sessions); **new pointer** in `akili-resume.md` | Session-section rules and skeleton | FR-9 |
| `references/reference-teardown.md` | **New pointer** in `akili-propose.md`; `SKILL.md` References table | Teardown rules and template | FR-10 |

## 4. Extended Directory Structure

```text
.claude/skills/video-production/
├── SKILL.md                          (modified)
└── references/
    ├── acceptance-criteria.md        (modified)
    ├── render-evidence.md            (modified)
    ├── qa-gate.md                    (new)
    ├── review-checklist.md           (new)
    ├── delivery-profiles.md          (new)
    ├── session-memory.md             (new)
    └── reference-teardown.md         (new)
.claude/commands/akili-propose.md     (modified: 1 pointer line)
.claude/commands/akili-resume.md      (modified: 1 pointer line)
docs/commands/akili-propose.md        (modified: 1 mirror line)
docs/commands/akili-resume.md         (modified: 1 mirror line)
docs/skills/video-production.md       (modified)
docs/skills/README.md                 (modified: row 60)
docs/overview.md                      (modified: row 111)
test/video-production.test.js         (modified: caps, guards, new contract tests)
test/install-cursor.test.js           (modified: SKILL_FILE_EXPECTED +5, count comments)
CHANGELOG.md                          (Unreleased note)
```

In a consuming project, the new rules create `<spec>/evidence/qa/` (QA outputs), `## Session` sections inside `<spec>/execution.md`, and `<spec>/teardowns/<name>.md`.

## 5. Data Model

No data store. The only structured contents are Markdown tables: the profile shape, the checklist codes, the session skeleton and the teardown columns (§7.4).

## 6. API Design

n/a. The only CLI surface is the set of `npx hyperframes` subcommands the skill instructs (DD-3).

## 7. Content Design (no backend or UI code)

`Backend route:` none. `Design route:` none.

### 7.1 `SKILL.md` edits

| Section | Edit | FR |
|---|---|---|
| Frontmatter `inspired-by` | One quoted line: the existing HyperFrames/HeyGen/Apache-2.0 credit, then the video-shotcraft (Apache-2.0), video-use (MIT) and rea-video (Apache-2.0) credits | FR-12 |
| Intro | **Engine** line: HyperFrames is the only video engine; Remotion, OpenMontage and lemo-opuscar are excluded; `ffmpeg-skill`, `ffprobe` and `ffmpeg` measure a master and never compose or render a deliverable | FR-13 |
| Step 0, core-set row | Append the optional skills `reverse-any-video` ("its run is an outward action, see the consent rule") and `style-sampling`. The pass rule is unchanged | FR-1 |
| Step 0, new row **Project-local CLI** | In the video folder: `npm install --save-exact hyperframes@<version>`, with the source run's 0.10.52 marked `UNVERIFIED`; keep `package-lock.json` under version control when the repo allows it (amended at execute, 2026-12-20, to match FR-1); then `HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_SKIP_SKILLS=1 npx hyperframes doctor`. No `-g` | FR-1 |
| Step 0, global row | Append: cite the `Location` line that `skills check` prints as the evidence of where it wrote | FR-2 |
| Commands table | New rows: `npx hyperframes --version` (`UNVERIFIED`), `npx hyperframes doctor` (`UNVERIFIED`), `ffmpeg -version`, `git -C <clone> rev-parse --short HEAD`, `npm install --save-exact hyperframes@<version>`, and a row pointing to `references/qa-gate.md` for the QA, fallback and hash commands. "Only these" stays true: every instructed command has a row, or sits in the file a row names | FR-1, FR-3, FR-5 |
| Privacy item 1 | The `HYPERFRAMES_SKIP_SKILLS=1` list grows to `check`, `snapshot`, `render`, `preview`, `init`, `doctor`, `--version`. Append: `npx hyperframes telemetry disable` was reported to store the opt-out in the user's HyperFrames config (`UNVERIFIED`); the variable stays the rule | FR-4, FR-14 |
| Privacy item 2 (consent line) | Extended in place with: `media-use generate`, `auth login` and any vendor catalog, credits, voices or avatars; the usage events call (off under AKILI); the reverse workflow (it reports the run to the vendor); hosted transcription (also needs a spend cap; local transcription is the default) | FR-4 |
| Privacy item 4 (new, appended after item 3) | An approved voice stays and is never swapped for another provider's voice without the owner's decision; paid speech-to-text waits for a spend cap recorded in `execution.md` | FR-4 |
| Render rules, first-render row | The figure becomes "about 204 MB observed on macOS arm64 in this repository's 2026-10 smoke run; about 283 MB reported at 0.10.52 on Linux", with the marker. Every other clause is kept verbatim | FR-2 |
| Render rules, new row **Traceability** | Each render records in `execution.md` the HyperFrames version (`npx hyperframes --version`, marked `UNVERIFIED`), the FFmpeg version (`ffmpeg -version`), and the QA skill's reported version plus its clone commit (`git -C <clone> rev-parse --short HEAD`), or `not used`. Every value comes from a command run in that session | FR-3 |
| New section **References** (after the phase map, replacing the one-line criteria pointer) | File → phase table (§3) | DD-2 |
| Attribution | Rewritten per FR-12 in our own sentence order: the named projects first, then the original-skill statement and the inspirations. Keeps "not a HeyGen product". No `source §n` citation appears in shipped text, and no outward word appears ("document openly", never "publish") | FR-12 |

### 7.2 `acceptance-criteria.md` edits

| Edit | FR |
|---|---|
| Lead line: rows 1–3, 8, 11 and 12 may come from a profile the project adopts by name or states (`references/delivery-profiles.md`) | FR-8 |
| Row 1 value adds pixel format and colour tags (range, matrix, primaries, transfer). Checked by `ffprobe` and `references/qa-gate.md` | FR-11 |
| Row 11 *Safe zone*: margins from the profile. Checked by stills plus the final look; `check` safe-zone warnings are recorded against it | FR-6, FR-11 |
| Row 12 *Loudness target*: integrated LUFS ± tolerance, true-peak ceiling. Checked by `qa-gate.md` or its fallback | FR-11 |
| Defect-class row: pixel format, colour tags, loudness, variable frame rate or safe zone off-profile → `qa-gate.md` (or its fallback) plus `check`. `check` can exit 0 with a safe-zone warning, and can also exit 0 while it reports a contrast error (`UNVERIFIED`): record both, never the exit status alone (corrected at validate, 2026-12-20, to match FR-11) | FR-11 |

### 7.3 `render-evidence.md` edits

| Edit | FR |
|---|---|
| Item 8 **Delivery QA**: `references/qa-gate.md` or its fallback. Pass: no *Fails when* cell holds, and the before and after hashes match | FR-5, FR-6 |
| Item 9 **Versions**: the traceability row; three values recorded. Rows stay in numeric order (7, 8, 9; criteria rows 10, 11, 12) | FR-3 |
| *Evidence files* item 1 also allows output written by redirecting standard output (the QA `--json` outputs) | FR-5 |
| Final look step 2: the reviewer also walks `references/review-checklist.md` and inspects the contact sheet | FR-7 |
| Final look step 4: the delivery-render re-run covers items 4–6 **and 8**. The delivery contact sheet stays `not verified` unless the reviewer looks at it | FR-5 |

### 7.4 New references

Each is written fresh in English from the criterion it serves (DD-18). Sizes are measured from the calibration draft.

| File | Sections and obligations | Bytes |
|---|---|---|
| `qa-gate.md` | **Use** line (evidence, never approval or a stand-in for the final look). **Before measuring**: (1) which tool, plus the recorded skip and "never install to fill the gap"; (2) install needs consent; the pinned-clone route, outside the repo; the `npx` installer is not offered (marked); (3) the read-only guard: `shasum -a 256` (macOS), `sha256sum` (Linux) or `Get-FileHash -Algorithm SHA256` (Windows), both hashes recorded in `execution.md`, a mismatch fails the gate; (4) paths: run from the repo root on the master's relative path, outputs to `<spec>/evidence/qa/`, JSON sanitized like any evidence file. **Measurements** table, keyed by acceptance criterion (rows 1–3, row 11, row 12, liveness, contact sheet; order synced at validate, 2026-12-20, so it does not follow the source table), with columns *With QA skill* (each command marked), *Fallback*, *Fails when* (the report quotes the measured value; warnings never fail the gate but each one is reported). The contact sheet stays `not verified` until a human or T6 reviewer looks at it. A failure on the delivery render after approval fails the delivery render, and the approval does not carry over. **Known tool facts**: written as consequences, in our own order, one marker per bullet | 5,034 |
| `review-checklist.md` | **Use** and **Report** lines (`<code> ✗ t=<seconds>: …`, `not verified`, profile-overridable defaults; the joins window and the key-stills set are defined once). Grouped **by inspection method**, with pass conditions, in an order of our own: **Waveform** WV1–WV5 (encoder lag first, then join clicks and ramps, beat sync, speech air, music under voice); **Key stills** ST1–ST7 (captions on top, safe zone, join continuity with overlays at rest, contrast, glyph size, effect edges, frame 0 as poster); **Timeline** TL1–TL5 (stable frame, eased motion, shot novelty, holds, first-cut timing); **Cue sheet and files** CS1–CS3 (licences plus the music-free export merged into one deliverables check; anchored, thinned cues; varied repeats); **Process** PR1–PR5 (session record; an independent fresh reviewer's go or no-go, impact-ordered problems with timestamp and proof, the top five; sound after picture lock, merged with the re-walk; 3 cycles, then only with the owner; plan agreed in everyday words). 25 items: a different count and order from the source's 26, and in no group are two consecutive items adjacent in the source (T8 own-words check; order synced at execute, 2026-12-20) | 4,550 |
| `delivery-profiles.md` | **Use** line. **Shape** table (field → row → checked by). **Example: vertical 9:16 social** and **Example: horizontal 16:9** (DD-8). **Pixel format from image sequences**, each claim marked; the remedy is a HyperFrames re-render, with no re-encode command (DD-13) | 2,447 |
| `session-memory.md` | **Use** line. **Rules**: (1) append only: a session adds `## Session <n> — <YYYY-MM-DD>` sections from its first decision, and later notes are further sections with the same `<n>`, never edits in place; (2) task entries are untouched, and readers looking for task entries skip `## Session` headings; (3) resuming starts from the highest `<n>` and reports its *Left open* lines first; (4) money as the provider bills it, against the approved cap, an estimate labelled as one. **Section skeleton**: Left open (outbound work, FR-9's deferred work), Spend, Decisions (each with its reason; `?` marks the non-obvious ones, the reasons log), Aim (strategy), Inherited | 1,480 |
| `reference-teardown.md` | **Use** line ("read this file directly; it has no gate"; learn how the reference is built and paced; nothing from it enters the project). **Rules**: (1) where it is stored, link and timestamps only, no still, clip, audio or transcript committed, sanitize rule; (2) top-down: the card stands alone, and the shot log only backs up its claims; (3) `~` prefixes a deduced value; (4) no teardown tool, rea-video or any other, without consent. **Template**: Card (with a one-line verdict) → Shot log (columns in our own order: `t`, Camera, Beat, Audio, On screen, Method, Risk, Graphics, Our version, where Method is a `~` guess (synced at execute, 2026-12-20)) → Arc → Craft notes → To make ours (needs plus open questions) | 1,536 |

### 7.5 Command pointers (owner, J-2)

| File | Placement | Line (substance) | FR |
|---|---|---|---|
| `.claude/commands/akili-propose.md` | A new paragraph after the Deliverable Outline template block (`### Deliverable Outline`) | When a reference video informs a `Deliverable: video` proposal, it may first be studied with `video-production`'s `references/reference-teardown.md`. Read that file directly: it triggers no availability gate. The teardown is study input cited by link, never imported material | FR-10 |
| `.claude/commands/akili-resume.md` | A new bullet in Step 1, after the `REVIEW_SKIPPED` bullet | **Video session:** read the `Deliverable` row of `requirements.md` Document Control. When it is `video`, *Last Action* still reports the most recent task entry and skips `## Session` sections; also read the sections of the highest session number (format in `video-production`'s `references/session-memory.md`) and report their *Left open* lines beside it | FR-9 |
| `docs/commands/akili-propose.md`, `docs/commands/akili-resume.md` | Beside each doc's matching passage | One-line mirror of each pointer | FR-14 |

### 7.6 Docs and changelog

| File | Edit | Must keep |
|---|---|---|
| `docs/skills/video-production.md` | New sections: Delivery QA, Review checklist, Profiles, Session memory, Teardown, Engine. The `:47` figure is updated to both figures with the marker. `## Source` (`:58-62`) lists all 8 files | The sentence pinned by `test/modern-web-guidance.test.js:857` |
| `docs/skills/README.md:60` | The credit cell adds the three criteria sources; the summary cell names the QA gate and references | — |
| `docs/overview.md:111` | The summary cell names the delivery QA layer | — |
| `CHANGELOG.md` > `Unreleased` | One note (minor). It cites no spec path (KZ-changes--archify-diagrams-1), and each claim is quote-checked against the shipped text (KZ-002) | Released sections untouched (`:442`, `:449`) |

### 7.7 Requirement clause map (J-9)

| FR clause | Realized at |
|---|---|
| FR-1: local route, no `-g`, 0.10.52 marked as an example; optional skills; the gate does not depend on them; reverse is outward | §7.1 Step 0 rows; consent line |
| FR-2: global evidence; first-render figure as reported, with all other clauses kept | §7.1; DD-7 |
| FR-3: three values, each from a command | §7.1 Traceability; render-evidence item 9 |
| FR-4: each phrase on the consent line; no earlier consent carries over; voice; no vendor name off the allowed lines | §7.1 items 2 and 4; DD-3 |
| FR-5: off-profile → FAIL quoting values; hashes recorded and equal; evidence, not approval; gotchas marked, tool safe zone ≠ project's | `qa-gate.md` *Before measuring* 3, *Measurements*, *Known tool facts*; render-evidence item 8 |
| FR-6: fallback rows 1–3 and 12; skip recorded; no install; row 11 by stills | `qa-gate.md` *Before measuring* 1 and the Fallback column |
| FR-7: report format; `not verified`; window ±1.5 s on the render; 3 rounds, no fourth without the owner; reviewer outputs; licences | `review-checklist.md` Use and Report lines, the joins definition, PR4 (cycle cap), PR2 (reviewer outputs), CS1 |
| FR-8: shape; 2 examples; no brand value; project names its profile; pixel-format note | `delivery-profiles.md`; DD-8 |
| FR-9: written at the first decision, append-only; never reorder; resume reads the latest session; spend; resume pointer, with *Last Action* on task entries | `session-memory.md` Rules 1–4; §7.5 |
| FR-10: card first, every listed part, inference marker, study only, no import, no tool install, propose pointer | `reference-teardown.md` Rules 1–4 and Template; §7.5 |
| FR-11: row 1, rows 11 and 12, defect row, evidence items, `check` ok-with-warnings | §7.2, §7.3 |
| FR-12: credits and licences; HyperFrames credit kept | §7.1 frontmatter and Attribution |
| FR-13: at most one line names the excluded tools, as excluded | §7.1 Engine line; DD-13 |
| FR-14: guards, file count, doc page, catalog rows, command-doc mirrors, CHANGELOG, quote-check | DD-3, DD-14, §7.5, §7.6 |

## 8. Frontend / UX Component Architecture

n/a. No UI surface.

## 9. Shared Contracts or Package Extensions

| Contract | Change |
|---|---|
| Packaged skill file set | +5 files; `SKILL_FILE_EXPECTED` +5; the count comments at `test/install-cursor.test.js:234,359` and the message at `:265` are updated |
| Guarded strings in `test/video-production.test.js` | Allowed subcommands, SKIP list, outward phrases, vendor-name scope, caps, first-render figure |
| Command prose | One pointer line each in `akili-propose.md` and `akili-resume.md` |
| Release | Minor (new skill behavior). The release itself is out of scope |

## 10. Design Decisions

**DD-1. One reference per concern, loaded by phase.**
- Five files keep progressive disclosure, which governance item 4 prefers. Merging them was rejected: test, validate, propose and resume load different subsets.
- FR-1–FR-14.

**DD-2. Pointers where the skill is not loaded (owner, J-2).**
- `/akili-test` and `/akili-validate` load `render-evidence.md` (P-6, P-7), so its pointers reach the QA gate and the checklist with no command edit.
- `/akili-execute` reaches `SKILL.md` through task skill lists (P-8), and from it the References table.
- `/akili-propose` and `/akili-resume` never load the skill (P-18, P-19), so each gets one pointer line (§7.5).
- `/akili-execute`'s bounded read of `execution.md` (P-20) is unchanged: its session read comes from `session-memory.md` Rule 3, which reaches it through `SKILL.md`.
- FR-9, FR-10.

**DD-3. Guard extensions follow the amended FR-14 (owner, J-4).**
- **Allowed set.** `doctor`, `--version` and `telemetry disable`. The guard's capture treats `telemetry` like `skills`, as a two-word form (P-3), so `telemetry enable` stays disallowed. `init` is not added: no line instructs it, since privacy item 1 names it in backticks without `npx hyperframes`.
- **SKIP list.** `doctor` and `--version` carry `HYPERFRAMES_SKIP_SKILLS=1`. The pinned list in the *FR-2 Skill refresh* test grows to seven, and its capture pattern (`` `([a-z ]+)` `` at `test/video-production.test.js:410`) widens to `` `([a-z -]+)` `` so it can capture `--version` (P-15).
- **Outward phrases.** `auth login`, `media-use generate`, `usage events`, `reverse workflow`, `hosted transcription`. The test asserts that each one is on the consent line and nowhere else. The phrases are exact so ordinary prose doesn't trip them: the skill name `reverse-any-video` on the core-set row passes, because the phrase is `reverse workflow` (KZ-004: each terminal branch named).
- **Vendor-name guard** extends from `SKILL.md` to every skill file. The new references carry no vendor name (draft grep: 0 hits).
- FR-4, FR-14.

**DD-4. The `UNVERIFIED` marker on every line that states a tool fact (J-7).**
- The marker is 51 characters (`printf … | wc -m` → 51).
- It sits on every figure line, every *With QA skill* command cell, every *Known tool facts* bullet, the pixel-format note, the `doctor` and `--version` command rows, the Traceability row, and the `telemetry disable` sentence.
- Marking every row costs about 0.7 KB and fits the cap (§12).
- The test asserts the marker on every line that holds a listed figure, a `<clone>/scripts/` command, a *Known tool facts* bullet, or an `npx hyperframes doctor`, `--version` or `telemetry` command.
- FR-1, FR-2, FR-5, FR-7, FR-8, NFR-3.

**DD-5. Version capture by command.**
- HyperFrames: `npx hyperframes --version`. FFmpeg: `ffmpeg -version`. QA skill: its reported version plus its clone commit.
- A `package.json` pin is a reported pin and never replaces the command.
- FR-3.

**DD-6. The consent line stays one line, and the new rule is item 4.**
- *FR-5* and *NFR-2 / DD-8* find the consent rule by its `**Consent rule.**` marker (P-2), so the new actions extend item 2 in place.
- Item 3 is pinned as the sanitize rule (P-5), so the voice and spend rule is item 4, appended. Item 4 carries no outward phrase.
- FR-4.

**DD-7. First-render figure: observed and reported, both kept (J-12).**
- The row keeps every clause the *FR-4 (A3, first render)* test pins (P-4) and replaces only `~200 MB`, with both figures and the marker.
- The test's pattern moves to the new text.
- `docs/skills/video-production.md:47` is updated in the docs task. The released `CHANGELOG.md:442` and `releases/v2.34.0.md:19` stay (P-13).
- The one-question reversion review confirmed that nothing else depends on the number (DD-15).
- FR-2.

**DD-8. Profile examples use standard platform values; brand data stays out (owner ruling, 2026-12-20).**
- **9:16:** MP4, H.264, AAC 48 kHz stereo, `yuv420p`, BT.709 tagged on range, matrix, primaries and transfer; 1080×1920; 30 fps constant; −14 LUFS ± 1; true peak ≤ −1 dBTP. Safe zone: "replace with the target platform's current guidance", with the example 10 % top, 15 % bottom and 5 % each side. Cover example: a centred 4:5 crop (1080×1350).
- **16:9:** the same codecs and loudness; 1920×1080; 30 fps constant, or 25 or 24 as the project states; a title-safe example of 5 % on every edge.
- **Rejected by test (J-10):** any 6-digit hex colour in the skill folder; `120 px`, `250 px` and `384 px` (with or without a space); `1440`; `3:4`. The source's brand hexes (`#1c3b5a`, `#db7624`, `#e37a25`, `#faf9f6`) are listed here only for the test author, and the hex pattern catches them. `20 %` is not banned (it is too common), and the examples simply avoid it.
- The extra standard values (± 1 LU, −1 dBTP, AAC 48 kHz stereo, constant frame rate) are generic platform norms, not brand data. They are recorded for owner visibility at this gate.
- FR-8, NFR-2.

**DD-9. Session sections are append-only and sit between task entries (J-5, A-19, round 2).**
- A session appends `## Session <n> — <YYYY-MM-DD>` sections from its first decision. Later notes from the same session are further sections with the same `<n>`. Nothing is edited in place, so `execution.md` stays the append-only history `/akili-execute` relies on (P-20), and an interrupted session still leaves its trail.
- Task entries are never moved or rewritten.
- Positional readers: `/akili-resume`'s *Last Action* and trail (P-9) read "the most recent entry". The resume pointer (§7.5) says *Last Action* reports the most recent **task** entry and skips `## Session` sections. `session-memory.md` Rule 2 states the same for any reader looking for task entries.
- Heading-keyed readers (P-21) collide with none.
- FR-9.

**DD-10. Teardowns are spec research files with no media.**
- Stored at `<spec>/teardowns/<name>.md`, cited by link and timestamps only. No frame, clip, audio or transcript of the reference is committed. The sanitize rule applies.
- No teardown tool is installed without consent.
- FR-10.

**DD-11. QA outputs follow the existing evidence rules (J-11).**
- Run from the repository root on relative paths.
- `check.json` and `loudness.json` come from the tool's `--json` stdout redirected into `<spec>/evidence/qa/` (marked).
- JSON outputs are sanitized like any evidence file: any absolute path is replaced with its placeholder before `git add`, per *Evidence files* item 4.
- FR-5, FR-11.

**DD-12. Attribution.**
- `inspired-by` stays one quoted line (the reader is single-line, P-10) and keeps its existing credit, then adds the three sources with their licences.
- The Attribution body is rewritten per FR-12.
- FR-12.

**DD-13. Engine line, and the pixel-format remedy (A-10, round 2).**
- One intro line names HyperFrames as the only engine and the three tools as excluded.
- The pixel-format note diagnoses a master that arrives from outside the HyperFrames pipeline. It names the correct target in words: limited range, with the BT.709 matrix, primaries and transfer tagged. The only remedy is a re-render through HyperFrames, then a QA re-run. **No re-encode command ships**, which keeps "never composes or renders a deliverable" true. The source's conversion string is not reproduced.
- The test: across all skill files, at most one line matches `remotion`, `openmontage` or `lemo-opuscar` (case-insensitive), and that line contains "excluded". There are 0 hits today (P-11).
- FR-8, FR-13.

**DD-14. Tests extend `test/video-production.test.js` (and two others).**
- Cap assertions (P-1) become exactly 8 files and ≤ 40,000 bytes.
- New tests, one assertion per scenario clause (52 `THEN` / `BUT` / `AND IT MUST` clauses, plus one plain `AND`, which makes 53 assertions. T1 owns 6 of them and T11 owns 1, so T2 writes the other 46 plus 6 design guards: 52 new tests (amended at execute, 2026-12-20); KZ-changes--gate-falsifiability-2): DD-3 guard changes, DD-4 marker placement, DD-8 brand rejects, DD-13 engine guard, DD-6 item-4 placement, the §7.5 pointer lines, and the §7.7 clause sites.
- `test/install-cursor.test.js`: +5, with the comments and message updated (P-12).
- `test/modern-web-guidance.test.js:857` must stay green; it is not edited.
- Helpers never read `docs/specs/` (NFR-8; self-check at `:530`).
- FR-14.

**DD-15. Reversion challenge (Step 2.3): run with one reviewer (J-12).**
- A separate read-only reviewer answered one question per edit: "what does removing this break?"
- **(a) The cap rises.** It breaks the two cap tests and the `install-cursor` count, both in scope (DD-14). The protection lost is limited by the exact 8-file pin and the remaining byte headroom (§12).
- **(b) The figure is replaced.** It breaks the `:220` test pattern and `docs/skills/video-production.md:47`, both in scope (DD-7). Released history stays. No other reader depends on the number.
- Mitigations cover every named breakage. The reviewer's answers are recorded in `judgment.md` § *Reversion challenge record*.

**DD-16. Words that are banned in every new file (A-18).**
- The existing outward words (`feedback`, `publish`, `cloud`, `lambda`, `cloudrun`, `--file-issue`), the five new phrases, the vendor name, and the excluded tool names (except on the engine line) are written in no new file, nor anywhere else in the skill off the consent and engine lines.
- Draft grep, as run after round 2: 0 hits. One round-2 hit, an Attribution "publish", was caught and reworded.
- FR-4, FR-13.

**DD-17. QA timing and failure routes (A-15).**
- At `/akili-test` the contact sheet is produced and stays `not verified` until the final look inspects it.
- A QA failure on the delivery render after the final-look approval fails the delivery render. `/akili-validate` reports FAIL with the measured values, and the approval does not carry over to a re-render.
- FR-5.

**DD-18. Own words: how they are produced and checked (J-1, round 2).**
- Text is written from each criterion as `requirements.md` states it, never from the source's Spanish suggested text.
- **Checklist.** It is regrouped by **inspection method** (waveform, key stills, timeline, cue sheet and files, process). Inside each group, items are ordered by our own logic: what to settle first, and what fails most visibly. They are merged where our logic joins them: licences with the music-free export, and sound-after-lock with the re-walk, moved to process. The result is 25 items, in an order that is not monotone against the source, each written as a pass condition with new codes (WV, ST, TL, CS, PR) and reworded from its criterion.
- **Session skeleton**: a different field set and order (Left open, Spend, Decisions with `?` for the questionable ones, Aim, Inherited).
- **Teardown template**: Card with verdict, then Shot log, Arc, Craft notes, To make ours. The shot-log columns are in our own order (FR-10 leaves both the part order and the column order to the template), and Rule 2 is reworded.
- **Attribution**: our own sentence order.
- **Known tool facts**: written as consequences, in our own order.
- **Pixel-format conversion string**: not reproduced.
- Numbers, criteria and facts are kept. Phrasing and structure are ours.
- Round 1 claimed "own splits" that did not exist. That claim was refuted by both round-2 judges, and this revision replaces it.
- After the escalation (owner, 2026-12-20) these residual fixes are **fixed, not re-judged**. So every execute task that writes a new reference, or the Attribution, carries a **mandatory own-words Done criterion**: a side-by-side read against the source's §1–§3 and the guide's teardown template, with the result quoted in `execution.md`. The task's Reviewer audits it. A sentence-level or list-order match fails the task.
- NFR-1.

## 11. Premise Ledger

**Count:** 23 verified, 9 `UNVERIFIED` (High 2, Low 7).
**Blast-radius triggers:**
- `consumer` fires: file-set members, reworded first-render and attribution text, guarded strings, two command files.
- `live-path` fires: the user actions *run* `/akili-test`, `/akili-validate`, `/akili-propose`, `/akili-resume`, `/akili-execute`.
- `shared-state` fires: a new heading type in `execution.md`, which five commands read.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | Two tests pin the skill at 3 files, and one pins ≤ 20,000 bytes | consumer | `test/video-production.test.js:145-150`; `:530-531` | a1cddc3 | A missed cap test fails at execute (Low; DD-14) | — |
| P-2 | The outward guard scans every skill file and allows outward words only on the `**Consent rule.**` line | consumer | `test/video-production.test.js:152-175` (`listFiles`, `outward` at `:154`, `misplaced`) | a1cddc3 | DD-6 changes (Low) | — |
| P-3 | The subcommand capture is one word after `npx hyperframes`, with `skills` as a two-word special case | consumer | `test/video-production.test.js:160-161` | a1cddc3 | The DD-3 telemetry handling changes (Low) | — |
| P-4 | The first-render test pins `headless browser (~200 MB) into ~/.cache/hyperframes` | consumer | `test/video-production.test.js:220` | a1cddc3 | The DD-7 test edit changes (Low) | — |
| P-5 | Privacy item 3 is pinned as sanitize by number | consumer | `test/video-production.test.js:397` (`privacyRule(3)`); `numberedItem` at `:329`; `privacyRule` defined at `:337` | a1cddc3 | DD-6 placement changes (Low) | — |
| P-6 | `/akili-test` loads `render-evidence.md` for the video render suite | live-path | `/akili-test` → `requirements.md` `Deliverable: video` → render evidence suite → "load its `references/render-evidence.md`" (`.claude/commands/akili-test.md:116`) | a1cddc3 | DD-2 needs a test-command pointer (High) | — |
| P-7 | `/akili-validate`'s final look follows `render-evidence.md` | live-path | `/akili-validate` → `Deliverable: video` → load at `.claude/commands/akili-validate.md:69` → final look "as … `references/render-evidence.md` describes" (`:172`) | a1cddc3 | DD-2 needs a validate pointer (High) | — |
| P-8 | Every task of a video spec lists `video-production` | live-path | `.claude/commands/akili-specify.md:457` | a1cddc3 | Execute sessions miss `SKILL.md` (Low) | — |
| P-9 | `/akili-resume` reports the most recent `execution.md` entry and the last 3 entries | consumer | `.claude/commands/akili-resume.md:46`, `:126` | a1cddc3 | DD-9 wording changes (Low) | — |
| P-10 | The frontmatter reader is single-line, and the FR-8 test requires HyperFrames, HeyGen and Apache-2.0 in `inspired-by` | consumer | `test/video-production.test.js:49-68` (reader), `:111-121` (checks); `SKILL.md:7` | a1cddc3 | DD-12 format changes (Low) | — |
| P-11 | No skill file, doc page, test or bin file names the excluded tools | existence | `grep -rni -e remotion -e openmontage -e opuscar .claude docs/skills test bin` → 0 hits | a1cddc3 | DD-13 needs a carve-out (Low) | — |
| P-12 | `SKILL_FILE_EXPECTED` counts every packaged skill file; the comments at `:234`, `:359` restate 392/407 | consumer | `test/install-cursor.test.js:261-265`, `:234`, `:359` | a1cddc3 | The count task changes (Low) | — |
| P-13 | The old first-render figure is restated only in the skill, its test, the doc page and released history | consumer | `grep -rn "200 MB" --exclude-dir=node_modules --exclude-dir=archive .` → `SKILL.md:92`, `test/video-production.test.js:220`, `docs/skills/video-production.md:47`, `CHANGELOG.md:442`, `releases/v2.34.0.md:19`, plus this spec | a1cddc3 | A stale restatement survives (Low) | — |
| P-14a | HyperFrames 0.10.52 exists and is installed by `npm install hyperframes` as a local CLI | data-env | `UNVERIFIED — confirm at source before relying on it` | — | The route's example version is wrong (Low; marked) | Post-merge live check (Juan Carlos) |
| P-14b | `skills update` installs 6 core skills, with `reverse-any-video` and `style-sampling` among them | data-env | `UNVERIFIED — confirm at source before relying on it` | — | The optional-skill names are wrong (Low) | Post-merge live check (Juan Carlos) |
| P-14c | The first render downloads about 283 MB at 0.10.52 on Linux | data-env | `UNVERIFIED — confirm at source before relying on it`. Repo evidence of a different figure: about 204 MB on macOS arm64 (`archive/2026-10-18-changes--video-deliverable-track/t12-smoke-evidence.md:18`) | — | The figure is wrong (Low; both kept, marked) | Post-merge live check (Juan Carlos) |
| P-14d | `ffmpeg-skill` 4.40.43's `check.py`, `loudness.py` and `look.py` take the flags the design names, including `--json` and `--content` | data-env | `UNVERIFIED — confirm at source before relying on it` | — | A QA command is wrong (Low; marked, and the tool's docs own the flags) | Post-merge live check (Juan Carlos) |
| P-14e | The AAC encoder offset is about 1.28 frames at 30 fps and 48 kHz | data-env | `UNVERIFIED — confirm at source before relying on it` | — | WV1's default is wrong (Low; marked, measured per render) | Post-merge live check (Juan Carlos) |
| P-14f | A PNG-sequence encode defaults to `yuvj420p` with an untagged legacy matrix (the note's remedy is a HyperFrames re-render; no conversion ships) | data-env | `UNVERIFIED — confirm at source before relying on it` | — | The note misleads (Low; marked) | Post-merge live check (Juan Carlos) |
| P-14g | `npx hyperframes telemetry disable` writes the opt-out to the user's HyperFrames config | data-env | `UNVERIFIED — confirm at source before relying on it`. Partial repo evidence of a `telemetryEnabled` config write: `t12-smoke-evidence.md:23` | — | The sentence is wrong (Low; the variable stays the rule) | Post-merge live check (Juan Carlos) |
| P-15 | `HYPERFRAMES_SKIP_SKILLS=1` on `doctor` and `--version` is harmless: it neither silences them nor changes their output | data-env | `UNVERIFIED — confirm at source before relying on it` | — | `doctor` exits silently or prints nothing, and the route's check proves nothing (**High**: the local route's verification step) | The post-merge live check, first step (Juan Carlos). Until then the route row carries the marker |
| P-16 | The round-2 draft holds no close paraphrase of the source's Spanish suggested text (the round-1 fresh draft was refuted by both round-2 judges) | other | `UNVERIFIED — confirm at source before relying on it` | — | An NFR-1 breach (High: it would reopen J-1 at execute) | The own-words check as the first step of T4, T7 and T8 (`tasks.md`), audited by each task's Reviewer |
| P-17 | `/akili-specify` Video Mode loads `video-production` and its `acceptance-criteria.md` | live-path | `.claude/commands/akili-specify.md:66` (load) and `:70` (criteria) | a1cddc3 | The profile pointer is unreached (Low) | — |
| P-18 | `/akili-propose` never loads `video-production` | existence | `grep -n "video-production" .claude/commands/akili-propose.md` → 0 hits | a1cddc3 | The pointer is redundant (Low) | — |
| P-19 | `/akili-resume` never loads `video-production` or mentions video | existence | `grep -niE "video" .claude/commands/akili-resume.md` → 0 hits | a1cddc3 | The pointer is redundant (Low) | — |
| P-20 | `/akili-execute` reads `execution.md` bounded to Document Control, `[~]` entries and the latest task entry | live-path | `.claude/commands/akili-execute.md:107` | a1cddc3 | DD-2's execute reach changes (Low) | — |
| P-21 | The readers of `execution.md` key on their own headings and content, except the positional `/akili-resume` readers, which the pointer handles (DD-9) | shared-state | Siblings: `akili-execute.md:107` (Document Control, `[~]`, latest task entry; "append-only history"), `:310` (writes task entries); `akili-resume.md:46` (most recent entry), `:48-49` (`## REVIEW_WAIVED`/`## REVIEW_SKIPPED` blocks), `:126` (last 3 entries); `akili-archive.md:77` (read), `:119` (files-changed summary), `:134` (`## Constitution Impact` blocks); `akili-validate.md:73`, `:178` (`## Constitution Impact`); `akili-test.md:71` (task entries citing red→green tests); `.claude/skills/akili-panel/hooks/flow.mjs:18` (file name only, phase detection) | a1cddc3 | A reader misparses a session section (Low) | — |
| P-22 | `docs/skills/video-production.md` lists the reference files and holds a sentence pinned by another test | consumer | `docs/skills/video-production.md:58-62` (`## Source`); `test/modern-web-guidance.test.js:857` pins its Modern Web Guidance sentence | a1cddc3 | The docs task breaks a test (Low) | — |
| P-23 | Two catalog rows restate the skill's summary and credit | consumer | `docs/skills/README.md:60`; `docs/overview.md:111` | a1cddc3 | A stale credit survives (Low) | — |
| P-24 | The panel catalog names the skill only, with its binding | consumer | `.claude/skills/akili-panel/hooks/flow.mjs:807` (`{ name: 'video-production', binding: 'conditional' }`); `test/fixtures/doctor-codex-baseline.txt:67` (`OK video-production`) | a1cddc3 | Neither is unaffected (Low) | — |
| P-25 | Several tests read `akili-propose.md` and can pin its text | consumer | `grep -ln "akili-propose" test/*.js` → 16 files, among them `command-contracts.test.js` (`CMD("propose")` reader at `:101`), `design-eval-contract.test.js`, `design-skill-routing.test.js`, `modern-web-guidance.test.js`, `akili-review-contract-coverage.test.js` and `video-production.test.js` | a1cddc3 | The pointer line breaks a pin (Low; the new paragraph is added, no line is edited) | The pointer task runs these suites |
| P-26 | Tests read `akili-resume.md`, and none pins the Step 1 bullet list | consumer | `grep -ln "akili-resume" test/*.js` → `akili-review-contract-coverage.test.js:338` (path list), `docs-overview-contract.test.js:218` (README command row), `akili-panel-flow*.test.js` (command name as data) | a1cddc3 | The pointer bullet breaks a pin (Low) | The pointer task runs these suites |

**Consumer search as run** (whole repository; member names, counts and removed phrases):
- `grep -rln "video-production" .claude bin scripts test docs/*.md docs/skills docs/commands README.md` → commands (`akili-specify`, `akili-test`, `akili-validate`, `akili-marketing`, `akili-constitution`), `.claude/templates/leader.md`, `flow.mjs`, `test/video-production.test.js`, `test/command-contracts.test.js`, `test/modern-web-guidance.test.js`, `test/akili-panel-flow.test.js`, `test/akili-marketing-command.test.js`, the doctor fixture, and docs. Each one that restates changed content has its row above.
- `grep -rnE "render-evidence|acceptance-criteria\.md" --exclude-dir=archive --exclude-dir=node_modules .` → the doc page `:61-62` (P-22), the released `CHANGELOG.md:449` and `releases/v2.34.0.md:26` (released, kept), and the test and command load lines (P-6, P-7, P-17).
- Removed phrases: `~200 MB` (P-13); the attribution sentence "no HyperFrames text is included" (`docs/skills/video-production.md:7` restates it, and the docs task updates it).

## 12. Budget (Step 2.4)

| Measure | Value |
|---|---|
| Measured full draft | 8 files, **36,694 B** (`wc -c`, scratchpad `draft/skill/`, after the escalation fixes): `SKILL.md` + 2 edited references 22,005 B; new references 14,689 B (qa-gate 4,682 · review-checklist 4,681 · delivery-profiles 2,342 · reference-teardown 1,504 · session-memory 1,480). With CRLF (405 lines): 37,099 B |
| Cap | 40,000 B: holds with about 7 % headroom (CRLF counted). No content is cut. The draft has every per-row marker (DD-4) |
| Expected tasks | 11 (re-sized at Phase 3 from 9: the split-per-file rule split the pointers and the two edited references, and the tests were moved first) |
| Expected LOC | ~300 skill lines + ~45 doc and command lines + tests: 52 new tests × ~8 lines + ~60 lines of guard and cap edits ≈ 485. **Total ≈ 830**. Re-baselined at execute to **≈ 1,000** after the tripwire fired at T4 (tests ran ~13 lines each); approved by Juan Carlos, 2026-12-20 |
| Expected review rounds | 2 per task for rules text: **22** |
| Depth check | Standard matches. The work exceeds 400 LOC, so the PR split is proposed at Phase 3 |
| Video multiplier | n/a: `Deliverable: software` |

## 13. Rollback

Text only: reverting the commits restores the 3-file skill and the two commands. Nothing persists in user projects beyond the files they chose to write.
