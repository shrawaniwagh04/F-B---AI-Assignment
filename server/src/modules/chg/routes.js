// MOD-05 CHG routes (CHG design Section 6). No route accepts a time from the app (CHG-SEC-02):
// unknown fields are dropped by validate().

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { AppError, validate } from '../../core/errors.js';
import * as service from './service.js';
import * as pauses from './pause.js';

const schemas = {
  address: { addressId: { type: 'int', required: true, min: 1 } },
  lateCancel: { confirmCharge: { type: 'bool' } },
  pause: {
    subscriptionId: { type: 'int', required: true, min: 1 },
    userId: { type: 'int', min: 1 },
    fromDate: { type: 'date', required: true },
    toDate: { type: 'date', required: true },
  },
  resume: { fromDate: { type: 'date', required: true } },
  opsList: { date: { type: 'date' }, type: { type: 'string', enum: ['SKIP', 'UNDO_SKIP', 'PAUSE', 'RESUME', 'ADDRESS_CHANGE', 'UNDO_ADDRESS', 'LATE_CANCEL'] }, accepted: { type: 'bool' } },
};

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError('NOT_FOUND', 404);
  return id;
}

export function chgRoutes() {
  const r = Router();
  const subscriber = [auth(), guard('SUBSCRIBER')];

  r.post('/meals/:id/skip', ...subscriber, (req, res) => res.json(service.skipMeal(req.user.id, idParam(req))));
  r.post('/meals/:id/unskip', ...subscriber, (req, res) => res.json(service.unskipMeal(req.user.id, idParam(req))));
  r.post('/meals/:id/address', ...subscriber, (req, res) => res.json(service.changeAddress(req.user.id, idParam(req), validate(schemas.address, req.body))));
  r.delete('/meals/:id/address', ...subscriber, (req, res) => res.json(service.undoAddress(req.user.id, idParam(req))));
  r.post('/meals/:id/late-cancel', ...subscriber, (req, res) =>
    res.json(service.lateCancel(req.user.id, idParam(req), validate(schemas.lateCancel, req.body ?? {}))),
  );
  r.post('/pauses', ...subscriber, (req, res) => res.status(201).json(pauses.createPause(req.user.id, validate(schemas.pause, req.body))));
  r.post('/pauses/:id/resume', ...subscriber, (req, res) => res.json(pauses.resumePause(req.user.id, idParam(req), validate(schemas.resume, req.body))));

  r.get('/meals/:id/changes', auth(), guard('SUBSCRIBER', 'OPS', 'FINANCE'), (req, res) => res.json(service.changesOf(req.user, idParam(req))));
  r.get('/ops/meal-changes', auth(), guard('OPS', 'FINANCE'), (req, res) => {
    const q = { ...req.query };
    if (q.accepted !== undefined) q.accepted = q.accepted === 'true' || q.accepted === '1';
    for (const k of Object.keys(q)) if (q[k] === '') delete q[k];
    res.json(service.opsChanges(validate(schemas.opsList, q)));
  });
  return r;
}
