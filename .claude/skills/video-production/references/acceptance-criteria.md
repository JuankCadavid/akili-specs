# Video Acceptance Criteria

Load in `/akili-specify` Video Mode. Every row becomes a requirement with a **measurable value** or an explicit `n/a — <reason>`. Rows 1–3, 8, 11 and 12 may come from a delivery profile the project adopts by name or states (`references/delivery-profiles.md`).

## Criteria template

| # | Criterion | Value to state | Checked by |
|---|---|---|---|
| 1 | Container and codec | e.g. container, video codec, audio codec, pixel format, colour tags (range, matrix, primaries, transfer) | `ffprobe` streams; `references/qa-gate.md` |
| 2 | Resolution and aspect | width x height, aspect ratio | `ffprobe` stream |
| 3 | Frame rate | fps, or `n/a — <reason>` | `ffprobe` stream |
| 4 | Target duration and tolerance | seconds plus a tolerance in seconds | `ffprobe` `format.duration` |
| 5 | Message | one sentence naming audience and the message they should take away | Final look |
| 6 | Beat list | each beat: start time, on-screen content, intent | Snapshots + final look |
| 7 | Captions | yes/no; language | Snapshots + final look |
| 8 | Audio | voice-over, music, or none; level expectations if any; a film over about 15 s states its music bed, or `n/a — <reason>` | `ffprobe` streams + final look |
| 9 | Brand source | where colors, fonts, logo come from; names the font files and their local paths | Final look |
| 10 | Delivery quality | the quality setting for the delivery render, or `Delivery: deferred` | Delivery render command |
| 11 | Safe zone | margins from the profile | Stills + final look; `check` safe-zone warnings recorded against this row |
| 12 | Loudness target | integrated LUFS ± tolerance, true-peak ceiling | `references/qa-gate.md`, or its fallback |

The beat list from row 6 is the storyboard: it lives in `design.md` and its approval is the storyboard approval.

## Defect class to gate

| Defect class | Gate |
|---|---|
| Composition does not pass static or runtime audit | `check` exit status |
| Duration differs from target or from the composition | Duration comparison in `references/render-evidence.md` |
| Wrong resolution, fps, codec, or missing stream | `ffprobe` metadata vs rows 1-3, 8 |
| Output file missing or empty | Non-empty file test |
| A beat shows the wrong content, or text/layout is broken in pixels | Snapshots at beat times, then final look |
| Captions missing, wrong language, unreadable | Snapshots + final look |
| Motion: a transition missing or wrong (entry, exit, fade) | Stills just before and just after each transition boundary, then final look. `check --at-transitions` samples overlap and layout at tween boundaries, not motion (an AKILI gate rule, not a tool fact) |
| Pixel format, colour tags, loudness, variable frame rate, or safe zone off-profile | `references/qa-gate.md` (or its fallback) plus `check`. `check` can exit 0 with a safe-zone warning, and can also exit 0 while it reports a contrast error (`UNVERIFIED — confirm at source before relying on it`): record both, never the exit status alone |
| Plausible but wrong overall | Final look only; nothing automated replaces it |

## Bug on a video

When `Type: Bug` and `Deliverable: video`, the regression test is a frame or metadata check **at the failing timestamp** (a snapshot at that time, or an `ffprobe` field), red before the fix and green after. A unit test of composition source alone does not qualify.
