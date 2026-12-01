// Automated checks of the money math (optional extra; the graded tests are the manual table in the report).
const test = require('node:test');
const assert = require('node:assert');
const { parseDollarsToCents, computeSettlement, MAX_CENTS } = require('../money');

const roommates = [{ id: 1, name: 'Alex' }, { id: 2, name: 'Blake' }, { id: 3, name: 'Casey' }];

test('parses dollars to integer cents', () => {
  assert.strictEqual(parseDollarsToCents('90'), 9000);
  assert.strictEqual(parseDollarsToCents('12.3'), 1230);
  assert.strictEqual(parseDollarsToCents('0.01'), 1);
  assert.strictEqual(parseDollarsToCents('19.99'), 1999);
});

test('rejects zero, negative, 3 decimals, blank, text, and over the limit', () => {
  for (const bad of ['0', '0.00', '-15', '1.234', '', 'abc', '1e3', null, undefined]) {
    assert.strictEqual(parseDollarsToCents(bad), null, `should reject ${bad}`);
  }
  assert.strictEqual(parseDollarsToCents('100000.00'), MAX_CENTS); // exactly at the limit: accepted
  assert.strictEqual(parseDollarsToCents('100000.01'), null);      // one cent over: rejected
});

test('sample data: $90 + $60 among 3 -> $50 each', () => {
  const s = computeSettlement(roommates, [
    { roommate_id: 1, amount_cents: 9000 },
    { roommate_id: 2, amount_cents: 6000 },
  ]);
  assert.strictEqual(s.total_cents, 15000);
  assert.deepStrictEqual(s.balances.map((b) => b.balance_cents), [4000, 1000, -5000]);
});

test('odd split: $100.00 among 3 -> 3334 / 3333 / 3333 and balances sum to 0', () => {
  const s = computeSettlement(roommates, [{ roommate_id: 1, amount_cents: 10000 }]);
  assert.deepStrictEqual(s.balances.map((b) => b.share_cents), [3334, 3333, 3333]);
  assert.strictEqual(s.balances.reduce((t, b) => t + b.balance_cents, 0), 0);
});

test('no expenses -> all zeros', () => {
  const s = computeSettlement(roommates, []);
  assert.strictEqual(s.total_cents, 0);
  assert.deepStrictEqual(s.transfers, []);
});
