# Execution Log: Video Production QA

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/video-production-qa` |
| Started | 2026-12-20 |
| Approval Mode | pre-approved for routine gates (Juan Carlos, 2026-12-20, "Continue now with /akili-execute … then /akili-test and /akili-validate"); exceptions stop |
| Personas | `.agents/` copied from the main checkout; `doctor --agents --fix --allow-branch` fixed `context-alignment` and `prove-behavior` (tester.md, matched 2.30.0) |
| Wrappers | none (no Step 8E wrappers): persona-seeded subagents. Implementer `sonnet` (T2), Reviewer `opus` (author ≠ auditor) |
| Commits | local only, `[SPEC:changes/video-production-qa]`; never pushed |
| Budget | 11 tasks · ~830 LOC · ~22 review rounds (design §12) |

## Task Execution History

### T1 — Test guards and caps · PASS · 2026-12-20

- **Attempts:** 2
- **Attempt 1:** files changed `test/video-production.test.js`, `test/install-cursor.test.js`. Verification `node --test test/video-production.test.js test/install-cursor.test.js test/modern-web-guidance.test.js` → 136 tests / 130 pass / 6 fail, the 6 intended reds (install-cursor shared root `392 !== 397`; NFR-4 8-file cap `3 !== 8`; NFR-2/DD-8 guard "consent rule line must name 'auth login'"; FR-4 first render; FR-2 Skill refresh SKIP 5 vs 7; NFR-4/NFR-8 self-check `3 !== 8`). Evidence re-run (Leader inline): VERIFIED, same 6. Reviewer: **FAIL**, verbatim:
  > 1. Discovered Issue: The first-render test drops the "into" link between the browser download and its cache path. Old `/headless browser \(~200 MB\) into `~\/\.cache\/hyperframes`/`, new `/headless browser[^|]*`~\/\.cache\/hyperframes`/` — accepts any text between the two terms; a row saying "not stored in `~/.cache/hyperframes`" would pass. Violated Rule: tasks.md T1 Done ("No assertion is weakened"); FR-2 ("SHALL keep … the runtime-cache wording"); FR-2 First render AND IT MUST; DD-7. Remediation: `/headless browser(?: \([^)]*\))? into `~\/\.cache\/hyperframes`/`.
- **Attempt 2** (effort high): line 233 only, the remediation pattern. Verification: same 6 intended reds; draft run (pre-existing `VIDEO_PRODUCTION_TEST_ROOT` hook) first-render green; falsifier "headless browser, not stored in `~/.cache/hyperframes`" → `not ok 1 - FR-4 (A3, first render)`. Evidence re-run: VERIFIED (136/130/6). Reviewer: **PASS**: "Attempt 2 fixes the only FAIL … No removed assertion loses its obligation."
- **Falsifiers (attempt 1, kept):** cap back to 3 → `ok 1 - NFR-4 …` on baseline; `doctor` removed from the allowed set → `SKILL.md:33 instructs unverified subcommand "npx hyperframes doctor"` on the draft; `telemetry enable` and a HeyGen line in a reference both fail.
- **runtime events:** none
- **spawns:** Implementer 16 calls, 106,157 tokens, ended complete; Implementer (resumed) 2 calls, 109,710 tokens, ended complete; Reviewer 6 calls, 92,011 tokens, ended complete (FAIL); Reviewer (resumed) 1 call, 93,854 tokens, ended complete (PASS)
- **ADVISORY (recorded, not tasks):** FR-2 BUT proxy (`~N MB`/`200 MB` ban) could also pin "observed"/"reported at 0.10.52"; the install-cursor message breakdown starts at 247 (sum 398) while the code starts at 246 (pre-existing).
- **Requirements covered:** FR-14 (guards, file count), FR-2 First render AND IT MUST, FR-4 Placement THEN/BUT/AND IT MUST, NFR-4, NFR-8
- **Decisions:** the draft ran through the pre-existing `VIDEO_PRODUCTION_TEST_ROOT` hook (test file `:13-25`, present at a1cddc3). `FR-2 Output flag` fails on the draft (not edited by T1). That is a content-task issue, carried as a forward pointer to T3/T4.
- **Forward pointer → T3/T4:** the draft fails the existing test `FR-2 Output flag` (every `snapshot` and `render` line passes `--output` under the evidence folder); shipped text must satisfy it.
- **Running totals:** tasks 1/11 · LOC ~66 (diff 42+/24−) · review rounds 2/22
- **Gate:** auto-approved (pre-approved mode)
