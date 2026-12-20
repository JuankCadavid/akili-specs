# Review Checklist

**Use:** the final look in `/akili-validate`, and any execute task that ships a cut. Every check reads the **render**, never the clips it was cut from.

**Report:** a failed check is one line, `<code> ✗ t=<seconds>: <what is wrong>`. A check nobody could back with a frame, a waveform or a number is reported `not verified`; it never counts as passed. Thresholds are defaults; a project's delivery profile (`references/delivery-profiles.md`) may replace them.

Checks are grouped by **how you inspect them**. Joins means a window from 1.5 s before to 1.5 s after each cut. Key stills means the first and last 2 s, two or three frames in between, and one frame per shot change.

## By listening and reading the waveform

| Code | Passes when | Default |
|---|---|---|
| WV1 | The audio encoder's fixed lag was measured on this very render and taken out as a single shift of the whole track, before any other sync judgment | about 1.28 frames at 30 fps with 48 kHz AAC: `UNVERIFIED — confirm at source before relying on it` |
| WV2 | Zoom in on each join: no spike or click shows, and any edge where audio was trimmed ramps instead of starting abruptly | ramp ≈ 30 ms |
| WV3 | On music with a pulse, every cut sits on a beat as heard in the render's own mix; impacts that fill the whole screen are rationed | ≤ 3 frames off, ≤ 3 impacts |
| WV4 | A voice is only ever cut in silence, with air left on both sides, and the pauses a speech synthesizer produced are kept as generated | 30–200 ms of air |
| WV5 | Where voice and music overlap, the voice clearly leads, and the music has gone quiet by the last shot | music 12–15 dB lower |

## By looking at key stills

| Code | Passes when | Default |
|---|---|---|
| ST1 | Captions are never hidden: whatever is composited later sits beneath them | — |
| ST2 | Everything a viewer must read or see stays inside the profile's safe-zone margins | profile row 11 |
| ST3 | Across each join the image is continuous, and an overlay is caught at rest in its final place, never half-way through its entrance | — |
| ST4 | Each piece of text clears its contrast ratio against the pixels behind it | 3:1 large, 4.5:1 small |
| ST5 | Measured as glyph height on a 1080 px short side, no title falls below its minimum and no body text below its own | 56 px titles, 32 px body |
| ST6 | On a card with rounded corners, any glow or shadow follows the curve; a square halo fails | — |
| ST7 | Frame 0 is the poster: if it shows only background it fails; the title or the hero image is already there | — |

## By scrubbing the timeline

| Code | Passes when | Default |
|---|---|---|
| TL1 | The frame is stable; any camera motion was asked for in the brief | — |
| TL2 | Motion ramps in and out; a lead element gliding at constant speed fails | — |
| TL3 | Stepping shot by shot, each one changes what the viewer knows, and no animation is reused as the centrepiece a second time | — |
| TL4 | Holds are long enough to read: after a key reveal, on the closing logo, and after a group arrives together before anything else moves | ≥ 1 s, ≥ 1 s, 0.5 s |
| TL5 | In a first cut, timing errs long rather than tight, and the opening gets time before its first change | opening ≥ 3 s |

## By reading the cue sheet and the files

| Code | Passes when | Default |
|---|---|---|
| CS1 | Deliverables are clean: every library sound is CC0 or credited CC BY and logged with link, author and licence; non-commercial or unclear licences are rejected; a piece with music also ships a music-free export cut from the same timeline | — |
| CS2 | The cue sheet was written before mixing, and each row names a frame, a gain and the visible event it accents; a cue with no visible event is removed, and a crowded sheet is thinned | — |
| CS3 | A recurring effect never repeats identically to the ear: it rotates between two takes and its gain is nudged each time | — |

## Process

| Code | Rule |
|---|---|
| PR1 | The session is recorded per `references/session-memory.md` |
| PR2 | Before anything is shipped outward, someone other than the author, starting fresh, reports back: go or no-go first, then problems ordered by impact, each with its timestamp and proof, led by the five worth fixing first |
| PR3 | Sound is worked only after picture lock; when any timing later moves, the whole cue sheet is checked again |
| PR4 | Self-review is capped at three cycles of fix, render and re-check; the author then stops and lists what is open, and only the owner can allow another cycle |
| PR5 | Production starts only after the owner has agreed to the plan, explained in everyday words |
