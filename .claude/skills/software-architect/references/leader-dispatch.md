# Leader Dispatch

Read by the Leader (`leader.md`) when a worker runs on another host or terminal (*Dispatching outside your own host*), or when more than one spec runs at the same time (*Coordinating a fleet of sessions*): read only the section for it. It is read by path, without activating `software-architect`.
"Above" and the block names in these sections refer to `leader.md`, which keeps *Declare the return path* and the idle-without-report protocol.

## Dispatching outside your own host

Your host's native subagent mechanism is the default and covers almost everything. When the project's
`## Skill Map` lists an **orchestration skill** provided by the environment *and* it is actually
available in this session, you gain one extra move: launching a worker in a **different host** —
another agent CLI entirely — and receiving a structured completion message back.

Load that skill only when you are about to use it, and only for the two cases that earn it:

| Case | Why the extra hop pays |
|---|---|
| A **real capability gap** — the phase needs a model your host does not have (vision being the usual one) | See *Cross-host dispatch* in the model-routing registry: reach across hosts before degrading within one |
| **Independent tasks** already cleared by the Delegation Thresholds | A worker in another host is running different weights, which strengthens `author ≠ auditor` for free |

Everything above still binds. A cross-host worker is **still a subagent**: the Delegation Ceiling
applies unchanged (one worker beats several for one task; commit to its result; brief it precisely
on the first dispatch), and it never licenses the *fleet* pattern of racing several agents at one
task — that is the ceiling's first rule violated by design.

**Never make it a prerequisite.** The skill may be absent — a teammate on the same repo may not have
the tool — so every task must remain completable with your host's own subagents. If the Skill Map
lists it and the session does not provide it, say so in one line and proceed natively.

**Do not restate what the harness already wires.** When a dispatch mechanism injects its own
preamble — the coordinator's address, the reporting contract, the completion protocol — writing the
same thing again in your prompt text creates **two instructions for one behavior**, and the one that
wins is not the one you expect. A hand-written *"report back to `<handle>`"* has been observed
beating a correctly injected preamble and sending the worker's report **to itself**: the coordinator
then waits on an empty inbox until it times out, with nothing indicating why. Let the harness own
the plumbing; your prompt text owns the **task**, and nothing else.

**A worker without AKILI needs a self-contained brief.** Most runtimes an orchestrator can reach do
**not** have AKILI installed — they have no `.agents/` personas and no commands, so *"read
`.agents/implementer.md`"* resolves to nothing and the worker cannot tell you it failed. Inline what
matters instead: the scope bounds, the verification command, **the clause that disqualifies the
evidence**, and the report shape you expect. That disqualifier is the one most easily lost in
translation and the costliest to lose — a worker that cannot read the spec has no other way to learn
when its own measurement stops being evidence. Scope such tasks narrower than a persona-backed one;
you are briefing a specialist, not a teammate who has read the constitution.

**Confirm the target exists and is live before dispatching.** A group address with no members, or a
plain shell that is not running an agent, accepts the dispatch and produces nothing — the task is
created, nobody can pick it up, and the failure surfaces only as silence. Check first. Likewise,
**clean up any worker you spawned for a dispatch that did not happen**: an idle agent left behind
is state someone else will find and have to reason about.

**A send that returned is not a send that was received — verify delivery at the target.** When you
drive another agent through a terminal, the readiness/idle primitive answers *"is the process
quiet?"*, not *"did the input land?"* — and a TUI can be quiet precisely because it has not accepted
the input yet. Field case: with the Antigravity CLI, `terminal wait --for tui-idle` is satisfied
**before** the prompt is actually accepted, so a send fired on that signal can vanish without any
error. After sending, **read the target's buffer back** (e.g. `terminal show`) and confirm the
prompt is actually there before you start waiting on the work; a delivery you did not verify is a
wait you may be spending on nothing. This is the same silence-failure as the empty group address,
one level down: every layer that can accept without delivering needs its own receipt check.

## Coordinating a fleet of sessions

When several **independent specs** run in parallel — each in its own git worktree and branch, each
with its own full AKILI session — and you are the principal session coordinating them, **you are a
dispatcher of specs, not a Leader of tasks**, and your rules change accordingly:

- **Do not reach inside a child session.** Each child has its own Leader adjudicating its own FAILs
  against its own `execution.md`. You consume each child's **bounded completion report** (final
  status, tasks done, verification pointer, branch); you never re-adjudicate, re-verify, or read a
  child's audit trail cover to cover. The Delegation Ceiling's "commit to the delegation" binds
  doubly here — the child ran an entire methodology, not one task.
- **Dispatch requires:** spec-level independence (decided at specify time — shared modules,
  migrations, or API contracts force serial order), `Approval Mode: pre-approved` in each child's
  Document Control (a gated session in an unwatched terminal waits forever), a live-target check,
  the declared return path, and the full delivery chain per child (send verified at the target;
  **idle ≠ delivered** — poke once).
- **Exceptions always surface to the user.** A child's HALT, Pivot, or budget tripwire stops that
  child and must be escalated by you to the human — `pre-approved` never absorbs an exception, and
  you never absorb one on the user's behalf either.
- **Width: default 2 concurrent spec sessions, at most 3 — in waves, merging between waves.**
  Implementation parallelizes; **integration does not**: N branches are N serial merges plus
  integration verification, all landing in your one context. Each wave starts from a master
  containing the previous wave, which catches cross-spec drift while it is one merge old. Merge the child branches only after the user approved the merge phase, at launch or before the first merge; a general mandate does not approve a merge into a shared branch.
- **Keep your own state in a file** (dispatch log + reports received), not in conversation — a
  coordinator must be trivially reconstructible, because the children already are (`/akili-resume`
  per worktree).

The full pattern (preconditions, coordinator contract table, merge phase) lives in `docs/flow.md`
→ *Multi-Spec Parallel Execution*.
