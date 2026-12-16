// MOD-02 COOK repo: SQL for cook_profile, cook_diet_capability, weekly_menu, menu_day,
// capacity_version and price_version (COOK design Section 4). SQL only; rules live in service.js.

import { db } from '../../core/db.js';

// ---------------------------------------------------------------------------
// cook_profile

export function profileOf(cookId, conn = db()) {
  return conn.prepare('SELECT * FROM cook_profile WHERE user_id = ?').get(cookId) ?? null;
}

/** Insert an empty profile unless one exists. Returns true if a row was added. */
export function insertEmptyProfile({ cookId, displayName, cookingStartTime, at }, conn = db()) {
  return (
    conn
      .prepare(
        `INSERT INTO cook_profile (user_id, display_name, cooking_start_time, joined_at, status, updated_at)
         VALUES (?, ?, ?, ?, 'INACTIVE', ?) ON CONFLICT(user_id) DO NOTHING`,
      )
      .run(cookId, displayName, cookingStartTime, at, at).changes > 0
  );
}

/** Update the editable fields; joined_at is never touched (COOK-TC-21). */
export function updateProfile(cookId, p, conn = db()) {
  conn
    .prepare(
      `UPDATE cook_profile SET display_name = ?, bio = ?, kitchen_address = ?, area_name = ?, lat = ?, lng = ?,
         cooking_start_time = ?, updated_at = ? WHERE user_id = ?`,
    )
    .run(p.displayName, p.bio, p.kitchenAddress, p.areaName, p.lat, p.lng, p.cookingStartTime, p.at, cookId);
}

/** Record a start-time change that applies from `fromDate`; earlier dates keep `prevStartTime`. */
export function setStartTimeChange(cookId, { prevStartTime, fromDate }, conn = db()) {
  conn.prepare('UPDATE cook_profile SET prev_start_time = ?, start_time_from = ? WHERE user_id = ?').run(prevStartTime, fromDate, cookId);
}

export function setStatus(cookId, status, at, conn = db()) {
  conn.prepare('UPDATE cook_profile SET status = ?, updated_at = ? WHERE user_id = ?').run(status, at, cookId);
}

export function activeProfiles(conn = db()) {
  return conn.prepare("SELECT * FROM cook_profile WHERE status = 'ACTIVE' ORDER BY user_id").all();
}

/** Profiles joined with the account's status, for the ops list. */
export function listProfiles({ status = null } = {}, conn = db()) {
  return conn
    .prepare(
      `SELECT p.*, u.phone, u.status AS account_status FROM cook_profile p JOIN user u ON u.id = p.user_id
       WHERE (? IS NULL OR p.status = ?) ORDER BY p.user_id`,
    )
    .all(status, status);
}

// ---------------------------------------------------------------------------
// cook_diet_capability

export function capabilitiesOf(cookId, conn = db()) {
  return conn.prepare('SELECT code FROM cook_diet_capability WHERE cook_id = ? ORDER BY code').all(cookId).map((r) => r.code);
}

export function replaceCapabilities(cookId, codes, conn = db()) {
  conn.prepare('DELETE FROM cook_diet_capability WHERE cook_id = ?').run(cookId);
  const ins = conn.prepare('INSERT INTO cook_diet_capability (cook_id, code) VALUES (?, ?)');
  for (const code of codes) ins.run(cookId, code);
}

// ---------------------------------------------------------------------------
// weekly_menu, menu_day

export function menuOf(cookId, weekStart, conn = db()) {
  return conn.prepare('SELECT * FROM weekly_menu WHERE cook_id = ? AND week_start = ?').get(cookId, weekStart) ?? null;
}

export function insertMenu(cookId, weekStart, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare("INSERT INTO weekly_menu (cook_id, week_start, status) VALUES (?, ?, 'DRAFT')")
    .run(cookId, weekStart);
  return Number(lastInsertRowid);
}

export function publishMenu(menuId, at, conn = db()) {
  conn.prepare("UPDATE weekly_menu SET status = 'PUBLISHED', published_at = ? WHERE id = ?").run(at, menuId);
}

export function daysOf(menuId, conn = db()) {
  return conn.prepare('SELECT * FROM menu_day WHERE menu_id = ? ORDER BY date').all(menuId);
}

export function dayOf(menuId, date, conn = db()) {
  return conn.prepare('SELECT * FROM menu_day WHERE menu_id = ? AND date = ?').get(menuId, date) ?? null;
}

export function upsertDay(menuId, { date, dishName, description, at }, conn = db()) {
  conn
    .prepare(
      `INSERT INTO menu_day (menu_id, date, dish_name, description, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(menu_id, date) DO UPDATE SET dish_name = excluded.dish_name,
         description = excluded.description, updated_at = excluded.updated_at`,
    )
    .run(menuId, date, dishName, description ?? null, at);
}

export function deleteDay(menuId, date, conn = db()) {
  conn.prepare('DELETE FROM menu_day WHERE menu_id = ? AND date = ?').run(menuId, date);
}

/** Cook ids with a PUBLISHED menu for a week. */
export function publishedCookIds(weekStart, conn = db()) {
  return new Set(
    conn
      .prepare("SELECT cook_id FROM weekly_menu WHERE week_start = ? AND status = 'PUBLISHED'")
      .all(weekStart)
      .map((r) => r.cook_id),
  );
}

// ---------------------------------------------------------------------------
// capacity_version (insert-only)

export function capacityOn(cookId, date, conn = db()) {
  return (
    conn
      .prepare(
        `SELECT * FROM capacity_version WHERE cook_id = ? AND effective_from <= ?
         ORDER BY effective_from DESC, id DESC LIMIT 1`,
      )
      .get(cookId, date) ?? null
  );
}

export function capacityHistory(cookId, conn = db()) {
  return conn.prepare('SELECT * FROM capacity_version WHERE cook_id = ? ORDER BY id DESC').all(cookId);
}

export function insertCapacity({ cookId, mealsPerDay, effectiveFrom, at, by }, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      'INSERT INTO capacity_version (cook_id, meals_per_day, effective_from, created_at, created_by) VALUES (?, ?, ?, ?, ?)',
    )
    .run(cookId, mealsPerDay, effectiveFrom, at, by);
  return conn.prepare('SELECT * FROM capacity_version WHERE id = ?').get(Number(lastInsertRowid));
}

export function hasCapacity(cookId, conn = db()) {
  return Boolean(conn.prepare('SELECT 1 FROM capacity_version WHERE cook_id = ? LIMIT 1').get(cookId));
}

// ---------------------------------------------------------------------------
// price_version (insert-only)

export function priceAt(cookId, at, conn = db()) {
  return (
    conn
      .prepare(
        `SELECT * FROM price_version WHERE cook_id = ? AND effective_at <= ?
         ORDER BY effective_at DESC, id DESC LIMIT 1`,
      )
      .get(cookId, at) ?? null
  );
}

export function priceHistory(cookId, conn = db()) {
  return conn.prepare('SELECT * FROM price_version WHERE cook_id = ? ORDER BY id DESC').all(cookId);
}

export function insertPrice({ cookId, pricePaise, at, by }, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare('INSERT INTO price_version (cook_id, price_paise, effective_at, created_at, created_by) VALUES (?, ?, ?, ?, ?)')
    .run(cookId, pricePaise, at, at, by);
  return conn.prepare('SELECT * FROM price_version WHERE id = ?').get(Number(lastInsertRowid));
}

export function hasPrice(cookId, conn = db()) {
  return Boolean(conn.prepare('SELECT 1 FROM price_version WHERE cook_id = ? LIMIT 1').get(cookId));
}
