# Validation Report — `/akili-finops` Phase 1 (preflight, inventory, cost estimate)

**Verdict: PASS with 5 WARN, 0 FAIL, 0 BLOCKED.**

- All 12 tasks are `[x]` with evidence.
- Every FR-1…FR-15 and NFR-1…6 has code and test evidence, mostly reused from `test-report.md`.
- Build integrity is green on re-run: `npm test` 2655 / 2655, plus `verify:cli`, `pack:dry-run` and `git diff --check`.
- None of the five WARNs breaks a requirement. Each needs one of two things:
  - **JC's acceptance or a follow-up:** FR-8 multi-stack drift, Aurora coverage, the YAML O(n²) path.
  - **A one-line spec text fix:** the NAT claim in `design.md`.
- The fifth WARN, the Windows CI legs, can only clear on push.
- **Archive readiness:** ready once JC accepts or routes the WARNs (§11).

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Date | 2026-12-02 |
| HEAD validated | `feat/akili-finops` at `3266d59` (scrubbed history, unpushed; backup `backup/akili-finops-pre-scrub` at `8f4ddcb`) |
| Auditor | `opus` (T3). Code authors: `sonnet` Implementers only (`execution.md` §1, no escalation) → author ≠ auditor holds |
| Inputs | `proposal.md`, `requirements.md`, `design.md`, `tasks.md`, `execution.md`, `test-report.md`, `judgment.md` |
| Baseline docs | No `docs/prd.md`, `docs/ux-ui/design.md`, `docs/trd/trd.md` or `docs/specs/general-setup/` in this repository (methodology repo); root `AGENTS.md` is the constitution |
| Deliverable / AI Agent | `software` / `no` → no video final look, no eval gate |
| AWS | **No AWS call in this validation** |

## 2. Summary

| Area | Result | Notes |
|---|---|---|
| Task completion | PASS | 12 / 12 `[x]`, each with execution entry, Reviewer verdict and evidence re-run |
| File existence | PASS | Every path of design §4 present; skill tree = 23 files (design delta + 23) |
| Build integrity | PASS | §5 |
| Requirement coverage | PASS (2 WARN) | FR-8 multi-stack intent (W-1); FR-9 Aurora coverage not stated (W-2) |
| Code quality (4R, advisory) | 1 WARN | YAML flow-collection O(n²) confirmed, promised escalation not on record (W-3) |
| Design conformance | PASS (1 WARN) | `design.md` still asserts the superseded "10 identical NAT SKUs" claim (W-4) |
| Test evidence | PASS (1 WARN) | Windows legs only via CI on push (W-5) |
| Constitution impact | PASS | `AGENTS.md` *Skill Usage* bullet present; no module guide needed |

## 3. Task Completion

| Task | Status | Evidence |
|---|---|---|
| T1 money / redact / write | PASS | Pivot Record T1 (DD-26 comma amendment, JC); re-run PASS |
| T2 discover / yaml / cfn / terraform / rules | PASS | attempt 2 |
| T3 aws / preflight / live / CLI | PASS | attempt 2; budget change JC-approved |
| T4 prices + cache | PASS | attempt 2; P-21 settled by 17 JC-approved calls; budget tripwire escalated and approved |
| T5 estimate / render / goldens | PASS | attempt 3 (ceiling respected) |
| T6 SKILL.md + references | PASS | attempt 2; P-12 (FOCUS 1.4) verified at source |
| T7 command + text contracts | PASS | attempt 2 |
| T8 MCP example + docs pages | PASS | attempt 2 |
| T9 catalogs and counts | PASS | attempt 1 |
| T10 flow figure | PASS | attempt 2 |
| T11 CHANGELOG + verification | PASS | attempt 1 |
| T12 pilot (HITL) | PASS | Reviewer PASS; accepted by JC 2026-12-02 |

## 4. File Existence

| Design §4 item | Result |
|---|---|
| `.claude/commands/akili-finops.md` | present |
| `.claude/skills/finops/SKILL.md` + `references/` (8) + `scripts/finops.cjs` + `scripts/lib/` (13) | present, 23 files; no script name contains `.test.` |
| `docs/commands/akili-finops.md`, `docs/skills/finops.md` | present |
| `assets/akili-flow.svg`, `assets/akili-flow-animated.svg`, `docs/flow.md` | present, name `/akili-finops` (figure 4 hits; `docs/flow.md` alt text + Anytime line + Artifacts row) |
| `test/finops-*.test.js` | 14 files (12 author + 2 Tester) |
| `test/fixtures/finops/…` | present, synthetic (test-report NFR-5) |
| Branch footprint | `origin/dev..HEAD`: 119 files, +18,529 / −56 |

## 5. Build Integrity

All four commands were re-run by the auditor on 2026-12-02 at `3266d59`:

| Command | Result |
|---|---|
| `env -u AWS_PROFILE npm test` | **2655 / 2655 pass**, 0 fail, 0 skipped (93.8 s) |
| `npm run verify:cli` | `Summary: 15 commands \| 39 skills \| 1 plugin \| 8 resources` |
| `npm run pack:dry-run` | ok; command and skill files listed |
| `git diff --check` | clean |

## 6. Requirement Coverage

The primary evidence is `test-report.md` §7. Its matrix was cross-checked clause by clause against `requirements.md`: every scenario and every `BUT` / `AND IT MUST` clause has a named owner task and a test or HITL substitute. No `PRODUCT_BUG`, no unremediated `FAIL`.

| Req | Result | Basis / note |
|---|---|---|
| FR-1 | PASS | Real `install --tool all` into a temp HOME, 23-file tree byte-equal on every host; no installer change; no `dependencies` |
| FR-2 | PASS | Checks 1–7 in script, 8 by agent (DD-14). See O-2 / O-3 below |
| FR-3 | PASS | `refused: no profile` with zero pricing/CFN calls; `accounts.json` without account/ARN/user; Price List pinned to `us-east-1` |
| FR-4 | PASS | Closed allowlist in `aws.cjs`, 14 paid/tagging verbs refused. See O-1 below. Runtime obedience: accepted gap, T12 substitute |
| FR-5 | PASS | Denied → named action + policy ref; inventory still written |
| FR-6 | PASS | Planted CDK app / `aws.exe` never run; synth printed for the user |
| FR-7 | PASS | Two-source fixture, stale flag, parameter counts only, unparsable YAML → `not read`; mutation turns a count red |
| FR-8 | PASS, **WARN W-1** | Single-stack pilot shape proven by fixtures. With several `--live` stacks, `live.analyze` diffs each source against the *union* of stacks, so `closestSource` names the template with the most resources (T12 observed 99–160 `liveNotInIac` per source). This meets the letter of FR-8 ("fewest differences") but not its intent: the result does not tell you which source is deployed |
| FR-9 | PASS, **WARN W-2** | 0 / 1 / 2-match fixtures and dedupe pass. CloudFront and RDS Multi-AZ are `not estimated` by JC decision B (P-21). Aurora instances read `unsupported engine: aurora-postgresql`, and `AWS::RDS::DBCluster` is out of coverage. The line fails visibly, never as zero, but `references/coverage.md` never says Aurora is unsupported. In the pilot this covered the likely largest cost line |
| FR-10 | PASS | BigInt arithmetic; fixed share exact; token split enforced; goldens byte-identical except the timestamp line |
| FR-11 | PASS | Every pattern class; stdout and error gate; pilot sweep 0 hits over 43 files |
| FR-12 | PASS | `--out` outside target writes nothing inside; `assumptions.json` / `accounts.json` / prior estimates kept; FOCUS list columns only |
| FR-13 | PASS | Documentation only; tagging verbs refused |
| FR-14 | PASS | 7-action policy, future actions marked, separate role documented; `.mcp.json.example` entries + 3 warnings; CLI-only path |
| FR-15 | PASS | `binding: core`; 15 / 39 counts in `docs/cli.md`, `verify:cli`, catalogs (`flow.mjs` `SKILL_CATALOG` has `finops`); CHANGELOG `[Unreleased]` |
| NFR-1 | PASS, **WARN W-5** | Built-ins only, verified. The Windows legs (DD-16 `.exe` resolver, P-18 UNVERIFIED) have run only under `win32` simulation |
| NFR-2 | PASS | Goldens, fixed-point money, one rounding rule in `cost-model.md` |
| NFR-3 / NFR-4 | PASS | No paid or non-allowlisted call by the command. *Note:* the 17 CloudWatch `GetMetricStatistics` reads and 1 `list-metrics` call during T12 were run directly by the Leader with JC's explicit approval. They were pilot volume research, not the command, so they don't count against FR-4 |
| NFR-5 | PASS | Synthetic fixtures; history scrub 0 hits (`execution.md`); deny-list test is an accepted gap |
| NFR-6 | PASS | No host-only tool assumed; MCP optional |

**Carried `/akili-test` observations (JC asked for them here):**

| # | Observation | Verdict |
|---|---|---|
| O-1 | FR-4 names `get-template`, but the shipped allowlist leaves it out | **PASS (conformant narrowing).** FR-4 sets the outer limit ("only these"), and DD-12 records the narrower choice. `iam-readonly.md:19-21` states that `GetTemplate` is granted but never called. Optional tidy-up: add "(not used in Phase 1, DD-12)" to FR-4 |
| O-2 | `estimate` with no profile and no cached prices refuses (`refused: no profile`, exit 2) | **PASS.** This is the designed W-1 profile rule. The FR-2 clause "continues inventory-only" is owned by the command: Step 2 ("With no `prices.json` there is no estimate to run … continue with … `inventory` without `--live`") and Step 1's check-2 row. Runtime obedience is the accepted gap |
| O-3 | A bare `estimate` summary doesn't say "pricing skipped" | **PASS (advisory).** The FR-2 "states that pricing was skipped" clause is met by the command's Step 1 row text, the check-2 `missing` row and the `price list unavailable (no-cli)` reason on each line. Follow-up candidate: a top-level `pricingSkipped` field in the summary JSON, so the statement no longer depends on the agent |
| O-4 | Tester B left two temp HOME folders in the system temp directory | **Housekeeping, not a defect.** Nothing is in the repo; JC may delete them |

## 7. Linting & Code Quality

The repository has no linter; `npm test`, `verify:cli` and `git diff --check` are its gates.

**4R advisory sweep.** The 4R lenses are readability, reliability, resilience and risk. Only W-3 rises to WARN; the rest are advisory.

| Lens | Finding | Status |
|---|---|---|
| Resilience / risk | **W-3.** `yaml.cjs` `flowValue` is O(n²) on multi-line flow collections. The auditor re-measured at HEAD: 17.9 KB → 54 ms, 77.9 KB → 482 ms, so 4.4× the size costs 8.9× the time. Extrapolated to the 5 MB cap, that is ≈ 30 min. `execution.md` T2 says it would be "raised to JC at the PR-1 boundary", but the PR-1 boundary entry does not mention it. A hostile or huge target template can stall `inventory` without breaking any requirement. JC to decide: accept, or open a follow-up (cap the flow-collection length, or rewrite to linear) | open; JC decides before the PR 1 push |
| Reliability | `prices.resolve` issues one `get-products` per driver: 7 of 13 pilot argv were byte-identical repeats. The calls are free; dedupe-by-filters is a follow-up candidate | advisory |
| Reliability | T2/T3 YAML advisories still open: merge key `<<` read as a plain key; duplicate JSON logical IDs keep the last value; the 64-depth tag off-by-one; `collectRefs` runs on scrubbed properties | advisory (recorded in `execution.md`) |
| Readability | Docs nits from T8/T10/T11 not applied: the `docs/overview.md` Deliverables row says "nothing extra to install" although pricing needs AWS CLI v2; "resource ID" vs "physical resource ID" wording | advisory |
| Risk | The pilot's `cdk.out` was 48 days stale, and FR-6 forbids the command from refreshing it. The estimate is only as current as the user's last synth; the command prints the fix | by design |

## 8. Design Conformance

| Check | Result |
|---|---|
| DD-1 scripts own every AWS call and write | PASS: `aws.cjs` is the only `child_process` user, `write.cjs` the only writer (author tests + Suite A) |
| DD-12 narrower live read | PASS: `describe-stacks` and `list-stack-resources` only |
| DD-15 figure | PASS: drawn, animated SVG regenerated, `<desc>` = alt text (figure tests green) |
| DD-16 / DD-22 / DD-23 / DD-24 / DD-26 / DD-27 | PASS (author tests; Suite A for DD-16 under `win32` simulation) |
| Recorded intentional drifts | FR-2 *Price List denied* wording amended (JC, T6 gate); DD-26 comma rule amended (JC, T1); P-21 corrections (NAT operation, CloudFront unreachable); T6 verification command amended. All are recorded in `execution.md` |
| **Cross-document figure check: W-4** | P-21 (verified in T4) corrects the claim that the **10 identical `USE1-RegionalNatGateway-Hours` SKUs are Transit Gateway / Cloud WAN, not NAT**. Three places still state the superseded claim as fact: `design.md:21` (Executive Summary, "NAT Gateway hours return **10** identical SKUs"), `design.md:87` (§5 `duplicateSkus`, "10 for the 10 identical NAT-family SKUs"), `design.md:149` (DD-7 why-column, "P-20 (10 identical NAT SKUs)"). `tasks.md:170` repeats it. The dedupe rule itself is unaffected (RDS GP2 shows `duplicateSkus` 18 in T4). Fix: reword the four sites to the P-21 reading, with a correction-closure grep |
| Proposal alignment | PASS: Phase 1 scope only. `actual`, `unit` and `report` are routed to Phases 2, 3 and 5 and refused. No AWS write, no tagging, no synth/build |
| Budget | Over plan (≈ 5,500 LOC planned; 8,351 by T5; branch +18,529 including fixtures), under JC-approved budget changes at T3 and T4 (`execution.md`) |

## 9. Test Evidence Summary

| Source | Result |
|---|---|
| `test-report.md` (2026-12-02) | Overall PASS; Suite A 19 new tests, Suite B 17 new tests, both `opus` Testers distinct from the `sonnet` authors |
| Auditor re-run | 2655 / 2655 at `3266d59`, matching the report |
| E2E substitute | T12 pilot: 48 script calls, all with an explicit profile, zero non-allowlisted command calls, pilot repo unchanged, redaction 0 hits; accepted by JC |
| Accepted gaps | Agent obedience at runtime; real Windows legs (W-5); NFR-5 deny-list; MCP launch. All have reasons and substitutes |

## 10. Agent Guide / Constitution Impact

`execution.md` has no `## Constitution Impact` section. The spec adds a command and a skill, not a module with its own conventions. Root `AGENTS.md` carries the `finops` *Skill Usage* bullet, and the governance counts are updated. No child guide or `## Module Guides` entry is due. `/akili-archive` still owes the CodeGraph re-index.

## 11. Remediation

| # | Item | Severity | Proposed route |
|---|---|---|---|
| W-1 | FR-8 multi-stack drift compares against the union of live stacks | WARN | Follow-up spec: pair stack ↔ template by name or by synthesized stack, then compute closest per stack. Or accept and note the limit in `iac-sources.md` |
| W-2 | Aurora (`aurora-*` engines, `AWS::RDS::DBCluster`) unpriced and not stated in `coverage.md` | WARN | Short term: one line in `references/coverage.md` stating that Aurora is not covered in Phase 1. Later: Aurora pricing as follow-up scope |
| W-3 | `yaml.cjs` `flowValue` O(n²); promised escalation not on record | WARN (advisory) | JC to decide: accept the residual risk, or open a follow-up `fix/` (linear scan or a size cap) before or after the PR 1 push |
| W-4 | `design.md:21`, `:87`, `:149` and `tasks.md:170` keep the superseded "10 identical NAT SKUs" claim | WARN (spec text) | Factual correction with correction closure; no code change |
| W-5 | Windows legs (P-18) verified only under simulation | WARN | Clears when the CI Windows legs pass on JC's push |
| O-1…O-4 | `/akili-test` observations | PASS / advisory | §6; optional FR-4 parenthetical; optional `pricingSkipped` summary field; temp-folder cleanup by JC |

## 12. Archive Readiness Recommendation

**Ready for `/akili-archive changes/akili-finops`** once JC has:

- accepted or routed W-1, W-2 and W-3;
- decided whether W-4 is fixed before the archive.

W-5 cannot clear before a push, so it is carried as a known open item into the PR. No `FAIL` blocks the archive. Push, PR, tag, release and `akili update` stay JC-only.
