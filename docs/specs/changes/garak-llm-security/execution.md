# Execution: Optional garak LLM assessment in `/akili-security`

## Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Approval Mode | pre-approved (session user, 2026-12-21) |
| Models | Leader Opus · Implementer Sonnet · Reviewer Opus, fresh context each time |
| Budget | 4 tasks · about 800 LOC · 8 review rounds |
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

ADVISORY (recorded, no action in this spec): five guide rules could be weakened with tests green (stop at the time limit, do not copy the first record, check a printed run, `test.Blank` never counts, `agent_breaker`); `--list_probes` runs without the isolation variables, so a user's `garak.site.yaml` with `verbose` ≥ 1 would print a table and hide the names; the local Hugging Face row could say "no garak key".
