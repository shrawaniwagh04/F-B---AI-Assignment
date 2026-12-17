// MOD-07 BKP subscriber notices (BKP-T-10; BKP design 5.4; BKP-WF-04, Q-45 default: told, not asked).
// In-app notification on a move or an unfulfilled lunch, and the note GET /meals shows on the meal.

import { db } from '../../core/db.js';
import { send } from '../../core/notify.js';
import { formatRupees } from '../../core/money.js';
import { cook } from '../cook/service.js';
import { dishOn } from '../ord/reads.js';
import * as repo from './repo.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dayLabel(date) {
  const d = new Date(`${date}T00:00:00Z`);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function tellMoved(meal, unavailability, conn = db()) {
  const p = cook.profileOf(meal.cook_id, conn);
  const dish = dishOn(meal.cook_id, meal.date);
  send(
    meal.subscriber_id,
    {
      kind: 'MEAL_BACKUP',
      title: `New cook for ${dayLabel(meal.date)}`,
      body: `Your cook is unavailable on ${dayLabel(meal.date)}. Your lunch comes from ${p?.display_name ?? 'another cook'} (${p?.area_name ?? ''}).${dish ? ` Dish: ${dish}.` : ''} You pay the same.`,
      refType: 'meal',
      refId: meal.id,
    },
    conn,
  );
}

export function tellUnfulfilled(meal, conn = db()) {
  send(
    meal.subscriber_id,
    {
      kind: 'MEAL_UNFULFILLED',
      title: `No lunch on ${dayLabel(meal.date)}`,
      body: `No cook could make your lunch on ${dayLabel(meal.date)}. You won't be charged; ${formatRupees(meal.meal_price_paise, { paise: false })} is returned to your Dabba balance.`,
      refType: 'meal',
      refId: meal.id,
    },
    conn,
  );
}

/** For GET /meals (BKP-AC-05): { backup: { fromCookName, reason } } or { unfulfilled: true }. */
export function backupInfo(meal) {
  if (meal.status === 'UNFULFILLED') return { unfulfilled: true };
  if (meal.cook_id === meal.original_cook_id) return {};
  const d = repo.lastDecision(meal.id);
  const u = d?.unavailability_id ? repo.unavailabilityById(d.unavailability_id) : null;
  return { backup: { fromCookName: cook.profileOf(meal.original_cook_id)?.display_name ?? null, reason: u?.reason ?? null } };
}
