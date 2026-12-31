# Proposal: `akili update --dry-run` must not update

**`akili update --dry-run` runs the real package-manager install, because `runUpdate` never reads `args.dryRun`. The fix adds a preview branch before that call, with a regression test.**

## Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/update-dry-run` |
| Type | Bug |
| Deliverable | software |
| Date | 2026-12-31 |
| Base | `0aa72a1` (`origin/dev`) |
| Approval Mode | `pre-approved` (Juan Carlos, 2026-12-31). Mandate as quoted in the brief: "approve routine methodology gates yourself and drive work to a tested, validated result; run the whole cycle", and "dale, dale, terminemos lo que tengamos pendiente ... necesitamos sacar un release". It covers no push, PR, merge, tag, release or publish |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Source questions | skipped — supplied by the brief (pre-approved mode); there is no visual source |
| Diagnosis approval | auto-approved (pre-approved mode) |

## Intent

`--dry-run` shows what `update` would do, and changes nothing.

## Problem / Current Behavior

- `runUpdate` calls `execCliSync(install.pm, updateArgs)` with no dry-run check (`bin/akili.js:1806-1808` at `0aa72a1`).
- The help says `--dry-run` will "Show what would happen without writing files" (`bin/akili.js:298`), and `docs/cli.md:252` lists it for `install, update`.
- The following file step does honor the flag, so one run upgrades the package and then prints `(dry-run: no files were written)` (reproduction below).

## Proposed Outcome

`akili update --dry-run` names the package command it would run, previews the file reinstall, says nothing was changed, and exits 0. Without the flag, `update` is unchanged.

## Scope

- The dry-run branch of `runUpdate`, and the startup update check on `update --dry-run` (it makes a request and writes a cache file).
- A regression test, one line of `docs/cli.md`, the stale comment in `test/install-cursor.test.js`, and the CHANGELOG.

## Non-Goals

- `doctor --fix` and `notifications`, which also ignore `--dry-run` (*Blast Radius*).
- Showing which version npm would install: that needs a request.

## Affected Users, Systems, And Specs

Everyone who previews an update with a global or local install. Reported by `archive/2026-12-30-bugfix--known-errors-round4/archive-summary.md`.

## Visual Reference

- Source: None. CLI text only.

## Bug Diagnosis

### Observed Symptom

A preview upgrades (or downgrades) the installed package.

### Reproduction Steps

Safe: a scratch `HOME`, and stub `npm` and `pnpm` first on `PATH` that log their arguments; `list` answers `akili-specs@9.9.9`.

`node bin/akili.js update --dry-run --tool claude` logged:

```text
npm list -g akili-specs --depth=0
npm install -g akili-specs@latest
npm root -g
```

Expected: no `install` or `add` call. Actual: the install call runs, followed by `Package updated successfully via npm.`

With stdout forced to a TTY and `https.get` stubbed, the same command also made one `https.get` call.

### Root Cause (confirmed)

`args.dryRun` is parsed (`bin/akili.js:481`) and passed on to `runInstall`, but `runUpdate` calls the package manager before that and never tests it. Second, smaller cause: `main` runs `checkForUpdates` for every command, so on a terminal `update --dry-run` can fetch and write `~/.akili-specs-update.json`.

### Blast Radius

| Check | Citation as run | Result |
|---|---|---|
| **Already fixed?** | `git log --all --oneline -i --grep="dry-run\|update-dry"` and `git log --all --oneline origin/dev.. -- bin/akili.js` | No fix on any branch. The unmerged commits touch the type check of `latestVersion` only |
| **Live path?** | `main` (`case "update"`) → `runUpdate` → `detectInstallType`: `npx` returns early; `global` and `local` → `execCliSync(install.pm, updateArgs)` | On the path; the reproduction log shows the call |
| **Siblings on the same state** | `grep -n "dryRun" bin/akili.js` | `runInstall`, `installTool` and the copy helpers, `runAgentsDoctor` and `routing` honor it. Plain `doctor --fix` passes `dryRun: false` (`:2116`, `:2146`, `:2157`, `:2180`, `:2211`, `:2356`), and `runNotifications` never reads it. The docs list `--dry-run` for neither: reported, not fixed here |
| **Downstream consumers** | `grep -rn "runUpdate\|checkForUpdates" bin`; `grep -rln "update --dry-run" test docs/cli.md` | Internal callers only; one test comment that describes the bug (`test/install-cursor.test.js`) |

Data and security: a user who asks for a preview gets an unrequested package change. No data is lost.

### Fix Strategy

Return from `runUpdate` before the package call when `args.dryRun` is set, after a file preview through the existing `runInstall`. This has logic, so it is not `/akili-quick`; the LITE gate passes, so `/akili-specify` runs in Bug Mode with the LITE profile.

## Approach Options

| Option | Trade-off |
|---|---|
| **A. Preview branch in `runUpdate`** (recommended) | Smallest; honors the documented meaning |
| B. Refuse `--dry-run` on `update` | Safe, but removes a documented option |
| C. Pass `--dry-run` to npm | Uses the network, and pnpm has no equivalent for `add` that this repository has checked |

## Risks, Dependencies, And Open Questions

- The file preview compares against the package version that is running, not the one npm would install. The output must say so.
- Detection still runs the read-only `npm list`; npm's own log files are outside AKILI's control.
- Depends on: none.

## Success Criteria

The tests prove, with stubs, that `--dry-run` starts no install for either package manager or install type and leaves the file tree identical, and that `update` without it still installs.

## Next Step

```text
/akili-specify bugfix/update-dry-run
```
