// MOD-05 CHG pause and resume (CHG-T-09, CHG-T-10; CHG design 5.4; CHG-WF-02, -03, CHG-EC-02, -03,
// Q-09 default). A pause covers 1 to chg.pauseMaxWorkingDays working days of one person's meals; each
// meal is paused only if it is SCHEDULED and before its cut-off, otherwise it is listed in notPaused.
// Resuming puts paused meals back only where the cook still has room.

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { ord } from '../ord/service.js';
import { sub } from '../sub/service.js';
import { isBeforeCutoff } from './cutoff.js';
import * as repo from './repo.js';

const bad = (field, issue) => new AppError('VALIDATION', 400, { problems: [{ field, issue }] });

function record(c, meal, userId, pauseId, type, { accepted, refusalCode, toStatus }) {
  repo.insertChange(
    { mealId: meal.id, type, pauseId, requestedBy: userId, requestedAt: nowIso(), cutoffAt: meal.cutoff_at, accepted, refusalCode, fromStatus: meal.status, toStatus },
    c,
  );
}

/** Owner may pause any member's meals; a member only their own (Q-04 default). */
function checkAccess(userId, subscription, targetUserId) {
  if (!subscription || (subscription.owner_id !== userId && !sub.memberOf(subscription.id, userId))) throw fail('NOT_FOUND', 'Subscription not found');
  if (targetUserId !== userId && subscription.owner_id !== userId) throw fail('FORBIDDEN', 'You can only pause your own lunches');
  if (!sub.memberOf(subscription.id, targetUserId)) throw bad('userId', 'not on this subscription');
}

export function createPause(userId, { subscriptionId, userId: target = userId, fromDate, toDate }) {
  const s = sub.subscriptionById(subscriptionId);
  checkAccess(userId, s, target);
  if (toDate < fromDate) throw bad('toDate', 'must not be before fromDate');
  const days = calendar.workingDays(fromDate, toDate); // weekends are not counted (D-16)
  const max = settings.get('chg.pauseMaxWorkingDays');
  if (days.length < 1 || days.length > max) throw bad('toDate', `a pause covers 1 to ${max} working days; this covers ${days.length}`);
  return tx.immediate((c) => {
    const pauseId = repo.insertPause({ subscriptionId, userId: target, fromDate, toDate, at: nowIso(), by: userId }, c);
    const paused = [];
    const notPaused = [];
    const meals = new Map(ord.meals({ subscriptionId, subscriberIds: [target], from: fromDate, to: toDate }, c).map((m) => [m.date, m]));
    for (const date of days) {
      const meal = meals.get(date);
      if (!meal) {
        notPaused.push({ date, reason: 'NO_MEAL' });
        continue;
      }
      if (meal.status === 'PAUSED') {
        notPaused.push({ date, reason: 'ALREADY_PAUSED' });
        continue;
      }
      if (meal.status !== 'SCHEDULED' && isBeforeCutoff(meal)) {
        record(c, meal, userId, pauseId, 'PAUSE', { accepted: false, refusalCode: 'INVALID_STATE' });
        notPaused.push({ date, reason: meal.status });
        continue;
      }
      if (!isBeforeCutoff(meal)) {
        record(c, meal, userId, pauseId, 'PAUSE', { accepted: false, refusalCode: 'AFTER_CUTOFF' });
        notPaused.push({ date, reason: 'AFTER_CUTOFF' });
        continue;
      }
      ord.transition(meal.id, 'PAUSED', { actorId: userId, source: 'CHG', conn: c });
      record(c, meal, userId, pauseId, 'PAUSE', { accepted: true, toStatus: 'PAUSED' });
      paused.push(date);
    }
    return { pause: pauseDto(repo.pauseById(pauseId, c)), paused, notPaused };
  });
}

/** End a pause early from `fromDate` (CHG-WF-03). Full days stay paused and are listed in `full`. */
export function resumePause(userId, pauseId, { fromDate }) {
  const p = repo.pauseById(pauseId);
  if (!p) throw fail('NOT_FOUND', 'Pause not found');
  checkAccess(userId, sub.subscriptionById(p.subscription_id), p.user_id);
  if (p.status !== 'ACTIVE') throw fail('INVALID_STATE', 'This pause has already ended', { status: p.status });
  return tx.immediate((c) => {
    const resumed = [];
    const full = [];
    const late = [];
    for (const mealId of repo.pausedMealIds(pauseId, c)) {
      const meal = ord.mealById(mealId, c);
      if (!meal || meal.status !== 'PAUSED' || meal.date < fromDate) continue;
      if (!isBeforeCutoff(meal)) {
        record(c, meal, userId, pauseId, 'RESUME', { accepted: false, refusalCode: 'AFTER_CUTOFF' });
        late.push(meal.date);
        continue;
      }
      try {
        ord.reschedule(c, meal.id, { actorId: userId, source: 'CHG' });
        record(c, meal, userId, pauseId, 'RESUME', { accepted: true, toStatus: 'SCHEDULED' });
        resumed.push(meal.date);
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        record(c, meal, userId, pauseId, 'RESUME', { accepted: false, refusalCode: err.code });
        (err.code === 'CAPACITY_FULL' ? full : late).push(meal.date);
      }
    }
    repo.setPauseStatus(pauseId, 'ENDED_EARLY', c);
    const sort = (a) => a.sort();
    return { pause: pauseDto(repo.pauseById(pauseId, c)), resumed: sort(resumed), full: sort(full), late: sort(late) };
  });
}

export function pauseDto(p) {
  return { id: p.id, subscriptionId: p.subscription_id, userId: p.user_id, fromDate: p.from_date, toDate: p.to_date, status: p.status, createdAt: p.created_at };
}
