// MOD-03 SUB group invites (SUB-T-11, SUB design 5.5, SUB-WF-05, SUB-SEC-05, Q-04 default).
// A token is 32 random bytes, stored only as its SHA-256, valid 72 hours, single use. The invite
// is for one phone number: only the person signed in with that number can accept it.

import crypto from 'node:crypto';
import { tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { AppError, fail } from '../../core/errors.js';
import { normalizePhone } from '../../core/phone.js';
import { iam } from '../iam/service.js';
import * as repo from './repo.js';

export const INVITE_HOURS = 72;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function createInvite(ownerId, { phone }) {
  const normal = normalizePhone(phone);
  if (!normal) throw new AppError('VALIDATION', 400, { problems: [{ field: 'phone', issue: 'not a valid phone number' }] });
  if (normal === iam.userById(ownerId)?.phone) throw new AppError('VALIDATION', 400, { problems: [{ field: 'phone', issue: 'that is your own number' }] });
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(now().getTime() + INVITE_HOURS * 3600_000).toISOString();
  tx.immediate((c) => repo.insertInvite({ ownerId, phone: normal, tokenHash: sha256(token), expiresAt }, c));
  return { link: `/customer/join/${token}`, token, phone: normal, expiresAt };
}

/** Unknown, expired, used or someone else's invite → 404 (SUB-TC-29: no hint which). */
export function acceptInvite(userId, token) {
  const user = iam.userById(userId);
  return tx.immediate((c) => {
    const inv = repo.inviteByHash(sha256(String(token)), c);
    const gone = () => fail('NOT_FOUND', 'This invite link is not valid any more');
    if (!inv || inv.accepted_by || nowIso() >= inv.expires_at) throw gone();
    if (inv.phone !== user.phone || inv.owner_id === userId) throw gone();
    repo.acceptInvite(inv.id, userId, nowIso(), c);
    const owner = iam.userById(inv.owner_id);
    return { id: inv.id, ownerId: inv.owner_id, ownerName: owner?.name ?? null, acceptedAt: nowIso() };
  });
}

/** Owner's invites: pending and accepted (SUB-S08). */
export function listInvites(ownerId) {
  const t = nowIso();
  return {
    items: repo.invitesOf(ownerId).map((i) => ({
      id: i.id,
      phone: i.phone,
      expiresAt: i.expires_at,
      status: i.accepted_by ? 'ACCEPTED' : t >= i.expires_at ? 'EXPIRED' : 'PENDING',
      acceptedBy: i.accepted_by,
      acceptedName: i.accepted_name,
    })),
  };
}
