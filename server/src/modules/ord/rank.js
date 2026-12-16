// MOD-06 ORD ranking (ORD-T-12, ORD design 5.6; ORD-WF-06, ORD-RL-04, FR-61, FR-62, ORD-EC-05, Q-27
// default). score = smoothed rating R + new-cook boost B:
//   m = mean of all ratings across cooks (4.0 when there are none)
//   R = (C × m + Σscores) / (C + n), C = ord.rank.priorWeight, n = the cook's rating count
//   B = ord.rank.newCookBoost × max(0, 1 − ageDays / ord.rank.newCookDays)
// A cook with no ratings sits at the mean, not the bottom; a new cook gets a boost on top.
// Used for search order (SUB) and as a tie-break after distance for backup (BKP, D-13).
// Cached in cook_rank; rebuilt on rating.changed, nightly (rebuildRanking 00:15) and on ord.rank.* changes.

import { db, tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import * as settings from '../../core/settings.js';
import { ratingStats } from '../rat/stub.js';

export const DEFAULT_MEAN = 4.0;

function cooks(conn = db()) {
  return conn.prepare('SELECT user_id, joined_at FROM cook_profile').all();
}

/** { cookId → parts } for every cook, computed now. */
export function computeAll(conn = db()) {
  const list = cooks(conn).map((c) => ({ ...c, stats: ratingStats(c.user_id) }));
  const total = list.reduce((a, c) => ({ count: a.count + c.stats.count, sum: a.sum + c.stats.sum }), { count: 0, sum: 0 });
  const m = total.count ? total.sum / total.count : DEFAULT_MEAN;
  const C = settings.get('ord.rank.priorWeight');
  const boost = settings.get('ord.rank.newCookBoost');
  const days = settings.get('ord.rank.newCookDays');
  const t = now().getTime();
  return list.map((c) => {
    const ratingPart = (C * m + c.stats.sum) / (C + c.stats.count);
    const age = Math.max(0, (t - Date.parse(c.joined_at)) / 86400000);
    const boostPart = boost * Math.max(0, 1 - age / days);
    return { cookId: c.user_id, ratingPart, boostPart, score: ratingPart + boostPart, mean: m };
  });
}

/** Rebuild the cook_rank cache for every cook (the mean is shared, so one cook's change moves all). */
export function rebuildRanking(conn) {
  return tx.immediate((c) => {
    const at = nowIso();
    const rows = computeAll(c);
    const up = c.prepare(
      `INSERT INTO cook_rank (cook_id, score, rating_part, boost_part, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (cook_id) DO UPDATE SET score = excluded.score, rating_part = excluded.rating_part,
         boost_part = excluded.boost_part, updated_at = excluded.updated_at`,
    );
    for (const r of rows) up.run(r.cookId, r.score, r.ratingPart, r.boostPart, at);
    return rows.length;
  }, conn);
}

/** Cached score; computed and stored when the cache has no row yet. */
export function rankScore(cookId, conn = db()) {
  const row = conn.prepare('SELECT score FROM cook_rank WHERE cook_id = ?').get(cookId);
  if (row) return row.score;
  rebuildRanking();
  return conn.prepare('SELECT score FROM cook_rank WHERE cook_id = ?').get(cookId)?.score ?? DEFAULT_MEAN;
}

export function rankingRows(conn = db()) {
  return conn
    .prepare(
      `SELECT r.*, p.display_name, p.area_name, p.joined_at FROM cook_rank r JOIN cook_profile p ON p.user_id = r.cook_id
        ORDER BY r.score DESC`,
    )
    .all()
    .map((r) => ({
      cookId: r.cook_id,
      displayName: r.display_name,
      areaName: r.area_name,
      joinedAt: r.joined_at,
      score: r.score,
      ratingPart: r.rating_part,
      boostPart: r.boost_part,
      updatedAt: r.updated_at,
    }));
}
