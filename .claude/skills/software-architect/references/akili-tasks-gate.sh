#!/bin/bash
# AKILI guardrail: a task cannot flip to [x] without Reviewer PASS evidence
# in the same spec's execution.md (evidence before checkbox).
# Scaffolded by /akili-constitution Step 8F. PreToolUse hook — Claude Code, Codex,
# the Grok CLI (through the .claude/settings.json entry), and (imported, or via a
# native entry) Cursor; the host-data table below names their tools and payload paths.
# A tasks.md path is read as text: ".", "..", doubled slashes, "\", letter case
# and a relative path give one answer. Symbolic links are not followed.
input=$(cat)
# A Cursor payload carries a top-level "cursor_version"
# key that Claude Code and Codex payloads never carry. allow() emits
# {"permission":"allow"} ONLY when that marker is present, so a native
# .cursor/hooks.json entry with failClosed: true (which reads empty
# stdout as a hook FAILURE, not an allow -- observed live 2026-10-01) sees
# a real allow response, while Claude Code and Codex keep getting empty
# stdout exactly as before.
is_cursor=$(printf '%s' "$input" | jq -r 'if has("cursor_version") then "1" else "" end')
allow() { [ -n "$is_cursor" ] && printf '%s' '{"permission":"allow"}'; exit 0; }
# The [x] count and PASS check, shared by every host: it reads old, new and fp,
# denies with exit 2, allows when no [x] is added, else returns.
count_x() { printf '%s' "$1" | grep -o '\[x\]' | wc -l | tr -d ' '; }
check_evidence() {
  [ "$(count_x "$new")" -le "$(count_x "$old")" ] && allow
  exec_md="$(dirname "$fp")/execution.md"
  if [ ! -f "$exec_md" ]; then
    echo "BLOCKED (AKILI guardrail): flipping a task to [x] but $exec_md does not exist. Evidence first: append the execution.md entry with the Reviewer PASS before updating tasks.md (/akili-execute Step 3 order)." >&2
    exit 2
  fi
  if ! grep -q "PASS" "$exec_md"; then
    echo "BLOCKED (AKILI guardrail): $exec_md contains no PASS evidence. A task reaches [x] only after a Reviewer PASS is recorded (evidence before checkbox)." >&2
    exit 2
  fi
}
# Grok CLI: only its payloads carry a top-level "hookEventName". It runs the
# .claude/settings.json entry with its own tool names and path keys, so it has
# its own rules, in this order: path, notation, scope, truncated, tool,
# evidence. Every other payload skips this block.
is_grok=$(printf '%s' "$input" | jq -r 'if has("hookEventName") then "1" else "" end')
# A jq value as text; jq on Windows ends lines with CRLF.
field() { printf '%s' "$input" | jq -r "$1" | tr -d '\r'; }
decode_percent() {
  local rest="$1" out="" hex
  while :; do
    case "$rest" in *%*) ;; *) break ;; esac
    out="$out${rest%%\%*}"
    rest="${rest#*\%}"
    hex="${rest:0:2}"
    case "$hex" in
      [0-9A-Fa-f][0-9A-Fa-f]) out="$out$(printf '%b' "\\x$hex")"; rest="${rest:2}" ;;
      *) out="$out%" ;;
    esac
  done
  printf '%s' "$out$rest"
}
# Folds doubled slashes, "." and ".." as text (links are not followed).
fold_path() {
  local lead="" out="" seg IFS=/
  case "$1" in //*) lead="//" ;; /*) lead="/" ;; esac
  set -f
  for seg in $1; do
    case "$seg" in
      ''|.) ;;
      ..)
        case "$out" in
          '') [ -z "$lead" ] && out=".." ;;
          ..|*/..) out="$out/.." ;;
          [A-Za-z]:) ;;
          */*) out="${out%/*}" ;;
          *) out="" ;;
        esac
        ;;
      *) out="${out:+$out/}$seg" ;;
    esac
  done
  printf '%s' "$lead$out"
}
# The file a path names, whatever its notation. The order of the steps matters.
# Returns 1 when the path cannot be found. "url" says it was a file:// URL.
normalize_path() {
  local p="$1" cwd="$2" url="$3" home="$HOME" drive
  # (a) the %XX parts of a URL
  [ -n "$url" ] && p=$(decode_percent "$p")
  # (b) backslashes, in the path, the cwd and the home folder
  p=$(printf '%s' "$p" | tr '\\' '/')
  cwd=$(printf '%s' "$cwd" | tr '\\' '/')
  home=$(printf '%s' "$home" | tr '\\' '/')
  # (c) the slash a URL puts before a drive letter
  if [ -n "$url" ]; then
    case "$p" in /[A-Za-z]:*) p="${p#/}" ;; esac
  fi
  # (d) a leading ~/
  case "$p" in "~/"*) p="$home/${p#??}" ;; esac
  [ -n "$p" ] || return 1
  # (e) a relative path joins the session's folder. Only "/" and "X:/" are
  # absolute: "X:rest" is relative to a folder on drive X.
  case "$p" in
    /*|[A-Za-z]:/*) ;;
    [A-Za-z]:*)
      drive=$(printf '%s' "${p:0:2}" | tr '[:upper:]' '[:lower:]')
      [ "$(printf '%s' "${cwd:0:2}" | tr '[:upper:]' '[:lower:]')" = "$drive" ] || return 1
      p="$cwd/${p:2}"
      ;;
    *) [ -n "$cwd" ] && p="$cwd/$p" ;;
  esac
  case "$p" in /*|[A-Za-z]:/*) ;; *) return 1 ;; esac
  # (f)
  fold_path "$p"
}
# Prints the tasks.md path to judge (Claude Code, Cursor, Codex), or nothing
# when it is out of scope. A path that matches as written stays as written;
# only another one is normalized.
gate_path() {
  local p="$1" cwd found
  case "$p" in
    */docs/specs/*/tasks.md|docs/specs/*/tasks.md) printf '%s' "$p"; return ;;
    *[Tt][Aa][Ss][Kk][Ss].[Mm][Dd]*) ;;
    *) return ;;
  esac
  cwd=$(printf '%s' "$input" | jq -r '.cwd // empty'); cwd=${cwd%$'\r'}
  found=$(normalize_path "$p" "${cwd:-$PWD}" "") || found=$(fold_path "$(printf '%s' "$p" | tr '\\' '/')")
  case "$(printf '%s' "$found" | LC_ALL=C tr '[:upper:]' '[:lower:]')" in
    */docs/specs/*/tasks.md|docs/specs/*/tasks.md|[a-z]:docs/specs/*/tasks.md) printf '%s' "$found" ;;
  esac
}
if [ -n "$is_grok" ]; then
  # Bytes, not characters: a decoded %XX need not be valid UTF-8.
  export LC_ALL=C
  raw=$(field '[.resolvedPath, (.tool_input | .file_path, .path, .target_file, .target_notebook)] | map(select(type == "string" and . != "")) | first // empty')
  tool=$(field '.tool_name // empty')
  if [ -z "$raw" ]; then
    echo "BLOCKED (AKILI guardrail): this Grok \"$tool\" call names no file under resolvedPath, or under tool_input.file_path, path, target_file or target_notebook, so it is denied fail-closed. Report it at https://github.com/JuankCadavid/akili-specs/issues with the tool name and these tool_input keys (no values): $(field '.tool_input | if type == "object" then keys | join(", ") else type end')." >&2
    exit 2
  fi
  cwd=$(field '.cwd // empty')
  # (a) a file:// URL, in any letter case. A raw "?" or "#" starts a query or
  # fragment; Grok's own reading of it is not observed, so both readings, cut
  # and uncut, are judged and each must pass.
  url="" target="$raw" has_cut=""
  case "$target" in
    [Ff][Ii][Ll][Ee]://[Ll][Oo][Cc][Aa][Ll][Hh][Oo][Ss][Tt]/*) url=1; target="${target:16}" ;;
    [Ff][Ii][Ll][Ee]://*) url=1; target="${target:7}" ;;
  esac
  if [ -n "$url" ]; then
    case "$target" in *[?#]*) has_cut=1 ;; esac
  fi
  # Steps (b) to (f) and the rules after them, for one reading of the path.
  # Each reading runs in a subshell: allow ends that one only.
  judge() {
  fp=$(normalize_path "$1" "$cwd" "$url") || {
    echo "BLOCKED (AKILI guardrail): the path \"$raw\" cannot be found: it is empty, or it is relative and the payload's cwd (\"$cwd\") does not make it absolute, so this Grok call is denied fail-closed." >&2
    exit 2
  }
  # Scope ignores letter case; the disk is read with the path as written.
  case "$(printf '%s' "$fp" | tr '[:upper:]' '[:lower:]')" in
    */docs/specs/*/tasks.md|docs/specs/*/tasks.md) ;;
    *) allow ;;
  esac
  if [ "$(field '.toolInputTruncated == true')" = "true" ]; then
    echo "BLOCKED (AKILI guardrail): Grok truncated the input of this write to $fp, and the hidden text could hold a [x], so it is denied fail-closed. Make the edit smaller." >&2
    exit 2
  fi
  case "$tool" in
    search_replace|StrReplace)
      if [ "$(field '.tool_input | (.old_string | type) == "string" and (.new_string | type) == "string"')" != "true" ]; then
        echo "BLOCKED (AKILI guardrail): $tool payload for $fp carried no readable old_string and new_string, so it is denied fail-closed (/akili-constitution Step 8F)." >&2
        exit 2
      fi
      old=$(field '.tool_input.old_string')
      new=$(field '.tool_input.new_string')
      ;;
    write|Write)
      if [ "$(field '.tool_input | (.content // .contents | type) == "string"')" != "true" ]; then
        echo "BLOCKED (AKILI guardrail): $tool payload for $fp carried no readable content or contents, so it is denied fail-closed (/akili-constitution Step 8F)." >&2
        exit 2
      fi
      old=$(cat "$fp" 2>/dev/null || printf '')
      new=$(field '.tool_input.content // .tool_input.contents')
      ;;
    *)
      echo "BLOCKED (AKILI guardrail): unrecognized tool \"$tool\" writing to $fp; the gate cannot extract the new content, so the write is denied fail-closed (/akili-constitution Step 8F host-data table)." >&2
      exit 2
      ;;
  esac
  check_evidence
  allow
  }
  ( judge "$target" ) || exit 2
  if [ -n "$has_cut" ]; then
    ( judge "${target%%[?#]*}" ) || exit 2
  fi
  allow
fi
# Only a trailing CR is jq's line ending; one inside a value stays.
tool=$(printf '%s' "$input" | jq -r '.tool_name // empty'); tool=${tool%$'\r'}
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
fp=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty'); fp=${fp%$'\r'}
if [ "$tool" = "apply_patch" ] && [ -z "$fp" ]; then
  # Codex's apply_patch names no file_path field directly, and it is a
  # MULTI-FILE format: .tool_input.command can carry several
  # "*** Update/Add/Delete File: <path>" headers in one call, each on its
  # own line, possibly CRLF-terminated. Scan EVERY header — not just the
  # first — and strip a trailing \r before matching, so a later header
  # naming tasks.md is never hidden behind an earlier header naming
  # something else, and a CRLF line ending never defeats the glob below.
  if [ -z "$cmd" ]; then
    echo "BLOCKED (AKILI guardrail): apply_patch payload carried neither .tool_input.file_path nor .tool_input.command; the gate cannot determine whether this write targets a tasks.md file, so it is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
    exit 2
  fi
  headers=$(printf '%s' "$cmd" | sed -nE 's/^\*\*\* (Update|Add|Delete) File: (.*)$/\1 \2/p' | tr -d '\r')
  if [ -z "$headers" ]; then
    echo "BLOCKED (AKILI guardrail): apply_patch payload's command text carried no recognized \"*** Update File:\"/\"*** Add File:\"/\"*** Delete File:\" header; the gate cannot determine whether this write targets a tasks.md file, so it is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
    exit 2
  fi
  is_delete=""
  while IFS= read -r header_line; do
    [ -z "$header_line" ] && continue
    h_verb=${header_line%% *}
    h_path=${header_line#* }
    case "$h_path" in
      */docs/specs/*/tasks.md|docs/specs/*/tasks.md)
        fp="$h_path"
        [ "$h_verb" = "Delete" ] && is_delete=1
        ;;
    esac
  done <<HEADERS
$headers
HEADERS
  if [ -n "$is_delete" ]; then
    # Deleting a tasks.md file has no "new content" to extract at all —
    # an unsupported verb for this gate. Deny rather than let a deletion
    # (which trivially can't raise the [x] count) pass unexamined.
    echo "BLOCKED (AKILI guardrail): apply_patch payload deletes $fp — unsupported verb for this gate (no new content to check), so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
    exit 2
  fi
  # That pass judges the last path it matched as written, against every added
  # line, and it stays. Then each gated file, in any notation, is judged by its
  # own lines and its own spec's evidence; one denial denies the patch.
  if [ -n "$fp" ]; then
    old=""
    new=$(printf '%s' "$cmd" | grep -E '^\+' || printf '')
    ( check_evidence ) >/dev/null || exit 2
  fi
  # Read the headers again: here a CR inside a path stays.
  headers=$(printf '%s' "$cmd" | sed -nE 's/^\*\*\* (Update|Add|Delete) File: (.*)$/\1 \2/p')
  n=0
  while IFS= read -r header_line; do
    # A CRLF patch through a CRLF jq ends a line in two CRs: strip them all.
    while [ "$header_line" != "${header_line%$'\r'}" ]; do header_line=${header_line%$'\r'}; done
    [ -z "$header_line" ] && continue
    n=$((n + 1))
    fp=$(gate_path "${header_line#* }")
    [ -z "$fp" ] && continue
    if [ "${header_line%% *}" = "Delete" ]; then
      echo "BLOCKED (AKILI guardrail): apply_patch payload deletes $fp — unsupported verb for this gate (no new content to check), so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
      exit 2
    fi
    old=""
    new=$(printf '%s' "$cmd" | awk -v n="$n" '/^\*\*\* (Update|Add|Delete) File: /{ i++; next } i == n && /^\+/')
    ( check_evidence ) >/dev/null || exit 2
  done <<HEADERS
$headers
HEADERS
  allow
fi
fp=$(gate_path "$fp")
[ -z "$fp" ] && allow
case "$tool" in
  Edit)
    old=$(printf '%s' "$input" | jq -r '.tool_input.old_string // ""')
    new=$(printf '%s' "$input" | jq -r '.tool_input.new_string // ""')
    ;;
  Write)
    old=$(cat "$fp" 2>/dev/null || printf '')
    new=$(printf '%s' "$input" | jq -r '.tool_input.content // .tool_input.new_content // ""')
    if [ -z "$new" ]; then
      echo "BLOCKED (AKILI guardrail): write payload for $fp carried no readable new content (neither .tool_input.content nor .tool_input.new_content); the gate cannot check it, so the write is denied fail-closed (/akili-constitution Step 8F host-data table)." >&2
      exit 2
    fi
    ;;
  apply_patch)
    # Codex host: .tool_input.command carries the whole patch as one string,
    # not discrete old/new fields (host-data table below). A patch with no
    # readable command text is denied fail-closed, never passed through
    # (DD-6, §5.4 item 2 of the Codex install design) — this is the
    # terminal branch a tasks.md write lands in when the gate cannot
    # extract its new content at all.
    if [ -z "$cmd" ]; then
      echo "BLOCKED (AKILI guardrail): apply_patch payload for $fp carried no readable command text; the gate cannot extract the new content, so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
      exit 2
    fi
    old=""
    # Every line starting with "+" is added content — apply_patch has no
    # unified-diff "+++ b/file" header to exclude, so do NOT add a
    # "not another +" guard here: a real added line "++ [x] ..." (a
    # Markdown "+" bullet reading "+ [x] ...") would be silently dropped
    # by such a guard, undercounting [x] and producing a false allow
    # (attempt-2 defect this closes). Over-matching here only produces a
    # false deny, the safe direction.
    new=$(printf '%s' "$cmd" | grep -E '^\+' || printf '')
    ;;
  *)
    # A matcher should only ever route Edit/Write/apply_patch here; an
    # unrecognized tool name reaching a tasks.md path is denied rather
    # than guessed at — another fail-closed terminal branch, never exit 0.
    echo "BLOCKED (AKILI guardrail): unrecognized tool \"$tool\" writing to $fp; the gate cannot extract the new content, so the write is denied fail-closed (Codex host-data table, /akili-constitution Step 8F)." >&2
    exit 2
    ;;
esac
check_evidence
[ -n "$is_cursor" ] && printf '%s' '{"permission":"allow"}'
exit 0
