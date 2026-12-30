# Design: Context Loading Policy

**The policy is an index with owners. Two real rules are new: "once per run", and the record that replaces two Impeccable files.**

## 1. Document Control

| Field | Value |
|---|---|
| Base commit | `7ab4d1b` |
| Design gate | `auto-approved (pre-approved mode)`, 2026-12-29, after judgment-day; see `judgment.md` |

## 2. Surfaces

| # | File | Edit | Requirement |
|---|---|---|---|
| S1 | `software-architect/references/context-loading.md` | New: *Rules*, *Specify*, *Execute*, *Validate*, *Impeccable* | FR-1, FR-4 |
| S2 | `software-architect/SKILL.md` | One routing row | 2a |
| S3 | `akili-specify.md`, `akili-execute.md`, `akili-validate.md` | The *Token Optimization* line gains the pointer; rationale trimmed to pay for it | 2b, NFR-1 |
| S4 | `impeccable-bridge/references/design-routing.md` | *Established system* uses the record; new *Craft and polish record*; a *Record* line under *Design route line* | FR-3 |
| S5 | `impeccable-bridge/SKILL.md` | Authority row, phase-map row, version 2.4 | FR-3 |
| S6 | `akili-constitution.md` Step 4 | The step that writes the record | 3a |
| S7 | `docs/flow.md`, `docs/skills/software-architect.md`, `docs/skills/impeccable-bridge.md`, `docs/commands/akili-constitution.md`, `CHANGELOG.md` | Summaries | 2a, NFR-3 |
| S8 | `test/context-loading-policy.test.js`, `test/context-loading-policy-gaps.test.js`; updated pins and the packaged file count | Tests | All |

## 3. Decisions

| ID | Decision | Why, and what was rejected |
|---|---|---|
| DD-1 | Each row names its owner, and the owner wins | One definition per rule. Rejected: moving the rules out of personas and pinned commands |
| DD-2 | "Once per run" ends when the text leaves the context | A summary after compaction is not the rule. Rejected: an absolute "never re-read" |
| DD-3 | Workers do not read the policy | Their persona and brief already bound what they load; reading it would add cost to every spawn |
| DD-4 | The record lives in `docs/ux-ui/design.md`; `DESIGN.md` copies it when regenerated | The bridge allows one design authority |
| DD-5 | In a project without a current record, the spec's first UI task writes it | It reads both files anyway. The authority changes only through the constitution or an approved spec |
| DD-6 | A record is current by its `Source:` value, its item counts and a `Compared:` line | One check per spec, without opening the two files. A vendored copy marked modified, or a copy with no version, is never current. Known limit: a user-installed copy edited under the same version is not detected. Rejected: hashes in a project document; trusting the constitution's review to compare dozens of items |
| DD-7 | A missing policy file does not stop a command | An older install has the owners' rules and loses nothing |
| DD-8 | The first UI task of each spec still loads the full set | It is the base that *Established system* needs, and it is approved text of the previous spec |

## 4. Premise Ledger

7 rows, 1 `UNVERIFIED`.

| ID | Class | Claim | Citation as run | Impact |
|---|---|---|---|---|
| P-1 | existence | No step records the craft-floor or `polish` checks | `grep -n craft` over the bridge and `akili-constitution.md`: no recording step | High |
| P-2 | data-env | `craft-floor.md` is 4,027 bytes, `polish.md` 5,836 | `wc -c` | Medium |
| P-3 | data-env | The commands are 58,815 and 62,272 bytes; drafted, 58,805 and 62,220 | `wc -c`; the draft script | High |
| P-4 | existence | Personas already bound worker reads, and say "Already read, unchanged: not read again" | `implementer.md`, `reviewer.md` item 1 | High |
| P-5 | consumer | The first draft trips the closed list of `trim-commands`, the packaged file count, the 3c clause test and two version assertions | 2,025 related tests on a copy: 9 failures; 1 was a wording collision, since fixed, and 2 need a git checkout | Medium |
| P-6 | live-path | `/akili-specify` follows the bridge's phase map for UI work, so a phase-map row reaches it without a command edit | `akili-specify.md` Step 2.1, "follow its phase map" | High |
| P-7 | other | The policy makes the loop faster | `UNVERIFIED — confirm at source before relying on it`. Settled by: JC, benchmark rerun | High |

## 5. Reversion challenge

Later UI tasks stop reading two files. What breaks if the record is thin? A check is missed. Covered: the item-by-item comparison before first use, by an Implementer and a Reviewer who both have the two files, the counts, the `polish` pass, the detector at test and validate, and the fallback to the files.

## 6. Budget

| Row | Estimate |
|---|---|
| Tasks | 2 |
| Authored lines | 110 |
| Review rounds | 4 |
| Test lines | 300 |
| Prose lines | 30 |
| Copied lines | 0 |

Rollback: revert the commits.
