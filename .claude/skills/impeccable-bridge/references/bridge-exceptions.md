# Bridge Exceptions

Parts of `impeccable-bridge/SKILL.md` that a normal phase does not need. Read only the section whose trigger fired.

## Suppressed in `/akili-audit design`

`/akili-audit design` is report-only. An agent following Impeccable's `critique` skill there skips three steps and cites this list:

| Skipped step | Why |
|---|---|
| persisting the snapshot (`.impeccable/critique/`) | It writes into the repo |
| starting `live-server` or any inject | It starts a server or edits a project file |
| the closing user questions | The report is the deliverable; the run ends with `Questions skipped: report-only (/akili-audit design)` instead |

A literal executor reaching the snapshot step skips *Persist the Snapshot*, citing this list: it never writes `.impeccable/critique/` and never starts `live-server`.

Assessment A runs as an isolated sub-agent given no detector output. Inline is allowed only when no sub-agent tool exists: it then runs between E2 and E3, and `Score source` records `degraded (single-context: <reason>)`, which carries upstream's `⚠️ DEGRADED: single-context (<reason>)` banner. A delegated critique brief reproduces this list.

## Install routes (optional)

The vendored skill arrives with `akili install`; nothing here is required to use it. These routes are optional advice for a newer upstream than the vendored pin (see `UPSTREAM.md`); print them once, and run none without consent.

| Route | Command |
|---|---|
| Upstream installer (detects tools, asks project or global, offers the design hook) | `npx impeccable install` (scripted: `--providers=claude,codex,cursor --scope=project`) |
| Claude Code plugin | `/plugin marketplace add pbakaus/impeccable`, then install it from `/plugin` |
| Update an existing upstream install | `npx impeccable update` |

## Excluded location

Applies when the user excluded `~/.impeccable`. Location and step numbers are those of the bridge's *Step 0*.

**Exclusion.** When the user excludes `~/.impeccable`, skip location 3, and skip any other candidate whose resolved path lies under `~/.impeccable`, such as an `IMPECCABLE_BIN` or a `PATH` entry pointing there (the launchers do not test the path, so only this step enforces it). Location 4 counts only with an `IMPECCABLE_HOME` outside `~/.impeccable`. Record `Excluded: ~/.impeccable`. The exclusion covers where the engine is found; it does not promise that no state files are written there. Upstream's CLI contract lists state files the engine may write under `~/.impeccable` (an update-check cache, a staleness cache, hook claims, a session index and the user config), and `IMPECCABLE_NO_UPDATE_CHECK=1` switches off the update check only. `Unverified:` which of them a detector run writes with the compiled engine.

Under an exclusion, the consent question also asks for an `IMPECCABLE_HOME` outside `~/.impeccable` when none is set, or the one set lies under `~/.impeccable`; if no outside home is given, record `unavailable (excluded location, no IMPECCABLE_HOME)` and do not download. That one download call runs with the launcher's home variable set to an empty directory inside `IMPECCABLE_HOME`: `HOME` for `scripts/impeccable`, `USERPROFILE` for `scripts/impeccable.cmd`. The same call also runs with `IMPECCABLE_BIN` unset and with every `PATH` entry removed whose resolved path lies under `~/.impeccable`, resolved against the user's real home before the home override: each launcher runs `IMPECCABLE_BIN` and then an `impeccable` on `PATH` before it downloads. No other call overrides the home variable, unsets `IMPECCABLE_BIN` or filters `PATH`; every call after the pin carries the pinned `IMPECCABLE_BIN` with the user's `PATH` and home variable.

The *Engine consent* question names one more field:

| Field | Content |
|---|---|
| Home override | Under an exclusion, the download call alone runs with `HOME` (or `USERPROFILE`) set to an empty directory inside `IMPECCABLE_HOME`, with `IMPECCABLE_BIN` unset and no `PATH` entry under `~/.impeccable` |

After the download, record the header field as `Download home override: <variable>=<dir>; IMPECCABLE_BIN unset; PATH entries removed: <entries, or none> (one call)`.
