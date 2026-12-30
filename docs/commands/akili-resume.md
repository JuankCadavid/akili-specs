# `/akili-resume`

Resume work after a session break by scanning active specs and presenting a multi-spec dashboard briefing.

## Usage

```text
/akili-resume
```

No arguments required. The command scans `docs/specs/` automatically.

## Use When

- After accidentally closing Claude Code, OpenCode, or Antigravity
- When switching between projects and need to remember where you left off
- At the start of a new session to get a quick status overview
- Before planning the next work session to see what's available

## Behavior

The command performs a four-step scan, preceded by a manifest read:

0. **Read spec-family manifests** — before the flat directory scan, reads every `family.md` found under `docs/specs/` so the dashboard can group children under their parent (manifest order, status, blocked-by) and the next-command recommendation can follow manifest order instead of folder-discovery order.
1. **Scan Active Specs** — lists all directories under `docs/specs/`, carving out the ones that are never a spec and never read as one: `archive/`, `general-setup/`, `quick/`, `kaizen/`, `audits/`, `reviews/`, plus any family container (a folder whose only spec file is `family.md`). None of them can reach the incomplete-spec error path; the family container is the one carve-out that still renders, as the spec-family heading
2. **Determine Phase & Progress** — for each spec, identifies current phase (PROPOSE → SPECIFY → EXECUTE → TEST → VALIDATE → ARCHIVE), task progress, last action, and blockers
3. **Present Dashboard** — shows a visual dashboard with progress bars and status for each active spec; if `docs/specs/kaizen-log.md` exists, appends a Kaizen footer line with the active-lesson count and the latest lesson (read from the `## Active Lessons` digest only), and if `docs/specs/kaizen/` holds entry files, a second footer line counting every item whose `Status` is `pending` or `deferred` — and only those two, explicitly excluding `applied`, `rejected`, `superseded`, and `upstreamed` — naming the highest severity among them, and recommending the exact Apply Mode invocation — *"apply pending kaizen standardizations"* — naming the apply-capable branch by its pinned name (the `Integration Branch:` pin when it exists, else the `Default Branch:` pin; generically as "the default branch" only when neither pin exists). That backlog line is a read-only count, not a lesson read: lesson content still comes only from the digest
4. **Recommend Next Command** — suggests the next command based on current phase

For a spec whose `requirements.md` Document Control records `Deliverable: video`, the briefing first reports the *Left open* lines of the `## Session` sections with the highest session number in `execution.md` (format in `video-production`'s `references/session-memory.md`); *Last Action* still reports the most recent task entry and skips session sections.

### Closed-task last action

A task closed by `execution.md`'s `## REVIEW_WAIVED` or `## REVIEW_SKIPPED` block reports as that task's last action — e.g. "T-4 closed — REVIEW_WAIVED (inline)" or "T-6 closed — REVIEW_SKIPPED (predicate held, no override applied)" — never as a *Blocked* item. The two records are never read as one state: a waiver is a gate that ran and was excused; a skip is a gate the predicate proved was never owed.

## Output

No files are created or modified. The command outputs a screen summary only — it reports the pending kaizen backlog and names the invocation that clears it, but never applies an item and never writes to an entry file.

### Single Spec

If only one spec is active, goes directly to a detailed briefing:

```text
📋 Resuming: changes/add-remember-me

Phase: EXECUTION
Progress: ██████░░ 6/8 tasks done

Last Action:
  Task 6 PASS — Implementer completed cookie persistence

Blocked: none

Ready to continue? Next eligible task:
  [ ] Task 7: Add remember-me checkbox to login form
```

**Under `pre-approved`** the briefing ends with the next command as a statement, not a question. This needs exactly one active spec, a single next command, and no blocked task, open question, open FAIL or BLOCKED result or hard stop. If your request also asked to go on, the command runs it. In every other case it asks as shown.

### Multiple Specs

If multiple specs are active, presents a dashboard:

```text
📋 AKILI Active Specs (3 open)

1. changes/add-remember-me    [EXECUTION]  ██████░░ 6/8 tasks done
   Last: Task 6 PASS — Implementer completed cookie persistence
   Blocked: none

2. admin/user-management      [SPECIFY]    ████░░░░ Design approved, tasks pending
   Last: HITL menu — user approved design, pending task breakdown
   Blocked: none

3. bugfix/login-redirect      [VALIDATE]   ████████ 4/4 tasks done
   Last: Validation report — 1 WARN (missing edge case test)
   Blocked: none

Which spec do you want to resume? (or "all" for full briefing)
```

## Phase Detection

The command determines current phase by checking which files exist:

- `proposal.md` → PROPOSE
- `requirements.md` → SPECIFY
- `tasks.md` → EXECUTE
- `execution.md` with incomplete tasks → EXECUTE
- `test-report.md` → TEST
- `validation-report.md` → VALIDATE
- All tasks `[x]` and validation PASS → ready for ARCHIVE

## Next Command Recommendations

Based on current phase:

- PROPOSE → `/akili-specify <spec-path>`
- SPECIFY → `/akili-execute <spec-path>`
- EXECUTE → `/akili-execute <spec-path>` (continue next task)
- TEST → `/akili-test <spec-path>`
- VALIDATE → `/akili-validate <spec-path>` or `/akili-archive <spec-path>`
- ARCHIVE → `/akili-archive <spec-path>`

## Source

- `.claude/commands/akili-resume.md`
