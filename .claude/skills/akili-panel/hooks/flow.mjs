// akili-panel: the pure rules behind the pane (changes/akili-panel, T4).
//
// No `$`, no Node import: Claude Code's plugin worker loads this file, and so
// does `node --test`. Everything that touches a disk goes through an injected
// io `{ list(path), exists(path), read(path) }`, all async, and every path the
// io receives is ABSOLUTE (the root joined with the relative part, DD-17/J-5).
// `list` resolves to entries shaped like the host's `FsEntry`: `{ name, kind:
// 'file' | 'dir' | 'other', size, mtimeMs }`.

// ---------------------------------------------------------------- data (DD-15)

export const MARKS = Object.freeze({ done: '✓', current: '▶', todo: '○' })

export const PHASES = Object.freeze(['propose', 'specify', 'execute', 'test', 'validate', 'archive'])

export const SPEC_FILES = Object.freeze([
  'proposal.md', 'requirements.md', 'design.md', 'tasks.md',
  'execution.md', 'test-report.md', 'validation-report.md',
])

export const CARVE_OUTS = Object.freeze(['archive', 'general-setup', 'quick', 'kaizen', 'audits', 'reviews'])

// The 13 baseline files of FR-6; `legacy` is the alternate path some rows accept.
export const CONSTITUTION_FILES = Object.freeze([
  { path: 'docs/prd.md' },
  { path: 'docs/ux-ui/design.md', legacy: 'docs/system-design/design.md' },
  { path: 'docs/trd/trd.md', legacy: 'docs/detailed-design/detailed-design.md' },
  { path: 'docs/infrastructure.md' },
  { path: 'docs/specs/general-setup/requirements.md' },
  { path: 'docs/specs/general-setup/design.md' },
  { path: 'docs/specs/general-setup/task.md' },
  { path: 'docs/specs/general-setup/family.md' },
  { path: 'AGENTS.md' },
  { path: '.agents/leader.md' },
  { path: '.agents/implementer.md' },
  { path: '.agents/reviewer.md' },
  { path: '.agents/tester.md' },
])

export const SPECS_DIR = 'docs/specs'
export const MAX_SPEC_DEPTH = 4
export const MAX_GIT_LEVELS = 20
export const MAX_KEPT = 50

export const STRINGS = Object.freeze({
  noSpecsFolder: 'No docs/specs/ folder yet.',
  noActive: 'No active spec.',
  noGit: '(no git)',
  archived: 'archived',
  blocked: '(blocked)',
  noTaskStatus: '(no task status)',
  constitution: 'Constitution',
  next: 'Next: ',
  ctxMissing: 'ctx —',
  readError: (path, reason) => `Could not read ${path}: ${reason}`,
  moreActive: (n) => `(${n} more active)`,
  detached: (sha) => `detached @${sha}`,
  paneOpened: 'Akili pane opened.',
  paneNotShown: (reason) => `Akili pane not shown: ${reason}`,
  runRefused: (command, reason) => `Could not run /${command}: ${reason}`,
})

// FR-7: the state -> command table, as data. `args: 'spec'` means "the displayed spec".
export const NEXT_TABLE = Object.freeze({
  noSpecsConstitutionDone: { command: 'akili-propose', args: '' },
  noSpecsConstitutionOpen: { command: 'akili-constitution', args: '' },
  noActiveConstitutionDone: { command: 'akili-propose', args: '' },
  noActiveConstitutionOpen: { command: 'akili-constitution', args: '' },
  archivedOthers: { command: 'akili-resume', args: '' },
  archivedNone: { command: 'akili-propose', args: '' },
  phase: Object.freeze({
    propose: 'akili-propose', specify: 'akili-specify', execute: 'akili-execute',
    test: 'akili-test', validate: 'akili-validate', archive: 'akili-archive',
  }),
})

// ---------------------------------------------------------------- paths

const SEP = /[\\/]/

export function joinPath(root, rel) {
  const base = String(root).replace(/[\\/]+$/, '')
  return `${base}/${String(rel).replace(/^[\\/]+/, '')}`
}

function isAbsoluteLike(p) {
  return /^[\\/]/.test(p) || /^[A-Za-z]:[\\/]/.test(p)
}

// The folder itself first, then each parent, cut as strings (Windows safe).
export function ancestors(root, limit = MAX_GIT_LEVELS) {
  const parts = String(root).replace(/[\\/]+$/, '').split(SEP)
  const out = []
  for (let i = parts.length; i >= 1 && out.length < limit; i--) {
    out.push(parts.slice(0, i).join('/'))
  }
  return out
}

function errReason(e) {
  return (e && e.message ? String(e.message) : String(e)).replace(/\s+/g, ' ').trim()
}

function isNotFound(e) {
  return !!e && (e.code === 'ENOENT' || /ENOENT|no such file|not found|does not exist/i.test(errReason(e)))
}

// ---------------------------------------------------------------- FR-5 safe path and observers

const SEGMENT = /^[A-Za-z0-9._-]+$/

export function safeSpecPath(arg) {
  if (typeof arg !== 'string' || arg === '') return null
  const segments = arg.split('/')
  for (const s of segments) {
    if (!SEGMENT.test(s) || s === '.' || s === '..') return null
  }
  return arg
}

const SPEC_TAKING = new Set(['akili-specify', 'akili-execute', 'akili-test', 'akili-validate', 'akili-archive'])
const KEBAB_WITH_HYPHEN = /^[a-z0-9]+(?:-[a-z0-9]+)+$/

// The spec a typed or Skill-tool run names, or null when it keeps nothing.
export function keptSpecFor(command, args) {
  const name = String(command || '').replace(/^\//, '')
  const first = String(args || '').trim().split(/\s+/)[0] || ''
  if (SPEC_TAKING.has(name)) return safeSpecPath(first)
  if (name === 'akili-propose') {
    if (first.includes('/')) return safeSpecPath(first)
    if (KEBAB_WITH_HYPHEN.test(first)) return safeSpecPath(`changes/${first}`)
  }
  return null
}

export function storeKey(root) {
  return `spec:${String(root).replace(/[\\/]+$/, '')}`
}

// `entries` is `{ [key]: { path, at } }`; returns a copy with `value` set and at most 50 keys kept.
export function keepSpec(entries, root, path, at) {
  const next = { ...entries, [storeKey(root)]: { path, at } }
  const keys = Object.keys(next)
  if (keys.length > MAX_KEPT) {
    keys.sort((a, b) => next[a].at - next[b].at)
    for (const k of keys.slice(0, keys.length - MAX_KEPT)) delete next[k]
  }
  return next
}

// ---------------------------------------------------------------- FR-6 task tokens

const TOKEN_RULES = [
  // (a) a `Status` table row's value cell
  /^\s*\|\s*(?:\*\*)?Status:?(?:\*\*)?\s*\|\s*`?\[([ xX~])\]/,
  // (b) a list item
  /^\s*[-*+]\s+`?\[([ xX~])\]/,
  // (c) the value after **Status:**
  /\*\*Status:?\*\*:?\s*`?\[([ xX~])\]/,
  // (d) the end of a heading
  /^#{1,6}\s.*?`?\[([ xX~])\]`?\s*$/,
]

export function parseTaskTokens(text) {
  const out = { done: 0, open: 0, blocked: 0, total: 0 }
  let inControl = false
  for (const line of String(text).split(/\r?\n/)) {
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    if (heading) {
      // `## Document Control` is skipped up to the next heading of any level.
      inControl = /^(?:\d+\.\s*)?Document Control\b/i.test(heading[1])
      if (inControl) continue
    }
    if (inControl) continue
    for (const rule of TOKEN_RULES) {
      const m = rule.exec(line)
      if (!m) continue
      const c = m[1]
      if (c === ' ') out.open++
      else if (c === '~') out.blocked++
      else out.done++
      out.total++
      break
    }
  }
  return out
}

// ---------------------------------------------------------------- io helpers (fail soft, FR-16)

async function tryExists(io, path, errors) {
  try {
    return !!(await io.exists(path))
  } catch (e) {
    errors.push({ path, reason: errReason(e) })
    return false
  }
}

async function tryRead(io, path, errors) {
  try {
    return await io.read(path)
  } catch (e) {
    if (errors) errors.push({ path, reason: errReason(e) })
    return null
  }
}

// ---------------------------------------------------------------- constitution

export async function readConstitution(io, root, errors = []) {
  const counts = await Promise.all(CONSTITUTION_FILES.map(async (row) => {
    if (await tryExists(io, joinPath(root, row.path), errors)) return 1
    if (row.legacy && (await tryExists(io, joinPath(root, row.legacy), errors))) return 1
    return 0
  }))
  return { present: counts.reduce((a, b) => a + b, 0), total: CONSTITUTION_FILES.length }
}

export function constitutionMark(c) {
  if (c.present >= c.total) return 'done'
  return c.present === 0 ? 'todo' : 'current'
}

// ---------------------------------------------------------------- scan of docs/specs

// One `list` per folder visited. A spec is a folder holding a spec file (not entered
// further); any other folder is a container (family or taxonomy) and is entered.
export async function scanSpecs(io, root, errors = []) {
  const base = joinPath(root, SPECS_DIR)
  const specs = []
  const bare = []
  let rootEntries
  try {
    rootEntries = await io.list(base)
  } catch (e) {
    if (!isNotFound(e)) errors.push({ path: base, reason: errReason(e) })
    return { present: false, specs, bare }
  }

  async function visit(rel, entries, depth) {
    const subdirs = entries.filter((x) => x.kind === 'dir')
    const files = entries.filter((x) => x.kind !== 'dir')
    const specFiles = files.filter((x) => SPEC_FILES.includes(x.name))
    if (specFiles.length > 0) {
      specs.push({
        path: rel,
        files: specFiles.map((x) => x.name),
        mtimeMs: Math.max(...specFiles.map((x) => x.mtimeMs || 0)),
      })
      return
    }
    if (subdirs.length === 0) {
      if (!files.some((x) => x.name === 'family.md')) bare.push(rel)
      return
    }
    if (depth >= MAX_SPEC_DEPTH) return
    await Promise.all(subdirs.map((d) => enter(`${rel}/${d.name}`, depth + 1)))
  }

  async function enter(rel, depth) {
    const abs = joinPath(base, rel)
    let entries
    try {
      entries = await io.list(abs)
    } catch (e) {
      errors.push({ path: abs, reason: errReason(e) })
      return
    }
    await visit(rel, entries, depth)
  }

  const top = rootEntries.filter((x) => x.kind === 'dir' && !CARVE_OUTS.includes(x.name))
  await Promise.all(top.map((d) => enter(d.name, 1)))
  specs.sort((a, b) => (a.path < b.path ? -1 : 1))
  return { present: true, specs, bare }
}

export function archiveSafeName(specPath) {
  return String(specPath).replace(/\//g, '--')
}

export function isArchiveName(name, specPath) {
  const safe = archiveSafeName(specPath).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^\\d{4}-\\d{2}-\\d{2}-${safe}$`).test(name)
}

export async function isArchived(io, root, specPath, errors = []) {
  const dir = joinPath(root, `${SPECS_DIR}/archive`)
  try {
    const entries = await io.list(dir)
    return entries.some((x) => x.kind === 'dir' && isArchiveName(x.name, specPath))
  } catch (e) {
    if (!isNotFound(e)) errors.push({ path: dir, reason: errReason(e) })
    return false
  }
}

// ---------------------------------------------------------------- branch (FR-11, DD-17)

export function parseHead(text) {
  const t = String(text == null ? '' : text).trim()
  const ref = /^ref:\s*refs\/heads\/(.+)$/.exec(t)
  if (ref) return { kind: 'branch', name: ref[1].trim(), sha: '' }
  if (/^(?:[0-9a-fA-F]{40}|[0-9a-fA-F]{64})$/.test(t)) return { kind: 'detached', name: '', sha: t.slice(0, 7) }
  return { kind: 'none', name: '', sha: '' }
}

const NO_BRANCH = Object.freeze({ kind: 'none', name: '', sha: '' })

// At most 20 `exists`, 2 `read`, no process. The `.git` probe read may fail silently; a failing HEAD read is recorded.
export async function readBranch(io, root, errors = []) {
  let folder = null
  for (const dir of ancestors(root)) {
    if (await tryExists(io, `${dir}/.git`, errors)) { folder = dir; break }
  }
  if (folder === null) return { ...NO_BRANCH }
  const dotGit = `${folder}/.git`
  let headPath = `${dotGit}/HEAD`
  const file = await tryRead(io, dotGit, null)
  const pointer = file == null ? null : /^gitdir:\s*(.+?)\s*$/m.exec(String(file))
  if (pointer) {
    const target = pointer[1]
    const gitDir = isAbsoluteLike(target) ? target : `${folder}/${target}`
    headPath = `${gitDir.replace(/[\\/]+$/, '')}/HEAD`
  }
  const head = await tryRead(io, headPath, errors)
  return head == null ? { ...NO_BRANCH } : parseHead(head)
}

// ---------------------------------------------------------------- FR-5 choice

function newest(list) {
  return [...list].sort((a, b) => b.mtimeMs - a.mtimeMs || (a.path < b.path ? -1 : 1))[0]
}

// Pure: picks the displayed spec from a scan, the kept spec and the branch.
export function chooseSpec({ kept, specs, bare, keptArchived, branch }) {
  if (kept) {
    const found = specs.find((s) => s.path === kept)
    if (found) return { path: found.path, archived: false, spec: found }
    if (bare.includes(kept)) return { path: kept, archived: false, spec: { path: kept, files: [], mtimeMs: 0 } }
    if (keptArchived) return { path: kept, archived: true, spec: null }
  }
  if (branch && branch.kind === 'branch') {
    const last = branch.name.split('/').pop()
    const matches = specs.filter((s) => s.path.split('/').pop() === last)
    if (matches.length) {
      const s = newest(matches)
      return { path: s.path, archived: false, spec: s }
    }
  }
  if (specs.length) {
    const s = newest(specs)
    return { path: s.path, archived: false, spec: s }
  }
  return null
}

// ---------------------------------------------------------------- FR-6 phases

// Pure: the six phases, first-not-done is current, everything later is not reached.
export function derivePhases({ files, tokens, archived }) {
  if (archived) {
    return { phases: PHASES.map((id) => ({ id, mark: 'done', note: null })), blocked: false, current: null }
  }
  const has = (f) => files.includes(f)
  const done = {
    propose: files.length > 0 && ['proposal.md', 'requirements.md', 'design.md', 'tasks.md'].some(has),
    specify: has('requirements.md') && has('design.md') && has('tasks.md'),
    execute: !!tokens && tokens.total > 0 && tokens.done === tokens.total,
    test: has('test-report.md'),
    validate: has('validation-report.md'),
    archive: false,
  }
  const currentIdx = PHASES.findIndex((id) => !done[id])
  const blocked = !!tokens && tokens.blocked > 0
  const phases = PHASES.map((id, i) => {
    if (i < currentIdx) return { id, mark: 'done', note: null }
    if (i > currentIdx) return { id, mark: 'todo', note: null }
    let note = null
    if (blocked) note = 'blocked'
    else if (id === 'execute' && has('tasks.md') && tokens && tokens.total === 0) note = 'no-task-status'
    return { id, mark: 'current', note }
  })
  return { phases, blocked, current: PHASES[currentIdx] }
}

// ---------------------------------------------------------------- FR-7 next button

export function nextButton(view) {
  const done = view.constitution && constitutionMark(view.constitution) === 'done'
  if (view.status === 'no-specs') return { ...(done ? NEXT_TABLE.noSpecsConstitutionDone : NEXT_TABLE.noSpecsConstitutionOpen) }
  if (view.status === 'no-active') return { ...(done ? NEXT_TABLE.noActiveConstitutionDone : NEXT_TABLE.noActiveConstitutionOpen) }
  if (view.archived) return { ...(view.moreActive > 0 ? NEXT_TABLE.archivedOthers : NEXT_TABLE.archivedNone) }
  const current = (view.phases.find((p) => p.mark === 'current') || {}).id
  if (!current) return null
  return { command: NEXT_TABLE.phase[current], args: view.spec }
}

export function formatNext(next) {
  if (!next) return ''
  return `${STRINGS.next}/${next.command}${next.args ? ` ${next.args}` : ''}`
}

// ---------------------------------------------------------------- refresh

// One refresh: reads through `io`, never throws, returns the `view-1` snapshot (design §5.2).
export async function refresh(io, root, keptPath) {
  const errors = []
  const scan = await scanSpecs(io, root, errors)
  const kept = keptPath && safeSpecPath(keptPath) ? keptPath : null
  const keptHere = !!kept && (scan.specs.some((s) => s.path === kept) || scan.bare.includes(kept))
  const keptArchived = !!kept && !keptHere ? await isArchived(io, root, kept, errors) : false
  const branch = await readBranch(io, root, errors)
  const constitution = await readConstitution(io, root, errors)

  const chosen = scan.present ? chooseSpec({ kept, specs: scan.specs, bare: scan.bare, keptArchived, branch }) : null
  const view = {
    status: !scan.present ? 'no-specs' : chosen ? 'ok' : 'no-active',
    spec: chosen ? chosen.path : null,
    archived: !!(chosen && chosen.archived),
    moreActive: scan.specs.filter((s) => !chosen || s.path !== chosen.path).length,
    constitution,
    phases: [],
    blocked: false,
    branch,
    next: null,
    errors,
  }
  if (chosen) {
    let tokens = null
    if (!chosen.archived && chosen.spec.files.includes('tasks.md')) {
      const text = await tryRead(io, joinPath(root, `${SPECS_DIR}/${chosen.path}/tasks.md`), errors)
      tokens = text == null ? null : parseTaskTokens(text)
    }
    const d = derivePhases({ files: chosen.spec ? chosen.spec.files : [], tokens, archived: chosen.archived })
    view.phases = d.phases
    view.blocked = d.blocked
  }
  view.next = nextButton(view)
  return view
}

// ---------------------------------------------------------------- formatters (FR-12, FR-16, §8)

export function shortenCount(value) {
  const n = Math.round(Number(value) || 0)
  if (n < 1000) return String(n)
  if (n < 1e6) {
    const k = n / 1000
    if (k < 9.95) return `${k.toFixed(1)}k`
    const r = Math.round(k)
    if (r < 1000) return `${r}k`
  }
  return `${(n / 1e6).toFixed(1)}M`
}

// in = input + cache-read + cache-write, out = output, from one `turn.complete` usage.
export function turnTokens(usage) {
  const u = usage || {}
  const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)
  return {
    in: num(u.input_tokens) + num(u.cache_read_input_tokens) + num(u.cache_creation_input_tokens),
    out: num(u.output_tokens),
  }
}

export function shortenMiddle(text, max) {
  const s = String(text)
  if (max <= 0) return ''
  if (s.length <= max) return s
  if (max === 1) return '…'
  const head = Math.ceil((max - 1) / 2)
  const tail = Math.floor((max - 1) / 2)
  return `${s.slice(0, head)}…${tail ? s.slice(s.length - tail) : ''}`
}

export function fitLine(text, cols) {
  const s = String(text)
  if (!(cols > 0) || s.length <= cols) return s
  return cols === 1 ? '…' : `${s.slice(0, cols - 1)}…`
}

export function branchLabel(branch) {
  if (!branch || branch.kind === 'none') return STRINGS.noGit
  if (branch.kind === 'detached') return STRINGS.detached(branch.sha)
  return branch.name
}

export function emptyStateText(view) {
  if (view.status === 'no-specs') return STRINGS.noSpecsFolder
  if (view.status === 'no-active') return STRINGS.noActive
  return null
}

export function errorLines(errors, cols, max = 3) {
  return (errors || []).slice(0, max).map((e) => fitLine(STRINGS.readError(e.path, String(e.reason).replace(/\s+/g, ' ').trim()), cols))
}

// ---------------------------------------------------------------- rows of parts (changes/akili-panel-polish, T2)
//
// A row is `{ id, parts }`; a part is `{ text, tone?, bold?, dim? }` with `tone` a theme key (NFR-1). The plain
// text of a row is its parts joined. `register.jsx` only maps rows to elements; every choice is made here.

// FR-2 / design §8: the tone of each state, as data. `mark` and `label` are the part styles.
export const TONES = Object.freeze({
  done: { mark: { tone: 'success' }, label: { tone: 'inactive' } },
  current: { mark: { tone: 'suggestion', bold: true }, label: { tone: 'suggestion', bold: true } },
  blocked: { mark: { tone: 'warning', bold: true }, label: { tone: 'warning', bold: true } },
  noTaskStatus: { mark: { tone: 'warning', bold: true }, label: { tone: 'warning', bold: true } },
  todo: { mark: { tone: 'inactive' }, label: { tone: 'inactive' } },
  constitutionDone: { mark: { tone: 'success' }, label: { tone: 'inactive' } },
  constitutionSome: { mark: { tone: 'suggestion' }, label: { tone: 'inactive' } },
  constitutionNone: { mark: { tone: 'inactive' }, label: { tone: 'inactive' } },
})

export const BAR = Object.freeze({ filled: '━', empty: '─', rule: '─', cells: 12, halfCells: 6, ruleDefault: 40 })
export const LADDER_LAST = 7
const tonesFor = (p) => {
  if (p.mark === 'done') return TONES.done
  if (p.mark === 'todo') return TONES.todo
  if (p.note === 'blocked') return TONES.blocked
  if (p.note === 'no-task-status') return TONES.noTaskStatus
  return TONES.current
}

export const rowText = (row) => row.parts.map((p) => p.text).join('')

// FR-5: the fill tone from the whole-number percent (DD-P8).
export function ctxTone(p) {
  if (p >= 95) return 'error'
  return p >= 80 ? 'warning' : 'suggestion'
}

// Cuts parts from the end so the joined text is at most `cols` wide, ending with `…` in the style of the last part kept.
// `protect` is a text offset whose character stays whole while the width reaches it (the mark glyph, FR-7's 14 columns).
export function fitParts(parts, cols, protect = 0) {
  const total = parts.reduce((n, p) => n + p.text.length, 0)
  if (!(cols > 0) || total <= cols) return parts
  let keep = cols - 1
  let ellipsis = true
  if (protect > 0 && cols >= protect && keep < protect) { keep = protect; ellipsis = false }
  const out = []
  let last = parts[0]
  let left = keep
  for (const p of parts) {
    if (left <= 0) break
    const text = p.text.slice(0, left)
    if (text === '') continue
    out.push({ ...p, text })
    left -= text.length
    last = p
  }
  if (ellipsis) {
    const { text, ...style } = last || {}
    out.push({ ...style, text: '…' })
  }
  return out
}

// FR-7: what each ladder step has taken away. Steps are cumulative.
function stepShape(step) {
  return {
    usd: step < 2,
    session: step < 3,
    window: step < 4,
    cells: step >= 7 ? 0 : step >= 5 ? BAR.halfCells : BAR.cells,
    col: step >= 6 ? 13 : 17,
    constitution: step >= 6 ? '01 Constit…' : '01 Constitution',
  }
}

const pad = (text, col) => text.padEnd(col)

function bar(cells, fill, tone) {
  const out = []
  if (fill > 0) out.push({ text: BAR.filled.repeat(fill), tone })
  if (cells - fill > 0) out.push({ text: BAR.empty.repeat(cells - fill), tone: 'subtle' })
  return out
}

function constitutionRow(c, s) {
  const mark = constitutionMark(c)
  const t = mark === 'done' ? TONES.constitutionDone : mark === 'todo' ? TONES.constitutionNone : TONES.constitutionSome
  const text = mark === 'done' ? MARKS.done : mark === 'todo' ? MARKS.todo : `${MARKS.current} (${c.present}/${c.total})`
  return { id: 'constitution', parts: [{ text: pad(s.constitution, s.col), ...t.label }, { text, ...t.mark }], protect: s.col + 1 }
}

function cycleRow(phases, s) {
  const done = phases.filter((p) => p.mark === 'done').length
  const share = s.cells / PHASES.length
  const shares = s.cells > 0
    ? phases.map((p) => (p.mark === 'todo' ? { text: BAR.empty.repeat(share), tone: 'subtle' } : { text: BAR.filled.repeat(share), ...tonesFor(p).mark }))
    : []
  return { id: 'cycle', parts: [{ text: pad('02 Cycle', s.col) }, ...shares, { text: `${s.cells > 0 ? ' ' : ''}${done}/${PHASES.length}` }] }
}

function phaseRows(phases, s) {
  return phases.map((p) => {
    const t = tonesFor(p)
    let mark = MARKS[p.mark]
    if (p.note === 'blocked') mark += ` ${STRINGS.blocked}`
    if (p.note === 'no-task-status') mark += ` ${STRINGS.noTaskStatus}`
    return { id: `phase-${p.id}`, parts: [{ text: pad(`   ${p.id}`, s.col), ...t.label }, { text: mark, ...t.mark }], protect: s.col + 1 }
  })
}

function ctxRow(usage, s) {
  const u = usage || {}
  const head = { text: pad('ctx', s.col) }
  if (typeof u.ctxPercent !== 'number' || !Number.isFinite(u.ctxPercent)) return { id: 'ctx', parts: [head, { text: '—' }] }
  const p = Math.round(u.ctxPercent)
  const fill = p >= 100 ? s.cells : p > 0 ? Math.min(s.cells, Math.max(1, Math.round((p * s.cells) / 100))) : 0
  const parts = [head, ...(s.cells > 0 ? bar(s.cells, fill, ctxTone(p)) : []), { text: `${s.cells > 0 ? ' ' : ''}${p}%` }]
  if (s.window) parts.push({ text: `  ${shortenCount(u.ctxTokens)}/${shortenCount(u.ctxWindow)}` })
  return { id: 'ctx', parts }
}

function sessionRow(usage, sums, s) {
  const u = usage || {}
  const t = sums || { in: 0, out: 0 }
  const parts = [{ text: pad('session', s.col) }, { text: `${shortenCount(t.in)} in / ${shortenCount(t.out)} out` }]
  if (s.usd && typeof u.usd === 'number') parts.push({ text: ` · $${u.usd.toFixed(2)}` })
  return { id: 'session', parts }
}

// ---------------------------------------------------------------- skills catalog (changes/akili-panel-model-skills, T2)

// The skills AKILI ships: one entry per `.claude/skills/<name>/SKILL.md`, with its `metadata.binding`, sorted by name.
// `test/akili-panel-catalog.test.js` pins this list to the folders on disk both ways (FR-5, DD-1).
export const SKILL_BINDINGS = Object.freeze(['core', 'conditional', 'stack'])
export const SKILL_CATALOG = Object.freeze([
  { name: 'ai-agent-development', binding: 'conditional' },
  { name: 'angular-developer', binding: 'stack' },
  { name: 'api-design-principles', binding: 'stack' },
  { name: 'aws-serverless', binding: 'stack' },
  { name: 'brainstorming', binding: 'core' },
  { name: 'caveman', binding: 'core' },
  { name: 'cognitive-doc-design', binding: 'core' },
  { name: 'diagram-design', binding: 'conditional' },
  { name: 'error-handling-patterns', binding: 'stack' },
  { name: 'finops', binding: 'core' },
  { name: 'frontend-design', binding: 'conditional' },
  { name: 'golang-pro', binding: 'stack' },
  { name: 'gsap-animation', binding: 'conditional' },
  { name: 'impeccable', binding: 'conditional' },
  { name: 'impeccable-bridge', binding: 'conditional' },
  { name: 'java-springboot', binding: 'stack' },
  { name: 'judgment-day', binding: 'core' },
  { name: 'kaizen', binding: 'core' },
  { name: 'migration-safety', binding: 'conditional' },
  { name: 'nestjs', binding: 'stack' },
  { name: 'nestjs-auth', binding: 'stack' },
  { name: 'nestjs-data', binding: 'stack' },
  { name: 'nestjs-feature', binding: 'stack' },
  { name: 'nestjs-production', binding: 'stack' },
  { name: 'nestjs-testing', binding: 'stack' },
  { name: 'pr-review', binding: 'core' },
  { name: 'product-manager-toolkit', binding: 'core' },
  { name: 'react-doctor', binding: 'stack' },
  { name: 'security-audit', binding: 'core' },
  { name: 'seo-audit', binding: 'core' },
  { name: 'shadcn-ui', binding: 'stack' },
  { name: 'social-marketing', binding: 'core' },
  { name: 'software-architect', binding: 'core' },
  { name: 'stitch-design', binding: 'conditional' },
  { name: 'systematic-debugging', binding: 'core' },
  { name: 'tailwind-design-system', binding: 'stack' },
  { name: 'tdd', binding: 'conditional' },
  { name: 'ui-ux-pro-max', binding: 'conditional' },
  { name: 'vercel-react-best-practices', binding: 'stack' },
  { name: 'verification-anti-patterns', binding: 'conditional' },
  { name: 'video-production', binding: 'conditional' },
].map((e) => Object.freeze(e)))

// Pure: catalog entries whose name is in `names`, grouped by binding, in catalog (alphabetical) order. A missing list lists nothing.
export function listedSkills(names) {
  const have = names instanceof Set ? names : new Set(Array.isArray(names) ? names : [])
  const groups = { core: [], conditional: [], stack: [] }
  for (const e of SKILL_CATALOG) if (have.has(e.name)) groups[e.binding].push(e)
  return groups
}

// The rows FR-7's ladder measures: constitution, cycle, flow and token rows at one step.
function governedRows({ view, usage, sums }, s) {
  const rows = []
  if (view) {
    rows.push(constitutionRow(view.constitution, s))
    if (view.spec) rows.push(cycleRow(view.phases, s), ...phaseRows(view.phases, s))
  }
  rows.push(ctxRow(usage, s))
  if (s.session) rows.push(sessionRow(usage, sums, s))
  return rows
}

// FR-7: the first step at which the governed rows fit, or the last. No usable width stays at step 1.
export function ladderStep(input) {
  const cols = input && input.cols
  if (!(cols > 0)) return 1
  for (let step = 1; step < LADDER_LAST; step++) {
    if (governedRows(input, stepShape(step)).every((r) => rowText(r).length <= cols)) return step
  }
  return LADDER_LAST
}

// FR-1 / DD-5: the model row sits outside `governedRows`, so a long id never moves a ladder step (§8.5).
function modelRow(model, s, width) {
  const head = { text: pad('model', s.col) }
  if (typeof model !== 'string' || model === '') return { id: 'model', parts: [head, { text: '—' }] }
  if (!width) return { id: 'model', parts: [head, { text: model }] }
  if (width - s.col >= 6) return { id: 'model', parts: [head, { text: shortenMiddle(model, width - s.col) }] }
  return { id: 'model', parts: [{ text: shortenMiddle(model, width) }] }
}

// A row that ends in a ▸/▾ mark, built already fitted (§8.5): `fitParts` keeps a prefix, so it could not keep a trailing mark.
// `label` ends with the space before the mark; the label is cut to `width - 2` with `…`, then ' ' and the mark are appended.
function markedRow(id, label, labelTone, mark, width, press) {
  const style = labelTone ? { tone: labelTone } : {}
  const markPart = { text: mark, tone: 'inactive' }
  let parts = [{ text: label, ...style }, markPart]
  if (width > 0 && label.length + 1 > width) {
    parts = width >= 3 ? [{ text: `${fitLine(label.trimEnd(), width - 2)} `, ...style }, markPart] : [markPart]
  }
  return { id, parts, press }
}

// FR-2 / FR-3 / §8.1: the Skills section, below Next and behind its own rule. Nothing listed draws nothing.
function skillsRows(host, skillsUi, pending, width, rule) {
  const groups = listedSkills(host && host.skills)
  const total = SKILL_BINDINGS.reduce((n, b) => n + groups[b].length, 0)
  if (total === 0) return []
  const ui = skillsUi || {}
  const rows = [rule('rule-skills'), markedRow('skills', `Skills (${total}) `, null, ui.open ? '▾' : '▸', width, { kind: 'skills' })]
  if (!ui.open) return rows
  for (const b of SKILL_BINDINGS) {
    if (groups[b].length === 0) continue
    const open = ui.group === b
    rows.push(markedRow(`skills-group-${b}`, `  ${b} (${groups[b].length}) `, open ? null : 'inactive', open ? '▾' : '▸', width, { kind: 'group', binding: b }))
    if (!open) continue
    for (const e of groups[b]) {
      const busy = !!pending && pending.command === e.name
      rows.push({ id: `skill-${e.name}`, parts: [{ text: `    ${e.name}`, ...(busy ? { dim: true } : {}) }], press: { kind: 'skill', name: e.name } })
    }
  }
  return rows
}

// FR-10 / §8.7: the AKILI title, two half-block rows, one bold row or none; a missing or non-positive measure is unbounded.
const BRAND = Object.freeze(['▄▀█ █▄▀ █ █   █', '█▀█ █ █ █ █▄▄ █'])
export function brandRows(size) {
  if (size === 2) return BRAND.map((text, i) => ({ id: `brand-${i + 1}`, parts: [{ text, tone: 'planMode' }] }))
  if (size === 1) return [{ id: 'brand-1', parts: [{ text: 'AKILI', tone: 'planMode', bold: true }] }]
  return []
}

export function titleSize({ cols, rows, n } = {}) {
  const byWidth = !(cols > 0) || cols >= 15 ? 2 : cols >= 5 ? 1 : 0
  const byHeight = !(rows > 0) || n + 2 <= rows ? 2 : n + 1 === rows ? 1 : 0
  return Math.min(byWidth, byHeight)
}

function headerRows(view, cols, titled) {
  const wide = cols > 0
  const avail = wide ? cols - (titled ? 0 : 'Akili  '.length) : Infinity
  const title = titled ? [] : [{ text: 'Akili', bold: true }]
  if (view.spec && avail >= 1) title.push({ text: titled ? shortenMiddle(view.spec, avail) : `  ${shortenMiddle(view.spec, avail)}` })
  const label = branchLabel(view.branch)
  const branch = view.branch && view.branch.kind === 'branch' ? `⎇ ${label}` : label
  const tail = `${view.archived ? ` · ${STRINGS.archived}` : ''}${view.moreActive > 0 && view.spec ? ` ${STRINGS.moreActive(view.moreActive)}` : ''}`
  const room = wide ? Math.max(1, cols - tail.length) : Infinity
  const parts = [{ text: shortenMiddle(branch, room), tone: 'inactive' }]
  if (tail) parts.push({ text: tail, tone: 'inactive' })
  return [...(title.length ? [{ id: 'title', parts: title }] : []), { id: 'branch', parts }]
}

// Everything the pane draws, in order. `cols` is `bodyColumns`; a missing or non-positive one cuts nothing.
// The Next row carries `next: { command, args, label, pending }`; `label` is already cut to `cols - 2`.
export function paneRows({ view = null, usage = null, sums = null, pending = null, cols, rows: visible, host = null, skillsUi = null } = {}) {
  const width = cols > 0 ? cols : 0
  const s = stepShape(ladderStep({ view, usage, sums, cols }))
  const rule = (id) => ({ id, parts: [{ text: BAR.rule.repeat(width || BAR.ruleDefault), tone: 'subtle' }] })
  // `size` 0 draws the 1.0.0 head; the body down to Next is the same either way, so its count `n` sizes the title.
  const build = (size) => {
    const rows = [...brandRows(size)]
    if (!view) {
      if (size === 0) rows.push({ id: 'title', parts: [{ text: 'Akili', bold: true }] })
    } else {
      rows.push(...headerRows(view, width, size > 0), rule('rule-top'), constitutionRow(view.constitution, s))
      const empty = emptyStateText(view)
      if (view.spec && !empty) rows.push(cycleRow(view.phases, s), ...phaseRows(view.phases, s))
      else if (empty) rows.push({ id: 'empty', parts: [{ text: empty, dim: true }] })
      errorLines(view.errors, width).forEach((text, i) => rows.push({ id: `error-${i}`, parts: [{ text, tone: 'error' }] }))
      rows.push(rule('rule-tokens'))
    }
    rows.push(ctxRow(usage, s))
    if (s.session) rows.push(sessionRow(usage, sums, s))
    rows.push(modelRow(host && host.model, s, width))
    if (view && view.next) {
      const label = formatNext(view.next)
      const text = width ? (width > 2 ? fitLine(label, width - 2) : '') : label
      rows.push({ id: 'gap', parts: [] })
      rows.push({ id: 'next', parts: [{ text }], next: { command: view.next.command, args: view.next.args, label: text, pending: !!pending } })
    }
    return rows
  }
  let rows = build(0)
  const size = titleSize({ cols, rows: visible, n: rows.length })
  if (size > 0) rows = build(size)
  rows.push(...skillsRows(host, skillsUi, pending, width, rule))
  return rows.map(({ protect, ...row }) => ({ ...row, parts: fitParts(row.parts, width, protect) }))
}
