// CORE-T-02 db, CORE-T-04 settings, CORE-T-06 bus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setupTest } from '../harness.js';
import { db, tx, migrate, openExtraConnection, appendOnlyTriggersSql } from '../../src/core/db.js';
import * as bus from '../../src/core/bus.js';
import * as settings from '../../src/core/settings.js';

const t = setupTest();

test('foreign keys are on and core tables exist', () => {
  assert.equal(db().prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
  const tables = db().prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name);
  for (const name of ['setting', 'setting_history', 'domain_event', 'job_run', 'notification', 'upload', 'schema_migration']) {
    assert.ok(tables.includes(name), name);
  }
});

test('migrations run once; a second run applies nothing', () => {
  assert.deepEqual(migrate(), []);
});

test('tx.immediate commits, rolls back on throw, joins an outer transaction, refuses async', () => {
  db().exec('CREATE TABLE t_tx (v INTEGER)');
  tx.immediate((c) => c.prepare('INSERT INTO t_tx VALUES (1)').run());
  assert.throws(() =>
    tx.immediate((c) => {
      c.prepare('INSERT INTO t_tx VALUES (2)').run();
      tx.immediate((c2) => c2.prepare('INSERT INTO t_tx VALUES (3)').run()); // nested: same tx
      throw new Error('boom');
    }),
  );
  assert.deepEqual(db().prepare('SELECT v FROM t_tx').all().map((r) => r.v), [1]);
  assert.throws(() => tx.immediate(async () => {}), /synchronous/);
  assert.equal(db().isTransaction, false);
});

test('append-only triggers block UPDATE and DELETE', () => {
  db().exec('CREATE TABLE t_ledger (id INTEGER PRIMARY KEY, v INTEGER)');
  db().exec(appendOnlyTriggersSql('t_ledger'));
  db().prepare('INSERT INTO t_ledger (v) VALUES (1)').run();
  assert.throws(() => db().prepare('UPDATE t_ledger SET v = 2').run(), /append-only/);
  assert.throws(() => db().prepare('DELETE FROM t_ledger').run(), /append-only/);
  // core history tables are append-only too
  bus.publish('test.row', {});
  assert.throws(() => db().prepare('DELETE FROM domain_event').run(), /append-only/);
});

test('"-- @append-only" in a migration file adds the triggers', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dabba-mig-'));
  fs.writeFileSync(path.join(dir, '900_x.sql'), 'CREATE TABLE t_x (v INTEGER);\n-- @append-only t_x\n');
  assert.deepEqual(migrate({ dir }), ['900_x.sql']);
  db().prepare('INSERT INTO t_x VALUES (1)').run();
  assert.throws(() => db().prepare('UPDATE t_x SET v = 2').run(), /append-only/);
  fs.rmSync(dir, { recursive: true });
});

test('BEGIN IMMEDIATE: a second connection cannot write while the first holds the lock', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dabba-lock-')), 'x.sqlite');
  const a = openExtraConnection(file);
  const b = openExtraConnection(file);
  b.exec('PRAGMA busy_timeout = 0');
  a.exec('CREATE TABLE slot (taken INTEGER)');
  tx.immediate(() => {
    assert.throws(() => tx.immediate(() => {}, b), /locked|busy/i);
  }, a);
  a.close();
  b.close();
});

test('bus: handlers run after commit, not on rollback; every event is stored', async () => {
  const seen = [];
  bus.on('test.happened', (e) => seen.push(e.payload.n));
  tx.immediate(() => {
    bus.publish('test.happened', { n: 1 });
    assert.deepEqual(seen, [], 'not before commit');
  });
  assert.deepEqual(seen, [1]);
  assert.throws(() =>
    tx.immediate(() => {
      bus.publish('test.happened', { n: 2 });
      throw new Error('rollback');
    }),
  );
  bus.publish('test.happened', { n: 3 }); // no transaction: at once
  assert.deepEqual(seen, [1, 3]);
  const stored = db().prepare("SELECT payload_json FROM domain_event WHERE type = 'test.happened' ORDER BY id").all();
  assert.deepEqual(stored.map((r) => JSON.parse(r.payload_json).n), [1, 3]);
});

test('bus: a failing handler is logged and does not stop others or undo the work', async () => {
  const seen = [];
  bus.on('test.fail', () => {
    throw new Error('sync fail');
  });
  bus.on('test.fail', async () => {
    throw new Error('async fail');
  });
  bus.on('test.fail', (e) => seen.push(e.id));
  const before = t.logged.length;
  const id = tx.immediate(() => bus.publish('test.fail', {}));
  await bus.drain();
  assert.deepEqual(seen, [id]);
  assert.equal(t.logged.length - before, 2);
});

test('settings: default, typed set with history, change event, list for OPS-S06', () => {
  const changes = [];
  bus.on('setting.changed', (e) => changes.push(e.payload));
  assert.equal(settings.get('cutoff.minutesBeforeCooking'), 15);
  const r = settings.set('cutoff.minutesBeforeCooking', 20, 7);
  assert.deepEqual(r, { key: 'cutoff.minutesBeforeCooking', oldValue: 15, value: 20 });
  assert.equal(settings.get('cutoff.minutesBeforeCooking'), 20);
  assert.deepEqual(changes, [{ key: 'cutoff.minutesBeforeCooking', oldValue: 15, value: 20, by: 7 }]);
  const h = settings.history('cutoff.minutesBeforeCooking');
  assert.equal(h.length, 1);
  assert.equal(h[0].oldValue, null); // no row existed before
  assert.equal(h[0].changedBy, 7);
  const item = settings.list().find((s) => s.key === 'cutoff.minutesBeforeCooking');
  assert.equal(item.value, 20);
  assert.equal(item.default, 15);
  assert.ok(item.description);
});

test('settings: wrong type, out of range and unknown keys are refused', () => {
  assert.throws(() => settings.set('cutoff.minutesBeforeCooking', '20'), { code: 'VALIDATION' });
  assert.throws(() => settings.set('cutoff.minutesBeforeCooking', -1), { code: 'VALIDATION' });
  assert.throws(() => settings.set('cutoff.minutesBeforeCooking', 241), { code: 'VALIDATION' });
  assert.throws(() => settings.get('nope.nothing'), { code: 'NOT_FOUND' });
  assert.throws(() => settings.define({ key: 'bad', type: 'int', default: 1, description: 'x' }));
  settings.define({ key: 'test.mode', type: 'enum', values: ['A', 'B'], default: 'A', description: 'test' });
  settings.define({ key: 'test.at', type: 'time', default: '18:00', description: 'test' });
  settings.define({ key: 'test.keys', type: 'list', values: ['PHONE', 'DEVICE'], default: ['PHONE'], description: 'test' });
  assert.throws(() => settings.set('test.mode', 'C'), { code: 'VALIDATION' });
  assert.throws(() => settings.set('test.at', '25:00'), { code: 'VALIDATION' });
  assert.throws(() => settings.set('test.keys', ['EMAIL']), { code: 'VALIDATION' });
  settings.set('test.keys', ['PHONE', 'DEVICE']);
  assert.deepEqual(settings.get('test.keys'), ['PHONE', 'DEVICE']);
});

test('settings: writeDefaults fills missing keys only', () => {
  const written = settings.writeDefaults();
  assert.ok(!written.includes('cutoff.minutesBeforeCooking')); // already set above
  assert.ok(written.includes('test.mode'));
  assert.equal(settings.get('cutoff.minutesBeforeCooking'), 20);
});
