// MOD-07 BKP service (BKP design 5.1, 5.3 – 5.6; BKP-T-03, -04, -07, -08, -09, -11).
// Report days off (cook, or ops on the cook's behalf, Q-37), withdraw (Q-61: meals stay where they
// are), ops manual assignment (capacity and diet still apply, BKP-SEC-03), other triggers, ops reads.

import { db, tx } from '../../core/db.js';
import { now, nowIso, istToUtc } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import * as settings from '../../core/settings.js';
import { cook } from '../cook/service.js';
import { ord } from '../ord/service.js';
import * as repo from './repo.js';
import { runBackup, candidatesFor, dietOfMeal } from './engine.js';

export const REASONS = ['SICK', 'GAS_EMPTY', 'FESTIVAL', 'OTHER'];
const REPORT_DAYS_AHEAD = 60; // BKP design 5.1, Q-18 default: dates from today up to 60 days ahead

function needCook(cookId) {
  if (!cook.profileOf(cookId)) throw fail('NOT_FOUND', 'Cook not found');
}

function badDates(problems) {
  return new AppError('VALIDATION', 400, { problems });
}

/**
 * POST /cook/unavailability and POST /ops/cooks/:id/unavailability (BKP-WF-01). One row per date
 * (BKP-EC-04), then the backup run for each date in date order. Dates already reported are ignored.
 */
export function report(cookId, { dates, reason, note = null }, byUserId) {
  needCook(cookId);
  const today = calendar.today();
  const last = calendar.addDays(today, REPORT_DAYS_AHEAD);
  const unique = [...new Set(dates)].sort();
  const problems = [];
  for (const d of unique) {
    if (!calendar.isDate(d)) problems.push({ field: 'dates', issue: `${d} is not a date` });
    else if (!calendar.isWorkingDay(d)) problems.push({ field: 'dates', issue: `${d} is not a working day` });
    else if (d < today || d > last) problems.push({ field: 'dates', issue: `${d} is not between today and ${REPORT_DAYS_AHEAD} days ahead` });
  }
  if (problems.length) throw badDates(problems);

  const rows = tx.immediate((c) =>
    unique.map((date) => {
      const existing = repo.activeOn(cookId, date, c);
      if (existing) return { id: existing.id, date, alreadyReported: true };
      return { id: repo.insertUnavailability({ cookId, date, reason, note, at: nowIso(), by: byUserId }, c), date, alreadyReported: false };
    }),
  );
  const items = [];
  for (const r of rows) {
    if (r.alreadyReported) {
      items.push({ ...r, moved: 0, unfulfilled: 0 });
      continue;
    }
    const out = runBackup(r.id);
    // Ops alert "cook drop-out" is raised from this event by MOD-12.
    tx.immediate((c) => publish('cook.unavailable', { cookId, date: r.date, unavailabilityId: r.id, mealsAffected: out.moved + out.unfulfilled, ...out }, c));
    items.push({ ...r, ...out });
  }
  return { items, moved: items.reduce((n, i) => n + i.moved, 0), unfulfilled: items.reduce((n, i) => n + i.unfulfilled, 0) };
}

function reportDto(u) {
  const counts = repo.countsByUnavailability(u.id);
  return {
    id: u.id,
    cookId: u.cook_id,
    cookName: cook.profileOf(u.cook_id)?.display_name ?? null,
    date: u.date,
    reason: u.reason,
    note: u.note,
    status: u.status,
    reportedAt: u.reported_at,
    reportedBy: u.reported_by,
    byOps: u.reported_by !== u.cook_id,
    withdrawnAt: u.withdrawn_at,
    processedAt: u.processed_at,
    moved: counts?.moved ?? 0,
    unfulfilled: counts?.unfulfilled ?? 0,
  };
}

export function myReports(cookId) {
  return { items: repo.unavailabilityOfCook(cookId).map(reportDto) };
}

/** POST /cook/unavailability/:id/withdraw (BKP-WF-05, Q-61 default). Own reports only (BKP-SEC-01). */
export function withdraw(cookId, id) {
  const u = repo.unavailabilityById(id);
  if (!u || u.cook_id !== cookId) throw fail('NOT_FOUND', 'Report not found');
  if (u.status !== 'ACTIVE') throw fail('INVALID_STATE', 'This report was already withdrawn');
  if (u.reason === 'DEACTIVATED') throw fail('INVALID_STATE', 'This day off comes from the account being deactivated');
  tx.immediate((c) => repo.withdraw(id, nowIso(), c));
  return reportDto(repo.unavailabilityById(id));
}

/** ORD's tryAssign({ forBackup }) asks this whether a cook is off on a date. */
export function isUnavailable(cookId, date, conn) {
  return Boolean(repo.activeOn(cookId, date, conn));
}

// ---------------------------------------------------------------------------
// Ops manual assignment (BKP design 5.3; BKP-WF-03 step 4, BKP-SEC-03)

function beforeDeliverBy(date) {
  return now() < istToUtc(date, settings.get('dlv.deliverBy'));
}

export function assignByHand(mealId, cookId, opsUserId) {
  return tx.immediate((c) => {
    const meal = ord.mealById(mealId, c);
    if (!meal) throw fail('NOT_FOUND', 'Meal not found');
    if (!['SCHEDULED', 'LOCKED', 'UNFULFILLED'].includes(meal.status)) {
      throw fail('INVALID_STATE', `A ${meal.status} lunch cannot be given to another cook`, { status: meal.status });
    }
    if (!beforeDeliverBy(meal.date)) throw fail('INVALID_STATE', `Lunches can be placed by hand only before ${settings.get('dlv.deliverBy')} on the day`);
    if (!cook.profileOf(cookId, c)) throw fail('NOT_FOUND', 'Cook not found');
    if (!cook.dietMatches(cookId, dietOfMeal(meal))) {
      throw fail('DIET_MISMATCH', "This cook cannot make the subscriber's dietary needs", { needs: dietOfMeal(meal) }, 422);
    }
    const { candidates } = candidatesFor(meal, c);
    const chosen = candidates.find((x) => x.cookId === cookId);
    ord.moveToCook(c, meal.id, cookId, { method: 'OPS_MANUAL', actorId: opsUserId, source: 'BKP', allowAfterCutoff: true });
    if (meal.status === 'UNFULFILLED') ord.transition(meal.id, 'LOCKED', { actorId: opsUserId, source: 'BKP', note: 'Placed by ops', conn: c });
    const u = repo.activeOn(meal.original_cook_id, meal.date, c);
    repo.insertDecision(
      {
        mealId: meal.id,
        unavailabilityId: u?.id ?? null,
        originalCookId: meal.original_cook_id,
        backupCookId: cookId,
        distanceKm: chosen?.distanceKm ?? null,
        candidates: candidates.map(({ cookId: id, distanceKm, spare, rank, dropped }) => ({ cookId: id, distanceKm, spare, rank, dropped })),
        method: 'OPS_MANUAL',
        at: nowIso(),
        by: opsUserId,
      },
      c,
    );
    publish('meal.reassigned', { mealId: meal.id, originalCookId: meal.original_cook_id, backupCookId: cookId, distanceKm: chosen?.distanceKm ?? null, method: 'OPS_MANUAL', wasUnfulfilled: meal.status === 'UNFULFILLED' }, c);
    return mealView(ord.mealById(meal.id, c));
  });
}

/** BKP-S05: candidate cooks for a meal with distance and spare (derived from the screen's contents). */
export function mealCandidates(mealId) {
  const meal = ord.mealById(mealId);
  if (!meal) throw fail('NOT_FOUND', 'Meal not found');
  const { candidates, reason } = candidatesFor(meal);
  return {
    meal: mealView(meal),
    reason,
    candidates: candidates.map((c) => ({ cookId: c.cookId, displayName: c.displayName, areaName: c.areaName, distanceKm: c.distanceKm, spare: c.spare, rank: c.rank, dropped: c.dropped })),
  };
}

function mealView(m) {
  return {
    id: m.id,
    code: m.code,
    date: m.date,
    status: m.status,
    cookId: m.cook_id,
    originalCookId: m.original_cook_id,
    diet: JSON.parse(m.diet_snapshot_json || '{}'),
    deliveryAddressId: m.delivery_address_id,
    mealPricePaise: m.meal_price_paise,
    currentCookPricePaise: m.current_cook_price_paise,
  };
}

// ---------------------------------------------------------------------------
// Other triggers (BKP design 5.5)

/** user.deactivated for a cook (IAM-EC-03): DEACTIVATED rows for each future day with meals, then backup. */
export function onUserDeactivated(event) {
  const { userId, role, by } = event.payload;
  if (role !== 'COOK') return;
  const today = calendar.today();
  const dates = [...new Set(ord.meals({ cookId: userId, from: today }).filter((m) => ['SCHEDULED', 'LOCKED'].includes(m.status)).map((m) => m.date))].sort();
  for (const date of dates) {
    const id = tx.immediate((c) => repo.activeOn(userId, date, c)?.id ?? repo.insertUnavailability({ cookId: userId, date, reason: 'DEACTIVATED', note: null, at: nowIso(), by: by ?? userId }, c));
    const out = runBackup(id);
    tx.immediate((c) => publish('cook.unavailable', { cookId: userId, date, unavailabilityId: id, mealsAffected: out.moved + out.unfulfilled, ...out }, c));
  }
}

/** subscription.activated: new meals on a day the cook already reported off are placed at once. */
export function onSubscriptionActivated(event) {
  const { purchaseId, cookId } = event.payload;
  const meals = ord.meals({ purchaseId }).filter((m) => m.cook_id === cookId && ['SCHEDULED', 'LOCKED'].includes(m.status));
  const byDate = new Map();
  for (const m of meals) {
    const u = repo.activeOn(cookId, m.date);
    if (!u) continue;
    if (!byDate.has(u.id)) byDate.set(u.id, []);
    byDate.get(u.id).push(m.id);
  }
  for (const [id, mealIds] of byDate) runBackup(id, { mealIds });
}

// ---------------------------------------------------------------------------
// Ops reads (BKP-T-11)

export function opsReports({ date } = {}) {
  return { items: repo.unavailabilityList({ date: date ?? calendar.today() }).map(reportDto) };
}

export function opsDecisions({ date, cookId } = {}) {
  return {
    items: repo.decisions({ date, cookId }).map((d) => ({
      id: d.id,
      mealId: d.meal_id,
      mealCode: d.code,
      date: d.date,
      mealStatus: d.meal_status,
      unavailabilityId: d.unavailability_id,
      originalCookId: d.original_cook_id,
      backupCookId: d.backup_cook_id,
      distanceKm: d.distance_km,
      method: d.method,
      reasonNotAssigned: d.reason_not_assigned,
      candidates: JSON.parse(d.candidates_json),
      decidedAt: d.decided_at,
      decidedBy: d.decided_by,
    })),
  };
}

/**
 * GET /ops/cooks/:id/dropouts (Q-18 default): days off reported in the last 30 days (by report time).
 * Deactivation rows are not drop-outs. Analyst proposal: the window counts report time, not the day off.
 */
export function dropouts(cookId) {
  needCook(cookId);
  const since = new Date(now().getTime() - 30 * 24 * 3600 * 1000).toISOString();
  const items = db()
    .prepare(`SELECT * FROM cook_unavailability WHERE cook_id = ? AND reason != 'DEACTIVATED' AND reported_at >= ? ORDER BY date`)
    .all(cookId, since)
    .map(reportDto);
  return { cookId, days: 30, count: items.length, items };
}
