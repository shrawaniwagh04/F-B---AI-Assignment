// MOD-06 ORD jobs (ORD design 5.2, 5.3, 5.6, Section 7):
//   ord.lockMeals          every minute (run key per minute in job_run): SCHEDULED meals whose cut-off
//                          has come → LOCKED, in one transaction; meal.locked per cook/date. Idempotent;
//                          after downtime the first run locks everything overdue (NFR-03).
//   ord.mealIntegrityCheck 00:05: every ACTIVE member has a meal on every working day from tomorrow to
//                          end_date; gaps → meal.gap for an ops alert (MEAL_GAP), never filled silently.
//   ord.rebuildRanking     00:15: ages change daily, so the boost changes.

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import * as calendar from '../../core/calendar.js';
import { transition } from './status.js';
import { rebuildRanking } from './rank.js';

export function lockMeals() {
  return tx.immediate((c) => {
    const rows = c.prepare(`SELECT id, cook_id, date FROM meal WHERE status = 'SCHEDULED' AND cutoff_at <= ? ORDER BY cook_id, date`).all(nowIso());
    const groups = new Map();
    for (const r of rows) {
      transition(r.id, 'LOCKED', { source: 'ORD', conn: c });
      const k = `${r.cook_id}|${r.date}`;
      groups.set(k, (groups.get(k) ?? 0) + 1);
    }
    for (const [k, count] of groups) {
      const [cookId, date] = k.split('|');
      publish('meal.locked', { cookId: Number(cookId), date, count }, c);
    }
    return rows.length;
  });
}

export function mealIntegrityCheck(ctx = {}) {
  const conn = db();
  const tomorrow = calendar.addDays(ctx.date ?? calendar.today(), 1);
  const members = conn
    .prepare(
      `SELECT s.id AS subscription_id, s.end_date, m.user_id, m.from_date FROM subscription s
         JOIN subscription_member m ON m.subscription_id = s.id
        WHERE s.status = 'ACTIVE' AND m.status = 'ACTIVE' AND s.end_date >= ?`,
    )
    .all(tomorrow);
  const has = conn.prepare('SELECT 1 FROM meal WHERE subscriber_id = ? AND date = ?');
  const gaps = [];
  for (const m of members) {
    const from = m.from_date > tomorrow ? m.from_date : tomorrow;
    const missing = calendar.workingDays(from, m.end_date).filter((d) => !has.get(m.user_id, d));
    if (missing.length) gaps.push({ subscriptionId: m.subscription_id, userId: m.user_id, dates: missing });
  }
  for (const g of gaps) publish('meal.gap', g);
  return gaps;
}

export default [
  { name: 'ord.lockMeals', schedule: { everyMinutes: 1 }, run: () => lockMeals() },
  { name: 'ord.mealIntegrityCheck', schedule: { daily: '00:05' }, run: (ctx) => mealIntegrityCheck(ctx) },
  { name: 'ord.rebuildRanking', schedule: { daily: '00:15' }, run: () => rebuildRanking() },
];
