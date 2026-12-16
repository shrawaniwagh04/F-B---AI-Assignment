// core/notify.js: in-app notification feed (DESIGN.md Section 7) and dev OTP delivery.
//
// The delivery channel (push, SMS, WhatsApp) is not decided (requirement.md Section 8);
// this is the single place a channel can be added later without changing modules.

import { Router } from 'express';
import { db } from './db.js';
import { nowIso } from './clock.js';
import { auth } from './auth.js';
import { AppError, validate } from './errors.js';

let otpSender = (phone, code) => console.log(`[DEV OTP] ${phone}: ${code}`);

/** Send a one-time code. Development: printed to the server log (Q-36 default). */
export function sendOtp(phone, code) {
  otpSender(phone, code);
}

/** Replace the OTP sender (an SMS provider later; tests capture codes). */
export function setOtpSender(fn) {
  otpSender = fn;
}

function toDto(r) {
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    body: r.body,
    refType: r.ref_type,
    refId: r.ref_id,
    createdAt: r.created_at,
    readAt: r.read_at,
  };
}

/**
 * Add a notification to a user's feed. Works inside the caller's transaction.
 * n: { kind, title, body?, refType?, refId? }. Returns the new id.
 */
export function send(userId, { kind, title, body = '', refType = null, refId = null }, conn = db()) {
  if (!Number.isInteger(userId)) throw new TypeError('userId must be an integer');
  if (!kind || !title) throw new TypeError('kind and title are required');
  const { lastInsertRowid } = conn
    .prepare(
      'INSERT INTO notification (user_id, kind, title, body, ref_type, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(userId, kind, title, body, refType, refId === null ? null : String(refId), nowIso());
  return Number(lastInsertRowid);
}

/** A user's feed, newest first. Cursor paging by id: { items, nextCursor, unreadCount }. */
export function listFor(userId, { limit = 50, cursor = null, unreadOnly = false } = {}) {
  const lim = Math.min(Math.max(limit, 1), 100);
  const rows = db()
    .prepare(
      `SELECT * FROM notification WHERE user_id = ?
         AND (? IS NULL OR id < ?) AND (? = 0 OR read_at IS NULL)
       ORDER BY id DESC LIMIT ?`,
    )
    .all(userId, cursor, cursor, unreadOnly ? 1 : 0, lim + 1);
  const items = rows.slice(0, lim).map(toDto);
  const unreadCount = db()
    .prepare('SELECT COUNT(*) AS n FROM notification WHERE user_id = ? AND read_at IS NULL')
    .get(userId).n;
  return { items, nextCursor: rows.length > lim ? items.at(-1).id : null, unreadCount };
}

/** Mark one notification read. Only its owner may (404 otherwise, so ids do not leak). */
export function markRead(userId, id) {
  const row = db().prepare('SELECT * FROM notification WHERE id = ? AND user_id = ?').get(id, userId);
  if (!row) throw new AppError('NOT_FOUND', 404, {}, 'Notification not found');
  if (!row.read_at) {
    db().prepare('UPDATE notification SET read_at = ? WHERE id = ?').run(nowIso(), id);
    row.read_at = nowIso();
  }
  return toDto(row);
}

export function markAllRead(userId) {
  return db()
    .prepare('UPDATE notification SET read_at = ? WHERE user_id = ? AND read_at IS NULL')
    .run(nowIso(), userId).changes;
}

const listQuery = {
  limit: { type: 'int', min: 1, max: 100 },
  cursor: { type: 'int', min: 1 },
  unreadOnly: { type: 'bool' },
};

/** Routes under /api/v1: GET /me/notifications, POST /me/notifications/:id/read, POST /me/notifications/read-all. */
export function notificationRoutes() {
  const r = Router();
  r.get('/me/notifications', auth(), (req, res) => {
    const q = {};
    if (req.query.limit !== undefined) q.limit = Number(req.query.limit);
    if (req.query.cursor !== undefined) q.cursor = Number(req.query.cursor);
    if (req.query.unreadOnly !== undefined) q.unreadOnly = req.query.unreadOnly === 'true';
    const opts = validate(listQuery, q);
    res.json(listFor(req.user.id, opts));
  });
  r.post('/me/notifications/read-all', auth(), (req, res) => {
    res.json({ updated: markAllRead(req.user.id) });
  });
  r.post('/me/notifications/:id/read', auth(), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new AppError('NOT_FOUND', 404, {}, 'Notification not found');
    res.json(markRead(req.user.id, id));
  });
  return r;
}

export const notify = { send, sendOtp, setOtpSender, listFor, markRead, markAllRead, notificationRoutes };
export default notify;
