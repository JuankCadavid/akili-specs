# Tasks: Optional garak LLM assessment in `/akili-security`

> **The short version.** Five serial tasks: **T1** guide and skill, **T2** command, **T3** docs and CHANGELOG, **T4** full verification, **T5** test gaps and the pasted-key rule. Each writing task ships its own contract tests. No task is `skip-eligible`.

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-21 |
| Budget | 5 tasks · about 845 LOC · 10 review rounds (raised by the user, 2026-12-21) |
| PR strategy | One PR: about half is tests, and the parts do not work alone |
| Hard constraints | Local only. garak is never installed or run. No test uses the network. Commits prefixed `[SPEC:changes/garak-llm-security]` |

## Coverage (clause level)

| Requirement | Owner |
|---|---|
| FR-1 signals, unused-dependency BUT | T1 (guide), T2 (step) |
| FR-1 *No surface*, *Audit incomplete* | T2 |
| FR-2 all scenarios | T2; install guidance and version text also T1 |
| FR-3 gate fields, options, consent, re-stop, time limit | T2 |
| FR-4 *Target source* | T2; *In-process targets* T1 and T2 |
| FR-5 *Quick*, *Custom*, *Local side effects* | T1; refusal of `all` also T2 |
| FR-6 *Files*, *Keys* | T1 (recipe), T2 (rules), T5 (pasted key) |
| FR-7 all scenarios | T1 (how to read), T2 (states) |
| FR-8 *Record*, *Index*, commit advice | T2; *Severity ceilings* and remediation map T1 |
| FR-9 | T1 |
| FR-10 *Audit rules* | T2 (command), T1 (skill section), T3 (docs) |
| FR-10 *Vendored files* | T1; docs statement T3 |
| NFR-1, NFR-3, NFR-5 | T4 |
| NFR-2 | T2 |
| NFR-4 | Every task |

## T1: Guide, skill section and file locks

- Status: [x]
- Size: M · Depends on: none
- Requirements: FR-1, FR-2, FR-4 to FR-10 as mapped · Design: §5, §6, DD-2, DD-4, DD-6 to DD-11
- Scope: create `LLM-RUNTIME-ASSESSMENT.md`; edit `SKILL.md` integration section only; add the file to `EXPECTED_FILES` and rename the "19 files" titles; `SKILL_FILE_EXPECTED` +1; create `test/akili-security-garak.test.js` with the guide's contract.
- Skills: `cognitive-doc-design`, `tdd`
- Verification: `node --test test/akili-security-garak.test.js test/security-audit-skill.test.js test/install-cursor.test.js`; `git diff --stat d237b8f -- .claude/skills/security-audit` lists only `SKILL.md` and the guide; every garak name in the guide found in the clone
- Falsifier: put `--probes` in the recipe; rename one probe; change one severity ceiling. Each turns a named test red
- Red run: predicted — greenfield artifact (observed in T1)
- Disqualifier: a flag check that reads only the guide proves consistency, not existence; the clone check is the evidence
- Consumers: `test/security-audit-skill.test.js`, `test/install-cursor.test.js`, `docs/skills/security-audit.md` (T3)
- Review: full — safety rules and external facts
- Done: tests green, three falsifiers observed red and quoted in `execution.md`

## T2: Command Step 3.5

- Status: [x]
- Size: M · Depends on: T1
- Requirements: FR-1 to FR-8, FR-10, NFR-2 · Design: §3, §5, §9, DD-1, DD-3, DD-5, DD-8, DD-11
- Scope: Step 3.5; the Step 1 exception sentence; Step 4 index row and advice; Step 5 listing; error-handling and checklist rows; the FR-4 checklist clause; the usage note on gates; command contract tests.
- Skills: `cognitive-doc-design`, `tdd`
- Verification: `node --test test/akili-security-garak.test.js test/akili-security-command.test.js test/akili-security-docs.test.js test/command-contracts.test.js`
- Falsifier: move `garak --version` before the location check; delete the "earlier approval" sentence; let a completed state follow exit 0. Each turns a named test red
- Red run: predicted — greenfield artifact (observed in T2)
- Disqualifier: a green text test does not show that an agent obeys the gate
- Consumers: `test/akili-security-command.test.js`, `test/akili-security-docs.test.js`, `docs/commands/akili-security.md` (T3)
- Review: full — consent and cost gate
- Done: existing expectations unedited and green, command at or under 230 lines, falsifiers observed red

## T3: Docs and CHANGELOG

- Status: [x]
- Size: S · Depends on: T2
- Requirements: FR-2, FR-9, FR-10, NFR-4 · Design: §4
- Scope: `docs/commands/akili-security.md` (flow row, outputs, risk rows, an *Optional LLM assessment* section); `docs/skills/security-audit.md` (19 vendored + 1 owned, size, re-sync note, acceptance row); `/akili-security` lines in `docs/flow.md` and `docs/overview.md`; `CHANGELOG.md` `[Unreleased]`; docs contract tests.
- Skills: `cognitive-doc-design`
- Verification: `node --test test/akili-security-garak.test.js test/akili-security-docs.test.js test/docs-overview.test.js test/docs-overview-contract.test.js`
- Falsifier: restore the unqualified "in either mode" sentence; drop the not-run-here disclosure. Each turns a named test red
- Red run: predicted — greenfield artifact (observed in T3)
- Disqualifier: none
- Consumers: `test/akili-security-docs.test.js`, `test/docs-overview*.test.js`
- Review: checklist — restatements of T1 and T2
- Done: tests green, byte count matches `wc -c`

## T4: Full verification

- Status: [x]
- Size: S · Depends on: T3
- Requirements: NFR-1 to NFR-5, FR-10 · Design: §12
- Scope: no product change. Full suite, `verify:cli`, `pack:dry-run`, `git diff --check`, temporary-target install dry run, vendored-file diff.
- Skills: none
- Verification: the commands above
- Falsifier: a changed vendored byte makes the diff non-empty
- Red run: n/a — no new check
- Disqualifier: a suite run while another agent is active
- Consumers: none
- Review: checklist — evidence re-run by a non-author
- Done: all exit 0, and the test total is 3006 plus the new tests

## T5: Test gaps and the pasted-key rule

- Status: [x]
- Size: S · Depends on: T4
- Approval: user, 2026-12-21, after `/akili-test` (budget and scope)
- Requirements: FR-1 *Surface present*, FR-5 *Custom*, FR-6 *Keys*, FR-10 *Vendored files*, NFR-1 · Design: §12
- Scope: merge the Tester's three tests (38 lines); add the pasted-key rule to the command's **Target.** paragraph, inside its existing line, with one pinned phrase; name the digest in the re-sync procedure of `docs/skills/security-audit.md`.
- Skills: `cognitive-doc-design`, `tdd`
- Verification: the garak, security-audit-skill, akili-security-command, akili-security-docs and command-contracts test files, then the full suite in shards; `git diff --check`
- Falsifier: remove the pasted-key rule; change one byte of a vendored file without changing its length; add a dependency to `package.json`. Each turns a named test red
- Red run: the pasted-key phrase red before the command edit
- Disqualifier: a digest computed from a tree that already differs from `d237b8f`
- Consumers: `test/akili-security-command.test.js`, `test/akili-security-docs.test.js`
- Review: full — security text
- Done: tests green, falsifiers observed red, command at or under 230 lines
