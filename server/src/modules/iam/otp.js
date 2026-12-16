// MOD-01 IAM: one-time codes (IAM design 5.1, 5.2, 9; IAM-SEC-04; Q-36 default).
// 6 digits, stored only as SHA-256(code + id), valid `iam.otpTtlSeconds` (default 300),
// single use, and ended after MAX_ATTEMPTS checks. Codes are "sent" through
// core/notify.js (development: the server log; an SMS sender plugs in there later).

import crypto from 'node:crypto';
import { db, tx, afterCommit } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { sendOtp } from '../../core/notify.js';
import * as settings from '../../core/settings.js';
import * as repo from './repo.js';

/** Checks allowed per code: the 6th is refused even if right (IAM design 3, Q-36 default). */
export const MAX_ATTEMPTS = 5;

export const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex');

const hashCode = (code, id) => sha256(`${code}${id}`);

/**
 * Create a challenge for a phone. With send: false no code goes out (login for an unknown or
 * deactivated phone: the caller still gets a challengeId, so replies do not reveal accounts).
 * The code is sent after the challenge row commits. Returns the challenge id.
 */
export function createChallenge(phone, purpose, { send = true } = {}, conn = db()) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const id = tx.immediate((c) => {
    const ttlMs = settings.get('iam.otpTtlSeconds') * 1000; // read at call time (Q-36 default)
    const expiresAt = new Date(now().getTime() + ttlMs).toISOString();
    const newId = repo.insertChallenge({ phone, purpose, expiresAt, createdAt: nowIso() }, c);
    repo.setChallengeHash(newId, hashCode(code, newId), c);
    return newId;
  }, conn);
  if (send) afterCommit(() => sendOtp(phone, code), conn);
  return id;
}

/**
 * Check a code. Records the attempt and, on success, uses the code up. Call inside a
 * transaction that commits even when the check fails, so failed attempts are counted.
 * Returns { ok: true, challenge } or { ok: false, reason } with reason one of
 * NOT_FOUND, WRONG_PURPOSE, USED, EXPIRED, TOO_MANY_ATTEMPTS, WRONG_CODE.
 */
export function verify(challengeId, code, purpose, conn = db()) {
  const c = repo.challengeById(challengeId, conn);
  if (!c) return { ok: false, reason: 'NOT_FOUND' };
  if (c.purpose !== purpose) return { ok: false, reason: 'WRONG_PURPOSE' };
  if (c.consumed_at) return { ok: false, reason: 'USED' };
  const at = nowIso();
  // A code used at exactly its expiry time is refused (IAM-TC-15).
  if (at >= c.expires_at) return { ok: false, reason: 'EXPIRED' };
  if (c.attempts >= MAX_ATTEMPTS) return { ok: false, reason: 'TOO_MANY_ATTEMPTS' };
  repo.addChallengeAttempt(c.id, conn);
  const given = Buffer.from(hashCode(String(code), c.id));
  const stored = Buffer.from(c.code_hash);
  if (given.length !== stored.length || !crypto.timingSafeEqual(given, stored)) {
    return { ok: false, reason: 'WRONG_CODE', attemptsLeft: MAX_ATTEMPTS - c.attempts - 1 };
  }
  repo.consumeChallenge(c.id, at, conn);
  return { ok: true, challenge: c };
}

const MESSAGES = {
  NOT_FOUND: 'This code is not valid. Please ask for a new code.',
  WRONG_PURPOSE: 'This code is not valid. Please ask for a new code.',
  USED: 'This code has already been used. Please ask for a new code.',
  EXPIRED: 'This code has expired. Please ask for a new code.',
  TOO_MANY_ATTEMPTS: 'Too many wrong tries. Please ask for a new code.',
  WRONG_CODE: 'The code is not right. Please check and try again.',
};

export function messageFor(reason) {
  return MESSAGES[reason] ?? MESSAGES.NOT_FOUND;
}
