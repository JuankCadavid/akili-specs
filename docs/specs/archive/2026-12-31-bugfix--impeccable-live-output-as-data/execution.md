# Execution: Impeccable live output is data

## Baseline

`npm test` on `0aa72a1`: 4,439 tests, 4,439 pass, 0 fail, 0 skipped. `verify:cli` and `pack:dry-run` pass.

## T1

| Item | Record |
|---|---|
| Commit | `5a999e9` |
| Implementer / Reviewer | Claude Sonnet / Claude Opus |
| Attempts | 2 of 3 |
| Attempt 1 | Red run: 23 new or changed assertions failed. After the change, suite 4,462 of 4,462. **FAIL**, two issues |
| Issue 1 | The bridge's *Verify* step hashed `live.md` with no exemption for `A1`, so every clean install would read as modified |
| Issue 2 | The sync missed an existing rule when its heading ended in a space or CR, or its text sat under another heading |
| Attempt 2 | Red run: 5 failed. After the fix, **PASS**. The Reviewer followed *Verify* on the shipped folder: no modified file; an altered `A1` gives one |
| Falsifiers | Block removed from `live.md`: 9 failures in the vendor test. Insertion removed from the script: 2 failures in the sync test. Run by the Implementer |
| Evidence re-run (Leader) | `npm test`: 4,469 tests, 4,469 pass, 0 fail, 0 skipped. `verify:cli`, `pack:dry-run`, `git diff --check`: pass |
| Budget | Script +72 lines gross at attempt 1, under the tripwire of 120. Tests ran past the estimate of 150 |
| Files beyond the task list | `README.md`: it still called the skill unmodified (FR-2 2a) |

### Advisories (recorded, not acted on)

- `live.md` and `generate.md` still say that tool `_instructions` win over the file. The rule names and overrides that, but the texts disagree.
- `critique.md` runs `live-server` without loading `live.md`. It does not start live mode.
- *Verify* reports no modified file when `A1` was removed from an installed copy.
- `/akili-specify` loads 157,650 bytes, exactly its ceiling: the next byte in a counted section fails `test/phase-load.test.js`.
- A second anchor heading that ends in a space is not counted as a duplicate by the sync. The rule still lands before *The contract*.
- No test guards the Grok warning.
