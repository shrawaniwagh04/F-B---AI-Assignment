// CORE-T-01 app, CORE-T-05 errors, CORE-T-11 notifications, CORE-T-12 uploads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from 'express';
import { setupTest, startHttp, useTestAuth } from '../harness.js';
import { createApp } from '../../src/app.js';
import { AppError, validate } from '../../src/core/errors.js';
import { auth, guard } from '../../src/core/auth.js';
import * as notify from '../../src/core/notify.js';
import { addAccessRule } from '../../src/core/uploads.js';

setupTest();

// A throw-away module to exercise the mounting, guard and error mapper.
const demo = {
  code: 'demo',
  routes() {
    const r = Router();
    r.get('/demo/cook-only', auth(), guard('COOK'), (req, res) => res.json({ me: req.user.id }));
    r.post('/demo/validate', (req, res) =>
      res.json(validate({ qty: { type: 'int', required: true, min: 1 }, date: { type: 'date' } }, req.body)),
    );
    r.get('/demo/full', () => {
      throw new AppError('CAPACITY_FULL', undefined, { cookId: 3 }, 'Cook is full');
    });
    r.get('/demo/crash', () => {
      throw new Error('secret internals');
    });
    return r;
  },
};

const http = await startHttp(createApp({ modules: [demo], webDist: null }));
const authz = useTestAuth();
const cook = authz.tokenFor({ id: 11, role: 'COOK', app: 'COOK' });
const rider = authz.tokenFor({ id: 12, role: 'RIDER', app: 'RIDER' });
const ops = authz.tokenFor({ id: 1, role: 'OPS', app: 'OPS' });

test('health and unknown routes', async () => {
  assert.equal((await http.get('/api/v1/health')).body.ok, true);
  const r = await http.get('/api/v1/nope');
  assert.equal(r.status, 404);
  assert.equal(r.body.error.code, 'NOT_FOUND');
});

test('error shape { error: { code, message, details } }', async () => {
  const full = await http.get('/api/v1/demo/full');
  assert.equal(full.status, 409);
  assert.deepEqual(full.body, { error: { code: 'CAPACITY_FULL', message: 'Cook is full', details: { cookId: 3 } } });
  const crash = await http.get('/api/v1/demo/crash');
  assert.equal(crash.status, 500);
  assert.equal(crash.body.error.code, 'INTERNAL');
  assert.ok(!JSON.stringify(crash.body).includes('secret'));
  const badJson = await http.post('/api/v1/demo/validate', { body: '{bad', headers: {} });
  assert.equal(badJson.status, 400);
});

test('validation lists every problem and drops unknown fields', async () => {
  const bad = await http.post('/api/v1/demo/validate', { body: { qty: 0, date: '2026-02-30' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'VALIDATION');
  assert.deepEqual(bad.body.error.details.problems.map((p) => p.field), ['qty', 'date']);
  const ok = await http.post('/api/v1/demo/validate', { body: { qty: 2, amountPaise: 1 } });
  assert.deepEqual(ok.body, { qty: 2 });
});

test('auth: 401 without or with an unknown token; guard: 403 for the wrong role', async () => {
  assert.equal((await http.get('/api/v1/demo/cook-only')).status, 401);
  assert.equal((await http.get('/api/v1/demo/cook-only', { token: 'forged' })).status, 401);
  const wrong = await http.get('/api/v1/demo/cook-only', { token: rider });
  assert.equal(wrong.status, 403);
  assert.equal(wrong.body.error.code, 'FORBIDDEN');
  assert.deepEqual((await http.get('/api/v1/demo/cook-only', { token: cook })).body, { me: 11 });
});

test('notifications: feed, paging, unread count, mark read; others cannot touch them', async () => {
  const ids = [1, 2, 3].map((i) => notify.send(11, { kind: 'TEST', title: `n${i}`, refType: 'meal', refId: 40 + i }));
  notify.send(12, { kind: 'TEST', title: 'rider only' });
  const page1 = await http.get('/api/v1/me/notifications?limit=2', { token: cook });
  assert.equal(page1.status, 200);
  assert.deepEqual(page1.body.items.map((n) => n.title), ['n3', 'n2']);
  assert.equal(page1.body.unreadCount, 3);
  assert.equal(page1.body.items[0].refId, '43');
  const page2 = await http.get(`/api/v1/me/notifications?limit=2&cursor=${page1.body.nextCursor}`, { token: cook });
  assert.deepEqual(page2.body.items.map((n) => n.title), ['n1']);
  assert.equal(page2.body.nextCursor, null);

  assert.equal((await http.post(`/api/v1/me/notifications/${ids[0]}/read`, { token: rider })).status, 404);
  const read = await http.post(`/api/v1/me/notifications/${ids[0]}/read`, { token: cook });
  assert.ok(read.body.readAt);
  const unread = await http.get('/api/v1/me/notifications?unreadOnly=true', { token: cook });
  assert.equal(unread.body.items.length, 2);
  assert.equal((await http.post('/api/v1/me/notifications/read-all', { token: cook })).body.updated, 2);
  assert.equal((await http.get('/api/v1/me/notifications', { token: rider })).body.items.length, 1);
  assert.equal((await http.get('/api/v1/me/notifications?limit=0', { token: cook })).status, 400);
  assert.equal((await http.get('/api/v1/me/notifications')).status, 401);
});

test('dev OTP goes through the replaceable sender', () => {
  const sent = [];
  notify.setOtpSender((phone, code) => sent.push([phone, code]));
  notify.sendOtp('+919812345678', '123456');
  assert.deepEqual(sent, [['+919812345678', '123456']]);
});

const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46]);

function form(buf, name = 'photo.png', type = 'image/png') {
  const f = new FormData();
  f.append('file', new Blob([buf], { type }), name);
  return f;
}

test('uploads: JPEG/PNG only by content, ≤ 5 MB, served only to permitted users', async () => {
  const up = await http.post('/api/v1/uploads', { token: cook, form: form(PNG) });
  assert.equal(up.status, 201);
  assert.equal(up.body.mime, 'image/png');
  const { id } = up.body;

  const mine = await http.get(`/api/v1/uploads/${id}`, { token: cook });
  assert.equal(mine.status, 200);
  assert.equal(mine.headers.get('content-type'), 'image/png');
  assert.ok(Buffer.compare(mine.body, PNG) === 0);
  assert.equal((await http.get(`/api/v1/uploads/${id}`, { token: ops })).status, 200);
  assert.equal((await http.get(`/api/v1/uploads/${id}`, { token: rider })).status, 404);
  assert.equal((await http.get(`/api/v1/uploads/${id}`)).status, 401);
  assert.equal((await http.get('/api/v1/uploads/../../etc/passwd', { token: ops })).status, 404);

  addAccessRule((user, row) => user.role === 'RIDER' && row.owner_id === 11);
  assert.equal((await http.get(`/api/v1/uploads/${id}`, { token: rider })).status, 200);

  assert.equal((await http.post('/api/v1/uploads', { token: cook, form: form(JPEG, 'a.jpg', 'image/jpeg') })).body.mime, 'image/jpeg');
  // A script renamed .png is refused by content.
  const fake = await http.post('/api/v1/uploads', { token: cook, form: form(Buffer.from('<script>x</script>'), 'x.png') });
  assert.equal(fake.status, 400);
  const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
  const tooBig = await http.post('/api/v1/uploads', { token: cook, form: form(big) });
  assert.equal(tooBig.status, 400);
  assert.match(tooBig.body.error.message, /5 MB/);
  assert.equal((await http.post('/api/v1/uploads', { token: cook })).status, 400);
  assert.equal((await http.post('/api/v1/uploads', { form: form(PNG) })).status, 401);
});
