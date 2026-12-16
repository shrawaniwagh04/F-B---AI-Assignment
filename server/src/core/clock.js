// core/clock.js: the only source of "now" for business rules (DESIGN.md Section 2, CHG-RL-02).
// Never use the client's clock. Tests replace the clock with useFakeClock().
//
// IST (Asia/Kolkata) is a fixed UTC+05:30 with no daylight saving, so plain
// offset arithmetic is exact.

export const IST_OFFSET_MINUTES = 330;
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000;

let source = () => new Date();

/** Current instant as a Date. */
export function now() {
  return new Date(source().getTime());
}

/** Current instant as ISO-8601 UTC text, the storage format for timestamps. */
export function nowIso() {
  return now().toISOString();
}

/** Replace the time source (tests). Pass null to restore the real clock. */
export function setClock(fn) {
  source = fn ?? (() => new Date());
}

/**
 * Install a fake clock starting at `start` (Date, ISO text, or "YYYY-MM-DD HH:MM" IST).
 * Returns a controller with set() and advance().
 */
export function useFakeClock(start = '2026-12-14T03:30:00.000Z') {
  let current = parseInstant(start).getTime();
  setClock(() => new Date(current));
  return {
    set(value) {
      current = parseInstant(value).getTime();
    },
    advance({ days = 0, hours = 0, minutes = 0, seconds = 0, ms = 0 } = {}) {
      current += (((days * 24 + hours) * 60 + minutes) * 60 + seconds) * 1000 + ms;
    },
    now: () => new Date(current),
    restore: () => setClock(null),
  };
}

/** Accepts a Date, ISO text, or IST local text "YYYY-MM-DD HH:MM[:SS]". */
export function parseInstant(value) {
  if (value instanceof Date) return new Date(value.getTime());
  if (typeof value !== 'string') throw new TypeError('Expected Date or string');
  const local = /^(\d{4}-\d{2}-\d{2})[ ](\d{2}:\d{2}(?::\d{2})?)$/.exec(value);
  if (local) return istToUtc(local[1], local[2]);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new RangeError(`Invalid instant: ${value}`);
  return d;
}

function shiftToIst(instant) {
  return new Date(parseInstant(instant).getTime() + IST_OFFSET_MS);
}

/** IST calendar date "YYYY-MM-DD" of an instant (default: now). */
export function istDate(instant = now()) {
  return shiftToIst(instant).toISOString().slice(0, 10);
}

/** IST wall-clock time "HH:MM" of an instant (default: now). */
export function istTime(instant = now()) {
  return shiftToIst(instant).toISOString().slice(11, 16);
}

/** IST date and time as "YYYY-MM-DD HH:MM" for display fields (`…Local`). */
export function istDateTime(instant = now()) {
  const s = shiftToIst(instant).toISOString();
  return `${s.slice(0, 10)} ${s.slice(11, 16)}`;
}

/** Minutes since IST midnight for an instant. */
export function istMinutesOfDay(instant = now()) {
  const s = shiftToIst(instant);
  return s.getUTCHours() * 60 + s.getUTCMinutes();
}

/** The instant for an IST date ("YYYY-MM-DD") and time ("HH:MM" or "HH:MM:SS"). */
export function istToUtc(date, time = '00:00') {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(time);
  if (!d) throw new RangeError(`Invalid date: ${date}`);
  if (!t) throw new RangeError(`Invalid time: ${time}`);
  const local = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2], t[3] ? +t[3] : 0);
  const check = new Date(local).toISOString();
  if (check.slice(0, 10) !== date || check.slice(11, 16) !== `${t[1]}:${t[2]}` || (t[3] && +t[3] > 59)) {
    throw new RangeError(`Invalid date or time: ${date} ${time}`);
  }
  return new Date(local - IST_OFFSET_MS);
}

/** Parse "HH:MM" into minutes since midnight; throws on bad input. */
export function parseHhMm(time) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!m) throw new RangeError(`Invalid time: ${time}`);
  return +m[1] * 60 + +m[2];
}
