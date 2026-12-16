// MOD-03 SUB purchase lifecycle (SUB-T-09, SUB-T-10, SUB design 5.3 – 5.4; SUB-WF-04 steps 4–6,
// SUB-AC-04, SUB-EC-04). A purchase holds capacity as HELD meals; only MOD-13's verified gateway
// callback (or credit covering the whole amount) activates it; failure or expiry releases the hold.

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import { ord } from '../ord/service.js';
import { postAdvance, creditBalance } from '../fin/ledger.js';
import * as repo from './repo.js';

export const purchaseById = (id, conn) => repo.purchaseById(id, conn);

/** Owner of the subscription a purchase belongs to. */
export function ownerOfPurchase(purchaseId, conn) {
  const p = repo.purchaseById(purchaseId, conn);
  return p ? repo.subscriptionById(p.subscription_id, conn)?.owner_id ?? null : null;
}

/** Credit the owner can still use: balance less what PENDING purchases have set aside (Q-13). */
export function availableCredit(ownerId, conn) {
  return Math.max(0, creditBalance(ownerId, conn) - repo.pendingCredit(ownerId, conn));
}

/**
 * Hold one meal per member per working day (SUB design 5.3 step 3). Every day is tried, so the
 * refusal lists every full date; any refusal throws and the caller's transaction rolls back
 * (SUB-RL-02, SUB-EC-02, SUB-AC-05).
 */
export function holdMeals(conn, sub, purchaseId, members) {
  const full = new Set();
  const taken = new Set();
  let held = 0;
  for (const m of members) {
    for (const date of calendar.workingDays(m.fromDate, sub.end_date)) {
      try {
        ord.holdMeal(conn, {
          subscriptionId: sub.id,
          purchaseId,
          subscriberId: m.userId,
          cookId: sub.cook_id,
          date,
          addressId: sub.address_id,
          price: { cookPricePaise: sub.cook_price_paise, commissionPaise: sub.commission_paise, mealPricePaise: sub.meal_price_paise },
          actorId: sub.owner_id,
        });
        held++;
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        if (err.code === 'CAPACITY_FULL') full.add(date);
        else if (err.code === 'DUPLICATE') taken.add(`${m.userId}:${date}`);
        else throw err;
      }
    }
  }
  if (full.size) {
    const dates = [...full].sort();
    throw fail('CAPACITY_FULL', `The cook is full on ${dates.join(', ')}`, { cookId: sub.cook_id, dates });
  }
  if (taken.size) {
    const items = [...taken].map((k) => ({ userId: Number(k.split(':')[0]), date: k.split(':')[1] }));
    throw fail('DUPLICATE', 'Someone in this subscription already has a lunch on these days', { meals: items, dates: [...new Set(items.map((i) => i.date))].sort() });
  }
  return held;
}

/**
 * Payment confirmed (from FIN's verified callback, or credit covering everything). One transaction:
 * purchase PAID, members and subscription ACTIVE, HELD meals → SCHEDULED, ADVANCE posted.
 * Calling it again for a PAID purchase does nothing.
 */
export function onPurchasePaid(purchaseId, { paymentId = null, cashPaise, conn } = {}) {
  return tx.immediate((c) => {
    const p = repo.purchaseById(purchaseId, c);
    if (!p) throw fail('NOT_FOUND', 'Purchase not found', { purchaseId });
    if (p.status === 'PAID') return false;
    if (p.status !== 'PENDING') throw fail('INVALID_STATE', `Purchase is ${p.status}`, { purchaseId, status: p.status });
    const sub = repo.subscriptionById(p.subscription_id, c);
    const at = nowIso();
    postAdvance({ purchase: p, ownerId: sub.owner_id, paymentId, cashPaise }, c);
    repo.setPurchaseStatus(purchaseId, 'PAID', c);
    const memberIds = JSON.parse(p.member_ids_json);
    repo.setMembersStatus(sub.id, memberIds, 'ACTIVE', c);
    if (sub.status === 'PENDING_PAYMENT') repo.setSubscriptionStatus(sub.id, 'ACTIVE', { activatedAt: at }, c);
    ord.confirmHeld(c, purchaseId);
    publish(
      'subscription.activated',
      { subscriptionId: sub.id, purchaseId, kind: p.kind, ownerId: sub.owner_id, cookId: sub.cook_id, memberIds, renewedFromId: sub.renewed_from_id },
      c,
    );
    return true;
  }, conn);
}

/**
 * Payment failed or the hold ran out: purchase FAILED / EXPIRED, HELD meals deleted, the purchase's
 * members CANCELLED, and the subscription CANCELLED if this was its first purchase.
 * reason: 'PAYMENT_FAILED' | 'HOLD_EXPIRED'. Does nothing unless the purchase is PENDING.
 */
export function onPurchaseFailed(purchaseId, { reason = 'PAYMENT_FAILED', conn } = {}) {
  return tx.immediate((c) => {
    const p = repo.purchaseById(purchaseId, c);
    if (!p || p.status !== 'PENDING') return false;
    const sub = repo.subscriptionById(p.subscription_id, c);
    repo.setPurchaseStatus(purchaseId, reason === 'HOLD_EXPIRED' ? 'EXPIRED' : 'FAILED', c);
    ord.releaseHeld(c, purchaseId);
    repo.setMembersStatus(sub.id, JSON.parse(p.member_ids_json), 'CANCELLED', c);
    if (p.kind === 'INITIAL') repo.setSubscriptionStatus(sub.id, 'CANCELLED', { cancelReason: reason }, c);
    publish('subscription.purchaseReleased', { subscriptionId: sub.id, purchaseId, reason }, c);
    return true;
  }, conn);
}

/** Job expireHolds: every PENDING purchase whose hold_expires_at has come (SUB-T-10). */
export function expireHolds() {
  const due = repo.expiredHolds(nowIso());
  for (const p of due) onPurchaseFailed(p.id, { reason: 'HOLD_EXPIRED' });
  return due.length;
}

/**
 * Late success (FIN-T-05, SUB design 5.4 "Late success"): the gateway confirmed after the hold was
 * released. Hold every meal again and activate; throws (rolling everything back) if any day is now
 * full or the credit set aside is gone, and the caller refunds the payment in full.
 */
export function reholdAndActivate(purchaseId, { paymentId, cashPaise, conn } = {}) {
  return tx.immediate((c) => {
    const p = repo.purchaseById(purchaseId, c);
    if (!p) throw fail('NOT_FOUND', 'Purchase not found', { purchaseId });
    if (!['EXPIRED', 'FAILED'].includes(p.status)) throw fail('INVALID_STATE', `Purchase is ${p.status}`, { purchaseId });
    const sub = repo.subscriptionById(p.subscription_id, c);
    if (p.credit_applied_paise > availableCredit(sub.owner_id, c)) {
      throw fail('INVALID_STATE', 'The credit set aside for this purchase has been used', { purchaseId });
    }
    const memberIds = JSON.parse(p.member_ids_json);
    const members = memberIds.map((userId) => ({ userId, fromDate: repo.memberOf(sub.id, userId, c).from_date }));
    // Days whose cut-off has passed meanwhile cannot be held again: treat them like a full cook.
    repo.setPurchaseStatus(purchaseId, 'PENDING', c);
    repo.setMembersStatus(sub.id, memberIds, 'PENDING_PAYMENT', c);
    if (p.kind === 'INITIAL') {
      c.prepare(`UPDATE subscription SET status = 'PENDING_PAYMENT', cancel_reason = NULL WHERE id = ?`).run(sub.id);
    }
    holdMeals(c, repo.subscriptionById(sub.id, c), purchaseId, members);
    return onPurchasePaid(purchaseId, { paymentId, cashPaise, conn: c });
  }, conn);
}
