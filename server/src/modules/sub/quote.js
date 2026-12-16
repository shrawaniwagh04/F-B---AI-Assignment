// MOD-03 SUB price quote (SUB-T-06, SUB design 5.2; SUB-WF-04 step 2, D-08, D-09, D-16, Q-41 default).
// amount = members × working days × meal price, where meal price = cook price + commission.
// Start = the first working day whose cut-off has not passed (or the start date asked for, if later);
// the period runs to the end of that calendar month.

import { now } from '../../core/clock.js';
import { fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import { cook } from '../cook/service.js';
import { availableCredit } from './purchase.js';

/** First working day ≥ today whose cut-off for this cook is still ahead. */
export function firstOpenDay(cookId) {
  let d = calendar.onOrNextWorkingDay(calendar.today());
  while (calendar.isAtOrAfterCutoff(cook.cutoffAt(cookId, d), now())) d = calendar.nextWorkingDay(d);
  return d;
}

/** Start, end and working days of the period beginning on or after `startDate` (Q-41: calendar month). */
export function period(cookId, startDate) {
  const open = firstOpenDay(cookId);
  const start = startDate && startDate > open ? startDate : open;
  const { last: end } = calendar.monthBounds(start);
  const days = calendar.workingDays(start, end);
  if (!days.length) throw fail('NOT_WORKING_DAY', 'There are no working days left in that month', { startDate: start, endDate: end });
  return { startDate: days[0], endDate: end, periodMonth: calendar.monthOf(start), days };
}

/**
 * quote({ ownerId, cookId, members, startDate, price }) → the server's numbers (SUB-SEC-04).
 * price defaults to the cook's current price (D-12: new purchases and renewals use it).
 */
export function quote({ ownerId, cookId, members = 1, startDate, price, conn }) {
  const p = price ?? cook.currentPrice(cookId);
  if (!p) throw fail('INVALID_STATE', 'This cook has not set a price', { cookId });
  const { startDate: start, endDate, periodMonth, days } = period(cookId, startDate);
  const grossPaise = members * days.length * p.mealPricePaise;
  const creditAppliedPaise = Math.min(availableCredit(ownerId, conn), grossPaise);
  return {
    cookId,
    startDate: start,
    endDate,
    periodMonth,
    workingDays: days.length,
    members,
    meals: members * days.length,
    priceVersionId: p.priceVersionId,
    cookPricePaise: p.cookPricePaise,
    commissionPaise: p.commissionPaise,
    mealPricePaise: p.mealPricePaise,
    grossPaise,
    creditAppliedPaise,
    duePaise: grossPaise - creditAppliedPaise,
  };
}
