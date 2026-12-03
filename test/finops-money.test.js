"use strict";

// @akili-spec changes/akili-finops (T1)
//
// Seam: the exports of lib/money.cjs (design.md section 7, DD-6, DD-7).
// Every expected value below is a literal worked by hand, never recomputed
// with the code under test.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const money = require(path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib", "money.cjs"));

const tier = (beginRange, endRange, ListUnitPrice) => ({ beginRange, endRange, ListUnitPrice });

test("parse is exact at 10 decimals and rejects floats, exponents and finer input", () => {
  assert.equal(money.render(money.parse("0.0450000000"), 10), "0.0450000000");
  assert.equal(money.render(money.parse("1500"), 3), "1500.000");
  assert.equal(money.render(money.parse("-2.5"), 2), "-2.50");
  assert.throws(() => money.parse(0.1), TypeError);
  assert.throws(() => money.parse("1e3"), RangeError);
  assert.throws(() => money.parse(".5"), RangeError);
  assert.throws(() => money.parse("1.00000000001"), RangeError);
  assert.throws(() => money.parse(""), RangeError);
});

test("no float drift: three at 0.1000000001 is exactly 0.3000000003 (NFR-2)", () => {
  const unit = money.parse("0.1000000001");
  const total = money.add(money.add(unit, unit), unit);
  assert.equal(money.render(total, 10), "0.3000000003");
  assert.equal(money.render(money.mul(money.parse("3"), unit), 10), "0.3000000003");
  // 0.1 + 0.2 style: the classic float trap
  assert.equal(money.render(money.add(money.parse("0.1"), money.parse("0.2")), 10), "0.3000000000");
  // exactness shows past the 10th decimal: a float path gives ...04441 / ...0003 + noise here
  assert.equal(money.render(money.add(money.parse("0.1"), money.parse("0.2")), 20), "0.3" + "0".repeat(19));
  assert.equal(money.render(total, 20), "0.3000000003" + "0".repeat(10));
});

test("mul keeps full precision until render (price x quantity, 13 decimals)", () => {
  // 166,667 x 1,500,123 = 250,021,000,041 (hand-worked) at 10 + 3 = 13 decimals, i.e. 0.0250 021000041
  const p = money.parse("0.0000166667");
  const q = money.parse("1500.123");
  assert.equal(money.render(money.mul(p, q), 13), "0.0250" + "021000041");
  assert.equal(money.render(money.mul(p, q), 6), "0.025002");
});

test("render rounds half-up once, away from zero, with an explicit fraction", () => {
  assert.equal(money.render(money.parse("0.005"), 2), "0.01");
  assert.equal(money.render(money.parse("0.0049999999"), 2), "0.00");
  assert.equal(money.render(money.parse("1.2349999999"), 2), "1.23");
  assert.equal(money.render(money.parse("1.235"), 2), "1.24");
  assert.equal(money.render(money.parse("-1.235"), 2), "-1.24");
  assert.equal(money.render(money.parse("-0.004"), 2), "0.00");
  assert.equal(money.render(money.parse("12"), 2), "12.00");
  assert.equal(money.render(money.parse("0.0000005"), 6), "0.000001");
  assert.equal(money.render(money.parse("0.0000004999"), 6), "0.000000");
  assert.throws(() => money.render(money.parse("1"), 0), RangeError);
});

test("div is exact until render", () => {
  // 100 / 3 = 33.333...; x 3 = 100 exactly, not 99.99
  const third = money.div(money.parse("100"), money.parse("3"));
  assert.equal(money.render(third, 4), "33.3333");
  assert.equal(money.render(money.mul(third, money.parse("3")), 2), "100.00");
  // 2 / 3 = 0.666...67 at 2 decimals
  assert.equal(money.render(money.div(money.parse("2"), money.parse("3")), 2), "0.67");
  assert.throws(() => money.div(money.parse("1"), money.parse("0")), RangeError);
});

test("applyTiers: aggregated quantity priced across tiers (DD-7)", () => {
  const tiers = [tier("0", "1000", "0.0200000000"), tier("1000", "Inf", "0.0100000000")];
  // 1000 x 0.02 + 500 x 0.01 = 20 + 5 = 25
  assert.equal(money.render(money.applyTiers("1500", tiers), 2), "25.00");
  // inside the first tier only: 400 x 0.02 = 8
  assert.equal(money.render(money.applyTiers("400", tiers), 2), "8.00");
  // exactly on the boundary: 1000 x 0.02 = 20
  assert.equal(money.render(money.applyTiers("1000", tiers), 2), "20.00");
  assert.equal(money.render(money.applyTiers("0", tiers), 2), "0.00");
});

test("applyTiers sorts by beginRange (published $0 tier first, given unsorted)", () => {
  const unsorted = [
    tier("10000", "Inf", "0.0003000000"),
    tier("0", "100", "0.0000000000"),
    tier("100", "10000", "0.0005000000"),
  ];
  // 0 x 100 + 0.0005 x 9900 + 0.0003 x 5000 = 4.95 + 1.5 = 6.45
  assert.equal(money.render(money.applyTiers("15000", unsorted), 2), "6.45");
  // the input array is not reordered
  assert.deepEqual(unsorted.map((t) => t.beginRange), ["10000", "0", "100"]);
});

test("applyTiers sorts numerically, not lexically ('900' before '10000')", () => {
  const tiers = [tier("10000", "Inf", "1.0000000000"), tier("0", "900", "3.0000000000"), tier("900", "10000", "2.0000000000")];
  // 900 x 3 + 9100 x 2 + 90 x 1 = 2700 + 18200 + 90 = 20990 for q = 10090
  assert.equal(money.render(money.applyTiers("10090", tiers), 2), "20990.00");
});

test("applyTiers fails loud on tiers that cannot price the quantity", () => {
  assert.throws(() => money.applyTiers("5", []), RangeError);
  // does not start at 0
  assert.throws(() => money.applyTiers("5", [tier("1", "Inf", "1")]), RangeError);
  // gap between tiers
  assert.throws(() => money.applyTiers("50", [tier("0", "10", "1"), tier("20", "Inf", "1")]), RangeError);
  // finite last tier shorter than the quantity
  assert.throws(() => money.applyTiers("50", [tier("0", "10", "1")]), RangeError);
  assert.throws(() => money.applyTiers("-1", [tier("0", "Inf", "1")]), RangeError);
});
