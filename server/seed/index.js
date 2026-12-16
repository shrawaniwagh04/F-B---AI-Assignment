// `npm run seed` builds the development data set; `npm run seed:reset` starts from an empty database.
//
// Steps run in build order. Each module adds its step in its slot (for example IAM-T-16
// adds seed/iam.js: 1 ops, 1 finance, 3 cooks, 2 riders, 10 subscribers).

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bootstrap } from '../src/bootstrap.js';
import { closeDb } from '../src/core/db.js';
import { writeDefaults } from '../src/core/settings.js';
import { config } from '../src/config.js';
import { seedIam } from './iam.js';
import { seedCook } from './cook.js';
import { seedSub } from './sub.js';

const STEPS = [
  {
    name: 'settings',
    run: () => {
      const written = writeDefaults();
      return `${written.length} default(s) written`;
    },
  },
  { name: 'iam', run: seedIam },
  { name: 'cook', run: seedCook },
  { name: 'sub', run: seedSub },
];

export function runSeed({ log = console.log } = {}) {
  for (const step of STEPS) log(`seed ${step.name}: ${step.run() ?? 'done'}`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  if (process.argv.includes('--reset')) {
    for (const suffix of ['', '-wal', '-shm']) fs.rmSync(config.dbPath + suffix, { force: true });
    console.log(`Removed ${config.dbPath}`);
  }
  bootstrap({ dbPath: config.dbPath, log: console.log });
  runSeed();
  closeDb();
}
