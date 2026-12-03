# Archive Summary — changes/akili-finops

**Outcome:** `/akili-finops` and the `finops` skill shipped (Phase 1: IaC inventory plus a list-price monthly estimate, read-only and free). 16/16 tasks PASS, validation PASS with every actionable WARN closed, `npm test` 2,689/2,689. Branch `feat/akili-finops` is local and unpushed.

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/akili-finops` |
| Archived | 2026-12-03 |
| Branch | `feat/akili-finops` (from `dev`; not pushed) |
| Owner / approver | JC |
| Commits | 43 since the spec approval `625002e` |

## 2. Original Spec Path

`docs/specs/changes/akili-finops/`

## 3. Archive Date

2026-12-03

## 4. Final Status

| Item | Result |
|---|---|
| Tasks | 16 / 16 `[x]` (12 planned + T13–T16 from validation) |
| Tests | `npm test` 2,689 / 2,689 pass, 0 skipped |
| Validation | PASS · 0 FAIL · 5 WARN: W-1…W-4 closed after validation, W-5 open until CI |
| Budget (final limits, JC-raised) | tasks 16 / 16 · review rounds 34 / 38 · authored LOC 11,185 / ≈ 12,000 (fixtures excluded) |

## 5. Requirements Delivered

| Requirement | Delivered |
|---|---|
| FR-1 | `/akili-finops` command and the packaged `finops` skill |
| FR-2 | Preflight: date and prerequisite checklist on every run, first |
| FR-3 | Profile and account handling |
| FR-4 | AWS call allowlist, read-only and free (`scripts/lib/aws.cjs`) |
| FR-5 | Access denied degrades gracefully |
| FR-6 | Target content is data; target code is never executed |
| FR-7 | Inventory of every IaC source (CDK synth, CFN YAML/JSON, SAM, Serverless, Terraform plan/state); linear YAML flow collections (T14) |
| FR-8 | Opt-in live read and drift, per live stack, never the union (T13) |
| FR-9 | Price retrieval and `prices.json` with the exactly-one rule; coverage incl. Aurora (T15) and Aurora MySQL Standard from the `Any` SKUs (T16) |
| FR-10 | Deterministic estimate, visible assumptions, fixed vs. variable |
| FR-11 | Redaction gate on every write |
| FR-12…FR-15 | Output files and location; tagging plan (documentation only); setup references and MCP guidance; governance, docs, catalogs, CHANGELOG |
| NFR-1…NFR-6 | Zero runtime dependencies; determinism; USD 0.00 per run; no AWS state change; public-repo safety (leak grep before every commit, one history scrub, backup branch kept); tool-agnostic command text |

## 6. Files Changed Summary

| Area | Files |
|---|---|
| `.claude/skills/finops/` | `SKILL.md`, `references/` (8 files: coverage, cost-model, focus-columns, iac-sources, iam-readonly, mcp, setup, tagging), `scripts/finops.cjs` + `scripts/lib/*.cjs` (13 modules: aws, cfn, discover, estimate, live, money, prices, redact, render, rules, terraform, write, yaml) |
| `.claude/commands/akili-finops.md` | the command |
| `test/` | 16 `finops-*` test files; `test/fixtures/finops/**` (sources, goldens, trimmed real Price List responses) |
| Docs and catalogs | `docs/commands/akili-finops.md`, `docs/skills/finops.md`, README / overview / flow catalogs and counts, the flow figure, `.mcp.json.example`, `CHANGELOG.md` `[Unreleased]` |
| Totals | 64 non-spec files, 11,185 authored insertions (excluding `docs/specs/**` and `test/fixtures/**`) |

## 7. Test Evidence Summary

`test-report.md` (2026-12-02): Overall PASS, 2 suites, 36 new tests, Testers on `opus` distinct from the `sonnet` authors. T13–T16 added 34 more (2,655 → 2,689), each with Reviewer-run falsifiers.

## 8. Validation Summary

`validation-report.md`: PASS with 5 WARN, 0 FAIL, 0 BLOCKED. Every FR passes.

## 9. Accepted Warnings Or Follow-Ups

| Item | State |
|---|---|
| W-1 multi-stack drift | Closed by T13 |
| W-2 Aurora unpriced | Closed by T15 (8 calls) and T16 (2 calls) |
| W-3 YAML O(n²) | Closed by T14 |
| W-4 NAT text | Closed by the JC-approved text correction |
| W-5 Windows legs simulated | **Open**: clears when the `windows-latest` CI legs pass on JC's push |
| Aurora `Any` = Aurora MySQL | Inference from calls A/B, recorded in P-24; verified for us-east-1 only, other Regions fail visibly |
| Kaizen pending items | 4 in `docs/specs/kaizen/changes--akili-finops.md` (1 upstream, 1 standardization, 1 digest-update, 1 factual-sweep), for Apply Mode on `dev` |
| Release | Minor (new command and skill), JC's call; no push, tag or publish yet |

## 10. Historical Notes

- Pivot at T1 (DD-26 comma rule, JC-approved).
- Three budget raises by JC: at the T3 gate, at the T4 tripwire (where JC also set the LOC rule that excludes fixtures), and at the validation follow-up. The task cap went to 16 for T16.
- 27 AWS calls in total (17 at T4, 8 at T15, 2 at T16). Each list was shown to JC in full and approved before any call ran; every call was read-only and free, with the profile name redacted as `<profile>` in the repo.
- History scrub before validation; the `backup/akili-finops-pre-scrub` branch is kept until the merge.

## 11. Diagrams

The spec has no `diagrams/` folder and no baseline diagram slot. The README flow figure gained the `/akili-finops` node in T10.
