# Archive Summary: Pre-Deploy Security and Observability Gate

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/pre-deploy-security-gate` |
| Branch | `feat/pre-deploy-security-gate` (local only: not pushed, no PR) |
| Base | `5ba88e3` |
| Approval Mode | `pre-approved (Juan Carlos, 2026-12-26)` |

## 2. Original Spec Path

`docs/specs/changes/pre-deploy-security-gate/`

## 3. Archive Date

2026-12-26

## 4. Final Status

**Delivered.** Two tasks. Validation: PASS with 1 WARN, 0 FAIL.

## 5. Requirements Delivered

| ID | Delivered |
|---|---|
| FR-1, FR-2 | `software-architect/references/pre-deploy-gate.md`: applicability, 15 controls, evidence rules, verdict, traffic |
| FR-3 | *Deployed Surface Mode* in `/akili-specify` |
| FR-4 | *Deploy target check* in `/akili-execute` |
| FR-5 | Pre-deploy gate suite and report section in `/akili-test` |
| FR-6 | Pre-deploy gate verdict in `/akili-validate` |
| FR-7 | Readiness check and open checks in `/akili-archive` |
| FR-8 | Step 6C, *Pre-Deploy Baseline*, in `/akili-constitution` |
| FR-9 | Command and skill pages, `docs/flow.md` §12, `docs/overview.md`, `CHANGELOG.md` |

## 6. Files Changed

Design §4.

## 7. Test Evidence

3487 of 3487 tests; the reference installs byte-identical on every target.

## 8. Validation Summary

PASS. W-1 (not yet run on a real deployed spec) is accepted.

## 9. Accepted Warnings Or Follow-Ups

- Use the gate on the next deployed spec and compare its evidence cost with its value.
- Push, PR into `dev` and release (minor) are the owner's actions.

## 10. Historical Notes

The blind design review changed the gate most: it moved the missing-row rule out of `/akili-validate` alone, limited `PENDING` to the target part of a built mechanism, and added cross-tenant, direct-origin and HTTPS checks.

## 11. Diagrams

None.
