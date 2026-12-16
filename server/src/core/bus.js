// core/bus.js: in-process publish/subscribe (DESIGN.md Section 6.1).
//
// - publish() writes the event to domain_event at once, inside the caller's
//   transaction if one is open, so the record and the change commit or roll back together.
// - Handlers run only after that transaction commits (or at once if there is none).
//   On rollback the event is dropped.
// - A failing handler is logged and does not undo the publisher's work or stop other handlers.

import { db, afterCommit } from './db.js';
import { nowIso } from './clock.js';

const handlers = new Map(); // type -> [{ name, fn }]
const pending = new Set(); // promises of async handlers still running
let logError = (msg, err) => console.error(msg, err);

/** Subscribe. `type` may be "*" for every event. Returns an unsubscribe function. */
export function on(type, fn, name = fn.name || 'anonymous') {
  if (!handlers.has(type)) handlers.set(type, []);
  const entry = { name, fn };
  handlers.get(type).push(entry);
  return () => {
    const list = handlers.get(type) ?? [];
    const i = list.indexOf(entry);
    if (i >= 0) list.splice(i, 1);
  };
}

/** Publish an event. Returns the domain_event id. */
export function publish(type, payload = {}, conn = db()) {
  const createdAt = nowIso();
  const { lastInsertRowid } = conn
    .prepare('INSERT INTO domain_event (type, payload_json, created_at) VALUES (?, ?, ?)')
    .run(type, JSON.stringify(payload), createdAt);
  const event = { id: Number(lastInsertRowid), type, payload, createdAt };
  afterCommit(() => dispatch(event), conn);
  return event.id;
}

function dispatch(event) {
  const list = [...(handlers.get(event.type) ?? []), ...(handlers.get('*') ?? [])];
  for (const { name, fn } of list) {
    try {
      const result = fn(event);
      if (result && typeof result.then === 'function') {
        const p = result
          .catch((err) => logError(`[bus] handler ${name} failed for ${event.type}#${event.id}`, err))
          .finally(() => pending.delete(p));
        pending.add(p);
      }
    } catch (err) {
      logError(`[bus] handler ${name} failed for ${event.type}#${event.id}`, err);
    }
  }
}

/** Wait until every async handler started so far has finished (tests, shutdown). */
export async function drain() {
  while (pending.size) await Promise.allSettled([...pending]);
}

/** Remove all handlers (tests). */
export function reset() {
  handlers.clear();
  pending.clear();
}

/** Replace the error logger (tests). */
export function setErrorLogger(fn) {
  logError = fn;
}

export const bus = { on, publish, drain, reset, setErrorLogger };
export default bus;
