"use strict";

// Exact decimal money for the finops skill (design.md DD-6, DD-7; NFR-2).
//
// Values are BigInt rationals {n, d}. Input resolution is 10^-10 USD (the
// Price List publishes 10 decimals), parse() rejects anything finer, and
// add/mul/div are exact: nothing is rounded until render(), which applies the
// single rounding rule of the skill -- half-up, away from zero. No Number ever
// carries a price or a quantity.

const INPUT_DECIMALS = 10;
const DECIMAL = /^(-?)(\d+)(?:\.(\d{1,10}))?$/;

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

function make(n, d) {
  if (d === 0n) throw new RangeError("division by zero");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1n;
  return Object.freeze({ n: n / g, d: d / g });
}

function isValue(v) {
  return v !== null && typeof v === "object" && typeof v.n === "bigint" && typeof v.d === "bigint" && v.d > 0n;
}

// Strings are parsed; values pass through; everything else (Number included) is refused.
function coerce(v) {
  if (isValue(v)) return v;
  if (typeof v === "string") return parse(v);
  throw new TypeError("money values are decimal strings or parsed values, never Number");
}

function parse(text) {
  if (typeof text !== "string") throw new TypeError("money.parse takes a decimal string, never Number");
  const m = DECIMAL.exec(text);
  if (!m) throw new RangeError(`not a decimal with at most ${INPUT_DECIMALS} fraction digits`);
  const frac = m[3] || "";
  const n = BigInt(m[2] + frac);
  return make(m[1] === "-" ? -n : n, 10n ** BigInt(frac.length));
}

function add(a, b) {
  a = coerce(a);
  b = coerce(b);
  return make(a.n * b.d + b.n * a.d, a.d * b.d);
}

function sub(a, b) {
  a = coerce(a);
  b = coerce(b);
  return make(a.n * b.d - b.n * a.d, a.d * b.d);
}

function mul(a, b) {
  a = coerce(a);
  b = coerce(b);
  return make(a.n * b.n, a.d * b.d);
}

function div(a, b) {
  a = coerce(a);
  b = coerce(b);
  if (b.n === 0n) throw new RangeError("division by zero");
  return make(a.n * b.d, a.d * b.n);
}

function cmp(a, b) {
  a = coerce(a);
  b = coerce(b);
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
}

const ZERO = make(0n, 1n);

// Price List tiers: [{beginRange, endRange, ListUnitPrice}] as decimal strings,
// endRange "Inf" for the open tier. The quantity is the aggregated monthly
// quantity (DD-7). Tiers are sorted by beginRange here, then must start at 0,
// touch end to begin and cover the quantity: tiers that cannot price it throw
// rather than price it wrong.
function applyTiers(quantity, tiers) {
  const q = coerce(quantity);
  if (cmp(q, ZERO) < 0) throw new RangeError("quantity must not be negative");
  if (!Array.isArray(tiers) || tiers.length === 0) throw new RangeError("no tiers to apply");
  const rows = tiers
    .map((t) => ({
      begin: coerce(t.beginRange),
      end: t.endRange === "Inf" || t.endRange === null || t.endRange === undefined ? null : coerce(t.endRange),
      price: coerce(t.ListUnitPrice),
    }))
    .sort((x, y) => cmp(x.begin, y.begin));

  if (cmp(rows[0].begin, ZERO) !== 0) throw new RangeError("tiers must start at 0");
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    if (prev.end === null || cmp(prev.end, rows[i].begin) !== 0) throw new RangeError("tiers must be contiguous");
  }
  const last = rows[rows.length - 1];
  if (last.end !== null && cmp(last.end, q) < 0) throw new RangeError("tiers do not cover the quantity");

  let total = ZERO;
  for (const row of rows) {
    const upper = row.end === null || cmp(q, row.end) < 0 ? q : row.end;
    const width = sub(upper, row.begin);
    if (cmp(width, ZERO) > 0) total = add(total, mul(width, row.price));
  }
  return total;
}

// The one rounding rule: half-up (ties away from zero), at render only.
// `digits` fraction digits are always present: 2 for monthly, 6 per operation.
function render(value, digits) {
  const v = coerce(value);
  if (!Number.isInteger(digits) || digits < 1 || digits > 30) throw new RangeError("digits must be an integer from 1 to 30");
  const scaled = v.n * 10n ** BigInt(digits);
  const abs = scaled < 0n ? -scaled : scaled;
  let q = abs / v.d;
  if (2n * (abs % v.d) >= v.d) q += 1n;
  const s = q.toString().padStart(digits + 1, "0");
  const sign = scaled < 0n && q !== 0n ? "-" : "";
  return `${sign}${s.slice(0, -digits)}.${s.slice(-digits)}`;
}

module.exports = { INPUT_DECIMALS, ZERO, parse, add, sub, mul, div, cmp, applyTiers, render, isValue };
