// MOD-03 SUB repo: SQL for saved addresses, dietary needs, subscriptions, members, purchases and
// group invites (SUB design Section 4).

import { db } from '../../core/db.js';

// ---------------------------------------------------------------------------
// Saved addresses (FR-42). A deleted address is hidden (deleted_at) but kept, because meals and
// subscriptions refer to it.

export function addressesOf(userId, conn = db()) {
  return conn.prepare('SELECT * FROM saved_address WHERE user_id = ? AND deleted_at IS NULL ORDER BY id').all(userId);
}

export function addressById(id, conn = db()) {
  return conn.prepare('SELECT * FROM saved_address WHERE id = ?').get(id) ?? null;
}

export function insertAddress(a, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO saved_address (user_id, label, address, lat, lng, drop_note, reception_only, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(a.userId, a.label, a.address, a.lat, a.lng, a.dropNote ?? null, a.receptionOnly ? 1 : 0, a.at);
  return Number(lastInsertRowid);
}

export function updateAddress(id, a, conn = db()) {
  conn
    .prepare('UPDATE saved_address SET label = ?, address = ?, lat = ?, lng = ?, drop_note = ?, reception_only = ? WHERE id = ?')
    .run(a.label, a.address, a.lat, a.lng, a.dropNote ?? null, a.receptionOnly ? 1 : 0, id);
}

export function softDeleteAddress(id, at, conn = db()) {
  conn.prepare('UPDATE saved_address SET deleted_at = ? WHERE id = ?').run(at, id);
}

/** True if a PENDING_PAYMENT or ACTIVE subscription delivers to this address. */
export function addressInUse(id, conn = db()) {
  return Boolean(
    conn.prepare(`SELECT 1 FROM subscription WHERE address_id = ? AND status IN ('PENDING_PAYMENT','ACTIVE') LIMIT 1`).get(id),
  );
}

// ---------------------------------------------------------------------------
// Dietary needs (SUB-WF-03)

export function dietOf(userId, conn = db()) {
  const codes = conn.prepare('SELECT code FROM dietary_need WHERE user_id = ? ORDER BY code').all(userId).map((r) => r.code);
  const note = conn.prepare('SELECT note FROM dietary_note WHERE user_id = ?').get(userId)?.note ?? null;
  return { codes, note };
}

export function replaceDiet(userId, codes, note, at, conn = db()) {
  conn.prepare('DELETE FROM dietary_need WHERE user_id = ?').run(userId);
  const ins = conn.prepare('INSERT INTO dietary_need (user_id, code) VALUES (?, ?)');
  for (const c of codes) ins.run(userId, c);
  conn
    .prepare(
      `INSERT INTO dietary_note (user_id, note, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (user_id) DO UPDATE SET note = excluded.note, updated_at = excluded.updated_at`,
    )
    .run(userId, note ?? null, at);
}

// ---------------------------------------------------------------------------
// Subscriptions

export function subscriptionById(id, conn = db()) {
  return conn.prepare('SELECT * FROM subscription WHERE id = ?').get(id) ?? null;
}

export function insertSubscription(s, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO subscription (owner_id, cook_id, period_month, start_date, end_date, address_id, price_version_id,
         cook_price_paise, commission_paise, meal_price_paise, diet_mismatch_ack, renewed_from_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_PAYMENT', ?)`,
    )
    .run(
      s.ownerId,
      s.cookId,
      s.periodMonth,
      s.startDate,
      s.endDate,
      s.addressId,
      s.priceVersionId,
      s.cookPricePaise,
      s.commissionPaise,
      s.mealPricePaise,
      s.dietMismatchAck ? 1 : 0,
      s.renewedFromId ?? null,
      s.at,
    );
  return Number(lastInsertRowid);
}

export function setSubscriptionStatus(id, status, { cancelReason = null, activatedAt = null } = {}, conn = db()) {
  conn
    .prepare('UPDATE subscription SET status = ?, cancel_reason = COALESCE(?, cancel_reason), activated_at = COALESCE(?, activated_at) WHERE id = ?')
    .run(status, cancelReason, activatedAt, id);
}

/** Subscriptions with a member `userId` whose status is in `statuses` and that overlap [from, to]. */
export function overlapping(userIds, from, to, conn = db()) {
  if (!userIds.length) return [];
  return conn
    .prepare(
      `SELECT DISTINCT s.*, m.user_id AS member_id FROM subscription s
         JOIN subscription_member m ON m.subscription_id = s.id
        WHERE m.user_id IN (${userIds.map(() => '?').join(',')})
          AND m.status IN ('PENDING_PAYMENT','ACTIVE')
          AND s.status IN ('PENDING_PAYMENT','ACTIVE')
          AND s.start_date <= ? AND s.end_date >= ?`,
    )
    .all(...userIds, to, from);
}

/** Subscriptions where the user is owner or member (SUB-SEC-01). */
export function subscriptionsOfUser(userId, conn = db()) {
  return conn
    .prepare(
      `SELECT DISTINCT s.* FROM subscription s
         LEFT JOIN subscription_member m ON m.subscription_id = s.id
        WHERE s.owner_id = ? OR m.user_id = ?
        ORDER BY s.period_month DESC, s.id DESC`,
    )
    .all(userId, userId);
}

export function listSubscriptions({ cookId, month, status } = {}, conn = db()) {
  const where = [];
  const args = [];
  if (cookId) (where.push('s.cook_id = ?'), args.push(cookId));
  if (month) (where.push('s.period_month = ?'), args.push(month));
  if (status) (where.push('s.status = ?'), args.push(status));
  return conn
    .prepare(
      `SELECT s.*, u.name AS owner_name, u.phone AS owner_phone, c.display_name AS cook_name
         FROM subscription s JOIN user u ON u.id = s.owner_id JOIN cook_profile c ON c.user_id = s.cook_id
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY s.id DESC LIMIT 500`,
    )
    .all(...args);
}

export function activeEndedBefore(date, conn = db()) {
  return conn.prepare(`SELECT * FROM subscription WHERE status = 'ACTIVE' AND end_date < ?`).all(date);
}

export function activeSubscriptions(conn = db()) {
  return conn.prepare(`SELECT * FROM subscription WHERE status = 'ACTIVE'`).all();
}

// ---------------------------------------------------------------------------
// Members

export function insertMember({ subscriptionId, userId, fromDate }, conn = db()) {
  conn
    .prepare(`INSERT INTO subscription_member (subscription_id, user_id, from_date, status) VALUES (?, ?, ?, 'PENDING_PAYMENT')`)
    .run(subscriptionId, userId, fromDate);
}

export function membersOf(subscriptionId, conn = db()) {
  return conn
    .prepare(
      `SELECT m.*, u.name, u.phone FROM subscription_member m JOIN user u ON u.id = m.user_id
        WHERE m.subscription_id = ? ORDER BY (m.user_id = (SELECT owner_id FROM subscription WHERE id = ?)) DESC, m.user_id`,
    )
    .all(subscriptionId, subscriptionId);
}

export function memberOf(subscriptionId, userId, conn = db()) {
  return conn.prepare('SELECT * FROM subscription_member WHERE subscription_id = ? AND user_id = ?').get(subscriptionId, userId) ?? null;
}

export function setMembersStatus(subscriptionId, userIds, status, conn = db()) {
  const st = conn.prepare('UPDATE subscription_member SET status = ? WHERE subscription_id = ? AND user_id = ?');
  for (const u of userIds) st.run(status, subscriptionId, u);
}

export function deleteMember(subscriptionId, userId, conn = db()) {
  conn.prepare('DELETE FROM subscription_member WHERE subscription_id = ? AND user_id = ?').run(subscriptionId, userId);
}

// ---------------------------------------------------------------------------
// Purchases (the unit MOD-13 collects payment for)

export function insertPurchase(p, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO subscription_purchase (subscription_id, kind, member_ids_json, working_days, meals, gross_paise,
         credit_applied_paise, due_paise, hold_expires_at, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
    )
    .run(p.subscriptionId, p.kind, JSON.stringify(p.memberIds), p.workingDays, p.meals, p.grossPaise, p.creditAppliedPaise, p.duePaise, p.holdExpiresAt, p.at);
  return Number(lastInsertRowid);
}

export function purchaseById(id, conn = db()) {
  return conn.prepare('SELECT * FROM subscription_purchase WHERE id = ?').get(id) ?? null;
}

export function purchasesOf(subscriptionId, conn = db()) {
  return conn.prepare('SELECT * FROM subscription_purchase WHERE subscription_id = ? ORDER BY id').all(subscriptionId);
}

export function setPurchaseStatus(id, status, conn = db()) {
  conn.prepare('UPDATE subscription_purchase SET status = ? WHERE id = ?').run(status, id);
}

/** PENDING purchases whose hold has run out (hold_expires_at ≤ now; SUB-TC-17 expects expiry at T + 15 min). */
export function expiredHolds(nowIso, conn = db()) {
  return conn.prepare(`SELECT * FROM subscription_purchase WHERE status = 'PENDING' AND hold_expires_at <= ?`).all(nowIso);
}

/** Credit set aside by the owner's PENDING purchases, so it is not used twice (Q-13). */
export function pendingCredit(ownerId, conn = db()) {
  return conn
    .prepare(
      `SELECT COALESCE(SUM(p.credit_applied_paise), 0) AS n FROM subscription_purchase p
         JOIN subscription s ON s.id = p.subscription_id WHERE s.owner_id = ? AND p.status = 'PENDING'`,
    )
    .get(ownerId).n;
}

// ---------------------------------------------------------------------------
// Group invites (SUB-SEC-05)

export function insertInvite(i, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare('INSERT INTO group_invite (owner_id, subscription_id, phone, token_hash, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(i.ownerId, i.subscriptionId ?? null, i.phone, i.tokenHash, i.expiresAt);
  return Number(lastInsertRowid);
}

export function inviteByHash(hash, conn = db()) {
  return conn.prepare('SELECT * FROM group_invite WHERE token_hash = ?').get(hash) ?? null;
}

export function acceptInvite(id, userId, at, conn = db()) {
  conn.prepare('UPDATE group_invite SET accepted_by = ?, accepted_at = ? WHERE id = ? AND accepted_by IS NULL').run(userId, at, id);
}

export function invitesOf(ownerId, conn = db()) {
  return conn
    .prepare(
      `SELECT i.*, u.name AS accepted_name FROM group_invite i LEFT JOIN user u ON u.id = i.accepted_by
        WHERE i.owner_id = ? ORDER BY i.id DESC`,
    )
    .all(ownerId);
}

/** True if `userId` accepted an invite from `ownerId` (SUB design 5.3 step 1). */
export function hasAccepted(ownerId, userId, conn = db()) {
  return Boolean(conn.prepare('SELECT 1 FROM group_invite WHERE owner_id = ? AND accepted_by = ? LIMIT 1').get(ownerId, userId));
}
