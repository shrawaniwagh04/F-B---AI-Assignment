// MOD-02 COOK routes (COOK design Section 6). Thin: auth, guard, validate, call the service.
// Cook routes always act on req.user.id; no cook id in the path (COOK-SEC-01). There is no route
// by which ops can change a cook's price, menu or capacity (COOK-RL-01, COOK-AC-05).

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { AppError, validate } from '../../core/errors.js';
import * as service from './service.js';
import { MAX_MEALS_PER_DAY, DISH_MAX, DESCRIPTION_MAX } from './service.js';

const text = (max) => ({ type: 'string', nullable: true, max });
const dish = { type: 'string', required: true, min: 1, max: DISH_MAX };
const description = { type: 'string', nullable: true, max: DESCRIPTION_MAX };

const schemas = {
  profile: {
    displayName: { type: 'string', min: 1, max: 100 },
    bio: text(500),
    kitchenAddress: text(300),
    areaName: text(100),
    lat: { type: 'number', nullable: true, min: -90, max: 90 },
    lng: { type: 'number', nullable: true, min: -180, max: 180 },
    cookingStartTime: { type: 'time' },
  },
  capabilities: { codes: { type: 'array', required: true, max: 20, items: { type: 'string', required: true, max: 30 } } },
  menu: {
    days: {
      type: 'array',
      required: true,
      max: 5,
      items: { type: 'object', required: true, fields: { date: { type: 'date', required: true }, dishName: dish, description } },
    },
  },
  day: { dishName: dish, description },
  capacity: {
    mealsPerDay: { type: 'int', required: true, min: 0, max: MAX_MEALS_PER_DAY },
    effectiveFrom: { type: 'date' },
  },
  price: { priceRupees: { type: 'int', required: true, min: 1, max: 100000 } },
  opsStatus: { status: { type: 'string', required: true, enum: ['ACTIVE', 'INACTIVE'] } },
  opsList: { status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] } },
  publicMenu: { week: { type: 'date' } },
  from: { lat: { type: 'number', required: true, min: -90, max: 90 }, lng: { type: 'number', required: true, min: -180, max: 180 } },
};

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError('NOT_FOUND', 404, {}, 'Cook not found');
  return id;
}

/** Optional ?lat=&lng= (the subscriber's delivery point) for distanceKm. */
function fromPoint(req) {
  if (req.query.lat === undefined && req.query.lng === undefined) return undefined;
  return validate(schemas.from, { lat: Number(req.query.lat), lng: Number(req.query.lng) });
}

export function cookRoutes() {
  const r = Router();
  const cookOnly = [auth(), guard('COOK')];

  // Cook app (COOK-WF-01 – WF-04)
  r.get('/cook/profile', ...cookOnly, (req, res) => res.json(service.getProfile(req.user.id)));
  r.put('/cook/profile', ...cookOnly, (req, res) => res.json(service.updateProfile(req.user.id, validate(schemas.profile, req.body ?? {}))));
  r.put('/cook/diet-capabilities', ...cookOnly, (req, res) =>
    res.json({ codes: service.setCapabilities(req.user.id, validate(schemas.capabilities, req.body).codes) }),
  );
  r.get('/cook/menus/:weekStart', ...cookOnly, (req, res) => res.json(service.getMenu(req.user.id, req.params.weekStart)));
  r.put('/cook/menus/:weekStart', ...cookOnly, (req, res) =>
    res.json(service.saveMenu(req.user.id, req.params.weekStart, validate(schemas.menu, req.body).days)),
  );
  r.post('/cook/menus/:weekStart/publish', ...cookOnly, (req, res) => res.json(service.publishMenu(req.user.id, req.params.weekStart)));
  r.patch('/cook/menus/:weekStart/days/:date', ...cookOnly, (req, res) =>
    res.json(service.editDay(req.user.id, req.params.weekStart, req.params.date, validate(schemas.day, req.body))),
  );
  r.get('/cook/capacity', ...cookOnly, (req, res) => res.json(service.getCapacity(req.user.id)));
  r.post('/cook/capacity', ...cookOnly, (req, res) =>
    res.status(201).json(service.setCapacity(req.user.id, req.user.id, validate(schemas.capacity, req.body))),
  );
  r.get('/cook/prices', ...cookOnly, (req, res) => res.json(service.getPrices(req.user.id)));
  r.post('/cook/prices', ...cookOnly, (req, res) =>
    res.status(201).json(service.setPrice(req.user.id, req.user.id, validate(schemas.price, req.body))),
  );

  // Customer app cook page (FR-04, COOK-SEC-03)
  r.get('/cooks/:id', auth(), guard('SUBSCRIBER', 'OPS'), (req, res, next) => (/^\d+$/.test(req.params.id) ? next() : next('route')), (req, res) => res.json(service.publicProfile(idParam(req), { from: fromPoint(req) })));
  r.get('/cooks/:id/menu', auth(), guard('SUBSCRIBER', 'OPS'), (req, res) => {
    const { week } = validate(schemas.publicMenu, typeof req.query.week === 'string' ? { week: req.query.week } : {});
    res.json(service.publicMenu(idParam(req), week));
  });

  // Ops app (COOK-S07)
  r.get('/ops/cooks', auth(), guard('OPS', 'FINANCE'), (req, res) => {
    const q = validate(schemas.opsList, typeof req.query.status === 'string' && req.query.status ? { status: req.query.status } : {});
    res.json(service.opsList(q));
  });
  r.patch('/ops/cooks/:id/status', auth(), guard('OPS'), (req, res) =>
    res.json(service.opsSetStatus(idParam(req), validate(schemas.opsStatus, req.body).status)),
  );

  return r;
}
