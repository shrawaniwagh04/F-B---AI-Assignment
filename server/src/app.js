// Express app: JSON API under /api/v1 and, when built, the web app (DESIGN.md Section 1).

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { errorMapper, notFoundHandler } from './core/errors.js';
import { notificationRoutes } from './core/notify.js';
import { uploadRoutes } from './core/uploads.js';
import { nowIso } from './core/clock.js';
import { modules as defaultModules } from './modules/index.js';
import { config } from './config.js';

const AREAS = ['customer', 'cook', 'rider', 'ops'];

export function createApp({ modules = defaultModules, webDist = config.webDist } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', false);

  const api = express.Router();
  // rawBody: the exact bytes, so a payment gateway's signature can be checked (FIN design 5.1).
  api.use(express.json({ limit: '100kb', verify: (req, res, buf) => void (req.rawBody = buf) }));
  api.get('/health', (req, res) => res.json({ ok: true, time: nowIso() }));
  api.use(notificationRoutes());
  api.use(uploadRoutes());
  for (const m of modules) if (m.routes) api.use(m.routes());
  api.use(notFoundHandler);
  app.use('/api/v1', api);

  // One web build, four route areas; the server refuses other roles' data (IAM-RL-01).
  if (webDist && fs.existsSync(path.join(webDist, 'index.html'))) {
    app.use(express.static(webDist, { index: false }));
    const indexHtml = path.join(webDist, 'index.html');
    app.get(['/', ...AREAS.flatMap((a) => [`/${a}`, `/${a}/*rest`])], (req, res) => res.sendFile(indexHtml));
  }

  app.use(notFoundHandler);
  app.use(errorMapper);
  return app;
}

export default createApp;
