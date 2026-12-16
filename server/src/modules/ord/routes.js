// MOD-06 ORD routes (ORD design Section 6). Cook routes always use req.user.id (ORD-SEC-01).

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { AppError, validate } from '../../core/errors.js';
import * as reads from './reads.js';

const schemas = {
  range: { from: { type: 'date' }, to: { type: 'date' } },
  ready: { mealCodes: { type: 'array', max: 500, items: { type: 'string', required: true, max: 20 } } },
  opsMeals: {
    date: { type: 'date' },
    cookId: { type: 'int', min: 1 },
    status: { type: 'string', max: 30 },
    riderId: { type: 'int', min: 1 },
  },
  opsCapacity: { date: { type: 'date' }, days: { type: 'int', min: 1, max: 10 } },
};

const query = (q, numeric = []) =>
  Object.fromEntries(Object.entries(q).filter(([, v]) => typeof v === 'string' && v !== '').map(([k, v]) => [k, numeric.includes(k) ? Number(v) : v]));

export function ordRoutes() {
  const r = Router();
  r.get('/cook/days', auth(), guard('COOK'), (req, res) => res.json(reads.cookDays(req.user.id, validate(schemas.range, query(req.query)))));
  r.get('/cook/days/:date', auth(), guard('COOK'), (req, res) => res.json(reads.cookDay(req.user.id, req.params.date)));
  r.post('/cook/days/:date/ready', auth(), guard('COOK'), (req, res) =>
    res.json(reads.markReady(req.user.id, req.params.date, validate(schemas.ready, req.body ?? {}))),
  );
  r.get('/meals', auth(), guard('SUBSCRIBER'), (req, res) => res.json(reads.subscriberMeals(req.user.id, validate(schemas.range, query(req.query)))));
  r.get('/ops/meals', auth(), guard('OPS'), (req, res) => res.json(reads.opsMeals(validate(schemas.opsMeals, query(req.query, ['cookId', 'riderId'])))));
  r.get('/ops/meals/:id', auth(), guard('OPS', 'FINANCE'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('NOT_FOUND', 404);
    res.json(reads.opsMeal(id));
  });
  r.get('/ops/capacity', auth(), guard('OPS'), (req, res) => res.json(reads.opsCapacity(validate(schemas.opsCapacity, query(req.query, ['days'])))));
  r.get('/ops/ranking', auth(), guard('OPS'), (req, res) => res.json(reads.opsRanking()));
  return r;
}
