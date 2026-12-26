---
name: open-design
description: "Trigger: OpenDesign, Open Design, od mcp, local-first mockup, DESIGN.md mockup, HTML prototype, HTML deck, motion sketch, third design tool beside Stitch and Claude Design. Guide to the OpenDesign MCP server: availability, generation workflow, saving the mockup, privacy and setup."
license: MIT
metadata:
  author: Juan Carlos Cadavid — jcadavid.com
  inspired-by: "OpenDesign (Apache-2.0) — https://github.com/nexu-io/open-design; named and credited, never bundled"
  binding: conditional
  version: "1.0"
---

# OpenDesign

Use this skill to make a mockup with OpenDesign and keep it with the spec. OpenDesign is a local-first design workspace that the user installs. This skill was checked against version 0.27.4. The live tool schemas and lists win when they differ.

## When to choose it

OpenDesign is best at:

- Local-first work.
- Sensitive client projects.
- Reusable `DESIGN.md` contracts.
- Editable HTML web and mobile prototypes.
- HTML decks.
- Motion sketches.

For the order and the choice between OpenDesign, Stitch and Claude Design, read `impeccable-bridge` → `references/design-tools.md`. The rest of this skill starts after that choice.

## References

| Need | File |
|---|---|
| Connect an agent to OpenDesign | `references/setup.md` |
| Tools, resources, skills and plugins | `references/mcp-tools.md` |

## Availability

Call `list_projects` first. An answer means the server is usable. An error means the desktop app or the daemon is not running: ask the user to start it. If the OpenDesign tools are absent, use `references/setup.md`.

## Workflow

| Step | Call | Rule |
|---|---|---|
| 1. Safeguard | Ask the user | For sensitive or confidential material, before any brief or prompt: ask the user to confirm that sharing is off (Settings → Privacy) and to approve what goes into the brief and the prompt. Choosing OpenDesign is not by itself that approval. If the user refuses either one, do not start: offer the self-contained HTML mockup. |
| 2. Brief | `collect_brief`, then `confirm_brief` | For a new artifact. Requirements the user already confirmed (in the session, the brief or the proposal) replace this step |
| 3. Project | `create_project` with `name` and `designSystem` | Keep the returned project id. `designSystem` is optional: take the id from the server's `od://design-systems/` resources. When the project's own tokens must be used and no design system there holds them, put the tokens from `docs/ux-ui/design.md` in the prompt. A draft cannot be linked: see *Draft design system* |
| 4. Generate | `start_run` with `project`, `prompt`, `skill` or `plugin`, and `requestId` | Keep the returned `runId` |
| 5. Wait | `get_run` with the `runId` | `queued` and `running` mean keep polling, until `status` is `succeeded`, `failed` or `canceled` |
| 6. Review | `previewUrl` | Desktop and mobile |
| 7. Pull | `get_artifact` with `project` | Then save the files (see Save the mockup) |

**Project id.** Pass the id from `create_project` in `start_run`, `get_artifact` and every file tool. When `project` is omitted, the default is whatever project is open in the app. `get_run` and `cancel_run` take the `runId`.

**Draft design system.** OpenDesign 0.27.4 refuses to link a custom design system that is still a draft (`DESIGN_SYSTEM_NOT_PUBLISHED`). Until it is published, create the project without `designSystem`, put `DESIGN.md` and `tokens.css` directly inside the project before the run, and name both files in the prompt.

**`requestId`.** One UUID per confirmed generation. Reuse it unchanged, with the same payload, after a lost response or a timeout, and for a resumed Cloud run. A changed prompt or a new generation gets a new one.

**Patience.** A run is expected to take 5–30 minutes. Poll every 30–60 seconds and tell the user it is still working. Unchanged files during `running` are not a hang. Do NOT cancel a slow run to replace it with `write_file`. Call `cancel_run` only when the user asks.

**Preview links** live only for the current daemon session. After a restart, call `get_run` again.

### Terminal states

| Result | Action |
|---|---|
| `succeeded` with `previewUrl` | Review the preview, then call `get_artifact` |
| `succeeded` without `previewUrl` | No files were produced. Relay `agentMessage` to the user, then start a new run with the answer |
| `failed` | Report the error. Fix its cause, then start a new run when the user agrees |
| `failed` with `failureAction: "recharge"` | Show `rechargeUrl`. After the user confirms the top-up, call `start_run` with the same `requestId`, the same payload and `resume: true` |
| `canceled` | Report it. Start a new run only when the user asks |

## OpenDesign Cloud

Use the local app. Use OpenDesign Cloud only with the user's approval. With approval, check the sign-in with `get_vela_login_status`. If signed out, call `start_vela_login` once, show the activation URL and code, and poll until `loggedIn` is true. Tool ids are not user copy: say "OpenDesign Cloud".

## Output

A run produces HTML/SVG. It produces no native `.pptx`, `.docx` or `.pdf`. When the user says "PPT", "deck" or "PDF", ask which deliverable they want before starting: navigable HTML, or a binary export done separately. The app has its own deck exports (PDF by browser print, PPTX by an agent-driven skill). They are a separate step in the app, outside the MCP flow.

## Save the mockup

Save everything under `docs/specs/<spec-path>/mockup/opendesign/`:

- [ ] The entry HTML.
- [ ] The files it references.
- [ ] The `DESIGN.md` used: the attached design system's `od://design-systems/<id>/DESIGN.md`, or the project's own. If none was used, say so.
- [ ] A desktop screenshot (1280x800) and a mobile screenshot (390x844).

Check the bundle before calling it saved:

1. A file with `binary: true` has no content. A bundle with `truncated: true` or a non-zero `skippedFileCount` is missing files.
2. Copy the missing files from the project folder (`resolvedDir` from `get_project`), or fetch them from the preview.
3. Open the saved entry without the daemon.
4. List what could not be saved, and tell the user.

Screenshots come from the host's browser tool, or from the user. With neither, record the gap and do not report the mockup as reviewed.

## Work with Impeccable

OpenDesign and Impeccable are complementary, not mutually exclusive. One spec can use both.

| Tool | What it handles | When |
|---|---|---|
| OpenDesign | The navigable prototype, the visual design system (`DESIGN.md`, `tokens.css`) and the live preview | Before implementation |
| Impeccable | An audit and fine-polish layer: visual hierarchy, contrast, spacing, accessibility and microcopy | On the prototype HTML, and again on the real application frontend |

This pairing does not change the selection rule or the recommended order in `design-tools.md`, and `docs/ux-ui/design.md` stays the authority.

## Privacy and safety

- Use the local app. Use OpenDesign Cloud only with the user's approval.
- Put no sensitive client data in briefs or prompts without approval.
- Projects and BYOK keys stay on the user's machine.
- The upstream `PRIVACY.md` says product analytics **and quality traces** are on by default. With content sharing on, traces carry prompts, responses and tool data to OpenDesign's telemetry.
- Both can be turned off before sensitive work: "Don't share" in the first-run privacy banner, or Settings → Privacy.
- Safety and reliability telemetry can remain.
- The model provider still sees the prompts.
- Do NOT call `delete_project` or `delete_file` unless the user asks.

Exported React, Next.js or Vue code is a starting point, not approved production code. Review the prototype on desktop and mobile before it becomes approved visual context.

## AKILI-SPECS Integration

| AKILI moment | What this skill does |
|---|---|
| `/akili-propose` | Generates the mockup in the Mockup Fallback when OpenDesign is chosen, saves it, and records `Generated mockup (open-design)` as the Visual Reference |
| `/akili-specify` | Reads the saved files without the daemon. Derives design tokens from the saved `DESIGN.md`, or from the HTML and CSS. `docs/ux-ui/design.md` stays the authority: record each difference for the design gate |
| `/akili-validate` | Uses `docs/specs/<spec-path>/mockup/opendesign/` as a source for the UI conformance check |

## Attribution

OpenDesign (`nexu-io/open-design`, Apache-2.0) is an independent project that the user installs. AKILI-SPECS is not affiliated with it and bundles nothing of it. This skill is original AKILI-SPECS text.
