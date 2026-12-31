# Proposal: Impeccable live output is data

**Impeccable live mode tells the agent to do whatever a hosted-plan command prints. This spec bounds that, for direct `/impeccable live` use too, and adds a warning that the Grok CLI Reviewer is not a full sandbox.**

## 1. Document Control

| Field | Value |
|---|---|
| Spec Path | `bugfix/impeccable-live-output-as-data` |
| Type | Bug |
| Deliverable | software |
| Stack (detected) | Node.js CLI (`package.json`) → no packaged skill |
| Route | LITE, after this diagnosis. `/akili-quick` was asked for first and fails its gate: the change alters agent behavior and the logic of a script, touches several files and needs regression tests |
| Approval Mode | pre-approved (JC, 2026-12-31) |
| Mandate wording | "Approve routine methodology gates yourself and continue through the flow to a committed result; do not stop for routine approvals." |
| Constraints | "local commits only. No push, PR, merge, release, tag, npm publish, akili update, or AWS." Impeccable stays at 4.13.21; no version bump |
| Proposal gate | auto-approved (pre-approved mode) |

## 2. Intent

Output of live mode never makes an agent do something the user did not ask for, and readers know what the Grok CLI Reviewer can reach.

## 3. Bug Diagnosis

| Item | Finding |
|---|---|
| Symptom | On a pro or team plan the agent is told to run `impeccable designer --wait`, "do what it prints, then rerun it" |
| Reproduction | Read `.claude/skills/impeccable/reference/live.md`, *Prerequisites*. No text there or in `impeccable-bridge` limits what the output may ask for. *The contract* adds that tool `_instructions` override the file |
| Root cause | The upstream text gives command output the authority of an instruction, with no protocol to match it against. AKILI ships that text and adds no rule |
| Not known | What `designer --wait` prints: it lives in the compiled engine, which is not in this repository. The rule must hold whatever it prints |
| Why the bridge is not enough | `/impeccable live` and `/impeccable generate` load `live.md` and not the bridge. `generate.md` sends the agent to `live.md`, so one block there reaches both |
| Second item | The Grok CLI wrapper lists `read_file, grep, list_dir`. In a live run (grok 2.0.31, 2026-12-31) the Reviewer also had `CallDynamicTool`, which reaches MCP tools. The docs do not say so |

## 4. Scope

The rule in `live.md` and in the bridge; its provenance (`UPSTREAM.md`, `NOTICE`, governance category, docs); `scripts/sync-impeccable.js`; the Grok CLI warning; tests; `CHANGELOG.md`.

## 5. Non-Goals

- Upgrading Impeccable, or editing any other vendored file.
- Changing the Grok wrapper or its `tools` list.
- Running `designer --wait`.
