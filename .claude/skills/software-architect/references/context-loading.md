# Context Loading Policy

**Load each file once, when a rule asks for it, and only the part that rule names.** The commands, personas and skills own the rules; each row names its owner.

The session that runs a command reads *Rules*, its own phase section and, for UI work, *Impeccable*, once, at its first step. Workers do not: their persona and brief say what to load. If this file cannot be read, use the command's own rules.

## Rules

1. **Whole or section.** Whole: the baseline and spec documents a command's Step 0 lists, a persona its reader runs on, and the `SKILL.md` of a skill whose trigger fired. Everything else by the named section or reference, never a whole reference folder.
2. **Once per run.** A run is one command in one session. Read a methodology reference (`software-architect/references/*.md`) when its trigger first fires. For later tasks use what is in context.
3. **Read it again when** the file changed, another section is needed, or you must quote its exact words. After compaction, or in a cleared or resumed session, first read these rules again, and every section whose trigger already fired for the open work. A summary is not the rule: never work from memory.
4. **A new worker starts empty.** A file the Leader read is not in a worker's context. The brief gives the path and section, or the worker does not have the rule.
5. **The gate wins.** Where this file and an owner differ, the owner's text applies. In doubt whether a section applies, read it.
6. **Reading less never means checking less.** These stay as their owners state them: the non-author evidence re-run and the pre-review gate; the Reviewer on a different model, the review-skip conditions and every review-always override; the LITE gate and its Reviewer; the pre-deploy gate and the deploy target check; the detector, the `polish` pass and every check in a task's Verification; the 3-attempt ceiling, the hard stops and the user's approvals.

## Specify

| Loaded | When | How much | Owner |
|---|---|---|---|
| Baseline documents, related specs | Step 0 | Whole, in the listed order; of the kaizen log only *Active Lessons* | `/akili-specify` Step 0 |
| `size-routing.md` | Before drafting, every spec | *Routes*, *LITE gate* and the matching *Specify cases* row; for a LITE spec also the sections *LITE Profile* names | *LITE Profile* |
| `pre-deploy-gate.md` | Every spec, before the `Deployed Surface` row is recorded | *When it applies*; the rest only when the row is `yes` | *Deployed Surface Mode* |
| `specify-modes.md` | The spec records `Deliverable: video`, `AI Agent: yes` or `Deployed Surface: yes` | The section of that mode | The mode's paragraph |
| `specify-premise-ledger.md` | Phase 2 starts | *Premise Ledger* | Step 2.2 |
| `specify-verification.md` | Step 3.2 starts | *Falsifiability*; *Bundling* only when set-up work is joined or split out | Step 3.2 |
| `software-architect` | An architecturally significant design | `SKILL.md`, then only the references its routing table matches | Step 2.1 |
| `impeccable-bridge` and Impeccable | The work has UI impact | *Impeccable* below | Step 2.1 |
| Any other skill or reference | The step that names it | As that step says | That step |

## Execute

| Role | Loaded | When | How much | Owner |
|---|---|---|---|---|
| Leader | Baseline and spec documents | Step 0 | Whole, in the listed order; `execution.md` bounded | `/akili-execute` Step 0 |
| Leader | `leader.md`; worker personas | Step 0 | Whole; a worker persona only when that role has no wrapper | Step 0 |
| Leader | `execute-exceptions.md`, `execute-hosts.md` | A trigger fires | The named section, once per run, not once per task | *Reference files* |
| Leader | `size-routing.md` | Step 0, when the spec has a `Profile` row | The sections *LITE Profile* names | *LITE Profile* |
| Leader | `pre-deploy-gate.md` | A task deploys or changes a deployed environment, or the row is absent or invalid | *Traffic*, *When it applies* | Step 2.1, *Deploy target check* |
| Leader | `pre-deploy-gate.md` | The last task of a LITE spec | What those sections ask for | `size-routing.md`, *Live software* and *Close* |
| Implementer | Root guides; TRD, UX/UI design and spec | Task start | Guides whole; the rest at the sections the brief names, or by the persona's section lookup | `implementer.md` item 1 |
| Implementer | Skills | Before writing code | `SKILL.md` of each assigned skill, then only the reference the task needs | `implementer.md` item 1 |
| Implementer | Impeccable | A UI task | What the brief names, by the *Impeccable* table | `design-routing.md`, *Build route* |
| Reviewer | The brief | In the spawn message | Requirement IDs, changed files, verification summary with each falsifier's red, and pointers with path, heading and line range | Step 2.3 |
| Reviewer | The diff and the cited sections | First | The diff, then each cited section at the source | `reviewer.md` item 1 |
| Reviewer | `pre-deploy-gate.md` | The last review of every LITE spec, a `no` included | The *Classify rule*, and what *Live software* adds | `size-routing.md`, *Execution* and *Live software* |
| Reviewer | Anything else | The diff and sections do not settle a question | By range or graph lookup. This limits the reading, never the audit | `reviewer.md` item 1 |
| All | Any other skill or reference | The step that names it | As that step says | That step |

## Validate

| Loaded | When | How much | Owner |
|---|---|---|---|
| Baseline, spec and test report | Phase 0 | Whole, in the listed order; recorded evidence is reused, not derived again | `/akili-validate` Phase 0 |
| `pre-deploy-gate.md` | The *Deployed Surface row* rule asks for it | Whole, once; Phase 4 uses the same read | Phase 0 |
| `size-routing.md` | A LITE spec records `no` and its last task closed with `REVIEW_WAIVED` | *Close* and the L7 bullets of *LITE gate* | Phase 0 |
| `impeccable-bridge`; Impeccable's `critique` and `audit` | A UI design review | Each once per run; both reviews still run on every screen in scope | Phase 5 |
| Any other skill or reference | The step that names it | As that step says | That step |

A validator is a new session. It never relies on what the Leader or a Reviewer had loaded.

## Impeccable

"In full" means Impeccable's `SKILL.md`, the guide of the page mode, `craft-floor.md` and `polish.md`. It never means the whole reference folder. With skill source `missing`, use the bridge's fallback instead of this table.

| Moment | Load |
|---|---|
| The design system is established (`/akili-constitution` Step 4) | In full, once, plus `init` or `document` when it runs. Record the tokens, then the craft-floor and `polish` checks, in `docs/ux-ui/design.md` |
| `/akili-specify` with UI impact | `SKILL.md`, the page mode's guide, and what the *direction* row of the design routing matrix names |
| First UI task of a spec | In full, plus the playbooks its `Design route:` names |
| Later UI task, *Established system* holds, and the brief names a current record | Only its 1–2 playbooks, the record's section and, on native, the platform reference |
| Later UI task, *Established system* holds, no current record named | Its 1–2 playbooks, `craft-floor.md` and `polish.md` |
| Later UI task, a condition of *Established system* fails | In full, plus its playbooks |
| `/akili-validate` | `critique` and `audit` |

The record, who writes it and when it is current: `impeccable-bridge` → `references/design-routing.md` → *Craft and polish record*.
