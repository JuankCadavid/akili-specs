# Archive Summary: OpenSEO Integration

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/openseo-integration` |
| Branch | `feat/openseo-integration` (local only: not pushed, no PR) |
| Archive commit base | `9d4448c` |
| Approval Mode | gated |
| Archived by | `/akili-archive`, on the session user's request (Juan Carlos's decision to archive with T11 deferred) |

## 2. Original Spec Path

`docs/specs/changes/openseo-integration/`

## 3. Archive Date

2026-12-20

## 4. Final Status

**Delivered: T1–T10 done; T11 deferred.** Validation: PASS with 7 WARNs, 0 FAIL (two WARNs fixed during validation). Tests: 3006 / 3006 pass.

T11 (the HITL live walk against a connected OpenSEO MCP) was deferred by Juan Carlos on 2026-12-20. It remains the only gate for the runtime behavior of the bridge and for premises P-8, P-9 and P-10 (see section 9).

## 5. Requirements Delivered

| ID | Delivered | Notes |
|---|---|---|
| FR-1 | Bundle bytes locked (sha256, raw bytes, reversal to upstream) | |
| FR-2 | `LICENSE`, `NOTICE`, `UPSTREAM.md` per skill; attribution to Ben Senescu (MIT) | |
| FR-3 | Core `seo-audit` untouched | Empty diff against `0351233` and `a271a4d` |
| FR-4 | Detection by tool presence, no call before consent | Runtime check deferred (T11, P-10) |
| FR-5 | One consent question; the AI visibility audit is an add-on choice | Runtime check deferred (T11) |
| FR-6 | Chain `seo-project-setup` → `openseo-audit` → `seo-report` → `ai-visibility-audit` | |
| FR-7 | Section 14 *OpenSEO Findings*; `OS-<n>`; off-repo actions kept out of the prompt | WARN C11 (follow-up) |
| FR-8 | Failure never blocks Phases 1–5; closed state set | |
| FR-9 | Guide `docs/integrations/openseo.md` with a leak-scan test | "free check" rests on P-8 (T11) |
| FR-10 | Foreign copies survive `install` / `update` on 6 targets | |
| FR-11 | 45 skills; pages, rows, governance category, panel catalog | |
| FR-12 | One CHANGELOG entry with full attribution | |
| NFR-1–6 | No network or spec reads in tests; English; no MCP config or `model:` key; `-text` lines; green gates; +47 command lines | NFR-4 CRLF only in Windows CI |

## 6. Files Changed Summary

44 files, 2,618 insertions and 55 deletions over `a271a4d`, excluding `docs/specs/`.

| Area | Files |
|---|---|
| Bundle | `.claude/skills/{seo-project-setup,openseo-audit,seo-report,ai-visibility-audit}/{SKILL.md,LICENSE,NOTICE,UPSTREAM.md}` (16), `.gitattributes` |
| Command | `.claude/commands/akili-seo.md` (prerequisite 8, Tool Inventory, Phase 0 steps 6–7, Phase 2C, section 14, Phases 4–5, Checklist, Error rows) |
| Installer | `bin/akili.js` (`VENDORED_ENTRIES` +4 names) |
| Panel | `.claude/skills/akili-panel/hooks/flow.mjs` (`SKILL_CATALOG` +4) |
| Docs | `docs/integrations/openseo.md`, 4 `docs/skills/*.md` pages, `docs/skills/README.md`, `docs/skills/governance.md`, `docs/overview.md`, `docs/cli.md`, `docs/commands/akili-seo.md`, `CHANGELOG.md` |
| Tests | New: `openseo-bundle`, `install-openseo-foreign`, `openseo-bridge`, `openseo-guide`, `openseo-coverage`. Updated count consumers: `install-cursor`, `install-akili-panel`, `akili-panel-flow`, `akili-panel-cli-coverage`, `akili-marketing-docs`, `diagram-design`, `seo-analytics`, `fixtures/doctor-codex-baseline.txt` |

## 7. Test Evidence Summary

`test-report.md`: overall PASS, 3006 / 3006, 0 `PRODUCT_BUG`. One opus Tester; 5 mutations against existing gates all went red; 11 new tests, each shown red first. Accepted gaps: runtime agent behavior (T11), P-8, Windows CRLF (CI), and KZ-002 overstatement beyond file existence (Reviewer-checked).

## 8. Validation Summary

`validation-report.md`: PASS with WARNs, 0 FAIL. Fixed during validation: the budget record (F3) and the requirements index (F4). DD-1 to DD-14 and all four execute-time amendments conform.

## 9. Accepted Warnings Or Follow-Ups

| # | Item | Route |
|---|---|---|
| 1 | **T11 HITL live walk**: runtime consent, P-8 (`whoami` free), P-9 (OAuth prompt), P-10 (presence detection), runtime privacy and no-duplication | Maintainer check (Juan Carlos). If P-8 or P-10 is refuted: Pivot-class correction to the guide, the CHANGELOG entry and `akili-seo.md` step 6 / 2C.1 |
| 2 | C11 and the T7 advisories: `OS-<n>` only for repo-actionable moves; record `OpenSEO: run`; keep `<reason>` in the fallback; 2C.5 on a stop; `seo-report` missing | Follow-up proposal |
| 3 | K2: `AGENTS.md` *Skill Usage* and *Skill Governance* do not mention the bundle or the new category | Recorded as `guide-sync` pending items (P1, P2) in `docs/specs/kaizen/changes--openseo-integration.md`. This branch is not apply-capable; they are applied on `dev` |
| 4 | Doc and test polish: A3 in the CHANGELOG; command-page order; anchor fallbacks in two tests; `docs/skills/README.md:7` "the one skill"; the `install-cursor.test.js:268` comment | Follow-up |
| 5 | C10 (section 14 present without MCP), D7 (`doctor` exit 1 on home state), Windows CRLF | Accepted |

## 10. Historical Notes

- **Budget tripwire** fired at T8: about 2,241 lines against about 2,150. The cause was vendored bytes and provenance files at about 1,001 lines against about 715 estimated. The user raised the budget to about 2,600; the final count is 2,618.
- **Side effect at T4, attempt 1:** the `update` test ran the real `npm install -g akili-specs@latest`, which upgraded the maintainer's global package from 2.48.0 to 2.49.0. The test now puts stub `npm`/`pnpm` first on `PATH`. The user chose to leave 2.49.0 in place and report it to Juan Carlos.
- **Execute-time spec corrections** (single-answer factual corrections, logged in `execution.md`):
  - T5: the never-stop rule became a separate sentence.
  - T6: the AI visibility audit only runs on top of the OpenSEO audit.
  - T7: auth expiry records `stopped at`.
  - T9: DD-1 now relaxes rules 1 and 2.
- Rework: 7 of 10 tasks needed a second attempt (one Reviewer FAIL each); no HALT, Pivot or `FATAL_FAIL`.

## 11. Diagrams

The spec has no `diagrams/` folder and no baseline diagram slot. `assets/flow/` is unchanged: Phase 2C is a step inside `/akili-seo`, not a new command in the flow figure.
