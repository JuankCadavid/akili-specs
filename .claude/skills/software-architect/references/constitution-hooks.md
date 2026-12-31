# Constitution Hooks

Read by `/akili-constitution` Step 8F, by path, without activating `software-architect`, once the user accepts the guardrail hook: *Common* and *Claude Code*, plus the section of each other selected host. Read *Host-data table* only when the user asks about a denial or wants to change the script.

Steps 1 to 5 are numbered through the file: 1 *Common*, 2 *Claude Code*, 3 *Codex*, 4 *Cursor*, 5 *Grok CLI*. "The script" is `akili-tasks-gate.sh`.

## Common

1. Copy the gate script, then make the copy executable (`chmod +x`). The source is `references/akili-tasks-gate.sh` beside the installed `software-architect` skill that this session uses, a project install before a user install. You do not need to read it, and never retype it. If that file is missing, do not write the hook: say so and name `akili update`. When the project already has a copy, compare it with the source byte for byte (`cmp`), report a difference, and never overwrite it. On Claude Code it lives at
   `.claude/hooks/akili-tasks-gate.sh`. On Codex it lives at `.codex/hooks/akili-tasks-gate.sh`,
   **unless `.claude/hooks/akili-tasks-gate.sh` already exists in the project**, in which case
   point the Codex hook entry at that one instead of writing a second copy — one script, up to
   three host entries (Claude Code, Codex, and, on Cursor, a native-fallback entry only when the
   import toggle calls for one: step 4).

**What the gate enforces and what it deliberately tolerates:** it blocks the `[x]`-without-evidence
write for *everyone* in the checkout — agents mid-loop and humans alike; a human with a legitimate
reason records the evidence or disables the hook, both of which are visible acts. The PASS check is
a **v1 heuristic** (any `PASS` in the spec's `execution.md`) — coarse, but it catches the failure
that matters (a checkbox with no audit trail at all), and its ordering premise is exactly
`/akili-execute` Step 3's evidence-first rule, which is what makes this gate *possible*. Projects
wanting a sharper marker (per-task-ID matching) can harden the script; note the heuristic in the
Step 9 summary either way.

**Honesty across hosts:** record in the summary which state applies on each host. The gate is **enforced** on Claude Code and Codex, which both wire the script into a real `PreToolUse` hook, and on the Cursor CLI; the Cursor IDE is unverified. On the Grok CLI it runs from the `.claude/settings.json` entry once the folder is trusted, and is **not yet observed live**. On OpenCode and Antigravity the same invariant remains **instructional**: prose only (the commands' own rules). On
Windows the hook additionally depends on git-bash (`bash .claude/hooks/akili-tasks-gate.sh`) —
normally already present because Claude Code on Windows requires Git for Windows, but name it if
the project has Windows teammates; Codex's own Windows git-bash dependency is unconfirmed and
should be named as such if the project has Windows Codex users.

**Mode policy:** Brand-new/Legacy — scaffold when accepted. Active AKILI-SPECS — never overwrite an
existing `akili-tasks-gate.sh`, an existing `.codex/hooks.json` entry, or an existing
`.cursor/hooks.json` entry (the project may have hardened any of them); create only what is
missing, and flag drift between an existing script and this template without touching it. So an
existing project keeps its old script. A script without the Grok CLI rules either blocks Grok's
edits to `tasks.md` or lets them through unchecked, depending on the path key Grok sends. A script
without the path rule lets an unchecked `[x]` through when the path to `tasks.md` is written another
way (`/./`, `//`, `\`, other letter case, relative to a folder inside the project), and checks only
the last `tasks.md` of a patch. To refresh
it, the user deletes the script and runs Step 8F again.

## Claude Code

2. Merge into the project's `.claude/settings.json` (**read it first; if it exists but is invalid
   JSON, stop and report — never overwrite a file you could not parse**):

   ```json
   {
     "hooks": {
       "PreToolUse": [
         {
           "matcher": "Edit|Write",
           "hooks": [
             { "type": "command", "command": "bash .claude/hooks/akili-tasks-gate.sh" }
           ]
         }
       ]
     }
   }
   ```

   Merge, never replace: preserve every existing hook and setting. Project scope on purpose — the
   file is committed, so the guardrail binds every teammate's session in this repo, which is the
   point.

## Codex

3. **On Codex:** merge the equivalent entry into the project's `.codex/hooks.json` (**read it
   first; if it exists but is invalid JSON, stop and name the file — never overwrite a file you
   could not parse**), top-level `hooks` → `PreToolUse` → one entry with a matcher naming Codex's
   file-write tool and a command hook invoking the same gate script:

   ```json
   {
     "hooks": {
       "PreToolUse": [
         {
           "matcher": "apply_patch",
           "hooks": [
             { "type": "command", "command": "bash .codex/hooks/akili-tasks-gate.sh" }
           ]
         }
       ]
     }
   }
   ```

   Same merge rules as `.claude/settings.json`: read first; abort on invalid JSON, naming the file;
   append, never clobber a foreign entry; idempotent on re-run — detect the akili command string
   before appending a second copy. Pin: <https://learn.chatgpt.com/docs/hooks> —
   `Last verified: 2026-09-16`.

**Hook trust (Codex only).** A scaffolded `.codex/hooks.json` entry is not active until the user
trusts it: tell the user to run `/hooks` in a Codex session and trust the new or changed hook — the
pinned slash-commands page: "Inspect configured hooks, **trust new or changed hooks**, or disable
non-managed hooks before they run" (<https://learn.chatgpt.com/docs/cli/slash-commands>,
`Last verified: 2026-09-17`). Non-interactive `codex exec` automation has no session in which to run
`/hooks`, so it needs `--dangerously-bypass-hook-trust` instead. Until one of these happens, the
gate is scaffolded but inert.

**Commits under the sandbox (Codex only).** `[x]` writes the gate allows still have to be committed:
Codex's default `workspace-write` sandbox protects `.git/` (a commit attempt failed live with
`.git/index.lock: Operation not permitted`, codex-cli 0.154.0, 2026-09-17), so `/akili-execute`
Step 3's commit needs an approval (`--approve-for-me` or interactive) rather than running under the
bare sandbox.

   **`apply_patch` is multi-file, and its headers can be CRLF-terminated — the parser scans every
   header, not just the first, and strips `\r` before matching (the attempt-1 defect this closes).**
   A single call can carry several `*** Update/Add/Delete File:` lines; matching only the first
   header let one naming `docs/specs/*/tasks.md` hide behind an earlier header naming something
   else, and an unstripped trailing `\r` let a CRLF-terminated header defeat the exact-match glob —
   both fell through to the path filter's `exit 0` default while genuinely writing a `[x]` with no
   PASS evidence anywhere, the silent-pass failure DD-6 exists to close. The scan checks **every**
   header before deciding: any header naming a tasks.md path routes to the evidence check (or the
   Delete-verb deny), and none of the three `apply_patch`-specific `exit 2` branches is ever
   allowed to resolve to `exit 0`.

   **Raw `PreToolUse` payload, confirmed live 2026-09-17 (codex-cli 0.154.0).** Codex's top-level
   fields are: `session_id, turn_id, transcript_path, cwd, hook_event_name, model, permission_mode,
   tool_name, tool_input, tool_use_id`.

   **A known false deny, by design.** The `new` content extraction reads every `+`-prefixed line in
   the *whole* multi-file `apply_patch` command, not just the hunk under the matched `tasks.md`
   header — so a `[x]` added to an unrelated file in the same patch call can trip the evidence
   check on a `tasks.md` write that itself added no checkbox. This is the safe direction (fail-closed
   errs toward denying, never toward the silent-allow attempt-1/2 closed), so a maintainer seeing
   this should record the PASS evidence rather than treat the denial as a script bug.

   **Denial mechanism.** The hooks page documents two ways a hook may deny: exit code `2` with the
   reason on stderr (what the script already does, unchanged from the existing Claude Code
   behavior), or a `permissionDecision: "deny"` object nested under `hookSpecificOutput` returned on
   stdout (`Last verified: 2026-09-16` — <https://learn.chatgpt.com/docs/hooks>). **Decided live
   2026-09-17 (codex-cli 0.154.0):** stderr + exit 2 is honored — Codex logged `ERROR
   codex_core::tools::router: error=Command blocked by PreToolUse hook: …` and blocked the write; the
   `permissionDecision` JSON form was not needed.

## Cursor

4. **On Cursor** (the Cursor app; for the Grok CLI see step 5)**:** Cursor imports the project's `.claude/settings.json` `PreToolUse` entry by
   default (third-party hooks page, `Last verified: 2026-10-01` — the setting *Include Third-Party
   Plugins, Skills, and Other Configs* is on by default), so write the Claude Code entry (step 2)
   first, the same as on every other host. Then **ask the user one question**: *"Is Cursor's
   'Include Third-Party Plugins, Skills, and Other Configs' setting on (its default)?"* — a UI
   setting no repository file reveals.

   - **On** → write no native entry. Two entries would run the gate script twice per write.
   - **Off** or **unknown** → merge a native entry into `.cursor/hooks.json`: top-level `version: 1`
     and `hooks.preToolUse[]` → one entry `{ "command": "bash <resolved script path>", "matcher":
     "Write", "failClosed": true }`, where the resolved script path is, in order: an existing
     `.claude/hooks/akili-tasks-gate.sh`; else an existing `.codex/hooks/akili-tasks-gate.sh`; else
     write a new `.cursor/hooks/akili-tasks-gate.sh` — never point the entry at a path that does not
     exist.

   ```json
   {
     "version": 1,
     "hooks": {
       "preToolUse": [
         {
           "command": "bash .claude/hooks/akili-tasks-gate.sh",
           "matcher": "Write",
           "failClosed": true
         }
       ]
     }
   }
   ```

   Same merge rules as `.claude/settings.json` and `.codex/hooks.json`, restated in full because a
   native Cursor file is more likely than either to already hold a foreign entry: read it first;
   if it exists but is invalid JSON, abort without writing and name the file — never overwrite a
   file you could not parse; append without clobbering any foreign `preToolUse` entry (a machine's
   own `~/.cursor/hooks.json` has been observed already holding another tool's `preToolUse`
   entries); idempotent on re-run — detect the akili command string before appending a second copy.
   `failClosed: true` means a crash, timeout, non-zero exit, or no output blocks the action instead
   of silently allowing it (<https://cursor.com/docs/agent/hooks>, `Last verified: 2026-10-01`).
   Pins: <https://cursor.com/docs/reference/third-party-hooks>,
   <https://cursor.com/docs/agent/hooks>, both `Last verified: 2026-10-01`.

**State on Cursor:** **enforced on the Cursor CLI** (observed live 2026-10-01,
cursor-agent 2026.09.26→2026.10.01: the **imported** `.claude/settings.json` entry denied a `[x]`
write without PASS and allowed it with PASS; payload `tool_input.content` = whole file; hook ran
from the project root). On a **native `.cursor/hooks.json` entry with `failClosed: true`**, the
allow path needed the `cursor_version`-gated allow output described below: empty stdout is a hook *failure* under
`failClosed`, not an allow, and the unmodified script's with-PASS write was blocked live
2026-10-01 ("…returned no output"); re-observed **allowed** on the same native entry once the
script started emitting `{"permission":"allow"}` on a Cursor payload, with the without-PASS write
still denied unaffected — **the Cursor IDE is unverified** (`UNVERIFIED — confirm at source before relying on
it`: the IDE half of the live validation was deferred). Name the
imported path's fail-open default too: Cursor's own pages state that a non-2 exit code (a crash,
timeout, or a missing `bash`) fails open on the imported entry, which is exactly why the native
fallback entry sets `failClosed: true`; a missing `jq` does not raise that exit code at all —
`tool`/`fp`/`is_cursor` come back empty, the path filter's `*) allow` exits 0 with empty stdout. On
the **imported** entry that is a silent allow (fail-open, unchanged); on the **native
`failClosed: true`** entry, empty stdout is a hook failure, so the write is blocked — reasoned from
the script plus the 2026-10-01 "returned no output" observation above, not separately observed.

   **Three of the four `exit 0` terminals route through `allow`; the final terminal inlines the same
   guarded printf ahead of the literal `exit 0`, which stays the last line.**
   (Vendor pin for the marker: hooks page, *Common schema* → *Input (all hooks)*: "All hooks receive
   a base set of fields in addition to their hook-specific fields", with the row `cursor_version` —
   "Cursor application version", <https://cursor.com/docs/agent/hooks>, `Last verified: 2026-10-01`
   — the IDE payload is documented to carry it too, not observed in the IDE.) Each prints `{"permission":"allow"}`
   on stdout when the payload carries a top-level `cursor_version` key, and prints nothing otherwise
   — so a Claude Code or Codex payload (neither carries that key) sees the exact same empty stdout as
   before this change. The reason: observed live 2026-10-01 (cursor-agent 2026.10.01-14929f9), a
   native `.cursor/hooks.json` entry with `failClosed: true` treated the script's empty-stdout
   `exit 0` as a hook **failure**, not an allow, and blocked the write — "Tool blocked because this
   hook is configured to fail closed (block when it fails). Hook "bash
   .claude/hooks/akili-tasks-gate.sh" returned no output." The deny path (`exit 2` + stderr) was
   unaffected on that same entry. Emitting the JSON only for Cursor payloads closes that gap without
   touching what Claude Code or Codex ever see on stdout.

   **Cursor's denial and allow paths — both confirmed, allow path entry-dependent.** The
   third-party hooks page states plainly: "Exit code 2: Block the action" — so the denial side of
   this gate is confirmed on both the imported and the native entry (`Last verified: 2026-10-01`;
   `exit 2` + stderr denied on both, cursor-agent 2026.09.26 and 2026.10.01-14929f9). The allow side
   is **entry-dependent**: observed live 2026-10-01, on the **imported** `.claude/settings.json`
   entry an empty-stdout `exit 0` passed (fail-open semantics) — the write landed, no JSON output
   needed. On a **native `.cursor/hooks.json` entry with `failClosed: true`**, the same empty-stdout
   `exit 0` is read as a hook **failure**, not an allow, and the write was blocked: "Tool blocked
   because this hook is configured to fail closed (block when it fails). Hook "bash
   .claude/hooks/akili-tasks-gate.sh" returned no output." So the script now emits
   `{"permission":"allow"}` on every allow terminal when the payload carries a Cursor-only marker
   (`cursor_version`) — re-observed **allowed** on the same native entry after the change (a
   with-PASS write landed on disk), with the without-PASS write still denied on that entry
   unaffected (deny never depended on stdout).

## Grok CLI

5. **On the Grok CLI:** write the Claude Code entry (step 2) and the script it names, and no other
   entry. Grok runs the project's `.claude/settings.json` `PreToolUse` hooks, so write **no
   `.cursor/hooks.json` for the Grok CLI**; that file is written only for a Cursor app, by the
   question in step 4. Tell the user that Grok runs project hooks only in a trusted folder (run
   `/hooks-trust`). On Windows, a bare `bash` command may run in WSL or not at all; Grok's setting
   `GROK_SHELL=bash` runs it under Git Bash. The hook on Grok for Windows is unverified.

   **A Grok payload** (top-level `hookEventName`) never reaches those branches. It has two `exit 0`
   through `allow` — the normalized path is not a spec's `tasks.md`; or the edit is allowed by the
   shared evidence check (no new `[x]`, or a `PASS` on disk) — and eight `exit 2`: no file path
   under the keys in the table below; a path that cannot be found (empty, or still relative after
   joining the payload's `cwd`, a drive letter without a slash on another drive included);
   truncated input; `search_replace`/`StrReplace` without both
   strings; `write`/`Write` without `content` or `contents`; any other tool name (`hashline_edit`
   and `EditNotebook` included); a missing `execution.md`; or an `execution.md` with no `PASS`.

## Host-data table

   **Every reachable terminal branch, and which one a `docs/specs/*/tasks.md` write lands in:**
   for Claude Code, Codex and Cursor payloads, four `exit 0` — no header in an `apply_patch` command names a tasks.md path at all; the resolved
   path is outside `docs/specs/*/tasks.md` (non-`apply_patch` tools); the edit adds no new `[x]`;
   `execution.md` already shows a `PASS` — and eight `exit 2`, all fail-closed: a `Write` to a
   tasks.md path whose payload carries neither `.tool_input.content` nor `.tool_input.new_content`;
   an `apply_patch` call with **neither** `.tool_input.file_path` **nor** `.tool_input.command`; an
   `apply_patch` command with no recognized `*** Update/Add/Delete File:` header at all; an
   `apply_patch` command where **any** header matching a tasks.md path is a `*** Delete File:`
   (deletion is an unsupported verb — there is no new content to check); an `apply_patch` call that
   resolved a tasks.md path directly from `.tool_input.file_path` with an otherwise-empty
   `.tool_input.command`; a tool name the host-data table below does not recognize; a missing
   `execution.md`; or an `execution.md` with no `PASS`.

   The path is judged by the file it names: a `file://` URL (with `%XX`), backslashes, a Windows
   drive, `~/`, a path relative to the session's folder, `.`, `..` and doubled slashes are all
   normalized as text, and `docs/specs/*/tasks.md` is matched in any letter case. A raw `?` or `#`
   in a `file://` URL gives two readings, cut and uncut, and each one that is a spec's `tasks.md`
   must pass. Links are not followed.

   **Host-data table** (tool names and payload paths the script reads):

   | Host | Matcher / tool name | Path to the target file | Path to old/new content |
   |---|---|---|---|
   | Claude Code | `Edit`\|`Write` | `.tool_input.file_path` | Edit: `.tool_input.old_string` / `.tool_input.new_string`; Write: current file on disk / `.tool_input.content` |
   | Codex | `apply_patch` (confirmed live 2026-09-17, codex-cli 0.154.0 — the hooks page: "file edits performed through `apply_patch`") | No `.tool_input.file_path` field (confirmed live) — parsed from **every** `*** Update/Add/Delete File: <path>` header line inside `.tool_input.command`, which carries an **absolute** path (a single call can carry several; CRLF-terminated headers have their trailing `\r` stripped before matching) | `.tool_input.command` carries the entire patch as one string, not discrete old/new fields (confirmed live); added lines are `+`-prefixed hunk lines |
   | Grok CLI | `search_replace`\|`StrReplace`, `write`\|`Write` (the `.claude/settings.json` matcher `Edit\|Write` reaches them through Grok's tool aliases) | First of `.resolvedPath`, then `.tool_input.file_path`, `path`, `target_file`, `target_notebook`; relative to `.cwd` | `search_replace`: `.tool_input.old_string` / `.tool_input.new_string`; `write`: current file on disk / `.tool_input.content` or `contents`. The default toolset's key names are `UNVERIFIED — confirm at source before relying on it`; an unknown key is denied, never passed |
   | Cursor | `Write` (Cursor maps `Edit`→`Write` on import; native edits also arrive as `Write`) | `.tool_input.file_path` | Old content = the current file on disk; new content = `.tool_input.content` — observed live 2026-10-01 (Cursor CLI): an Edit-mapped `Write` carries `file_path` + `content` = the whole post-edit file; `new_content` never appeared; the script's `content // new_content` chain takes the first branch |
