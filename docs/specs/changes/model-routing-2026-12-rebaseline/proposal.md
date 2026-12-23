# Proposal: Model Routing Rebaseline, December 2026

**Answer first:** update all five host columns of the packaged registry to the models served on 2026-12-23, and first fix the bug that makes `akili routing` refuse an untouched fence whenever the package text changes. Without that fix, every existing project on every host would exit 1 on its next run. Antigravity moves to Gemini Neon and Helium, the Cursor column to Grok Build's models, Codex to GPT-6.x, and OpenCode Go to its current catalog. Claude Code aliases do not change.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/model-routing-2026-12-rebaseline` |
| Type | Change (carries one confirmed bug as task 1, with a regression test) |
| Deliverable | software |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Approval Mode | `pre-approved (JC, 2026-12-23)`. Mandate: "Routine methodology gates: proceed and record the decision in the spec; stop only for an important or risky decision only the owner can make." |
| Requirement source | JC's brief, 2026-12-23. Source questions skipped: supplied by the brief (pre-approved mode) |
| Base | `origin/dev` @ `6fa086b` |
| Absorbs | `changes/antigravity-gemini-4-routing` @ `5060f38` (local-only branch, read as input, not modified) |
| Depends on | none |
| Parallel-safe | no. It edits `bin/routing.js`, the registry and the section template |
| Out of bounds | push, PR, merge, tag, release, publish, `akili update`, AWS |

## 2. Intent

A project that runs `akili routing` today should get models its hosts serve today, and an existing project should keep working after the upgrade and adopt them with one `--models` command, without `--force` for its fence. Existing wrapper files still need `--force`, as today.

## 3. Problem / Current Behavior

| # | Today | Evidence |
|---|---|---|
| 1 | Antigravity routes to `gemini-4-argon-high` and `gemini-3.8-flash-*`. The live roster has neither | `.claude/templates/model-registry.json`; `agy models`, agy 1.6.3, 2026-12-23T23:38Z |
| 2 | Three OpenCode Go ids (`deepseek-v4-flash`, `deepseek-v4-flash-vision-exp`, `mimo-v2.5`) are not in the catalog, and the quota is now a dollar allowance per model | <https://opencode.ai/inference/go/v1/models>, `opencode models opencode-go`, <https://opencode.ai/docs/go>, 2026-12-23 |
| 3 | Codex routes to GPT-5.6. Codex removed GPT-5.6 Sol and Terra from the picker "for most users" on 2026-12-02 and switches threads automatically from 2026-12-23 | <https://learn.chatgpt.com/docs/models>, read 2026-12-23 |
| 4 | Every Cursor id is `null` / `<CONFIRM SLUG>`. The pinned docs URLs redirect to `docs.grok.com/build/…` | registry; HTTP 308 observed 2026-12-23 |
| 5 | The doc says Fable has no floating alias and pins `claude-fable-5`. Claude Code now has a `fable` alias, which gives Fable 5.2 | <https://code.claude.com/docs/en/model-config>, read 2026-12-23 |
| 6 | The section template names "Gemini 3.1 Pro as the T3 auditor" and GPT-5.6 slugs | `.claude/templates/model-routing.section.md` |
| 7 | Changing any rendered package text refuses an untouched fence, exit 1 | `bin/routing.js` `buildPlan` renders `expectedBody` with the current template; executed 2026-12-01 in the absorbed spec (P-1), re-run as this spec's regression test |

## 4. Proposed Outcome

| Tier | Claude Code | OpenCode Go | Antigravity | Codex | Cursor (Grok Build) |
|---|---|---|---|---|---|
| T1 Architect | `opus` | `glm-5.3` | `gemini-4-neon-high` | `gpt-6.2-sol` | `grok-4.7` |
| T2 Coder | `sonnet` | `deepseek-v4.1-flash` | `gemini-helium-medium` | `gpt-6-luna` | `composer-2.5` |
| T3 Auditor | `opus` | `glm-5.3` | `gemini-4-neon-high` | `gpt-6.2-sol` | `claude-opus-5-6` |
| T4 Context | `sonnet` | `deepseek-v4.1-flash` | `gemini-helium-high` | `gpt-6.2-sol` | `grok-4.7` |
| T5 Fast | `haiku` | `hy4-flash` | `gemini-helium-low` | `gpt-6-luna` | `composer-2.5` |
| T6 Vision | `sonnet` | `kimi-k3.1-pro` | `gemini-4-neon-high` | `gpt-6.1-terra` | `gemini-helium` |

Reasons and fallbacks are in `design.md`.

## 5. Scope

1. Fence fix with a regression test (absorbed spec, FR-1 and FR-2).
2. Registry, doc table, dial map and section template for all five hosts.
3. Upgrade safety: a `stale?` report for retired packaged ids (absorbed spec, FR-10), and the held-host rule and Reviewer check that the design review added.
4. Prose sweep of `docs/model-routing.md`, `/akili-constitution`, `docs/commands/`, `docs/cli.md`, `AGENTS.md`.
5. Tests and CHANGELOG.

## 6. Non-Goals

- Any network read in `akili routing`, a remote registry, a scheduled refresh or an MCP endpoint. JC: a later, separate spec.
- A new host key, or renaming `cursor`.
- Changing wrapper fields or locations. Two problems found on the way are recorded as follow-ups F-1 and F-2.
- Re-baselining effort defaults per role.

## 7. Affected Users, Systems, And Specs

Every project that uses `akili routing`; `bin/routing.js`, `bin/akili.js` (snapshot), the two routing templates, five docs or rules files, three test files. Supersedes the unexecuted `changes/antigravity-gemini-4-routing`.

## 8. Visual Reference

- Source: None. CLI, data and docs only.

## 9. Requirement Delta Preview

- **ADDED:** fence digest; legacy fallback; retired-id report; `-xhigh` dial rung; Cursor column ids.
- **MODIFIED:** packaged picks for OpenCode, Antigravity, Codex and Cursor; frontier escalation uses the `fable` alias.
- **REMOVED:** Argon, 3.8 Flash, GPT-5.6, DeepSeek V4 Flash (both) and MiMo V2.5 as packaged ids.

## 10. Approach Options

| Option | Trade-off |
|---|---|
| A. Registry swap only | Smallest, but every existing fence exits 1 and `--force` becomes the normal path |
| **B. Fence fix first, then all hosts, one spec** | One CHANGELOG entry, one upgrade step. Mixes a bug fix into a change |
| C. Antigravity and Grok now, the rest later | Meets the 2027-01-09 priority, but leaves Codex and OpenCode on ids their hosts no longer serve |

## 11. Recommended Approach

**Option B.** Sources confirmed all five hosts, so nothing is gained by splitting.

## 12. Risks, Dependencies, And Open Questions

| # | Item | Default taken |
|---|---|---|
| Q1 | Cursor column: rename to Grok Build, keep, or add a Grok CLI host? | **Keep key and label `cursor`/"Cursor"**, move its models and docs to Grok Build, no new host key (JC's recommended default). Open for JC |
| Q2 | OpenCode T1/T3: GLM-5.3 replaces DeepSeek V4 Pro, which is still served | Follow the registry's own rule (volume at the model's own limit): $200/month against $15. JC can override |
| Q3 | Argon as "the Enterprise alternative" | Antigravity's plan table lists it for Enterprise only, but Google's model page says it "is deprecated" and that API requests from existing projects route to Carbon since 2026-12-15. Document both facts and point to Carbon |
| F-1 | Codex docs now list `sandbox_mode` among settings that "don't override the parent configuration when placed in a custom agent file", so the Reviewer wrapper may not be read-only | Follow-up. This spec states it in the doc and changes no wrapper field |
| F-2 | The `grok` CLI reads `.grok/agents/`, not `.cursor/agents/` where AKILI writes. `grok inspect` (2.0.25) listed a probe in the first and not one in the second | Follow-up, stated in the doc |
| R1 | Model facts age quickly | Every pin carries its date; `lastVerified` is per host |

## 13. Success Criteria

- Every packaged id is in its host's live roster or official model page on 2026-12-23.
- The full packaged roster of every host derives author ≠ auditor `ok`.
- A project routed by v2.50.0 and left untouched re-runs with exit 0 and no worse routing; a hand edit still refuses.
- `npm test`, `npm run verify:cli`, `npm run pack:dry-run` and `git diff --check` pass.

## 14. Next Step

```text
/akili-specify changes/model-routing-2026-12-rebaseline
```

Proposal gate: `auto-approved (pre-approved mode)`, 2026-12-23.
