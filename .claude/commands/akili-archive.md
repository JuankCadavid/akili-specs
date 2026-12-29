---
name: akili-archive
description: Archive a completed spec task, run the Kaizen retrospective, sync agent guides and CodeGraph, and keep the TRD current.
license: MIT
metadata:
  author: Juan Carlos Cadavid (jcadavid.com)
---

# Archive AKILI-SPECS Spec

Archive a completed AKILI-SPECS spec path, with its full decision trail, after implementation, testing, and validation are done.

> **Recommended model tier:** T5 Fast-Cheap. The Kaizen Learn sub-step (Step 4.2) is a judgment task: if convenient, run it on a T3 Auditor model; otherwise keep the whole command on T5 and keep lessons few.

## Usage

```
/akili-archive <spec-path>
```

**Examples:**

- `/akili-archive changes/add-remember-me`
- `/akili-archive bugfix/login-redirect`
- `/akili-archive enhancements/renewals`

## Arguments

- `$ARGUMENTS` - Relative path under `docs/specs/` that should be archived.

## Output

Move the completed spec folder from:

```text
docs/specs/$ARGUMENTS/
```

to:

```text
docs/specs/archive/YYYY-MM-DD-$SAFE_NAME/
```

Where `$SAFE_NAME` is `$ARGUMENTS` converted to a filesystem-safe flat name by replacing `/` with `--`.

Example:

```text
docs/specs/bugfix/login-redirect/
docs/specs/archive/2026-05-16-bugfix--login-redirect/
```

## Behavior

### Step 0: Load Context

**Model checkpoint:** This phase runs best on **T5 Fast-Cheap**. The project's `## Model Routing` registry (root `AGENTS.md`/`CLAUDE.md`) is a floor, not a ceiling: if the session model is the stronger one, pass silently and flag the stale registry entry for update. Only when the registry's model for this tier is stronger, tell the user in one line and offer to switch at the first approval pause (`/model` in Claude Code, Codex and the Cursor CLI; the model selector on other hosts); under `pre-approved`, only the line. Never block on this or add a pause for it: continuing on the current model is always allowed.

**Token Optimization (Prompt Caching):** read the constitutional baseline documents FIRST, in the exact same order across all sessions, before task-specific files.

1. Confirm `docs/specs/$ARGUMENTS/` exists.
2. Read project-level context ONLY if needed to interpret archive readiness (IN THIS ORDER):
   - root `CLAUDE.md`
   - `AGENTS.md`
   - `docs/prd.md`
   - `docs/ux-ui/design.md` (legacy fallback: `docs/system-design/design.md`)
   - `docs/trd/trd.md` (legacy fallback: `docs/detailed-design/detailed-design.md`)
   - `docs/specs/general-setup/`
3. Read all available files in the spec folder, especially:
   - `proposal.md` if present
   - `requirements.md`
   - `design.md`
   - `tasks.md`
   - `execution.md` if present
   - `test-report.md` if present
   - `validation-report.md` if present
4. Read Kaizen inputs (each only if it exists):
   - `docs/specs/kaizen-log.md` — the `## Active Lessons` digest. Its `## Entries` section is frozen history, never written.
   - the entry files under `docs/specs/kaizen/` — the pending backlog and the recurrence feed (their `## Noted, not a lesson` sections included).
   - the most recent drift report (`drift-*.md`) under `docs/specs/audits/` — a `security-*.md` index is never a drift source. **Most recent** means the highest `Date` header *inside* the `drift-*.md` reports, ties broken by the newest filename in lexical order, never filesystem mtime. A scaffolded `README.md` or `.gitkeep` is not a report.
   - `docs/specs/drift-report.md` — the permanent legacy fallback for the drift source, read only when `docs/specs/audits/` holds no `drift-*.md` file.
   - `docs/specs/quick/quick-log.md` (only if this spec escalated from `/akili-quick`)

### Step 1: Check Archive Readiness

Verify the spec is ready to archive:

- `requirements.md`, `design.md`, and `tasks.md` exist
- all required tasks are marked `[x]`, or incomplete tasks are explicitly accepted as follow-up work
- `test-report.md` exists, or the absence is explicitly accepted
- `validation-report.md` exists, or the absence is explicitly accepted
- no unresolved FAIL findings remain in `validation-report.md`
- WARN findings are either accepted or assigned to follow-up tasks
- when the pre-deploy gate applies (the row is `yes`, or is absent or invalid (per the *Classify rule*) and the change classifies as deployed, per `software-architect/references/pre-deploy-gate.md`), the gate in `validation-report.md` is PASS or WARN; a gate that is FAIL, BLOCKED or absent is not ready, even where a missing report was accepted
- when a `Profile: LITE` spec records `Deployed Surface: no` and its last task closed with `REVIEW_WAIVED`, read *Close* (*Waived last review of a `no`*) and the L7 bullets of *LITE gate* in `software-architect/references/size-routing.md` by path, and classify the change yourself before anything is moved. A wrong or unproved `no` is a FAIL that blocks the archive, even where `validation-report.md` says WARN: change its verdict to FAIL and stop. No accepted finding or accepted risk opens it
- implementation drift is reflected in the AKILI-SPECS docs or execution notes
- if this spec is the **parent** of a spec family (its folder contains a `family.md` manifest), every child row's `Status` must be `done`; if any are not, block the parent archive and name the non-terminal children in the readiness message

If readiness is unclear, stop and ask the user whether to proceed, validate first, or keep the spec active. Under `pre-approved`, Step 1.1 decides first.

### Step 1.1: Decisions under `pre-approved`

The mode comes from the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal. Under `gated`, or with no row, skip this step. Otherwise decide these without asking, and log each in `archive-summary.md` as `auto-approved (pre-approved mode)`:

| Question | Decision |
|---|---|
| `test-report.md` is missing | Accepted when `validation-report.md` gives evidence for every requirement and has no open FAIL or BLOCKED result. Otherwise stop and ask |
| WARN findings | Accepted as the validation report records them |
| This spec's own lesson edits (Step 4.3) | On the apply-capable branch, applied by the `kaizen` skill's *Under `pre-approved`* rule. The mandate is the approval that this command asks for. Off that branch they stay pending, as always |
| Pending items of other specs (Step 4.4) | Not applied and not asked about: give their count and highest severity in one line |
| Commit | After Step 5, commit the archive locally with the `[SPEC:<spec-path>]` prefix: the moved spec folder whole and the other files this run changed, never a push. When one of those other files also holds earlier uncommitted work, stage only this run's part, or leave it out and name it. Name any file of the folder that held uncommitted changes before this run. When a project rule or the user forbids commits on this branch, leave the changes uncommitted and say so in one line |
| Optional tools, such as a CodeGraph index | Named in the report, not asked |

Everything else in Step 1 still stops: a missing required document or `validation-report.md`, an open FAIL, a required task that is not `[x]`, the pre-deploy gate, a wrong or unproved `no`, and a parent spec with open children.

### Step 2: Create Archive Summary

Write the summary (and later the Kaizen entry file) following `cognitive-doc-design`: lead with the outcome, small sections, tables and checklists over prose.

Before moving the folder, create or update:

```text
docs/specs/$ARGUMENTS/archive-summary.md
```

The summary must include:

1. Document Control
2. Original Spec Path
3. Archive Date
4. Final Status
5. Requirements Delivered
6. Files Changed Summary, based on `execution.md` when available
7. Test Evidence Summary
8. Validation Summary
9. Accepted Warnings Or Follow-Ups (when the pre-deploy gate of `software-architect/references/pre-deploy-gate.md` has a `PENDING` control, list each with its check and owner and write `NOT CLEARED for production traffic`; a later clearance records each result in the control's `test-report.md` row and runs `/akili-validate` on the archived path, `archive/<folder>`; a `CLEARED` re-run updates this line)
10. Historical Notes
11. Diagrams: links to the spec's interactive views, and each baseline diagram slot the spec's design made stale as a follow-up (load `diagram-design` only when the spec has a `diagrams/` folder or slot)

### Step 3: Constitution & Graph Sync

Before moving the folder, sync the constitution with what the spec changed:

**Branch gate — items 2, 3, and 4 only.** They write shared files (root and child guides, the TRD), so they write **only on the apply-capable branch**. Resolve Branch Context once, here, by comparing the checked-out branch against the `kaizen` skill's **apply-capable predicate** (Hard Rules › Branch Context, which owns every fallback): the apply-capable branch is the `Integration Branch:` pin of the root guide loaded in Step 0 when it exists, else the default branch. Any other outcome, an unresolved comparison included, counts as a **spec branch**.

**Off the apply-capable branch** (a spec branch, or the default branch while an `Integration Branch:` pin exists), items 2 to 4 find the same edits but write none of them: create no guide, touch no index, do not open `docs/trd/trd.md` for writing. Record each edit as a typed pending item (`Kind: guide-sync`, `factual-sweep`, or `trd-adr`) with the target file, the verbatim 1–3 lines and a severity, in the kaizen skill's schema. Step 4.4 writes them all at once into this spec's entry file under `## Pending Items`, and Step 6 reports them as pending. Items 5 and 6 run on any branch.

1. **Read impact notes:** collect every `## Constitution Impact` block from `execution.md` and the files-changed summary. A diff that clearly introduced a new module or package counts as an implicit note.
2. **Agent guide sync:** For each impacted module:
   - Create or update the child `CLAUDE.md`/`AGENTS.md` when the module's conventions diverge from the root (thin, module-specific, never duplicating root rules).
   - Add or refresh the child's entry in the parent guides' `## Module Guides` index.
   - Update any root-guide statements the change made stale (structure descriptions, module lists, key commands).
   - Follow the inheritance convention of `/akili-constitution` Step 7; if the project has no `## Module Guides` index yet, add it rather than a parallel structure.
   - Off the apply-capable branch: one `guide-sync` item per edit, naming the guide and the exact lines.
3. **Factual-claims sweep of the root guides: runs always, on any branch, even with zero impact notes.** Sweep the root `CLAUDE.md`/`AGENTS.md` for **factual assertions this cycle falsified** (CodeGraph/init status lines, "no code yet"/project-stage claims, stack or command statements, counts and lists) and fix the ones that are now false. Off the apply-capable branch: each one becomes a `factual-sweep` item quoting the stale sentence and its replacement.
4. **TRD & ADR sync:** if the spec's `design.md` decisions or any `## Pivot Record` overturned an architecture decision recorded in the TRD, append the superseding ADR to the TRD's Architecture Overview & Decisions (new `ADR-MMM`, status `accepted`, its Issue citing the pivot/design evidence) and flip the old entry to `superseded by ADR-MMM` in the ADR index. Never edit or delete the superseded entry (`software-architect` ADR profile). Off the apply-capable branch: a `trd-adr` item with the superseding decision text and the identifier of the ADR it supersedes, with **no ADR number of its own**: numbers are allocated at apply time.
5. **Spec family manifest sync:** if this spec is a child listed in a parent's `family.md` (schema in constitution Step 7 item 4 / `docs/specs/general-setup/family.md`; check the spec's `Parent Spec:` row, or the parent folder for a manifest naming this spec's path), flip that child's row `Status` to `done` in the parent manifest before the Step 5 move.
6. **CodeGraph Refresh Hook:** if `.codegraph/` exists in the repository root, recommend a fresh CodeGraph indexing (e.g. `codegraph index`).

### Step 4: Kaizen Retrospective

Before moving the folder, **load the `kaizen` skill and follow its loop contract** over the completed spec: one bounded pass, **Measure → Learn → Standardize → Record**. It reads only files already loaded in Step 0, produces at most 3 lessons and one entry file, and must never block the archive.

#### 4.1 — Measure

Extract the improvement signals of the skill's Measure table from the spec's own evidence.

If every signal is clean, record a one-line **clean run** entry in Step 4.4 and skip 4.2–4.3.

#### 4.2 — Learn

Distill **0 to 3** lessons by the skill's hard rules (root cause and cited evidence; a known root cause becomes a `digest-update` pending item) and classify each target as **Product**, **Methodology** or both.

#### 4.3 — Standardize (branch-gated HITL)

For each lesson, propose exactly one minimal edit (1–3 lines) to the most durable home the skill lists. A Methodology lesson gets no local edit: it, and the upstream half of a dual (Product + Methodology) lesson, is recorded as a `Kind: upstream` pending item on any branch.

What happens to those proposals is decided by the Branch Context of Step 3 and the skill's Standardize phase, which owns the menu and the severity scale. On a **spec branch** every proposal is recorded as a `standardization` pending item with `Status: pending` and still presented to the user for review, while no shared file is touched and no menu fires. On the **apply-capable branch** the approval menu fires and approved edits are applied in this pass (solo fast path). Under `pre-approved`, Step 1.1 applies this spec's own items without that menu. **Every edit outside this spec's own entry file requires that approval (under `pre-approved`, the mandate for this spec's own items), and off the apply-capable branch no such edit happens, approved or not.**

#### 4.4 — Record

Write the retrospective to this spec's entry file, `docs/specs/kaizen/<safe-spec-slug>.md`, by the skill's Record phase and schema: metrics, lessons, `## Noted, not a lesson`, and `## Pending Items` with Step 3's typed items and Standardize's own, also on a clean run. On a re-run, update that file in place, never create a second one. Never write `docs/specs/kaizen-log.md` here: the apply phase on the apply-capable branch is the digest's single writer.

**Apply-capable-branch runs offer the backlog.** On the apply-capable branch, after this spec's own retrospective is recorded, offer the skill's Apply Mode over the **whole pending backlog**: every entry file under `docs/specs/kaizen/` holding pending or deferred items, not only this spec's. State the item count and the highest severity, and run the apply loop if the user accepts; declining leaves every item `pending`. Off the apply-capable branch the offer does not fire: say in one line that the recorded items await the apply phase on `<pinned apply-capable branch name>`, naming that branch by name rather than the phrase "the default branch". Under `pre-approved`, Step 1.1 replaces the offer with a count.

### Step 5: Move Folder

1. Ensure `docs/specs/archive/` exists.
2. Move `docs/specs/$ARGUMENTS/` to `docs/specs/archive/YYYY-MM-DD-$SAFE_NAME/`.
3. If the target folder already exists, do not overwrite it: add a numeric suffix such as `-2` and report the final path.

### Step 6: Report To User

Present:

1. archived source path
2. final archive path
3. final validation status
4. unresolved follow-ups, if any
5. whether the active spec directory is now clean
6. constitution sync summary: guides and index entries written, or the guide, sweep and TRD edits recorded as pending items instead, and whether a CodeGraph re-index is recommended
7. Kaizen summary: metrics, lesson IDs, the entry file path, every pending-item outcome by status (`applied`, `deferred`, `pending`, `superseded`, `upstreamed`), and the upstream report path when this pass wrote one
8. `family.md` update, if this spec is a manifest-listed child: the parent path and the row flipped to `done`

**Context checkpoint:** everything durable now lives in files, so nothing in this session's context is worth carrying forward. If the session has been long, say so in one line and recommend the host's context reset before new work: `/clear` in Claude Code (a fresh session picks up with `/akili-resume` or `/akili-propose`); on another host, name its equivalent only if confirmed. It is the user's command: you cannot run it.

## Error Handling

- Spec path does not exist: report the missing path and stop.
- Required docs missing: ask whether to archive anyway or run the missing command first, also under `pre-approved` (Step 1.1).
- Unresolved FAIL findings: stop, also under `pre-approved`, and recommend fixing or explicitly accepting the risk before archive. Accepted risk never opens the pre-deploy gate or a wrong or unproved `no` (Step 1).
- Moving the folder fails: leave the original in place and report the reason.
- A parent blocked by Step 1's spec family gate: leave its folder in place, name the non-terminal children, and proceed only if the user explicitly overrides at the stop.
- Do not delete spec folders; only move them into `docs/specs/archive/`.
- The Kaizen retrospective must never block the archive. If its inputs are missing or the user declines the menu, write a metrics-only (or clean-run) **entry file** at `docs/specs/kaizen/<safe-spec-slug>.md`, never `docs/specs/kaizen-log.md`, and continue to Step 5.
- **Writable set.** Off the apply-capable branch, this command may write only the spec's own folder (`archive-summary.md` included), its kaizen entry file, and Step 3 item 5's row flip in the parent `family.md`, plus the Step 5 move. Everything else, shared guides and the TRD included, becomes a pending item. On the **apply-capable branch** the set adds the shared files whose edits the user approved through Step 4.3's menu or Step 4.4's backlog offer or through the `pre-approved` mandate (Step 1.1). No approval, no edit, on any branch.

---

## Authorship

AKILI-SPECS methodology by **Juan Carlos Cadavid** — [jcadavid.com](https://jcadavid.com). Licensed under the MIT License.
