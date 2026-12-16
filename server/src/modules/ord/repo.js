// MOD-06 ORD repo: SQL for meal, meal_event and cook_rank (ORD design Section 4).
// Only status.js writes meal.status (ORD-RL-03); capacity.js inserts and moves meals.

import { db } from '../../core/db.js';

/** Statuses that use up a cook's capacity (ORD design 5.1). */
export const COMMITTED = ['HELD', 'SCHEDULED', 'LOCKED', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'CANCELLED_LATE'];
const COMMITTED_SQL = COMMITTED.map((s) => `'${s}'`).join(',');

export function mealById(id, conn = db()) {
  return conn.prepare('SELECT * FROM meal WHERE id = ?').get(id) ?? null;
}

export function mealByCode(date, code, conn = db()) {
  return conn.prepare('SELECT * FROM meal WHERE date = ? AND code = ?').get(date, code) ?? null;
}

export function mealOf(subscriberId, date, conn = db()) {
  return conn.prepare('SELECT * FROM meal WHERE subscriber_id = ? AND date = ?').get(subscriberId, date) ?? null;
}

export function countCommitted(cookId, date, conn = db()) {
  return conn
    .prepare(`SELECT COUNT(*) AS n FROM meal WHERE cook_id = ? AND date = ? AND status IN (${COMMITTED_SQL})`)
    .get(cookId, date).n;
}

/** [{ date, committed }] for every day ≥ fromDate with at least one committed meal. */
export function committedByDayFrom(cookId, fromDate, conn = db()) {
  return conn
    .prepare(
      `SELECT date, COUNT(*) AS committed FROM meal
        WHERE cook_id = ? AND date >= ? AND status IN (${COMMITTED_SQL})
        GROUP BY date ORDER BY date`,
    )
    .all(cookId, fromDate)
    .map((r) => ({ date: r.date, committed: r.committed }));
}

/** Highest sequence used in codes "<cookCode>-NNNN" on a date (ORD design 5.2). */
export function maxSequence(date, cookCode, conn = db()) {
  const row = conn
    .prepare(`SELECT MAX(CAST(substr(code, 6) AS INTEGER)) AS n FROM meal WHERE date = ? AND code LIKE ?`)
    .get(date, `${cookCode}-%`);
  return row?.n ?? 0;
}

export function insertMeal(m, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO meal (code, date, subscription_id, purchase_id, trial_id, subscriber_id, cook_id, original_cook_id,
         delivery_address_id, cutoff_at, diet_snapshot_json, cook_price_paise, commission_paise, meal_price_paise,
         current_cook_price_paise, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      m.code,
      m.date,
      m.subscriptionId ?? null,
      m.purchaseId ?? null,
      m.trialId ?? null,
      m.subscriberId,
      m.cookId,
      m.cookId,
      m.addressId,
      m.cutoffAt,
      m.dietSnapshotJson,
      m.cookPricePaise,
      m.commissionPaise,
      m.mealPricePaise,
      m.cookPricePaise,
      m.status,
      m.at,
      m.at,
    );
  return Number(lastInsertRowid);
}

/** Only status.js calls this (ORD-RL-03). `extra` sets timestamp columns that go with the move. */
const EXTRA_COLUMNS = new Set(['ready_at', 'rider_arrived_at', 'picked_up_at', 'delivered_at', 'delivered_to', 'rider_id']);
export function writeStatus(id, status, at, extra = {}, conn = db()) {
  const cols = Object.keys(extra);
  for (const c of cols) if (!EXTRA_COLUMNS.has(c)) throw new Error(`meal.${c} cannot be set with a status change`);
  const sets = ['status = ?', 'updated_at = ?', ...cols.map((c) => `${c} = ?`)].join(', ');
  conn.prepare(`UPDATE meal SET ${sets} WHERE id = ?`).run(status, at, ...cols.map((c) => extra[c]), id);
}

export function insertEvent({ mealId, from, to, at, actorId, source, note }, conn = db()) {
  conn
    .prepare('INSERT INTO meal_event (meal_id, from_status, to_status, at, actor_id, source, note) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(mealId, from ?? null, to, at, actorId ?? null, source, note ?? null);
}

export function eventsOf(mealId, conn = db()) {
  return conn.prepare('SELECT * FROM meal_event WHERE meal_id = ? ORDER BY id').all(mealId);
}

export function heldOfPurchase(purchaseId, conn = db()) {
  return conn.prepare(`SELECT * FROM meal WHERE purchase_id = ? AND status = 'HELD' ORDER BY date, id`).all(purchaseId);
}

export function deleteHeldOfPurchase(purchaseId, conn = db()) {
  return Number(conn.prepare(`DELETE FROM meal WHERE purchase_id = ? AND status = 'HELD'`).run(purchaseId).changes);
}

export function setCook(id, { cookId, cutoffAt, currentCookPricePaise, at }, conn = db()) {
  conn
    .prepare('UPDATE meal SET cook_id = ?, cutoff_at = ?, current_cook_price_paise = ?, updated_at = ? WHERE id = ?')
    .run(cookId, cutoffAt, currentCookPricePaise, at, id);
}

export function setAddress(id, addressId, at, conn = db()) {
  conn.prepare('UPDATE meal SET delivery_address_id = ?, updated_at = ? WHERE id = ?').run(addressId, at, id);
}

export function setCutoff(id, cutoffAt, at, conn = db()) {
  conn.prepare('UPDATE meal SET cutoff_at = ?, updated_at = ? WHERE id = ?').run(cutoffAt, at, id);
}

export function setDietSnapshot(subscriberId, json, at, conn = db()) {
  return Number(
    conn
      .prepare(`UPDATE meal SET diet_snapshot_json = ?, updated_at = ? WHERE subscriber_id = ? AND status IN ('HELD','SCHEDULED')`)
      .run(json, at, subscriberId).changes,
  );
}

export function setSettled(id, at, conn = db()) {
  conn.prepare('UPDATE meal SET settled_at = ? WHERE id = ? AND settled_at IS NULL').run(at, id);
}

export function list({ subscriberIds, cookId, date, from, to, status, riderId, subscriptionId, purchaseId } = {}, conn = db()) {
  const where = [];
  const args = [];
  if (subscriberIds) {
    if (!subscriberIds.length) return [];
    where.push(`subscriber_id IN (${subscriberIds.map(() => '?').join(',')})`);
    args.push(...subscriberIds);
  }
  if (cookId !== undefined) (where.push('cook_id = ?'), args.push(cookId));
  if (date) (where.push('date = ?'), args.push(date));
  if (from) (where.push('date >= ?'), args.push(from));
  if (to) (where.push('date <= ?'), args.push(to));
  if (status) {
    const s = Array.isArray(status) ? status : [status];
    where.push(`status IN (${s.map(() => '?').join(',')})`);
    args.push(...s);
  }
  if (riderId !== undefined) (where.push('rider_id = ?'), args.push(riderId));
  if (subscriptionId !== undefined) (where.push('subscription_id = ?'), args.push(subscriptionId));
  if (purchaseId !== undefined) (where.push('purchase_id = ?'), args.push(purchaseId));
  const sql = `SELECT * FROM meal ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY date, id`;
  return conn.prepare(sql).all(...args);
}
