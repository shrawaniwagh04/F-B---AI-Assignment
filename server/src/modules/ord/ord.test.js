// MOD-06 ORD tests, from modules/MOD-06-daily-orders-capacity/test-cases.md (ORD-TC-01 – TC-27).
// Clock: Thursday 2026-12-31 12:00 IST unless stated. cook3: capacity 3, start 09:00 (cut-off 08:45).
// This file uses a database file (not :memory:) so concurrency cases can open extra connections.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setupTest, startHttp, factories, login } from '../../../test/harness.js';
import { db, tx, openExtraConnection } from '../../core/db.js';
import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { tick } from '../../core/jobs.js';
import * as cookService from '../cook/service.js';
import { setRatingStats } from '../rat/stub.js';
import { setDiet } from '../sub/service.js';
import { ord } from './service.js';
import { computeAll, rebuildRanking, rankScore } from './rank.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dabba-ord-'));
const dbFile = path.join(dir, 'ord.sqlite');
const t = setupTest({ now: '2026-12-31 12:00', dbPath: dbFile });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;
const at = (date, time) => t.clock.set(`${date} ${time}`);
const MON = '2027-01-04';
const TUE = '2027-01-05';

const K = { lat: 18.5204, lng: 73.8567 };
const tokenOf = async (u) => (await login(http, u)).token;
const cook3 = factories.build('cook', { ...K, mealsPerDay: 3, priceRupees: 100 });
const cook3Token = await tokenOf(cook3);
// Menu for the week of 4 Jan, so the cook's day shows the dish.
cookService.saveMenu(cook3.id, MON, [0, 1, 2, 3, 4].map((i) => ({ date: calendar.addDays(MON, i), dishName: `Dish ${i + 1}`, description: null })));
cookService.publishMenu(cook3.id, MON);

function subscriber(diet) {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  if (diet) setDiet(u.id, { codes: diet, note: diet.includes('PEANUT') ? 'no peanut oil either' : null });
  return u;
}
const sub1 = subscriber(['PEANUT']);
const sub2 = subscriber(['JAIN']);
const sub3 = subscriber();
const sub4 = subscriber();
const subs = {};

/** A meal through the trial path (assignMeal), for capacity checks. */
function assign(cookId, date, subscriberId = subscriber().id, conn) {
  const addressId = factories.build('address', { userId: subscriberId, ...K }).id;
  return tx.immediate(
    (c) => ord.assignMeal(c, { subscriberId, cookId, date, addressId, price: cookService.priceSplit(10000) }),
    conn,
  );
}
const statusOf = (id) => ord.mealById(id).status;

// ---------------------------------------------------------------------------
// 3.1 Acceptance criteria

test('ORD-TC-01 One meal per working day on activation', () => {
  subs.sub1 = factories.build('subscription', { cookId: cook3.id, ownerId: sub1.id, startDate: '2027-01-01' });
  const meals = ord.meals({ subscriptionId: subs.sub1.subscriptionId });
  assert.equal(meals.length, 21);
  for (const m of meals) assert.ok(calendar.isWorkingDay(m.date), m.date);
  for (const d of ['2027-01-02', '2027-01-03', '2027-01-09', '2027-01-10']) assert.ok(!meals.some((m) => m.date === d));
  assert.ok(meals.every((m) => m.status === 'SCHEDULED'));
});

test('ORD-TC-02 Meal copies its snapshot', () => {
  const m = ord.mealOf(sub1.id, MON);
  assert.equal(m.subscriber_id, sub1.id);
  assert.equal(m.cook_id, cook3.id);
  assert.equal(m.original_cook_id, cook3.id);
  assert.ok(m.delivery_address_id);
  assert.deepEqual(JSON.parse(m.diet_snapshot_json), { codes: ['PEANUT'], note: 'no peanut oil either' });
  assert.deepEqual([m.cook_price_paise, m.commission_paise, m.meal_price_paise, m.current_cook_price_paise], [10000, 1000, 11000, 10000]);
  assert.equal(m.cutoff_at, '2027-01-04T03:15:00.000Z');
  assert.match(m.code, /^[0-9A-Z]{4}-\d{4}$/);
});

test('ORD-TC-03 Capacity never exceeded across all entry points', async () => {
  // A cook of its own so cook3's Monday stays clean for TC-05 – TC-07.
  const c = factories.build('cook', { ...K, mealsPerDay: 3 });
  const a = factories.build('subscription', { cookId: c.id });
  const b = factories.build('subscription', { cookId: c.id });
  factories.build('subscription', { cookId: c.id });
  assert.equal(ord.committed(c.id, MON), 3);
  // trial
  assert.throws(() => assign(c.id, MON, sub4.id), { code: 'CAPACITY_FULL' });
  // undo-skip of a meal whose slot was taken
  const ma = ord.mealOf(a.ownerId, MON);
  ord.transition(ma.id, 'SKIPPED', { source: 'CHG' });
  assign(c.id, MON);
  assert.throws(() => tx.immediate((conn) => ord.reschedule(conn, ma.id)), { code: 'CAPACITY_FULL' });
  // resume of a paused meal
  const mb = ord.mealOf(b.ownerId, MON);
  ord.transition(mb.id, 'PAUSED', { source: 'CHG' });
  assign(c.id, MON);
  assert.throws(() => tx.immediate((conn) => ord.reschedule(conn, mb.id)), { code: 'CAPACITY_FULL' });
  // backup from another cook
  const other = factories.build('cook', { ...K });
  const elsewhere = factories.build('meal', { cookId: other.id, date: MON });
  assert.throws(() => tx.immediate((conn) => ord.moveToCook(conn, elsewhere.id, c.id)), { code: 'CAPACITY_FULL' });
  assert.equal(ord.committed(c.id, MON), 3);
});

test('ORD-TC-04 Race for the last slot', async () => {
  const c = factories.build('cook', { ...K, mealsPerDay: 3 });
  assign(c.id, TUE);
  assign(c.id, TUE);
  const people = Array.from({ length: 10 }, () => subscriber());
  const conns = people.map(() => openExtraConnection(dbFile));
  try {
    const results = await Promise.all(
      people.map(async (p, i) => {
        try {
          assign(c.id, TUE, p.id, conns[i]);
          return 'ok';
        } catch (err) {
          return err.code;
        }
      }),
    );
    assert.equal(results.filter((r) => r === 'ok').length, 1);
    assert.equal(results.filter((r) => r === 'CAPACITY_FULL').length, 9);
    assert.equal(ord.committed(c.id, TUE), 3);
  } finally {
    for (const conn of conns) conn.close();
  }
});

test('ORD-TC-05 Lock at cut-off', async () => {
  subs.sub2 = factories.build('subscription', { cookId: cook3.id, ownerId: sub2.id, startDate: '2027-01-01' });
  subs.sub3 = factories.build('subscription', { cookId: cook3.id, ownerId: sub3.id, startDate: '2027-01-01' });
  const ids = [sub1, sub2, sub3].map((u) => ord.mealOf(u.id, MON).id);
  at(MON, '08:44');
  await tick();
  assert.deepEqual(ids.map(statusOf), ['SCHEDULED', 'SCHEDULED', 'SCHEDULED']);
  at(MON, '08:45');
  await tick();
  assert.deepEqual(ids.map(statusOf), ['LOCKED', 'LOCKED', 'LOCKED']);
});

test('ORD-TC-06 Cook sees final list with diet notes', async () => {
  at(MON, '09:00');
  const r = await http.get(api(`/cook/days/${MON}`), { token: cook3Token });
  assert.equal(r.status, 200);
  assert.equal(r.body.final, true);
  assert.equal(r.body.toCook, 3);
  assert.equal(r.body.dish, 'Dish 1');
  const groups = Object.fromEntries(r.body.dietGroups.map((g) => [g.codes.join('+') || 'none', g.count]));
  assert.deepEqual(groups, { PEANUT: 1, 'JAIN+VEG': 1, none: 1 });
  assert.equal(r.body.meals.length, 3);
  assert.ok(r.body.meals.some((m) => m.note === 'no peanut oil either'));
});

test('ORD-TC-07 Ready records handover time', async () => {
  at(MON, '12:10');
  const before = db().prepare(`SELECT COUNT(*) AS n FROM meal_event WHERE to_status = 'READY'`).get().n;
  const r = await http.post(api(`/cook/days/${MON}/ready`), { token: cook3Token, body: {} });
  assert.equal(r.status, 200);
  assert.equal(r.body.ready.length, 3);
  for (const u of [sub1, sub2, sub3]) {
    const m = ord.mealOf(u.id, MON);
    assert.equal(m.status, 'READY');
    assert.equal(m.ready_at, '2027-01-04T06:40:00.000Z'); // 12:10 IST
  }
  assert.equal(db().prepare(`SELECT COUNT(*) AS n FROM meal_event WHERE to_status = 'READY'`).get().n, before + 3);
  // Only on the meal's own day.
  const tue = await http.post(api(`/cook/days/${TUE}/ready`), { token: cook3Token, body: {} });
  assert.equal(tue.status, 409);
});

test('ORD-TC-08 Rating raises rank; new cook still listed', () => {
  at('2026-12-31', '12:00');
  const cookA = factories.build('cook', { ...K });
  const cookB = factories.build('cook', { ...K });
  const cookC = factories.build('cook', { ...K });
  const yearAgo = '2025-12-31T06:30:00.000Z';
  db().prepare('UPDATE cook_profile SET joined_at = ? WHERE user_id IN (?, ?)').run(yearAgo, cookA.id, cookB.id);
  db().prepare('UPDATE cook_profile SET joined_at = ? WHERE user_id = ?').run('2026-12-26T06:30:00.000Z', cookC.id);
  // Ratings stand-in until RAT (slot 12): A 4.8 × 20, B 3.9 × 20, C none.
  const stats = { [cookA.id]: { count: 20, sum: 96 }, [cookB.id]: { count: 20, sum: 78 } };
  setRatingStats((id) => stats[id] ?? null);
  try {
    rebuildRanking();
    const rows = Object.fromEntries(computeAll().map((r) => [r.cookId, r]));
    assert.ok(rankScore(cookA.id) > rankScore(cookB.id));
    assert.ok(rows[cookC.id].score >= rows[cookC.id].mean, 'new cook at least at the mean');
    assert.ok(rows[cookC.id].boostPart > 0);
    assert.equal(rows[cookA.id].boostPart, 0);
    subs.rankCooks = { cookA, cookB, cookC };
  } finally {
    setRatingStats(null);
  }
});

// ---------------------------------------------------------------------------
// 3.2 Rules, decisions and edge cases

test('ORD-TC-09 Late-cancelled meal still counts as committed', () => {
  const c = factories.build('cook', { ...K, mealsPerDay: 3 });
  for (const status of ['LOCKED', 'LOCKED', 'CANCELLED_LATE']) factories.build('meal', { cookId: c.id, date: '2027-01-06', status });
  assert.equal(ord.committed(c.id, '2027-01-06'), 3);
  assert.throws(() => assign(c.id, '2027-01-06'), { code: 'CAPACITY_FULL' });
});

test('ORD-TC-10 Skipped and paused meals free capacity', () => {
  const c = factories.build('cook', { ...K, mealsPerDay: 3 });
  for (const status of ['SCHEDULED', 'SCHEDULED', 'SKIPPED']) factories.build('meal', { cookId: c.id, date: '2027-01-06', status });
  assert.equal(ord.committed(c.id, '2027-01-06'), 2);
  assign(c.id, '2027-01-06');
  assert.equal(ord.committed(c.id, '2027-01-06'), 3);
});

test('ORD-TC-11 Ops cannot add to a full cook', () => {
  const c = factories.build('cook', { ...K, mealsPerDay: 1 });
  assign(c.id, '2027-01-06');
  const elsewhere = factories.build('meal', { cookId: factories.build('cook', { ...K }).id, date: '2027-01-06' });
  for (const opts of [{ source: 'OPS', method: 'MANUAL' }, { source: 'OPS', force: true, skipCapacity: true, allowOverCapacity: true }]) {
    assert.throws(() => tx.immediate((conn) => ord.moveToCook(conn, elsewhere.id, c.id, opts)), { code: 'CAPACITY_FULL' });
  }
  assert.throws(() => tx.immediate((conn) => ord.tryAssign(conn, c.id, '2027-01-06', { skipCapacity: true, force: true })), { code: 'CAPACITY_FULL' });
});

test('ORD-TC-12 List does not grow after lock except by backup', () => {
  const c = factories.build('cook', { ...K, mealsPerDay: 3 });
  at('2027-01-01', '12:00');
  factories.build('subscription', { cookId: c.id });
  factories.build('subscription', { cookId: c.id });
  at(MON, '09:00');
  const late = factories.build('subscription', { cookId: c.id });
  assert.equal(ord.meals({ subscriptionId: late.subscriptionId })[0].date, TUE, 'starts with the next unlocked day');
  const elsewhere = factories.build('meal', { cookId: factories.build('cook', { ...K }).id, date: MON });
  const moved = tx.immediate((conn) => ord.moveToCook(conn, elsewhere.id, c.id, { method: 'AUTO' }));
  assert.equal(moved.cook_id, c.id);
  assert.equal(ord.committed(c.id, MON), 3);
  at('2026-12-31', '12:00');
});

test('ORD-TC-13 Capacity wins over the lunch guarantee', { todo: 'backup run is MOD-07 BKP (slot 7); see bkp.test.js' }, () => {});

test('ORD-TC-14 Public holidays still have meals', () => {
  assert.ok(ord.mealOf(sub1.id, '2027-01-26'), 'Republic Day is a working day (D-16)');
});

test('ORD-TC-15 Illegal status change refused', () => {
  const c = factories.build('cook', { ...K });
  const m = factories.build('meal', { cookId: c.id, date: '2027-01-06', status: 'DELIVERED' });
  assert.throws(() => ord.transition(m.id, 'SKIPPED', { source: 'CHG' }), { code: 'INVALID_STATE', status: 409 });
  assert.equal(statusOf(m.id), 'DELIVERED');
});

test('ORD-TC-16 Every status write goes through ORD', () => {
  const c = factories.build('cook', { ...K });
  const rider = factories.build('user', { role: 'RIDER' });
  const m = factories.build('meal', { cookId: c.id, date: '2027-01-06' });
  const path = [['LOCKED', null, 'ORD'], ['READY', c.id, 'ORD'], ['OUT_FOR_DELIVERY', rider.id, 'DLV'], ['DELIVERED', rider.id, 'DLV']];
  for (const [to, actorId, source] of path) ord.transition(m.id, to, { actorId, source });
  const events = ord.events(m.id).slice(1); // the first is the fixture's creation
  assert.deepEqual(events.map((e) => [e.from_status, e.to_status, e.actor_id, e.source]), [
    ['SCHEDULED', 'LOCKED', null, 'ORD'],
    ['LOCKED', 'READY', c.id, 'ORD'],
    ['READY', 'OUT_FOR_DELIVERY', rider.id, 'DLV'],
    ['OUT_FOR_DELIVERY', 'DELIVERED', rider.id, 'DLV'],
  ]);
  assert.ok(events.every((e) => e.at));
});

test('ORD-TC-17 Server down over cut-off', async () => {
  const ids = [sub1, sub2, sub3].map((u) => ord.mealOf(u.id, TUE).id);
  at(TUE, '08:00');
  at(TUE, '10:00'); // no tick in between
  await tick();
  assert.deepEqual(ids.map(statusOf), ['LOCKED', 'LOCKED', 'LOCKED']);
  const runs = db().prepare(`SELECT run_key, status FROM job_run WHERE job = 'ord.lockMeals' AND run_key LIKE ?`).all('%2027-01-05 10:00');
  assert.deepEqual(runs.map((r) => r.status), ['DONE']);
});

test('ORD-TC-18 Job does not run twice', async () => {
  at(TUE, '10:00');
  const before = db().prepare(`SELECT COUNT(*) AS n FROM meal_event WHERE to_status = 'LOCKED'`).get().n;
  await tick();
  await tick();
  assert.equal(db().prepare(`SELECT COUNT(*) AS n FROM meal_event WHERE to_status = 'LOCKED'`).get().n, before);
  assert.equal(db().prepare(`SELECT COUNT(*) AS n FROM job_run WHERE job = 'ord.lockMeals' AND run_key LIKE '%2027-01-05 10:00'`).get().n, 1);
});

test("ORD-TC-19 Start time change keeps today's cut-off", async () => {
  at('2026-12-31', '12:00');
  const c = factories.build('cook', { ...K, mealsPerDay: 3 });
  const s = factories.build('subscription', { cookId: c.id });
  at(MON, '07:00');
  const r = await http.put(api('/cook/profile'), { token: await tokenOf(c), body: { cookingStartTime: '10:00' } });
  assert.equal(r.status, 200);
  assert.equal(ord.mealOf(s.ownerId, MON).cutoff_at, '2027-01-04T03:15:00.000Z'); // 08:45
  assert.equal(ord.mealOf(s.ownerId, TUE).cutoff_at, '2027-01-05T04:15:00.000Z'); // 09:45
});

test('ORD-TC-20 Live forecast before lock', async () => {
  at(MON, '12:00');
  const r = await http.get(api(`/cook/days?from=${TUE}&to=2027-01-08`), { token: cook3Token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.items.map((d) => d.date), [TUE, '2027-01-06', '2027-01-07', '2027-01-08']);
  assert.equal(r.body.items[0].final, false);
  assert.equal(r.body.items[0].toCook, 3);
});

test('ORD-TC-21 Capacity is per day', () => {
  at('2026-12-31', '12:00');
  const c = factories.build('cook', { ...K, mealsPerDay: 3 });
  let n = 0;
  for (const d of calendar.workingDays('2027-01-11', '2027-01-15')) for (let i = 0; i < 3; i++) (assign(c.id, d), n++);
  assert.equal(n, 15);
});

test('ORD-TC-22 Ranking weights are settings', () => {
  const { cookC } = subs.rankCooks;
  settings.set('ord.rank.newCookBoost', 0);
  try {
    const row = computeAll().find((r) => r.cookId === cookC.id);
    assert.equal(row.boostPart, 0);
    assert.equal(row.score, row.mean);
    assert.equal(rankScore(cookC.id), row.score, 'cache rebuilt on the setting change');
  } finally {
    settings.set('ord.rank.newCookBoost', 0.5);
  }
});

test('ORD-TC-23 Backup ranks by distance first', { todo: 'backup order is MOD-07 BKP (slot 7); see bkp.test.js' }, () => {});

// ---------------------------------------------------------------------------
// 3.3 Security

test('ORD-TC-24 Cook sees only own meals, no personal data', async () => {
  const { cookA } = subs.rankCooks;
  const other = await http.get(api(`/cook/days/${MON}`), { token: await tokenOf(cookA) });
  assert.equal(other.status, 200);
  assert.equal(other.body.meals.length, 0, "the route only ever reads the caller's own meals");
  const own = await http.get(api(`/cook/days/${MON}`), { token: cook3Token });
  const text = JSON.stringify(own.body);
  for (const u of [sub1, sub2, sub3]) {
    assert.ok(!text.includes(u.name));
    assert.ok(!text.includes(u.phone));
  }
  assert.doesNotMatch(text, /address|lat|lng|subscriber/i);
  assert.deepEqual(Object.keys(own.body.meals[0]).sort(), ['backupFor', 'code', 'diet', 'note', 'readyAt', 'status']);
});

test('ORD-TC-25 Subscriber sees only own (and group) meals', async () => {
  const r = await http.get(api(`/meals?from=${MON}&to=2027-01-08`), { token: await tokenOf(sub2) });
  assert.equal(r.status, 200);
  assert.ok(r.body.items.length > 0);
  assert.ok(r.body.items.every((m) => m.subscriberId === sub2.id));
  assert.ok(r.body.items.every((m) => 'cutoffAt' in m && 'canChange' in m));
});

test('ORD-TC-26 Capacity check inside the same transaction', () => {
  const c = factories.build('cook', { ...K, mealsPerDay: 1 });
  // Everyone's address exists before the lock is taken (fixtures write on the main connection).
  const people = [subscriber(), subscriber(), subscriber()].map((u) => ({ id: u.id, addressId: factories.build('address', { userId: u.id, ...K }).id }));
  const put = (p, conn) =>
    tx.immediate((x) => ord.assignMeal(x, { subscriberId: p.id, cookId: c.id, date: '2027-01-07', addressId: p.addressId, price: cookService.priceSplit(10000) }), conn);
  const a = openExtraConnection(dbFile);
  const b = openExtraConnection(dbFile);
  b.exec('PRAGMA busy_timeout = 0');
  try {
    // A has counted (0 committed) but not inserted yet: it holds the write lock.
    a.exec('BEGIN IMMEDIATE');
    assert.equal(ord.committed(c.id, '2027-01-07', a), 0);
    // B cannot even start its check until A finishes.
    assert.throws(() => put(people[1], b), /locked|busy/i);
    put(people[0], a); // joins A's open transaction
    a.exec('COMMIT');
    assert.throws(() => put(people[2], b), { code: 'CAPACITY_FULL' });
    assert.equal(ord.committed(c.id, '2027-01-07'), 1);
  } finally {
    if (a.isTransaction) a.exec('ROLLBACK');
    a.close();
    b.close();
  }
});

test('ORD-TC-27 Ranking setting changes record who', () => {
  const ops = factories.build('user', { role: 'OPS' });
  settings.set('ord.rank.priorWeight', 6, ops.id);
  const row = db().prepare(`SELECT updated_by, updated_at FROM setting WHERE key = 'ord.rank.priorWeight'`).get();
  assert.equal(row.updated_by, ops.id);
  assert.ok(row.updated_at);
  settings.set('ord.rank.priorWeight', 5, ops.id);
});
