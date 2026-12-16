// MOD-13 FIN payouts (FIN-T-10, FIN-T-11; FIN design 5.4; FIN-WF-04, FIN-RL-02, FIN-EC-03, Q-17 default).
// Weekly (fin.payoutDay at fin.payoutTime, default Monday 10:00) for the previous Monday 00:00 –
// Sunday 23:59 IST, per cook:
//   carriedIn  = owed at the start of the week = −(COOK_PAYABLE balance before period start)
//   earnings   = credits to COOK_PAYABLE in the week (MEAL_CHARGE, TRIAL_COST, COOK_EARNING_UNBILLED)
//   deductions = FAULT_DEDUCTION debits in the week
//   adjustments = any other COOK_PAYABLE movement in the week except payouts (reversals)
//   net        = max(0, carriedIn + earnings − deductions + adjustments − PENDING payouts not yet paid)
// net 0 → SKIPPED_ZERO; a negative balance carries forward by itself (FIN-EC-03). Finance pays by bank
// transfer outside Dabba and records the reference → PAYOUT txn (COOK_PAYABLE +N · CASH −N).

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import * as settings from '../../core/settings.js';
import { post } from './ledger.js';

const EARNING_TYPES = ['MEAL_CHARGE', 'TRIAL_COST', 'COOK_EARNING_UNBILLED'];
const startOf = (date) => calendar.at(date, '00:00').toISOString();

/** The Monday–Sunday week before the run date. */
export function periodBefore(runDate) {
  const thisMonday = calendar.mondayOf(runDate);
  const start = calendar.addDays(thisMonday, -7);
  return { start, end: calendar.addDays(start, 6) };
}

function movements(cookId, start, end, conn) {
  return conn
    .prepare(
      `SELECT t.id AS txn_id, t.type, t.source_type, t.source_id, t.reversal_of, t.created_at, l.amount_paise
         FROM ledger_line l JOIN ledger_txn t ON t.id = l.txn_id
        WHERE l.account = 'COOK_PAYABLE' AND l.party_id = ? AND t.created_at >= ? AND t.created_at < ?
        ORDER BY t.id`,
    )
    .all(cookId, startOf(start), startOf(calendar.addDays(end, 1)));
}

function payableBefore(cookId, start, conn) {
  return conn
    .prepare(
      `SELECT COALESCE(SUM(l.amount_paise), 0) AS n FROM ledger_line l JOIN ledger_txn t ON t.id = l.txn_id
        WHERE l.account = 'COOK_PAYABLE' AND l.party_id = ? AND t.created_at < ?`,
    )
    .get(cookId, startOf(start)).n;
}

/** Figures for one cook and week (also the cook's breakdown). */
export function figures(cookId, start, end, conn = db()) {
  const rows = movements(cookId, start, end, conn);
  const earnings = -rows.filter((r) => EARNING_TYPES.includes(r.type)).reduce((n, r) => n + r.amount_paise, 0);
  const deductions = rows.filter((r) => r.type === 'FAULT_DEDUCTION').reduce((n, r) => n + r.amount_paise, 0);
  const adjustments = -rows.filter((r) => !EARNING_TYPES.includes(r.type) && !['FAULT_DEDUCTION', 'PAYOUT'].includes(r.type)).reduce((n, r) => n + r.amount_paise, 0);
  const carriedIn = -payableBefore(cookId, start, conn);
  return { rows, earnings, deductions, adjustments, carriedIn };
}

function pendingNet(cookId, conn) {
  return conn.prepare(`SELECT COALESCE(SUM(net_paise), 0) AS n FROM payout WHERE cook_id = ? AND status = 'PENDING'`).get(cookId).n;
}

/** Job weeklyPayout: one payout row per cook for the week before `runDate`. Running again adds nothing. */
export function weeklyPayout(runDate = calendar.today()) {
  const { start, end } = periodBefore(runDate);
  return tx.immediate((c) => {
    const cooks = c.prepare('SELECT user_id FROM cook_profile ORDER BY user_id').all().map((r) => r.user_id);
    const made = [];
    for (const cookId of cooks) {
      if (c.prepare('SELECT 1 FROM payout WHERE cook_id = ? AND period_start = ?').get(cookId, start)) continue;
      const f = figures(cookId, start, end, c);
      if (!f.rows.length && f.carriedIn === 0) continue;
      const net = Math.max(0, f.carriedIn + f.earnings - f.deductions + f.adjustments - pendingNet(cookId, c));
      const status = net === 0 ? 'SKIPPED_ZERO' : 'PENDING';
      const { lastInsertRowid } = c
        .prepare(
          `INSERT INTO payout (cook_id, period_start, period_end, earnings_paise, deductions_paise, carried_in_paise, net_paise, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(cookId, start, end, f.earnings, f.deductions, f.carriedIn + f.adjustments, net, status);
      const id = Number(lastInsertRowid);
      publish('payout.created', { payoutId: id, cookId, netPaise: net, status }, c);
      made.push(id);
    }
    return { periodStart: start, periodEnd: end, payouts: made };
  });
}

/** POST /fin/payouts/:id/paid (FINANCE only, FIN-SEC-05): PAYOUT txn with created_by, status PAID. */
export function markPaid(payoutId, { reference }, byUserId) {
  return tx.immediate((c) => {
    const p = c.prepare('SELECT * FROM payout WHERE id = ?').get(payoutId);
    if (!p) throw fail('NOT_FOUND', 'Payout not found');
    if (p.status !== 'PENDING') throw fail('INVALID_STATE', `This payout is ${p.status}`, { status: p.status });
    post(
      {
        type: 'PAYOUT',
        sourceType: 'PAYOUT',
        sourceId: p.id,
        idempotencyKey: `PAYOUT:payout:${p.id}`,
        createdBy: byUserId,
        note: reference,
        lines: [
          { account: 'COOK_PAYABLE', partyId: p.cook_id, amountPaise: p.net_paise },
          { account: 'CASH', amountPaise: -p.net_paise },
        ],
      },
      c,
    );
    c.prepare(`UPDATE payout SET status = 'PAID', payment_reference = ?, paid_at = ?, paid_by = ? WHERE id = ?`).run(reference, nowIso(), byUserId, p.id);
    return payoutDto(c.prepare('SELECT * FROM payout WHERE id = ?').get(p.id), c);
  });
}

// ---------------------------------------------------------------------------
// Views

const mask = (n) => (n ? `•••• ${String(n).slice(-4)}` : null);

export function bankView(cookId, { full = false } = {}, conn = db()) {
  const b = conn.prepare('SELECT * FROM cook_bank WHERE cook_id = ?').get(cookId);
  if (!b) return null;
  return { accountName: b.account_name, accountNumber: full ? b.account_number : mask(b.account_number), ifsc: b.ifsc, updatedAt: b.updated_at };
}

export function payoutDto(p, conn = db()) {
  const cook = conn.prepare('SELECT display_name FROM cook_profile WHERE user_id = ?').get(p.cook_id);
  return {
    id: p.id,
    cookId: p.cook_id,
    cookName: cook?.display_name ?? null,
    periodStart: p.period_start,
    periodEnd: p.period_end,
    earningsPaise: p.earnings_paise,
    deductionsPaise: p.deductions_paise,
    carriedInPaise: p.carried_in_paise,
    netPaise: p.net_paise,
    status: p.status,
    paymentReference: p.payment_reference,
    paidAt: p.paid_at,
    bank: bankView(p.cook_id, {}, conn),
  };
}

/** Breakdown for the cook (FIN-AC-05, FR-24): meals by type, commission paid by customers (for information). */
export function breakdown(p, conn = db()) {
  const f = figures(p.cook_id, p.period_start, p.period_end, conn);
  const meals = {};
  for (const r of f.rows.filter((x) => EARNING_TYPES.includes(x.type))) {
    meals[r.type] = meals[r.type] ?? { count: 0, amountPaise: 0 };
    meals[r.type].count++;
    meals[r.type].amountPaise -= r.amount_paise;
  }
  const chargeIds = f.rows.filter((r) => r.type === 'MEAL_CHARGE').map((r) => r.txn_id);
  const commission = chargeIds.length
    ? -conn.prepare(`SELECT COALESCE(SUM(amount_paise), 0) AS n FROM ledger_line WHERE account = 'REV_COMMISSION' AND txn_id IN (${chargeIds.map(() => '?').join(',')})`).get(...chargeIds).n
    : 0;
  return {
    ...payoutDto(p, conn),
    meals,
    mealCount: Object.values(meals).reduce((n, m) => n + m.count, 0),
    commissionPaidByCustomersPaise: commission,
    deductions: f.rows.filter((r) => r.type === 'FAULT_DEDUCTION').map((r) => ({ txnId: r.txn_id, incidentId: r.source_id, amountPaise: r.amount_paise, at: r.created_at })),
  };
}

export function cookPayouts(cookId) {
  return { items: db().prepare('SELECT * FROM payout WHERE cook_id = ? ORDER BY period_start DESC').all(cookId).map((p) => payoutDto(p)) };
}

/** A cook sees only their own payouts (SEC-B02): others → 404. */
export function cookPayout(cookId, id) {
  const p = db().prepare('SELECT * FROM payout WHERE id = ?').get(id);
  if (!p || p.cook_id !== cookId) throw fail('NOT_FOUND', 'Payout not found');
  return breakdown(p);
}

export function finPayouts({ week, status } = {}) {
  const where = [];
  const args = [];
  if (week) (where.push('period_start = ?'), args.push(calendar.mondayOf(week)));
  if (status) (where.push('status = ?'), args.push(status));
  return {
    items: db()
      .prepare(`SELECT * FROM payout ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY period_start DESC, cook_id`)
      .all(...args)
      .map((p) => payoutDto(p)),
  };
}

/** PUT /cook/bank: stored as given (no verification, Q-56); answered masked (FIN-SEC-04). */
export function setBank(cookId, { accountName, accountNumber, ifsc }) {
  tx.immediate((c) =>
    c
      .prepare(
        `INSERT INTO cook_bank (cook_id, account_name, account_number, ifsc, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (cook_id) DO UPDATE SET account_name = excluded.account_name, account_number = excluded.account_number,
           ifsc = excluded.ifsc, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      )
      .run(cookId, accountName, accountNumber, ifsc, nowIso(), cookId),
  );
  return bankView(cookId);
}

export const payoutJob = {
  name: 'fin.weeklyPayout',
  schedule: { weekly: () => ({ day: settings.get('fin.payoutDay'), time: settings.get('fin.payoutTime') }) },
  run: (ctx) => weeklyPayout(ctx.date),
};
