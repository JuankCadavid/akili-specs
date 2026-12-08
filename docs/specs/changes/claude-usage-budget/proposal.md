# Proposal: Protect Claude Code subscription capacity during AKILI execution

**Recommendation:** add an opt-in, Claude Code-only subscription usage guard to the execution lifecycle, using the native usage measurements already available to `akili-panel`. Let the user choose the percentage that triggers an alert, reserve part of their shared Claude allowance, check headroom before starting work and between task waves, and pause safely rather than wait for a provider-limit failure.

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `changes/claude-usage-budget` |
| Type | Change |
| Deliverable | software (methodology and Claude Code plugin) |
| Stack (detected) | JavaScript / Node.js >=18 (`package.json`); Claude Code JSX function-hook plugin (`.claude/skills/akili-panel/.claude-plugin/plugin.json`) |
| Approval Mode | gated |
| Status | **Contributor approved for submission (2026-12-08); awaiting maintainer review; not implemented** |
| Date | 2026-12-08 |
| Requirement source | Contributor request: reserve Claude subscription capacity for other activities during long or unattended AKILI development sessions |
| Base | `dev`, `65d33fa53d5d8518a69067fbe093f574b37f0dae` (v2.48.0) |
| Depends on | Existing Claude Code native plugin usage API; live account verification |
| Parallel-safe | no — execution command and plugin contracts are shared |

## 2. Intent

A developer may use one Claude subscription for both software development and other work. An unattended AKILI run should not consume the entire account-wide weekly allowance simply because tasks are approved. The user should be able to set an account-wide maximum (for example 50%), a conservative pause threshold (for example 45%), and an independent alert threshold (for example 40%) without changing the approved specification, model-routing registry, or reviewer independence.

## 3. Problem / Current Behavior

| Finding | Source inspected on 2026-12-08 |
|---|---|
| Model routing already assigns capability tiers and models, including a separate model for the Reviewer. It is not a live account-consumption policy. | [Model routing](https://github.com/JuankCadavid/akili-specs/blob/65d33fa53d5d8518a69067fbe093f574b37f0dae/docs/model-routing.md#why-these-models), [agent guidance](https://github.com/JuankCadavid/akili-specs/blob/65d33fa53d5d8518a69067fbe093f574b37f0dae/AGENTS.md) |
| The Claude-specific plugin already calls `$.session.usage()` and observes `session.measure`, but `usageFrom` / `copyUsage` retain context and estimated cost, not rate limits. | [register.jsx:113–123](https://github.com/JuankCadavid/akili-specs/blob/65d33fa53d5d8518a69067fbe093f574b37f0dae/.claude/skills/akili-panel/hooks/register.jsx#L113-L123), [session.measure](https://github.com/JuankCadavid/akili-specs/blob/65d33fa53d5d8518a69067fbe093f574b37f0dae/.claude/skills/akili-panel/hooks/register.jsx#L240-L244) |
| The existing panel is intentionally read-only and passes the commands through unchanged. Its static tests enforce that contract. | [Plugin docs](https://github.com/JuankCadavid/akili-specs/blob/65d33fa53d5d8518a69067fbe093f574b37f0dae/docs/plugins/akili-panel.md), [contract tests](https://github.com/JuankCadavid/akili-specs/blob/65d33fa53d5d8518a69067fbe093f574b37f0dae/test/akili-panel-contract.test.js) |
| Execute has reactive recovery for provider limits, context checkpoints, and a task/LOC/review-round Budget Tripwire. None of these establishes a preventative weekly subscription cap in the inspected command. | [akili-execute.md](https://github.com/JuankCadavid/akili-specs/blob/65d33fa53d5d8518a69067fbe093f574b37f0dae/.claude/commands/akili-execute.md), runtime-failure fallback, Step 2.4, Step 5 |
| Anthropic's published function-hook declarations identify `five_hour`, `seven_day` and gateway `spend_limit` as known windows. `rateLimits` may be empty; the values reflect the last reported response, not a guaranteed fresh account-wide query. Fable-specific availability is not part of that documented contract. | [Anthropic SessionUsage, SessionRateLimit, SessionMeasureInput declarations](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts); [status line](https://code.claude.com/docs/en/statusline) |
| Weekly usage is shared across Claude surfaces; the Fable allowance is nested within the overall weekly allowance on eligible plans. Context fill is a distinct metric. | [Usage limits](https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work), [Fable models](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan) |

## 4. Proposed Outcome

Example preflight (illustrative values, not a live account reading):

```text
Claude Code — AKILI usage preflight
All models (weekly): 32% used | ceiling: 50% | alert: 40% | pause: 45%
Current session: 0% used
Context: 74% used (296k / 400k)
Fable only: unavailable through native metrics; check manually if using Fable
Weekly headroom until preventive pause: 13 percentage points
Decision: proceed in bounded task waves; checkpoint context at the next safe boundary.
```

In this example an alert is generated at 40%, and a later reading of 45% or higher stops the launch of new work, records the appropriate checkpoint and asks the user to resume. The user need not wait for quota exhaustion. A missing reading is shown as unknown, never as 0%.

## 5. Scope

| In | Out |
|---|---|
| Opt-in Claude-specific policy: user-defined weekly alert threshold, independent pause threshold and ceiling, optional session limit | Default quota restrictions for all AKILI users or changes to other hosts |
| Native measurement adapter for the documented usage windows and context; explicitly unavailable Fable field | Private endpoints, cookie/OAuth access, browser scraping, parsing credentials or reading account files |
| Preflight before the first expensive delegation; check again before new task waves or retries and at safe boundaries | Changing the existing tier registry, changing models behind the user's back, or relaxing Reviewer independence |
| Budget-aware pause distinct from a failed task; compatibility with pre-approved and unattended mode | Killing other Claude sessions, using paid credits, forcing a provider limit reset, or guaranteeing an exact account-level cap |
| Tests against documented-but-missing, stale and invalid measurements, plus a live Claude Code probe | Global settings overwrite or mandatory dependency on a visible side pane |

## 6. Non-Goals

Track neither an exact per-AKILI share of account-wide usage nor a fixed conversion from tokens or estimated API dollars to subscription percentages. Concurrent sessions and in-flight requests can change consumption beyond the latest reported figure. The hard provider limits remain Anthropic's responsibility.

## 7. Affected Users, Systems, And Specs

Claude Code users who opt in, including scheduled or unattended development. Likely implementation touchpoints: a separate, opt-in usage-guard module alongside the existing `akili-panel` observer; `/akili-execute` Step 0, Step 1, the retry/continuation gates and Step 5; the relevant docs and changelog. Preserve the current panel contract unless a spec explicitly approves its extension. No changes to OpenCode, Antigravity, Codex, Cursor or Grok Bot behavior.

## 8. Visual Reference

- Source: None.
- Notes: text preflight and checkpoint; no redesigned panel is required.

## 9. Requirement Delta Preview

| ID | Requirement |
|---|---|
| FR-1 | Off by default. Enable the policy explicitly in Claude Code with user-editable percentage settings for the alert, pause and ceiling (0–100; alert below pause, pause below or equal to ceiling). Values such as 40/45/50 are examples only, never hard-coded. Show the effective settings at preflight and retain the user-selected alert percentage across runs until edited. Reject invalid or contradictory values without silently changing the policy. Do not activate it merely because a project has a Claude installation. |
| FR-2 | At execute startup, obtain the same-session native `$.session.usage()` reading and show weekly usage, five-hour usage, context, reset time where present and any unavailable metric. Present the decision before the first expensive delegation, even if the user has pre-approved routine work. |
| FR-3 | If the weekly measurement is missing, malformed, expired or otherwise not reliable, report unknown. For enabled guarded runs, require a current user reading/decision or stop unattended dispatch. Do not poll private services or equate missing with zero. A manual reading supports attended bounded work, not an ongoing automatic guarantee. |
| FR-4 | Observe `session.measure` and re-evaluate before new tasks/waves, retries or additional workers. Generate a visible alert when a valid weekly reading first meets or crosses the user-configured alert threshold, including at startup if already above it; avoid repeated alerts for the same crossing, and re-arm after the reading falls below the threshold or the weekly window resets. A weekly reading at or above the independently configured pause threshold prevents new autonomous work. Use a distinct `USAGE_BUDGET_PAUSE` outcome and ensure it is a stop condition in `/goal`; a denied spawn must not be recovered by the provider-failure retry ladder. |
| FR-5 | Preserve verified work and leave incomplete work in an honest resumable state. Persist the checkpoint and pending work through the existing `execution.md` / `tasks.md` rules; do not mark a partially reviewed task PASS, remove an existing review gate, or blanket-restore user changes. Do not auto-start after pause; re-check the account and obtain an explicit resume decision. |
| FR-6 | If Fable-specific consumption is not surfaced by the native contract, show unavailable and ask for a manual reading only when relevant. Do not add Fable percentages to the overall weekly percentage or treat it as an extra allowance. Keep any changes to the role/model mapping within the existing routing rules. |
| FR-7 | For non-Claude hosts or when the guard is disabled, behavior remains unchanged. For unsupported Claude plans/builds, provide an honest manual fallback. Never enable usage credits or incur an additional bill on the user's behalf. |
| NFR-1 | No extra model call just to collect metrics; do not send usage or identifiers outside the session. Do not change user configuration without opt-in. Handle rejected/hanging API calls with a bounded timeout and do not overwrite an existing Status Line. |
| NFR-2 | Make the limits of enforcement clear: readings may lag and in-flight or concurrent usage may cross the requested ceiling. Reserve a margin and do not advertise 50% as a guaranteed hard cap. |

## 10. Approach Options

| Option | Benefit | Limitation |
|---|---|---|
| A. Manual preflight in execute | Lowest compatibility risk, works when automatic usage is unavailable | Cannot reliably protect unattended work |
| B. Native Claude Code usage guard + execute checkpoints (recommended, conditional on live probe) | Uses an existing host capability without a separate model request; proactive checks within the development loop | Requires a verified way to scope and enforce the gate across typed and Skill-invoked execution; Fable and some account types may lack metrics |
| C. Status Line plus project cache | Possible terminal fallback using documented fields | Not available everywhere, may overwrite user settings, has stale/cross-session risks; not chosen |

## 11. Recommended Approach

1. Probe the native plugin on a supported Claude Code build and relevant subscription: the published type contract gives `SessionRateLimit.kind`, `percentUsed`, and optional ISO `resetsAt`. Confirm `seven_day` matches the **All models** reading shown in Settings → Usage and confirm absence handling. Verify the behavior on a Team/Enterprise seat before claiming enterprise support.
2. Keep the quota evaluator pure and independently testable. Isolate the rate-limit adapter from the existing read-only panel module, use validated opt-in configuration, and retain the latest host reading with its source and reset semantics.
3. Prove a Claude-native integration: published `command.run` can answer without `next` and `agent.spawn` can return `{ deny: reason }` before starting a worker. Test typed commands, Skill-tool entry, named and generic workers within the active AKILI run, and `/goal` continuation. Scope guards to the opted-in AKILI execution only; do not apply them to unrelated Claude work. If that scope cannot be demonstrated reliably, ship an attended preflight/checkpoint instead and do not advertise automatic stops.
4. Integrate with the existing safe task boundary and runtime accounting instead of aborting mid-edit. For an in-flight task, record an incomplete checkpoint if it cannot finish safely; never start another wave once the guard fires. Preserve all existing correctness and human gates.
5. Document configuration, unavailable data and limitations; update `CHANGELOG.md` under `Unreleased` in the implementation PR. Do not bump package version.

## 12. Risks, Dependencies, And Open Questions

| Risk / question | Treatment |
|---|---|
| Native values missing on cold start or specific business seats | Validate live; offer manual entry or stop opted-in unattended work |
| Native reading reflects last response and another session may consume concurrently | Use conservative configurable margin; no hard guarantee or attribution to AKILI alone |
| Per-model Fable quota absent from the documented API | Treat as unknown; no undocumented data access |
| Guard could interfere with a worker, reviewer or unrelated Claude work | Preserve existing tasks/checkpoints and gate only AKILI dispatch; prove scope with negative tests |
| Existing read-only plugin contract has a deliberately strict test suite | Do not change observer behavior accidentally; use a separate module or explicitly approved contract delta |
| Testing live plugin and account variants | Separate native integration tests from pure evaluator and mock tests; live probe is a specification prerequisite |

Apply the repository's active lessons: tests must not depend on movable active spec paths (KZ-changes--archify-diagrams-1); budget test and fixture work explicitly (KZ-bugfix--init-ctrlc-abort-2); do not infer a positive validation for checks the user's answer did not confirm (KZ-changes--akili-panel-polish-1).

## 13. Success Criteria

- [ ] With weekly use 32%, ceiling 50% and five-point margin, preflight shows 13 points of headroom, not 18 points until preventive pause.
- [ ] With example settings 40/45/50, the alert is shown at 40%, new dispatch pauses at 45%, including unattended continuation, and at 50% or higher at startup no worker is started. With alternate user settings 25/35/40, the alert fires at 25% and dispatch pauses at 35%; changing the alert alone does not change the pause or ceiling. At or above the alert percentage on startup, show the alert; repeated readings above it do not flood the user. Reject nonnumeric, out-of-range or contradictory thresholds.
- [ ] At startup with no native weekly reading, disabled users continue normally; enabled unattended users cannot silently continue. Invalid, contradictory and expired readings are not interpreted as 0%.
- [ ] A five-hour reset, a context compaction, or a change to model does not masquerade as a weekly reset.
- [ ] Fable-specific values are marked unknown unless verified; no quota double-counting and no automated paid overage.
- [ ] A pause during a run preserves completed work, marks incomplete work correctly, and does not consume a rework attempt, bypass review or allow a goal loop to relaunch.
- [ ] Non-Claude hosts, unrelated Claude sessions, normal typed commands and Skill-invoked execute paths pass regression checks.
- [ ] Live evidence confirms the native metric on a supported Claude Code subscription and documents any Team/Enterprise restriction; otherwise describe the scope as manual-only for unsupported seats.
- [ ] Implementation passes `npm test`, `npm run verify:cli`, `npm run pack:dry-run`, `git diff --check`, and appropriate Claude plugin validation/integration tests.

## 14. Next Step

Review the proposal with the contributor and maintainer first. After approval, run `/akili-specify changes/claude-usage-budget` to settle the native integration contract, requirements, design and tasks. Submit a focused implementation PR to `dev` from a fork after testing. This proposal does not yet implement or enable the guard.
