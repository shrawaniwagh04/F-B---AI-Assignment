// MOD-06 ORD capacity (ORD-T-03 – T-05, ORD design 5.1, ORD-WF-02, ORD-RL-01, -02, ORD-EC-01,
// -02, ORD-SEC-02). tryAssign is the only way to put a meal on a cook: the count and the write
// happen inside the caller's BEGIN IMMEDIATE, so two requests can never both take the last slot.
// There is no flag that skips the count; allowAfterCutoff relaxes only the time check.

import { tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import { cook } from '../cook/service.js';
import * as repo from './repo.js';
import { transition } from './status.js';
import { nextCode, dietSnapshot } from './meals.js';

/** Who is off on which day; MOD-07 BKP installs the real check (BKP-T-03). Until then nobody is off. */
let unavailabilityCheck = () => false;
export function setUnavailabilityCheck(fn) {
  unavailabilityCheck = fn ?? (() => false);
}

/** Committed meals for a cook on a date (ORD design 5.1 COMMITTED). */
export function committed(cookId, date, conn) {
  return repo.countCommitted(cookId, date, conn);
}

/** capacity − committed, never below 0. */
export function spare(cookId, date, conn) {
  return Math.max(0, cook.capacityOn(cookId, date) - committed(cookId, date, conn));
}

/** Highest committed count on any day ≥ fromDate → { peak, days } (COOK capacity reduction, COOK-WF-03). */
export function maxCommittedFrom(cookId, fromDate, conn) {
  const days = repo.committedByDayFrom(cookId, fromDate, conn);
  return { peak: days.reduce((m, d) => Math.max(m, d.committed), 0), days };
}

/**
 * The capacity check (ORD design 5.1). Must run inside the caller's transaction.
 * opts: { forBackup, allowAfterCutoff }. Throws 409 CAPACITY_FULL / AFTER_CUTOFF, 409 INVALID_STATE.
 */
export function tryAssign(conn, cookId, date, { forBackup = false, allowAfterCutoff = false } = {}) {
  if (!conn?.isTransaction) throw new Error('tryAssign must run inside tx.immediate()');
  if (!cook.isTakingOrders(cookId, conn)) {
    throw fail('INVALID_STATE', 'This cook is not taking orders', { cookId, date, reason: 'COOK_NOT_ACTIVE' });
  }
  if (forBackup && unavailabilityCheck(cookId, date, conn)) {
    throw fail('INVALID_STATE', 'This cook is not cooking that day', { cookId, date, reason: 'COOK_UNAVAILABLE' });
  }
  if (!allowAfterCutoff && calendar.isAtOrAfterCutoff(cook.cutoffAt(cookId, date, conn), now())) {
    throw fail('AFTER_CUTOFF', `The cut-off for ${date} has passed`, { cookId, date });
  }
  const capacity = cook.capacityOn(cookId, date);
  const count = committed(cookId, date, conn);
  if (count + 1 > capacity) {
    throw fail('CAPACITY_FULL', `The cook is full on ${date}`, { cookId, date, dates: [date], capacity, committed: count });
  }
}

function insert(conn, status, source, { subscriptionId, purchaseId, trialId, subscriberId, cookId, date, addressId, price, actorId }) {
  const at = nowIso();
  const id = repo.insertMeal(
    {
      code: nextCode(cookId, date, conn),
      date,
      subscriptionId,
      purchaseId,
      trialId,
      subscriberId,
      cookId,
      addressId,
      cutoffAt: cook.cutoffAt(cookId, date, conn).toISOString(),
      dietSnapshotJson: dietSnapshot(subscriberId, conn),
      cookPricePaise: price.cookPricePaise,
      commissionPaise: price.commissionPaise,
      mealPricePaise: price.mealPricePaise,
      status,
      at,
    },
    conn,
  );
  repo.insertEvent({ mealId: id, from: null, to: status, at, actorId, source }, conn);
  return id;
}

function needWorkingDay(date) {
  if (!calendar.isWorkingDay(date)) throw fail('NOT_WORKING_DAY', `${date} is not a working day`, { date });
}

function oneMealPerDay(conn, subscriberId, date) {
  if (repo.mealOf(subscriberId, date, conn)) {
    throw fail('DUPLICATE', `There is already a lunch on ${date} for this person`, { subscriberId, date, dates: [date] });
  }
}

/** SUB purchase: insert a HELD meal (ORD design 5.1). price = { cookPricePaise, commissionPaise, mealPricePaise } (frozen). */
export function holdMeal(conn, m) {
  needWorkingDay(m.date);
  oneMealPerDay(conn, m.subscriberId, m.date);
  tryAssign(conn, m.cookId, m.date);
  return insert(conn, 'HELD', 'SUB', m);
}

/** Payment confirmed: HELD → SCHEDULED for every meal of the purchase. */
export function confirmHeld(conn, purchaseId) {
  const meals = repo.heldOfPurchase(purchaseId, conn);
  for (const m of meals) transition(m.id, 'SCHEDULED', { source: 'SUB', conn });
  return meals.length;
}

/** Payment failed or hold expired: delete the purchase's HELD meals (ORD design 4.1). */
export function releaseHeld(conn, purchaseId) {
  return repo.deleteHeldOfPurchase(purchaseId, conn);
}

/** PRM trial: insert a SCHEDULED meal. */
export function assignMeal(conn, m) {
  needWorkingDay(m.date);
  oneMealPerDay(conn, m.subscriberId, m.date);
  tryAssign(conn, m.cookId, m.date);
  return insert(conn, 'SCHEDULED', m.source ?? 'PRM', m);
}

/** CHG undo skip / resume: SKIPPED or PAUSED → SCHEDULED, only if the cook still has room. */
export function reschedule(conn, mealId, { actorId = null, source = 'CHG' } = {}) {
  const meal = repo.mealById(mealId, conn);
  if (!meal) throw fail('NOT_FOUND', 'Meal not found', { mealId });
  if (!['SKIPPED', 'PAUSED'].includes(meal.status)) {
    throw fail('INVALID_STATE', `A meal that is ${meal.status} cannot be put back`, { mealId, from: meal.status });
  }
  tryAssign(conn, meal.cook_id, meal.date);
  return transition(mealId, 'SCHEDULED', { actorId, source, conn });
}

/**
 * BKP / OPS: put the meal on another cook, same status. The customer price never changes (D-19);
 * the new cook is paid their own current price; cut-off follows the new cook (D-10).
 * opts: { method, actorId, source, allowAfterCutoff }.
 */
export function moveToCook(conn, mealId, newCookId, { method = 'AUTO', actorId = null, source = 'BKP', allowAfterCutoff = true } = {}) {
  const meal = repo.mealById(mealId, conn);
  if (!meal) throw fail('NOT_FOUND', 'Meal not found', { mealId });
  if (meal.cook_id === newCookId) throw fail('INVALID_STATE', 'The meal is already with this cook', { mealId });
  tryAssign(conn, newCookId, meal.date, { forBackup: true, allowAfterCutoff });
  const price = cook.currentPrice(newCookId);
  if (!price) throw fail('INVALID_STATE', 'This cook has no price', { cookId: newCookId });
  const at = nowIso();
  repo.setCook(
    mealId,
    { cookId: newCookId, cutoffAt: cook.cutoffAt(newCookId, meal.date, conn).toISOString(), currentCookPricePaise: price.cookPricePaise, at },
    conn,
  );
  repo.insertEvent(
    { mealId, from: meal.status, to: meal.status, at, actorId, source, note: `Moved from cook ${meal.cook_id} to cook ${newCookId} (${method})` },
    conn,
  );
  return repo.mealById(mealId, conn);
}

/** CHG one-day address override (no capacity effect). */
export function setDayAddress(conn, mealId, addressId) {
  repo.setAddress(mealId, addressId, nowIso(), conn);
  return repo.mealById(mealId, conn);
}

/** Convenience: run fn in BEGIN IMMEDIATE (joins an open transaction). */
export const inTx = (fn, conn) => tx.immediate(fn, conn);
