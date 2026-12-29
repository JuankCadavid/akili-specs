# Kaizen — Apply Mode and Log Format

Read on the apply-capable branch, or when the user asks to apply pending items. Branch Context, the *Under `pre-approved`* rule, the `Kind` and `Status` tables and the Hard Rules are in `SKILL.md`.

## Apply Mode — Working the Pending Backlog

Runs **only on the apply-capable branch**. Input: every pending item in every entry file, not one spec's; under `pre-approved`, only the archived spec's own items. Output: approved edits, a refreshed digest, stamped statuses, and one upstream report when `upstream` items were approved.

1. **Collect.** Scan `docs/specs/kaizen/*.md` for items whose `Status` is `pending` or `deferred`, in **entry-filename lexical order**. Nothing to apply: say so in one line and stop. An item that cannot be parsed (unknown `Status`, missing `Target`, a non-table block) stays `pending`: list it in the pass report by file and position, add a one-line note to the item, and move on. Never guess at it, skip it silently, or half-apply it.

2. **Group by `Target`.** `upstream` items are exempt from these rules: they are collected **whole**, unmerged, in step 4b.

   | Case | Rule |
   |---|---|
   | `digest-update` items on the same `KZ-id` | **Merge**, never prompt: the highest proposed severity wins, source specs union, one digest row updated |
   | Byte-identical `Edit` text targeting the same file | **Dedupe**: apply once; every contributing item flips to `applied` citing that single application |
   | Differing `Edit` text targeting the same file | **Decide**: quote both proposals side by side with their source entry files and let the user choose. Never apply both silently; never auto-pick a winner. Under `pre-approved`, the rule in `SKILL.md` decides instead |

3. **Present the HITL menu** over the grouped items, with the four options of the Standardize phase. Under `pre-approved` no menu fires.

3b. **Re-verify.** Before writing each approved item, run one bounded probe: confirm that the `Target` exists at HEAD, then confirm the one specific fact the `Edit` names, with one grep or existence check. Never widen it to an investigation, the source spec, the archive or the rest of the codebase.
   - The probe holds: go to step 4.
   - The probe is refuted: close the item as `superseded (reason)`, unwritten; the reason names what changed.
   - One check cannot settle the fact: present the item as **unverifiable**, with the reason; the user decides apply / defer / reject. Under `pre-approved` it stays `pending`.

   `upstream` items are not probed. For a `digest-update` item, "exists at HEAD" means a row with that `KZ-id` in the `## Active Lessons` digest, or a lesson heading with it in any entry file; the fact is that the source spec it adds names a real entry file. An absent `docs/specs/kaizen-log.md` alone never supersedes it: step 5 creates the digest.

4. **Apply what was approved and re-verified**, per `Kind`:
   - `standardization`, `guide-sync`, `factual-sweep`: write the recorded 1–3 lines to the recorded target.
   - `trd-adr`: allocate the next free `ADR-MMM` **now**, in the processing order above, append the decision to `docs/trd/trd.md`, and flip the ADR it supersedes to `superseded by ADR-MMM`. If that file does not exist, leave the item `pending` with a one-line note; never invent the file.
   - `digest-update`: step 5. `upstream`: step 4b.

4b. **Upstream report.** Collect every approved `upstream` item into one file, `docs/specs/kaizen/upstream-<YYYY-MM-DD>[-N].md` (a numeric suffix on a same-day collision). With none approved, write no file.
   - Header: project, apply-capable branch by name, date, methodology version installed, item count.
   - One row per item: lesson ID, source entry file, severity, one-line root cause, the proposed upstream edit verbatim.
   - Footer: the invocation the methodology maintainer runs to intake it (`/akili-propose` with the report as context), as a recommendation.

   Flip each collected item to `upstreamed (<date>, <report path>)`. `upstream` items add no digest row and are never written into a guide, persona, template, or design doc. A scaffolded `README.md` there is never an upstream report.

5. **Refresh the digest in the same pass.** This step is the only writer of the `## Active Lessons` table:
   0. **Normalize first:** dedupe the existing rows by `ID`, then enforce the 10-row cap by rule 3, before any new row is added.
   1. Apply the merged `digest-update` items (severity raises, added source specs, recurrence notes).
   2. Add a row for each newly applied lesson.
   3. Keep the table at **10 rows or fewer**: retire `Applied` rows, the ones institutionalized longest first. Never retire a `Deferred` row or a row still linked to a pending item.
   4. If `docs/specs/kaizen-log.md` does not exist, create it with the header and the digest section only.
   5. If it has a populated legacy `## Entries` section without the freeze note, add the note (below). Historical entries are never rewritten, renumbered, or deleted.

6. **Stamp statuses** back into each source entry file: `applied (date)`, `rejected (reason)`, `deferred`, `superseded (reason)`, or `upstreamed (date, report)`. Nothing is silently dropped: a declined menu leaves every item `pending` for the next pass.

## Kaizen Log Format

`docs/specs/kaizen-log.md` holds one live section, the `## Active Lessons` digest. Per-retrospective content lives in the entry file, not here.

```markdown
# Kaizen Log

Continuous-improvement record for this project. The `## Active Lessons` digest below is
refreshed only by the `kaizen` skill's Apply Mode, on the apply-capable branch. Other AKILI
commands read only this table — keep it at 10 rows or fewer. Per-retrospective entries
live in `docs/specs/kaizen/`, one file per spec.

## Active Lessons

| ID | Lesson | Source Spec | Severity | Target | Standardized In | Status |
|---|---|---|---|---|---|---|
| KZ-changes--add-remember-me-1 | Define empty-state design tokens before any UI task that renders lists | changes/add-remember-me | Medium | Product | docs/specs/general-setup/design.md | Applied |
| KZ-002 | DTO boundary validations must be written as `AND IT MUST` constraints in requirements, never left implicit | bugfix/login-redirect | High | Product | docs/specs/general-setup/requirements.md | Applied |

## Entries

> **Frozen.** The entries below are historical. New retrospectives write one file per spec
> under `docs/specs/kaizen/`. Nothing here is rewritten, renumbered, or deleted.

### 2026-07-20 — changes/add-remember-me

<!-- historical entry, left exactly as written -->
```

Legacy `KZ-###` rows keep their IDs; new rows carry `KZ-<safe-spec-slug>-<n>`.
