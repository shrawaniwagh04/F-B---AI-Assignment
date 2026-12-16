// MOD-01 IAM service: sign-up, login, logout, profile, staff accounts, deactivation and
// session revocation (IAM design Sections 5, 6, 7; spec IAM-WF-01 – WF-05).
// Other modules call the exported `iam` object, never the HTTP routes.

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import { normalizePhone } from '../../core/phone.js';
import * as repo from './repo.js';
import * as otp from './otp.js';
import * as sessions from './session.js';
import { ROLE_APP, STAFF_ROLES, canUseApp } from './roles.js';

// ---------------------------------------------------------------------------
// Helpers

export function toUserDto(u) {
  return {
    id: u.id,
    role: u.role,
    name: u.name,
    phone: u.phone,
    email: u.email,
    status: u.status,
    createdAt: u.created_at,
    createdBy: u.created_by,
    deactivatedAt: u.deactivated_at,
    deactivatedBy: u.deactivated_by,
  };
}

function phoneOrFail(input) {
  const phone = normalizePhone(input);
  if (!phone) throw new AppError('VALIDATION', 400, { problems: [{ field: 'phone', issue: 'not a valid phone number' }] });
  return phone;
}

function userOrFail(id, conn) {
  const u = repo.userById(id, conn);
  if (!u) throw fail('NOT_FOUND', 'User not found', { userId: id });
  return u;
}

function otpRefusal(result) {
  const details = { reason: result.reason };
  if (result.attemptsLeft !== undefined) details.attemptsLeft = result.attemptsLeft;
  return new AppError('UNAUTHENTICATED', 401, details, otp.messageFor(result.reason));
}

/** Identity keys for the trial check: hashes only (IAM-SEC-08, Q-07 default). */
function addKey(userId, kind, rawValue, conn) {
  return repo.addIdentityKey({ userId, kind, valueHash: otp.sha256(rawValue), createdAt: nowIso() }, conn);
}

/** Insert a user and publish user.created after commit (IAM design 7). */
function createUser({ role, name, phone, email = null, createdBy = null }, conn) {
  if (repo.userByPhone(phone, conn)) {
    // One account per phone number (Q-38 default).
    throw fail('DUPLICATE', 'An account with this phone number already exists', { field: 'phone' });
  }
  const id = repo.insertUser({ role, name, phone, email, createdAt: nowIso(), createdBy }, conn);
  publish('user.created', { userId: id, role, createdBy }, conn);
  return id;
}

// ---------------------------------------------------------------------------
// IAM-WF-01 / WF-03: one-time code (IAM-T-08)

/**
 * POST /auth/otp. SIGNUP for a phone that has an account → 409 DUPLICATE (IAM-AC-02), no code.
 * LOGIN for an unknown or deactivated phone → the same reply as for a real account, but no
 * code is sent (no account enumeration, IAM design 5.2).
 */
export function requestOtp({ phone: rawPhone, purpose }) {
  const phone = phoneOrFail(rawPhone);
  const user = repo.userByPhone(phone);
  if (purpose === 'SIGNUP') {
    if (user) throw fail('DUPLICATE', 'Account exists, please log in', { field: 'phone' });
    return { challengeId: otp.createChallenge(phone, 'SIGNUP') };
  }
  const send = Boolean(user && user.status === 'ACTIVE');
  return { challengeId: otp.createChallenge(phone, 'LOGIN', { send }) };
}

// ---------------------------------------------------------------------------
// IAM-WF-01 sign-up (IAM-T-09)

/**
 * POST /auth/signup. One transaction: verify the code, create the SUBSCRIBER user, PHONE and
 * DEVICE identity keys and a CUSTOMER session. A failed code check still counts the attempt.
 */
export function signup({ challengeId, code, name, deviceId }) {
  const out = tx.immediate((conn) => {
    const v = otp.verify(challengeId, code, 'SIGNUP', conn);
    if (!v.ok) return { refused: v };
    const phone = v.challenge.phone;
    if (repo.userByPhone(phone, conn)) return { duplicate: true };
    const userId = createUser({ role: 'SUBSCRIBER', name, phone }, conn);
    addKey(userId, 'PHONE', phone, conn);
    addKey(userId, 'DEVICE', deviceId, conn);
    const s = sessions.create({ userId, app: 'CUSTOMER', deviceIdHash: otp.sha256(deviceId) }, conn);
    return { userId, token: s.token };
  });
  if (out.refused) throw otpRefusal(out.refused);
  if (out.duplicate) throw fail('DUPLICATE', 'Account exists, please log in', { field: 'phone' });
  return { token: out.token, user: { ...toUserDto(repo.userById(out.userId)), app: 'CUSTOMER' } };
}

// ---------------------------------------------------------------------------
// IAM-WF-03 login (IAM-T-10)

/**
 * POST /auth/login. Checks in order: challenge valid and not expired, attempts < 5, code
 * matches → user ACTIVE → ROLE_APP[role] === app (IAM-AC-03). Then a session, and a DEVICE
 * identity key if this device is new.
 */
export function login({ challengeId, code, app, deviceId }) {
  const out = tx.immediate((conn) => {
    const v = otp.verify(challengeId, code, 'LOGIN', conn);
    if (!v.ok) return { refused: v };
    const user = repo.userByPhone(v.challenge.phone, conn);
    if (!user) return { refused: { reason: 'NOT_FOUND' } };
    if (user.status !== 'ACTIVE') return { deactivated: true };
    if (!canUseApp(user.role, app)) return { wrongApp: user.role };
    addKey(user.id, 'DEVICE', deviceId, conn);
    const s = sessions.create({ userId: user.id, app, deviceIdHash: otp.sha256(deviceId) }, conn);
    return { user, token: s.token };
  });
  if (out.refused) throw otpRefusal(out.refused);
  if (out.deactivated) throw fail('FORBIDDEN', 'This account has been deactivated', { reason: 'DEACTIVATED' });
  if (out.wrongApp) {
    throw fail('FORBIDDEN', 'This account cannot use this app', { reason: 'WRONG_APP', app: ROLE_APP[out.wrongApp] });
  }
  return { token: out.token, user: { ...toUserDto(out.user), app } };
}

// ---------------------------------------------------------------------------
// IAM-WF-04 logout, /me (IAM-T-11)

/** Ends only the current session (IAM-TC-11). The rider's offline queue is kept on the phone (IAM-WF-04). */
export function logout(reqUser) {
  if (reqUser.sessionId) sessions.end(reqUser.sessionId, 'LOGOUT');
}

export function me(reqUser) {
  const u = userOrFail(reqUser.id);
  return { id: u.id, role: u.role, name: u.name, phone: u.phone, email: u.email, app: reqUser.app };
}

export function updateMe(reqUser, { name, email }) {
  tx.immediate((conn) => {
    userOrFail(reqUser.id, conn);
    repo.updateProfile(reqUser.id, { name, email }, conn);
  });
  return me(reqUser);
}

// ---------------------------------------------------------------------------
// IAM-WF-02 staff accounts (IAM-T-12), Q-37 default: OPS creates COOK, RIDER, OPS, FINANCE

/**
 * POST /admin/users. Publishes user.created after commit; MOD-02 (COOK-T-03) listens and
 * creates the empty cook_profile for a COOK.
 */
export function createStaff(byUser, { role, name, phone: rawPhone }) {
  if (!STAFF_ROLES.includes(role)) {
    throw new AppError('VALIDATION', 400, { problems: [{ field: 'role', issue: `must be one of ${STAFF_ROLES.join(', ')}` }] });
  }
  const phone = phoneOrFail(rawPhone);
  const id = tx.immediate((conn) => createUser({ role, name, phone, createdBy: byUser?.id ?? null }, conn));
  return toUserDto(repo.userById(id));
}

// ---------------------------------------------------------------------------
// Ops / finance reads (IAM-T-13). Records are never deleted (IAM-WF-05 step 3, IAM-AC-04).

export function listUsers({ role, status, q, limit = 50, cursor } = {}) {
  const lim = Math.min(Math.max(limit, 1), 100);
  const rows = repo.listUsers({ role, status, q: q || null, limit: lim + 1, cursor: cursor ?? null });
  const items = rows.slice(0, lim).map(toUserDto);
  return { items, nextCursor: rows.length > lim ? items.at(-1).id : null };
}

/** One user with their live sessions, for the Ops user detail screen (IAM-S06, design 10). */
export function getUser(id) {
  const u = userOrFail(id);
  const live = repo.liveSessionsOf(id, nowIso()).map((s) => ({
    id: s.id,
    app: s.app,
    createdAt: s.created_at,
    lastSeenAt: s.last_seen_at,
    expiresAt: s.expires_at,
  }));
  return { ...toUserDto(u), sessions: live };
}

// ---------------------------------------------------------------------------
// IAM-WF-05 deactivate (IAM-T-14), Q-37 default: OPS deactivates any account

/**
 * POST /admin/users/:id/deactivate. One transaction sets the status and ends every session
 * (IAM-SEC-05); user.deactivated is published after commit (MOD-07 listens for cooks,
 * IAM-EC-03). Nothing is deleted. The reason is kept in the event record (domain_event).
 */
export function deactivate(byUser, id, { reason = null } = {}) {
  tx.immediate((conn) => {
    const u = userOrFail(id, conn);
    if (u.status === 'DEACTIVATED') throw fail('INVALID_STATE', 'This account is already deactivated', { userId: id });
    // Analyst proposal: an ops user cannot deactivate their own account, so the last ops account cannot lock everyone out.
    if (byUser?.id === id) throw fail('INVALID_STATE', 'You cannot deactivate your own account', { userId: id });
    repo.markDeactivated(id, { at: nowIso(), by: byUser?.id ?? null }, conn);
    const ended = sessions.endAllFor(id, 'DEACTIVATED', conn);
    publish('user.deactivated', { userId: id, role: u.role, by: byUser?.id ?? null, reason, sessionsEnded: ended }, conn);
  });
  return toUserDto(repo.userById(id));
}

// ---------------------------------------------------------------------------
// End all sessions (IAM-T-15), IAM-SEC-07, Q-59 default. The account stays ACTIVE.

export function revokeSessions(byUser, id) {
  return tx.immediate((conn) => {
    userOrFail(id, conn);
    return { ended: sessions.endAllFor(id, 'OPS_REVOKED', conn) };
  });
}

// ---------------------------------------------------------------------------
// Service object for other modules (MOD-04 reads identity keys for the trial check).

export const iam = {
  userById: (id) => {
    const u = repo.userById(id);
    return u ? toUserDto(u) : null;
  },
  identityKeysOf: (userId) => repo.identityKeysOf(userId).map((k) => ({ kind: k.kind, valueHash: k.value_hash })),
  /** Store a PAYMENT key: the gateway's token fingerprint, hashed (IAM-SEC-08). Used by FIN/PRM. */
  addPaymentKey: (userId, fingerprint) => tx.immediate((conn) => addKey(userId, 'PAYMENT', fingerprint, conn)),
  createStaff,
  deactivate,
  revokeSessions,
};

export default iam;
