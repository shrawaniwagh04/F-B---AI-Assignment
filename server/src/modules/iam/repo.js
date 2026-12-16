// MOD-01 IAM repo: SQL for user, otp_challenge, session and identity_key (IAM design Section 4).
// SQL only; rules live in service.js, otp.js and session.js. Every function takes an
// optional connection so it can run inside the caller's tx.immediate().

import { db } from '../../core/db.js';

// ---------------------------------------------------------------------------
// user

export function userById(id, conn = db()) {
  return conn.prepare('SELECT * FROM user WHERE id = ?').get(id) ?? null;
}

export function userByPhone(phone, conn = db()) {
  return conn.prepare('SELECT * FROM user WHERE phone = ?').get(phone) ?? null;
}

export function insertUser({ role, name, phone, email = null, createdAt, createdBy = null }, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare('INSERT INTO user (role, name, phone, email, status, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(role, name, phone, email, 'ACTIVE', createdAt, createdBy);
  return Number(lastInsertRowid);
}

export function updateProfile(id, { name, email }, conn = db()) {
  conn
    .prepare('UPDATE user SET name = COALESCE(?, name), email = CASE WHEN ? THEN ? ELSE email END WHERE id = ?')
    .run(name ?? null, email !== undefined ? 1 : 0, email ?? null, id);
}

export function markDeactivated(id, { at, by }, conn = db()) {
  return conn
    .prepare("UPDATE user SET status = 'DEACTIVATED', deactivated_at = ?, deactivated_by = ? WHERE id = ? AND status = 'ACTIVE'")
    .run(at, by, id).changes;
}

/** Users newest first, filtered by role, status and a name/phone search; cursor paging by id. */
export function listUsers({ role = null, status = null, q = null, limit = 50, cursor = null } = {}, conn = db()) {
  const like = q ? `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
  return conn
    .prepare(
      `SELECT * FROM user
       WHERE (? IS NULL OR role = ?) AND (? IS NULL OR status = ?)
         AND (? IS NULL OR name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')
         AND (? IS NULL OR id < ?)
       ORDER BY id DESC LIMIT ?`,
    )
    .all(role, role, status, status, like, like, like, cursor, cursor, limit);
}

// ---------------------------------------------------------------------------
// otp_challenge

export function insertChallenge({ phone, purpose, expiresAt, createdAt }, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare('INSERT INTO otp_challenge (phone, purpose, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(phone, purpose, '', expiresAt, createdAt);
  return Number(lastInsertRowid);
}

export function setChallengeHash(id, codeHash, conn = db()) {
  conn.prepare('UPDATE otp_challenge SET code_hash = ? WHERE id = ?').run(codeHash, id);
}

export function challengeById(id, conn = db()) {
  return conn.prepare('SELECT * FROM otp_challenge WHERE id = ?').get(id) ?? null;
}

export function addChallengeAttempt(id, conn = db()) {
  conn.prepare('UPDATE otp_challenge SET attempts = attempts + 1 WHERE id = ?').run(id);
}

export function consumeChallenge(id, at, conn = db()) {
  return conn.prepare('UPDATE otp_challenge SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL').run(at, id).changes;
}

// ---------------------------------------------------------------------------
// session

export function insertSession({ userId, tokenHash, app, deviceIdHash = null, createdAt, expiresAt }, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO session (user_id, token_hash, app, device_id_hash, created_at, last_seen_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(userId, tokenHash, app, deviceIdHash, createdAt, createdAt, expiresAt);
  return Number(lastInsertRowid);
}

/** The live session for a token hash, joined with its user (null if ended, expired or unknown). */
export function liveSessionByTokenHash(tokenHash, at, conn = db()) {
  return (
    conn
      .prepare(
        `SELECT s.id AS session_id, s.app, s.last_seen_at, s.expires_at,
                u.id AS user_id, u.role, u.status
         FROM session s JOIN user u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.ended_at IS NULL AND s.expires_at > ?`,
      )
      .get(tokenHash, at) ?? null
  );
}

export function touchSession(id, at, conn = db()) {
  conn.prepare('UPDATE session SET last_seen_at = ? WHERE id = ?').run(at, id);
}

export function endSession(id, { at, reason }, conn = db()) {
  return conn
    .prepare('UPDATE session SET ended_at = ?, end_reason = ? WHERE id = ? AND ended_at IS NULL')
    .run(at, reason, id).changes;
}

/** End every open session of a user; returns how many were open and not yet expired. */
export function endUserSessions(userId, { at, reason }, conn = db()) {
  const live = conn
    .prepare('SELECT COUNT(*) AS n FROM session WHERE user_id = ? AND ended_at IS NULL AND expires_at > ?')
    .get(userId, at).n;
  conn
    .prepare(
      `UPDATE session SET ended_at = ?,
         end_reason = CASE WHEN expires_at > ? THEN ? ELSE 'EXPIRED' END
       WHERE user_id = ? AND ended_at IS NULL`,
    )
    .run(at, at, reason, userId);
  return live;
}

export function liveSessionsOf(userId, at, conn = db()) {
  return conn
    .prepare(
      `SELECT id, app, created_at, last_seen_at, expires_at FROM session
       WHERE user_id = ? AND ended_at IS NULL AND expires_at > ? ORDER BY id DESC`,
    )
    .all(userId, at);
}

// ---------------------------------------------------------------------------
// identity_key

/** Insert a key unless the user already has it. Returns true if a row was added. */
export function addIdentityKey({ userId, kind, valueHash, createdAt }, conn = db()) {
  return (
    conn
      .prepare(
        'INSERT INTO identity_key (user_id, kind, value_hash, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING',
      )
      .run(userId, kind, valueHash, createdAt).changes > 0
  );
}

export function identityKeysOf(userId, conn = db()) {
  return conn.prepare('SELECT kind, value_hash, created_at FROM identity_key WHERE user_id = ? ORDER BY id').all(userId);
}
