// Test harness (CORE-T-13). `node --test` runs each test file in its own process, so each
// file gets a fresh database by calling setupTest() once.
//
//   import { setupTest, startHttp, factories } from '../harness.js';
//   const t = setupTest();                    // fresh :memory: db, migrations, fake clock, settings
//   t.clock.set('2026-12-14 08:44');          // IST local time, or ISO UTC
//   const http = await startHttp();           // real HTTP server on a random port
//   const res = await http.get('/api/v1/me/notifications', { token });
//
// Factories: modules register builders in their slot (IAM: user; COOK: cook; SUB:
// subscription; ORD: meal), e.g. factories.define('user', (overrides) => {...}).
//
// Login: IAM's init() installs the real session resolver. login(http, user) signs a user
// in through POST /auth/otp + /auth/login (the code is captured from core/notify.js) and
// returns the bearer token. useTestAuth() swaps in a token map instead, for core tests
// that run without IAM.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { bootstrap } from '../src/bootstrap.js';
import { createApp } from '../src/app.js';
import { closeDb } from '../src/core/db.js';
import { useFakeClock } from '../src/core/clock.js';
import { setSessionResolver } from '../src/core/auth.js';
import { setUploadDir, resetAccessRules } from '../src/core/uploads.js';
import { setErrorLogger } from '../src/core/bus.js';
import { setLoggers } from '../src/core/jobs.js';
import { setOtpSender } from '../src/core/notify.js';
import { tx } from '../src/core/db.js';
import { nowIso } from '../src/core/clock.js';
import * as iamRepo from '../src/modules/iam/repo.js';
import { toUserDto } from '../src/modules/iam/service.js';
import * as cookRepo from '../src/modules/cook/repo.js';
import { ensureProfile, priceSplit, currentPrice, cutoffAt as cookCutoffAt } from '../src/modules/cook/service.js';
import * as subRepo from '../src/modules/sub/repo.js';
import * as subService from '../src/modules/sub/service.js';
import { onPurchasePaid } from '../src/modules/sub/purchase.js';
import * as ordRepo from '../src/modules/ord/repo.js';
import { nextCode } from '../src/modules/ord/meals.js';

process.env.NODE_ENV = 'test';

/** Monday 14 Dec 2026, 08:00 IST: a working day, before a 09:00 cook's 08:45 cut-off. */
export const DEFAULT_NOW = '2026-12-14 08:00';

/**
 * Fresh database and fake clock for this test file.
 * opts: { modules, now, dbPath, quiet = true }
 */
export function setupTest({ modules, now = DEFAULT_NOW, dbPath = ':memory:', quiet = true } = {}) {
  const clock = useFakeClock(now);
  // Reset before bootstrap: module init() (IAM) installs the real session resolver and access rules.
  setSessionResolver(null);
  resetAccessRules();
  const { conn } = bootstrap({ dbPath, ...(modules && { modules }) });
  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dabba-uploads-'));
  setUploadDir(uploadDir);
  sentCodes.clear();
  setOtpSender((phone, code) => sentCodes.set(phone, code));
  const logged = [];
  if (quiet) {
    setErrorLogger((msg, err) => logged.push({ msg, err }));
    setLoggers({ info: () => {}, error: (msg, err) => logged.push({ msg, err }) });
  }
  after(() => {
    closeDb();
    clock.restore();
    fs.rmSync(uploadDir, { recursive: true, force: true });
  });
  return { clock, conn, uploadDir, logged, otp: { last: lastOtp } };
}

// ---------------------------------------------------------------------------
// One-time codes and login (MOD-01 IAM). setupTest() captures every code that
// core/notify.js would send; lastOtp(phone) reads the latest one.

const sentCodes = new Map(); // phone -> last code sent

export function lastOtp(phone) {
  return sentCodes.get(phone) ?? null;
}

/**
 * Sign in through POST /auth/otp + /auth/login. user: { phone, role } (app defaults to the
 * role's app). Returns { token, user, status, body } — token is null if login was refused.
 */
export async function login(http, { phone, role, app, deviceId = 'test-device' }) {
  const ROLE_APP = { SUBSCRIBER: 'CUSTOMER', COOK: 'COOK', RIDER: 'RIDER', OPS: 'OPS', FINANCE: 'OPS' };
  const appName = app ?? ROLE_APP[role];
  sentCodes.delete(phone);
  const otp = await http.post('/api/v1/auth/otp', { body: { phone, purpose: 'LOGIN', app: appName } });
  if (otp.status !== 200) return { token: null, status: otp.status, body: otp.body };
  const code = lastOtp(phone) ?? '000000'; // no code is sent for unknown or deactivated phones
  const res = await http.post('/api/v1/auth/login', {
    body: { challengeId: otp.body.challengeId, code, app: appName, deviceId },
  });
  return { token: res.body?.token ?? null, user: res.body?.user, status: res.status, body: res.body };
}

/** Start the Express app on a random port. Closed automatically after the file's tests. */
export async function startHttp(app = createApp({ webDist: null })) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  after(() => new Promise((resolve) => server.close(resolve)));

  async function request(method, url, { body, token, headers = {}, form } = {}) {
    const h = { ...headers };
    if (token) h.authorization = `Bearer ${token}`;
    let payload;
    if (form) payload = form;
    else if (body !== undefined) {
      h['content-type'] = 'application/json';
      payload = typeof body === 'string' ? body : JSON.stringify(body);
    }
    const res = await fetch(baseUrl + url, { method, headers: h, body: payload });
    const type = res.headers.get('content-type') ?? '';
    const data = type.includes('application/json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, body: data };
  }

  return {
    baseUrl,
    server,
    request,
    get: (url, o) => request('GET', url, o),
    post: (url, o) => request('POST', url, o),
    put: (url, o) => request('PUT', url, o),
    patch: (url, o) => request('PATCH', url, o),
    delete: (url, o) => request('DELETE', url, o),
  };
}

/** Test-only session resolver. Returns tokenFor(user) → bearer token for { id, role, app }. */
export function useTestAuth() {
  const tokens = new Map();
  setSessionResolver((token) => tokens.get(token) ?? null);
  let n = 0;
  return {
    tokenFor(user) {
      const token = `test-${++n}-${user.role}-${user.id}`;
      tokens.set(token, { app: null, ...user });
      return token;
    },
    revoke(token) {
      tokens.delete(token);
    },
  };
}

// ---------------------------------------------------------------------------
// Factories

const builders = new Map();
const sequences = new Map();

export const factories = {
  /** builder(overrides, { seq }) → created record */
  define(name, builder) {
    builders.set(name, builder);
  },
  build(name, overrides = {}) {
    const b = builders.get(name);
    if (!b) throw new Error(`No factory "${name}": it is added with its module (see test/harness.js)`);
    const seq = (sequences.get(name) ?? 0) + 1;
    sequences.set(name, seq);
    return b(overrides, { seq });
  },
  has: (name) => builders.has(name),
};

// IAM: user. Inserted directly (no OTP); log in with login(http, user).
// overrides: { role = 'SUBSCRIBER', name, phone, createdBy, status }
factories.define('user', (o, { seq }) => {
  const id = tx.immediate((conn) => {
    const newId = iamRepo.insertUser(
      {
        role: o.role ?? 'SUBSCRIBER',
        name: o.name ?? `Test user ${seq}`,
        phone: o.phone ?? `+9197${String(seq).padStart(8, '0')}`,
        createdAt: nowIso(),
        createdBy: o.createdBy ?? null,
      },
      conn,
    );
    if (o.status === 'DEACTIVATED') iamRepo.markDeactivated(newId, { at: nowIso(), by: null }, conn);
    return newId;
  });
  return toUserDto(iamRepo.userById(id));
});

// COOK: a COOK user with a complete, ACTIVE profile (like cook1 in COOK test-cases.md).
// overrides: { user overrides…, cookingStartTime = '09:00', priceRupees = 120, mealsPerDay = 10,
//   lat = 18.5204, lng = 73.8567, areaName, kitchenAddress, capabilities = [], complete = true }
// Returns the user DTO plus { cookId }. With complete: false only the empty INACTIVE profile is made.
factories.define('cook', (o, { seq }) => {
  const user = factories.build('user', { ...o, role: 'COOK' });
  ensureProfile(user.id);
  if (o.complete === false) return { ...user, cookId: user.id };
  tx.immediate((conn) => {
    const at = nowIso();
    const p = cookRepo.profileOf(user.id, conn);
    cookRepo.updateProfile(
      user.id,
      {
        displayName: p.display_name,
        bio: null,
        kitchenAddress: o.kitchenAddress ?? `Kitchen ${seq}, Pune`,
        areaName: o.areaName ?? `Area ${seq}`,
        lat: o.lat ?? 18.5204,
        lng: o.lng ?? 73.8567,
        cookingStartTime: o.cookingStartTime ?? '09:00',
        at,
      },
      conn,
    );
    cookRepo.replaceCapabilities(user.id, o.capabilities ?? [], conn);
    cookRepo.insertCapacity({ cookId: user.id, mealsPerDay: o.mealsPerDay ?? 10, effectiveFrom: '2000-01-03', at, by: user.id }, conn);
    cookRepo.insertPrice({ cookId: user.id, pricePaise: (o.priceRupees ?? 120) * 100, at, by: user.id }, conn);
    cookRepo.setStatus(user.id, 'ACTIVE', at, conn);
  });
  return { ...user, cookId: user.id };
});

// SUB: a saved address for a subscriber. overrides: { userId (required), lat, lng, label, address,
// receptionOnly, dropNote }. Returns the address row's id and fields.
factories.define('address', (o, { seq }) => {
  if (!o.userId) throw new Error('address factory needs userId');
  const id = tx.immediate((conn) =>
    subRepo.insertAddress(
      {
        userId: o.userId,
        label: o.label ?? `Office ${seq}`,
        address: o.address ?? `Desk ${seq}, Pune`,
        lat: o.lat ?? 18.5204,
        lng: o.lng ?? 73.8567,
        dropNote: o.dropNote ?? null,
        receptionOnly: o.receptionOnly ?? false,
        at: nowIso(),
      },
      conn,
    ),
  );
  return { id, ...subRepo.addressById(id) };
});

// ORD: one meal row as a fixture (state set-up for tests, not the purchase path).
// overrides: { cookId (required), date (required), status = 'SCHEDULED', subscriberId, addressId,
//   subscriptionId, trialId, cookPricePaise }. Makes a subscriber and address when not given.
factories.define('meal', (o) => {
  if (!o.cookId || !o.date) throw new Error('meal factory needs cookId and date');
  const subscriberId = o.subscriberId ?? factories.build('user', { role: 'SUBSCRIBER' }).id;
  const addressId = o.addressId ?? factories.build('address', { userId: subscriberId }).id;
  const price = o.cookPricePaise ? priceSplit(o.cookPricePaise) : currentPrice(o.cookId);
  const id = tx.immediate((conn) => {
    const at = nowIso();
    const mealId = ordRepo.insertMeal(
      {
        code: nextCode(o.cookId, o.date, conn),
        date: o.date,
        subscriptionId: o.subscriptionId ?? null,
        trialId: o.trialId ?? null,
        subscriberId,
        cookId: o.cookId,
        addressId,
        cutoffAt: cookCutoffAt(o.cookId, o.date, conn).toISOString(),
        dietSnapshotJson: JSON.stringify(o.diet ?? { codes: [], note: null }),
        cookPricePaise: price.cookPricePaise,
        commissionPaise: price.commissionPaise,
        mealPricePaise: price.mealPricePaise,
        status: o.status ?? 'SCHEDULED',
        at,
      },
      conn,
    );
    ordRepo.insertEvent({ mealId, to: o.status ?? 'SCHEDULED', at, source: 'TEST' }, conn);
    return mealId;
  });
  return ordRepo.mealById(id);
});

// SUB: an ACTIVE subscription bought through the real path (quote, hold, activation by a paid
// purchase). overrides: { cookId (required), ownerId, memberIds = [], startDate, addressId, dietMismatchAck }.
// Returns { subscriptionId, purchaseId, ownerId, addressId }.
factories.define('subscription', (o) => {
  if (!o.cookId) throw new Error('subscription factory needs cookId');
  const ownerId = o.ownerId ?? factories.build('user', { role: 'SUBSCRIBER' }).id;
  const cookP = cookRepo.profileOf(o.cookId);
  const addressId = o.addressId ?? factories.build('address', { userId: ownerId, lat: cookP.lat, lng: cookP.lng }).id;
  for (const m of o.memberIds ?? []) {
    tx.immediate((conn) => {
      const invId = subRepo.insertInvite({ ownerId, phone: iamRepo.userById(m).phone, tokenHash: `test-${ownerId}-${m}-${Math.random()}`, expiresAt: '2999-01-01T00:00:00.000Z' }, conn);
      subRepo.acceptInvite(invId, m, nowIso(), conn);
    });
  }
  const out = subService.subscribe(ownerId, {
    cookId: o.cookId,
    startDate: o.startDate,
    addressId,
    memberIds: o.memberIds ?? [],
    dietMismatchAck: o.dietMismatchAck ?? true,
  });
  if (out.subscription.status !== 'ACTIVE' && o.pay !== false) onPurchasePaid(out.purchase.id, { cashPaise: out.purchase.duePaise });
  return { subscriptionId: out.subscription.id, purchaseId: out.purchase.id, ownerId, addressId, checkout: out.checkout };
});
