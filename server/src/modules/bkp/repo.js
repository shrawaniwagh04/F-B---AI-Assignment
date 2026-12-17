// MOD-07 BKP data access (BKP design Section 4): cook_unavailability, backup_assignment (insert only).

import { db } from '../../core/db.js';

export function insertUnavailability({ cookId, date, reason, note, at, by }, conn = db()) {
  const r = conn
    .prepare(
      `INSERT INTO cook_unavailability (cook_id, date, reason, note, reported_at, reported_by, status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
    )
    .run(cookId, date, reason, note ?? null, at, by);
  return Number(r.lastInsertRowid);
}

export function unavailabilityById(id, conn = db()) {
  return conn.prepare('SELECT * FROM cook_unavailability WHERE id = ?').get(id) ?? null;
}

export function activeOn(cookId, date, conn = db()) {
  return conn.prepare(`SELECT * FROM cook_unavailability WHERE cook_id = ? AND date = ? AND status = 'ACTIVE'`).get(cookId, date) ?? null;
}

export function markProcessed(id, at, conn = db()) {
  conn.prepare('UPDATE cook_unavailability SET processed_at = ? WHERE id = ?').run(at, id);
}

export function withdraw(id, at, conn = db()) {
  conn.prepare(`UPDATE cook_unavailability SET status = 'WITHDRAWN', withdrawn_at = ? WHERE id = ? AND status = 'ACTIVE'`).run(at, id);
}

export function unavailabilityOfCook(cookId, conn = db()) {
  return conn.prepare('SELECT * FROM cook_unavailability WHERE cook_id = ? ORDER BY date DESC, id DESC').all(cookId);
}

export function unavailabilityList({ date, cookId } = {}, conn = db()) {
  const where = [];
  const args = [];
  if (date) (where.push('date = ?'), args.push(date));
  if (cookId) (where.push('cook_id = ?'), args.push(cookId));
  return conn.prepare(`SELECT * FROM cook_unavailability ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY date, id`).all(...args);
}

export function insertDecision(d, conn = db()) {
  const r = conn
    .prepare(
      `INSERT INTO backup_assignment (meal_id, unavailability_id, original_cook_id, backup_cook_id, distance_km, candidates_json,
         method, reason_not_assigned, decided_at, decided_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      d.mealId,
      d.unavailabilityId ?? null,
      d.originalCookId,
      d.backupCookId ?? null,
      d.distanceKm ?? null,
      JSON.stringify(d.candidates ?? []),
      d.method,
      d.reasonNotAssigned ?? null,
      d.at,
      d.by ?? null,
    );
  return Number(r.lastInsertRowid);
}

/** The latest decision for a meal (the one in force). */
export function lastDecision(mealId, conn = db()) {
  return conn.prepare('SELECT * FROM backup_assignment WHERE meal_id = ? ORDER BY id DESC LIMIT 1').get(mealId) ?? null;
}

export function decisions({ date, cookId } = {}, conn = db()) {
  const where = [];
  const args = [];
  if (date) (where.push('m.date = ?'), args.push(date));
  if (cookId) (where.push('(b.original_cook_id = ? OR b.backup_cook_id = ?)'), args.push(cookId, cookId));
  return conn
    .prepare(
      `SELECT b.*, m.date, m.code, m.status AS meal_status FROM backup_assignment b JOIN meal m ON m.id = b.meal_id
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY b.id`,
    )
    .all(...args);
}

export function countsByUnavailability(id, conn = db()) {
  return conn
    .prepare(
      `SELECT SUM(backup_cook_id IS NOT NULL) AS moved, SUM(backup_cook_id IS NULL) AS unfulfilled
         FROM backup_assignment WHERE unavailability_id = ? AND method = 'AUTO'`,
    )
    .get(id);
}
