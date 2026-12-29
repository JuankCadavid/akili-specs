# Proposal: Context Loading Policy

**One short reference says what each phase and role loads, when, and how much. The project's design file records the craft-floor and `polish` checks, so later UI tasks stop reading those two files.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/context-loading-policy` (slug derived from free text) |
| Type | Change |
| Deliverable | software |
| Stack (detected) | none detected for the change: prompt text and Node tests |
| Approval Mode | `pre-approved (JC, 2026-12-29)`: "approve routine methodology gates and drive straight through specify, execute, test, validate, and archive with local commits only (NEVER git push, PR, merge, tag, release, npm publish, or screencapture)" |
| Source questions | skipped, supplied by the brief |
| Depends on | `bugfix/full-loop-performance-regression` (same branch) |

## 2. Intent

Make the full loop faster and cheaper in tokens without lowering quality. JC's top priority on 2026-12-29.

## 3. Problem

| # | Today | Source |
|---|---|---|
| 1 | Loading rules are spread over three commands, four personas and the bridge. No text says that a methodology reference is read once per run | `akili-execute.md` and `akili-specify.md`, *Reference files*: "Read the named section when its trigger fires" |
| 2 | A later UI task may skip `craft-floor.md` and `polish.md` only when a design file records their checks, and no step records them | `design-routing.md`, *Established system*; W-2 of the previous spec |

## 4. Scope

1. New `software-architect/references/context-loading.md`, linked from `SKILL.md`, `docs/flow.md` and the three commands.
2. `/akili-constitution` Step 4, or the first UI task of a spec that lacks it, records the *Craft and Polish Checks*.
3. Tests for the policy, its links, the caps and the protections.

## 5. Non-Goals

No change to a gate, an override, LITE, the pre-deploy gate, a persona or the vendored Impeccable files. No claim of a measured gain.

## 6. Affected

`/akili-specify`, `/akili-execute`, `/akili-validate`, `/akili-constitution`, `software-architect`, `impeccable-bridge`, their docs pages.

## 7. Visual Reference

None: no UI.

## 8. Options

| Option | Result |
|---|---|
| **A. A policy that names the owner of each rule** (chosen) | One place to look, one definition per rule |
| B. Move every loading rule into the policy | Personas and pinned commands would lose their own rules |
| C. Only close the UI gap | Leaves "once per run" unstated |

## 9. Risks

| Risk | Answer |
|---|---|
| "Never re-read" after compaction means working from memory | The policy says to read again when the text is no longer in context |
| The recorded checks go stale or lose items | A `Source:` value, item counts, one line per item, and a `Compared:` line that only a reviewed task writes |
| The policy itself costs a read | About 7 KB, once per session; two of its sections, three for UI work |

The saving is limited: the two files are 9,863 bytes per later UI task, less the size of the record read in their place. The record is also loaded with the whole design file in each specify, execute and validate session, and the policy costs about 14 KB across the three. A small UI spec can therefore cost more than before (`validation-report.md`, F-1).

## 10. Success Criteria

Every phase and role has a stated load; a later UI task has a reachable path to 1–2 playbooks; caps hold; every protection is unchanged.

## 11. Next Step

`/akili-specify changes/context-loading-policy`
