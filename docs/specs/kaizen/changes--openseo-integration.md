# Kaizen Entry — changes/openseo-integration

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/openseo-integration` |
| Date | 2026-12-20 |
| Branch | feat/openseo-integration |
| Archive Run | 1 |
| Approval Mode | gated |

## Metrics

| Signal | Value | Source |
|---|---|---|
| Tasks executed | 10 of 11 (T11 deferred by Juan Carlos) | tasks.md; execution.md — T11 DEFERRED |
| Reviewer FAIL rework attempts | 7 (T1, T2, T4, T6, T7, T8, T9 × 1 each) | execution.md |
| HALTs / FATAL_FAILs | 0 / 0 | execution.md |
| Pivots | 0 (4 single-answer spec corrections: T5, T6, T7, T9) | execution.md — Decisions made |
| Budget tripwire | 1 (T8: ~2,241 vs ~2,150; raised to ~2,600; final 2,618) | execution.md — Budget tripwire decision |
| PRODUCT_BUGs | 0 | test-report.md |
| Judgment-day severe findings | not recorded | — |
| Validation FAIL / WARN | 0 / 7 (2 fixed during validation) | validation-report.md |
| Tasks closed under `REVIEW_WAIVED` (by flag) | 0 | execution.md |
| Tasks closed under `REVIEW_SKIPPED` (by task) | 0 | execution.md |
| Escaped defects (§3) | 0 | test-report.md / validation-report.md |
| Out-of-tree side effects | 1: T4 attempt 1 upgraded the maintainer's global `akili-specs` 2.48.0 → 2.49.0 | execution.md — T4 |

## Lessons

- **KZ-changes--openseo-integration-1 — A CLI test that runs `update` reaches the real package manager unless the test stubs it.** (Product, Medium)
  - Root cause: `akili update` reinstalls by spawning `npm install -g akili-specs@latest`. The T4 brief asked for an `update` subprocess test in a scratch HOME but said nothing about `PATH`, and a scratch HOME does not isolate a global `npm` install. The first attempt upgraded the maintainer's global package. The fix (stub `npm`/`pnpm` first on `PATH`, assert the global `package.json` mtime unchanged) came only from the Reviewer FAIL.
  - Evidence: execution.md — T4, attempt 1 (Reviewer FAIL; global `package.json` mtime changed) and attempt 2 (stub on `PATH`, mtime unchanged on every later run).
  - Standardization: → P3

- **KZ-changes--openseo-integration-2 — Design rows contradicted the requirement clause they implement, and only execute-time Reviewers caught it.** (Methodology, Medium)
  - Root cause: the design was approved without walking each design row against the clauses it implements. Three rows contradicted their requirement:
    - §7.1 step 7 offered the AI visibility audit alone, while FR-6 runs `openseo-audit` unconditionally.
    - The Error Handling row sent auth expiry to `not determined`, while FR-8 says `stopped at`.
    - DD-1 relaxed vendored rule 1 only, while rule 2 also forbids A1, A3 and A4, as DD-1's own citation shows.
    Each cost one Reviewer FAIL or advisory, plus a spec amendment.
  - Evidence: execution.md — T6 (decisions: step 7 / 2C.4 amended), T7 attempt 1 FAIL (Error row vs FR-8), T9 attempt 1 ADVISORY and DD-1 amendment.
  - Standardization: → P4 (upstream)

## Noted, not a lesson

- **Budget for copied bytes.** Vendored bytes plus provenance were estimated at about 715 lines and came in at about 1,001, which fired the tripwire at T8. The upstream files were already on disk at specify time, so a `wc -l` would have replaced the estimate. One occurrence; feeds the recurrence check, possibly against KZ-changes--leader-brief-contract-2 (readings are run before they are written).
- **Stray shell artifacts.** zsh word-splitting created four `<name> <upstream>` folders at T1, and `sed -i` left seven `*-E` backups at T3. Each was removed by exact path. This is friction only.
- **T11 deferred.** The runtime defect class (§8 "agent misreads the bridge") stays unverified at archive. The next archive with a deferred HITL task should check whether this becomes a pattern.

## Pending Items

### P1

| Field | Value |
|---|---|
| Kind | guide-sync |
| Target | `AGENTS.md` (§ Skill Usage, after the line "Use `seo-audit` for SEO audits and diagnosis; `/akili-seo` loads it in its audit phase.") |
| Edit | `- Use `openseo-audit`, `seo-project-setup`, `seo-report` and `ai-visibility-audit` (bundled from OpenSEO, MIT) only through `/akili-seo` Phase 2C, when the OpenSEO MCP is connected and the user consents; never in place of core `seo-audit`. Setup: `docs/integrations/openseo.md`.` |
| Severity | Low |
| Status | applied (2026-12-20) |

### P2

| Field | Value |
|---|---|
| Kind | guide-sync |
| Target | `AGENTS.md` (§ Development Rules, the **Skill Governance** bullet, appended after "Adaptation preserves original authorship (`adapted-by`, never replacing `author`).") |
| Edit | ` Third-party skills ship either verbatim (vendored) or as *adapted third-party with provenance*: a closed, numbered list of declared text changes, `LICENSE`/`NOTICE`/`UPSTREAM.md`, and a hash-locked test (today the four OpenSEO skills; see `docs/skills/governance.md`).` |
| Severity | Low |
| Status | applied (2026-12-20) |

### P3

| Field | Value |
|---|---|
| Kind | standardization |
| Target | `AGENTS.md` (§ Repository Purpose, the `test/` bullet, appended) |
| Edit | ` A test that spawns `akili update` puts stub `npm` and `pnpm` first on `PATH` (as `test/install-openseo-foreign.test.js` does): a scratch HOME does not isolate the global reinstall that `update` runs.` |
| Severity | Medium |
| Status | applied (2026-12-30) |

### P4

| Field | Value |
|---|---|
| Kind | upstream |
| Target | methodology |
| Edit | `/akili-specify` design checklist: before the design gate, walk each design row that implements a requirement (error rows, flow steps, DD rules that relax another rule) against the exact THEN / BUT / AND IT MUST clause it implements, and quote that clause beside the row. A row that contradicts its clause is fixed before approval, not at execute. |
| Severity | Medium |
| Status | superseded (2026-12-26: already delivered by changes/streamline-gates-reviews — `.claude/commands/akili-specify.md:326`, *Clause walk*: "Before Step 2.5, compare every error row, flow step, and decision that relaxes another rule with the exact `THEN`, `BUT` or `AND IT MUST` clause of the requirement it implements, and quote that clause beside the row. A row that contradicts its clause is fixed before the gate.") |

### P5

| Field | Value |
|---|---|
| Kind | digest-update |
| Target | KZ-002 |
| Edit | Add `changes/openseo-integration` as a source. Recurrence: T8 attempt 1 FAIL, where two guide sentences overstated AKILI behavior ("runs exactly as before"; an ownership rule that does not hold on Grok Bot); and T10, where a CHANGELOG sentence ("now ships 41 skills") was made false by this spec's total of 45. Severity unchanged. |
| Severity | Medium |
| Status | applied (2026-12-30) |
