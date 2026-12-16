// MOD-13 FIN payments (FIN-T-04, FIN-T-05; FIN design 5.1; FIN-WF-01, FIN-EC-01, FIN-SEC-01 – 03, -07).
// createPayment opens a gateway order for a purchase's due amount (always read from the purchase,
// never from the app). Success is only learned from a signed gateway webhook: every webhook is
// stored; a bad signature is stored and refused; a repeated event id is a no-op.

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { fail } from '../../core/errors.js';
import { send as notify } from '../../core/notify.js';
import { gateway as gatewayFor } from '../../core/payments/index.js';
import * as purchases from '../sub/purchase.js';

function paymentByKey(key, conn = db()) {
  return conn.prepare('SELECT * FROM payment WHERE idempotency_key = ?').get(key) ?? null;
}
export function paymentById(id, conn = db()) {
  return conn.prepare('SELECT * FROM payment WHERE id = ?').get(id) ?? null;
}
function paymentByOrder(orderId, conn = db()) {
  return conn.prepare('SELECT * FROM payment WHERE gateway_order_id = ?').get(orderId) ?? null;
}
function setPaymentStatus(id, status, gatewayPaymentId, conn) {
  conn
    .prepare('UPDATE payment SET status = ?, gateway_payment_id = COALESCE(?, gateway_payment_id), updated_at = ? WHERE id = ?')
    .run(status, gatewayPaymentId ?? null, nowIso(), id);
}

/** { paymentId, gateway, orderId, amountPaise, url } for the app (SUB-S04, FIN-S01). */
function checkoutDto(p) {
  const gw = gatewayFor(p.gateway);
  const { checkout } = gw.createOrder(p.amount_paise, p.idempotency_key);
  return { paymentId: p.id, status: p.status, ...checkout };
}

/**
 * fin.createPayment({ purchaseId, idempotencyKey }) (FIN-WF-01 step 1). The amount is the purchase's
 * due_paise. The same key returns the same payment.
 */
export function createPayment({ purchaseId, idempotencyKey }) {
  return tx.immediate((c) => {
    const existing = paymentByKey(idempotencyKey, c);
    if (existing) return checkoutDto(existing);
    const purchase = purchases.purchaseById(purchaseId, c);
    if (!purchase) throw fail('NOT_FOUND', 'Purchase not found', { purchaseId });
    if (purchase.status !== 'PENDING') throw fail('INVALID_STATE', `Purchase is ${purchase.status}`, { purchaseId });
    const amount = purchase.due_paise;
    if (amount <= 0) throw fail('INVALID_STATE', 'Nothing to pay for this purchase', { purchaseId });
    const gw = gatewayFor();
    const { orderId } = gw.createOrder(amount, idempotencyKey);
    const at = nowIso();
    const { lastInsertRowid } = c
      .prepare(
        `INSERT INTO payment (purchase_id, gateway, gateway_order_id, amount_paise, status, idempotency_key, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'CREATED', ?, ?, ?)`,
      )
      .run(purchaseId, gw.name, orderId, amount, idempotencyKey, at, at);
    return checkoutDto(paymentById(Number(lastInsertRowid), c));
  });
}

/** Store a gateway callback. Returns false if this event id was seen before. */
function storeEvent(c, { paymentId, event, rawBody, ok }) {
  const r = c
    .prepare(
      `INSERT OR IGNORE INTO payment_event (payment_id, gateway_event_id, type, body_json, signature_ok, received_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(paymentId ?? null, ok ? event?.id ?? null : null, String(event?.type ?? 'unknown'), rawBody.toString('utf8').slice(0, 10000), ok ? 1 : 0, nowIso());
  return Number(r.changes) === 1;
}

/**
 * POST /payments/webhook/:gateway (FIN-WF-01 step 3). Returns { status, body } for the route.
 * Bad signature → stored, ignored, 400. Repeated event → 200, no-op.
 */
export function handleWebhook(gatewayName, headers, rawBody = Buffer.alloc(0)) {
  const gw = gatewayFor(gatewayName);
  if (!gw) throw fail('NOT_FOUND', 'Unknown gateway');
  const { ok, event } = gw.verifyWebhook(headers, rawBody);
  if (!ok) {
    tx.immediate((c) => storeEvent(c, { event, rawBody, ok: false }));
    return { status: 400, body: { error: { code: 'VALIDATION', message: 'Signature check failed', details: {} } } };
  }
  const after = [];
  const result = tx.immediate((c) => {
    const payment = paymentByOrder(event.orderId, c);
    const fresh = storeEvent(c, { paymentId: payment?.id, event, rawBody, ok: true });
    if (!fresh) return { duplicate: true };
    if (!payment) return { unknownOrder: true };
    if (event.type === 'payment.succeeded') return succeeded(c, payment, event, after);
    if (event.type === 'payment.failed') return failed(c, payment, event);
    return { ignored: event.type };
  });
  for (const fn of after) fn();
  return { status: 200, body: { received: true, ...result } };
}

function succeeded(c, payment, event, after) {
  if (payment.status === 'SUCCEEDED' || payment.status.endsWith('REFUNDED')) return { alreadyDone: true };
  setPaymentStatus(payment.id, 'SUCCEEDED', event.paymentId, c);
  const purchase = purchases.purchaseById(payment.purchase_id, c);
  if (purchase.status === 'PENDING') {
    purchases.onPurchasePaid(purchase.id, { paymentId: payment.id, cashPaise: payment.amount_paise, conn: c });
    return { activated: true };
  }
  if (purchase.status === 'PAID') return { alreadyDone: true };
  // Late success (FIN-T-05): handled after this transaction commits, in its own transactions.
  after.push(() => lateSuccess(payment.id, event));
  return { late: true };
}

/**
 * The hold was released before the money arrived. Hold every meal again and activate; if any day is
 * now full, refund the payment in full and tell the subscriber (SUB design 5.4 "Late success").
 */
function lateSuccess(paymentId, event) {
  const payment = paymentById(paymentId);
  try {
    purchases.reholdAndActivate(payment.purchase_id, { paymentId, cashPaise: payment.amount_paise });
  } catch (err) {
    if (!err.code) throw err;
    tx.immediate((c) => refundInFull(c, payment, event, purchases.purchaseById(payment.purchase_id, c)));
    publish('payment.lateRefunded', { paymentId, purchaseId: payment.purchase_id, reason: err.code });
  }
}

/**
 * Full gateway refund of a payment that came too late. The cash came in and goes straight out, so no
 * ledger lines are needed (R-7 nets to 0). requested_by 0 = the system.
 */
function refundInFull(c, payment, event, purchase) {
  const key = `REFUND:late:${payment.id}`;
  const gw = gatewayFor(payment.gateway);
  const r = gw.refund(event.paymentId, payment.amount_paise, key);
  const ownerId = purchases.ownerOfPurchase(purchase.id, c);
  c.prepare(
    `INSERT OR IGNORE INTO refund (subscriber_id, payment_id, amount_paise, gateway_refund_id, idempotency_key, status, requested_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
  ).run(ownerId, payment.id, payment.amount_paise, r.refundId, key, r.status === 'SUCCEEDED' ? 'SUCCEEDED' : 'REQUESTED', nowIso());
  setPaymentStatus(payment.id, 'REFUNDED', null, c);
  notify(
    ownerId,
    { kind: 'PAYMENT_REFUNDED', title: 'Payment refunded', body: 'Your payment came through after the cook filled up, so it has been refunded in full.', refType: 'payment', refId: payment.id },
    c,
  );
}

function failed(c, payment, event) {
  if (payment.status !== 'CREATED') return { alreadyDone: true };
  setPaymentStatus(payment.id, 'FAILED', event.paymentId, c);
  purchases.onPurchaseFailed(payment.purchase_id, { reason: 'PAYMENT_FAILED', conn: c });
  const purchase = purchases.purchaseById(payment.purchase_id, c);
  publish('subscription.paymentFailed', { paymentId: payment.id, purchaseId: purchase.id, subscriptionId: purchase.subscription_id }, c);
  return { failed: true };
}

/** GET /payments/:id: the owner of the purchase only (FIN-S01 polls this). */
export function paymentStatus(userId, paymentId) {
  const p = paymentById(paymentId);
  if (!p || purchases.ownerOfPurchase(p.purchase_id) !== userId) throw fail('NOT_FOUND', 'Payment not found');
  const purchase = purchases.purchaseById(p.purchase_id);
  return {
    id: p.id,
    status: p.status,
    amountPaise: p.amount_paise,
    purchaseId: p.purchase_id,
    purchaseStatus: purchase.status,
    subscriptionId: purchase.subscription_id,
    updatedAt: p.updated_at,
  };
}

export function paymentByOrderId(orderId) {
  return paymentByOrder(orderId);
}
