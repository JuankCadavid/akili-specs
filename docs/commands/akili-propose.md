# `/akili-propose`

Create a lightweight, reviewable proposal before full specification.

## Usage

```text
/akili-propose <change-name-or-spec-path>
```

Examples:

```text
/akili-propose add-remember-me
/akili-propose bugfix/login-redirect
/akili-propose enhancements/renewals
```

## Path Rules

| Input | Spec Path | Proposal Path |
|---|---|---|
| `add-remember-me` | `changes/add-remember-me` | `docs/specs/changes/add-remember-me/proposal.md` |
| `bugfix/login-redirect` | `bugfix/login-redirect` | `docs/specs/bugfix/login-redirect/proposal.md` |

Bare names default to `changes/<name>`. Paths containing `/` are used as provided under `docs/specs/`.

## Use When

- The change needs stakeholder review before detailed specs.
- Scope, non-goals, risks, or affected systems are uncertain.
- Multiple implementation approaches are possible.
- Existing behavior may need added, modified, or removed requirements.
- A **bug** needs its root cause diagnosed before a fix is planned.

## Request Classification & Routing

`/akili-propose` is the single entry point that classifies the request and routes it — so the methodology does not need a separate command per work type. It infers the type from the request (and asks one short question if ambiguous):

| Type | Route |
|---|---|
| **Trivial** (cosmetic/copy tweak) | Recommends `/akili-quick <name>` instead of a full proposal |
| **Feature / Change** | Routed by size (below); in the Standard flow, a proposal → `/akili-specify` |
| **Bug** | **Bug Track**: diagnose first (reproduction + confirmed root cause via `systematic-debugging`) in the proposal, then `/akili-specify` in **Bug Mode** with a mandatory regression test |

**Route by size:** the command takes the first matching row of the [size routing table](../../.claude/skills/software-architect/references/size-routing.md). When a change (not a bug) passes the LITE gate, it writes no proposal and names `/akili-specify <spec-path>`, which runs the LITE profile. LITE has no separate Tester or `judgment-day`, so its checks are lighter than the full loop.

The detected type is recorded as `Type: Bug | Change | Trivial` in the proposal's Document Control so `/akili-specify` inherits it.

**Deliverable:** recorded beside `Type` as `Deliverable: software | video`, orthogonal to it. `Type` is the risk track; `Deliverable` is the kind of artifact the spec produces, detected from the requested deliverable (a rendered video file, or a composition that renders to one) and resolved inside the one classification question when ambiguous. A Trivial request with `Deliverable: video` continues as a Lite proposal and is never routed to `/akili-quick`, which has no render gate. The next command is still `/akili-specify`, where Video Mode applies.

## Approval Mode

The proposal's Document Control records `Approval Mode`, and later commands inherit it. The rules are defined once, in the command's Step 1 *Approval Mode*:

- `gated` is the default: each phase gate pauses for you. `pre-approved` needs an explicit mandate from you, given up front or mid-run; a single "continue" is not a mandate. A mid-run mandate updates the row with who, when, your wording and the gate it applies from, and gates already passed are not relabelled.
- Hard stops are a closed list and always stop the run, however the mandate is worded: HALT, Pivot Protocol, budget tripwire, `FATAL_FAIL`, `PRODUCT_BUG`, destructive or irreversible actions, `/akili-quick` escalations, and a push, PR, merge into a shared branch, tag, release or publish. A stop a command defines for itself also holds.
- A request that names a publishing action ("push this branch and open the PR") approves each action it names and no other; a general mandate never does.
- Under `pre-approved`, a single-answer factual correction (a wrong count, path or quote, with one right value in its source) is applied with the *Correction Closure* sweep and logged, with no pause, when it changes no requirement obligation, design decision, task scope or risk. A correction that refutes a Premise Ledger row goes to the Pivot Protocol, and a severe `judgment-day` finding keeps its own stop.

## Output

Creates or updates:

```text
docs/specs/<spec-path>/proposal.md
```

If `docs/specs/kaizen-log.md` exists, the command reads its `## Active Lessons` digest and reflects applicable lessons in the proposal's Scope or Risks, citing their IDs (e.g. `KZ-003`).

## Proposal Sections

- Document Control (records `Type: Bug | Change | Trivial` and `Deliverable: software | video`)
- Intent
- Problem / Current Behavior
- Proposed Outcome
- Scope
- Non-Goals
- Affected Users, Systems, And Specs
- Visual Reference
- Bug Diagnosis (Bug track) *or* Requirement Delta Preview (Change track)
- Approach Options
- Recommended Approach
- Risks, Dependencies, And Open Questions
- Success Criteria
- Next Step

For a `Deliverable: video` Change, a reference video may first be studied with `video-production`'s `references/reference-teardown.md`, read directly with no availability gate; the teardown is study input cited by link, never imported material.

**Claims about current behavior cite or mark — every track.** Each sentence in *Problem / Current Behavior* that states how the system behaves today carries its evidence inline: a citation as run, or the `UNVERIFIED` marker. Never a bare fact. The proposal keeps no ledger of its own — what counts as a citation and which sources are primary are defined in the `/akili-specify` Step 2.2 *Premise Ledger* block, and at Phase 2 the claims a design decision depends on become rows in that design's **Premise Ledger**.

## Bug Track

For a bug, the proposal replaces the Requirement Delta Preview with a **Bug Diagnosis** produced with the `systematic-debugging` skill: observed symptom, reproduction steps, **confirmed** root cause (not a guess), a **Blast Radius**, and a fix strategy. No fix is proposed until the root cause is confirmed. The fix then routes by size — a purely cosmetic one-liner to `/akili-quick`, anything with logic to `/akili-specify` in Bug Mode, which requires a regression test (red before the fix, green after): LITE only when the LITE gate passes, else the Standard flow.

The **Blast Radius** is four checks, each recorded with its result and either its citation as run or the `UNVERIFIED` marker naming the owner who will settle it. They are recorded together, but they do not all run at the same point in the flow:

1. **Already fixed?** — runs **first**, before any root-cause work: the cheapest check, and the only one that can make the whole spec unnecessary. A history hit that fixes the symptom is reported to the user and the proposal ends there, with no spec.
2. **Live path?** — runs as part of confirming the root cause. A cause sitting on code the reproduction never reaches is not confirmed, and the diagnosis reopens.
3. **Siblings on the same state** — an enumeration, run after the diagnosis; it feeds scope.
4. **Downstream consumers** — likewise an enumeration that feeds scope.

A check that does not apply reads `n/a` with its reason. **Already fixed?** is the exception: it runs for every bug, a cosmetic one included.

## Visual Input & Mockup Fallback

During intent clarification the command asks for the requirement source (e.g. Jira MCP) and any visual design (Figma MCP).

When the change has a UI surface and **no** Figma link, image, or existing design is provided, the command offers an **opt-in, recommended** fallback: when an Impeccable skill is available it offers Impeccable's direction picker first and generates with the `stitch-design` skill (Stitch MCP) or the `open-design` skill on request; when the skill source is `missing` it keeps the Stitch → Claude Design → OpenDesign → HTML sketch order (routing: `impeccable-bridge` → `references/design-routing.md`). Accepted mockups are saved under `docs/specs/<spec-path>/mockup/` (or the `.stitch/designs` / `.stitch/DESIGN.md` location) and recorded in the proposal's **Visual Reference** section. This mockup then counts as approved visual design context for `/akili-specify`, exactly like a Figma link. The user can always decline and continue without a visual.

When Stitch MCP is unavailable, the command falls back to the **Claude Design MCP** (`claude-design`) for mockup generation (register it with `claude mcp add --scope user --transport http claude-design https://api.anthropic.com/v1/design/mcp`, then `/design-login`). OpenDesign (`open-design`) is the third option: it runs on the user's machine and saves the mockup under `docs/specs/<spec-path>/mockup/opendesign/`, recorded as `Generated mockup (open-design)`. If none of the three is available, the command offers a lightweight self-contained HTML mockup as the last resort.

A tool named by the user or the brief wins over the order, and material that must stay local has its own rule: `impeccable-bridge` → `references/design-tools.md`.

## Scope Chunking

When a proposal is too large for one spec, the command can split it into child proposals. Before creating any child folder, it writes a `family.md` manifest in the parent folder — a closed, ordered list of the children with their dependencies and parallel-safety — and each child's Document Control gains a `Parent Spec:` row pointing back at it.

## Next Step

The closing report names the host's context reset (`/clear` in Claude Code) to run before the next command. It is one line, never a pause: a session asked to run the next phase too goes on.

After approval:

```text
/akili-specify <spec-path>
```
