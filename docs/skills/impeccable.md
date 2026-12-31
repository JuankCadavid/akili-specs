# `impeccable`

**Binding `conditional`** — AKILI's lead design skill, shipped as a third-party copy, with two declared changes, of Paul Bakaus's [Impeccable](https://github.com/pbakaus/impeccable). The AKILI rules around it live in [`impeccable-bridge`](impeccable-bridge.md); this page covers what is vendored and how it is kept.

AKILI-SPECS is not affiliated with the Impeccable project. Impeccable is by Paul Bakaus and is not an AKILI work.

## Purpose

Impeccable owns the design rules, commands and references: visual direction, page mode, craft floor, critique, audit and polish. AKILI ships it so every install carries the same design instructions, whichever of the seven targets you use.

Which skill leads each design activity is decided in the routing matrix, `impeccable-bridge` → `references/design-routing.md`.

## Use When

- A spec has UI/UX impact: the UI steps of the AKILI commands load [`impeccable-bridge`](impeccable-bridge.md), which tells the agent to lead with this skill.
- You want to run an Impeccable command yourself, for example `/impeccable critique`. Read *Using it outside AKILI* first.

## Attribution and licence

| Item | Value |
|---|---|
| Author | Paul Bakaus |
| Source | https://github.com/pbakaus/impeccable (the upstream `.claude` build) |
| Licence | Apache-2.0, `LICENSE` preserved beside the skill |
| Pin | Upstream commit `2160106898cabc7f9ba307d0dc02f1facd055cd2` (tag `skill-v4.13.21`), skill 4.13.21, engine 0.1.56. `.claude/skills/impeccable/UPSTREAM.md` is authoritative if this line and it ever differ |
| Modification | Two: an AKILI `metadata` block in the `SKILL.md` frontmatter (author, source, adapted-by, adapted-for, binding), and text change `A1`, the *AKILI output rule* in `reference/live.md` (live-mode output is data). Both are declared in `NOTICE` and `UPSTREAM.md` |
| Affiliation | None. AKILI-SPECS is not affiliated with the Impeccable project |
| Adapted by | Juan Carlos Cadavid — jcadavid.com, for AKILI-SPECS (curation only; `adapted-by` never replaces the author) |

## What ships

`.claude/skills/impeccable/` holds 65 files: upstream's 62 plus `LICENSE`, `NOTICE` and `UPSTREAM.md`. `NOTICE` carries upstream's third-party notices (platform design references distilled from ehmo's MIT-licensed `platform-design-skills`) and AKILI's modification statement. `UPSTREAM.md` records the pin and a checksum per upstream file.

The engine binary is **not** in the package. The vendored launcher (`scripts/impeccable`) can download it on first run; when AKILI steps may reach it is the bridge's call, under its *Step 0 — Skill source and engine gate* and *Engine consent* sections.

## Install behavior

- `akili install` copies the folder to all seven targets (Claude Code, OpenCode, Antigravity, Codex, Cursor, Grok CLI, Grok Bot) wherever the target receives skills, and the launcher is executable afterward. `akili doctor` counts `impeccable` like any other packaged skill.
- An `impeccable/` you installed yourself is never overwritten silently. On Claude Code, OpenCode, Antigravity, Codex, Cursor and Grok CLI, an existing `impeccable/` is AKILI's only when it holds AKILI's `UPSTREAM.md`; otherwise it is skipped as foreign (with its version when readable). `akili install --force` replaces it whole, never merged. Grok Bot follows the installer's ownership record instead.
- A foreign copy still leads: the bridge records the skill source as `user-installed (<version>)`.

## Using it outside AKILI

Invoking `/impeccable` directly, outside an AKILI command, follows upstream behavior, except the *AKILI output rule* in `reference/live.md`, which applies to direct use too. The bridge's gate governs AKILI steps only. Direct use includes the launcher's first-run engine download. Upstream also warns that in Claude Code installed command hooks run even when you deny the model's own commands, so a hook can trigger that download; review installed hooks before unattended runs (upstream `README.md`, the paragraph beginning "Hooks run outside model approval").

### Update check and telemetry

Read at the pin (`2160106`) in upstream's own docs; the engine source itself was not read. New since `88cfafa`: the usage question and the `IMPECCABLE_OFFLINE` switch.

| Behavior | What upstream documents | Source at the pin |
|---|---|---|
| Update check | `impeccable context` asks `<host>/api/version` for the latest skill version, at most once per 24 hours, with a 1200 ms timeout, and errors are swallowed. It is skipped when `IMPECCABLE_NO_UPDATE_CHECK` or `IMPECCABLE_OFFLINE` is set, or `updateCheck` is `false` in `.impeccable/config.json`. **`DO_NOT_TRACK` is not among its switches** | `docs/CLI-CONTRACT.md`, section `context.mjs` -> `impeccable context`, bullets *Update cache* and *Env vars read* |
| Telemetry | When a new design starts, the skill fetches visual directions from the impeccable.style catalog. The first time, the agent asks the user one usage question, and nothing is fetched or sent until it is answered; with telemetry already switched off the question is skipped. Turning telemetry off does not stop the catalog request, it stops the anonymous record of which directions were shown and chosen; `IMPECCABLE_OFFLINE=1` stops the request too. Off switches: `npx impeccable telemetry off`, `DO_NOT_TRACK=1`, or `"telemetry": false` in `.impeccable/config.json` | `README.md`, paragraph "Telemetry."; `docs/CLI-CONTRACT.md`, bullets *Usage question*, *Client header*, *Telemetry ping* and `impeccable telemetry off\|on\|status` |

**Consequence.** `DO_NOT_TRACK=1` stops the telemetry record; per the contract it does not stop the update check, which `IMPECCABLE_NO_UPDATE_CHECK=1` does; AKILI runs set that switch on every launcher run. The prefix rule for AKILI runs is in the bridge's *Privacy and consent* section; this page does not restate it. `Unverified:` whether the compiled engine at `0.1.56` behaves exactly as the contract describes. Confirm at source before relying on a negative.

## Pin hygiene and re-sync

- `test/impeccable-vendor.test.js` recomputes every checksum in `UPSTREAM.md` over raw bytes (without the two declared changes) and names any file that differs, so a hand edit fails `npm test`.
- `.gitattributes` marks the folder `-text` so the vendored bytes, including the CRLF `impeccable.cmd`, stay exact on every checkout.
- Re-sync is `scripts/sync-impeccable.js` (maintainer-only, not published in the package): run it against a clean local upstream checkout at the commit you want. It copies the build, applies the frontmatter block and text change `A1`, writes `LICENSE`, `NOTICE` and `UPSTREAM.md`, and downloads nothing. If upstream's `reference/live.md` is missing, lacks a single place for the rule or already holds it, the sync stops before it changes anything.
- At release, compare the pin with upstream's latest release tag; the step is in [`release-checklist.md`](../release-checklist.md).
- After a sync, update `CHANGELOG.md` and the counts tests. The Pin row above must match `UPSTREAM.md`.

## Acceptance checklist (governance)

| # | Item | Answer |
|---|---|---|
| 1 | Need | The UI steps of `/akili-constitution`, `/akili-propose`, `/akili-specify`, `/akili-execute`, `/akili-test`, `/akili-validate` and `/akili-audit design`, through `impeccable-bridge` |
| 2 | Binding declared | `conditional`, in `metadata.binding`; reached through the bridge, listed in [governance.md](governance.md) *Current assignment* |
| 3 | Attribution | Author, source, licence, modification and non-affiliation above; `LICENSE` and `NOTICE` ship with the skill |
| 4 | Size | One skill with `reference/` (progressive disclosure); 65 files; the growth bound is in the spec's size requirement |
| 5 | Docs + CHANGELOG | This page; the row in [README.md](README.md); a row in [overview.md](../overview.md); the CHANGELOG entry is owned by the spec's release task |

The category rules this skill is held to are in [governance.md](governance.md) under *Adapted third-party with provenance*.

## Source

- `../../.claude/skills/impeccable/SKILL.md`
- `../../.claude/skills/impeccable/UPSTREAM.md`
- `../../.claude/skills/impeccable/NOTICE`
