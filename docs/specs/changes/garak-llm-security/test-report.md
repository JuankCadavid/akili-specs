# Test Report: Optional garak LLM assessment in `/akili-security`

> **Status: FAIL on test gaps only.** No product bug. The shipped text is right in all 76 functional clauses; three clauses and NFR-1 are not fully protected by a test. Closing the gaps adds 38 lines and crosses the 800-line budget, so the decision is the user's.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Date | 2026-12-21 |
| Code under test | `6c2083c` |
| Tester | One, Opus. The Implementer was Sonnet |
| Deliverable / AI Agent | software / no |

## 2. Summary

| Measure | Result |
|---|---|
| Full suite | 3035 pass, 0 fail |
| Functional clauses | 76: 73 pinned, 3 not or partly pinned |
| Non-functional | NFR-2 and NFR-5 pinned; NFR-1, NFR-3 and NFR-4 not |
| Mutations | 246: 215 caught, 31 survived. Many survivors are second copies of a rule pinned elsewhere |
| Product bugs | 0 |

The change is text, so there is one contract suite. Backend, frontend, integration and E2E suites do not apply.

## 3. Coverage & Traceability

Tests are in `test/akili-security-garak.test.js` unless noted.

| Requirement | Scenario | Evidence | Result |
|---|---|---|---|
| FR-1 | Surface present | State table; FR-1 | GAP: "reached only by a run that goes on to Step 4" |
| FR-1 | No surface; Audit incomplete | State table | PASS |
| FR-2 | All five | State table; gate; FR-2 | PASS |
| FR-3 | Gate fields; Consent; Time limit | Gate; consent; evidence | PASS |
| FR-4 | Both | Target; FR-4 | PASS |
| FR-5 | Quick; Local side effects | FR-5; exact command; flags | PASS |
| FR-5 | Custom | Target; FR-5 | GAP: naming probes that are uncapped or need an attacker model |
| FR-6 | Files; Keys | FR-6; gate; target; run-wide | PASS |
| FR-7 | All three | Evidence; FR-7 | PASS |
| FR-8 | Record; Severity ceilings; Index | Records; Steps 4 and 5; FR-8 | PASS |
| FR-9 | Verified flags | FR-9; names; flags; clone check in T1 | PASS |
| FR-10 | Audit rules | Run-wide; FR-10; `test/akili-security-command.test.js` | PASS |
| FR-10 | Vendored files | Total byte count only; `git diff` against `d237b8f` in T4 | GAP: a same-length edit would stay green |
| NFR-1 | | `git diff` in T4 | GAP: no standing test |
| NFR-2, NFR-5 | | Line-limit test; skill-page test | PASS |

## 4. Behavioural Reading

The Tester walked Step 3.5 through eleven cases. Consent, authorization, repository text claiming authorization, a binary inside the target, silent failure and the time limit all gave one clear outcome. Open points:

| Case | Point |
|---|---|
| Key pasted in chat | No text says what to do next. Sensible: do not use it, advise rotation, ask for the environment variable |
| **Print**, reported late | No text says whether a late report updates the index |
| `incomplete — <reason>` | The rule that a reason must not name a probe is in Step 4, not beside the state |

## 5. Remediation

| Option | Lines | Closes |
|---|---|---|
| Guide rules test | 17 | Cost, third-party traffic and secret rules in the guide; FR-5 *Custom* |
| Command and page test | 8 | FR-1 *Surface present*; page copies |
| Dependency and vendored digest test | 13 | FR-10 *Vendored files*; NFR-1. The re-sync procedure must then mention the digest |

The Tester ran all three on the real files (3 pass) and showed 22 of 22 gap mutations red.

## 6. Accepted Gaps

| Gap | Reason |
|---|---|
| The recipe has never run against a live garak | User decision not to install it; `requirements.md` §8 |
| An agent could ignore a gate | No text test can prove behaviour |
| NFR-3, NFR-4 | Checked by reading; no useful automated check |
| A contradictory sentence added later | Substring tests cannot see it |
