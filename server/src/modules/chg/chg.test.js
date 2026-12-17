// MOD-05 CHG tests, from modules/MOD-05-subscription-changes/test-cases.md (CHG-TC-01 – TC-27).
// cook1 starts at 09:00 (cut-off 08:45), ₹100 (meal 11000 paise), capacity 30 (test-cases.md says 10; the file needs more subscribers). Subscriptions are
// bought on Sunday 2027-01-10, so they start Monday 11 Jan; the week under test is Mon 11 – Fri 15.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest, startHttp, factories, login } from '../../../test/harness.js';
import { db } from '../../core/db.js';
import * as settings from '../../core/settings.js';
import { ord } from '../ord/service.js';
import { billable } from './billable.js';
import { settleMeal } from '../fin/settle.js';
import { creditBalance } from '../fin/ledger.js';

const SUN = '2027-01-10 12:00';
const [MON, TUE, WED, THU, FRI] = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'];
const t = setupTest({ now: SUN });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;
const at = (date, time) => t.clock.set(`${date} ${time}`);

const K = { lat: 18.5204, lng: 73.8567 };
const km = (n) => ({ lat: K.lat + n * 0.008993, lng: K.lng });
const cook1 = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 30 });
const tokenOf = async (u) => (await login(http, u)).token;

/** A subscriber with address A (1 km from cook1) and an active subscription to `cookId`. */
async function subscriber({ cookId = cook1.id, memberIds = [] } = {}) {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  const a = factories.build('address', { userId: u.id, ...km(1), label: 'A' });
  const s = factories.build('subscription', { cookId, ownerId: u.id, addressId: a.id, memberIds });
  return { ...u, addressId: a.id, subscriptionId: s.subscriptionId, token: await tokenOf(u) };
}
const mealOf = (userId, date) => ord.mealOf(userId, date);
const skip = (u, date) => http.post(api(`/meals/${mealOf(u.id, date).id}/skip`), { token: u.token, body: {} });

const s = {};
for (const name of ['s1', 's2', 's3', 's4', 's5', 's6', 's10', 's11', 's12', 'sub2']) s[name] = await subscriber();

// ---------------------------------------------------------------------------
// 3.1 Acceptance criteria

test('CHG-TC-01 Skip before cut-off', async () => {
  at(MON, '08:00');
  const before = ord.committed(cook1.id, MON);
  const r = await skip(s.s1, MON);
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'SKIPPED');
  assert.equal(ord.committed(cook1.id, MON), before - 1);
  assert.equal(billable(mealOf(s.s1.id, MON)), false);
  const ch = db().prepare('SELECT * FROM meal_change WHERE meal_id = ?').get(r.body.id);
  assert.equal(ch.accepted, 1);
  assert.equal(ch.type, 'SKIP');
  assert.equal(ch.cutoff_at, '2027-01-11T03:15:00.000Z'); // 08:45 IST
});

test('CHG-TC-02 Skip one second before cut-off', async () => {
  t.clock.set('2027-01-11T03:14:59.000Z'); // 08:44:59 IST
  const r = await skip(s.s2, MON);
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'SKIPPED');
});

test('CHG-TC-03 Skip exactly at cut-off is late', async () => {
  t.clock.set('2027-01-11T03:15:00.000Z'); // 08:45:00 IST
  const r = await skip(s.s3, MON);
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'AFTER_CUTOFF');
  assert.equal(r.body.error.details.lateCancelAllowed, true);
  assert.equal(r.body.error.details.chargePaise, 11000);
  assert.equal(mealOf(s.s3.id, MON).status, 'SCHEDULED');
});

test('CHG-TC-04 Late cancel needs confirmation', async () => {
  at(MON, '09:30');
  const r = await http.post(api(`/meals/${mealOf(s.s4.id, MON).id}/late-cancel`), { token: s.s4.token, body: {} });
  assert.equal(r.status, 422);
  assert.equal(r.body.error.details.chargePaise, 11000);
  assert.equal(mealOf(s.s4.id, MON).status, 'SCHEDULED');
});

test('CHG-TC-05 Confirmed late cancel is billed', async () => {
  at(MON, '09:30');
  const r = await http.post(api(`/meals/${mealOf(s.s4.id, MON).id}/late-cancel`), { token: s.s4.token, body: { confirmCharge: true } });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'CANCELLED_LATE');
  assert.equal(billable(mealOf(s.s4.id, MON)), true);
});

test('CHG-TC-06 Pause skips meals already past cut-off', async () => {
  at(MON, '08:50');
  const r = await http.post(api('/pauses'), { token: s.s5.token, body: { subscriptionId: s.s5.subscriptionId, fromDate: MON, toDate: FRI } });
  assert.equal(r.status, 201);
  assert.deepEqual(r.body.notPaused, [{ date: MON, reason: 'AFTER_CUTOFF' }]);
  assert.deepEqual(r.body.paused, [TUE, WED, THU, FRI]);
  for (const d of [TUE, WED, THU, FRI]) {
    assert.equal(mealOf(s.s5.id, d).status, 'PAUSED');
    assert.equal(billable(mealOf(s.s5.id, d)), false);
  }
  assert.equal(mealOf(s.s5.id, MON).status, 'SCHEDULED');
  s.s5.pauseId = r.body.pause.id;
});

const addrB = factories.build('address', { userId: s.s6.id, ...km(2), label: 'B' });
const addrC = factories.build('address', { userId: s.s6.id, ...km(9), label: 'C' });

test('CHG-TC-07 One-day address change', async () => {
  at(TUE, '12:00');
  const r = await http.post(api(`/meals/${mealOf(s.s6.id, WED).id}/address`), { token: s.s6.token, body: { addressId: addrB.id } });
  assert.equal(r.status, 200);
  assert.equal(mealOf(s.s6.id, WED).delivery_address_id, addrB.id);
  assert.equal(mealOf(s.s6.id, THU).delivery_address_id, s.s6.addressId);
  assert.equal(db().prepare('SELECT address_id FROM subscription WHERE id = ?').get(s.s6.subscriptionId).address_id, s.s6.addressId);
});

test('CHG-TC-08 Cook start time change moves the cut-off', async () => {
  at('2027-01-10', '12:00');
  const cookB = factories.build('cook', { ...K, mealsPerDay: 10 });
  const u = await subscriber({ cookId: cookB.id });
  at(MON, '08:50');
  assert.equal((await skip(u, MON)).status, 409);
  const cookToken = await tokenOf(cookB);
  const ch = await http.put(api('/cook/profile'), { token: cookToken, body: { cookingStartTime: '10:00' } });
  assert.equal(ch.status, 200);
  at(TUE, '09:30');
  const r = await skip(u, TUE);
  assert.equal(r.status, 200, 'new cut-off is 09:45');
  assert.equal(r.body.cutoffAt, '2027-01-12T04:15:00.000Z');
});

test('CHG-TC-09 Setting change moves the cut-off', async () => {
  // Changed on Sunday, so Monday's meals take the new cut-off (today's never moves, ORD design 5.3).
  at('2027-01-10', '12:00');
  const u = await subscriber();
  settings.set('cutoff.minutesBeforeCooking', 30);
  try {
    at(MON, '08:35');
    const r = await skip(u, MON);
    assert.equal(r.status, 409);
    assert.equal(r.body.error.details.cutoffAt, '2027-01-11T03:00:00.000Z'); // 08:30 IST
  } finally {
    at('2027-01-10', '12:00');
    settings.set('cutoff.minutesBeforeCooking', 15);
  }
});

test('CHG-TC-10 Not-delivered meals not billed', () => {
  for (const status of ['FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS']) assert.equal(billable({ status, trial_id: null }), false, status);
  assert.equal(billable({ status: 'DELIVERED', trial_id: null }), true);
  assert.equal(billable({ status: 'DELIVERED', trial_id: 5 }), false, 'trial meals are never billed');
});

// ---------------------------------------------------------------------------
// 3.2 Rules, decisions and edge cases

test('CHG-TC-11 Late-cancelled meal not delivered, cook paid', async () => {
  // Counts as committed for the cook (D-11); the rider run (MOD-08) is checked with DLV (CHG-TC-26).
  const m = mealOf(s.s4.id, MON);
  assert.equal(m.status, 'CANCELLED_LATE');
  const n = db().prepare(`SELECT COUNT(*) AS n FROM meal WHERE cook_id = ? AND date = ? AND status = 'CANCELLED_LATE'`).get(cook1.id, MON).n;
  assert.ok(ord.committed(cook1.id, MON) >= n && n === 1);
  // Settle Mon: the cook earns 10000 paise.
  assert.equal(settleMeal(m.id), 'MEAL_CHARGE');
  const earning = db()
    .prepare(`SELECT l.amount_paise FROM ledger_line l JOIN ledger_txn t ON t.id = l.txn_id WHERE t.source_type = 'MEAL' AND t.source_id = ? AND l.account = 'COOK_PAYABLE'`)
    .get(m.id);
  assert.equal(earning.amount_paise, -10000);
});

test('CHG-TC-12 Server time decides, not the phone', async () => {
  at(MON, '08:46');
  const u = await subscriber();
  const r = await http.post(api(`/meals/${mealOf(u.id, TUE).id}/skip`), { token: u.token, body: {} });
  assert.equal(r.status, 200, 'Tuesday is still open');
  const m = mealOf(s.s10.id, MON);
  const late = await http.post(api(`/meals/${m.id}/skip`), {
    token: s.s10.token,
    headers: { date: 'Mon, 11 Jan 2027 03:00:00 GMT', 'x-client-time': '2027-01-11T03:00:00Z' },
    body: { clientTime: '2027-01-11T03:00:00.000Z', requestedAt: '2027-01-11T03:00:00.000Z' },
  });
  assert.equal(late.status, 409);
  assert.equal(late.body.error.code, 'AFTER_CUTOFF');
});

test('CHG-TC-13 Refused change is recorded', async () => {
  const r = await http.get(api(`/meals/${mealOf(s.s3.id, MON).id}/changes`), { token: s.s3.token });
  assert.equal(r.status, 200);
  const row = r.body.items.find((c) => c.type === 'SKIP');
  assert.equal(row.accepted, false);
  assert.equal(row.refusalCode, 'AFTER_CUTOFF');
  assert.equal(row.cutoffAt, '2027-01-11T03:15:00.000Z');
});

test('CHG-TC-14 Change records cannot be edited', () => {
  assert.throws(() => db().prepare('UPDATE meal_change SET accepted = 1').run(), /append-only/);
  assert.throws(() => db().prepare('DELETE FROM meal_change').run(), /append-only/);
});

test('CHG-TC-15 Undo skip before cut-off', async () => {
  at(MON, '12:00');
  assert.equal((await skip(s.s10, TUE)).status, 200);
  at(TUE, '08:00');
  const r = await http.post(api(`/meals/${mealOf(s.s10.id, TUE).id}/unskip`), { token: s.s10.token, body: {} });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'SCHEDULED');
});

test('CHG-TC-16 Undo skip when slot was filled', async () => {
  at('2027-01-10', '12:00');
  const small = factories.build('cook', { ...K, mealsPerDay: 1 });
  const u = await subscriber({ cookId: small.id });
  at(MON, '12:00');
  assert.equal((await skip(u, TUE)).status, 200);
  factories.build('meal', { cookId: small.id, date: TUE }); // someone else takes the freed slot
  at(TUE, '08:00');
  const r = await http.post(api(`/meals/${mealOf(u.id, TUE).id}/unskip`), { token: u.token, body: {} });
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'CAPACITY_FULL');
  assert.equal(mealOf(u.id, TUE).status, 'SKIPPED');
});

test('CHG-TC-17 Resume pause, some days full', async () => {
  at('2027-01-10', '12:00');
  const small = factories.build('cook', { ...K, mealsPerDay: 1 });
  const u = await subscriber({ cookId: small.id });
  at(MON, '12:00');
  const p = await http.post(api('/pauses'), { token: u.token, body: { subscriptionId: u.subscriptionId, fromDate: TUE, toDate: FRI } });
  assert.deepEqual(p.body.paused, [TUE, WED, THU, FRI]);
  factories.build('meal', { cookId: small.id, date: THU });
  at(TUE, '12:00');
  const r = await http.post(api(`/pauses/${p.body.pause.id}/resume`), { token: u.token, body: { fromDate: WED } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.resumed, [WED, FRI]);
  assert.deepEqual(r.body.full, [THU]);
  assert.equal(r.body.pause.status, 'ENDED_EARLY');
  assert.equal(mealOf(u.id, TUE).status, 'PAUSED');
  assert.equal(mealOf(u.id, THU).status, 'PAUSED');
});

test('CHG-TC-18 Pause longer than 20 working days refused', async () => {
  at('2027-01-10', '12:00');
  const r = await http.post(api('/pauses'), { token: s.s11.token, body: { subscriptionId: s.s11.subscriptionId, fromDate: MON, toDate: '2027-02-08' } });
  assert.equal(r.status, 400);
  assert.match(r.body.error.details.problems[0].issue, /21/);
});

test('CHG-TC-19 Paused meals are credited, end date unchanged', async () => {
  const sub = db().prepare('SELECT end_date FROM subscription WHERE id = ?').get(s.s5.subscriptionId);
  assert.equal(sub.end_date, '2027-01-31');
  assert.equal(ord.meals({ subscriptionId: s.s5.subscriptionId }).at(-1).date, '2027-01-29');
  // MOD-13 settlement credits each paused lunch: +4 × 11000 = 44000 paise.
  const before = creditBalance(s.s5.id);
  const paused = ord.meals({ subscriptionId: s.s5.subscriptionId }).filter((m) => m.status === 'PAUSED');
  assert.equal(paused.length, 4);
  for (const m of paused) assert.equal(settleMeal(m.id), 'NON_BILLABLE_CREDIT');
  assert.equal(creditBalance(s.s5.id) - before, 44000);
});

test('CHG-TC-20 Address outside range refused', async () => {
  at(TUE, '12:00');
  const r = await http.post(api(`/meals/${mealOf(s.s6.id, THU).id}/address`), { token: s.s6.token, body: { addressId: addrC.id } });
  assert.equal(r.status, 422);
  assert.equal(r.body.error.code, 'OUT_OF_AREA');
  assert.equal(mealOf(s.s6.id, THU).delivery_address_id, s.s6.addressId);
});

test('CHG-TC-21 Undo address change', async () => {
  at(TUE, '12:00');
  const r = await http.delete(api(`/meals/${mealOf(s.s6.id, WED).id}/address`), { token: s.s6.token });
  assert.equal(r.status, 200);
  assert.equal(mealOf(s.s6.id, WED).delivery_address_id, s.s6.addressId);
});

test('CHG-TC-22 Address change after cut-off refused', async () => {
  at(WED, '08:45');
  const r = await http.post(api(`/meals/${mealOf(s.s6.id, WED).id}/address`), { token: s.s6.token, body: { addressId: addrB.id } });
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'AFTER_CUTOFF');
});

test('CHG-TC-23 Member skips own meal; owner skips any', async () => {
  at('2027-01-10', '12:00');
  const m1 = factories.build('user', { role: 'SUBSCRIBER' });
  const m2 = factories.build('user', { role: 'SUBSCRIBER' });
  const own1 = await subscriber({ memberIds: [m1.id, m2.id] });
  const m1t = { ...m1, token: await tokenOf(m1) };
  at(MON, '08:00');
  assert.equal((await skip(m1t, MON)).status, 200);
  assert.equal((await http.post(api(`/meals/${mealOf(m2.id, MON).id}/skip`), { token: own1.token, body: {} })).status, 200);
  const no = await http.post(api(`/meals/${mealOf(m2.id, TUE).id}/skip`), { token: m1t.token, body: {} });
  assert.equal(no.status, 403);
  assert.equal(mealOf(m2.id, TUE).status, 'SCHEDULED');
});

test('CHG-TC-24 Weekend dates ignored in pause', async () => {
  at(THU, '12:00');
  const r = await http.post(api('/pauses'), { token: s.s12.token, body: { subscriptionId: s.s12.subscriptionId, fromDate: FRI, toDate: '2027-01-19' } });
  assert.equal(r.status, 201);
  assert.deepEqual(r.body.paused, [FRI, '2027-01-18', '2027-01-19']);
  assert.deepEqual(r.body.notPaused, []);
});

// ---------------------------------------------------------------------------
// 3.3 Security

test('CHG-TC-25 Others cannot change a meal', async () => {
  at(MON, '12:00');
  const m = mealOf(s.s1.id, WED);
  const r = await http.post(api(`/meals/${m.id}/skip`), { token: s.sub2.token, body: {} });
  assert.equal(r.status, 403);
  assert.equal(mealOf(s.s1.id, WED).status, 'SCHEDULED');
  assert.equal((await http.get(api(`/meals/${m.id}/changes`), { token: s.sub2.token })).status, 404);
});

test('CHG-TC-26 One-day address visible only to that day\'s rider', { todo: 'rider runs are MOD-08 DLV (slot 8)' }, () => {});

test('CHG-TC-27 Cook does not see the address', async () => {
  at(TUE, '12:00');
  await http.post(api(`/meals/${mealOf(s.s6.id, THU).id}/address`), { token: s.s6.token, body: { addressId: addrB.id } });
  const r = await http.get(api(`/cook/days/${THU}`), { token: await tokenOf(cook1) });
  assert.equal(r.status, 200);
  const text = JSON.stringify(r.body);
  assert.ok(!text.includes(addrB.address));
  assert.doesNotMatch(text, /address|lat|lng/i);
});
