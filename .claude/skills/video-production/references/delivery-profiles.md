# Delivery Profiles

**Use:** read it from `/akili-specify` Video Mode, through `references/acceptance-criteria.md`. A profile is the set of delivery values a project fixes once and reuses for every video. The project names the profile it adopts in `requirements.md`, or states its own. The two examples are generic starting points to replace, never defaults and never brand values.

## Shape

| Field | Feeds | Checked by |
|---|---|---|
| Width × height and aspect | Row 2 | Stream summary (`references/qa-gate.md`) |
| Frame rate, constant | Row 3 | Stream summary |
| Container, video codec, audio codec and sample rate | Row 1 | Stream summary |
| Pixel format and colour tags: range, matrix, primaries, transfer | Row 1 | Stream summary |
| Loudness band: integrated LUFS ± tolerance, true-peak ceiling | Rows 8, 12 | Loudness measurement |
| Safe-zone margins | Row 11 | Stills plus the final look |
| End card | Final look | Project rule |
| Cover: the crop a feed grid applies | Final look | A simulated crop of the cover frame |

## Example: vertical 9:16 social

1080×1920 · 30 fps constant · MP4 · H.264 · AAC 48 kHz stereo · `yuv420p` with range, matrix, primaries and transfer tagged BT.709 · −14 LUFS ± 1, true peak ≤ −1 dBTP · safe zone: replace with the target platform's current guidance (for instance 10 % top, 15 % bottom and 5 % each side) · cover: simulate the grid's crop of the cover frame (for instance a centred 4:5 crop, 1080×1350) · end card: per project.

## Example: horizontal 16:9

1920×1080 · 30 fps constant (or the 25 or 24 the project states) · MP4 · H.264 · AAC 48 kHz stereo · `yuv420p`, BT.709 tagged · −14 LUFS ± 1, true peak ≤ −1 dBTP · title-safe margin: for instance 5 % on every edge · end card: per project.

## Pixel format from image sequences

A master that FFmpeg encodes from a sequence of PNG frames was reported to come out full range (`yuvj420p`), with an older colour matrix and no primaries or transfer tag, so row 1 fails on the stream summary (`UNVERIFIED — confirm at source before relying on it`). HyperFrames renders were reported to come out right, at `yuv420p` with BT.709 tags (`UNVERIFIED — confirm at source before relying on it`). The correct target is limited range, with matrix, primaries and transfer all tagged BT.709. The remedy is a HyperFrames re-render of the master, never a patch from a second encoder; then run the QA gate again.
