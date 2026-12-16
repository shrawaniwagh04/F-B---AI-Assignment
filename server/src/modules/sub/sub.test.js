// MOD-03 SUB tests, from modules/MOD-03-discovery-subscription/test-cases.md (SUB-TC-01 – TC-30).
// Clock: Monday 2027-01-04 10:00 IST unless stated. Cooks start at 09:00, so today's cut-off has
// passed and January purchases start on Tuesday 5 Jan (19 working days to 29 Jan).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest, startHttp, factories, login } from '../../../test/harness.js';
import { db } from '../../core/db.js';
import * as calendar from '../../core/calendar.js';
import { tick } from '../../core/jobs.js';
import { mockGateway } from '../../core/payments/index.js';
import * as cookService from '../cook/service.js';
import { ord } from '../ord/service.js';
import { post as ledgerPost, creditBalance } from '../fin/ledger.js';
import { quote } from './quote.js';
import { endSubscriptions } from './service.js';

const T0 = '2027-01-04 10:00';
const t = setupTest({ now: T0 });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;

// Address A and cooks around it (test-cases.md Section 2). 1 km ≈ 0.008993° of latitude.
const A = { lat: 18.5204, lng: 73.8567 };
const north = (km) => ({ lat: A.lat + km * 0.008993, lng: A.lng });
const cookNear = factories.build('cook', { ...north(3), priceRupees: 100, mealsPerDay: 50, capabilities: ['VEG', 'NO_PEANUT'] });
const cookFar = factories.build('cook', { ...north(7) });
const cookOff = factories.build('cook', { ...north(1) });
cookService.opsSetStatus(cookOff.id, 'INACTIVE');
const cookOne = factories.build('cook', { ...north(2), mealsPerDay: 1 });

const tokenOf = async (u) => (await login(http, u)).token;
async function subscriber() {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  const address = factories.build('address', { userId: u.id, ...A });
  return { ...u, addressId: address.id, token: await tokenOf(u) };
}

const sub1 = await subscriber();
const sub2 = await subscriber();
const sub3 = await subscriber();

const JAN = calendar.workingDays('2027-01-05', '2027-01-31');
const countMeals = (where, ...args) => db().prepare(`SELECT COUNT(*) AS n FROM meal WHERE ${where}`).get(...args).n;

/** Send the mock gateway's signed callback for a checkout. */
async function callback(checkout, result = 'SUCCESS', extra = {}) {
  const cb = mockGateway.callback({ orderId: checkout.orderId, result, amountPaise: checkout.amountPaise, ...extra });
  return http.post(api('/payments/webhook/MOCK'), { body: cb.rawBody.toString('utf8'), headers: cb.headers });
}

function subscribe(u, body) {
  return http.post(api('/subscriptions'), { token: u.token, body: { addressId: u.addressId, ...body } });
}

async function invite(owner, member) {
  const inv = await http.post(api('/groups/invites'), { token: owner.token, body: { phone: member.phone } });
  assert.equal(inv.status, 201);
  const acc = await http.post(api(`/groups/invites/${inv.body.token}/accept`), { token: member.token });
  assert.equal(acc.status, 200);
}

// ---------------------------------------------------------------------------
// 3.1 Acceptance criteria

test('SUB-TC-01 Search returns only active cooks within range', async () => {
  const r = await http.get(api(`/cooks/search?addressId=${sub1.addressId}`), { token: sub1.token });
  assert.equal(r.status, 200);
  const ids = r.body.items.map((c) => c.cookId);
  assert.ok(ids.includes(cookNear.id));
  assert.ok(ids.includes(cookOne.id));
  assert.ok(!ids.includes(cookFar.id), '7 km is outside 5 km');
  assert.ok(!ids.includes(cookOff.id), 'inactive');
});

test('SUB-TC-02 Search result fields', async () => {
  const r = await http.get(api(`/cooks/search?lat=${A.lat}&lng=${A.lng}`), { token: sub1.token });
  const row = r.body.items.find((c) => c.cookId === cookNear.id);
  assert.equal(typeof row.displayName, 'string');
  assert.equal(row.mealPricePaise, 11000);
  assert.ok(row.rating && 'label' in row.rating);
  assert.equal(row.spareNext5, 50);
  assert.equal(row.full, false);
  assert.equal(row.dietMatch, true);
  assert.equal(row.distanceKm, 3);
});

test('SUB-TC-03 Cook detail shows menu, price and rating', async () => {
  const r = await http.get(api(`/cooks/${cookNear.id}`), { token: sub1.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.mealPricePaise, 11000);
  // Rating is "New" until RAT-T-03 (slot 12) replaces the stub; the field is present.
  assert.deepEqual(Object.keys(r.body.rating).sort(), ['average', 'count', 'label']);
  const m = await http.get(api(`/cooks/${cookNear.id}/menu`), { token: sub1.token });
  assert.equal(m.status, 200);
  assert.ok('days' in m.body);
});

test('SUB-TC-04 Diet needs copied to every meal', async () => {
  const u = await subscriber();
  const d = await http.put(api('/me/diet'), { token: u.token, body: { codes: ['PEANUT', 'JAIN'], note: 'less oil' } });
  assert.equal(d.status, 200);
  assert.deepEqual(d.body.codes, ['JAIN', 'PEANUT', 'VEG']);
  const s = await subscribe(u, { cookId: cookNear.id, dietMismatchAck: true });
  assert.equal(s.status, 201);
  await callback(s.body.checkout);
  const meals = ord.meals({ subscriberIds: [u.id] });
  assert.equal(meals.length, JAN.length);
  for (const m of meals) {
    const snap = JSON.parse(m.diet_snapshot_json);
    assert.ok(snap.codes.includes('PEANUT') && snap.codes.includes('JAIN'));
    assert.equal(snap.note, 'less oil');
  }
});

test('SUB-TC-05 Subscription active only after payment', async () => {
  const s = await subscribe(sub1, { cookId: cookNear.id });
  assert.equal(s.status, 201);
  assert.equal(s.body.subscription.status, 'PENDING_PAYMENT');
  const id = s.body.subscription.id;
  const meals = ord.meals({ subscriptionId: id });
  assert.equal(meals.length, JAN.length);
  assert.ok(meals.every((m) => m.status === 'HELD'));
  const cb = await callback(s.body.checkout);
  assert.equal(cb.status, 200);
  const after = await http.get(api(`/subscriptions/${id}`), { token: sub1.token });
  assert.equal(after.body.status, 'ACTIVE');
  assert.ok(after.body.meals.every((m) => m.status === 'SCHEDULED'));
  assert.equal(after.body.mealPricePaise, 11000);
  assert.equal(after.body.cookPricePaise, 10000);
});

test('SUB-TC-06 Failed payment releases capacity', async () => {
  const u = await subscriber();
  const before = ord.committed(cookNear.id, '2027-01-05');
  const s = await subscribe(u, { cookId: cookNear.id });
  assert.equal(ord.committed(cookNear.id, '2027-01-05'), before + 1);
  const cb = await callback(s.body.checkout, 'FAILURE');
  assert.equal(cb.status, 200);
  const after = await http.get(api(`/subscriptions/${s.body.subscription.id}`), { token: u.token });
  assert.equal(after.body.status, 'CANCELLED');
  assert.equal(after.body.cancelReason, 'PAYMENT_FAILED');
  assert.equal(countMeals('subscription_id = ?', s.body.subscription.id), 0);
  assert.equal(ord.committed(cookNear.id, '2027-01-05'), before);
});

test('SUB-TC-07 Full cook refused', async () => {
  factories.build('meal', { cookId: cookOne.id, date: '2027-01-13' });
  const u = await subscriber();
  const r = await subscribe(u, { cookId: cookOne.id });
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'CAPACITY_FULL');
  assert.deepEqual(r.body.error.details.dates, ['2027-01-13']);
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM subscription WHERE owner_id = ?').get(u.id).n, 0);
  assert.equal(countMeals('subscriber_id = ?', u.id), 0);
});

test('SUB-TC-08 Race for the last slot', async () => {
  const lastSlot = factories.build('cook', { ...north(2), mealsPerDay: 1 });
  const racers = [];
  for (let i = 0; i < 10; i++) racers.push(await subscriber());
  const results = await Promise.all(racers.map((u) => subscribe(u, { cookId: lastSlot.id })));
  const codes = results.map((r) => r.status).sort();
  assert.deepEqual(codes, [201, ...Array(9).fill(409)]);
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM subscription WHERE cook_id = ?').get(lastSlot.id).n, 1);
  for (const d of JAN) assert.equal(ord.committed(lastSlot.id, d), 1);
});

test('SUB-TC-09 Group: one lunch per member per day', async () => {
  const owner = await subscriber();
  const s = await subscribe(owner, { cookId: cookNear.id });
  await callback(s.body.checkout);
  const id = s.body.subscription.id;
  const members = [await subscriber(), await subscriber()];
  for (const m of members) {
    await invite(owner, m);
    const add = await http.post(api(`/subscriptions/${id}/members`), { token: owner.token, body: { userId: m.id } });
    assert.equal(add.status, 201);
    assert.equal(add.body.purchase.kind, 'ADD_MEMBER');
    assert.equal(add.body.purchase.grossPaise, JAN.length * 11000);
    await callback(add.body.checkout);
  }
  for (const d of JAN) {
    const rows = ord.meals({ subscriptionId: id, date: d });
    assert.equal(rows.length, 3, d);
    assert.ok(rows.every((m) => m.status === 'SCHEDULED' && m.delivery_address_id === owner.addressId));
  }
  const detail = await http.get(api(`/subscriptions/${id}`), { token: owner.token });
  assert.equal(detail.body.members.length, 3);
  assert.ok(detail.body.members.every((m) => m.status === 'ACTIVE'));
});

test('SUB-TC-10 Group member refused when cook would be over capacity', async () => {
  const small = factories.build('cook', { ...north(1), mealsPerDay: 3 });
  const owner = await subscriber();
  const s = await subscribe(owner, { cookId: small.id });
  await callback(s.body.checkout);
  factories.build('meal', { cookId: small.id, date: '2027-01-13' }); // 1 slot left on 13 Jan
  const [b, c] = [await subscriber(), await subscriber()];
  await invite(owner, b);
  await invite(owner, c);
  const id = s.body.subscription.id;
  const first = await http.post(api(`/subscriptions/${id}/members`), { token: owner.token, body: { userId: b.id } });
  assert.equal(first.status, 201);
  const second = await http.post(api(`/subscriptions/${id}/members`), { token: owner.token, body: { userId: c.id } });
  assert.equal(second.status, 409);
  assert.equal(second.body.error.code, 'CAPACITY_FULL');
  assert.deepEqual(second.body.error.details.dates, ['2027-01-13']);
  assert.equal(countMeals('subscriber_id = ?', c.id), 0);
});

test('SUB-TC-11 Lunch only', async () => {
  // Web part (subscribe screen shows "Lunch" only) is not automated.
  const u = await subscriber();
  const q = await http.get(api(`/subscriptions/quote?cookId=${cookNear.id}`), { token: u.token });
  const s = await subscribe(u, { cookId: cookNear.id, mealType: 'DINNER' });
  assert.equal(s.status, 201);
  const text = JSON.stringify([q.body, s.body, (await http.get(api(`/subscriptions/${s.body.subscription.id}`), { token: u.token })).body]);
  assert.doesNotMatch(text, /meal_?type|dinner|breakfast/i);
});

// ---------------------------------------------------------------------------
// 3.2 Rules, decisions and edge cases

test('SUB-TC-12 Amount = members × working days × meal price', () => {
  const q = quote({ ownerId: sub2.id, cookId: cookNear.id, members: 2, startDate: '2027-02-01' });
  assert.equal(q.workingDays, 20);
  assert.equal(q.mealPricePaise, 11000);
  assert.equal(q.grossPaise, 440000);
});

test('SUB-TC-13 Mid-month start pays days left', () => {
  const q = quote({ ownerId: sub2.id, cookId: cookNear.id, members: 1, startDate: '2027-01-18' });
  assert.equal(q.workingDays, 10);
  assert.equal(q.grossPaise, 110000);
  assert.equal(q.endDate, '2027-01-31');
});

test('SUB-TC-14 Working days are Mon–Fri, holidays included', () => {
  assert.equal(calendar.workingDays('2027-01-25', '2027-01-29').length, 5);
});

test('SUB-TC-15 Payment status comes from the gateway, not the app', async () => {
  const u = await subscriber();
  const s = await subscribe(u, { cookId: cookNear.id });
  const id = s.body.subscription.id;
  // There is no app route that confirms a payment.
  assert.equal((await http.post(api(`/subscriptions/${id}/confirm`), { token: u.token, body: {} })).status, 404);
  const poll = await http.get(api(`/payments/${s.body.checkout.paymentId}`), { token: u.token });
  assert.equal(poll.body.status, 'CREATED');
  await callback(s.body.checkout);
  assert.equal((await http.get(api(`/subscriptions/${id}`), { token: u.token })).body.status, 'ACTIVE');
  assert.equal((await http.get(api(`/payments/${s.body.checkout.paymentId}`), { token: u.token })).body.status, 'SUCCEEDED');
});

test('SUB-TC-16 Unsigned or forged callback ignored', async () => {
  const u = await subscriber();
  const s = await subscribe(u, { cookId: cookNear.id });
  const cb = mockGateway.callback({ orderId: s.body.checkout.orderId, result: 'SUCCESS', amountPaise: 1 });
  const forged = await http.post(api('/payments/webhook/MOCK'), {
    body: cb.rawBody.toString('utf8'),
    headers: { ...cb.headers, 'x-mock-signature': 'f'.repeat(64) },
  });
  assert.equal(forged.status, 400);
  const unsigned = await http.post(api('/payments/webhook/MOCK'), { body: cb.rawBody.toString('utf8') });
  assert.equal(unsigned.status, 400);
  assert.equal((await http.get(api(`/subscriptions/${s.body.subscription.id}`), { token: u.token })).body.status, 'PENDING_PAYMENT');
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM payment_event WHERE signature_ok = 0').get().n, 2);
});

test('SUB-TC-17 Hold expires', async () => {
  const u = await subscriber();
  // Holds of other tests made at 10:00 expire at the same time; leave them out of the count.
  const heldNow = countMeals("cook_id = ? AND date = '2027-01-06' AND status = 'HELD'", cookNear.id);
  const before = ord.committed(cookNear.id, '2027-01-06') - heldNow;
  const s = await subscribe(u, { cookId: cookNear.id });
  t.clock.set('2027-01-04 10:14');
  await tick();
  assert.equal(countMeals('subscription_id = ?', s.body.subscription.id), JAN.length, 'not yet');
  t.clock.set('2027-01-04 10:15');
  await tick();
  const after = await http.get(api(`/subscriptions/${s.body.subscription.id}`), { token: u.token });
  assert.equal(after.body.status, 'CANCELLED');
  assert.equal(after.body.cancelReason, 'HOLD_EXPIRED');
  assert.equal(countMeals('subscription_id = ?', s.body.subscription.id), 0);
  assert.equal(ord.committed(cookNear.id, '2027-01-06'), before);
  t.clock.set(T0);
});

test('SUB-TC-18 Credit covers the full amount', async () => {
  const u = await subscriber();
  ledgerPost({
    type: 'REFERRAL_REWARD',
    sourceType: 'REFERRAL',
    sourceId: 1,
    idempotencyKey: `TEST:credit:${u.id}`,
    lines: [
      { account: 'EXP_REFERRAL', amountPaise: 300000 },
      { account: 'SUB_CREDIT', partyId: u.id, amountPaise: -300000 },
    ],
  });
  const s = await subscribe(u, { cookId: cookNear.id });
  assert.equal(s.status, 201);
  assert.equal(s.body.checkout, null);
  assert.equal(s.body.subscription.status, 'ACTIVE');
  assert.equal(s.body.purchase.creditAppliedPaise, JAN.length * 11000);
  assert.equal(s.body.purchase.duePaise, 0);
  assert.equal(creditBalance(u.id), 300000 - JAN.length * 11000);
});

test('SUB-TC-19 Diet mismatch is a warning, tick required', async () => {
  const u = await subscriber();
  await http.put(api('/me/diet'), { token: u.token, body: { codes: ['JAIN'] } });
  const search = await http.get(api(`/cooks/search?addressId=${u.addressId}`), { token: u.token });
  assert.equal(search.body.items.find((c) => c.cookId === cookNear.id).dietMatch, false);
  const no = await subscribe(u, { cookId: cookNear.id });
  // Doc conflict: test-cases.md says 400; SUB design 5.3 and DESIGN.md Section 4 say 422 DIET_MISMATCH.
  assert.equal(no.status, 422);
  assert.equal(no.body.error.code, 'DIET_MISMATCH');
  assert.deepEqual(no.body.error.details.members, [{ userId: u.id, needs: ['JAIN', 'VEG'] }]);
  const yes = await subscribe(u, { cookId: cookNear.id, dietMismatchAck: true });
  assert.equal(yes.status, 201);
  assert.equal(yes.body.subscription.dietMismatchAck, true);
});

test('SUB-TC-20 Price change applies from next month', async () => {
  const c = factories.build('cook', { ...north(1), priceRupees: 100 });
  const owner = await subscriber();
  const s = await subscribe(owner, { cookId: c.id });
  await callback(s.body.checkout);
  cookService.setPrice(c.id, c.id, { priceRupees: 120 });
  t.clock.set('2027-01-25 10:00');
  try {
    const jan = await http.get(api(`/subscriptions/${s.body.subscription.id}`), { token: owner.token });
    assert.equal(jan.body.mealPricePaise, 11000);
    assert.ok(jan.body.meals.every((m) => m.mealPricePaise === 11000));
    const r = await http.post(api(`/subscriptions/${s.body.subscription.id}/renew`), { token: owner.token, body: {} });
    assert.equal(r.status, 201);
    assert.equal(r.body.subscription.periodMonth, '2027-02');
    assert.equal(r.body.subscription.mealPricePaise, 13200);
    assert.equal(r.body.subscription.renewedFromId, s.body.subscription.id);
    assert.equal(r.body.purchase.grossPaise, 20 * 13200);
  } finally {
    t.clock.set(T0);
  }
});

test('SUB-TC-21 Renew offered from the 25th', async () => {
  const owner = await subscriber();
  const s = await subscribe(owner, { cookId: cookNear.id });
  await callback(s.body.checkout);
  const id = s.body.subscription.id;
  try {
    t.clock.set('2027-01-24 10:00');
    assert.equal((await http.get(api(`/subscriptions/${id}`), { token: owner.token })).body.canRenew, false);
    t.clock.set('2027-01-25 10:00');
    assert.equal((await http.get(api(`/subscriptions/${id}`), { token: owner.token })).body.canRenew, true);
    t.clock.set('2027-02-01 00:20');
    endSubscriptions();
    const list = await http.get(api('/subscriptions'), { token: owner.token });
    assert.deepEqual(list.body.items.map((x) => [x.periodMonth, x.status]), [['2027-01', 'ENDED']]);
  } finally {
    t.clock.set(T0);
  }
});

test('SUB-TC-22 Ops ends a subscription', async () => {
  const ops = factories.build('user', { role: 'OPS' });
  const owner = await subscriber();
  const s = await subscribe(owner, { cookId: cookNear.id });
  await callback(s.body.checkout);
  const id = s.body.subscription.id;
  try {
    t.clock.set('2027-01-13 08:00'); // before the 08:45 cut-off of 13 Jan
    const opsToken = await tokenOf(ops); // ops sessions last 12 hours
    const r = await http.post(api(`/ops/subscriptions/${id}/end`), { token: opsToken, body: { reason: 'Cook leaving' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.status, 'ENDED');
    assert.equal(r.body.cancelReason, 'OPS_ENDED');
    const meals = ord.meals({ subscriptionId: id });
    for (const m of meals) assert.equal(m.status, m.date >= '2027-01-13' ? 'CANCELLED_BY_OPS' : 'SCHEDULED', m.date);
    assert.equal(r.body.cancelledMeals, calendar.workingDays('2027-01-13', '2027-01-29').length);
    // Crediting the cancelled meals is MOD-13 settlement (FIN-T-06, slot 6).
  } finally {
    t.clock.set(T0);
  }
});

test('SUB-TC-23 Subscriber cannot cancel mid-month', async () => {
  const list = await http.get(api('/subscriptions'), { token: sub1.token });
  const id = list.body.items[0].id;
  assert.equal((await http.post(api(`/subscriptions/${id}/cancel`), { token: sub1.token, body: {} })).status, 404);
  assert.equal((await http.delete(api(`/subscriptions/${id}`), { token: sub1.token })).status, 404);
});

test('SUB-TC-24 Address in use cannot be deleted', async () => {
  const s = await subscribe(sub2, { cookId: cookNear.id });
  assert.equal(s.status, 201);
  const r = await http.delete(api(`/me/addresses/${sub2.addressId}`), { token: sub2.token });
  assert.equal(r.status, 409);
  const spare = await http.post(api('/me/addresses'), { token: sub1.token, body: { label: 'Home', address: 'Flat 2', ...A } });
  assert.equal(spare.status, 201);
  assert.equal((await http.delete(api(`/me/addresses/${spare.body.id}`), { token: sub1.token })).status, 204);
  const list = await http.get(api('/me/addresses'), { token: sub1.token });
  assert.ok(!list.body.items.some((a) => a.id === spare.body.id));
});

// ---------------------------------------------------------------------------
// 3.3 Security

test('SUB-TC-25 Subscriber sees only own subscriptions', async () => {
  const id = (await http.get(api('/subscriptions'), { token: sub1.token })).body.items[0].id;
  const r = await http.get(api(`/subscriptions/${id}`), { token: sub2.token });
  assert.equal(r.status, 404);
});

test('SUB-TC-26 Group member sees the group subscription', async () => {
  const owner = await subscriber();
  const s = await subscribe(owner, { cookId: cookNear.id });
  await callback(s.body.checkout);
  await invite(owner, sub3);
  const add = await http.post(api(`/subscriptions/${s.body.subscription.id}/members`), { token: owner.token, body: { userId: sub3.id } });
  await callback(add.body.checkout);
  const list = await http.get(api('/subscriptions'), { token: sub3.token });
  const row = list.body.items.find((x) => x.id === s.body.subscription.id);
  assert.ok(row);
  assert.equal(row.isOwner, false);
  // A member cannot add members or renew (SUB-SEC-01).
  const no = await http.post(api(`/subscriptions/${s.body.subscription.id}/members`), { token: sub3.token, body: { userId: sub2.id } });
  assert.equal(no.status, 403);
});

test('SUB-TC-27 Amount from the app ignored', async () => {
  const u = await subscriber();
  const s = await subscribe(u, { cookId: cookNear.id, amountPaise: 1, grossPaise: 1, duePaise: 1 });
  assert.equal(s.status, 201);
  assert.equal(s.body.purchase.duePaise, JAN.length * 11000);
  assert.equal(s.body.checkout.amountPaise, JAN.length * 11000);
});

test('SUB-TC-28 Cook never sees subscriber location', async () => {
  const token = await tokenOf(cookNear);
  const bodies = [];
  for (const p of ['/cook/profile', '/cook/capacity', '/cook/prices', '/cook/menus/2027-01-04', '/cook/days/2027-01-05', '/cook/days']) {
    bodies.push((await http.get(api(p), { token })).body);
  }
  const text = JSON.stringify(bodies);
  const addr = db().prepare('SELECT address FROM saved_address WHERE id = ?').get(sub1.addressId).address;
  assert.ok(!text.includes(addr));
  assert.ok(!text.includes(String(A.lat)));
});

test('SUB-TC-29 Invite links expire and are not guessable', async () => {
  const owner = await subscriber();
  const friend = await subscriber();
  const inv = await http.post(api('/groups/invites'), { token: owner.token, body: { phone: friend.phone } });
  assert.equal(Buffer.from(inv.body.token, 'base64url').length, 32);
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM group_invite WHERE token_hash = ?').get(inv.body.token).n, 0, 'stored hashed');
  const random = await http.post(api(`/groups/invites/${'x'.repeat(43)}/accept`), { token: friend.token });
  assert.equal(random.status, 404);
  t.clock.set('2027-01-07 10:00'); // 72 h later
  try {
    const expired = await http.post(api(`/groups/invites/${inv.body.token}/accept`), { token: friend.token });
    assert.equal(expired.status, 404);
  } finally {
    t.clock.set(T0);
  }
  // Single use, and only for the invited phone.
  const again = await http.post(api('/groups/invites'), { token: owner.token, body: { phone: friend.phone } });
  assert.equal((await http.post(api(`/groups/invites/${again.body.token}/accept`), { token: sub2.token })).status, 404);
  assert.equal((await http.post(api(`/groups/invites/${again.body.token}/accept`), { token: friend.token })).status, 200);
  assert.equal((await http.post(api(`/groups/invites/${again.body.token}/accept`), { token: friend.token })).status, 404);
});

test('SUB-TC-30 Diet shown to the cook only for their meals', async () => {
  const u = await subscriber();
  await http.put(api('/me/diet'), { token: u.token, body: { codes: ['SESAME'], note: 'sesame-free kitchen please' } });
  const s = await subscribe(u, { cookId: cookNear.id, dietMismatchAck: true });
  await callback(s.body.checkout);
  const far = await http.get(api('/cook/days/2027-01-05'), { token: await tokenOf(cookFar) });
  assert.equal(far.status, 200);
  assert.ok(!JSON.stringify(far.body).includes('sesame-free'));
  const near = await http.get(api('/cook/days/2027-01-05'), { token: await tokenOf(cookNear) });
  assert.ok(near.body.meals.some((m) => m.note === 'sesame-free kitchen please' && m.diet.includes('SESAME')));
});
