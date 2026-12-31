# Tasks: `akili update --dry-run`

One task. Gate over the three documents: auto-approved (pre-approved mode), 2026-12-31.

## [ ] T1: Preview an update without running it

| Field | Value |
|---|---|
| Size | S |
| Dependencies | none |
| Requirements | FR-1 (1a, 1b), FR-2 (2a), FR-3 (3a, 3b), G4.3 |
| Design | DD-1 to DD-5 |
| Review | `full` — it changes what a published CLI flag does |
| Skills | `systematic-debugging`, `tdd` |

**Scope**

- `Backend route: none — project conventions` (Node.js CLI); test-first.
- `bin/akili.js`: DD-1, DD-2 and DD-3. Nothing else in the file.
- `test/update-dry-run.test.js` (new), written first, against stub `npm` and `pnpm` that log every call, with `HOME` and the working folder in a scratch folder. No test may reach the network or a real package manager.
- `test/install-cursor.test.js`: the header comment that says `update` does not honor `--dry-run` (comment only).
- `docs/cli.md`: the `--dry-run` row for `install, update`.
- `CHANGELOG.md`: one entry under `[Unreleased]` → `### Fixed`, with no performance claim.

**Tests**

1. Dry run, for each of npm global, npm local, pnpm global and pnpm local: the log holds only `list` calls; the scratch tree is unchanged (paths, types, contents, modification times) with an outdated, an edited and a retired entry present; exit 0; the preview text of 2a, with the exact command.
2. Dry run on an empty target: nothing is created.
3. Dry run with a forced TTY and a stubbed `https.get`: no request, no cache file. Control in the same test: a real `update` does make the request.
4. Real update, for the same four installs: the exact install command is logged once, files are written, the Update Summary is printed.
5. No install found: the existing message, with and without the flag, and no install call.

**Verification**

- `node --test test/update-dry-run.test.js test/known-errors-round4-cli.test.js test/known-errors-round4-docs.test.js test/install-cursor.test.js`
- `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`
- Last re-run by the Leader: `npm test`, and the G4.3 scan.

| Field | Value |
|---|---|
| Falsifier | (1) Remove the early return of the dry-run branch: test 1 must fail on the call log. (2) Remove the DD-3 condition: test 3 must fail on the request log |
| Red run | Observed at `0aa72a1` with logging stubs: `update --dry-run --tool claude` logged `npm install -g akili-specs@latest`; with a forced TTY it logged `https.get` |
| Disqualifier | A test passes although the stub was not the `npm` that ran (its log is empty), or a real `npm` or the registry was reached |
| Consumers | `test/known-errors-round4-cli.test.js` (drives `update`), `test/known-errors-round4-docs.test.js` (reads `docs/cli.md` and the help), `test/install-cursor.test.js` (comment) |

**Done criteria**

- [ ] The new tests failed on the behavior before the fix, with the red quoted, and pass after it
- [ ] Both falsifiers ran on the final code, with each red quoted
- [ ] Every scenario has a passing test
- [ ] The verification commands pass
