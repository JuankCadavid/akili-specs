---
name: kaizen
description: "Trigger: kaizen, retrospective, continuous improvement, mejora continua, /akili-archive Kaizen step, apply pending kaizen standardizations, kaizen apply, aplicar estandarizaciones kaizen. Run the bounded two-phase Kaizen loop: Measure → Learn → Standardize → Record on any branch, then apply the pending backlog on the apply-capable branch."
license: MIT
metadata:
  author: Juan Carlos Cadavid — jcadavid.com
  binding: core
  version: "2.2"
  inspired-by: "Kaizen Institute glossary (kaizen.com), 'El Método Kaizen' (small-steps approach, Robert Maurer), 'Emprendiendo Kaizen' (INTI, 2019, ISBN 978-950-532-415-6)"
---

# Kaizen — The AKILI Continuous-Improvement Skill

Kaizen (改善, *kai* = change, *zen* = better) is continuous improvement through small, disciplined steps: every archived spec must leave the project, and the methodology itself, slightly better than it found them.

## Activation Contract

Load this skill when:

- `/akili-archive` reaches its **Kaizen Retrospective** step (the primary, automatic trigger),
- the user explicitly requests a kaizen retrospective / continuous-improvement pass over a spec or project, or
- **Apply Mode**: the user asks to *apply pending kaizen standardizations* ("kaizen apply", "aplicar estandarizaciones kaizen"), or `/akili-archive` finishes a retrospective on the apply-capable branch and offers the pending backlog (under `pre-approved` it only counts it).

The loop runs in two phases with two different homes:

| Phase | Runs where | Writes |
|---|---|---|
| **Retrospective** (Measure → Learn → Standardize → Record) | any branch | the spec's own entry file under `docs/specs/kaizen/` |
| **Apply** (the pending backlog) | runs only on the **apply-capable branch** (Branch Context) | HITL-approved shared files, the digest, and status flips in entry files |

Apply Mode is **standalone**: no spec argument, no active archive, over the whole pending backlog. Off the apply-capable branch it declines in one line naming that branch, its pinned name when the `Integration Branch:` pin exists, otherwise the resolved default branch ("Apply Mode runs only on `<apply-capable branch>` — see Branch Context; the pending backlog stays recorded and is re-offered there"), and does nothing else. No separate kaizen command exists.

The retrospective is **bounded**: one pass, at most 3 lessons, one entry file. It must never block the archive or any other command that invoked it.

## Philosophy → Engineering Mapping

Use this vocabulary in reports: **PDCA** (the spec plans, execute and test do, validate and **Measure** check, **Standardize** acts); **MUDA**, waste (rework, pivots, token waste, stale docs, quick-escalations), which Measure hunts; **Jidoka**, stopping the line at a defect (a test kept red on `PRODUCT_BUG`, a HALT on `FATAL_FAIL`); **Gemba**, real facts from the actual artifacts, never speculation; **LUP**, one lesson in one digest row. The Learn step asks: *"What is the smallest rule that would have prevented this rework?"*

## The Loop Contract

Run the four phases in order. Beyond what the invoking command already loaded, read only the drift report (phase 1), and the digest and the entry files under `docs/specs/kaizen/` (phase 2).

### 1. Measure

Extract improvement signals from the spec's own evidence:

| Signal | Source |
|---|---|
| Reviewer FAIL rework attempts, HALTs, FATAL_FAILs | `execution.md` task entries |
| Pivots | `execution.md` `## Pivot Record` blocks |
| PRODUCT_BUG findings | `test-report.md` |
| Severe judgment-day findings | `design.md` / specify review notes, if recorded |
| Validation FAIL / WARN counts | `validation-report.md` |
| Escalations from `/akili-quick` into this spec | `docs/specs/quick/quick-log.md`, if applicable |
| Drift attributable to this spec | the most recent `drift-*.md` report in `docs/specs/audits/`, legacy `docs/specs/drift-report.md` as fallback |
| Tasks closed under `REVIEW_WAIVED` (by flag) | `execution.md` `## REVIEW_WAIVED` blocks — `inline` / `same-model` = no exercised gate; `degraded-pair` = exercised, noted |
| Tasks closed under `REVIEW_SKIPPED` (by task) | `execution.md` `## REVIEW_SKIPPED` blocks — each task's predicate evidence (Review intensity, Step 2.3) |
| Escaped defects (§3) | a defect found after a task closed (at `/akili-test`, `/akili-validate`, a later task, the closure gate, or HITL) in a task carrying a `REVIEW_SKIPPED` record: `test-report.md`, `validation-report.md`, `execution.md`, closure gate output, HITL notes |

**Most recent report** means the highest `Date` header *inside* the `drift-*.md` files (a `security-*.md` index is not a drift report), ties broken by the newest filename in lexical order, never filesystem mtime. A scaffolded `README.md` or `.gitkeep` is not a report: fall back to legacy `docs/specs/drift-report.md` only when the directory holds **no `drift-*.md` file**. A missing drift source is a blank row, not a blocker.

If every signal is clean (zero rework, no pivots, no product bugs, no severe findings, no `REVIEW_WAIVED` waiver flagged `inline` or `same-model`, and no escaped defect in any task carrying a `REVIEW_SKIPPED` record), write a one-line **clean run** entry file in phase 4 and skip phases 2–3. A `REVIEW_SKIPPED` record with no escaped defect against it is routine and does not by itself break the clean read.

### 2. Learn

First load the recurrence inputs: the `## Active Lessons` digest **and** every entry file under `docs/specs/kaizen/`, including their `## Noted, not a lesson` sections.

Then distill **0 to 3** lessons. Hard rules:

- Every lesson names a **root cause** (apply 5W1H) and cites its evidence, file + section, e.g. `execution.md — Task 4, attempts 1–2 (Violated Rule: design.md#tokens)`.
- Generic lessons are banned ("write better tests", "be more careful"). A lesson must change what a future command concretely does.
- Prefer **zero lessons** over filler.
- Sub-threshold signals go under `## Noted, not a lesson` in the entry file: later retrospectives read them for recurrence.
- A root cause that already exists, in the digest or in another entry file, under **either** ID grammar (legacy `KZ-###` or `KZ-<safe-spec-slug>-<n>`), is not duplicated. Record a **`digest-update` pending item** instead: `Target` = that `KZ-id`, `Severity` = the raised severity, `Edit` = the digest change (this spec added as a source, plus the recurrence note). It is merged at apply time, never written live to the digest from any branch.
- Classify each lesson's **target**:
  - **Product** (default): the root cause lives in this project — its guides, templates, design tokens, or personas.
  - **Methodology**: the root cause is AKILI itself — an ambiguous command step, a template gap, a missing skill.
  - **Product + Methodology** (dual): the lesson fixes this project *and* names nothing project-specific — no stack, domain, or local convention. Propose the local edit **and** the upstream.

### 3. Standardize (branch-gated HITL)

For each lesson, propose **exactly one** minimal edit (1–3 lines) targeting the most durable home:

- root `CLAUDE.md` / `AGENTS.md` (or a child module guide) — behavioral rules
- `docs/specs/general-setup/` templates — spec-authoring rules
- `docs/ux-ui/design.md` — missing tokens or visual rules
- `.agents/` personas — harness-role rules (append-only, never rewrite)
- **Methodology lessons:** no local edit. Record a `Kind: upstream` pending item (`Target: methodology`, `Edit` = the proposed upstream text) in the entry file, on any branch, and still present the proposal to the user.
- **Dual (Product + Methodology) lessons:** both: the local edit follows the branch gate below, *and* the upstream half is its own `Kind: upstream` pending item, however the local edit resolves.

Assign a severity: **High** = caused a HALT, pivot, or PRODUCT_BUG; **Medium** = caused rework or a severe finding; **Low** = friction only.

Then resolve **Branch Context** (Hard Rules). It decides whether each proposed edit is *written* or *recorded*:

| Branch Context | What Standardize does |
|---|---|
| **Spec branch** (or unresolved) | Record every proposed edit as a pending item (`Kind: standardization`, `Status: pending`) with its exact target and verbatim text. **Present the lessons and their proposed edits to the user anyway**, and say in one line that they await the apply phase on the apply-capable branch. No HITL apply menu fires. No shared file is edited: not a persona, guide, template, design doc, TRD, or the digest. |
| **Default branch, while an `Integration Branch:` pin exists** | The same as a spec branch; the one-line note names the pinned integration branch instead of saying "the default branch". |
| **Apply-capable branch** (the pinned integration branch when the pin exists, otherwise the default branch) | Run the HITL menu below and apply approved edits in this pass (solo fast path), then stamp each item's `Status` in the entry file. Under `pre-approved`, the rule below replaces the menu. |

The menu, on the apply-capable branch:

1. **Apply all** — make every proposed edit in this pass
2. **Apply selected** — user picks by lesson ID
3. **Defer all** — record the proposals as `deferred`; they stay in the backlog and are re-offered at every later apply pass
4. **Type something** — adjust a proposal before applying

Recommend option 1 when any High-severity lesson exists, otherwise option 3. Writing the entry file is automatic; **every edit outside the entry file requires this approval**, or the `pre-approved` mandate below. Off the apply-capable branch no such edit happens at all, approved or not.

**Under `pre-approved`** (the spec's `Approval Mode` row), on the apply-capable branch, no menu fires. The mandate is the approval for this spec's own items, and for no other. Apply all of them, whatever their severity: run Apply Mode over these items only, with no menu, and note `auto-approved (pre-approved mode)` in the entry file. Two different edits of one file are both applied when they do not contradict each other. The closing report names an upstream report as a file still to be sent. Leave an item `pending`, with its reason and without a question, when the probe cannot settle it, when it contradicts another edit of the same target, another spec's pending item included, or when it would remove or weaken a rule, a check, a review or an approval. The Branch Context gate is unchanged.

Standardize decides; Record writes. The pending items composed here, or the statuses of the edits applied here, land in the entry file in phase 4, in one write.

### 4. Record

Write the retrospective to `docs/specs/kaizen/<safe-spec-slug>.md` — one file per spec, outside the spec folder so it survives archiving:

1. Derive the filename from the spec path with the archive's `$SAFE_NAME` rule (`/` → `--`): `changes/feature-a` → `changes--feature-a.md`. **No date prefix.**
2. Re-run detection is an **exact-name existence check** on that path, never a glob. If the file exists, update it in place; never create a second file for the same spec.
3. Create `docs/specs/kaizen/` if it does not exist.
4. Never prepend to `## Entries` and never touch `## Active Lessons` in `docs/specs/kaizen-log.md`: the first is frozen, the second belongs to the apply phase.

#### The entry file

```markdown
# Kaizen Entry — changes/feature-a

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/feature-a` |
| Date | 2026-08-21 |
| Branch | feat-a |
| Archive Run | 1 |
| Approval Mode | gated |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 8 | tasks.md |
| Reviewer FAIL rework attempts | 3 (Task 4 x2, Task 7 x1) | execution.md |
| HALTs / FATAL_FAILs | 0 | execution.md |
| Pivots | 1 (Task 5 — storage approach) | execution.md — ## Pivot Record: Task 5 |
| PRODUCT_BUGs | 1 (resolved) | test-report.md |
| Judgment-day severe findings | 2 | design.md review notes |
| Validation FAIL / WARN | 0 / 2 | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |

## Lessons

- **KZ-changes--feature-a-1 — Empty-state tokens were missing from the design phase.** (Product, Medium)
  - Root cause: `design.md` specified list components without empty-state tokens, so the
    Implementer improvised styles and the Reviewer failed Task 4 twice on token compliance.
  - Evidence: execution.md — Task 4, attempts 1–2 (Violated Rule: design.md#tokens).
  - Standardization: → P1

## Noted, not a lesson

- Two validation WARNs on copy tone — below the lesson bar; feeds the recurrence check.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | standardization |
| Target | `docs/specs/general-setup/design.md` |
| Edit | Add an empty-state token check to the Design Impact checklist. |
| Severity | Medium |
| Status | pending |
```

A clean run keeps the same shape with the Metrics table and a one-line statement in place of `## Lessons`.

**Lesson IDs** are `KZ-<safe-spec-slug>-<n>`, with the same `$SAFE_NAME` slug as the filename. Existing `KZ-###` IDs are never renumbered and stay valid targets for recurrence; new lessons never use that counter.

**`Kind` values** — one schema covers every write a spec branch defers:

| Kind | Origin |
|---|---|
| `standardization` | A lesson's proposed edit (phase 3) |
| `digest-update` | A recurrence of an existing lesson (phase 2) — `Target` is the `KZ-id`, not a file |
| `guide-sync` | `/akili-archive`'s agent-guide sync, deferred from a spec branch |
| `factual-sweep` | `/akili-archive`'s factual-claims sweep, deferred from a spec branch |
| `trd-adr` | `/akili-archive`'s TRD & ADR sync — the superseding decision text, carrying **no ADR number** (numbers are allocated at apply time) |
| `upstream` | A Methodology lesson's proposed edit to the AKILI methodology repository, or the upstream half of a dual lesson. `Target` is the literal `methodology`; `Edit` is the proposed upstream text. Recorded by Standardize on any branch |

**`Status` values:**

| Status | Meaning |
|---|---|
| `pending` | Awaiting an apply pass — the default on a spec branch |
| `applied (date)` | Written by an apply menu, with the date it was applied |
| `rejected (reason)` | Declined by the user; the reason is recorded so it is not blindly re-proposed |
| `deferred` | The user chose **Defer** in an apply menu (solo fast path included): the item stays in the backlog, keeps being counted by `/akili-resume`, and is re-offered at every later apply pass. Deferral is a visible postponement, never a terminal state |
| `superseded (reason)` | The re-verify probe refuted the item's premise at apply time; closed without writing; the reason names what changed and, when known, which spec changed it |
| `upstreamed (date, report)` | Collected into the named upstream report; closed on the project side. Terminal for `upstream` items only |

## Apply Mode — Working the Pending Backlog

On the apply-capable branch, or when the user asks to apply pending items, read `references/apply-mode.md`, sections *Apply Mode* and *Kaizen Log Format*, before applying anything. If the file cannot be read, leave every item pending and say so.

## Hard Rules

### Branch Context

Every write decision turns on one question: **which branch, if any, is apply-capable right now?** Resolve it once per run, with plain `git` only.

1. **Current branch:** `git rev-parse --abbrev-ref HEAD`.
2. **Default branch — the pin first.** The `Default Branch:` line in the constitution summary of the root `AGENTS.md` / `CLAUDE.md`. In a pinned project the resolution ends here.
3. **No pin (legacy projects):** `git symbolic-ref refs/remotes/origin/HEAD --short`, stripping the leading `origin/`. The ref is unset in many clones: on an error, fall through quietly.
4. **Still unresolved — the unique `main`/`master` rule.** Among local and `origin/` branches, if exactly one of `main` or `master` exists, that is the default branch. If **both** exist, the result is *unresolved* — never guess.
5. **Integration Branch: pin, and nothing else.** The `Integration Branch: <name>` line in the same summary block is the **sole source**: no branch-name heuristic (`develop`, `staging`, …), no ref lookup, no merge-history inference. A missing pin means `integration` cannot occur.
6. **Context value:** `integration` when the current branch equals the integration pin from step 5; else `default` when it equals the default branch resolved in steps 2–4; else `spec`. Unresolved or failed default-branch resolution still yields `spec` — deferring is always safe.

`git config init.defaultBranch` is **never consulted** at any step: it names newly created repositories' branch, not this one's.

**Apply-capable predicate (defined once here; every other surface cites it by name):** `integration` when the `Integration Branch:` pin exists; `default` when it does not. **Never both.** While the integration pin exists, a checkout of the default branch is **non-writing**: every gate that would write there records pending items instead and names the integration branch as the place to apply (Writable set, below).

**Both pins naming the same branch:** the context is `default`, it is apply-capable, and the skill says in one line that the integration pin is redundant.

**On unresolved or failure** (both `main` and `master` present, detached HEAD, no git repository) **treat the context as a spec branch and defer**. Say so in one line and name the remedy: pin `Default Branch: <name>` in the constitution summary.

### Writable set

| Branch Context | What this skill may write |
|---|---|
| Spec branch (or unresolved), or the default branch while an `Integration Branch:` pin exists | The spec's own entry file `docs/specs/kaizen/<safe-spec-slug>.md` — nothing else. No persona, guide, template, design doc, TRD, or digest |
| Apply-capable branch | The above, plus approved shared files and the digest, through the Standardize menu, its `pre-approved` rule or Apply Mode |

### Standing rules

- **Never block the archive** (or any invoking command). Missing inputs or a declined menu: write a metrics-only or clean-run **entry file**, never the log, and continue.
- **The digest has one writer:** Apply Mode, on the apply-capable branch. No retrospective phase writes `## Active Lessons` on any branch for any reason, recurrence included.
- **Never edit a shared file without explicit HITL approval**, or the `pre-approved` mandate for that spec's own items, and never from a spec branch, approval or not.
- Legacy `## Entries` are **frozen**: read them as history, never rewrite, renumber, or delete them.
- Digest capped at **10 Active Lessons**; retire institutionalized lessons instead of letting the table grow.
- At most **3 lessons per retrospective**; prefer zero over filler.
- Standardization edits are **1–3 lines**; never rewrite whole documents.
- Consumers (`/akili-propose`, `/akili-specify`, `/akili-execute`, `/akili-resume`) read **only** the `## Active Lessons` digest for lesson content, never `## Entries` and never entry files. `/akili-resume` also counts pending items under `docs/specs/kaizen/`: a count, not a lesson read.
