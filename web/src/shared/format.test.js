import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatRupees, formatDate, formatTime, formatKm } from './format.js';

test('rupees from paise, Indian grouping', () => {
  assert.equal(formatRupees(123450), '₹1,234.50');
  assert.equal(formatRupees(1234567800), '₹1,23,45,678.00');
  assert.equal(formatRupees(-5000), '-₹50.00');
  assert.equal(formatRupees(12000, { paise: false }), '₹120');
  assert.equal(formatRupees(1.5), '—');
});

test('IST dates and times', () => {
  assert.match(formatDate('2026-12-14'), /Mon.*14.*Dec.*2026/);
  assert.equal(formatDate('bad'), '—');
  assert.match(formatTime('2026-12-14T03:30:00Z'), /^09:00\s?am$/i);
  assert.equal(formatKm(4.96), '5.0 km');
});
