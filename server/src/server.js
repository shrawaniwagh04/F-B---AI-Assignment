// Server entry: one process (DESIGN.md Section 1, NFR-04).

import { bootstrap } from './bootstrap.js';
import { createApp } from './app.js';
import { config } from './config.js';
import * as jobs from './core/jobs.js';
import { drain } from './core/bus.js';
import { closeDb } from './core/db.js';

bootstrap({ dbPath: config.dbPath, log: console.log });
const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`Dabba API on http://localhost:${config.port}/api/v1 (db: ${config.dbPath})`);
});
if (config.runJobs) jobs.start();

async function shutdown(signal) {
  console.log(`${signal}: shutting down`);
  server.close();
  await jobs.stop();
  await drain();
  closeDb();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
