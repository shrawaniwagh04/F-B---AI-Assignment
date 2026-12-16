// MOD-06 ORD status machine (ORD-T-02, ORD design 4.1, ORD-RL-03). transition() is the only
// writer of meal.status. It refuses any move not in the table with 409 INVALID_STATE, writes a
// meal_event (insert only) and publishes meal.statusChanged after commit.

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { fail } from '../../core/errors.js';
import * as repo from './repo.js';

export const STATUSES = ['HELD', 'SCHEDULED', 'SKIPPED', 'PAUSED', 'LOCKED', 'CANCELLED_LATE', 'READY',
  'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS'];

/** Allowed moves (ORD design 4.1). */
export const ALLOWED = Object.freeze({
  HELD: ['SCHEDULED'],
  SCHEDULED: ['SKIPPED', 'PAUSED', 'LOCKED', 'CANCELLED_LATE', 'CANCELLED_BY_OPS', 'UNFULFILLED'],
  SKIPPED: ['SCHEDULED'],
  PAUSED: ['SCHEDULED'],
  LOCKED: ['READY', 'CANCELLED_LATE', 'UNFULFILLED', 'OUT_FOR_DELIVERY'],
  READY: ['OUT_FOR_DELIVERY', 'CANCELLED_LATE'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  UNFULFILLED: ['LOCKED'],
  DELIVERED: [],
  FAILED: [],
  CANCELLED_LATE: [],
  CANCELLED_BY_OPS: [],
});

/** Final statuses: the meal's outcome is known (MOD-13 settles these). */
export const FINAL = ['DELIVERED', 'FAILED', 'CANCELLED_LATE', 'CANCELLED_BY_OPS', 'UNFULFILLED', 'SKIPPED', 'PAUSED'];

export function canMove(from, to) {
  return (ALLOWED[from] ?? []).includes(to);
}

/**
 * Move a meal to `to`. opts: { actorId, source, note, set: { ready_at, … }, conn }.
 * Joins the caller's transaction if one is open. Returns the updated meal row.
 */
export function transition(mealId, to, { actorId = null, source, note = null, set = {}, conn } = {}) {
  if (!source) throw new Error('transition needs a source module');
  return tx.immediate((c) => {
    const meal = repo.mealById(mealId, c);
    if (!meal) throw fail('NOT_FOUND', 'Meal not found', { mealId });
    if (!canMove(meal.status, to)) {
      throw fail('INVALID_STATE', `A meal that is ${meal.status} cannot become ${to}`, { mealId, from: meal.status, to });
    }
    const at = nowIso();
    repo.writeStatus(mealId, to, at, set, c);
    repo.insertEvent({ mealId, from: meal.status, to, at, actorId, source, note }, c);
    publish('meal.statusChanged', { mealId, from: meal.status, to, source, date: meal.date, cookId: meal.cook_id }, c);
    return repo.mealById(mealId, c);
  }, conn);
}
