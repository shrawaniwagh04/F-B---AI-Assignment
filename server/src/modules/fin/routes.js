// MOD-13 FIN routes (FIN design Section 6). Slot 3: the gateway webhook, payment status for the
// app's "Confirming payment…" screen, and the mock gateway's checkout page (FIN-T-03, FIN-T-04).

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import { mockGateway } from '../../core/payments/index.js';
import * as payments from './payments.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const rupees = (p) => `₹${(p / 100).toFixed(2)}`;

function mockPage(title, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:420px;margin:48px auto;padding:0 16px}
button{font-size:1rem;padding:10px 20px;margin-right:8px;border-radius:6px;border:1px solid #888;cursor:pointer}
.pay{background:#1a7f37;color:#fff;border-color:#1a7f37}.note{color:#666;font-size:.9rem}</style></head>
<body><h1>${esc(title)}</h1>${body}</body></html>`;
}

export function finRoutes() {
  const r = Router();

  // Gateway callback (FIN-SEC-02): no session; the signature is the authentication.
  r.post('/payments/webhook/:gateway', (req, res) => {
    const out = payments.handleWebhook(req.params.gateway, req.headers, req.rawBody ?? Buffer.alloc(0));
    res.status(out.status).json(out.body);
  });

  r.get('/payments/:id', auth(), guard('SUBSCRIBER'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw fail('NOT_FOUND', 'Payment not found');
    res.json(payments.paymentStatus(req.user.id, id));
  });

  // Mock gateway checkout (dev and tests only; fin.gateway = MOCK). The page's buttons make the mock
  // gateway send its signed callback, the same way a real gateway would call the webhook.
  const mockOnly = (req, res, next) => (settings.get('fin.gateway') === 'MOCK' ? next() : next(fail('NOT_FOUND', 'Not found')));
  r.get('/payments/mock/checkout/:orderId', mockOnly, (req, res) => {
    const p = payments.paymentByOrderId(req.params.orderId);
    if (!p) throw fail('NOT_FOUND', 'Order not found');
    const action = (result) => `/api/v1/payments/mock/checkout/${encodeURIComponent(p.gateway_order_id)}/${result}`;
    res.type('html').send(
      mockPage(
        'Mock payment',
        `<p>Amount: <strong>${rupees(p.amount_paise)}</strong></p><p class="note">Test gateway: no money moves.</p>
<form method="post" action="${action('pay')}" style="display:inline"><button class="pay">Pay</button></form>
<form method="post" action="${action('fail')}" style="display:inline"><button>Fail</button></form>`,
      ),
    );
  });
  r.post('/payments/mock/checkout/:orderId/:result', mockOnly, (req, res) => {
    const p = payments.paymentByOrderId(req.params.orderId);
    if (!p || !['pay', 'fail'].includes(req.params.result)) throw fail('NOT_FOUND', 'Order not found');
    const cb = mockGateway.callback({ orderId: p.gateway_order_id, result: req.params.result === 'pay' ? 'SUCCESS' : 'FAILURE', amountPaise: p.amount_paise });
    payments.handleWebhook('MOCK', cb.headers, cb.rawBody);
    res.type('html').send(
      mockPage(
        req.params.result === 'pay' ? 'Payment sent' : 'Payment failed',
        `<p>You can go back to Dabba now.</p><p><a href="/customer/payment/${p.id}">Back to Dabba</a></p>`,
      ),
    );
  });

  return r;
}
