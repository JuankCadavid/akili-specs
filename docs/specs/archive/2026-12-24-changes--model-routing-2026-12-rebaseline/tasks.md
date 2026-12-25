# Tasks: Model Routing Rebaseline, December 2026

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Budget (design §12) | 7 tasks · ~400 authored lines · 13 review rounds |
| PR strategy | One PR into `dev`. Opening it is JC's action; this run stays local |
| `skip-eligible` tasks | none |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-23. No task is `skip-eligible` |

## 2. Order

```text
T1 fence → T2 upgrade safety → T3 registry, table, template, dial → T4 routing doc prose → T5 constitution command → T6 other rules and docs → T7 CHANGELOG, full gate
```

Serial. T2 lands before the registry changes, so no commit can degrade a project. T4 to T7 describe what T1 to T3 ship.

## 3. Shared conventions

- Commit prefix `[SPEC:changes/model-routing-2026-12-rebaseline]`. Local commits only.
- Behavior tests are written first and seen failing on the assertion; the red is quoted in `execution.md`.
- Falsifiers run in a scratch copy, never in this worktree.
- Cite rules by name, never by line number (KZ-005).
- No network call in tests. Model facts come only from the design's ledger, `requirements.md` and `proposal.md`; a fact that is not there is not written.
- `node_modules`, `.agents/`, released CHANGELOG sections and `docs/specs/` of other specs are not touched.

## 4. Tasks

### T1 — Fence digest and legacy fallback

- **Status:** [x] · **Size:** M · **Depends on:** none
- **Requirements:** FR-1 (four scenarios); FR-2 (both); NFR-1, NFR-2, NFR-4
- **Design:** §3, §4, §5.1, §5.3; DD-1 to DD-3; P-1, P-2, P-3, P-10, P-11
- **Scope:** `bin/routing.js`, `bin/akili.js` `takeSnapshot`, two legacy files, `.gitattributes`, fixtures made by the real CLI at `6fa086b`, tests.
- **Verification:** `node --test test/routing.test.js test/routing-io.test.js`, full suite. The upgrade test runs the legacy fixture against a **changed** section template, because the package text itself changes only in T3. `npm run pack:dry-run` lists both legacy files, `node bin/akili.js install --tool all --dry-run` lists neither.
- **Falsifier:** make `buildPlan` ignore the recorded digest → the regression test goes red. Drop the legacy rendering from the accepted list → the upgrade test goes red. Trim trailing newlines before hashing → the blank-line test goes red.
- **Red run:** observed at `6fa086b` with the real CLI and one changed template line: `refused (hand-edited fence; --force to regenerate)  AGENTS.md`, exit 1.
- **Disqualifier:** a red from a missing answer or a TTY error; a legacy fixture rendered by the test itself.
- **Consumers:** `test/routing.test.js`, `test/routing-io.test.js`, `test/routing-pty.test.js` (answers bytes), `test/grokbot`-style install listings that enumerate `.claude/templates/`.
- **Review:** `full`. Guards users' hand edits.
- **Done:** every FR-1 and FR-2 clause has a test; three falsifiers seen red.
- **Skills:** `tdd`

### T2 — Upgrade safety: held host, Reviewer check, stale pass

- **Status:** [x] · **Size:** M · **Depends on:** T1
- **Requirements:** FR-10, FR-11 (four scenarios), FR-12; FR-2 "MUST NOT add a placeholder"
- **Design:** §5.4, §5.5, §6; DD-13; P-10
- **Scope:** `bin/routing.js` `buildPlan`, `promptRoster`, `tableText` and the wizard's adjust and author ≠ auditor steps; tests in `test/routing.test.js` and `test/routing-io.test.js`. Retired ids come from a registry clone here; T3 re-runs the same tests on the real registry.
- **Verification:** `node --test test/routing.test.js test/routing-io.test.js`, full suite.
- **Falsifier:** remove the hold → the all-hosts test reports `<CONFIRM SLUG>` and `unsatisfiable`. Compare the Reviewer with the planned Implementer only → the Free/Plus upgrade test goes red. Report `source: "user"` ids → the negative stale test goes red. Leave retired ids unchecked in the wizard → the Enter-through test goes red. Drop user entries from the printed command → its test goes red. Leave a pin reason that contains a space unquoted → its test goes red. Run the hold falsifier for each of OpenCode, Antigravity and Codex.
- **Red run:** observed at `6fa086b` by both design judges with a registry holding the new ids: Codex and Antigravity `authorAuditor: "unsatisfiable"`, T1 and T2 `<CONFIRM SLUG>`, exit 0; Reviewer `created` with `flash` beside a kept `flash` Implementer.
- **Disqualifier:** a fixture whose previous answers have no mapping, because it never reaches the hold.
- **Consumers:** readers of `skipped` tokens (`bin/akili.js` `ROUTING_WRITING`, `/akili-constitution` token table → T5, `docs/cli.md` → T6).
- **Review:** `full`. Guards existing projects.
- **Done:** every FR-10, FR-11 and FR-12 clause has a test; all falsifiers seen red.
- **Skills:** `tdd`

### T3 — Registry, table, template, dial map

- **Status:** [x] · **Size:** M · **Depends on:** T2
- **Requirements:** FR-3 to FR-7; FR-11 re-run on the real registry; FR-2 *Routed by v2.50.0* run by the real CLI over both fixtures, now with changed package text
- **Design:** §5.2, §7; DD-4 to DD-12, DD-14; P-4 to P-9, P-14, P-15
- **Scope:** `model-registry.json`; the registry table and pin lines of `docs/model-routing.md`; `model-routing.section.md`; `bin/routing.js` dial map; `test/routing.test.js`, `test/registry-drift.test.js`.
- **Verification:** `node --test test/routing.test.js test/routing-io.test.js test/registry-drift.test.js`, full suite; packaged ids compared with the captured `agy models`, `grok models` and OpenCode Go rosters.
- **Falsifier:** change one id in the JSON only → the drift test goes red. Give Hydrogen `wrapperModel: "pro"` → the Free/Plus test goes red. Add an `xhigh` id to a clone's Carbon family → the dial test's expected list changes.
- **Red run:** observed at `6fa086b`: Cursor derives `unsatisfiable`; Antigravity T1 is `gemini-4-argon-high`; `Neon` and `Helium` count 0 in the template and the doc.
- **Disqualifier:** a test that copies expected values from the JSON it checks instead of from requirements FR-3.
- **Consumers:** the design's P-12 list. In `test/routing.test.js`, the tests that pin packaged ids: the `deriveTiers` cases, placeholder fallbacks, table cells, wrapper contents, Antigravity report lines, placeholder counts, `lastVerified`, the Cursor family wizard and the `written` map. The null-id family path stays tested through a registry clone.
- **Review:** `full`. This is the product change.
- **Done:** FR-3 table asserted literally for all five hosts; falsifiers seen red.
- **Skills:** `tdd`

### T4 — `docs/model-routing.md` prose

- **Status:** [x] · **Size:** M · **Depends on:** T3
- **Requirements:** FR-8 (every bullet that concerns this file)
- **Design:** §9; DD-4 to DD-10; F-1, F-2
- **Scope:** all prose outside the table and pin lines.
- **Verification:** `node --test test/registry-drift.test.js`, full suite, and a claim-keyed sweep: every remaining hit of a retired id or name is in the kept list of design §9, listed with its reason.
- **Falsifier:** restore one `gemini-3.8-flash` pick in a scratch copy → the sweep lists it.
- **Red run:** observed at `6fa086b`: `Helium` 0, `Grok Build` 0, `GPT-5.6` 4, `gpt-5.6` 4 lines.
- **Disqualifier:** a sweep keyed only on ids; paraphrases ("no floating alias", "requests per 5 hours") are swept too.
- **Consumers:** tests that read this file (`grep -rln "model-routing.md" test`).
- **Review:** `full`. Prose is where stale claims survive.
- **Done:** each FR-8 bullet quoted from the shipped text; no dated measurement re-dated.
- **Skills:** `cognitive-doc-design`

### T5 — `/akili-constitution` Steps 8C and 8E

- **Status:** [x] · **Size:** S · **Depends on:** T4
- **Requirements:** FR-8, FR-1 (upgrade guidance), FR-6, FR-10 to FR-12 (documented)
- **Design:** §9
- **Scope:** `.claude/commands/akili-constitution.md` only.
- **Verification:** full suite; the T4 sweep on this file.
- **Falsifier:** as T4, on this file.
- **Red run:** observed at `6fa086b`: `Helium` 0, `gpt-5.6` 4 lines.
- **Disqualifier:** an example wrapper whose `model:` the registry would not produce.
- **Consumers:** tests that read the command (`grep -rln "akili-constitution" test`).
- **Review:** `full`. Agents execute this text.
- **Done:** every example value matches `buildPlan` output on the packaged roster; the token table lists `skipped (fence refused)` and `skipped (retired models; host held)`.
- **Skills:** `cognitive-doc-design`

### T6 — `docs/commands/akili-constitution.md`, `docs/cli.md`, `AGENTS.md`

- **Status:** [x] · **Size:** S · **Depends on:** T5
- **Requirements:** FR-8, FR-10 (documented)
- **Design:** §9
- **Scope:** those three files.
- **Verification / Falsifier / Disqualifier:** as T5.
- **Red run:** observed at `6fa086b`: `gpt-5.6` on 2 lines of the docs page; `sectionDigest` 0 in `docs/cli.md`.
- **Consumers:** tests that read these files.
- **Review:** `checklist`. Few sites, all restating T1 to T5.
- **Done:** the three files agree with T4 and T5.
- **Skills:** `cognitive-doc-design`

### T7 — CHANGELOG and full gate

- **Status:** [x] · **Size:** S · **Depends on:** T6
- **Requirements:** FR-9, NFR-1 to NFR-4
- **Design:** §9
- **Scope:** `CHANGELOG.md` `[Unreleased]`.
- **Verification:** `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`, `install --tool all --dry-run`.
- **Falsifier:** quote each clause against HEAD; one clause with no matching code or text fails the task.
- **Red run:** n/a. Prose.
- **Disqualifier:** a clause checked against the spec instead of the shipped files (KZ-002).
- **Consumers:** `scripts/release.js`, CHANGELOG tests.
- **Review:** `checklist`
- **Done:** every FR-9 item present; released sections byte-identical.
- **Skills:** `cognitive-doc-design`

## 5. Coverage

| Requirement | Task |
|---|---|
| FR-1, FR-2 (all but the placeholder clause) | T1 |
| FR-2 placeholder clause, FR-10, FR-11, FR-12 | T2 |
| FR-3, FR-4, FR-5, FR-6, FR-7 | T3 |
| FR-8 | T4 (routing doc), T5 (command), T6 (rest) |
| FR-9 | T7 |
| NFR-1, NFR-2, NFR-4 | T1, re-checked in T7 |
| NFR-3 | T7 |
