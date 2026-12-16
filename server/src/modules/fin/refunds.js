// MOD-13 FIN refunds of Dabba credit (FIN-T-12; FIN design 5.6; Q-13 default, FIN-SEC-05, -07).
// Finance refunds up to the subscriber's credit balance to their payment method: the amount is split
// over their latest successful payments (newest first, each up to what is not yet refunded), one
// gateway refund per payment with its own key, and a REFUND txn (SUB_CREDIT +A · CASH −A) per success.
// The request's idempotency key makes a retry return the first result (FIN-TC-39).

import crypto from 'node:crypto';
import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { fail } from '../../core/errors.js';
import { gateway as gatewayFor } from '../../core/payments/index.js';
import { creditBalance, post } from './ledger.js';

function refundable(subscriberId, conn) {
  return conn
    .prepare(
      `SELECT p.*, p.amount_paise - COALESCE((SELECT SUM(r.amount_paise) FROM refund r WHERE r.payment_id = p.id AND r.status != 'FAILED'), 0) AS left_paise
         FROM payment p JOIN subscription_purchase sp ON sp.id = p.purchase_id
         JOIN subscription s ON s.id = sp.subscription_id
        WHERE s.owner_id = ? AND p.status IN ('SUCCEEDED','PARTIALLY_REFUNDED') AND p.gateway_payment_id IS NOT NULL
        ORDER BY p.created_at DESC, p.id DESC`,
    )
    .all(subscriberId)
    .filter((p) => p.left_paise > 0);
}

const refundDto = (rows) => ({
  subscriberId: rows[0]?.subscriber_id ?? null,
  amountPaise: rows.reduce((n, r) => n + r.amount_paise, 0),
  parts: rows.map((r) => ({ id: r.id, paymentId: r.payment_id, amountPaise: r.amount_paise, status: r.status, gatewayRefundId: r.gateway_refund_id })),
});

/**
 * POST /fin/refunds { subscriberId, amountPaise, idempotencyKey? } (FINANCE).
 * The client (the finance screen) sends one key per refund form; a retry with that key refunds once.
 * Without a key every call is a new refund, still capped by the credit balance. Analyst proposal: the
 * design does not say where the key comes from.
 */
export function refundCredit({ subscriberId, amountPaise, idempotencyKey }, byUserId) {
  return tx.immediate((c) => {
    const key = `REFUND:req:${idempotencyKey ?? crypto.randomUUID()}`;
    const done = c.prepare(`SELECT * FROM refund WHERE substr(idempotency_key, 1, ?) = ? ORDER BY id`).all(key.length + 1, `${key}:`);
    if (done.length) return { ...refundDto(done), repeated: true };

    const user = c.prepare(`SELECT id FROM user WHERE id = ? AND role = 'SUBSCRIBER'`).get(subscriberId);
    if (!user) throw fail('NOT_FOUND', 'Subscriber not found');
    const credit = creditBalance(subscriberId, c);
    if (amountPaise > credit) throw fail('VALIDATION', 'Refund is more than the Dabba credit', { creditPaise: credit }, 422);

    let left = amountPaise;
    const parts = [];
    for (const p of refundable(subscriberId, c)) {
      if (!left) break;
      const amt = Math.min(left, p.left_paise);
      parts.push({ p, amt });
      left -= amt;
    }
    if (left > 0) throw fail('VALIDATION', 'Not enough paid by card or UPI to refund this much', { refundablePaise: amountPaise - left }, 422);

    const rows = [];
    for (const { p, amt } of parts) {
      const partKey = `${key}:${p.id}`;
      const r = gatewayFor(p.gateway).refund(p.gateway_payment_id, amt, partKey);
      const ok = r.status === 'SUCCEEDED';
      const { lastInsertRowid } = c
        .prepare(
          `INSERT INTO refund (subscriber_id, payment_id, amount_paise, gateway_refund_id, idempotency_key, status, requested_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(subscriberId, p.id, amt, r.refundId, partKey, ok ? 'SUCCEEDED' : 'FAILED', byUserId, nowIso());
      const refundId = Number(lastInsertRowid);
      if (ok) {
        post(
          {
            type: 'REFUND',
            sourceType: 'REFUND',
            sourceId: refundId,
            idempotencyKey: `REFUND:refund:${refundId}`,
            createdBy: byUserId,
            lines: [
              { account: 'SUB_CREDIT', partyId: subscriberId, amountPaise: amt },
              { account: 'CASH', amountPaise: -amt },
            ],
          },
          c,
        );
        const status = p.left_paise - amt === 0 ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
        c.prepare('UPDATE payment SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), p.id);
      }
      rows.push(c.prepare('SELECT * FROM refund WHERE id = ?').get(refundId));
    }
    return refundDto(rows);
  });
}

export function refundsOf(subscriberId, conn = db()) {
  return conn.prepare('SELECT * FROM refund WHERE subscriber_id = ? ORDER BY id DESC').all(subscriberId);
}
