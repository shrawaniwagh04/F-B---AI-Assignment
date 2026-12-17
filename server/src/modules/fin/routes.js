// MOD-13 FIN routes (FIN design Section 6). The gateway webhook, payment status for the app's
// "Confirming payment…" screen and the mock checkout page (FIN-T-03, -04); my money, cook payouts and
// bank (FIN-T-11, -15); finance-only money moves (FIN-T-10, -12, -13, FIN-SEC-05) and exports.
// No route takes an amount the server can work out (FIN-SEC-03): validate() drops unknown fields.

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { fail, validate } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import { mockGateway } from '../../core/payments/index.js';
import * as payments from './payments.js';
import * as payouts from './payouts.js';
import * as reads from './reads.js';
import { refundCredit } from './refunds.js';
import { reverse, ACCOUNTS } from './ledger.js';

const schemas = {
  bank: {
    accountName: { type: 'string', required: true, min: 2, max: 100 },
    accountNumber: { type: 'string', required: true, pattern: /^\d{6,18}$/ },
    ifsc: { type: 'string', required: true, pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/ },
  },
  paid: { reference: { type: 'string', required: true, min: 3, max: 64 } },
  refund: {
    subscriberId: { type: 'int', required: true, min: 1 },
    amountPaise: { type: 'int', required: true, min: 1 },
    idempotencyKey: { type: 'string', max: 100 },
  },
  reversal: { txnId: { type: 'int', required: true, min: 1 }, reason: { type: 'string', required: true, min: 3, max: 500 } },
  ledger: {
    from: { type: 'date' },
    to: { type: 'date' },
    type: { type: 'string', max: 40 },
    account: { type: 'string', enum: [...ACCOUNTS] },
    party: { type: 'int', min: 1 },
    format: { type: 'string', enum: ['json', 'csv'] },
  },
  payouts: { week: { type: 'date' }, status: { type: 'string', enum: ['PENDING', 'PAID', 'SKIPPED_ZERO'] }, format: { type: 'string', enum: ['json', 'csv'] } },
  month: { month: { type: 'string', pattern: /^\d{4}-(0[1-9]|1[0-2])$/ } },
};

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw fail('NOT_FOUND', 'Not found');
  return id;
}

/** Query strings are text: turn numeric fields into numbers and drop empty ones before validate(). */
function query(req, ints = []) {
  const q = { ...req.query };
  for (const k of Object.keys(q)) if (q[k] === '') delete q[k];
  for (const k of ints) if (q[k] !== undefined && /^\d+$/.test(q[k])) q[k] = Number(q[k]);
  return q;
}

function sendCsv(res, name, body) {
  res.type('text/csv; charset=utf-8').set('Content-Disposition', `attachment; filename="${name}"`).send(body);
}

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

  // --- Subscriber (FIN-S02)
  r.get('/me/money', auth(), guard('SUBSCRIBER'), (req, res) => res.json(reads.myMoney(req.user.id)));

  // --- Cook (FIN-S03): own payouts only (SEC-B02); bank shown masked (FIN-SEC-04)
  r.get('/cook/payouts', auth(), guard('COOK'), (req, res) => res.json(payouts.cookPayouts(req.user.id)));
  r.get('/cook/payouts/:id', auth(), guard('COOK'), (req, res) => res.json(payouts.cookPayout(req.user.id, idParam(req))));
  r.get('/cook/bank', auth(), guard('COOK'), (req, res) => res.json({ bank: payouts.bankView(req.user.id) }));
  r.put('/cook/bank', auth(), guard('COOK'), (req, res) => res.json({ bank: payouts.setBank(req.user.id, validate(schemas.bank, req.body)) }));

  // --- Finance (FIN-S04 – S07). Money moves are FINANCE only and record who (FIN-SEC-05).
  const finance = [auth(), guard('FINANCE')];
  r.get('/fin/ledger', ...finance, (req, res) => {
    const q = validate(schemas.ledger, query(req, ['party']));
    const lines = reads.ledgerLines(q);
    if (q.format === 'csv') return sendCsv(res, 'ledger.csv', reads.ledgerCsv(lines));
    res.json({ items: lines });
  });
  r.get('/fin/payouts', ...finance, (req, res) => {
    const q = validate(schemas.payouts, query(req));
    const list = payouts.finPayouts(q);
    if (q.format === 'csv') return sendCsv(res, 'payouts.csv', reads.payoutsCsv(list.items));
    res.json(list);
  });
  r.post('/fin/payouts/:id/paid', ...finance, (req, res) => res.json(payouts.markPaid(idParam(req), validate(schemas.paid, req.body), req.user.id)));
  r.post('/fin/refunds', ...finance, (req, res) => res.status(201).json(refundCredit(validate(schemas.refund, req.body), req.user.id)));
  r.post('/fin/reversals', ...finance, (req, res) => {
    const b = validate(schemas.reversal, req.body);
    const id = reverse(b.txnId, { reason: b.reason, createdBy: req.user.id });
    res.status(201).json({ txnId: id, reversalOf: b.txnId });
  });
  // Derived from FIN-S07 (the refunds screen shows the subscriber's credit before refunding).
  r.get('/fin/subscribers/:id/credit', ...finance, (req, res) => res.json(reads.subscriberCredit(idParam(req))));
  r.get('/fin/rider-liability', auth(), guard('FINANCE', 'OPS'), (req, res) => res.json(reads.riderLiability(validate(schemas.month, query(req)))));

  return r;
}
