// MOD-05 CHG cut-off check (CHG-T-03, CHG design 5.1; CHG-RL-01, -02, CHG-EC-01, D-02, D-10).
// The cut-off is stored on each meal by ORD; the server clock decides, never the phone.
// A request at the cut-off instant is late.

import { now } from '../../core/clock.js';

export function isBeforeCutoff(meal, at = now()) {
  return at.getTime() < Date.parse(meal.cutoff_at);
}

/** Statuses a subscriber can still change before the cut-off. */
const CHANGEABLE = ['SCHEDULED', 'SKIPPED', 'PAUSED'];

/** { cutoffAt, canChange } added to every meal sent to the Customer app. */
export function changeInfo(meal) {
  return { cutoffAt: meal.cutoff_at, canChange: CHANGEABLE.includes(meal.status) && isBeforeCutoff(meal) };
}
