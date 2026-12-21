// akili-panel hooks module (changes/akili-panel T5, design §3, §5, §6, §8).
// Read-only toward the project (FR-10): file list, exists and read only, no process (DD-17).
// Every hook passes the event on first with `next(e)` and returns what it resolved to; the
// plugin's own work runs afterwards on the clock, so a failure here never reaches the command.
// Only the /akili-panel hook answers for itself, without next.
import { atom, read, update } from 'claude-code'
import {
  STRINGS, MAX_KEPT, refresh, keptSpecFor, keepSpec, storeKey, paneRows, turnTokens, listedSkills,
  limitsFrom, parseAlertArgs, alertStep,
} from './flow.mjs'

const PANE = 'akili'
const TICK_MS = 30000
// The closed full layout's height: Next stays inside it (DD-P12, DD-3). 23 = 21 + the `usage` row and its reset line,
// counted from `paneRows` at the contract test's fixture (changes/usage-guard-panel P-12, DD-4).
const PANE_ROWS = 23
const ALERT_KEY = 'usage-alert' // @akili-spec changes/usage-guard-panel: the thresholds, one store key (design §5)
const ALERT_TOAST_MS = 10000
const OTHER_AKILI = /^akili-(?!panel$)/

const view = atom({ plugin: 'akili-panel', key: 'view' }, null, { shape: 'view-1' })
const tokens = atom({ plugin: 'akili-panel', key: 'tokens' }, { in: 0, out: 0 }, { shape: 'tokens-1' })
const usage = atom({ plugin: 'akili-panel', key: 'usage' }, {}, { shape: 'usage-1' })
const opened = atom({ plugin: 'akili-panel', key: 'opened' }, false)
const pending = atom({ plugin: 'akili-panel', key: 'pending' }, null)
const host = atom({ plugin: 'akili-panel', key: 'host' }, { model: null, skills: null }, { shape: 'host-1' })
const skillsUi = atom({ plugin: 'akili-panel', key: 'skillsUi' }, { open: false, group: null })
// @akili-spec changes/usage-guard-panel FR-7: per window `{ fired, resetsAt? }`, session only; `{}` = both armed.
const alerts = atom({ plugin: 'akili-panel', key: 'alerts' }, {}, { shape: 'alerts-1' })

const reasonOf = (err) => String((err && err.message) || err)
const passOn = ($, e, next) => next(e)

// ------------------------------------------------------------ refresh (the only disk reader)

const ioOver = ($) => ({
  list: (p) => $.fs.list(p),
  exists: (p) => $.fs.exists(p),
  read: (p) => $.fs.read(p),
})

// The host's record decides, not `opened`: /clear can wipe the session atoms while the pane stays up (the
// docs say nothing of what survives it), so a placed `akili` pane restores `opened`, and one gone clears it.
async function paneIsUp($) {
  const up = (await $.ui.panes()).some((pane) => pane.id === PANE && pane.isPlaced)
  if (up !== (await read($, opened))) await update($, opened, () => up)
  return up
}

async function refreshOnce($) {
  if (!(await paneIsUp($))) return
  const root = await $.session.root()
  const kept = await $.store.get(storeKey(root))
  const snapshot = await refresh(ioOver($), root, kept && typeof kept.path === 'string' ? kept.path : null)
  snapshot.refreshedAt = await $.clock.now()
  await update($, view, () => snapshot)
  await refreshHost($)
}

// The host's two answers, each on its own: a rejection writes null for that field and logs once (DD-2, NFR-4).
// Only this function calls them; the render reads the atom.
async function refreshHost($) {
  const [model, names] = await Promise.all([
    $.session.model().catch((err) => { $.ui.log(`akili-panel: model read failed: ${reasonOf(err)}`); return null }),
    $.command.list().catch((err) => { $.ui.log(`akili-panel: command list failed: ${reasonOf(err)}`); return null }),
  ])
  const listed = Array.isArray(names) ? listedSkills(names.map((c) => c && c.name)) : null
  const skills = listed ? [...listed.core, ...listed.conditional, ...listed.stack].map((e) => e.name) : null
  await update($, host, () => ({ model: typeof model === 'string' && model ? model : null, skills }))
}

// Coalesced: one refresh in flight, one queued behind it (DD-5).
let inFlight = false
let again = false
async function runRefresh($) {
  if (inFlight) { again = true; return }
  inFlight = true
  try {
    do { again = false; await refreshOnce($) } while (again)
  } catch (err) {
    $.ui.log(`akili-panel: refresh failed: ${reasonOf(err)}`)
  } finally {
    inFlight = false
  }
}

const later = ($, work) => { try { $.clock.after(0, () => { void work().catch(() => {}) }) } catch (err) { /* fail open */ } }

// ------------------------------------------------------------ scheduled work

async function recordKept($, command, args) {
  const path = keptSpecFor(command, args)
  if (!path) return
  const root = await $.session.root()
  const key = storeKey(root)
  const keys = (await $.store.keys()).filter((k) => k.startsWith('spec:'))
  const at = await $.clock.now()
  let entries = {}
  if (keys.filter((k) => k !== key).length >= MAX_KEPT) {
    for (const k of keys) {
      const v = await $.store.get(k)
      if (v && typeof v.path === 'string') entries[k] = v
    }
  }
  const next = keepSpec(entries, root, path, at)
  await $.store.set(key, next[key])
  for (const k of Object.keys(entries)) if (!(k in next)) await $.store.delete(k)
}

async function afterRun($, command, args) {
  await recordKept($, command, args)
  await runRefresh($)
}

async function addTurn($, turnUsage) {
  const t = turnTokens(turnUsage)
  await update($, tokens, (s) => ({ in: s.in + t.in, out: s.out + t.out }))
}

const usageFrom = (context, cost, rateLimits) => {
  const c = context || {}
  const out = { ctxWindow: c.window }
  if (typeof c.percent === 'number') { out.ctxPercent = c.percent; out.ctxTokens = c.tokens }
  if (cost && typeof cost.usd === 'number') out.usd = cost.usd
  out.limits = limitsFrom(rateLimits) // FR-1: only the 5h and week windows, each report replaces the last
  return out
}

// @akili-spec changes/usage-guard-panel FR-5, FR-6, FR-7, W-1: the thresholds are read first, then `alertStep` runs INSIDE
// the alerts atom's update, so two overlapping checks cannot both toast. `update` may re-run the function on a version
// miss, so the toasts of the last run are the ones kept (the capture of `press`). Toasts go out after the update.
async function checkAlerts($, limits) {
  try {
    const thresholds = await $.store.get(ALERT_KEY)
    const now = await $.clock.now()
    let toasts = []
    await update($, alerts, (state) => {
      const step = alertStep({ readings: limits, thresholds, state, now })
      toasts = step.toasts
      return step.state
    })
    for (const t of toasts) await $.ui.toast(t.text, { timeoutMs: ALERT_TOAST_MS }) // awaited: a rejection is logged below, never raised (FR-6)
  } catch (err) {
    $.ui.log(`akili-panel: usage alert check failed: ${reasonOf(err)}`)
  }
}

async function copyUsage($, measured) {
  const fresh = usageFrom(measured.context, measured.cost, measured.rateLimits)
  await update($, usage, () => fresh)
  await checkAlerts($, fresh.limits)
}

async function resetSums($) {
  await update($, tokens, () => ({ in: 0, out: 0 }))
  // The fill (ctxPercent, ctxTokens) and the readings go first, so a failed or hanging re-read leaves no stale fill or limits; `usd` stays until it answers.
  await update($, usage, (u) => { const { ctxPercent, ctxTokens, limits, ...rest } = u || {}; return rest })
  const measured = await $.session.usage()
  const fresh = usageFrom(measured.context, measured.cost, measured.rateLimits)
  await update($, usage, () => (typeof fresh.usd === 'number' ? { ctxWindow: fresh.ctxWindow, usd: fresh.usd, limits: fresh.limits } : { ctxWindow: fresh.ctxWindow, limits: fresh.limits }))
  await checkAlerts($, fresh.limits)
}

// ------------------------------------------------------------ the alert command (FR-3, FR-4, design §6)

const asThreshold = (v) => (Number.isInteger(v) && v >= 1 && v <= 100 ? v : null)

// The own /akili-panel hook answers `{ text }` and never opens the pane or toasts. A store failure is its answer (C-4).
async function alertCommand($, args) {
  const cmd = parseAlertArgs(args)
  if (!cmd || cmd.kind === 'reject') return { text: STRINGS.alertRejected }
  try {
    const held = await $.store.get(ALERT_KEY, { isVersioned: true })
    const cur = held && held.value && typeof held.value === 'object' ? held.value : {}
    const stored = { week: asThreshold(cur.week), '5h': asThreshold(cur['5h']) }
    const line = (t) => STRINGS.alertStatus(t.week || 0, t['5h'] || 0)
    if (cmd.kind === 'show') return { text: line(stored) }
    const next = { ...stored }
    if (cmd.kind === 'set') next[cmd.window] = cmd.value
    else if (cmd.window) next[cmd.window] = null
    else { next.week = null; next['5h'] = null }
    const wrote = await $.store.set(ALERT_KEY, next, { ifVersion: held ? held.version : 0 })
    if (wrote && wrote.isSet === false) return { text: STRINGS.alertConflict } // another session changed the key (S-8)
    return { text: cmd.kind === 'off' && !cmd.window ? `${STRINGS.alertOff}\n${line(next)}` : line(next) }
  } catch (err) {
    return { text: STRINGS.alertNotSaved(reasonOf(err)) }
  }
}

// A Next run settled or was seen starting: release the guard, but only the press that set it (A1).
const clearPending = ($, since) => update($, pending, (cur) => (cur && cur.since === since ? null : cur))

async function afterTurnStart($, text) {
  const cur = await read($, pending)
  if (!cur || !new RegExp(`/${cur.command}(?![\\w-])`).test(text)) return
  await clearPending($, cur.since)
}

// One 30 s timer at most: a start cancels the one before it. Held in the module, so a reload that loses it
// can leave a second one running; refreshes coalesce (DD-5), so that costs a read, not a wrong figure.
let timer = null
function startTimer($) {
  try { if (timer) timer.cancel() } catch (err) { /* already gone */ }
  timer = $.clock.every(TICK_MS, () => { void runRefresh($).catch(() => {}) })
}

// After /clear (no session.start follows it): make sure a timer runs, and bring the body back now.
async function afterClear($) {
  startTimer($)
  await runRefresh($)
}

async function startSession($) {
  await update($, alerts, () => ({})) // R-1: a blind write, first: a new, resumed or forked session starts armed (FR-7)
  await $.command.register({ name: 'akili-panel', description: 'Open the Akili side pane', argumentHint: '[alert week|5h <1-100|off>]' })
  await update($, pending, () => null)
  await update($, skillsUi, () => ({ open: false, group: null }))
  await copyUsage($, await $.session.usage())
  startTimer($)
}

// ------------------------------------------------------------ the Next press (FR-7, DD-8, B1)

async function press($, next) {
  const since = await $.clock.now()
  let flipped = false
  await update($, pending, (cur) => {
    flipped = cur == null
    return flipped ? { since, command: next.command } : cur
  })
  if (!flipped) return
  later($, () => afterRun($, next.command, next.args))
  try {
    await $.command.run({ command: next.command, args: next.args })
  } catch (err) {
    $.ui.toast(STRINGS.runRefused(next.command, reasonOf(err)))
  } finally {
    await clearPending($, since)
  }
}

async function openPane($) {
  try {
    const opening = await $.ui.open({ id: PANE, title: 'Akili', backgroundColor: 'transparent', rows: PANE_ROWS })
    if (!opening.isPlaced) return { text: STRINGS.paneNotShown(opening.reason) }
    await update($, opened, () => true)
    await update($, skillsUi, () => ({ open: false, group: null }))
    later($, () => runRefresh($))
    return { text: STRINGS.paneOpened }
  } catch (err) {
    return { text: STRINGS.paneNotShown(reasonOf(err)) }
  }
}

// ------------------------------------------------------------ hooks

export const register = (on) => {
  on('session.start', async ($, e, next) => {
    const ran = await next(e)
    later($, () => startSession($).catch((err) => $.ui.log(`akili-panel: start failed: ${reasonOf(err)}`)))
    return ran
  })

  on('command.run', { command: 'akili-panel' }, ($, e) => (parseAlertArgs(e && e.args) ? alertCommand($, e.args) : openPane($)))

  on('command.run', { command: OTHER_AKILI }, async ($, e, next) => {
    const ran = await next(e)
    later($, () => afterRun($, e.command, e.args))
    return ran
  }).catch(passOn)

  on('command.run', { command: 'model' }, async ($, e, next) => {
    const ran = await next(e)
    later($, () => runRefresh($))
    return ran
  }).catch(passOn)

  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const ran = await next(e)
    if (/^akili-/.test(String(e.skill || ''))) later($, () => afterRun($, String(e.skill), String(e.args || '')))
    return ran
  }).catch(passOn)

  on('turn.start', async ($, e, next) => {
    const ran = await next(e)
    if (!e.agentId) later($, () => afterTurnStart($, String(e.text || '')))
    return ran
  })

  on('turn.complete', async ($, e, next) => {
    const ran = await next(e)
    later($, () => addTurn($, e.usage))
    if (!e.agentId) later($, () => runRefresh($))
    return ran
  })

  on('session.measure', async ($, e, next) => {
    const ran = await next(e)
    later($, () => copyUsage($, e))
    return ran
  })

  on('session.end', async ($, e, next) => {
    const ran = await next(e)
    if (e.reason === 'clear' || e.reason === 'resume') later($, () => resetSums($))
    if (e.reason === 'clear') later($, () => afterClear($))
    return ran
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const v = await read($, view)
    const sums = await read($, tokens)
    const used = await read($, usage)
    const busy = await read($, pending)
    const hostNow = await read($, host)
    const ui = await read($, skillsUi)
    const cols = e.props && e.props.bodyColumns
    const visible = e.props && e.props.scroll && e.props.scroll.bodyRows
    const rows = paneRows({ view: v, usage: used, sums, pending: busy, cols, rows: visible, host: hostNow, skillsUi: ui })
    const part = (p) => <Text color={p.tone} bold={p.bold} dimColor={p.dim}>{p.text}</Text>
    const pressed = (row) => {
      const p = row.press
      if (p.kind === 'skills') return () => update($, skillsUi, (s) => ({ open: !s.open, group: null }))
      if (p.kind === 'group') return () => update($, skillsUi, (s) => ({ ...s, group: s.group === p.binding ? null : p.binding }))
      return () => press($, { command: p.name, args: '' })
    }
    const draw = (row) => {
      if (row.press) return <Button key={row.id} plain onPress={pressed(row)}><Text>{row.parts.map(part)}</Text></Button>
      if (!row.next) return <Text>{row.parts.length ? row.parts.map(part) : ' '}</Text>
      if (!row.next.label) return null // 1 to 2 columns: no room for a chip (FR-7)
      if (e.surface !== 'terminal') {
        return <Button key="next" variant="primary" dimColor={row.next.pending} onPress={() => press($, v.next)}>{row.next.label}</Button>
      }
      const fill = row.next.pending ? {} : { backgroundColor: 'suggestion', color: 'inverseText', bold: true }
      return <Button key="next" plain dimColor={row.next.pending} onPress={() => press($, v.next)}><Text {...fill}>{` ${row.next.label} `}</Text></Button>
    }
    return <Box flexDirection="column">{rows.map(draw)}</Box>
  })
}
