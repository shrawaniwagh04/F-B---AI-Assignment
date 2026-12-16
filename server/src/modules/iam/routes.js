// MOD-01 IAM routes (IAM design Section 6). Thin: auth, guard, validate, call the service.
// /auth/otp, /auth/signup and /auth/login are the only public routes (IAM-SEC-01, Q-54 default).

import { Router } from 'express';
import { auth, guard, ROLES } from '../../core/auth.js';
import { AppError, validate } from '../../core/errors.js';
import * as service from './service.js';
import { APPS, STAFF_ROLES } from './roles.js';

const code = { type: 'string', required: true, pattern: /^\d{6}$/ };
const challengeId = { type: 'int', required: true, min: 1 };
const deviceId = { type: 'string', required: true, min: 1, max: 200 };
const name = { type: 'string', required: true, min: 1, max: 100 };
const phone = { type: 'string', required: true, min: 1, max: 30 };

const schemas = {
  otp: { phone, purpose: { type: 'string', required: true, enum: ['SIGNUP', 'LOGIN'] }, app: { type: 'string', enum: APPS } },
  signup: { challengeId, code, name, deviceId },
  login: { challengeId, code, app: { type: 'string', required: true, enum: APPS }, deviceId },
  patchMe: {
    name: { type: 'string', min: 1, max: 100 },
    email: { type: 'string', nullable: true, max: 200, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  },
  createUser: { role: { type: 'string', required: true, enum: STAFF_ROLES }, name, phone },
  listUsers: {
    role: { type: 'string', enum: ROLES },
    status: { type: 'string', enum: ['ACTIVE', 'DEACTIVATED'] },
    q: { type: 'string', max: 100 },
    limit: { type: 'int', min: 1, max: 100 },
    cursor: { type: 'int', min: 1 },
  },
  deactivate: { reason: { type: 'string', max: 500 } },
};

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError('NOT_FOUND', 404, {}, 'User not found');
  return id;
}

function listQuery(req) {
  const q = {};
  for (const k of ['role', 'status', 'q']) if (typeof req.query[k] === 'string' && req.query[k] !== '') q[k] = req.query[k];
  for (const k of ['limit', 'cursor']) if (req.query[k] !== undefined) q[k] = Number(req.query[k]);
  return validate(schemas.listUsers, q);
}

export function iamRoutes() {
  const r = Router();

  // Public (IAM-WF-01, IAM-WF-03)
  r.post('/auth/otp', (req, res) => res.json(service.requestOtp(validate(schemas.otp, req.body))));
  r.post('/auth/signup', (req, res) => res.status(201).json(service.signup(validate(schemas.signup, req.body))));
  r.post('/auth/login', (req, res) => res.json(service.login(validate(schemas.login, req.body))));

  // Any signed-in user (IAM-WF-04)
  r.post('/auth/logout', auth(), (req, res) => {
    service.logout(req.user);
    res.status(204).end();
  });
  r.get('/me', auth(), (req, res) => res.json(service.me(req.user)));
  r.patch('/me', auth(), (req, res) => res.json(service.updateMe(req.user, validate(schemas.patchMe, req.body ?? {}))));

  // Ops and finance (IAM-WF-02, IAM-WF-05; Q-37 and Q-30 defaults)
  r.post('/admin/users', auth(), guard('OPS'), (req, res) =>
    res.status(201).json(service.createStaff(req.user, validate(schemas.createUser, req.body))),
  );
  r.get('/admin/users', auth(), guard('OPS', 'FINANCE'), (req, res) => res.json(service.listUsers(listQuery(req))));
  r.get('/admin/users/:id', auth(), guard('OPS', 'FINANCE'), (req, res) => res.json(service.getUser(idParam(req))));
  r.post('/admin/users/:id/deactivate', auth(), guard('OPS'), (req, res) =>
    res.json(service.deactivate(req.user, idParam(req), validate(schemas.deactivate, req.body ?? {}))),
  );
  r.post('/admin/users/:id/sessions/revoke', auth(), guard('OPS'), (req, res) =>
    res.json(service.revokeSessions(req.user, idParam(req))),
  );

  return r;
}
