// CORE-T-03 clock, CORE-T-09 calendar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { now, nowIso, useFakeClock, istDate, istTime, istDateTime, istToUtc, parseInstant } from '../../src/core/clock.js';
import * as cal from '../../src/core/calendar.js';

test('fake clock replaces now() and can be advanced and restored', () => {
  const c = useFakeClock('2026-12-14 08:44');
  assert.equal(nowIso(), '2026-12-14T03:14:00.000Z');
  c.advance({ minutes: 1 });
  assert.equal(istTime(), '08:45');
  c.set('2026-12-31T18:29:59.000Z');
  assert.equal(istDate(), '2026-12-31');
  c.advance({ seconds: 1 });
  assert.equal(istDate(), '2027-01-01'); // IST midnight is 18:30 UTC
  c.restore();
  assert.ok(Math.abs(now().getTime() - Date.now()) < 1000);
});

test('IST conversions', () => {
  assert.equal(istToUtc('2026-12-14', '09:00').toISOString(), '2026-12-14T03:30:00.000Z');
  assert.equal(istDateTime(new Date('2026-12-14T03:30:00Z')), '2026-12-14 09:00');
  assert.equal(parseInstant('2026-12-14 00:15').toISOString(), '2026-12-13T18:45:00.000Z');
  assert.throws(() => istToUtc('2026-13-01', '09:00'));
});

test('working days are Monday to Friday, holidays not excluded (D-16)', () => {
  assert.equal(cal.isWorkingDay('2026-12-14'), true); // Mon
  assert.equal(cal.isWorkingDay('2026-12-18'), true); // Fri
  assert.equal(cal.isWorkingDay('2026-12-19'), false); // Sat
  assert.equal(cal.isWorkingDay('2026-12-20'), false); // Sun
  assert.equal(cal.isWorkingDay('2026-12-25'), true); // Christmas, a Friday: still a working day
  assert.equal(cal.weekdayName('2026-12-14'), 'MON');
});

test('workingDays and countWorkingDays include both ends', () => {
  assert.deepEqual(cal.workingDays('2026-12-18', '2026-12-21'), ['2026-12-18', '2026-12-21']);
  assert.equal(cal.countWorkingDays('2026-12-01', '2026-12-31'), 23);
  assert.equal(cal.countWorkingDays('2026-12-19', '2026-12-20'), 0);
  assert.equal(cal.countWorkingDays('2026-12-21', '2026-12-20'), 0);
  for (const [a, b] of [['2026-12-03', '2027-02-11'], ['2026-12-19', '2026-12-26'], ['2026-12-14', '2026-12-14']]) {
    assert.equal(cal.countWorkingDays(a, b), cal.workingDays(a, b).length, `${a}..${b}`);
  }
});

test('working-day arithmetic and "N working days ago"', () => {
  assert.equal(cal.addWorkingDays('2026-12-18', 1), '2026-12-21'); // Fri → Mon
  assert.equal(cal.addWorkingDays('2026-12-19', 1), '2026-12-21'); // Sat → Mon
  assert.equal(cal.addWorkingDays('2026-12-21', -1), '2026-12-18'); // Mon → Fri
  assert.equal(cal.workingDaysAgo('2026-12-16', 3), '2026-12-11'); // Wed − 3 = Fri before
  assert.equal(cal.addWorkingDays('2026-12-16', 0), '2026-12-16');
  assert.equal(cal.nextWorkingDay('2026-12-18'), '2026-12-21');
  assert.equal(cal.onOrNextWorkingDay('2026-12-20'), '2026-12-21');
  assert.equal(cal.onOrNextWorkingDay('2026-12-21'), '2026-12-21');
});

test('month bounds (calendar month, Q-41) and week start', () => {
  assert.deepEqual(cal.monthBounds('2026-12-16'), { first: '2026-12-01', last: '2026-12-31' });
  assert.deepEqual(cal.monthBounds('2028-02-10'), { first: '2028-02-01', last: '2028-02-29' });
  assert.deepEqual(cal.nextMonthBounds('2026-12-16'), { first: '2027-01-01', last: '2027-01-31' });
  assert.equal(cal.monthOf('2026-12-16'), '2026-12');
  assert.equal(cal.mondayOf('2026-12-20'), '2026-12-14'); // Sunday belongs to the week before
  assert.equal(cal.mondayOf('2026-12-14'), '2026-12-14');
});

test('cut-off: start − 15 min; a request AT the cut-off is late (D-02, D-10)', () => {
  const cutoff = cal.cutoffAt('2026-12-14', '09:00', 15);
  assert.equal(cutoff.toISOString(), istToUtc('2026-12-14', '08:45').toISOString());
  assert.equal(cal.isAtOrAfterCutoff(cutoff, new Date(cutoff.getTime() - 1)), false);
  assert.equal(cal.isAtOrAfterCutoff(cutoff, cutoff), true);
  const c = useFakeClock('2026-12-14 08:44');
  assert.equal(cal.isAtOrAfterCutoff(cutoff), false);
  c.advance({ minutes: 1 });
  assert.equal(cal.isAtOrAfterCutoff(cutoff), true);
  c.restore();
});

test('invalid dates are refused', () => {
  assert.equal(cal.isDate('2026-02-30'), false);
  assert.throws(() => cal.addDays('2026-02-30', 1));
  assert.throws(() => cal.cutoffAt('2026-12-14', '9:00', 15));
});
