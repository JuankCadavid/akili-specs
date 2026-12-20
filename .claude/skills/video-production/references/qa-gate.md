# Delivery QA Gate

**Use:** run it from `/akili-test` on the draft render and from `/akili-validate` on the delivery render, through `references/render-evidence.md` item 8. It is evidence, never approval: it measures the master and approves nothing, and a clean result never stands in for the final look.

## Before measuring

1. **Pick the tool.** When an FFmpeg-based QA skill is installed (today `ffmpeg-skill`, MIT), take the *With QA skill* column. When it is not, take the *Fallback* column, and record in `execution.md` that the QA skill was skipped, and why. Never install it to fill the gap.
2. **Consent first.** Installing the QA skill needs the user's consent. The route is a shallow clone pinned to one commit, kept outside the repository. Its `npx` installer is not offered, because it writes into the agent's global skill folder (`UNVERIFIED — confirm at source before relying on it`).
3. **Leave the master alone.** Hash the master before the first check and again after the last, with `shasum -a 256 <master>` (macOS), `sha256sum <master>` (Linux) or `Get-FileHash -Algorithm SHA256 <master>` (Windows), and record both hashes in `execution.md`. Different hashes fail the gate itself.
4. **Paths.** Run from the repository root, using the master's relative path. Write outputs to `<spec>/evidence/qa/`, and sanitize any JSON like every other evidence file (`references/render-evidence.md` *Evidence files* item 4).

## Measurements

One row per acceptance criterion. Every *With QA skill* command below comes from a run against ffmpeg-skill 4.40.43 and is `UNVERIFIED — confirm at source before relying on it`; the installed tool's own documentation owns its flags.

| Criterion | With QA skill | Fallback | Fails when |
|---|---|---|---|
| Rows 1–3: codecs, pixel format, colour tags, size, constant fps | `python3 <clone>/scripts/check.py <master> --platform <named preset> --aspect <ratio> --lufs <target> --json > <spec>/evidence/qa/check.json` (`UNVERIFIED — confirm at source before relying on it`) | `ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,color_range,color_space,color_primaries,color_transfer -of default=nw=1 <master>` | A value differs from the profile, or the platform check reports FAIL. The report quotes the measured value. Warnings never fail the gate, but every one is reported |
| Row 11: safe zone | n/a: the tool's overlay is not the project's | Stills plus the final look | Content crosses the profile's margins |
| Row 12: loudness | `python3 <clone>/scripts/loudness.py <master> --measure-only --json > <spec>/evidence/qa/loudness.json` (`UNVERIFIED — confirm at source before relying on it`) | `ffmpeg -hide_banner -i <master> -af ebur128=peak=true -f null -`, reading integrated loudness and true peak from the summary | Integrated loudness or true peak falls outside the profile's band; quote both measured values |
| Liveness | `check.py … --content` (`UNVERIFIED — confirm at source before relying on it`) | Stills at the beat times (item 2) | The first frame is a flat field, or the master holds a one-frame flash, a frozen stretch, a silent stretch or a black stretch |
| Contact sheet | `python3 <clone>/scripts/look.py <master> --tiles 3x2 -o <spec>/evidence/qa/sheet.png` (`UNVERIFIED — confirm at source before relying on it`) | `ffmpeg -i <master> -vf "fps=1/<step>,scale=360:-1,tile=3x2" -frames:v 1 <spec>/evidence/qa/sheet.png` | Anything is cut off. The sheet is made at `/akili-test` and again on the delivery render, and stays `not verified` until a human or the T6 reviewer looks at it; for the draft sheet, the final look is that look |

When the gate finds a failing row, the task reports FAIL and quotes the measured value, never only a status. A failure on the delivery render, after the final-look approval, fails that render: `/akili-validate` reports FAIL with the measured values, and the approval does not carry over to a re-render.

## Known tool facts

Each is a consequence for how to run the gate, not a promise about the tool.

- Draw the profile's own safe zone: the tool's safe-zone overlay carries its own margins and is never the project's. `UNVERIFIED — confirm at source before relying on it`
- Pick a named platform preset, because the generic `custom` preset leaves a wrong pixel format unreported. `UNVERIFIED — confirm at source before relying on it`
- Crop a still with `ffmpeg` itself: the tool's crop script takes video, and fed a still it writes a video stream under the image's file name. `UNVERIFIED — confirm at source before relying on it`
- Log the version of the tool that measured loudness: figures move between FFmpeg builds, and HyperFrames warns that its own figure is comparable on one build only. `UNVERIFIED — confirm at source before relying on it`
- Copy any advisory the tool's environment check raises about an older FFmpeg build into `execution.md`, even when it does not apply here. `UNVERIFIED — confirm at source before relying on it`
