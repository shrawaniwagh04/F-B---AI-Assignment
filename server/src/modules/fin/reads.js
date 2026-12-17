// MOD-13 FIN reads and exports (FIN-T-15; FIN design Section 6, 8; Q-29 default: on-screen and CSV,
// no GST or invoices). Amounts stay in paise in JSON; CSV shows rupees with 2 decimals.

import { db } from '../../core/db.js';
import { istToUtc } from '../../core/clock.js';
import * as calendar from '../../core/calendar.js';
import { fail } from '../../core/errors.js';
import { creditBalance } from './ledger.js';

// ---------------------------------------------------------------------------
// CSV

export const rupees = (paise) => (paise / 100).toFixed(2);
const cell = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  // Quote when needed; a leading = + - @ is prefixed so spreadsheet apps do not run it as a formula.
  const safe = /^[=+\-@]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export function toCsv(header, rows) {
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------------------
// GET /me/money (FIN-S02): paid, Dabba credit, credit history, outcome per meal.

const OUTCOME = { MEAL_CHARGE: 'CHARGED', NON_BILLABLE_CREDIT: 'CREDITED', TRIAL_COST: 'TRIAL' };

export function myMoney(userId) {
  const c = db();
  const month = calendar.monthBounds(calendar.today());
  const paid = c
    .prepare(
      `SELECT p.id, p.amount_paise, p.status, p.created_at, sp.kind, sp.subscription_id
         FROM payment p JOIN subscription_purchase sp ON sp.id = p.purchase_id
         JOIN subscription s ON s.id = sp.subscription_id
        WHERE s.owner_id = ? AND p.status IN ('SUCCEEDED','REFUNDED','PARTIALLY_REFUNDED') ORDER BY p.id DESC`,
    )
    .all(userId);
  const fromIso = istToUtc(month.first).toISOString();
  const toIso = istToUtc(calendar.addDays(month.last, 1)).toISOString();
  const history = c
    .prepare(
      `SELECT t.id, t.type, t.source_type, t.source_id, t.created_at, l.amount_paise
         FROM ledger_line l JOIN ledger_txn t ON t.id = l.txn_id
        WHERE l.account = 'SUB_CREDIT' AND l.party_id = ? ORDER BY t.id DESC LIMIT 200`,
    )
    .all(userId)
    .map((r) => ({ txnId: r.id, type: r.type, sourceType: r.source_type, sourceId: r.source_id, at: r.created_at, amountPaise: -r.amount_paise }));
  const meals = c
    .prepare(
      `SELECT m.id, m.date, m.status, m.subscriber_id, m.meal_price_paise, m.settled_at,
              (SELECT t.type FROM ledger_txn t WHERE t.source_type = 'MEAL' AND t.source_id = m.id AND t.type IN ('MEAL_CHARGE','NON_BILLABLE_CREDIT','TRIAL_COST') LIMIT 1) AS settled_as
         FROM meal m LEFT JOIN subscription s ON s.id = m.subscription_id
        WHERE (s.owner_id = ? OR m.subscriber_id = ?) AND m.status != 'HELD' AND m.date >= ? AND m.date <= ?
        ORDER BY m.date DESC, m.id`,
    )
    .all(userId, userId, month.first, month.last)
    .map((m) => ({
      mealId: m.id,
      date: m.date,
      forUserId: m.subscriber_id,
      status: m.status,
      pricePaise: m.meal_price_paise,
      outcome: m.settled_as ? OUTCOME[m.settled_as] : 'NOT_SETTLED',
    }));
  return {
    month: calendar.monthOf(month.first),
    paidThisMonthPaise: paid.filter((p) => p.created_at >= fromIso && p.created_at < toIso).reduce((n, p) => n + p.amount_paise, 0),
    payments: paid.map((p) => ({ id: p.id, amountPaise: p.amount_paise, status: p.status, at: p.created_at, kind: p.kind, subscriptionId: p.subscription_id })),
    creditPaise: creditBalance(userId),
    creditHistory: history,
    meals,
  };
}

/** GET /fin/subscribers/:id/credit (FIN-S07): credit balance and past refunds. */
export function subscriberCredit(subscriberId) {
  const u = db().prepare(`SELECT id, name, phone FROM user WHERE id = ? AND role = 'SUBSCRIBER'`).get(subscriberId);
  if (!u) throw fail('NOT_FOUND', 'Subscriber not found');
  const refunds = db()
    .prepare('SELECT id, payment_id, amount_paise, status, requested_by, created_at FROM refund WHERE subscriber_id = ? ORDER BY id DESC')
    .all(subscriberId)
    .map((r) => ({ id: r.id, paymentId: r.payment_id, amountPaise: r.amount_paise, status: r.status, byUserId: r.requested_by || null, at: r.created_at }));
  return { subscriberId: u.id, name: u.name, phone: u.phone, creditPaise: creditBalance(subscriberId), refunds };
}

// ---------------------------------------------------------------------------
// GET /fin/ledger (FIN-S04): lines with their txn; from/to are IST dates.

export function ledgerLines({ from, to, type, account, party } = {}) {
  const where = [];
  const args = [];
  if (from) (where.push('t.created_at >= ?'), args.push(istToUtc(from).toISOString()));
  if (to) (where.push('t.created_at < ?'), args.push(istToUtc(calendar.addDays(to, 1)).toISOString()));
  if (type) (where.push('t.type = ?'), args.push(type));
  if (account) (where.push('l.account = ?'), args.push(account));
  if (party) (where.push('l.party_id = ?'), args.push(party));
  return db()
    .prepare(
      `SELECT t.id AS txn_id, t.type, t.source_type, t.source_id, t.reversal_of, t.note, t.created_at, t.created_by,
              l.id AS line_id, l.account, l.party_id, l.amount_paise,
              (SELECT r.id FROM ledger_txn r WHERE r.reversal_of = t.id) AS reversed_by
         FROM ledger_line l JOIN ledger_txn t ON t.id = l.txn_id
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY t.id, l.id LIMIT 5000`,
    )
    .all(...args)
    .map((r) => ({
      txnId: r.txn_id,
      type: r.type,
      sourceType: r.source_type,
      sourceId: r.source_id,
      reversalOf: r.reversal_of,
      reversedBy: r.reversed_by,
      note: r.note,
      createdAt: r.created_at,
      createdBy: r.created_by,
      lineId: r.line_id,
      account: r.account,
      partyId: r.party_id,
      amountPaise: r.amount_paise,
    }));
}

export function ledgerCsv(lines) {
  return toCsv(
    ['txn_id', 'created_at', 'type', 'source_type', 'source_id', 'reversal_of', 'account', 'party_id', 'amount_rupees', 'created_by', 'note'],
    lines.map((l) => [l.txnId, l.createdAt, l.type, l.sourceType, l.sourceId, l.reversalOf, l.account, l.partyId, rupees(l.amountPaise), l.createdBy, l.note]),
  );
}

export function payoutsCsv(items) {
  return toCsv(
    ['payout_id', 'cook_id', 'cook_name', 'period_start', 'period_end', 'earnings_rupees', 'deductions_rupees', 'carried_in_rupees', 'net_rupees', 'status', 'reference', 'paid_at', 'bank_account'],
    items.map((p) => [p.id, p.cookId, p.cookName, p.periodStart, p.periodEnd, rupees(p.earningsPaise), rupees(p.deductionsPaise), rupees(p.carriedInPaise), rupees(p.netPaise), p.status, p.paymentReference, p.paidAt, p.bank?.accountNumber]),
  );
}

// ---------------------------------------------------------------------------
// GET /fin/rider-liability (memo, Q-48): rows written by FIN-T-08 (slot 10).

export function riderLiability({ month } = {}) {
  const where = [];
  const args = [];
  if (month) {
    const b = calendar.monthBounds(`${month}-01`);
    where.push('created_at >= ? AND created_at < ?');
    args.push(istToUtc(b.first).toISOString(), istToUtc(calendar.addDays(b.last, 1)).toISOString());
  }
  return {
    items: db()
      .prepare(`SELECT * FROM rider_liability ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY id DESC`)
      .all(...args)
      .map((r) => ({ id: r.id, riderId: r.rider_id, incidentId: r.incident_id, amountPaise: r.amount_paise, createdAt: r.created_at, reversedAt: r.reversed_at })),
  };
}
