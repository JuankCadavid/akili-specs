# Test Report: changes/akili-finops

**Overall: PASS.** `npm test` → **2655 / 2655 pass, 0 fail, 0 skipped** (2619 before this run + 36 new). Both suites returned `STATUS: PASS`; no `PRODUCT_BUG`. Every FR-1…FR-15 scenario and every `BUT` / `AND IT MUST` clause has test evidence, except three accepted gaps: agent obedience at runtime, the real Windows legs, and the "no client names" deny-list (§9).

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Date | 2026-12-02 |
| Branch / HEAD under test | `feat/akili-finops` at `34b5774` (after the approved history scrub) + the two new test files |
| Depth | Full (compact) — `Deliverable: software`, `AI Agent: no` (no Agent Evals section) |
| Leader | `opus` (T1), writes no tests |
| Testers | 2 × `opus`, in parallel. The code under test was written only by `sonnet` Implementers (`execution.md`, no model escalation), so author ≠ tester holds. No `akili-tester` wrapper exists; the Testers were subagents seeded with `.agents/tester.md` |
| AWS | **No AWS call in this run.** Tests use the injected runner or the shipped stub (`AKILI_AWS_BIN` / `AKILI_AWS_STUB`), PATH emptied, `AWS_PROFILE` unset |

## 2. Summary

| Suite | Tester | Status | New tests | Author tests cited | Command |
|---|---|---|---|---|---|
| A — scripts: unit + CLI integration | `opus`, effort high | `PASS` | 19 (`test/finops-suite-a-gaps.test.js`) | `finops-{money,redact,write,aws,prices,estimate,inventory,cli,golden}` | `env -u AWS_PROFILE node --test test/finops-*.test.js` → 350 / 350 |
| B — command, skill, docs text contracts + install | `opus`, effort medium | `PASS` | 17 (`test/finops-suite-b-gaps.test.js`) | `finops-{command,skill,docs}`, `install-cursor`, `akili-panel-catalog`, `akili-marketing-docs`, `docs-overview`, `flow-figure-contract` | `node --test test/finops-suite-b-gaps.test.js` → 17 / 17; cited files → 101 / 101 |
| Full suite (Leader, after both Testers finished) | — | `PASS` | — | — | `env -u AWS_PROFILE npm test` → 2655 / 2655; `git diff --check` clean |

- **Delegation:** 2 suites, 2 Testers spawned in parallel (independent files; each ran only its own files); none inline. Skills: `tdd` both suites, `systematic-debugging` on standby for A; Leader deviation from the task lists: none.
- **Author TDD coverage was cited, not rewritten.** New tests target only clauses the author tests did not prove.
- **Lookup note (both Testers):** no TRD or UX/UI document exists in this repository; the reference sections are `none`.
- **Leak sweep on the new files:** 0 hits for the pilot client, its profile or stack names; the only 12-digit numbers are the synthetic SQS tier bounds `100000000000` / `200000000000`.

## 3. Backend Unit Tests (Suite A, script modules)

New tests prove (all PASS):

| Clause | What the new test pins |
|---|---|
| FR-2 Missing AWS CLI, `estimate` | Completes inventory-only; every Price List line reads `price list unavailable (no-cli)`; nothing spawned; target unchanged |
| FR-2 Price List denied | No cache: one attempt, then `price list unavailable (denied (pricing:GetProducts))`. With cache: note `pricing unavailable (denied (pricing:GetProducts)): cached prices used`, `prices.json` bytes kept |
| FR-3 BUT (no call on an unconfirmed identity) | `estimate --live` without `--profile`, `AWS_PROFILE` set → `refused: no profile`, zero pricing / cloudformation calls; cached path: zero calls, no Accounts row |
| FR-3 Price List always `us-east-1` | CLI with `--region eu-west-1`: argv ends `--region us-east-1`, the filters carry `eu-west-1` |
| FR-4 / FR-13 | 14 paid and tagging verbs (`ce`, `cloudwatch`, `logs`, `athena`, tagging API, `update-stack`, …) refused even with a permissive runner; allowlist services = {cloudformation, pricing, sts} |
| FR-6 | Planted CDK app code (`cdk.json` app, npm scripts, `node_modules/.bin/cdk`) never run; planted `aws.exe` under simulated win32 (`.`, relative, empty, quoted, case-folded PATH entries) never resolved, with a control |
| FR-7 §8 mutation | Dropping one resource from a fixture changes that type's count |
| FR-9 BUT (not first, not average) | Ambiguous match in both list orders |
| FR-11 | An ARN in a user operation name reaches no generated file and no stdout; a combined-token figure with an ARN-bearing name → exit 3, exact rule text, no value echoed |
| FR-12 | `estimate` with `--out` outside the target leaves the target byte-identical; an edited `assumptions.json` + two cached re-runs keep `assumptions.json` and `prices.json` bytes |
| NFR-1 | Every `require` in the 14 scripts is a Node built-in or an existing sibling; no ESM import |
| NFR-3 / NFR-4 | Sweep including `pricing get-products`; a real child process through the stub (`estimate --prices refresh`): `AWS_PROFILE` / `AWS_REGION` scrubbed, the standard SQS SKU picked, FIFO / Fair never |
| NFR-5 | Fixtures synthetic: the only 12-digit runs are the SQS tier bounds; ARNs use `XXXXXXXXXXXX`; no keys or emails |

## 4. Frontend Unit Tests

None: the spec ships no UI (a command prompt, a skill and Node scripts).

## 5. Integration Tests (Suite B, text contracts + install)

| Clause | What the new test pins |
|---|---|
| FR-1 Install on every host | Real `install --tool all` (+ Grok Bot via `AKILI_GROKBOT_TARGET`) into a temp HOME: the 23-file `finops` tree lands byte-equal on every host; `doctor` exit 0, no `MISSING` |
| FR-1 AND IT MUST | No `finops` in `bin/*.js` (no installer change); `dependencies` empty and every `require` is a built-in or a file inside the skill |
| FR-1 Unknown mode BUT | "run no script", "**stop**", later modes absent from the usage grammar; docs page and CHANGELOG restate it without overstating |
| FR-2 | Check 8 (MCP row) informational in `setup.md` and the docs page |
| FR-3 | The skill text also forbids calls on an unconfirmed identity |
| FR-4 | The allowlist restated in `SKILL.md`, the docs page and the CHANGELOG matches, with no write or paid verb (mutant guard); paid call in a future mode: announce count + price, then approval (`iam-readonly.md`) |
| FR-6 | Build commands are printed for the user, never run |
| FR-14 | The JSON policy grants exactly 7 actions, none from a later phase; later-phase actions marked future, separate role documented, never created; works with the AWS CLI only (skill, command, docs; the MCP example has no write flag or banned server) |
| FR-15 | Every hand-written catalog row; the skill page file count equals the disk (23) |
| NFR-6 | The skill and references assume no host-only tool |

**Install / doctor (temp HOME, never the real one):** `install --tool all --dry-run` exit 0 (CLAUDE 63, OPENCODE 62, ANTIGRAVITY 215, CODEX 62, CURSOR 62; total 464). `doctor --tool all` exit 0: CLAUDE ok 63; OPENCODE / ANTIGRAVITY / CODEX / CURSOR ok 62; missing 0; "All checks passed". Grok Bot: installed 62, doctor HEALTHY.

## 6. E2E Tests

No automated E2E: the end-to-end path is an agent running the command against a real AWS account. Its substitute was the **T12 pilot** (read-only, HITL, accepted by JC 2026-12-02): 48 script calls + 17 approved CloudWatch reads, all with an explicit profile, zero non-allowlisted calls, pilot repo unchanged, redaction sweep 0 hits (`execution.md`, T12 entries).

## 7. Coverage & Traceability

| Requirement | Scenarios / clauses | Evidence | Result |
|---|---|---|---|
| FR-1 | Install on every host (+ 2 AND IT MUST); Unknown mode (+ BUT) | B new ×4; `finops-command` | PASS |
| FR-2 | Missing AWS CLI (+ AND, BUT); Price List denied (+ AND, amended); Everything present (+ AND IT MUST date first) | `finops-cli` ×4; A new ×3; `finops-command` Step 1; B new (check 8) | PASS |
| FR-3 | Shell default differs (+ BUT); Accounts record (+ AND IT MUST NOT); us-east-1 body | `finops-cli`, `finops-golden`, `finops-write`, `finops-aws`; A new ×3; `finops-command` Step 2; B new | PASS |
| FR-4 | Write attempt (+ BUT); Paid call in a future mode (+ AND IT MUST) | `finops-aws`, `finops-command`; A new (14 verbs); B new ×2 | PASS (runtime half: §9) |
| FR-5 | Live read denied (+ AND); expired credential body | `finops-cli` ×2, `finops-aws` | PASS |
| FR-6 | Injected instruction (+ BUT); CDK without synth (+ BUT); target code never executed | `finops-inventory`, `finops-cli`, `finops-command`; A new ×2; B new | PASS (runtime half: §9) |
| FR-7 | Two sources (+ AND IT MUST); Stale; Parameter multiplier (+ BUT); Unparsable YAML (+ BUT) | `finops-inventory` ×4; A new (mutation) | PASS |
| FR-8 | Pilot shape (+ AND IT MUST); Stack not found | `finops-cli` ×2; T12 pilot (deviation recorded: multi-stack drift compares against the union of live stacks) | PASS |
| FR-9 | Ambiguous (+ BUT); Model not in Price List (+ AND); Old prices | `finops-prices`; A new | PASS |
| FR-10 | Fixed cost (+ AND, amended); Missing assumption (+ BUT); Summed tokens; Determinism; list-price body | `finops-estimate`, `finops-golden`; A new (FR-11/FR-10) | PASS |
| FR-11 | Account number in a parameter file (+ AND); Gate catches a leak; stdout/error gate | `finops-write`, `finops-inventory`, `finops-cli`; A new ×2 | PASS |
| FR-12 | Out-of-repo output; Existing assumptions; file set / FOCUS / never `BilledCost` | `finops-cli`, `finops-write`, `finops-golden`, `finops-estimate`; A new ×2 | PASS |
| FR-13 | BUT no IaC edit, no tagging API, no cost-allocation activation | `finops-golden`; A new (tagging verbs refused) | PASS |
| FR-14 | IAM reference, MCP entries, warnings (+ AND IT MUST CLI only) | `finops-skill`, `finops-docs`; B new ×3 | PASS |
| FR-15 | Governance, docs, catalogs, CHANGELOG | catalog / docs / figure tests; `install-cursor` `SKILL_FILE_EXPECTED`; B new ×2 | PASS |
| NFR-1 | Built-ins only; CI matrix | A new; B new; `pack:dry-run` (T11) | PASS (Windows legs: §9) |
| NFR-2 | Determinism, BigInt, one rounding rule | `finops-golden`, `finops-estimate`, `finops-money` | PASS |
| NFR-3 / NFR-4 | USD 0.00; zero non-allowlisted calls | `finops-aws`, `finops-cli` sweeps; A new ×2; T12 call log | PASS |
| NFR-5 | Synthetic fixtures; no client names | A new (fixture scan); history scrub verified 0 hits (`execution.md`) | PASS (deny-list: §9) |
| NFR-6 | Tool-agnostic command | `finops-command`; B new | PASS |

## 8. Remediation

None required: no `FAIL`, no `PRODUCT_BUG`. Observations for `/akili-validate` (not defects):

| # | Observation | Source |
|---|---|---|
| O-1 | FR-4 names `cloudformation get-template`, but the shipped allowlist leaves it out (DD-12 narrows it); `iam-readonly.md` documents it as granted but unused. The spec text is wider than the code, not the reverse | Both Testers |
| O-2 | `estimate` without `--profile` and without `prices.json` exits 2 (`refused: no profile`) even when no CLI exists; FR-2's "continues inventory-only" comes from the `inventory` route, as the command text (Step 2) documents | Tester A |
| O-3 | A bare `estimate` stdout summary does not itself say "pricing skipped"; each line names `price list unavailable (no-cli)` and the preflight note says it | Tester A |
| O-4 | Tester B left two scratch HOME directories under the system temp folder (its `rm` was denied); nothing in the repository | Tester B |

## 9. Accepted Gaps

| Gap | Why not automated | Substitute |
|---|---|---|
| Agent obedience at runtime (FR-4 "even if an MCP offers it", FR-3 "asks for confirmation", FR-6 Never run) | Text tests prove presence, not obedience (requirements §8) | T12 pilot transcript: zero non-allowlisted calls (accepted by JC) |
| Real Windows behaviour (`aws.exe` resolver, symlinks, CRLF) | No Windows host here; the resolver is simulated under `win32` | CI Windows legs on JC's push |
| NFR-5 "no client names" as a test | A deny-list would itself put the names in the repository | Manual leak sweep before every push (0 hits on 2026-12-02, history included) |
| MCP servers actually launching | Installing them is out of scope | Documented as optional; not run |
