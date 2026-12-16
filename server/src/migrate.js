// `npm run migrate`: apply pending migrations to the configured database.

import { openDb, migrate, closeDb } from './core/db.js';
import { config } from './config.js';

openDb(config.dbPath);
const applied = migrate({ log: console.log });
console.log(applied.length ? `${applied.length} migration(s) applied` : 'Database is up to date');
closeDb();
