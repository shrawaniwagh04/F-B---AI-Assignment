// core/settings.js: typed settings with cached reads and history (DESIGN.md Section 5).
//
// Each key is declared once with define() (the key list lives in server/seed/settings.js,
// where every module adds its keys). get() returns the stored value, or the declared
// default when no row exists. set() validates, writes setting + setting_history in one
// transaction and publishes "setting.changed" after commit.

import { db, tx } from './db.js';
import { nowIso, parseHhMm } from './clock.js';
import { publish } from './bus.js';
import { AppError } from './errors.js';

const TYPES = ['int', 'number', 'bool', 'string', 'time', 'enum', 'list', 'json'];
const KEY_RE = /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)+$/;

const schema = new Map(); // key -> definition
let cache = null; // key -> value (loaded lazily)

/**
 * Declare a setting.
 * def: { key, type, default, description, min?, max?, values? (enum / allowed list items),
 *        pattern? (string: regular expression source the value must match) }
 */
export function define(def) {
  const { key, type, description } = def;
  if (!KEY_RE.test(key)) throw new Error(`Setting key must be "<module>.<name>": ${key}`);
  if (!TYPES.includes(type)) throw new Error(`Setting ${key}: unknown type ${type}`);
  if (!description) throw new Error(`Setting ${key}: description is required`);
  const problem = check(def, def.default);
  if (problem) throw new Error(`Setting ${key}: default ${problem}`);
  schema.set(key, Object.freeze({ ...def }));
}

export function defineAll(defs) {
  for (const d of defs) define(d);
}

function check(def, value) {
  switch (def.type) {
    case 'int':
      if (!Number.isInteger(value)) return 'must be a whole number';
      break;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) return 'must be a number';
      break;
    case 'bool':
      if (typeof value !== 'boolean') return 'must be true or false';
      return null;
    case 'string':
      if (typeof value !== 'string') return 'must be text';
      if (def.pattern && !new RegExp(def.pattern).test(value)) return 'wrong format';
      break;
    case 'time':
      try {
        parseHhMm(value);
      } catch {
        return 'must be a time HH:MM';
      }
      return null;
    case 'enum':
      if (!def.values?.includes(value)) return `must be one of ${def.values?.join(', ')}`;
      return null;
    case 'list':
      if (!Array.isArray(value)) return 'must be a list';
      if (def.values && value.some((v) => !def.values.includes(v)))
        return `items must be from ${def.values.join(', ')}`;
      break;
    case 'json':
      try {
        JSON.stringify(value);
      } catch {
        return 'must be JSON';
      }
      return null;
  }
  const size = def.type === 'string' || def.type === 'list' ? value.length : value;
  if (def.min !== undefined && size < def.min) return `must be at least ${def.min}`;
  if (def.max !== undefined && size > def.max) return `must be at most ${def.max}`;
  return null;
}

function load() {
  cache = new Map();
  for (const row of db().prepare('SELECT key, value_json FROM setting').all()) {
    cache.set(row.key, JSON.parse(row.value_json));
  }
}

function definitionOf(key) {
  const def = schema.get(key);
  if (!def) throw new AppError('NOT_FOUND', 404, { key }, `Unknown setting ${key}`);
  return def;
}

/** Current value of a setting. */
export function get(key) {
  const def = definitionOf(key);
  if (!cache) load();
  return cache.has(key) ? cache.get(key) : def.default;
}

/** Validate and store a new value. Returns { key, oldValue, value }. */
export function set(key, value, byUserId = null) {
  const def = definitionOf(key);
  const problem = check(def, value);
  if (problem) throw new AppError('VALIDATION', 400, { key, problems: [{ field: 'value', issue: problem }] });
  const result = tx.immediate((conn) => {
    const at = nowIso();
    const row = conn.prepare('SELECT value_json FROM setting WHERE key = ?').get(key);
    const oldJson = row ? row.value_json : JSON.stringify(def.default);
    const newJson = JSON.stringify(value);
    conn
      .prepare(
        `INSERT INTO setting (key, value_json, updated_at, updated_by) VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json,
           updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      )
      .run(key, newJson, at, byUserId);
    conn
      .prepare(
        'INSERT INTO setting_history (key, old_json, new_json, changed_at, changed_by) VALUES (?, ?, ?, ?, ?)',
      )
      .run(key, row ? row.value_json : null, newJson, at, byUserId);
    publish('setting.changed', { key, oldValue: JSON.parse(oldJson), value, by: byUserId }, conn);
    // Drop the cache before commit, so setting.changed listeners (run after commit) read the new value.
    cache = null;
    return { key, oldValue: JSON.parse(oldJson), value };
  });
  cache = null; // and again, in case a read inside the transaction refilled it
  return result;
}

/** Write the default of every declared key that has no row yet (seed). Returns keys written. */
export function writeDefaults() {
  const written = [];
  tx.immediate((conn) => {
    const at = nowIso();
    const ins = conn.prepare(
      'INSERT INTO setting (key, value_json, updated_at, updated_by) VALUES (?, ?, ?, NULL) ON CONFLICT(key) DO NOTHING',
    );
    for (const def of schema.values()) {
      if (ins.run(def.key, JSON.stringify(def.default), at).changes) written.push(def.key);
    }
  });
  cache = null;
  return written;
}

/** Every declared setting with its current value, for the Ops settings screen (OPS-S06). */
export function list() {
  if (!cache) load();
  return [...schema.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((def) => ({
      key: def.key,
      type: def.type,
      value: cache.has(def.key) ? cache.get(def.key) : def.default,
      default: def.default,
      description: def.description,
      ...(def.min !== undefined && { min: def.min }),
      ...(def.max !== undefined && { max: def.max }),
      ...(def.values && { values: def.values }),
    }));
}

/** Change history of one key, newest first. */
export function history(key) {
  definitionOf(key);
  return db()
    .prepare(
      'SELECT key, old_json, new_json, changed_at, changed_by FROM setting_history WHERE key = ? ORDER BY id DESC',
    )
    .all(key)
    .map((r) => ({
      key: r.key,
      oldValue: r.old_json === null ? null : JSON.parse(r.old_json),
      value: JSON.parse(r.new_json),
      changedAt: r.changed_at,
      changedBy: r.changed_by,
    }));
}

/** Forget the cache (after the database is swapped, e.g. in tests). */
export function clearCache() {
  cache = null;
}

/** Remove all definitions (tests). */
export function resetSchema() {
  schema.clear();
  cache = null;
}

export const settings = { define, defineAll, get, set, writeDefaults, list, history, clearCache, resetSchema };
export default settings;
