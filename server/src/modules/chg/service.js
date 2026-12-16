// MOD-05 CHG service: skip, undo skip, one-day address, late cancel (CHG design 5.2 – 5.5; spec
// CHG-WF-01, -04, -05, -06). Every request runs the common pipeline (design 5.2): ownership →
// BEGIN IMMEDIATE → re-read → status and cut-off check → status write through ORD → a meal_change
// row, accepted or refused. Server time only (CHG-RL-02, CHG-SEC-02).

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import { distanceKm } from '../../core/geo.js';
import { ord } from '../ord/service.js';
import { cook } from '../cook/service.js';
import { sub } from '../sub/service.js';
import { isBeforeCutoff, changeInfo } from './cutoff.js';
import * as repo from './repo.js';

/** Can `userId` change this meal? Own meal, or the owner of its subscription (Q-04 default, CHG-SEC-01). */
export function mayChange(userId, meal, conn) {
  if (meal.subscriber_id === userId) return true;
  if (!meal.subscription_id) return false;
  return sub.subscriptionById(meal.subscription_id, conn)?.owner_id === userId;
}

function loadOwned(userId, mealId) {
  const meal = ord.mealById(mealId);
  if (!meal) throw fail('NOT_FOUND', 'Meal not found');
  if (!mayChange(userId, meal)) throw fail('FORBIDDEN', 'This is not your lunch');
  return meal;
}

const afterCutoff = (meal) =>
  fail('AFTER_CUTOFF', 'The time to change this lunch has passed', {
    cutoffAt: meal.cutoff_at,
    lateCancelAllowed: ['SCHEDULED', 'LOCKED', 'READY'].includes(meal.status),
    chargePaise: meal.meal_price_paise,
  });
const wrongState = (meal, what) => fail('INVALID_STATE', `A lunch that is ${meal.status} cannot be ${what}`, { status: meal.status });

/**
 * The common pipeline (design 5.2). check(c, meal) does the work and returns { type, to, newAddressId }
 * or throws an AppError; a refusal is still recorded (accepted = 0) and then thrown.
 */
function run(userId, mealId, type, check, { pauseId = null, conn } = {}) {
  loadOwned(userId, mealId);
  const out = tx.immediate((c) => {
    const meal = ord.mealById(mealId, c); // re-read inside the transaction
    const base = { mealId, requestedBy: userId, requestedAt: nowIso(), cutoffAt: meal.cutoff_at, fromStatus: meal.status, pauseId };
    try {
      const r = check(c, meal);
      const after = ord.mealById(mealId, c);
      repo.insertChange({ ...base, type: r.type ?? type, accepted: true, toStatus: after.status, newAddressId: r.newAddressId }, c);
      return { meal: after };
    } catch (err) {
      if (!(err instanceof AppError)) throw err;
      repo.insertChange({ ...base, type, accepted: false, refusalCode: err.code }, c);
      return { refused: err };
    }
  }, conn);
  if (out.refused) throw out.refused;
  return mealDto(out.meal);
}

export function mealDto(m) {
  return {
    id: m.id,
    date: m.date,
    code: m.code,
    subscriberId: m.subscriber_id,
    subscriptionId: m.subscription_id,
    status: m.status,
    deliveryAddressId: m.delivery_address_id,
    mealPricePaise: m.meal_price_paise,
    ...changeInfo(m),
  };
}

// ---------------------------------------------------------------------------
// Skip and undo (CHG-T-05, CHG-T-06)

function skip(c, meal, actorId) {
  if (['SCHEDULED', 'LOCKED', 'READY'].includes(meal.status) && !isBeforeCutoff(meal)) throw afterCutoff(meal);
  if (meal.status !== 'SCHEDULED') throw wrongState(meal, 'skipped');
  ord.transition(meal.id, 'SKIPPED', { actorId, source: 'CHG', conn: c });
  return { type: 'SKIP' };
}

export function skipMeal(userId, mealId) {
  return run(userId, mealId, 'SKIP', (c, meal) => skip(c, meal, userId));
}

/** Undo a skip before the cut-off; needs capacity again (Q-43 default, CHG-EC-03). */
export function unskipMeal(userId, mealId) {
  return run(userId, mealId, 'UNDO_SKIP', (c, meal) => {
    if (meal.status !== 'SKIPPED') throw wrongState(meal, 'un-skipped');
    if (!isBeforeCutoff(meal)) throw afterCutoff(meal);
    ord.reschedule(c, meal.id, { actorId: userId, source: 'CHG' });
    return {};
  });
}

// ---------------------------------------------------------------------------
// One-day address (CHG-T-07, CHG-WF-04, CHG-EC-05, Q-10 default)

export function changeAddress(userId, mealId, { addressId }) {
  return run(userId, mealId, 'ADDRESS_CHANGE', (c, meal) => {
    if (meal.status !== 'SCHEDULED') throw wrongState(meal, 'sent to another address');
    if (!isBeforeCutoff(meal)) throw afterCutoff(meal);
    const a = sub.addressById(addressId, c);
    if (!a || a.user_id !== userId || a.deleted_at) throw fail('NOT_FOUND', 'Address not found', { addressId });
    const k = cook.profileOf(meal.cook_id, c);
    const km = distanceKm({ lat: a.lat, lng: a.lng }, { lat: k.lat, lng: k.lng });
    const radius = settings.get('sub.searchRadiusKm');
    if (km > radius) throw fail('OUT_OF_AREA', `This address is ${km} km from the cook; the limit is ${radius} km`, { distanceKm: km, radiusKm: radius });
    ord.setDayAddress(c, meal.id, addressId);
    return { newAddressId: addressId };
  });
}

/** Back to the subscription's (or trial's) own address. */
export function undoAddress(userId, mealId) {
  return run(userId, mealId, 'UNDO_ADDRESS', (c, meal) => {
    if (meal.status !== 'SCHEDULED') throw wrongState(meal, 'changed');
    if (!isBeforeCutoff(meal)) throw afterCutoff(meal);
    const original = meal.subscription_id
      ? sub.subscriptionById(meal.subscription_id, c).address_id
      : c.prepare('SELECT address_id FROM trial WHERE id = ?').get(meal.trial_id)?.address_id;
    ord.setDayAddress(c, meal.id, original);
    return { newAddressId: original };
  });
}

// ---------------------------------------------------------------------------
// Late cancel (CHG-T-08, CHG-WF-05, CHG-RL-04, D-03, D-11): charged, not delivered, cook paid in full.

export function lateCancel(userId, mealId, { confirmCharge = false } = {}) {
  const meal = loadOwned(userId, mealId);
  // Before the cut-off a free skip is possible, so it is a skip (design 5.3).
  if (meal.status === 'SCHEDULED' && isBeforeCutoff(meal)) return skipMeal(userId, mealId);
  return run(userId, mealId, 'LATE_CANCEL', (c, m) => {
    if (m.status === 'SCHEDULED' && isBeforeCutoff(m)) return skip(c, m, userId);
    if (!['SCHEDULED', 'LOCKED', 'READY'].includes(m.status)) throw wrongState(m, 'cancelled');
    if (!confirmCharge) {
      throw fail('CHARGE_NOT_CONFIRMED', 'You will be charged for this lunch and it will not be delivered. Confirm to cancel.', {
        chargePaise: m.meal_price_paise,
      }, 422);
    }
    ord.transition(m.id, 'CANCELLED_LATE', { actorId: userId, source: 'CHG', conn: c });
    return {};
  });
}

// ---------------------------------------------------------------------------
// History (CHG-T-12)

const changeDto = (r) => ({
  id: r.id,
  mealId: r.meal_id,
  type: r.type,
  pauseId: r.pause_id,
  requestedBy: r.requested_by,
  requestedAt: r.requested_at,
  cutoffAt: r.cutoff_at,
  accepted: Boolean(r.accepted),
  refusalCode: r.refusal_code,
  fromStatus: r.from_status,
  toStatus: r.to_status,
  newAddressId: r.new_address_id,
  ...(r.meal_date !== undefined && { mealDate: r.meal_date, mealCode: r.meal_code, requestedByName: r.requested_by_name }),
});

export function changesOf(user, mealId) {
  const meal = ord.mealById(mealId);
  if (!meal) throw fail('NOT_FOUND', 'Meal not found');
  if (user.role === 'SUBSCRIBER' && !mayChange(user.id, meal)) throw fail('NOT_FOUND', 'Meal not found');
  return { items: repo.changesOf(mealId).map(changeDto) };
}

export function opsChanges(q) {
  return { items: repo.listChanges(q).map(changeDto) };
}

export { run as runChange };
