// MOD-02 COOK jobs (COOK design 5.3 step 4, Section 7; COOK-EC-02, Q-14 default).
// menuDeadline: at cook.menuPublishDeadline (default "FRI 18:00" IST), every ACTIVE cook with no
// published menu for next week raises menu.missing. Until OPS-T-05 (slot 13) the alert is only
// stored as a domain_event (PLAN.md Section 4 stub "Alerts not raised").

import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { publish } from '../../core/bus.js';
import * as repo from './repo.js';
import { activeCooks } from './service.js';

/** "FRI 18:00" → { day: 'FRI', time: '18:00' }, read at each tick so a settings change applies. */
export function deadlineSchedule() {
  const [day, time] = settings.get('cook.menuPublishDeadline').split(' ');
  return { day, time };
}

export function runMenuDeadline(ctx) {
  const weekStart = calendar.addDays(calendar.mondayOf(ctx.date), 7);
  const published = repo.publishedCookIds(weekStart);
  const missing = activeCooks().filter((c) => !published.has(c.cookId));
  for (const c of missing) publish('menu.missing', { cookId: c.cookId, weekStart });
  return { weekStart, missing: missing.map((c) => c.cookId) };
}

export const menuDeadlineJob = {
  name: 'cook.menuDeadline',
  schedule: { weekly: deadlineSchedule },
  run: runMenuDeadline,
};

export default [menuDeadlineJob];
