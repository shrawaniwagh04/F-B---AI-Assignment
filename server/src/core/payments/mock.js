// MockGateway (FIN-T-03, FIN design 5.1, Section 3 "Gateway"): stands in for a real payment
// gateway until the client chooses one. Checkout is a page with Pay / Fail buttons; the result
// comes back as an HMAC-SHA256-signed webhook, exactly like a real gateway, so success is only
// ever learned from a verified callback (FIN-SEC-02). No card or UPI data exists here (FIN-SEC-01).

import crypto from 'node:crypto';

export const SIGNATURE_HEADER = 'x-mock-signature';

function secret() {
  return process.env.DABBA_MOCK_GATEWAY_SECRET ?? 'dabba-dev-mock-gateway-secret';
}

export function sign(rawBody) {
  return crypto.createHmac('sha256', secret()).update(rawBody).digest('hex');
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a ?? ''));
  const y = Buffer.from(String(b ?? ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const id = (prefix) => `${prefix}_${crypto.randomBytes(9).toString('base64url')}`;

export const mockGateway = {
  name: 'MOCK',

  /** → { orderId, checkout } for the app. The key makes a retry return the same order. */
  createOrder(amountPaise, idempotencyKey) {
    const orderId = `mock_order_${crypto.createHash('sha256').update(idempotencyKey).digest('hex').slice(0, 20)}`;
    return { orderId, checkout: { gateway: 'MOCK', orderId, amountPaise, url: `/api/v1/payments/mock/checkout/${orderId}` } };
  },

  /** → { ok, event: { id, type, orderId, paymentId, amountPaise } } — ok false when the signature is wrong. */
  verifyWebhook(headers, rawBody) {
    let event = null;
    try {
      event = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return { ok: false, event: null };
    }
    const ok = safeEqual(headers[SIGNATURE_HEADER], sign(rawBody));
    return { ok, event };
  },

  /** Refunds always succeed at the mock gateway. */
  refund(gatewayPaymentId, amountPaise, idempotencyKey) {
    return { refundId: `mock_refund_${crypto.createHash('sha256').update(idempotencyKey).digest('hex').slice(0, 20)}`, status: 'SUCCEEDED' };
  },

  /** Build the callback the mock gateway would send: { rawBody, headers } (also used by tests). */
  callback({ orderId, result, amountPaise, eventId = id('evt'), paymentId = id('pay') }) {
    const type = result === 'SUCCESS' ? 'payment.succeeded' : 'payment.failed';
    const rawBody = Buffer.from(JSON.stringify({ id: eventId, type, orderId, paymentId, amountPaise }));
    return { rawBody, headers: { 'content-type': 'application/json', [SIGNATURE_HEADER]: sign(rawBody) } };
  },
};

export default mockGateway;
