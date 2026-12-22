# Test Report: Optional garak LLM assessment in `/akili-security`

> **Status: PASS.** No product bug. The first pass at `6c2083c` found test gaps in three clauses and NFR-1. The user approved closing them on 2026-12-21; T5 did, and also added the missing pasted-key rule. Full suite: 3038 pass, 0 fail.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/garak-llm-security` |
| Date | 2026-12-21 |
| Code under test | `6c2083c`, then T5 |
| Tester | One, Opus. The Implementer was Sonnet |
| Deliverable / AI Agent | software / no |

## 2. Summary

| Measure | Result |
|---|---|
| Full suite | 3038 pass, 0 fail (3035 at the first pass) |
| Functional clauses | First pass: 73 of 76 pinned. After T5: 77 of 77, with the pasted-key clause |
| Non-functional | NFR-1, NFR-2 and NFR-5 pinned; NFR-3 and NFR-4 checked by reading |
| Mutations, first pass | 246: 215 caught, 31 survived. Many survivors were second copies of a rule pinned elsewhere. The new tests turn 22 of 22 gap mutations red |
| Product bugs | 0 |

The change is text, so there is one contract suite. Backend, frontend, integration and E2E suites do not apply.

## 3. Coverage & Traceability

Tests are in `test/akili-security-garak.test.js` unless noted.

| Requirement | Scenario | Evidence | Result |
|---|---|---|---|
| FR-1 | Surface present | State table; FR-1; command and page (T5) | PASS |
| FR-1 | No surface; Audit incomplete | State table | PASS |
| FR-2 | All five | State table; gate; FR-2 | PASS |
| FR-3 | Gate fields; Consent; Time limit | Gate; consent; evidence | PASS |
| FR-4 | Both | Target; FR-4 | PASS |
| FR-5 | Quick; Local side effects | FR-5; exact command; flags | PASS |
| FR-5 | Custom | Target; FR-5; guide rules (T5) | PASS |
| FR-6 | Files; Keys | FR-6; gate; target; run-wide | PASS |
| FR-7 | All three | Evidence; FR-7 | PASS |
| FR-8 | Record; Severity ceilings; Index | Records; Steps 4 and 5; FR-8 | PASS |
| FR-9 | Verified flags | FR-9; names; flags; clone check in T1 | PASS |
| FR-10 | Audit rules | Run-wide; FR-10; `test/akili-security-command.test.js` | PASS |
| FR-10 | Vendored files | Digest of the upstream text (T5) | PASS |
| NFR-1 | | Dependency and install-hook test (T5) | PASS |
| NFR-2, NFR-5 | | Line-limit test; skill-page test | PASS |

## 4. Behavioural Reading

The Tester walked Step 3.5 through eleven cases. Consent, authorization, repository text claiming authorization, a binary inside the target, silent failure and the time limit all gave one clear outcome. Open points:

| Case | Point |
|---|---|
| Key pasted in chat | Closed in T5 |
| **Print**, reported late | No text says whether a late report updates the index |
| `incomplete — <reason>` | The rule that a reason must not name a probe is in Step 4, not beside the state |

## 5. Remediation

Done in T5: three tests (38 lines) and the pasted-key rule with its pin. The other two points in section 4 are open follow-ups.

## 6. Accepted Gaps

| Gap | Reason |
|---|---|
| The recipe has never run against a live garak | User decision not to install it; `requirements.md` §8 |
| An agent could ignore a gate | No text test can prove behaviour |
| NFR-3, NFR-4 | Checked by reading; no useful automated check |
| A contradictory sentence added later | Substring tests cannot see it |
