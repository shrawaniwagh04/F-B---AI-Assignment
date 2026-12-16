// CORE-T-07 scheduler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest } from '../harness.js';
import { db } from '../../src/core/db.js';
import * as jobs from '../../src/core/jobs.js';

const t = setupTest({ now: '2026-12-14 17:00' }); // Monday

const runs = (name) =>
  db().prepare('SELECT run_key, status, attempts FROM job_run WHERE job = ? ORDER BY id').all(name).map((r) => ({ ...r }));

test('a daily job runs once at its time and never twice for the same key', async () => {
  const done = [];
  jobs.register({ name: 'daily', schedule: { daily: '18:00' }, run: (ctx) => done.push(ctx.date) });
  await jobs.tick();
  assert.deepEqual(done, []);
  t.clock.set('2026-12-14 18:00');
  await jobs.tick();
  await jobs.tick();
  assert.deepEqual(done, ['2026-12-14']);
  assert.deepEqual(runs('daily'), [{ run_key: 'daily:2026-12-14', status: 'DONE', attempts: 1 }]);
});

test('catch-up after downtime runs each missed day once, oldest first', async () => {
  const done = [];
  jobs.reset();
  jobs.register({ name: 'daily', schedule: { daily: '18:00' }, run: (ctx) => done.push(ctx.date) });
  t.clock.set('2026-12-17 19:00'); // "server was down" Tue and Wed evenings
  await jobs.tick();
  assert.deepEqual(done, ['2026-12-15', '2026-12-16', '2026-12-17']);
  await jobs.tick();
  assert.equal(done.length, 3);
});

test('a job never run before does not replay the past week', async () => {
  const done = [];
  jobs.reset();
  jobs.register({ name: 'fresh', schedule: { daily: '06:00' }, run: (ctx) => done.push(ctx.date) });
  await jobs.tick();
  assert.deepEqual(done, ['2026-12-17']);
});

test('failed runs are retried up to MAX_ATTEMPTS, then left FAILED', async () => {
  let calls = 0;
  jobs.reset();
  jobs.register({
    name: 'flaky',
    schedule: { daily: '06:00' },
    run: () => {
      calls++;
      throw new Error('nope');
    },
  });
  for (let i = 0; i < 5; i++) await jobs.tick();
  assert.equal(calls, jobs.MAX_ATTEMPTS);
  assert.deepEqual(runs('flaky'), [{ run_key: 'flaky:2026-12-17', status: 'FAILED', attempts: 3 }]);
});

test('weekly, monthly, everyMinutes and workingDaysOnly schedules', () => {
  const at = new Date('2026-12-21T05:00:00Z'); // Mon 21 Dec 10:30 IST
  const weekly = jobs.dueOccurrences({ name: 'w', schedule: { weekly: { day: 'MON', time: '10:00' } } }, at);
  assert.deepEqual(weekly.map((o) => o.runKey), ['w:2026-12-14', 'w:2026-12-21']);
  const monthly = jobs.dueOccurrences({ name: 'm', schedule: { monthly: { day: 1, time: '02:00' } } }, new Date('2027-01-03T00:00:00Z'));
  assert.deepEqual(monthly.map((o) => o.runKey), ['m:2027-01']);
  const five = jobs.dueOccurrences({ name: 'f', schedule: { everyMinutes: 5 } }, at);
  assert.deepEqual(five.map((o) => o.runKey), ['f:2026-12-21 10:30']);
  const wd = jobs.dueOccurrences({ name: 'd', workingDaysOnly: true, schedule: { daily: '06:00' } }, at);
  assert.ok(wd.every((o) => !['2026-12-19', '2026-12-20'].includes(o.date)));
  const fromSetting = jobs.dueOccurrences({ name: 's', schedule: { daily: () => '11:00' } }, at);
  assert.equal(fromSetting.length, 7); // today's 11:00 not yet due
});

test('everyTick jobs run every tick; ctx.once gives per-item idempotency', async () => {
  const locked = [];
  jobs.reset();
  jobs.register({
    name: 'lockMeals',
    schedule: { everyTick: true },
    run: async (ctx) => {
      for (const cook of [12, 13]) await ctx.once(`lock:${ctx.date}:cook${cook}`, () => locked.push(cook));
    },
  });
  await jobs.tick();
  await jobs.tick();
  assert.deepEqual(locked, [12, 13]);
});

test('runs interrupted by a crash are marked FAILED and retried', async () => {
  db().prepare("INSERT INTO job_run (job, run_key, status, started_at) VALUES ('x', 'x:1', 'RUNNING', '2026-12-17T00:00:00Z')").run();
  assert.equal(jobs.recoverInterrupted(), 1);
  assert.equal(jobs.claim('x', 'x:1'), true);
  assert.equal(jobs.claim('x', 'x:1'), false); // now RUNNING
});
