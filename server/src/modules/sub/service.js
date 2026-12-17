// MOD-03 SUB service: addresses, dietary needs, search, subscribe, my subscriptions, renew and
// ops end (SUB design Sections 5–7; spec SUB-WF-01 – WF-07). v0.3: per-meal price × working days
// (D-08), 10% on top (D-09), price frozen per subscription and renewals at the current price (D-12),
// Mon–Fri (D-16), lunch only (D-07: there is no meal-type field anywhere, SUB-AC-08).

import { tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { distanceKm } from '../../core/geo.js';
import { iam } from '../iam/service.js';
import { cook } from '../cook/service.js';
import { ord } from '../ord/service.js';
import { mealBackupInfo } from '../ord/reads.js';
import { createPayment } from '../fin/payments.js';
import { ratingSummary } from '../rat/stub.js';
import { quote, period } from './quote.js';
import { changeInfo } from '../chg/cutoff.js';
import { holdMeals, onPurchasePaid, availableCredit } from './purchase.js';
import * as repo from './repo.js';

const bad = (field, issue) => new AppError('VALIDATION', 400, { problems: [{ field, issue }] });

// ---------------------------------------------------------------------------
// Saved addresses (SUB-T-03, FR-42)

const addressDto = (a) => ({
  id: a.id,
  label: a.label,
  address: a.address,
  lat: a.lat,
  lng: a.lng,
  dropNote: a.drop_note,
  receptionOnly: Boolean(a.reception_only),
  createdAt: a.created_at,
});

export function listAddresses(userId) {
  return repo.addressesOf(userId).map(addressDto);
}

function ownAddress(userId, id, conn) {
  const a = repo.addressById(id, conn);
  if (!a || a.user_id !== userId || a.deleted_at) throw fail('NOT_FOUND', 'Address not found', { addressId: id });
  return a;
}

export function addAddress(userId, body) {
  const id = tx.immediate((c) => repo.insertAddress({ userId, ...body, at: nowIso() }, c));
  return addressDto(repo.addressById(id));
}

export function updateAddress(userId, id, body) {
  tx.immediate((c) => {
    ownAddress(userId, id, c);
    repo.updateAddress(id, body, c);
  });
  return addressDto(repo.addressById(id));
}

/** Refused with 409 while a pending or active subscription delivers there (design 6). */
export function deleteAddress(userId, id) {
  tx.immediate((c) => {
    ownAddress(userId, id, c);
    if (repo.addressInUse(id, c)) throw fail('INVALID_STATE', 'This address is used by a subscription', { addressId: id });
    repo.softDeleteAddress(id, nowIso(), c);
  });
}

// ---------------------------------------------------------------------------
// Dietary needs (SUB-T-04, SUB-WF-03, SUB-RL-04, FR-05, Q-05 default)

/** Subscriber need codes: the cook capability list with NO_ removed (JAIN, VEG, PEANUT, …). */
export function dietCodes() {
  return settings.get('cook.dietCapabilityCodes').map((c) => c.replace(/^NO_/, ''));
}

export function getDiet(userId) {
  return { ...repo.dietOf(userId), allowedCodes: dietCodes() };
}

/** Replace the needs; JAIN implies VEG. Publishes diet.changed so ORD refreshes HELD/SCHEDULED meals. */
export function setDiet(userId, { codes, note }) {
  const allowed = dietCodes();
  const unknown = codes.filter((c) => !allowed.includes(c));
  if (unknown.length) throw bad('codes', `unknown: ${unknown.join(', ')}; allowed: ${allowed.join(', ')}`);
  const set = new Set(codes);
  if (set.has('JAIN')) set.add('VEG');
  tx.immediate((c) => {
    repo.replaceDiet(userId, [...set].sort(), note ?? null, nowIso(), c);
    publish('diet.changed', { userId }, c);
  });
  return getDiet(userId);
}

// ---------------------------------------------------------------------------
// Search (SUB-T-05, SUB-WF-01, FR-01, SUB-SEC-03, Q-01 default)

function searchPoint(userId, { addressId, lat, lng }) {
  if (addressId !== undefined) {
    const a = ownAddress(userId, addressId);
    return { lat: a.lat, lng: a.lng };
  }
  if (lat === undefined || lng === undefined) throw bad('addressId', 'give addressId, or lat and lng');
  return { lat, lng };
}

/** The search point is used for this answer only; it is never stored (SUB-SEC-03). */
export function search(userId, query) {
  const point = searchPoint(userId, query);
  const radius = settings.get('sub.searchRadiusKm');
  const needs = repo.dietOf(userId).codes;
  const thisWeek = calendar.mondayOf(calendar.today());
  let day = calendar.onOrNextWorkingDay(calendar.today());
  const next5 = [];
  for (let i = 0; i < 5; i++, day = calendar.nextWorkingDay(day)) next5.push(day);
  const rows = cook
    .activeCooks()
    .map((c) => ({ c, km: distanceKm(point, { lat: c.lat, lng: c.lng }) }))
    .filter(({ km }) => km <= radius)
    .map(({ c, km }) => {
      const spareNext5 = Math.min(...next5.map((d) => ord.spare(c.cookId, d)));
      return {
        cookId: c.cookId,
        displayName: c.displayName,
        areaName: c.areaName,
        distanceKm: km,
        mealPricePaise: cook.currentPrice(c.cookId)?.mealPricePaise ?? null,
        rating: ratingSummary(c.cookId),
        spareNext5,
        full: spareNext5 === 0,
        dietMatch: cook.dietMatches(c.cookId, needs),
        capabilities: c.capabilities,
        menuPublished: Boolean(cook.menuFor(c.cookId, thisWeek)),
        rankScore: ord.rankScore(c.cookId),
      };
    });
  // Ranked (FR-61, FR-62); cooks that are full go last and show "Full".
  rows.sort((a, b) => Number(a.full) - Number(b.full) || b.rankScore - a.rankScore || a.distanceKm - b.distanceKm);
  return { radiusKm: radius, items: rows };
}

// ---------------------------------------------------------------------------
// Quote (SUB-T-06)

export function getQuote(userId, { cookId, startDate, members = 1 }) {
  needCook(cookId);
  return quote({ ownerId: userId, cookId, startDate, members });
}

function needCook(cookId) {
  if (!cook.profileOf(cookId)) throw fail('NOT_FOUND', 'Cook not found', { cookId });
  if (!cook.isTakingOrders(cookId)) throw fail('INVALID_STATE', 'This cook is not taking orders', { cookId });
}

// ---------------------------------------------------------------------------
// Subscribe (SUB-T-07, SUB-T-08, SUB design 5.3, SUB-WF-04, SUB-RL-02, -03, SUB-EC-01 – 03, SUB-SEC-04)

/** The people this subscription feeds; SUB-RL-04 diet check against the cook (Q-05 default). */
function dietProblems(cookId, userIds) {
  return userIds
    .map((userId) => ({ userId, needs: repo.dietOf(userId).codes }))
    .filter((m) => !cook.dietMatches(cookId, m.needs));
}

function checkDiet(cookId, userIds, ack) {
  const problems = dietProblems(cookId, userIds);
  if (problems.length && !ack) {
    throw fail('DIET_MISMATCH', "This cook does not list every dietary need of the people on this subscription; tick \"I understand\" to go ahead", {
      members: problems,
    });
  }
}

function checkRadius(cookId, address) {
  const p = cook.profileOf(cookId);
  const km = distanceKm({ lat: address.lat, lng: address.lng }, { lat: p.lat, lng: p.lng });
  const radius = settings.get('sub.searchRadiusKm');
  if (km > radius) throw bad('addressId', `this address is ${km} km from the cook; the limit is ${radius} km`);
}

/**
 * Create subscription + members + purchase and hold every meal in one BEGIN IMMEDIATE (design 5.3
 * step 3). Returns { subscriptionId, purchaseId, due }. Shared by subscribe and renew.
 */
function createWithHold(c, { ownerId, cookId, startDate, addressId, memberIds, dietMismatchAck, renewedFromId = null }) {
  const people = [ownerId, ...memberIds];
  const q = quote({ ownerId, cookId, startDate, members: people.length, conn: c });
  // One lunch per person per day: anyone already on a pending or active subscription that overlaps (409).
  const clash = repo.overlapping(people, q.startDate, q.endDate, c);
  if (clash.length) {
    throw fail('DUPLICATE', 'Someone on this subscription already has one for these dates', {
      subscriptions: clash.map((s) => ({ subscriptionId: s.id, userId: s.member_id, startDate: s.start_date, endDate: s.end_date })),
    });
  }
  const at = nowIso();
  const subscriptionId = repo.insertSubscription(
    {
      ownerId,
      cookId,
      periodMonth: q.periodMonth,
      startDate: q.startDate,
      endDate: q.endDate,
      addressId,
      priceVersionId: q.priceVersionId,
      cookPricePaise: q.cookPricePaise,
      commissionPaise: q.commissionPaise,
      mealPricePaise: q.mealPricePaise,
      dietMismatchAck,
      renewedFromId,
      at,
    },
    c,
  );
  for (const userId of people) repo.insertMember({ subscriptionId, userId, fromDate: q.startDate }, c);
  const holdExpiresAt = new Date(now().getTime() + settings.get('sub.paymentHoldMinutes') * 60000).toISOString();
  const purchaseId = repo.insertPurchase(
    {
      subscriptionId,
      kind: 'INITIAL',
      memberIds: people,
      workingDays: q.workingDays,
      meals: q.meals,
      grossPaise: q.grossPaise,
      creditAppliedPaise: q.creditAppliedPaise,
      duePaise: q.duePaise,
      holdExpiresAt,
      at,
    },
    c,
  );
  holdMeals(c, repo.subscriptionById(subscriptionId, c), purchaseId, people.map((userId) => ({ userId, fromDate: q.startDate })));
  return { subscriptionId, purchaseId, due: q.duePaise };
}

/** Credit covers everything → activate now; else open a gateway payment (SUB-T-08, SUB-WF-04 step 4). */
function handOff(purchaseId, due) {
  if (due === 0) {
    onPurchasePaid(purchaseId);
    return null;
  }
  return createPayment({ purchaseId, idempotencyKey: `purchase:${purchaseId}` });
}

export function subscribe(ownerId, { cookId, startDate, addressId, memberIds = [], dietMismatchAck = false }) {
  needCook(cookId);
  const address = ownAddress(ownerId, addressId);
  checkRadius(cookId, address);
  const others = [...new Set(memberIds.filter((id) => id !== ownerId))];
  for (const userId of others) {
    const u = iam.userById(userId);
    if (!u || u.role !== 'SUBSCRIBER' || u.status !== 'ACTIVE' || !repo.hasAccepted(ownerId, userId)) {
      throw bad('memberIds', `user ${userId} has not accepted an invite from you`);
    }
  }
  checkDiet(cookId, [ownerId, ...others], dietMismatchAck);
  const { subscriptionId, purchaseId, due } = tx.immediate((c) =>
    createWithHold(c, { ownerId, cookId, startDate, addressId, memberIds: others, dietMismatchAck }),
  );
  const checkout = handOff(purchaseId, due);
  return { subscription: subscriptionDto(repo.subscriptionById(subscriptionId), ownerId), purchase: purchaseDto(repo.purchaseById(purchaseId)), checkout };
}

// ---------------------------------------------------------------------------
// Groups: add a member to an active subscription (SUB-T-12, SUB design 5.5 step 2, SUB-AC-07)

export function addMember(ownerId, subscriptionId, { userId, dietMismatchAck = false }) {
  const sub = ownSubscription(ownerId, subscriptionId);
  if (sub.status !== 'ACTIVE') throw fail('INVALID_STATE', 'Members can only be added to an active subscription', { status: sub.status });
  const u = iam.userById(userId);
  if (!u || u.role !== 'SUBSCRIBER' || u.status !== 'ACTIVE' || !repo.hasAccepted(ownerId, userId)) {
    throw bad('userId', 'this person has not accepted an invite from you');
  }
  checkDiet(sub.cook_id, [userId], dietMismatchAck);
  const { purchaseId, due } = tx.immediate((c) => {
    const existing = repo.memberOf(subscriptionId, userId, c);
    if (existing && existing.status !== 'CANCELLED') throw fail('DUPLICATE', 'Already a member', { userId });
    const { startDate, days } = period(sub.cook_id, null);
    if (startDate > sub.end_date) throw fail('NOT_WORKING_DAY', 'No working days left in this subscription');
    const left = days.filter((d) => d <= sub.end_date);
    if (repo.overlapping([userId], startDate, sub.end_date, c).length) throw fail('DUPLICATE', 'This person already has a subscription for these dates', { userId });
    if (existing) repo.deleteMember(subscriptionId, userId, c);
    repo.insertMember({ subscriptionId, userId, fromDate: startDate }, c);
    // Frozen price of the subscription (design 5.5 step 2).
    const gross = left.length * sub.meal_price_paise;
    const credit = Math.min(availableCredit(ownerId, c), gross);
    const at = nowIso();
    const pid = repo.insertPurchase(
      {
        subscriptionId,
        kind: 'ADD_MEMBER',
        memberIds: [userId],
        workingDays: left.length,
        meals: left.length,
        grossPaise: gross,
        creditAppliedPaise: credit,
        duePaise: gross - credit,
        holdExpiresAt: new Date(now().getTime() + settings.get('sub.paymentHoldMinutes') * 60000).toISOString(),
        at,
      },
      c,
    );
    holdMeals(c, sub, pid, [{ userId, fromDate: startDate }]);
    return { purchaseId: pid, due: gross - credit };
  });
  const checkout = handOff(purchaseId, due);
  return { purchase: purchaseDto(repo.purchaseById(purchaseId)), checkout };
}

// ---------------------------------------------------------------------------
// My subscriptions (SUB-T-13, SUB-WF-06, SUB-SEC-01)

function canRenew(sub, userId) {
  if (sub.owner_id !== userId || sub.status !== 'ACTIVE') return false;
  const today = calendar.today();
  if (calendar.monthOf(today) !== sub.period_month) return false;
  if (Number(today.slice(8)) < settings.get('sub.renewOfferFromDay')) return false;
  return !renewalOf(sub.id);
}

function renewalOf(subId) {
  return repo
    .listSubscriptions({})
    .find((s) => s.renewed_from_id === subId && ['PENDING_PAYMENT', 'ACTIVE', 'ENDED'].includes(s.status));
}

function subscriptionDto(s, userId) {
  const p = cook.profileOf(s.cook_id);
  return {
    id: s.id,
    ownerId: s.owner_id,
    isOwner: s.owner_id === userId,
    cook: { id: s.cook_id, displayName: p?.display_name ?? null, areaName: p?.area_name ?? null },
    periodMonth: s.period_month,
    startDate: s.start_date,
    endDate: s.end_date,
    addressId: s.address_id,
    cookPricePaise: s.cook_price_paise,
    commissionPaise: s.commission_paise,
    mealPricePaise: s.meal_price_paise,
    dietMismatchAck: Boolean(s.diet_mismatch_ack),
    renewedFromId: s.renewed_from_id,
    status: s.status,
    cancelReason: s.cancel_reason,
    createdAt: s.created_at,
    activatedAt: s.activated_at,
    canRenew: canRenew(s, userId),
  };
}

function purchaseDto(p) {
  return {
    id: p.id,
    kind: p.kind,
    memberIds: JSON.parse(p.member_ids_json),
    workingDays: p.working_days,
    meals: p.meals,
    grossPaise: p.gross_paise,
    creditAppliedPaise: p.credit_applied_paise,
    duePaise: p.due_paise,
    holdExpiresAt: p.hold_expires_at,
    status: p.status,
    createdAt: p.created_at,
  };
}

/** Owner or member may read; others get 404 (SUB-SEC-01). */
function visibleSubscription(userId, id) {
  const s = repo.subscriptionById(id);
  if (!s || (s.owner_id !== userId && !repo.memberOf(id, userId))) throw fail('NOT_FOUND', 'Subscription not found');
  return s;
}

/** Only the owner may add members or renew (SUB-SEC-01). */
function ownSubscription(userId, id) {
  const s = visibleSubscription(userId, id);
  if (s.owner_id !== userId) throw fail('FORBIDDEN', 'Only the person who pays can do this');
  return s;
}

export function mySubscriptions(userId) {
  return { items: repo.subscriptionsOfUser(userId).map((s) => subscriptionDto(s, userId)) };
}

export function subscriptionDetail(userId, id) {
  const s = visibleSubscription(userId, id);
  const isOwner = s.owner_id === userId;
  const members = repo.membersOf(id).map((m) => ({ userId: m.user_id, name: m.name, fromDate: m.from_date, status: m.status }));
  const meals = ord
    .meals({ subscriptionId: id, ...(isOwner ? {} : { subscriberIds: [userId] }) })
    .map((m) => ({ id: m.id, date: m.date, subscriberId: m.subscriber_id, status: m.status, mealPricePaise: m.meal_price_paise, deliveryAddressId: m.delivery_address_id, ...mealBackupInfo(m), ...changeInfo(m) }));
  const purchases = repo.purchasesOf(id).map(purchaseDto);
  const paid = repo.purchasesOf(id).filter((p) => p.status === 'PAID');
  return {
    ...subscriptionDto(s, userId),
    members,
    meals,
    purchases: isOwner ? purchases : [],
    money: isOwner
      ? {
          paidPaise: paid.reduce((n, p) => n + p.due_paise, 0),
          creditUsedPaise: paid.reduce((n, p) => n + p.credit_applied_paise, 0),
          creditBalancePaise: availableCredit(userId),
        }
      : null,
  };
}

// ---------------------------------------------------------------------------
// Renew (SUB-T-14, SUB-WF-07, D-12, Q-40 default): from day sub.renewOfferFromDay, same cook,
// members and address at the cook's current price. No auto-renew.

export function renew(ownerId, id, { startDate } = {}) {
  const s = ownSubscription(ownerId, id);
  if (!canRenew(s, ownerId)) throw fail('INVALID_STATE', `Renewal opens on day ${settings.get('sub.renewOfferFromDay')} of an active subscription's month`);
  const next = calendar.nextMonthBounds(s.start_date);
  const start = startDate && startDate >= next.first && startDate <= next.last ? startDate : next.first;
  needCook(s.cook_id);
  const others = repo.membersOf(id).filter((m) => m.status === 'ACTIVE' && m.user_id !== ownerId).map((m) => m.user_id);
  checkDiet(s.cook_id, [ownerId, ...others], Boolean(s.diet_mismatch_ack));
  const { subscriptionId, purchaseId, due } = tx.immediate((c) =>
    createWithHold(c, {
      ownerId,
      cookId: s.cook_id,
      startDate: start,
      addressId: s.address_id,
      memberIds: others,
      dietMismatchAck: Boolean(s.diet_mismatch_ack),
      renewedFromId: s.id,
    }),
  );
  const checkout = handOff(purchaseId, due);
  return { subscription: subscriptionDto(repo.subscriptionById(subscriptionId), ownerId), purchase: purchaseDto(repo.purchaseById(purchaseId)), checkout };
}

/** Job endSubscriptions (00:10): ACTIVE past end_date → ENDED. */
export function endSubscriptions() {
  const today = calendar.today();
  return tx.immediate((c) => {
    const due = repo.activeEndedBefore(today, c);
    for (const s of due) {
      repo.setSubscriptionStatus(s.id, 'ENDED', {}, c);
      publish('subscription.ended', { subscriptionId: s.id, reason: 'PERIOD_END' }, c);
    }
    return due.length;
  });
}

// ---------------------------------------------------------------------------
// Ops (SUB-T-15, Q-03 default)

export function opsList(q) {
  return {
    items: repo.listSubscriptions(q).map((s) => ({
      id: s.id,
      ownerId: s.owner_id,
      ownerName: s.owner_name,
      ownerPhone: s.owner_phone,
      cookId: s.cook_id,
      cookName: s.cook_name,
      periodMonth: s.period_month,
      startDate: s.start_date,
      endDate: s.end_date,
      mealPricePaise: s.meal_price_paise,
      members: repo.membersOf(s.id).filter((m) => m.status === 'ACTIVE').length,
      status: s.status,
      cancelReason: s.cancel_reason,
    })),
  };
}

/** Future meals before their cut-off → CANCELLED_BY_OPS (not billable, credited by MOD-13); ENDED, OPS_ENDED. */
export function opsEnd(opsUserId, id, { reason }) {
  const result = tx.immediate((c) => {
    const s = repo.subscriptionById(id, c);
    if (!s) throw fail('NOT_FOUND', 'Subscription not found');
    if (s.status !== 'ACTIVE') throw fail('INVALID_STATE', `A subscription that is ${s.status} cannot be ended`, { status: s.status });
    const at = now();
    const cancelled = [];
    for (const m of ord.meals({ subscriptionId: id, status: 'SCHEDULED' }, c)) {
      if (at.getTime() < Date.parse(m.cutoff_at)) {
        ord.transition(m.id, 'CANCELLED_BY_OPS', { actorId: opsUserId, source: 'OPS', note: reason, conn: c });
        cancelled.push(m.id);
      }
    }
    repo.setSubscriptionStatus(id, 'ENDED', { cancelReason: 'OPS_ENDED' }, c);
    publish('subscription.ended', { subscriptionId: id, reason: 'OPS_ENDED', note: reason, by: opsUserId, cancelledMealIds: cancelled }, c);
    return { cancelledMeals: cancelled.length };
  });
  return { ...subscriptionDto(repo.subscriptionById(id), opsUserId), ...result };
}

// ---------------------------------------------------------------------------
// Service object for other modules (CHG, PRM, DLV, OPS).

export const sub = {
  subscriptionById: (id, conn) => repo.subscriptionById(id, conn),
  memberOf: (subscriptionId, userId, conn) => repo.memberOf(subscriptionId, userId, conn),
  membersOf: (subscriptionId, conn) => repo.membersOf(subscriptionId, conn),
  addressById: (id, conn) => repo.addressById(id, conn),
  dietOf: (userId, conn) => repo.dietOf(userId, conn),
};
