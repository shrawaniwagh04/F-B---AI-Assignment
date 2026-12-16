// core/calendar.js: IST dates and working days (DESIGN.md Section 2).
//
// - Dates are "YYYY-MM-DD" in IST.
// - Working days are Monday to Friday; public holidays are NOT excluded (D-16).
// - Month is the calendar month (Q-41 interim default).
// - Cut-off = cook's start time − N minutes; a request AT the cut-off is late (D-02, D-10).

import { now, istDate, istToUtc, parseHhMm } from './clock.js';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
export const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function toUtcMidnight(date) {
  const m = DATE_RE.exec(date);
  if (!m) throw new RangeError(`Invalid date: ${date}`);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.toISOString().slice(0, 10) !== date) throw new RangeError(`Invalid date: ${date}`);
  return d;
}

function fmt(d) {
  return d.toISOString().slice(0, 10);
}

/** Today's IST date. */
export function today() {
  return istDate(now());
}

/** Is `date` a valid "YYYY-MM-DD" calendar date? */
export function isDate(date) {
  try {
    toUtcMidnight(date);
    return true;
  } catch {
    return false;
  }
}

/** Day of week: 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date) {
  return toUtcMidnight(date).getUTCDay();
}

/** Day name: "MON" … "SUN". */
export function weekdayName(date) {
  return WEEKDAYS[dayOfWeek(date)];
}

/** Monday to Friday. Public holidays are working days (D-16). */
export function isWorkingDay(date) {
  const d = dayOfWeek(date);
  return d >= 1 && d <= 5;
}

/** Calendar-day arithmetic. */
export function addDays(date, n) {
  const d = toUtcMidnight(date);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
}

/** Whole calendar days from `a` to `b` (b − a). */
export function daysBetween(a, b) {
  return Math.round((toUtcMidnight(b) - toUtcMidnight(a)) / 86400000);
}

/** Every working day from `from` to `to`, both included. Empty if to < from. */
export function workingDays(from, to) {
  const out = [];
  if (to < from) return out;
  for (let d = from; d <= to; d = addDays(d, 1)) if (isWorkingDay(d)) out.push(d);
  return out;
}

/** Number of working days from `from` to `to`, both included. */
export function countWorkingDays(from, to) {
  if (to < from) return 0;
  const total = daysBetween(from, to) + 1;
  const fullWeeks = Math.floor(total / 7);
  let count = fullWeeks * 5;
  for (let i = fullWeeks * 7; i < total; i++) if (isWorkingDay(addDays(from, i))) count++;
  return count;
}

/**
 * Move `n` working days from `date` (n may be negative). `date` itself is not counted,
 * so addWorkingDays(Fri, 1) = Mon and addWorkingDays(Mon, -1) = Fri.
 */
export function addWorkingDays(date, n) {
  if (!Number.isInteger(n)) throw new TypeError('n must be an integer');
  const step = n >= 0 ? 1 : -1;
  let d = date;
  for (let left = Math.abs(n); left > 0; ) {
    d = addDays(d, step);
    if (isWorkingDay(d)) left--;
  }
  return d;
}

/** The working day `n` working days before `date` (e.g. box overdue after 3 working days). */
export function workingDaysAgo(date, n) {
  return addWorkingDays(date, -n);
}

/** First working day strictly after `date`. */
export function nextWorkingDay(date) {
  return addWorkingDays(date, 1);
}

/** `date` if it is a working day, else the next working day. */
export function onOrNextWorkingDay(date) {
  return isWorkingDay(date) ? date : nextWorkingDay(date);
}

/** { first, last } dates of the calendar month containing `date`. */
export function monthBounds(date) {
  const d = toUtcMidnight(date);
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { first: fmt(first), last: fmt(last) };
}

/** "YYYY-MM" of a date. */
export function monthOf(date) {
  toUtcMidnight(date);
  return date.slice(0, 7);
}

/** { first, last } of the month after the one containing `date`. */
export function nextMonthBounds(date) {
  return monthBounds(addDays(monthBounds(date).last, 1));
}

/** Monday of the week (Mon–Sun) containing `date`. */
export function mondayOf(date) {
  const dow = dayOfWeek(date);
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}

/** Instant of an IST date + "HH:MM". */
export function at(date, time) {
  toUtcMidnight(date);
  return istToUtc(date, time);
}

/**
 * Cut-off instant for meals on `date` from a cook starting at `cookingStartTime`
 * ("HH:MM", IST): start − minutesBefore (D-02, D-10).
 */
export function cutoffAt(date, cookingStartTime, minutesBefore) {
  if (!Number.isInteger(minutesBefore) || minutesBefore < 0) throw new RangeError('minutesBefore must be ≥ 0');
  parseHhMm(cookingStartTime);
  return new Date(at(date, cookingStartTime).getTime() - minutesBefore * 60000);
}

/** A request at or after the cut-off is late. */
export function isAtOrAfterCutoff(cutoff, instant = now()) {
  return instant.getTime() >= cutoff.getTime();
}

export const calendar = {
  today,
  isDate,
  dayOfWeek,
  weekdayName,
  isWorkingDay,
  addDays,
  daysBetween,
  workingDays,
  countWorkingDays,
  addWorkingDays,
  workingDaysAgo,
  nextWorkingDay,
  onOrNextWorkingDay,
  monthBounds,
  monthOf,
  nextMonthBounds,
  mondayOf,
  at,
  cutoffAt,
  isAtOrAfterCutoff,
};
export default calendar;
