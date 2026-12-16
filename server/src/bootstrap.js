// Start-up shared by the server, the seed runner and tests:
// open the database, run migrations, declare settings, initialise modules and jobs.

import { openDb, migrate } from './core/db.js';
import { defineAll, resetSchema } from './core/settings.js';
import { register as registerJob, reset as resetJobs } from './core/jobs.js';
import { reset as resetBus } from './core/bus.js';
import { SETTINGS } from '../seed/settings.js';
import { modules as defaultModules } from './modules/index.js';

export function bootstrap({ dbPath = ':memory:', modules = defaultModules, log = () => {} } = {}) {
  const conn = openDb(dbPath);
  migrate({ conn, log });
  resetSchema();
  defineAll(SETTINGS);
  resetBus();
  resetJobs();
  for (const m of modules) {
    m.init?.();
    for (const job of m.jobs ?? []) registerJob(job);
  }
  return { conn, modules };
}
