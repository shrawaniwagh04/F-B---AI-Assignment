// MOD-07 BKP backup engine (BKP-T-05, BKP-T-06; BKP design 5.2, 5.3; BKP-WF-02, -03, BKP-RL-01 – 05,
// BKP-EC-01 – 03, D-05, D-13, D-14, D-15, D-19).
// For each lunch of a cook who is off: candidates = other active cooks not off that day → diet match
// (D-15) → spare capacity (D-05) → within bkp.maxDistanceKm of the delivery address; nearest first,
// rank breaks ties (D-13). The move goes through ord.moveToCook (which runs ord.tryAssign inside the
// same BEGIN IMMEDIATE, BKP-RL-01). No candidate → UNFULFILLED (not billed, D-14) and an ops alert.

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { distanceKm } from '../../core/geo.js';
import * as settings from '../../core/settings.js';
import { cook } from '../cook/service.js';
import { sub } from '../sub/service.js';
import { ord } from '../ord/service.js';
import * as repo from './repo.js';
import { tellMoved, tellUnfulfilled } from './notify.js';

const MOVABLE = ['SCHEDULED', 'LOCKED'];

export const dietOfMeal = (meal) => JSON.parse(meal.diet_snapshot_json || '{}').codes ?? [];

function whereFrom(meal, conn) {
  // bkp.distanceFrom has one value, DELIVERY_ADDRESS (Q-19c default).
  settings.get('bkp.distanceFrom');
  const a = sub.addressById(meal.delivery_address_id, conn);
  return { lat: a.lat, lng: a.lng };
}

/**
 * Candidate cooks for a meal, each with the filter that dropped it (null = still in). Sorted nearest
 * first, then higher rank. Also returns the main reason when nobody is left: the last filter that
 * emptied the list (BKP design 5.2).
 */
export function candidatesFor(meal, conn = db()) {
  const date = meal.date;
  const from = whereFrom(meal, conn);
  const maxKm = settings.get('bkp.maxDistanceKm');
  const needs = dietOfMeal(meal);
  const all = cook
    .activeCooks()
    .filter((c) => c.cookId !== meal.cook_id && !repo.activeOn(c.cookId, date, conn))
    .map((c) => ({
      cookId: c.cookId,
      displayName: c.displayName,
      areaName: c.areaName,
      distanceKm: distanceKm(from, c),
      spare: ord.spare(c.cookId, date, conn),
      rank: ord.rankScore(c.cookId, conn),
      dropped: null,
    }));
  let reason = all.length ? null : 'NO_ACTIVE_COOK';
  const stage = (code, keep) => {
    const live = all.filter((c) => !c.dropped);
    for (const c of live) if (!keep(c)) c.dropped = code;
    if (live.length && !all.some((c) => !c.dropped)) reason = code;
  };
  stage('NO_DIET_MATCH', (c) => cook.dietMatches(c.cookId, needs));
  stage('NO_CAPACITY', (c) => c.spare > 0);
  stage('NONE_IN_RANGE', (c) => !(maxKm > 0) || c.distanceKm <= maxKm);
  all.sort((a, b) => a.distanceKm - b.distanceKm || b.rank - a.rank || a.cookId - b.cookId);
  return { candidates: all, reason };
}

/** How many active cooks could make this meal's diet: fewer = more restrictive, placed first. */
function choices(meal) {
  const needs = dietOfMeal(meal);
  return cook.activeCooks().filter((c) => c.cookId !== meal.cook_id && cook.dietMatches(c.cookId, needs)).length;
}

const slim = (cands) => cands.map(({ cookId, distanceKm: d, spare, rank, dropped }) => ({ cookId, distanceKm: d, spare, rank, dropped }));

/** Place one meal (own BEGIN IMMEDIATE). Returns 'MOVED' | 'UNFULFILLED' | null (nothing to do). */
export function placeMeal(mealId, unavailability) {
  return tx.immediate((c) => {
    const meal = ord.mealById(mealId, c);
    if (!meal || meal.cook_id !== unavailability.cook_id || meal.date !== unavailability.date || !MOVABLE.includes(meal.status)) return null;
    const { candidates, reason } = candidatesFor(meal, c);
    const at = nowIso();
    for (const cand of candidates.filter((x) => !x.dropped)) {
      try {
        // allowAfterCutoff: a cook may fall sick after the cut-off (BKP-EC-01).
        ord.moveToCook(c, meal.id, cand.cookId, { method: 'AUTO', source: 'BKP', allowAfterCutoff: true });
      } catch (err) {
        if (['CAPACITY_FULL', 'INVALID_STATE', 'AFTER_CUTOFF'].includes(err.code)) {
          cand.dropped = 'NO_CAPACITY';
          continue;
        }
        throw err;
      }
      repo.insertDecision(
        { mealId: meal.id, unavailabilityId: unavailability.id, originalCookId: meal.original_cook_id, backupCookId: cand.cookId, distanceKm: cand.distanceKm, candidates: slim(candidates), method: 'AUTO', at },
        c,
      );
      publish('meal.reassigned', { mealId: meal.id, originalCookId: meal.original_cook_id, backupCookId: cand.cookId, distanceKm: cand.distanceKm, method: 'AUTO' }, c);
      tellMoved(ord.mealById(meal.id, c), unavailability, c);
      return 'MOVED';
    }
    const mainReason = reason ?? 'NO_CAPACITY';
    ord.transition(meal.id, 'UNFULFILLED', { source: 'BKP', note: `No backup cook: ${mainReason}`, conn: c });
    repo.insertDecision(
      { mealId: meal.id, unavailabilityId: unavailability.id, originalCookId: meal.original_cook_id, backupCookId: null, candidates: slim(candidates), method: 'AUTO', reasonNotAssigned: mainReason, at },
      c,
    );
    // Ops alert NO_BACKUP (HIGH), merged per cook and date, is raised from this event by MOD-12.
    publish('meal.unfulfilled', { mealId: meal.id, cookId: meal.cook_id, date: meal.date, reason: mainReason }, c);
    tellUnfulfilled(ord.mealById(meal.id, c), c);
    return 'UNFULFILLED';
  });
}

/**
 * runBackup(unavailabilityId, { mealIds }): the cook's SCHEDULED and LOCKED meals that day (or only
 * `mealIds`), most restrictive diet first, then by meal id. Returns { moved, unfulfilled }.
 */
export function runBackup(unavailabilityId, { mealIds } = {}) {
  const u = repo.unavailabilityById(unavailabilityId);
  if (!u || u.status !== 'ACTIVE') return { moved: 0, unfulfilled: 0 };
  let meals = ord.meals({ cookId: u.cook_id, date: u.date }).filter((m) => MOVABLE.includes(m.status));
  if (mealIds) meals = meals.filter((m) => mealIds.includes(m.id));
  const order = meals.map((m) => ({ id: m.id, n: choices(m) })).sort((a, b) => a.n - b.n || a.id - b.id);
  const out = { moved: 0, unfulfilled: 0 };
  for (const { id } of order) {
    const r = placeMeal(id, u);
    if (r === 'MOVED') out.moved++;
    if (r === 'UNFULFILLED') out.unfulfilled++;
  }
  tx.immediate((c) => repo.markProcessed(u.id, nowIso(), c));
  return out;
}
