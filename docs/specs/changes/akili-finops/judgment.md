# Judgment Day — `changes/akili-finops` design

| Field | Value |
|---|---|
| Target | `design.md` + `requirements.md` + `proposal.md` at `f9f4fdd` (immutable) |
| Mode | judgment_day, round 1 (blind, parallel, read-only) |
| Judges | A and B, model `sonnet` (author ≠ auditor: design authored on `opus`) |
| Skills passed | `judgment-day` contract; repo `AGENTS.md`; Premise Ledger rules (`/akili-specify` Step 2.2) |
| AWS during review | Read-only, free calls only, client profile passed explicitly; no identifiers in this record |
| Status | **Round 1 ledger frozen — awaiting JC decision before any fix** |

## Severe (fix candidates)

| ID | Judges | Finding | Evidence | Proposed fix |
|---|---|---|---|---|
| S-1 | A-14 (warning) + B-2 (severe) | P-13 consumer sweep incomplete: literal 14/38 sites missed — `test/akili-panel-flow.test.js` (Skills 38 / core 12 literals), `test/akili-panel-cli-coverage.test.js:518,537,547,555`, `test/install-akili-panel.test.js:114,399`, `test/install-cursor.test.js:267` (`COMMAND_COUNT, 14`), `docs/cli.md:247` ("14 command skills"); `SKILL_FILE_EXPECTED` delta unstated | judges' greps; `docs-overview.test.js:290-312` regex matches `command skills` | P-13 re-run as a pattern sweep (`git grep -nE '\b(14\|38\|39\|60\|12)\b'` over `test/` + docs) with the full list; state `finops` binding `core` (core 12 → 13) and the file delta (+23 per §4); T9 owns the sweep |
| S-2 | A-2 (severe) + B-3 (warning) | FR-2 checks 2–3 (`aws --version`, `aws configure list-profiles`) are local commands outside the `aws.cjs` allowlist, which is the only child-process user → the "Missing AWS CLI" scenario cannot work as designed | design §7 `aws.cjs` row vs FR-2 table | Add a second, fixed-argv **local probe** class in `aws.cjs` (no network), tested |
| S-3 | A-1 (severe) + B-6 (warning) | `execFile('aws')` on Windows searches the cwd first; run from the target, a planted `aws.exe` executes target code (FR-6) | design §7, DD-16; libuv search order (judges' knowledge, not run on Windows) | Resolve `aws` to an absolute path from PATH (excluding cwd/relative entries), spawn with a neutral `cwd`; test seam via `AKILI_AWS_BIN` (A-15: never a `.cmd` stub) |
| S-4 | A-3 (severe) + B-7 (warning) | `estimate` always re-fetches and overwrites `prices.json` → FR-9 "Old prices" (>30 days) can never fire and FR-10 "Determinism over the same three input files" fails; no reuse when pricing is denied | design §5 `prices.json` "overwritten: yes"; no 30-day rule in design | `--prices cached\|refresh` (default: cached when present, refresh otherwise); age warning in `prices.cjs`; golden tests in cached mode |
| S-5 | B-1 (severe; single judge — **confirmed by architect re-run**) | DD-15 is false: `test/flow-figure.test.js:45-54` requires every `.claude/commands/akili-*.md` to be drawn as an SVG text element → a 15th command without a figure edit is CI red | re-run 2026-12-01: test body read at `f9f4fdd` | Reverse DD-15: T9 adds the `/akili-finops` node to `assets/akili-flow.svg`, regenerates `akili-flow-animated.svg` (`scripts/animate-flow.js`), updates `docs/flow.md` alt text = SVG `<desc>`; re-check figure contract tests |
| S-6 | A-4 (severe; single judge — **confirmed by architect re-run**) | Exactly-one rule mis-fires on duplicate SKUs: NAT Gateway hours return **10** SKUs with identical usage type `USE1-RegionalNatGateway-Hours` at 0.045; NAT is priced under `AmazonEC2` (`productFamily: NAT Gateway`), SQS under `AWSQueueService` — no ledger row holds per-type service codes/filters | re-run: `get-products --service-code AmazonEC2 --filters regionCode=us-east-1, productFamily="NAT Gateway"` → 26 SKUs, `USE1-RegionalNatGateway-Hours 0.045` ×10, plus `RegionalNatGateway-Hours`, `NatGateway-Hours` ×1 each | DD-7: dedupe by (usage type, unit, tiers) before the one-match rule (FR-9 already says "distinct priced SKU"); add a Premise Ledger row with the per-type service code + filters + usage-type selector table, settled at T4 with one fixture per type |

## Warnings found by both judges (info; recommended to fold into the same round)

| ID | Judges | Finding | Proposed fix |
|---|---|---|---|
| W-1 | A-8 + B-4 | Script does not itself refuse `pricing`/`cloudformation` without `--profile`; child inherits `AWS_PROFILE`, `AWS_ENDPOINT_URL*` etc. | `aws.cjs` refuses non-`sts` calls without an explicit profile; scrubbed env; decoy test |
| W-2 | A-9 + B-8 | Accounts table only in an overwritten README; DD-17 parses Markdown | `accounts.json`, merged by profile, never overwritten; README rendered from it |
| W-3 | A-5 + B-9 | Tier application scope and per-op attribution undefined; tiers arrive unsorted | Sum quantity per SKU across lines before tiering; sort by `beginRange`; per-op variable = scenario tiered total × op share (average) |
| W-4 | A-6 + B-9 | DD-10 deviates from FR-10's literal "fixed ÷ monthly volume" for >1 operation; zero volume undefined | Amend FR-10 to DD-10's formula (fixed ÷ all operations' volume) — needs JC approval; zero volume → `n/a` |
| W-5 | A-10 + B-10 | Parameter-file shape unspecified; pilot file is env-keyed (`dev/staging/production`), subnet list is a comma string | Accept flat, env-keyed and CFN `ParameterKey/ParameterValue` shapes; one count per env, comma-split; else `unresolved parameter` |
| W-6 | A-7 + B-11 | P-16 settles: on-demand Claude has `_Global` vs unsuffixed only; geo cross-region is billed at source-region rates → geo = in-region SKU; naming differs by family (`InputTokenCount_Global` vs `input_tokens_global_standard`); prefixes `jp.`, `au.`, `ca.`, `in.` unhandled; cache tokens unpriced | Two scopes (`global` \| `regional`); selector per naming family; unknown prefix → ask / `not estimated`; cache tokens out of Phase 1, stated; P-16 → verified, Low |
| W-7 | A-16 + B-14 + B-16 | BOM/CRLF break `JSON.parse`; >5 MB files silently skipped (FR-7 wants `not read`); walk order and `\` separators unpinned; `__proto__` keys, depth | Strip BOM, normalize CRLF, report too-large as `not read`, sorted walk, `/` paths, null-prototype maps, depth cap |
| W-8 | A-18 + B-13 | Budget low vs KZ (tests ≈3× code) and script scope | Re-baseline: scripts ≈1,500, tests ≈3,000–3,500, total ≈5,500; tasks 12 |
| W-9 | A-20 + B-15 | Redaction classes can false-positive (12-digit quantities, `db-cafe`) | Word boundaries + length ranges per class; never render scaled integers; false-positive fixtures |

## Single-judge findings (suspect; not auto-fixed)

| ID | Finding | Architect view |
|---|---|---|
| A-11 | No `cdk.json` detector for the "CDK app without synth" scenario; staleness source set undefined | Valid gap in FR-6 coverage — recommend fold-in |
| A-12 | BigInt division truncation; per-op values below 10⁻⁶ render as 0 | Valid — one rounding rule in `money.cjs`; `<0.000001` rendering |
| A-13 | `execFile` 1 MiB `maxBuffer`; `PriceList` elements are JSON strings | Valid — trivial clarification |
| A-15 | `.cmd` stubs cannot run under `execFile` without shell on current Node | Folded into S-3 |
| A-17 | `write.cjs` does not refuse symlinked output components | Valid safety gap — recommend fold-in |
| A-19 | No path for declared values/prices to enter except hand-editing JSON; tag values for FR-13 have no deterministic source | Hand-editing `assumptions.json` is the intended path (state it); tag derivation rule needed — recommend fold-in |
| A-21 | Non-`us-east-1` fixture | Accept as test detail |
| A-22 | `node --test` discovery broader than `.test.`; fixtures must be non-`.js` | Accept — one line in §4 |
| A-23 | `GetTemplate` in FR-14 IAM list but unused | Mark granted-but-unused in the reference |
| B-5 | User values (`--live`, profile, region) unvalidated in argv; a leading `--` becomes a CLI option | Valid safety gap — recommend fold-in |
| B-12 | Script stdout and AWS error text (AccessDenied embeds the principal ARN) not redacted | Valid safety gap — recommend fold-in |
| B-17 | Editing `.mcp.json.example` makes `doctor` show `DIFFERS` on existing installs | Accept — ledger row, warning only |
| B-18 | Drift entries lack `costClass` | Accept — add the field |

## Premise rows (both judges)

Confirmed by both: P-1…P-11, P-14, P-19. P-13 contradicted (S-1). P-15 confirmed for us-east-1 only. P-16 settled (W-6). P-17 settled by both: pilot YAML has one `|` block scalar, only `!Ref`/`!GetAtt`/`!Sub`, no anchors or `---`, no CRLF. P-12, P-18 not re-run. A-8 note: a name filter on the pilot stack matches two stacks — `--live` takes exact names.

## Counts

Severe: 6 (4 both-judge, 2 single-judge confirmed by architect re-run) · Both-judge warnings: 9 · Single-judge: 13 · Contradictions between judges: 0.

**Terminal state:** pending — no fix applied; `JUDGMENT:` line written after the round closes.
