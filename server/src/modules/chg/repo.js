// MOD-05 CHG repo: pause and meal_change (CHG design Section 4). meal_change is insert-only.

import { db } from '../../core/db.js';

export function insertChange(ch, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO meal_change (meal_id, type, pause_id, requested_by, requested_at, cutoff_at, accepted, refusal_code,
         from_status, to_status, new_address_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      ch.mealId,
      ch.type,
      ch.pauseId ?? null,
      ch.requestedBy,
      ch.requestedAt,
      ch.cutoffAt,
      ch.accepted ? 1 : 0,
      ch.refusalCode ?? null,
      ch.fromStatus ?? null,
      ch.toStatus ?? null,
      ch.newAddressId ?? null,
    );
  return Number(lastInsertRowid);
}

export function changesOf(mealId, conn = db()) {
  return conn.prepare('SELECT * FROM meal_change WHERE meal_id = ? ORDER BY id').all(mealId);
}

export function listChanges({ date, type, accepted } = {}, conn = db()) {
  const where = [];
  const args = [];
  if (date) (where.push('m.date = ?'), args.push(date));
  if (type) (where.push('c.type = ?'), args.push(type));
  if (accepted !== undefined) (where.push('c.accepted = ?'), args.push(accepted ? 1 : 0));
  return conn
    .prepare(
      `SELECT c.*, m.date AS meal_date, m.code AS meal_code, m.subscriber_id, u.name AS requested_by_name
         FROM meal_change c LEFT JOIN meal m ON m.id = c.meal_id LEFT JOIN user u ON u.id = c.requested_by
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY c.id DESC LIMIT 500`,
    )
    .all(...args);
}

export function insertPause(p, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO pause (subscription_id, user_id, from_date, to_date, status, created_at, created_by)
       VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?)`,
    )
    .run(p.subscriptionId, p.userId, p.fromDate, p.toDate, p.at, p.by);
  return Number(lastInsertRowid);
}

export function pauseById(id, conn = db()) {
  return conn.prepare('SELECT * FROM pause WHERE id = ?').get(id) ?? null;
}

export function setPauseStatus(id, status, conn = db()) {
  conn.prepare('UPDATE pause SET status = ? WHERE id = ?').run(status, id);
}

/** Meal ids paused by this pause (accepted PAUSE changes). */
export function pausedMealIds(pauseId, conn = db()) {
  return conn
    .prepare(`SELECT DISTINCT meal_id FROM meal_change WHERE pause_id = ? AND type = 'PAUSE' AND accepted = 1`)
    .all(pauseId)
    .map((r) => r.meal_id);
}
