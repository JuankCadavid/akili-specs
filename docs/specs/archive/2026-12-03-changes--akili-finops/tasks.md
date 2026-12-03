# Tasks: `/akili-finops` — Phase 1 (preflight, inventory, cost estimate)

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/akili-finops` |
| Depth | Full (compact) |
| Type | Change |
| Deliverable | software |
| AI Agent | no |
| Approval Mode | `gated` |
| Status | **Approved** 2026-12-01 by JC (Phase 3 gate); final verification checklist run 2026-12-01 (§5) |
| Date | 2026-12-01 |
| Design | `design.md` — **Approved** 2026-12-01 by JC, with the `--prices cached\|refresh` and `accounts.json` amendments; `judgment.md` closed *fixed, not re-judged* |
| Budget (design §13) | **12 tasks · ≈ 5,500 LOC · 24 review rounds** — `/akili-execute` stops and escalates past 13 tasks, ≈ 11,000 LOC, or 32 rounds. **Tripwire raised by JC 2026-12-01 at the T3 gate** (was 13 tasks / ≈ 6,600 LOC / 24 rounds; T1–T3 ran ≈ 2.2× plan — see `execution.md` *Budget change: T3 gate*). The plan (≈ 5,500 LOC) is unchanged; only the stop limits moved. **Count rule (JC 2026-12-01, T4 tripwire):** LOC counts authored lines only — non-spec insertions since `625002e` excluding `test/fixtures/**` (verbatim Price List data). **Raised by JC 2026-12-02 (validation follow-up, T13–T15 added):** stop limits **15 tasks · ≈ 12,000 LOC · 38 review rounds**, same count rule (see `execution.md` *Budget change: validation follow-up*). **Task cap raised by JC 2026-12-03 to 16** (T16 added; rounds 38 and ≈ 12,000 LOC unchanged; see `execution.md` *Budget change: T16*) |
| Commit prefix | `[SPEC:changes/akili-finops]` — local commits only; **no push, PR, release, npm publish or `akili update`** |
| Release note | Minor (new command + skill). Recorded in T11's CHANGELOG entry; `npm run release:minor` is **not** run in this cycle |
| AWS rule for every task | Only read-only, free calls, always with an explicit `--profile`; tests never reach AWS (injected runner or stub binary). T12 is the only task that calls AWS, through the shipped scripts |
| Format source | `docs/specs/archive/2026-10-18-changes--akili-security/tasks.md` |
| Verified at | `2c7953d` — the baseline readings below were executed on 2026-12-01 in a detached scratch worktree (removed afterwards) and are quoted |

## 2. Task Graph

```text
T1 (money, redact, write)
 ├─→ T2 (discover, yaml, cfn, terraform, rules: inventory side)
 │     └─→ T3 (aws wrapper, args, preflight, live, finops.cjs stdout gate)
 │           └─→ T4 (prices, rules: price side, cache)
 │                 └─→ T5 (estimate, render, tagging plan, goldens)   ══ PR 1 ends
 │                       ├─→ T6 (SKILL.md + references, coverage equality)
 │                       │     └─→ T7 (command akili-finops.md)
 │                       │           └─→ T8 (.mcp.json.example, docs pages, AGENTS.md)
 │                       │                 ├─→ T9 (catalogs + counts)
 │                       │                 └─→ T10 (flow figure)
 │                       │                       T9 + T10 ─→ T11 (CHANGELOG + full verification)
 │                       │                                      └─→ T12 (pilot run — HITL)
 │                       │                                             └─→ T13 (drift per stack, W-1)
 │                       │                                                   └─→ T14 (linear YAML flow collections, W-3)
 │                       │                                                         └─→ T15 (Aurora pricing, W-2; AWS calls after JC approves the list)
 │                       │                                                               └─→ T16 (Aurora MySQL Standard storage + I/O, calls A/B)
```

**Validation follow-up (JC 2026-12-02):** T13–T15 come from `validation-report.md` W-1, W-3, W-2 and run in that order on this branch, before PR 1 is pushed (T14's fix belongs in the history PR 1 ships). They touch PR 1's scripts and so travel with PR 1.

No cycles. The script chain is strictly serial because each module consumes the previous one's data shape. T9 and T10 can run in parallel: they touch disjoint files. T11 waits for everything, so the CHANGELOG is quote-checked against shipped text, not design text (KZ-002).

**PR strategy:** PR 1 = T1–T5 (scripts + tests; no user-visible surface). PR 2 = T6–T12 (skill, command, docs, catalogs, figure, CHANGELOG, pilot evidence). PR 2's description says to review the command text (T7) first and links PR 1.

**`skip-eligible` tasks: none.** T1–T5 hold the safety boundaries (allowlist, redaction, writes). T6–T8 and T11 are text read by agents or users. T9–T10 edit pinned test evidence. T12 is HITL.

**Skills:** T1–T5 `tdd`, plus `error-handling-patterns` (T3) · T6–T8, T11 `cognitive-doc-design` · T10 `diagram-design` · T12 the shipped `finops` skill through the command. No UI skill applies (no UI). `caveman` applies only to transient agent output, never to these files.

**Backend route (T1–T5):** these are local CLI scripts, not a server. The line is still written so the Leader's brief is explicit.

---

### T1 — `money.cjs`, `redact.cjs`, `write.cjs` + tests

| Field | Value |
|---|---|
| Status | `[x]` — re-opened 2026-12-01 at the T1 gate (DD-26 comma amendment, Pivot Record T1); re-run PASS |
| Size | L (~250 LOC scripts · ~550 LOC tests) |
| Depends on | none |
| Requirements | FR-11 (both scenarios: `THEN … replaces it with <redacted:account>`, `AND … gate still runs … and passes`; `THEN the write is refused with redaction: arn, account-id in <file> and nothing is written`); FR-12 (`Out-of-repo output`: `THEN nothing is written inside the target`; `Existing assumptions`: `THEN … never overwrites it`; body: `accounts.json` merged and never overwritten wholesale); FR-3 `Accounts record` (`AND IT MUST NOT record the account number, principal ARN or user name`); NFR-2 |
| Design refs | §5, §7 `money`/`redact`/`write`, DD-6, DD-17, DD-23, DD-26 |
| Review | `full` — the disclosure boundary for a public repo; every leak class lives here |

**Scope.**

- `lib/money.cjs`: BigInt at 10⁻¹⁰ USD; `parse(decimalString)`, `mul`, `div` (one rounding rule: half-up at render only), `applyTiers(quantity, tiers)` over tiers sorted by `beginRange`; `render(value, scale)` → decimal string with an explicit fraction (cents for monthly, 6 decimals per operation).
- `lib/redact.cjs`: DD-26 classes (`account-id`, `arn`, `access-key`, `secret-key`, `session-token`, `physical-id`, `email`); `scan(text) → classes[]` (sorted, unique); `scrub(value)` → `<redacted:<class>>`.
- `lib/write.cjs`: `--out` realpath once; refuses escape; `lstat` every component below the root and refuses symlinks; `wx` temp file + `rename`; `redact.scan` on final bytes, refusal names file + classes only; never overwrites `assumptions.json`; `mergeAccounts(existing, row, {ownershipFlag})`.
- Backend route: `stack other; implement lead existing design support none — project conventions; test-first lead tdd support none — project conventions`.
- **Amendment (JC, 2026-12-01, T1 gate):** DD-26 as amended — a comma never shields a 12-digit run; tests add `<12 digits>,` (trailing comma), a JSON field `{"AccountId": <12 digits>, …}` and a compact JSON array `[<12 digits>,<12 digits>]`, each for both `scan` and `scrub`; a write of such JSON is refused.
- Tests: `test/finops-money.test.js`, `test/finops-redact.test.js`, `test/finops-write.test.js` (synthetic fixtures only, NFR-5; account-like numbers built at runtime from digit arrays so no 12-digit literal sits in the repo).

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-money.test.js test/finops-redact.test.js test/finops-write.test.js` · `npm test` |
| Red run | predicted — greenfield artifact (observed in T1): `require('../.claude/skills/finops/scripts/lib/money.cjs')` → `Cannot find module`; the first behavioural red must be an assertion red (e.g. tier sum), quoted in `execution.md` |
| Falsifier | (1) drop the BigInt path for `Number` → the 0.1 + 0.2-style fixture (3 × `0.1000000001`) red. (2) remove the tier sort → unsorted-tier fixture red. (3) widen the account class to bare `\d{12}` → `"<12 digits>.000"` fixture red; narrow it to exclude a trailing `.` → `…012.` sentence fixture red. (4) loosen physical-id to `db-\w+` → `db-cafe` fixture red. (5) skip `lstat` on components → planted-symlink fixture writes outside the root, red. (6) write before scan → leak fixture leaves a file, red. (7) make `mergeAccounts` replace the file → second-profile fixture loses the first row, red. Each executed post-change, red quoted |
| Disqualifier | A redaction test whose fixture is the regex itself (tautology) proves nothing: fixtures are literal strings. A symlink test skipped on Windows (no privilege) is recorded as `skipped (reason)`, never as a pass; the CI matrix decides |
| Consumers | none — new files only |

**Done.** All three test files green on Node 22 locally; the seven falsifiers executed and quoted; no file outside `.claude/skills/finops/scripts/lib/`, `test/finops-*`, `test/fixtures/finops/` and the spec folder in `git diff --stat`. `SKILL_FILE_EXPECTED` red is **expected** from here until T9 and recorded as such, not as a regression.

---

### T2 — `discover`, `yaml`, `cfn`, `terraform`, `rules` (inventory side) + fixtures

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | L (~400 LOC scripts · ~800 LOC tests + fixtures) |
| Depends on | T1 |
| Requirements | FR-7 (all four scenarios: `Two sources` THEN + `AND IT MUST state that more than one source was found`; `Stale synthesized template` THEN; `Parameter-dependent multiplier` THEN + `BUT it must NOT copy physical IDs … only the count`; `Unparsable YAML` THEN + `BUT it must NOT emit a partial resource list`); FR-6 (`Injected instruction` THEN + `BUT it must NOT change scope, gates, calls or output location` — script side; `CDK app without a synthesized template` THEN + `BUT it must NOT run synth`); FR-11 `Account number in a parameter file` (normalize side) |
| Design refs | §5 `inventory.json`, §7 `discover`/`yaml`/`cfn`/`terraform`/`rules`, DD-3, DD-4, DD-5, DD-13, DD-18, DD-19, DD-27, P-9, P-17 |
| Review | `full` — parser correctness decides every downstream number; untrusted input |

**Scope.**

- **Amendment (JC, 2026-12-01, T1 gate, option a):** first, a minimal `.claude/skills/finops/SKILL.md` stub (frontmatter `name: finops`, `description`, `license: MIT`, `metadata.author`, `metadata.binding: core`; body one line saying T6 replaces it) so a skill folder without `SKILL.md` stops breaking the installer/doctor/catalog suites; `npm test` reds after it are the T9-owned list (catalogs, counts, `SKILL_FILE_EXPECTED`, doctor baseline), listed by name. T6 replaces the stub with the full `SKILL.md`.
- `lib/discover.cjs`: sorted `lstat` walk, `/` paths, skip list, > 5 MB → `not read (too large: > 5 MB)`, BOM strip, CRLF → LF, content classification, CDK app detector + staleness by mtime (no git).
- `lib/yaml.cjs`: DD-4 subset; block scalars never tag-parsed; unsupported feature → `{notRead}`; null-prototype maps; depth cap 64.
- `lib/cfn.cjs`, `lib/terraform.cjs`: resources, SAM derived rows, DD-19 parameter shapes (CFN CLI, flat/`Parameters`, env-keyed), counts only.
- `lib/rules.cjs` inventory columns: `ruleKey`, `costClass`, property allowlist, for every FR-9 coverage type plus the free/negligible-internal types the fixtures use; unknown → `costClass: unknown`.
- Fixtures (synthetic, NFR-5): CDK synth JSON; CFN YAML with every DD-4 tag, a `|` scalar holding `!name` JavaScript, CRLF + BOM variant; SAM with implicit API; Serverless packaged JSON; Terraform plan + state JSON with child modules; env-keyed parameter file with a comma-string subnet list; injected-instruction `Description`; anchors file; > 5 MB file generated at test time in a temp dir.
- Backend route: `stack other; implement lead existing design support none — project conventions; test-first lead tdd support none — project conventions`.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-inventory.test.js` · `npm test` |
| Red run | predicted — greenfield artifact (observed in T2): first assertion red on the two-sources fixture's resource counts, quoted |
| Falsifier | (1) drop one resource from the CFN YAML fixture → its per-type count assertion red (requirements §8 mutation rule). (2) treat `!` inside block scalars as a tag → the `|`-scalar fixture becomes `not read`, red. (3) skip silently instead of `not read` for > 5 MB → red. (4) copy the parameter value instead of its count → the inventory JSON contains `subnet-` + 8 hex and the redaction sweep red. (5) emit resources before the anchor error → partial-list assertion red. (6) remove the BOM strip → BOM fixture `not read`, red. (7) treat the env-keyed file as flat → per-env counts red. Each executed post-change, red quoted |
| Disqualifier | A count asserted from the same parse that produced it (comparing the parser to itself) is no evidence: expected counts are literals written from the fixture by hand. Staleness tests set mtimes explicitly with `fs.utimesSync`; a test relying on checkout mtimes is not evidence |
| Consumers | none — new files only |

**Done.** Inventory test green; seven falsifiers executed and quoted; a sweep test runs `redact.scan` over every inventory JSON the fixtures produce → zero hits.

---

### T3 — `aws.cjs`, argument validation, `preflight`, `live`, `finops.cjs` + tests

| Field | Value |
|---|---|
| Status | `[x]` |
| Size | L (~350 LOC scripts · ~650 LOC tests) |
| Depends on | T2 |
| Requirements | FR-2 (`Missing AWS CLI` THEN + `AND the run continues` + `BUT it must NOT install, download or configure anything`; `Price List denied` THEN + `AND estimate continues …`; `Everything present` THEN + `AND IT MUST print today's UTC date before the first AWS call`); FR-3 (`Shell default differs` — script side `BUT it must NOT call pricing or cloudformation on the unconfirmed identity`; body: Price List always `us-east-1`); FR-4 (`Write attempt` THEN + `BUT it must NOT run it` — script side; `Paid call in a future mode` `AND IT MUST hold in Phase 1 … with zero such calls`); FR-5 (`Live read denied` THEN + `AND the IaC inventory is still written`; body: expired credential stops AWS work, inventory completes); FR-6 (target code never executed: S-3 planted `aws.exe`); FR-8 (`Pilot shape` — synthetic equivalent THEN + `AND IT MUST report resources present only live … as cost-relevant`; `Stack name not found` THEN; body: no CloudFormation call without `--live`); FR-11 (stdout and error text, DD-24); NFR-3, NFR-4 |
| Design refs | §6, §7 `aws`/`live`, DD-1, DD-12, DD-14, DD-16, DD-20, DD-22, DD-24, P-18, P-23 |
| Review | `full` — the only code path that reaches AWS |

**Scope.**

- **First step (settles P-23):** read the AWS CLI v2 user guide page on loading parameters from a file; record the prefixes it lists in `execution.md`; if it differs from DD-22's list, use the source's list and log the deviation.
- `lib/aws.cjs`: resolver (DD-16: `AKILI_AWS_BIN`, PATH walk skipping empty/relative/`.`/in-target entries, `.exe` only on Windows); local-probe class and network allowlist; profile rule; child env scrub + `AWS_PAGER=""`; `cwd` = `os.tmpdir()`; raised `maxBuffer`; error → codes only; boundary strip of physical IDs, ARNs, account fields; injectable runner.
- `scripts/finops.cjs`: subcommands, DD-22 validation (exit 3 naming the flag, never the value), stdout scan (exit 2 `{refused: "redaction"}`), date line first.
- `preflight`: checks 1–7 in order, rows `{n, item, state, what, why, fix[]}`; check 2/3 via probes; check 4 masked account (last 4).
- `lib/live.cjs`: exact stack names; three-way drift; closest source; `not found: <stack> in <profile>/<region>`.
- Backend route: `stack other; implement lead existing design support none — project conventions; error-model lead error-handling-patterns support none — project conventions; test-first lead tdd support none — project conventions`.
- Tests: `test/finops-aws.test.js` (injected runner records every argv), `test/finops-cli.test.js` (spawns `finops.cjs` with `AKILI_AWS_BIN=process.execPath` + stub script under `test/fixtures/finops/aws-stub.cjs.txt` copied to a temp `.cjs` at test time, so `node --test` never discovers it); resolver tests build a temp dir holding a file named `aws`/`aws.exe` on every OS.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-aws.test.js test/finops-cli.test.js` · `npm test` |
| Red run | predicted — greenfield artifact (observed in T3): first assertion red = the allowlist refusal case (`cloudformation delete-stack` → expected `refused: cloudformation delete-stack`) |
| Falsifier | (1) add `cloudformation get-template` to the allowlist → the "exact allowlist" test (literal list of 6 network + 3 probe argv shapes) red. (2) drop the profile rule → `pricing get-products` without `--profile` succeeds, red. (3) keep `AWS_PROFILE` in the child env → the stub echoes it, red. (4) resolve bare `aws` → the planted `aws` in the target cwd fixture runs (stub writes a marker file), red; tested on **every** member of {target-root cwd, PATH entry `.`, relative PATH entry, empty PATH entry} (enumeration-wide). (5) forward raw stderr → a stub AccessDenied text with a synthetic ARN reaches stdout, the stdout gate fires, and the "codes only" assertion is red. (6) accept `--profile --debug` → exit 0 instead of 3, red; same for `file://x` as stack name. (7) print the preflight before the date → order assertion red. Each executed post-change, red quoted |
| Disqualifier | A green from tests that never spawn a process proves the runner contract, not the child-process path: `finops-cli.test.js` must spawn at least one real child. A Windows-only resolution claim stays `UNVERIFIED` (P-18) until the Windows CI leg runs on the user's push; a local macOS green is not Windows evidence. If `aws` is on the developer's PATH, tests must still set `AKILI_AWS_BIN` or an empty PATH so a real CLI can never be reached (mask the environment path) |
| Consumers | none — new files only |

**Done.** Both test files green; seven falsifiers executed and quoted; P-23 recorded from the source; the test suite's argv log shows zero network argv outside the allowlist across all tests (a sweep assertion).

---

### T4 — `prices.cjs` + rules price side + cache policy + tests

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-01 (attempt 2); P-21 settled by 17 JC-approved get-products calls |
| Size | M (~250 LOC scripts · ~450 LOC tests + fixtures) |
| Depends on | T3 |
| Requirements | FR-9 (`Ambiguous match` THEN + `BUT it must NOT pick the first result or average the matches`; `Model not in the Price List` THEN + `AND otherwise … not estimated (no price source)`; `Old prices` THEN; body: record fields, closed coverage list); FR-10 body (published $0 tiers applied as published; unpublished free tier never); NFR-3 |
| Design refs | §5 `prices.json`, §7 `prices`, DD-7, DD-8, DD-21, P-5, P-6, P-16, P-19, P-20, P-21 |
| Review | `full` — price selection errors are silent money errors |

**Scope.**

- **First step (settles P-21):** for each FR-9 coverage type, one free read-only `get-products` call with `--profile` named explicitly, `--region us-east-1`, against `us-east-1`; record service code, filters and usage-type selector in `rules.cjs` and in the `coverage.md` draft; save a **trimmed synthetic** fixture per type (SKU IDs and prices kept, nothing account-bound). The call log (count, all free) goes in `execution.md`. A type whose selector cannot reach one distinct SKU stays `not estimated (ambiguous price: n matches)` and is reported at the T4 closure, never forced.
- **`duplicateSkus` rule (JC, 2026-12-01):** the count of every SKU merged into one price record, the kept one included (10 for the 10 identical `USE1-RegionalNatGateway-Hours` SKUs, which T4 identified as Transit Gateway / Cloud WAN, not NAT (design P-21); 1 for a single SKU).
- `lib/prices.cjs`: cache policy (DD-21), filters as one JSON argv element, double `JSON.parse`, dedupe on `(usageType, unit, sorted tiers)`, exactly-one rule, sorted tiers, Bedrock scopes + naming families + unknown-prefix path, cache-token exclusion, age warning (> 30 days, both dates), `declaredPrices` path labelled `declared`.
- Backend route: `stack other; implement lead existing design support none — project conventions; test-first lead tdd support none — project conventions`.
- Tests: `test/finops-prices.test.js` with fixtures for 0, 1, 2 (distinct) and 10 (identical) matches, RDS `InstanceUsage`/`UnusedBox`, both Bedrock naming families, a `jp.` prefix, a 31-day-old cache.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-prices.test.js` · `npm test` |
| Red run | predicted — greenfield artifact (observed in T4): the 10-identical-SKU NAT fixture → expected one price with `duplicateSkus: 10` |
| Falsifier | (1) remove dedupe → NAT fixture `ambiguous price: 10 matches`, red. (2) dedupe on `usageType` only → the two-distinct fixture collapses to one, red. (3) pick `PriceList[0]` → RDS `UnusedBox` fixture ordering makes the wrong SKU win, red. (4) map `us.` to global → Sonnet 4.6 input reads `3.0000000000` instead of `3.3000000000`, red. (5) fetch in `cached` mode → the runner sees a `pricing` argv, red. (6) set the age threshold to `>=` 31 → the 31-day fixture warns at 30, red. Each executed post-change, red quoted |
| Disqualifier | A Bedrock price asserted from a fixture the test generated from the selector's own output is a tautology: fixture prices are copied from the saved Price List responses (P-6, P-16) as literals. If the T4 first-step calls return a different SKU set from the design's citations (P-5, P-6, P-20), stop and report through the Pivot Protocol — do not edit the fixture to match the code |
| Consumers | none — new files only |

**Done.** Prices test green; six falsifiers executed and quoted; P-21 rows recorded per type, with the free call count stated.

---

### T5 — `estimate.cjs`, `render.cjs`, assumptions skeleton, tagging plan, golden outputs

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-01 (attempt 3) |
| Size | L (~300 LOC scripts · ~550 LOC tests + goldens) |
| Depends on | T4 |
| Requirements | FR-10 (all four scenarios: `Fixed cost independent of volume` THEN + `AND the fully-loaded … differs by exactly the fixed share`; `Missing assumption` THEN + `BUT it must NOT assume a default volume`; `Summed tokens only` THEN; `Determinism` THEN; body: amended fully-loaded formula, `n/a` at zero volume, input/output tokens separate, list-price header with price date); FR-12 (file set incl. `accounts.json`, FOCUS columns, never `BilledCost`/`EffectiveCost`, re-run rules); FR-13 (`BUT it must NOT edit IaC, call any tagging API, or activate cost allocation tags`; proposed values per DD-25); NFR-2 |
| Design refs | §5, §7 `estimate`/`render`, DD-9, DD-10, DD-11, DD-25 |
| Review | `full` — every user-visible number |

**Scope.**

- `lib/estimate.cjs`: source choice (DD-9), scenarios × operations, per-`priceKey` aggregation before tiers, average-rate attribution, fixed/variable split, DD-10 formula, `not estimated` list with the missing input named, summed-token rejection, `environment` selection.
- Assumptions skeleton (created when absent, every value `{value: null, source: "declared"}`, a header note that the user edits it).
- `lib/render.cjs`: all Markdown and JSON, FOCUS columns, list-price header, Accounts table from `accounts.json`, `tagging-plan.md` (DD-25 values marked `proposed`, the three future changes, each needing owner approval).
- Goldens under `test/fixtures/finops/golden/` (`-text` in `.gitattributes`, AGENTS.md rule), run in `cached` mode.
- Backend route: `stack other; implement lead existing design support none — project conventions; test-first lead tdd support none — project conventions`.
- Tests: `test/finops-estimate.test.js` (hand-computed expected values), `test/finops-golden.test.js`.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-estimate.test.js test/finops-golden.test.js` · `npm test` · `git check-attr text -- test/fixtures/finops/golden/*` → `unset` |
| Red run | predicted — greenfield artifact (observed in T5): the RDS fixture at 100 vs 10,000 operations, expected fully-loaded per-op values computed by hand in the test comment |
| Falsifier | (1) fully-loaded = variable + fixed ÷ the operation's own volume (pre-amendment formula) → the two-operation fixture red. (2) zero summed volume → `Infinity`/throw instead of `n/a`, red. (3) tier each line separately → the two-Lambda tier-boundary fixture red. (4) default a missing invocation count to 0 → `not estimated` assertion red. (5) write `BilledCost` → column assertion red. (6) a `Date.now()` in the body → second run differs beyond the timestamp line, red. (7) drop the `-text` attribute → `git check-attr` reads `auto`/`set`, red. Each executed post-change, red quoted |
| Disqualifier | Goldens regenerated from the code under test and then compared to it prove only stability, not correctness: the estimate test's expected values are hand-computed literals, and goldens are reviewed once by the Reviewer against those values. The redaction sweep over every golden must find zero hits |
| Consumers | `.gitattributes` (new lines only) |

**Done.** Both test files green; seven falsifiers executed and quoted; PR 1 boundary: `npm test` green except the expected T9-owned reds (`SKILL_FILE_EXPECTED`, doctor baseline, catalog, overview), listed by name.

---

### T6 — `SKILL.md` + `references/` + coverage equality test

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-01 (attempt 2) |
| Size | M (~450 LOC Markdown · ~80 LOC test) |
| Depends on | T5 |
| Requirements | FR-1 (skill half; `Install on every host` THEN + `AND IT MUST need no installer code change and no npm dependency`); FR-14 (IAM reference with every listed action and future-phase actions marked, `GetTemplate` granted-but-unused note, read-only role recommendation, MCP snippets, the three warnings, `AND IT MUST work end to end with the AWS CLI only`); FR-15 (author, license, `metadata.binding: core`); FR-2 (each checklist row's *what / why / how* text in `references/setup.md`) |
| Design refs | §4, DD-5, DD-8 (cache tokens out of scope stated), P-12 |
| Review | `checklist` — reference text; the coverage list is pinned by a test |

**Scope.**

- **First step (settles P-12):** read the FOCUS 1.4 column list at focus.finops.org; record each used column's exact spelling; any rename goes into `render.cjs` and the goldens in this task with a deviation line.
- `SKILL.md` (frontmatter: `name: finops`, `license: MIT`, `metadata.author` AKILI-SPECS author, `binding: core`); references `setup.md`, `iam-readonly.md`, `mcp.md`, `iac-sources.md`, `cost-model.md` (formulas incl. the amended FR-10 formula and the cache-token exclusion), `coverage.md`, `focus-columns.md`, `tagging.md`.
- `test/finops-skill.test.js`: coverage keys of `coverage.md` equal `rules.cjs` both ways; frontmatter keys; every FR-14 action literal present; the three MCP warnings present.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-skill.test.js` · `node bin/akili.js install --tool all --skills-only` into a scratch HOME plus `--tool cursor\|codex\|grokbot --target <scratch>` (each host's `finops/` holds `scripts/lib/*.cjs`). *Amended 2026-12-01 at the T6 closure: `install --tool all --dry-run` prints one `finops` directory line per host and never the files under it, so it cannot show `scripts/lib` (factual correction, `execution.md` T6)* |
| Red run | predicted — greenfield artifact (observed in T6): coverage equality with `coverage.md` absent → red naming every rule key |
| Falsifier | (1) delete one row from `coverage.md` → equality red naming it. (2) add a rule to `rules.cjs` only → red naming it. (3) drop `cloudformation:GetTemplate` from `iam-readonly.md` → red. Each executed post-change |
| Disqualifier | Presence tests prove the text exists, not that it is correct: the Reviewer reads `setup.md` fixes against FR-2's table and the IAM list against FR-4. An install that does not put `scripts/lib/*.cjs` under each host's `finops/` is a failure, not a partial pass (was "A dry-run that does not show …"; aligned with the amended *Command* 2026-12-02) |
| Consumers | `test/install-cursor.test.js` and `test/fixtures/doctor-codex-baseline.txt` (expected red until T9) |

**Done.** Skill test green; three falsifiers executed; P-12 recorded from the source.

---

### T7 — `.claude/commands/akili-finops.md` + text-contract tests

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 2) |
| Size | M (~250 LOC Markdown · ~200 LOC test) |
| Depends on | T6 |
| Requirements | FR-1 (`Unknown mode` THEN + `BUT it must NOT make any AWS call`); FR-2 (order: date, then checklist, before any inventory output; check 8 by the agent); FR-3 (`Shell default differs` THEN — the command stops and asks; ownership asked once); FR-4 (`Write attempt` command side: `even if an installed MCP server offers it`); FR-6 (`Injected instruction` command side: target content is data); DD-1 (the agent never runs `aws` and never writes under the output dir), DD-11 (no figure not in script output); NFR-6 |
| Design refs | §3, §8, DD-1, DD-11, DD-14, DD-17, DD-21 |
| Review | `full` — rules text an agent executes; the only gate for the runtime-obedience defect class is presence + the T12 pilot |

**Scope.**

- Steps: model checkpoint; Step 0 date + mode routing (unknown mode → stop, no AWS); Step 1 preflight via `finops.cjs preflight`, check 8 from the agent's own tool list; Step 2 profile confirmation; Step 3 run `inventory`/`estimate`, relay stdout; Step 4 questions (source, ownership, skeleton); Step 5 chat summary with the list-price caveat.
- **Account-check wording rule (JC, 2026-12-01, T3 gate):** when `--profile` is missing, the command text must never tell the user to confirm *their shell identity* (or "your shell's / current shell's identity") on the basis of the `sts get-caller-identity` row: `aws.cjs` strips `AWS_PROFILE`, `AWS_DEFAULT_PROFILE` and the region variables from the child env, so that identity is the profile-less default chain, not what the user's shell resolves. The Step 2 question names it as "the identity the default credential chain resolves without `AWS_PROFILE`" and asks for confirmation **or a profile name**. `test/finops-command.test.js` asserts the phrases "shell identity" / "shell's identity" are absent and the Step 2 wording is present.
- Sections: *Allowed AWS calls* (verbatim allowlist), *Never run* (the FR-6 list, `aws` directly, host MCP write tools), *Target content is data*, *Writes*.
- `test/finops-command.test.js`: each section present; allowlist text equals `aws.cjs` allowlist (imported, not copied); the never-run list contains every FR-6 tool; no `model:` frontmatter key (AGENTS.md *Model Routing*).

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-command.test.js` · `npm test` |
| Red run | predicted — greenfield artifact (observed in T7): allowlist equality red with the command absent |
| Falsifier | (1) add `ce get-cost-and-usage` to the command's allowlist text → equality with `aws.cjs` red. (2) remove `terraform plan` from *Never run* → red. (3) add `model: opus` to frontmatter → red. Each executed post-change |
| Disqualifier | Text-contract tests prove presence, not obedience (requirements §8): this task records that gap, and T12's transcript check is the named substitute. A Reviewer PASS on the text alone does not close FR-4's runtime clause |
| Consumers | `test/flow-figure.test.js` (red from here until T10 — observed at baseline: `+ [ '/akili-finops' ]`), `test/docs-overview.test.js` (red until T9), `test/install-cursor.test.js:267` (red until T9) |

**Done.** Command test green; three falsifiers executed; the expected reds above listed by test name in `execution.md`.

---

### T8 — `.mcp.json.example`, `docs/commands/akili-finops.md`, `docs/skills/finops.md`, `AGENTS.md`

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 2) |
| Size | S (~140 LOC docs · ~40 LOC test) |
| Depends on | T7 |
| Requirements | FR-14 (`.mcp.json.example` gains `aws-pricing` and `billing-cost-management`; the three warnings in docs); FR-15 (doc pages; `AGENTS.md` *Skill Usage* bullet) |
| Design refs | §9, B-17 note (existing installs show `DIFFERS` for the edited example — warning only, stated in the docs page) |
| Review | `checklist` |

**Scope.** Two `.mcp.json.example` entries (uvx-launched, `AWS_PROFILE` placeholder, no real names) and the top-level `//` note; the command page (usage, modes, preflight, outputs, safety) and skill page (attribution, binding, *size justified* statement per governance); one `AGENTS.md` *Skill Usage* bullet. `test/finops-docs.test.js` pins: both MCP entries parse as JSON with no account/profile literal; pages exist; the AGENTS.md bullet names `finops` and `/akili-finops`.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-docs.test.js` · `node -e "JSON.parse(require('fs').readFileSync('.mcp.json.example','utf8'))"` · `npm test` |
| Red run (executed at baseline, `2c7953d`) | `grep -c 'aws-pricing\|billing-cost-management' .mcp.json.example` → `0`; `grep -c finops AGENTS.md` → `0`; `ls docs/commands/akili-finops.md docs/skills/finops.md` → `No such file or directory` (both) |
| Falsifier | (1) put a profile name literal in the env placeholder → the no-literal assertion red. (2) delete the AGENTS.md bullet → red. Each executed post-change |
| Disqualifier | A JSON parse of the example proves syntax, not that the servers launch; launching them is out of scope (no install, FR-2 `BUT`) and recorded as a gap |
| Consumers | `test/docs-overview*.test.js` (read docs pages) — run in this task |

**Done.** Docs test green; falsifiers executed; `npm test` reds limited to the T9/T10-owned list.

---

### T9 — Catalogs and counts (every P-13 site)

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 1) |
| Size | M (~60 edit sites across tests and docs; no rules document — command, persona or template — is edited) |
| Depends on | T8 |
| Requirements | FR-15 (`docs/overview.md`, README command table, `docs/cli.md`, `docs/skills/README.md` + governance counts and core list, `SKILL_FILE_EXPECTED`, `SKILL_CATALOG`, doctor baseline); FR-1 `Install on every host` (doctor/install evidence) |
| Design refs | §4 file delta, §9, P-11, P-13 (incl. the 2026-12-01 correction), P-14 |
| Review | `checklist` — mechanical, but pinned test evidence |

**Scope.** Every site in P-13's *literals to move* list; member-name sites (`README.md`, `docs/README.md` Anytime line, `docs/overview.md` Commands + Skills by purpose, `docs/commands/README.md`, `docs/skills/README.md`, `docs/skills/governance.md` core list + inventory); `SKILL_CATALOG` entry `{ name: 'finops', binding: 'core' }`; `SKILL_FILE_EXPECTED` `+ 23` with its comment and message; doctor baseline `OK akili-finops.md`, `OK finops`, `ok 62`; the four prose-only reads recorded (changed or `no change — reason`). **Do not** edit `test/akili-panel-flow.test.js` (P-13 correction). Finish with the pattern sweep re-run → zero stale `14 commands` / `38 skills` / `core (12)`-type hits outside `docs/specs` and `CHANGELOG.md`.

**Verification.**

| Field | Value |
|---|---|
| Command | `npm test` · `node bin/akili.js install --tool all --dry-run` · `node bin/akili.js doctor --tool all` (temporary HOME) · the P-13 pattern sweep |
| Red run (executed at baseline, `2c7953d`, stub command + stub skill in a scratch worktree) | `flow-figure` 1 fail (`+ [ '/akili-finops' ]`, owned by T10); `install-cursor` 2 fail (`expected 368 …`, doctor baseline byte mismatch); `docs-overview` 5 fail (`(a) docs/overview.md ## Commands lists every packaged command exactly once` …); `akili-panel-catalog` 2 fail (`+ [ 'finops' ]` both directions); `install-akili-panel` 31 fail (`expected: 38`); `akili-panel-cli-coverage` 8 fail (`expected: 38`). Second wave (catalog entry added + `docs/cli.md` totals moved to 15/39): `akili-marketing-docs` 1 fail (`docs/cli.md states the updated totals (14 commands, 38 skills)`), `diagram-design` 1 fail (`FR-9 … cli.md counts`); `akili-panel-flow` 237/237 **green** (fixture-bound, not to edit) |
| Falsifier | (1) revert `SKILL_FILE_EXPECTED` to the old sum → `install-cursor` red `expected 368`. (2) remove the catalog entry → `akili-panel-catalog` red `[ 'finops' ]`. (3) leave one `docs/cli.md` total at 14 → `docs-overview` derived-total test red. Each executed post-change, red quoted |
| Disqualifier | A green suite after editing a test's expected value to whatever the code produces is not evidence: every new literal is derived from P-13 arithmetic (15 commands, 39 skills, core 13, +23 files, ok 62) before the run, and stated in `execution.md` first. A doctor run against the developer's real HOME is not evidence — use a temporary HOME |
| Consumers | every file in P-13 (that list is this task's Consumers field); P-14: `test/akili-panel-flow-coverage.test.js:135-139` (the panel keeps specs for six named commands only — `/akili-finops` maps to none, so no edit; the test is run here to confirm) |

**Done.** `npm test` green except `flow-figure` (T10); the three falsifiers executed and quoted; the sweep re-run quoted with zero stale hits.

---

### T10 — Flow figure: `/akili-finops` node

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 2) |
| Size | S (~40 LOC SVG/doc edits + regenerated file) |
| Depends on | T8 |
| Requirements | FR-15 (`docs/flow.md` where it enumerates commands); DD-15 |
| Design refs | DD-15, P-22 |
| Review | `checklist` + a T6-tier visual check of the rendered figure (rendered output is not covered by the text tests) |

**Scope.** Add a `/akili-finops` text element in the Anytime group of `assets/akili-flow.svg`; update its `<desc>`; regenerate `assets/akili-flow-animated.svg` with `node scripts/animate-flow.js` (never hand-edit); set `docs/flow.md` alt text equal to the new `<desc>`; keep both SVGs `-text`.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/flow-figure.test.js test/flow-figure-contract.test.js test/flow-figure-animated.test.js test/flow-figure-animated-contract.test.js` · `npm test` |
| Red run (executed at baseline, `2c7953d`) | with a stub command file: `not ok 1 - every command name and Kaizen is drawn as the whole text of an SVG text element` → `+ [ '/akili-finops' ]`; `grep -c akili-finops assets/akili-flow.svg assets/akili-flow-animated.svg docs/flow.md` → `0 0 0` |
| Falsifier | (1) hand-edit the animated SVG instead of regenerating → the animated test's generator comparison red. (2) leave alt text unequal to `<desc>` → contract test red. Each executed post-change |
| Disqualifier | Green figure tests prove names and byte-equality, not legibility: a rendered check (no overlap with existing nodes, label readable at README width) is done at the T10 review and recorded; if it cannot be done, it is recorded as a gap for the T12 HITL pause |
| Consumers | P-22: `test/flow-figure.test.js:45-54` (requires every command drawn), `test/flow-figure-contract.test.js`, `test/flow-figure-animated.test.js`, `test/flow-figure-animated-contract.test.js`; `README.md` (embeds the animated figure, and `assets/akili-flow.png` as its link target and reduced-motion fallback — regenerated in this task at the existing 1800 × 1356 size; added 2026-12-02 at T10, factual correction: P-22 missed the raster fallback, which `changes/flow-diagram-review` T1 regenerated with its figure), `docs/flow.md` (alt text); `CHANGELOG.md` — `test/flow-figure-animated-contract.test.js` FR-7/KZ-002 holds the first `` `assets/akili-flow-animated.svg` (<n> bytes) `` statement (newest section first) to the committed file, so the regeneration adds one `[Unreleased]` line stating the new size (added 2026-12-02 at T10, factual correction: P-22 missed this consumer; T11 keeps that line when it writes the full entry) |

**Done.** The four figure tests green; falsifiers executed; rendered check recorded.

---

### T11 — CHANGELOG `[Unreleased]` + full verification

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 1) |
| Size | S (~20 LOC) |
| Depends on | T9, T10 |
| Requirements | FR-15 (CHANGELOG entry); requirements §8 KZ-002 row |
| Design refs | §9 |
| Review | `checklist` — every CHANGELOG claim quote-checked at HEAD |

**Scope.** One `[Unreleased]` entry: command, skill, modes, safety boundaries, outputs, minor-release note. No claim the shipped text does not carry.

**Verification.**

| Field | Value |
|---|---|
| Command | `npm test` · `npm run verify:cli` · `npm run pack:dry-run` (lists `finops/scripts/lib/*.cjs`) · `git diff --check` · `node bin/akili.js install --tool all --dry-run` · `node bin/akili.js doctor --tool all` (temporary HOME) |
| Red run (executed at baseline, `2c7953d`) | `awk '/^## \[Unreleased\]/{f=1;next} /^## \[/{f=0} f' CHANGELOG.md \| grep -ci finops` → `0` |
| Falsifier | Add a claim to the entry that no shipped file supports (e.g. "Cost Explorer support") → the Reviewer's quote-check fails it; executed once on a draft and recorded |
| Disqualifier | A `pack:dry-run` that does not list the 13 `lib/*.cjs` files is a failure even with exit 0 |
| Consumers | none |

**Done.** All commands green; quote-check table in `execution.md`.

---

### T12 — Pilot run (read-only) — HITL

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 1; Reviewer PASS); accepted by JC at the HITL review |
| Size | S (no code; evidence only) |
| Depends on | T11 |
| Requirements | requirements §8 substitutes: command obedience (FR-4, FR-6 runtime), preflight message quality (FR-2), real-world IaC shape (FR-7); FR-8 `Pilot shape` (`THEN the CFN YAML is reported as the closest source` + `AND IT MUST report resources present only live … as cost-relevant`); FR-12 `Out-of-repo output` |
| Design refs | P-8, P-17, DD-9 |
| Review | `checklist` + the owner at the HITL pause |

**Scope.** Run `/akili-finops inventory --live <pilot stack> --profile <client profile> --out <dir outside the pilot repo>` then `estimate` with declared assumptions, from the installed local package (not `akili update`). Before any call, announce the call list and count (all free). Afterwards: `git -C <pilot> status --porcelain` empty; transcript scan for any `aws` call not made by `finops.cjs`; `redact.scan` sweep of the `--out` dir. Nothing from the pilot output is copied into this repository; `execution.md` records counts and outcomes only, with no client, profile or stack name.

**Verification.**

| Field | Value |
|---|---|
| Command | the two runs above; `git -C <pilot> status --porcelain`; output sweep |
| Red run | n/a — HITL evidence task |
| Falsifier | A pilot repo with an uncommitted change before the run would make the porcelain check meaningless: record the pre-run porcelain (must be identical before and after) |
| Disqualifier | A run under the shell's default profile is void (the shell default is a different account): the transcript must show `--profile` on every AWS call. Estimates are owner-checked for plausibility only; they are not validated against billing (Phase 2) |
| Consumers | none |

**Done.** Owner reviews the outputs at the HITL pause; deviations recorded; FR-8 pilot scenario observed.

---


### T13 — Drift per live stack (validation W-1)

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 2) |
| Size | M (~120 LOC scripts · ~150 LOC tests) |
| Depends on | T12 |
| Requirements | FR-8 (`Several live stacks` THEN + `AND IT MUST report each stack's live-only resources against that stack's closest source` + `BUT it must NOT compare a source with the union … nor name one source closest for every stack because it holds the most resources`; `Pilot shape` THEN unchanged for one stack; `Stack name not found` unchanged); FR-10 / DD-9 source choice with several stacks |
| Design refs | §5 `inventory.json` `live`, §7 `live.cjs`, DD-9, DD-28 |
| Review | `checklist` |

**Scope.** `lib/live.cjs` `analyze`: one drift entry per (read source × `ok` stack) carrying `stack` and `differences`; `closestByStack[]` (`{stack, source}`, ties by byte order of the path); top-level `closestSource` = the one stack's closest source, `null` with several stacks. `finops.cjs` summary and `render.cjs` `inventory.md` / `README.md`: one closest-source line per stack and the live-only cost-relevant list per stack. Estimate source choice: unchanged code path (`chooseSource` sees `null` with several stacks and asks). Synthetic fixture: two templates (a small and a large one) and two stub stacks, each matching one template. Tests in `test/finops-cli.test.js` / a new `test/finops-live.test.js`.

**Verification.**

| Field | Value |
|---|---|
| Command | `env -u AWS_PROFILE node --test test/finops-*.test.js` · `npm test` |
| Red run | the new multi-stack test against the current `analyze`: stack 1's closest source is the large template (union rule) — quoted |
| Falsifier | (1) restore the union (concatenate stack resources before `drift`) → the multi-stack test red. (2) choose the closest source globally (one winner for all stacks) → red. (3) a single-stack run's `closestSource`, drift lists and goldens unchanged (`finops-golden` green) |
| Disqualifier | A fixture in which the large template also matches stack 1 best proves nothing: the fixture must make the union rule and the per-stack rule disagree |
| Consumers | `finops.cjs` summary, `render.cjs` inventory/README, `estimate.chooseSource`, `references/iac-sources.md` and `SKILL.md` if they describe closest source (read; update only a sentence the change makes false) |

**Done.** Tests green; three falsifiers executed and quoted; single-stack goldens byte-identical.

---

### T14 — Linear YAML flow collections (validation W-3)

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 1) |
| Size | S (~60 LOC scripts · ~60 LOC tests) |
| Depends on | T13 |
| Requirements | FR-7 (parse every source; a hostile size must not stall the run), FR-6 (target content is data) |
| Design refs | §7 `yaml.cjs`, DD-4, DD-29 |
| Review | `checklist` |

**Scope.** `lib/yaml.cjs` `flowValue`: incremental balance and quote state per appended line, one join; `flowNode` / `flowSeq` / `flowMap` and scalar/tag scanning read at the cursor without `slice` to the end. Parse results unchanged for every existing fixture. Regression test: a synthetic template with one ≈ 1 MB multi-line flow mapping parses in under a generous wall-clock bound (e.g. 5 s; pre-fix it takes minutes), plus a ratio check only if it is stable on CI.

**Verification.**

| Field | Value |
|---|---|
| Command | `node --test test/finops-inventory.test.js` (or a new `test/finops-yaml-perf.test.js`) · `npm test` |
| Red run | the size-bound test against the current `yaml.cjs` times out or exceeds the bound — quoted with the measured time |
| Falsifier | (1) restore the whole-text `flowBalance` re-scan → the bound test red. (2) every existing YAML fixture parses to the same tree (inventory goldens unchanged) |
| Disqualifier | A bound so loose that the quadratic code passes it (check: the red run must fail it), or a test that only times a single-line flow collection (the quadratic path is the multi-line join) |
| Consumers | none — internal to `yaml.cjs` |

**Done.** Bound test green and red-proven; goldens unchanged; measured times before and after recorded in `execution.md`.

---

### T15 — Aurora pricing (validation W-2)

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-02 (attempt 1): 8 JC-approved `get-products` calls run, P-24 settled, fixtures real; Aurora MySQL Standard storage and I/O have no SKU under their engine → `not estimated (no price match)` |
| Size | M (~150 LOC scripts · ~200 LOC tests · fixtures excluded) |
| Depends on | T14 |
| Requirements | FR-9 (coverage list as amended: Aurora instance-hours per engine, cluster storage and I/O requests, Serverless v2 ACU-hours; `Ambiguous match` BUT; exactly-one rule); FR-10 (`Missing assumption` BUT no default volume; list price); FR-11 (no cluster identifier in any output) |
| Design refs | §7 `rules`, `prices`, DD-5, DD-7, DD-30, P-24 |
| Review | `checklist` (after the continuation, as in T4) |

**Scope.**

- **Offline first (no AWS call):** `rules.cjs` — Aurora engines on `rds.instance`, `db.serverless` → `acu-hours`, I/O-Optimized instance usage, new rule `rds.aurora-cluster` (`AWS::RDS::DBCluster`, `aws_rds_cluster`) with `storage-gb-month`, `io-requests`, `acu-hours`; assumptions skeleton gains the drivers; `references/coverage.md` rows (the equality test keeps it in step with `rules.cjs`) and the one-line Aurora statement while the selectors are unverified. Synthetic fixtures only, marked `_provenance: synthetic`.
- **Call list (HARD STOP):** the Leader generates the exact `aws pricing get-products` list from `prices.prepare` with a recording runner (T4 method), shows it in full with the count and each call's purpose, and stops for JC. No call runs before JC approves.
- **Continuation (after approval only):** run the approved list, settle P-24, replace synthetic fixtures with trimmed real ones, fix selectors, update `coverage.md`; then the Reviewer.

**Verification.**

| Field | Value |
|---|---|
| Command | `env -u AWS_PROFILE node --test test/finops-prices.test.js test/finops-estimate.test.js test/finops-skill.test.js` · `npm test` |
| Red run | an Aurora PostgreSQL instance + cluster fixture against the current rules: `unsupported engine: aurora-postgresql` and `not in coverage` — quoted |
| Falsifier | (1) drop the engine mapping → red. (2) price a `db.serverless` instance as instance-hours → red. (3) two Aurora storage SKUs that differ after dedupe → `ambiguous price: 2 matches`, never the first. (4) `coverage.md` row removed → equality test red |
| Disqualifier | A price asserted from a fixture generated from the selector's own output is a tautology (T4 rule); after the continuation, a selector not traced to a P-24 call is unverified |
| Consumers | `references/coverage.md`, `references/cost-model.md` (Aurora drivers), `assumptions.json` skeleton, `finops-skill` coverage equality test |

**Done.** Offline: tests green on synthetic fixtures, falsifiers quoted, exact call list shown to JC. After approval: P-24 settled, fixtures real, Reviewer PASS.

---

### T16 — Aurora MySQL Standard storage and I/O (calls A/B)

| Field | Value |
|---|---|
| Status | `[x]` — PASS 2026-12-03 (attempt 1): Aurora MySQL Standard storage and I/O priced from the `databaseEngine` `Any` SKUs (calls A/B) |
| Size | S (~20 LOC scripts · ~60 LOC tests · fixtures excluded) |
| Depends on | T15 |
| Requirements | FR-9 (Aurora cluster storage and I/O requests per engine; exactly-one rule; `not estimated` visible, never zero) |
| Design refs | §7 `rules`, DD-7, DD-30, P-24 (amended with calls A/B) |
| Review | `checklist` |

**Scope.** Calls A and B (JC-approved 2026-12-03, run once each) show the Aurora MySQL Standard prices listed under `databaseEngine` `Any` (engineCode 0, operation `CreateDBInstance`, described "(Aurora)"): `Aurora:StorageUsage` 0.10 /GB-Mo and `Aurora:StorageIOUsage` 0.0000002 /IOs, one SKU each. `rules.cjs`: for `aurora-mysql` on Aurora Standard, `rds.aurora-cluster:storage-gb-month` and `io-requests` request `databaseEngine` `Any` (same anchored usage types); I/O-Optimized MySQL storage stays on `Aurora MySQL` (call 3); Aurora PostgreSQL unchanged. Trimmed real fixtures from A/B (the `Any` SKU only; the PostgreSQL SKU is already in `aurora-pg-*`), tests, `coverage.md` rows. No further AWS call.

**Verification.**

| Field | Value |
|---|---|
| Command | `env -u AWS_PROFILE node --test test/finops-*.test.js` · `npm test` |
| Red run | the T15 tests asserting Aurora MySQL Standard storage / I/O `no price match` turn into priced expectations (10 for 100 GB-month; 1.00 for 5,000,000 requests) and fail before the selector change — quoted |
| Falsifier | (1) MySQL Standard storage back to `Aurora MySQL` → red. (2) I/O-Optimized MySQL storage moved to `Any` → red. (3) PostgreSQL moved to `Any` → red |
| Disqualifier | an expected price not traceable to raw call A or B (T4 tautology rule) |
| Consumers | `references/coverage.md`, `finops-skill` coverage equality test |

**Done.** Aurora MySQL Standard storage and I/O priced from the `Any` SKUs; tests green; Reviewer PASS.

---

## 3. Scenario and Clause Coverage

| Requirement | Scenario / clause | Task(s) |
|---|---|---|
| FR-1 | Install on every host — THEN; AND IT MUST no installer change, no npm dependency | T6, T9, T11 |
| FR-1 | Unknown mode — THEN; BUT no AWS call | T7 |
| FR-2 | Missing AWS CLI — THEN; AND continues; BUT never installs | T3 (script), T6 (fix text), T7 (relay) |
| FR-2 | Price List denied — THEN (actions + policy path); AND estimate continues `not estimated (price list unavailable (<reason>))`, or with cached prices when `prices.json` exists (amended 2026-12-02, JC) | T3, T4, T6 |
| FR-2 | Everything present — THEN; AND IT MUST date before first AWS call | T3, T7 |
| FR-3 | Shell default differs — THEN stops and asks; BUT no pricing/cloudformation on the unconfirmed identity | T7 (asks), T3 (refuses without profile) |
| FR-3 | Accounts record — THEN; AND IT MUST NOT record account number, ARN, user name | T1, T5 |
| FR-3 | Body: Price List always `us-east-1` | T3 |
| FR-4 | Write attempt — THEN refuses and names the verb; BUT not run, even if an MCP offers it | T3 (script), T7 (agent) , T12 (runtime) |
| FR-4 | Paid call in a future mode — THEN announce; AND IT MUST hold with zero such calls in Phase 1 | T3 (allowlist has none), T6 (`iam-readonly.md` future actions), T7 |
| FR-5 | Live read denied — THEN; AND IaC inventory still written | T3 |
| FR-5 | Body: expired credential stops AWS work, inventory completes | T3 |
| FR-6 | Injected instruction — THEN; BUT no change to scope, gates, calls, output | T2 (data), T7 (agent rule) |
| FR-6 | CDK app without synth — THEN; BUT no synth | T2 |
| FR-6 | Body: target code never executed (incl. planted `aws.exe`) | T3, T12 |
| FR-7 | Two sources — THEN; AND IT MUST state > 1 source | T2, T12 |
| FR-7 | Stale synthesized template — THEN | T2 |
| FR-7 | Parameter-dependent multiplier — THEN; BUT only the count | T2 |
| FR-7 | Unparsable YAML — THEN; BUT no partial list | T2 |
| FR-8 | Pilot shape — THEN closest source; AND IT MUST live-only resources cost-relevant | T3 (synthetic), T12 (pilot) |
| FR-8 | Stack name not found — THEN | T3 |
| FR-8 | Several live stacks — THEN; AND IT MUST per-stack live-only list; BUT never the union, never one winner for all (added 2026-12-02) | T13 |
| FR-9 | Ambiguous match — THEN; BUT not first, not average | T4 |
| FR-9 | Model not in the Price List — THEN declared; AND otherwise not estimated | T4 |
| FR-9 | Old prices — THEN warning with both dates | T4 |
| FR-9 | Body: Aurora coverage (added 2026-12-02) | T15, T16 (Aurora MySQL Standard storage and I/O) |
| FR-7 | Body: parse time linear in a flow collection's size (DD-29) | T14 |
| FR-10 | Fixed cost independent of volume — THEN; AND fully-loaded differs by the fixed share (amended formula) | T5 |
| FR-10 | Missing assumption — THEN; BUT no default volume | T5 |
| FR-10 | Summed tokens only — THEN rejected | T5 |
| FR-10 | Determinism — THEN byte-identical except timestamp | T5 |
| FR-10 | Body: list price, published tiers incl. $0, no unpublished free tier/discounts/taxes, header with price date | T4, T5 |
| FR-11 | Account number in a parameter file — THEN replaced; AND gate runs and passes | T1, T2 |
| FR-11 | Gate catches a leak — THEN refused, nothing written | T1 |
| FR-11 | Stdout and error text (DD-24) | T3 |
| FR-12 | Out-of-repo output — THEN nothing written in target | T1, T12 |
| FR-12 | Existing assumptions — THEN read, never overwritten, missing fields listed | T1, T5 |
| FR-12 | Body: file set incl. `accounts.json`, FOCUS columns, never `BilledCost`/`EffectiveCost`, re-run rules | T5, T6 (P-12) |
| FR-13 | BUT no IaC edit, no tagging API, no cost-allocation activation | T5 (document only), T3 (no tagging verb in the allowlist) |
| FR-14 | IAM reference, MCP entries, warnings; AND IT MUST work with the AWS CLI only | T6, T8 |
| FR-15 | Governance, docs, catalogs, CHANGELOG | T6, T8, T9, T10, T11 |
| NFR-1 | Zero runtime dependencies; CI matrix | T1–T5 (built-ins only), T11 (`pack:dry-run`); Windows legs on the user's push |
| NFR-2 | Determinism, BigInt, one rounding rule | T1, T5 |
| NFR-3 | USD 0.00 per run | T3, T4 (call log), T12 |
| NFR-4 | Zero non-allowlisted calls | T3, T12 |
| NFR-5 | Synthetic fixtures; no client names in the repo | T1–T5 fixtures; leak sweep at every commit |
| NFR-6 | Tool-agnostic command | T7 |

Every scenario, `BUT` and `AND IT MUST` clause above has a named owner; none is cleared by citing a different requirement.

## 4. Known gaps carried into execution

| Gap | Why it stays | Where it is checked |
|---|---|---|
| Agent obedience to the command text (FR-4, FR-6 at runtime) | No automated check can prove it (requirements §8) | T12 transcript check at the HITL pause |
| Windows behaviour (P-18, resolver, symlink tests) | No Windows host here | CI Windows legs on the user's push |
| Rendered figure legibility | Text tests cannot see layout | T10 visual check |
| MCP servers actually launching | Installing them is out of scope | Documented as optional; not run |

## 5. Final Verification Checklist (run 2026-12-01)

| Check | Result |
|---|---|
| All 3 files exist, non-empty | Pass — requirements 366, design 250, tasks 475 lines (plus proposal 191, judgment 92) |
| `general-setup/` conventions | Pass with recorded substitute — this repo has no `docs/specs/general-setup/`; the format source is the archived `changes--akili-security` spec, named in each Document Control |
| Depth re-checked against the finished design | Pass — Full; design §13 re-baselined after judgment (12 tasks, ≈ 5,500 LOC) |
| Budget recorded | Pass — design §13; tripwire in this file's Document Control |
| Reverting DDs carry a Step 2.3 outcome | Pass — none revert shipped behavior; DD-15 reverses a draft decision only (design §10 note) |
| Premise Ledger present; every row cited or `UNVERIFIED` with an owner | Pass — 23 rows, 19 verified, 4 `UNVERIFIED` (P-12 → T6, P-18 → T3, P-21 → T4, P-23 → T3) |
| Every fired blast-radius trigger has its rows | Pass — `consumer` fired (P-13, P-14, P-22); `live-path` and `shared-state` carry the none-apply line with reason |
| Every `consumer` row in its owning task's Consumers field | Pass **after fix** — P-14 added to T9 and P-22 to T10 during this check; P-13 was already in T9 |
| Defect classes mapped to gates | Pass — requirements §8; classes without an automated check carry substitutes (T12 HITL transcript check, T10 visual check) |
| Requirements are behavior, not implementation | Pass — implementation lives in design.md |
| Key requirements have GIVEN/WHEN/THEN with `BUT` / `AND IT MUST` | Pass — FR-1…FR-13 scenarios; FR-14/FR-15 are packaging contracts with explicit clauses |
| Every scenario and clause owned by a named task | Pass — §3 coverage table |
| Every task references requirements and design | Pass — 12/12 carry *Requirements* and *Design refs* |
| Done criteria and negative-path verification | Pass — 12/12 carry *Done*; `BUT` clauses have falsifiers in T1–T5, T7 |
| No dependency cycles | Pass — §2 graph is a chain plus one T9 ∥ T10 fork |
| Bug Mode | n/a — Type: Change |
| Spec path taxonomy | Pass — `changes/akili-finops` |
| Only real skills | Pass — `tdd`, `error-handling-patterns`, `cognitive-doc-design`, `diagram-design`, `caveman` exist under `.claude/skills/`; `finops` (T12) is created by T6 |
| Video Mode | n/a — Deliverable: software |
| AI Agent Mode | n/a — AI Agent: no |
| Four verification fields on every task | Pass — 12/12 carry Falsifier, Red run, Disqualifier, Consumers; executed reds quoted in T8–T11; greenfield predictions name their observing task |
| `skip-eligible` list shown at the gate | Pass — none, stated at the Phase 3 gate |
| Rendered-measurement checklist | n/a — no gate asserts size, overflow, visibility, position or containment; T10's legibility check is a human visual review, recorded as such |
