---
name: video-production
description: "Trigger: video, motion video, explainer, product video, social clip, render to mp4, HyperFrames composition, Deliverable: video. Bridge between AKILI-SPECS phases and the installed HyperFrames skills: availability gate, phase map, privacy and render rules; defers every HyperFrames detail to the installed skills."
license: MIT
metadata:
  author: Juan Carlos Cadavid — jcadavid.com
  inspired-by: "HyperFrames by HeyGen (Apache-2.0) — https://github.com/heygen-com/hyperframes; QA criteria from practices published by video-shotcraft (Apache-2.0) and video-use (MIT); teardown format from rea-video (Apache-2.0)"
  binding: conditional
  version: "1.0"
---

# Video Production — AKILI Bridge

Use this skill when a spec's `Deliverable` is `video`. It decides **where each video activity lives in the AKILI flow and what may run when**. It teaches no composition syntax: HyperFrames' own installed skills own that, and they are always read first.

**Engine.** HyperFrames is the only video engine of this methodology; Remotion, OpenMontage and lemo-opuscar are excluded. `ffmpeg-skill`, `ffprobe` and `ffmpeg` measure a master and never compose or render a deliverable.

## Step 0 — Availability gate (before any video work)

The gate passes when the router skill is loadable under either name: `hyperframes` (standalone install) or a plugin-namespaced router such as `/hyperframes:hyperframes`.

| Result | Action |
|---|---|
| Router found | Load it first; it picks the workflow and points to its domain skills. If the project has `skills-lock.json`, list the skills it lists that are not installed under the host's project skill directory, and the installed skills it does not list; report both as a warning and record it in `execution.md`. Never pass silently on the router alone when a lock file exists. Continue |
| Router missing | **STOP.** Print the install routes below and wait. Do not hand-write a video pipeline, do not copy HyperFrames text into the repo, do not install anything without the user's consent |

Install routes (print all; the user picks):

| Route | Command / action |
|---|---|
| Host plugin | the host's HyperFrames plugin (namespaced router afterwards) |
| Core set, non-interactive (the route for agents) | From the project root, **without `-g`** (project-scoped), with `<id>` from the host table: `npx skills add heygen-com/hyperframes --yes --agent <id> --skill hyperframes --skill hyperframes-cli --skill hyperframes-registry --skill media-use` (the eager core set, per the installed `hyperframes` skill's skill-lifecycle reference). Other skills are installed on demand by name; optional ones are `reverse-any-video` (its run is an outward action, see the consent rule) and `style-sampling` |
| Project-local CLI | In the video folder: `npm install --save-exact hyperframes@<version>` (the source run used 0.10.52: `UNVERIFIED — confirm at source before relying on it`), keep `package-lock.json` under version control when the repository allows it, then `HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_SKIP_SKILLS=1 npx hyperframes doctor` (`UNVERIFIED — confirm at source before relying on it`). No `-g` |
| Interactive picker | `npx skills add heygen-com/hyperframes` — pick the core group, choose project scope |
| Global install (consent-gated) | `npx hyperframes skills update` always installs **globally**: it writes the user's home skill directories and mirrors into other agents' global directories. Run only with the user's explicit consent; cite the `Location` line `skills check` prints as the evidence of where it wrote |

Project-scoped skill directories by host (never suggest a global directory, except the consent-gated global route above):

| Host | `--agent` id | Directory |
|---|---|---|
| Claude Code | `claude-code` | `.claude/skills` |
| OpenCode | `opencode` | `.agents/skills` |
| Codex | `codex` | `.agents/skills` |
| Cursor | `cursor` | `.agents/skills` |
| Antigravity | `antigravity` | `.agents/skills` |

A project `## Skill Map` row for `hyperframes` stays a per-developer availability note; this skill still owns the AKILI phase mapping.

## Phase map

| HyperFrames activity | AKILI owner | Rule |
|---|---|---|
| Intent interview, brief | `/akili-propose` + `requirements.md` | The brief is generated from approved requirements; do not re-run the interview |
| Storyboard plan | `/akili-specify` design gate | The beat table in `design.md` is the storyboard; its approval is the storyboard approval |
| Optional sketch board | First execute task | Confirmation recorded in `execution.md` |
| `check`, then `snapshot` | Each execute task's verification | Contract in `references/render-evidence.md` |
| Draft render, then `ffprobe` | `/akili-test` | Evidence only, never the deliverable |
| Final look, then delivery render | `/akili-validate` | Delivery render only after the final-look approval, unless Document Control records `Delivery: deferred`: then the final look is on the draft render, the deferral is recorded in the validation report, and no delivery render runs |
| `story.md` (films over about 15 s) | `/akili-propose` | The Deliverable Outline on the Change track, the Lite proposal's Intent on the Trivial track, the Bug Diagnosis's expected behavior on the Bug track; then `requirements.md`. The storyline pick is that proposal's approval; no second approval |
| `SPEC.md` | `design.md` (beat table and look) | Generated from the approved docs and stored at the composition root; regenerated, never approved on its own. A review that changes the film changes `design.md` first: a beat change is a Pivot, a look change is an Adjust at the next gate |
| `snapshot --review` and its `REVIEW.md` | Each execute task's verification | Run as `snapshot --review --describe false --output <spec>/evidence/review/<task>/` with `REVIEW.md` copied there; it creates no approval of its own |

## References

| File | Loaded by |
|---|---|
| `references/acceptance-criteria.md`, `references/delivery-profiles.md` | `/akili-specify` Video Mode |
| `references/render-evidence.md`, `references/qa-gate.md` | `/akili-test`, `/akili-validate` |
| `references/review-checklist.md` | `/akili-validate` final look; execute tasks that ship a cut |
| `references/session-memory.md` | Every video session in `/akili-execute`; `/akili-resume` |
| `references/reference-teardown.md` | `/akili-propose`, when a reference video informs the piece |

## Commands this skill instructs

Only these. Everything else (flags, scaffolding, catalog, audio, captions, registry) is read from the installed skills, never recalled from here.

| Command | Use |
|---|---|
| `npx hyperframes check` | Build-integrity gate; runs lint first |
| `npx hyperframes snapshot --at <t1>,<t2> --describe false --output <spec>/evidence/stills/<task>-<label>/` | Stills at the beat times; one output folder per run, because each run clears its folder |
| `npx hyperframes snapshot --review --describe false --output <spec>/evidence/review/<task>/` | Review board for a film, with its `REVIEW.md` |
| `npx hyperframes render --quality draft --output <spec>/evidence/<name>.mp4` | Draft render for evidence |
| `npx hyperframes render --quality delivery --output <spec>/evidence/<name>.mp4` | Delivery render, after final-look approval only; not run when `Delivery: deferred` |
| `npx hyperframes preview` | Studio preview for the user's review |
| `npx hyperframes skills check` | Reads only the user's global skills directory; it never certifies a project install. Check a project install against its `skills-lock.json`, or reinstall with the project-scoped route; `skills update` is the consent-gated global route above |
| `ffprobe -v error -show_format -show_streams <file>` | Output metadata |
| `npx hyperframes --version` | Version for the traceability row (`UNVERIFIED — confirm at source before relying on it`) |
| `npx hyperframes doctor` | Environment check after a project-local install (`UNVERIFIED — confirm at source before relying on it`) |
| `ffmpeg -version` | FFmpeg version for the traceability row (first line) |
| `git -C <clone> rev-parse --short HEAD` | QA skill's clone commit for the traceability row |
| `npm install --save-exact hyperframes@<version>` | Project-local CLI route only |
| Delivery QA commands | Listed in `references/qa-gate.md` with the fallback and the hash command; not repeated here |

## Privacy and outward actions

1. Prefix every HyperFrames command with `HYPERFRAMES_NO_TELEMETRY=1` unless the user has opted in to telemetry for this project; the `skills` commands are included. Also prefix `check`, `snapshot`, `render`, `preview`, `init`, `doctor` and `--version` with `HYPERFRAMES_SKIP_SKILLS=1`: without it `init` checks GitHub and refreshes skills. Never put it on `skills update` or bare `skills`: the variable turns them into a silent exit 0 (the installed skill-lifecycle reference). `skills check` carries only the telemetry variable. Record the opt-in (or its absence) in `execution.md`. `npx hyperframes telemetry disable` was reported to store the opt-out in the user's HyperFrames config (`UNVERIFIED — confirm at source before relying on it`); the variable stays the rule.
2. **Consent rule.** These are outward-facing: `feedback` (including `--file-issue`), `publish`, the hosted or cloud renders `cloud`, `lambda`, `cloudrun`, and `snapshot --describe` (reported in #6138 to send frames to a third-party model when `GEMINI_API_KEY` is set), the reverse workflow (it reports the run to the vendor), hosted transcription (it also needs a spend cap; local transcription is the default, otherwise stop and ask), the usage events call (off under AKILI), `media-use generate`, `auth login` and any vendor catalog, credits, voices or avatars. Each use needs the user's explicit consent **each time**; earlier consent does not carry over. Without it, do not run them. The installed HyperFrames skills may suggest a post-render report; under AKILI that suggestion is **off** unless the consent rule is satisfied. Every `snapshot` passes `--describe false` unless the user consents to describe for that use; consent for one snapshot does not cover the next.
3. Reports and logs written to the spec folder use relative paths; never paste home-directory paths or user names. Sanitize evidence before `git add` per `references/render-evidence.md` *Evidence files*.
4. An approved voice stays: it is never swapped for another provider's voice without the owner's decision. Paid speech-to-text waits for a spend cap recorded in `execution.md`.

## Render rules

| Rule | Detail |
|---|---|
| Draft vs delivery | Draft renders feed evidence at test time. The delivery render is the deliverable and waits for the final-look approval; with `Delivery: deferred` it is not run and the final look uses the draft |
| Check is not approval | A passing `check` never justifies a delivery render |
| Quiet tree | No render, draft or delivery, while a delegated agent is active: a render is a measurement and competes for the browser, ports and build output. Render in the window after the completion report. A running tool daemon also breaks the quiet tree (a HyperFrames warm-check process was observed in the source run): wait for it to exit or stop it, and record which in `execution.md` |
| Environment | Video work runs in a dedicated worktree (an Orca-managed one when Orca is present, else `git worktree`), one render at a time: a second render, draft or delivery, waits for the first |
| Fonts | Every font family a composition uses is self-hosted: `@font-face` pointing at a local file, "bundled" families included (#6137 reports they may be fetched from Google Fonts at compile time). "Local only" is evidenced by a cold-font-cache `check` per `references/render-evidence.md` item 7; a warm-cache `check` is not evidence |
| First render on a machine | Before the first render, draft or delivery, tell the user that HyperFrames may download its own headless browser into `~/.cache/hyperframes` (about 204 MB observed on macOS arm64 in this repository's 2026-10 smoke run; about 283 MB reported at 0.10.52 on Linux: `UNVERIFIED — confirm at source before relying on it`), keeps run state in `~/.hyperframes`, and that rendering needs network (CDN scripts, web fonts); render only after the user consents. These home writes are the tool's runtime caches, not a skill install: the project-scoped rule governs skills only |
| Traceability | Each render records in `execution.md` the HyperFrames version (`npx hyperframes --version`, `UNVERIFIED — confirm at source before relying on it`), the FFmpeg version (`ffmpeg -version`) and the QA skill's reported version plus its clone commit (`git -C <clone> rev-parse --short HEAD`), or `not used`. Every value comes from a command run in that session, never from memory |
| Local only | Renders run on this machine; hosted or remote rendering falls under the consent rule |

## Routing within a task

1. Run the availability gate.
2. Load the router; follow it to the domain skills the task touches (composition, animation, creative direction, media, captions, CLI).
3. Do the task; run `check` then `snapshot` before reporting.
4. Report evidence per `references/render-evidence.md`. A video task's PASS is never "the render finished".

## Deferral table

| Question | Owner (installed skill) |
|---|---|
| Which workflow, which skill next | `hyperframes` |
| Composition rules, motion, visual direction, storyboard format, captions | `hyperframes` (router) and its references |
| CLI flags, render options, troubleshooting | `hyperframes-cli` |
| Sourcing images, audio, voice, media treatments | `media-use` |
| Registry and catalog | `hyperframes-registry` |
| Anything not listed here | The router `hyperframes` decides |

If an installed skill contradicts this file on a HyperFrames fact, the installed skill wins; on an AKILI rule (gates, consent, quiet tree), this file wins. Known open upstream doc conflicts (#6136 clip window, #6139 multi-mount host id): follow the router's contract and record the choice in `execution.md`.

## Attribution

Two independent projects are installed by the user, never bundled, and only named here: HyperFrames (HeyGen, Apache-2.0) and `ffmpeg-skill` (MIT). This skill is not a HeyGen product. It is an original AKILI-SPECS skill with no third-party text: its QA criteria draw on video-shotcraft (Apache-2.0) and video-use (MIT), and its teardown on rea-video's VIDEO.md format (Apache-2.0), each restated in our own words.
