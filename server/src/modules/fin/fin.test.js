// MOD-13 FIN tests, from modules/MOD-13-payments-payouts-reconciliation/test-cases.md (FIN-TC-01 – TC-39).
// cook1 ₹100 (P 10000, K 1000, M 11000), cookB ₹120. Subscriptions are bought on Sunday 2027-01-03 and
// start Monday 4 Jan. Meal statuses are set as fixtures; settlement, payouts, refunds and reversals run
// through the real code. Cases that need MOD-10 incidents (slot 10) or reconciliation (slot 13) are todo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest, startHttp, factories, login } from '../../../test/harness.js';
import { db, tx } from '../../core/db.js';
import { mockGateway } from '../../core/payments/index.js';
import { priceSplit } from '../cook/service.js';
import * as cookRepo from '../cook/repo.js';
import { moveToCook } from '../ord/capacity.js';
import { expireHolds } from '../sub/purchase.js';
import { creditBalance, balance, post } from './ledger.js';
import { settleDay, settleMeal } from './settle.js';
import { weeklyPayout } from './payouts.js';
import { postReferralReward } from './rewards.js';

const SUN = '2027-01-03 12:00';
const [MON, TUE, WED, THU, FRI] = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'];
const t = setupTest({ now: SUN });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;
const at = (date, time) => t.clock.set(`${date} ${time}`);

const K = { lat: 18.5204, lng: 73.8567 };
const cook1 = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 50 });
const cookB = factories.build('cook', { ...K, priceRupees: 120, mealsPerDay: 50 });
const fin1 = factories.build('user', { role: 'FINANCE' });
const ops1 = factories.build('user', { role: 'OPS' });
const tokenOf = async (u) => (await login(http, u)).token;

async function subscriber() {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  const a = factories.build('address', { userId: u.id, ...K });
  return { ...u, addressId: a.id, token: await tokenOf(u) };
}
const subscribe = (u, body = {}) =>
  http.post(api('/subscriptions'), { token: u.token, body: { cookId: cook1.id, startDate: MON, addressId: u.addressId, dietMismatchAck: true, ...body } });
async function callback(checkout, result = 'SUCCESS', extra = {}) {
  const cb = mockGateway.callback({ orderId: checkout.orderId, result, amountPaise: checkout.amountPaise, ...extra });
  return http.post(api('/payments/webhook/MOCK'), { body: cb.rawBody.toString('utf8'), headers: cb.headers });
}
/** A subscriber who subscribed to cook1 and paid through the gateway. */
async function paidSubscriber() {
  const u = await subscriber();
  const r = await subscribe(u);
  assert.equal(r.status, 201);
  assert.equal((await callback(r.body.checkout)).status, 200);
  return { ...u, subscriptionId: r.body.subscription.id, purchaseId: r.body.purchase.id, purchase: r.body.purchase };
}

const txnsOf = (sourceType, sourceId) => db().prepare('SELECT * FROM ledger_txn WHERE source_type = ? AND source_id = ? ORDER BY id').all(sourceType, sourceId);
const linesOf = (txnId) => db().prepare('SELECT account, party_id, amount_paise FROM ledger_line WHERE txn_id = ? ORDER BY id').all(txnId);
const line = (txnId, account) => linesOf(txnId).find((l) => l.account === account)?.amount_paise ?? 0;
const sum = (txnId) => linesOf(txnId).reduce((n, l) => n + l.amount_paise, 0);
/** Fixture: set a meal's status directly (the delivery and change flows are tested in their modules). */
const setStatus = (mealId, status) => db().prepare('UPDATE meal SET status = ? WHERE id = ?').run(status, mealId);
const meal = (o) => factories.build('meal', { cookId: cook1.id, date: MON, ...o });
const mealsOfSub = (subscriptionId) => db().prepare('SELECT * FROM meal WHERE subscription_id = ? ORDER BY date').all(subscriptionId);

/** Settle-ready week for a cook: one DELIVERED meal per day, each settled at 18:00 of its day. */
function deliverAndSettle(cookId, dates) {
  for (const d of dates) {
    const m = factories.build('meal', { cookId, date: d, status: 'DELIVERED' });
    at(d, '18:00');
    settleMeal(m.id);
  }
}
function deduct(cookId, amount, incidentId) {
  return post({
    type: 'FAULT_DEDUCTION',
    sourceType: 'INCIDENT',
    sourceId: incidentId,
    idempotencyKey: `FAULT_DEDUCTION:incident:${incidentId}`,
    lines: [
      { account: 'COOK_PAYABLE', partyId: cookId, amountPaise: amount },
      { account: 'REC_FAULT', amountPaise: -amount },
    ],
  });
}

/** Fresh tokens at the time of use: sessions expire after 12 h and the clock jumps between cases. */
const tok = {
  get fin1() { return tokenOf(fin1); },
  get ops1() { return tokenOf(ops1); },
  get cook1() { return tokenOf(cook1); },
  get cookB() { return tokenOf(cookB); },
};

// ---------------------------------------------------------------------------
// 3.1 Acceptance criteria

test('FIN-TC-01 Successful payment: advance and activation', async () => {
  at(SUN.slice(0, 10), '12:00');
  const u = await subscriber();
  const r = await subscribe(u);
  assert.equal(r.body.subscription.status, 'PENDING_PAYMENT');
  assert.equal((await callback(r.body.checkout)).status, 200);
  const adv = db().prepare(`SELECT * FROM ledger_txn WHERE type = 'ADVANCE' AND idempotency_key = ?`).all(`ADVANCE:purchase:${r.body.purchase.id}`);
  assert.equal(adv.length, 1);
  assert.equal(line(adv[0].id, 'SUB_ADVANCE'), -r.body.purchase.grossPaise);
  assert.equal(line(adv[0].id, 'CASH'), r.body.purchase.duePaise);
  assert.equal(r.body.purchase.grossPaise, 20 * 11000); // 20 working days in Jan from the 4th
  assert.equal(db().prepare('SELECT status FROM subscription WHERE id = ?').get(r.body.subscription.id).status, 'ACTIVE');
});

test('FIN-TC-02 Failed payment: neither', async () => {
  at(SUN.slice(0, 10), '12:00');
  const u = await subscriber();
  const r = await subscribe(u);
  assert.equal((await callback(r.body.checkout, 'FAILURE')).status, 200);
  assert.equal(db().prepare(`SELECT COUNT(*) AS n FROM ledger_txn WHERE idempotency_key = ?`).get(`ADVANCE:purchase:${r.body.purchase.id}`).n, 0);
  assert.notEqual(db().prepare('SELECT status FROM subscription WHERE id = ?').get(r.body.subscription.id).status, 'ACTIVE');
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM meal WHERE purchase_id = ?').get(r.body.purchase.id).n, 0); // capacity released
  // The PAYMENT_FAILED ops alert is raised from this event once MOD-12 OPS exists (slot 13).
  assert.ok(db().prepare(`SELECT 1 FROM domain_event WHERE type = 'subscription.paymentFailed' AND payload_json LIKE ?`).get(`%"purchaseId":${r.body.purchase.id}%`));
});

test('FIN-TC-03 Delivered meal split', () => {
  const m = meal({ status: 'DELIVERED' });
  at(MON, '18:00');
  settleDay(MON);
  const [txn] = txnsOf('MEAL', m.id);
  assert.equal(txn.type, 'MEAL_CHARGE');
  assert.equal(line(txn.id, 'SUB_ADVANCE'), 11000);
  assert.equal(line(txn.id, 'COOK_PAYABLE'), -10000);
  assert.equal(line(txn.id, 'REV_COMMISSION'), -1000);
  assert.equal(line(txn.id, 'BACKUP_DIFF'), 0);
  assert.equal(sum(txn.id), 0);
  assert.ok(db().prepare('SELECT settled_at FROM meal WHERE id = ?').get(m.id).settled_at);
});

let tc04User;
test('FIN-TC-04 Non-billable meals credited, not charged', () => {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  tc04User = u;
  const statuses = { [MON]: 'SKIPPED', [TUE]: 'PAUSED', [WED]: 'FAILED', [THU]: 'UNFULFILLED' };
  const meals = Object.entries(statuses).map(([date, status]) => meal({ date, status, subscriberId: u.id }));
  at(THU, '18:00');
  settleDay(THU);
  for (const m of meals) {
    const txns = txnsOf('MEAL', m.id);
    assert.equal(txns.length, 1);
    assert.equal(txns[0].type, 'NON_BILLABLE_CREDIT');
    assert.equal(line(txns[0].id, 'SUB_CREDIT'), -11000);
  }
  assert.equal(creditBalance(u.id), 44000);
});

test('FIN-TC-05 Late-cancelled meal charged, cook paid in full', () => {
  const m = meal({ status: 'CANCELLED_LATE' });
  at(MON, '18:00');
  settleDay(MON);
  const [txn] = txnsOf('MEAL', m.id);
  assert.equal(txn.type, 'MEAL_CHARGE');
  assert.equal(line(txn.id, 'SUB_ADVANCE'), 11000);
  assert.equal(line(txn.id, 'COOK_PAYABLE'), -10000);
});

const cookW = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 20 });
let tc06Payout;
test('FIN-TC-06 Weekly payout = earnings − deductions', async () => {
  deliverAndSettle(cookW.id, ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15']);
  at('2027-01-15', '19:00');
  deduct(cookW.id, 10000, 9001); // cook-fault incident closed after its dispute window (MOD-10, slot 10)
  at('2027-01-18', '10:00');
  weeklyPayout('2027-01-18');
  const p = db().prepare('SELECT * FROM payout WHERE cook_id = ? AND period_start = ?').get(cookW.id, '2027-01-11');
  assert.equal(p.net_paise, 40000);
  tc06Payout = p;
  const r = await http.get(api(`/cook/payouts/${p.id}`), { token: await tokenOf(cookW) });
  assert.equal(r.status, 200);
  assert.equal(r.body.netPaise, 40000);
  assert.equal(r.body.mealCount, 5);
  assert.equal(r.body.earningsPaise, 50000);
  assert.equal(r.body.commissionPaidByCustomersPaise, 5000);
  assert.equal(r.body.deductionsPaise, 10000);
  assert.deepEqual(r.body.deductions.map((d) => [d.incidentId, d.amountPaise]), [[9001, 10000]]);
});

test('FIN-TC-07 Month reconciliation balances', { todo: 'FIN-T-14 reconciliation is built in slot 13' }, () => {});

test('FIN-TC-08 Ledger cannot be edited', () => {
  const l = db().prepare('SELECT id FROM ledger_line LIMIT 1').get();
  const txn = db().prepare('SELECT id FROM ledger_txn LIMIT 1').get();
  assert.throws(() => db().prepare('UPDATE ledger_line SET amount_paise = 1 WHERE id = ?').run(l.id));
  assert.throws(() => db().prepare('DELETE FROM ledger_line WHERE id = ?').run(l.id));
  assert.throws(() => db().prepare('UPDATE ledger_txn SET type = ? WHERE id = ?').run('X', txn.id));
  assert.throws(() => db().prepare('DELETE FROM ledger_txn WHERE id = ?').run(txn.id));
});

let tc09Reversal;
test('FIN-TC-09 Correction by reversal', async () => {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  const T = postReferralReward(7001, u.id, 10000);
  const before = linesOf(T);
  const r = await http.post(api('/fin/reversals'), { token: await tok.fin1, body: { txnId: T, reason: 'Posted to the wrong person' } });
  assert.equal(r.status, 201);
  tc09Reversal = r.body.txnId;
  const rev = db().prepare('SELECT * FROM ledger_txn WHERE id = ?').get(r.body.txnId);
  assert.equal(rev.reversal_of, T);
  assert.equal(rev.type, 'REVERSAL');
  assert.deepEqual(linesOf(rev.id).map((l) => [l.account, l.amount_paise]), before.map((l) => [l.account, -l.amount_paise]));
  assert.deepEqual(linesOf(T), before); // T unchanged
  assert.equal(creditBalance(u.id), 0);
  for (const l of before) {
    const net = db().prepare('SELECT SUM(amount_paise) AS n FROM ledger_line WHERE txn_id IN (?, ?) AND account = ?').get(T, rev.id, l.account).n;
    assert.equal(net, 0); // balances net to zero
  }
  // A transaction is reversed once.
  const again = await http.post(api('/fin/reversals'), { token: await tok.fin1, body: { txnId: T, reason: 'again' } });
  assert.equal(again.body.txnId, r.body.txnId);
});

// ---------------------------------------------------------------------------
// 3.2 Rules, decisions and edge cases

test('FIN-TC-10 Backup cook paid own price; Dabba absorbs difference', () => {
  at(SUN.slice(0, 10), '12:00');
  const m = meal({ date: TUE });
  tx.immediate((c) => moveToCook(c, m.id, cookB.id, { method: 'OPS', source: 'OPS' }));
  setStatus(m.id, 'DELIVERED');
  at(TUE, '18:00');
  settleDay(TUE);
  const [txn] = txnsOf('MEAL', m.id);
  assert.equal(line(txn.id, 'SUB_ADVANCE'), 11000);
  assert.deepEqual({ ...linesOf(txn.id).find((l) => l.account === 'COOK_PAYABLE') }, { account: 'COOK_PAYABLE', party_id: cookB.id, amount_paise: -12000 });
  assert.equal(line(txn.id, 'BACKUP_DIFF'), 2000);
  assert.equal(sum(txn.id), 0);
});

test('FIN-TC-11 Compensation = full meal price', { todo: 'FIN-T-08 incident money comes with MOD-10 CMP in slot 10' }, () => {});
test('FIN-TC-12 Failed meal not refunded twice', { todo: 'FIN-T-08 incident money comes with MOD-10 CMP in slot 10' }, () => {});

test('FIN-TC-13 Payment result from gateway, not app', async () => {
  at(SUN.slice(0, 10), '12:00');
  const u = await subscriber();
  const r = await subscribe(u);
  // The app never reports back; only the gateway's webhook arrives.
  assert.equal((await callback(r.body.checkout)).status, 200);
  const s = await http.get(api(`/subscriptions/${r.body.subscription.id}`), { token: u.token });
  assert.equal(s.body.status, 'ACTIVE');
});

test('FIN-TC-14 Unsigned webhook rejected', async () => {
  at(SUN.slice(0, 10), '12:00');
  const u = await subscriber();
  const r = await subscribe(u);
  const cb = mockGateway.callback({ orderId: r.body.checkout.orderId, result: 'SUCCESS', amountPaise: r.body.checkout.amountPaise });
  const bad = await http.post(api('/payments/webhook/MOCK'), { body: cb.rawBody.toString('utf8'), headers: { ...cb.headers, 'x-mock-signature': 'f'.repeat(64) } });
  assert.equal(bad.status, 400);
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM ledger_txn WHERE idempotency_key = ?').get(`ADVANCE:purchase:${r.body.purchase.id}`).n, 0);
});

test('FIN-TC-15 Same webhook twice', async () => {
  at(SUN.slice(0, 10), '12:00');
  const u = await subscriber();
  const r = await subscribe(u);
  const extra = { eventId: 'evt_same_twice', paymentId: 'pay_same_twice' };
  assert.equal((await callback(r.body.checkout, 'SUCCESS', extra)).status, 200);
  assert.equal((await callback(r.body.checkout, 'SUCCESS', extra)).status, 200);
  assert.equal(db().prepare(`SELECT COUNT(*) AS n FROM ledger_txn WHERE type = 'ADVANCE' AND idempotency_key = ?`).get(`ADVANCE:purchase:${r.body.purchase.id}`).n, 1);
});

test('FIN-TC-16 Late webhook after hold expired and cook full', async () => {
  at(SUN.slice(0, 10), '12:00');
  const small = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 1 });
  const a = await subscriber();
  const ra = await subscribe(a, { cookId: small.id });
  at(SUN.slice(0, 10), '12:16'); // the 15-minute hold has expired
  expireHolds();
  const b = await subscriber();
  const rb = await subscribe(b, { cookId: small.id });
  assert.equal((await callback(rb.body.checkout)).status, 200); // b takes the only place
  assert.equal((await callback(ra.body.checkout)).status, 200); // a's payment arrives late
  const pay = db().prepare('SELECT * FROM payment WHERE purchase_id = ?').get(ra.body.purchase.id);
  assert.equal(pay.status, 'REFUNDED');
  const refunds = db().prepare('SELECT * FROM refund WHERE payment_id = ?').all(pay.id);
  assert.equal(refunds.length, 1);
  assert.equal(refunds[0].amount_paise, pay.amount_paise);
  assert.notEqual(db().prepare('SELECT status FROM subscription WHERE id = ?').get(ra.body.subscription.id).status, 'ACTIVE');
});

test('FIN-TC-17 Rounding half-up, nothing lost', () => {
  for (const [P, K] of [[8335, 834], [8550, 855]]) {
    const s = priceSplit(P);
    assert.equal(s.commissionPaise, K);
    assert.equal(s.cookPricePaise + s.commissionPaise, s.mealPricePaise);
  }
});

test('FIN-TC-18 Negative week pays 0 and carries forward', () => {
  at(SUN.slice(0, 10), '12:00');
  const c = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 20 });
  deliverAndSettle(c.id, ['2027-01-11']);
  at('2027-01-14', '12:00');
  deduct(c.id, 25000, 9002);
  at('2027-01-18', '10:00');
  weeklyPayout('2027-01-18');
  const w1 = db().prepare('SELECT * FROM payout WHERE cook_id = ? AND period_start = ?').get(c.id, '2027-01-11');
  assert.equal(w1.net_paise, 0);
  assert.equal(w1.status, 'SKIPPED_ZERO');
  assert.equal(balance('COOK_PAYABLE', c.id), 15000); // the cook owes 15000: carried forward
  deliverAndSettle(c.id, ['2027-01-18', '2027-01-19', '2027-01-20']);
  at('2027-01-25', '10:00');
  weeklyPayout('2027-01-25');
  const w2 = db().prepare('SELECT * FROM payout WHERE cook_id = ? AND period_start = ?').get(c.id, '2027-01-18');
  assert.equal(w2.carried_in_paise, -15000);
  assert.equal(w2.earnings_paise, 30000);
  assert.equal(w2.net_paise, 15000);
});

test('FIN-TC-19 Deduction waits for the dispute window', () => {
  // The window itself is MOD-10's; FIN counts a deduction in the week it is posted (at closure).
  at(SUN.slice(0, 10), '12:00');
  const c = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 20 });
  deliverAndSettle(c.id, ['2027-01-11', '2027-01-12']);
  at('2027-01-18', '10:00');
  weeklyPayout('2027-01-18');
  at('2027-01-18', '20:00'); // decided Sun 17th 20:00, window closes after Monday's run
  deduct(c.id, 5000, 9003);
  const w1 = db().prepare('SELECT * FROM payout WHERE cook_id = ? AND period_start = ?').get(c.id, '2027-01-11');
  assert.equal(w1.deductions_paise, 0);
  assert.equal(w1.net_paise, 20000);
  at('2027-01-25', '10:00');
  weeklyPayout('2027-01-25');
  const w2 = db().prepare('SELECT * FROM payout WHERE cook_id = ? AND period_start = ?').get(c.id, '2027-01-18');
  assert.equal(w2.deductions_paise, 5000);
  assert.equal(w2.net_paise, 0); // 20000 of week 1 still PENDING is not paid twice; the deduction is owed
});

test('FIN-TC-20 Settled this month, paid next month', { todo: 'R-3 reconciliation (FIN-T-14) is built in slot 13' }, () => {});

test('FIN-TC-21 Credit used first on next purchase', async () => {
  at(SUN.slice(0, 10), '12:00');
  const u = await paidSubscriber();
  const meals = mealsOfSub(u.subscriptionId).slice(0, 4);
  for (const m of meals) {
    setStatus(m.id, 'SKIPPED');
    settleMeal(m.id);
  }
  assert.equal(creditBalance(u.id), 44000);
  at('2027-01-25', '10:00');
  const r = await http.post(api(`/subscriptions/${u.subscriptionId}/renew`), { token: await tokenOf(u), body: {} });
  assert.equal(r.status, 201);
  assert.equal(r.body.purchase.creditAppliedPaise, 44000);
  assert.equal(r.body.purchase.duePaise, r.body.purchase.grossPaise - 44000);
  assert.equal(r.body.checkout.amountPaise, r.body.purchase.duePaise);
  assert.equal((await callback(r.body.checkout)).status, 200);
  assert.equal(creditBalance(u.id), 0);
});

/** A paid subscriber whose first four January lunches were skipped: credit 44000. */
async function withCredit() {
  at(SUN.slice(0, 10), '12:00');
  const u = await paidSubscriber();
  for (const m of mealsOfSub(u.subscriptionId).slice(0, 4)) {
    setStatus(m.id, 'SKIPPED');
    settleMeal(m.id);
  }
  return u;
}

let tc22Refund;
test('FIN-TC-22 Finance refunds credit to payment method', async () => {
  const u = await withCredit();
  const r = await http.post(api('/fin/refunds'), { token: await tok.fin1, body: { subscriberId: u.id, amountPaise: 44000 } });
  assert.equal(r.status, 201);
  assert.equal(r.body.amountPaise, 44000);
  assert.equal(r.body.parts.length, 1); // one gateway refund
  assert.equal(creditBalance(u.id), 0);
  const [txn] = txnsOf('REFUND', r.body.parts[0].id);
  assert.equal(txn.type, 'REFUND');
  assert.equal(line(txn.id, 'CASH'), -44000);
  tc22Refund = txn;
  assert.equal(db().prepare('SELECT status FROM payment WHERE purchase_id = ?').get(u.purchaseId).status, 'PARTIALLY_REFUNDED');
  const view = await http.get(api(`/fin/subscribers/${u.id}/credit`), { token: await tok.fin1 }); // FIN-S07
  assert.equal(view.body.creditPaise, 0);
  assert.equal(view.body.refunds.length, 1);
});

test('FIN-TC-23 Refund more than credit refused', async () => {
  const u = await withCredit();
  const r = await http.post(api('/fin/refunds'), { token: await tok.fin1, body: { subscriberId: u.id, amountPaise: 50000 } });
  assert.equal(r.status, 422);
  assert.equal(creditBalance(u.id), 44000);
});

test('FIN-TC-24 Referral reward posted', () => {
  // MOD-04 PRM calls this when a referral qualifies (slot 11); FIN's part is the posting.
  const ref1 = factories.build('user', { role: 'SUBSCRIBER' });
  const id = postReferralReward(7002, ref1.id, 10000);
  const txn = db().prepare('SELECT * FROM ledger_txn WHERE id = ?').get(id);
  assert.equal(txn.type, 'REFERRAL_REWARD');
  assert.equal(txn.source_type, 'REFERRAL');
  assert.equal(txn.source_id, 7002);
  assert.equal(creditBalance(ref1.id), 10000);
  assert.equal(postReferralReward(7002, ref1.id, 10000), id); // once per referral and person
});

test('FIN-TC-25 Trial meal cost borne by Dabba', () => {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  const a = factories.build('address', { userId: u.id });
  const trialId = Number(
    db()
      .prepare(`INSERT INTO trial (user_id, cook_id, address_id, start_date, end_date, status, granted_at) VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?)`)
      .run(u.id, cook1.id, a.id, WED, WED, '2027-01-03T06:30:00.000Z').lastInsertRowid,
  );
  const m = meal({ date: WED, subscriberId: u.id, addressId: a.id, trialId, status: 'DELIVERED' });
  at(WED, '18:00');
  settleDay(WED);
  const [txn] = txnsOf('MEAL', m.id);
  assert.equal(txn.type, 'TRIAL_COST');
  assert.equal(line(txn.id, 'COOK_PAYABLE'), -10000);
  assert.equal(line(txn.id, 'EXP_TRIAL'), 10000);
  assert.equal(line(txn.id, 'SUB_ADVANCE'), 0); // subscriber charged 0
});

test('FIN-TC-26 Price change does not re-price paid meals', () => {
  at(SUN.slice(0, 10), '12:00');
  const c = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 20 });
  const m = factories.build('meal', { cookId: c.id, date: FRI });
  tx.immediate((conn) => cookRepo.insertPrice({ cookId: c.id, pricePaise: 12000, at: '2027-01-05T00:00:00.000Z', by: c.id }, conn));
  setStatus(m.id, 'DELIVERED');
  at(FRI, '18:00');
  settleDay(FRI);
  const [txn] = txnsOf('MEAL', m.id);
  assert.equal(line(txn.id, 'SUB_ADVANCE'), 11000);
  assert.equal(line(txn.id, 'COOK_PAYABLE'), -10000);
});

test('FIN-TC-27 Every entry links to its source', { todo: 'R-5 orphan check (FIN-T-14) is built in slot 13' }, () => {});

test('FIN-TC-28 Unsettled meals listed', () => {
  const m = meal({ date: THU, status: 'OUT_FOR_DELIVERY' });
  at(THU, '18:00');
  settleDay(THU);
  assert.equal(txnsOf('MEAL', m.id).length, 0);
  assert.equal(db().prepare('SELECT settled_at FROM meal WHERE id = ?').get(m.id).settled_at, null);
  // The R-8 list itself comes with reconciliation (slot 13).
});

test('FIN-TC-29 Settlement runs once per meal', () => {
  const m = meal({ date: FRI, status: 'DELIVERED' });
  at(FRI, '18:00');
  settleDay(FRI);
  settleDay(FRI);
  assert.equal(settleMeal(m.id), null);
  assert.equal(txnsOf('MEAL', m.id).length, 1);
});

test('FIN-TC-30 Payout marked paid with reference', async () => {
  const owedBefore = (0 - balance('COOK_PAYABLE', cookW.id));
  at('2027-01-18', '15:00');
  const r = await http.post(api(`/fin/payouts/${tc06Payout.id}/paid`), { token: await tok.fin1, body: { reference: 'UTR123' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'PAID');
  assert.equal(r.body.paymentReference, 'UTR123');
  assert.equal((0 - balance('COOK_PAYABLE', cookW.id)), owedBefore - 40000);
  const again = await http.post(api(`/fin/payouts/${tc06Payout.id}/paid`), { token: await tok.fin1, body: { reference: 'UTR123' } });
  assert.equal(again.status, 409);
});

test('FIN-TC-31 CSV exports', async () => {
  const json = await http.get(api('/fin/ledger?type=MEAL_CHARGE'), { token: await tok.fin1 });
  const csv = await http.get(api('/fin/ledger?type=MEAL_CHARGE&format=csv'), { token: await tok.fin1 });
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('content-type'), /^text\/csv/);
  const rows = csv.body.toString('utf8').trim().split('\r\n');
  assert.equal(rows.length, json.body.items.length + 1);
  assert.ok(rows.slice(1).every((r) => /,-?\d+\.\d{2},/.test(r)));
  assert.ok(rows.some((r) => r.includes(',-100.00,'))); // cook earning ₹100.00
  const pcsv = await http.get(api('/fin/payouts?format=csv'), { token: await tok.fin1 });
  const pjson = await http.get(api('/fin/payouts'), { token: await tok.fin1 });
  assert.match(pcsv.headers.get('content-type'), /^text\/csv/);
  assert.equal(pcsv.body.toString('utf8').trim().split('\r\n').length, pjson.body.items.length + 1);
  // Reconciliation CSV comes with FIN-T-14 (slot 13).
});

test('FIN-TC-32 Subscriber money view', async () => {
  at(THU, '19:00');
  const r = await http.get(api('/me/money'), { token: await tokenOf(tc04User) });
  assert.equal(r.status, 200);
  assert.equal(r.body.creditPaise, 44000);
  assert.equal(r.body.creditHistory.length, 4);
  assert.ok(r.body.creditHistory.every((h) => h.type === 'NON_BILLABLE_CREDIT' && h.amountPaise === 11000));
  assert.deepEqual(r.body.meals.map((m) => m.outcome), ['CREDITED', 'CREDITED', 'CREDITED', 'CREDITED']);
  assert.equal(typeof r.body.paidThisMonthPaise, 'number');
});

// ---------------------------------------------------------------------------
// 3.3 Security

test('FIN-TC-33 No card or UPI details stored', () => {
  const cols = db()
    .prepare(`SELECT m.name AS tbl, p.name AS col FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table'`)
    .all();
  assert.deepEqual(cols.filter((c) => /card|cvv|upi|vpa|expiry|pan\b/i.test(c.col)), []);
  const pay = db().prepare('SELECT * FROM payment WHERE gateway_payment_id IS NOT NULL LIMIT 1').get();
  assert.deepEqual(Object.keys(pay).sort(), ['amount_paise', 'created_at', 'gateway', 'gateway_order_id', 'gateway_payment_id', 'id', 'idempotency_key', 'purchase_id', 'status', 'updated_at']);
});

test('FIN-TC-34 Amounts from the app ignored', async () => {
  at(SUN.slice(0, 10), '12:00');
  const u = await subscriber();
  const r = await subscribe(u, { amountPaise: 1, grossPaise: 1 });
  assert.equal(r.status, 201);
  assert.equal(r.body.purchase.grossPaise, 20 * 11000);
  assert.equal(r.body.checkout.amountPaise, 20 * 11000);
  // Payout amounts come from the payout row, not the request.
  const p = db().prepare(`SELECT * FROM payout WHERE status = 'PENDING' ORDER BY id LIMIT 1`).get();
  const paid = await http.post(api(`/fin/payouts/${p.id}/paid`), { token: await tok.fin1, body: { reference: 'UTR-34', netPaise: 1 } });
  assert.equal(paid.status, 200);
  assert.equal(paid.body.netPaise, p.net_paise);
});

test('FIN-TC-35 Bank details shown masked', async () => {
  const put = await http.put(api('/cook/bank'), { token: await tok.cook1, body: { accountName: 'Asha K', accountNumber: '123456789012', ifsc: 'HDFC0001234' } });
  assert.equal(put.status, 200);
  assert.equal(put.body.bank.accountNumber, '•••• 9012');
  const get = await http.get(api('/cook/bank'), { token: await tok.cook1 });
  assert.equal(get.body.bank.accountNumber, '•••• 9012');
  // cook1 has settled meals from TC-03/05; a payout for that week shows the bank masked to finance too.
  at('2027-01-11', '10:00');
  weeklyPayout('2027-01-11');
  const list = await http.get(api('/fin/payouts'), { token: await tok.fin1 });
  const mine = list.body.items.find((p) => p.cookId === cook1.id);
  assert.ok(mine);
  assert.equal(mine.bank.accountNumber, '•••• 9012');
  assert.ok(!JSON.stringify(list.body).includes('123456789012'));
});

test('FIN-TC-36 Only finance moves money by hand', async () => {
  const sub1 = await subscriber();
  for (const token of [await tok.ops1, await tok.cook1, sub1.token]) {
    assert.equal((await http.post(api('/fin/refunds'), { token, body: { subscriberId: sub1.id, amountPaise: 100 } })).status, 403);
    assert.equal((await http.post(api('/fin/reversals'), { token, body: { txnId: 1, reason: 'test' } })).status, 403);
    assert.equal((await http.post(api(`/fin/payouts/${tc06Payout.id}/paid`), { token, body: { reference: 'UTR9' } })).status, 403);
  }
});

test('FIN-TC-37 Hand actions record who', () => {
  const rev = db().prepare('SELECT * FROM ledger_txn WHERE id = ?').get(tc09Reversal);
  assert.equal(rev.created_by, fin1.id);
  assert.equal(rev.note, 'Posted to the wrong person');
  assert.equal(tc22Refund.created_by, fin1.id);
  const payoutTxn = txnsOf('PAYOUT', tc06Payout.id)[0];
  assert.equal(payoutTxn.created_by, fin1.id);
  assert.equal(payoutTxn.note, 'UTR123');
  assert.equal(db().prepare('SELECT paid_by FROM payout WHERE id = ?').get(tc06Payout.id).paid_by, fin1.id);
});

test('FIN-TC-38 Cook sees only own payouts', async () => {
  const r = await http.get(api(`/cook/payouts/${tc06Payout.id}`), { token: await tok.cookB });
  assert.equal(r.status, 404);
  const list = await http.get(api('/cook/payouts'), { token: await tok.cookB });
  assert.ok(list.body.items.every((p) => p.cookId === cookB.id));
});

test('FIN-TC-39 Refund retry does not refund twice', async () => {
  const u = await withCredit();
  const body = { subscriberId: u.id, amountPaise: 22000, idempotencyKey: 'refund-form-39' };
  const [a, b] = await Promise.all([
    http.post(api('/fin/refunds'), { token: await tok.fin1, body }),
    http.post(api('/fin/refunds'), { token: await tok.fin1, body }),
  ]);
  assert.deepEqual([a.status, b.status].sort(), [201, 201]);
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM refund WHERE subscriber_id = ?').get(u.id).n, 1);
  assert.equal(creditBalance(u.id), 22000);
});
