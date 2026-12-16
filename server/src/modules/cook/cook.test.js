// MOD-02 COOK tests, from modules/MOD-02-cook-profile-menu/test-cases.md (COOK-TC-01 – TC-27).
// Clock: Wednesday 2026-12-16 10:00 IST unless stated; next week starts Monday 2026-12-21.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest, startHttp, factories, login } from '../../../test/harness.js';
import { db } from '../../core/db.js';
import * as bus from '../../core/bus.js';
import { distanceKm } from '../../core/geo.js';
import { modules } from '../index.js';
import * as service from './service.js';
import { runMenuDeadline } from './jobs.js';

const T0 = '2026-12-16 10:00';
const NEXT = '2026-12-21';
const t = setupTest({ now: T0 });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;

const DAYS = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'].map((date, i) => ({
  date,
  dishName: `Dish ${i + 1}`,
  description: `Description ${i + 1}`,
}));

// Test data (test-cases.md Section 2)
const cook1 = factories.build('cook', { priceRupees: 120, mealsPerDay: 10, lat: 18.5074, lng: 73.8077, areaName: 'Kothrud' });
const cook2 = factories.build('cook');
const sub1 = factories.build('user', { role: 'SUBSCRIBER' });
const ops1 = factories.build('user', { role: 'OPS' });

const tokenOf = async (u) => (await login(http, u)).token;
const cook1Token = await tokenOf(cook1);
const cook2Token = await tokenOf(cook2);
const subToken = await tokenOf(sub1);

async function publishWeek(token, weekStart = NEXT, days = DAYS) {
  const put = await http.put(api(`/cook/menus/${weekStart}`), { token, body: { days } });
  assert.equal(put.status, 200, JSON.stringify(put.body));
  return http.post(api(`/cook/menus/${weekStart}/publish`), { token });
}

const capacityRows = (cookId) => db().prepare('SELECT * FROM capacity_version WHERE cook_id = ? ORDER BY id').all(cookId);

// ---------------------------------------------------------------------------
// 3.1 Acceptance criteria

test('COOK-TC-01 Cook publishes weekly menu; subscriber sees it', async () => {
  const pub = await publishWeek(cook1Token);
  assert.equal(pub.status, 200);
  assert.equal(pub.body.status, 'PUBLISHED');
  const r = await http.get(api(`/cooks/${cook1.id}/menu?week=${NEXT}`), { token: subToken });
  assert.equal(r.status, 200);
  assert.equal(r.body.published, true);
  assert.deepEqual(r.body.days, DAYS);
});

test('COOK-TC-02 Unpublished menu is not visible', async () => {
  const put = await http.put(api('/cook/menus/2026-12-28'), { token: cook1Token, body: { days: [] } });
  assert.equal(put.status, 200);
  await http.patch(api('/cook/menus/2026-12-28/days/2026-12-28'), { token: cook1Token, body: { dishName: 'Draft dish' } });
  const r = await http.get(api(`/cooks/${cook1.id}/menu?week=2026-12-28`), { token: subToken });
  assert.equal(r.status, 200);
  assert.equal(r.body.published, false);
  assert.deepEqual(r.body.days, []);
});

test('COOK-TC-03 Invalid capacity refused', async () => {
  const before = capacityRows(cook1.id).length;
  for (const mealsPerDay of [-1, 2.5, 'x', undefined]) {
    const r = await http.post(api('/cook/capacity'), { token: cook1Token, body: mealsPerDay === undefined ? {} : { mealsPerDay } });
    assert.equal(r.status, 400, String(mealsPerDay));
    assert.equal(r.body.error.code, 'VALIDATION');
  }
  assert.equal(capacityRows(cook1.id).length, before);
  assert.equal((await http.get(api('/cook/capacity'), { token: cook1Token })).body.current.mealsPerDay, 10);
});

test('COOK-TC-04 Valid capacity saved', async () => {
  const c = factories.build('cook', { mealsPerDay: 10 });
  const token = await tokenOf(c);
  const r = await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 12 } });
  assert.equal(r.status, 201);
  const g = await http.get(api('/cook/capacity'), { token });
  assert.equal(g.body.current.mealsPerDay, 12);
  assert.deepEqual(g.body.history.map((v) => v.mealsPerDay), [12, 10]);
});

test('COOK-TC-05 Lowering below committed meals refused with count', async () => {
  const c = factories.build('cook', { mealsPerDay: 10 });
  const token = await tokenOf(c);
  // Fixture: 5 meals committed on Tuesday 2026-12-22 (real meals, ORD-T-05).
  for (let i = 0; i < 5; i++) factories.build('meal', { cookId: c.id, date: '2026-12-22' });
  {
    const r = await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 4 } });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'CAPACITY_BELOW_COMMITTED');
    assert.equal(r.body.error.details.peak, 5);
    assert.deepEqual(r.body.error.details.days, [{ date: '2026-12-22', committed: 5 }]);
    assert.match(r.body.error.message, /5 meals on 2026-12-22/);
    assert.equal((await http.get(api('/cook/capacity'), { token })).body.current.mealsPerDay, 10);

    // COOK-TC-06 runs on the same fixture.
    const ok = await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 5 } });
    assert.equal(ok.status, 201);
    assert.equal((await http.get(api('/cook/capacity'), { token })).body.current.mealsPerDay, 5);
  }
});

test('COOK-TC-06 Lowering to exactly the committed peak allowed', async () => {
  const c = factories.build('cook', { mealsPerDay: 10 });
  const token = await tokenOf(c);
  for (let i = 0; i < 5; i++) factories.build('meal', { cookId: c.id, date: '2026-12-22' });
  {
    const r = await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 5 } });
    assert.equal(r.status, 201);
    assert.equal(r.body.mealsPerDay, 5);
  }
});

test('COOK-TC-07 Price change keeps history', async () => {
  const c = factories.build('cook', { priceRupees: 120 });
  const token = await tokenOf(c);
  t.clock.set('2026-12-16 10:05');
  assert.equal((await http.post(api('/cook/prices'), { token, body: { priceRupees: 130 } })).status, 201);
  t.clock.set('2026-12-16 10:10');
  assert.equal((await http.post(api('/cook/prices'), { token, body: { priceRupees: 140 } })).status, 201);
  const g = await http.get(api('/cook/prices'), { token });
  assert.equal(g.body.current.cookPricePaise, 14000);
  assert.deepEqual(g.body.history.map((v) => v.cookPricePaise), [14000, 13000, 12000]);
  for (const v of g.body.history) assert.ok(v.effectiveAt && v.createdAt);
  assert.equal(g.body.history[0].effectiveAt, '2026-12-16T04:40:00.000Z');
  assert.equal(g.body.history[1].effectiveAt, '2026-12-16T04:35:00.000Z');
  t.clock.set(T0);
});

test('COOK-TC-08 Existing subscription keeps its price', { skip: 'Needs subscriptions with a price snapshot (SUB, slot 3)' }, () => {});

test('COOK-TC-09 Ops cannot change a cook\'s price', async () => {
  const opsToken = await tokenOf(ops1);
  const before = service.currentPrice(cook1.id);
  const r = await http.post(api('/cook/prices'), { token: opsToken, body: { priceRupees: 999 } });
  assert.equal(r.status, 403);
  assert.deepEqual(service.currentPrice(cook1.id), before);
});

test('COOK-TC-10 No ops route edits price, menu or capacity', () => {
  const writes = [];
  for (const m of modules) {
    if (!m.routes) continue;
    for (const layer of m.routes().stack) {
      const route = layer.route;
      if (!route) continue;
      const methods = Object.keys(route.methods).filter((x) => x !== 'get');
      const roles = route.stack.map((s) => s.handle.roles).find(Boolean) ?? [];
      if (methods.length && roles.includes('OPS')) writes.push(`${methods.join(',').toUpperCase()} ${route.path}`);
    }
  }
  assert.ok(writes.includes('PATCH /ops/cooks/:id/status'));
  for (const w of writes) assert.ok(!/\/cook\/|price|menu|capacity/.test(w), `ops write route ${w}`);
});

// ---------------------------------------------------------------------------
// 3.2 Rules, decisions and edge cases

test('COOK-TC-11 Commission added on top of cook price', () => {
  assert.deepEqual(service.currentPrice(cook1.id), {
    priceVersionId: service.currentPrice(cook1.id).priceVersionId,
    cookPricePaise: 12000,
    commissionPaise: 1200,
    mealPricePaise: 13200,
  });
});

test('COOK-TC-12 Subscriber sees meal price, not cook price', async () => {
  const r = await http.get(api(`/cooks/${cook1.id}`), { token: subToken });
  assert.equal(r.status, 200);
  assert.equal(r.body.mealPricePaise, 13200);
  assert.ok(!('cookPricePaise' in r.body));
});

test('COOK-TC-13 Cut-off is start time − 15 min', () => {
  const c = factories.build('cook', { cookingStartTime: '08:30' });
  assert.equal(service.cutoffAt(c.id, '2026-12-21').toISOString(), '2026-12-21T02:45:00.000Z');
});

test('COOK-TC-14 Dish edit before cut-off allowed', async () => {
  const c = factories.build('cook', { cookingStartTime: '09:00' });
  const token = await tokenOf(c);
  await publishWeek(token);
  t.clock.set('2026-12-21 08:44');
  const r = await http.patch(api(`/cook/menus/${NEXT}/days/2026-12-21`), { token, body: { dishName: 'New dish', description: 'Changed' } });
  assert.equal(r.status, 200);
  const seen = await http.get(api(`/cooks/${c.id}/menu?week=${NEXT}`), { token: subToken });
  assert.equal(seen.body.days[0].dishName, 'New dish');

  // COOK-TC-15 at 08:45 on the same menu.
  t.clock.set('2026-12-21 08:45');
  const late = await http.patch(api(`/cook/menus/${NEXT}/days/2026-12-21`), { token, body: { dishName: 'Too late' } });
  assert.equal(late.status, 409);
  assert.equal(late.body.error.code, 'AFTER_CUTOFF');
  t.clock.set(T0);
});

test('COOK-TC-15 Dish edit at or after cut-off refused', async () => {
  const c = factories.build('cook', { cookingStartTime: '09:00' });
  const token = await tokenOf(c);
  await publishWeek(token);
  t.clock.set('2026-12-21 08:45:00');
  const r = await http.patch(api(`/cook/menus/${NEXT}/days/2026-12-21`), { token, body: { dishName: 'Too late' } });
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'AFTER_CUTOFF');
  // A full PUT cannot change the locked day either; later days still can.
  const put = await http.put(api(`/cook/menus/${NEXT}`), { token, body: { days: DAYS.map((d, i) => (i === 0 ? { ...d, dishName: 'Sneaky' } : d)) } });
  assert.equal(put.status, 409);
  const later = await http.patch(api(`/cook/menus/${NEXT}/days/2026-12-22`), { token, body: { dishName: 'Tuesday change' } });
  assert.equal(later.status, 200);
  t.clock.set(T0);
  const seen = await http.get(api(`/cooks/${c.id}/menu?week=${NEXT}`), { token: subToken });
  assert.equal(seen.body.days[0].dishName, 'Dish 1', 'dish unchanged');
});

test('COOK-TC-16 Capacity 0 allowed', async () => {
  const c = factories.build('cook');
  const token = await tokenOf(c);
  const r = await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 0 } });
  assert.equal(r.status, 201);
  assert.equal(service.capacityOn(c.id, '2026-12-22'), 0);
  // "New meals for the cook are refused by MOD-06" is checked in ORD tests (slot 3/5).
});

test('COOK-TC-17 Capacity 0 with commitments refused', async () => {
  const c = factories.build('cook');
  const token = await tokenOf(c);
  for (let i = 0; i < 2; i++) factories.build('meal', { cookId: c.id, date: '2026-12-17' });
  {
    const r = await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 0 } });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.details.peak, 2);
  }
});

test('COOK-TC-18 Menu has Monday–Friday only', async () => {
  const r = await http.put(api(`/cook/menus/${NEXT}`), {
    token: cook2Token,
    body: { days: [{ date: '2026-12-26', dishName: 'Saturday special' }] },
  });
  assert.equal(r.status, 400);
  const notMonday = await http.put(api('/cook/menus/2026-12-22'), { token: cook2Token, body: { days: [] } });
  assert.equal(notMonday.status, 400);
  const past = await http.put(api('/cook/menus/2026-12-14'), { token: cook2Token, body: { days: [] } });
  assert.equal(past.status, 400);
});

test('COOK-TC-19 Cooking start time outside range refused', async () => {
  for (const time of ['05:30', '11:30']) {
    const r = await http.put(api('/cook/profile'), { token: cook2Token, body: { cookingStartTime: time } });
    assert.equal(r.status, 400, time);
  }
  for (const time of ['06:00', '11:00']) {
    const r = await http.put(api('/cook/profile'), { token: cook2Token, body: { cookingStartTime: time } });
    assert.equal(r.status, 200, time);
    assert.equal(r.body.cookingStartTime, time);
  }
});

test('COOK-TC-20 Kitchen location stored for search', async () => {
  const kitchen = { lat: 18.559, lng: 73.7868 };
  const r = await http.put(api('/cook/profile'), { token: cook2Token, body: kitchen });
  assert.equal(r.status, 200);
  assert.equal(r.body.lat, kitchen.lat);
  assert.equal(r.body.lng, kitchen.lng);
  const office = { lat: 18.5204, lng: 73.8567 };
  const page = await http.get(api(`/cooks/${cook2.id}?lat=${office.lat}&lng=${office.lng}`), { token: subToken });
  assert.equal(page.body.distanceKm, distanceKm(office, kitchen));
  assert.ok(page.body.distanceKm > 8 && page.body.distanceKm < 9, `straight-line km, got ${page.body.distanceKm}`);
});

test('COOK-TC-21 joinedAt set once', async () => {
  const c = factories.build('cook');
  const token = await tokenOf(c);
  const before = (await http.get(api('/cook/profile'), { token })).body.joinedAt;
  t.clock.set('2026-12-16 11:00');
  await http.put(api('/cook/profile'), { token, body: { bio: 'First change' } });
  t.clock.set('2026-12-16 12:00');
  const after = await http.put(api('/cook/profile'), { token, body: { displayName: 'Second change' } });
  assert.equal(after.body.joinedAt, before);
  t.clock.set(T0);
});

test('COOK-TC-22 Diet capabilities only from fixed list', async () => {
  const badCodes = await http.put(api('/cook/diet-capabilities'), { token: cook2Token, body: { codes: ['JAIN', 'BACON'] } });
  assert.equal(badCodes.status, 400);
  const ok = await http.put(api('/cook/diet-capabilities'), { token: cook2Token, body: { codes: ['JAIN', 'VEG'] } });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.codes, ['JAIN', 'VEG']);
  // Matching (design 5.1): Jain implies veg; allergen PEANUT needs NO_PEANUT.
  assert.equal(service.dietMatches(cook2.id, ['VEG']), true);
  assert.equal(service.dietMatches(cook2.id, ['JAIN', 'VEG']), true);
  assert.equal(service.dietMatches(cook2.id, ['PEANUT']), false);
});

test('COOK-TC-23 Activation shows what is missing', async () => {
  // A cook account made by ops: the user.created listener makes the empty profile (COOK-T-03).
  const opsToken = await tokenOf(ops1);
  const created = await http.post(api('/admin/users'), { token: opsToken, body: { role: 'COOK', name: 'New Cook', phone: '+919811100001' } });
  assert.equal(created.status, 201);
  const fresh = { ...created.body };
  const token = await tokenOf(fresh);
  const p = await http.get(api('/cook/profile'), { token });
  assert.equal(p.status, 200);
  assert.equal(p.body.status, 'INACTIVE');
  assert.deepEqual(p.body.activationMissing, ['LOCATION', 'KITCHEN_ADDRESS', 'AREA_NAME', 'CAPACITY', 'PRICE']);
  // A menu is a setup step (COOK-S01), not an activation requirement (design 5.2).
  assert.equal(p.body.menus.nextWeek.status, null);

  // COOK-T-06: completing the last item activates the profile.
  await http.put(api('/cook/profile'), { token, body: { kitchenAddress: '1 Lane, Pune', areaName: 'Aundh', lat: 18.56, lng: 73.81 } });
  await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 6 } });
  assert.equal((await http.get(api('/cook/profile'), { token })).body.status, 'INACTIVE');
  await http.post(api('/cook/prices'), { token, body: { priceRupees: 110 } });
  const live = await http.get(api('/cook/profile'), { token });
  assert.deepEqual(live.body.activationMissing, []);
  assert.equal(live.body.status, 'ACTIVE');

  // Ops hides the cook; the cook editing their profile does not bring them back.
  const hide = await http.patch(api(`/ops/cooks/${fresh.id}/status`), { token: opsToken, body: { status: 'INACTIVE' } });
  assert.equal(hide.status, 200);
  await http.put(api('/cook/profile'), { token, body: { bio: 'Still here' } });
  assert.equal((await http.get(api('/cook/profile'), { token })).body.status, 'INACTIVE');
  assert.ok(!service.activeCooks().some((c) => c.cookId === fresh.id));
  const show = await http.patch(api(`/ops/cooks/${fresh.id}/status`), { token: opsToken, body: { status: 'ACTIVE' } });
  assert.equal(show.body.status, 'ACTIVE');
});

// ---------------------------------------------------------------------------
// 3.3 Security

test('COOK-TC-24 Cook cannot edit another cook\'s menu', async () => {
  const c = factories.build('cook');
  const owner = await tokenOf(c);
  await publishWeek(owner, '2027-01-04', DAYS.map((d, i) => ({ ...d, date: `2027-01-0${4 + i}` })));
  const r = await http.patch(api('/cook/menus/2027-01-04/days/2027-01-04'), { token: cook2Token, body: { dishName: 'Hijack' } });
  assert.equal(r.status, 404);
  const seen = await http.get(api(`/cooks/${c.id}/menu?week=2027-01-04`), { token: subToken });
  assert.equal(seen.body.days[0].dishName, 'Dish 1');
});

test('COOK-TC-25 Subscriber sees area and distance only', async () => {
  const r = await http.get(api(`/cooks/${cook1.id}?lat=18.52&lng=73.85`), { token: subToken });
  assert.equal(r.status, 200);
  assert.equal(r.body.areaName, 'Kothrud');
  assert.equal(typeof r.body.distanceKm, 'number');
  for (const k of ['kitchenAddress', 'lat', 'lng', 'kitchen_address']) assert.ok(!(k in r.body), k);
  assert.ok(!JSON.stringify(r.body).includes('Kitchen'), 'no street address anywhere');
});

test('COOK-TC-26 Menu text cannot carry script', { skip: 'Web test: text is rendered by React escaping (COOK-SEC-04); not automated in node --test' }, () => {});

test('COOK-TC-27 Price and capacity changes record who and when', async () => {
  const c = factories.build('cook');
  const token = await tokenOf(c);
  await http.post(api('/cook/prices'), { token, body: { priceRupees: 125 } });
  await http.post(api('/cook/capacity'), { token, body: { mealsPerDay: 7 } });
  const prices = db().prepare('SELECT * FROM price_version WHERE cook_id = ? ORDER BY id').all(c.id);
  const caps = capacityRows(c.id);
  assert.equal(prices.length, 2, 'old price kept');
  assert.equal(caps.length, 2, 'old capacity kept');
  for (const row of [prices.at(-1), caps.at(-1)]) {
    assert.equal(row.created_by, c.id);
    assert.equal(row.created_at, '2026-12-16T04:30:00.000Z');
  }
  assert.throws(() => db().prepare('UPDATE price_version SET price_paise = 100 WHERE cook_id = ?').run(c.id), /append-only/);
  assert.throws(() => db().prepare('DELETE FROM capacity_version WHERE cook_id = ?').run(c.id), /append-only/);
});

// ---------------------------------------------------------------------------
// Extras (plan Section 5, design 5.3, 7)

test('COOK extra: publish needs all five days; ops list; menuDeadline raises menu.missing', async () => {
  const c = factories.build('cook');
  const token = await tokenOf(c);
  await http.put(api(`/cook/menus/${NEXT}`), { token, body: { days: DAYS.slice(0, 4) } });
  const pub = await http.post(api(`/cook/menus/${NEXT}/publish`), { token });
  assert.equal(pub.status, 409);
  assert.deepEqual(pub.body.error.details.missingDates, ['2026-12-25']);

  const opsToken = await tokenOf(ops1);
  const list = await http.get(api('/ops/cooks?status=ACTIVE'), { token: opsToken });
  const row = list.body.items.find((x) => x.id === cook1.id);
  assert.equal(row.kitchenAddress !== undefined, true);
  assert.equal(row.mealsPerDay, 10);
  assert.equal(row.price.mealPricePaise, 13200);
  assert.equal(row.menuPublishedNextWeek, true);

  const seen = [];
  const off = bus.on('menu.missing', (e) => seen.push(e.payload));
  const out = runMenuDeadline({ date: '2026-12-18' }); // Friday
  off();
  assert.equal(out.weekStart, NEXT);
  assert.ok(seen.some((p) => p.cookId === c.id), 'cook without a published menu');
  assert.ok(!seen.some((p) => p.cookId === cook1.id), 'cook1 published');
});

test('COOK extra (review SC-01): clearing the location takes a live cook out of search', async () => {
  const c = factories.build('cook');
  const token = await tokenOf(c);
  assert.ok(service.activeCooks().some((x) => x.cookId === c.id));
  const r = await http.put(api('/cook/profile'), { token, body: { lat: null, lng: null } });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'INACTIVE');
  assert.deepEqual(r.body.activationMissing, ['LOCATION']);
  assert.ok(!service.activeCooks().some((x) => x.cookId === c.id));
  // Putting the pin back completes the profile again and it goes live (design 5.2).
  const back = await http.put(api('/cook/profile'), { token, body: { lat: 18.5, lng: 73.8 } });
  assert.equal(back.body.status, 'ACTIVE');
});

test("COOK extra (review SC-02): a start-time change applies from tomorrow; today's cut-off never moves", async () => {
  const c = factories.build('cook', { cookingStartTime: '11:00' });
  const token = await tokenOf(c);
  const before = service.cutoffAt(c.id, '2026-12-16').toISOString();
  const seen = [];
  const off = bus.on('cook.startTimeChanged', (e) => seen.push(e.payload));
  const r = await http.put(api('/cook/profile'), { token, body: { cookingStartTime: '09:00' } });
  off();
  assert.equal(r.status, 200);
  assert.equal(r.body.startTimeFrom, '2026-12-17');
  // Today (Wed 16 Dec, clock 10:00): still 10:45, not 08:45 (which has passed).
  assert.equal(service.cutoffAt(c.id, '2026-12-16').toISOString(), before);
  assert.equal(service.cutoffAt(c.id, '2026-12-17').toISOString(), '2026-12-17T03:15:00.000Z'); // 08:45 IST
  assert.deepEqual(seen, [{ cookId: c.id, fromDate: '2026-12-17' }]);
});
