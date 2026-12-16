// MOD-01 IAM tests, from modules/MOD-01-identity-accounts/test-cases.md (IAM-TC-01 – TC-23).
// Fake clock throughout; one-time codes are captured from core/notify.js by the harness.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from 'express';
import { setupTest, startHttp, factories, login, lastOtp } from '../../../test/harness.js';
import { createApp } from '../../app.js';
import { modules } from '../index.js';
import { auth, guard } from '../../core/auth.js';
import { tx, db } from '../../core/db.js';
import * as bus from '../../core/bus.js';
import * as settings from '../../core/settings.js';
import { sha256 } from './otp.js';
import { normalizePhone } from '../../core/phone.js';
import * as service from './service.js';
import { APPS, ROLE_APP } from './roles.js';

const T0 = '2026-12-14 08:00';
const t = setupTest({ now: T0 });

// Test-only routes guarded for RIDER and OPS, so a token can be tried on another role's routes (IAM-TC-04).
const probe = {
  code: 'probe',
  routes() {
    const r = Router();
    r.get('/probe/rider', auth(), guard('RIDER'), (req, res) => res.json({ secret: 'rider data' }));
    r.get('/probe/ops', auth(), guard('OPS'), (req, res) => res.json({ secret: 'ops data' }));
    return r;
  },
};
const http = await startHttp(createApp({ modules: [...modules, probe], webDist: null }));
const api = (p) => `/api/v1${p}`;

// Test data (test-cases.md Section 2)
const ops1 = factories.build('user', { role: 'OPS', name: 'Ops One', phone: '+919800000001' });
const sub1 = factories.build('user', { role: 'SUBSCRIBER', name: 'Sub One', phone: '+919800000010' });
const opsToken = async () => (await login(http, ops1)).token;

async function signUp(phone, { name = 'New Person', deviceId = 'dev-A' } = {}) {
  const otp = await http.post(api('/auth/otp'), { body: { phone, purpose: 'SIGNUP' } });
  if (otp.status !== 200) return { otp };
  const res = await http.post(api('/auth/signup'), {
    body: { challengeId: otp.body.challengeId, code: lastOtp(normalizePhone(phone)), name, deviceId },
  });
  return { otp, res };
}

async function createStaff(token, role, phone, name = `${role} person`) {
  return http.post(api('/admin/users'), { token, body: { role, name, phone } });
}

// ---------------------------------------------------------------------------
// 3.1 Acceptance criteria

test('IAM-TC-01 New subscriber signs up and logs in', async () => {
  t.clock.set(T0);
  const { otp, res } = await signUp('+919800000020', { name: 'Priya' });
  assert.equal(otp.status, 200);
  assert.ok(Number.isInteger(otp.body.challengeId));
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.role, 'SUBSCRIBER');
  assert.equal(res.body.user.status, 'ACTIVE');
  const me = await http.get(api('/me'), { token: res.body.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.app, 'CUSTOMER');
  assert.equal(me.body.name, 'Priya');
  // And can log in again later through the login flow.
  const again = await login(http, { phone: '+919800000020', role: 'SUBSCRIBER' });
  assert.equal(again.status, 200);
});

test('IAM-TC-02 Sign-up with an existing phone is refused', async () => {
  const before = db().prepare('SELECT COUNT(*) AS n FROM user WHERE phone = ?').get(sub1.phone).n;
  const challengesBefore = db().prepare('SELECT COUNT(*) AS n FROM otp_challenge').get().n;
  const res = await http.post(api('/auth/otp'), { body: { phone: sub1.phone, purpose: 'SIGNUP' } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'DUPLICATE');
  assert.equal(lastOtp(sub1.phone), null, 'no OTP sent');
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM otp_challenge').get().n, challengesBefore);
  assert.equal(db().prepare('SELECT COUNT(*) AS n FROM user WHERE phone = ?').get(sub1.phone).n, before);
});

test('IAM-TC-03 Each role refused on every wrong app', async () => {
  const users = {
    SUBSCRIBER: sub1,
    COOK: factories.build('user', { role: 'COOK' }),
    RIDER: factories.build('user', { role: 'RIDER' }),
    OPS: ops1,
    FINANCE: factories.build('user', { role: 'FINANCE' }),
  };
  for (const [role, user] of Object.entries(users)) {
    for (const app of APPS) {
      const r = await login(http, { ...user, app });
      if (app === ROLE_APP[role]) {
        assert.equal(r.status, 200, `${role} on ${app}`);
      } else {
        assert.equal(r.status, 403, `${role} on ${app}`);
        assert.equal(r.body.error.code, 'FORBIDDEN');
        assert.equal(r.token, null);
      }
    }
  }
  // Until Q-30: FINANCE only on the OPS app.
  assert.equal((await login(http, { ...users.FINANCE, app: 'OPS' })).status, 200);
});

test('IAM-TC-04 Token of one role refused on another role\'s routes', async () => {
  const cook1 = factories.build('user', { role: 'COOK' });
  const { token } = await login(http, cook1);
  for (const path of ['/probe/rider', '/probe/ops', '/admin/users']) {
    const r = await http.get(api(path), { token });
    assert.equal(r.status, 403, path);
    assert.equal(r.body.error.code, 'FORBIDDEN');
    assert.ok(!JSON.stringify(r.body).includes('data'), 'no data returned');
  }
});

test('IAM-TC-05 Deactivated user cannot log in', async () => {
  const user = factories.build('user', { role: 'SUBSCRIBER' });
  const { token } = await login(http, user);
  assert.equal((await http.get(api('/me'), { token })).status, 200);
  const res = await http.post(api(`/admin/users/${user.id}/deactivate`), { token: await opsToken(), body: { reason: 'Asked to close' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'DEACTIVATED');
  assert.equal((await http.get(api('/me'), { token })).status, 401);
  const again = await login(http, user);
  assert.equal(again.token, null);
  assert.notEqual(again.status, 200);
  assert.equal(lastOtp(user.phone), null, 'no code is sent to a deactivated phone');
});

test('IAM-TC-06 Deactivated user\'s records stay visible', async () => {
  const user = factories.build('user', { role: 'SUBSCRIBER', name: 'Keep Me' });
  const ops = await opsToken();
  await http.post(api(`/admin/users/${user.id}/deactivate`), { token: ops, body: {} });
  const fin1 = factories.build('user', { role: 'FINANCE' });
  const fin = (await login(http, fin1)).token;
  for (const token of [ops, fin]) {
    const r = await http.get(api(`/admin/users/${user.id}`), { token });
    assert.equal(r.status, 200);
    assert.equal(r.body.name, 'Keep Me');
    assert.equal(r.body.phone, user.phone);
    assert.equal(r.body.status, 'DEACTIVATED');
    const list = await http.get(api('/admin/users?status=DEACTIVATED'), { token });
    assert.ok(list.body.items.some((u) => u.id === user.id));
  }
  // Ops meal list (ORD, slot 3/5) and finance ledger (FIN, slot 3/6) are checked when those modules exist.
});

test('IAM-TC-07 Rider warned at logout with unsynced actions; queue kept', { skip: 'Web test (Playwright), built with IAM-T-19 in slot 8' }, () => {});

// ---------------------------------------------------------------------------
// 3.2 Workflows, rules and edge cases

test('IAM-TC-08 Ops creates staff accounts', async () => {
  const token = await opsToken();
  let n = 30;
  for (const role of ['COOK', 'RIDER', 'OPS', 'FINANCE']) {
    const r = await createStaff(token, role, `+9198000001${n++}`);
    assert.equal(r.status, 201, role);
    assert.equal(r.body.role, role);
    assert.equal(r.body.status, 'ACTIVE');
    assert.equal(r.body.createdBy, ops1.id);
  }
  const bad = await createStaff(token, 'SUBSCRIBER', '+919800000199');
  assert.equal(bad.status, 400);
});

test('IAM-TC-09 Non-ops cannot create accounts', async () => {
  const tokens = [
    (await login(http, factories.build('user', { role: 'FINANCE' }))).token,
    (await login(http, factories.build('user', { role: 'COOK' }))).token,
    (await login(http, sub1)).token,
  ];
  const count = () => db().prepare('SELECT COUNT(*) AS n FROM user').get().n;
  const before = count();
  for (const token of tokens) {
    const r = await createStaff(token, 'RIDER', '+919800000150');
    assert.equal(r.status, 403);
  }
  assert.equal(count(), before);
});

test('IAM-TC-10 Cook account is linked to a cook profile', async () => {
  const r = await createStaff(await opsToken(), 'COOK', '+919800000188', 'Linked Cook');
  assert.equal(r.status, 201);
  // COOK-T-03 makes the profile from user.created, after commit.
  const p = db().prepare('SELECT * FROM cook_profile WHERE user_id = ?').get(r.body.id);
  assert.ok(p, 'a profile row exists for the user');
  assert.equal(p.display_name, 'Linked Cook');
  assert.equal(p.status, 'INACTIVE');
});

test('IAM-TC-11 Logout ends only that session', async () => {
  const a = (await login(http, { ...sub1, deviceId: 'dev-A' })).token;
  const b = (await login(http, { ...sub1, deviceId: 'dev-B' })).token;
  const out = await http.post(api('/auth/logout'), { token: a });
  assert.equal(out.status, 204);
  assert.equal((await http.get(api('/me'), { token: a })).status, 401);
  assert.equal((await http.get(api('/me'), { token: b })).status, 200);
});

test('IAM-TC-12 Deactivating a cook with active subscribers starts unavailability', async () => {
  // IAM's part: user.deactivated is published after commit with the cook's id and role.
  // MOD-07 turning it into unavailability is checked in BKP tests (slot 7).
  const seen = [];
  const off = bus.on('user.deactivated', (e) => seen.push(e.payload));
  const cook1 = factories.build('user', { role: 'COOK' });
  const r = await http.post(api(`/admin/users/${cook1.id}/deactivate`), { token: await opsToken(), body: { reason: 'Left' } });
  off();
  assert.equal(r.status, 200);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].userId, cook1.id);
  assert.equal(seen[0].role, 'COOK');
  assert.equal(seen[0].reason, 'Left');
});

test('IAM-TC-13 One role per account; phone cannot hold two accounts', async () => {
  const cook1 = factories.build('user', { role: 'COOK' });
  const r = await createStaff(await opsToken(), 'RIDER', cook1.phone);
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'DUPLICATE');
  const s = await http.post(api('/auth/otp'), { body: { phone: cook1.phone, purpose: 'SIGNUP' } });
  assert.equal(s.status, 409);
  assert.equal(s.body.error.code, 'DUPLICATE');
});

test('IAM-TC-14 Phone stored in E.164; device id stored hashed', async () => {
  const { res } = await signUp('98000 00030', { deviceId: 'dev-X' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.phone, '+919800000030');
  const row = db().prepare('SELECT * FROM user WHERE phone = ?').get('+919800000030');
  assert.ok(row);
  const keys = db().prepare('SELECT kind, value_hash FROM identity_key WHERE user_id = ?').all(row.id);
  const device = keys.find((k) => k.kind === 'DEVICE');
  assert.equal(device.value_hash, sha256('dev-X'));
  assert.equal(keys.find((k) => k.kind === 'PHONE').value_hash, sha256('+919800000030'));
  const raw = JSON.stringify(db().prepare('SELECT * FROM identity_key').all()) + JSON.stringify(db().prepare('SELECT * FROM session').all());
  assert.ok(!raw.includes('dev-X'), 'raw device id never stored');
});

// ---------------------------------------------------------------------------
// 3.3 OTP and session

async function loginOtp(user) {
  const otp = await http.post(api('/auth/otp'), { body: { phone: user.phone, purpose: 'LOGIN', app: ROLE_APP[user.role] } });
  return { challengeId: otp.body.challengeId, code: lastOtp(user.phone) };
}
const submit = (user, { challengeId, code }) =>
  http.post(api('/auth/login'), { body: { challengeId, code, app: ROLE_APP[user.role], deviceId: 'dev-A' } });

test('IAM-TC-15 OTP refused at exactly its expiry', async () => {
  t.clock.set('2026-12-14 09:00:00');
  const late = await loginOtp(sub1);
  t.clock.set('2026-12-14 09:05:00'); // T + 300 s
  const r1 = await submit(sub1, late);
  assert.equal(r1.status, 401);
  assert.equal(r1.body.error.details.reason, 'EXPIRED');
  t.clock.set('2026-12-14 09:10:00');
  const inTime = await loginOtp(sub1);
  t.clock.set('2026-12-14 09:14:59'); // T + 299 s
  assert.equal((await submit(sub1, inTime)).status, 200);
  t.clock.set(T0);
});

test('IAM-TC-16 OTP is single use', async () => {
  const c = await loginOtp(sub1);
  assert.equal((await submit(sub1, c)).status, 200);
  const again = await submit(sub1, c);
  assert.equal(again.status, 401);
  assert.equal(again.body.error.details.reason, 'USED');
});

test('IAM-TC-17 Sixth attempt refused after 5 wrong codes', async () => {
  const c = await loginOtp(sub1);
  const wrong = c.code === '111111' ? '222222' : '111111';
  for (let i = 0; i < 5; i++) {
    const r = await submit(sub1, { ...c, code: wrong });
    assert.equal(r.status, 401);
    assert.equal(r.body.error.details.reason, 'WRONG_CODE');
  }
  const right = await submit(sub1, c);
  assert.equal(right.status, 401);
  assert.equal(right.body.error.details.reason, 'TOO_MANY_ATTEMPTS');
  assert.equal(db().prepare('SELECT attempts FROM otp_challenge WHERE id = ?').get(c.challengeId).attempts, 5);
});

test('IAM-TC-18 Expired session gets 401', async () => {
  t.clock.set(T0);
  const { token } = await login(http, sub1); // CUSTOMER: 30 days
  t.clock.set('2027-01-13 07:59');
  assert.equal((await http.get(api('/me'), { token })).status, 200, 'one minute before expiry');
  t.clock.set('2027-01-13 08:00');
  assert.equal((await http.get(api('/me'), { token })).status, 401, 'at expiry');
  t.clock.set(T0);
  const opsTok = await opsToken(); // OPS: 12 hours
  t.clock.set('2026-12-14 20:00');
  assert.equal((await http.get(api('/me'), { token: opsTok })).status, 401);
  t.clock.set(T0);
});

test('IAM-TC-19 Deactivation ends all sessions at once', async () => {
  const rider1 = factories.build('user', { role: 'RIDER' });
  const a = (await login(http, { ...rider1, deviceId: 'phone-1' })).token;
  const b = (await login(http, { ...rider1, deviceId: 'phone-2' })).token;
  await http.post(api(`/admin/users/${rider1.id}/deactivate`), { token: await opsToken(), body: {} });
  assert.equal((await http.get(api('/me'), { token: a })).status, 401);
  assert.equal((await http.get(api('/me'), { token: b })).status, 401);
  const reasons = db().prepare('SELECT end_reason FROM session WHERE user_id = ?').all(rider1.id).map((r) => r.end_reason);
  assert.deepEqual(reasons, ['DEACTIVATED', 'DEACTIVATED']);
});

test('IAM-TC-20 Ops revokes all sessions of a user', async () => {
  const rider1 = factories.build('user', { role: 'RIDER' });
  const a = (await login(http, { ...rider1, deviceId: 'phone-1' })).token;
  const b = (await login(http, { ...rider1, deviceId: 'phone-2' })).token;
  const r = await http.post(api(`/admin/users/${rider1.id}/sessions/revoke`), { token: await opsToken() });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ended: 2 });
  assert.equal((await http.get(api('/me'), { token: a })).status, 401);
  assert.equal((await http.get(api('/me'), { token: b })).status, 401);
  const detail = await http.get(api(`/admin/users/${rider1.id}`), { token: await opsToken() });
  assert.equal(detail.body.status, 'ACTIVE');
  assert.equal((await login(http, rider1)).status, 200, 'can log in again');
});

test('IAM-TC-21 Unauthenticated calls refused except sign-up and login', async () => {
  assert.equal((await http.get(api('/me'))).status, 401);
  // Cook search (SUB, slot 3) does not exist yet; another authenticated route stands in.
  assert.equal((await http.get(api('/me/notifications'))).status, 401);
  assert.equal((await http.get(api('/admin/users'))).status, 401);
  const otp = await http.post(api('/auth/otp'), { body: { phone: '+919800000099', purpose: 'SIGNUP' } });
  assert.equal(otp.status, 200);
  // Unknown phone on LOGIN: same reply shape as a real account, but no code sent.
  const unknown = await http.post(api('/auth/otp'), { body: { phone: '+919811111111', purpose: 'LOGIN' } });
  assert.equal(unknown.status, 200);
  assert.ok(unknown.body.challengeId);
  assert.equal(lastOtp('+919811111111'), null);
});

test('IAM-TC-22 Changing the setting changes OTP life', async () => {
  settings.set('iam.otpTtlSeconds', 60);
  t.clock.set('2026-12-14 10:00:00');
  const c = await loginOtp(sub1);
  t.clock.set('2026-12-14 10:01:01'); // T + 61 s
  const r = await submit(sub1, c);
  assert.equal(r.status, 401);
  assert.equal(r.body.error.details.reason, 'EXPIRED');
  settings.set('iam.otpTtlSeconds', 300);
  t.clock.set(T0);
});

// ---------------------------------------------------------------------------
// 3.4 Events

test('IAM-TC-23 user.created and user.deactivated published after commit', () => {
  const seen = [];
  const offs = [bus.on('user.created', (e) => seen.push(e)), bus.on('user.deactivated', (e) => seen.push(e))];
  const byOps = { id: ops1.id, role: 'OPS' };

  const created = service.createStaff(byOps, { role: 'COOK', name: 'Event Cook', phone: '+919800000177' });
  assert.deepEqual(seen.map((e) => e.type), ['user.created']);
  assert.deepEqual(seen[0].payload, { userId: created.id, role: 'COOK', createdBy: ops1.id });

  // Rolled back: no event delivered, nothing changed.
  assert.throws(() =>
    tx.immediate(() => {
      service.deactivate(byOps, created.id, { reason: 'test' });
      assert.equal(seen.length, 1, 'not delivered before commit');
      throw new Error('force rollback');
    }),
  );
  assert.equal(seen.length, 1);
  assert.equal(service.getUser(created.id).status, 'ACTIVE');

  service.deactivate(byOps, created.id, { reason: 'test' });
  assert.deepEqual(seen.map((e) => e.type), ['user.created', 'user.deactivated']);
  assert.equal(seen[1].payload.userId, created.id);
  offs.forEach((off) => off());
});

// ---------------------------------------------------------------------------
// Extra (plan Section 5, design 5): PATCH /me, user list filters, self-deactivation

test('IAM extra: PATCH /me updates name and email; list filters and paging', async () => {
  const { token } = await login(http, sub1);
  const r = await http.patch(api('/me'), { token, body: { name: 'Sub Renamed', email: 'sub@example.com', role: 'OPS' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.name, 'Sub Renamed');
  assert.equal(r.body.email, 'sub@example.com');
  assert.equal(r.body.role, 'SUBSCRIBER', 'role cannot be changed through /me');
  const ops = await opsToken();
  const byQ = await http.get(api('/admin/users?q=Renamed'), { token: ops });
  assert.deepEqual(byQ.body.items.map((u) => u.id), [sub1.id]);
  const page1 = await http.get(api('/admin/users?role=COOK&limit=2'), { token: ops });
  assert.equal(page1.body.items.length, 2);
  assert.ok(page1.body.nextCursor);
  const page2 = await http.get(api(`/admin/users?role=COOK&limit=2&cursor=${page1.body.nextCursor}`), { token: ops });
  assert.ok(page2.body.items.every((u) => u.role === 'COOK' && u.id < page1.body.nextCursor));
  const self = await http.post(api(`/admin/users/${ops1.id}/deactivate`), { token: ops, body: {} });
  assert.equal(self.status, 409);
});
