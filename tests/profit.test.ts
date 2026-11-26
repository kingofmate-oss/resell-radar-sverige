import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateProfit, formatSigned } from '../src/profit.ts';

test('räknar med köparskydd, provision och båda frakterna', () => {
  const r = calculateProfit({ buyPrice: 1000, buyShipping: 49, sellPrice: 1900, sellShipping: 69 });
  // Köparskydd: 8 + 50 = 58. Kostnad: 1000 + 49 + 58 + 69 = 1176. Provision: 190.
  assert.equal(r.vintedProtection, 58);
  assert.equal(r.totalCost, 1176);
  assert.equal(r.traderaFee, 190);
  assert.equal(r.netProfit, 1900 - 190 - 1176);
  assert.equal(r.margin, Math.round((534 / 1176) * 100));
});

test('säljfrakten minskar vinsten krona för krona', () => {
  const base = { buyPrice: 500, buyShipping: 0, sellPrice: 1000 };
  const a = calculateProfit({ ...base, sellShipping: 0 });
  const b = calculateProfit({ ...base, sellShipping: 79 });
  assert.equal(a.netProfit - b.netProfit, 79);
});

test('Tradera-provisionen har tak på 200 kr', () => {
  assert.equal(calculateProfit({ buyPrice: 0, buyShipping: 0, sellPrice: 5000, sellShipping: 0 }).traderaFee, 200);
});

test('förlust blir negativ', () => {
  const r = calculateProfit({ buyPrice: 1000, buyShipping: 49, sellPrice: 900, sellShipping: 69 });
  assert.ok(r.netProfit < 0);
  assert.ok(r.margin < 0);
});

test('negativa och ogiltiga värden räknas som 0', () => {
  const r = calculateProfit({ buyPrice: -100, buyShipping: Number.NaN, sellPrice: 0, sellShipping: -5 });
  assert.deepEqual(r, { vintedProtection: 0, totalCost: 0, traderaFee: 0, netProfit: 0, margin: 0 });
});

test('formatSigned visar rätt tecken', () => {
  assert.equal(formatSigned(120), '+120');
  assert.equal(formatSigned(-80), '−80');
  assert.equal(formatSigned(0), '0');
});
