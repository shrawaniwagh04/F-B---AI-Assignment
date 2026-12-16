// core/jobs.js: 60-second scheduler with run keys (DESIGN.md Section 6.2, NFR-03).
//
// register({ name, schedule, run, workingDaysOnly? })
//   schedule (times are IST "HH:MM"; any value may be a function, so it can read a setting):
//     { everyTick: true }                       every tick; the job must be idempotent
//                                               (use ctx.once(key, fn) per item)
//     { everyMinutes: 5 }                       once per 5-minute slot, run key name:YYYY-MM-DD HH:MM
//     { daily: '18:00' }                        run key name:YYYY-MM-DD
//     { weekly: { day: 'MON', time: '10:00' } } run key name:YYYY-MM-DD (that day)
//     { monthly: { day: 1, time: '02:00' } }    run key name:YYYY-MM
//   run(ctx) may be async. ctx = { job, runKey, date, scheduledAt, now, once }.
//
// A job runs at most once per run key: job_run has UNIQUE(job, run_key). After a restart,
// missed daily/weekly/monthly occurrences of the last CATCH_UP_DAYS are run (catch-up),
// oldest first. A job that has never run starts with today's occurrence only. A failed run is retried on later ticks, up to MAX_ATTEMPTS in all.

import { db, tx } from './db.js';
import { now as clockNow, nowIso, istDate, istToUtc, istMinutesOfDay, parseHhMm } from './clock.js';
import { addDays, isWorkingDay, weekdayName, monthBounds } from './calendar.js';

export const TICK_MS = 60_000;
export const CATCH_UP_DAYS = 7;
export const MAX_ATTEMPTS = 3;

const registry = new Map();
let timer = null;
let ticking = null;
let log = (...args) => console.log(...args);
let logError = (...args) => console.error(...args);

const value = (v) => (typeof v === 'function' ? v() : v);

export function register(job) {
  if (!job?.name || typeof job.run !== 'function' || !job.schedule) {
    throw new Error('A job needs name, schedule and run');
  }
  if (registry.has(job.name)) throw new Error(`Job ${job.name} is already registered`);
  registry.set(job.name, job);
}

export function registered() {
  return [...registry.keys()];
}

// ---------------------------------------------------------------------------
// Run keys

/**
 * Claim (job, runKey) for running. Returns true if this caller should run it:
 * no row yet, or an earlier attempt FAILED with attempts left.
 */
export function claim(job, runKey) {
  return tx.immediate((conn) => {
    const row = conn.prepare('SELECT status, attempts FROM job_run WHERE job = ? AND run_key = ?').get(job, runKey);
    if (!row) {
      conn
        .prepare("INSERT INTO job_run (job, run_key, status, attempts, started_at) VALUES (?, ?, 'RUNNING', 1, ?)")
        .run(job, runKey, nowIso());
      return true;
    }
    if (row.status === 'FAILED' && row.attempts < MAX_ATTEMPTS) {
      conn
        .prepare(
          "UPDATE job_run SET status = 'RUNNING', attempts = attempts + 1, started_at = ?, finished_at = NULL, error = NULL WHERE job = ? AND run_key = ?",
        )
        .run(nowIso(), job, runKey);
      return true;
    }
    return false;
  });
}

function finish(job, runKey, err) {
  db()
    .prepare('UPDATE job_run SET status = ?, finished_at = ?, error = ? WHERE job = ? AND run_key = ?')
    .run(err ? 'FAILED' : 'DONE', nowIso(), err ? String(err?.stack ?? err).slice(0, 2000) : null, job, runKey);
}

/** Run fn once for (job, runKey). Returns { ran, result }. Rethrows fn's error after recording it. */
export async function once(job, runKey, fn) {
  if (!claim(job, runKey)) return { ran: false };
  try {
    const result = await fn();
    finish(job, runKey, null);
    return { ran: true, result };
  } catch (err) {
    finish(job, runKey, err);
    throw err;
  }
}

/** Mark runs left RUNNING by a crashed process as FAILED so they are retried. Call at start-up. */
export function recoverInterrupted() {
  return db()
    .prepare("UPDATE job_run SET status = 'FAILED', finished_at = ?, error = 'interrupted' WHERE status = 'RUNNING'")
    .run(nowIso()).changes;
}

// ---------------------------------------------------------------------------
// Occurrences

/** Due occurrences of a schedule in the catch-up window, oldest first: [{ runKey, date, scheduledAt }]. */
export function dueOccurrences(job, at = clockNow()) {
  const s = job.schedule;
  const today = istDate(at);
  const out = [];
  const keep = (date) => !job.workingDaysOnly || isWorkingDay(date);

  if (s.everyMinutes) {
    const n = value(s.everyMinutes);
    const slot = Math.floor(istMinutesOfDay(at) / n) * n;
    const hhmm = `${String(Math.floor(slot / 60)).padStart(2, '0')}:${String(slot % 60).padStart(2, '0')}`;
    if (keep(today)) out.push({ runKey: `${job.name}:${today} ${hhmm}`, date: today, scheduledAt: istToUtc(today, hhmm) });
    return out;
  }

  for (let i = CATCH_UP_DAYS; i >= 0; i--) {
    const date = addDays(today, -i);
    let time;
    let key;
    if (s.daily) {
      time = value(s.daily);
      key = `${job.name}:${date}`;
    } else if (s.weekly) {
      const w = value(s.weekly);
      if (weekdayName(date) !== w.day) continue;
      time = w.time;
      key = `${job.name}:${date}`;
    } else if (s.monthly) {
      const m = value(s.monthly);
      const { first, last } = monthBounds(date);
      const dayOfMonth = Math.min(m.day, +last.slice(8));
      if (date !== addDays(first, dayOfMonth - 1)) continue;
      time = m.time;
      key = `${job.name}:${date.slice(0, 7)}`;
    } else {
      throw new Error(`Job ${job.name}: unknown schedule`);
    }
    parseHhMm(time);
    const scheduledAt = istToUtc(date, time);
    if (scheduledAt <= at && keep(date)) out.push({ runKey: key, date, scheduledAt });
  }
  return out;
}

function pendingOccurrences(job, at) {
  const due = dueOccurrences(job, at);
  if (!due.length) return due;
  const conn = db();
  const first = conn.prepare('SELECT MIN(started_at) AS t FROM job_run WHERE job = ?').get(job.name)?.t;
  // Never run before: only today's occurrence, so a fresh database does not replay past days.
  // Otherwise: every occurrence after the job's first run (catch-up), plus the latest.
  const today = istDate(at);
  const candidates = first
    ? due.filter((o, i) => i === due.length - 1 || o.scheduledAt.toISOString() > first)
    : due.filter((o) => o.date === today);
  const stmt = conn.prepare('SELECT status, attempts FROM job_run WHERE job = ? AND run_key = ?');
  return candidates.filter((o) => {
    const row = stmt.get(job.name, o.runKey);
    return !row || (row.status === 'FAILED' && row.attempts < MAX_ATTEMPTS);
  });
}

// ---------------------------------------------------------------------------
// Tick

async function runJob(job, occurrence, at) {
  const ctx = {
    job: job.name,
    runKey: occurrence?.runKey ?? null,
    date: occurrence?.date ?? istDate(at),
    scheduledAt: occurrence?.scheduledAt ?? at,
    now: at,
    once: (key, fn) => once(job.name, key, fn),
  };
  return job.run(ctx);
}

/** Run everything that is due now. Overlapping calls share the same tick. */
export function tick() {
  if (!ticking) ticking = doTick().finally(() => (ticking = null));
  return ticking;
}

async function doTick() {
  const at = clockNow();
  const summary = [];
  for (const job of registry.values()) {
    try {
      if (job.schedule.everyTick) {
        await runJob(job, null, at);
        summary.push({ job: job.name, runKey: null, ok: true });
        continue;
      }
      for (const occ of pendingOccurrences(job, at)) {
        if (!claim(job.name, occ.runKey)) continue;
        try {
          await runJob(job, occ, at);
          finish(job.name, occ.runKey, null);
          summary.push({ job: job.name, runKey: occ.runKey, ok: true });
        } catch (err) {
          finish(job.name, occ.runKey, err);
          summary.push({ job: job.name, runKey: occ.runKey, ok: false });
          logError(`[jobs] ${occ.runKey} failed`, err);
        }
      }
    } catch (err) {
      summary.push({ job: job.name, runKey: null, ok: false });
      logError(`[jobs] ${job.name} failed`, err);
    }
  }
  return summary;
}

/** Start ticking every 60 s (also once immediately). */
export function start({ intervalMs = TICK_MS } = {}) {
  if (timer) return;
  const n = recoverInterrupted();
  if (n) log(`[jobs] ${n} interrupted run(s) will be retried`);
  timer = setInterval(() => void tick(), intervalMs);
  timer.unref?.();
  void tick();
}

export async function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  if (ticking) await ticking;
}

/** Remove all jobs (tests). */
export function reset() {
  registry.clear();
}

export function setLoggers({ info, error } = {}) {
  if (info) log = info;
  if (error) logError = error;
}

export const jobs = { register, registered, claim, once, recoverInterrupted, dueOccurrences, tick, start, stop, reset, setLoggers };
export default jobs;
