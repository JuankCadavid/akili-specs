# Validation Report: Context Loading Policy

**WARN: 0 FAIL, 0 BLOCKED, 6 findings. Five are fixed. F-1, the real cost and saving, is for JC to decide. Ready to archive.**

## 1. Document Control

| Field | Value |
|---|---|
| Date | 2026-12-29 |
| Validated at | `5279041` against `7ab4d1b`; the fixes came after and were checked on their own by the same auditor (PASS) |
| Auditor | A fresh Opus agent that wrote none of the text |

## 2. Summary

| JC's ask | Result |
|---|---|
| Policy file, links, byte caps | Delivered: policy 7,495 bytes, execute 58,805, specify 62,220 |
| When each phase and role loads in full or by section | Delivered |
| Impeccable loaded in full once | **Partly.** Each spec's first UI task still loads the full set (DD-8, from the earlier approved spec) |
| Later UI tasks skip `craft-floor.md` and `polish.md` | Delivered, once the record is compared and committed and *Established system* holds |
| Methodology references once per run | Delivered; re-read after compaction (DD-2) |
| Compact Reviewer brief | Delivered; the Reviewer may still read further when in doubt (4b) |
| Gates, overrides, LITE, pre-deploy checks intact | Delivered: empty diff on their owner files, no rule lost in trimmed lines |
| Tests | Delivered: 41 |

## 3. Bytes, calculated and not measured

R is the size of the record. No project has one yet, so R is unknown.

| Item | Bytes |
|---|---|
| Avoided per qualifying later UI task | 9,863 − R |
| Policy, per UI spec, over specify, execute and validate | about 13,900 |
| Record, loaded with the whole design file | R per session |

If R were 5 KB, one spec would need about six qualifying later UI tasks to break even. This leaves out what "once per run" saves, which nobody has measured.

## 4. Findings

| ID | Finding | Disposition |
|---|---|---|
| F-1 | The proposal left out the record's cost in every session. A small UI spec can cost more than before | Stated in the proposal. **Open, JC:** let Step 0 skip the record's subsection |
| F-2 | A project without a root `DESIGN.md` writes a record that no later task can use | CHANGELOG says so and names the command |
| F-3 | No budget totals in `execution.md` | Added |
| F-4 | NFR-2 claimed the closed list covers `/akili-validate` | NFR-2 corrected |
| F-5 | Two stale records | Corrected |
| F-6 | Two wording conflicts: the bridge's phase map and one policy row | Corrected, tested |

## 5. Build integrity

After the fixes: suite 4,219 of 4,219; `verify:cli`, `pack:dry-run` and `git diff --check` exit 0.
