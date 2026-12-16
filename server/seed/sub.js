// Seed step for MOD-03 SUB (SUB-T-16): addresses and dietary needs for the 10 subscribers, and 6
// active subscriptions for this month (one a group of 3), bought through the real path (quote,
// hold, then activation as if the gateway had confirmed). Running it again adds nothing.

import crypto from 'node:crypto';
import { tx } from '../src/core/db.js';
import { nowIso } from '../src/core/clock.js';
import { AppError } from '../src/core/errors.js';
import * as iamRepo from '../src/modules/iam/repo.js';
import * as repo from '../src/modules/sub/repo.js';
import * as service from '../src/modules/sub/service.js';
import { onPurchasePaid } from '../src/modules/sub/purchase.js';
import { SEED_USERS } from './iam.js';

// Offices near the seeded kitchens (Kothrud, Baner, Viman Nagar), all within 5 km.
const PLACES = [
  { label: 'Office', address: 'Karve Road office, Kothrud', lat: 18.5018, lng: 73.8256, near: 0 },
  { label: 'Office', address: 'Westend Mall offices, Aundh', lat: 18.5615, lng: 73.8077, near: 1 },
  { label: 'Office', address: 'Phoenix Marketcity offices, Viman Nagar', lat: 18.5622, lng: 73.9167, near: 2 },
];
// Kitchen each subscriber eats from (their address is near it).
const KITCHEN_OF = [0, 0, 0, 1, 1, 2, 1, 2, 0, 1];
const DIETS = [['JAIN'], [], ['PEANUT'], ['VEG'], [], [], ['EGG'], [], ['PEANUT'], []];

// [owner index, member indexes, kitchen index]
const SUBSCRIPTIONS = [
  [0, [1, 2], 0], // group of 3 with the Kothrud cook
  [3, [], 1],
  [4, [], 1],
  [5, [], 2],
  [6, [], 1],
  [7, [], 2],
];

export function seedSub() {
  const subs = SEED_USERS.subscribers.map((u) => iamRepo.userByPhone(u.phone));
  const cooks = SEED_USERS.staff.filter((u) => u.role === 'COOK').map((u) => iamRepo.userByPhone(u.phone));
  subs.forEach((u, i) => {
    if (repo.addressesOf(u.id).length) return;
    const place = PLACES[KITCHEN_OF[i]];
    tx.immediate((c) => {
      repo.insertAddress({ userId: u.id, label: place.label, address: place.address, lat: place.lat, lng: place.lng, dropNote: 'Leave at reception', receptionOnly: i % 4 === 0, at: nowIso() }, c);
      if (DIETS[i].length) repo.replaceDiet(u.id, DIETS[i].includes('JAIN') ? ['JAIN', 'VEG'] : DIETS[i], null, nowIso(), c);
    });
  });
  let created = 0;
  for (const [ownerIdx, memberIdxs, kitchen] of SUBSCRIPTIONS) {
    const owner = subs[ownerIdx];
    if (repo.subscriptionsOfUser(owner.id).length) continue;
    const members = memberIdxs.map((m) => subs[m]);
    tx.immediate((c) => {
      for (const m of members) {
        const id = repo.insertInvite(
          { ownerId: owner.id, phone: m.phone, tokenHash: crypto.randomBytes(32).toString('hex'), expiresAt: nowIso() },
          c,
        );
        repo.acceptInvite(id, m.id, nowIso(), c);
      }
    });
    const addressId = repo.addressesOf(owner.id)[0].id;
    const body = { cookId: cooks[kitchen].id, addressId, memberIds: members.map((m) => m.id), dietMismatchAck: true };
    let out;
    try {
      out = service.subscribe(owner.id, body);
    } catch (err) {
      // No working day left this month: take next month instead.
      if (!(err instanceof AppError) || err.code !== 'NOT_WORKING_DAY') throw err;
      const next = new Date(Date.now() + 10 * 86400_000).toISOString().slice(0, 7);
      out = service.subscribe(owner.id, { ...body, startDate: `${next}-01` });
    }
    if (out.subscription.status !== 'ACTIVE') onPurchasePaid(out.purchase.id, { cashPaise: out.purchase.duePaise });
    created++;
  }
  return `${subs.length} subscriber profile(s) checked, ${created} subscription(s) created`;
}
