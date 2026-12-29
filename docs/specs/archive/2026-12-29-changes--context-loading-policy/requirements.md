# Requirements: Context Loading Policy

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/context-loading-policy` |
| Type / Deliverable | Change / software |
| AI Agent | no |
| Deployed Surface | no — prompt text and tests in an npm package; nothing is deployed |
| Profile | none: it edits rules that other agents execute, so the Standard flow applies |
| Approval Mode | `pre-approved (JC, 2026-12-29)`; gates below auto-approved |
| Base commit | `7ab4d1b` |

## 2. Functional Requirements

### FR-1: One policy

- **1a** `software-architect/references/context-loading.md` SHALL state, for specify, execute (Leader, Implementer, Reviewer) and validate: what is loaded, when, how much (whole or section), and which text owns the rule.
- **1b** A methodology reference SHALL be read once per run, when its trigger first fires. It must NOT be read again for each task.
- **1c** It SHALL be read again when the file changed, another section is needed, or its exact words are quoted. After compaction or a resumed session, every section whose trigger already fired for the open work SHALL be read first. Work from memory is not allowed.
- **1d** Where the policy and an owner differ, the owner applies. A read saved must NOT skip a check, gate, review or override.
- **1e** GIVEN the file cannot be read, THEN the command continues with its own rules.

### FR-2: Links

- **2a** `software-architect/SKILL.md` and `docs/flow.md` SHALL link the policy.
- **2b** `/akili-specify`, `/akili-execute` and `/akili-validate` SHALL point at *Rules*, their own section and, for UI work, *Impeccable*, read once at their first step.

### FR-3: Impeccable is loaded in full once, then recorded

- **3a** `/akili-constitution` Step 4 SHALL, once the tokens are settled, read `craft-floor.md` and `polish.md` once and record their checks in `docs/ux-ui/design.md`.
- **3b** GIVEN a UI spec whose project has no current record, THEN the spec's design approves writing it and its first UI task writes it; `/akili-specify` puts it in that task's Scope and Done criteria, with `Review: full`.
- **3c** The record SHALL name its skill source and item counts and hold every item of both files, or `n/a` with a reason. The first UI task that finds it not yet compared, and that task's Reviewer, SHALL compare it item by item; it is not used before that.
- **3d** GIVEN *Established system* holds and the record is current and named in the brief, THEN a later UI task loads only its 1–2 playbooks and the record's section, and must NOT need to read `craft-floor.md` or `polish.md`. Otherwise it reads the files.
- **3e** The `polish` pass, the detector and every Verification check SHALL stay owed.

### FR-4: Reviewer

- **4a** The Reviewer SHALL get an inline brief with requirement IDs, changed files, line ranges and the verification summary, and read the diff and the cited sections first.
- **4b** That order must NOT limit the audit.

### FR-5: Protections

- **5a** The skip conditions, the overrides, the evidence re-run, LITE, the pre-deploy gate, the personas and the vendored Impeccable files must NOT change.

## 3. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | `akili-execute.md` stays under 58,816 bytes and `akili-specify.md` under 62,289; the policy stays at or under 7,500 |
| NFR-2 | No rule of the base commands is lost; each shortened line of `/akili-specify` and `/akili-execute` is on the closed list with a reason (the list does not track `/akili-validate`; see A-2) |
| NFR-3 | Docs and CHANGELOG describe the change and claim no measured gain |
