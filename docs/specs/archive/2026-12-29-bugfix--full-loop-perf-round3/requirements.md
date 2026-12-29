# Requirements: Full-loop performance, round 3

| Field | Value |
|---|---|
| Spec Path | `bugfix/full-loop-perf-round3` |
| Type / mode | Bug, Bug Mode |
| Depth | Standard |
| AI Agent | no |
| Deployed Surface | no — rules text and tests in an npm package; nothing is deployed |
| Approval Mode | pre-approved (JC, 2026-12-29) |
| Phase 1 gate | auto-approved (pre-approved mode), 2026-12-29 |

"Under `pre-approved`" means the mode read from the `Approval Mode` row of `proposal.md`, or of `requirements.md` when there is no proposal. Under `gated`, or with no row, every behavior below that names the mode stays as today.

## FR-1: Validation ends without optional questions

- **1a** WHEN `/akili-validate` reports under `pre-approved` THEN it ends with statements and the next command, AND it MUST NOT ask whether to commit, fix a WARN, change a requirement or download a tool.
- **1b** A change to a requirement or the design that a WARN suggests is recorded as that WARN's follow-up.
- **1c** It commits the report, its fixes and their spec edits locally, AND MUST NOT add changes it did not make, and MUST NOT push.
- **1d** WHEN a project rule or the user forbids a commit on this branch THEN it leaves the changes uncommitted and says so, without asking.
- **1e** The stops of today's first row and of checks that need a person MUST stay.

## FR-2: Archive ends without optional questions

- **2a** WHEN `test-report.md` is missing under `pre-approved` AND `validation-report.md` gives evidence for every requirement and has no open FAIL or BLOCKED result THEN the absence is accepted and logged.
- **2b** On the apply-capable branch, this spec's own proposed lesson edits are applied without a menu, whatever their severity, after the re-verify probe.
- **2c** An edit stays pending, with its reason and without a question, WHEN the probe cannot settle it, it conflicts with another pending edit of the same target, or it would remove or weaken a rule, a check, a review or an approval.
- **2d** BUT on a spec branch, or the default branch while an integration pin exists, no shared file is edited, as today.
- **2e** Pending items of other specs are counted in one line, never applied and never asked about.
- **2f** It commits the archive locally under the rules of 1c and 1d, with one exception: the moved spec folder is committed whole, and the report names any file in it that already held uncommitted changes.
- **2g** It MUST still stop for: a missing required document or `validation-report.md`, an open FAIL, an incomplete required task, the pre-deploy gate, a wrong `no` label, and a parent spec with open children.

## FR-3: Each phase hands over to a cleared session

- **3a** The closing report of `/akili-constitution`, `/akili-propose`, `/akili-execute` (last task) and `/akili-validate` names the host's context reset before the next command of the route (`/akili-test` after the last Standard task; what the LITE rules name on LITE).
- **3b** It is a line, never a pause: a run that covers several phases in one session goes on.

## FR-4: Judges reach the same verdict with fewer calls

- **4a** Each judge reads each document once, AND re-runs all Premise Ledger citations together in one command where the host allows it.
- **4b** A citation that fails or varies is repeated once, alone; then its result is reported. The judge MUST NOT keep sampling.
- **4c** A re-judgment re-runs only citations that the fix changed or that a finding concerns.
- **4d** Two blind judges, the ledger-first rule, every citation re-run in the first round, and the two-round ceiling MUST stay.

## FR-5: Interaction cases are short and cover a second click

- **5a** Each case is one table row with an ID, written once; other documents cite the ID.
- **5b** WHEN an action adds, removes or moves controls THEN the list says what a second click at the same spot does, for every control that can start the move. A destructive control MUST NOT receive it.

## FR-6: The author of a UI change checks it before review

- **6a** The author checks: focus after a click, a second click, 320 px width, both themes, control states, target size, messages that stay true, and the task's other clauses.
- **6b** A defect found is fixed before the report, AND every other control with the same cause is checked too. A row that could not be run is reported as not run, never as a pass, and its task always gets a Reviewer.
- **6c** The report has one result per row; a missing row is an owed item at the gate and does not consume an attempt.
- **6d** The self-check MUST NOT replace the evidence re-run or the Reviewer, or lower what counts as a FAIL.
- **6e** It applies to every UI task, its reworks, and a UI fix made by `/akili-validate`.

## Non-functional

- **NFR-1** `akili-specify.md` ≤ 62,289 bytes, `akili-execute.md` ≤ 58,816, `context-loading.md` ≤ 7,500.
- **NFR-2** Unchanged against `485be7f`: `.claude/skills/impeccable/`, `.claude/templates/`, `size-routing.md`, `pre-deploy-gate.md`.
- **NFR-3** The docs pages and `CHANGELOG.md` describe the change and claim no measured gain.
