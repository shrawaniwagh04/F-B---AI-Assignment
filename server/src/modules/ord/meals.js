// MOD-06 ORD meal details (ORD-T-06, ORD design 5.2, ORD-WF-01, SUB-RL-04): the box label code,
// the dietary snapshot the cook sees, and refreshing snapshots when a subscriber's needs change.
//
// Doc conflict (reported): design 4 says `code` is UNIQUE, design 5.2 builds it from a *daily*
// sequence. Built as UNIQUE (date, code) in 005_ord.sql.

import { nowIso } from '../../core/clock.js';
import { tx } from '../../core/db.js';
import { dietOf } from '../sub/repo.js';
import { cook } from '../cook/service.js';
import * as repo from './repo.js';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * 4-character cook code: the cook id scrambled (× 7919 mod 32^4, a one-to-one map) and written in
 * Crockford base32, so codes of neighbouring cooks don't look alike.
 */
export function cookCode(cookId) {
  let n = (cookId * 7919) % 32 ** 4;
  let s = '';
  for (let i = 0; i < 4; i++) {
    s = CROCKFORD[n % 32] + s;
    n = Math.floor(n / 32);
  }
  return s;
}

/** Next free code for a cook on a date: "D7K2-0142" (ORD design 5.2). */
export function nextCode(cookId, date, conn) {
  const cc = cookCode(cookId);
  const seq = repo.maxSequence(date, cc, conn) + 1;
  return `${cc}-${String(seq).padStart(4, '0')}`;
}

/** {"codes":[…],"note":…} from the subscriber's dietary needs (SUB-RL-04). */
export function dietSnapshot(userId, conn) {
  const { codes, note } = dietOf(userId, conn);
  return JSON.stringify({ codes, note });
}

/**
 * diet.changed listener: rewrite the snapshot on the user's HELD and SCHEDULED meals; LOCKED and
 * later keep what the cook already saw (SUB design 5.6).
 */
export function refreshDietSnapshots(userId, conn) {
  return tx.immediate((c) => repo.setDietSnapshot(userId, dietSnapshot(userId, c), nowIso(), c), conn);
}

// ---------------------------------------------------------------------------
// ORD-T-08 (pulled forward into slot 4 for CHG-AC-06): when a cook's start time or the setting
// cutoff.minutesBeforeCooking changes, meals not yet locked take the new cut-off from tomorrow;
// today's cut-off never moves (ORD design 5.3, D-10). SKIPPED and PAUSED meals are included because
// their undo is checked against the same cut-off (D-02: one cut-off for every change type).

const OPEN_STATUSES = ['HELD', 'SCHEDULED', 'SKIPPED', 'PAUSED'];

export function recomputeCutoffs({ cookId = null, fromDate }, conn) {
  return tx.immediate((c) => {
    const rows = repo.list({ ...(cookId ? { cookId } : {}), from: fromDate, status: OPEN_STATUSES }, c);
    const at = nowIso();
    let changed = 0;
    for (const m of rows) {
      const next = cook.cutoffAt(m.cook_id, m.date, c).toISOString();
      if (next !== m.cutoff_at) {
        repo.setCutoff(m.id, next, at, c);
        changed++;
      }
    }
    return changed;
  }, conn);
}
