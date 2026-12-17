// MOD-07 BKP routes (BKP design Section 6). The cook route uses req.user.id; a cookId in the body is
// dropped by validate() (BKP-SEC-01). Ops reports record reported_by = the ops user (Q-37 default).

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { fail, validate } from '../../core/errors.js';
import * as service from './service.js';

const schemas = {
  report: {
    dates: { type: 'array', required: true, min: 1, max: 60, items: { type: 'date' } },
    reason: { type: 'string', required: true, enum: service.REASONS },
    note: { type: 'string', max: 300 },
  },
  assign: { cookId: { type: 'int', required: true, min: 1 } },
};

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw fail('NOT_FOUND', 'Not found');
  return id;
}
const q = (req) => Object.fromEntries(Object.entries(req.query).filter(([, v]) => v !== ''));

export function bkpRoutes() {
  const r = Router();
  const cookOnly = [auth(), guard('COOK')];
  const ops = [auth(), guard('OPS')];

  r.post('/cook/unavailability', ...cookOnly, (req, res) => res.status(201).json(service.report(req.user.id, validate(schemas.report, req.body), req.user.id)));
  r.get('/cook/unavailability', ...cookOnly, (req, res) => res.json(service.myReports(req.user.id)));
  r.post('/cook/unavailability/:id/withdraw', ...cookOnly, (req, res) => res.json(service.withdraw(req.user.id, idParam(req))));

  r.post('/ops/cooks/:id/unavailability', ...ops, (req, res) => res.status(201).json(service.report(idParam(req), validate(schemas.report, req.body), req.user.id)));
  r.get('/ops/unavailability', ...ops, (req, res) => res.json(service.opsReports(validate({ date: { type: 'date' } }, q(req)))));
  r.get('/ops/backup-assignments', auth(), guard('OPS', 'FINANCE'), (req, res) => {
    const query = q(req);
    if (query.cookId !== undefined) query.cookId = Number(query.cookId);
    res.json(service.opsDecisions(validate({ date: { type: 'date' }, cookId: { type: 'int', min: 1 } }, query)));
  });
  r.get('/ops/meals/:id/candidates', ...ops, (req, res) => res.json(service.mealCandidates(idParam(req))));
  r.post('/ops/meals/:id/assign', ...ops, (req, res) => res.json(service.assignByHand(idParam(req), validate(schemas.assign, req.body).cookId, req.user.id)));
  r.get('/ops/cooks/:id/dropouts', ...ops, (req, res) => res.json(service.dropouts(idParam(req))));
  return r;
}
