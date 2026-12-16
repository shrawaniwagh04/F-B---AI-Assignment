// core/uploads.js: photo uploads (DESIGN.md Section 8, SEC-B09).
//
// - JPEG or PNG only, checked by the file's first bytes (not the name or the client's type).
// - At most 5 MB.
// - Stored outside the web root under a random UUID name; never served statically.
// - Served only through GET /api/v1/uploads/:id to: the uploader, OPS and FINANCE, or
//   anyone a module's access rule allows (e.g. a cook seeing a photo on their own incident).

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { db } from './db.js';
import { nowIso } from './clock.js';
import { auth } from './auth.js';
import { AppError } from './errors.js';
import { config } from '../config.js';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

let uploadDir = config.uploadDir;
const accessRules = []; // (user, uploadRow) => boolean

export function setUploadDir(dir) {
  uploadDir = dir;
}

/** Modules add rules that let other users read an upload. */
export function addAccessRule(fn) {
  accessRules.push(fn);
}

export function resetAccessRules() {
  accessRules.length = 0;
}

/** "image/jpeg" | "image/png" | null, from the magic bytes. */
export function sniffImage(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length >= 8 && png.every((b, i) => buf[i] === b)) return 'image/png';
  return null;
}

function fileOf(id) {
  return path.join(uploadDir, id);
}

/** Store a photo for `ownerId`. Returns { id, mime, sizeBytes }. */
export function saveImage(ownerId, buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) throw new AppError('VALIDATION', 400, {}, 'The file is empty');
  if (buf.length > MAX_UPLOAD_BYTES) throw new AppError('VALIDATION', 400, {}, 'The file is larger than 5 MB');
  const mime = sniffImage(buf);
  if (!mime) throw new AppError('VALIDATION', 400, {}, 'Only JPEG and PNG photos are allowed');
  const id = crypto.randomUUID();
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(fileOf(id), buf, { flag: 'wx' });
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  try {
    db()
      .prepare('INSERT INTO upload (id, owner_id, mime, size_bytes, sha256, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, ownerId, mime, buf.length, sha256, nowIso());
  } catch (err) {
    fs.rmSync(fileOf(id), { force: true });
    throw err;
  }
  return { id, mime, sizeBytes: buf.length };
}

export function getUpload(id) {
  if (!UUID_RE.test(id)) return null;
  return db().prepare('SELECT * FROM upload WHERE id = ?').get(id) ?? null;
}

export function canRead(user, row) {
  if (row.owner_id === user.id) return true;
  if (user.role === 'OPS' || user.role === 'FINANCE') return true;
  return accessRules.some((rule) => rule(user, row));
}

/** Routes under /api/v1: POST /uploads (multipart field "file"), GET /uploads/:id. */
export function uploadRoutes() {
  const r = Router();
  const parse = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  }).single('file');

  r.post('/uploads', auth(), parse, (req, res) => {
    if (!req.file) throw new AppError('VALIDATION', 400, { problems: [{ field: 'file', issue: 'required' }] });
    res.status(201).json(saveImage(req.user.id, req.file.buffer));
  });

  r.get('/uploads/:id', auth(), (req, res) => {
    const row = getUpload(req.params.id);
    // Same 404 for "missing" and "not yours", so ids cannot be probed.
    if (!row || !canRead(req.user, row)) throw new AppError('NOT_FOUND', 404, {}, 'Photo not found');
    res.set({
      'Content-Type': row.mime,
      'Content-Length': String(row.size_bytes),
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
    });
    fs.createReadStream(fileOf(row.id)).pipe(res);
  });
  return r;
}

export const uploads = { saveImage, getUpload, canRead, addAccessRule, resetAccessRules, setUploadDir, sniffImage, uploadRoutes };
export default uploads;
