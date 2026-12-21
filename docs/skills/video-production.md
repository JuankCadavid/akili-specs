# `video-production`

## Purpose

AKILI-authored **bridge** between AKILI-SPECS phases and the HyperFrames skills installed in the developer's environment. It decides where each video activity lives in the AKILI flow and what may run when. It teaches no composition syntax: HyperFrames' own installed skills own that, and are always read first.

Original AKILI-SPECS skill by Juan Carlos Cadavid — jcadavid.com (MIT), with no third-party text. Its QA criteria draw on practices published by video-shotcraft (Apache-2.0) and video-use (MIT), and its teardown format on rea-video's VIDEO.md format (Apache-2.0), each restated in our own words. HyperFrames (HeyGen, Apache-2.0) and `ffmpeg-skill` (MIT) are independent projects installed by the user, never bundled, and only named here. The skill is not a HeyGen product.

## Use When

- A spec's Document Control records `Deliverable: video` (an absent row means software, and this skill never loads).
- The work is producing, changing, or repairing a rendered video or a composition that renders to one.

## Binding

`conditional` — loaded when the spec's `Deliverable` is `video`: `/akili-specify` (Video Mode) and `/akili-validate` load it, `/akili-test` plans its render evidence suite per it, and `/akili-specify` lists it on every task of such a spec. Specs without the selector, including every software spec, never reach it.

## What It Routes To

HyperFrames is **environment-provided**: the skill routes to the installed `hyperframes` router (standalone, or a plugin-namespaced router such as `/hyperframes:hyperframes`) and defers every HyperFrames detail to the installed skills. It is never copied into this repository. **AKILI does not install HyperFrames.** It stops at the gate because a spec's `Deliverable` selects HyperFrames; Modern Web Guidance, also environment-provided, is reached by different selectors (a web UI route, a typed audit mode) that never stop.

## Availability Gate

Step 0 of the skill. If the router is missing, the skill **STOPs**, prints the install routes, and waits: no hand-written video pipeline, no copied HyperFrames text, no install without the user's consent.

| Route | Scope |
|---|---|
| Host plugin | The host's HyperFrames plugin |
| `npx skills add heygen-com/hyperframes --yes --skill …` (core set, non-interactive) | Project-scoped, run from the project root **without `-g`** |
| `npx skills add heygen-com/hyperframes` (interactive picker) | Pick the core group, choose project scope |
| `npx hyperframes skills update` | Always installs **globally**; run only with the user's explicit consent |

The exact `--skill` list is in the skill's `SKILL.md`.

## Privacy Defaults

- Every HyperFrames command is prefixed with `HYPERFRAMES_NO_TELEMETRY=1` unless the user opted in to telemetry for the project; the opt-in (or its absence) is recorded in `execution.md`.
- `feedback` (including `--file-issue`), `publish`, and the hosted or cloud renders `cloud`, `lambda`, `cloudrun` need the user's explicit consent **each time**.

## Draft vs Delivery Render

| Render | Owner | Role |
|---|---|---|
| Draft (`--quality draft`) | `/akili-test` | Evidence only, never the deliverable |
| Delivery (`--quality delivery`) | `/akili-validate` | The deliverable, run only after the final-look approval |

Before the first render on a machine, draft or delivery, the user is told that HyperFrames may download its own headless browser into `~/.cache/hyperframes` (about 204 MB observed on macOS arm64 in this repository's 2026-10 smoke run; about 283 MB reported at 0.10.52 on Linux: `UNVERIFIED — confirm at source before relying on it`), keeps run state in `~/.hyperframes`, and needs network for rendering (CDN scripts, web fonts); it renders only after the user consents. These are the tool's runtime caches, not a skill install. `npx hyperframes skills check` reads only the user's global skills directory and never certifies a project install; check that against its `skills-lock.json` or reinstall project-scoped. The duration tolerance defaults to **± 0.1 s** when the requirement states none.

A passing `check` never justifies a delivery render. No render, draft or delivery, runs while a delegated agent is active.

## Engine

HyperFrames is the only video engine of this methodology. `ffmpeg-skill`, `ffprobe` and `ffmpeg` measure a master and never compose or render a deliverable.

## Delivery QA

`references/qa-gate.md` is run from `/akili-test` on the draft render and from `/akili-validate` on the delivery render. It is evidence, never approval: it measures the master and a clean result never stands in for the final look.

| Step | Rule |
|---|---|
| Pick the tool | With an FFmpeg-based QA skill installed (today `ffmpeg-skill`, MIT) use its column; otherwise the `ffprobe` / `ffmpeg` fallback, and record in `execution.md` that the QA skill was skipped, and why. It is never installed to fill the gap |
| Consent | Installing the QA skill needs the user's consent: a shallow clone pinned to one commit, kept outside the repository |
| Leave the master alone | Hash the master before the first check and after the last; different hashes fail the gate itself |
| Report | A failing row reports FAIL and quotes the measured value, never only a status. Warnings never fail the gate, but every one is reported |

The QA skill's commands and the gate's known tool facts carry the marker `UNVERIFIED — confirm at source before relying on it`.

## Review checklist

`references/review-checklist.md` is walked at the final look in `/akili-validate` and by any execute task that ships a cut; every check reads the render, never the clips it was cut from. Checks are grouped by how they are inspected: waveform (WV1–WV5), key stills (ST1–ST7), timeline scrubbing (TL1–TL5), cue sheet and files (CS1–CS3), and process (PR1–PR5). A failed check is one line, `<code> ✗ t=<seconds>: <what is wrong>`; a check nobody could back with a frame, a waveform or a number is reported `not verified` and never counts as passed. Self-review is capped at three cycles (PR4).

## Profiles

`references/delivery-profiles.md` defines a delivery profile: the set of delivery values a project fixes once and reuses for every video. The project names the profile it adopts in `requirements.md`, or states its own, and it feeds rows 1–3, 8, 11 and 12 of the acceptance criteria. The two examples (vertical 9:16 social, horizontal 16:9) are generic starting points to replace, never defaults and never brand values.

## Session memory

`references/session-memory.md` keeps the record of a video work session in the spec's own `execution.md`; no new file type exists for it. A session appends `## Session <n> — <YYYY-MM-DD>` sections and never edits one in place; task entries are untouched. `/akili-resume` reports the *Left open* lines of the sections with the highest session number first.

## Teardown

`references/reference-teardown.md` is read directly, with no availability gate, before or during `/akili-propose` when someone else's video shapes a new piece. The teardown lives at `<spec>/teardowns/<name>.md`, is cited by link in the proposal, and is study input only: no footage, sound, wording or template enters the project. Values deduced but not seen are prefixed with `~`, and no automated teardown tool is installed without the user's consent.

## Best Paired Commands

- `/akili-propose` records `Deliverable: video` beside `Type`.
- `/akili-specify` Video Mode copies the row into `requirements.md` and writes the storyboard beat table into `design.md`.
- `/akili-test` plans the render evidence suite.
- `/akili-validate` requires the final look before PASS, then the delivery render.

## Source

- `../../.claude/skills/video-production/SKILL.md`
- `../../.claude/skills/video-production/references/acceptance-criteria.md`
- `../../.claude/skills/video-production/references/render-evidence.md`
- `../../.claude/skills/video-production/references/qa-gate.md`
- `../../.claude/skills/video-production/references/delivery-profiles.md`
- `../../.claude/skills/video-production/references/review-checklist.md`
- `../../.claude/skills/video-production/references/session-memory.md`
- `../../.claude/skills/video-production/references/reference-teardown.md`
