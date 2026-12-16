// Runtime configuration from environment variables, with development defaults.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: Number(process.env.PORT ?? 3000),
  dbPath: process.env.DABBA_DB ?? path.join(SERVER_ROOT, 'data', 'dabba.sqlite'),
  // Outside the web root; files are served only through GET /api/v1/uploads/:id.
  uploadDir: process.env.DABBA_UPLOAD_DIR ?? path.join(SERVER_ROOT, 'data', 'uploads'),
  webDist: process.env.DABBA_WEB_DIST ?? path.join(SERVER_ROOT, '..', 'web', 'dist'),
  runJobs: process.env.DABBA_JOBS !== 'off',
};

export default config;
