// PaymentGateway adapter (FIN-T-03, FIN design 5.1). Interface:
//   createOrder(amountPaise, idempotencyKey) → { orderId, checkout }
//   verifyWebhook(headers, rawBody)          → { ok, event: { id, type, orderId, paymentId, amountPaise } }
//   refund(gatewayPaymentId, amountPaise, idempotencyKey) → { refundId, status }
// The gateway in use is the setting fin.gateway (only "MOCK" until the client picks one).

import * as settings from '../settings.js';
import { mockGateway } from './mock.js';

const gateways = new Map([[mockGateway.name, mockGateway]]);

/** Register another gateway (a real one later, or a test double). */
export function registerGateway(g) {
  gateways.set(g.name, g);
}

/** The gateway named, or the one set in fin.gateway. */
export function gateway(name = settings.get('fin.gateway')) {
  return gateways.get(String(name).toUpperCase()) ?? null;
}

export { mockGateway };
export default gateway;
