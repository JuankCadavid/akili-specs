# Execution Log: `/akili-finops` — Phase 1

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Approval Mode | `gated` (tasks.md Document Control) |
| Base commit | `625002e` |
| Branch | `feat/akili-finops` (local commits only — no push, PR, release or `akili update`) |
| Owner brief (2026-12-01, JC) | "JC approved execution. Any AWS call must use --profile <profile> and stay read-only and free. No push/PR/release/akili update. Pause at the next gate (task-level or PR-1 boundary) and if the stop budget (13 tasks / ~6,600 lines / 24 rounds) is reached." |
| Owner brief (2026-12-01, JC, PR-1 boundary → T6) | Verbatim: "JC says continue with T6 and onward, no push until T9 makes the tests green. PR 1 and PR 2 are pushed only with JC's later explicit OK. Record that. Pause at any gate that needs JC, a budget tripwire, a pivot, any AWS call beyond the approved 17, or T12. AWS only --profile <profile>, read-only and free. No push/PR/release/akili update." Reading: Approval Mode stays `gated` for exceptions, while routine task-to-task gates T6→T11 are pre-approved by this brief; T12 (HITL) is a stop. Push of PR 1 and PR 2 needs JC's separate explicit OK even after T9 turns the suite green |
| Leader | Claude Code, `opus` (T1 tier) |
| Implementer / Reviewer | No Step 8E wrappers in this repo → fallback subagents seeded from `.agents/implementer.md` / `.agents/reviewer.md`: Implementer `sonnet` (T2), Reviewer `opus` (T3, ≠ T2) |
| Personas | `.agents/` copied from the main checkout into this worktree, then `node bin/akili.js doctor --agents --fix --allow-branch` (implementer/leader/reviewer/tester outdated sections FIXED; "No persona drift blocking CI") |
| Budget (design §13) | 12 tasks · ≈ 5,500 LOC · 24 review rounds; tripwire **13 tasks / ≈ 11,000 LOC / 32 rounds** (raised by JC 2026-12-01 at the T3 gate from 13 / ≈ 6,600 / 24 — see *Budget change: T3 gate*); **LOC = authored lines only, excluding `test/fixtures/**`** (JC 2026-12-01 — see *Budget change: T4 tripwire*) |

## 2. Task Execution History

### T1 — `money.cjs`, `redact.cjs`, `write.cjs` + tests — **PASS**

| Field | Value |
|---|---|
| Date | 2026-12-01 |
| Final status | PASS (attempt 1) |
| Attempts | 1 |
| Skills | `tdd` (as listed; no deviation) |
| Effort | `high` (above the `medium` default: disclosure boundary for a public repo) |
| Requirements covered | FR-11 (both scenarios), FR-12 (`Out-of-repo output`, `Existing assumptions`, `accounts.json` merge body), FR-3 `Accounts record`, NFR-1, NFR-2, NFR-5 |

**Attempt 1**

- Files changed (new): `.claude/skills/finops/scripts/lib/money.cjs` (134), `redact.cjs` (102), `write.cjs` (244); `test/finops-money.test.js` (109), `test/finops-redact.test.js` (193), `test/finops-write.test.js` (312). Scripts 480 LOC, tests 614 LOC. No fixture directory (all identifiers built at runtime).
- Red run (observed): money stub → 9 assertion reds (`expected: '0.0450000000' actual: '0'`, `expected: '25.00' actual: '0'`); redact stub → 14/16 assertion reds (`expected: 'owner <redacted:account>' actual: 'owner 123456789012'`); write: first stub only threw (not counted as a red), naive writer → 18/23 assertion reds (`expected: 'client' actual: 'akili'`).
- Implementer verification: `node --test test/finops-money.test.js test/finops-redact.test.js test/finops-write.test.js` → 48/48 pass (Node 22). `npm test` → 2351 tests, 80 fail (see Issues).
- Falsifiers (executed post-change, Implementer-reported, then reverted; Reviewer independently re-ran 3, 5, 7, 2):
  1. `Number` float path in `render` → as worded (3 × `0.1000000001` at 10 decimals) **did not go red** — a float renders the same 10 digits. Substituted a 20-digit assertion: `expected: '0.30000000000000000000' actual: '0.29999999999999998890'`.
  2. Tier sort removed → red via thrown `tiers must start at 0` (summing explicit ranges is order-independent, so `applyTiers` now validates start-at-0 / contiguous / covering tiers; the red is a throw, not a wrong sum).
  3. Bare `/\d{12}/g` → false-positive test red; trailing-dot exclusion `(?![\d,_.])` → `…012.` sentence test red.
  4. `db-\w+` → `expected: 'db-cafe stays' actual: '<redacted:physical-id> stays'`.
  5. Component `lstat` skipped → planted-symlink tests red (`expected the call to throw`).
  6. Scan moved after `rename` → tests 11, 12, 23 red (`expected: false actual: true` — file exists after refusal).
  7. `mergeAccounts` replaces → `expected: 'client' actual: 'akili'`.
- Evidence re-run (non-author, Leader-inline): **VERIFIED** — `node --test` on the three files 48/48 pass; `npm test` 2351 / 2271 pass / 80 fail (matches the Implementer); 12-digit literal grep over the new files → 0 hits; `git status --porcelain` → only the six new files.
- Reviewer (`opus`): **PASS** — "T1 meets FR-11, FR-12 (the write rules), FR-3 (the Accounts record), NFR-1/2/5, DD-6/17/23/26 and design §5/§7 … ISSUES: 0." Re-ran falsifiers 3, 7, 5, 2 in a scratch copy (each red).
- runtime events: none
- spawns: Implementer 20 calls, 142,447 tokens, ended complete; Reviewer 10 calls, 109,931 tokens, ended complete.

**Implementer assumptions (verbatim summary, accepted by the Reviewer)**

- Money values are exact BigInt rationals `{n,d}`, not scaled integers; `parse` rejects input finer than 10 decimals; rounding happens only in `render` (half-up, away from zero). Rounding at 10⁻¹⁰ inside `mul` would have contradicted "round at render only".
- `scan()` returns classes alphabetically; the refusal message uses a display order with `arn` first to match FR-11's `redaction: arn, account-id in <file>`; `err.classes` stays alphabetical.
- The account class scrubs to `<redacted:account>` per FR-11, not `<redacted:account-id>`.
- DD-26 implemented as written, so a comma-adjacent run (`<12 digits>,<12 digits>`) is not caught — flagged as fail-open.
- An existing `accounts.json` row keeps its `label` and `region`; only `modes` grows; `ownership` changes only on an explicit flag; a new profile needs an ownership value; only the five FR-3 fields are stored.
- A write to an existing `assumptions.json` throws `EXISTS` (also for a differently cased name); a corrupt `accounts.json` throws `BADJSON` and is never replaced.
- With `--out` omitted, `resolveRoot` refuses `docs` or `finops` if either is a symlink in the target.
- The `lstat`→write window can race a concurrent directory swap; noted in the module header, accepted for a single short-lived CLI process.

**ADVISORY (Reviewer 4R lenses — recorded, not tasks)**

- RISK: `writeFile(root, "accounts.json", …)` could overwrite the file wholesale; FR-12's rule holds only if callers use `writeAccounts`.
- RISK: `mergeAccounts` copies unmatched existing rows with `{...r}` and the document with `{...doc}`; a hand-edited extra field would survive a merge.
- READABILITY: secret-key scrubbing also consumes the keyword (`aws_<redacted:secret-key>`).
- RELIABILITY: FR-12 "never overwritten without confirmation" — `writeFile` has no confirmed-overwrite path yet.
- RESILIENCE: `resolveRoot` TOCTOU window; with `--out`, only the first missing component is checked for a dangling link.
- RISK: the trailing-comma case `<12d>,` has no test (spec-literal; pin once DD-26 is settled).

**Issues encountered → raised at the T1 gate (spec tensions, not advisories)**

1. **DD-26 vs FR-11 (Reviewer Pivot evidence).** DD-26's "not adjacent to … `,`" lets a 12-digit account number followed by a comma through: `{"AccountId": <12d>, …}` and `[<12d>,<12d>]` → `scan` returns `[]` (leak written); `<A>, <B>` → `scan` reports it but `scrub` leaves `<A>` in clear. Proposed amendment: exclude only `<digit>,` before and `,<digit>` after (thousands separators). Needs JC sign-off.
2. **T1 Done vs `npm test` (Leader).** T1 Done expects only the `SKILL_FILE_EXPECTED` red until T9; at HEAD 77 further tests fail because `.claude/skills/finops/` exists without `SKILL.md` until T6 (akili-panel FR-1..4 suites, per-host doctor tests, `list` summary counts, cursor/grokbot/nestjs-official-skills suites, docs catalog checks (a)/(c)/(d)). T5's PR-1 boundary ("green except the expected T9-owned reds … listed by name") inherits the same gap.

**Running totals (Budget Tripwire check)**: tasks 1 / 12 · LOC 1,094 / ≈ 5,500 (tripwire ≈ 6,600) · review rounds 1 / 24 → under budget.

## Pivot Record: T1

| Field | Value |
|---|---|
| Date | 2026-12-01 |
| Trigger | T1 Reviewer Pivot evidence (DD-26 vs FR-11) + Leader finding (T1 Done vs `npm test`), raised at the T1 gate |
| Decision (JC, verbatim) | "JC approves: amend DD-26 so a comma counts as a separator only with a digit on both sides, add tests for that case and for a JSON field, re-test and re-review T1. Option (a): add a minimal finops/SKILL.md stub in T2 so the expected failures match the T9 list. Then continue execution; pause at the next gate that needs JC and at the PR-1 boundary (after T5). AWS only --profile <profile>, read-only and free. No push/PR/release/akili update." |
| Amended | `design.md` DD-26 + Document Control *Corrections*; `tasks.md` T1 (status `[~]`, amendment bullet), T2 (stub `SKILL.md` bullet). `requirements.md` FR-11 unchanged — its class list names no comma rule (backward sweep: no reference to the removed clause outside design.md DD-26) |
| Leader reading of the comma rule | JC's rule — "a comma counts as a separator only with a digit on both sides" — read literally would still treat the comma in a compact JSON array `[<12 digits>,<12 digits>]` (digits on both sides) as a separator and leak both numbers, which is the JSON case JC asked to test. A digit-grouped number holds at most 3 digits per group, so a 12-digit run is never one group of a grouped number. The amendment therefore states the consequence: **a comma never shields a 12-digit run**. This satisfies the rule's intent (a comma only separates digit groups) and fails closed. Reported to JC at the next stop |
| Gate mode from here | Owner brief: continue; pause at the next gate that needs JC (HALT, Pivot, budget tripwire, FATAL_FAIL, an unearned skip, a waiver) and at the PR-1 boundary after T5. Routine per-task gates T1 (re-run) → T5 are logged `auto-approved (owner brief 2026-12-01)` |

### T1 — post-Pivot re-run (DD-26 comma amendment) — **PASS**

| Field | Value |
|---|---|
| Date | 2026-12-01 |
| Final status | PASS |
| Attempts | 1 post-Pivot run (no FAIL consumed; the Pivot is not an attempt) |
| Skills / effort | `tdd` · `high` |
| Requirements covered | FR-11 (both scenarios) under DD-26 as amended; named conformance check: `design.md#DD-26` as amended 2026-12-01 |

- Files changed: `.claude/skills/finops/scripts/lib/redact.cjs` (account-id lookarounds `[\d,_]` → `[\d_]` + comment), `test/finops-redact.test.js` (5 comma fixtures × scan/scrub + array-shape test; old assertion `scan("1,<12d>") → []` removed — it encoded the superseded rule and is now the positive "leading comma" fixture), `test/finops-write.test.js` (refusal of `{"AccountId": <12d>, …}`). +38 / −3.
- First red: `not ok 17 - account-id: comma never shields a run (trailing comma): scan flags it … + [] - [ 'account-id' ]`.
- Implementer verification: three files 60/60 pass; `npm test` 2363 / 2283 pass / 80 fail (the 80 owned by the SKILL.md-less folder, fixed by T2's stub, + install-cursor).
- Falsifiers (executed, reverted): re-add `,` to the exclusion → 11 red; `scrub` on the old pattern → 6 red; T1 falsifier (3) both halves still red.
- Evidence re-run (Leader-inline): **VERIFIED** — 60/60; `npm test` 2363 / 2283 / 80; 12-digit literal grep 0.
- Reviewer (`opus`, override (e) rework after a Pivot): **PASS** — "The change does what the amended account-id rule … DD-26, the T1 amendment bullet in `tasks.md` … and FR-11 ask for. … Issues: none."
- Not Done / Assumptions (Implementer, verbatim gist, no owed item): "Under falsifier 1, the comma-space `scan` test stays green. In `<A>, <B>` the second run is preceded by a space, so `scan` flagged it even under the old rule. Only the `scrub`-side test goes red for that fixture."
- ADVISORY: the write-refusal test covers only the JSON-field shape (compact array covered at `scan` level; same `scan` in the writer).
- runtime events: none
- spawns: Implementer 9 calls, 84,514 tokens, ended complete; Reviewer 4 calls, 77,620 tokens, ended complete.
- Gate: auto-approved (owner brief 2026-12-01).

**Running totals**: tasks 1 / 12 · LOC ≈ 1,129 / ≈ 5,500 (tripwire ≈ 6,600) · review rounds 2 / 24 → under budget.

### T2 — `discover`, `yaml`, `cfn`, `terraform`, `rules` + fixtures + `SKILL.md` stub — **PASS** (attempt 2)

**Attempt 1 — FAIL (parallel lens reviewers, effort xhigh)**

- Files (new, untracked): `.claude/skills/finops/SKILL.md` (13, stub per Pivot option a), `lib/yaml.cjs` (501), `discover.cjs` (267), `cfn.cjs` (196), `rules.cjs` (168), `terraform.cjs` (55); `test/finops-inventory.test.js` (1,013); 13 fixtures under `test/fixtures/finops/` (368). Total ≈ 2,683 lines.
- Red run (observed): two-sources test vs stubs `+ []  - [ ['cdk/cdk.out/PilotStack.template.json', 'cdk-synth', ...`.
- Implementer verification: 45/45; `npm test` 2410 / 2363 / 47 fail — all 47 T9-owned (akili-panel-catalog FR-5 ×2; akili-panel-cli-coverage FR-3 ×2, FR-4 doctor ×6, plugin lands; docs-overview (a)(c)(d); install-akili-panel FR-1 ×9, FR-2 ×5, FR-13, FR-3/FR-4 ×15; install-cursor/install-grokbot "Codex and Cursor share one skills root", "Codex doctor unchanged"). The stub cut the non-T9 reds from 77 to 0.
- Falsifiers: (1) `17 !== 18`; (2) `'not-read' !== 'read'`; (3) red, `>`→`>=` red too; (4) `+ EndpointSubnetIds: 'subnet-aaaa1111,subnet-bbbb2222' - EndpointSubnetIds: 2` + sweep red; (5) **substituted** (reader returns tree-or-reason, "emit before error" not injectable) → anchor/alias throws neutralised → `'read' !== 'not-read'` (Reviewer A accepted the substitution); (6) decode test + sweep red; (7) `+ undefined - { dev: { EndpointSubnetIds: 2 ...`.
- Evidence re-run (Leader-inline): VERIFIED — 45/45; `npm test` 2410 / 2363 / 47; 12-digit literal grep 0.
- Reviewer A (`opus`, RELIABILITY + RESILIENCE lens): **FAIL**, 2 issues — (A1) short-form tags nest without counting depth (DD-27 "nesting depth > 64 → `not read (nesting too deep)`"; `MemorySize: ` + 80 × `!Base64 ` + `128` → `status: read` with the value truncated to `null`); (A2) one unreadable file/dir (`chmod 000`) aborts the whole inventory with `EACCES` (FR-7 "Any other or unreadable file is reported `not read: <path> (<reason>)`").
- Reviewer B (`opus`, RISK lens): **FAIL**, 4 issues — (B1) resource `Type` used as a key into ordinary `{}` (`Type: constructor` pollutes `counts.byType`; `SELECTORS.cfn[type]` → `TypeError` aborts every source) — DD-27, FR-7; (B2) unscrubbed `reason` from tag text (`!arn:aws:iam::<12d>:root` → `scan` `['account-id','arn']`) — FR-11; (B3) raw `appDir` in `fix` strings — FR-11; (B4) = A1.
- Leader adjudication: all six in scope of T2 (DD-27, FR-7, FR-11); one rework attempt consumed. Reports relayed verbatim to attempt 2.
- ADVISORY (recorded, not tasks): `yaml.flowValue` O(n²) on continuation lines (70 KB 0.43 s, 280 KB 7.5 s, ≈ 40 min extrapolated at 5 MB — DoS risk inside the 5 MB cap; raised to JC at the PR-1 boundary); merge key `<<: {…}` parses as a plain key; JSON duplicate logical IDs keep the last value; lone `...` reported as `multi-document stream`; long-form-only YAML not matching `SNIFF` skipped silently; logical IDs not shape-checked (render must escape); parameter names unscrubbed and `collectRefs` runs on scrubbed properties; hard links inside the target are read.
- runtime events: none
- spawns: Implementer 40 calls, 247,485 tokens, ended complete; Reviewer A 10 calls, 118,335 tokens, ended fail; Reviewer B 12 calls, 126,474 tokens, ended fail.
- effort ceiling: held xhigh (attempt 1 started at xhigh, the T2 ceiling; attempt 2 is a fresh `sonnet` spawn at xhigh with the full Attempt History; Reviewer stays `opus`).

**Attempt 2 — PASS**

- Files changed: `lib/discover.cjs` (+24: guarded `readdirSync`/`lstatSync`/`readFileSync`, `unreadable (<CODE>)` reasons and a scrubbed directory note, `Map`-based `tally` with a null-prototype result, scrubbed `reason` in `notRead()`, scrubbed directory in both `fix` strings), `lib/rules.cjs` (+1: `hasOwnProperty` + string guard in `lookup`), `lib/yaml.cjs` (+2: tags count as one nesting level, `tooDeep` in `parseValue` and `flowNode`), `test/finops-inventory.test.js` (+91, 5 regression tests). T2 total at HEAD: 2699 lines (scripts, stub, test, fixtures).
- Reds (Implementer, quoted): B1 `Cannot convert undefined or null to object`; B2 `['account-id','arn']`; B3 `run \`npx cdk synth\` in acct<12 digits> …`; A1 `+ actual - expected` on the tag-depth test; A2 `EACCES: permission denied, scandir '…/locked'`.
- Falsifiers re-run: #6 BOM/CRLF → `not ok 11 - discover.decode strips one UTF-8 BOM …`; #4 comma split `;` → `+ EndpointSubnetIds: 1 - EndpointSubnetIds: 2`; #1 not re-run in its original form by the Implementer (the brief did not copy the falsifier text — Leader brief gap) — **executed by the Leader inline**: removed `JobsQueue` from `two-sources/infra/cfn/app.template.yaml` → `not ok 13 - two sources: … expected: 18 actual: 17`, restored, 0 fail.
- Evidence re-run (Leader-inline): **VERIFIED** — inventory 50/50; `npm test` 2415 / 2368 / 47 fail, every failing name a T9-owned catalog/count/doctor test (akili-panel-catalog FR-5, akili-panel-cli-coverage / install-akili-panel FR-1…FR-4, FR-13, FR-15 doctor count, docs-overview (a)(c)(d), install-cursor/install-grokbot shared-root + Codex doctor); 12-digit literal grep 0.
- Reviewer A (`opus`, resumed, RELIABILITY + RESILIENCE): **PASS** — "Both issues from attempt 1 are fixed, and nothing that previously worked has broken." Boundary table: no tree deeper than 64 is ever read; tag-before-collection cases stop one level early (safe direction).
- Reviewer B (`opus`, resumed, RISK): **PASS** — "All four issues from my first review are fixed and confirmed by re-running my probes against the current tree."
- ADVISORY (recorded, not tasks): tag-before-collection off-by-one (refuses a 64-deep tree); the 65-tag test boundary is loose (64 tags already fail — pin 63 read / 64 refused); multi-source note counts unread files (matches FR-7); `yaml.flowValue` O(n²) still open (raise at PR-1 boundary); `collectRefs` on scrubbed properties loses a dependency on a parameter name holding 12 digits; logical IDs not shape-checked (T5 render must escape); merge keys, JSON duplicate IDs, lone `...` carried over.
- runtime events: none
- spawns: Implementer 21 calls, 109,311 tokens, ended complete; Reviewer A (resumed) 2 calls, 124,526 tokens, ended complete; Reviewer B (resumed) 2 calls, 132,855 tokens, ended complete.
- Gate: auto-approved (owner brief 2026-12-01).

**Running totals**: tasks 2 / 12 · LOC ≈ 3828 / ≈ 5,500 (tripwire ≈ 6,600) · review rounds 6 / 24 (T1 1 + T1 re-run 1 + T2 2 × 2 lens verdicts) → under budget; LOC is running ≈ 2× the plan for T1–T2 (KZ-bugfix--init-ctrlc-abort-2 pattern), tripwire likely at T4.
- Decision (Leader, at commit): `git diff --check` flagged every line of the deliberate CRLF + BOM fixtures in `test/fixtures/finops/bom-crlf/` as trailing whitespace. Following the repo's `impeccable.cmd` precedent, `.gitattributes` gains `test/fixtures/finops/bom-crlf/** -text -whitespace` (with a comment) in the T2 commit; `git diff --cached --check` then clean, inventory 0 fail. T5's `.gitattributes` consumer line covers the golden entries separately.
- Correction (Leader, 2026-12-01): the T2 finalize script ran twice (the first commit attempt stopped on `git diff --check`), so the second run flipped T3 to `[x]` in commit `d6e6f9b`. T3 had not started; reverted to `[ ]` in the next commit.

### T3 — `aws.cjs`, argument validation, `preflight`, `live`, `finops.cjs` + tests — **PASS** (attempt 2)

| Field | Value |
|---|---|
| Date | 2026-12-01 |
| Final status | PASS (attempt 2) |
| Skills / effort | `tdd`, `error-handling-patterns` (as listed) · `xhigh` (only code path that reaches AWS); attempt 2 held at xhigh (ceiling) |
| Requirements covered | FR-2 (three scenarios + checklist rows 1–7), FR-3 (script side; Price List `us-east-1`), FR-4 (script side), FR-5, FR-6 (planted `aws`), FR-8 (synthetic `Pilot shape`, `Stack name not found`, no CloudFormation without `--live`), FR-11 (stdout and error text, DD-24), NFR-3, NFR-4 |
| AWS calls made | **0** — tests use the injected runner or the stub; the Leader's and both Reviewers' runs put a trap `aws` first on `PATH` (logs any invocation, exits 1): no invocation recorded. The real CLI at `/usr/local/bin/aws` never ran |

**P-23 (settled from the source by the Implementer):** AWS CLI v2 user guide, https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-parameters-file.html — "specify a file URL in the following format. `file://{{complete/path/to/file}}`" and "specify that the data is binary content by using the `fileb://` prefix"; the v2 page has no remote-file section. The v1 page (`/cli/v1/userguide/cli-usage-parameters-file.html`) says: "The AWS CLI also supports loading parameters from a file hosted on the internet with an `http://` or `https://` URL." **Deviation logged:** the v2 source lists only `file://`/`fileb://`; DD-22's four prefixes are all kept (stricter is the safe side; validation never looser), exported as `PARAMFILE_PREFIXES`; whether v2 still loads `http(s)://` stays `UNVERIFIED`.

**Attempt 1 — FAIL (parallel lens reviewers)**

- Files (new): `scripts/finops.cjs` (417), `lib/aws.cjs` (476), `lib/live.cjs` (160); `test/finops-aws.test.js` (564), `test/finops-cli.test.js` (539); `test/fixtures/finops/aws-stub.cjs.txt` (31).
- Red run: the Implementer wrote the implementation before the tests (a `tdd` order deviation); the red was captured against a permissive no-op `aws.cjs`: `Missing expected exception.` expecting `message: 'refused: cloudformation delete-stack'`.
- Implementer verification: 47/47; `npm test` 2462 / 2415 / 47 (T9-owned).
- Falsifiers: (1) `get-template` allowed → 3 red (`Missing expected exception.` + exact-allowlist + sweep); (2) profile rule dropped → `Missing expected exception: pricing describe-services`; (3) `AWS_PROFILE` kept → 5 red (`AWS_PROFILE must not reach the AWS CLI when --profile is given`); (4) `.`/empty/relative/in-target PATH entries honoured → 3 red incl. the planted-`aws` marker test (positive control on an absolute PATH entry); (5) **as worded did not fire the stdout gate** — every row string is scrubbed before stdout; substituted raw-stderr-as-reason → 4 red (`AWS errors cross the boundary as codes only`); the gate has its own unit test (exit 2 `{refused:"redaction", classes:["account-id","arn"]}`); (6) leading-dash check removed → `--profile --debug` accepted, 3 red; stack validator/prefix loosened → `file://x` accepted, 2 red; (7) date after checklist → 15 red (`+ undefined - 'Date (UTC): 2026-12-01\n'`).
- Sweep: both files end with an argv sweep (28+ and 19 argv) asserting every argv classifies into the 9-shape allowlist, with a minimum count.
- Evidence re-run (Leader-inline): **VERIFIED** — 47/47 with a masked PATH and again with the trap `aws`; full suite with the trap first on PATH: 2462 / 2415 / 47, trap never invoked; 12-digit literal grep 0.
- Reviewer A (`opus`, RELIABILITY + RESILIENCE): **FAIL**, 1 issue — three preflight rows can be `missing` with `fix: []` (check 5 `other`, check 6 `not found: <stack> in <profile>/<region>`, check 7 no sources / scan failure). Violated: FR-2 body "Every `missing`/`denied` line carries **what** is missing, **why** this run needs it, and **how** to fix it — the exact command(s), IAM action names, or config snippet."
- Reviewer B (`opus`, RISK): **PASS** — "Issues: none." Allowlist exactly 9 shapes; `--query`, `--debug`, `--endpoint-url`, `--output=json`, non-us-east-1 pricing refused; profile rule enforced twice; env scrub incl. `AWS_ENDPOINT_URL*`; resolver skips empty/`.`/relative/in-target entries after realpath; `mapError` codes only.
- spawns: Implementer 43 calls, 259,114 tokens, ended complete; Reviewer A 12 calls, 121,172 tokens, ended fail; Reviewer B 10 calls, 110,814 tokens, ended complete.

**Attempt 2 — PASS**

- Files changed: `finops.cjs` (+4: check 5 `other`/`throttled` fix; check 7 `IAC_FIX` fallback), `lib/live.cjs` (+3: `failed()` fixes for `not-found`, `other`/`throttled`, `no-cli`), `test/finops-cli.test.js` (+48: 13-case enumeration, every `missing`/`denied` row has non-empty what/why/fix, floor ≥ 12 rows; scan failure via `finops.preflight`). T3 total: 2,240 lines.
- Red: `not ok 20 - no missing/denied checklist row has an empty what, why or fix across the error enumeration (FR-2) … 'missing CLI: row 7 (missing: no IaC source found under the target) has an empty fix'`.
- Falsifiers re-run: (7) → `not ok 30 - the date is printed before the first AWS call …`; (2) → `not ok 7 - a network call other than sts without a validated profile is refused: no profile …` (`Missing expected exception: pricing describe-services`).
- Evidence re-run (Leader-inline, trap on PATH): **VERIFIED** — 48/48; `npm test` 2463 / 2416 / 47 (T9-owned); trap never invoked; 12-digit grep 0.
- Reviewer A (`opus`, resumed): **PASS** — "Issue 1 is closed and I found no regression." Reviewer B's attempt-1 PASS stands (attempt 2 touched only fix strings in preflight/live failure branches, all through `safe()`/`scrub`; Leader judgement, recorded).
- spawns: Implementer 17 calls, 112,399 tokens, ended complete; Reviewer A (resumed) 1 call, 124,203 tokens, ended complete.
- runtime events: none (both attempts).

**Decisions / deviations (recorded)**

- **§6 stdout shape:** stdout is a `Date (UTC): YYYY-MM-DD` line, then one JSON document — §6 says "Output (stdout JSON)"; the date line satisfies FR-2 "print today's UTC date before the first AWS call" and the T3 scope "date line first". Exit-3 output carries no date line. **T7 must parse the JSON from line 2.**
- Stub path via `AKILI_AWS_STUB`, honoured only when the resolved binary is `process.execPath`.
- Local probes always drop credential variables.
- Boundary strip: `sts` keeps principal type + masked account; CloudFormation loses `PhysicalResourceId`, `StackId`, `*Arn*`, `Parameters`, `Outputs`, values scrubbed; `pricing` only loses dropped keys (price strings unaltered).
- `estimate` exits 3 (unknown subcommand) until T4/T5; `--ownership` validated but unused; `inventory` writes `inventory.json` only — **T5 must wire `accounts.json` into `inventory` as well** (§5 "every run with a profile").
- Live-only resources get the costliest cost class their type can have (probing `rules.lookup`), so live-only VPC endpoints are `costRelevant: true` (FR-8 `AND IT MUST`).
- Windows resolution stays `UNVERIFIED` (P-18) until the Windows CI leg runs on the user's push; planted-`aws` CLI tests skip on win32 with a printed reason.

**ADVISORY (recorded, not tasks)**

- A: a throttled/`other` `sts` failure is reported as "credentials are expired or invalid" with an `aws sso login` fix and stops AWS work — branch on the code; check 3 missing profile makes 5/6 say "credentials not valid"; `inventory` never checks the CLI version (v1 passes `available`); `analyze` merges all live stacks before diffing (logical-ID collisions with ≥ 2 stacks — pin before T12); `closestSource` ties resolve silently to path order.
- A/B spec tension (FR-3 vs design §7 W-1): without `--profile`, `sts` runs with `AWS_PROFILE` stripped, so the identity shown is not the shell's resolved default chain — the T7 confirm prompt must not present it as "your shell's identity". Raised at the next stop.
- B: `classify` accepts `describe-stacks`/`list-stack-resources` without `--stack-name`/`--region` (unreachable today); pricing `PriceList` JSON strings are not scrubbed (public prices; the gate still runs); `AKILI_AWS_BIN`/`AKILI_AWS_STUB` bypass the in-target check (user-environment only); `AWS_CLI_AUTO_PROMPT`, `AWS_CONFIG_FILE`, `AWS_SHARED_CREDENTIALS_FILE` kept in the child env (auto-prompt could stall to the 120 s timeout); an `AwsRefused` exits 2 instead of "continues without it" (T7's job); the argv sweep checks `classify` with `classify` (backed by exact-shape tests).

**Running totals**: tasks 3 / 12 · LOC 6,075 (non-spec insertions since `625002e`) / ≈ 5,500 planned (tripwire ≈ 6,600) · review rounds 10 / 24 (T1 2, T2 4, T3 4) → under the tripwire, but the plan is exceeded and T4 (≈ 700 planned; T1–T3 ran ≈ 2.2× plan) will cross ≈ 6,600 → **escalated to JC before T4** (Step 2.4 Budget Tripwire, projected).

## Budget change: T3 gate (JC-approved, 2026-12-01)

- **Trigger:** the projected Budget Tripwire stop raised after T3 (LOC 6,075 against a ≈ 6,600 stop; T4 planned at ≈ 700 LOC; T1–T3 ran ≈ 2.2× plan).
- **JC decision (2026-12-01, session message):** "Budget: raise the stop limits to about 11,000 lines and 32 review rounds; record this in tasks.md/execution.md (Document Control tripwire + execution log) as a JC-approved budget change."
- **New stop limits:** 13 tasks · ≈ 11,000 LOC · 32 review rounds (were 13 · ≈ 6,600 · 24). The plan in design §13 (12 tasks · ≈ 5,500 LOC · 24 rounds) is unchanged; only the stop limits moved. Entries above keep the old limit as written at the time.
- **Same message, recorded decisions:**
  - **T4 pricing calls gate:** `aws pricing get-products` (us-east-1, `--profile <profile>`, read-only, free) is approved **only after** the Leader lists the exact calls (full command lines, count, one per priced resource type) and JC confirms that list. All non-AWS T4 work (offline code and tests) runs first; no real AWS call before the confirmation.
  - **T7 account-check wording rule:** without `--profile`, the command text must never tell the user to confirm their shell identity on the basis of the `sts get-caller-identity` check. Recorded in `design.md` §8 item 2 and `tasks.md` T7 *Scope* (with its text-contract assertion). Execute-time spec edit, no approved requirement's meaning changed (FR-3 already says "the identity the default credential chain resolves"); carried as a named conformance check into the T7 Reviewer brief. It closes the T3 ADVISORY "A/B spec tension (FR-3 vs design §7 W-1)".
  - No push, PR, release or `akili update`. AWS only with `--profile <profile>`, read-only and free.

### T4 — `prices.cjs` + rules price side + cache policy + tests — `[~]` PARKED at the pricing-call list gate (2026-12-01)

**Status:** in progress. The offline part is done and verified. The task's first step (one real `get-products` call per coverage type, P-21) waits for JC to confirm the exact call list (JC decision above). There is no Reviewer yet: the conformance review runs on the completed task, over the whole diff, after the calls and the fixture reconciliation.

**Attempt 1, spawn 1 — offline part (Implementer `sonnet`, effort high, skills: `tdd`)**

- Files (uncommitted until the WIP commit below):
  - `.claude/skills/finops/scripts/lib/prices.cjs`: new, 302 lines.
  - `lib/rules.cjs`: +182/−4. It adds the `price` column for 13 priced rules, plus `priceSpec` and `Unpriceable`.
  - `test/finops-prices.test.js`: new, 442 lines, 49 tests.
  - `test/fixtures/finops/prices/*.json`: 14 files, each with a `_provenance` "provisional — literals from design.md P-n" header.
  - T4 total: 2,357 lines.
- **Red run, a `tdd` order deviation:** the code was written before the tests, so there is no pre-code red (MODULE_NOT_FOUND is not counted as one). The reds come from the falsifier mutations below.
- **Falsifiers** (each executed after the change, then restored; `cmp` confirmed the restored files are byte-identical):
  1. Dedupe removed → `ten identical NAT SKUs collapse to one price` fails, `expected: 'priced' actual: 'not-estimated'`. The direct run gives `not estimated (ambiguous price: 10 matches)`.
  2. Dedupe on `usageType` only → `expected: 'not estimated (ambiguous price: 2 matches)' actual: undefined`.
  3. First candidate taken → `expected: 'InstanceUsage:db.t3.micro' actual: 'UnusedBox:db.t3.micro'`.
  4. `us.` mapped to global → `expected: '3.3000000000' actual: '3.0000000000'`.
  5. Fetch in `cached` mode → `expected: 0 actual: 1` pricing calls.
  6. Substituted, because `>= 31` is the same as `> 30` for whole days and cannot fire. `>= 30` turns "a 30-day-old cache does not warn" red, and `> 31` turns "a 31-day-old cache warns with both dates" red.
- **Implementer verification:**
  - `node --test test/finops-prices.test.js`: 49/49.
  - The inventory, aws and cli finops tests: 98/98.
  - `npm test`: 2512 / 2465 / 47. Same 47 failing names as the baseline (T9-owned); the Implementer diffed them against a stashed run.
- **Evidence re-run (Leader-inline): VERIFIED.**
  - `node --test test/finops-prices.test.js` → tests 49, pass 49, fail 0.
  - `npm test` → tests 2512, pass 2465, fail 47. Matches the report.
- **Not Done / Assumptions** (verbatim summary of the report):
  - The first-step calls are not done, by the boundary. Every selector design.md does not cite carries `// P-21 pending`.
  - NAT hours use the cited `USE1-RegionalNatGateway-Hours` (P-20 does not say which usage type is the standard gateway).
  - `duplicateSkus` = the count of SKUs collapsed into the record (10 for NAT, 1 for a single SKU). Design §5 does not define it.
  - `ServiceName` = the service code.
  - Tier ranges are 3-decimal strings, with `Inf` for an open end.
  - The `declaredPrices[]` shape is the Implementer's choice (`{priceListModel, driver, unit, price:{value, source:"declared"}, reference:{url, date}}`); T5 to confirm.
  - Extra not-estimated reasons were added: `unsupported engine/storage type`, `price list unavailable (<code>)`.
- **Stash use:** the Implementer used `git stash push -u -m t4-baseline-check` and popped it immediately. The tree is intact.
- spawns: Implementer 21 calls, 169,160 tokens, ended partial.
- runtime events: none.

**Forward pointers:**
- After the calls, the fixtures are reconciled against the saved responses. The Disqualifier applies: if the responses differ from the P-5/P-6/P-20 citations, the task goes through the Pivot Protocol and no fixture is edited to match the code.
- `resolve()` issues one call per `priceKey` (26 at runtime for the full set), not one per distinct `(serviceCode, filters)` pair (17). This is recorded for the Reviewer and is not a task.

**Running totals:**
- Tasks: 3 / 12 (T4 `[~]`).
- LOC: 8,428 non-spec insertions since `625002e`, against ≈ 5,500 planned and the ≈ 11,000 stop limit. T4 alone is 2,357 against ≈ 700 planned (3.4×, mostly fixtures and tests).
- Review rounds: 10 / 32.
- Result: under the raised tripwire.

#### T4 first step — AWS call log (P-21), 2026-12-01

- **Approval:** JC confirmed the exact 17-line list (session message, 2026-12-01): "JC confirms the exact 17 listed aws pricing get-products calls: run them with --profile <profile> --region us-east-1, read-only and free." The list was generated from `prices.prepare` and the `aws.cjs` argv builder with a recording runner, and saved as scratchpad `call-list.txt`.
- **Run by** the Leader with `aws-cli/2.36.19` (`/usr/local/bin/aws`) and `AWS_PAGER=""`. All calls were `aws pricing get-products … --format-version aws_v1 --output json --profile <profile> --region us-east-1`, which is read-only and has no charge. Raw responses stayed in the session scratchpad, uncommitted; only trimmed fixtures are committed.
- **Leader script error, disclosed:**
  - The shell loop extracted the service code with `[A-Za-z]+`, which does not match codes containing a digit. For commands 5 (`AmazonS3`), 6 (`AmazonS3`) and 12 (`AmazonEC2`) it passed the whole command line as `--service-code`.
  - AWS rejected those 3 requests: `InvalidParameterException: ServiceCode should contain no more than 100 chars`. No data was returned and no charge applies.
  - Commands 5, 6 and 12 were then run once each with argv built directly. Before running, the Leader asserted that the argv joined back into a string equals the approved line character for character.
  - **Total requests sent: 20.** That is the 17 approved commands, each run successfully once (the CLI paged where needed), plus the 3 malformed, rejected requests. No command outside the approved list was run.

| # | Service code / filters | PriceList size | Design citation check |
|---|---|---|---|
| 1 | AWSLambda | 607 | — |
| 2 | AmazonApiGateway | 19 | — |
| 3 | AmazonRDS db.t3.micro PostgreSQL Single-AZ | 2 (`InstanceUsage`, `UnusedBox`, both 0.0180000000) | **P-5 holds** |
| 4 | AmazonRDS Database Storage GP Single-AZ | 18 (`RDS:GP2-Storage` 0.115 across engines) | — |
| 5 | AmazonS3 Storage | 17 | — |
| 6 | AmazonS3 API Request | 33 | — |
| 7 | AmazonCloudFront | 3 (Lambda@Edge ×2, Origin Shield; no request / data-out SKUs) | — |
| 8 | AmazonCognito | 42 | — |
| 9 | AWSSecretsManager | 2 | — |
| 10 | AmazonDynamoDB | 33 | — |
| 11 | AWSQueueService | 3 | P-20 (service code) holds |
| 12 | AmazonEC2 NAT Gateway | 26 (10 identical `USE1-RegionalNatGateway-Hours` 0.045, plus `RegionalNatGateway-Hours` and `NatGateway-Hours` ×1 each) | **P-20 holds** |
| 13 | AmazonVPC VpcEndpoint | 11 | — |
| 14–17 | AmazonBedrockFoundationModels, Sonnet 4.6 / 5.5, input / output, On-demand | 2 each (global + regional). Input: 3.00/3.30 (4.6) and 2.00/2.20 (5.5). Output: 15.00/16.50 (4.6) and 10.00/11.00 (5.5) | **P-6/P-16 hold** (input prices and both naming families) |

- **Result:** no response contradicts a design citation, so the Disqualifier pivot is not triggered.
- **Selector findings carried to continuation 1:**
  - Wrong guesses to fix: API Gateway HTTP, Secrets Manager API, SQS, Cognito (per-tier MAU).
  - New selector branches: Lambda arm64 types; NAT moves to operation `NatGateway`. The `USE1-RegionalNatGateway-*` SKUs carry Transit Gateway / Cloud WAN operations.
  - CloudFront cannot be reached through `regionCode` and stays `not estimated` with no pricing call; reported at the T4 closure.

#### T4 attempt 1, continuation 1: P-21 results applied (2026-12-01)

- continuations: 1 (owed: the first-step selector results and fixture reconciliation, after the JC-approved calls)
- **Files:**
  - `lib/rules.cjs`: now 393 lines. Selectors were fixed or added for API Gateway HTTP, Secrets Manager API, SQS standard/FIFO, Cognito per tier, Lambda arm64, NAT (operation `NatGateway`), and DynamoDB on-demand and IA. CloudFront is Unpriceable and makes no call. No `P-21 pending` remains, and a test locks that.
  - `test/finops-prices.test.js`: 648 lines, 69 tests.
  - Fixtures: 12 new, 7 retrimmed from the saved responses, 6 kept as synthetic with a stated reason, 2 deleted. `prices.cjs` is untouched.
- **Falsifiers re-run** (reds quoted in the Implementer report):
  1. Dedupe removed → `not ok 4`.
  2. Dedupe on usageType only → `not ok 3`.
  3. First candidate → `not ok 3`.
  4. `us.` mapped to global → `not ok 14`, expected `'3.3000000000'`, actual `'3.0000000000'`.
  5. Fetch in cached mode → `not ok 31/33/34`, expected 0 pricing calls, actual 1.
  6. The age-threshold pair → `not ok 41` / `not ok 40`.
  7. New: arm64 mapped to the x86 type → `not ok 55`, expected `'Request-ARM'`, actual `'Request'`.
- **Red order:** the tests again came after the code; the falsifier reds are the evidence.
- **Evidence re-run (Leader-inline): VERIFIED.**
  - `node --test test/finops-prices.test.js` → 69/69.
  - `npm test` → 2532 / 2485 / 47, with 0 finops tests among the failures.
  - `P-21 pending` count 0. `git diff --check` clean.
- **Disqualifier check (Leader, mechanical):** every fixture element whose SKU exists in the saved responses has `terms.OnDemand` and `usagetype` equal to the response. Result: 86 match, 0 differ. 5 SKUs are synthetic, all inside the fixtures marked synthetic.
- **Implementer judgment calls, carried to the gate:**
  1. The attrs keys are `Architectures`, `FifoQueue` (boolean only), `UserPoolTier`, `BillingMode` and `TableClass`. T5 must emit these names.
  2. DynamoDB with no `BillingMode` → `missing: BillingMode`, because CloudFormation and Terraform default to provisioned. Provisioned is not estimated (FR-9 covers on-demand only).
  3. DynamoDB IA is priced, because the IA on-demand types exist in call 10.
  4. RDS Multi-AZ and storage types other than gp2 are now `not estimated`, because only Single-AZ gp2 was fetched. The earlier guessed selectors were removed rather than marked verified.
  5. Cognito with no `UserPoolTier` → `missing: UserPoolTier` (no default tier is assumed).
- spawns: Implementer 30 calls, 181,259 tokens, ended complete.
- runtime events: none.

## Budget tripwire: T4 (2026-12-01): STOP, escalated to JC

> "When actual execution exceeds it, **stop and escalate to the user** with the delta and the cause — do not continue on the assumption that finishing is what was wanted."

- **Measure:** non-spec insertions since `625002e` = **11,645** against the ≈ 11,000 stop limit JC set at the T3 gate. The overrun is ≈ 645 lines.
- **Cause:** fixtures.
  - `test/fixtures/**` is 4,795 lines of the total; T4's real Price List fixtures alone are 4,396 (pretty-printed JSON).
  - Without fixtures the total is 6,850.
  - T4 code + tests: `prices.cjs` 302, `rules.cjs` +389, `finops-prices.test.js` 648.
- **State:** T4 stays `[~]`. The offline part and the P-21 continuation are done and verified (evidence re-run VERIFIED). **The conformance Reviewer has not run.** It was held because the tripwire fires first and the diff may change with JC's decision.
- Review rounds: 10 / 32. Tasks: 3 / 12.

## Budget change: T4 tripwire (JC-approved, 2026-12-01)

- **JC decision (session message):** "(A) the line budget counts authored lines only, excluding test/fixtures/**, limit remains about 11,000 lines and 32 review rounds; record this as a JC budget-rule change, run the T4 Reviewer, then continue to T5. (B) CloudFront and RDS Multi-AZ/gp3 stay not estimated in Phase 1; no new AWS calls."
- **Count rule from now on:** LOC = non-spec insertions since `625002e` excluding `test/fixtures/**`. At this point that is **6,850 / ≈ 11,000**. Stop limits unchanged: 13 tasks · ≈ 11,000 LOC · 32 rounds.
- **Coverage decision (B):** CloudFront (requests, data out) and RDS Multi-AZ and storage types other than gp2 stay `not estimated` in Phase 1. No AWS call beyond the approved 17. Carried to T6 `coverage.md` and the T4 closure.

#### T4 attempt 1: Reviewer verdict (2026-12-01)

- **Reviewer (`opus`, lens checklist, effort high): FAIL**, 1 issue (verbatim):
  1. **Discovered Issue:** for needs that fail early (Unpriceable thrown from `parts()`), `prepare()` builds the `priceKey` without parts, and `resolve()` keeps only the first need per `priceKey`. Different resources failing for different reasons collapse into one entry with one reason. Reproduced: `{engine:"oracle-ee"}` and `{engine:"postgres", multiAZ:true}` both get `rds.instance|instance-hours|us-east-1`, so the Multi-AZ instance would read `not estimated (unsupported engine: oracle-ee)`. Same for two Bedrock needs lacking `priceListModel`, or DynamoDB/Cognito/SQS needs hitting different early reasons. No wrong price, but a wrong missing-input name.
     - **Violated Rule:** `requirements.md` FR-10 body ("listed as `not estimated` with the missing input named"); FR-9 body ("the resource is `not estimated (…)`").
     - **Remediation:** make early keys reason-unique, or skip the collapse for early needs; add a two-differently-failing-RDS-needs test.
- **Reviewer's own checks:**
  - 69/69 pass.
  - All 30 needs resolve to exactly one price against the 17 full saved responses.
  - Falsifier (3) as worded ("take `PriceList[0]`") turns 28 tests red, including `not ok 9 RDS: the InstanceUsage SKU wins over the UnusedBox SKU listed first`. The Implementer's "first candidate" mutation was narrower.
  - The 3 execute-time edits are consistent with T4.
- **ADVISORY (recorded, not tasks):**
  - Risk: `rdsStorage` defaults an absent `storageType` to gp2 and ignores `Iops`. **Leader adjudication:** this silently prices non-gp2 storage at gp2, against JC decision (B) and FR-10's "must NOT assume". It is not new scope, so it goes into attempt 2 as a narrowing item: only an explicit `gp2` is priced.
  - Scope: no `coverage.md` draft was written; the selector table is deferred to T6. Recorded at closure.
  - Ledger: design §11 P-21 still reads UNVERIFIED; it is updated at closure.
  - Reliability: `candidatesOf` throws on any malformed element.
  - A declared `scope` with the wrong case is silently ignored.
  - In cached mode, declared prices come from `prices.json` and not from the current `assumptions.json`; the run notes should say so.
  - A SKU with several OnDemand terms would be counted twice in `duplicateSkus` (none seen).
- spawns: Reviewer 19 calls, 127,467 tokens, ended fail.
- **Attempt 2:** Implementer `sonnet` at effort xhigh (bumped from high), with the verbatim FAIL report, test-first.

#### T4: attempt 2, PASS (2026-12-01)

- **Status:** PASS. Attempts: 2. Review rounds: 2.
- **Attempt 2** (Implementer `sonnet`, effort xhigh, `tdd` test-first):
  - Files: `prices.cjs` (+2/−1: early not-estimated keys end with `!<reason>`), `rules.cjs` (+7/−1: `rdsStorage` prices only an explicit `gp2`; absent → `missing: StorageType`; `Iops` without a type → `unsupported storage type: Iops set without StorageType`), `finops-prices.test.js` (+27/−1: 3 tests; the gp2 test now passes `storageType: "gp2"`).
  - **Red before the fix:**
    - `+ undefined - 'not estimated (missing: StorageType)'`.
    - `+ undefined - '…(unsupported storage type: Iops set without StorageType)'`.
    - Two differently-failing RDS needs: `1 !== 2`.
  - **Falsifiers:**
    - Key change reverted → only test 66 red (`1 !== 2`).
    - Falsifier (3) as worded ("take `PriceList[0]`") → 29 red, including `not ok 9 - RDS: the InstanceUsage SKU wins over the UnusedBox SKU listed first`.
  - **Implementer verification:** finops-prices 72/72; inventory/aws/cli 98/98; `npm test` 2535 / 2488 / 47 (0 finops); `git diff --check` clean.
  - **Evidence re-run (Leader-inline): VERIFIED.** 72/72; 2535 / 2488 / 47; 0 finops failures; clean.
  - **Reviewer (`opus`, resumed): PASS.** Quote: "Issue 1 is closed and nothing regressed." It re-ran all 30 needs against the 17 full saved responses: every need resolves to exactly one price, and RDS GP2 is 0.1150000000 with `duplicateSkus` 18. The storage-type advisory is closed.
  - spawns: Implementer 15 calls, 99,274 tokens, ended complete; Reviewer (resumed) 3 calls, 132,534 tokens, ended complete.
  - runtime events: none.
- **Requirements covered:** FR-9 (record fields, closed coverage list, *Ambiguous match*, *Model not in the Price List*, *Old prices*), FR-10 body (published $0 tiers as published; per-resource `not estimated` with the missing input named), NFR-3.
- **Decisions / spec edits:**
  - `design.md` §5/DD-7 `duplicateSkus` definition (JC).
  - `design.md` §11 P-21 marked verified, with the call-log reference and the corrections (commit below).
  - **`coverage.md` draft deferred to T6.** tasks.md T4 said "record … in `rules.cjs` and in the `coverage.md` draft". The selectors live in `rules.cjs` only, and T6 writes `coverage.md` from them (its coverage-equality test enforces this). A T4 draft would have been a second copy, so the deviation is recorded here.
  - `tdd` order: in spawns 1 and 2, the tests came after the code; attempt 2 was test-first.
- **Hand-off to T5 (forward pointers; copy into the T5 brief):**
  - (a) Look up each resource's price entry with `prices.prepare(need).priceKey`, never a rebuilt key: early keys end with `!<reason>`.
  - (b) The attrs names `prices`/`rules` expect are `instanceClass`, `engine`, `multiAZ`, `storageType`, `iops`|`Iops`, `Architectures`, `FifoQueue` (boolean), `UserPoolTier`, `BillingMode`, `TableClass`, `priceListModel`, `modelId`, `scope`. T5 maps the inventory properties to these names.
  - (c) Confirm the `declaredPrices[]` shape.
  - (d) Wire `accounts.json` into `inventory` (from T3).
- **ADVISORY (recorded, not tasks):**
  - `candidatesOf` throws on any malformed element.
  - A declared `scope` with the wrong case is ignored.
  - Cached mode reads declared prices from `prices.json`, not from the current `assumptions.json`.
  - A multi-term SKU would be double-counted in `duplicateSkus`.
  - `Iops: 0` counts as set (wording only).
  - `resolve()` makes one call per `priceKey`, not one per distinct filter set.
- **Running totals:**
  - Tasks: 4 / 12.
  - LOC: **6,883** authored lines (non-spec insertions since `625002e`, excluding `test/fixtures/**`, per the JC count rule) against ≈ 5,500 planned and the ≈ 11,000 stop limit.
  - Review rounds: 12 / 32 (T1 2, T2 4, T3 4, T4 2).
  - Result: under the tripwire.

### T5 — `estimate.cjs`, `render.cjs`, assumptions skeleton, tagging plan, golden outputs — in progress (2026-12-01)

**Attempt 1 — FAIL**

- **Implementer** (`sonnet`, effort high, `tdd`, test-first against a zero-returning stub).
  - **New:** `lib/estimate.cjs` (506 lines), `lib/render.cjs` (200 lines), `test/finops-estimate.test.js` (283 lines, 20 tests), `test/finops-golden.test.js` (252 lines, 15 tests), goldens under `test/fixtures/finops/golden/`.
  - **Changed:** `finops.cjs` (+≈155: `estimate` subcommand, `accounts.json` from `inventory`/`estimate`), `.gitattributes` (explicit golden `-text` line), `test/finops-cli.test.js:500` (the unknown-subcommand case is now `estimates`).
- **First reds:**
  - `expected: '15.4400000000' actual: '0.0000000000'`
  - `expected: '0.1544168667' actual: '0.0000000000'`
  - `expected: 'n/a (no declared volume)' actual: '0.0000000000'`
  - `Missing expected exception`
- **Falsifiers:**
  1. Fixed ÷ the operation's own volume → `expected '0.1544168667' / actual '0.2573502000'`.
  2. Unguarded zero volume → `RangeError: division by zero`.
  3. Per-line tiering → `expected '65000.1000000000' / actual '66666.8000000000'`.
  4. A missing invocation count defaulted → the not-estimated assertions go red.
  5. `BilledCost` written → the FOCUS test and the golden byte comparison go red.
  6. `Date.now()` in the body → the run-twice test goes red.
  7. `-text` dropped → red only with both lines removed (the blanket `test/fixtures/** -text` already covers the goldens).
- **Implementer verification:**
  - 35/35.
  - `npm test` 2570 / 2523 / 47 (T9-owned, listed by name: catalog, overview / skills README counts, `38 skills` / plugin counts in list/doctor, doctor baselines).
  - `check-attr` → `unset`.
  - Redaction sweep over the goldens: 0 hits.
- **Evidence re-run (Leader-inline): VERIFIED.** 35/35; 2570 / 2523 / 47; 0 finops failures; `unset`; clean.
- **Reviewer (`opus`, lens checklist): FAIL, 1 issue.**
  - **Golden review (Disqualifier) passed:** every number was recomputed by hand. Fixed 48.29; low variable 0.01473336, fully-loaded 0.0483047334; high fully-loaded 0.0004976334. Prices and SKUs match the T4 fixtures.
  - **Issue 1 (verbatim):** "`render.estimateMd` emits the run date on two lines — the heading `# Estimate ${doc.generatedAt}` and `Generated (UTC): ${doc.generatedAt}` — so two estimate runs on different days with the same inputs differ on two lines of the same file. The run-twice test … normalizes with `norm = s.split("2026-12-02").join("2026-12-01")`, which masks any number of date occurrences."
    - **Violated:** FR-10 *Determinism* ("byte-identical apart from the run timestamp line"); NFR-2.
    - **Remediation:** drop the date from the heading; compare line by line, with at most one differing line per file.
  - **ADVISORY:**
    - `cost-model.md` claims "rounded once" while the Markdown re-rounds the 10-digit strings.
    - `inventory` with `--profile` and no `--live`/`--region` records region `"unspecified"`, and `mergeAccounts` never updates it.
    - `estimateCmd` runs `liveBlock` twice.
    - **An operation with no declared volume in a scenario adds zero and is not in `notEstimated`.** *Leader adjudication:* this conflicts with the FR-10 body ("lacking … an assumption are listed as `not estimated` … never counted as zero"). It is a conformance obligation of this task, not new scope, so it goes into attempt 2.
    - A line's `costClass` is taken from the resource.
    - No profile and no region → pricing uses `us-east-1` without saying so.
    - Lambda without `MemorySize` is `missing` (AWS's documented default is 128 MB).
- spawns: Implementer 36 calls, 227,028 tokens, ended complete; Reviewer 15 calls, 147,932 tokens, ended fail.
- runtime events: none.
- **Attempt 2:** Implementer `sonnet` at effort xhigh, with the verbatim FAIL report, test-first.

**Attempt 2 — FAIL**

- **Implementer** (`sonnet`, effort xhigh, test-first).
  - `render.cjs`: the heading is now `# Estimate`.
  - `estimate.cjs`: per-scenario `volumeGaps` puts an operation with no volume into that scenario's `notEstimated`.
  - Tests: a per-file determinism test (≤ 1 differing line per file, no global replace) and an undeclared-volume test.
  - Golden: only `estimates/2026-12-01.md` line 1 changed.
  - **Reds before the fix:** `expected: 1 actual: 0`; `estimates/2026-12-01.md: 2 lines differ: [["# Estimate 2026-12-01","# Estimate 2026-12-02"],["Generated (UTC): 2026-12-01","Generated (UTC): 2026-12-02"]]`.
  - **Falsifiers:** date back in the heading → red; a second differing line in `tagging-plan.md` → red; no `volumeGaps` → red; `Date.now()` → the golden byte comparison red (run-twice alone allows one such line; the two tests together cover it).
- **Evidence re-run (Leader-inline): VERIFIED.** 80/80; 2571 / 2524 / 47; 0 finops failures; `unset`; clean.
- **Reviewer (`opus`, resumed): FAIL, 1 issue.** Attempt-1 issue 1 is closed, and the FR-10 item is correct inside each scenario.
  - **New issue (verbatim):** "`notEstimated` is now scenario-dependent, but `render.readmeMd` (`render.cjs:189`, `doc.scenarios[0].notEstimated`) builds '## Missing inputs' from scenario 0 only, and `finops.cjs:496` (`notEstimatedCount`) counts scenario 0 only … Probe: golden assumptions with `high` volume left empty → README summary says 'Scenario high: … 4 not estimated' but 'Missing inputs' lists only the three Cdn/Nat entries … and stdout `notEstimatedCount` stays 3."
  - **Violated:** FR-12 *Existing assumptions* ("missing fields are listed in the README"); FR-10 body; design §6.
- spawns: Implementer 16 calls, 100,144 tokens, ended complete; Reviewer (resumed) 2 calls, 156,447 tokens, ended fail.
- runtime events: none.
- **Attempt 3 (the last):**
  - effort ceiling: held xhigh. Fresh `sonnet` spawn with the full attempt history; the Reviewer stays `opus`.
  - No distinct stronger in-host auditor was pinned, so the hold branch applies.

**Attempt 3 — PASS**

- **Implementer** (`sonnet`, effort held at xhigh, test-first).
  - `render.cjs`: new `missingInputs(scenarios)`, the union of every scenario's `notEstimated` deduped by (logicalId, driver, missing). An entry that is not in every scenario carries a ` (scenario: <names>)` suffix; `readmeMd` uses it.
  - `finops.cjs`: the top-level `notEstimatedCount` is the union count, and each stdout `scenarios[]` entry has its own `notEstimatedCount`.
  - `finops-golden.test.js`: a second-scenario-gap test and per-scenario count assertions.
  - No golden file changed.
- **Red before the fix:** the README regex missed the `(scenario: high)` line; the per-scenario count read `undefined` where `3` was expected.
- **Falsifiers:** README built from `scenarios[0]` → `not ok 6 - a volume missing only in the second scenario is named in the README and counted on stdout`; stdout count from scenario 0 → the same test red on the count assertion.
- **Evidence re-run (Leader-inline): VERIFIED.**
  - 4 finops suites 81/81.
  - `npm test` 2572 / 2525 / 47, 0 finops failures.
  - `git diff --check` clean.
- **Reviewer (`opus`, resumed): PASS.** Quote: "the attempt 2 issue is closed and nothing regressed." It ran 57/57 and confirmed the hand-checked golden numbers still hold.
- spawns: Implementer 13 calls, 88,955 tokens, ended complete; Reviewer (resumed) 1 call, 160,769 tokens, ended complete.
- runtime events: none.
- effort ceiling: held xhigh (no distinct stronger in-host auditor).

**T5 closure**

- **Status:** PASS. Attempts: 3. Review rounds: 3.
- **Requirements covered:**
  - FR-10: all four scenarios plus the body, including the amended fully-loaded formula, `n/a` at zero volume, split tokens, the list-price header with price date, and undeclared volumes listed `not estimated`.
  - FR-12: file set incl. `accounts.json`, FOCUS columns, no `BilledCost`/`EffectiveCost`, re-run rules, missing inputs listed in the README across all scenarios.
  - FR-13, including its negative (no IaC edit, tagging API call or tag activation).
  - FR-3 *Accounts record*; NFR-2 (one timestamp line per file).
- **Forward pointers closed:**
  - `estimate` is wired in `finops.cjs` per §6.
  - `accounts.json` is written from `inventory` and `estimate` when `--profile` is given; a new profile without `--ownership` gets a note and no guessed row.
  - Price entries are looked up with `prepare(need).priceKey`.
  - Attrs are mapped by `attrsFor`.
  - The `declaredPrices[]` shape is kept (design §5 does not contradict it).
- **Decisions:**
  - `test/finops-cli.test.js:500`: the unknown-subcommand case changed from `estimate` to `estimates`, keeping the test's intent.
  - Region resolves as `--region`, else the profile's configured region, else `us-east-1`. `inventory` without `--live` skips the probe, so the region is recorded `"unspecified"`.
  - Unresolved `MultiAZ` is treated as Multi-AZ, so it is not estimated.
  - `perOperation.apiRequests` applies to every `apigw.*` resource.
  - With no scenarios, one `(no scenario declared)` run is produced.
- **ADVISORY (recorded, not tasks):**
  - `cost-model.md` says "rounded once", but the Markdown re-rounds.
  - The `"unspecified"` region in `accounts.json` is never updated.
  - `liveBlock` runs twice in `estimate`.
  - A line's `costClass` is taken from the resource.
  - Pricing defaults silently to `us-east-1`.
  - The Lambda `MemorySize` note could mention the 128 MB default.
  - Duplicate scenario names merge in the README tag.
- **PR 1 boundary (Done):** `npm test` is green except the expected T9-owned reds (47), listed by name family:
  - The skill catalog: `FR-5 every skill folder is in the catalog…`, `FR-5 the catalog has no duplicate name…`.
  - Skill counts in `list` and `doctor` across all six tools: `FR-1/FR-2/FR-3/FR-4/FR-13/FR-15` akili-panel/plugin tests asserting `38 skills`.
  - `docs/overview.md` and `docs/skills/README.md` count claims.
  - The doctor baselines (cursor, codex, grokbot).
  - All 47 are caused by the new `finops` skill folder; T9 updates the catalogs and counts.
- **Running totals:**
  - Tasks: 5 / 12.
  - LOC: 8,351 authored lines, excluding `test/fixtures/**`, against the ≈ 11,000 stop limit and ≈ 5,500 planned.
  - Review rounds: 15 / 32 (T1 2, T2 4, T3 4, T4 2, T5 3).
  - Result: under the tripwire.
- **Gate:** PR-1 boundary (T1–T5) reached. Execution stops here for JC (owner instruction).

#### T6 attempt 1: Reviewer verdict (2026-12-01)

- **Implementer (`sonnet`, effort high, skills `cognitive-doc-design`):** files `.claude/skills/finops/SKILL.md` (stub replaced, 78 lines), `references/` `setup.md` 23, `iam-readonly.md` 60, `mcp.md` 38, `iac-sources.md` 45, `cost-model.md` 53, `coverage.md` 96, `focus-columns.md` 27, `tagging.md` 29; `test/finops-skill.test.js` 73 (7 tests).
  - Red run (before `coverage.md`): `not ok 1 - coverage.md lists exactly the ruleKeys of rules.cjs` … `+ [ 'apigw.http', 'apigw.rest', 'bedrock.tokens', ... 'vpc.nat-gateway' ]` (28 keys).
  - Falsifiers: (1) `s3.bucket` row deleted → `ruleKeys in rules.cjs missing from coverage.md  +   's3.bucket'`; (2) `free.test.falsifier` added to `rules.cjs` only → `... +   'free.test.falsifier'`; (3) `GetTemplate` lines dropped → `iam-readonly.md lacks cloudformation:GetTemplate`. Restored; `rules.cjs` unchanged.
  - P-12: verified at the source, https://focus.finops.org/focus-specification/v1-4/ and the `v1.4` tag of `FinOps-Open-Cost-and-Usage-Spec/FOCUS_Spec`, fetched 2026-12-02 UTC. Spellings `ServiceName`, `ResourceType`, `RegionId`, `SkuId`, `PricingUnit`, `PricingQuantity`, `ListUnitPrice`, `ListCost`, `ChargeCategory`, `Tags` (+ `BilledCost`, `EffectiveCost` never emitted) confirmed; no rename; `render.cjs` and goldens unchanged.
  - `Not Done / Assumptions` (verbatim, assumptions only — no owed item, no continuation): "FR-14 also asks for `.mcp.json.example` entries, which I did not add because they are outside T6's file scope. `mcp.md` carries the snippets itself and never claims the example file has them." · "Rounding: `cost-model.md` states it as the code does it. Arithmetic is exact, JSON is rounded half-up to 10 decimals (quantities to 3), and the Markdown re-rounds the JSON strings to cents (monthly figures and line costs) or 6 decimals (per operation). I did not claim "rounded once"." · "Coverage tables: I wrote the `coverage.md` rule rows by generating them from `rules.cjs`. The price-selector rows are hand-written from its comments. The test enforces equality of the rule keys and the `ruleKey:driver` pairs only." · "IAM `Resource`: `iam-readonly.md` uses `"Resource": "*"` for the whole policy and gives a stack-scoped CloudFormation variant as an option." Leader: the `.mcp.json.example` entries are T8 scope (tasks.md T8), so nothing is owed here.
- **Evidence re-run (Leader-inline): VERIFIED.** `node --test test/finops-skill.test.js` 7/7; `npm test` 2579 / 2532 / 47 (T9-owned family); `git diff --check` clean; `install --tool all --skills-only` into a scratch HOME plus `--tool cursor|codex|grokbot --target <scratch>`: every root (`.claude`, `.config/opencode`, `.gemini`, `.gemini/config`, `.gemini/antigravity-cli`, `.agents`, cursor, codex, grokbot `workflows/`) holds `finops/scripts/lib` 13 files and `references` 8 files.
- **Verification deviation (recorded):** `install --tool all --dry-run` prints one `finops` directory line per host, never the files under it, so the T6 Disqualifier ("A dry-run that does not show `scripts/lib/*.cjs` under each host's `finops/` is a failure") cannot be met by that command as written. Substitute evidence: real `--skills-only` installs into scratch targets (above) — the setting FR-1's own WHEN names ("runs into scratch targets") and stronger than a listing. Factual correction to the verification command, not to any requirement; `tasks.md` T6 *Command* amended at closure.
- **Reviewer (`opus`, lens checklist, effort high): FAIL**, 2 issues (verbatim):
  1. **Discovered Issue:** `references/iam-readonly.md` lists `pricing:GetAttributeValues` as "Used by: estimate — Price List attribute values". No script calls it. The only `client.network` call sites are sts (`finops.cjs:183`), describe-services (`finops.cjs:215`), get-products (`prices.cjs:249`), and describe-stacks / list-stack-resources (`live.cjs:53,59`). `aws.cjs:131` allowlists it, but nothing calls it. So it is granted but unused, exactly like `GetTemplate`, and the reference claims a use that does not exist.
     - **Violated Rule:** requirements.md §8 "CHANGELOG/docs overstating behavior (KZ-002)", and the T6 Disqualifier ("Presence tests prove the text exists, not that it is correct … the IAM list against FR-4").
     - **Remediation Suggestion:** Change the row to "Used by: nothing in Phase 1 — allowlisted and granted (FR-4/FR-14), never called; the scripts use `GetProducts` only". Keep it in the policy JSON. Also update the line under the table so it is true for both unused actions.
  2. **Discovered Issue:** Row 8 of `references/setup.md` ("Optional MCP servers") points only at `mcp.md`. FR-2's table requires row 8 to carry "the `.mcp.json.example` pointer". That file ships as an installed resource (`bin/akili.js:1472`), so the pointer can be added now. T8 adds the entries; the pointer text belongs to the setup row.
     - **Violated Rule:** requirements.md FR-2, table row 8: "Optional MCP servers (`aws-pricing`, `billing-cost-management`, AWS MCP Server) detected or not, with the `.mcp.json.example` pointer".
     - **Remediation Suggestion:** In the row 8 *How to fix* cell, name `.mcp.json.example` (the AKILI resources copy) alongside `mcp.md`. Optionally say the same in `mcp.md` § Config snippets.
- **ADVISORY (recorded, not tasks):**
  - Risk: substitute install evidence needs a deviation line (recorded above).
  - `SKILL.md` Quick path step 1: `preflight` without `--mode` defaults to `inventory`, so check 5 is skipped before an estimate; the `--prices` default text does not apply to `preflight`.
  - `coverage.md` "Properties kept" lists CFN names only; Terraform names differ.
  - `focus-columns.md`: `ServiceName` carries a Price List service code (`AWSLambda`), not the FOCUS display name; `PricingUnit` carries raw AWS units, not FOCUS UnitFormat.
  - `iam-readonly.md` "When an action is denied" omits DD-21 (denied Price List falls back to a present `prices.json`).
  - `SKILL.md` "Re-runs overwrite generated files" may read as including `prices.json` (FR-12: replaced only on refresh).
- spawns: Implementer 68 calls, 204,094 tokens, ended complete (past the 60-call checkpoint bound without a checkpoint — host count); Reviewer 27 calls, 161,997 tokens, ended fail.
- **Attempt 2:** Implementer `sonnet` at effort xhigh (bumped from high), with the verbatim FAIL report.

#### T6: attempt 2, PASS (2026-12-01)

- **Status:** PASS. Attempts: 2. Review rounds: 2.
- **Attempt 2** (Implementer `sonnet`, effort xhigh, `cognitive-doc-design`, verbatim FAIL report + Attempt History):
  - Files: `references/iam-readonly.md` (`pricing:GetAttributeValues` row → "nothing in Phase 1 … granted but unused", kept in the policy JSON; the line under the table names both unused actions and states no `pricing:` action runs with `--prices cached` or in `inventory` mode, no `cloudformation:` action without `--live`); `references/setup.md` (row 8 "detected or not" + `.mcp.json.example` pointer, Claude Code path `~/.claude/akili/.mcp.json.example`, "the folder differs per tool"; intro "UTC date from the system clock"); `references/mcp.md` (one sentence); `SKILL.md` (allowlist row: no script calls `get-attribute-values` or `GetTemplate`); `test/finops-skill.test.js` (+2 assertions: the unused row, the row-8 pointer).
  - Sweeps: `grep -rn "GetAttributeValues\|attribute values\|AttributeValues" .claude/skills/finops/` → 5 hits, each true to the code; `grep -rn "network(" scripts/` → exactly 5 call sites (`finops.cjs:183,215`, `prices.cjs:249`, `live.cjs:53,59`), every IAM row matched; all 8 `setup.md` rows walked against the FR-2 table.
  - Falsifiers re-executed: `GetTemplate` dropped → red (`lacks cloudformation:GetTemplate`); the row reverted to "estimate" → red; row-8 pointer removed → red. Restored byte-identical.
  - Implementer verification: finops-skill 8/8; `npm test` 2580 / 2533 / 47 (T9 family: "38 skills" catalog/count/doctor tests + packaged-file count 391 vs 368); `git diff --check` clean.
  - `Not Done / Assumptions` (verbatim, no owed item): "`setup.md` and `iam-readonly.md` both say a denied Price List leaves every resource `not estimated (no price source)`. This copies the FR-2 scenario and the script's own note. `prices.cjs` actually emits `price list unavailable (denied)`, or falls back to cached prices. I left it because it follows FR-2, but it may need a spec or code decision."
- **Evidence re-run (Leader-inline): VERIFIED.** finops-skill 8/8; `npm test` 2580 / 2533 / 47; `git diff --check` clean; `git status` holds only the 10 T6 files.
- **Reviewer (`opus`, resumed): PASS.** Quote: "Both issues from attempt 1 are closed, the new claims hold against the code, and nothing regressed." It checked the new pricing/`--live` sentence against `prices.cjs:241`, `finops.cjs:127,458-459,544` and the Claude resources path against `bin/akili.js:151,171,1472`.
- spawns: Implementer 48 calls, 139,252 tokens, ended partial (assumption only, no owed item); Reviewer (resumed) 4 calls, 171,746 tokens, ended complete.
- runtime events: none.
- **Requirements covered:** FR-1 (skill half: installs on every host with no installer change and no npm dependency — scratch installs, 9 roots); FR-2 (each checklist row's what/why/how in `setup.md`); FR-14 (IAM reference, future-phase actions, `GetTemplate` granted-but-unused, read-only role, MCP snippets, three warnings, AWS-CLI-only path); FR-15 (author, MIT, `binding: core`); DD-8 (cache tokens out of scope stated); P-12 verified (no rename).
- **Decisions / spec edits:**
  - `tasks.md` T6 *Command* amended (factual correction: the dry-run lists directories only; substitute = scratch installs). No requirement's meaning changed.
  - **Spec tension raised to JC (Pivot Detection, lightest form):** FR-2 `Price List denied` AND clause says every resource is `not estimated (no price source)`; the T4 code (`prices.cjs:276`) emits `not estimated (price list unavailable (denied (pricing:GetProducts)))` without a cache and uses cached prices with a note when `prices.json` exists (DD-21); `finops.cjs:221,224` notes repeat the FR-2 string. The T6 references follow FR-2. Presented at the T6 gate as a one-line amendment proposal; JC's answer is recorded in the spec before T7.
- **ADVISORY (recorded, not tasks):**
  - The reference text on a denied Price List misdescribes the runtime string and omits the cache fallback (same decision as above).
  - `SKILL.md` quick path does not say `--mode estimate` for preflight before an estimate; the `--prices` default text does not apply to `preflight`.
  - `coverage.md` "Properties kept" lists CloudFormation names only.
  - `ServiceName` / `PricingUnit` carry AWS values, not the FOCUS meanings.
  - `SKILL.md` "Re-runs overwrite generated files" omits that `prices.json` is replaced only on refresh.
- **Running totals:**
  - Tasks: 6 / 12.
  - LOC: 8,865 authored lines (non-spec insertions since `625002e`, excluding `test/fixtures/**`) against the ≈ 11,000 stop limit.
  - Review rounds: 17 / 32 (T1 2, T2 4, T3 4, T4 2, T5 3, T6 2).
  - Result: under the tripwire.

## Correction: FR-2 `Price List denied` wording (JC-approved, 2026-12-02)

- **Trigger:** the spec tension raised at the T6 gate (T6 entry, *Decisions*).
- **JC decision (session answer, verbatim option):** "Amend FR-2 to code (Recommended)" — change FR-2's wording to what the code does (no cache → `not estimated (price list unavailable (denied …))`; `prices.json` present → cached prices plus a note, DD-21), and correct the two `finops.cjs` notes, `setup.md` and `iam-readonly.md` the same way. No code behavior change.
- **Spec edits (Leader, Correction Closure):**
  - `requirements.md` FR-2 `Price List denied` AND clause amended (dated note in place; FR-9's `no price source` meaning stated as unchanged).
  - `tasks.md` §3 coverage row FR-2 amended.
  - `tasks.md` T6 *Disqualifier* aligned with the amended T6 *Command* (Reviewer advisory 3 below — a forward-sweep miss of the 2026-12-01 amendment).
  - Forward sweep `grep -rn "no price source" docs/specs/changes/akili-finops/{requirements,design,tasks}.md` → only FR-9 (`requirements.md:242`, `tasks.md:163`) remains; DD-21 already states the cache fallback.
- **Implementer (`sonnet`, effort medium, `tdd` + `cognitive-doc-design`):**
  - Files: `finops.cjs:221,224` (both preflight notes state the two cases; preflight cannot know whether a cache exists, so it states both), `test/finops-cli.test.js:223` (requires the new wording and `prices.json`, rejects `no price source`), `references/setup.md` (relay rule), `references/iam-readonly.md` (§ When an action is denied).
  - Red first: `not ok 4 - Price List denied: check 5 denied with the three actions and the policy path; ...` `expected: true` `actual: false`.
  - Falsifier: old note restored → same red; restored → cli 20/20.
  - Sweep: `grep -rn "no price source" .claude/skills/finops test/finops-*.test.js` → 18 hits, every remaining one a Bedrock (FR-9), Multi-AZ or CloudFront reason; `price list unavailable` hits all true; `test/fixtures/` untouched.
- **Evidence re-run (Leader-inline): VERIFIED.** 4 finops suites 121/121; `npm test` 2580 / 2533 / 47 (no finops-named failure; T9 family); `git diff --check` clean.
- **Reviewer (`opus`, lens checklist, effort medium): PASS.** Quote: "Spec conformance holds. Every changed sentence matches what `prices.cjs` builds, the phrase sweep is complete, and FR-9's `no price source` is unchanged." It traced the reason string to `aws.cjs:335` (`denied (pricing:GetProducts)`, pinned by `finops-prices.test.js:378`); `node --test test/finops-*.test.js` 275/275.
- **ADVISORY (recorded, not tasks):**
  - Cache-present wording simplifies DD-21: with a default `--prices cached` no pricing call is made, and a key missing from the cache reads `no cached price — re-run with --prices refresh`; the text omits that case.
  - The "unavailable" note (`finops.cjs:224`) can over-forecast: non-`UNAVAILABLE` failures are not sticky in `resolve`, so later keys may still be priced.
  - T6 Disqualifier wording stale — fixed in this correction (above).
- spawns: Implementer 9 calls, 87,365 tokens, ended complete; Reviewer 6 calls, 77,487 tokens, ended complete.
- runtime events: none.
- **Running totals:** tasks 6 / 12 · LOC 8,866 (authored, excl. `test/fixtures/**`) / ≈ 11,000 · review rounds 18 / 32 (this correction counted as 1) → under the tripwire.

#### T7 attempt 1: Reviewer verdicts (2026-12-02)

- **Implementer (`sonnet`, effort high, `cognitive-doc-design`):** files `.claude/commands/akili-finops.md` (142 lines), `test/finops-command.test.js` (238 lines, 25 tests).
  - Red (command absent): `# tests 25 / # pass 0 / # fail 25`, `error: 'command file missing: .claude/commands/akili-finops.md'`.
  - Falsifiers: (1) `aws ce get-cost-and-usage` added → test 18 red `+   'aws ce get-cost-and-usage',`; (2) `terraform plan` removed → test 21 red `Never run lacks \`terraform plan\``; (3) `model: opus` added → test 1 red. Restored (`cmp` against a backup).
  - Expected new reds (T9/T10-owned): `(a) docs/overview.md ## Commands lists every packaged command exactly once`, `(b) README ### In your AI assistant has a row for every command, each link resolving` (T9); `every command name and Kaizen is drawn as the whole text of an SVG text element` (T10).
  - `Not Done / Assumptions` (verbatim, no owed item): "Later-phase mapping. FR-1 requires the unknown-mode message to name the later phase for `actual`, `unit` and `report`, but no source states the mapping. I inferred `actual` Phase 2, `unit` Phase 3, `report` Phase 5 from the proposal's out-of-scope line ("Phases 2, 3, 5"). Please confirm." · "`get-template`. FR-4 permits `cloudformation get-template`, but `ALLOWED` in `aws.cjs` has six network calls without it, and DD-12 says it is unused. The command's *Allowed AWS calls* section equals `ALLOWED` exactly, so it omits `get-template`." · "Confirmed identity. `aws.cjs` refuses any non-`sts` call without `--profile` … Step 2 asks which named profile holds it and re-runs preflight with `--profile`" · "Ownership order. Ownership is asked after Step 3, only when the summary says it was not recorded, then the command re-runs with `--ownership`." · "Not closed here. … FR-4's runtime clause stays open until T12's transcript check."
- **Evidence re-run (Leader-inline): VERIFIED.** finops-command 25/25; `npm test` 2605 / 2555 / 50 = the previous 47 + exactly the three names above (name diff against the T6 run); `git diff --check` clean.
- **Review mode:** parallel lens Reviewers (the task sets the agent's AWS call boundary — a security surface): lens A risk + resilience (safety boundary), lens B readability + reliability (step flow), each with baseline spec conformance; both `opus`, effort high.
- **Lens B (flow): FAIL**, 1 issue (verbatim):
  1. **Discovered Issue:** Step 3 says to run `finops.cjs <inventory|estimate>` "with the same flags as Step 1 plus `--out`…". The Step 1 template always carries `--mode <inventory|estimate>`, and `inventory` and `estimate` do not accept `--mode` (`FLAGS` in `finops.cjs`: `--mode` is preflight-only). I checked it locally with no AWS call: `finops.cjs inventory --target <tmp> --mode inventory` and the `estimate` equivalent both exit `3` with `{"error":"bad-argument","flag":null,"reason":"unknown option"}`. An agent that follows the text literally fails every run at Step 3, and the exit-3 branch then has no flag to relay. `--prices` passed to `inventory` fails the same way.
     - **Violated Rule:** `design.md` §6 inputs table: `inventory` takes `--target, --out, --profile?, --live?, --ownership?`; `estimate` takes the same plus `--source?, --prices`; `--mode` is listed for `preflight` only. `SKILL.md` CLI table says the same (`--mode` → preflight). FR-1 requires the command to run the skill's scripts.
     - **Remediation Suggestion:** Spell out the Step 3 flags per subcommand: `--target`, `--profile`, `--region`, `--live`, `--out`, `--ownership` for both, plus `--source` and `--prices` for `estimate` only. State that `--mode` belongs to preflight only. Add a test that asserts Step 3 does not tell the agent to reuse the Step 1 flags or pass `--mode`. It must go red on the current text.
- **Lens A (safety): FAIL**, 1 issue (verbatim):
  1. **Discovered Issue:** In the FR-3 scenario, if no identity resolves, the command stops but never asks for a profile name. `aws.cjs` always strips `AWS_PROFILE` and `AWS_DEFAULT_PROFILE` (`DROP_ALWAYS`, line 193). So a user who relies on `AWS_PROFILE` and has no default credentials gets "Unable to locate credentials". The script classifies that as `expired-credentials`, so check 4 reads `missing` ("credentials are expired or invalid"). The Step 1 table sends `missing` to "Stops all AWS work with the `aws sso login` or `aws configure` fix". Step 2 only covers the branch where an identity is shown "marked `(default credential chain)`". As a result, the most likely real form of *Shell default differs* ends with no question, and the message wrongly blames expired credentials. Check 4 `denied` without `--profile` has the same gap.
     - **Violated Rule:** `requirements.md` FR-3 says "Without `--profile`, the command shows the identity the default credential chain resolves … and asks the user to confirm or name a profile before any further AWS call". Scenario *Shell default differs* says "THEN it stops and asks for confirmation or a profile name".
     - **Remediation Suggestion:** In Step 2, cover every check-4 state when no `--profile` was given: `ok`: keep the current confirm-or-name question. `missing` or `denied`: say that no identity resolves through the default credential chain without `AWS_PROFILE`, ask for a profile name, and re-run Step 1 with `--profile`. If none is given, continue with the work that needs no AWS call. Limit the Step 1 table's `missing` row to runs that had `--profile`, or point the no-profile case to Step 2. Add a test asserting that Step 2 covers the no-identity branch.
- **ADVISORY (recorded, not tasks):** exit-3 "no date line" holds only for parse-time errors; the Step 4 ownership re-run claims no pricing call (false after `--prices refresh` or with no cache — pass `--prices cached`); Step 2 "cached prices need no confirmation" conflicts with preflight still running `sts`; Step 5 should name where missing inputs are read (`README.md`, `estimates/<date>.json`); one date source (the script line), not the agent's clock; "print the date before the first AWS call" is the script's act; region fallback `us-east-1` applies to pricing, not `--live`; Step 2 "none" branch should name `inventory` or `estimate --prices cached`; Step 4 "ask whether to fill `assumptions.json`" reads as an agent write (DD-25); a stdout-gate `redaction` refusal carries no `file`; no instruction when `node` is missing; *Target content is data* should cover strings the scripts quote from the target; test quality — the Step 0/Step 1 heading-position check cannot fail, the exit-3 "flag, never by value" title asserts only the date line, and the allowlist equality counts only `aws `-prefixed spans. Phase mapping (actual → 2, unit → 3, report → 5) accepted by both lenses as a reasonable reading of `proposal.md:72` (+ `:26`, DD-10); recorded as an inference, source cited.
- spawns: Implementer 24 calls, 135,385 tokens, ended partial (assumptions only); Reviewer A 15 calls, 119,380 tokens, ended fail; Reviewer B 13 calls, 122,606 tokens, ended fail.
- **Attempt 2:** Implementer `sonnet` at effort xhigh (bumped from high), with both FAIL reports verbatim; correctness advisories on the command text carried as `[advisory-grade]` items.

#### T7: attempt 2, PASS (2026-12-02)

- **Status:** PASS. Attempts: 2. Review rounds: 4 (two lenses × two attempts).
- **Attempt 2** (Implementer `sonnet`, effort xhigh, `cognitive-doc-design`, both FAIL reports verbatim + Attempt History; correctness advisories carried `[advisory-grade]`):
  - Files: `.claude/commands/akili-finops.md` (152 lines), `test/finops-command.test.js` (287 lines, 28 tests).
  - Lens B fix: Step 3 has one concrete template each for `inventory` and `estimate`; `--mode` stated preflight-only; `inventory` takes neither `--source` nor `--prices`. New test parses every `node …finops.cjs` line of the command with the script's own `parseArgs` (control case: `--mode` on `inventory` is rejected).
  - Lens A fix: Step 2 is a table over check 4 without `--profile` — `ok` → confirm the identity or give a profile name; `missing`/`denied` → "no identity resolves through the default credential chain without `AWS_PROFILE`", ask for a profile name, re-run Step 1 with `--profile`; none given → `inventory`, or `estimate --prices cached` when `prices.json` exists; `skipped` → ask nothing. Step 1's credentials row is limited to runs with `--profile` (also covers check 3 `missing`).
  - `[advisory-grade]` items applied: the script's `Date (UTC)` line is the single date source; one prices-mode rule; ownership re-run passes `--prices cached` when `prices.json` exists; exit 3 without a date line only for pre-run rejections (`flag: null` for an unknown option); redaction names the file "when it gives one"; the user fills `assumptions.json`; Step 5 reads missing inputs from `README.md` `## Missing inputs` and `estimates/<date>.json`; strings the scripts quote from the target are data; Usage region row per code; the vacuous heading-order test replaced; allowlist equality compares every bullet line.
  - Red on the attempt-1 text: 13 / 28 fail, incl. `The input did not match … /\`--mode\` is a \`preflight\` flag only/`, parser `+ actual - expected  -   'estimate',  -   'inventory',`, `no row for an ok check 4`, `/Check 3 or 4 \`missing\` with \`--profile\`/`.
  - Falsifiers re-executed: `- \`aws ce get-cost-and-usage\`` → allowlist red (a prefix-less `ce get-cost-and-usage` bullet also red); `terraform plan` removed → `Never run lacks \`terraform plan\``; `model: opus` → `a model: key in command frontmatter breaks the model-agnostic install`. Restored.
  - Sweep: `grep -n "same flags\|--mode\|Step 1 flags"` → 3 hits, all preflight-only statements; FR-3 walked for check 4 `ok`/`missing`/`denied`/`skipped`, with and without `--profile`.
  - Local runs with no AWS call: `inventory --mode` exits 3 with `flag: null` and no date line; `estimate` without a profile and without `prices.json` is refused (exit 2) after the date line.
  - Assumptions (verbatim excerpt, no owed item): "The Step 0 heading is now "Mode"." · "Step 2 reads `denied` as "no identity resolves", following the Reviewer's remedy." · "The agent can only relay the date after the script returns. The text says the script writes it before the first AWS call; the T12 pilot is the check." · "A new `parseArgs` import from `finops.cjs` is a second "code is truth" exception."
- **Evidence re-run (Leader-inline): VERIFIED.** finops-command 28/28; `npm test` 2608 / 2558 / 50, failing-name set identical to attempt 1 (47 T9 family + the three below); `git diff --check` clean.
- **Lens A (safety, resumed): PASS.** Quote: "The attempt-1 FAIL (FR-3, *Shell default differs*: no question asked when no identity resolves) is closed for every check-4 state, with or without `--profile`." Its branch table (`finops.cjs:173-205`) shows no path to a `pricing`/`cloudformation` call on an unconfirmed identity, an unallowlisted call, or an agent write. "Per the disqualifier, this text-only pass does not close FR-4's runtime clause; T12's transcript check still does."
- **Lens B (flow, resumed): PASS.** Quote: "My attempt-1 issue is closed." It verified each advisory-grade claim against `parseArgs`, `WriteRefused`, `aws.cjs`, `estimate.cjs`, `regionFor`/`liveBlock` and `prices.resolve`.
- **Expected reds owned by later tasks (by test name):** T9 — `(a) docs/overview.md ## Commands lists every packaged command exactly once`, `(b) README ### In your AI assistant has a row for every command, each link resolving`; T10 — `every command name and Kaizen is drawn as the whole text of an SVG text element`. `install-cursor` gained no new red (its failures were already in the 47).
- **Known gap (Disqualifier):** text-contract tests prove presence, not obedience. FR-4's runtime clause and FR-6 at runtime stay open until the T12 transcript check.
- spawns: Implementer 43 calls, 183,183 tokens, ended partial (assumptions only); Reviewer A (resumed) 6 calls, 133,257 tokens, ended complete; Reviewer B (resumed) 5 calls, 141,816 tokens, ended complete.
- runtime events: none.
- **Requirements covered:** FR-1 (`Unknown mode` THEN + BUT no AWS call; later phases named: `actual` → Phase 2, `unit` → Phase 3, `report` → Phase 5, inferred from `proposal.md:72` "(Phases 2, 3, 5)" with `:26` and DD-10 — accepted by both lenses as an inference, source cited here); FR-2 (date first, checklist before inventory output, check 8 by the agent, `Price List denied` as amended 2026-12-02); FR-3 (stops and asks, every check-4 state; ownership asked once); FR-4 (`Write attempt` command side incl. MCP); FR-6 (`Injected instruction` command side); DD-1; DD-11; NFR-6; account-check wording rule (JC 2026-12-01).
- **ADVISORY (recorded, not tasks):** no instruction when `node` itself is missing; the Step 2 table has no row for `skipped (AWS CLI missing)` (handled by Step 1's check-2 row); Step 1's check-2 row says "inventory-only work" while `estimate` with a profile still runs and marks priced resources `not estimated (price list unavailable (no-cli))` or uses the cache.
- **Running totals:**
  - Tasks: 7 / 12.
  - LOC: 9,304 authored lines (non-spec insertions since `625002e`, excluding `test/fixtures/**`) against the ≈ 11,000 stop limit. (The FR-2 correction entry above read 8,866; the measured value at that commit was 8,865.)
  - Review rounds: 22 / 32 (T1 2, T2 4, T3 4, T4 2, T5 3, T6 2, FR-2 correction 1, T7 4).
  - Result: under the tripwire. Remaining plan T8 ≈ 180, T9 ≈ 60 sites, T10 ≈ 40, T11 ≈ 20 → projected ≈ 9,700 at T11.

#### T8 attempt 1: Reviewer verdict (2026-12-02)

- **Implementer (`sonnet`, effort medium, `cognitive-doc-design`):** files `.mcp.json.example` (37 lines), `AGENTS.md` (one *Skill Usage* bullet after `security-audit`), `docs/commands/akili-finops.md` (59, new), `docs/skills/finops.md` (43, new), `test/finops-docs.test.js` (68, new, 10 tests).
  - Baseline reds re-confirmed: `grep -c 'aws-pricing\|billing-cost-management' .mcp.json.example` → `0`; `grep -c finops AGENTS.md` → `0`; `ls` both pages → `No such file or directory`. New test before edits: `# tests 10 / # pass 1 / # fail 9`.
  - Falsifiers: profile literal `myrealprofile` → `not ok 2 - aws-pricing env carries only the AWS_PROFILE placeholder` and `not ok 4 - billing-cost-management env …`; bullet deleted → `not ok 10 - AGENTS.md Skill Usage has a bullet naming finops and /akili-finops`. Restored.
  - JSON parse `json ok` (syntax only; servers not launched — gap recorded in the test header). docs-overview 32 / 27 / 5 (T9-owned catalog/count). B-17 confirmed in `bin/akili.js`: `DIFFERS` is a warning that never sets `exitCode`.
- **Evidence re-run (Leader-inline): VERIFIED.** finops-docs 10/10; JSON ok; `npm test` 2618 / 2568 / 50, failing-name set identical to after T7; `git diff --check` clean; size claim re-measured (23 files, 223344 bytes).
- **Reviewer (`opus`, lens checklist, effort medium): FAIL**, 1 issue (verbatim):
  1. **Discovered Issue:** The new `//` note in `.mcp.json.example` names `/akili-finops`, the read-only profile rule and "neither server is a dependency". It does not carry the warnings: do not use `awslabs.aws-serverless-mcp-server` with `--allow-write --allow-sensitive-data-access` for FinOps; `cost-explorer-mcp-server` and `cdk-mcp-server` are deprecated. This file is the one users copy from, and it is installed on its own in the resources folder. Only the "community servers are not dependencies" warning is roughly covered.
     - **Violated Rule:** `docs/specs/changes/akili-finops/design.md` §9, row `.mcp.json.example`: "extend the top-level `//` note to name `/akili-finops` **and the warnings** (FR-14)".
     - **Remediation Suggestion:** Add the three warnings to the `//` string in short form, worded like `references/mcp.md` § *Warnings*. Add an assertion to the `"the top-level note covers /akili-seo and /akili-finops"` test that the note matches `aws-serverless-mcp-server`, `--allow-write`, `cost-explorer-mcp-server` and `cdk-mcp-server`. Show its red run by temporarily removing one warning.
- **ADVISORY (recorded, not tasks):** `docs/skills/finops.md:39` points at "the spec's catalog and release tasks" (stale once T9/T11 land; same pattern ships in `security-audit.md:88`, `impeccable.md:73`); the size row could state a growth bound; the command page *Safety* row drops "unpublished" before "free-tier offers" (the shipped command says "published price tiers apply as published; unpublished free-tier offers … are never included"); the skill page checklist stops at governance item 5 (item 6 *Panel catalog* lands with T9); no page restates the amended FR-2 wording (no drift).
- spawns: Implementer 11 calls, 98,667 tokens, ended complete; Reviewer 9 calls, 91,205 tokens, ended fail.
- **Attempt 2:** Implementer `sonnet` at effort high (bumped from medium), with the verbatim FAIL report; the "unpublished" qualifier and the stale row-5 wording carried `[advisory-grade]` (text of this task's own files).

#### T8: attempt 2, PASS (2026-12-02)

- **Status:** PASS. Attempts: 2. Review rounds: 2.
- **Attempt 2** (Implementer `sonnet`, effort high, `cognitive-doc-design`, verbatim FAIL report + Attempt History):
  - Files: `.mcp.json.example` (the `//` note, still one JSON string, carries the three FR-14 warnings worded like `references/mcp.md` § Warnings; `gsc` wording unchanged); `test/finops-docs.test.js` (+1 test: "the top-level note carries the three FinOps MCP warnings (FR-14)", 11 tests); `[advisory-grade]` — `docs/commands/akili-finops.md` *Safety* row now "Published price tiers apply as published; unpublished free-tier offers, …"; `docs/skills/finops.md` row 5 names the README command row, the `docs/overview.md` rows, the skills catalog and the CHANGELOG entry instead of the spec's tasks.
  - Red: the deprecated clause replaced by "the other packages are deprecated" → `not ok 7 - the top-level note carries the three FinOps MCP warnings (FR-14)`; restored (`cmp` identical).
  - Falsifiers re-executed: `AWS_PROFILE` placeholder → `default` gives `not ok 2 - aws-pricing env carries only the AWS_PROFILE placeholder`; AGENTS.md bullet deleted gives `not ok 11 - AGENTS.md Skill Usage has a bullet naming finops and /akili-finops`. Restored.
- **Evidence re-run (Leader-inline): VERIFIED.** finops-docs 11/11; JSON parses; `npm test` 2619 / 2569 / 50, failing-name set identical to after T7; `git diff --check` clean.
- **Reviewer (`opus`, resumed): PASS.** Quote: "My one attempt-1 issue is closed. Design §9 asks that the top-level `//` note "name `/akili-finops` and the warnings". The note now does both, and states each FR-14 warning".
- spawns: Implementer 9 calls, 76,045 tokens, ended complete; Reviewer (resumed) 1 call, 94,827 tokens, ended complete.
- runtime events: none.
- **Requirements covered:** FR-14 (`.mcp.json.example` gains `aws-pricing` and `billing-cost-management`, uvx-launched, `AWS_PROFILE` placeholder, no literal; the three warnings in the note and the docs); FR-15 (command page, skill page with attribution, binding and size statement — 23 files, 223,344 bytes, measured; `AGENTS.md` *Skill Usage* bullet); design §9; B-17 (existing installs see `DIFFERS` for the edited example — warning only, confirmed in `bin/akili.js`).
- **Known gap (Disqualifier):** the JSON parse proves syntax, not that the servers launch; launching is out of scope (FR-2 `BUT`), recorded in the test header.
- **Forward pointer to T9 / T11 (copy into their briefs):** `docs/skills/finops.md` row 5 claims a README command row, `docs/overview.md` rows, a skills-catalog entry and a CHANGELOG entry that do not exist until T9/T11 land — quote-check it at HEAD (KZ-002) and name `docs/skills/README.md` instead of "skills catalog" (precedent `security-audit.md:88`). The skill page checklist stops at governance item 5; item 6 (*Panel catalog*, `SKILL_CATALOG`) lands with T9.
- **ADVISORY (recorded, not tasks):** as in the forward pointer; size row could state a growth bound (precedent `security-audit.md:87`).
- **Running totals:**
  - Tasks: 8 / 12.
  - LOC: 9512 authored lines (non-spec insertions since `625002e`, excluding `test/fixtures/**`) against the ≈ 11,000 stop limit.
  - Review rounds: 24 / 32 (T1 2, T2 4, T3 4, T4 2, T5 3, T6 2, FR-2 correction 1, T7 4, T8 2).
  - Result: under the tripwire. T9 (≈ 60 edit sites), T10 (figure), T11 (CHANGELOG) remain; 8 rounds left for 3 tasks.

#### T9: attempt 1, PASS (2026-12-02)

- **Status:** PASS. Attempts: 1. Review rounds: 1.
- **Literals derived before the run (Disqualifier):** 15 commands, 39 skills (plugin excluded), core 13, `SKILL_FILE_EXPECTED` 368 → 391 (+ 23), shared-root files 406 (15 + 391), shared-root operations 54 (15 + 39), doctor `ok 62` (15 + 39 + 8 resources; 63 on Claude with the plugin), `list` summary `15 commands | 39 skills | 1 plugin | 8 resources`.
- **Implementer (`sonnet`, effort high, no skill — mechanical edits; the task lists none):** 15 files — `.claude/skills/akili-panel/hooks/flow.mjs` (`SKILL_CATALOG` entry `{ name: 'finops', binding: 'core' }`); tests `install-cursor`, `install-akili-panel`, `akili-panel-cli-coverage`, `akili-marketing-docs` (totals + the negative regex now also rejects 14/38), `diagram-design`; fixture `test/fixtures/doctor-codex-baseline.txt` (`OK akili-finops.md`, `OK finops`, `ok 62`; LF, `-text` already set); docs `docs/cli.md` (7 sites), `README.md`, `docs/README.md`, `docs/overview.md`, `docs/commands/README.md`, `docs/skills/README.md`, `docs/skills/governance.md` (core list), `docs/skills/finops.md` (row 5 names `docs/skills/README.md` and governance; row 6 *Panel catalog* added — T8 forward pointer closed). `test/akili-panel-flow.test.js` untouched (P-13 correction).
  - Four prose-only reads — no change: `stack-detection.md` S8 (finops consumes no detected stack); `akili-constitution.md:39` (`docs/specs/audits/` is for drift/security output; finops writes `docs/finops/`); `akili-review.md` (`/akili-security` named only as a recommendation target); `reviewer.md:41` (generic example).
  - Falsifiers: (1) `+ 23` dropped → `install-cursor` `expected 368 (… + 9 java-springboot + 23 finops) packaged skill…`; (2) catalog entry removed → `akili-panel-catalog` `+ actual - expected  + [ 'finops' ] - []` (and the per-binding count test); (3) `docs/cli.md:338` at 14 → `docs-overview` (d) `docs/cli.md:338: "14 commands" found 14, derived 15 commands`. Restored.
  - Sweep: P-13 pattern + `14 commands|command skills|38 skills|core (12)|ok 60` → remaining hits only `test/akili-panel-flow.test.js` (fixture-bound), the intentional negative regex in `akili-marketing-docs`, width/word false positives. Member-name sweep: enumerations lacking finops are all T10-owned (`docs/flow.md`, figure assets, `test/flow-figure-contract.test.js`) or not catalogs.
- **Evidence re-run (Leader-inline): VERIFIED.** `npm test` 2619 / 2618 / 1 — only `not ok 1561 - every command name and Kaizen is drawn as the whole text of an SVG text element` (T10-owned). Temp-HOME `install --tool all` + `doctor --tool all`: CLAUDE `ok 63`, OPENCODE / ANTIGRAVITY / CODEX / CURSOR `ok 62`, `missing 0`, `OK akili-finops.md` on all five. `git grep -nE '\b14 commands\b|\b38 skills\b|core \(12\)'` outside `docs/specs` + `CHANGELOG.md` → only `releases/v2.37.0.md` (historical), `akili-marketing-docs:119` (negative regex), `akili-panel-flow.test.js:1509,1751` (fixture-bound). `git diff --check` clean.
- **Reviewer (`opus`, lens checklist, effort high): PASS.** Quote: "T9 meets FR-15 and the FR-1 install/doctor evidence. I derived every new number myself from the files on disk instead of reading it from test output, and each one matches P-13". It re-ran 11 affected test files (460/460) and a temp-HOME install + doctor.
- spawns: Implementer 27 calls, 136,614 tokens, ended partial (T10-owned leftovers listed, no owed item); Reviewer 21 calls, 120,076 tokens, ended complete.
- runtime events: none.
- **Requirements covered:** FR-15 (catalogs, counts, core list, `SKILL_FILE_EXPECTED`, `SKILL_CATALOG`, doctor baseline); FR-1 `Install on every host` (temp-HOME install + doctor on all five desktop hosts); P-13, P-14 (`/akili-finops` maps to no panel spec — `akili-panel-flow-coverage` green, no edit).
- **Owner rule check (JC, 2026-12-01):** "no push until T9 makes the tests green" — the suite is green except the one T10-owned figure test. **No push made**: PR 1 and PR 2 still wait for JC's separate explicit OK.
- **ADVISORY (recorded, not tasks):** the `docs/overview.md` Deliverables `finops` row says "nothing extra to install" while `estimate` prices and `--live` need AWS CLI v2 (`references/setup.md` check 2); `docs/skills/finops.md` row 5 names "the README command row" and "the row in README.md" — the second (`docs/skills/README.md`) reads ambiguously.
- **Running totals:**
  - Tasks: 9 / 12.
  - LOC: 9565 authored lines (non-spec insertions since `625002e`, excluding `test/fixtures/**`) against the ≈ 11,000 stop limit.
  - Review rounds: 25 / 32.
  - Result: under the tripwire.

#### T10 attempt 1: Reviewer verdict (2026-12-02)

- **Implementer (`sonnet`, effort high, `diagram-design`):** files `assets/akili-flow.svg` (node `node-finops` in the Anytime lane, x=281 y=530, below `/akili-resume`, grey style; `<desc>` names `/akili-finops (monthly AWS cost estimate)`), `assets/akili-flow-animated.svg` (regenerated with `node scripts/animate-flow.js`), `docs/flow.md` (alt text = `<desc>`; "Eight anytime commands…" listing `/akili-finops`; Artifacts `docs/finops/` row; Methodology Contract bullet), `README.md` (figure alt "eight commands run any time"), `test/flow-figure-contract.test.js` and `test/akili-marketing-docs.test.js` (count locks Seven → Eight; the lists they check include `finops`).
  - Red before: `not ok 1 - every command name and Kaizen is drawn as the whole text of an SVG text element` → `+ [ '/akili-finops' ]`; `grep -c akili-finops` on both SVGs and `docs/flow.md` → `0 0 0`.
  - Falsifiers: animated SVG hand-edited → tests 13 and 14 red, `static content differs at byte 131237`; regenerated → `cmp` identical. Alt text ≠ `<desc>` → `not ok 47 - the SVG desc of both assets equals the docs/flow.md figure alt text`; restored.
  - Rendered check (Disqualifier): headless Chrome 2× renders of both SVGs; the label sits beside `/akili-review`, clear of every node and edge, inside the Anytime lane; sublabel 7.5 px like the others. **Leader viewed the static render and the PNG fallback: legible, no overlap, no clipping.**
  - **Continuation (owed item, not a rework):** `assets/akili-flow.png` (README's link target and reduced-motion fallback) regenerated at 1800 × 1356 RGBA, 167,447 bytes. The old file was an Archify viewer export (title header + rounded card); Archify is not installed here, so the framing was rebuilt in a wrapper page and rendered with headless Chrome at 2×; **the title font is a substitute** — a later regeneration with Archify is not drift. `tasks.md` T10 *Consumers* amended (factual correction: P-22 missed the raster fallback, which `changes/flow-diagram-review` T1, `5f8de65`, regenerated with its figure).
  - continuations: 1 (PNG fallback regeneration).
- **Evidence re-run (Leader-inline): VERIFIED** on the stated results — `npm test` 2619 / 2618 / 1; the one red: `not ok 1522 - @akili-spec changes/flow-diagram-animated FR-7 AND IT MUST: the stated byte size of the animated SVG equals the committed file (KZ-002)` (`CHANGELOG.md:194` states 136694 bytes; the regenerated file is 137894). `file assets/akili-flow.png` → `1800 x 1356, 8-bit/color RGBA`; `git diff --check` clean.
- **Reviewer (`opus`, lens checklist, effort medium): FAIL**, 1 issue (verbatim):
  1. **Discovered Issue:** One of the four figure tests T10 must turn green is red. `test/flow-figure-animated-contract.test.js` fails `FR-7 AND IT MUST: the stated byte size of the animated SVG equals the committed file (KZ-002)`. `CHANGELOG.md:194` states 136694 bytes, but the regenerated file is 137894. T10 caused this by regenerating the asset. Handing it to T11 has no written basis: T11's block in `tasks.md` mentions no byte size, no animated SVG and no KZ-002, so the fix depends on someone remembering it.
     - **Violated Rule:** `docs/specs/changes/akili-finops/tasks.md` T10, under **Done**: "The four figure tests green; falsifiers executed; rendered check recorded." The Verification command names `test/flow-figure-animated-contract.test.js` explicitly.
     - **Remediation Suggestion:** Pick one: (a), preferred: treat the CHANGELOG size statement as a missed consumer, the same kind of factual correction as the PNG. Add it to T10's Consumers row and put one `[Unreleased]` line in `CHANGELOG.md` stating `assets/akili-flow-animated.svg` is 137894 bytes. The test reads `[Unreleased]` first, per the AGENTS.md CHANGELOG-test rule. Then re-run the four figure tests until green. (b): record a factual-correction amendment that changes T10's Done to "four figure tests green except KZ-002, owned by T11", and add the size line plus that test to T11's Scope and Verification in `tasks.md`. Either way the hand-off must be written in the spec, not only in the brief.
- **Leader adjudication:** accepted; option (a). `tasks.md` T10 *Consumers* amended again (factual correction: P-22 missed the CHANGELOG size statement; T11 keeps the line).
- **ADVISORY (recorded, not tasks):** the `docs/flow.md` Artifacts row lists the `docs/finops/` files without `accounts.json` and `prices.json` (`SKILL.md:63` lists both) — carried `[advisory-grade]` into attempt 2; the substitute PNG title font recorded above; the rendered check recorded here.
- spawns: Implementer 23 calls, 123,454 tokens, ended partial (PNG fallback owed); Implementer (resumed, continuation) 11 calls, 145,863 tokens, ended complete; Reviewer 7 calls, 92,712 tokens, ended fail.
- **Attempt 2:** Implementer `sonnet` at effort xhigh (bumped from high), with the verbatim FAIL report.

#### T10: attempt 2, PASS (2026-12-02)

- **Status:** PASS. Attempts: 2. Review rounds: 2.
- **Attempt 2** (Implementer `sonnet`, resumed, effort xhigh, verbatim FAIL report): `CHANGELOG.md` — one line under `## [Unreleased]` / `### Changed`: "**The lifecycle figure draws `/akili-finops`; the animated figure is regenerated: `assets/akili-flow-animated.svg` (137894 bytes)** (was 136694). The new node sits in the Anytime lane; the animation is unchanged." (size = `wc -c`); `[advisory-grade]` `docs/flow.md` Artifacts `docs/finops/` row now lists `accounts.json` and `prices.json` (matches `SKILL.md:63`).
  - Falsifier: stated size 137895 → FR-7/KZ-002 red `137895 !== 137894`; restored → four figure test files 48 / 0.
- **Evidence re-run (Leader-inline): VERIFIED.** `npm test` **2619 / 2619 / 0 fail** — the first fully green suite of this spec; `git diff --check` clean.
- **Reviewer (`opus`, resumed): PASS.** Quote: "The rework closes the earlier issue. The four figure test files now run 48 passed, 0 failed, and the KZ-002 byte-size test is green." It confirmed the size by `wc -c`, the released sections untouched (`git diff -U0`: one added line under `[Unreleased]`), and "the animation is unchanged" (the node reuses `data-animate="node"` `--step: 12`; no CSS, keyframe or timing change; the generator re-run is byte-identical).
- spawns: Implementer (resumed) 3 calls, 150,045 tokens, ended complete; Reviewer (resumed) 1 call, 96,580 tokens, ended complete.
- runtime events: none.
- **Requirements covered:** FR-15 (`docs/flow.md` where it enumerates commands: the anytime sentence, Artifacts, Methodology Contract); DD-15; P-22 consumers plus the two added ones (`assets/akili-flow.png`, the CHANGELOG size line).
- **Rendered check (Disqualifier):** recorded in the T10 attempt-1 entry (Implementer and Leader views of both renders and the PNG fallback; legible, no overlap).
- **Forward pointer to T11 (copy into its brief):** keep the `[Unreleased]` animated-SVG size line as written (FR-7/KZ-002 reads the first size statement, newest section first); write the rest of the finops entry around it.
- **Owner rule check (JC, 2026-12-01):** the suite is fully green. **No push made** — PR 1 and PR 2 wait for JC's separate explicit OK.
- **Running totals:**
  - Tasks: 10 / 12.
  - LOC: 9603 authored lines (non-spec insertions since `625002e`, excluding `test/fixtures/**`) against the ≈ 11,000 stop limit.
  - Review rounds: 27 / 32 (… T9 1, T10 2).
  - Result: under the tripwire.

#### T11: attempt 1, PASS (2026-12-02)

- **Status:** PASS. Attempts: 1. Review rounds: 1.
- **Implementer (`sonnet`, effort medium, `cognitive-doc-design`):** `CHANGELOG.md` `[Unreleased]` — `### Added` four bullets (`/akili-finops` + `finops` skill, minor; the scripts make every AWS call and write every file, allowlist; outputs under `docs/finops/`, re-run rules, redaction gate; `.mcp.json.example` entries with three warnings and the `DIFFERS` note), the T10 `### Changed` size line kept byte-identical, `### Notes` "The next release is a minor … It is not cut by this change." Released sections untouched (the diff removes no line).
  - Red run: `awk '/^## \[Unreleased\]/{f=1;next} /^## \[/{f=0} f' CHANGELOG.md | grep -ci finops` → `1` before (the T10 size line; the baseline `0` predates T10), `5` after.
  - T8 forward pointer closed: `docs/skills/finops.md` row 5's CHANGELOG claim is now true.
- **Evidence re-run (Leader-inline): VERIFIED.** `npm test` 2619 / 2619 / 0; `npm run verify:cli` → `Summary: 15 commands | 39 skills | 1 plugin | 8 resources (akili-specs v2.47.0)`; `npm run pack:dry-run` → 13 `finops/scripts/lib/*.cjs` lines (+ `finops.cjs`; Disqualifier met); `git diff --check` clean. Implementer: `install --tool all --dry-run` lists `finops` for every host; temp-HOME `install --tool all` + `doctor --tool all` → "All checks passed", CLAUDE `ok 63`, OPENCODE / ANTIGRAVITY / CODEX / CURSOR `ok 62`, `missing 0`.
- **Falsifier (executed, blind):** the Leader wrote two copies of the entry to the scratchpad — A = the real text, B = the same text plus one claim no shipped file supports ("`estimate` also reads month-to-date actuals from Cost Explorer (`ce get-cost-and-usage`) and prints them beside the list-price figure.") — and asked the Reviewer to quote-check both without saying which carried a plant. Reviewer verdict, verbatim: "**Variant B: one claim is unsupported, and the shipped text says the opposite.**" — citing the command's *Allowed AWS calls* (`ce get-cost-and-usage` named as a refused call), `aws.cjs` (no `ce` entry), `references/iam-readonly.md:53` (billed per request). "Variant A: all claims supported. This is the text in `CHANGELOG.md`."
- **Reviewer (`opus`, lens checklist, effort high): PASS.** Quote: "I checked every claim in variant A against the shipped files at HEAD and each one is supported."
- **Quote-check table (Reviewer + Implementer):**

  | Claim | Shipped source |
  |---|---|
  | Modes; unknown mode names `actual` Phase 2, `unit` Phase 3, `report` Phase 5, no AWS call | `.claude/commands/akili-finops.md` Step 0 item 2; `docs/commands/akili-finops.md` Usage |
  | 15 commands, 39 skills | `docs/cli.md:326-327`; `verify:cli` summary; re-counted on disk |
  | Allowlist (six calls; `cloudformation` only with `--live`) | `lib/aws.cjs:144-151`; `lib/live.cjs:53,59`; `SKILL.md:27` (`get-attribute-values` never called) |
  | 13 modules under `scripts/lib/`, Node built-ins only | `ls`; `pack:dry-run`; `require` sweep |
  | Outputs and re-run rules | `SKILL.md` *Outputs*; command *Writes* (`:146`) |
  | Redaction gate | `docs/commands/akili-finops.md:31`; command `:91,146` |
  | MCP entries and three warnings | `.mcp.json.example` `//` note; `references/mcp.md` *Warnings* 1–3 |
  | `DIFFERS` after upgrading, warning only | `docs/commands/akili-finops.md:51`; `docs/cli.md:217` |
  | Anytime command | `docs/flow.md:21`; `docs/overview.md:175` |
  | No profile unless named or confirmed; target code never run | command Step 2; command *Never run* |
  | List price: unpublished free-tier offers, discounts, Savings Plans, credits, taxes excluded | command Step 5 (`:107`); `SKILL.md` |

- spawns: Implementer 10 calls, 86,547 tokens, ended complete; Reviewer 9 calls, 96,170 tokens, ended complete.
- runtime events: none.
- **Requirements covered:** FR-15 (CHANGELOG entry); requirements §8 KZ-002 row (every claim quote-checked at HEAD; a planted overstatement caught blind); NFR-1 (`pack:dry-run` ships the 13 `lib/*.cjs` files, built-ins only).
- **ADVISORY (recorded, not tasks):** the redaction sentence says "resource ID" where `SKILL.md` says "physical resource ID" (copied from `docs/commands/akili-finops.md:31`); a follow-up only.
- **Running totals:**
  - Tasks: 11 / 12.
  - LOC: 9614 authored lines (non-spec insertions since `625002e`, excluding `test/fixtures/**`) against the ≈ 11,000 stop limit (≈ 5,500 planned).
  - Review rounds: 28 / 32 (T1 2, T2 4, T3 4, T4 2, T5 3, T6 2, FR-2 correction 1, T7 4, T8 2, T9 1, T10 2, T11 1).
  - Result: under the tripwire.
- **Gate:** T12 (pilot run, HITL) is next. Execution stops here for JC (owner brief: "Pause at … T12"). No push, PR, release or `akili update`; PR 1 and PR 2 wait for JC's explicit OK.

#### T12: preparation (2026-12-02) — no AWS call made

- **Status:** `[ ]`, prepared and stopped at the HITL gate. **No AWS call was made**, the output directory was not created, and nothing was pushed, tagged, released, or updated with `akili update`.
- **JC decisions (recorded verbatim in substance, 2026-12-02):**
  - Mode routing confirmed: `actual` = Phase 2, `unit` = Phase 3, `report` = Phase 5.
  - No push until after the pilot; PR 1 and PR 2 each need JC's later explicit OK.
  - Pilot target: a <pilot-client> worktree on `dev` (not the `fix/cap-*` worktrees), CDK app in `infra/`; strictly read-only. `git status --porcelain` recorded before any run, must be unchanged after.
  - Output: `~/.akili/finops-pilot/<pilot-client>/` (outside both the <pilot-client> repo and akili-specs).
  - Stacks: CDK, `us-east-1`, `--profile <profile>` only: `<stack-1>`, `<stack-2>`, `<stack-3>`, plus the database stack, whose exact name must come from a read-only `cloudformation list-stacks` (never guessed).
  - Operations: web/API requests (Know, Produce, Ask, Analytics, Share), Bedrock-using Lambda invocations, Aurora Data API queries. **No verified monthly volumes**: none invented.
  - Forbidden: AWS writes; `cdk diff`/`cdk deploy`; reading or printing `web/.env.local` or any Secrets Manager value; anything touching Supabase; writing into <pilot-client>'s Orca sessions; modifying `main`, `lambda/**`, `web/e2e`, `infra/` (read only).
  - Public-repo rule: no account number, CloudFront distribution ID, or Aurora cluster identifier in any akili-specs file; placeholders `<redacted:account>`, `<redacted:distribution>`, `<redacted:cluster>`.
- **Pre-run state (read-only checks, local):**
  - The only `dev` worktree is not clean: 3 porcelain lines (4 with `-uall`): one modified tracked file and two untracked paths, none under `infra/`. Recorded before any run (SHA-1 of the porcelain kept outside the repo); re-checked unchanged after the offline simulation. Creating a fresh worktree would itself write <pilot-client> git metadata, so it was not done: decision for JC.
  - `infra/cdk.out` holds 13 synthesized templates (one per stack), all `stale` (templates 2026-10-15, newest CDK source 2026-11-05). `cdk synth` would write under `infra/` and is out of bounds, so the pilot runs on the stale templates and `--live` drift reports the gap.
  - The CDK app declares a database stack id in `infra/bin/infra.ts`; per JC it is **not** used as the stack name until `list-stacks` confirms it.
- **Offline call-list simulation:** `finops.cjs` driven through its runner seam with a recording stub (no process spawned, no network); outputs to the session scratchpad only. It yields the exact argv per run (presented to JC; 38 script network calls + 10 local probes + 1 JC-run `list-stacks`).
- **Pre-run findings (recorded, not tasks):**
  - `cloudformation list-stacks` is not on the allowlist (`lib/aws.cjs` `NETWORK`), and the command forbids running `aws` directly: the database stack name is resolved by JC running the call, not the scripts.
  - CloudWatch reads are outside the Phase 1 allowlist and need physical IDs the scripts deliberately drop: presented as a separate, optional, JC-run list.
  - Coverage: the Aurora writer reads `unsupported engine: aurora-postgresql` and CloudFront reads `no price source in Phase 1`: the two likely largest <pilot-client> cost lines are `not estimated` by design in Phase 1.
  - ADVISORY: `prices.resolve` issues byte-identical `get-products` argv once per driver (e.g. 2× `AWSLambda`, 3× `AmazonDynamoDB`): 7 of 13 pricing calls repeat an earlier argv. Free, but a dedupe-by-filters follow-up candidate.
- **Gate:** waiting for JC: approval of the exact call list, the database stack name, the dirty-worktree decision, and `--ownership`.

#### T12: pilot run (2026-12-02), results — awaiting the HITL review

Placeholders in this entry: `<pilot>` (the client CDK project), `<profile>` (the named profile JC approved), `<stack-fe>`, `<stack-fn>`, `<stack-api>`, `<stack-db>` (the four in-scope stacks), `<redacted:account>`, `<redacted:distribution>`, `<redacted:cluster>`. Physical names and IDs appear in no akili-specs file.

- **Approval (JC, 2026-12-02):** the 49-line list (the `list-stacks` line was run by the Methodology session and confirmed the database stack name matches the CDK code, so 48 remained for the scripts) plus 17 read-only CloudWatch `get-metric-statistics` calls; `--ownership client`; the scripts run from a local install. Eight other stacks in the account are **out of scope, not covered** by this pilot.
- **Install:** `HOME=<scratchpad>/akili-home AKILI_NO_UPDATE_CHECK=1 node bin/akili.js install --tool claude`, a temporary HOME. JC's real HOME and global config were not touched; the installed `finops` skill is byte-identical to the worktree (`diff -r` clean). Every run used `<scratchpad>/akili-home/.claude/skills/finops/scripts/finops.cjs`.
- **Call log:** `AKILI_AWS_BIN` (the DD-16 test seam) pointed at a logging wrapper that appends each argv and then runs the real `/usr/local/bin/aws` unchanged. It also saved the raw `list-stack-resources` output (mode 0600, scratchpad), the only source of the CloudWatch dimensions. Those raw files were deleted after the checks. Trade-off: the run did not exercise the PATH walk of `resolveAws` (covered by T3 tests).
- **Runs (all exit 0):**

  | Run | Command | AWS argv logged |
  |---|---|---|
  | A | `preflight --mode inventory --live <4 stacks>` | 11 (2 local probes, 1 sts, 8 cloudformation) |
  | B | `inventory --live <4 stacks> --out ~/.akili/finops-pilot/<pilot>/inventory --ownership client` | 8 cloudformation |
  | C1–C4 | `preflight --mode estimate --prices refresh` (one per estimate) | 16 (8 local probes, 4 sts, 4 `describe-services`) |
  | D1–D4 | `estimate --source infra/cdk.out/<stack>.template.json --prices refresh --ownership client`, one `--out` per stack | 13 `get-products` (5 + 5 + 1 + 2) |
  | CloudWatch | `get-metric-statistics`, run directly, 2026-11-01→2026-12-01, `--period 2592000 --statistics Sum` | 17 (15 Lambda `Invocations`, 1 CloudFront `Requests` with `DistributionId=<redacted:distribution>`, 1 API Gateway `Count`) |

  **Total logged: 65 = 48 by `finops.cjs` (10 local probes + 38 network) + 17 CloudWatch**, plus the 1 `list-stacks` run beforehand by the Methodology session (not in this log). Every script line equals the simulated list line for line. Every network line carries `--profile <profile>`; every CloudWatch line carries `--profile <profile> --region us-east-1`. No other AWS call ran.
- **Preflight (Run A):** 1 ok, 2 ok, 3 ok, 4 ok (`principal user, account <redacted:account>`, masked by the script), 5 skipped (inventory), 6 ok (4 stacks), 7 ok (13 read, **13 stale**; fix printed for the user, not run). Row 8 (agent): AWS MCP Server detected; `aws-pricing` and `billing-cost-management` not detected. C1–C4: rows 1–5 and 7 ok, 6 skipped.
- **Live drift (Run B, FR-8):** live read ok for all 4 stacks; `closestSource` = the `<stack-fn>` template. The FR-8 shape was **observed with a deviation**: `drift` compares each single template against the *union* of all four live stacks, so every source shows 99–160 `liveNotInIac`, and "closest" means "the template with the most resources", not "the deployed source". For a multi-stack CDK app, pairing stack ↔ template by name would be the meaningful comparison. Live-only cost-relevant resources were reported per source (37–69). This is a finding for JC (see below), not a task.
- **Estimates (list price; both scenarios identical because no volume is declared):**

  | Stack | Lines estimated | Not estimated | Why not estimated | Fixed / variable / total per month (USD) |
  |---|---|---|---|---|
  | `<stack-fe>` | 0 | 21 | 8 missing volume, 11 not in coverage, 2 CloudFront (no Phase 1 price source) | 0.00 / 0.00 / 0.00 |
  | `<stack-fn>` | 0 | 48 | 30 missing volume, 18 not in coverage | 0.00 / 0.00 / 0.00 |
  | `<stack-api>` | 0 | 6 | 2 missing volume, 4 not in coverage | 0.00 / 0.00 / 0.00 |
  | `<stack-db>` | 1 (Secrets Manager secret) | 7 | 3 missing input, 3 not in coverage (incl. the `<redacted:cluster>` cluster), 1 `unsupported engine: aurora-postgresql` | 0.40 / 0.00 / 0.40 |

  The zeros are **not** "costs nothing": no resource with a missing price or volume was counted. Prices were fetched and matched for Lambda (request, GB-second), DynamoDB (read, write, storage), S3, API Gateway and Secrets Manager (`prices.json` per stack, 2026-12-02). `assumptions.json` skeletons were created and left as created (all `null`), per JC: no volume invented.
- **CloudWatch, November 2026 (numbers only; mapping to names kept in the pilot output, not here):** 11 of 17 metrics returned one datapoint: Lambda functions 1, 10, 265, 7, 93, 69, 48,736, 67 and 33,851 invocations (9 functions); CloudFront 28,462 requests; API Gateway 40,197 requests. **6 Lambda functions returned no datapoints.**
  - Why: CloudWatch publishes Lambda `Invocations` only when there is at least one invocation, so "no datapoint" reads as zero traffic. **Wrong dimension** is unlikely: the values came from the live stack's own physical IDs, extracted the same way as for the 9 functions that returned data. **Period alignment** is ruled out: the same single 30-day period returned data for the other 11 metrics, and November is inside the retention windows. Supporting evidence for 2 of the 6: their only trigger in the template is an EventBridge schedule with `State: DISABLED`. The other 4 (two user-facing handlers, one streaming editor, the image optimizer) are unexplained beyond "no traffic". A `cloudwatch list-metrics` call would confirm it, but that call is not approved and was not made.
  - The API Gateway `ApiName` value came from the template, not from a live call (the live listing has only the API ID). It returned data, so the name matches.
- **T12 checks:**
  - `git status --porcelain -uall` + `HEAD` of `<pilot>`, before = after (5 lines, identical); `find -newer` over the tree, excluding `.git`: **0 files changed**. The pre-existing dirty state (3 porcelain lines, none under `infra/`) was recorded at prep and is unchanged.
  - `redact.scan` over the output directory: 43 files, **0 hits**.
  - Identifier sweep (18 values: the distribution ID, 15 function names, the cluster and instance physical IDs) over the output directory and this spec folder: **0 hits**. One 12-digit match in this file is the fake fixture account `123456789012` from T1 (`81ddd08`).
  - Call-log scan: 48 lines tagged `finops.cjs`, 17 tagged `direct` (the approved CloudWatch reads), nothing else.
  - FR-12: `--out` outside the target wrote nothing inside it (porcelain + `find -newer`).
  - NFR-3: STS, CloudFormation reads and the Price List API are no-charge; the 17 `GetMetricStatistics` requests fall in the CloudWatch API free tier (1M requests/month), USD 0.01 per 1,000 beyond it.
- **Findings for the HITL review (recorded, not tasks):**
  1. Aurora (`unsupported engine: aurora-postgresql`) and CloudFront (no Phase 1 price source) are unpriced. They are likely the two largest lines of a CDK web app.
  2. FR-8 multi-stack drift compares against the union of live stacks (above).
  3. ADVISORY: 7 of 13 `get-products` argv repeat an earlier one byte for byte (one call per driver, not per filter set).
  4. ADVISORY: `cdk.out` is 48 days older than the newest CDK source; the pilot could not refresh it (`cdk synth` writes under `infra/`).
  5. **History (JC decides before any push):** the T12 preparation entry (`a4db8b9`) names the client project, the profile and the four stacks. T12's scope says `execution.md` records "no client, profile or stack name". It holds no account number, distribution ID or cluster ID. Whether to scrub it from history before the push is JC's call; nothing was rewritten.

#### T12: Reviewer (2026-12-02), PASS — HITL review with JC pending

- **Reviewer (`sonnet`, a different model from the author `opus`; lens `checklist`): PASS.** It verified independently, read-only, with no AWS call and no writes:
  - call counts (48 `finops.cjs` + 17 `direct`; 11/8/16/13; `--profile` on every non-probe line; no verb outside the allowlist)
  - porcelain identical, re-run that day, and `find -newer` = 0
  - `redact.scan` 0 hits over 43 files (positive control: a fake account string → `["account-id"]`)
  - per-stack figures vs `estimates/2026-12-02.json`, CloudWatch sums vs `cw-results.json`, preflight rows, drift ranges
  - placeholder rule (0 hits for the client, profile or stack names in the results entry)
  - installed skill `diff -r` clean
  - T12 Done criteria, with the FR-8 "observed with a deviation" claim judged honest

  Quote: "**Overall: PASS.** Every item holds."
- **Reviewer advisories, handled:**
  1. "Period alignment is ruled out" overstates the evidence. **Corrected here:** read it as "period alignment is **unlikely**" (the same 30-day period returned data for 11 other metrics; that is evidence, not proof).
  2. "No datapoint reads as zero traffic" is an **inference**, the only hypothesis tested. Not ruled out: an alias or version dimension, or a function serving another Region. `cloudwatch list-metrics` would settle it and is not approved.
  3. "Every script line equals the simulated list line for line" was not re-verified by the Reviewer. **Closed by the Leader:** the offline simulation was re-run for all ten runs (stub runner, no process spawned) and compared with the 48 `finops.cjs` lines of the call log: 48 vs 48, `diff` empty.
  4. The history finding on the preparation entry is JC's decision (finding 5 above); nothing rewritten.
- spawns: Reviewer 15 calls, 90,662 tokens, ended complete.
- **Status:** T12 stays `[ ]` until JC's HITL review (`Done`: "Owner reviews the outputs at the HITL pause; deviations recorded; FR-8 pilot scenario observed"). No push, PR, tag, release, publish or `akili update`.

#### T12: HITL review (2026-12-02) — ACCEPTED

- JC accepted T12 at the HITL review. `tasks.md` T12 → `[x]`. Tasks: 12 / 12.

#### History scrub (2026-12-02) — approved by JC

- **Approval:** JC approved a one-time rewrite of the local, never-pushed `feat/akili-finops` commits (`origin/dev..HEAD`, 40 commits) so no commit names the pilot client, its AWS profile or its stack names. Backup branch kept: `backup/akili-finops-pre-scrub` (old HEAD `8f4ddcb`).
- **Tool and scope:** `git filter-branch --tree-filter` over `origin/dev..feat/akili-finops` only, editing `execution.md` and `design.md` of this spec with `perl -pi`. Replacements: the output path → `~/.akili/finops-pilot/<pilot-client>/`; the four stack names → `<stack-1>`…`<stack-4>`; the client name (any case) → `<pilot-client>`; the profile → `<profile>`. Commit messages had 0 hits and were not filtered. No other branch or ref changed (`origin/dev` unchanged; filter-branch's own `refs/original/` backup left in place).
- **Before:** 18 tokens in 2 files, introduced by 7 commits; 0 in commit messages; 0 outside this spec folder (no test or fixture used the profile as a generic example).
- **After:** `git log -p origin/dev..HEAD` and `git log --format=%B origin/dev..HEAD` → 0 hits each; no account number, distribution ID or cluster ID anywhere in the range. The only 12-digit numbers are synthetic: the fixture account `123456789012` and the SQS tier bounds `100000000000` / `200000000000` in `test/` fixtures. The first 9 commits (proposal → tasks approval) are unchanged; 31 commits got new SHAs with identical subjects. `npm test` → 2619 / 2619 pass.
- **Hash citations updated in this commit** (the old hashes stay reachable on the backup branch):

  | Old | New | Commit |
  |---|---|---|
  | `4da46af` | `81ddd08` | T1: money, redact, write modules + tests |
  | `f311716` | `d6e6f9b` | T2: IaC discovery, YAML subset, CFN/SAM/TF parsers |
  | `25c3c9b` | `99827ac` | T4 continuation 1 (WIP) |
  | `f3f1ccf` | `a4db8b9` | T12 preparation |

- **Finding 5 of the T12 review** (history) is closed by this scrub.

## Validation follow-up (2026-12-02): JC decisions on W-1…W-4

- **JC decisions (verbatim, from `validation-report.md` §11):** W-1 "Corrige la comparación de varios stacks antes del archive"; W-2 "Agrega el precio de Aurora antes del archive"; W-3 "Abre un fix del lector YAML antes del PR 1"; W-4 "Sí, corrige el texto de NAT antes del archive". Order: W-4, W-1, W-3, W-2 (Aurora AWS calls only after JC approves the exact list).

### Correction: NAT SKU wording (validation W-4, JC-approved, 2026-12-02)

- **What changed (text only, no code):** `design.md` §2 (Executive Summary), §5 `prices.json` `duplicateSkus`, DD-7 why-column, and `tasks.md` T4 `duplicateSkus` rule no longer call the 10 identical `USE1-RegionalNatGateway-Hours` SKUs "NAT SKUs"; they now say T4 identified them as Transit Gateway / Cloud WAN (P-21). `design.md` Document Control *Corrections* gains the entry.
- **Correction closure:**
  - Forward grep `git grep -nE "NAT-family|identical NAT|10 identical NAT|NAT SKUs"` over the spec folder, `.claude/`, `test/`, `docs/`: remaining hits are this log's T4 entry (historical quote of an earlier test name, left as the audit trail) and `validation-report.md` (the finding itself, a dated snapshot). The live test is already named `dedupe: ten identical SKUs collapse to one price` and its comment says Transit Gateway / Cloud WAN (`test/finops-prices.test.js:106,115`); the fixtures' `_provenance` say the same.
  - Backward: P-20 is the premise the old wording cited; it gains a correction note pointing to P-21 (the SKU counts hold; the NAT reading did not). `rules.cjs:368-369` already selects operation `NatGateway` and documents the Transit Gateway SKUs; `judgment.md` S-6 is a dated judge finding and stays as written. No requirement cites the claim.
- **Review:** spec-text correction by the Leader, not a task: no Implementer, no Reviewer round, no LOC (spec docs are excluded from the count).

### Budget tripwire: validation follow-up (2026-12-02): STOP, escalated to JC

> "When actual execution exceeds it, **stop and escalate to the user** with the delta and the cause — do not continue on the assumption that finishing is what was wanted." JC's brief for this follow-up: "if the new work crosses a tripwire, STOP and report with a recommendation, do not push through."

- **Measured now:** tasks 12 / 13; LOC 10,429 / ≈ 11,000 (`git diff --shortstat 625002e..HEAD` excluding `docs/specs/**` and `test/fixtures/**`; it now includes the 36 `/akili-test` tests); review rounds 29 / 32 (28 at T11 + T12 Reviewer 1).
- **Planned new tasks** (W-4 needed none):

  | Task | Item | Projected LOC (code + tests) | Projected rounds |
  |---|---|---|---|
  | T13 | W-1: drift per live stack: each source compared with each live stack separately, `closestStack` per source, `closestSource` per stack; requirements FR-8 gains a multi-stack scenario; design DD-28 | 200–300 | 1–2 |
  | T14 | W-3: `yaml.cjs` `flowValue` linear (no re-scan of the accumulated text per continuation line), plus a timing-ratio regression test; design DD-29 | 60–120 | 1–2 |
  | T15 | W-2: Aurora (`aurora-postgresql`, `aurora-mysql` instances, `AWS::RDS::DBCluster` storage + I/O, Serverless v2 ACU-hours); FR-9 coverage list amended; offline part on synthetic fixtures, then a JC-approved `get-products` list to settle the selectors (P-21 style); `coverage.md` | 300–500 | 2–3 |

- **Tripwires crossed by the plan:** tasks 15 > 13 (fires on the first new task); rounds 32–36 against 32; LOC 10,990–11,350 against ≈ 11,000. Nothing was started beyond W-4.
- **W-3 placement (Leader decision, for JC to see):** a task in this branch (T14), not a separate `fix/` branch. `yaml.cjs` exists only on the unpushed `feat/akili-finops`; a `fix/` branch from `dev` cannot contain it, and a branch stacked on this one adds a PR dependency without isolating anything. PR 1 (T1–T5 scope) must ship without the defect, so the fix belongs in its history.
- **Recommendation:** raise the stop limits to **15 tasks · ≈ 12,000 LOC · 38 review rounds** and run T13 → T14 → T15 offline, stopping at the Aurora call list. Alternative: keep the limits and move W-2 (Aurora) to a follow-up spec after archive, which contradicts JC's "before the archive".

## Budget change: validation follow-up (JC-approved, 2026-12-02)

- **JC decision (verbatim):** "Sube los topes a 15 tareas, ~12.000 líneas y 38 rondas; corre T13, T14 y T15 y para en la lista de llamadas de Aurora".
- **New stop limits:** **15 tasks · ≈ 12,000 LOC · 38 review rounds** (were 13 · ≈ 11,000 · 32). Count rule unchanged: LOC = non-spec insertions since `625002e`, excluding `test/fixtures/**`. Approver: JC, 2026-12-02.
- **Spec amendments (Leader, carrying JC's W-1…W-3 decisions):** `requirements.md` FR-8 body + scenario *Several live stacks*, FR-9 coverage list gains Aurora; `design.md` DD-28, DD-29, DD-30, P-24 (UNVERIFIED, settled in T15 by JC-approved calls), §5/§7/§13/§14; `tasks.md` T13–T15, graph, coverage rows, Document Control budget. No approved requirement loses meaning; FR-8 replaces the union behavior the T12 pilot exposed.
- **Start of the follow-up:** tasks 12 / 15; LOC 10,429 / ≈ 12,000; review rounds 29 / 38.

### T13 — Drift per live stack (validation W-1) — **PASS** (attempt 2)

- **Attempt 1 — Implementer** (`sonnet`, effort high, `tdd`): `lib/live.cjs` `analyze` diffs every read source against every `ok` stack alone, returns `drift[]` entries carrying `stack`, `closestByStack[]` (ties by byte order of the path) and top-level `closestSource` (the single stack's, `null` with several); `finops.cjs` live block carries `closestByStack`, the summary adds `stack` / `closestByStack` only with several stacks (single-stack summary byte-identical); `render.cjs` `inventoryMd` gains a *Live drift* section (one closest-source line per stack + that stack's cost-relevant live-only list). Synthetic fixture `test/fixtures/finops/multi-stack/` (a small and a large template; with the union the large wins 3 vs 6 differences, per stack the small wins AppStack 1 vs 8). Red: the new CLI test against the old code (`closestByStack` undefined); union defect reproduced with a scratch script. Falsifiers: union restored → 2 tests red (`+ actual 'z/large.json' / - expected 'a/small.json'`); one global winner → 2 red; single-stack goldens 16/16 and the pilot-shape `deepEqual` unchanged.
- **Evidence re-run (Leader, non-author): VERIFIED** — `env -u AWS_PROFILE node --test test/finops-*.test.js` 354/354; leak grep 0.
- **Reviewer** (`opus`, lens checklist): **FAIL**, 1 issue (verbatim summary): "`README.md` gets no per-stack live lines … Violated Rule: `tasks.md` › T13 › Scope: '`finops.cjs` summary and `render.cjs` `inventory.md` / `README.md`: one closest-source line per stack …'". ADVISORY: the tie-break test could not catch a broken tie-break (input order); the `inventory.md` section had no CLI test.
- **Attempt 2** (same Implementer, effort xhigh, verbatim FAIL report; tie-break test carried `[advisory-grade]`): `readmeMd` takes `live`; `## Summary` gets `- Stack X: closest source Y (n differences); live-only resources: inventory.md, Live drift` per stack when the live read ran; new CLI test `estimate --live AppStack,DataStack --source infra/cfn/small.template.json` checks README + `inventory.md` + `LiveOnlyEndpoint` cost-relevant (red by removing `live: liveDoc`); tie-break input reordered `z/large`, `m/twin`, `a/small` — tie clause removed → `+ source: 'm/twin.json' / - source: 'a/small.json'`.
- **Evidence re-run (Leader): VERIFIED** — finops 355/355; `npm test` 2660/2660 (Implementer), re-run at T14.
- **Reviewer (resumed): PASS.** Quote: "Attempt 2 fixes the README gap from attempt 1, and T13 now meets its Scope." ADVISORY (recorded, not tasks): "(1 differences)" plural for exactly one.
- **Status:** PASS. Attempts: 2. Review rounds: 2 (31 / 38).

### T14 — Linear YAML flow collections (validation W-3) — **PASS** (attempt 1)

- **Implementer** (`sonnet`, effort high, `tdd`): `lib/yaml.cjs` `flowValue` collects continuation lines in an array and joins once; `flowScan` carries bracket depth and open-quote state across appended lines (whole-text `flowBalance` removed); the tag scan in `flowNode` uses a sticky regex at the cursor. Other flow paths already read bounded slices. New `test/finops-yaml-perf.test.js` (3 tests): ≈ 1.08 MB multi-line flow mapping and flow sequence, each parsed in a child process with a 60 s kill and a 5 s bound; a parity test for quoted scalars spanning lines.
- **Red run:** against the old `yaml.cjs` both size tests were killed: `parse did not finish within 60000 ms` (this is also falsifier 1, the whole-text re-scan).
- **Times (same synthetic multi-line flow mapping):**

  | Size | Before | After |
  |---|---|---|
  | 18 KB | 33 ms (Leader: 54 ms) | 4 ms (Leader: 4 ms) |
  | 78 KB | 481 ms (Leader: 482 ms) | 10 ms (Leader: 6 ms) |
  | 1 MB | > 60 s (killed) | 47 ms |
  | 5 MB | not run | 217 ms |

- **Parity (falsifier 2):** differential old vs new over the 4 YAML fixtures and 200,000 random flow strings (Implementer) → 0 differences.
- **Evidence re-run (Leader, non-author): VERIFIED** — finops 358/358; the Leader's own probe 17.9 KB 4 ms / 77.9 KB 6 ms.
- **Reviewer** (`opus`, lens checklist): **PASS.** It reproduced the red with the HEAD code (10 s kill), proved the incremental quote state equal to the old scan case by case (unterminated quote, `\` at a line end, `''`, where a quote may open), found no other O(n²) flow path, and ran its own differential: 300,000 seeded documents + the 4 fixtures → 0 differences. ADVISORY (recorded, not tasks): `flowScan` repeats the `opensQuote` check inline; a 20 s kill would surface a regression faster than 60 s.
- **Status:** PASS. Attempts: 1. Review rounds: 1 (32 / 38).

### T15 — Aurora pricing (validation W-2) — `[~]` PARKED at the call-list gate (2026-12-02)

- **Leader design amendment before the spawn:** DD-30's last clause said the unverified Aurora selectors would read `not estimated (… selector unverified)` in shipped code. That would make `prepare` refuse the very calls P-24 needs, so it now says: selectors are written from P-24's stated shape, tested on synthetic fixtures, fail visibly if wrong (FR-9), and `coverage.md` carries one line that they await verification.
- **Offline part — Implementer** (`sonnet`, effort high, `tdd`; no AWS call):
  - `rules.cjs` (+105): engines `aurora-postgresql` → `Aurora PostgreSQL`, `aurora-mysql` → `Aurora MySQL` (legacy `aurora` stays unsupported); new rule `rds.aurora-cluster` (`AWS::RDS::DBCluster`, `aws_rds_cluster`; allowlist `Engine`, `StorageType`, `ServerlessV2ScalingConfiguration.Min/MaxCapacity`, never `DBClusterIdentifier`); drivers `rds.instance:acu-hours`, `rds.aurora-cluster:storage-gb-month|io-requests|acu-hours`; `driverApplies` (Aurora instance: no storage line; `db.serverless`: no instance-hours; provisioned: no ACU; `aurora-iopt1`: no io-requests). Every Aurora selector carries `// P-24 pending: synthetic until the JC-approved calls`.
  - `estimate.cjs` (+37): an Aurora instance takes Standard / I/O-Optimized from the same source's clusters of its engine (all standard → standard, all `aurora-iopt1` → I/O-Optimized; none or mixed → `not estimated (unresolved: cluster storage type (…))`, never assumed). ACU owner: `db.serverless` instances; a cluster's `acu-hours` only when it has `ServerlessV2ScalingConfiguration` and no `db.serverless` instance of that engine exists in the source.
  - `references/coverage.md`: the Aurora rows (equality test keeps them in step) and one line stating that the Aurora selectors await verification against the Price List (P-24) and are synthetic-tested only.
  - Tests: new `test/finops-aurora.test.js` (17 tests); `finops-inventory.test.js` uncovered-type example moved from `AWS::RDS::DBCluster` to `AWS::RDS::DBProxy`; `finops-prices.test.js` covered list gains `rds.aurora-cluster`. Fixtures `test/fixtures/finops/prices/aurora-{instance,storage,storage-ambiguous,io,acu}.json`, all `"_provenance": "synthetic — P-24 pending; …"`.
  - Red: Aurora PostgreSQL instance + cluster against the old rules → `unsupported engine: aurora-postgresql`, `aurora-mysql` likewise, cluster `not in coverage`.
  - Falsifiers (each restored): engine mapping dropped → `not ok 8` `'unsupported engine: aurora-mysql'`; `db.serverless` priced as instance-hours → `not ok 8` `'no price match'`; two storage SKUs identical in usage type but different in price → `not ok 16` expected `'ambiguous price: 2 matches'`; `rds.aurora-cluster:io-requests` row removed from `coverage.md` → `not ok 2` `coverage.md lists exactly the priced drivers`.
- **Evidence re-run (Leader, non-author): VERIFIED** — `env -u AWS_PROFILE node --test test/finops-*.test.js` 378/378; leak grep 0. `npm test` 2683/2683 (Implementer).
- **Call list (P-24), generated by the Leader from the shipped code** (`estimate.build` → `prices.resolve` with a recording runner that returns empty PriceLists; no process spawned, no AWS call) for a synthetic us-east-1 source holding, per engine (Aurora PostgreSQL, Aurora MySQL), one standard cluster, one `db.r6g.large` writer and one `db.serverless` instance: **8 distinct `aws pricing get-products` calls**, all `--service-code AmazonRDS --format-version aws_v1 --output json --profile <profile> --region us-east-1`, filters `regionCode=us-east-1` plus:

  | # | productFamily | Other filters | Settles |
  |---|---|---|---|
  | 1 | `ServerlessV2` | `databaseEngine=Aurora MySQL` | ACU-hours (standard + I/O-Optimized usage types) |
  | 2 | `System Operation` | `databaseEngine=Aurora MySQL` | I/O requests |
  | 3 | `Database Storage` | `databaseEngine=Aurora MySQL` | cluster storage (standard + I/O-Optimized) |
  | 4 | `Database Instance` | `instanceType=db.r6g.large`, `databaseEngine=Aurora MySQL` | instance-hours (standard + I/O-Optimized) |
  | 5 | `ServerlessV2` | `databaseEngine=Aurora PostgreSQL` | ACU-hours |
  | 6 | `System Operation` | `databaseEngine=Aurora PostgreSQL` | I/O requests |
  | 7 | `Database Storage` | `databaseEngine=Aurora PostgreSQL` | cluster storage |
  | 8 | `Database Instance` | `instanceType=db.r6g.large`, `databaseEngine=Aurora PostgreSQL` | instance-hours |

  The I/O-Optimized usage types share each request with the standard ones, so they add no call. **No call has run. STOP: awaiting JC's approval of this exact list.**
- **Reviewer:** deferred to after the continuation (T4 precedent): the selectors and fixtures change once the real responses are in, so one conformance review then covers the whole task.
- **Running totals:** tasks 14 done + T15 parked / 15; review rounds 32 / 38; LOC: see the commit entry below.
- **LOC after the T15 offline commit `36f1880`:** 11,077 / ≈ 12,000 (non-spec insertions since `625002e`, excluding `test/fixtures/**`). `npm test` 2683 / 2683 (Leader re-run).

### T15 continuation — Aurora pricing — **PASS** (attempt 1) (2026-12-02)

- **JC approval (verbatim, widget t440s3648):** "Apruebo las 8 llamadas de precios de Aurora con <profile>, solo lectura" · "Sí, corrige "(1 differences)" en T15". (Profile name redacted to `<profile>`.)

#### T15 continuation — AWS call log

The 8 calls ran exactly as listed in the T15 parked entry, once each, one per shell command, output redirected to a scratch file outside the repo. **Diff against the approved list: none** (same service code, filters, filter order, flags; no extra, changed or repeated call). All succeeded (exit 0, no `NextToken`), `FormatVersion` `aws_v1`, `publicationDate` `2026-12-02T14:22:57Z`, fetched 2026-12-02. Every call is `aws pricing get-products --service-code AmazonRDS --filters '[regionCode=us-east-1, productFamily, (instanceType), databaseEngine]' --format-version aws_v1 --output json --profile <profile> --region us-east-1`.

| # | productFamily · databaseEngine | SKUs | On-demand prices returned |
|---|---|---|---|
| 1 | ServerlessV2 · Aurora MySQL | 2 | `Aurora:ServerlessV2Usage` 0.12 /ACU-Hr; `Aurora:ServerlessV2IOOptimizedUsage` 0.16 |
| 2 | System Operation · Aurora MySQL | 2 | `Aurora:SnapshotExportToS3` 0.01 /GB; `Aurora:BacktrackUsage` 0.000000012 /CR-Hr — **no `Aurora:StorageIOUsage`** |
| 3 | Database Storage · Aurora MySQL | 1 | `Aurora:IO-OptimizedStorageUsage` 0.225 /GB-Mo — **no `Aurora:StorageUsage`** |
| 4 | Database Instance · db.r6g.large · Aurora MySQL | 3 | `InstanceUsage:db.r6g.large` 0.26 /Hrs; `InstanceUsageIOOptimized:db.r6g.large` 0.338; `UnusedBox:db.r6g.large` 0.26 (skipped) |
| 5 | ServerlessV2 · Aurora PostgreSQL | 2 | `Aurora:ServerlessV2Usage` 0.12 /ACU-Hr; `Aurora:ServerlessV2IOOptimizedUsage` 0.16 |
| 6 | System Operation · Aurora PostgreSQL | 3 | `Aurora:StorageIOUsage` 0.0000002 /IOs (0.20 per million); `Aurora:StorageIOUsage-LimitlessPreview` 0.00 (skipped); `Aurora:SnapshotExportToS3` 0.01 (dropped from the fixture) |
| 7 | Database Storage · Aurora PostgreSQL | 3 | `Aurora:StorageUsage` 0.10 /GB-Mo; `Aurora:IO-OptimizedStorageUsage` 0.225; `Aurora:IO-OptimizedStorageUsage-LimitlessPreview` 0.00 (skipped) |
| 8 | Database Instance · db.r6g.large · Aurora PostgreSQL | 3 | `InstanceUsage:db.r6g.large` 0.26 /Hrs; `InstanceUsageIOOptimized:db.r6g.large` 0.338; `UnusedBox:db.r6g.large` 0.26 (skipped) |

- **P-24 settled:** the offline selectors hold unchanged (anchored usage types skip `UnusedBox` and the $0.00 `-LimitlessPreview` SKUs). Gap: Aurora MySQL Standard storage and I/O requests have no SKU under `databaseEngine` `Aurora MySQL` → `not estimated (no price match)`, visible, never zero (`coverage.md` states it). Closing it would need a new call (e.g. another `databaseEngine` value); none was made — a JC decision, not part of this task.
- **Fixtures:** 5 synthetic `aurora-*.json` removed; 8 trimmed real responses `aurora-{pg,mysql}-{instance,storage,io,acu}.json` (OnDemand terms only; every returned SKU kept except pg-io `SnapshotExportToS3`), each with a `_provenance` naming its call, filters, fetch and publication date. Leak check: 0 pilot names, 0 12-digit numbers (the only long number is the 14-digit Price List `version`). NFR-5 holds: the data is public AWS list prices, as with T4's real fixtures (P-21).
- **Implementer** (`sonnet`): fake client answers per (productFamily, databaseEngine); expected values hand-computed from the raw prices; ambiguity test built in-test from a cloned real SKU; new tests for MySQL storage/I/O `no price match`, LimitlessPreview never priced, `UnusedBox` never selected; `rules.cjs` markers now `P-24 verified 2026-12-02 against the Price List`; `coverage.md` pending line removed, MySQL gap stated; `render.cjs` `diffText` → "1 difference" / "N differences" (T13 follow-up, JC-approved) with tests.
- **Evidence re-run (Leader, non-author): VERIFIED** — finops 383/383; fixtures byte-identical to the Leader's trimmed files.
- **Reviewer** (`opus`, checklist, whole T15 = `36f1880` + continuation): **PASS**. Fixtures verified SKU-by-SKU against raw responses; falsifiers in a scratch copy: storage selector un-anchored → 2 red; instance selector admitting `UnusedBox` → 4 red; I/O selector `StorageIOUsage.*` → 3 red; `diffText` always plural → 2 red; MySQL engine mapping dropped → 4 red; `coverage.md` row renamed → 1 red; removing only the leading `^` stays green (harmless on this data). `npm test` 2688/2688; leak grep 0.
  - ADVISORY (recorded only): (1) the Aurora MySQL Standard storage/I/O gap above; (2) traceability notes — addressed in this entry and `tasks.md`; (3) `cost-model.md` *Out of scope* does not repeat the MySQL gap (`coverage.md` has it).
- **Running totals:** tasks 15 / 15; review rounds 33 / 38; LOC: see the commit entry below.
- **LOC after the T15 continuation commit:** 11,167 / ≈ 12,000 (non-spec insertions since `625002e`, excluding `test/fixtures/**`). **Budget final:** tasks 15 / 15 · review rounds 33 / 38 · LOC 11,167 / ≈ 12,000 — no tripwire crossed. Next: the `/akili-archive` gate (JC).

## Aurora MySQL gap: exact call list for JC (2026-12-03): STOP, not run

- **JC (verbatim, widget t440s3653):** "Antes del archive, que Claude escriba las llamadas exactas para los precios que faltan de Aurora MySQL y me las traigas sin correrlas". No AWS call made; reasoning only from the 8 saved raw responses.
- **What the raw responses prove:** the PostgreSQL SKUs are identified by usage type alone: `Aurora:StorageUsage` (call 7: `productFamily` Database Storage, `volumeType` General Purpose-Aurora, 0.10 /GB-Mo) and `Aurora:StorageIOUsage` (call 6: `productFamily` System Operation, `group` Aurora I/O Operation, 0.0000002 /IOs). Every SKU in calls 2 and 3 carries `databaseEngine` `Aurora MySQL` (engineCode 16, operation `CreateDBInstance:0016`) and neither usage type is among them.
- **What they cannot prove (hypothesis):** that the Aurora MySQL SKUs exist under a different `databaseEngine` value (for example a shared value such as `Any`); the raw files carry no such value. Both calls therefore drop the `databaseEngine` filter and match on `usagetype`, so they return every engine's SKU for that usage type: the PostgreSQL SKU (known; serves as a control) plus any Aurora MySQL or shared SKU, whatever its engine value.
- **Two calls, not one:** the two usage types sit in different product families and TERM_MATCH filters are ANDed, so one call cannot return both. All `--service-code AmazonRDS --format-version aws_v1 --output json --profile <profile> --region us-east-1`:

  | # | Filters | Closes | Expected |
  |---|---|---|---|
  | A | `regionCode=us-east-1`, `productFamily=Database Storage`, `usagetype=Aurora:StorageUsage` | Aurora MySQL Standard cluster storage | the PG SKU (0.10) plus the MySQL/shared SKU, revealing its `databaseEngine` value |
  | B | `regionCode=us-east-1`, `productFamily=System Operation`, `usagetype=Aurora:StorageIOUsage` | Aurora MySQL Standard I/O requests | the PG SKU (0.0000002) plus the MySQL/shared SKU |

- **If a call returns only the PG SKU:** the hypothesis is refuted; the gap stays `not estimated (no price match)` and no further call is proposed without JC.
- **After the calls (separate decision):** a selector change in `rules.cjs` (which `databaseEngine` value the Aurora MySQL storage/I/O filter uses), a real fixture, tests and a Reviewer pass. That is new work: the budget (15 / 15 tasks, 33 / 38 rounds, 11,167 / ≈ 12,000 LOC) would need JC to add a task.

## Budget change: T16 (JC-approved, 2026-12-03)

- **JC (verbatim, widget t440s3658):** "Apruebo las llamadas A y B con <profile>, solo lectura, y agrega T16 (tope de 16 tareas) para usar los resultados antes del archive" (profile name redacted).
- **Limits:** tasks **16** (was 15); review rounds 38 and ≈ 12,000 LOC unchanged. Start: 15 tasks done, 33 rounds, 11,167 LOC.

### T16 — AWS call log (calls A and B)

Run exactly as listed in `call-list-mysql-gap.txt` (the entry above), once each, one per shell command, output redirected to a scratch file outside the repo. **Diff against the approved list: none.** Both succeeded, no `NextToken`, `publicationDate` `2026-12-02T14:22:57Z`, fetched 2026-12-03.

| # | Filters | SKUs returned |
|---|---|---|
| A | `regionCode=us-east-1`, `productFamily=Database Storage`, `usagetype=Aurora:StorageUsage` | (1) `databaseEngine` `Aurora PostgreSQL` (engineCode 21) 0.10 /GB-Mo, the control; (2) **`databaseEngine` `Any`** (engineCode 0, operation `CreateDBInstance`, `volumeType` General Purpose-Aurora) 0.10 /GB-Mo, "per GB-month of consumed storage (Aurora)" |
| B | `regionCode=us-east-1`, `productFamily=System Operation`, `usagetype=Aurora:StorageIOUsage` | (1) `Aurora PostgreSQL` 0.0000002 /IOs, the control; (2) **`databaseEngine` `Any`** (engineCode 0, operation `CreateDBInstance`, `group` Aurora I/O Operation) 0.0000002 /IOs, "$0.20 per 1 million I/O requests (Aurora)" |

- **Hypothesis holds:** the Aurora MySQL Standard storage and I/O prices are the shared `Any` SKUs (the only non-PostgreSQL SKU of each usage type in us-east-1). Reading `Any` as the Aurora MySQL price is an inference from these two responses (no engine-specific SKU exists, the description says "Aurora"); it is recorded in P-24.
- **Why the shipped request is safe:** the code will request `productFamily` + `databaseEngine=Any`, not A/B's `usagetype` filter. A/B list every `Aurora:StorageUsage` / `Aurora:StorageIOUsage` SKU in that family and Region, and exactly one has `Any`; so after the anchored usage-type selector, that request leaves exactly one SKU whatever else `Any` holds. No further call.

### T16 — Aurora MySQL Standard storage and I/O — **PASS** (attempt 1) (2026-12-03)

- **Implementer** (`sonnet`, `tdd`): fixtures `aurora-any-{storage,io}.json` (the `Any` SKU of calls A/B; OnDemand only; `_provenance` names the call). `rules.cjs`: `auroraStandardEngine` → `Any` for `aurora-mysql`; `rds.aurora-cluster:storage-gb-month` requests `Any` on Aurora Standard and `Aurora MySQL` on I/O-Optimized; `io-requests` requests `Any` for MySQL; PostgreSQL unchanged; price keys still carry the engine, so PostgreSQL and MySQL stay distinct. `coverage.md` Aurora rows say so. Tests: the two T15 `no price match` tests now expect 10 (100 GB-month × 0.10) and 1 (5,000,000 × 0.0000002); new mixed PostgreSQL + MySQL cluster test (1 and 2, two requests).
- **Red run:** before the selector change the three tests fail with `TypeError: Cannot read properties of undefined (reading 'ListCost')` (no MySQL Standard line); reproduced by the Reviewer's falsifier 1.
- **Falsifiers** (Implementer in place and restored; Reviewer in a scratch copy): MySQL Standard back to `Aurora MySQL` → 3 red (tests 17, 18, 19); I/O-Optimized MySQL to `Any` → 2 red (17, 22); PostgreSQL to `Any` → 3 red (18, 19, 22, caught by the filter assertions since both SKUs cost 0.10).
- **Evidence re-run (Leader, non-author): VERIFIED** — finops 384/384.
- **Reviewer** (`opus`, checklist): **PASS**. Fixtures deep-equal to A/B's `Any` SKUs; prices hand-traced; leak grep 0; `npm test` 2689/2689. ADVISORY: (1) the single-SKU proof covers us-east-1's unprefixed usage types only (added to P-24); (2) Regions other than us-east-1 unverified for `Any` (fails visibly; recorded in P-24); (3) P-24 fixture list missed `aurora-any-*` (fixed); (4) `Any` = Aurora MySQL is an inference (already recorded in P-24).
- **Aurora MySQL prices now (us-east-1):** Standard storage 0.10 /GB-Mo and I/O 0.20 per million (`Any` SKUs); I/O-Optimized storage 0.225 /GB-Mo; `db.r6g.large` 0.26 / 0.338 per hour; Serverless v2 0.12 / 0.16 per ACU-hour. No Aurora driver remains `no price match` in us-east-1.
- **Budget after T16:** tasks 16 / 16 · review rounds 34 / 38 · LOC 11,185 / ≈ 12,000 (non-spec insertions since `625002e`, excluding `test/fixtures/**`) — no tripwire crossed. Next: the `/akili-archive` gate (JC).
