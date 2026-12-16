// MOD-01 IAM: sessions (IAM design 5.2, 5.3, 5.6; IAM-SEC-05; DESIGN.md Section 8).
// A token is 32 random bytes; only its SHA-256 hash is stored. Sessions expire after
// 30 days (customer, cook, rider) or 12 hours (ops, finance). resolveToken() is the
// session resolver core/auth.js uses for every request (IAM-T-06).

import crypto from 'node:crypto';
import { db } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import * as repo from './repo.js';
import { SESSION_TTL_MS } from './roles.js';
import { sha256 } from './otp.js';

/** last_seen_at is written at most once a minute per session (IAM design 5.3). */
export const TOUCH_EVERY_MS = 60_000;

/** Create a session; returns { token, sessionId, expiresAt }. The token is shown once and never stored. */
export function create({ userId, app, deviceIdHash = null }, conn = db()) {
  const token = crypto.randomBytes(32).toString('base64url');
  const createdAt = nowIso();
  const expiresAt = new Date(now().getTime() + SESSION_TTL_MS[app]).toISOString();
  const sessionId = repo.insertSession({ userId, tokenHash: sha256(token), app, deviceIdHash, createdAt, expiresAt }, conn);
  return { token, sessionId, expiresAt };
}

/** End one session with a reason (LOGOUT, DEACTIVATED, OPS_REVOKED, EXPIRED). */
export function end(sessionId, reason, conn = db()) {
  return repo.endSession(sessionId, { at: nowIso(), reason }, conn);
}

/** End every live session of a user. Returns how many were live. */
export function endAllFor(userId, reason, conn = db()) {
  return repo.endUserSessions(userId, { at: nowIso(), reason }, conn);
}

/**
 * Session resolver for core/auth.js: token → { id, role, app, sessionId } or null.
 * Refuses ended and expired sessions and DEACTIVATED users (IAM-SEC-01, IAM-SEC-05).
 */
export function resolveToken(token) {
  if (typeof token !== 'string' || token.length > 200) return null;
  const at = nowIso();
  const row = repo.liveSessionByTokenHash(sha256(token), at);
  if (!row || row.status !== 'ACTIVE') return null;
  if (now().getTime() - Date.parse(row.last_seen_at) >= TOUCH_EVERY_MS) repo.touchSession(row.session_id, at);
  return { id: row.user_id, role: row.role, app: row.app, sessionId: row.session_id };
}
