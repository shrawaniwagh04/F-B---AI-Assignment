// MOD-06 ORD reads (ORD-T-10, -11, -13, -14; ORD design 5.4, 5.5, Section 6; ORD-SEC-01, Q-44, Q-57).
// Cooks see meal codes, counts and dietary needs for their own meals only: no names, phones or
// addresses. Subscribers see their own meals, and an owner also sees the members' meals.

import { db, tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import { cook } from '../cook/service.js';
import { changeInfo } from '../chg/cutoff.js';
import * as repo from './repo.js';
import { transition } from './status.js';
import { committed } from './capacity.js';
import { rankingRows } from './rank.js';

/** Statuses of meals the cook makes on the day (ORD design 5.4 "to cook"; later statuses were cooked too). */
const COOKED = ['SCHEDULED', 'LOCKED', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'];

export function dishOn(cookId, date) {
  return cook.menuFor(cookId, calendar.mondayOf(date))?.days.find((d) => d.date === date)?.dishName ?? null;
}

function isFinal(cookId, date) {
  return calendar.isAtOrAfterCutoff(cook.cutoffAt(cookId, date), now());
}

function needDate(date) {
  if (!calendar.isDate(date)) throw fail('VALIDATION', 'Not a date', { problems: [{ field: 'date', issue: 'must be a date YYYY-MM-DD' }] }, 400);
}

/** GET /cook/days/:date (ORD design 5.4). */
export function cookDay(cookId, date) {
  needDate(date);
  const rows = repo.list({ cookId, date }).filter((m) => m.status !== 'HELD');
  const byStatus = {};
  for (const m of rows) byStatus[m.status] = (byStatus[m.status] ?? 0) + 1;
  const cooked = rows.filter((m) => COOKED.includes(m.status));
  const groups = new Map();
  for (const m of cooked) {
    const key = JSON.parse(m.diet_snapshot_json).codes.slice().sort().join(',');
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  const areaOf = (id) => cook.profileOf(id)?.area_name ?? null;
  return {
    date,
    final: isFinal(cookId, date),
    cutoffAt: cook.cutoffAt(cookId, date).toISOString(),
    dish: dishOn(cookId, date),
    toCook: cooked.length,
    capacity: cook.capacityOn(cookId, date),
    byStatus,
    dietGroups: [...groups].map(([k, count]) => ({ codes: k ? k.split(',') : [], count })).sort((a, b) => b.count - a.count),
    meals: rows
      .filter((m) => COOKED.includes(m.status) || m.status === 'CANCELLED_LATE')
      .map((m) => {
        const diet = JSON.parse(m.diet_snapshot_json);
        return {
          code: m.code,
          status: m.status,
          diet: diet.codes,
          note: diet.note,
          readyAt: m.ready_at,
          backupFor: m.original_cook_id !== m.cook_id ? areaOf(m.original_cook_id) : null,
        };
      }),
  };
}

/** GET /cook/days?from&to: forecast per working day (Q-44: live until locked). */
export function cookDays(cookId, { from, to }) {
  const start = from ?? calendar.onOrNextWorkingDay(calendar.today());
  let end = to;
  if (!end) {
    end = start;
    for (let i = 1; i < 10; i++) end = calendar.nextWorkingDay(end);
  }
  if (calendar.daysBetween(start, end) > 62) throw fail('VALIDATION', 'At most 62 days', {}, 400);
  return {
    items: calendar.workingDays(start, end).map((date) => {
      const rows = repo.list({ cookId, date });
      return {
        date,
        final: isFinal(cookId, date),
        toCook: rows.filter((m) => COOKED.includes(m.status)).length,
        cancelledLate: rows.filter((m) => m.status === 'CANCELLED_LATE').length,
        held: rows.filter((m) => m.status === 'HELD').length,
        capacity: cook.capacityOn(cookId, date),
        dish: dishOn(cookId, date),
      };
    }),
  };
}

/** POST /cook/days/:date/ready (ORD design 5.5, FR-52): LOCKED → READY, ready_at = server time; only on the day. */
export function markReady(cookId, date, { mealCodes } = {}) {
  needDate(date);
  if (date !== calendar.today()) throw fail('INVALID_STATE', 'Meals can be marked ready only on their day', { date });
  return tx.immediate((c) => {
    const locked = repo.list({ cookId, date, status: 'LOCKED' }, c);
    const wanted = mealCodes ? new Set(mealCodes) : null;
    const at = nowIso();
    const ready = [];
    for (const m of locked) {
      if (wanted && !wanted.has(m.code)) continue;
      transition(m.id, 'READY', { actorId: cookId, source: 'ORD', set: { ready_at: at }, conn: c });
      ready.push(m.code);
    }
    const notReady = wanted ? [...wanted].filter((code) => !ready.includes(code)) : [];
    return { readyAt: at, ready, notReady };
  });
}

// ---------------------------------------------------------------------------
// Subscriber: GET /meals (ORD-T-13)

/** MOD-07 BKP installs the backup / unfulfilled note for GET /meals (BKP-T-10, BKP-AC-05). */
let backupInfo = () => null;
export function setBackupInfo(fn) {
  backupInfo = fn ?? (() => null);
}
/** The backup / unfulfilled note for one meal row (also used by SUB's subscription detail). */
export const mealBackupInfo = (m) => backupInfo(m);

export function subscriberMeals(userId, { from, to }) {
  const conn = db();
  const owned = conn.prepare(`SELECT id FROM subscription WHERE owner_id = ?`).all(userId).map((r) => r.id);
  const memberIds = owned.length
    ? conn.prepare(`SELECT DISTINCT user_id FROM subscription_member WHERE subscription_id IN (${owned.map(() => '?').join(',')})`).all(...owned).map((r) => r.user_id)
    : [];
  const ids = [...new Set([userId, ...memberIds])];
  const start = from ?? calendar.today();
  const end = to ?? calendar.addDays(start, 31);
  const rows = repo.list({ subscriberIds: ids, from: start, to: end }).filter((m) => m.status !== 'HELD');
  // A member's meals are visible to the owner only for the owner's subscriptions.
  const visible = rows.filter((m) => m.subscriber_id === userId || owned.includes(m.subscription_id));
  return {
    items: visible.map((m) => {
      const p = cook.profileOf(m.cook_id);
      return {
        id: m.id,
        date: m.date,
        subscriberId: m.subscriber_id,
        subscriptionId: m.subscription_id,
        trialId: m.trial_id,
        status: m.status,
        dish: dishOn(m.cook_id, m.date),
        cook: { id: m.cook_id, displayName: p?.display_name ?? null, areaName: p?.area_name ?? null },
        isBackup: m.cook_id !== m.original_cook_id,
        deliveryAddressId: m.delivery_address_id,
        mealPricePaise: m.meal_price_paise,
        deliveredAt: m.delivered_at,
        ...backupInfo(m),
        ...changeInfo(m),
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// Ops (ORD-T-14)

function opsMealDto(m, names) {
  return {
    id: m.id,
    code: m.code,
    date: m.date,
    status: m.status,
    subscriberId: m.subscriber_id,
    subscriberName: names?.subscriber ?? null,
    cookId: m.cook_id,
    cookName: names?.cook ?? null,
    originalCookId: m.original_cook_id,
    subscriptionId: m.subscription_id,
    trialId: m.trial_id,
    riderId: m.rider_id,
    deliveryAddressId: m.delivery_address_id,
    cutoffAt: m.cutoff_at,
    cookPricePaise: m.cook_price_paise,
    commissionPaise: m.commission_paise,
    mealPricePaise: m.meal_price_paise,
    currentCookPricePaise: m.current_cook_price_paise,
    readyAt: m.ready_at,
    riderArrivedAt: m.rider_arrived_at,
    pickedUpAt: m.picked_up_at,
    deliveredAt: m.delivered_at,
    deliveredTo: m.delivered_to,
    settledAt: m.settled_at,
  };
}

export function opsMeals({ date, cookId, status, riderId }) {
  const conn = db();
  const name = conn.prepare('SELECT name FROM user WHERE id = ?');
  return {
    items: repo.list({ date, ...(cookId ? { cookId } : {}), status, ...(riderId ? { riderId } : {}) }).map((m) =>
      opsMealDto(m, { subscriber: name.get(m.subscriber_id)?.name, cook: name.get(m.cook_id)?.name }),
    ),
  };
}

export function opsMeal(id) {
  const conn = db();
  const m = repo.mealById(id);
  if (!m) throw fail('NOT_FOUND', 'Meal not found');
  const name = conn.prepare('SELECT name FROM user WHERE id = ?');
  const addr = conn.prepare('SELECT id, label, address, drop_note, reception_only FROM saved_address WHERE id = ?').get(m.delivery_address_id);
  const changes = conn.prepare('SELECT * FROM meal_change WHERE meal_id = ? ORDER BY id').all(id);
  return {
    ...opsMealDto(m, { subscriber: name.get(m.subscriber_id)?.name, cook: name.get(m.cook_id)?.name }),
    diet: JSON.parse(m.diet_snapshot_json),
    address: addr && { id: addr.id, label: addr.label, address: addr.address, dropNote: addr.drop_note, receptionOnly: Boolean(addr.reception_only) },
    events: repo.eventsOf(id).map((e) => ({ id: e.id, from: e.from_status, to: e.to_status, at: e.at, actorId: e.actor_id, source: e.source, note: e.note })),
    changes: changes.map((c) => ({ id: c.id, type: c.type, accepted: Boolean(c.accepted), refusalCode: c.refusal_code, requestedAt: c.requested_at, requestedBy: c.requested_by })),
  };
}

/** GET /ops/capacity?date (&days=5 for the board, ORD-S03). */
export function opsCapacity({ date, days = 1 }) {
  const start = date ?? calendar.onOrNextWorkingDay(calendar.today());
  const dates = [start];
  while (dates.length < days) dates.push(calendar.nextWorkingDay(dates.at(-1)));
  return {
    dates,
    items: cook.activeCooks().map((c) => ({
      cookId: c.cookId,
      displayName: c.displayName,
      areaName: c.areaName,
      days: dates.map((d) => {
        const capacity = cook.capacityOn(c.cookId, d);
        const n = committed(c.cookId, d);
        return { date: d, capacity, committed: n, spare: Math.max(0, capacity - n) };
      }),
    })),
  };
}

export function opsRanking() {
  return { items: rankingRows() };
}
