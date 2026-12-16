// MOD-03 SUB routes (SUB design Section 6). Thin: auth, guard, validate, call the service.
// No request field carries an amount or a meal type (SUB-SEC-04, SUB-AC-08): unknown fields are dropped.

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { AppError, validate } from '../../core/errors.js';
import * as service from './service.js';
import * as groups from './groups.js';

const lat = { type: 'number', required: true, min: -90, max: 90 };
const lng = { type: 'number', required: true, min: -180, max: 180 };

const schemas = {
  address: {
    label: { type: 'string', required: true, min: 1, max: 40 },
    address: { type: 'string', required: true, min: 1, max: 300 },
    lat,
    lng,
    dropNote: { type: 'string', nullable: true, max: 200 },
    receptionOnly: { type: 'bool' },
  },
  diet: {
    codes: { type: 'array', required: true, max: 20, items: { type: 'string', required: true, max: 30 } },
    note: { type: 'string', nullable: true, max: 200 },
  },
  search: { addressId: { type: 'int', min: 1 }, lat: { type: 'number', min: -90, max: 90 }, lng: { type: 'number', min: -180, max: 180 } },
  quote: { cookId: { type: 'int', required: true, min: 1 }, startDate: { type: 'date' }, members: { type: 'int', min: 1, max: 20 } },
  subscribe: {
    cookId: { type: 'int', required: true, min: 1 },
    startDate: { type: 'date' },
    addressId: { type: 'int', required: true, min: 1 },
    memberIds: { type: 'array', max: 19, items: { type: 'int', required: true, min: 1 } },
    dietMismatchAck: { type: 'bool' },
  },
  member: { userId: { type: 'int', required: true, min: 1 }, dietMismatchAck: { type: 'bool' } },
  renew: { startDate: { type: 'date' } },
  invite: { phone: { type: 'string', required: true, max: 30 } },
  opsList: { cookId: { type: 'int', min: 1 }, month: { type: 'string', pattern: /^\d{4}-\d{2}$/ }, status: { type: 'string', enum: ['PENDING_PAYMENT', 'ACTIVE', 'ENDED', 'CANCELLED'] } },
  opsEnd: { reason: { type: 'string', required: true, min: 1, max: 300 } },
};

function idParam(req, name = 'id') {
  const id = Number(req.params[name]);
  if (!Number.isInteger(id) || id < 1) throw new AppError('NOT_FOUND', 404);
  return id;
}

/** Query strings are text: turn numeric fields into numbers before validating. */
function numericQuery(q, fields) {
  const out = {};
  for (const [k, v] of Object.entries(q)) {
    if (typeof v !== 'string' || v === '') continue;
    out[k] = fields.includes(k) ? Number(v) : v;
  }
  return out;
}

export function subRoutes() {
  const r = Router();
  const subscriber = [auth(), guard('SUBSCRIBER')];

  // Addresses (SUB-S07)
  r.get('/me/addresses', ...subscriber, (req, res) => res.json({ items: service.listAddresses(req.user.id) }));
  r.post('/me/addresses', ...subscriber, (req, res) => res.status(201).json(service.addAddress(req.user.id, validate(schemas.address, req.body))));
  r.put('/me/addresses/:id', ...subscriber, (req, res) =>
    res.json(service.updateAddress(req.user.id, idParam(req), validate(schemas.address, req.body))),
  );
  r.delete('/me/addresses/:id', ...subscriber, (req, res) => {
    service.deleteAddress(req.user.id, idParam(req));
    res.status(204).end();
  });

  // Dietary needs (SUB-S06)
  r.get('/me/diet', ...subscriber, (req, res) => res.json(service.getDiet(req.user.id)));
  r.put('/me/diet', ...subscriber, (req, res) => res.json(service.setDiet(req.user.id, validate(schemas.diet, req.body))));

  // Search and quote (SUB-S01, SUB-S03)
  r.get('/cooks/search', ...subscriber, (req, res) =>
    res.json(service.search(req.user.id, validate(schemas.search, numericQuery(req.query, ['addressId', 'lat', 'lng'])))),
  );
  r.get('/subscriptions/quote', ...subscriber, (req, res) =>
    res.json(service.getQuote(req.user.id, validate(schemas.quote, numericQuery(req.query, ['cookId', 'members'])))),
  );

  // Subscriptions (SUB-S03 – S05)
  r.post('/subscriptions', ...subscriber, (req, res) => res.status(201).json(service.subscribe(req.user.id, validate(schemas.subscribe, req.body))));
  r.get('/subscriptions', ...subscriber, (req, res) => res.json(service.mySubscriptions(req.user.id)));
  r.get('/subscriptions/:id', ...subscriber, (req, res) => res.json(service.subscriptionDetail(req.user.id, idParam(req))));
  r.post('/subscriptions/:id/members', ...subscriber, (req, res) =>
    res.status(201).json(service.addMember(req.user.id, idParam(req), validate(schemas.member, req.body))),
  );
  r.post('/subscriptions/:id/renew', ...subscriber, (req, res) =>
    res.status(201).json(service.renew(req.user.id, idParam(req), validate(schemas.renew, req.body ?? {}))),
  );

  // Groups (SUB-S08)
  r.get('/groups/invites', ...subscriber, (req, res) => res.json(groups.listInvites(req.user.id)));
  r.post('/groups/invites', ...subscriber, (req, res) => res.status(201).json(groups.createInvite(req.user.id, validate(schemas.invite, req.body))));
  r.post('/groups/invites/:token/accept', ...subscriber, (req, res) => res.json(groups.acceptInvite(req.user.id, req.params.token)));

  // Ops (SUB-S09)
  r.get('/ops/subscriptions', auth(), guard('OPS', 'FINANCE'), (req, res) =>
    res.json(service.opsList(validate(schemas.opsList, numericQuery(req.query, ['cookId'])))),
  );
  r.post('/ops/subscriptions/:id/end', auth(), guard('OPS'), (req, res) =>
    res.json(service.opsEnd(req.user.id, idParam(req), validate(schemas.opsEnd, req.body))),
  );

  return r;
}
