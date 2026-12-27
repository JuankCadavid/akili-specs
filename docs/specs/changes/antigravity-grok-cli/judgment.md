# Judgment: Antigravity wrappers and discovery, first-class Grok CLI

| Field | Value |
|---|---|
| Target | `proposal.md`, `requirements.md`, `design.md` at `9ace2bd` |
| Date | 2026-12-26 |
| Judges | Two blind, read-only, on `sonnet`; the design was written on `opus` |
| Round 1 | **NOT APPROVED** by both |
| Confirmed severe (both judges) | 4: C-1 to C-4 |
| Severe from one judge, then checked at source | 3: S-1 to S-3, all correct |
| Contradictions between judges | 0 |
| Owner's choice, 2026-12-26 | "Fix and re-judge" |
| Re-judgment 1 | `d5a82cf`: Judge B approved, Judge A not, on one severe finding (N-1) |
| Re-judgment 2 | `7223af9`: both judges, one severe finding (M-1) |
| State | **JUDGMENT: ESCALATED ⚠️** after both fix rounds, then closed by the owner on 2026-12-26 with "Fix and finish": `fixed, not re-judged` — M-1 (severe), M-2 to M-7 |
| Check of the last fix | The order in §7.5 step 2, simulated on 27 paths: 22 notations of a spec's `tasks.md` recognized, 5 other files left alone. A simulation in Node, not the bash script; task T6 has to prove the script |

## Round 1: severe

| ID | From | Finding | Checked by the orchestrator | Proposed fix |
|---|---|---|---|---|
| C-1 | J4, F1 | The gate script allows a grok edit that adds an `[x]` when the path arrives under a key other than `file_path`. P-11 said it denies | Shipped script, key `path`: exit 0 for `search_replace` and `write`. Key `file_path`: exit 2 | For grok's tool names read `resolvedPath`, `file_path`, then `path`, joined to `cwd`; deny when no path is found. P-11 becomes High |
| C-2 | J1, F2 | The Reviewer borrows only from the T3 list, which holds one Hydrogen id and no Helium. Neon + Helium medium + Hydrogen medium gets no Reviewer, and the "add a model" advice does not work | `deriveTiers` on that roster: T3 Neon, `ok`, no T3 candidate with a tier value | Borrow from T3 candidates first, then from any roster model whose tier value differs from the Implementer's |
| C-3 | J3, F3 | A local Antigravity install makes AKILI detect Codex too | `doctor --local` in a scratch project with only Antigravity files plus one command in `./.agents/skills`: `Auto-detected … antigravity, codex` | Codex's check treats an Antigravity install that writes the shared folder as a sibling; test and ledger row |
| C-4 | J5, F4 | Consumers missing from §13.1: `docs-overview.test.js` (no "grok" anywhere in `bin/routing.js`), texts that say six targets, `docs/README.md`, `routing-remote.test.js` (revision), and `/akili-audit`, which would report the new wrappers as contradicting the registry | Each file read; `akili-audit.md`, *Model Registry Drift* | Add them to §13.1 and the tasks; teach the audit the FR-1 rule |
| S-1 | J2 | FR-1 says the other three wrappers are always written, but a host with no possible T2/T3 split writes none | Neon + Helium high, and Helium only: `unsatisfiable` | Keep today's whole-host skip and narrow the clause to hosts where T2 and T3 resolve |
| S-2 | J6 | FR-5 asks for a doctor environment row for `grok`; the design has none | Search of `design.md` | Add the row, never affecting the exit code |
| S-3 | F5 | No premise covers whether grok honors `model:` in an agent file, on which FR-7's separation depends. A grok setting can make subagents inherit the parent's model when every model offered is from xAI | `~/.grok/docs/user-guide/16-subagents.md`, *Model Selection by the Agent*. It does not say what happens to agent files | High `UNVERIFIED` row, a live-validation item, and a docs caveat |

## Round 1: warnings and suggestions

Recorded as `info`; each has a small design edit that would travel with the fixes above.

| ID | Finding |
|---|---|
| J7, F6 | Relative paths can miss the gate's path match (covered by C-1's fix) |
| J8 | grok's optional `hashline_edit` tool is denied even without a new `[x]` |
| J9 | No ledger rows for: the Cursor preset is not the default; the packaged ids come from `grok models`; grok reads `~/.agents/skills`. Project hooks need folder trust |
| J10, F8 | The clause walk skips FR-5, FR-6, FR-11 and parts of FR-2 and FR-10; no design row for Step 8F on grok |
| J11 | Today's published registry (revision 1) loses to the packaged revision 2, so the test needs a newer five-host file |
| J12 | The fallback to a persona prompt must be per role, since only the Reviewer may be missing |
| F7 | Doctor's stale-skill `--fix` also deletes from skill folders and must skip the shared one |
| F9 | The CLI suggestion needs the dash form the wizard splits on |

## Re-judgment 1 (`d5a82cf`)

All seven round 1 findings are resolved, except the part of C-1 that N-1 describes. Both judges simulated the borrow rule over 4,095 rosters: no collision, no failed advice.

| ID | From | Severity | Finding | Checked | Fix round 2 |
|---|---|---|---|---|---|
| N-1 | A | severe | `docs/./specs/…` and `docs//specs/…` still pass the gate | Shipped script: exit 0 for both, exit 2 for the plain path | Full normalization, letter case included (§7.5 steps 2 and 3) |
| N-2 | A, B | warning | A `--commands-only` local install still makes Codex detected | Code read | Antigravity's own command folders count as evidence |
| N-3 | A, B | warning | Windows, `file://` and `~` paths were treated as relative | `10-hooks.md` | Same normalization |
| N-4 | A, B | warning | P-21 cited this repo's fixtures | Vendor pages read | Citation replaced |
| N-5 | A, B | warning | `CONTRIBUTING.md` and two test titles missing from §13.1 | Search rerun | Added |
| N-6 | A, B | suggestion | P-11 wording | `10-hooks.md` | Corrected |
| N-7 | B | warning | P-18 softened the source | `16-subagents.md` | Quoted |
| N-8 | B | suggestion | Reviewer value when the T2 pick has no tier value | Design text | Stated |

## Re-judgment 2 (`7223af9`)

N-1 to N-8 are resolved on macOS and Linux. What is left concerns Windows paths and encoded URLs in §7.5 step 2.

| ID | From | Severity | Finding | Proposed fix |
|---|---|---|---|---|
| M-1 | A, B | severe | Backslashes are converted in the path but not in `cwd`. On Windows, a session started in `docs/` or below that names a relative path can add an `[x]` without `PASS`. Both judges assume, without having seen it, that grok sends a `cwd` with backslashes | Convert backslashes in `cwd` and the home folder too, before joining; one test |
| M-2 | A, B | warning | The `%` denial comes before the scope check, so it blocks edits of other files, for example in a project folder with a space | The denial is gone: the script decodes `%XX` |
| M-3 | A, B | warning | `file:///C:/…` and `\\server\share` paths are denied even with `PASS` | Drop the slash before a drive letter; keep a leading `//` |
| M-4 | A | warning | On Windows a bare `bash` hook command may run in WSL or not at all | Mark Windows as unverified in the docs, with grok's shell setting |
| M-5 | B | warning | §13.1's six-target search matches files the row does not mention | List them as also matched |
| M-6 | B | warning | §7.5 mentions a follow-up list that does not exist | Name it in `tasks.md` |
| M-7 | A | suggestion | `file://localhost` must be tried before `file://` | State the order |

## Reversion challenge

| Reverted behavior | Outcome |
|---|---|
| Doctor accepts a workflow file as an installed command | No test breaks. Old `--local` installs, and users who deleted their `config/skills` copies, will see `MISSING`. The design must say that a custom target uses its own `config/skills` |
| A Helium T1 pick writes a `pro` Leader | `test/routing.test.js` expectations change. An existing Leader file is kept and reported as drift |
| `HOST_KEYS` never holds a Grok host | Two assertions need narrowing to `grokbot`: `docs-overview-contract.test.js` and `docs-overview.test.js` |
