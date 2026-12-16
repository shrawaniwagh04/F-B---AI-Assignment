// MOD-02 COOK service: profile and activation, weekly menu, capacity, price, and the read
// functions other modules use (COOK design Sections 5, 6, 7; spec COOK-WF-01 – WF-04).
// v0.3: per-meal price (D-08), 10% added on top (D-09), new price from the subscriber's next
// month via the subscription's frozen snapshot (D-12, MOD-03), Mon–Fri (D-16), cut-off from the
// cook's start time (D-10).

import { tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { distanceKm } from '../../core/geo.js';
import { percentOf, rupeesToPaise } from '../../core/money.js';
import { iam } from '../iam/service.js';
import { maxCommittedFrom } from '../ord/capacity.js';
import { ratingSummary } from '../rat/stub.js';
import * as repo from './repo.js';

/** Cooking start time range (COOK design 3, Until Q-11b is answered). */
export const START_TIME_MIN = '06:00';
export const START_TIME_MAX = '11:00';
/** Sanity cap on meals per day (COOK design 5.4). */
export const MAX_MEALS_PER_DAY = 200;
/** Menu text limits (COOK design 4, COOK-SEC-04). */
export const DISH_MAX = 80;
export const DESCRIPTION_MAX = 300;

const bad = (field, issue) => new AppError('VALIDATION', 400, { problems: [{ field, issue }] });

// ---------------------------------------------------------------------------
// Profile creation (COOK-T-03, COOK-WF-01 step 3, FR-62)

/** Insert the empty INACTIVE profile for a COOK user; nothing happens if it exists. joined_at = now. */
export function ensureProfile(cookId, conn) {
  const user = iam.userById(cookId);
  if (!user || user.role !== 'COOK') return null;
  return tx.immediate((c) => {
    const at = nowIso();
    repo.insertEmptyProfile(
      { cookId, displayName: user.name, cookingStartTime: settings.get('cook.defaultCookingStartTime'), at },
      c,
    );
    return repo.profileOf(cookId, c);
  }, conn);
}

/** Bus handler for user.created (after commit; COOK design 7). */
export function onUserCreated(event) {
  if (event.payload?.role === 'COOK') ensureProfile(event.payload.userId);
}

/** The signed-in cook's profile; made on first use if the user.created handler did not run. */
function ownProfile(cookId, conn) {
  const p = repo.profileOf(cookId, conn) ?? ensureProfile(cookId, conn);
  if (!p) throw fail('NOT_FOUND', 'Cook profile not found');
  return p;
}

// ---------------------------------------------------------------------------
// Activation (COOK-T-06, COOK design 5.2)

/** What is still missing before the cook goes live. A menu is not required (design 5.2). */
export function activationMissing(cookId, conn) {
  const p = repo.profileOf(cookId, conn);
  const missing = [];
  if (!p || p.lat === null || p.lng === null) missing.push('LOCATION');
  if (!p?.kitchen_address) missing.push('KITCHEN_ADDRESS');
  if (!p?.area_name) missing.push('AREA_NAME');
  if (!repo.hasCapacity(cookId, conn)) missing.push('CAPACITY');
  if (!repo.hasPrice(cookId, conn)) missing.push('PRICE');
  return missing;
}

/**
 * Run a cook's write and keep the status in step with design 5.2: the profile is activated when
 * the write completes it, and goes back to INACTIVE if the write leaves it incomplete ("until
 * then it does not appear in search"). Activation happens only on the change from incomplete to
 * complete, so a cook ops has hidden stays hidden.
 */
function withActivation(cookId, fn) {
  return tx.immediate((conn) => {
    ownProfile(cookId, conn);
    const wasComplete = activationMissing(cookId, conn).length === 0;
    const result = fn(conn);
    const p = repo.profileOf(cookId, conn);
    const complete = activationMissing(cookId, conn).length === 0;
    if (!wasComplete && complete && p.status === 'INACTIVE') repo.setStatus(cookId, 'ACTIVE', nowIso(), conn);
    if (!complete && p.status === 'ACTIVE') repo.setStatus(cookId, 'INACTIVE', nowIso(), conn);
    return result;
  });
}

// ---------------------------------------------------------------------------
// Read functions for other modules (COOK-T-04, COOK design 5.1)

/** meals_per_day of the latest version with effective_from ≤ date, or 0. */
export function capacityOn(cookId, date) {
  return repo.capacityOn(cookId, date)?.meals_per_day ?? 0;
}

/** Price split (D-09): customer pays cook price + fin.commissionPercent; cook gets 100%. */
export function priceSplit(cookPricePaise) {
  const commissionPaise = percentOf(cookPricePaise, settings.get('fin.commissionPercent'));
  return { cookPricePaise, commissionPaise, mealPricePaise: cookPricePaise + commissionPaise };
}

/** { priceVersionId, cookPricePaise, commissionPaise, mealPricePaise }, or null if no price yet. */
export function currentPrice(cookId) {
  const v = repo.priceAt(cookId, nowIso());
  return v ? { priceVersionId: v.id, ...priceSplit(v.price_paise) } : null;
}

/** The cooking start time that applies on `date`: a change applies from the next day (ORD design 5.3). */
export function startTimeOn(p, date) {
  return p.start_time_from && date < p.start_time_from && p.prev_start_time ? p.prev_start_time : p.cooking_start_time;
}

/** date + cooking start time on that date − cutoff.minutesBeforeCooking, as a UTC instant (D-10, D-02). */
export function cutoffAt(cookId, date, conn) {
  const p = repo.profileOf(cookId, conn);
  if (!p) throw fail('NOT_FOUND', 'Cook profile not found', { cookId });
  return calendar.cutoffAt(date, startTimeOn(p, date), settings.get('cutoff.minutesBeforeCooking'));
}

/** Subscriber need → cook capability (COOK design 5.1, Q-05 default). Jain implies veg. */
export function capabilitiesFor(need) {
  if (need === 'JAIN') return ['JAIN'];
  if (need === 'VEG') return ['VEG', 'JAIN'];
  return [`NO_${need}`];
}

/** True if every need maps to a capability the cook has. The free-text note is not matched. */
export function dietMatches(cookId, needs = []) {
  const has = new Set(repo.capabilitiesOf(cookId));
  return needs.every((need) => capabilitiesFor(need).some((c) => has.has(c)));
}

/** True if the cook's profile is ACTIVE and their account is ACTIVE: ORD may put meals on them (ORD design 5.1). */
export function isTakingOrders(cookId, conn) {
  const p = repo.profileOf(cookId, conn);
  return Boolean(p && p.status === 'ACTIVE' && iam.userById(cookId)?.status === 'ACTIVE');
}

/** Published menu for a week, or null. */
export function menuFor(cookId, weekStart) {
  const m = repo.menuOf(cookId, weekStart);
  return m && m.status === 'PUBLISHED' ? menuDto(m) : null;
}

/**
 * ACTIVE cooks with location, for search and backup. A cook whose account is deactivated is
 * left out (Derived: IAM-WF-05, a deactivated user can no longer use Dabba).
 */
export function activeCooks() {
  return repo
    .activeProfiles()
    .filter((p) => iam.userById(p.user_id)?.status === 'ACTIVE' && p.lat !== null && p.lng !== null)
    .map((p) => ({
      cookId: p.user_id,
      displayName: p.display_name,
      areaName: p.area_name,
      lat: p.lat,
      lng: p.lng,
      cookingStartTime: p.cooking_start_time,
      capabilities: repo.capabilitiesOf(p.user_id),
    }));
}

// ---------------------------------------------------------------------------
// DTOs

function profileDto(p) {
  return {
    id: p.user_id,
    displayName: p.display_name,
    bio: p.bio,
    kitchenAddress: p.kitchen_address,
    areaName: p.area_name,
    lat: p.lat,
    lng: p.lng,
    cookingStartTime: p.cooking_start_time,
    startTimeFrom: p.start_time_from,
    joinedAt: p.joined_at,
    status: p.status,
    updatedAt: p.updated_at,
  };
}

function menuDto(m) {
  return {
    id: m.id,
    weekStart: m.week_start,
    status: m.status,
    publishedAt: m.published_at,
    days: repo.daysOf(m.id).map(dayDto),
  };
}

function dayDto(d) {
  return { date: d.date, dishName: d.dish_name, description: d.description, updatedAt: d.updated_at };
}

const capacityDto = (v) =>
  v && { id: v.id, mealsPerDay: v.meals_per_day, effectiveFrom: v.effective_from, createdAt: v.created_at, createdBy: v.created_by };

const priceDto = (v) =>
  v && { id: v.id, ...priceSplit(v.price_paise), effectiveAt: v.effective_at, createdAt: v.created_at, createdBy: v.created_by };

// ---------------------------------------------------------------------------
// Profile (COOK-T-05, COOK-WF-01)

export function getProfile(cookId) {
  const p = ownProfile(cookId);
  const today = calendar.today();
  const thisWeek = calendar.mondayOf(today);
  const nextWeek = calendar.addDays(thisWeek, 7);
  return {
    ...profileDto(p),
    capabilities: repo.capabilitiesOf(cookId),
    capacity: capacityDto(repo.capacityOn(cookId, today)),
    price: priceDto(repo.priceAt(cookId, nowIso())),
    activationMissing: activationMissing(cookId),
    // Setup checklist (COOK-S01): the menu is a step, not an activation requirement.
    menus: {
      thisWeek: { weekStart: thisWeek, status: repo.menuOf(cookId, thisWeek)?.status ?? null },
      nextWeek: { weekStart: nextWeek, status: repo.menuOf(cookId, nextWeek)?.status ?? null },
    },
  };
}

/** Fields not sent keep their value; null clears an optional field. */
export function updateProfile(cookId, body) {
  if (body.cookingStartTime !== undefined && (body.cookingStartTime < START_TIME_MIN || body.cookingStartTime > START_TIME_MAX)) {
    throw bad('cookingStartTime', `must be between ${START_TIME_MIN} and ${START_TIME_MAX}`);
  }
  if ((body.lat === undefined) !== (body.lng === undefined) || (body.lat === null) !== (body.lng === null)) {
    throw bad('lat', 'lat and lng go together');
  }
  const changedStart = withActivation(cookId, (conn) => {
    const p = repo.profileOf(cookId, conn);
    const pick = (k, col) => (body[k] !== undefined ? body[k] : p[col]);
    // A new start time applies from tomorrow; today's cut-off never moves (ORD design 5.3, D-10).
    const today = calendar.today();
    const startChanged = body.cookingStartTime !== undefined && body.cookingStartTime !== p.cooking_start_time;
    if (startChanged) {
      repo.setStartTimeChange(cookId, { prevStartTime: startTimeOn(p, today), fromDate: calendar.addDays(today, 1) }, conn);
    }
    repo.updateProfile(
      cookId,
      {
        displayName: pick('displayName', 'display_name'),
        bio: pick('bio', 'bio'),
        kitchenAddress: pick('kitchenAddress', 'kitchen_address'),
        areaName: pick('areaName', 'area_name'),
        lat: pick('lat', 'lat'),
        lng: pick('lng', 'lng'),
        cookingStartTime: pick('cookingStartTime', 'cooking_start_time'),
        at: nowIso(),
      },
      conn,
    );
    return startChanged;
  });
  if (changedStart) publish('cook.startTimeChanged', { cookId, fromDate: calendar.addDays(calendar.today(), 1) });
  return getProfile(cookId);
}

/** Only codes from the fixed list (setting cook.dietCapabilityCodes, Q-05 default). */
export function setCapabilities(cookId, codes) {
  const allowed = settings.get('cook.dietCapabilityCodes');
  const unknown = codes.filter((c) => !allowed.includes(c));
  if (unknown.length) throw bad('codes', `unknown: ${unknown.join(', ')}; allowed: ${allowed.join(', ')}`);
  const unique = [...new Set(codes)];
  withActivation(cookId, (conn) => repo.replaceCapabilities(cookId, unique, conn));
  return repo.capabilitiesOf(cookId);
}

// ---------------------------------------------------------------------------
// Weekly menu (COOK-T-07, COOK-T-08, COOK-WF-02, design 5.3)

function checkMonday(weekStart) {
  if (!calendar.isDate(weekStart) || calendar.weekdayName(weekStart) !== 'MON') throw bad('weekStart', 'must be a Monday (YYYY-MM-DD)');
}

function checkNotPast(weekStart) {
  if (weekStart < calendar.today()) throw bad('weekStart', 'must not be in the past');
}

/** Mon–Fri of the week (D-16). */
const weekDates = (weekStart) => [0, 1, 2, 3, 4].map((i) => calendar.addDays(weekStart, i));

function isLocked(cookId, date, conn) {
  return calendar.isAtOrAfterCutoff(cutoffAt(cookId, date, conn), now());
}

function afterCutoff(date) {
  return fail('AFTER_CUTOFF', `The dish for ${date} can no longer be changed: its cut-off has passed`, { date });
}

export function getMenu(cookId, weekStart) {
  checkMonday(weekStart);
  ownProfile(cookId);
  const m = repo.menuOf(cookId, weekStart);
  const base = m ? menuDto(m) : { id: null, weekStart, status: null, publishedAt: null, days: [] };
  // Locked rows (COOK-S03): days at or after their cut-off.
  return { ...base, lockedDates: weekDates(weekStart).filter((d) => isLocked(cookId, d)) };
}

/**
 * PUT /cook/menus/:weekStart. A draft is replaced by the days sent. On a published menu all five
 * days must be sent, and a day whose cut-off has passed cannot change (design 5.3 step 3).
 */
export function saveMenu(cookId, weekStart, days) {
  checkMonday(weekStart);
  checkNotPast(weekStart);
  const valid = new Set(weekDates(weekStart));
  const seen = new Set();
  for (const d of days) {
    if (!valid.has(d.date)) throw bad('days.date', `${d.date} is not Monday–Friday of the week of ${weekStart}`);
    if (seen.has(d.date)) throw bad('days.date', `${d.date} appears twice`);
    seen.add(d.date);
  }
  tx.immediate((conn) => {
    ownProfile(cookId, conn);
    let m = repo.menuOf(cookId, weekStart, conn);
    const menuId = m ? m.id : repo.insertMenu(cookId, weekStart, conn);
    m = repo.menuOf(cookId, weekStart, conn);
    const at = nowIso();
    if (m.status === 'PUBLISHED') {
      if (seen.size !== valid.size) throw bad('days', 'a published menu needs all five days');
      for (const d of days) {
        const old = repo.dayOf(menuId, d.date, conn);
        const changed = !old || old.dish_name !== d.dishName || (old.description ?? null) !== (d.description ?? null);
        if (changed && isLocked(cookId, d.date, conn)) throw afterCutoff(d.date);
      }
    } else {
      for (const date of valid) if (!seen.has(date)) repo.deleteDay(menuId, date, conn);
    }
    for (const d of days) repo.upsertDay(menuId, { ...d, at }, conn);
  });
  return getMenu(cookId, weekStart);
}

/** POST …/publish: all five days needed. Publishing again returns the menu unchanged. */
export function publishMenu(cookId, weekStart) {
  checkMonday(weekStart);
  checkNotPast(weekStart);
  tx.immediate((conn) => {
    const m = repo.menuOf(cookId, weekStart, conn);
    if (!m) throw fail('NOT_FOUND', 'No menu saved for this week', { weekStart });
    if (m.status === 'PUBLISHED') return;
    const have = new Set(repo.daysOf(m.id, conn).map((d) => d.date));
    const missing = weekDates(weekStart).filter((d) => !have.has(d));
    if (missing.length) throw fail('INVALID_STATE', 'Fill in all five days before publishing', { missingDates: missing });
    repo.publishMenu(m.id, nowIso(), conn);
  });
  return getMenu(cookId, weekStart);
}

/** PATCH …/days/:date: refused with 409 AFTER_CUTOFF at or after the day's cut-off (D-10, Q-14 default). */
export function editDay(cookId, weekStart, date, { dishName, description }) {
  checkMonday(weekStart);
  if (!weekDates(weekStart).includes(date)) throw bad('date', `must be Monday–Friday of the week of ${weekStart}`);
  return tx.immediate((conn) => {
    const m = repo.menuOf(cookId, weekStart, conn);
    if (!m) throw fail('NOT_FOUND', 'No menu saved for this week', { weekStart });
    if (isLocked(cookId, date, conn)) throw afterCutoff(date);
    repo.upsertDay(m.id, { date, dishName, description, at: nowIso() }, conn);
    return dayDto(repo.dayOf(m.id, date, conn));
  });
}

// ---------------------------------------------------------------------------
// Capacity (COOK-T-09, COOK-WF-03, COOK-RL-02, COOK-EC-01, COOK-EC-03, Q-15 default)

export function getCapacity(cookId) {
  ownProfile(cookId);
  return {
    current: capacityDto(repo.capacityOn(cookId, calendar.today())),
    history: repo.capacityHistory(cookId).map(capacityDto),
  };
}

/**
 * POST /cook/capacity. In one BEGIN IMMEDIATE: compare with the highest committed meal count
 * from effectiveFrom on; lower → 409 CAPACITY_BELOW_COMMITTED with peak and days (COOK-AC-03).
 */
export function setCapacity(cookId, byUserId, { mealsPerDay, effectiveFrom }) {
  const from = effectiveFrom ?? calendar.today();
  // Analyst proposal: a capacity cannot start in the past, so past days keep the capacity they had.
  if (from < calendar.today()) throw bad('effectiveFrom', 'must not be in the past');
  const version = withActivation(cookId, (conn) => {
    const { peak, days } = maxCommittedFrom(cookId, from, conn);
    if (mealsPerDay < peak) {
      const top = days.find((d) => d.committed === peak) ?? days[0];
      throw fail(
        'CAPACITY_BELOW_COMMITTED',
        top ? `You already have ${peak} meals on ${top.date}` : `You already have ${peak} meals on one day`,
        { peak, days },
      );
    }
    const v = repo.insertCapacity({ cookId, mealsPerDay, effectiveFrom: from, at: nowIso(), by: byUserId }, conn);
    publish('cook.capacityChanged', { cookId, versionId: v.id, mealsPerDay, effectiveFrom: from }, conn);
    return v;
  });
  return capacityDto(version);
}

// ---------------------------------------------------------------------------
// Price (COOK-T-10, COOK-WF-04, COOK-RL-01, COOK-RL-03, D-08, D-09, D-12)

export function getPrices(cookId) {
  ownProfile(cookId);
  return {
    current: priceDto(repo.priceAt(cookId, nowIso())),
    history: repo.priceHistory(cookId).map(priceDto),
  };
}

/**
 * POST /cook/prices (COOK only). Applies at once to new purchases and renewals; existing
 * subscriptions keep their frozen price until their next month (D-12, MOD-03).
 */
export function setPrice(cookId, byUserId, { priceRupees }) {
  const pricePaise = rupeesToPaise(priceRupees);
  const version = withActivation(cookId, (conn) => {
    const v = repo.insertPrice({ cookId, pricePaise, at: nowIso(), by: byUserId }, conn);
    publish('cook.priceChanged', { cookId, versionId: v.id, cookPricePaise: pricePaise }, conn);
    return v;
  });
  return priceDto(version);
}

// ---------------------------------------------------------------------------
// Public cook page (COOK-T-11, FR-04, COOK-SEC-03, Q-57 default): area and distance, never the
// street address or lat/lng.

export function publicProfile(cookId, { from } = {}) {
  const p = repo.profileOf(cookId);
  if (!p) throw fail('NOT_FOUND', 'Cook not found', { cookId });
  const price = currentPrice(cookId);
  return {
    id: p.user_id,
    displayName: p.display_name,
    bio: p.bio,
    areaName: p.area_name,
    // Distance from the point the caller gives (the subscriber's delivery address, SUB-T-05), 0.1 km.
    distanceKm: from && p.lat !== null && p.lng !== null ? distanceKm(from, { lat: p.lat, lng: p.lng }) : null,
    mealPricePaise: price?.mealPricePaise ?? null,
    rating: ratingSummary(cookId),
    capabilities: repo.capabilitiesOf(cookId),
  };
}

/** Published menu for a week (default: this week). No published menu → no days ("Menu coming soon", COOK-EC-02). */
export function publicMenu(cookId, week) {
  if (!repo.profileOf(cookId)) throw fail('NOT_FOUND', 'Cook not found', { cookId });
  const weekStart = week ?? calendar.mondayOf(calendar.today());
  checkMonday(weekStart);
  const m = menuFor(cookId, weekStart);
  return {
    weekStart,
    published: Boolean(m),
    days: m ? m.days.map(({ date, dishName, description }) => ({ date, dishName, description })) : [],
  };
}

// ---------------------------------------------------------------------------
// Ops (COOK-T-12, COOK-T-06): list, hide / show. No ops path changes price, menu or capacity
// (COOK-RL-01, COOK-AC-05).

export function opsList({ status } = {}) {
  const today = calendar.today();
  const thisWeek = calendar.mondayOf(today);
  const nextWeek = calendar.addDays(thisWeek, 7);
  const pubThis = repo.publishedCookIds(thisWeek);
  const pubNext = repo.publishedCookIds(nextWeek);
  const items = repo.listProfiles({ status: status ?? null }).map((p) => ({
    id: p.user_id,
    displayName: p.display_name,
    phone: p.phone,
    accountStatus: p.account_status,
    status: p.status,
    kitchenAddress: p.kitchen_address,
    areaName: p.area_name,
    cookingStartTime: p.cooking_start_time,
    joinedAt: p.joined_at,
    mealsPerDay: repo.capacityOn(p.user_id, today)?.meals_per_day ?? null,
    price: currentPrice(p.user_id),
    menuPublishedThisWeek: pubThis.has(p.user_id),
    menuPublishedNextWeek: pubNext.has(p.user_id),
    activationMissing: activationMissing(p.user_id),
  }));
  return { items, nextCursor: null };
}

/** PATCH /ops/cooks/:id/status. INACTIVE = "Hidden from search"; existing meals are unaffected. */
export function opsSetStatus(cookId, status) {
  tx.immediate((conn) => {
    if (!repo.profileOf(cookId, conn)) throw fail('NOT_FOUND', 'Cook not found', { cookId });
    if (status === 'ACTIVE') {
      const missing = activationMissing(cookId, conn);
      if (missing.length) throw fail('INVALID_STATE', 'This cook has not finished setting up', { activationMissing: missing });
    }
    repo.setStatus(cookId, status, nowIso(), conn);
  });
  return profileDto(repo.profileOf(cookId));
}

// ---------------------------------------------------------------------------
// Service object for other modules (COOK design 5.1).

export const cook = { capacityOn, currentPrice, priceSplit, cutoffAt, startTimeOn, dietMatches, menuFor, activeCooks, ensureProfile, isTakingOrders, profileOf: (id, conn) => repo.profileOf(id, conn) };
export default cook;
