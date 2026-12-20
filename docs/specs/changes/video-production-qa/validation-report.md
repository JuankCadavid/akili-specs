# Validation Report — changes/video-production-qa

**Verdict: PASS — archive-ready (after remediation, 2026-12-20).** The first pass found one FAIL, on NFR-1 (own words), at five short lines, plus three WARN items (§11). Juan Carlos chose "Fix all". The fixes were applied, and the independent auditor re-checked them against the Spanish source: NFR-1 is closed, and the FR-11 wording and the spec figures are corrected. `npm test` passes 2892/2892. Only advisories remain (§7).

## 1. Document Control

| Field | Value |
|---|---|
| Spec | `changes/video-production-qa` |
| Date | 2026-12-20 |
| Base / HEAD | `a1cddc3` / `694ec5f` (branch `JuankCadavid/video-production-qa`, local only) |
| Deliverable / AI Agent | software / no. There is no final look, delivery render or eval gate |
| Auditor | an independent read-only auditor on Opus (T3). The Implementers ran on Sonnet, so author ≠ auditor. The Leader ran Phases 1–3 inline |
| Approval Mode | pre-approved (Juan Carlos, 2026-12-20) |

## 2. Summary

| Check | Result |
|---|---|
| Task completion | PASS: 11/11 `[x]`, each with a PASS entry in `execution.md` |
| File existence | PASS |
| Build integrity | PASS |
| Requirement coverage | PASS. First pass: FAIL (NFR-1) and WARN (FR-11), both remediated and re-checked |
| Design conformance | PASS. The three execute-time amendments are present in the shipped text |
| Figure check | PASS. Three report figures were corrected, and the sizes were re-synced after remediation |
| Test evidence | PASS: 92/92 in the suite, 2892/2892 in the full run |

## 3. Task Completion

PASS. T1–T11 are `[x]`, and each has a `### Tn — … · PASS` entry with its attempts, verification, falsifier and spawns. No HALT, Pivot or FATAL_FAIL occurred. One budget tripwire fired after T4, and Juan Carlos re-baselined the LOC budget to ≈ 1,000 (actual 992).

## 4. File Existence

PASS. `git diff --name-status a1cddc3..HEAD` matches the design:

- Added (5): `references/qa-gate.md`, `delivery-profiles.md`, `review-checklist.md`, `session-memory.md`, `reference-teardown.md`.
- Modified (13):
  - skill: `SKILL.md`, `acceptance-criteria.md`, `render-evidence.md`;
  - commands: `.claude/commands/akili-{propose,resume}.md`, `docs/commands/akili-{propose,resume}.md`;
  - docs: `docs/skills/video-production.md`, `docs/skills/README.md`, `docs/overview.md`, `CHANGELOG.md`;
  - tests: `test/video-production.test.js`, `test/install-cursor.test.js`.
- Deleted: none.

The skill is 8 files and 37,176 B, against caps of 8 files and 40,000 B.

## 5. Build Integrity

The Leader ran all four commands in a quiet tree.

| Command | Result |
|---|---|
| `npm test` | 2892 tests, 2892 pass, 0 fail |
| `npm run verify:cli` | `15 commands \| 40 skills \| 1 plugin \| 8 resources` |
| `npm run pack:dry-run` | 527 files, 3.8 MB; all 5 new references are listed (T11) |
| `git diff --check` | clean |

## 6. Requirement Coverage

Coverage closes at clause level: 53 Coverage rows (46 owned by T2, 6 by T1, 1 by T11), every one owned by a task.

| ID | Verdict | Evidence (shipped file:line) |
|---|---|---|
| FR-1 | PASS | SKILL.md:20, :32, :33 (local route, 0.10.52 marked, no `-g`) |
| FR-2 | PASS | SKILL.md:35 (`Location` line), :110 (both figures, marked) |
| FR-3 | PASS | SKILL.md:111; render-evidence.md:17 |
| FR-4 | PASS | SKILL.md:96, :97 (consent line, 5 phrases), :99 |
| FR-5 | PASS | qa-gate.md:3, :8, :9, :18–24, :30–32 |
| FR-6 | PASS | qa-gate.md:7, :18–22 |
| FR-7 | PASS | review-checklist.md:3, :5, :7, CS1, PR2, PR4 |
| FR-8 | PASS | delivery-profiles.md:3, :20, :24, :28; acceptance-criteria.md:3 |
| FR-9 | PASS | session-memory.md:7–21; akili-resume.md:50 |
| FR-10 | PASS on intent | reference-teardown.md; akili-propose.md:270. The order problem is under NFR-1 |
| FR-11 | PASS (remediated) | acceptance-criteria.md:35 says `check` "fail[s] on a contrast error". FR-11 (requirements.md:301) says `check` can exit ok while contrast fails, and the gate records both. The contrast half reads the opposite way. Design §7.2 carries the same wording |
| FR-12 | PASS | SKILL.md:7, :136 |
| FR-13 | PASS | SKILL.md:16 is the only line naming the excluded engines; no hits in docs or CHANGELOG |
| FR-14 | PASS | pointers and mirrors; the KZ-002 claim check holds for every CHANGELOG, catalog and doc-page claim |
| NFR-1 | PASS (remediated; re-checked against the source) | §11 items 1–6 |
| NFR-2 | PASS | brand grep finds nothing |
| NFR-3 | PASS | DD-4 test plus the Tester's NFR-3 test |
| NFR-4 | PASS | 8 files, 37,176 B |
| NFR-5 | PASS | `execution.md` shows only `node`/`npm` test, verify and pack commands. No install, no hyperframes or ffmpeg run, and no lockfile or `node_modules` in the diff |
| NFR-6, NFR-7, NFR-8 | PASS | pointers key on `Deliverable: video`; no `.claude/skills` path in the commands; spec-path self-check |
| NFR-9 | PASS | §5 |
| NFR-10 | PASS | the added lines contain no Spanish words or characters |

These are the four test-report gaps, settled here:

| Gap | Verdict |
|---|---|
| FR-14 summary surfaces | PASS |
| NFR-1 own words | PASS (after remediation) |
| NFR-5 | PASS |
| NFR-10 | PASS |

## 7. Linting & Code Quality (4R advisory)

These are advisory only and drive no verdict. None of them becomes a task in this spec.

- `inspired-by` says "practices published by", which echoes the source's "prácticas publicadas por".
- The first-render marker sits after the 283 MB clause.
- The Traceability row only implies DD-5's rule that a `package.json` pin never replaces the command.
- qa-gate.md says "the T6 reviewer"; "tier-T6" would avoid reading it as a task ID.
- qa-gate.md: the row 11 *With QA skill* cell restates a gotcha without the marker.
- review-checklist.md: the Use line says "every check reads the render", but the CS and PR checks read documents.
- The docs "Report" row presents "warnings never fail the gate" as gate-wide; in qa-gate.md:18 it applies to rows 1–3.
- The "Loaded by" columns in the catalog rows leave out `/akili-propose` and `/akili-resume`.
- The CHANGELOG bullet leaves out the wider consent list, the local CLI route, version traceability and acceptance rows 11–12.
- design §7.5 says the resume pointer reports "beside", while the shipped text says "first". The shipped wording matches FR-9 and session-memory Rule 3.
- design §12 per-file byte figures and the tasks.md ~830 LOC line are not synced with the re-baseline.
- The FR-1 `-g` regex weakness is now covered by the Tester's hardened test.

## 8. Design Conformance

PASS. DD-1 to DD-18 conform, with one exception: design §7.2 itself carries the FR-11 contrast inversion (WARN, §11 item 7). The execute-time amendments are all present in the shipped text:

| Amendment | Shipped evidence |
|---|---|
| §7.1 package-lock under version control | SKILL.md:33 |
| §7.4 checklist and teardown order, byte figures | 4,664 B and 1,534 B, matching `wc` |
| §12 LOC re-baseline | ≈ 1,000 budgeted; 992 actual |

Proposal alignment:

- HyperFrames is the only engine; Remotion, OpenMontage and lemo-opuscar appear only as excluded.
- No brand data, no installs, and each command gets exactly one pointer.

**Figure check:**

- These agree across the documents and the shipped files: 25 checklist items, 8 files, 37,176 B, 52 new tests, 92 / 2892 tests, 11 tasks, 53 clauses, and LOC 992.
- **WARN**, three of this spec's own figures are wrong:
  - test-report.md says "52 clause tests plus 6 guards". It is 46 clause tests plus 6 guards, 52 in total.
  - test-report.md says "85 tests written during /akili-execute". 33 of them already existed, and 52 are new.
  - execution.md says "20 Reviewer verdicts". The task entries add up to 19; one extra round was counted in T8's running total.

## 9. Test Evidence Summary

PASS. The suite runs 92/92: the 85 tests that existed at the end of execute (33 existing + 52 new) and 7 hardened Tester tests. Each hardened test is red on a mutated copy. The full run is 2892/2892, and no product bugs were found. See `test-report.md`.

## 10. Agent Guide / Constitution Impact

PASS. No task created or reshaped a module, so `execution.md` carries no `## Constitution Impact` block. The skill is an existing module that grew 5 reference files, and its catalog entries were updated in T11.

## 11. Remediation

| # | Level | Fix |
|---|---|---|
| 1 | FAIL (NFR-1) | reference-teardown.md:29 *Craft notes*: break the source's rhythm → packaging → sound order, e.g. "Music, effects and their density · cover and caption treatment · rhythm and holds" |
| 2 | FAIL (NFR-1) | reference-teardown.md:32 *To make ours*: put the open questions first, then what we would need |
| 3 | FAIL (NFR-1) | review-checklist.md TL4: reorder the holds to "after a group arrives together, after a key reveal, on the closing logo", with values "0.5 s, ≥ 1 s, ≥ 1 s" |
| 4 | FAIL (NFR-1) | review-checklist.md TL3: rewrite from the criterion, e.g. "Every shot earns its place by adding a fact; a signature animation appears once" |
| 5 | FAIL (NFR-1) | review-checklist.md WV1: rewrite, e.g. "Sync is judged only after the render's own encoder delay is measured and the whole track is shifted by it", keeping the 1.28-frame figure and its marker |
| 6 | WARN (NFR-1) | qa-gate.md Measurements rows follow the source §3.1 table order. Order them by acceptance row (rows 1–3, 11, 12, then liveness and the contact sheet) and sync the design §7.4 list |
| 7 | WARN (FR-11) | acceptance-criteria.md:35 and design §7.2: "`check` can exit 0 with a safe-zone warning, and can also exit 0 while it reports a contrast error (`UNVERIFIED — confirm at source before relying on it`): record both, never the exit status alone". This keeps the strings the FR-11 test pins |
| 8 | WARN (figures) | test-report.md: "46 clause tests plus 6 guards (52 new)" and "85 at the end of execute (33 existing + 52 new)". execution.md: 20 → 19 review rounds in the Summary and in the running totals from T8 on |

After items 1–7, re-run `node --test test/video-production.test.js` and `npm test`. An independent Reviewer then re-reads the changed lines against the source.

## 12. Archive Readiness Recommendation

**Ready.** All remediation items 1–8 are applied and were re-checked by the independent auditor (see the *Remediation record* below). Next command: `/akili-archive changes/video-production-qa`.

### Remediation record (2026-12-20)

| # | Result |
|---|---|
| 1–2 | reference-teardown.md *Craft notes* (now sound, packaging, rhythm) and *To make ours* (questions first): PASS against the guide's §4.3 |
| 3–5 | review-checklist.md TL4 reordered, TL3 and WV1 rewritten from the criterion: PASS against the proposal's §3.2, with no new adjacency |
| 6 | qa-gate.md Measurements now ordered by acceptance row (1–3, 11, 12, liveness, contact sheet): PASS. Optional: put liveness first |
| 7 | acceptance-criteria.md:35 and design §7.2 now say `check` can also exit 0 on a contrast error: PASS (FR-11) |
| 8 | test-report counts corrected; execution.md correction appended (19 review rounds); sizes re-synced to 37,176 B and the §7.4 byte column: PASS |

Verification after remediation: `node --test test/video-production.test.js` 92/92; `npm test` 2892/2892; `git diff --check` clean; skill 8 files, 37,176 B / 40,000.
