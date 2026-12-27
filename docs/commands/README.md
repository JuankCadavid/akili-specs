# Command Reference

AKILI commands are installed as slash-command prompts for Claude Code and OpenCode, as skills (`/akili-<name>`) for Google Antigravity, Cursor and Grok CLI, and as skills (`$akili-<name>`) for OpenAI Codex CLI. What was observed of that invocation differs per tool: see [Antigravity](../cli.md#invocation-and-reload) and [Grok CLI](../cli.md#grok-cli---tool-grok). The installable source files live in `.claude/commands/`.

## Command Map

| Command | Use When | Main Output |
|---|---|---|
| [`/akili-constitution`](akili-constitution.md) | Starting a repo or repairing weak project context | Project baseline docs, `CLAUDE.md`, `AGENTS.md`, general spec templates, and the `.agents/` multi-agent harness |
| [`/akili-propose <change-name-or-spec-path>`](akili-propose.md) | Aligning on intent before full specification | `proposal.md` under `docs/specs/<spec-path>/` |
| [`/akili-quick <change-name>`](akili-quick.md) | Making a genuinely trivial, low-risk change (copy edit, color/text tweak) fast | The edit + a one-line entry in `docs/specs/quick/quick-log.md` and a `[SPEC:quick/<name>]` commit |
| [`/akili-specify <spec-path>`](akili-specify.md) | Planning one bounded change before code | `requirements.md`, `design.md`, `tasks.md` |
| [`/akili-execute <spec-path>`](akili-execute.md) | Implementing approved tasks via the Leader → Implementer → Reviewer harness | Code/docs changes, updated `tasks.md`, `execution.md` with full PASS/FAIL audit trail |
| [`/akili-test <spec-path>`](akili-test.md) | Proving behavior with test evidence via the Leader → Tester(s) harness | `test-report.md` |
| [`/akili-validate <spec-path>`](akili-validate.md) | Auditing conformance before completion | `validation-report.md` |
| [`/akili-archive <spec-path>`](akili-archive.md) | Closing completed work after validation | Archived spec folder with `archive-summary.md` + one Kaizen entry file at `docs/specs/kaizen/<safe-spec-slug>.md` |
| [`/akili-audit`](akili-audit.md) | Detecting drift between specs and codebase reality; `modern-web` mode scans web UI source for modern-platform replacements (opt-in, report-only) | One report per run at `docs/specs/audits/drift-<YYYY-MM-DD>[-<safe-branch>][-N].md` with conformance score and discrepancy matrix; `modern-web` mode writes `modern-web-<YYYY-MM-DD>[-<safe-branch>][-N].md` instead |
| [`/akili-resume`](akili-resume.md) | Resuming work after a session break | Multi-spec dashboard with phase, progress, and next command recommendation |
| [`/akili-seo <site-domain>`](akili-seo.md) | Setting up GSC ownership and SEO audit evidence | `seo-setup-report.md`, `seo-audit-report.md` |
| [`/akili-security [<path>…]`](akili-security.md) | Auditing a repository for security vulnerabilities behind a plan gate | Redacted index at `docs/specs/audits/security-<YYYY-MM-DD>[-<safe-branch>][-N].md`; full artifacts in the run directory (always outside the target) |
| [`/akili-marketing <mode> [args]`](akili-marketing.md) | Drafting LinkedIn, Instagram and Facebook social marketing as reviewable Markdown; drafts only, never publishes | Markdown under `docs/marketing/` (brand voice, campaigns, calendar, posts) |
| [`/akili-finops <inventory\|estimate> [flags]`](akili-finops.md) | Inventorying a project's IaC sources and estimating its monthly AWS cost at list price; read-only in Phase 1 | `docs/finops/` in the target (or `--out`): inventory, `assumptions.json` and a dated estimate with fixed and variable costs apart |
| [`/akili-review [<pr> \| <base>..<head> \| --staged]`](akili-review.md) | Reviewing a pull request, commit range or staged changes against its specs; reviews only, never edits, approves or blocks | Locally: a run directory with `REVIEW.md`, and one summary comment only with `--comment`. In CI: one summary comment posted by the workflow's post job |

## Normal Sequence

```text
/akili-constitution
/akili-propose <change-name-or-spec-path>
/akili-specify <spec-path>
/akili-execute <spec-path>
/akili-test <spec-path>
/akili-validate <spec-path>
/akili-archive <spec-path>
```

You can skip `/akili-propose` for very small, obvious work, but a logic bug starts there. For a genuinely trivial, low-risk change (a button color, a title's text, a small paragraph) use `/akili-quick <change-name>`, which makes the edit in one step with minimal traceability and auto-escalates to the LITE profile or `/akili-propose` if the change turns out to be bigger than trivial. In the Standard flow you should not skip validation before archiving unless the user explicitly accepts the risk.

A small change or small app that passes the LITE gate takes the [LITE profile](../flow.md#lite-profile-for-small-changes) by default: `/akili-specify`, `/akili-execute`, then `/akili-archive` on `PASS` or `WARN`. A logic bug starts in `/akili-propose`. `/akili-execute` writes the test and validation reports itself, with no separate Tester or `judgment-day`, so the checks are lighter than the full loop. With a waived criterion neither report is written, and `/akili-test` and `/akili-validate` are owed. LITE also covers small [changes to live software](../flow.md#live-software), where a waived last review leaves both owed too. The gate and limits are in [`size-routing.md`](../../.claude/skills/software-architect/references/size-routing.md).

Run `/akili-audit` independently to detect drift between specs and codebase reality at any time. Run `/akili-security` independently for a gated repository security audit; it is not part of the spec lifecycle. Run `/akili-marketing` independently to draft social marketing; it never publishes and is not part of the spec lifecycle. Run `/akili-finops` independently to inventory a project's IaC sources and estimate its monthly AWS cost; Phase 1 is read-only and is not part of the spec lifecycle. Run `/akili-review` independently to review a pull request or diff; it reviews only and is not part of the spec lifecycle.

## Source Files

| Command | Source |
|---|---|
| `/akili-constitution` | `.claude/commands/akili-constitution.md` |
| `/akili-propose` | `.claude/commands/akili-propose.md` |
| `/akili-quick` | `.claude/commands/akili-quick.md` |
| `/akili-specify` | `.claude/commands/akili-specify.md` |
| `/akili-execute` | `.claude/commands/akili-execute.md` |
| `/akili-test` | `.claude/commands/akili-test.md` |
| `/akili-validate` | `.claude/commands/akili-validate.md` |
| `/akili-archive` | `.claude/commands/akili-archive.md` |
| `/akili-audit` | `.claude/commands/akili-audit.md` |
| `/akili-resume` | `.claude/commands/akili-resume.md` |
| `/akili-seo` | `.claude/commands/akili-seo.md` |
| `/akili-security` | `.claude/commands/akili-security.md` |
| `/akili-marketing` | `.claude/commands/akili-marketing.md` |
| `/akili-finops` | `.claude/commands/akili-finops.md` |
| `/akili-review` | `.claude/commands/akili-review.md` |
