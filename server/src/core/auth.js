// core/auth.js: request authentication and role guard (DESIGN.md Sections 4 and 8).
//
// auth() reads "Authorization: Bearer <token>" and asks the session resolver for the
// user (IAM-T-06, IAM-SEC-01). MOD-01 IAM installs the resolver in its init()
// (modules/iam/session.js resolveToken: hash the token, load the live, unexpired session
// and its ACTIVE user, touch last_seen_at at most once a minute). With no resolver every
// request is refused with 401. Tests may install their own (see test/harness.js).
// req.user = { id, role, app, sessionId }.
//
// guard(...roles) refuses with 403 FORBIDDEN unless req.user.role is listed
// (IAM-T-07, IAM-RL-01, IAM-SEC-02).

import { AppError } from './errors.js';

export const ROLES = Object.freeze(['SUBSCRIBER', 'COOK', 'RIDER', 'OPS', 'FINANCE']);

/** resolver(token, req) → { id, role, app } | null. May not be async (node:sqlite is sync). */
let resolver = () => null;

export function setSessionResolver(fn) {
  resolver = fn ?? (() => null);
}

export function bearerToken(req) {
  const header = req.get?.('authorization') ?? req.headers?.authorization ?? '';
  const m = /^Bearer\s+(\S+)$/i.exec(header);
  return m ? m[1] : null;
}

/** Express middleware: sets req.user or answers 401 UNAUTHENTICATED. */
export function auth() {
  return function authMiddleware(req, res, next) {
    const token = bearerToken(req);
    if (!token) return next(new AppError('UNAUTHENTICATED', 401));
    const user = resolver(token, req);
    if (!user) return next(new AppError('UNAUTHENTICATED', 401, {}, 'Your session has ended, please log in again'));
    req.user = user;
    next();
  };
}

/** Express middleware: 403 unless the user has one of `roles`. Use after auth(). */
export function guard(...roles) {
  for (const r of roles) if (!ROLES.includes(r)) throw new Error(`Unknown role ${r}`);
  function guardMiddleware(req, res, next) {
    if (!req.user) return next(new AppError('UNAUTHENTICATED', 401));
    if (!roles.includes(req.user.role)) return next(new AppError('FORBIDDEN', 403));
    next();
  }
  guardMiddleware.roles = Object.freeze([...roles]); // lets tests list routes by role (COOK-TC-10)
  return guardMiddleware;
}
