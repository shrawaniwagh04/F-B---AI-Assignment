// CORE-T-08 money, CORE-T-10 geo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as money from '../../src/core/money.js';
import * as geo from '../../src/core/geo.js';

test('paise are integers only', () => {
  assert.equal(money.rupeesToPaise(120), 12000);
  assert.throws(() => money.rupeesToPaise(120.5));
  assert.throws(() => money.assertPaise(1.5));
  assert.equal(money.sum([100, 250, -50]), 300);
  assert.throws(() => money.sum([100, 0.1]));
});

test('10% of a whole-rupee price is exact (D-09)', () => {
  for (const rupees of [1, 7, 99, 120, 149]) {
    const p = money.rupeesToPaise(rupees);
    assert.equal(money.percentOf(p, 10), p / 10);
  }
});

test('half-up rounding to the paisa (Q-51)', () => {
  assert.equal(money.mulDivHalfUp(5, 1, 2), 3); // 2.5 → 3
  assert.equal(money.mulDivHalfUp(7, 1, 3), 2); // 2.33 → 2
  assert.equal(money.mulDivHalfUp(-5, 1, 2), -3); // away from zero
  assert.equal(money.mulDivHalfUp(5, 1, -2), -3);
  assert.equal(money.roundHalfUp('12.5'), 13);
  assert.equal(money.roundHalfUp('12.49'), 12);
  assert.equal(money.roundHalfUp(40), 40);
  assert.equal(money.percentOf(1005, 10), 101); // 100.5 → 101
  assert.equal(money.percentOf(1000, 2.5), 25);
  assert.throws(() => money.percentOf(1000, 1e-9));
  assert.throws(() => money.mulDivHalfUp(1, 1, 0));
});

test('rupee formatting with Indian grouping', () => {
  assert.equal(money.formatRupees(123450), '₹1,234.50');
  assert.equal(money.formatRupees(1234567800), '₹1,23,45,678.00');
  assert.equal(money.formatRupees(-5000), '-₹50.00');
  assert.equal(money.formatRupees(5), '₹0.05');
  assert.equal(money.formatRupees(12000, { paise: false }), '₹120');
  assert.equal(money.formatRupees(12050, { symbol: false, paise: false }), '120.50');
});

test('haversine distance rounded to 0.1 km (Q-01)', () => {
  const a = { lat: 18.5204, lng: 73.8567 }; // Pune
  const b = { lat: 19.076, lng: 72.8777 }; // Mumbai
  const km = geo.haversineKm(a, b);
  assert.ok(km > 119 && km < 121, `got ${km}`);
  assert.equal(geo.distanceKm(a, a), 0);
  assert.equal(geo.roundKm(4.96), 5);
  assert.equal(geo.roundKm(4.94), 4.9);
  // About 0.045° of latitude ≈ 5.0 km
  assert.equal(geo.withinKm(a, { lat: a.lat + 0.045, lng: a.lng }, 5), true);
  assert.equal(geo.withinKm(a, { lat: a.lat + 0.05, lng: a.lng }, 5), false);
  assert.throws(() => geo.haversineKm(a, { lat: 91, lng: 0 }));
  assert.throws(() => geo.haversineKm(a, { lat: 'x', lng: 0 }));
});
