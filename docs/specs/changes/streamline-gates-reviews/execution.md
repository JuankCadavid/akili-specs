# Execution Log: Streamline Gates and Reviews

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/streamline-gates-reviews` |
| Started | 2026-12-21 |
| Base commit for line counts | `dc045ea` |
| Approval Mode | `pre-approved (JC, 2026-12-21)` |
| Budget (design §12) | 5 tasks · 50 authored lines (stop at 200) · 9 review rounds (stop at 14) · ~250 test and ~35 prose lines, reported only |
| Models | Leader and Reviewer `opus` (T1, T3) · Implementer `sonnet` (T2) |
| Personas | `node bin/akili.js doctor --agents` before the first spawn: all sections `CURRENT`. No Step 8E wrappers in this repository, so workers load the persona file themselves |
| Baseline documents | This repository has no `docs/prd.md`, `docs/trd/trd.md` or `docs/ux-ui/design.md` |

## 2. Task Execution History

### T1 — `akili-propose.md`: pre-approval, hard stops, factual corrections

- **Final status:** PASS on attempt 2 · 2026-12-21
- **Requirements covered:** FR-4 (all scenarios), FR-5 (all clauses)
- **Skills:** `tdd`, `cognitive-doc-design` (as listed)

**Attempt 1** (effort `medium`)

- Files changed: `.claude/commands/akili-propose.md`, `.claude/commands/akili-execute.md` (mandate sentence, two copies), `test/command-contracts.test.js` (`MANDATE`), `test/streamline-gates-reviews.test.js` (new).
- Red run on the unedited text: 15 of 16 new tests failed. Example: `hard-stop list must read exactly as the closed list`. Tests 11 to 14 failed with `expected a line starting …` because their bullet did not exist; its section did. Test 16 (identical copies) passed there, because the three old copies also matched each other; its red is the mutation the task prescribes (below).
- Falsifiers: "publish" removed from the hard-stop bullet → `not ok 5 - FR-4 Hard stop THEN: the closed list names every hard stop, publishing included`. Old sentence restored in one `/akili-execute` copy → `not ok 16 - FR-9 THEN: the mandate sentence is byte-identical in /akili-propose and both /akili-execute copies`.
- Verification: focused 68 pass, 0 fail; `npm test` 3022 pass, 0 fail.
- Evidence re-run (Leader-inline): `VERIFIED`, both falsifiers included.
- Reviewer: `FAIL`, one issue. The hard-stop bullet said "An explicit request naming **one** publishing action … approves **that action only**" beside the example "push this branch and open the PR", which names two actions. Violated FR-4 *Publishing on request*, design §9.1 and DD-5, and the T1 Done line on the publishing scenarios. Remediation: drop the "one" quantifier, pin the new wording and the example.

**Attempt 2** (effort `high`)

- Files changed: `.claude/commands/akili-propose.md` (one phrase), `test/streamline-gates-reviews.test.js` (the *Publishing on request THEN* test).
- Red before the fix: `not ok 8 - FR-4 Publishing on request THEN: a named request approves each action it names and no other`.
- Falsifier: attempt 1 wording restored → test 8 red, only that one.
- Verification: focused 68 pass, 0 fail; `npm test` 3022 pass, 0 fail; `git diff --check` clean.
- Evidence re-run (Leader-inline): `VERIFIED`.
- Reviewer: `PASS`. "All five design §9.1 sites, the mandate sentence in both `/akili-execute` copies, and the `MANDATE` constant match FR-4, FR-5 and FR-9 bullets 1–2 as far as T1 owns them, and the attempt 1 issue is resolved."

**ADVISORY** (recorded, not acted on)

- Risk: the bullet says "An explicit request" and leaves "from the user" implied.
- Reliability: the `/akili-execute` copies of the mandate sentence do not mention the named-request approval, so its Leader may ask again. It fails safe and follows §9.1.
- Readability: "their content is unknown until they fire" fits HALT or a Pivot better than a push or a tag.
- Reliability: the `approvalMode()` test helper returns all of Step 1, not only the *Approval Mode* block.

- **spawns:** Implementer 17 calls, 97301 tokens, ended complete; Reviewer 8 calls, 100580 tokens, ended complete; Implementer 15 calls, 79499 tokens, ended complete; Reviewer 8 calls, 98828 tokens, ended complete
- **Totals vs budget:** tasks 1/5 · authored 7/50 (stop at 200) · review rounds 2/9 (stop at 14) · test 158 · prose 0 · copied 0
- **Gate:** `auto-approved (pre-approved mode)`
