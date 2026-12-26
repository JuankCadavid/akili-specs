# Proposal: OpenDesign as a Third Design Alternative

**Answer first:** add a packaged `open-design` skill, one shared design-tools reference, and small edits to three commands, so a spec can use OpenDesign for its mockup the way it uses Stitch or Claude Design today. The recommended order does not change.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/open-design-alternative` |
| Slug | `open-design-alternative` — derived from the brief's branch name |
| Type | Change |
| Deliverable | software (command text, one skill, documentation, tests) |
| Stack (detected) | Node.js CLI (`package.json`) — no packaged skill |
| Approval Mode | `pre-approved (the user, 2026-12-26)`. Mandate: "Routine gates are pre-approved; continue without stopping until implemented, tested, validated, archived and committed locally." |
| Requirement source | The user's written brief. Source questions skipped — supplied by the brief (pre-approved mode); the change has no user interface, so no visual source |
| Base | `origin/dev` @ `5ba88e3` |
| Depends on | none |
| Parallel-safe | no — skill counts and `CHANGELOG.md` are shared with any other skill change |
| Out of bounds | push, PR, merge, tag, release, publish |

## 2. Intent

A user who works local-first, or on material that must not go to a hosted design tool, gets a documented route to a mockup that later phases read as approved visual context.

## 3. Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| 1 | The mockup fallback knows two tools and a hand-written sketch | `.claude/commands/akili-propose.md`, *Mockup Fallback (No Visual Input)*: `stitch-design`, then Claude Design, then self-contained HTML |
| 2 | No shipped file names OpenDesign | `git grep -il "open-design\|opendesign" -- . ':!docs/specs'`: 0 hits at `5ba88e3` |
| 3 | The choice between tools is stated in two places and explained in none | *Mockup Fallback* in the command and *Mockup route* in `design-routing.md` give the order, not when each tool fits |

## 4. Proposed Outcome

- One reference compares the three tools and states the selection rule.
- `/akili-propose` offers OpenDesign; `/akili-specify` and `/akili-validate` read its output.
- An `open-design` skill holds setup, workflow, privacy and output rules for every supported agent.

## 5. Scope

1. `impeccable-bridge/references/design-tools.md` (new), and the *Mockup route* and card in `design-routing.md`.
2. `/akili-propose`, `/akili-specify`, `/akili-validate`.
3. `.claude/skills/open-design/` with its catalog entries, counts and fixtures.
4. `docs/`, `AGENTS.md`, `CHANGELOG.md`, and tests.

## 6. Non-Goals

- No change to Impeccable routing: the direction picker still comes first when an Impeccable skill is present.
- No change to the recommended order: Stitch, then Claude Design.
- AKILI does not install or bundle OpenDesign and adds no entry to `.mcp.json.example`; the right snippet is machine-specific and comes from the app.
- No new command and no CLI behavior change.

## 7. Affected Users, Systems, And Specs

Users of the three commands on all six install targets; `/akili-constitution` changes in one phrase (the *Mockup route* field it scaffolds), so new projects record the same route. Builds on the archived `changes/design-skill-routing`, whose tests stay green except where the skill set they enumerate grows by one.

## 8. Visual Reference

- Source: None. No user interface.

## 9. Requirement Delta Preview

- **ADDED:** the `open-design` skill; the shared design-tools reference.
- **MODIFIED:** Mockup Fallback and Visual Reference in `/akili-propose`; mockup intake in `/akili-specify` and `/akili-validate`; the routing matrix's supporting line, cards and *Mockup route*.
- **REMOVED:** none.

## 10. Approach Options

| Option | Trade-off |
|---|---|
| A. Reference beside the routing matrix, skill holds tool detail (chosen) | One place for the choice, loaded by the skill that already owns routing |
| B. Put the comparison inside `design-routing.md` | That file is loaded for every UI task; the comparison matters only when a mockup is made |
| C. Put it in the `open-design` skill | A peer tool would own the choice between itself and its peers |

## 11. Recommended Approach

Option A.

## 12. Risks, Dependencies, And Open Questions

- OpenDesign moves fast. Facts carry the version they were checked against (0.27.4), and `list_skills` / `list_plugins` stay the authority on what is installed.
- `KZ-changes--archify-diagrams-2` applies: the consumer search for a set change keys on member names and prose, not only on counts.
- No open questions.

## 13. Success Criteria

`npm test` passes with 0 failed and 0 skipped, `npm run verify:cli` lists 46 skills, and the existing order and Impeccable-first tests still pass unmodified.

## 14. Next Step

`/akili-specify changes/open-design-alternative`. Gate: `auto-approved (pre-approved mode)`, 2026-12-26.
