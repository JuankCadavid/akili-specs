# Tasks: Pre-Deploy Security and Observability Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/pre-deploy-security-gate` |
| Budget (design §9) | 2 tasks · ~170 authored · ~80 prose · ~300 test lines · 3 review rounds |
| PR strategy | One PR into `dev`; opening it is the owner's action |
| `skip-eligible` tasks | none |
| Phase 3 gate | `auto-approved (pre-approved mode)`, 2026-12-26 |

Order: T1 → T2.

## 2. Tasks

### T1 — Define the gate and wire the six commands

- **Status:** [x] · **Size:** M · **Depends on:** none
- **Requirements:** FR-1 to FR-8 (every clause), NFR-1, NFR-2
- **Design:** §3 to §7
- **Scope:** the reference, the `SKILL.md` row, the six commands, `test/pre-deploy-gate.test.js`, the count in `test/install-cursor.test.js`, the table helper in `test/ai-agent-guardrails-evals.test.js`.
- **Tests:** `test/pre-deploy-gate.test.js`, written before the text.
- **Verification:** `node --test test/pre-deploy-gate.test.js test/install-cursor.test.js`; then the full suite in shards.
- **Falsifier:** make G2.2 `PENDING`-eligible; change "absent" to mean `no`; swap verdict rows 1 and 3; let the baseline count as evidence; drop the no-production-probe clause from `/akili-test`. Each turns a test red.
- **Red run:** `predicted — greenfield artifact (observed in T1)`; quote the observed red in `execution.md`.
- **Disqualifier:** a green text test does not prove an agent acts correctly. Walk four cases through the text: a new webhook API, an in-place change to a live public read-only API, a legacy spec with no row, a library.
- **Consumers:** the test files that read the six commands or `software-architect` (P-4, P-7); the full suite covers them.
- **Review:** `full` — a security contract that six commands share
- **Done criteria:** verification green, falsifiers observed red, the four cases give the expected gate result.
- **Skills:** `software-architect`, `cognitive-doc-design`

### T2 — Document the gate

- **Status:** [ ] · **Size:** S · **Depends on:** T1
- **Requirements:** FR-9, NFR-1
- **Design:** §4
- **Scope:** the documentation files in design §4, `CHANGELOG.md`, and their assertions in `test/pre-deploy-gate.test.js`.
- **Verification:** `node --test test/pre-deploy-gate.test.js test/docs-overview.test.js test/docs-overview-contract.test.js`; the full suite in shards; `npm run verify:cli`; `npm run pack:dry-run`; `git diff --check`.
- **Falsifier:** remove the `CHANGELOG.md` entry, or a doc's `Deployed Surface` paragraph: a test turns red.
- **Red run:** `predicted — greenfield artifact (observed in T2)`; quote it in `execution.md`.
- **Disqualifier:** a doc that names the row but states a rule the command does not have.
- **Consumers:** `test/docs-overview*.test.js`, and tests that read the edited pages.
- **Review:** `checklist` — descriptive text
- **Done criteria:** verification green; released `CHANGELOG.md` sections show no diff.
- **Skills:** `cognitive-doc-design`
