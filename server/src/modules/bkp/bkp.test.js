// MOD-07 BKP tests, from modules/MOD-07-cook-unavailability-backup/test-cases.md (BKP-TC-01 – TC-29),
// plus ORD-TC-13 and ORD-TC-23 (backup behaviour listed in MOD-06's test cases).
// Each scenario lives in its own "city", 1° of latitude (~111 km) from the others, so cooks of other
// scenarios are beyond bkp.maxDistanceKm and never take its meals. Clock: Wed 2026-12-23 07:00 IST.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest, startHttp, factories, login } from '../../../test/harness.js';
import { db, tx } from '../../core/db.js';
import * as settings from '../../core/settings.js';
import { ord } from '../ord/service.js';
import { rebuildRanking } from '../ord/rank.js';
import { billable } from '../chg/billable.js';
import { settleMeal } from '../fin/settle.js';
import { creditBalance } from '../fin/ledger.js';
import { candidatesFor } from './engine.js';
import { isUnavailable } from './service.js';

const [WED, THU, FRI] = ['2026-12-23', '2026-12-24', '2026-12-25'];
const NEXT = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'];
const t = setupTest({ now: `${WED} 07:00` });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;
const at = (date, time) => t.clock.set(`${date} ${time}`);
const tokenOf = async (u) => (await login(http, u)).token;

const LAT0 = 18.5204;
const LNG = 73.8567;
const place = (city, km = 0) => ({ lat: LAT0 + city + km * 0.008993, lng: LNG });
const mkCook = (city, km, o = {}) => factories.build('cook', { ...place(city, km), priceRupees: 100, mealsPerDay: 10, ...o });
/** A lunch for a new subscriber whose address is at the city's centre (or `addressAt` km). */
function mkMeal(city, cookId, date, o = {}) {
  const subscriberId = o.subscriberId ?? factories.build('user', { role: 'SUBSCRIBER' }).id;
  const addressId = o.addressId ?? factories.build('address', { userId: subscriberId, ...place(city, o.addressAt ?? 0) }).id;
  return factories.build('meal', { cookId, date, subscriberId, addressId, status: o.status, diet: o.diet });
}
const mkMeals = (city, cookId, date, n, o) => Array.from({ length: n }, () => mkMeal(city, cookId, date, o));
const reload = (m) => ord.mealById(m.id);
const report = async (cook, dates, reason = 'SICK', extra = {}) =>
  http.post(api('/cook/unavailability'), { token: await tokenOf(cook), body: { dates, reason, ...extra } });
const JAIN_PEANUT = { codes: ['JAIN', 'VEG', 'PEANUT'], note: null };

// --- All cooks first (ranking overrides below must not be rebuilt by a later cook).
const ops1 = factories.build('user', { role: 'OPS' });
const c1 = { A: mkCook(1, 0.5), H: mkCook(1, 1, { mealsPerDay: 6 }) };
const c2 = { A: mkCook(2, 0.5), B: mkCook(2, 0.6), C: mkCook(2, 1, { mealsPerDay: 6, capabilities: ['VEG'] }), D: mkCook(2, 2, { mealsPerDay: 6, capabilities: ['VEG'] }) };
const c3 = { A: mkCook(3, 0.5), B: mkCook(3, 0.6), C: mkCook(3, 1, { mealsPerDay: 6, capabilities: ['VEG'] }), D: mkCook(3, 2, { mealsPerDay: 6, capabilities: ['VEG'] }) };
const c4 = {
  A: mkCook(4, 0.5),
  N: mkCook(4, 2, { mealsPerDay: 5, capabilities: ['VEG'] }),
  J: mkCook(4, 6, { mealsPerDay: 2, capabilities: ['JAIN', 'NO_PEANUT'], priceRupees: 130 }),
};
const c5 = { A: mkCook(5, 0.5), N: mkCook(5, 2, { mealsPerDay: 5 }), R: mkCook(5, 4, { mealsPerDay: 5 }) };
const c6 = { A: mkCook(6, 0.5), X: mkCook(6, 3, { mealsPerDay: 5 }), Y: mkCook(6, 3, { mealsPerDay: 5 }) };
const c7 = { A: mkCook(7, 0), X: mkCook(7, -1, { mealsPerDay: 5 }), Y: mkCook(7, 5, { mealsPerDay: 5 }) };
const c8 = { A: mkCook(8, 0.5), F: mkCook(8, 9, { mealsPerDay: 5 }) };
const c9 = { A: mkCook(9, 0.5), C: mkCook(9, 1, { mealsPerDay: 5 }), D: mkCook(9, 2, { mealsPerDay: 5 }) };
const c10 = { A: mkCook(10, 0.5), H: mkCook(10, 1, { mealsPerDay: 1 }) };
const c11 = { A: mkCook(11, 0.5), H: mkCook(11, 1, { mealsPerDay: 5 }) };
const c12 = { K: mkCook(12, 0.5) };
const c13 = { A: mkCook(13, 0.5), H: mkCook(13, 1, { mealsPerDay: 5 }) };
const c14 = { A: mkCook(14, 0.5), H: mkCook(14, 1, { mealsPerDay: 5 }) };
const c15 = { A: mkCook(15, 0.5), H: mkCook(15, 1, { mealsPerDay: 5 }) };
const c16 = { K: mkCook(16, 0.5) };
const c17 = { A: mkCook(17, 0.5), F: mkCook(17, 1, { mealsPerDay: 1 }) };

rebuildRanking();
const setRank = (cookId, score) =>
  db().prepare(`UPDATE cook_rank SET score = ? WHERE cook_id = ?`).run(score, cookId);
setRank(c5.N.id, 3.9);
setRank(c5.R.id, 4.8);
setRank(c6.X.id, 4.0);
setRank(c6.Y.id, 4.5);

// ---------------------------------------------------------------------------
// 3.1 Acceptance criteria

const m1 = mkMeals(1, c1.A.id, WED, 10);
let tc01Report;
test('BKP-TC-01 Day off reassigns every meal with no ops action', async () => {
  const r = await report(c1.A, [WED]);
  assert.equal(r.status, 201);
  tc01Report = r.body.items[0];
  assert.equal(r.body.moved, 6); // H has room for 6
  assert.equal(r.body.unfulfilled, 4);
  for (const m of m1.map(reload)) {
    assert.ok((m.cook_id !== c1.A.id && m.status === 'SCHEDULED') || m.status === 'UNFULFILLED');
  }
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM backup_assignment WHERE unavailability_id = ?').get(tc01Report.id).n, 10);
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM backup_assignment WHERE decided_by IS NOT NULL').get().n, 0); // no ops action
});

const m2 = [...mkMeals(2, c2.A.id, WED, 10), ...mkMeals(2, c2.B.id, WED, 10)];
test('BKP-TC-02 Two cooks drop out together', async () => {
  await report(c2.A, [WED]);
  await report(c2.B, [WED]);
  assert.equal(ord.committed(c2.C.id, WED), 6);
  assert.equal(ord.committed(c2.D.id, WED), 6);
  assert.equal(m2.map(reload).filter((m) => m.status === 'UNFULFILLED').length, 8);
});

const m3 = [...mkMeals(3, c3.A.id, WED, 10), ...mkMeals(3, c3.B.id, WED, 10)];
test('BKP-TC-03 Two reports in parallel', async () => {
  // Both requests in flight at once; each meal is placed in its own BEGIN IMMEDIATE with tryAssign.
  const [ra, rb] = await Promise.all([report(c3.A, [WED]), report(c3.B, [WED])]);
  assert.equal(ra.status, 201);
  assert.equal(rb.status, 201);
  assert.equal(ord.committed(c3.C.id, WED), 6);
  assert.equal(ord.committed(c3.D.id, WED), 6);
  assert.equal(m3.map(reload).filter((m) => m.status === 'UNFULFILLED').length, 8);
});

const subJ = factories.build('user', { role: 'SUBSCRIBER' });
const subJAddr = factories.build('address', { userId: subJ.id, ...place(4) });
const jWed = mkMeal(4, c4.A.id, WED, { subscriberId: subJ.id, addressId: subJAddr.id, diet: JAIN_PEANUT });
const jThu = mkMeal(4, c4.A.id, THU, { subscriberId: subJ.id, addressId: subJAddr.id, diet: JAIN_PEANUT });
const jFillThu = mkMeals(4, c4.J.id, THU, 2);
test('BKP-TC-04 Diet mismatch skipped even if nearer', async () => {
  await report(c4.A, [WED]);
  const m = reload(jWed);
  assert.equal(m.cook_id, c4.J.id); // N is nearer (2 km) with room but has no JAIN
  const d = db().prepare('SELECT * FROM backup_assignment WHERE meal_id = ?').get(m.id);
  const cands = JSON.parse(d.candidates_json);
  assert.equal(cands.find((c) => c.cookId === c4.N.id).dropped, 'NO_DIET_MATCH');
});

test('BKP-TC-05 No matching cook → unfulfilled', async () => {
  await report(c4.A, [THU]); // J is full on Thu
  const m = reload(jThu);
  assert.equal(m.status, 'UNFULFILLED');
  assert.equal(m.cook_id, c4.A.id); // not given to N
  assert.equal(db().prepare('SELECT reason_not_assigned FROM backup_assignment WHERE meal_id = ?').get(m.id).reason_not_assigned, 'NO_CAPACITY');
});

test('BKP-TC-06 Unfulfilled is not billed and alerts ops', () => {
  assert.equal(billable(reload(jThu)), false);
  // The NO_BACKUP alert is raised from meal.unfulfilled by MOD-12 OPS (slot 13); BKP's part is the event.
  const ev = db().prepare(`SELECT payload_json FROM domain_event WHERE type = 'meal.unfulfilled' AND payload_json LIKE ?`).get(`%"mealId":${jThu.id},%`);
  assert.ok(ev);
});

test('BKP-TC-07 Unfulfilled meal is refunded', () => {
  const m = m2.map(reload).find((x) => x.status === 'UNFULFILLED');
  const before = creditBalance(m.subscriber_id);
  assert.equal(settleMeal(m.id), 'NON_BILLABLE_CREDIT');
  assert.equal(creditBalance(m.subscriber_id) - before, 11000);
});

test('BKP-TC-08 Subscriber sees the change', async () => {
  const r = await http.get(api(`/meals?from=${WED}&to=${THU}`), { token: await tokenOf(subJ) });
  assert.equal(r.status, 200);
  const wed = r.body.items.find((m) => m.date === WED);
  const thu = r.body.items.find((m) => m.date === THU);
  assert.equal(wed.backup.fromCookName, c4.A.displayName ?? db().prepare('SELECT display_name FROM cook_profile WHERE user_id = ?').get(c4.A.id).display_name);
  assert.equal(wed.backup.reason, 'SICK');
  assert.equal(thu.unfulfilled, true);
  const notes = db().prepare(`SELECT kind, body FROM notification WHERE user_id = ? ORDER BY id`).all(subJ.id);
  assert.deepEqual(notes.map((n) => n.kind), ['MEAL_BACKUP', 'MEAL_UNFULFILLED']);
  assert.match(notes[0].body, /You pay the same/);
  assert.match(notes[1].body, /₹110 is returned to your Dabba balance/);
});

test('BKP-TC-09 Original cook kept; price rules', () => {
  const m = reload(jWed);
  assert.equal(m.original_cook_id, c4.A.id);
  assert.equal(m.meal_price_paise, 11000);
  assert.equal(m.current_cook_price_paise, 13000);
});

// ---------------------------------------------------------------------------
// 3.2 Rules, decisions and edge cases

const m5 = mkMeal(5, c5.A.id, WED);
test('BKP-TC-10 Nearest cook wins over higher rank', async () => {
  await report(c5.A, [WED]);
  assert.equal(reload(m5).cook_id, c5.N.id);
});

const m6 = mkMeal(6, c6.A.id, WED);
test('BKP-TC-11 Rank breaks a distance tie', async () => {
  await report(c6.A, [WED]);
  assert.equal(reload(m6).cook_id, c6.Y.id);
});

const sub7 = factories.build('user', { role: 'SUBSCRIBER' });
factories.build('address', { userId: sub7.id, ...place(7, 0), label: 'A' });
const addrB7 = factories.build('address', { userId: sub7.id, ...place(7, 6), label: 'B' });
const m7 = mkMeal(7, c7.A.id, WED, { subscriberId: sub7.id, addressId: addrB7.id }); // one-day address B
test('BKP-TC-12 Distance measured from delivery address', async () => {
  await report(c7.A, [WED]);
  assert.equal(reload(m7).cook_id, c7.Y.id); // Y is 1 km from B; X is nearer the default address A
});

const m8a = mkMeal(8, c8.A.id, WED);
const m8b = mkMeal(8, c8.A.id, THU);
test('BKP-TC-13 Cooks beyond max distance not used', async () => {
  await report(c8.A, [WED]);
  assert.equal(reload(m8a).status, 'UNFULFILLED');
  settings.set('bkp.maxDistanceKm', 0, ops1.id);
  try {
    await report(c8.A, [THU]);
    assert.equal(reload(m8b).cook_id, c8.F.id);
  } finally {
    settings.set('bkp.maxDistanceKm', 8, ops1.id);
  }
});

const m9 = mkMeals(9, c9.A.id, WED, 2);
test('BKP-TC-14 Unavailable cooks are not candidates', async () => {
  await report(c9.C, [WED]);
  await report(c9.A, [WED]);
  assert.deepEqual(m9.map(reload).map((m) => m.cook_id), [c9.D.id, c9.D.id]);
});

const m10 = mkMeals(10, c10.A.id, WED, 2, { status: 'LOCKED' });
test('BKP-TC-15 Report after cut-off still reassigns', async () => {
  at(WED, '09:30');
  try {
    const r = await report(c10.A, [WED]);
    assert.equal(r.status, 201);
    const after = m10.map(reload);
    assert.equal(after.filter((m) => m.cook_id === c10.H.id && m.status === 'LOCKED').length, 1);
    assert.equal(after.filter((m) => m.status === 'UNFULFILLED').length, 1);
  } finally {
    at(WED, '07:00');
  }
});

const m11 = NEXT.map((d) => mkMeal(11, c11.A.id, d));
test('BKP-TC-16 Whole week off runs per date', async () => {
  const r = await report(c11.A, NEXT);
  assert.equal(r.body.items.length, 5);
  const rows = db().prepare('SELECT * FROM cook_unavailability WHERE cook_id = ? ORDER BY date').all(c11.A.id);
  assert.deepEqual(rows.map((x) => x.date), NEXT);
  assert.ok(rows.every((x) => x.processed_at));
  assert.ok(m11.map(reload).every((m) => m.cook_id === c11.H.id));
  for (const x of rows) assert.equal(db().prepare('SELECT COUNT(*) AS n FROM backup_assignment WHERE unavailability_id = ?').get(x.id).n, 1);
});

test('BKP-TC-17 Dates in range accepted', async () => {
  at(THU, '10:00'); // today + 60 = Mon 2027-02-22, + 61 = Tue 2027-02-23
  try {
    assert.equal((await report(c12.K, [THU])).status, 201);
    assert.equal((await report(c12.K, ['2027-02-22'])).status, 201);
    assert.equal((await report(c12.K, ['2027-02-23'])).status, 400);
    assert.equal((await report(c12.K, [WED])).status, 400);
  } finally {
    at(WED, '07:00');
  }
});

test('BKP-TC-18 Withdraw keeps reassignments', async () => {
  const before = m1.map(reload).map((m) => [m.cook_id, m.status]);
  const r = await http.post(api(`/cook/unavailability/${tc01Report.id}/withdraw`), { token: await tokenOf(c1.A) });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'WITHDRAWN');
  assert.deepEqual(m1.map(reload).map((m) => [m.cook_id, m.status]), before);
  assert.equal(isUnavailable(c1.A.id, WED), false);
  assert.doesNotThrow(() => tx.immediate((c) => ord.tryAssign(c, c1.A.id, WED, { forBackup: true, allowAfterCutoff: true })));
});

const m13 = mkMeal(13, c13.A.id, THU);
test('BKP-TC-19 Withdraw restores dates with nothing moved', async () => {
  const r = await report(c13.A, [THU, FRI]);
  const token = await tokenOf(c13.A);
  for (const item of r.body.items) assert.equal((await http.post(api(`/cook/unavailability/${item.id}/withdraw`), { token })).status, 200);
  assert.equal(isUnavailable(c13.A.id, FRI), false);
  assert.equal(reload(m13).cook_id, c13.H.id); // Thursday's moved lunch stays
});

test('BKP-TC-20 Ops manual assign respects capacity', async () => {
  const m = m2.map(reload).find((x) => x.status === 'UNFULFILLED' && !x.settled_at);
  const r = await http.post(api(`/ops/meals/${m.id}/assign`), { token: await tokenOf(ops1), body: { cookId: c2.C.id } });
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'CAPACITY_FULL');
  assert.deepEqual(reload(m), m);
});

test('BKP-TC-21 Ops manual assign respects diet', async () => {
  at(THU, '09:00');
  const r = await http.post(api(`/ops/meals/${jThu.id}/assign`), { token: await tokenOf(ops1), body: { cookId: c4.N.id } });
  assert.equal(r.status, 422);
  assert.equal(r.body.error.code, 'DIET_MISMATCH');
  assert.equal(reload(jThu).status, 'UNFULFILLED');
});

test('BKP-TC-22 Ops manual assign succeeds', async () => {
  at(THU, '09:00');
  db().prepare(`UPDATE meal SET status = 'SKIPPED' WHERE id = ?`).run(jFillThu[0].id); // fixture: J gets room
  const r = await http.post(api(`/ops/meals/${jThu.id}/assign`), { token: await tokenOf(ops1), body: { cookId: c4.J.id } });
  assert.equal(r.status, 200);
  const m = reload(jThu);
  assert.equal(m.cook_id, c4.J.id);
  assert.equal(m.status, 'LOCKED');
  assert.equal(billable({ ...m, status: 'DELIVERED' }), true); // billable again once delivered
  // Closing the NO_BACKUP alert is MOD-12's (slot 13), from meal.reassigned with wasUnfulfilled.
  assert.ok(db().prepare(`SELECT 1 FROM domain_event WHERE type = 'meal.reassigned' AND payload_json LIKE ?`).get(`%"mealId":${jThu.id},%"wasUnfulfilled":true%`));
  at(WED, '07:00');
});

const m14 = mkMeals(14, c14.A.id, WED, 3);
test('BKP-TC-23 Ops reports on cook\'s behalf', async () => {
  const r = await http.post(api(`/ops/cooks/${c14.A.id}/unavailability`), { token: await tokenOf(ops1), body: { dates: [WED], reason: 'GAS_EMPTY' } });
  assert.equal(r.status, 201);
  assert.equal(r.body.moved, 3);
  assert.ok(m14.map(reload).every((m) => m.cook_id === c14.H.id));
  assert.equal(db().prepare('SELECT reported_by FROM cook_unavailability WHERE id = ?').get(r.body.items[0].id).reported_by, ops1.id);
});

const m15 = [mkMeal(15, c15.A.id, THU), mkMeal(15, c15.A.id, NEXT[0])];
test('BKP-TC-24 Deactivating a cook runs backup', async () => {
  const r = await http.post(api(`/admin/users/${c15.A.id}/deactivate`), { token: await tokenOf(ops1), body: { reason: 'Left Dabba' } });
  assert.equal(r.status, 200);
  const rows = db().prepare(`SELECT date, reason, processed_at FROM cook_unavailability WHERE cook_id = ? ORDER BY date`).all(c15.A.id);
  assert.deepEqual(rows.map((x) => [x.date, x.reason]), [[THU, 'DEACTIVATED'], [NEXT[0], 'DEACTIVATED']]);
  assert.ok(m15.map(reload).every((m) => m.cook_id === c15.H.id));
});

test('BKP-TC-25 Drop-out count for last 30 days', async () => {
  at('2026-11-16', '07:00');
  await report(c16.K, ['2026-11-17']);
  at(WED, '07:00');
  await report(c16.K, [THU, FRI, NEXT[0]]);
  const r = await http.get(api(`/ops/cooks/${c16.K.id}/dropouts`), { token: await tokenOf(ops1) });
  assert.equal(r.status, 200);
  assert.equal(r.body.count, 3);
});

test('BKP-TC-26 Subscriber cannot refuse backup', async () => {
  const token = await tokenOf(subJ);
  for (const path of [`/meals/${jWed.id}/refuse`, `/meals/${jWed.id}/refuse-backup`, `/meals/${jWed.id}/backup/refuse`]) {
    assert.equal((await http.post(api(path), { token, body: {} })).status, 404);
  }
});

// ---------------------------------------------------------------------------
// 3.3 Security

test('BKP-TC-27 Cook reports only for self', async () => {
  const r = await report(c12.K, [NEXT[2]], 'OTHER', { cookId: c1.A.id });
  assert.equal(r.status, 201);
  assert.equal(db().prepare('SELECT cook_id FROM cook_unavailability WHERE id = ?').get(r.body.items[0].id).cook_id, c12.K.id);
  assert.equal(isUnavailable(c1.A.id, NEXT[2]), false);
});

test('BKP-TC-28 Backup cook sees only dish and diet', async () => {
  const r = await http.get(api(`/cook/days/${WED}`), { token: await tokenOf(c4.J) });
  assert.equal(r.status, 200);
  const moved = r.body.meals.find((m) => m.code === reload(jWed).code);
  assert.ok(moved);
  assert.deepEqual(moved.diet, JAIN_PEANUT.codes);
  assert.ok(moved.backupFor); // flagged as a backup meal
  const text = JSON.stringify(moved);
  for (const leak of [subJ.name, subJ.phone, 'Desk', 'cookPricePaise', 'currentCookPricePaise', 'mealPricePaise', 'subscriberId', 'lat']) assert.ok(!text.includes(leak), leak);
});

test('BKP-TC-29 Manual assign records who', () => {
  const d = db().prepare(`SELECT * FROM backup_assignment WHERE meal_id = ? AND method = 'OPS_MANUAL'`).get(jThu.id);
  assert.equal(d.decided_by, ops1.id);
  assert.ok(d.decided_at);
  assert.equal(d.backup_cook_id, c4.J.id);
});

// ---------------------------------------------------------------------------
// MOD-06 ORD cases that need the backup run

const m17 = mkMeal(17, c17.A.id, NEXT[0]);
mkMeal(17, c17.F.id, NEXT[0]); // F is full
test('ORD-TC-13 Capacity wins over the lunch guarantee', async () => {
  await report(c17.A, [NEXT[0]]);
  assert.equal(reload(m17).status, 'UNFULFILLED');
  assert.equal(ord.committed(c17.F.id, NEXT[0]), 1); // not over capacity
});

test('ORD-TC-23 Backup ranks by distance first', () => {
  const meal = mkMeal(5, c5.A.id, THU);
  const order = candidatesFor(meal).candidates.filter((c) => !c.dropped).map((c) => c.cookId);
  assert.deepEqual(order.slice(0, 2), [c5.N.id, c5.R.id]); // nearer N (rank 3.9) before R (rank 4.8)
});
