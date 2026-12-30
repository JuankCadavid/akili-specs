# Design: Known errors, round 4

**Small corrections at each root cause: two helpers in the CLI, one path step in the gate, three text corrections in the bridge, and the pending lessons as short rules. No new command, file format or gate.**

| Field | Value |
|---|---|
| Spec Path | `bugfix/known-errors-round4` |
| Phase 2 gate | auto-approved (pre-approved mode), 2026-12-30; two blind judges, `fixed, not re-judged` (see `judgment.md`) |
| Interaction cases | n/a — no UI |
| Blocks with no content | Data model, API, frontend: n/a |

## 1. Decisions

| ID | Decision | Reason and rejected option |
|---|---|---|
| DD-1 | One helper builds the text after `akili doctor --tool ` for every hint, from the resolved tool and `args.local` | Three call sites had the same defect, and a fourth, the Grok Bot recovery text, lost its root flags. Patching each string would let the next one drift |
| DD-2 | Target flags are named in words, never rebuilt | Rule DD-9 of `install-stale-skills`: rebuilt paths need quoting per shell |
| DD-3 | The local-install notice appears only when entries are missing | On a healthy run it would be noise, and this repository itself looks like a local install |
| DD-4 | The gate tests the raw path first, as today. Only a path the raw test does not match goes through `normalize_path` | Today's decisions cannot change, and a normal edit pays nothing |
| DD-5 | Letter case is ignored on the normalized path | macOS and Windows open the same file. The Grok rules already do this. On Linux a folder named `Docs/Specs` is gated too: the safe direction |
| DD-6 | A dangling link is removed only as an AKILI-named entry, never as a root folder | The link holds no file. A root link shows an intent, such as an unmounted disk |
| DD-7 | The bridge follows the launcher's version rule for the skill's `bin/` and the home engine | Rejected: keep pinning any version and record the difference. An old engine then serves newer skill text and lacks its verbs |
| DD-8 | Lessons go into files read on a trigger. Two go into an always-loaded place: one bullet in `/akili-specify` Step 2.2 and one rule in the personas | The personas have no trigger, and a state that waits can appear in any design |
| DD-9 | On HALT: record and ask first, restore after the answer | See *Reversion challenge* |
| DD-10 | Kaizen items for `AGENTS.md`, `coverage.md` and the digest are applied on `kaizen/apply-2026-12-30`, cut from `origin/dev`, in its own worktree | The project forbids those edits on a spec branch. Apply Mode asks before it applies another spec's items. JC's brief is that approval: "fix every real one [...] 7. Pending kaizen lessons in docs/specs/kaizen/" |

**Reversion challenge (DD-9).** Today a HALT restores the tree before it asks. The cheapest objection: the user may find broken code in the tree. Answer: the HALT block lists the files and the tree state, the user chooses in the same message, and an early restore destroyed work that "one more attempt" needed (`changes/design-template-and-pre-review-checks` P2). The stop itself, the pathspec rule and "never restore unattributed paths" stay.

## 2. Premise Ledger

14 rows: 14 verified, 0 `UNVERIFIED`. Verified at `0f2051d`.
Blast-radius triggers: `live-path` (P-1, P-4), `shared-state` (P-2, P-5), `consumer` (P-9, P-10).

| # | Claim | Class | Citation as run → result | Verified at | If false | Settled by |
|---|---|---|---|---|---|---|
| P-1 | The repair hint uses `args.tool` | live-path | `grep -n 'akili doctor --tool ${args.tool} --fix' bin/akili.js` → 1 hit, in `runDoctor`, called from `main` for `doctor` without `--agents` | 0f2051d | DD-1, High | — |
| P-2 | Two more sites build a verify hint, both through `doctorHintFor` | shared-state | `grep -c 'akili doctor --tool ${doctorHintFor(h, args)}' bin/akili.js` → 2 (`runUpdate`, `runInstall`) | 0f2051d | DD-1, High | — |
| P-3 | `update` always forces | other | `grep -n 'args.force = true' bin/akili.js` → 1 hit, in `runUpdate`, before `runInstall(args)` | 0f2051d | FR-6, High | — |
| P-4 | Only the Grok block normalizes a path | live-path | `grep -n 'normalize_path "' .claude/skills/software-architect/references/akili-tasks-gate.sh` → 1 hit, inside `judge()`, reached only when `is_grok` is set | 0f2051d | DD-4, High | — |
| P-5 | `ensureDirectory` decides with `existsSync`, which follows links | shared-state | `grep -n 'if (fs.existsSync(dir)) return;' bin/akili.js` → 1 hit. Reached from `copySingleFile` and `copyDirectoryContents`; `copyPlugins` calls it too and writes through `copyPluginTreeSync`; the plugin repair writes through `copyPluginAbsentSync`, which uses `lstat` | 0f2051d | FR-4, High | — |
| P-6 | Grok Bot already clears an entry that is not a folder | existence | `grep -c 'clearNonDirectoryEntry(' bin/akili.js` → 3: the definition, the install loop, `checkOwnedEntry` | 0f2051d | FR-4 reuse, Low | — |
| P-7 | The launcher uses the home engine only at the pinned version | other | `grep -c 'skipping $home_bin: it reports engine' .claude/skills/impeccable/scripts/impeccable` → 1 | 0f2051d | DD-7, High | — |
| P-8 | The launcher exits 127 for a bad `IMPECCABLE_BIN` | other | `grep -c 'refusing to fall back' .claude/skills/impeccable/scripts/impeccable` → 2, each followed by `exit 127` | 0f2051d | FR-3, High | — |
| P-9 | Tests that pin text changed here | consumer | `grep -ln '"1.10"\|version is 2.6\|Unevaluated (engine not available)' test/*.js` → `full-loop-perf-round3-handoff`, `impeccable-bridge`, `modern-web-guidance` | 0f2051d | Task scope, Low | — |
| P-10 | Rewritten lines of the two trimmed commands need a recorded reason | consumer | `grep -c 'INTENDED_REWRITES' test/trim-commands.test.js` → 5; the list is `test/fixtures/trim-base/rewrites.json` | 0f2051d | Task scope, Low | — |
| P-11 | The budget already counts branch lines | existence | `grep -c 'Count the added lines from .git diff --numstat <base>.' .claude/commands/akili-execute.md` → 1 | 0f2051d | Closes `modern-web-guidance` P1, Low | — |
| P-13 | The recovery text of `installTool` names Grok Bot commands without root flags | shared-state | `grep -c 'To recover: restore the record; or run' bin/akili.js` → 1 | 0f2051d | DD-1, High | — |
| P-14 | Persona fixtures hold copies of the current template sections | consumer | Judge A, scratch copy with the two `implementer.md` edits: `node --test test/agents-doctor.test.js test/persona-digests*.test.js` → 61 pass, 5 fail | 0f2051d | T4 scope, High | — |
| P-12 | The attempt rule names `MISMATCH`; the list in *Runtime-failure fallback* does not | existence | `grep -n 'an Implementer-reported verification failure (implicit FAIL), a Reviewer' .claude/commands/akili-execute.md` → 1 hit, without `MISMATCH` | 0f2051d | FR-5, Low | — |

## 3. CLI (`bin/akili.js`)

### 3.1 Hints (FR-1)

- `doctorHintFor(h, args)` returns, for every value but `grokbot`, the tool value plus ` --local` when `args.local`.
- The recovery text in `installTool` builds its `doctor` and `install … --force` commands with `grokbotCommand` and this run's roots.
- `runDoctor` replaces its single `args.tool` line by one repair command per value of `verifyHints(<tools with missing > 0>)`, each ending in `--fix`. One value keeps today's sentence. Several are listed one per line, in the style of the install hint.
- `args.customTargets` is true when `--target` or any `--*-target` flag except the two Grok Bot ones was given. Then each block of suggested `akili doctor` commands is followed by: `(add the same target flags as this run)`. Grok Bot commands already carry theirs.
- The `akili update` line of `runDoctor` gains `(with the same --tool, --local and --target flags as this run)` when `args.local` or `args.customTargets` is set.
- **Local notice**, when `!args.local && !args.customTargets` and a tool has missing entries: for each such tool, except `grokbot`, resolve its roots as `--local` would and call `isToolInstalled`. Skip it when the local roots equal the checked ones, or when the only evidence is a shared skills folder that was checked. Print one line: `A project-local install was found in this folder and was not checked: <tools>. Check it with akili doctor --tool <x> --local.`, one command per `verifyHints` value. The local roots come from one table that `getArgs` also uses.

### 3.2 Entries that are not folders (FR-4)

`blocksFolder(p)`: an entry exists at `p` (`lstat`) and does not lead to a folder. `isDanglingLink(p)`: a link whose target does not exist.

| State at the entry folder | `install` | `install --force`, `update` | `doctor` | `doctor --fix` |
|---|---|---|---|---|
| absent | install | install | MISSING | FIXED |
| folder, or link to a folder | as today | as today | as today | as today |
| dangling link, skill | skip, `differs` (today) | replaced (today) | MISSING | link removed, FIXED |
| dangling link, command folder | skip, `(differs: SKILL.md)` | link removed, installed | MISSING | link removed, FIXED |
| dangling link, plugin folder (Claude) | as today | as today | MISSING | link removed, FIXED |
| file, or link to a file, skill or plugin | skip (today) | replaced (today) | MISSING | kept, `MISSING … (not repaired: something else is at its path in <root>)`, the run goes on |
| the same, command folder | skip, `(differs: SKILL.md)` | replaced | MISSING | the same as above |

- `install` and `update` with `--dry-run` remove nothing and report what they would do.
- A repair reports `FIXED` only when `doctor` would now find the entry; otherwise the line is `MISSING` with the reason. A tool with a discovery folder (Antigravity) is judged by it alone, as today: a broken link in another of its folders is replaced when that entry is repaired, and is not reported by itself.
- Grok Bot keeps its own branch, and vendored skills keep their foreign rule on `install` and `update`.
- Entry folders are cleared, kept or skipped **before** anything is copied into them.
- **Root folder.** At the start of `installTool`, and of `doctorTool` with `--fix`, each folder that the run writes into (commands, skills, resources) is checked: a dangling link at that folder or above it ends the run through `fail()`. The check never looks at an entry folder: `<link> is a link to a folder that does not exist (<target>). Restore the target or remove the link, then run again.` It also applies to `--dry-run`. `doctor` without `--fix` reports the entries as `MISSING`, as today.

### 3.3 Help (FR-6b)

`--force` reads `With install: overwrite existing files (update always does)`, and the `akili update --tool both --force` example loses its flag.

## 4. Gate (`akili-tasks-gate.sh`) (FR-2)

1. `tool` is read through `field`, and `file_path` loses one trailing CR and no other, so a CRLF `jq` on Windows does not hide a match and a CR inside a name still names its own folder.
2. `gate_path <path>` prints the path to judge, or nothing when it is out of scope:
   - the raw path matches today's two patterns → the raw path, unchanged;
   - otherwise normalize it with `normalize_path`, using the payload's `cwd`, or `$PWD` when it has none. When that fails, fold the raw text with `fold_path` after turning `\` into `/`;
   - the lower-case form of the result matches `*/docs/specs/*/tasks.md`, `docs/specs/*/tasks.md` or `[a-z]:docs/specs/*/tasks.md` → the result; else nothing.
3. Claude and Cursor use it on `file_path`.
   Codex: today's pass over the raw headers runs first and unchanged, so nothing denied today is allowed. Then every header that `gate_path` puts in scope is judged by itself: a delete denies; otherwise `new` is the added lines of that file's own section, and the evidence of its own spec is checked in a subshell, as the Grok block does. One denial denies the patch.
4. An empty result allows, as today. The rest of the script (content extraction, evidence check, Grok block) does not change.

Not followed: symbolic links, as for Grok. The header comment says so. The two "refreshing an old script" passages (`constitution-hooks.md` *Common*, `docs/commands/akili-constitution.md`) name this gap as a reason to refresh.

| Input | Before | After |
|---|---|---|
| Raw match, `..` inside it included | gated | the same path, the same decision |
| An inner `/./`, `//`, `\`, other letter case, relative with `cwd` in `docs/` or in the spec folder | allowed | gated |
| A patch that adds `[x]` for spec a (no PASS) and then touches spec b (PASS) | allowed | denied |
| No `file_path` and not a patch | allowed | allowed |
| Drive-relative path on another drive | allowed | gated when its text ends in the pattern; no evidence is readable there, so it is denied |

## 5. Bridge and docs text

### 5.1 `impeccable-bridge/SKILL.md`, version 2.7 (FR-3)

Step 0.2, after "exits `0` (on Windows the candidate name carries `.exe`).":

> **Version.** Locations 2 and 3 count only when that version equals the skill's `scripts/VERSION`, as in the launcher; with no such file, any version counts. Record one that does not match as `skipped (<path>, engine <version>)` and go on: never delete or replace it without the user's yes. Locations 1 and 5 count at any version, but a `PATH` entry that is the same file as location 3 follows location 3.

Step 0.4, after "(this call is the download)": `, with an `IMPECCABLE_BIN` that did not answer unset for it,`.

Step 0.3, Step 0.4 and the engine-state table say that a candidate "counts" where they said it "answers" or was "found", so a skipped engine is never pinned and leads to `consent needed`.

Skill-root table: `./.agents/skills` joins the project cell of Antigravity, and the Codex row reads `Codex, Cursor, Grok CLI`.

`evaluation-gate.md`, row `127`:

> `Unevaluated (engine not available)`: no engine ran. None was found, `IMPECCABLE_BIN` names a file that cannot run or this launcher itself, or the download failed or was refused. Quote the first stderr line; never a pass

`docs/skills/impeccable-bridge.md` states the version rule and the causes of 127 in its engine part.

### 5.2 `akili-execute.md`, *Runtime-failure fallback* (FR-5)

"an Implementer-reported verification failure (implicit FAIL)," becomes "an Implementer-reported verification failure or a re-run `MISMATCH` (both implicit FAILs),".

### 5.3 `docs/cli.md` (FR-6)

- Option row: `--force` | install | Overwrite existing files. `update` always overwrites, with or without it.
- Safety rules: "`update` always replaces installed files with the packaged ones, so local edits to them are lost. It leaves alone what `install --force` alone can take over: foreign Grok Bot entries and a vendored skill that is not AKILI's copy."
- Examples: `akili update --tool claude`, `--tool opencode`, `--tool both`, `--tool antigravity --skills-only`. The paragraph after them speaks of `install`, and says that `npx akili-specs update` only prints how to install.

## 6. Lessons as rules (FR-7)

### 6.1 `specify-modes.md`, *Rules Text*, appended

> - **An exception updates its default.** When the design adds an exception to a rule, search the rule's file, the other commands and skills, and the docs for every sentence that states the default ("always", "never", "every", "only", "first", "ask", "offer", "menu"). List each hit in the design. Give it the exception, a pointer to it, or the reason it needs none.
> - **A narrowed check is walked.** When a rule that forces a check is narrowed, walk each item of the old rule as added, changed, removed and "no reader yet", and write the new answer. At the gate, name every item whose answer changes.
> - **A rule that reads an earlier result** is walked at attempts 1, 2 and 3, and names who writes the value it reads.
> - **A new check is complete** when the design states its set-up, run, outcomes, record and restore steps, and who sees the diff after it.
> - **An obligation has a reader.** For each obligation placed in a shared reference, name the command step that reads that section and the input the check needs.
> - **Moved text.** For each moved line, record whether the normal path needs it. If it does, the line stays, or its read trigger is the normal path. List every phrase that points at it by name, position or number ("below", "step 3"), and check that a reader reaches the target from there. The Reviewer checks both.
> - **An adapted workflow** quotes each source step's name and number, and says whether it runs before or after implementation.
> - **One definition.** When rules are added to more than one file, the last rules task lists each new rule with the one sentence that defines it and reads every other mention against it. Two that disagree are a FAIL.
> - **An ordered outcome table** is never restated in prose. A docs page points to it and says only what each outcome costs.

### 6.2 `specify-premise-ledger.md`

- `consumer` row, appended: "When the change alters packaged data or a format that the tool has already written into users' projects, add a row for that deployed state: run the new version over output of the last release and record what a plain re-run does to it."
- Rule (f), before its falsifier: "A row about a value the other side negotiates or echoes (a protocol version, a locale, a format) quotes the value sent, and is run with at least one other valid value and one invalid value."
- *Citation rules*, new (g): "**Claimed saving.** A figure for context, time or cost cites, for each part and on both sides, the rule or record that puts it there. It gives the added cost per session and role, every reader that loads the new text, and the break-even point. **Falsifier:** a base charged for a file no rule loads."

### 6.3 `specify-verification.md`

- *Falsifiability* item 7, appended: "A rule with several members (a compound condition, a list of protected fields) gets one mutation per member: one that breaks them all proves only the first assertion it meets."
- Item 1 says "revert the change or apply the named mutation": it gains "(rules text: item 10)".
- Item 9 states the default "one falsifier per non-trivial invariant", so its last sentence becomes: "An enumeration-wide falsifier (item 7) still runs on every member, and a rules-text one (item 10) on every obligation."
- New item 10: "**Rules text** — when a task's tests pin rules text, its `Falsifier` is one inversion or deletion per obligation, all run by one script. Restoring the old text is not a falsifier. A needle holds the condition, the verb and the negation, and is read from the section that owns the rule."
- *Falsifiability*, appended (*Bundling* is read only when set-up work is joined or split): "**Pilot first.** When a spec has a pilot run and a fixed coverage list (types, services, endpoints), the pilot's read-only discovery runs before the tasks that implement the list, and the list is amended from what it finds."
- *Bounded interaction*, appended: "**Drawn overlays and graphs.** A rule that positions an overlay (panel, tooltip, label) is probed, read-only, over every view it applies to, on the real data, before the design gate. The design records how many views hold, and one that fails is a design defect. When every node of a data graph must be reachable by keyboard, the design names the key map and records a walk from the first state over the real data that reaches every node."

### 6.4 `akili-specify.md` Step 2.2, new bullet after *Clause walk*

> - **A state that waits names its exit.** For each state such as pending, blocked or not cleared, state who acts, where the result is recorded and which later step reads it, and walk one item from entry to exit.

### 6.5 HALT (DD-9)

`execute-exceptions.md`, *HALT*, in this order: (1) mark the task `[~]`; (2) append the `## HALT` block with today's fields, the tree state from the table, and the paths a restore would touch; (3) present the blocker and ask, with the task's edits left uncommitted; (4) restore only when the user chooses to stop, going on to another task included, or to start over, never before another attempt that the user grants, a waiver or a Pivot: **read the tree state again first**, because it may have changed during the question, and ask again when it now holds changes the block does not list. Use today's table, but **a restore never touches this spec's folder**, which now already holds the `[~]` and the block (*Clean* row: `git restore -- . ':(exclude)docs/specs/<spec-path>'` and `git clean -fd -e docs/specs/<spec-path>`); then `git status --porcelain`, and add the restore and its pathspec to the block; (5) do not advance. With no answer, or in a new session, the edits stay and the block says so; the next session asks before it restores. The table, the residual note and the list of fields stay word for word where the order does not touch them. `akili-execute.md` Step 4 already has this order: it gains "after the answer" beside its rule on restoring. `docs/commands/akili-execute.md` *Rollback by tree state* says the same.

### 6.6 Personas and judges

- `leader.md` (*delegation*), `implementer.md` (*verification*), `tester.md` (*prove-behavior*): "**Undo a deliberate mutation** (falsifier, red run) only from a byte copy taken just before it (`cp`, then `cmp`), or mutate a scratch copy; never with `git checkout` or `git restore` on a path that holds uncommitted task edits."
- `tester.md` (*prove-behavior*): "A test for a pointer (link, owner, section name) also asserts that the target holds the rule it is cited for."
- `implementer.md`: "or **60 tool calls**, by your own count" becomes "or **60 tool calls** by the host's count, which is about **45** by your own". The *Spawn budget* line of `akili-execute.md`, which copies the bound to a non-host worker, says the same. The persona fixtures that copy a current section are regenerated with the edit.
- `judgment-day`, Hard Rules, version 1.11: "For each rule that turns a safety check off, judges describe a dangerous system that shows the same signals. If one exists, the rule needs a positive statement, not a hint, and its absence is a finding."

### 6.7 Where each `upstream` item goes

| Item | Rule |
|---|---|
| full-loop-perf-round2 P1; model-routing-remote-sync P1 | 6.3 item 10; item 7 |
| full-loop-perf-round2 P2 | 6.1 earlier result |
| full-loop-perf-round3 P1; full-loop-performance-regression P1 | 6.1 exception |
| full-loop-performance-regression P2 | 6.1 new check |
| akili-finops P1 | 6.3 *Falsifiability* |
| akili-flow-interactive P1, P2 | 6.3 *Bounded interaction* (read at Step 1.2, before the design gate) |
| context-loading-policy P1; trim-loop-context P2 | 6.2 rule (g) |
| context-loading-policy P2 | 6.6 tester |
| design-template-and-pre-review-checks P1; P2 | 6.1 ordered table; 6.5 |
| model-routing-2026-12-rebaseline P1; model-routing-mcp-endpoint P1 | 6.2 |
| modern-web-guidance P1 | Closed as superseded: P-11 |
| modern-web-guidance P2 (gitignored `.agents/leader.md`) | Closed as superseded by the `leader.md` template rule of 6.6 |
| streamline-gates-reviews P1, P2 (upstream report of 2026-12-26) | 6.3 item 10; 6.1 one definition |
| modern-web-guidance P3; P4 | 6.6; 6.1 adapted workflow |
| pre-deploy-security-gate P1 | 6.4 |
| quick-routing-and-lite-profile P1; P2 | 6.1 obligation; 6.6 judges |
| trim-commands-and-review-intensity P1; P2 | 6.1 moved text; narrowed check |
| trim-loop-context P1 | 6.1 moved text |
| cursor-install-target P2 (a persona edit) | 6.6 implementer |

## 7. Exception sweep (rule 6.1 on this spec)

| Default sentence | Action |
|---|---|
| `specify-verification.md` items 1 and 9; `docs/commands/akili-specify.md` *One run each* | Updated (6.3) |
| `akili-execute.md` *Spawn budget*, "**60 tool calls**" | Updated (6.6) |
| `execute-exceptions.md` HALT step 1, "Do not leave broken code for the user to clean up" | Kept, for the restore after the answer |
| `docs/commands/akili-execute.md`, "On HALT, a clean tree gets a full restore" | Updated (6.5) |
| `docs/cli.md`, the lines of 5.3; `printHelp` | Updated |
| Bridge Step 0.3, "note a version different from `scripts/VERSION`" | Kept: true for locations 1 and 5 |
| `implementer.md`, "whichever comes first" and the *Call bound* row | Kept: they name no number |

## 8. Budget

| Row | Estimate |
|---|---|
| Tasks | 5 |
| Authored lines | 300 |
| Review rounds | 9 |
| Test lines | 800 |
| Prose lines | 90 |
| Copied lines | 0 |
