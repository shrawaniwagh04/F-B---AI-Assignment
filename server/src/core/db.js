// core/db.js: SQLite through node:sqlite, transactions, migrations, append-only triggers.
// DESIGN.md Section 3. node:sqlite is synchronous: every check-then-write runs inside
// tx.immediate(), which takes the write lock first (BEGIN IMMEDIATE).

import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nowIso } from './clock.js';

export const MIGRATIONS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../migrations');

let current = null;

/** Open a database (file path or ":memory:") and make it the current one. */
export function openDb(file = ':memory:') {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const conn = new DatabaseSync(file);
  conn.exec('PRAGMA foreign_keys = ON');
  conn.exec('PRAGMA busy_timeout = 5000');
  if (file !== ':memory:') conn.exec('PRAGMA journal_mode = WAL');
  current = conn;
  return conn;
}

/** A second connection to the same file, for concurrency tests. Does not change the current one. */
export function openExtraConnection(file) {
  const conn = new DatabaseSync(file);
  conn.exec('PRAGMA foreign_keys = ON');
  conn.exec('PRAGMA busy_timeout = 5000');
  return conn;
}

/** The current connection. */
export function db() {
  if (!current) throw new Error('Database is not open: call openDb() first');
  return current;
}

export function closeDb() {
  if (current?.isOpen) current.close();
  current = null;
}

// ---------------------------------------------------------------------------
// Transactions

const commitHooks = new WeakMap(); // connection -> [fn] to run after the outermost commit

/**
 * Run code after the current transaction commits, or now if none is open.
 * Dropped if the transaction rolls back. Used by core/bus.js.
 */
export function afterCommit(fn, conn = db()) {
  if (!conn.isTransaction) return void fn();
  let list = commitHooks.get(conn);
  if (!list) commitHooks.set(conn, (list = []));
  list.push(fn);
}

function runImmediate(fn, conn) {
  // Nested call: join the outer transaction.
  if (conn.isTransaction) return guardSync(fn(conn));
  conn.exec('BEGIN IMMEDIATE');
  let result;
  try {
    result = guardSync(fn(conn));
    conn.exec('COMMIT');
  } catch (err) {
    if (conn.isTransaction) conn.exec('ROLLBACK');
    commitHooks.delete(conn);
    throw err;
  }
  const hooks = commitHooks.get(conn) ?? [];
  commitHooks.delete(conn);
  for (const hook of hooks) hook();
  return result;
}

function guardSync(result) {
  if (result && typeof result.then === 'function') {
    throw new Error('tx.immediate() needs a synchronous function: do not await inside a transaction');
  }
  return result;
}

export const tx = {
  /** BEGIN IMMEDIATE … COMMIT; rolls back on throw. Returns fn's result. */
  immediate(fn, conn = db()) {
    return runImmediate(fn, conn);
  },
};

// ---------------------------------------------------------------------------
// Append-only tables (ledger_entry, meal_change, rider_action, …)

/** SQL for triggers that refuse UPDATE and DELETE on `table`. */
export function appendOnlyTriggersSql(table) {
  if (!/^[a-z_][a-z0-9_]*$/.test(table)) throw new Error(`Bad table name: ${table}`);
  return `
CREATE TRIGGER IF NOT EXISTS ${table}_no_update BEFORE UPDATE ON ${table}
BEGIN SELECT RAISE(ABORT, '${table} is append-only'); END;
CREATE TRIGGER IF NOT EXISTS ${table}_no_delete BEFORE DELETE ON ${table}
BEGIN SELECT RAISE(ABORT, '${table} is append-only'); END;`;
}

// ---------------------------------------------------------------------------
// Migrations
//
// Files NNN_name.sql in MIGRATIONS_DIR run once each, in file-name order, each in its
// own transaction. A line "-- @append-only <table>" adds the no-update/no-delete
// triggers for that table after the file's SQL.

const APPEND_ONLY_RE = /^--\s*@append-only\s+([a-z_][a-z0-9_]*)\s*$/gm;

export function migrate({ dir = MIGRATIONS_DIR, conn = db(), log = () => {} } = {}) {
  conn.exec(`CREATE TABLE IF NOT EXISTS schema_migration (
    name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`);
  const done = new Set(conn.prepare('SELECT name FROM schema_migration').all().map((r) => r.name));
  const files = fs
    .readdirSync(dir)
    .filter((f) => /^\d{3}_[\w-]+\.sql$/.test(f))
    .sort();
  const applied = [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    const triggers = [...sql.matchAll(APPEND_ONLY_RE)].map((m) => appendOnlyTriggersSql(m[1])).join('\n');
    tx.immediate(() => {
      conn.exec(sql);
      if (triggers) conn.exec(triggers);
      conn.prepare('INSERT INTO schema_migration (name, applied_at) VALUES (?, ?)').run(file, nowIso());
    }, conn);
    applied.push(file);
    log(`migrated ${file}`);
  }
  return applied;
}
