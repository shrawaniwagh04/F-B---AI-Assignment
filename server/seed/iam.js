// Seed step for MOD-01 IAM (IAM-T-16, Q-37 default: the first ops user comes from the seed).
// 1 OPS, 1 FINANCE, 3 COOK, 2 RIDER, 10 SUBSCRIBER accounts. Running it again adds nothing.
// Log in with the phone number; the one-time code is printed to the server log (Q-36 default).

import { tx } from '../src/core/db.js';
import { nowIso } from '../src/core/clock.js';
import * as repo from '../src/modules/iam/repo.js';
import { createStaff } from '../src/modules/iam/service.js';
import { sha256 } from '../src/modules/iam/otp.js';

const phone = (n) => `+9198000000${String(n).padStart(2, '0')}`;

export const SEED_USERS = {
  ops: { role: 'OPS', name: 'Asha Ops', phone: phone(1) },
  staff: [
    { role: 'FINANCE', name: 'Farhan Finance', phone: phone(2) },
    { role: 'COOK', name: 'Kamala Cook', phone: phone(3) },
    { role: 'COOK', name: 'Meena Cook', phone: phone(4) },
    { role: 'COOK', name: 'Sunita Cook', phone: phone(5) },
    { role: 'RIDER', name: 'Ravi Rider', phone: phone(6) },
    { role: 'RIDER', name: 'Rohit Rider', phone: phone(7) },
  ],
  subscribers: Array.from({ length: 10 }, (_, i) => ({ role: 'SUBSCRIBER', name: `Subscriber ${i + 1}`, phone: phone(10 + i) })),
};

export function seedIam() {
  let added = 0;
  // First ops user: no creator.
  let ops = repo.userByPhone(SEED_USERS.ops.phone);
  if (!ops) {
    const id = tx.immediate((conn) => repo.insertUser({ ...SEED_USERS.ops, createdAt: nowIso() }, conn));
    ops = repo.userById(id);
    added++;
  }
  // Staff through the same path ops uses (publishes user.created, so MOD-02 makes cook profiles).
  for (const u of SEED_USERS.staff) {
    if (repo.userByPhone(u.phone)) continue;
    createStaff({ id: ops.id, role: 'OPS' }, u);
    added++;
  }
  // Subscribers sign themselves up in the app; here they are inserted with their PHONE identity key.
  for (const u of SEED_USERS.subscribers) {
    if (repo.userByPhone(u.phone)) continue;
    tx.immediate((conn) => {
      const createdAt = nowIso();
      const id = repo.insertUser({ ...u, createdAt }, conn);
      repo.addIdentityKey({ userId: id, kind: 'PHONE', valueHash: sha256(u.phone), createdAt }, conn);
    });
    added++;
  }
  return `${added} user(s) added (ops login: ${SEED_USERS.ops.phone})`;
}
