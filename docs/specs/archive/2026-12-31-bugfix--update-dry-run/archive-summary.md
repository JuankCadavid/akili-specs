# Archive Summary: `akili update --dry-run`

**Delivered: `akili update --dry-run` previews an update and changes nothing. Local commits only: not pushed, no PR.**

## Document Control

| Field | Value |
|---|---|
| Original Spec Path | `docs/specs/bugfix/update-dry-run/` |
| Archive Date | 2026-12-31 |
| Branch | `fix/update-dry-run` (base `0aa72a1`) |
| Approval Mode | `pre-approved` (Juan Carlos, 2026-12-31) |
| Final Status | 1 of 1 task; Reviewer PASS; validation **PASS** |

## Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1 | No package install, file write or registry request during a dry run |
| FR-2 | The preview names the exact command and says the package was not updated |
| FR-3 | A real `update` is unchanged |

## Files Changed Summary

`bin/akili.js`, `docs/cli.md`, `CHANGELOG.md`, `test/update-dry-run.test.js` (new), `test/fixtures/update-dry-run/tty-no-network.js` (new), `test/install-cursor.test.js` (comment).

## Test Evidence And Validation

`npm test`: 4451 of 4451, 0 skipped. Pre-deploy gate: PASS, `CLEARED`. No open FAIL or WARN.

## Follow-Ups

- Plain `akili doctor --fix` and `akili notifications` also ignore `--dry-run`. The docs do not list the flag for them. Not fixed here.
- CI on Windows and Node 18 has not run; the new tests skip on Windows.
- Four advisories in `execution.md`.
- 1 kaizen item awaits Apply Mode on `dev` (Medium).

## Historical Notes

Decisions under `pre-approved`: archive committed locally (auto-approved). No ADR, guide edit, family manifest or diagram. A CodeGraph re-index is recommended (`codegraph index`).
