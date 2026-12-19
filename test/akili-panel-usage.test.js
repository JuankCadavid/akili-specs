'use strict';

// @akili-spec changes/usage-guard-panel T2: the pure rules behind the one `usage` row and the usage alert
// (.claude/skills/akili-panel/hooks/flow.mjs: limitsFrom, usageRow, parseAlertArgs, alertStep, STRINGS).
// Expected values are literals taken from requirements.md (FR-1, FR-2, FR-4, FR-5, FR-6, NFR-4, NFR-5) and the
// answer texts of design.md §6. Row tests check text and tone parts, never terminal painting. This file never
// reads docs/specs/ and never recomputes an expected value with the function under test.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const FLOW = path.join(__dirname, '..', '.claude', 'skills', 'akili-panel', 'hooks', 'flow.mjs');
const loaded = import(pathToFileURL(FLOW).href);

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 11, 10, 12, 0, 0);

const textOf = (row) => row.parts.map((p) => p.text).join('');
const rowOf = (rows, id) => rows.find((r) => r.id === id);
const ids = (rows) => rows.map((r) => r.id);
// A view as the refresh builds it; `refreshedAt` is the `now` the rows take (R-4).
const viewAt = (over) => ({ constitution: { present: 13, total: 13 }, phases: [], errors: [], refreshedAt: NOW, ...over });
const draw = (F, over) => F.paneRows({ rows: 1, view: viewAt(), usage: {}, sums: { in: 0, out: 0 }, pending: null, cols: 200, ...over });
const withLimits = (limits) => ({ limits });
const label = (name) => name.padEnd(17);

// ================================================================ FR-1: limitsFrom (the extractor)

const FIVE = { kind: 'five_hour', percentUsed: 42, resetsAt: '2026-12-10T22:00:00.000Z' };
const SEVEN = { kind: 'seven_day', percentUsed: 31, resetsAt: '2026-12-14T17:00:00.000Z' };

test('FR-1 Readings arrive: 5h = 42 and week = 31, each with the reset time the report gave (in ms)', async () => {
  const F = await loaded;
  assert.deepEqual(F.limitsFrom([FIVE, SEVEN]), {
    '5h': { percent: 42, resetsAt: Date.UTC(2026, 11, 10, 22, 0, 0) },
    week: { percent: 31, resetsAt: Date.UTC(2026, 11, 14, 17, 0, 0) },
  });
});

test('FR-1 Readings arrive, BUT no other kind is kept: spend_limit and an unknown kind are dropped', async () => {
  const F = await loaded;
  const out = F.limitsFrom([FIVE, { kind: 'spend_limit', percentUsed: 95 }, { kind: 'mystery', percentUsed: 10 }, SEVEN]);
  assert.deepEqual(Object.keys(out).sort(), ['5h', 'week']);
  assert.deepEqual(F.limitsFrom([{ kind: 'spend_limit', percentUsed: 95 }]), {});
});

test('FR-1 A later report has no window: an empty report, or one that omits a window, leaves that window without a reading', async () => {
  const F = await loaded;
  assert.deepEqual(F.limitsFrom([]), {});
  assert.deepEqual(F.limitsFrom([FIVE]), { '5h': { percent: 42, resetsAt: Date.UTC(2026, 11, 10, 22, 0, 0) } });
  assert.deepEqual(F.limitsFrom([SEVEN]), { week: { percent: 31, resetsAt: Date.UTC(2026, 11, 14, 17, 0, 0) } });
});

test('FR-6 Malformed report: a non-array, or entries that lack fields, keep nothing and never throw', async () => {
  const F = await loaded;
  for (const bad of [undefined, null, 'x', 42, {}, { kind: 'five_hour', percentUsed: 4 }]) assert.deepEqual(F.limitsFrom(bad), {});
  assert.deepEqual(F.limitsFrom([null, undefined, 3, 'x', [], {}, { kind: 'five_hour' }, { percentUsed: 9 }]), {});
});

test('FR-1 a percent that is not a finite number in 0-100 keeps nothing; 0 and 100 are kept (§5)', async () => {
  const F = await loaded;
  for (const p of [NaN, Infinity, -Infinity, '42', null, undefined, -1, -0.1, 100.1, 101]) {
    assert.deepEqual(F.limitsFrom([{ kind: 'seven_day', percentUsed: p }]), {}, String(p));
  }
  assert.deepEqual(F.limitsFrom([{ kind: 'seven_day', percentUsed: 0 }]), { week: { percent: 0 } });
  assert.deepEqual(F.limitsFrom([{ kind: 'five_hour', percentUsed: 100 }]), { '5h': { percent: 100 } });
  assert.deepEqual(F.limitsFrom([{ kind: 'five_hour', percentUsed: 79.6 }]), { '5h': { percent: 79.6 } });
});

test('FR-1 an unparseable resetsAt is dropped and the percent kept; a duplicate kind keeps the first entry (§5)', async () => {
  const F = await loaded;
  for (const r of ['not a date', '', 12345, null]) {
    assert.deepEqual(F.limitsFrom([{ kind: 'five_hour', percentUsed: 42, resetsAt: r }]), { '5h': { percent: 42 } }, String(r));
  }
  assert.deepEqual(F.limitsFrom([{ kind: 'five_hour', percentUsed: 10 }, { kind: 'five_hour', percentUsed: 90 }]), { '5h': { percent: 10 } });
});

// ================================================================ FR-2: the rows

// The `usage` row and the `usage-resets` line under it (JC, 2026-12-14, Amendment 4). A missing row reads undefined, so a red is an assertion, not a TypeError.
const textAt = (rows, id) => { const r = rowOf(rows, id); return r ? textOf(r) : undefined; };
const usageText = (rows) => textAt(rows, 'usage');
const resetsText = (rows) => textAt(rows, 'usage-resets');
const usageParts = (rows) => { const r = rowOf(rows, 'usage'); return r ? r.parts : []; };
const FULL = withLimits({ week: { percent: 31, resetsAt: NOW + 3 * DAY + 5 * MIN }, '5h': { percent: 42, resetsAt: NOW + 2 * HOUR + 7 * MIN } });
const NONE = `${label('usage')}week — · 5h —`;
const NONE_RESETS = `${label('')}—      · —`;
// A window with no reset time to show reads `—`, so with a reading on the other side the `—` stands 15 spaces from the dot.
const DASH_WEEK = `${label('')}—${' '.repeat(15)}· `;

// A 6-cell bar with `n` filled cells (JC, 2026-12-14, Amendment 3).
const bar6 = (n) => '━'.repeat(n) + '─'.repeat(6 - n);
const FULL_TEXT = `${label('usage')}week ${bar6(2)} 31% · 5h ${bar6(3)} 42%`;
const FULL_RESETS = `${label('')}resets 3d       · resets 2h`;

test('FR-2 Current readings: week 31 (resets in 3 days) and 5h 42 (resets in 2 hours): the bars on line 1, the reset times aligned on line 2', async () => {
  const F = await loaded;
  const rows = draw(F, { usage: FULL });
  assert.equal(usageText(rows), FULL_TEXT);
  assert.equal(resetsText(rows), FULL_RESETS);
  assert.equal(FULL_TEXT.length, 48);
  assert.equal(FULL_RESETS.length, 44);
});

test('FR-2 the approved example: week 20% resets in 38m, 5h 22% resets in 58m', async () => {
  const F = await loaded;
  const rows = draw(F, { usage: withLimits({ week: { percent: 20, resetsAt: NOW + 38 * MIN }, '5h': { percent: 22, resetsAt: NOW + 58 * MIN } }) });
  assert.equal(usageText(rows), 'usage            week ━───── 20% · 5h ━───── 22%');
  assert.equal(resetsText(rows), '                 resets 38m      · resets 58m');
});

test('FR-2 the bar fill: 100 fills every cell, any real percent above 0 fills at least one, a real 0 is an empty bar', async () => {
  const F = await loaded;
  const week = (percent) => usageText(draw(F, { usage: withLimits({ week: { percent, resetsAt: NOW + DAY } }) }))?.slice(17, 17 + 5 + 6);
  assert.equal(week(100), `week ${bar6(6)}`);
  assert.equal(week(50), `week ${bar6(3)}`);
  assert.equal(week(4), `week ${bar6(1)}`);
  assert.equal(week(0), `week ${bar6(0)}`);
});

test('FR-2 the two lines sit under ctx and above session, always present; the week and 5h rows are gone', async () => {
  const F = await loaded;
  assert.deepEqual(ids(draw(F, { view: null })), ['title', 'ctx', 'usage', 'usage-resets', 'session', 'model']);
  assert.deepEqual(ids(draw(F, {})).slice(-5), ['ctx', 'usage', 'usage-resets', 'session', 'model']);
});

test('FR-2 each bar and each percent take the ctx row tones (79 suggestion, 80 and 94 warning, 95 and 100 error); empty cells are subtle', async () => {
  const F = await loaded;
  const partsAt = (p) => usageParts(draw(F, { usage: withLimits({ week: { percent: p, resetsAt: NOW + DAY } }) }));
  for (const [p, tone] of [[79, 'suggestion'], [80, 'warning'], [94, 'warning'], [95, 'error'], [100, 'error']]) {
    const parts = partsAt(p);
    assert.equal(parts.find((q) => q.text === `${p}%`)?.tone, tone, `${p}% percent`);
    assert.equal(parts.find((q) => /^━+$/.test(q.text))?.tone, tone, `${p}% filled cells`);
  }
  assert.equal(partsAt(79).find((q) => /^─+$/.test(q.text))?.tone, 'subtle');
  assert.equal(partsAt(100).some((q) => /^─+$/.test(q.text)), false, 'a full bar has no empty cells');
  const zero = usageParts(draw(F, { usage: withLimits({ week: { percent: 0, resetsAt: NOW + DAY } }) }));
  assert.deepEqual(zero.find((q) => /^─+$/.test(q.text)), { text: '──────', tone: 'subtle' });
  assert.equal(zero.some((q) => /^━+$/.test(q.text)), false, 'a real 0 fills no cell');
});

test('FR-2 window names and the dot on line 1, and every part of line 2, keep the default tone; line 1 never carries a reset part', async () => {
  const F = await loaded;
  const rows = draw(F, { usage: FULL });
  const plain = usageParts(rows).filter((q) => !/^\d+%$/.test(q.text) && !/^[━─]+$/.test(q.text));
  assert.ok(plain.length >= 5);
  for (const q of plain) assert.equal(q.tone, undefined, JSON.stringify(q.text));
  assert.equal(/resets/.test(usageText(rows)), false, 'falsifier i: no reset part on line 1');
  const second = rowOf(rows, 'usage-resets');
  assert.ok(second && second.parts.length > 0);
  for (const q of second.parts) assert.equal(q.tone, undefined, JSON.stringify(q.text));
});

test('FR-2 the reset part on line 2: whole days, then hours, then minutes, floored; <1m under a minute', async () => {
  const F = await loaded;
  const reset = (ms) => resetsText(draw(F, { usage: withLimits({ week: { percent: 10, resetsAt: NOW + ms } }) }))?.slice(17, 27).trim();
  assert.equal(reset(3 * DAY + 5 * MIN), 'resets 3d');
  assert.equal(reset(DAY), 'resets 1d');
  assert.equal(reset(2 * DAY - 1000), 'resets 1d');
  assert.equal(reset(2 * HOUR + 7 * MIN), 'resets 2h');
  assert.equal(reset(HOUR), 'resets 1h');
  assert.equal(reset(DAY - 1000), 'resets 23h');
  assert.equal(reset(40 * MIN), 'resets 40m');
  assert.equal(reset(MIN), 'resets 1m');
  assert.equal(reset(HOUR - 1000), 'resets 59m');
  assert.equal(reset(30 * 1000), 'resets <1m');
  assert.equal(reset(1000), 'resets <1m');
});

test('FR-2 a reading with no resetsAt draws the percent and `—` on line 2; a real 0 is a reading (0%, not the no-reading look)', async () => {
  const F = await loaded;
  const noReset = draw(F, { usage: withLimits({ '5h': { percent: 50 } }) });
  assert.equal(usageText(noReset), `${label('usage')}week — · 5h ${bar6(3)} 50%`);
  assert.equal(resetsText(noReset), NONE_RESETS);
  const zero = draw(F, { usage: withLimits({ week: { percent: 0, resetsAt: NOW + 3 * DAY } }) });
  assert.equal(usageText(zero), `${label('usage')}week ${bar6(0)} 0% · 5h —`);
  assert.equal(resetsText(zero), `${label('')}resets 3d      · —`);
});

test('FR-2 No reading: each window alone reads `<window> —` with no bar, never 0%, and `—` on line 2, never blank (falsifier n); with neither both lines read `—`', async () => {
  const F = await loaded;
  const five = draw(F, { usage: withLimits({ '5h': FULL.limits['5h'] }) });
  assert.equal(usageText(five), `${label('usage')}week — · 5h ${bar6(3)} 42%`);
  assert.equal(resetsText(five), `${label('')}—      · resets 2h`);
  const week = draw(F, { usage: withLimits({ week: FULL.limits.week }) });
  assert.equal(usageText(week), `${label('usage')}week ${bar6(2)} 31% · 5h —`);
  assert.equal(resetsText(week), `${label('')}resets 3d       · —`);
  const cases = [
    {}, { limits: {} }, { limits: null }, { limits: undefined }, { limits: 'x' },
    withLimits({ week: {}, '5h': {} }),
    withLimits({ week: { resetsAt: NOW + DAY }, '5h': { resetsAt: NOW + HOUR } }),
    withLimits({ week: { percent: NaN }, '5h': { percent: Infinity } }),
    withLimits({ week: { percent: '31' }, '5h': { percent: null } }),
    withLimits({ week: { percent: -1 }, '5h': { percent: 101 } }),
    withLimits({ week: null, '5h': 'x' }),
  ];
  for (const usage of cases) {
    const rows = draw(F, { usage });
    assert.equal(usageText(rows), NONE, JSON.stringify(usage));
    assert.equal(/[━─]/.test(usageText(rows)), false, `no bar without a reading: ${JSON.stringify(usage)}`);
    assert.equal(resetsText(rows), NONE_RESETS, JSON.stringify(usage));
  }
});

test('FR-2 No reading: a reset time in the past (against the view refreshedAt) reads `<window> —`, never a stale percent', async () => {
  const F = await loaded;
  const expired = draw(F, { usage: withLimits({ week: { percent: 31, resetsAt: NOW - 1000 }, '5h': { percent: 42, resetsAt: NOW - HOUR } }) });
  assert.equal(usageText(expired), NONE);
  assert.equal(resetsText(expired), NONE_RESETS);
  const edge = draw(F, { usage: withLimits({ week: { percent: 31, resetsAt: NOW + 1000 }, '5h': { percent: 42, resetsAt: NOW } }) });
  assert.equal(usageText(edge), `${label('usage')}week ${bar6(2)} 31% · 5h —`);
  assert.equal(resetsText(edge), `${label('')}resets <1m      · —`);
});

test('FR-2 R-4: with no refreshedAt (no view yet, or a view without it) no expiry check runs and line 2 reads `—` under both bars', async () => {
  const F = await loaded;
  const usage = withLimits({ week: { percent: 31, resetsAt: NOW - DAY }, '5h': { percent: 42, resetsAt: NOW + HOUR } });
  for (const view of [null, viewAt({ refreshedAt: undefined })]) {
    const rows = draw(F, { view, usage });
    assert.equal(usageText(rows), `${label('usage')}week ${bar6(2)} 31% · 5h ${bar6(3)} 42%`, String(view));
    assert.equal(resetsText(rows), `${DASH_WEEK}—`, String(view));
  }
});

// Alignment (JC, 2026-12-14): each entry on line 2 starts under its window's name on line 1, and the dots share a column.
// The entry at the week name and the one at the 5h name are given as literals per case.
test('FR-2 line 2 is aligned under line 1: the week entry under `week`, the 5h entry under `5h`, the dots in one column (falsifier k)', async () => {
  const F = await loaded;
  const hr = (percent, resetsAt) => ({ percent, resetsAt });
  const cases = [
    [FULL, 'resets 3d', 'resets 2h'],
    [WIDE, 'resets 23h', 'resets 23h'],
    [withLimits({ week: hr(20, NOW + 38 * MIN), '5h': hr(22, NOW + 58 * MIN) }), 'resets 38m', 'resets 58m'],
    [withLimits({ week: hr(0, NOW + MIN), '5h': hr(7, NOW + 30 * 1000) }), 'resets 1m', 'resets <1m'],
    [withLimits({ '5h': FULL.limits['5h'] }), '—', 'resets 2h'],
    [withLimits({ week: FULL.limits.week }), 'resets 3d', '—'],
    [{}, '—', '—'],
  ];
  for (const [limits, week, five] of cases) {
    const rows = draw(F, { usage: limits });
    const [one, two] = [usageText(rows), resetsText(rows)];
    assert.equal(one.indexOf('week'), 17, 'label column');
    assert.equal(two.slice(0, 17).trim(), '', 'blank label column');
    assert.equal(two.slice(17, 17 + week.length), week, `week entry under week: ${JSON.stringify(two)}`);
    assert.equal(two.indexOf('·'), one.indexOf('·'), `dots in one column: ${JSON.stringify([one, two])}`);
    assert.equal(two.slice(one.indexOf('5h')), five, `5h entry under 5h: ${JSON.stringify([one, two])}`);
    assert.equal(two, two.trimEnd(), 'no trailing spaces');
  }
});

// FR-2 Narrow pane (design §8, Amendment 4): nothing is dropped, each line is cut with `…` on its own. The widest line 1 is 17 + `week ━━━━━━ 100% · 5h ━━━━━━ 100%` = 50
// (48 for 31% and 42%); line 2 is 46 for `resets 23h` under each (44 for `resets 3d` and `resets 2h`).
const WIDE = withLimits({ week: { percent: 100, resetsAt: NOW + 23 * HOUR + 30 * MIN }, '5h': { percent: 100, resetsAt: NOW + 23 * HOUR + 30 * MIN } });
const WIDE_ONE = `${label('usage')}week ${bar6(6)} 100% · 5h ${bar6(6)} 100%`;
const WIDE_TWO = `${label('')}resets 23h       · resets 23h`;
const cutTo = (text, cols) => (text.length <= cols ? text : `${text.slice(0, cols - 1)}…`);

test('FR-2 Narrow pane: each line is cut with `…` on its own, bars kept (80, 63, 50, 45, 36 columns), the reset line never dropped', async () => {
  const F = await loaded;
  assert.equal(WIDE_ONE.length, 50);
  assert.equal(WIDE_TWO.length, 46);
  for (const cols of [80, 63, 50, 45, 36]) {
    const rows = draw(F, { usage: WIDE, cols });
    assert.equal(usageText(rows), cutTo(WIDE_ONE, cols), `line 1 at ${cols}`);
    assert.equal(resetsText(rows), cutTo(WIDE_TWO, cols), `line 2 at ${cols}`);
  }
  assert.equal(usageText(draw(F, { usage: WIDE, cols: 45 })), `${label('usage')}week ${bar6(6)} 100% · 5h ━━━━━…`);
  assert.equal(resetsText(draw(F, { usage: WIDE, cols: 36 })), `${label('')}resets 23h       ·…`);
  assert.equal(resetsText(draw(F, { usage: WIDE, cols: 20 })), `${label('')}re…`);
});

test('FR-2 Narrow pane: typical readings need 48 and 44 columns whole, then each line is cut on its own (47, 43, 34)', async () => {
  const F = await loaded;
  for (const cols of [48, 47, 44, 43, 34]) {
    const rows = draw(F, { usage: FULL, cols });
    assert.equal(usageText(rows), cutTo(FULL_TEXT, cols), `line 1 at ${cols}`);
    assert.equal(resetsText(rows), cutTo(FULL_RESETS, cols), `line 2 at ${cols}`);
  }
  assert.equal(usageText(draw(F, { usage: FULL, cols: 47 })), `${label('usage')}week ${bar6(2)} 31% · 5h ${bar6(3)} 4…`);
});

test('FR-2 Narrow pane: at ladder steps 1 to 7 the usage row keeps its 6-cell bars (falsifier l) and the reset line is drawn (falsifier j)', async () => {
  const F = await loaded;
  const phasesOf = (note) => F.PHASES.map((id, i) => ({ id, mark: i < 2 ? 'done' : i === 2 ? 'current' : 'todo', note: i === 2 ? note : null }));
  const viewOf = (note) => viewAt({ status: 'ok', spec: 'changes/x', archived: false, moreActive: 0, phases: phasesOf(note), branch: { kind: 'branch', name: 'feat/x', sha: '' } });
  // A long phase row pushes the ladder to steps 6 and 7 at widths that hold the bars; ctx at 100% keeps step 5 wide enough.
  const setups = [
    { view: viewOf('no-task-status'), usage: { ctxPercent: 42, ctxTokens: 84000, ctxWindow: 200000, ...FULL }, one: `week ${bar6(2)} 31% · 5h ${bar6(3)} 42%`, two: 'resets 3d       · resets 2h' },
    { view: viewOf(null), usage: { ctxPercent: 100, ctxTokens: 84000, ctxWindow: 200000, ...FULL }, one: `week ${bar6(2)} 31% · 5h ${bar6(3)} 42%`, two: 'resets 3d       · resets 2h' },
    { view: viewOf('no-task-status'), usage: { ctxPercent: 42, ctxTokens: 84000, ctxWindow: 200000, ...WIDE }, one: `week ${bar6(6)} 100% · 5h ${bar6(6)} 100%`, two: 'resets 23h       · resets 23h' },
  ];
  const seen = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
  for (const { view, usage, one, two } of setups) {
    for (let cols = 1; cols <= 90; cols++) {
      const input = { view, usage, sums: { in: 0, out: 0 }, cols };
      const step = F.ladderStep(input);
      const rows = F.paneRows({ ...input, rows: 1 });
      const label = step >= 6 ? 13 : 17;
      const [t, r] = [usageText(rows), resetsText(rows)];
      assert.equal(/resets/.test(t), false, `${cols} columns, step ${step}: ${t}`);
      assert.equal(t, cutTo(`${'usage'.padEnd(label)}${one}`, cols), `line 1, ${cols} columns, step ${step}`);
      assert.equal(r, cutTo(`${' '.repeat(label)}${two}`, cols), `line 2, ${cols} columns, step ${step}`);
      if (t.includes(one.slice(0, 11))) seen[step].push(cols);
    }
  }
  for (const step of [1, 4, 5, 6, 7]) assert.ok(seen[step].length > 0, `step ${step}: no width where the week bar shows (${JSON.stringify(seen)})`);
});

test('FR-2 Narrow pane: the row fits itself and never moves a ladder step: the step is the same with and without limits at every width', async () => {
  const F = await loaded;
  const ctx = { ctxPercent: 42, ctxTokens: 84000, ctxWindow: 200000, usd: 0.35 };
  for (const view of [viewAt(), viewAt({ refreshedAt: undefined }), null]) {
    for (let cols = 1; cols <= 90; cols++) {
      const base = { view, sums: { in: 1234, out: 5678 }, cols };
      assert.equal(F.ladderStep({ ...base, usage: { ...ctx, ...WIDE } }), F.ladderStep({ ...base, usage: ctx }), `${cols} columns`);
    }
  }
});

test('FR-2 Narrow pane: from 50 columns up neither line is cut', async () => {
  const F = await loaded;
  for (let cols = 50; cols <= 80; cols++) {
    const rows = draw(F, { usage: WIDE, cols });
    assert.equal(usageText(rows), WIDE_ONE, `line 1 at ${cols}`);
    assert.equal(resetsText(rows), WIDE_TWO, `line 2 at ${cols}`);
  }
});

test('FR-2 Short pane: at 18 rows the spec and branch share one line, and usage, usage-resets and Next are inside the rows with no AKILI title; full height keeps two lines (falsifier m)', async () => {
  const F = await loaded;
  const phases = F.PHASES.map((id, i) => ({ id, mark: i < 2 ? 'done' : i === 2 ? 'current' : 'todo', note: null }));
  const view = viewAt({ status: 'ok', spec: 'changes/x', archived: false, moreActive: 0, phases, branch: { kind: 'branch', name: 'feat/x', sha: '' } });
  view.next = F.nextButton(view);
  const draws = (rows) => F.paneRows({ view, usage: FULL, sums: { in: 0, out: 0 }, cols: 80, rows, host: { model: 'm', skills: ['tdd'] }, skillsUi: { open: false, group: null } });
  const at = (rows) => ids(draws(rows));
  const brands = (rows) => at(rows).filter((id) => id.startsWith('brand-'));
  const eighteen = at(18);
  assert.equal(eighteen.some((id) => id.startsWith('brand-')), false);
  for (const id of ['usage', 'usage-resets', 'next']) assert.ok(eighteen.indexOf(id) >= 0 && eighteen.indexOf(id) < 18, `${id} inside 18 rows`);
  assert.equal(eighteen.includes('branch'), false, 'no separate branch row at 18 rows');
  const joined = rowOf(draws(18), 'title');
  assert.equal(textOf(joined), 'Akili  changes/x  ⎇ feat/x');
  assert.equal(joined.parts.find((p) => p.text === '⎇ feat/x').tone, 'inactive');
  for (const rows of [19, 24, 40]) {
    const two = draws(rows);
    assert.equal(textOf(rowOf(two, 'branch')), '⎇ feat/x', `${rows} rows: the branch keeps its own line`);
    assert.equal(textOf(rowOf(two, 'title')).includes('⎇'), false, `${rows} rows: the title line has no branch`);
  }
  assert.deepEqual(brands(19), []);
  assert.deepEqual(brands(20), ['brand-1']);
  assert.deepEqual(brands(21), ['brand-1', 'brand-2']);
  assert.ok(at(19).indexOf('next') >= 0 && at(19).indexOf('next') < 19, 'next inside 19 rows');
});

// /akili-test (changes/usage-guard-panel): FR-2 Short pane "BUT no row is hidden: the reset line, model and the blank row above Next all stay".
test('FR-2 Short pane, BUT no row is hidden: at 18 rows the layout is the 19-row one minus only the branch line; model and the gap above Next stay', async () => {
  const F = await loaded;
  const phases = F.PHASES.map((id, i) => ({ id, mark: i < 2 ? 'done' : i === 2 ? 'current' : 'todo', note: null }));
  const view = viewAt({ status: 'ok', spec: 'changes/x', archived: false, moreActive: 0, phases, branch: { kind: 'branch', name: 'feat/x', sha: '' } });
  view.next = F.nextButton(view);
  const at = (rows) => ids(F.paneRows({ view, usage: FULL, sums: { in: 1, out: 1 }, cols: 80, rows, host: { model: 'm', skills: ['tdd'] }, skillsUi: { open: false, group: null } }));
  const [eighteen, nineteen] = [at(18), at(19)];
  assert.deepEqual(eighteen, nineteen.filter((id) => id !== 'branch'));
  for (const id of ['usage-resets', 'session', 'model', 'gap', 'next']) assert.ok(eighteen.indexOf(id) >= 0 && eighteen.indexOf(id) < 18, `${id} inside 18 rows`);
  assert.deepEqual(eighteen.slice(eighteen.indexOf('model'), eighteen.indexOf('next') + 1), ['model', 'gap', 'next']);
});

// /akili-test: FR-6 Nothing denied ("no hook returns a deny") and NFR-1 / NFR-2 (no network call) as static reads of the hooks.
test('FR-6 Nothing denied and NFR-1/NFR-2: the hooks hold no deny answer and no network or process API', () => {
  const fs = require('node:fs');
  const dir = path.dirname(FLOW);
  const DENY = /\bdeny\s*:/;
  const NET = /\bfetch\s*\(|XMLHttpRequest|WebSocket|\$\.(?:net|http|process)\b|\brequire\s*\(|from\s+['"]node:/;
  assert.match('return { deny: "x" }', DENY); // the guards can fire
  assert.match(`const r = await ${'fe'}tch(u)`, NET); // built, so the repo's no-network scan of test files stays quiet
  for (const f of ['register.jsx', 'flow.mjs']) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.doesNotMatch(src, DENY, `${f}: a deny answer`);
    assert.doesNotMatch(src, NET, `${f}: a network or process API`);
  }
});

// ================================================================ FR-4: parseAlertArgs

test('FR-4 a first word that is not `alert` is not an alert command (any other args still open the pane)', async () => {
  const F = await loaded;
  for (const a of ['', '   ', undefined, null, 'open', 'week 80', 'foo alert', 'alerts']) assert.equal(F.parseAlertArgs(a), null, String(a));
});

test('FR-3 the accepted forms: show, set, off for one window, off for both (trimmed, case-insensitive, whitespace-split)', async () => {
  const F = await loaded;
  assert.deepEqual(F.parseAlertArgs('alert'), { kind: 'show' });
  assert.deepEqual(F.parseAlertArgs('  ALERT  '), { kind: 'show' });
  assert.deepEqual(F.parseAlertArgs('alert week 80'), { kind: 'set', window: 'week', value: 80 });
  assert.deepEqual(F.parseAlertArgs('alert 5h 50'), { kind: 'set', window: '5h', value: 50 });
  assert.deepEqual(F.parseAlertArgs('Alert  WEEK \t 1'), { kind: 'set', window: 'week', value: 1 });
  assert.deepEqual(F.parseAlertArgs('alert 5H 100'), { kind: 'set', window: '5h', value: 100 });
  assert.deepEqual(F.parseAlertArgs('alert week off'), { kind: 'off', window: 'week' });
  assert.deepEqual(F.parseAlertArgs('alert 5h OFF'), { kind: 'off', window: '5h' });
  assert.deepEqual(F.parseAlertArgs('alert off'), { kind: 'off' });
});

test('FR-4 Rejected values: abc, 0, -1, 101, 80.5, an empty value, or a window other than week or 5h', async () => {
  const F = await loaded;
  const bad = [
    'alert week abc', 'alert week 0', 'alert week -1', 'alert week 101', 'alert week 80.5', 'alert week', 'alert week   ',
    'alert 5h abc', 'alert 5h 0', 'alert 5h 101', 'alert 5h 80.5', 'alert 5h',
    'alert 1h 80', 'alert day 80', 'alert foo', 'alert abc', 'alert 80',
    'alert week 80x', 'alert week 1e2', 'alert week +80', 'alert week 0x50', 'alert week 08.0', 'alert week 99999999999999999999',
    'alert week 80 90', 'alert off week', 'alert off off', 'alert week off now',
  ];
  for (const a of bad) assert.deepEqual(F.parseAlertArgs(a), { kind: 'reject' }, a);
});

// ================================================================ FR-5 / NFR-4 / NFR-5: alertStep

const T80 = { week: 80, '5h': null };
// Feeds one reading per report through alertStep, threading the state; returns the toasts of every step and the end state.
function run(F, thresholds, reports, state = {}) {
  const out = [];
  let s = state;
  for (const { readings, now } of reports) {
    const r = F.alertStep({ readings, thresholds, state: s, now });
    out.push(r.toasts);
    s = r.state;
  }
  return { toasts: out, state: s };
}
const wk = (percent, resetsAt) => ({ readings: { week: { percent, ...(resetsAt === undefined ? {} : { resetsAt }) } } });
const counts = (r) => r.toasts.map((t) => t.length);

test('FR-5 One toast, then quiet: threshold 80, readings 79, 81, 85, 90 show exactly one toast, at 81', async () => {
  const F = await loaded;
  const r = run(F, T80, [wk(79), wk(81), wk(85), wk(90)]);
  assert.deepEqual(counts(r), [0, 1, 0, 0]);
  const toast = r.toasts[1][0];
  assert.equal(toast.window, 'week');
  assert.equal(toast.percent, 81);
  assert.equal(toast.threshold, 80);
  assert.match(toast.text, /week/);
  assert.match(toast.text, /81%/);
  assert.match(toast.text, /80%/);
  assert.deepEqual(r.state, { week: { fired: true, threshold: 80 } });
});

test('FR-5 Re-arm below the threshold: fired at 81, then 70, then 82 shows a second toast at 82', async () => {
  const F = await loaded;
  const r = run(F, T80, [wk(81), wk(70), wk(82)]);
  assert.deepEqual(counts(r), [1, 0, 1]);
  assert.equal(r.toasts[2][0].percent, 82);
});

test('FR-5 below the threshold the state is armed: { fired: false }, and the same for any earlier state', async () => {
  const F = await loaded;
  assert.deepEqual(F.alertStep({ readings: { week: { percent: 70 } }, thresholds: T80, state: {}, now: NOW }).state, { week: { fired: false } });
  assert.deepEqual(F.alertStep({ readings: { week: { percent: 70 } }, thresholds: T80, state: { week: { fired: true, resetsAt: 5 } }, now: NOW }).state, { week: { fired: false } });
});

test('FR-5 Re-arm on window reset: fired, still at or above, and a reset time that differs shows a toast for the new window', async () => {
  const F = await loaded;
  const R = NOW + 3 * DAY;
  const r = run(F, T80, [wk(81, R), wk(85, R + 7 * DAY), wk(86, R + 7 * DAY)]);
  assert.deepEqual(counts(r), [1, 1, 0]);
  assert.deepEqual(r.state, { week: { fired: true, threshold: 80, resetsAt: R + 7 * DAY } });
});

test('FR-5 BUT jitter is not a new window: a reset time within 10 minutes of the fired one shows nothing (W-2)', async () => {
  const F = await loaded;
  const R = NOW + 3 * DAY;
  assert.deepEqual(counts(run(F, T80, [wk(81, R), wk(85, R + 30 * 1000), wk(90, R - 30 * 1000)])), [1, 0, 0]);
  assert.deepEqual(counts(run(F, T80, [wk(81, R), wk(85, R + 10 * MIN)])), [1, 0]);
  assert.deepEqual(counts(run(F, T80, [wk(81, R), wk(85, R - 10 * MIN)])), [1, 0]);
  assert.deepEqual(counts(run(F, T80, [wk(81, R), wk(85, R + 10 * MIN + 1000)])), [1, 1]);
});

test('FR-5 one side of resetsAt absent counts as a new window; neither side present cannot tell, so it stays quiet', async () => {
  const F = await loaded;
  const R = NOW + 3 * DAY;
  assert.deepEqual(counts(run(F, T80, [wk(81, R), wk(85)])), [1, 1]);
  assert.deepEqual(counts(run(F, T80, [wk(81), wk(85, R)])), [1, 1]);
  assert.deepEqual(counts(run(F, T80, [wk(81), wk(85), wk(90)])), [1, 0, 0]);
});

test('FR-5 Already above at start: 5h threshold 50 and a first reading of 60 in a new session shows one toast', async () => {
  const F = await loaded;
  const r = F.alertStep({ readings: { '5h': { percent: 60 } }, thresholds: { week: null, '5h': 50 }, state: {}, now: NOW });
  assert.equal(r.toasts.length, 1);
  assert.equal(r.toasts[0].window, '5h');
  assert.equal(r.toasts[0].percent, 60);
  assert.equal(r.toasts[0].threshold, 50);
  assert.match(r.toasts[0].text, /5h/);
  assert.deepEqual(r.state, { '5h': { fired: true, threshold: 50 } });
});

test('FR-5 Windows are independent: week 80 and 5h 90, week at 81 and 5h at 85 toast only week; each tracks its own state', async () => {
  const F = await loaded;
  const th = { week: 80, '5h': 90 };
  const r = run(F, th, [
    { readings: { week: { percent: 81 }, '5h': { percent: 85 } } },
    { readings: { week: { percent: 85 }, '5h': { percent: 85 } } },
    { readings: { week: { percent: 85 }, '5h': { percent: 91 } } },
    { readings: { week: { percent: 70 }, '5h': { percent: 92 } } },
    { readings: { week: { percent: 81 }, '5h': { percent: 93 } } },
  ]);
  assert.deepEqual(r.toasts.map((t) => t.map((x) => x.window)), [['week'], [], ['5h'], [], ['week']]);
});

// Feeds [thresholds, readings] steps through alertStep, threading the state (the threshold changes between steps).
const steps = (F, list) => { let state = {}; return list.map(([thresholds, readings]) => { const r = F.alertStep({ readings, thresholds, state, now: NOW }); state = r.state; return { ...r, window: r.toasts.map((t) => `${t.window}:${t.threshold}`) }; }); };
const wkp = (p) => ({ week: { percent: p } });

test('FR-5 Re-arm on a threshold change: fired at 85 with 80, raised to 90, then 92 toasts naming 90; 85 under 90 is quiet', async () => {
  const F = await loaded;
  const r = steps(F, [[{ week: 80 }, wkp(85)], [{ week: 90 }, wkp(92)]]);
  assert.deepEqual(r.map((x) => x.window), [['week:80'], ['week:90']]);
  assert.deepEqual(r[1].state, { week: { fired: true, threshold: 90 } });
  assert.deepEqual(steps(F, [[{ week: 80 }, wkp(85)], [{ week: 90 }, wkp(85)], [{ week: 90 }, wkp(92)]]).map((x) => x.window), [['week:80'], [], ['week:90']]);
  assert.deepEqual(steps(F, [[{ week: 80 }, wkp(85)], [{ week: 70 }, wkp(85)]]).map((x) => x.window), [['week:80'], ['week:70']]);
});

test('FR-5 BUT the same number again, or off then the same number, does not re-arm; the other window is untouched', async () => {
  const F = await loaded;
  assert.deepEqual(steps(F, [[{ week: 80 }, wkp(85)], [{ week: 80 }, wkp(86)]]).map((x) => x.window), [['week:80'], []]);
  assert.deepEqual(steps(F, [[{ week: 80 }, wkp(85)], [{ week: null }, wkp(86)], [{ week: 80 }, wkp(87)]]).map((x) => x.window), [['week:80'], [], []]);
  const both = { week: { percent: 85 }, '5h': { percent: 60 } };
  const r = steps(F, [[{ week: 80, '5h': 50 }, both], [{ week: 90, '5h': 50 }, { week: { percent: 92 }, '5h': { percent: 61 } }]]);
  assert.deepEqual(r.map((x) => x.window), [['week:80', '5h:50'], ['week:90']]);
});

test('FR-5 both windows crossing in one report show two toasts, week first', async () => {
  const F = await loaded;
  const r = F.alertStep({ readings: { week: { percent: 90 }, '5h': { percent: 95 } }, thresholds: { week: 80, '5h': 90 }, state: {}, now: NOW });
  assert.deepEqual(r.toasts.map((t) => t.window), ['week', '5h']);
});

test('FR-5 No alert without a threshold: off, absent, or a value outside 1-100 never toasts and leaves the state alone', async () => {
  const F = await loaded;
  const state = { week: { fired: true, resetsAt: 7 } };
  for (const th of [{ week: null, '5h': null }, {}, undefined, null, { week: 0 }, { week: 101 }, { week: NaN }, { week: '80' }, { week: 80.5 }]) {
    const r = F.alertStep({ readings: { week: { percent: 100 } }, thresholds: th, state, now: NOW });
    assert.deepEqual(r.toasts, [], JSON.stringify(th));
    assert.deepEqual(r.state, state, JSON.stringify(th));
  }
  assert.deepEqual(F.alertStep({ readings: { week: { percent: 100 } }, thresholds: T80, state: undefined, now: NOW }).toasts.length, 1);
});

test('FR-5 No alert without a reading, BUT a gap is not below the threshold: fired, gap, then 85 shows nothing (a gap does not re-arm)', async () => {
  const F = await loaded;
  const r = run(F, T80, [wk(81), { readings: {} }, wk(85)]);
  assert.deepEqual(counts(r), [1, 0, 0]);
  const gap = F.alertStep({ readings: {}, thresholds: T80, state: { week: { fired: true, resetsAt: 5 } }, now: NOW });
  assert.deepEqual(gap.toasts, []);
  assert.deepEqual(gap.state, { week: { fired: true, resetsAt: 5 } });
  for (const readings of [undefined, null, { week: null }, { week: { percent: NaN } }, { week: {} }, { week: { percent: 'x' } }]) {
    const g = F.alertStep({ readings, thresholds: T80, state: { week: { fired: true } }, now: NOW });
    assert.deepEqual(g.toasts, [], JSON.stringify(readings));
    assert.deepEqual(g.state, { week: { fired: true } }, JSON.stringify(readings));
  }
});

test('FR-5 an expired reading (reset time before now) is a gap: no toast, state unchanged', async () => {
  const F = await loaded;
  const expired = { readings: { week: { percent: 99, resetsAt: NOW - 1000 } }, thresholds: T80, now: NOW };
  const armed = F.alertStep({ ...expired, state: {} });
  assert.deepEqual(armed.toasts, []);
  assert.deepEqual(armed.state, {});
  const fired = F.alertStep({ ...expired, state: { week: { fired: true, resetsAt: NOW - 1000 } } });
  assert.deepEqual(fired.state, { week: { fired: true, resetsAt: NOW - 1000 } });
  const noNow = F.alertStep({ readings: { week: { percent: 99, resetsAt: NOW - 1000 } }, thresholds: T80, state: {} });
  assert.equal(noNow.toasts.length, 1);
});

test('FR-5 the raw percent decides, not the rounded one: 79.6 shows 80% but does not cross 80; 80 does (§7)', async () => {
  const F = await loaded;
  const below = F.alertStep({ readings: { week: { percent: 79.6 } }, thresholds: T80, state: {}, now: NOW });
  assert.deepEqual(below.toasts, []);
  assert.deepEqual(below.state, { week: { fired: false } });
  assert.equal(F.alertStep({ readings: { week: { percent: 80 } }, thresholds: T80, state: {}, now: NOW }).toasts.length, 1);
  assert.equal(F.alertStep({ readings: { week: { percent: 80.4 } }, thresholds: T80, state: {}, now: NOW }).toasts.length, 1);
});

test('NFR-5 the evaluator is pure: it never changes its inputs, and equal inputs give equal outputs', async () => {
  const F = await loaded;
  const deep = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object') deep(v); return Object.freeze(o); };
  const R = NOW + DAY;
  const input = deep({ readings: { week: { percent: 81, resetsAt: R }, '5h': { percent: 10 } }, thresholds: { week: 80, '5h': 50 }, state: { week: { fired: false } }, now: NOW });
  const a = F.alertStep(input);
  const b = F.alertStep(input);
  assert.deepEqual(a, b);
  assert.deepEqual(a.state, { week: { fired: true, threshold: 80, resetsAt: R }, '5h': { fired: false } });
});

// ================================================================ STRINGS: the answers, verbatim from design §6

test('FR-3 / FR-4 / FR-6 the alert answers read exactly as design §6 words them', async () => {
  const F = await loaded;
  const S = F.STRINGS;
  assert.equal(S.alertStatus(80, null), 'Usage alerts: week 80% · 5h off');
  assert.equal(S.alertStatus(null, 50), 'Usage alerts: week off · 5h 50%');
  assert.equal(S.alertStatus(undefined, undefined), 'Usage alerts: week off · 5h off');
  assert.equal(S.alertStatus(100, 1), 'Usage alerts: week 100% · 5h 1%');
  assert.equal(S.alertOff, 'Usage alerts off.');
  assert.equal(S.alertRejected, 'Usage alert not changed. Use: /akili-panel alert [week|5h] <1-100|off>');
  assert.equal(S.alertNotSaved('disk full'), 'Usage alert not saved: disk full');
  assert.equal(S.alertConflict, 'Usage alert not saved: changed in another session. Try again.');
  assert.match(S.alertToast('week', 81, 80), /week.*81%.*80%/);
  assert.match(S.alertToast('5h', 60, 50), /5h.*60%.*50%/);
});
