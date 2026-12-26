# Execution Log: Antigravity wrappers and discovery, first-class Grok CLI

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/antigravity-grok-cli` |
| Approval Mode | Routine gates pre-approved by the owner for this run (2026-12-26); exceptions still stop |
| Measurement base | `6ae9d96`, the commit before T1 |
| Personas | `.agents/` deployed from this branch's `.claude/templates/`; `akili doctor --agents`: no drift. No tool-native wrappers, so workers are seeded from the persona files |
| Models | Implementer `sonnet` (T2), Reviewer `opus` (T3) |
| Tripwire (design §12) | Authored lines stop at 781 (estimate 520); review rounds stop at 28 (estimate 18) |

## 2. Task Execution History

### T1 — `grok` host: registry, contract, rendering, wrapper — PASS

- **Date:** 2026-12-26 · **Attempts:** 2 · **Requirements:** FR-7; FR-8 *Five-host file*, *Six-host file*, *Other hosts*
- **Attempt 1**
  - Files: `bin/{routing,model-registry,akili}.js`, `.claude/templates/{model-registry.json,model-routing.section.md}`, the registry table of `docs/model-routing.md`, new `test/routing-grok.test.js`, and the host-set pins in `docs-overview`, `docs-overview-contract`, `model-registry`, `registry-drift`, `routing`, `routing-io`, `routing-pty`, `routing-remote`, `routing-remote-coverage`.
  - Red first: 19 of 27 new tests failed; ``ERROR: --hosts: unknown host `grok` — accepted: claude, opencode, antigravity, codex, cursor``.
  - Falsifiers, in scratch copies, all red: `grok` required → *a five-host file is valid*; each of the other five made optional → its own *a file without <host> is rejected*; fixed host list → 8 failures, both v2.50 upgrade tests included; `tools:` on every role → the wrapper test; merge fill dropped → *a five-host file gets the whole packaged grok entry*.
  - Evidence re-run (Leader): `VERIFIED`, 487 pass, 0 fail.
  - Reviewer: **FAIL**, 1 issue (DD-13): the Grok CLI paragraph of the template states two unobserved host facts without a mark: that a `[subagents.models]` pin wins over the wrapper's `model:`, and (P-16) that grok enforces the `tools:` list.
- **Attempt 2**
  - Files: the template paragraph, `test/routing-grok.test.js`, and two comments the change had made false (`bin/routing.js`, `test/routing-pty.test.js`).
  - Red first: `did not match the regular expression /grok's guide says/`; each of the three claims removed in turn → red on its own assertion.
  - Evidence re-run (Leader): `VERIFIED`, 488 pass, 0 fail, 0 skipped.
  - Reviewer: **PASS**, no advisory.
- **Leader addition, `[advisory-grade]`:** a test that a retired `grok` id is reported as stale.
- **Decision:** `bin/akili.js` got the `--hosts` help text here, because that flag is T1's. `docs/model-routing.md` prose stays with T9.
- **Spawns:** Implementer (`sonnet`) 32 calls, ended complete; Reviewer (`opus`) 23 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`

### T3 — Antigravity Leader and Reviewer wrappers — PASS

- **Date:** 2026-12-26 · **Attempts:** 1 · **Requirements:** FR-1; FR-2 (fence part of *Written guidance*)
- **Attempt 1**
  - Files: `bin/routing.js`, `.claude/templates/model-routing.section.md`, `test/routing.test.js`, `test/routing-io.test.js`. The registry JSON is unchanged (DD-3).
  - Red first: 15 failures; CLI values expected `['inherit','pro','flash','pro']`, actual `[undefined,'pro',undefined,'pro']`.
  - Falsifiers, in a scratch copy, all red: T3 candidates only → the Hydrogen test and 3,136 subset problems; no "differs from the Implementer" → 1,400 subset problems; Leader from its tier value → the Helium roster test; Leader line and Reviewer line removed → four tests each.
  - Evidence re-run (Leader): `VERIFIED`, 267 pass, 0 fail.
  - Reviewer: **PASS**. Own probes: 26,832 old-against-new `deriveTiers` cases with 0 differences; about 20,000 random rosters against an independent oracle with 0 mismatches; a newer five-host remote through the real CLI.
- **Decisions, confirmed by the Reviewer:** a Reviewer line appears only when the value is borrowed; a roster with no tier value at all gets its own skip text, naming both families.
- **ADVISORY (recorded only):** the Leader line describes the planned value even when an older Leader file is kept; the fence paragraph does not mention the skipped-Reviewer case; the remote-registry unit test calls `buildPlan` directly (T2 covers the CLI path).
- **Spawns:** Implementer (`sonnet`) 19 calls, ended complete; Reviewer (`opus`) 11 calls, ended complete.
- **Gate:** `auto-approved (pre-approved mode)`
