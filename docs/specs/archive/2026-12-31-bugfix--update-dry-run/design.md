# Design: `akili update --dry-run`

**`runUpdate` returns from a preview branch before the package call. `main` skips the startup version check for the same command.**

## Decisions

| ID | Decision | Implements |
|---|---|---|
| DD-1 | `runUpdate` works out the package command first. With `args.dryRun` it prints that command as not run, then calls the existing `runInstall(args)` with `force` set, as a real update does, prints an Update Summary marked as a dry run, and returns. The package call, `resolveInstalledPackageDir` and the changelog are not reached | FR-1 "the only package-manager command that runs is the read-only `list`"; FR-2 |
| DD-2 | The dry-run text states that the package was not updated and that the file preview comes from the running version. It prints no `Verify:` command, since nothing was changed | FR-2 "MUST say that the package was not updated" |
| DD-3 | `main` does not call `checkForUpdates` for `update` with `--dry-run`. A real `update` and every other command keep it | FR-1 scenario 1b; FR-3 "the startup version check still runs" |
| DD-4 | The `npx` branch stays first and unchanged | FR-3 scenario 3b |
| DD-5 | Detection keeps `npm list` / `pnpm list`: without it the preview cannot name the command. npm may write its own log or notifier files; AKILI writes none | FR-1 |

Rejected: passing `--dry-run` to npm (uses the network), refusing the flag (removes a documented option).

Clause walk: 5 rows walked, 0 fixed. Judgment-day: skipped (LITE profile). Reversion challenge: not triggered; the only thing removed is a check that is skipped on one command, with no delivered dry-run behavior behind it.

## Premise Ledger

Premises: 5 verified, 0 `UNVERIFIED` (High 0, Low 0).
Blast-radius triggers: `live-path`.

| # | Claim | Class | Citation (as run) | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | `update` reaches `runUpdate`, and only `global` and `local` reach the package call | live-path | `main` `case "update"` `bin/akili.js:3735` → `runUpdate` `:1778` → `npx` returns `:1785-1790` → `execCliSync` `:1807` | `0aa72a1` | DD-1, High | — |
| P-2 | `runInstall` with `dryRun` writes nothing | existence | Stub run of `update --dry-run --tool claude`: 0 files in the scratch home after it; writers guarded per `grep -n "args.dryRun" bin/akili.js` | `0aa72a1` | DD-1, High | — |
| P-3 | The startup check makes a request and can write the cache on a terminal | existence | `checkForUpdates` `bin/akili.js:3155` → `getLatestVersion` → `writeUpdateCache`; one `https.get` logged with a forced TTY | `0aa72a1` | DD-3, Low | — |
| P-4 | `runUpdate` and `checkForUpdates` have one caller each | location | `grep -rn "runUpdate\|checkForUpdates" bin`: `:3736`, `:3719` | `0aa72a1` | DD-1, DD-3, Low | — |
| P-5 | No unmerged branch fixes this | existence | `git log --all --oneline origin/dev.. -- bin/akili.js` and `git log --all --oneline -i --grep="dry-run\|update-dry"`: no such commit | `0aa72a1` | The spec, High | — |

## Pre-deploy mechanism and release step

- G4.3: a secret and account-identifier scan of the diff and of the `npm pack --dry-run` file list. The other 14 controls are N/A in `requirements.md`.
- **Release step (owner only):** publishing the version that holds this fix, after the LITE close, by `docs/release-checklist.md`. It is not a task.

## Budget

| Row | Estimate |
|---|---|
| Tasks | 1 |
| Authored lines | 35 |
| Review rounds | 2 |
| Test lines | 200 |
| Prose lines | 10 |
| Copied lines | 0 |
