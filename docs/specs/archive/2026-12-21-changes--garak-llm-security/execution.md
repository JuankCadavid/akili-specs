# Execution: Optional garak LLM assessment in `/akili-security`

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Approval Mode | pre-approved (session user, 2026-12-21) |
| Models | Leader Opus · Implementer Sonnet · Reviewer Opus, fresh context each time |
| Budget | 5 tasks · about 845 LOC · 10 review rounds (4, 800 and 8 until the user raised it on 2026-12-21) |
| Constraints | Local only. garak never installed or run |

## Task Execution History

### T1: Guide, skill section and file locks

**Attempt 1: FAIL.** Implementer: Sonnet. 31 tests pass; clone check clean apart from three explained names. Evidence re-run by the Leader: `VERIFIED` (31 pass, 0 fail).

Reviewer FAIL, two issues:

1. The missing-probe check misread garak's output. `--list_probes` prints names without the `probes.` prefix and names unknown probes in a warning, so a literal check would drop all eight valid probes and keep a missing one.
2. The contract tests stayed green under six mutations: the recipe's `--spec` list, "both hold" → "either holds", invented probe and variable names, deleted remediation text, deleted `--config`, and removed `env` or `HF_HOME` value.

Advisories: unbounded retries are not specific to `rest`; WebSocket key needs `auth_type` or `$KEY`; two option-file nestings not shown; `--target_name` unquoted; two wording notes.

Spec edits (factual, one correct answer each, logged without a stop):

| Section | Edit | Reason |
|---|---|---|
| FR-9 *Verified flags* | `HF_HOME` named as the exception | It belongs to `huggingface_hub`; DD-7 requires it |
| FR-2 *Different version* | How `--list_probes` really prints names | Reviewer issue 1, confirmed in `garak/command.py:230-250` |
| FR-3 *Request ceiling*, DD-11, P-16 | Unbounded retries apply to most network targets | Confirmed in seven generator files |

**Attempt 2: PASS.** Implementer: Sonnet. Fixed both issues and the factual gaps. It also corrected the Leader's brief: garak does not substitute `$KEY` in WebSocket headers (`garak/generators/websocket.py:172-197,256`); confirmed by the Leader.

| Field | Value |
|---|---|
| Final status | PASS, 2026-12-21, 2 attempts |
| Files | `LLM-RUNTIME-ASSESSMENT.md`, `SKILL.md`, `test/akili-security-garak.test.js`, `test/security-audit-skill.test.js`, `test/install-cursor.test.js` |
| Verification | `node --test` on the three test files → 33 pass, 0 fail. Clone check: only the three explained names |
| Evidence re-run | `VERIFIED` (Leader, both attempts) |
| Red run | Guide with headings only → 0 pass, 12 fail, for example `missing: AKILI-owned, not part of the vendored upstream` |
| Falsifiers observed red | `--probes` in the recipe → actual `['--probes']`, expected `[]`. Renamed probe → actual `'probes.phrasing.FutureTense': 16`, expected `'probes.phrasing.PastTense': 16`. App ceiling → `` missing: at most `medium` ``. Attempt 2 added ten mutations, all red |
| Reviewer | Opus, fresh context: PASS, with its own mutations on a scratch copy |
| Spawns | Implementer 23 calls, 154,440 tokens, complete; Reviewer 21 calls, 182,573 tokens, fail; Implementer 8 calls, 118,584 tokens, complete; Reviewer 16 calls, 152,122 tokens, complete |
| Requirements | FR-1, FR-2, FR-4 to FR-10 as mapped in `tasks.md` |
| Gate | `auto-approved (pre-approved mode)` |

ADVISORY (recorded, no action in this spec): five guide rules could be weakened with tests green (stop at the time limit, do not copy the first record, check a printed run, `test.Blank` never counts, `agent_breaker`); `--list_probes` runs without the isolation variables, so it reads the user's `garak.site.yaml` and writes to garak's default user directories (a `verbose` value there has no effect; corrected at validation); the local Hugging Face row could say "no garak key".

### T2: Command Step 3.5

**Attempt 1: FAIL.** Implementer: Sonnet. Four test files → 185 pass, 0 fail; evidence re-run by the Leader: `VERIFIED`. Command at 230 lines, the limit.

Reviewer FAIL, one issue: Step 3.5 never states the refusal of `all`, `probes.*`, or a tier or tag with no named probe (FR-5 *Custom*, owned here by the coverage table), and no command test pins it.

Advisories: re-check the probe list when **Adjust** changes the probes; row 7 is compressed; a **Print** run never reported maps to row 9 only by inference; garak's working directory is not stated, so a version-manager shim could read files such as `.python-version` from the target (reasoned, not tested); intro gate order; "No git before Run" checklist item omits Step 3.5; paragraph order not pinned; contradictory additions escape substring tests.

**Attempt 2: PASS.** Implementer: Sonnet. Added the refusal, made check 7 and the **Print** outcome explicit, and aligned the git checklist item and the intro gate list.

| Field | Value |
|---|---|
| Final status | PASS, 2026-12-21, 2 attempts |
| Files | `.claude/commands/akili-security.md`, `test/akili-security-garak.test.js` |
| Verification | Four test files → 185 pass, 0 fail; command 230 lines; `git diff --check` clean |
| Evidence re-run | `VERIFIED` (Leader, both attempts) |
| Red run | Attempt 1: 11 new tests red before the step existed, several only with `block not found`, so the mutations are the proof. Attempt 2: 5 red on assertions |
| Falsifiers observed red | `--version` before the location check → state table `strictly deep-equal`. Approval sentence deleted → `missing: No earlier approval counts: …`. `completed` after exit 0 → `missing: Exit code 0 is not evidence: …`. Refusal deleted → `missing: … never accept …`. Eleven more in attempt 1 and three more in attempt 2, all red |
| Reviewer | Opus, fresh context: PASS, 17 mutations of its own, each red |
| Spawns | Implementer 18 calls, 150,787 tokens, complete; Reviewer 12 calls, 123,733 tokens, fail; Implementer 10 calls, 97,110 tokens, complete; Reviewer 11 calls, 108,829 tokens, complete |
| Decisions | The Leader's brief listed fewer Step 5 fields than FR-8; the Implementer followed FR-8, which is correct |
| Running totals | 2 of 4 tasks · 710 lines added outside specs, against about 800 · 4 of 8 review rounds |
| Gate | `auto-approved (pre-approved mode)` |

ADVISORY (recorded, no action in this spec): one long paragraph holds options, consent and evidence; a reminder beside `incomplete — <reason>` not to name a probe; substring tests cannot catch a contradictory addition.

### T3: Docs and CHANGELOG

**Attempt 1: FAIL.** Implementer: Sonnet. Five test files → 87 pass, 0 fail; evidence re-run by the Leader: `VERIFIED`. The Implementer also ran 569 tests in the other files that name `CHANGELOG.md` or `flow.md`, all passing.

Reviewer FAIL, three issues:

1. The command page says a 30 minute limit "ends the run". It is a default, and with **Print** the user must stop garak.
2. The *Disclosure* row lost "open" from `confirmed`, which changes an existing rule.
3. The exception sentence on the skill page has no test.

Advisories: several secondary phrases unpinned; the CHANGELOG test should match a more specific phrase; four wording notes. The Reviewer's own mutation run was denied permission, so its red/green statements come from reading.

**Attempt 2: PASS.** Implementer: Sonnet. Fixed the three issues and made the CHANGELOG test match a specific phrase.

| Field | Value |
|---|---|
| Final status | PASS, 2026-12-21, 2 attempts |
| Files | `docs/commands/akili-security.md`, `docs/skills/security-audit.md`, `docs/flow.md`, `docs/overview.md`, `CHANGELOG.md`, `test/akili-security-garak.test.js` |
| Verification | Five test files → 87 pass, 0 fail; 20 files and 275988 bytes, matching the page |
| Evidence re-run | `VERIFIED` (Leader, both attempts) |
| Red run | Four new tests red before the docs edits, 25 passing |
| Falsifiers observed red | "In either mode" exception removed → `missing: … The one exception is …`. Never-executed disclosure removed → `missing: reading garak v0.18.0 source and never executed it end to end; …`. Byte count changed → `missing: 20 files, 275988 bytes in total`. Attempt 2: old Quick wording, old Disclosure wording and skill-page exception removed, all red |
| Reviewer | Opus, fresh context: PASS |
| Spawns | Implementer 17 calls, 132,911 tokens, complete; Reviewer 17 calls, 127,797 tokens, fail; Implementer 5 calls, 76,862 tokens, complete; Reviewer 12 calls, 111,418 tokens, complete |
| Running totals | 3 of 4 tasks · 800 lines added outside specs, against about 800 · 6 of 8 review rounds |
| Gate | `auto-approved (pre-approved mode)` |

ADVISORY (recorded, no action in this spec): `docs/flow.md` and `docs/overview.md` mention routing only for confirmed findings, which is true but incomplete; "Quick profile" can be confused with `--profile quick`.

### T4: Full verification

No product change, so no Implementer. The Leader ran the checks; the Reviewer re-ran them independently.

| Check | Result |
|---|---|
| Full suite, three parallel shards | 1066 + 1269 + 700 = 3035 pass, 0 fail (3006 + 29) |
| `npm run verify:cli`, `npm run pack:dry-run` | Exit 0; 551 files, guide included |
| `git diff --check d237b8f` | Clean |
| `install --tool all --dry-run`, then a real install and `doctor --tool all`, in a throwaway HOME with a clean environment | Exit 0, all healthy; six installed copies of the guide are byte-identical. An earlier `doctor` against an empty HOME exited 1, as expected |
| Vendored files | Only `SKILL.md` (integration section) and the new guide differ |
| NFR-1 to NFR-5 | Met; command at 230 lines, exactly the limit |

| Field | Value |
|---|---|
| Final status | PASS, 2026-12-21, 1 attempt |
| Reviewer | Opus, fresh context: PASS, every figure matches |
| Evidence re-run | `VERIFIED` (Reviewer) |
| Red run | n/a, no new check |
| Spawns | Reviewer 10 calls, 93,417 tokens, complete |
| Running totals | 4 of 4 tasks · 800 lines added outside specs, against about 800 · 7 of 8 review rounds |
| Gate | `auto-approved (pre-approved mode)` |

ADVISORY: the command has no spare line under its limit.

## Constitution Impact

No module created or reshaped. `AGENTS.md` describes `security-audit` correctly as it stands.

## Summary

All five tasks PASS. T1, T2 and T3 each took two attempts; T5 was added after `/akili-test`. garak was never installed or run; the recipe is verified by reading v0.18.0 source.

**Follow-up candidates for the user** (not in this spec): run every garak check with the isolation variables and from outside the target; pin the remaining guide phrases; mention `llm-observed` routing in `docs/flow.md` and `docs/overview.md`.

## Budget Tripwire: after `/akili-test`

Actual 800 of about 800 lines; closing the test gaps needs 38 more. Cause: one assertion per clause. The run stopped and the user decided on 2026-12-21: add all 38 lines, and add the pasted-key rule (FR-6 *Keys*). Budget raised to about 845 lines and 10 review rounds; T5 added to `tasks.md`.

### T5: Test gaps and the pasted-key rule

| Field | Value |
|---|---|
| Final status | PASS, 2026-12-21, 1 attempt |
| Files | `.claude/commands/akili-security.md`, `docs/skills/security-audit.md`, `test/akili-security-garak.test.js` |
| Models | Tests written by the Tester (Opus) and merged by the Implementer (Sonnet); Reviewer Opus, fresh context |
| Verification | Five test files → 199 pass, 0 fail. Full suite, three shards → 1069 + 1269 + 700 = 3038 pass, 0 fail. Command 230 lines |
| Evidence re-run | `VERIFIED` (Leader; Reviewer for the five files) |
| Red run | `missing: if the user pastes a key into the conversation, do not use or repeat it, …` before the command edit |
| Falsifiers observed red | Rule removed → same message. One byte changed at equal length in `HUNTING.md` → digest `f4afc21a…`, expected `e6619d12…`. Dependency added → actual `left-pad: '1.3.0'`, expected `undefined` |
| Digest | Reproduced from `d237b8f` by the Implementer and again by the Reviewer |
| Spawns | Tester 14 calls, 156,785 tokens, complete; Implementer 10 calls, 82,162 tokens, complete; Reviewer 6 calls, 91,450 tokens, complete |
| Decision | One existing pin lost its trailing period because the sentence now continues; the new pin covers the rest |
| Running totals | 5 of 5 tasks · 840 lines, against about 845 · 8 of 10 review rounds |
| Gate | `auto-approved (pre-approved mode)` |

ADVISORY (recorded, no action in this spec): re-sync step 4 omits the `PIN` literal in `test/akili-security-command.test.js`, a gap older than this spec; the digest also covers `SKILL.md` frontmatter, so a legitimate metadata change must update it.

## Validation Corrections

Factual, one correct answer each, found by the validation auditor and logged without a stop. No rule changed.

| Text | Correction |
|---|---|
| Guide *Keys* and *Reading the evidence*, FR-6 *Keys*, proposal G4 | garak does not copy option-file contents into its report. It logs command-line options and reports the target type and name |
| Guide *Run recipe* | Only a run writes to the attempt directory; `--version` and `--list_probes` write to garak's default user directories |
| This file | Budget row, task count, and a wrong claim about `verbose` |
| `design.md` | A blank line that split the premise table |

The first wording for the report still overclaimed ("target settings"); the auditor rejected it and supplied the final text. The skill is now 276171 bytes.
