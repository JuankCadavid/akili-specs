# Proposal: Trim the context that each phase loads

**The normal route loads 1,163,454 bytes of AKILI rules over five phases. This change cuts about 20 % or more of each phase by removing repeats, loading rare parts on demand and shortening prose. No rule, gate or stop is dropped.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/trim-loop-context` |
| Type | Change |
| Deliverable | software |
| Stack (detected) | Node CLI (`package.json`) → no packaged skill |
| Approval Mode | `pre-approved (JC, 2026-12-29)`: "Approval mode pre-approved (routine gates: recommended option)" |
| Base | `6cad331` |
| Source questions | skipped, supplied by the brief (pre-approved mode) |
| Depends on | `bugfix/full-loop-perf-round3` (archived, same branch) |

## 2. Problem, measured

**Rule text on the normal route** (Standard spec with UI, Claude Code, wrappers present, agent counts of run r4; tokens = bytes / 4). Produced by the script this change ships, run on `6cad331`.

| Phase | Bytes | Tokens | Largest loads |
|---|---|---|---|
| constitution | 270,819 | 67,705 | the command, 152,103; `impeccable-bridge`, 34,171 |
| specify | 170,177 | 42,544 | the command, 62,288; `impeccable-bridge`, 34,171; `design-routing.md`, 20,629 |
| execute | 522,341 | 130,585 | 14 Reviewers × 13,416; 8 Implementers × 14,549; 2 UI Implementers × 34,171 for the bridge; the command, 58,814; `leader.md`, 38,456 |
| validate | 140,978 | 35,245 | `impeccable-bridge`, 34,171; the command, 23,236 |
| archive | 59,139 | 14,785 | `kaizen`, 32,488; the command, 23,222 |

**What r4 really spent** (transcripts of `arm-full-r4`; each loaded byte is charged again on every later call of the same context):

| Part of the 55.6M tokens | Estimate |
|---|---|
| AKILI rule text (commands, skills, references, personas) | 6.2M, 11 % |
| Lists of the host's skills and MCP tools, sent to every main and Implementer session | 9.2M, 16 % |
| The rest: code, spec documents, tool results, output | the remainder |

So a 20 % cut of rule text is worth about **1.2M tokens, 2 to 3 % of a run**. It is worth doing, and it is not the largest lever. The largest one found is outside the rule text: an Implementer starts at about 55,000 tokens and a Reviewer at about 13,000, because the Implementer wrapper has no tool list and so inherits every skill and MCP tool of the machine. In r4 Implementers used only Bash, Read, Skill, Write and Edit. See section 6.

**Where the text is avoidable**

| Finding | Evidence |
|---|---|
| The constitution carries a hook script of about 380 lines that the model reads and then types again | Step 8F, item 1 |
| It carries the hand-written fallback of a step the CLI performs | Step 8C *Fallback* (13,700 bytes), Step 8E *Per tool* (20,388) |
| The same paragraph is repeated in one file or across commands | "No mandate widens pre-approval" is twice in `/akili-execute`; the model checkpoint is written out in every command |
| Rare paths are always loaded | `kaizen` *Apply Mode* (6,990) on every spec branch, the fleet and cross-host parts of `leader.md`, install routes of the bridge |

## 3. Scope

1. A script that measures the bytes per phase at any revision, and a test that keeps each phase under a ceiling.
2. Reductions in the five phase commands, `impeccable-bridge` and its `design-routing.md`, `kaizen`, `leader.md`, `implementer.md`, `reviewer.md` and the two specify references.
3. `pre-approved` rules with no optional question for `/akili-test`, `/akili-resume` and `/akili-audit`.
4. Old sentences that state a default without its later exception, in every file above (the round-3 lesson).

## 4. Non-Goals

- No change to a gate, hard stop, attempt limit, reviewer rule, threshold, or to what a command produces.
- Vendored Impeccable, the other commands, `size-routing.md` and `pre-deploy-gate.md` stay as they are.
- No benchmark run, push or release.

## 5. Approach

| Option | Result |
|---|---|
| A. Only move text into references | Keeps every line, but a normal run still loads most of it |
| **B. Remove repeats, move rare parts, shorten the rest, with a ledger of every changed line (chosen)** | Reaches the goal, and each lost or changed line can be audited |
| C. Rewrite the commands from zero | Smallest text, highest risk of a lost rule |

## 6. Decision left to JC

Give the Claude Code Implementer wrapper a `tools` list, as the Reviewer has. Estimated saving in r4: about 40,000 tokens on each of 130 Implementer calls, **5M tokens or 9 %**, more than this whole change. It is not included because it would remove MCP tools (Figma, CodeGraph, browser) from Implementers in projects that need them.

## 7. Risks

| Risk | Answer |
|---|---|
| A rule is lost while shortening | Line ledger, clause tests kept, Reviewer on another model reads the ledger, validator walks the final text |
| A moved part is not read when needed | Each pointer states its trigger and stops when the file is missing |
| Installed personas in projects become older | The existing `akili doctor --agents --fix` path; stated in the CHANGELOG |

## 8. Success criteria

Each phase about 20 % smaller or better on the same route; `/akili-specify` and `/akili-execute` at least 8,000 bytes under their caps; full suite green; a before and after table.

## 9. Next step

`/akili-specify changes/trim-loop-context`
